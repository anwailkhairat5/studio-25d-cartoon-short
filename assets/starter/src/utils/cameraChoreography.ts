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
  /** Optional intermediate waypoint for continuous 3D FPV / one-shot paths */
  midWaypoint?: [number, number, number];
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
    // Smooth S-curve accelerated through the middle 50%
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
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
  const p = applySpeedRamp(rawP, speedRamp);
  switch (type) {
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

function samplePath(
  start: [number, number, number],
  end: [number, number, number],
  t: number,
  mid?: [number, number, number]
): [number, number, number] {
  if (!mid) {
    return [
      THREE.MathUtils.lerp(start[0], end[0], t),
      THREE.MathUtils.lerp(start[1], end[1], t),
      THREE.MathUtils.lerp(start[2], end[2], t),
    ];
  }
  // Quadratic Bezier 3D path for continuous FPV / doorway fly-throughs
  const inv = 1 - t;
  return [
    inv * inv * start[0] + 2 * inv * t * mid[0] + t * t * end[0],
    inv * inv * start[1] + 2 * inv * t * mid[1] + t * t * end[1],
    inv * inv * start[2] + 2 * inv * t * mid[2] + t * t * end[2],
  ];
}

/**
 * Unified, 100% deterministic camera choreography solver.
 * Separates physical camera travel (dolly/track/FPV/crane/orbit) from optical focal-length zoom (`crashZoom`),
 * and computes exact per-frame velocity for conditional directional motion blur (0 blur on calm shots!).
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
    movementType === "whipPan"
  ) {
    offX = 0;
    offY = 0;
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

  const target = samplePath(targetStart, targetEnd, smoothP);
  const basePos = samplePath(cameraStart, cameraEnd, smoothP, midWaypoint);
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

  // Distinct optical zoom curve for crashZoom vs normal linear/smooth FOV
  const fovP = movementType === "crashZoom" ? smoothP : progress * progress * (3 - 2 * progress);
  const fov = THREE.MathUtils.lerp(fovStart, fovEnd, fovP);

  // Conditional velocity-driven motion blur ONLY on energetic movement types!
  let forcedVelocity: [number, number] = [0, 0];
  if (motionBlurEnabled && motionBlurStrength > 0.01) {
    const highEnergy =
      movementType === "fastTrack" ||
      movementType === "snapPush" ||
      movementType === "rapidDolly" ||
      movementType === "whipPan" ||
      movementType === "fpvFlythrough";

    if (highEnergy) {
      const prevBase = samplePath(cameraStart, cameraEnd, prevP, midWaypoint);
      const prevTarget = samplePath(targetStart, targetEnd, prevP);
      const panBoost = movementType === "whipPan" ? 2.4 : 1.15;
      const vx = -((basePos[0] - prevBase[0]) + (target[0] - prevTarget[0]) * 0.55) * panBoost;
      const vy = -((basePos[1] - prevBase[1]) + (target[1] - prevTarget[1]) * 0.55) * panBoost;
      forcedVelocity = [
        THREE.MathUtils.clamp(vx, -0.036, 0.036),
        THREE.MathUtils.clamp(vy, -0.024, 0.024),
      ];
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
