import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { getQualityProfile, QualityProfileId, SmokePresetId } from "../../config/studioConfig";

export interface VolumetricSmoke3DProps {
  preset?: SmokePresetId;
  enabled?: boolean;
  position?: [number, number, number];
  scale?: [number, number, number] | number;
  opacity?: number;
  color?: string;
  shadowColor?: string;
  rimColor?: string;
  wind?: [number, number];
  /** Deterministic time in seconds (for frame-exact GPU rendering) */
  deterministicTime?: number;
  /** Optional start time in seconds for transient presets like explosion_smoke / impact_smoke */
  startTime?: number;
  qualityProfile?: QualityProfileId;
}

interface SmokeBehaviorSpec {
  color: string;
  shadowColor: string;
  rimColor: string;
  opacity: number;
  flowSpeed: [number, number];
  noiseScale: number;
  warpStrength: number;
  densityThreshold: number;
  softness: number;
  verticalBias: number; // + rises, - hugs ground
  swirlStrength: number;
  expansionMode: number; // 0 = continuous, 1 = explosion burst, 2 = impact ground ring
  rimBoost: number;
}

const SMOKE_PRESETS: Record<SmokePresetId, SmokeBehaviorSpec> = {
  thin_atmospheric_haze: {
    color: "#e8eef5",
    shadowColor: "#8ea0b8",
    rimColor: "#fff4df",
    opacity: 0.22,
    flowSpeed: [0.06, 0.018],
    noiseScale: 1.65,
    warpStrength: 0.42,
    densityThreshold: 0.28,
    softness: 0.58,
    verticalBias: 0.05,
    swirlStrength: 0.12,
    expansionMode: 0,
    rimBoost: 0.35,
  },
  rising_smoke: {
    color: "#d8dce2",
    shadowColor: "#636b78",
    rimColor: "#fff1d6",
    opacity: 0.56,
    flowSpeed: [0.04, 0.34],
    noiseScale: 2.35,
    warpStrength: 0.72,
    densityThreshold: 0.34,
    softness: 0.44,
    verticalBias: 0.42,
    swirlStrength: 0.38,
    expansionMode: 0,
    rimBoost: 0.52,
  },
  rolling_ground_smoke: {
    color: "#cdd7e6",
    shadowColor: "#46556e",
    rimColor: "#dceaff",
    opacity: 0.52,
    flowSpeed: [0.22, 0.03],
    noiseScale: 2.05,
    warpStrength: 0.65,
    densityThreshold: 0.3,
    softness: 0.48,
    verticalBias: -0.58,
    swirlStrength: 0.24,
    expansionMode: 0,
    rimBoost: 0.42,
  },
  explosion_smoke: {
    color: "#8c837a",
    shadowColor: "#2d2826",
    rimColor: "#ffae62",
    opacity: 0.82,
    flowSpeed: [0.08, 0.28],
    noiseScale: 2.8,
    warpStrength: 0.95,
    densityThreshold: 0.26,
    softness: 0.38,
    verticalBias: 0.25,
    swirlStrength: 0.62,
    expansionMode: 1,
    rimBoost: 0.85,
  },
  impact_smoke: {
    color: "#cfc5b8",
    shadowColor: "#6e6357",
    rimColor: "#ffe9cc",
    opacity: 0.64,
    flowSpeed: [0.28, 0.09],
    noiseScale: 2.65,
    warpStrength: 0.78,
    densityThreshold: 0.32,
    softness: 0.44,
    verticalBias: -0.45,
    swirlStrength: 0.42,
    expansionMode: 2,
    rimBoost: 0.45,
  },
  magical_smoke: {
    color: "#b7d4ff",
    shadowColor: "#4f4888",
    rimColor: "#f7c8ff",
    opacity: 0.58,
    flowSpeed: [0.09, 0.26],
    noiseScale: 2.4,
    warpStrength: 0.88,
    densityThreshold: 0.33,
    softness: 0.46,
    verticalBias: 0.18,
    swirlStrength: 0.95,
    expansionMode: 0,
    rimBoost: 0.95,
  },
  underwater_plume: {
    color: "#7fb4c4",
    shadowColor: "#265266",
    rimColor: "#c9f3ff",
    opacity: 0.56,
    flowSpeed: [0.07, 0.14],
    noiseScale: 2.1,
    warpStrength: 0.82,
    densityThreshold: 0.3,
    softness: 0.5,
    verticalBias: 0.22,
    swirlStrength: 0.52,
    expansionMode: 0,
    rimBoost: 0.55,
  },
  dense_industrial_smoke: {
    color: "#6b6e75",
    shadowColor: "#23262e",
    rimColor: "#c8ccd4",
    opacity: 0.78,
    flowSpeed: [0.36, 0.28],
    noiseScale: 2.55,
    warpStrength: 0.84,
    densityThreshold: 0.27,
    softness: 0.38,
    verticalBias: 0.34,
    swirlStrength: 0.46,
    expansionMode: 0,
    rimBoost: 0.38,
  },
};

