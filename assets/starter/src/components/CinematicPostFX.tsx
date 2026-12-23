import { MutableRefObject, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import {
  Bloom,
  DepthOfField,
  EffectComposer,
  ToneMapping,
  Vignette,
} from "@react-three/postprocessing";
import { BlendFunction, Effect, ToneMappingMode } from "postprocessing";
import { PostFXSettings } from "../types/studio";
import { QualityMode } from "../config/studioConfig";

const motionBlurFragmentShader = /* glsl */ `
  uniform vec2 uVelocity;
  uniform float uStrength;

  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec2 vel = uVelocity * uStrength;
    float speed = length(vel);
    if (speed < 0.00035) {
      outputColor = inputColor;
      return;
    }

    float maxLen = 0.044;
    if (speed > maxLen) {
      vel = normalize(vel) * maxLen;
    }

    vec2 centered = uv - vec2(0.5);
    float distCenter = length(centered);
    float edgeFactor = mix(0.28, 1.55, smoothstep(0.12, 0.62, distCenter));
    vec2 sampleVel = vel * edgeFactor;

    vec4 accum = vec4(0.0);
    const int SAMPLES = 13;
    float totalWeight = 0.0;

    for (int i = 0; i < SAMPLES; i++) {
      float t = (float(i) / float(SAMPLES - 1)) - 0.5;
      float w = exp(-t * t * 3.8);
      vec2 sampleUv = clamp(uv + sampleVel * t, vec2(0.001), vec2(0.999));
      accum += texture2D(inputBuffer, sampleUv) * w;
      totalWeight += w;
    }

    outputColor = accum / totalWeight;
  }
`;

class CameraMotionBlurEffectImpl extends Effect {
  constructor() {
    super("CameraMotionBlurEffect", motionBlurFragmentShader, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform<unknown>>([
        ["uVelocity", new THREE.Uniform(new THREE.Vector2(0, 0))],
        ["uStrength", new THREE.Uniform(1.0)],
      ]),
    });
  }

  setVelocity(vx: number, vy: number) {
    const u = this.uniforms.get("uVelocity");
    if (u) {
      (u.value as THREE.Vector2).set(vx, vy);
    }
  }

  setStrength(strength: number) {
    const u = this.uniforms.get("uStrength");
    if (u) {
      u.value = strength;
    }
  }
}

export interface MotionBlurOverrideRef {
  forcedVelocity: [number, number] | null;
}

interface CinematicPostFXProps {
  settings: PostFXSettings;
  focusTarget: [number, number, number];
  worldFocusRange: number;
  motionBlurOverrideRef: MutableRefObject<MotionBlurOverrideRef>;
  /** "draft" disables heavy DoF & Motion Blur for 60fps Live Preview; "production" enables full cinematic PostFX */
  qualityMode?: QualityMode;
}

const INITIAL_DOF_TARGET: [number, number, number] = [0, 1.4, 0.1];

export function CinematicPostFX({
  settings,
  focusTarget,
  worldFocusRange,
  motionBlurOverrideRef,
  qualityMode = "production",
}: CinematicPostFXProps) {
  const isDraft = qualityMode === "draft";
  const { camera } = useThree();
  const dofRef = useRef<any>(null);
  const prevCamPos = useRef(new THREE.Vector3());
  const prevCamDir = useRef(new THREE.Vector3());
  const initialized = useRef(false);
  const smoothedVel = useRef(new THREE.Vector2(0, 0));

  const focusVec = useMemo(() => new THREE.Vector3(...focusTarget), [focusTarget]);
  const characterCenter = useMemo(() => new THREE.Vector3(0, 1.15, 0), []);
  const tempDir = useMemo(() => new THREE.Vector3(), []);
  const tempRight = useMemo(() => new THREE.Vector3(), []);
  const tempUp = useMemo(() => new THREE.Vector3(), []);
  const tempDeltaPos = useMemo(() => new THREE.Vector3(), []);
  const tempDeltaDir = useMemo(() => new THREE.Vector3(), []);

  const motionBlurEffect = useMemo(() => new CameraMotionBlurEffectImpl(), []);

  useFrame((_, rawDelta) => {
    if (isDraft) {
      motionBlurEffect.setVelocity(0, 0);
      motionBlurEffect.setStrength(0);
      return;
    }

    const delta = Math.max(0.004, Math.min(rawDelta, 0.05));
    camera.getWorldDirection(tempDir);

    // Smart adaptive DOF focus:
    // Respect exact animated focusTarget (enables true cinema Rack Focus!) while widening
    // depth-of-field gracefully on medium/wide shots so silhouettes never get edge-bleed halos.
    const dof = dofRef.current;
    if (dof) {
      const camDist = camera.position.distanceTo(focusVec);
      if (dof.target) {
        dof.target.copy(focusVec);
      }
      if (dof.cocMaterial) {
        const adaptiveRange = Math.max(worldFocusRange, 1.15 + camDist * 0.42);
        dof.cocMaterial.worldFocusRange = adaptiveRange;
      }
    }

    if (!initialized.current) {
      prevCamPos.current.copy(camera.position);
      prevCamDir.current.copy(tempDir);
      initialized.current = true;
      return;
    }

    if (!settings.motionBlurEnabled || settings.motionBlurStrength <= 0.001) {
      motionBlurEffect.setVelocity(0, 0);
      motionBlurEffect.setStrength(0);
      prevCamPos.current.copy(camera.position);
      prevCamDir.current.copy(tempDir);
      return;
    }

    const forced = motionBlurOverrideRef.current.forcedVelocity;
    if (forced) {
      motionBlurEffect.setVelocity(forced[0], forced[1]);
      motionBlurEffect.setStrength(settings.motionBlurStrength);
    } else {
      tempDeltaPos.subVectors(camera.position, prevCamPos.current).divideScalar(delta);
      tempDeltaDir.subVectors(tempDir, prevCamDir.current).divideScalar(delta);

      tempRight.crossVectors(tempDir, camera.up).normalize();
      tempUp.crossVectors(tempRight, tempDir).normalize();

      const vx =
        -tempDeltaPos.dot(tempRight) * 0.0055 - tempDeltaDir.dot(tempRight) * 0.025;
      const vy =
        -tempDeltaPos.dot(tempUp) * 0.0055 - tempDeltaDir.dot(tempUp) * 0.025;

      smoothedVel.current.x = THREE.MathUtils.lerp(smoothedVel.current.x, vx, 0.35);
      smoothedVel.current.y = THREE.MathUtils.lerp(smoothedVel.current.y, vy, 0.35);

      motionBlurEffect.setVelocity(smoothedVel.current.x, smoothedVel.current.y);
      motionBlurEffect.setStrength(settings.motionBlurStrength);
    }

    prevCamPos.current.copy(camera.position);
    prevCamDir.current.copy(tempDir);
  });

  if (isDraft) {
    return (
      <EffectComposer multisampling={0}>
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    );
  }

  return (
    <EffectComposer multisampling={4}>
      <DepthOfField
        ref={dofRef}
        target={INITIAL_DOF_TARGET}
        worldFocusRange={1.6}
        bokehScale={settings.dofEnabled ? settings.bokehScale : 0}
        resolutionScale={0.72}
      />
      <Bloom
        mipmapBlur
        luminanceThreshold={1.12}
        luminanceSmoothing={0.22}
        intensity={settings.bloomIntensity}
        radius={0.62}
      />
      <primitive object={motionBlurEffect} />
      <Vignette
        eskil={false}
        offset={0.28}
        darkness={settings.vignetteDarkness * 0.78}
      />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
