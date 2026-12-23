import * as THREE from "three";

export type CameraMovementType =
  | "locked"
  | "static"
  | "smooth"
  | "handheld"
  | "urgentShake"
  | "fastTrack"
  | "snapPush"
  | "rapidDolly"
  | "crashZoom"
  | "whipPan"
  | "fpvFlythrough"
  | "speedrampSpline"
  | "droneSwoop"
  | "craneRise"
  | "orbitArc";

export type SpeedRampProfile = "none" | "slow_fast_slow" | "fast_cushion" | "impact_freeze";

export interface CameraChoreographyInput {
  movementType: CameraMovementType;
  progress: number; // 0..1 normalized shot progress
  totalShotFrames: number;
  storyTime: number;
  frame: number;
  cameraStart: [number, number, number];
  cameraEnd: [number, number, number];
  targetStart: [number, number, number];
  targetEnd: [number, number, number];
  fovStart: number;
  fovEnd: number;
  orbitDeg?: number;
  shakeIntensity?: number;
  impactFrame?: number;
  speedRamp?: SpeedRampProfile;
  motionBlurEnabled?: boolean;
  motionBlurStrength?: number;
  /** Optional intermediate waypoint for continuous 3D Bezier FPV / spline paths */
  midWaypoint?: [number, number, number];
  /** Optional multi-point interior waypoints for Catmull-Rom 3D spline transitions */
  waypoints?: Array<[number, number, number]>;
  /** Aerial altitude boost (meters) for `droneSwoop` pull-back & swoop transitions */
  swoopHeight?: number;
}

export interface CameraChoreographyOutput {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  rollRad: number;
  forcedVelocity: [number, number];
}

function applySpeedRamp(p: number, profile: SpeedRampProfile): number {
  const x = THREE.MathUtils.clamp(p, 0, 1);
  if (profile === "slow_fast_slow") {
    // Quintic-boosted S-curve: slow gentle start -> rapid surge through middle -> smooth lock-on
    return x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;
  }
  if (profile === "fast_cushion") {
    // 82% swift drive -> 18% soft pneumatic cushion (video-shotcraft drone-dive curve)
    return 1 - Math.pow(1 - x, 3.2);
  }
  if (profile === "impact_freeze") {
    // Brisk entry -> dramatic slow-motion hover -> resume
    if (x < 0.3) return (x / 0.3) * 0.45;
    if (x < 0.72) return 0.45 + ((x - 0.3) / 0.42) * 0.12;
    return 0.57 + ((x - 0.72) / 0.28) * 0.43;
  }
  return x;
}

function evaluateCurve(rawP: number, type: CameraMovementType, speedRamp: SpeedRampProfile): number {
  // Automatically apply slow_fast_slow speedramp for spline & drone swoop unless overridden
  const effectiveRamp: SpeedRampProfile =
    speedRamp === "none" && (type === "speedrampSpline" || type === "droneSwoop")
      ? "slow_fast_slow"
      : speedRamp;

  const p = applySpeedRamp(rawP, effectiveRamp);
  switch (type) {
    case "speedrampSpline":
    case "droneSwoop":
      return p;
    case "fastTrack":
    case "fpvFlythrough":
      return THREE.MathUtils.clamp(0.18 * p * p * (3 - 2 * p) + 0.82 * p, 0, 1);
    case "snapPush":
    case "rapidDolly":
      return 1 - Math.pow(1 - p, 2.5);
    case "crashZoom":
      return 1 - Math.pow(1 - p, 4.0);
    case "whipPan": {
      // video-shotcraft shot-transitions whip-pan brake-tail: brisk 70% sweep -> long gentle ease-out brake
      if (p < 0.12) return 0;
      const u = THREE.MathUtils.clamp((p - 0.12) / 0.88, 0, 1);
      return 1 - Math.pow(1 - u, 3.6);
    }
    case "craneRise": {
      // video-shotcraft opening/crane-rise-reveal: 14% detail hold -> asymmetric lift + cushion
      if (p < 0.14) return 0;
      const u = THREE.MathUtils.clamp((p - 0.14) / 0.86, 0, 1);
      return 1 - Math.pow(1 - u, 2.35);
    }
    default:
      return p * p * (3 - 2 * p);
  }
}

function sampleCubicBezier(
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  p3: [number, number, number],
  t: number
): [number, number, number] {
  const u = 1 - t;
  const u2 = u * u;
  const u3 = u2 * u;
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    u3 * p0[0] + 3 * u2 * t * p1[0] + 3 * u * t2 * p2[0] + t3 * p3[0],
    u3 * p0[1] + 3 * u2 * t * p1[1] + 3 * u * t2 * p2[1] + t3 * p3[1],
    u3 * p0[2] + 3 * u2 * t * p1[2] + 3 * u * t2 * p2[2] + t3 * p3[2],
  ];
}

