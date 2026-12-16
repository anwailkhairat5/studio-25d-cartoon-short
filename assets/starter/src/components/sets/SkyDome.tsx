import { useEffect, useMemo } from "react";
import * as THREE from "three";

export type SkyPreset = "goldenHour" | "daytime" | "twilight" | "night" | "mansionDusk";

const SKY_VERT = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uSunStrength;
  uniform float uCloudStrength;
  uniform float uStarStrength;
  uniform float uTime;

  varying vec3 vWorldDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p = p * 2.05 + vec2(13.2, 7.4);
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, 0.0, 1.0);

    // Rich 3-stop atmospheric sky gradient
    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
    col = mix(col, uZenith, smoothstep(0.22, 0.85, h));

    // Soft warm sun/moon atmospheric scattering halo
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    col += uSunColor * pow(sunDot, 10.0) * 0.42 * uSunStrength;
    col += uSunColor * pow(sunDot, 90.0) * 0.65 * uSunStrength;

    // Painterly drifting wispy clouds in upper hemisphere
    if (uCloudStrength > 0.01 && dir.y > 0.03) {
      vec2 cloudUv = dir.xz / (dir.y + 0.22) * 1.15 + vec2(uTime * 0.008, uTime * 0.003);
      float c = fbm(cloudUv);
      float mask = smoothstep(0.46, 0.78, c) * smoothstep(0.03, 0.22, dir.y) * (1.0 - smoothstep(0.65, 0.96, dir.y));
      vec3 cloudLit = mix(mix(uMid, vec3(1.0), 0.55), uSunColor, 0.35 + 0.35 * pow(sunDot, 3.0));
      col = mix(col, cloudLit, mask * uCloudStrength);
    }

    // Subtle crisp twinkling stars for twilight/night skies
    if (uStarStrength > 0.01 && dir.y > 0.14) {
      vec2 starUv = floor(dir.xz / (dir.y + 0.15) * 95.0);
      float s = hash(starUv);
      if (s > 0.992) {
        float twinkle = 0.65 + 0.35 * sin(uTime * 2.5 + s * 60.0);
        col += vec3(0.92, 0.95, 1.0) * twinkle * uStarStrength * smoothstep(0.14, 0.45, dir.y);
      }
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

const PRESETS: Record<
  SkyPreset,
  {
    zenith: string;
    mid: string;
    horizon: string;
    sunDir: [number, number, number];
    sunColor: string;
    sunStrength: number;
    cloudStrength: number;
    starStrength: number;
  }
> = {
  goldenHour: {
    zenith: "#2c3d66",
    mid: "#7d6887",
    horizon: "#f2b279",
    sunDir: [-0.65, 0.24, -0.72],
    sunColor: "#ffdca8",
    sunStrength: 1.0,
    cloudStrength: 0.62,
    starStrength: 0.0,
  },
  mansionDusk: {
    zenith: "#274c8a",
    mid: "#5c88c4",
    horizon: "#f5caa0",
    sunDir: [-0.48, 0.32, -0.82],
    sunColor: "#ffe2b8",
    sunStrength: 0.95,
    cloudStrength: 0.72,
    starStrength: 0.0,
  },
  daytime: {
    zenith: "#3d7cc9",
    mid: "#82b4ea",
    horizon: "#e2eefb",
    sunDir: [0.35, 0.72, -0.58],
    sunColor: "#fff8eb",
    sunStrength: 0.85,
    cloudStrength: 0.68,
    starStrength: 0.0,
  },
  twilight: {
    zenith: "#111b33",
    mid: "#203357",
    horizon: "#4a5d80",
    sunDir: [0.25, 0.16, -0.95],
    sunColor: "#ffc98c",
    sunStrength: 0.5,
    cloudStrength: 0.35,
    starStrength: 0.65,
  },
  night: {
    zenith: "#0a1020",
    mid: "#142038",
    horizon: "#243554",
    sunDir: [0.4, 0.5, -0.75],
    sunColor: "#b8d4ff",
    sunStrength: 0.35,
    cloudStrength: 0.22,
    starStrength: 0.85,
  },
};

export function SkyDome({
  preset = "goldenHour",
  storyTime = 0,
}: {
  preset?: SkyPreset;
  storyTime?: number;
}) {
  const cfg = PRESETS[preset];
  const mat = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uZenith: { value: new THREE.Color(cfg.zenith) },
        uMid: { value: new THREE.Color(cfg.mid) },
        uHorizon: { value: new THREE.Color(cfg.horizon) },
        uSunDir: { value: new THREE.Vector3(...cfg.sunDir) },
        uSunColor: { value: new THREE.Color(cfg.sunColor) },
        uSunStrength: { value: cfg.sunStrength },
        uCloudStrength: { value: cfg.cloudStrength },
        uStarStrength: { value: cfg.starStrength },
        uTime: { value: storyTime },
      },
    });
  }, [cfg]);

  mat.uniforms.uTime.value = storyTime;

  useEffect(() => () => mat.dispose(), [mat]);

  return (
    <mesh material={mat} renderOrder={-10}>
      <sphereGeometry args={[46, 32, 20]} />
    </mesh>
  );
}
