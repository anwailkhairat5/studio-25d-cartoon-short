import { CameraMovementType, SpeedRampProfile } from "../utils/cameraChoreography";
import { ExpressionId, JointOverrides, MouthViseme, PoseId } from "../types/studio";

export const SNEEZE_FPS = 30;
export const SNEEZE_TOTAL_FRAMES = 900; // Exact 30.00 seconds at 30 fps

export interface SneezeBeat {
  /** Frame when inhale/anticipation begins */
  anticipationStart: number;
  /** Exact frame of the SNEEZE explosion */
  sneezeFrame: number;
  /** Scale multiplier before this sneeze */
  fromScale: number;
  /** Scale multiplier after this sneeze (exact 2x!) */
  toScale: number;
}

export const SNEEZE_EVENTS: SneezeBeat[] = [
  { anticipationStart: 120, sneezeFrame: 176, fromScale: 1, toScale: 2 },
  { anticipationStart: 270, sneezeFrame: 326, fromScale: 2, toScale: 4 },
  { anticipationStart: 435, sneezeFrame: 496, fromScale: 4, toScale: 8 },
  { anticipationStart: 765, sneezeFrame: 816, fromScale: 8, toScale: 16 },
];

export interface SneezeShot {
  id: string;
  title: string;
  startFrame: number;
  endFrame: number;
  cameraStyle: CameraMovementType;
  speedRamp?: SpeedRampProfile;
  cameraStart: [number, number, number];
  cameraEnd: [number, number, number];
  targetStart: [number, number, number];
  targetEnd: [number, number, number];
  fovStart: number;
  fovEnd: number;
  focusTarget: [number, number, number];
  focusTargetEnd?: [number, number, number];
  bokehScale: number;
  orbitDeg?: number;
  impactFrame?: number;
  shakeIntensity?: number;
}

export const SNEEZE_SHOTS: SneezeShot[] = [
  {
    id: "S01",
    title: "Normal Living Room & Pollen Tickle (1x)",
    startFrame: 0,
    endFrame: 119,
    cameraStyle: "smooth",
    cameraStart: [0.35, 1.38, 3.65],
    cameraEnd: [0.18, 1.44, 3.15],
    targetStart: [0.0, 1.15, 0.0],
    targetEnd: [0.0, 1.32, 0.0],
    fovStart: 38,
    fovEnd: 35,
    focusTarget: [0.0, 1.35, 0.0],
    bokehScale: 2.2,
  },
  {
    id: "S02",
    title: "Sneeze #1: 1x -> 2x Ceiling Bump",
    startFrame: 120,
    endFrame: 269,
    cameraStyle: "urgentShake",
    speedRamp: "fast_cushion",
    impactFrame: 176,
    shakeIntensity: 1.25,
    cameraStart: [0.35, 1.85, 5.1],
    cameraEnd: [0.75, 2.45, 6.8],
    targetStart: [0.0, 1.65, 0.0],
    targetEnd: [0.0, 2.05, 0.0],
    fovStart: 38,
    fovEnd: 46,
    focusTarget: [0.0, 1.42, 0.0],
    focusTargetEnd: [0.0, 2.5, 0.0],
    bokehScale: 2.0,
  },
  {
    id: "S03",
    title: "Sneeze #2: 2x -> 4x Roof Smash",
    startFrame: 270,
    endFrame: 434,
    cameraStyle: "urgentShake",
    impactFrame: 326,
    shakeIntensity: 1.65,
    cameraStart: [2.6, 3.5, 8.4],
    cameraEnd: [4.2, 5.8, 13.8],
    targetStart: [0.0, 2.8, 0.0],
    targetEnd: [0.0, 4.3, 0.0],
    fovStart: 42,
    fovEnd: 48,
    focusTarget: [0.0, 3.2, 0.0],
    focusTargetEnd: [0.0, 5.2, 0.0],
    bokehScale: 1.8,
  },
  {
    id: "S04",
    title: "Sneeze #3: 4x -> 8x Kaiju Street Shockwave",
    startFrame: 435,
    endFrame: 614,
    cameraStyle: "rapidDolly",
    speedRamp: "fast_cushion",
    impactFrame: 496,
    shakeIntensity: 1.9,
    cameraStart: [4.2, 5.2, 12.2],
    cameraEnd: [-5.8, 7.8, 20.5],
    targetStart: [0.0, 5.6, 0.0],
    targetEnd: [0.0, 8.2, 0.0],
    fovStart: 42,
    fovEnd: 48,
    focusTarget: [0.0, 6.2, 0.0],
    focusTargetEnd: [0.0, 10.2, 0.0],
    bokehScale: 1.6,
  },
  {
    id: "S05",
    title: "False Relief & The Golden Pollen Speck (8x)",
    startFrame: 615,
    endFrame: 764,
    cameraStyle: "orbitArc",
    orbitDeg: 14,
    cameraStart: [2.0, 12.6, 12.8],
    cameraEnd: [1.1, 12.7, 11.4],
    targetStart: [0.0, 12.25, 0.0],
    targetEnd: [0.0, 12.35, 0.0],
    fovStart: 38,
    fovEnd: 36,
    focusTarget: [0.0, 12.3, 0.0],
    bokehScale: 2.8,
  },
  {
    id: "S06",
    title: "Mega Sneeze #4: 8x -> 16x Above The Clouds!",
    startFrame: 765,
    endFrame: 900,
    cameraStyle: "fastTrack",
    speedRamp: "fast_cushion",
    impactFrame: 816,
    shakeIntensity: 2.1,
    cameraStart: [2.2, 12.8, 9.5],
    cameraEnd: [7.5, 22.5, 36.0],
    targetStart: [0.0, 12.4, 0.0],
    targetEnd: [0.0, 18.0, 0.0],
    fovStart: 35,
    fovEnd: 48,
    focusTarget: [0.0, 14.0, 0.0],
    focusTargetEnd: [0.0, 23.5, 0.0],
    bokehScale: 1.4,
  },
];

