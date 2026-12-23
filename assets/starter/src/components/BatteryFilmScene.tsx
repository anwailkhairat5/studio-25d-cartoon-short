import { MutableRefObject, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { Character25D, LipSyncLiveSignal } from "./Character25D";
import { CharacterGirl25D } from "./CharacterGirl25D";
import { TrainStationScene } from "./sets/TrainStationScene";
import { SkyDome } from "./sets/SkyDome";
import { BatteryIcon3D } from "./props/BatteryIcon3D";
import { AtmosphericParticles } from "./sets/AtmosphericParticles";
import { MotionBlurOverrideRef } from "./CinematicPostFX";
import { evaluateCameraChoreography } from "../utils/cameraChoreography";
import { POSE_PRESETS } from "../presets/shots";
import {
  BATTERY_FPS,
  getBatteryShotAtFrame,
} from "../story/batteryStory";
import { MouthViseme } from "../types/studio";

export interface BatteryAudioEnvData {
  fps: number;
  duration: number;
  totalFrames: number;
  envelope: number[];
  centroids?: number[];
  visemes?: MouthViseme[];
}

interface BatteryFilmSceneProps {
  frame: number;
  audioEnv: BatteryAudioEnvData | null;
  motionBlurOverrideRef: MutableRefObject<MotionBlurOverrideRef>;
}

function isInRange(frame: number, s: number, e: number): boolean {
  return frame >= s && frame <= e;
}

function computeTalkBlend(frame: number, s: number, e: number): number {
  if (frame >= s && frame <= e) return 1.0;
  if (frame >= s - 8 && frame < s) return (frame - (s - 8)) / 8;
  if (frame > e && frame <= e + 12) return 1 - (frame - e) / 12;
  return 0;
}

export function BatteryFilmScene({
  frame,
  audioEnv,
  motionBlurOverrideRef,
}: BatteryFilmSceneProps) {
  const { camera, scene } = useThree();
  const { shot, progress } = useMemo(() => getBatteryShotAtFrame(frame), [frame]);
  const storyTime = frame / BATTERY_FPS;
  const lookTargetVec = useMemo(() => new THREE.Vector3(), []);

  const envIdx = Math.min(frame, Math.max(0, (audioEnv?.envelope?.length || 1) - 1));
  const audioVolume = audioEnv?.envelope?.[envIdx] ?? 0;
  const audioCentroid = audioEnv?.centroids?.[envIdx] ?? 0.5;
  const audioViseme: MouthViseme = audioEnv?.visemes?.[envIdx] ?? "closed";

  const rakaSpeaking = isInRange(frame, 637, 760);
  const kakekSpeaking = isInRange(frame, 1042, 1076);

  const rakaLipRef = useRef<LipSyncLiveSignal>({ volume: 0, spectralCentroid: 0.5, activeViseme: "closed" });
  const kakekLipRef = useRef<LipSyncLiveSignal>({ volume: 0, spectralCentroid: 0.5, activeViseme: "closed" });
  const silentLipRef = useRef<LipSyncLiveSignal>({ volume: 0, spectralCentroid: 0.5, activeViseme: "closed" });

  rakaLipRef.current = rakaSpeaking
    ? { volume: audioVolume, spectralCentroid: audioCentroid, activeViseme: audioViseme }
    : { volume: 0, spectralCentroid: 0.5, activeViseme: "closed" };
  kakekLipRef.current = kakekSpeaking
    ? { volume: audioVolume, spectralCentroid: audioCentroid, activeViseme: audioViseme }
    : { volume: 0, spectralCentroid: 0.5, activeViseme: "closed" };

  useFrame(() => {
    const bgHex = frame >= 1450 ? "#f2c59d" : "#cdddf0";
    if (!scene.background || !(scene.background instanceof THREE.Color)) {
      scene.background = new THREE.Color(bgHex);
    } else {
      scene.background.set(bgHex);
    }
    if (!scene.fog || !(scene.fog instanceof THREE.Fog)) {
      scene.fog = new THREE.Fog(bgHex, 12, 42);
    } else {
      scene.fog.color.set(bgHex);
      scene.fog.near = 12;
      scene.fog.far = 42;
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

  // Dynamic Battery Percentages!
  // Kakek: 1% -> (transfer f820..980 -> 15%) -> (hug surge f1450..1535 -> 100%)
  let kakekPct = 1;
  if (frame >= 820 && frame < 980) {
    kakekPct = 1 + 14 * ((frame - 820) / 160);
  } else if (frame >= 980 && frame < 1450) {
    kakekPct = 15;
  } else if (frame >= 1450 && frame < 1535) {
    kakekPct = 15 + 85 * ((frame - 1450) / 85);
  } else if (frame >= 1535) {
    kakekPct = 100;
  }

  // Raka: 75% -> (transfer f820..980 -> 61%)
  let rakaPct = 75;
  if (frame >= 820 && frame < 980) {
    rakaPct = 75 - 14 * ((frame - 820) / 160);
  } else if (frame >= 980) {
    rakaPct = 61;
  }

  // Actor positions & blocking
  // Raka walks from [0.25, 0, 0.2] to [-0.48, 0, 0.58] during S04 (f490..615)
  const walkP = frame < 490 ? 0 : frame >= 615 ? 1 : (frame - 490) / 125;
  const walkEase = 1 - Math.pow(1 - walkP, 2.0);
  const rakaX = THREE.MathUtils.lerp(0.25, -0.52, walkEase);
  const rakaZ = THREE.MathUtils.lerp(0.2, 0.62, walkEase);
  const rakaRotY = frame < 486 ? 0.15 : -1.15;

  // Granddaughter sprints from train doorway [0.0, 0, -2.8] to Kakek [-1.05, 0, 0.72] during S09 (f1265..1390)
  const girlVisible = frame >= 1255;
  const runP = frame < 1265 ? 0 : frame >= 1390 ? 1 : (frame - 1265) / 125;
  const runEase = 1 - Math.pow(1 - runP, 1.8);
  const girlX = THREE.MathUtils.lerp(-0.1, -1.02, runEase);
  const girlZ = THREE.MathUtils.lerp(-2.8, 0.72, runEase);
  const isHugging = frame >= 1390;

  // Energy transfer particles during S06 (f820..980)
  const transferActive = frame >= 820 && frame <= 980;
  const transferPhase = transferActive ? (frame - 820) / 160 : 0;

  return (
    <group>
      {/* HDRI-style IBL Environment */}
      <Environment resolution={128} environmentIntensity={0.48}>
        <Lightformer form="rect" intensity={1.9} position={[0, 6, 3]} scale={[12, 4, 1]} color="#fff5e6" />
        <Lightformer form="circle" intensity={1.5} position={[-5, 3, 2]} scale={4} color="#ffd5a6" />
        <Lightformer form="circle" intensity={1.3} position={[5, 4, -3]} scale={4} color="#c2ddff" />
      </Environment>

      {/* Three-Point Morning -> Golden Reunion Lighting */}
      <hemisphereLight args={["#e4efff", "#7a7066", 0.92]} />
      <directionalLight
        position={[7.5, 9.5, 5.2]}
        intensity={frame >= 1450 ? 2.45 : 2.1}
        color={frame >= 1450 ? "#ffd9a8" : "#fff4e2"}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
      />
      <directionalLight position={[-5, 4, 4]} intensity={0.68} color="#c8e0ff" />
      <directionalLight position={[-2, 4.5, -5]} intensity={1.35} color="#ffd8a6" />

      <SkyDome preset={frame >= 1450 ? "goldenHour" : "daytime"} storyTime={storyTime} />
      <TrainStationScene frame={frame} storyTime={storyTime} />
      <AtmosphericParticles preset={frame >= 1450 ? "golden_dust" : "sunlit_dust"} deterministicTime={storyTime} />
      <ContactShadows position={[0, 0.006, 0]} opacity={0.34} scale={12} blur={2.1} far={3.5} frames={1} />

      {/* Background Commuters (80% & 50% contrast) */}
      <group position={[1.15, 0, -0.25]} rotation={[0, -0.35, 0]}>
        <CharacterGirl25D
          control={{
            expression: "neutral",
            pose: "relaxed",
            autoBlink: true,
            eyeGazeX: 0,
            eyeGazeY: 0,
            mouthOverride: null,
            lipSyncMode: "off",
            joints: POSE_PRESETS.relaxed,
          }}
          lipSyncRef={silentLipRef}
          variant="sahabat"
          deterministicTime={storyTime}
          blinkOffset={1.2}
          suppressComicPop={true}
        />
        <BatteryIcon3D percent={80} position={[0, 1.94, 0]} storyTime={storyTime} scale={0.82} />
      </group>

      <group position={[2.25, 0, 0.1]} rotation={[0, 0.25, 0]}>
        <Character25D
          control={{
            expression: "neutral",
            pose: "relaxed",
            autoBlink: true,
            eyeGazeX: 0,
            eyeGazeY: 0,
            mouthOverride: null,
            lipSyncMode: "off",
            joints: POSE_PRESETS.relaxed,
          }}
          lipSyncRef={silentLipRef}
          variant="flower_boy"
          deterministicTime={storyTime}
          blinkOffset={2.7}
          suppressComicPop={true}
        />
        <BatteryIcon3D percent={50} position={[0, 1.98, 0]} storyTime={storyTime} scale={0.82} />
      </group>

      {/* Hero Protagonist: Raka */}
      <group position={[rakaX, 0, rakaZ]} rotation={[0, rakaRotY, 0]}>
        <Character25D
          control={{
            expression: frame >= 1450 ? "happy" : frame >= 270 && frame < 780 ? "sad" : "neutral",
            pose: frame >= 490 && frame < 615 ? "stride" : transferActive ? "explaining" : "relaxed",
            autoBlink: true,
            eyeGazeX: frame < 266 ? 0.25 : 0.0,
            eyeGazeY: 0.0,
            mouthOverride: null,
            lipSyncMode: rakaSpeaking ? "simulated" : "off",
            joints: transferActive
              ? {
                  ...POSE_PRESETS.relaxed,
                  rightShoulderPitch: 0.72,
                  rightElbowFlex: 0.65,
                  rightElbowInward: 0.25,
                }
              : POSE_PRESETS.relaxed,
          }}
          lipSyncRef={rakaLipRef}
          variant="raka"
          deterministicTime={storyTime}
          blinkOffset={0.4}
          talkStyle="warm"
          talkBlend={computeTalkBlend(frame, 637, 760)}
          suppressComicPop={true}
        />
        <BatteryIcon3D percent={rakaPct} position={[0, 1.98, 0]} storyTime={storyTime} scale={0.86} />
      </group>

      {/* Kakek (Elderly Man with 1% -> 15% -> 100% Battery) */}
      <group position={[-1.35, 0, 0.85]} rotation={[0, isHugging ? 0.65 : 1.05, 0]}>
        <Character25D
          control={{
            expression: isHugging ? "happy" : frame >= 790 ? "loving" : "sad",
            pose: isHugging ? "hugging" : "relaxed",
            autoBlink: true,
            eyeGazeX: 0,
            eyeGazeY: isHugging ? -0.18 : 0.0,
            mouthOverride: null,
            lipSyncMode: kakekSpeaking ? "simulated" : "off",
            joints: transferActive
              ? {
                  ...POSE_PRESETS.relaxed,
                  leftShoulderPitch: 0.68,
                  leftElbowFlex: 0.6,
                  leftElbowInward: 0.22,
                }
              : POSE_PRESETS.relaxed,
          }}
          lipSyncRef={kakekLipRef}
          variant="ayah"
          heldProp={frame < 780 ? "envelope" : "none"}
          deterministicTime={storyTime}
          blinkOffset={1.9}
          talkStyle="quiet"
          talkBlend={computeTalkBlend(frame, 1042, 1076)}
          suppressComicPop={true}
        />
        <BatteryIcon3D percent={kakekPct} position={[0, 2.04, 0]} storyTime={storyTime} scale={0.88} />
      </group>

      {/* Granddaughter running from train into hug! */}
      {girlVisible && (
        <group position={[girlX, 0, girlZ]} rotation={[0, isHugging ? -2.35 : -0.3, 0]} scale={0.78}>
          <CharacterGirl25D
            control={{
              expression: "happy",
              pose: isHugging ? "hugging" : "stride",
              autoBlink: true,
              eyeGazeX: 0,
              eyeGazeY: 0.15,
              mouthOverride: isHugging ? "smile" : null,
              lipSyncMode: "off",
              joints: POSE_PRESETS.relaxed,
            }}
            lipSyncRef={silentLipRef}
            variant="flower_girl"
            deterministicTime={storyTime}
            blinkOffset={3.1}
            suppressComicPop={true}
          />
          <BatteryIcon3D percent={95} position={[0, 1.92, 0]} storyTime={storyTime} scale={0.84} />
        </group>
      )}

      {/* Glowing Wrist-to-Wrist Energy Transfer Orbs (S06) */}
      {transferActive &&
        [0, 1, 2, 3, 4].map((pi) => {
          const p = ((transferPhase * 3.2 + pi * 0.2) % 1.0);
          const ox = THREE.MathUtils.lerp(-0.62, -1.2, p);
          const oy = 1.08 + Math.sin(p * Math.PI) * 0.14;
          const oz = THREE.MathUtils.lerp(0.66, 0.82, p);
          return (
            <mesh key={pi} position={[ox, oy, oz]}>
              <sphereGeometry args={[0.036, 10, 10]} />
              <meshStandardMaterial color="#5ef29d" emissive="#42f58d" emissiveIntensity={2.2} />
            </mesh>
          );
        })}
    </group>
  );
}
