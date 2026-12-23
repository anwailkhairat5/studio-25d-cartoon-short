import { MutableRefObject, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { Character25D, LipSyncLiveSignal } from "./Character25D";
import { SneezeBreakawaySet } from "./sets/SneezeBreakawaySet";
import { SkyDome } from "./sets/SkyDome";
import { VolumetricSmoke3D } from "./vfx/VolumetricSmoke3D";
import { MotionBlurOverrideRef } from "./CinematicPostFX";
import { evaluateCameraChoreography } from "../utils/cameraChoreography";
import {
  evaluateSneezeCharacterAtFrame,
  getSneezeShotAtFrame,
  SNEEZE_FPS,
} from "../story/sneezeStory";

interface SneezeFilmSceneProps {
  frame: number;
  motionBlurOverrideRef: MutableRefObject<MotionBlurOverrideRef>;
}

export function SneezeFilmScene({ frame, motionBlurOverrideRef }: SneezeFilmSceneProps) {
  const { camera, scene } = useThree();
  const { shot, progress } = useMemo(() => getSneezeShotAtFrame(frame), [frame]);
  const charState = useMemo(() => evaluateSneezeCharacterAtFrame(frame), [frame]);
  const storyTime = frame / SNEEZE_FPS;
  const silentLipRef = useRef<LipSyncLiveSignal>({
    volume: 0,
    spectralCentroid: 0.5,
    activeViseme: "closed",
  });
  const lookTargetVec = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const bgHex = frame < 270 ? "#e6dacb" : "#9dcbf0";
    if (!scene.background || !(scene.background instanceof THREE.Color)) {
      scene.background = new THREE.Color(bgHex);
    } else {
      scene.background.set(bgHex);
    }
    const fogNear = frame < 270 ? 8 : 22;
    const fogFar = frame < 270 ? 24 : 95;
    if (!scene.fog || !(scene.fog instanceof THREE.Fog)) {
      scene.fog = new THREE.Fog(bgHex, fogNear, fogFar);
    } else {
      scene.fog.color.set(bgHex);
      scene.fog.near = fogNear;
      scene.fog.far = fogFar;
    }

    const choreo = evaluateCameraChoreography({
      movementType: shot.cameraStyle,
      progress,
      totalShotFrames: Math.max(1, shot.endFrame - shot.startFrame),
      storyTime,
      frame,
      cameraStart: shot.cameraStart,
      cameraEnd: shot.cameraEnd,
      targetStart: shot.targetStart,
      targetEnd: shot.targetEnd,
      fovStart: shot.fovStart,
      fovEnd: shot.fovEnd,
      orbitDeg: shot.orbitDeg,
      impactFrame: shot.impactFrame,
      shakeIntensity: shot.shakeIntensity,
      speedRamp: shot.speedRamp,
      motionBlurEnabled: true,
    });

    camera.position.set(choreo.position[0], choreo.position[1], choreo.position[2]);
    lookTargetVec.set(choreo.target[0], choreo.target[1], choreo.target[2]);
    camera.lookAt(lookTargetVec);

    if (camera instanceof THREE.PerspectiveCamera) {
      if (Math.abs(camera.fov - choreo.fov) > 0.01) {
        camera.fov = choreo.fov;
        camera.updateProjectionMatrix();
      }
    }

    motionBlurOverrideRef.current.forcedVelocity = choreo.forcedVelocity;
  });

  const smokeActive = charState.smokeBurstFrame !== null;
  const smokeY = 1.38 * charState.uniformScale;
  const smokeZ = 0.45 * charState.uniformScale;

  return (
    <group>
      {/* HDRI-style Environment IBL via Lightformers (100% offline/portable) */}
      <Environment resolution={128} environmentIntensity={0.48}>
        <Lightformer form="rect" intensity={2.0} position={[0, 8, 4]} scale={[12, 5, 1]} color="#fff7ea" />
        <Lightformer form="circle" intensity={1.5} position={[-5, 4, 2]} scale={4} color="#c5e0ff" />
        <Lightformer form="circle" intensity={1.6} position={[5, 4, -4]} scale={4} color="#ffdfa8" />
      </Environment>

      {/* Three-Point Cinematic Lighting + Soft Shadows */}
      <hemisphereLight args={["#e8f3ff", "#78695a", 0.92]} />
      <directionalLight
        position={[12, 24, 14]}
        intensity={2.2}
        color="#fff6e6"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={26}
        shadow-camera-bottom={-6}
        shadow-camera-near={1}
        shadow-camera-far={75}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
      />
      {/* Fill Light */}
      <directionalLight position={[-10, 8, 10]} intensity={0.68} color="#cbe2ff" />
      {/* Rim Light */}
      <directionalLight position={[-4, 14, -12]} intensity={1.25} color="#ffe3b5" />

      {frame >= 270 && <SkyDome preset="daytime" storyTime={storyTime} />}

      <SneezeBreakawaySet frame={frame} storyTime={storyTime} />

      <ContactShadows
        position={[0, 0.006, 0]}
        opacity={0.34}
        scale={Math.max(8, 3.8 * charState.uniformScale)}
        blur={2.1}
        far={4 * charState.uniformScale}
        frames={1}
      />

      {/* Hero Adult Male Character scaled dynamically 1x -> 2x -> 4x -> 8x -> 16x with squash & stretch */}
      <group
        position={[0, 0, 0]}
        scale={[charState.scaleX, charState.scaleY, charState.scaleZ]}
      >
        <Character25D
          control={{
            expression: charState.expression,
            pose: charState.pose,
            autoBlink: true,
            eyeGazeX: charState.eyeGazeX,
            eyeGazeY: charState.eyeGazeY,
            mouthOverride: charState.mouthOverride,
            lipSyncMode: "off",
            joints: charState.joints,
          }}
          lipSyncRef={silentLipRef}
          variant="raka"
          deterministicTime={storyTime}
          suppressComicPop={false}
        />
      </group>

      {/* Procedural Volumetric Sneeze Puff / Shockwave */}
      <VolumetricSmoke3D
        preset={charState.uniformScale >= 8 ? "explosion_smoke" : "impact_smoke"}
        enabled={smokeActive}
        position={[0, smokeY, smokeZ]}
        scale={[
          1.4 * Math.max(1, charState.uniformScale * 0.45),
          1.1 * Math.max(1, charState.uniformScale * 0.45),
          1.4 * Math.max(1, charState.uniformScale * 0.45),
        ]}
        deterministicTime={storyTime}
        startTime={(charState.smokeBurstFrame ?? frame) / SNEEZE_FPS}
        opacity={0.58}
        qualityProfile="balanced"
      />
    </group>
  );
}