export function getSneezeShotAtFrame(frame: number): { shot: SneezeShot; progress: number } {
  const f = Math.max(0, Math.min(SNEEZE_TOTAL_FRAMES, frame));
  for (const s of SNEEZE_SHOTS) {
    if (f >= s.startFrame && f <= s.endFrame) {
      const span = Math.max(1, s.endFrame - s.startFrame);
      return { shot: s, progress: (f - s.startFrame) / span };
    }
  }
  const last = SNEEZE_SHOTS[SNEEZE_SHOTS.length - 1];
  return { shot: last, progress: 1 };
}

export interface CharacterSneezeTransform {
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  uniformScale: number;
  expression: ExpressionId;
  pose: PoseId;
  mouthOverride: MouthViseme | null;
  eyeGazeX: number;
  eyeGazeY: number;
  joints: JointOverrides;
  smokeBurstFrame: number | null;
}

function springOvershoot(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  // Elastic bounce overshoot for cartoon 2x pop!
  return 1 + Math.exp(-5.5 * t) * Math.sin(t * Math.PI * 3.5) * 0.24 - Math.exp(-7.0 * t);
}

/**
 * Computes exact 2x doubling scale, squash & stretch, anticipation head-tilt,
 * and comedic reaction poses for any frame 0..900.
 */
