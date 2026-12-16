import { ExpressionId, PoseId } from "../types/studio";

export interface StoryCharacterCue {
  posStart: [number, number, number];
  posEnd: [number, number, number];
  rotY: number;
  headYaw: number; // turns head genuinely toward speaking partner!
  headPitch: number;
  expression: ExpressionId;
  pose: PoseId;
  speaking: boolean;
  gazeX: number; // locks pupils straight onto partner's eyes!
  gazeY: number;
}

export interface StoryBeat {
  id: string;
  label: string;
  startSec: number;
  endSec: number;
  speaker: "Raka" | "Mila" | null;
  dialogue: string;
  sfxTag: string;
  cameraStart: [number, number, number];
  cameraEnd: [number, number, number];
  targetStart: [number, number, number];
  targetEnd: [number, number, number];
  fovStart: number;
  fovEnd: number;
  focusTarget: [number, number, number];
  bokehScale: number;
  worldFocusRange: number;
  motionBlur: number;
  boy: StoryCharacterCue;
  girl: StoryCharacterCue;
}

export const CITY_STORY_DURATION = 11.5;

export const CITY_STORY_BEATS: StoryBeat[] = [
  {
    id: "beat1_establishing",
    label: "Shot 1 · Wide Establishing",
    startSec: 0.0,
    endSec: 2.8,
    speaker: "Raka",
    dialogue: "Eh Mila! Tunggu—aku bawa kejutan!",
    sfxTag: "City Ambience · Footsteps · Car Whoosh",
    cameraStart: [2.35, 1.58, 4.25],
    cameraEnd: [1.38, 1.46, 3.45],
    targetStart: [-0.18, 1.18, -0.15],
    targetEnd: [-0.02, 1.22, 0.02],
    fovStart: 43,
    fovEnd: 39,
    focusTarget: [0.0, 1.28, 0.05],
    bokehScale: 2.4,
    worldFocusRange: 2.8,
    motionBlur: 0.5,
    boy: {
      posStart: [-1.28, 0, 0.05],
      posEnd: [-0.46, 0, 0.05],
      rotY: 0.64, // angled clearly toward Mila while still 3/4 visible to camera!
      headYaw: 0.26,
      headPitch: -0.02,
      expression: "happy",
      pose: "stride",
      speaking: true,
      gazeX: 0.58,
      gazeY: 0.0,
    },
    girl: {
      posStart: [0.46, 0, 0.06],
      posEnd: [0.46, 0, 0.06],
      rotY: -0.62, // facing Raka while waving cleanly toward him!
      headYaw: -0.26,
      headPitch: -0.02,
      expression: "happy",
      pose: "waving",
      speaking: false,
      gazeX: -0.62,
      gazeY: 0.02,
    },
  },
  {
    id: "beat2_twoshot",
    label: "Shot 2 · Medium Two-Shot",
    startSec: 2.8,
    endSec: 5.6,
    speaker: "Mila",
    dialogue: "Wah, beneran?! Es kopi favorit aku?!",
    sfxTag: "Sparkle Chime · Cheerful Pop",
    cameraStart: [0.12, 1.44, 2.52],
    cameraEnd: [0.08, 1.46, 2.22],
    targetStart: [0.02, 1.32, 0.05],
    targetEnd: [0.04, 1.34, 0.05],
    fovStart: 36,
    fovEnd: 34,
    focusTarget: [0.02, 1.42, 0.08],
    bokehScale: 4.0,
    worldFocusRange: 1.75,
    motionBlur: 0.12,
    boy: {
      posStart: [-0.44, 0, 0.05],
      posEnd: [-0.44, 0, 0.05],
      rotY: 0.56, // 3/4 cheated toward Mila: full face clear + genuine eye contact!
      headYaw: 0.32,
      headPitch: -0.01,
      expression: "happy",
      pose: "explaining",
      speaking: false,
      gazeX: 0.65,
      gazeY: -0.02,
    },
    girl: {
      posStart: [0.44, 0, 0.06],
      posEnd: [0.44, 0, 0.06],
      rotY: -0.58, // 3/4 cheated toward Raka: full face clear + locking eyes with Raka!
      headYaw: -0.32,
      headPitch: -0.02,
      expression: "happy",
      pose: "explaining",
      speaking: true,
      gazeX: -0.68,
      gazeY: 0.04,
    },
  },
  {
    id: "beat3_raka_shock",
    label: "Shot 3 · OTS Close-Up Raka (Bokeh Kuat)",
    startSec: 5.6,
    endSec: 8.4,
    speaker: "Raka",
    dialogue: "Lho... kok kosong?! Ketinggalan di kafe!!",
    sfxTag: "Comic Thud · Record Scratch · Pop !!",
    // Classic 3/4 Over-Mila's-Shoulder framing so Raka faces toward Mila AND camera clearly!
    cameraStart: [0.22, 1.58, 1.68],
    cameraEnd: [0.16, 1.56, 1.44],
    targetStart: [-0.36, 1.54, 0.05],
    targetEnd: [-0.38, 1.54, 0.05],
    fovStart: 34,
    fovEnd: 31,
    focusTarget: [-0.42, 1.56, 0.18],
    bokehScale: 6.2,
    worldFocusRange: 1.2,
    motionBlur: 0.0,
    boy: {
      posStart: [-0.44, 0, 0.05],
      posEnd: [-0.44, 0, 0.05],
      rotY: 0.54,
      headYaw: 0.22,
      headPitch: 0.08, // glancing down-right toward his empty hands & Mila!
      expression: "surprised",
      pose: "surprised",
      speaking: true,
      gazeX: 0.32,
      gazeY: -0.42,
    },
    girl: {
      posStart: [0.46, 0, 0.08],
      posEnd: [0.46, 0, 0.08],
      rotY: -0.72,
      headYaw: -0.34,
      headPitch: 0.02,
      expression: "neutral",
      pose: "relaxed",
      speaking: false,
      gazeX: -0.74,
      gazeY: 0.02,
    },
  },
  {
    id: "beat4_mila_punchline",
    label: "Shot 4 · OTS Mila Reaction → Pull-Out",
    startSec: 8.4,
    endSec: 11.5,
    speaker: "Mila",
    dialogue: "Halah... ujung-ujungnya aku lagi yang traktir.",
    sfxTag: "Deadpan Sting · City Twilight Fade",
    // Classic 3/4 Over-Raka's-Shoulder reaction on Mila glaring straight at Raka, pulling out to Duo!
    cameraStart: [-0.14, 1.52, 1.58],
    cameraEnd: [0.18, 1.42, 2.82],
    targetStart: [0.36, 1.46, 0.06],
    targetEnd: [0.02, 1.26, 0.05],
    fovStart: 34,
    fovEnd: 38,
    focusTarget: [0.28, 1.44, 0.08],
    bokehScale: 4.8,
    worldFocusRange: 1.65,
    motionBlur: 0.22,
    boy: {
      posStart: [-0.44, 0, 0.05],
      posEnd: [-0.44, 0, 0.05],
      rotY: 0.62,
      headYaw: 0.3,
      headPitch: 0.06,
      expression: "neutral",
      pose: "thinking",
      speaking: false,
      gazeX: 0.72,
      gazeY: -0.05,
    },
    girl: {
      posStart: [0.44, 0, 0.06],
      posEnd: [0.44, 0, 0.06],
      rotY: -0.52, // angled clearly toward Raka while her suspicious expression reads 100% clearly!
      headYaw: -0.28,
      headPitch: 0.02,
      expression: "suspicious",
      pose: "relaxed",
      speaking: true,
      gazeX: -0.78,
      gazeY: 0.04,
    },
  },
];

export function getActiveStoryBeat(t: number): { beat: StoryBeat; progress: number } {
  const clamped = Math.min(Math.max(t, 0), CITY_STORY_DURATION - 0.001);
  for (const beat of CITY_STORY_BEATS) {
    if (clamped >= beat.startSec && clamped < beat.endSec) {
      const p = (clamped - beat.startSec) / Math.max(0.01, beat.endSec - beat.startSec);
      return { beat, progress: p };
    }
  }
  return { beat: CITY_STORY_BEATS[CITY_STORY_BEATS.length - 1], progress: 1 };
}
