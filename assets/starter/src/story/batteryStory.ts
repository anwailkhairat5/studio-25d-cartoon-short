import { CameraMovementType, SpeedRampProfile } from "../utils/cameraChoreography";

export const BATTERY_FPS = 30;
export const BATTERY_TOTAL_FRAMES = 1916; // 62.354s VO + 1.5s emotional finale hold

export interface BatteryShot {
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
}

export const BATTERY_SHOTS: BatteryShot[] = [
  {
    id: "S01",
    title: "Morning Station Establishing + Glowing Batteries",
    startFrame: 0,
    endFrame: 145,
    cameraStyle: "craneRise",
    cameraStart: [2.8, 1.3, 4.8],
    cameraEnd: [1.6, 1.75, 4.2],
    targetStart: [0.4, 1.35, 0.2],
    targetEnd: [0.2, 1.45, 0.2],
    fovStart: 38,
    fovEnd: 36,
    focusTarget: [0.4, 1.45, 0.2],
    bokehScale: 2.0,
  },
  {
    id: "S02",
    title: "80% & 50% Commuters Contrast",
    startFrame: 146,
    endFrame: 265,
    cameraStyle: "smooth",
    cameraStart: [1.4, 1.55, 3.3],
    cameraEnd: [2.4, 1.58, 3.2],
    targetStart: [1.1, 1.55, 0.0],
    targetEnd: [2.1, 1.55, 0.0],
    fovStart: 35,
    fovEnd: 34,
    focusTarget: [1.1, 1.65, 0.0],
    focusTargetEnd: [2.1, 1.65, 0.0],
    bokehScale: 2.5,
  },
  {
    id: "S03",
    title: "Rack Focus to Kakek in Corner with Blinking 1% Battery",
    startFrame: 266,
    endFrame: 485,
    cameraStyle: "snapPush",
    cameraStart: [0.4, 1.55, 3.2],
    cameraEnd: [-0.45, 1.52, 3.55],
    targetStart: [0.2, 1.48, 0.2],
    targetEnd: [-1.35, 1.55, 0.85],
    fovStart: 39,
    fovEnd: 38,
    focusTarget: [0.2, 1.45, 0.2],
    focusTargetEnd: [-1.35, 1.45, 0.85],
    bokehScale: 2.6,
  },
  {
    id: "S04",
    title: "Trembling Ticket & Raka Walking Up",
    startFrame: 486,
    endFrame: 630,
    cameraStyle: "handheld",
    cameraStart: [-0.55, 1.32, 2.55],
    cameraEnd: [-0.45, 1.38, 2.35],
    targetStart: [-1.15, 1.15, 0.85],
    targetEnd: [-0.95, 1.25, 0.85],
    fovStart: 35,
    fovEnd: 34,
    focusTarget: [-1.25, 1.2, 0.85],
    bokehScale: 2.4,
  },
  {
    id: "S05",
    title: "Raka Speaks: Use Mine First (Lip-Sync f637..760)",
    startFrame: 631,
    endFrame: 780,
    cameraStyle: "smooth",
    cameraStart: [-1.85, 1.52, 3.25],
    cameraEnd: [-1.75, 1.54, 3.1],
    targetStart: [-0.65, 1.52, 0.72],
    targetEnd: [-0.7, 1.54, 0.72],
    fovStart: 38,
    fovEnd: 37,
    focusTarget: [-0.5, 1.42, 0.65],
    bokehScale: 2.8,
  },
  {
    id: "S06",
    title: "Wrist Charge Transfer: 1% -> 15% (Orbit Arc)",
    startFrame: 781,
    endFrame: 1035,
    cameraStyle: "orbitArc",
    orbitDeg: 18,
    cameraStart: [-0.45, 1.48, 3.35],
    cameraEnd: [-0.58, 1.55, 3.25],
    targetStart: [-0.95, 1.48, 0.78],
    targetEnd: [-0.95, 1.56, 0.78],
    fovStart: 40,
    fovEnd: 38,
    focusTarget: [-0.95, 1.28, 0.78],
    bokehScale: 2.4,
  },
  {
    id: "S07",
    title: "Kakek Whispers: Terima Kasih, Nak (Lip-Sync f1042..1076)",
    startFrame: 1036,
    endFrame: 1140,
    cameraStyle: "handheld",
    cameraStart: [-0.15, 1.48, 3.15],
    cameraEnd: [-0.22, 1.5, 3.0],
    targetStart: [-1.32, 1.48, 0.85],
    targetEnd: [-1.35, 1.48, 0.85],
    fovStart: 38,
    fovEnd: 37,
    focusTarget: [-1.35, 1.28, 0.85],
    bokehScale: 3.0,
  },
  {
    id: "S08",
    title: "Raka Thoughtful + Train Arrives",
    startFrame: 1141,
    endFrame: 1250,
    cameraStyle: "smooth",
    cameraStart: [-1.25, 1.45, 2.55],
    cameraEnd: [-0.95, 1.52, 2.85],
    targetStart: [-0.45, 1.42, 0.55],
    targetEnd: [-0.35, 1.42, -1.2],
    fovStart: 34,
    fovEnd: 37,
    focusTarget: [-0.48, 1.42, 0.55],
    bokehScale: 2.2,
  },
  {
    id: "S09",
    title: "Train Doors Open & Granddaughter Runs to Hug Kakek",
    startFrame: 1251,
    endFrame: 1445,
    cameraStyle: "fastTrack",
    speedRamp: "fast_cushion",
    cameraStart: [0.4, 1.35, 2.2],
    cameraEnd: [-0.45, 1.32, 2.85],
    targetStart: [-0.2, 1.15, -2.5],
    targetEnd: [-1.25, 1.18, 0.85],
    fovStart: 38,
    fovEnd: 36,
    focusTarget: [-0.85, 1.18, -0.5],
    focusTargetEnd: [-1.25, 1.22, 0.85],
    bokehScale: 1.8,
  },
  {
    id: "S10",
    title: "100% Charge Surge & Warm Reunion Finale",
    startFrame: 1446,
    endFrame: 1916,
    cameraStyle: "orbitArc",
    orbitDeg: 14,
    cameraStart: [-0.25, 1.52, 3.65],
    cameraEnd: [-0.05, 1.66, 4.15],
    targetStart: [-1.1, 1.48, 0.78],
    targetEnd: [-1.05, 1.54, 0.78],
    fovStart: 39,
    fovEnd: 40,
    focusTarget: [-1.15, 1.32, 0.8],
    bokehScale: 2.1,
  },
];

export function getBatteryShotAtFrame(frame: number): { shot: BatteryShot; progress: number } {
  const f = Math.max(0, Math.min(BATTERY_TOTAL_FRAMES, frame));
  for (const s of BATTERY_SHOTS) {
    if (f >= s.startFrame && f <= s.endFrame) {
      const span = Math.max(1, s.endFrame - s.startFrame);
      return { shot: s, progress: (f - s.startFrame) / span };
    }
  }
  const last = BATTERY_SHOTS[BATTERY_SHOTS.length - 1];
  return { shot: last, progress: 1 };
}
