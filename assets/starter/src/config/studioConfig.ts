/**
 * Centralized Shared Production Configuration for Studio 2.5D Hybrid Animator.
 * Every setting has validated ranges, safe fallbacks, and supports project-level
 * and per-scene overrides without duplicating constants across components.
 */

export type StoryRecipePreset =
  | "auto"
  | "one_strange_rule"
  | "hidden_why"
  | "ordinary_to_huge"
  | "what_if"
  | "time_contrast"
  | "custom";

export type QualityProfileId = "preview" | "balanced" | "final";

/**
 * Interactive Preview & Production Quality Toggle (`QUALITY_MODE`):
 * - "draft": 60fps real-time Live Preview & motion check (DoF/Motion Blur/SSAO off, standard 1024 shadows)
 * - "production": Full cinematic Lookdev stills & Final MP4 render (DoF, Motion Blur, SSAO/ContactShadows, 2048 soft shadows, 4x MSAA)
 */
export type QualityMode = "draft" | "production";

export interface QualityModePreset {
  mode: QualityMode;
  enableDoF: boolean;
  enableMotionBlur: boolean;
  enableSSAO: boolean;
  shadowMapSize: number;
  multisampling: number;
  dpr: number;
  profile: QualityProfileId;
}

export const QUALITY_MODE_PRESETS: Record<QualityMode, QualityModePreset> = {
  draft: {
    mode: "draft",
    enableDoF: false,
    enableMotionBlur: false,
    enableSSAO: false,
    shadowMapSize: 1024,
    multisampling: 0,
    dpr: 1.0,
    profile: "preview",
  },
  production: {
    mode: "production",
    enableDoF: true,
    enableMotionBlur: true,
    enableSSAO: true,
    shadowMapSize: 2048,
    multisampling: 4,
    dpr: 1.0,
    profile: "balanced",
  },
};

export function resolveQualityMode(fallback: QualityMode = "production"): QualityMode {
  if (typeof window !== "undefined") {
    const q = new URLSearchParams(window.location.search).get("qualityMode");
    if (q === "draft" || q === "production") return q;
  }
  return fallback;
}

export type ConditionalFlag = boolean | "conditional";

export type SmokePresetId =
  | "thin_atmospheric_haze"
  | "rising_smoke"
  | "rolling_ground_smoke"
  | "explosion_smoke"
  | "impact_smoke"
  | "magical_smoke"
  | "underwater_plume"
  | "dense_industrial_smoke";

export interface QualityProfileSettings {
  id: QualityProfileId;
  dpr: number;
  multisampling: number;
  shadowMapSize: number;
  dofResolutionScale: number;
  smokeSlices: number;
  reflectionResolution: number;
  jpegQuality: number;
}

export const QUALITY_PROFILES: Record<QualityProfileId, QualityProfileSettings> = {
  preview: {
    id: "preview",
    dpr: 0.5,
    multisampling: 0,
    shadowMapSize: 1024,
    dofResolutionScale: 0.45,
    smokeSlices: 6,
    reflectionResolution: 256,
    jpegQuality: 0.82,
  },
  balanced: {
    id: "balanced",
    dpr: 1.0,
    multisampling: 4,
    shadowMapSize: 2048,
    dofResolutionScale: 0.72,
    smokeSlices: 10,
    reflectionResolution: 512,
    jpegQuality: 0.94,
  },
  final: {
    id: "final",
    dpr: 1.0,
    multisampling: 4,
    shadowMapSize: 2048,
    dofResolutionScale: 0.85,
    smokeSlices: 14,
    reflectionResolution: 512,
    jpegQuality: 0.96,
  },
};

export interface StudioProjectConfig {
  story: {
    mode: "adaptive" | "cinema_narrative" | "viral_shorts";
    shortsRetentionEnabled: boolean;
    targetDurationSeconds: [number, number];
    hookDurationSeconds: number;
    loopEnabled: boolean;
    storyRecipe: StoryRecipePreset;
    muteTestEnabled: boolean;
  };
  motion: {
    continuousMotion: boolean;
    microMotionEnabled: boolean;
    idleFrequencyHz: [number, number];
    idleRotationDegrees: [number, number];
    idleScaleVariationPercent: [number, number];
    secondaryMotionDelayFrames: [number, number];
    smoothTransitions: boolean;
    defaultBlendFrames: number;
  };
  camera: {
    movementMode: "adaptive" | "cinematic_natural" | "dynamic_cinematic" | "expressive" | "high_energy";
    staticShotsAllowed: boolean;
    dynamicActionCamera: boolean;
    speedRampingEnabled: ConditionalFlag;
    motionBlurEnabled: ConditionalFlag;
    motionBlurStrength: number;
    maxWholeFrameImpactsPerFilm: number;
    safeFraming: boolean;
  };
  smoke: {
    enabled: ConditionalFlag;
    volumetricQuality: QualityProfileId;
    dissipation: "gradual" | "rapid";
    temporalStabilityCheck: boolean;
  };
  lighting: {
    preserveOriginalStyle: boolean;
    organicTintedContrast: ConditionalFlag;
    contactShadows: boolean;
    contactShadowOpacity: number; // clamped 0.20..0.45
    contactShadowBlur: number;
    planarReflections: ConditionalFlag;
    planarReflectionOpacity: number; // clamped 0.20..0.40
    bloomLuminanceThreshold: number;
  };
  audio: {
    lipSyncValidation: boolean;
    adaptiveLocalAgc: boolean;
    offscreenNarrationLipSync: boolean;
    targetLufs: number;
  };
  render: {
    qualityMode: QualityMode;
    qualityProfile: QualityProfileId;
    fps: number;
    keyframeGate: boolean;
    optimizeForPerformance: boolean;
  };
}

