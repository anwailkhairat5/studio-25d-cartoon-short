export type ExpressionId =
  | "neutral"
  | "talking"
  | "surprised"
  | "happy"
  | "annoyed"
  | "suspicious"
  | "sad"
  | "crying"
  | "envious"
  | "loving";

export type MouthViseme =
  | "neutral"
  | "closed"
  | "A"
  | "E"
  | "I"
  | "O"
  | "U"
  | "surprised"
  | "smile"
  | "sad";

export type PoseId =
  | "relaxed"
  | "explaining"
  | "surprised"
  | "thinking"
  | "stride"
  | "waving"
  | "hugging"
  | "holdingLetter"
  | "kneeling"
  | "sittingSick"
  | "petting"
  | "pointing";

export type GirlCharacterVariant = "mila" | "sahabat" | "ibu" | "flower_girl" | "nurse";
export type BoyCharacterVariant = "raka" | "ayah" | "raka_hospital" | "flower_boy" | "vet";

export type ShotPresetId =
  | "frame1_medium"
  | "frame2_closeup"
  | "frame3_wide";

export type AspectRatioMode = "16:9" | "9:16";

export type CastMode = "boy" | "girl" | "duo";

export type EnvironmentMode = "studio" | "city";

export interface JointOverrides {
  headYaw: number; // + = look right, - = look left
  headPitch: number; // + = look down, - = look up
  headRoll: number; // tilt
  leftShoulderPitch: number; // + = swing arm forward (+Z), - = back (-Z)
  leftShoulderAbduct: number; // + = raise arm outward (-X)
  leftElbowFlex: number; // 0..2.1 rad, always bends naturally forward/upward!
  leftElbowInward: number; // + = bring forearm inward toward chest
  rightShoulderPitch: number; // + = swing arm forward (+Z)
  rightShoulderAbduct: number; // + = raise arm outward (+X)
  rightElbowFlex: number; // 0..2.1 rad, always bends naturally forward/upward!
  rightElbowInward: number; // + = bring forearm inward toward chest
  torsoTwist: number;
  legStride: number;
}

export interface CharacterControlState {
  expression: ExpressionId;
  pose: PoseId;
  autoBlink: boolean;
  eyeGazeX: number; // -1 to 1
  eyeGazeY: number; // -1 to 1
  mouthOverride: MouthViseme | null;
  lipSyncMode: "off" | "simulated" | "mic";
  joints: JointOverrides;
}

export interface PostFXSettings {
  dofEnabled: boolean;
  bokehScale: number;
  focalLength: number;
  bloomIntensity: number;
  motionBlurEnabled: boolean;
  motionBlurStrength: number;
  vignetteDarkness: number;
  rimLightIntensity: number;
}

export interface ShotPreset {
  id: ShotPresetId;
  badge: string;
  title: string;
  shortLabel: string;
  description: string;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  fov: number;
  focusTarget: [number, number, number];
  worldFocusRange: number;
  bokehScale: number;
  focalLength: number;
  motionSweep: boolean;
  motionSweepVelocity: [number, number];
  motionBlurStrength: number;
  character: {
    expression: ExpressionId;
    pose: PoseId;
    eyeGazeX: number;
    eyeGazeY: number;
    mouthOverride: MouthViseme | null;
    joints: JointOverrides;
  };
}

export interface CapturedFrame {
  id: ShotPresetId;
  badge: string;
  title: string;
  description: string;
  dataUrl: string;
  specs: string;
  capturedAt: string;
}
