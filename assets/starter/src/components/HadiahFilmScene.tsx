import { MutableRefObject, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { Character25D, LipSyncLiveSignal } from "./Character25D";
import { CharacterGirl25D } from "./CharacterGirl25D";
import { CityEnvironment } from "./CityEnvironment";
import { CityNPCs } from "./CityNPCs";
import { FlowerShopScene } from "./sets/FlowerShopScene";
import { CozyHomeScene } from "./sets/CozyHomeScene";
import { HospitalFlashbackScene } from "./sets/HospitalFlashbackScene";
import { CemeteryTwilightScene } from "./sets/CemeteryTwilightScene";
import { LuxuryMansionEstateScene } from "./props/LuxuryMansionEstate";
import { SupercarBoulevardScene } from "./props/SculptedSupercar3D";
import { SculptedDiamondRing } from "./props/SculptedDiamondRing";
import { LetterInsertProp } from "./sets/LetterInsertProp";
import { SkyDome, SkyPreset } from "./sets/SkyDome";
import { POSE_PRESETS } from "../presets/shots";
import { CharacterControlState, JointOverrides } from "../types/studio";
import {
  CastMemberBeat,
  getHadiahShotAtFrame,
  HADIAH_FPS,
  HadiahShot,
} from "../story/hadiahStory";
import { MotionBlurOverrideRef } from "./CinematicPostFX";

export interface AudioEnvData {
  fps: number;
  duration: number;
  totalFrames: number;
  frames: Array<[number, number, number]>; // [rms, zcr, lowRatio]
}

interface HadiahFilmSceneProps {
  frame: number;
  audioEnv: AudioEnvData | null;
  freeOrbit: boolean;
  motionBlurOverrideRef: MutableRefObject<MotionBlurOverrideRef>;
}

function buildJoints(member: CastMemberBeat): JointOverrides {
  const base = POSE_PRESETS[member.pose] ?? POSE_PRESETS.relaxed;
  return {
    ...base,
    headYaw: member.headYaw,
    headPitch: member.headPitch ?? base.headPitch,
    headRoll: member.headRoll ?? base.headRoll,
  };
}

function isSpeakingAtFrame(member: CastMemberBeat, frame: number): boolean {
  if (!member.speakingRanges || member.speakingRanges.length === 0) return false;
  for (const [s, e] of member.speakingRanges) {
    if (frame >= s && frame <= e) return true;
  }
  return false;
}

function hashBlinkOffset(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 997;
  return 0.4 + (h % 37) * 0.11;
}

function getActorEyeHeight(gender: "boy" | "girl", pose: CastMemberBeat["pose"], baseY: number): number {
  if (gender === "girl") {
    if (pose === "kneeling") return baseY + 1.12;
    if (pose === "sittingSick") return baseY + 1.18;
    return baseY + 1.42;
  }
  if (pose === "sittingSick") return baseY + 1.28;
  return baseY + 1.58;
}

function resolveExpressionAtFrame(member: CastMemberBeat, frame: number) {
  if (!member.expressionTimeline || member.expressionTimeline.length === 0) {
    return member.expression;
  }
  let current = member.expression;
  for (const step of member.expressionTimeline) {
    if (frame >= step.frame) current = step.expression;
  }
  return current;
}

function resolveLookAtPoint(
  member: CastMemberBeat,
  cast: CastMemberBeat[],
  progress: number
): [number, number, number] | null {
  if (!member.lookAtTarget) return null;
  if (Array.isArray(member.lookAtTarget)) return member.lookAtTarget;
  const targetActor = cast.find((c) => c.id === member.lookAtTarget);
  if (!targetActor) return null;
  const tx = THREE.MathUtils.lerp(targetActor.posStart[0], targetActor.posEnd[0], progress);
  const ty = THREE.MathUtils.lerp(targetActor.posStart[1], targetActor.posEnd[1], progress);
  const tz = THREE.MathUtils.lerp(targetActor.posStart[2], targetActor.posEnd[2], progress);
  return [tx, getActorEyeHeight(targetActor.gender, targetActor.pose, ty), tz];
}

function CastActor({
  member,
  cast,
  frame,
  progress,
  storyTime,
  audioVolume,
  audioCentroid,
}: {
  member: CastMemberBeat;
  cast: CastMemberBeat[];
  frame: number;
  progress: number;
  storyTime: number;
  audioVolume: number;
  audioCentroid: number;
}) {
  const lipRef = useRef<LipSyncLiveSignal>({
    volume: 0,
    spectralCentroid: 0.5,
    activeViseme: "neutral",
  });

  // STRICT LIP-SYNC RULE: Lip-sync activates ONLY inside exact direct-speech windows!
  const speakingNow = isSpeakingAtFrame(member, frame);
  lipRef.current.volume = speakingNow ? audioVolume : 0;
  lipRef.current.spectralCentroid = audioCentroid;

  const px = THREE.MathUtils.lerp(member.posStart[0], member.posEnd[0], progress);
  const py = THREE.MathUtils.lerp(member.posStart[1], member.posEnd[1], progress);
  const pz = THREE.MathUtils.lerp(member.posStart[2], member.posEnd[2], progress);
  const ry = THREE.MathUtils.lerp(member.rotYStart, member.rotYEnd, progress);

  // TRUE 3D TARGET LOOK-AT EYE CONTACT: automatically aims head & pupils at partner's exact face height or prop!
  const resolvedTarget = resolveLookAtPoint(member, cast, progress);
  let computedHeadYaw = member.headYaw;
  let computedHeadPitch = member.headPitch ?? (POSE_PRESETS[member.pose]?.headPitch ?? 0);
  let computedGazeX = member.gazeX;
  let computedGazeY = member.gazeY ?? 0;

  if (resolvedTarget) {
    const myEyeY = getActorEyeHeight(member.gender, member.pose, py);
    const dx = resolvedTarget[0] - px;
    const dy = resolvedTarget[1] - myEyeY;
    const dz = resolvedTarget[2] - pz;
    const horizDist = Math.max(0.08, Math.hypot(dx, dz));

    // Exact Three.js right-handed inverse Y-rotation into actor's local facing frame:
    // Local +Z = (sin(ry), 0, cos(ry)), Local +X = (cos(ry), 0, -sin(ry))
    const cosY = Math.cos(ry);
    const sinY = Math.sin(ry);
    const localX = dx * cosY - dz * sinY;
    const localZ = dx * sinY + dz * cosY;

    const relYaw = Math.atan2(localX, Math.max(0.08, localZ));
    const relPitch = Math.atan2(dy, horizDist); // +dy = target is HIGHER -> pitch head UP (-X) & pupils UP (+gazeY)

    computedHeadYaw = THREE.MathUtils.clamp(relYaw * 0.56, -0.52, 0.52);
    computedHeadPitch = THREE.MathUtils.clamp(-relPitch * 0.44, -0.24, 0.28);
    // Decisive pupil lock on remaining angle so eyes unmistakably meet partner's eyes!
    const remYaw = relYaw - computedHeadYaw * 0.72;
    const remPitch = relPitch + computedHeadPitch * 0.5;
    computedGazeX = THREE.MathUtils.clamp(remYaw * 1.95, -0.95, 0.95);
    computedGazeY = THREE.MathUtils.clamp(remPitch * 2.1, -0.88, 0.88);
  }

  const activeExpression = resolveExpressionAtFrame(member, frame);
  const blinkOffset = useMemo(() => hashBlinkOffset(member.id), [member.id]);

  const control: CharacterControlState = useMemo(
    () => ({
      expression: activeExpression,
      pose: member.pose,
      autoBlink: true,
      eyeGazeX: computedGazeX,
      eyeGazeY: computedGazeY,
      mouthOverride: null,
      lipSyncMode: speakingNow ? "simulated" : "off",
      joints: {
        ...buildJoints(member),
        headYaw: computedHeadYaw,
        headPitch: computedHeadPitch,
      },
    }),
    [member, activeExpression, speakingNow, computedGazeX, computedGazeY, computedHeadYaw, computedHeadPitch]
  );

  if (member.gender === "girl") {
    return (
      <CharacterGirl25D
        control={control}
        lipSyncRef={lipRef}
        position={[px, py, pz]}
        rotation={[0, ry, 0]}
        variant={member.girlVariant ?? "mila"}
        deterministicTime={storyTime}
        heldProp={member.girlProp ?? "none"}
        blinkOffset={blinkOffset}
      />
    );
  }
  return (
    <Character25D
      control={control}
      lipSyncRef={lipRef}
      position={[px, py, pz]}
      rotation={[0, ry, 0]}
      variant={member.boyVariant ?? "raka"}
      deterministicTime={storyTime}
      heldProp={member.boyProp ?? "none"}
      blinkOffset={blinkOffset}
    />
  );
}

/**
 * Warm Luxury Jewelry Boutique Table Backdrop for Diamond Ring Hero Close-Up (S14)
 */
function RingShowcaseScene({ storyTime }: { storyTime: number }) {
  const orbs = useMemo(
    () => [
      [-0.85, 0.55, -1.6, 0.14],
      [0.75, 0.72, -1.8, 0.16],
      [-0.35, 0.85, -2.0, 0.12],
      [0.45, 0.35, -1.4, 0.11],
    ],
    []
  );
  return (
    <group name="RingShowcaseScene">
      {/* Dark Polished Mahogany Jewelry Showcase Pedestal */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[6, 6]} />
        <meshStandardMaterial color="#1f1419" roughness={0.28} metalness={0.18} />
      </mesh>
      {/* Warm Golden Bokeh Orbs Behind Velvet Box */}
      {orbs.map(([ox, oy, oz, r], i) => (
        <mesh key={i} position={[ox, oy + Math.sin(storyTime + i) * 0.03, oz]}>
          <sphereGeometry args={[r, 14, 12]} />
          <meshStandardMaterial
            color="#ffe5aa"
            emissive="#ffc266"
            emissiveIntensity={1.5}
            toneMapped={false}
          />
        </mesh>
      ))}
      <SculptedDiamondRing position={[0, 0, 0]} rotation={[0, storyTime * 0.25, 0]} scale={1.08} />
    </group>
  );
}

/**
 * Warm Ethereal Golden Bokeh Backdrop for S28 ("Sayang, aku sudah memberikan sebagian diriku...")
 */
function LetterDreamBackdrop({ storyTime }: { storyTime: number }) {
  const orbs = useMemo(
    () => [
      [-1.4, 2.2, -3.4, 0.24],
      [1.3, 2.5, -3.8, 0.28],
      [-0.8, 1.1, -3.1, 0.19],
      [0.95, 1.35, -3.2, 0.22],
      [0.0, 2.8, -4.1, 0.3],
      [-1.8, 1.5, -3.6, 0.2],
      [1.7, 1.7, -3.6, 0.22],
    ],
    []
  );

  return (
    <group name="LetterDreamBackdrop">
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color="#2a201b" roughness={0.85} />
      </mesh>
      {orbs.map(([ox, oy, oz, r], i) => (
        <mesh key={i} position={[ox, oy + Math.sin(storyTime * 0.8 + i) * 0.08, oz]}>
          <sphereGeometry args={[r, 16, 14]} />
          <meshStandardMaterial
            color="#ffdf9e"
            emissive="#ffbd59"
            emissiveIntensity={1.5}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function ShotCameraController({
  shot,
  easedProgress,
  storyTime,
  freeOrbit,
  motionBlurOverrideRef,
}: {
  shot: HadiahShot;
  easedProgress: number;
  storyTime: number;
  freeOrbit: boolean;
  motionBlurOverrideRef: MutableRefObject<MotionBlurOverrideRef>;
}) {
  const { camera } = useThree();
  const targetVec = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    if (freeOrbit) return;
    // Subtle organic cinema handheld breathing drift (zero rigid robotic rails!)
    const breathAmp = shot.set === "ringShowcase" ? 0.002 : 0.009;
    const driftX = Math.sin(storyTime * 0.85) * breathAmp;
    const driftY = Math.cos(storyTime * 0.62) * (breathAmp * 0.78);

    const cx = THREE.MathUtils.lerp(shot.cameraStart[0], shot.cameraEnd[0], easedProgress) + driftX;
    const cy = THREE.MathUtils.lerp(shot.cameraStart[1], shot.cameraEnd[1], easedProgress) + driftY;
    const cz = THREE.MathUtils.lerp(shot.cameraStart[2], shot.cameraEnd[2], easedProgress);

    const tx = THREE.MathUtils.lerp(shot.targetStart[0], shot.targetEnd[0], easedProgress) + driftX * 0.25;
    const ty = THREE.MathUtils.lerp(shot.targetStart[1], shot.targetEnd[1], easedProgress) + driftY * 0.25;
    const tz = THREE.MathUtils.lerp(shot.targetStart[2], shot.targetEnd[2], easedProgress);

    const fov = THREE.MathUtils.lerp(shot.fovStart, shot.fovEnd, easedProgress);

    camera.position.set(cx, cy, cz);
    targetVec.set(tx, ty, tz);
    camera.lookAt(targetVec);

    if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    motionBlurOverrideRef.current.forcedVelocity = null;
  });

  return null;
}

export function HadiahFilmScene({
  frame,
  audioEnv,
  freeOrbit,
  motionBlurOverrideRef,
}: HadiahFilmSceneProps) {
  const { scene } = useThree();
  const storyTime = frame / HADIAH_FPS;
  const { shot, progress, easedProgress } = useMemo(() => getHadiahShotAtFrame(frame), [frame]);

  // Apply scene background & fog directly to THREE.Scene (not a child <group>!)
  useMemo(() => {
    scene.background = new THREE.Color(shot.bgColor);
    scene.fog = new THREE.Fog(shot.fogColor, shot.fogNear, shot.fogFar);
  }, [scene, shot.bgColor, shot.fogColor, shot.fogNear, shot.fogFar]);

  let audioVolume = 0;
  let audioCentroid = 0.5;
  if (audioEnv && audioEnv.frames.length > 0) {
    const idx = Math.max(0, Math.min(audioEnv.frames.length - 1, Math.floor(frame)));
    const [rms, zcr, lowRatio] = audioEnv.frames[idx];
    audioVolume = rms;
    audioCentroid = Math.min(1, Math.max(0, 1.0 - lowRatio * 0.75 + zcr * 0.25));
  }

  const goldenBreak =
    shot.goldenBreakthroughStart !== undefined && shot.goldenBreakthroughEnd !== undefined
      ? THREE.MathUtils.lerp(shot.goldenBreakthroughStart, shot.goldenBreakthroughEnd, easedProgress)
      : 0;

  // Letter Dream S28: letter holds cleanly inside 9:16 safe margins through "mansion mewah." (f4030), then lowers smoothly so Raka speaks direct quote!
  const letterSlideY =
    shot.id === "S28"
      ? progress < 0.48
        ? 1.24 + Math.sin(storyTime * 1.1) * 0.01
        : THREE.MathUtils.lerp(1.24, 0.56, Math.min(1, (progress - 0.48) / 0.22))
      : 1.25;
  const letterScale =
    shot.id === "S28"
      ? progress < 0.48
        ? 0.78
        : THREE.MathUtils.lerp(0.78, 0.52, Math.min(1, (progress - 0.48) / 0.22))
      : 1.0;

  const isNightShot =
    shot.set === "cemetery" ||
    shot.homeMood === "warm_night" ||
    shot.homeMood === "cold_grief";
  const isDayShot = shot.homeMood === "warm_day" || shot.set === "hospital";
  const isMorningShot = shot.homeMood === "overcast_morning";
  const isGoldenHour =
    shot.set === "city" ||
    shot.set === "flowerShop" ||
    shot.set === "mansionEstate" ||
    shot.set === "supercarBoulevard";

  // TRUE TIME-OF-DAY PHYSICAL KEY & FILL LIGHT DIRECTIONS (sun height, shadow length & nocturnal sources!)
  const keyLightPos: [number, number, number] = isDayShot
    ? [3.6, 6.8, 3.6] // High crisp natural midday sun from window side!
    : isMorningShot
      ? [-2.2, 6.2, 3.4] // Soft high diffused morning sky
      : isGoldenHour
        ? [-7.2, 2.5, 2.4] // Low golden afternoon sun casting long cinematic shadows!
        : shot.homeMood === "cold_grief"
          ? [4.2, 3.5, -1.6] // Cool directional moonlight angled from window!
          : shot.homeMood === "warm_night"
            ? [-3.0, 2.7, 1.8] // Warm interior practical lamp direction!
            : [-3.8, 4.6, 2.4]; // Twilight cemetery moon/sky angle

  const fillLightPos: [number, number, number] =
    shot.homeMood === "cold_grief" ? [-2.6, 2.2, 3.5] : [2.8, 2.2, 3.8];

  const hemiIntensity = isDayShot
    ? 1.18
    : isMorningShot
      ? 1.02
      : shot.set === "cemetery" || shot.homeMood === "cold_grief"
        ? 0.92
        : shot.homeMood === "warm_night"
          ? 0.72
          : 0.88;
  const hemiGround = isDayShot
    ? "#7a6856"
    : shot.set === "cemetery" || shot.homeMood === "cold_grief"
      ? "#2d3a50"
      : "#3c3028";

  return (
    <group name="HadiahFilmRoot">
      {/* ================= TRUE TIME-OF-DAY CINEMATIC LIGHTING RIG ================= */}
      <hemisphereLight args={[shot.fillColor, hemiGround, hemiIntensity]} />
      <directionalLight
        position={keyLightPos}
        intensity={shot.keyIntensity}
        color={shot.keyColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={0.5}
        shadow-camera-far={26}
        shadow-camera-left={-7.5}
        shadow-camera-right={7.5}
        shadow-camera-top={7.5}
        shadow-camera-bottom={-3.0}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
      />
      <directionalLight position={fillLightPos} intensity={shot.fillIntensity} color={shot.fillColor} />
      <spotLight
        position={[1.2, 2.9, -1.8]}
        angle={0.78}
        penumbra={0.88}
        intensity={shot.rimIntensity}
        distance={10.5}
        decay={1.4}
        color={shot.rimColor}
      />
      {/* Subtle night silhouette-separation rim fill so dark hair & black hoodie separate cleanly from dark night walls */}
      {isNightShot && (
        <pointLight
          position={[0.0, 2.2, -1.4]}
          intensity={1.35}
          distance={6.4}
          decay={1.6}
          color={shot.rimColor}
        />
      )}

      <ContactShadows
        position={[0, 0.014, 0]}
        opacity={0.56}
        scale={6.5}
        blur={2.0}
        far={2.6}
        frames={1}
        resolution={256}
        color="#09080a"
      />

      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.2}
          color={shot.keyColor}
          position={[-4, 2.4, 0.5]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[3.5, 2.2, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.1}
          color={shot.rimColor}
          position={[0, 4.2, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[4.5, 4.5, 1]}
        />
      </Environment>

      {/* ================= LUMINOUS ATMOSPHERIC SKY DOME FOR OUTDOOR SETS ================= */}
      {(shot.set === "city" ||
        shot.set === "flowerShop" ||
        shot.set === "mansionEstate" ||
        shot.set === "supercarBoulevard" ||
        shot.set === "cemetery") && (
        <SkyDome
          preset={
            (shot.set === "mansionEstate"
              ? "mansionDusk"
              : shot.set === "cemetery"
                ? "twilight"
                : "goldenHour") as SkyPreset
          }
          storyTime={storyTime}
        />
      )}

      {/* ================= ACTIVE DEDICATED 3D PBR ENVIRONMENT ================= */}
      {shot.set === "city" && (
        <>
          <CityEnvironment storyTime={storyTime} />
          <CityNPCs />
        </>
      )}

      {shot.set === "flowerShop" && <FlowerShopScene />}

      {shot.set === "mansionEstate" && <LuxuryMansionEstateScene storyTime={storyTime} />}

      {shot.set === "supercarBoulevard" && (
        <SupercarBoulevardScene carPos={[0, 0.02, 0]} carRotY={0.56} />
      )}

      {shot.set === "ringShowcase" && <RingShowcaseScene storyTime={storyTime} />}

      {shot.set === "cozyHome" && (
        <CozyHomeScene
          mood={shot.homeMood ?? "warm_day"}
          showMedicalProps={shot.showMedicalProps}
          showLegacyProps={shot.showLegacyProps}
          showEmptyHoodie={shot.showEmptyHoodie}
          showSoupOnTable={shot.showSoupOnTable}
          hideCoffeeTable={shot.hideCoffeeTable}
        />
      )}

      {shot.set === "hospital" && (
        <HospitalFlashbackScene isDonorReveal={shot.isDonorReveal} />
      )}

      {shot.set === "cemetery" && (
        <CemeteryTwilightScene storyTime={storyTime} goldenBreakthrough={goldenBreak} />
      )}

      {shot.set === "letterDream" && (
        <>
          <LetterDreamBackdrop storyTime={storyTime} />
          {shot.showLetterInsert && (
            <LetterInsertProp
              mode={shot.letterMode ?? "openLetter"}
              position={[0, letterSlideY, 0.12]}
              rotation={[-0.08, Math.sin(storyTime * 0.6) * 0.05, 0]}
              scale={letterScale}
              glowIntensity={shot.letterGlow ?? 0.3}
            />
          )}
        </>
      )}

      {/* ================= FULL-DETAIL RIGGED CAST (STRICT DIRECT-SPEECH LIP-SYNC + 3D LOOK-AT EYE CONTACT!) ================= */}
      {shot.cast.map((member) => (
        <CastActor
          key={`${shot.id}-${member.id}`}
          member={member}
          cast={shot.cast}
          frame={frame}
          progress={progress}
          storyTime={storyTime}
          audioVolume={audioVolume}
          audioCentroid={audioCentroid}
        />
      ))}

      <ShotCameraController
        shot={shot}
        easedProgress={easedProgress}
        storyTime={storyTime}
        freeOrbit={freeOrbit}
        motionBlurOverrideRef={motionBlurOverrideRef}
      />
    </group>
  );
}