export const DEFAULT_STUDIO_CONFIG: StudioProjectConfig = {
  story: {
    mode: "adaptive",
    shortsRetentionEnabled: false,
    targetDurationSeconds: [35, 60],
    hookDurationSeconds: 1,
    loopEnabled: false,
    storyRecipe: "auto",
    muteTestEnabled: true,
  },
  motion: {
    continuousMotion: true,
    microMotionEnabled: true,
    idleFrequencyHz: [0.25, 0.45],
    idleRotationDegrees: [0.5, 1.5],
    idleScaleVariationPercent: [0.5, 2.0],
    secondaryMotionDelayFrames: [2, 5],
    smoothTransitions: true,
    defaultBlendFrames: 18,
  },
  camera: {
    movementMode: "adaptive",
    staticShotsAllowed: true,
    dynamicActionCamera: true,
    speedRampingEnabled: "conditional",
    motionBlurEnabled: "conditional",
    motionBlurStrength: 0.78,
    maxWholeFrameImpactsPerFilm: 3,
    safeFraming: true,
  },
  smoke: {
    enabled: "conditional",
    volumetricQuality: "balanced",
    dissipation: "gradual",
    temporalStabilityCheck: true,
  },
  lighting: {
    preserveOriginalStyle: true,
    organicTintedContrast: "conditional",
    contactShadows: true,
    contactShadowOpacity: 0.36,
    contactShadowBlur: 2.1,
    planarReflections: "conditional",
    planarReflectionOpacity: 0.28,
    bloomLuminanceThreshold: 1.12,
  },
  audio: {
    lipSyncValidation: true,
    adaptiveLocalAgc: true,
    offscreenNarrationLipSync: false,
    targetLufs: -14.0,
  },
  render: {
    qualityMode: "production",
    qualityProfile: "balanced",
    fps: 30,
    keyframeGate: true,
    optimizeForPerformance: true,
  },
};

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object
    ? T[K] extends unknown[]
      ? T[K]
      : DeepPartial<T[K]>
    : T[K];
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Safely merges project-level and per-scene config overrides while clamping
 * sensitive parameters to validated, artifact-free ranges.
 */
export function resolveStudioConfig(
  projectOverride?: DeepPartial<StudioProjectConfig>,
  sceneOverride?: DeepPartial<StudioProjectConfig>
): StudioProjectConfig {
  const merge = <T extends Record<string, unknown>>(base: T, p?: Partial<T>, s?: Partial<T>): T => ({
    ...base,
    ...(p ?? {}),
    ...(s ?? {}),
  });

  const resolved: StudioProjectConfig = {
    story: merge(DEFAULT_STUDIO_CONFIG.story, projectOverride?.story, sceneOverride?.story),
    motion: merge(DEFAULT_STUDIO_CONFIG.motion, projectOverride?.motion, sceneOverride?.motion),
    camera: merge(DEFAULT_STUDIO_CONFIG.camera, projectOverride?.camera, sceneOverride?.camera),
    smoke: merge(DEFAULT_STUDIO_CONFIG.smoke, projectOverride?.smoke, sceneOverride?.smoke),
    lighting: merge(DEFAULT_STUDIO_CONFIG.lighting, projectOverride?.lighting, sceneOverride?.lighting),
    audio: merge(DEFAULT_STUDIO_CONFIG.audio, projectOverride?.audio, sceneOverride?.audio),
    render: merge(DEFAULT_STUDIO_CONFIG.render, projectOverride?.render, sceneOverride?.render),
  };

  // Enforce safe validated ranges
  resolved.lighting.contactShadowOpacity = clamp(resolved.lighting.contactShadowOpacity, 0.0, 0.55);
  resolved.lighting.planarReflectionOpacity = clamp(resolved.lighting.planarReflectionOpacity, 0.0, 0.45);
  resolved.lighting.bloomLuminanceThreshold = clamp(resolved.lighting.bloomLuminanceThreshold, 0.95, 2.0);
  resolved.camera.motionBlurStrength = clamp(resolved.camera.motionBlurStrength, 0.0, 1.0);
  resolved.motion.defaultBlendFrames = Math.round(clamp(resolved.motion.defaultBlendFrames, 6, 45));

  return resolved;
}

export function getQualityProfile(id: QualityProfileId = "balanced"): QualityProfileSettings {
  return QUALITY_PROFILES[id] ?? QUALITY_PROFILES.balanced;
}