function sampleCatmullRom(points: Array<[number, number, number]>, t: number): [number, number, number] {
  const n = points.length - 1;
  if (n <= 0) return points[0];
  const scaled = THREE.MathUtils.clamp(t, 0, 1) * n;
  const seg = Math.min(n - 1, Math.floor(scaled));
  const u = scaled - seg;

  const p0 = points[Math.max(0, seg - 1)];
  const p1 = points[seg];
  const p2 = points[Math.min(n, seg + 1)];
  const p3 = points[Math.min(n, seg + 2)];

  const u2 = u * u;
  const u3 = u2 * u;
  const evalAxis = (a: number) =>
    0.5 *
    (2 * p1[a] +
      (-p0[a] + p2[a]) * u +
      (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * u2 +
      (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * u3);

  return [evalAxis(0), evalAxis(1), evalAxis(2)];
}

function samplePath(
  start: [number, number, number],
  end: [number, number, number],
  t: number,
  options?: {
    movementType?: CameraMovementType;
    midWaypoint?: [number, number, number];
    waypoints?: Array<[number, number, number]>;
    targetStart?: [number, number, number];
    targetEnd?: [number, number, number];
    swoopHeight?: number;
  }
): [number, number, number] {
  if (options?.waypoints && options.waypoints.length > 0) {
    return sampleCatmullRom([start, ...options.waypoints, end], t);
  }

  if (options?.movementType === "droneSwoop" && !options.midWaypoint) {
    // Drone Pull-Back & Swoop: pull back + climb to establishing aerial altitude -> glide -> swoop land
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    const dz = end[2] - start[2];
    const dist = Math.hypot(dx, dy, dz);
    const climb = options.swoopHeight ?? Math.max(3.6, Math.min(14.0, dist * 0.48));

    // Compute pull-back vector away from targetStart for dramatic aerial reveal
    const ts = options.targetStart ?? [start[0], start[1], start[2] - 2];
    let backX = start[0] - ts[0];
    let backZ = start[2] - ts[2];
    const backLen = Math.hypot(backX, backZ) || 1;
    backX = (backX / backLen) * Math.min(5.0, climb * 0.65);
    backZ = (backZ / backLen) * Math.min(5.0, climb * 0.65);

    const p1: [number, number, number] = [
      start[0] + backX + dx * 0.22,
      Math.max(start[1], end[1]) + climb,
      start[2] + backZ + dz * 0.22,
    ];
    const p2: [number, number, number] = [
      start[0] + dx * 0.78 + backX * 0.35,
      Math.max(start[1], end[1]) + climb * 1.12,
      start[2] + dz * 0.78 + backZ * 0.35,
    ];
    return sampleCubicBezier(start, p1, p2, end, t);
  }

  if (options?.midWaypoint) {
    // Quadratic Bezier 3D path for continuous FPV / speedramp spline fly-throughs
    const mid = options.midWaypoint;
    const inv = 1 - t;
    return [
      inv * inv * start[0] + 2 * inv * t * mid[0] + t * t * end[0],
      inv * inv * start[1] + 2 * inv * t * mid[1] + t * t * end[1],
      inv * inv * start[2] + 2 * inv * t * mid[2] + t * t * end[2],
    ];
  }

  return [
    THREE.MathUtils.lerp(start[0], end[0], t),
    THREE.MathUtils.lerp(start[1], end[1], t),
    THREE.MathUtils.lerp(start[2], end[2], t),
  ];
}

/**
 * Unified, 100% deterministic camera choreography solver.
 * Supports smooth Bezier/Catmull-Rom spline speedramps (`speedrampSpline`), aerial
 * pull-back & swoop transitions (`droneSwoop`), physical dolly/track/FPV/crane/orbit,
 * optical zoom (`crashZoom`), and automatic velocity-driven motion blur on fast moves
 * (strictly [0, 0] blur on calm dialogue/locked shots!).
 */
export function evaluateCameraChoreography(input: CameraChoreographyInput): CameraChoreographyOutput {
  const {
    movementType,
    progress,
    totalShotFrames,
    storyTime,
    frame,
    cameraStart,
    cameraEnd,
    targetStart,
    targetEnd,
    fovStart,
    fovEnd,
    orbitDeg = 18,
    shakeIntensity = 1.0,
    impactFrame,
    speedRamp = "none",
    motionBlurEnabled = true,
    motionBlurStrength = 0.78,
    midWaypoint,
    waypoints,
    swoopHeight,
  } = input;

  const smoothP = evaluateCurve(progress, movementType, speedRamp);
  const prevP = evaluateCurve(Math.max(0, progress - 1 / Math.max(1, totalShotFrames)), movementType, speedRamp);

  let offX = Math.sin(storyTime * 0.42) * 0.012;
  let offY = Math.cos(storyTime * 0.55) * 0.008;
  let rollRad = 0;

  if (
    movementType === "locked" ||
    movementType === "static" ||
    movementType === "craneRise" ||
    movementType === "orbitArc" ||
    movementType === "crashZoom" ||
    movementType === "whipPan" ||
    movementType === "speedrampSpline"
  ) {
    offX = 0;
    offY = 0;
  } else if (movementType === "droneSwoop") {
    offX = 0;
    offY = 0;
    // Gentle aerial banking roll peaking mid-swoop and leveling to 0 on landing
    rollRad = Math.sin(smoothP * Math.PI) * 0.065;
  } else if (movementType === "handheld") {
    offX = (Math.sin(storyTime * 1.15) * 0.016 + Math.sin(storyTime * 2.3) * 0.005) * shakeIntensity;
    offY = (Math.cos(storyTime * 1.45) * 0.012 + Math.cos(storyTime * 2.7) * 0.004) * shakeIntensity;
  } else if (movementType === "fastTrack") {
    offX = Math.sin(storyTime * 7.5) * 0.014 * shakeIntensity;
    offY = Math.cos(storyTime * 11.2) * 0.012 * shakeIntensity;
  } else if (movementType === "fpvFlythrough") {
    offX = Math.sin(storyTime * 4.2) * 0.01;
    offY = Math.cos(storyTime * 5.6) * 0.008;
    // Dynamic subtle banking roll into curved turns
    rollRad = Math.sin(smoothP * Math.PI) * 0.095;
  } else if (movementType === "urgentShake") {
    const jolt =
      impactFrame !== undefined && frame >= impactFrame && frame < impactFrame + 16
        ? Math.exp(-(frame - impactFrame) * 0.22) * 0.045 * shakeIntensity
        : 0.014 * shakeIntensity;
    offX = Math.sin(storyTime * 19.0) * jolt;
    offY = Math.cos(storyTime * 23.0) * jolt * 0.85;
  }

  const pathOpts = {
    movementType,
    midWaypoint,
    waypoints,
    targetStart,
    targetEnd,
    swoopHeight,
  };

  const target = samplePath(targetStart, targetEnd, smoothP);
  const basePos = samplePath(cameraStart, cameraEnd, smoothP, pathOpts);
  let cx = basePos[0] + offX;
  let cy = basePos[1] + offY;
  let cz = basePos[2];

  if (movementType === "orbitArc") {
    const rad = orbitDeg * (Math.PI / 180) * (smoothP - 0.5);
    const rx = cx - target[0];
    const rz = cz - target[2];
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    cx = target[0] + rx * c + rz * s;
    cz = target[2] - rx * s + rz * c;
  }

  // Distinct optical zoom curve for crashZoom; subtle dynamic widening mid-swoop for droneSwoop
  const fovP = movementType === "crashZoom" ? smoothP : progress * progress * (3 - 2 * progress);
  const swoopFovBoost = movementType === "droneSwoop" ? Math.sin(smoothP * Math.PI) * 4.5 : 0;
  const fov = THREE.MathUtils.lerp(fovStart, fovEnd, fovP) + swoopFovBoost;

  // Conditional velocity-driven motion blur ONLY on energetic movement types or active speedramps!
  let forcedVelocity: [number, number] = [0, 0];
  if (motionBlurEnabled && motionBlurStrength > 0.01) {
    const highEnergy =
      movementType === "fastTrack" ||
      movementType === "snapPush" ||
      movementType === "rapidDolly" ||
      movementType === "whipPan" ||
      movementType === "fpvFlythrough" ||
      movementType === "speedrampSpline" ||
      movementType === "droneSwoop" ||
      speedRamp !== "none";

    if (highEnergy) {
      const prevBase = samplePath(cameraStart, cameraEnd, prevP, pathOpts);
      const prevTarget = samplePath(targetStart, targetEnd, prevP);
      const panBoost =
        movementType === "whipPan"
          ? 2.4
          : movementType === "droneSwoop" || movementType === "speedrampSpline"
            ? 1.35
            : 1.15;
      const dx = basePos[0] - prevBase[0];
      const dy = basePos[1] - prevBase[1];
      const dz = basePos[2] - prevBase[2];
      // Include forward/depth rush subtle contribution on straight speedramps
      const vx = -(dx + (target[0] - prevTarget[0]) * 0.55) * panBoost;
      const vy = -(dy + (target[1] - prevTarget[1]) * 0.55 + Math.abs(dz) * 0.12) * panBoost;
      const speedMag = Math.hypot(vx, vy);
      // Zero out tiny drift at endpoints so locked-on landing frames stay 100% razor-sharp!
      if (speedMag > 0.0018) {
        forcedVelocity = [
          THREE.MathUtils.clamp(vx, -0.038, 0.038),
          THREE.MathUtils.clamp(vy, -0.026, 0.026),
        ];
      }
    } else if (
      movementType === "urgentShake" &&
      impactFrame !== undefined &&
      frame >= impactFrame &&
      frame < impactFrame + 12
    ) {
      const decay = Math.exp(-(frame - impactFrame) * 0.28);
      forcedVelocity = [
        Math.sin(storyTime * 21.0) * 0.014 * decay,
        Math.cos(storyTime * 25.0) * 0.012 * decay,
      ];
    }
  }

  return {
    position: [cx, cy, cz],
    target,
    fov,
    rollRad,
    forcedVelocity,
  };
}