const SMOKE_VERT = /* glsl */ `
  varying vec2 vUv;
  varying float vSliceDepth;
  uniform float uSliceDepth;
  void main() {
    vUv = uv;
    vSliceDepth = uSliceDepth;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Continuous 3-octave domain-warped 3D FBM volumetric density shader.
 * Produces fluid gas blending, smooth backlit light absorption, and zero hard plane edges or dots.
 */
const SMOKE_FRAG = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  varying float vSliceDepth;

  uniform float uTime;
  uniform float uLocalTime;
  uniform vec3 uColor;
  uniform vec3 uShadowColor;
  uniform vec3 uRimColor;
  uniform float uOpacity;
  uniform vec2 uFlowSpeed;
  uniform float uNoiseScale;
  uniform float uWarpStrength;
  uniform float uDensityThreshold;
  uniform float uSoftness;
  uniform float uVerticalBias;
  uniform float uSwirlStrength;
  uniform float uExpansionMode;
  uniform float uRimBoost;
  uniform float uSliceCount;

  float hash3(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash3(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash3(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash3(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash3(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash3(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash3(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash3(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash3(i + vec3(1.0, 1.0, 1.0));
    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);
    float nxy0 = mix(nx00, nx10, f.y);
    float nxy1 = mix(nx01, nx11, f.y);
    return mix(nxy0, nxy1, f.z);
  }

  float fbm3(vec3 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 4; i++) {
      v += a * noise3(p);
      p = p * 2.04 + vec3(7.1, 13.7, 5.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    float zNorm = (vSliceDepth - 0.5) * 2.0;

    // Optional transient radial burst (explosion / impact ring) with smooth gradual dissipation
    float burstScale = 1.0;
    float ageFade = 1.0;
    if (uExpansionMode > 0.5) {
      float lt = max(0.0, uLocalTime);
      if (uExpansionMode < 1.5) {
        // explosion_smoke: brisk expanding billow -> rolling dissipation
        burstScale = mix(0.32, 1.05, 1.0 - exp(-lt * 1.45));
        ageFade = smoothstep(0.0, 0.14, lt) * (1.0 - smoothstep(2.6, 5.4, lt));
      } else {
        // impact_smoke: quick low ground dust ring -> soft fade
        burstScale = mix(0.28, 1.02, 1.0 - exp(-lt * 2.6));
        ageFade = smoothstep(0.0, 0.1, lt) * (1.0 - smoothstep(1.1, 2.5, lt));
      }
    }

    vec2 p2 = centered / max(0.25, burstScale);

    // Helical curl swirl around vertical axis for organic rolling gas
    float swirlAngle = uSwirlStrength * (0.45 * sin(uTime * 0.65 + p2.y * 2.4 + zNorm * 1.5));
    float cs = cos(swirlAngle);
    float sn = sin(swirlAngle);
    vec2 swirled = vec2(p2.x * cs - p2.y * sn, p2.x * sn + p2.y * cs);

    // 3D volumetric sample coordinates with advection + multi-scale domain warping
    vec3 samplePos = vec3(
      swirled.x * uNoiseScale - uTime * uFlowSpeed.x,
      swirled.y * uNoiseScale - uTime * uFlowSpeed.y,
      zNorm * uNoiseScale * 0.85 + uTime * 0.08
    );

    vec3 warp = vec3(
      fbm3(samplePos + vec3(1.7, 3.2, 0.5)) - 0.5,
      fbm3(samplePos + vec3(5.2, 1.3, 4.1)) - 0.5,
      fbm3(samplePos + vec3(2.8, 6.4, 2.2)) - 0.5
    );
    float baseField = fbm3(samplePos + warp * uWarpStrength);
    float fineWisps = fbm3(samplePos * 2.15 + warp * (uWarpStrength * 0.65));
    float field = mix(baseField, fineWisps, 0.28);

    // Smooth 3D ellipsoid volumetric mask (guarantees ZERO rectangular plane edges!)
    vec3 ePos = vec3(p2.x, p2.y - uVerticalBias * 0.22, zNorm);
    float dist3 = length(ePos);
    float shapeMask = 1.0 - smoothstep(0.32, 0.98, dist3);

    // Vertical density shaping (rising plume tapers upward; ground fog pools softly near base)
    float vFade = 1.0;
    if (uVerticalBias > 0.15) {
      vFade = smoothstep(-0.98, -0.35, p2.y) * (1.0 - smoothstep(0.25, 0.98, p2.y));
    } else if (uVerticalBias < -0.15) {
      vFade = smoothstep(-0.98, -0.62, p2.y) * (1.0 - smoothstep(-0.08, 0.72, p2.y));
    }

    float rawDensity = smoothstep(uDensityThreshold, uDensityThreshold + uSoftness, field * (0.65 + 0.55 * shapeMask));
    float density = rawDensity * shapeMask * vFade * ageFade;
    if (density < 0.004) discard;

    // Volumetric light absorption + backlit rim scattering (upper-right warm key light approximation)
    float litSample = fbm3(samplePos + warp * uWarpStrength + vec3(0.24, 0.34, 0.18));
    float selfOcc = clamp((litSample - field) * 1.9 + 0.52 + p2.y * 0.22, 0.0, 1.0);
    float edgeScatter = pow(1.0 - clamp(rawDensity, 0.0, 1.0), 1.65) * shapeMask * uRimBoost;

    vec3 col = mix(uShadowColor, uColor, selfOcc);
    col += uRimColor * edgeScatter * 0.48;

    // Slice-normalized alpha so changing slice count (6 / 10 / 14) preserves consistent optical opacity!
    float alpha = clamp(density * uOpacity * (4.2 / max(4.0, uSliceCount)), 0.0, 0.85);
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Deterministic Multi-Slice Procedural Volumetric Smoke Volume (WebGL GLSL).
 * Note: Uses continuous 3D domain-warped FBM slices (not an offline Eulerian grid fluid solver),
 * delivering smooth gas-like curls, self-occlusion, backlit edges, and zero particle-dot artifacts.
 */
export function VolumetricSmoke3D({
  preset = "rising_smoke",
  enabled = true,
  position = [0, 0.8, 0],
  scale = [1.8, 1.8, 1.4],
  opacity,
  color,
  shadowColor,
  rimColor,
  wind,
  deterministicTime,
  startTime = 0,
  qualityProfile = "balanced",
}: VolumetricSmoke3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const spec = SMOKE_PRESETS[preset];
  const sliceCount = getQualityProfile(qualityProfile).smokeSlices;

  const materials = useMemo(() => {
    const mats: THREE.ShaderMaterial[] = [];
    const flowX = wind ? wind[0] : spec.flowSpeed[0];
    const flowY = wind ? wind[1] : spec.flowSpeed[1];
    for (let i = 0; i < sliceCount; i++) {
      const depth = sliceCount <= 1 ? 0.5 : i / (sliceCount - 1);
      mats.push(
        new THREE.ShaderMaterial({
          vertexShader: SMOKE_VERT,
          fragmentShader: SMOKE_FRAG,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          uniforms: {
            uTime: { value: 0 },
            uLocalTime: { value: 0 },
            uSliceDepth: { value: depth },
            uSliceCount: { value: sliceCount },
            uColor: { value: new THREE.Color(color ?? spec.color) },
            uShadowColor: { value: new THREE.Color(shadowColor ?? spec.shadowColor) },
            uRimColor: { value: new THREE.Color(rimColor ?? spec.rimColor) },
            uOpacity: { value: opacity ?? spec.opacity },
            uFlowSpeed: { value: new THREE.Vector2(flowX, flowY) },
            uNoiseScale: { value: spec.noiseScale },
            uWarpStrength: { value: spec.warpStrength },
            uDensityThreshold: { value: spec.densityThreshold },
            uSoftness: { value: spec.softness },
            uVerticalBias: { value: spec.verticalBias },
            uSwirlStrength: { value: spec.swirlStrength },
            uExpansionMode: { value: spec.expansionMode },
            uRimBoost: { value: spec.rimBoost },
          },
        })
      );
    }
    return mats;
  }, [preset, sliceCount, color, shadowColor, rimColor, opacity, wind, spec]);

  useEffect(() => {
    return () => {
      materials.forEach((m) => m.dispose());
    };
  }, [materials]);

  useFrame(({ clock, camera }) => {
    if (!enabled) return;
    const t = deterministicTime !== undefined ? deterministicTime : clock.getElapsedTime();
    const localT = Math.max(0, t - startTime);
    if (groupRef.current) {
      // Soft cylindrical Y-billboard keeps slices aligned cleanly toward camera without horizon popping
      groupRef.current.lookAt(camera.position.x, groupRef.current.position.y, camera.position.z);
    }
    for (let i = 0; i < materials.length; i++) {
      materials[i].uniforms.uTime.value = t;
      materials[i].uniforms.uLocalTime.value = localT;
    }
  });

  if (!enabled) return null;
  const scaleArr: [number, number, number] = Array.isArray(scale) ? scale : [scale, scale, scale];

  return (
    <group ref={groupRef} name={`VolumetricSmoke3D_${preset}`} position={position} scale={scaleArr}>
      {materials.map((mat, i) => {
        const z = sliceCount <= 1 ? 0 : (i / (sliceCount - 1) - 0.5) * 0.9;
        return (
          <mesh key={i} position={[0, 0, z]} material={mat} renderOrder={6 + i}>
            <planeGeometry args={[1, 1]} />
          </mesh>
        );
      })}
    </group>
  );
}
