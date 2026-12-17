import { useEffect, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { CharacterGirl25D } from "./CharacterGirl25D";
import { CatCharacter25D } from "./CatCharacter25D";
import { LipSyncLiveSignal } from "./Character25D";
import { VolumetricSmoke3D } from "./vfx/VolumetricSmoke3D";
import { ConditionalPlanarReflection } from "./vfx/ConditionalPlanarReflection";
import { POSE_PRESETS } from "../presets/shots";
import { SmokePresetId } from "../config/studioConfig";

declare global {
  interface Window {
    __VFX_READY?: boolean;
    __SET_VFX_CASE?: (idx: number) => Promise<number>;
  }
}

interface VfxTestCase {
  label: string;
  preset: SmokePresetId;
  time: number;
  reflection: boolean;
  bg: string;
}

const CASES: VfxTestCase[] = [
  { label: "rising_smoke_t1", preset: "rising_smoke", time: 1.4, reflection: false, bg: "#1b2232" },
  { label: "rising_smoke_t2", preset: "rising_smoke", time: 2.6, reflection: false, bg: "#1b2232" },
  { label: "rolling_ground_wet_refl", preset: "rolling_ground_smoke", time: 2.0, reflection: true, bg: "#141a28" },
  { label: "explosion_smoke_burst", preset: "explosion_smoke", time: 1.2, reflection: false, bg: "#1d181a" },
  { label: "magical_smoke_wet_refl", preset: "magical_smoke", time: 2.2, reflection: true, bg: "#16162b" },
];

function VfxCameraRig() {
  const { camera } = useThree();
  useEffect(() => {
    camera.position.set(0.05, 1.32, 4.55);
    camera.lookAt(0.0, 0.78, 0.0);
  }, [camera]);
  return null;
}

/**
 * Lightweight QA verification harness (`/?mode=vfxtest&render=1`) for inspecting
 * VolumetricSmoke3D presets & ConditionalPlanarReflection on real GPU before publishing skill upgrades.
 */
export function VfxShowcasePlayer() {
  const [caseState, setCaseState] = useState({ idx: 0, seq: 0 });
  const resolveRef = useRef<(() => void) | null>(null);
  const silentLipRef = useRef<LipSyncLiveSignal>({ volume: 0, spectralCentroid: 0.5, activeViseme: "closed" });

  useEffect(() => {
    window.__SET_VFX_CASE = (idx: number) =>
      new Promise<number>((resolve) => {
        resolveRef.current = () => requestAnimationFrame(() => resolve(idx));
        setCaseState((prev) => ({ idx, seq: prev.seq + 1 }));
      });
    setTimeout(() => {
      window.__VFX_READY = true;
    }, 300);
    return () => {
      delete window.__SET_VFX_CASE;
    };
  }, []);

  useEffect(() => {
    if (resolveRef.current) {
      const fn = resolveRef.current;
      resolveRef.current = null;
      fn();
    }
  }, [caseState]);

  const active = CASES[caseState.idx] ?? CASES[0];

  return (
    <div style={{ position: "fixed", inset: 0, background: active.bg }}>
      <Canvas shadows dpr={1} camera={{ position: [0.05, 1.32, 4.55], fov: 36 }} gl={{ antialias: true, preserveDrawingBuffer: true }}>
        <VfxCameraRig />
        <color attach="background" args={[active.bg]} />
        <Environment resolution={128} environmentIntensity={0.42}>
          <Lightformer form="rect" intensity={1.8} position={[0, 6, 2]} scale={[8, 4, 1]} color="#d6e4ff" />
          <Lightformer form="circle" intensity={1.6} position={[4, 3, -2]} scale={3} color="#ffd59e" />
        </Environment>
        <hemisphereLight args={["#9eb8e2", "#3a3430", 0.72]} />
        <directionalLight position={[3.5, 5.2, 3.0]} intensity={2.0} color="#ffe9c8" castShadow />
        <directionalLight position={[-2.5, 2.8, -3.2]} intensity={1.5} color="#ffd3a0" />

        {/* Matte ground base */}
        <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[12, 12]} />
          <meshStandardMaterial color="#272c38" roughness={0.86} />
        </mesh>

        {/* Conditional Planar Reflection ONLY when wet floor case is active! */}
        <ConditionalPlanarReflection
          enabled={active.reflection}
          position={[0, 0.004, 0.1]}
          size={[6.5, 6.5]}
          opacity={0.32}
          radialMask={true}
          qualityProfile="balanced"
        />

        <ContactShadows position={[0, 0.008, 0]} opacity={0.36} scale={8} blur={2.1} far={3} frames={1} />

        {/* Approved Hero Cast preserved 100% */}
        <CharacterGirl25D
          control={{
            expression: "neutral",
            pose: "relaxed",
            autoBlink: true,
            eyeGazeX: 0.15,
            eyeGazeY: 0.0,
            mouthOverride: null,
            lipSyncMode: "off",
            joints: POSE_PRESETS.relaxed,
          }}
          lipSyncRef={silentLipRef}
          position={[-0.48, 0, 0.25]}
          rotation={[0, 0.3, 0]}
          variant="mila"
          deterministicTime={active.time}
          suppressComicPop={true}
        />
        <CatCharacter25D
          variant="roki"
          pose="sitting"
          expression="curious"
          lipSyncRef={silentLipRef}
          position={[0.42, 0, 0.45]}
          rotation={[0, -0.35, 0]}
          deterministicTime={active.time}
        />

        {/* Procedural Volumetric Layered Smoke Volume */}
        <VolumetricSmoke3D
          preset={active.preset}
          enabled={true}
          position={active.preset === "rolling_ground_smoke" ? [0, 0.42, -0.65] : [0.05, 1.25, -0.85]}
          scale={active.preset === "rolling_ground_smoke" ? [3.6, 1.15, 2.2] : [2.3, 2.3, 1.6]}
          deterministicTime={active.time}
          startTime={0}
          qualityProfile="balanced"
        />
      </Canvas>
    </div>
  );
}
