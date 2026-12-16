import { MutableRefObject, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Character25D, LipSyncLiveSignal } from "./Character25D";
import { CharacterGirl25D } from "./CharacterGirl25D";
import { POSE_PRESETS } from "../presets/shots";
import { CharacterControlState } from "../types/studio";
import { getActiveStoryBeat, StoryBeat } from "../story/cityStory";
import { MotionBlurOverrideRef } from "./CinematicPostFX";

interface StoryDirectorSceneProps {
  storyTimeRef: MutableRefObject<number>;
  activeBeat: StoryBeat;
  isPlaying: boolean;
  freeOrbit: boolean;
  motionBlurOverrideRef: MutableRefObject<MotionBlurOverrideRef>;
}

function easeInOut(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export function StoryDirectorScene({
  storyTimeRef,
  activeBeat,
  isPlaying,
  freeOrbit,
  motionBlurOverrideRef,
}: StoryDirectorSceneProps) {
  const { camera } = useThree();
  const boyGroupRef = useRef<THREE.Group>(null);
  const girlGroupRef = useRef<THREE.Group>(null);

  const boyLipSyncRef = useRef<LipSyncLiveSignal>({
    volume: 0,
    spectralCentroid: 0.5,
    activeViseme: "neutral",
  });
  const girlLipSyncRef = useRef<LipSyncLiveSignal>({
    volume: 0,
    spectralCentroid: 0.5,
    activeViseme: "neutral",
  });

  const camPos = useMemo(() => new THREE.Vector3(), []);
  const camTarget = useMemo(() => new THREE.Vector3(), []);

  const boyControl = useMemo<CharacterControlState>(
    () => ({
      expression: activeBeat.boy.expression,
      pose: activeBeat.boy.pose,
      autoBlink: true,
      eyeGazeX: activeBeat.boy.gazeX,
      eyeGazeY: activeBeat.boy.gazeY,
      mouthOverride: null,
      lipSyncMode: activeBeat.boy.speaking ? "simulated" : "off",
      joints: {
        ...POSE_PRESETS[activeBeat.boy.pose],
        headYaw: activeBeat.boy.headYaw,
        headPitch: activeBeat.boy.headPitch,
      },
    }),
    [activeBeat]
  );

  const girlControl = useMemo<CharacterControlState>(
    () => ({
      expression: activeBeat.girl.expression,
      pose: activeBeat.girl.pose,
      autoBlink: true,
      eyeGazeX: activeBeat.girl.gazeX,
      eyeGazeY: activeBeat.girl.gazeY,
      mouthOverride: null,
      lipSyncMode: activeBeat.girl.speaking ? "simulated" : "off",
      joints: {
        ...POSE_PRESETS[activeBeat.girl.pose],
        headYaw: activeBeat.girl.headYaw,
        headPitch: activeBeat.girl.headPitch,
      },
    }),
    [activeBeat]
  );

  useEffect(() => {
    // Snap camera immediately on shot cut so cuts feel crisp & cinematic!
    if (!freeOrbit) {
      const { beat, progress } = getActiveStoryBeat(storyTimeRef.current);
      const e = easeInOut(progress);
      camera.position.set(
        THREE.MathUtils.lerp(beat.cameraStart[0], beat.cameraEnd[0], e),
        THREE.MathUtils.lerp(beat.cameraStart[1], beat.cameraEnd[1], e),
        THREE.MathUtils.lerp(beat.cameraStart[2], beat.cameraEnd[2], e)
      );
      camTarget.set(
        THREE.MathUtils.lerp(beat.targetStart[0], beat.targetEnd[0], e),
        THREE.MathUtils.lerp(beat.targetStart[1], beat.targetEnd[1], e),
        THREE.MathUtils.lerp(beat.targetStart[2], beat.targetEnd[2], e)
      );
      camera.lookAt(camTarget);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = THREE.MathUtils.lerp(beat.fovStart, beat.fovEnd, e);
        camera.updateProjectionMatrix();
      }
    }
  }, [activeBeat.id, camera, camTarget, freeOrbit, storyTimeRef]);

  useFrame((state) => {
    const t = storyTimeRef.current;
    const { beat, progress } = getActiveStoryBeat(t);
    const e = easeInOut(progress);
    const clockT = state.clock.elapsedTime;

    // 1. Update Character World Positions & Facing smoothly along beat path
    if (boyGroupRef.current) {
      boyGroupRef.current.position.set(
        THREE.MathUtils.lerp(beat.boy.posStart[0], beat.boy.posEnd[0], e),
        THREE.MathUtils.lerp(beat.boy.posStart[1], beat.boy.posEnd[1], e),
        THREE.MathUtils.lerp(beat.boy.posStart[2], beat.boy.posEnd[2], e)
      );
      boyGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        boyGroupRef.current.rotation.y,
        beat.boy.rotY,
        0.16
      );
    }

    if (girlGroupRef.current) {
      girlGroupRef.current.position.set(
        THREE.MathUtils.lerp(beat.girl.posStart[0], beat.girl.posEnd[0], e),
        THREE.MathUtils.lerp(beat.girl.posStart[1], beat.girl.posEnd[1], e),
        THREE.MathUtils.lerp(beat.girl.posStart[2], beat.girl.posEnd[2], e)
      );
      girlGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        girlGroupRef.current.rotation.y,
        beat.girl.rotY,
        0.16
      );
    }

    // 2. Drive lively per-character lip-sync cadence for whichever character is speaking!
    const speakingEnvelope =
      (Math.sin(clockT * 14.2) * 0.45 +
        Math.sin(clockT * 22.0 + 1.3) * 0.35 +
        Math.cos(clockT * 8.1) * 0.2 +
        1.0) *
      0.5 *
      (progress > 0.06 && progress < 0.92 ? 0.92 : 0.05);
    const centroid =
      (Math.sin(clockT * 5.6) * 0.5 + 0.5) * 0.65 + (Math.cos(clockT * 11.2) * 0.5 + 0.5) * 0.35;

    boyLipSyncRef.current.volume = beat.boy.speaking && isPlaying ? speakingEnvelope : beat.boy.speaking ? 0.45 : 0;
    boyLipSyncRef.current.spectralCentroid = centroid;

    girlLipSyncRef.current.volume = beat.girl.speaking && isPlaying ? speakingEnvelope : beat.girl.speaking ? 0.45 : 0;
    girlLipSyncRef.current.spectralCentroid = 1.0 - centroid * 0.7;

    // 3. Drive smooth cinematic camera choreography when Orbit is off
    if (!freeOrbit) {
      camPos.set(
        THREE.MathUtils.lerp(beat.cameraStart[0], beat.cameraEnd[0], e),
        THREE.MathUtils.lerp(beat.cameraStart[1], beat.cameraEnd[1], e),
        THREE.MathUtils.lerp(beat.cameraStart[2], beat.cameraEnd[2], e)
      );
      camTarget.set(
        THREE.MathUtils.lerp(beat.targetStart[0], beat.targetEnd[0], e),
        THREE.MathUtils.lerp(beat.targetStart[1], beat.targetEnd[1], e),
        THREE.MathUtils.lerp(beat.targetStart[2], beat.targetEnd[2], e)
      );
      camera.position.lerp(camPos, 0.22);
      camera.lookAt(camTarget);

      if (camera instanceof THREE.PerspectiveCamera) {
        const nextFov = THREE.MathUtils.lerp(beat.fovStart, beat.fovEnd, e);
        if (Math.abs(camera.fov - nextFov) > 0.01) {
          camera.fov = nextFov;
          camera.updateProjectionMatrix();
        }
      }

      if (beat.motionBlur > 0.05 && isPlaying) {
        motionBlurOverrideRef.current.forcedVelocity = [0.012 * beat.motionBlur, -0.0012];
      } else {
        motionBlurOverrideRef.current.forcedVelocity = null;
      }
    }
  });

  return (
    <group name="StoryCastActors">
      <group ref={boyGroupRef} position={activeBeat.boy.posStart} rotation={[0, activeBeat.boy.rotY, 0]}>
        <Character25D control={boyControl} lipSyncRef={boyLipSyncRef} />
      </group>
      <group ref={girlGroupRef} position={activeBeat.girl.posStart} rotation={[0, activeBeat.girl.rotY, 0]}>
        <CharacterGirl25D control={girlControl} lipSyncRef={girlLipSyncRef} />
      </group>
    </group>
  );
}
