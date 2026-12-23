import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Character25D, LipSyncLiveSignal } from "./Character25D";
import { CharacterGirl25D } from "./CharacterGirl25D";
import { POSE_PRESETS } from "../presets/shots";

declare global {
  interface Window {
    __PORTRAIT_READY?: boolean;
  }
}

function PortraitCamera({ pos, target }: { pos: [number, number, number]; target: [number, number, number] }) {
  const { camera } = useThree();
  useEffect(() => {
    camera.position.set(...pos);
    camera.lookAt(...target);
  }, [camera, pos, target]);
  return null;
}

function createStudioGradientTexture(innerHex: string, outerHex: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(256, 230, 30, 256, 256, 360);
  grad.addColorStop(0, innerHex);
  grad.addColorStop(0.65, outerHex);
  grad.addColorStop(1, "#12151f");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function PortraitBackdrop({ isGirl }: { isGirl: boolean }) {
  const { scene } = useThree();
  const bg = isGirl ? "#1e1624" : "#141a26";
  const gradTex = useMemo(
    () => createStudioGradientTexture(isGirl ? "#57324e" : "#2f4463", isGirl ? "#281b2e" : "#192233"),
    [isGirl]
  );

  useEffect(() => {
    scene.background = new THREE.Color(bg);
    return () => gradTex.dispose();
  }, [scene, bg, gradTex]);

  return (
    <mesh position={[0, 1.45, -2.8]}>
      <planeGeometry args={[12, 12]} />
      <meshBasicMaterial map={gradTex} />
    </mesh>
  );
}

/**
 * Clean 1:1 Studio Bust / Chest-Up Profile Portrait Renderer (Circular-Avatar Safe!)
 * URL:
 *   /?mode=portrait&char=raka
 *   /?mode=portrait&char=mila
 */
export function ProfilePortraitRenderer({ charId = "raka" }: { charId?: "raka" | "mila" }) {
  const isGirl = charId === "mila";
  const silentLipRef = useRef<LipSyncLiveSignal>({
    volume: 0,
    spectralCentroid: 0.5,
    activeViseme: "closed",
  });

  useEffect(() => {
    const t = setTimeout(() => {
      window.__PORTRAIT_READY = true;
    }, 450);
    return () => clearTimeout(t);
  }, []);

  // Generous circular-avatar framing: chest-up bust portrait with clean headroom above hair/bow
  const camPos: [number, number, number] = isGirl ? [-0.34, 1.4, 1.98] : [0.34, 1.5, 2.04];
  const camTarget: [number, number, number] = isGirl ? [0.0, 1.38, 0.04] : [0.0, 1.48, 0.04];

  const joints = useMemo(
    () => ({
      ...POSE_PRESETS.relaxed,
      headYaw: isGirl ? -0.09 : 0.09,
      headPitch: -0.02,
      headRoll: isGirl ? 0.035 : -0.03,
    }),
    [isGirl]
  );

  return (
    <div style={{ position: "fixed", inset: 0, background: isGirl ? "#1e1624" : "#141a26" }}>
      <Canvas
        shadows
        dpr={1}
        camera={{ position: camPos, fov: 32, near: 0.1, far: 30 }}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
      >
        <PortraitCamera pos={camPos} target={camTarget} />
        <PortraitBackdrop isGirl={isGirl} />

        {/* Studio IBL Environment */}
        <Environment resolution={128} environmentIntensity={0.56}>
          <Lightformer form="rect" intensity={2.2} position={[0, 4, 3]} scale={[6, 3, 1]} color="#fff7eb" />
          <Lightformer
            form="circle"
            intensity={1.8}
            position={isGirl ? [-3, 2, -1] : [3, 2, -1]}
            scale={3}
            color={isGirl ? "#ffb8d4" : "#9dc8ff"}
          />
        </Environment>

        {/* Three-Point Portrait Lighting */}
        <hemisphereLight args={["#eaf2ff", "#4a403a", 0.8]} />
        <directionalLight
          position={isGirl ? [-2.2, 2.8, 2.6] : [2.2, 2.8, 2.6]}
          intensity={2.05}
          color="#fff4e4"
          castShadow
        />
        <directionalLight
          position={isGirl ? [2.6, 1.8, 2.0] : [-2.6, 1.8, 2.0]}
          intensity={0.75}
          color="#cbe0ff"
        />
        {/* Crisp Rim Light separating hair & shoulders from dark studio background */}
        <directionalLight
          position={isGirl ? [1.2, 2.6, -2.4] : [-1.2, 2.6, -2.4]}
          intensity={1.85}
          color={isGirl ? "#ffc4df" : "#a8d0ff"}
        />

        {isGirl ? (
          <CharacterGirl25D
            control={{
              expression: "neutral",
              pose: "relaxed",
              autoBlink: false,
              eyeGazeX: -0.14,
              eyeGazeY: 0.04,
              mouthOverride: "smile",
              lipSyncMode: "off",
              joints,
            }}
            lipSyncRef={silentLipRef}
            variant="mila"
            rotation={[0, -0.15, 0]}
            deterministicTime={1.2}
            suppressComicPop={true}
          />
        ) : (
          <Character25D
            control={{
              expression: "neutral",
              pose: "relaxed",
              autoBlink: false,
              eyeGazeX: 0.14,
              eyeGazeY: 0.04,
              mouthOverride: "smile",
              lipSyncMode: "off",
              joints,
            }}
            lipSyncRef={silentLipRef}
            variant="raka"
            rotation={[0, 0.15, 0]}
            deterministicTime={1.2}
            suppressComicPop={true}
          />
        )}

        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur luminanceThreshold={1.12} luminanceSmoothing={0.22} intensity={0.36} radius={0.55} />
          <Vignette eskil={false} offset={0.32} darkness={0.34} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