export function evaluateSneezeCharacterAtFrame(frame: number): CharacterSneezeTransform {
  // Base scale starts at 1, doubles on each sneezeFrame: 1 -> 2 -> 4 -> 8 -> 16
  let uniformScale = 1;
  let stretchY = 1;
  let squashXZ = 1;
  let activeSneeze: SneezeBeat | null = null;
  let smokeBurstFrame: number | null = null;

  for (const ev of SNEEZE_EVENTS) {
    if (frame >= ev.sneezeFrame) {
      const dt = (frame - ev.sneezeFrame) / SNEEZE_FPS; // seconds since sneeze
      if (dt < 0.75) {
        const pop = Math.max(0, Math.min(1, springOvershoot(dt / 0.45)));
        uniformScale = ev.fromScale + (ev.toScale - ev.fromScale) * pop;
        // Squash-and-stretch impulse on impact!
        if (dt < 0.14) {
          const p = dt / 0.14;
          stretchY = 0.76 + 0.48 * p;
          squashXZ = 1 / Math.sqrt(stretchY);
        } else {
          const settle = Math.exp(-(dt - 0.14) * 7.5) * Math.cos((dt - 0.14) * 18.0) * 0.16;
          stretchY = 1 + settle;
          squashXZ = 1 / Math.sqrt(stretchY);
        }
      } else {
        uniformScale = ev.toScale;
      }
      if (frame - ev.sneezeFrame < 26) {
        smokeBurstFrame = ev.sneezeFrame;
      }
    }
    if (frame >= ev.anticipationStart && frame < ev.sneezeFrame + 38) {
      activeSneeze = ev;
    }
  }

  // Anticipation inhale squash/stretch before sneeze
  if (activeSneeze && frame < activeSneeze.sneezeFrame) {
    const antP = (frame - activeSneeze.anticipationStart) / Math.max(1, activeSneeze.sneezeFrame - activeSneeze.anticipationStart);
    const inhale = Math.sin(antP * Math.PI * 0.5);
    stretchY *= 1 + inhale * 0.08;
    squashXZ *= 1 - inhale * 0.04;
  }

  // Default relaxed joints
  const joints: JointOverrides = {
    headYaw: 0,
    headPitch: 0,
    headRoll: 0,
    leftShoulderPitch: 0.05,
    leftShoulderAbduct: 0.06,
    leftElbowFlex: 0.18,
    leftElbowInward: 0.05,
    rightShoulderPitch: 0.05,
    rightShoulderAbduct: 0.06,
    rightElbowFlex: 0.18,
    rightElbowInward: 0.05,
    torsoTwist: 0,
    legStride: 0,
  };

  let expression: ExpressionId = "neutral";
  let pose: PoseId = "relaxed";
  let mouthOverride: MouthViseme | null = null;
  let eyeGazeX = 0;
  let eyeGazeY = 0;

  if (frame < 120) {
    // S01: Normal guy noticing drifting pollen speck
    const t = frame / SNEEZE_FPS;
    joints.headYaw = Math.sin(t * 1.1) * 0.14;
    joints.headPitch = frame > 75 ? -0.12 : 0.02;
    eyeGazeX = Math.sin(t * 1.6) * 0.35;
    eyeGazeY = frame > 75 ? 0.25 : 0.0;
    if (frame > 92) {
      expression = "suspicious";
      mouthOverride = "O";
    }
  } else if (activeSneeze) {
    if (frame < activeSneeze.sneezeFrame) {
      // Anticipation: head tilts way back, eyes squint, hands try to cover nose or tense up!
      const p = (frame - activeSneeze.anticipationStart) / Math.max(1, activeSneeze.sneezeFrame - activeSneeze.anticipationStart);
      const tremble = Math.sin(frame * 0.85) * 0.03 * p;
      joints.headPitch = -0.58 * p + tremble;
      joints.headRoll = Math.sin(frame * 0.5) * 0.05 * p;
      joints.leftShoulderPitch = 0.65 * p;
      joints.leftElbowFlex = 1.45 * p;
      joints.leftElbowInward = 0.45 * p;
      joints.rightShoulderPitch = 0.65 * p;
      joints.rightElbowFlex = 1.45 * p;
      joints.rightElbowInward = 0.45 * p;
      expression = p > 0.55 ? "annoyed" : "suspicious";
      mouthOverride = p > 0.45 ? "O" : "surprised";
      eyeGazeY = 0.3;
    } else {
      // Post-sneeze whip forward -> shocked look down!
      const dt = frame - activeSneeze.sneezeFrame;
      if (dt < 14) {
        const w = 1 - dt / 14;
        joints.headPitch = 0.55 * w;
        joints.leftShoulderAbduct = 0.85 * w;
        joints.rightShoulderAbduct = 0.85 * w;
        joints.leftElbowFlex = 0.35;
        joints.rightElbowFlex = 0.35;
        expression = "surprised";
        mouthOverride = "A";
        pose = "surprised";
      } else {
        joints.headPitch = 0.22;
        joints.leftShoulderAbduct = 0.32;
        joints.rightShoulderAbduct = 0.32;
        joints.leftElbowFlex = 0.72;
        joints.rightElbowFlex = 0.72;
        expression = "surprised";
        mouthOverride = "O";
        pose = "surprised";
        eyeGazeY = -0.35;
      }
    }
  } else if (frame >= 210 && frame < 270) {
    // S02 reaction: bumped ceiling, looking at giant hands & tiny sofa
    joints.headPitch = 0.25;
    joints.headYaw = Math.sin((frame - 210) * 0.08) * 0.22;
    joints.leftShoulderPitch = 0.55;
    joints.leftElbowFlex = 0.95;
    joints.rightShoulderPitch = 0.55;
    joints.rightElbowFlex = 0.95;
    expression = "surprised";
    mouthOverride = "O";
    eyeGazeY = -0.3;
  } else if (frame >= 364 && frame < 435) {
    // S03 reaction: torso sticking out of smashed roof!
    joints.headPitch = 0.18;
    joints.headYaw = Math.sin((frame - 364) * 0.07) * 0.28;
    joints.leftShoulderAbduct = 0.25;
    joints.rightShoulderAbduct = 0.25;
    expression = "surprised";
    mouthOverride = "O";
    eyeGazeY = -0.25;
  } else if (frame >= 534 && frame < 615) {
    // S04 reaction: 8x kaiju looking down at miniature street
    joints.headPitch = 0.34;
    joints.headYaw = Math.sin((frame - 534) * 0.06) * 0.2;
    joints.leftShoulderAbduct = 0.28;
    joints.rightShoulderAbduct = 0.28;
    expression = "surprised";
    mouthOverride = "surprised";
    eyeGazeY = -0.4;
  } else if (frame >= 615 && frame < 765) {
    // S05: False relief sigh -> sees tiny pollen speck on nose!
    if (frame < 700) {
      expression = "happy";
      mouthOverride = "smile";
      joints.headPitch = -0.06;
      joints.rightShoulderPitch = 0.65;
      joints.rightElbowFlex = 1.15;
    } else {
      // Dread! Cross-eyed stare at nose tip!
      expression = "surprised";
      mouthOverride = "O";
      joints.headPitch = 0.14;
      eyeGazeX = 0.0;
      eyeGazeY = -0.42;
    }
  } else if (frame >= 854) {
    // S06 punchline freeze: 16x poking above the clouds, deadpan awkward blink
    expression = "surprised";
    mouthOverride = "O";
    joints.headPitch = 0.1;
    joints.leftShoulderAbduct = 0.22;
    joints.rightShoulderAbduct = 0.22;
    eyeGazeY = -0.25;
  }

  return {
    scaleX: uniformScale * squashXZ,
    scaleY: uniformScale * stretchY,
    scaleZ: uniformScale * squashXZ,
    uniformScale,
    expression,
    pose,
    mouthOverride,
    eyeGazeX,
    eyeGazeY,
    joints,
    smokeBurstFrame,
  };
}
