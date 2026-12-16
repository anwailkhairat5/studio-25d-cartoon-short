import { MutableRefObject, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { Character25D, LipSyncLiveSignal } from "./Character25D";
import { CharacterGirl25D } from "./CharacterGirl25D";
import { CatCharacter25D, CatExpression, CatPose } from "./CatCharacter25D";
import { DogCharacter25D } from "./DogCharacter25D";
import { CityEnvironment } from "./CityEnvironment";
import { SunnyParkScene } from "./sets/SunnyParkScene";
import { HomePorchGardenScene } from "./sets/HomePorchGardenScene";
import { CozyHomeScene } from "./sets/CozyHomeScene";
import { MilaBedroomScene } from "./sets/MilaBedroomScene";
import { VetClinicScene } from "./sets/VetClinicScene";
import { NicuIncubatorScene, NicuPowerState } from "./sets/NicuIncubatorScene";
import { SkyDome, SkyPreset } from "./sets/SkyDome";
import { AtmosphericParticles, AtmospherePreset } from "./sets/AtmosphericParticles";
import { POSE_PRESETS } from "../presets/shots";
import { CharacterControlState, JointOverrides, MouthViseme, PoseId } from "../types/studio";
import {
  getRokiShotAtFrame,
  HumanActorBeat,
  PetActorBeat,
  ROKI_FPS,
  RokiLightingMood,
  RokiShot,
} from "../story/rokiStory";
import { MotionBlurOverrideRef } from "./CinematicPostFX";

export interface RokiAudioEnvData {
  fps: number;
  duration: number;
  totalFrames: number;
  envelope: number[];
  centroids?: number[];
  visemes?: MouthViseme[];
}

interface RokiFilmSceneProps {
  frame: number;
  audioEnv: RokiAudioEnvData | null;
  motionBlurOverrideRef: MutableRefObject<MotionBlurOverrideRef>;
}

function hashBlinkOffset(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 997;
  return 0.4 + (h % 37) * 0.11;
}

function isInRanges(ranges: Array<[number, number]> | undefined, frame: number): boolean {
  if (!ranges || ranges.length === 0) return false;
  for (const [s, e] of ranges) {
    if (frame >= s && frame <= e) return true;
  }
  return false;
}

/**
 * Smooth speech onset/offset envelope (0..1) so idle -> talking -> idle NEVER snaps!
 * Ramps in over 8 frames anticipation before speech starts and settles gently over 12 frames after.
 */
function computeTalkBlend(ranges: Array<[number, number]> | undefined, frame: number): number {
  if (!ranges || ranges.length === 0) return 0;
  let best = 0;
  for (const [s, e] of ranges) {
    if (frame >= s && frame <= e) return 1.0;
    if (frame >= s - 8 && frame < s) {
      best = Math.max(best, (frame - (s - 8)) / 8);
    } else if (frame > e && frame <= e + 12) {
      best = Math.max(best, 1 - (frame - e) / 12);
    }
  }
  return THREE.MathUtils.clamp(best, 0, 1);
}

function getHumanEyeHeight(gender: "boy" | "girl", pose: HumanActorBeat["pose"], baseY: number): number {
  if (gender === "girl") {
    if (pose === "kneeling") return baseY + 1.12;
    if (pose === "sittingSick") return baseY + 1.18;
    if (pose === "petting") return baseY + 1.38;
    return baseY + 1.42;
  }
  if (pose === "sittingSick") return baseY + 1.28;
  return baseY + 1.58;
}

function getPetEyeHeight(pet: PetActorBeat, pose: CatPose | undefined, baseY: number): number {
  const sc = pet.scale ?? 1;
  if (pet.species === "dog") return baseY + 0.52 * sc;
  if (pose === "lyingSick" || pose === "sleeping" || pose === "passedAway") return baseY + 0.23 * sc;
  if (pose === "standing" || pose === "runningPanic") return baseY + 0.4 * sc;
  if (pose === "shoutingUp") return baseY + 0.44 * sc;
  return baseY + 0.42 * sc;
}

function resolveCatStateAtFrame(pet: PetActorBeat, frame: number): { expression: CatExpression; pose: CatPose } {
  let expression: CatExpression = pet.catExpression ?? "neutral";
  let pose: CatPose = pet.catPose ?? "sitting";
  if (pet.catExpressionTimeline) {
    for (const step of pet.catExpressionTimeline) {
      if (frame >= step.frame) {
        expression = step.expression;
        if (step.pose) pose = step.pose;
      }
    }
  }
  return { expression, pose };
}

function resolveHumanExpressionAtFrame(member: HumanActorBeat, frame: number) {
  let current = member.expression;
  if (member.expressionTimeline) {
    for (const step of member.expressionTimeline) {
      if (frame >= step.frame) current = step.expression;
    }
  }
  return current;
}

function resolveEntityTargetPoint(
  target: string | [number, number, number] | undefined,
  humans: HumanActorBeat[],
  pets: PetActorBeat[],
  frame: number,
  progress: number
): [number, number, number] | null {
  if (!target) return null;
  if (Array.isArray(target)) return target;
  const h = humans.find((x) => x.id === target);
  if (h) {
    const tx = THREE.MathUtils.lerp(h.posStart[0], h.posEnd[0], progress);
    const ty = THREE.MathUtils.lerp(h.posStart[1], h.posEnd[1], progress);
    const tz = THREE.MathUtils.lerp(h.posStart[2], h.posEnd[2], progress);
    return [tx, getHumanEyeHeight(h.gender, h.pose, ty), tz];
  }
  const p = pets.find((x) => x.id === target);
  if (p) {
    const tx = THREE.MathUtils.lerp(p.posStart[0], p.posEnd[0], progress);
    const ty = THREE.MathUtils.lerp(p.posStart[1], p.posEnd[1], progress);
    const tz = THREE.MathUtils.lerp(p.posStart[2], p.posEnd[2], progress);
    const { pose } = resolveCatStateAtFrame(p, frame);
    return [tx, getPetEyeHeight(p, pose, ty), tz];
  }
  return null;
}

function computeLocalLookAngles(
  px: number,
  myEyeY: number,
  pz: number,
  ry: number,
  target: [number, number, number]
) {
  const dx = target[0] - px;
  const dy = target[1] - myEyeY;
  const dz = target[2] - pz;
  const horizDist = Math.max(0.08, Math.hypot(dx, dz));
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const localX = dx * cosY - dz * sinY;
  const localZ = dx * sinY + dz * cosY;
  const relYaw = Math.atan2(localX, Math.max(0.08, localZ));
  const relPitch = Math.atan2(dy, horizDist);

  const headYaw = THREE.MathUtils.clamp(relYaw * 0.56, -0.52, 0.52);
  const headPitch = THREE.MathUtils.clamp(-relPitch * 0.48, -0.32, 0.36);
  const remYaw = relYaw - headYaw * 0.72;
  const remPitch = relPitch + headPitch * 0.52;
  const gazeX = THREE.MathUtils.clamp(remYaw * 1.9, -0.92, 0.92);
  const gazeY = THREE.MathUtils.clamp(remPitch * 2.0, -0.88, 0.88);
  return { headYaw, headPitch, gazeX, gazeY };
}

const PROCEDURAL_GESTURES: ReadonlySet<PoseId> = new Set(["waving", "petting", "stride"]);

function lerpJointsHierarchical(a: JointOverrides, b: JointOverrides, u: number): JointOverrides {
  const s = u * u * (3 - 2 * u);
  const sSh = THREE.MathUtils.smoothstep(u, 0.0, 0.78);
  const sEl = THREE.MathUtils.smoothstep(u, 0.1, 0.92);
  return {
    headYaw: THREE.MathUtils.lerp(a.headYaw, b.headYaw, s),
    headPitch: THREE.MathUtils.lerp(a.headPitch, b.headPitch, s),
    headRoll: THREE.MathUtils.lerp(a.headRoll, b.headRoll, s),
    torsoTwist: THREE.MathUtils.lerp(a.torsoTwist, b.torsoTwist, s),
    leftShoulderPitch: THREE.MathUtils.lerp(a.leftShoulderPitch, b.leftShoulderPitch, sSh),
    leftShoulderAbduct: THREE.MathUtils.lerp(a.leftShoulderAbduct, b.leftShoulderAbduct, sSh),
    leftElbowFlex: THREE.MathUtils.lerp(a.leftElbowFlex, b.leftElbowFlex, sEl),
    leftElbowInward: THREE.MathUtils.lerp(a.leftElbowInward, b.leftElbowInward, sEl),
    rightShoulderPitch: THREE.MathUtils.lerp(a.rightShoulderPitch, b.rightShoulderPitch, sSh),
    rightShoulderAbduct: THREE.MathUtils.lerp(a.rightShoulderAbduct, b.rightShoulderAbduct, sSh),
    rightElbowFlex: THREE.MathUtils.lerp(a.rightElbowFlex, b.rightElbowFlex, sEl),
    rightElbowInward: THREE.MathUtils.lerp(a.rightElbowInward, b.rightElbowInward, sEl),
    legStride: THREE.MathUtils.lerp(a.legStride, b.legStride, s),
  };
}

function resolveHumanPoseAtFrame(
  member: HumanActorBeat,
  frame: number
): { activePose: PoseId; joints: JointOverrides; gestureBlend: number } {
  const tl = member.poseTimeline;
  if (!tl || tl.length === 0) {
    const base = POSE_PRESETS[member.pose] ?? POSE_PRESETS.relaxed;
    return {
      activePose: member.pose,
      joints: {
        ...base,
        headYaw: member.headYaw ?? base.headYaw,
        headPitch: member.headPitch ?? base.headPitch,
        headRoll: member.headRoll ?? base.headRoll,
      },
      gestureBlend: 1.0,
    };
  }

  let idx = -1;
  for (let i = 0; i < tl.length; i++) {
    if (frame >= tl[i].frame) idx = i;
  }
  const currPose: PoseId = idx >= 0 ? tl[idx].pose : member.pose;
  const currFrame = idx >= 0 ? tl[idx].frame : 0;
  const blendFrames = idx >= 0 ? (tl[idx].blendFrames ?? 18) : 0;
  const prevPose: PoseId = idx > 0 ? tl[idx - 1].pose : member.pose;

  let activePose: PoseId = currPose;
  let gestureBlend = 1.0;
  let blended: JointOverrides = POSE_PRESETS[currPose] ?? POSE_PRESETS.relaxed;

  if (idx > 0 && prevPose !== currPose && blendFrames > 0 && frame < currFrame + blendFrames) {
    const u = THREE.MathUtils.clamp((frame - currFrame) / blendFrames, 0, 1);
    const s = u * u * (3 - 2 * u);
    const prevBase = POSE_PRESETS[prevPose] ?? POSE_PRESETS.relaxed;
    const currBase = POSE_PRESETS[currPose] ?? POSE_PRESETS.relaxed;
    blended = lerpJointsHierarchical(prevBase, currBase, u);

    if (PROCEDURAL_GESTURES.has(currPose)) {
      activePose = currPose;
      gestureBlend = s;
    } else if (PROCEDURAL_GESTURES.has(prevPose)) {
      // Smoothly decelerate & lower gesture back into relaxed idle!
      activePose = prevPose;
      gestureBlend = 1 - s;
    }
  }

  return {
    activePose,
    joints: {
      ...blended,
      headYaw: member.headYaw ?? blended.headYaw,
      headPitch: member.headPitch ?? blended.headPitch,
      headRoll: member.headRoll ?? blended.headRoll,
    },
    gestureBlend,
  };
}

function HumanActor({
  member,
  humans,
  pets,
  frame,
  progress,
  storyTime,
  audioVolume,
  audioCentroid,
  audioViseme,
}: {
  member: HumanActorBeat;
  humans: HumanActorBeat[];
  pets: PetActorBeat[];
  frame: number;
  progress: number;
  storyTime: number;
  audioVolume: number;
  audioCentroid: number;
  audioViseme: MouthViseme;
}) {
  const lipRef = useRef<LipSyncLiveSignal>({
    volume: 0,
    spectralCentroid: 0.5,
    activeViseme: "neutral",
  });

  const speakingNow = isInRanges(member.speakingRanges, frame);
  const talkBlend = computeTalkBlend(member.speakingRanges, frame);
  const resolvedTalkStyle =
    member.talkStyle ??
    (member.expression === "crying"
      ? "pleading"
      : member.expression === "surprised"
        ? "questioning"
        : member.expression === "happy"
          ? "warm"
          : "explaining");
  lipRef.current.volume = speakingNow ? audioVolume : 0;
  lipRef.current.spectralCentroid = audioCentroid;

  const { activePose, joints: resolvedJoints, gestureBlend } = resolveHumanPoseAtFrame(member, frame);
  const isWalkingArrival =
    member.poseTimeline?.some((st) => st.pose === "stride") &&
    (member.posStart[0] !== member.posEnd[0] || member.posStart[2] !== member.posEnd[2]);
  const moveP = isWalkingArrival ? 1 - Math.pow(1 - progress, 2.1) : progress;

  const px = THREE.MathUtils.lerp(member.posStart[0], member.posEnd[0], moveP);
  const py = THREE.MathUtils.lerp(member.posStart[1], member.posEnd[1], moveP);
  const pz = THREE.MathUtils.lerp(member.posStart[2], member.posEnd[2], moveP);
  const ry = THREE.MathUtils.lerp(member.rotYStart, member.rotYEnd, moveP);

  const resolvedTarget = resolveEntityTargetPoint(member.lookAtTarget, humans, pets, frame, progress);
  let computedHeadYaw = member.headYaw ?? resolvedJoints.headYaw;
  let computedHeadPitch = member.headPitch ?? resolvedJoints.headPitch;
  let computedGazeX = member.gazeX ?? 0;
  let computedGazeY = member.gazeY ?? 0;

  if (resolvedTarget) {
    const myEyeY = getHumanEyeHeight(member.gender, activePose, py);
    const ang = computeLocalLookAngles(px, myEyeY, pz, ry, resolvedTarget);
    computedHeadYaw = ang.headYaw;
    computedHeadPitch = ang.headPitch;
    computedGazeX = ang.gazeX;
    computedGazeY = ang.gazeY;
  }

  const activeExpression = resolveHumanExpressionAtFrame(member, frame);
  const blinkOffset = useMemo(() => hashBlinkOffset(member.id), [member.id]);

  const control: CharacterControlState = useMemo(
    () => ({
      expression: activeExpression,
      pose: activePose,
      autoBlink: true,
      eyeGazeX: computedGazeX,
      eyeGazeY: computedGazeY,
      mouthOverride: speakingNow ? audioViseme : null,
      lipSyncMode: speakingNow ? "simulated" : "off",
      joints: {
        ...resolvedJoints,
        headYaw: computedHeadYaw,
        headPitch: computedHeadPitch,
      },
    }),
    [activePose, resolvedJoints, activeExpression, speakingNow, audioViseme, computedGazeX, computedGazeY, computedHeadYaw, computedHeadPitch]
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
        heldProp="none"
        blinkOffset={blinkOffset}
        suppressComicPop={true}
        gestureBlend={gestureBlend}
        talkStyle={resolvedTalkStyle}
        talkBlend={talkBlend}
      />
    );
  }

  return (
    <Character25D
      control={control}
      lipSyncRef={lipRef}
      position={[px, py, pz]}
      rotation={[0, ry, 0]}
      variant={member.boyVariant ?? "ayah"}
      deterministicTime={storyTime}
      heldProp="none"
      blinkOffset={blinkOffset}
      suppressComicPop={true}
      gestureBlend={gestureBlend}
      talkStyle={resolvedTalkStyle}
      talkBlend={talkBlend}
    />
  );
}

function PetActor({
  pet,
  humans,
  pets,
  frame,
  progress,
  storyTime,
  audioVolume,
  audioViseme,
}: {
  pet: PetActorBeat;
  humans: HumanActorBeat[];
  pets: PetActorBeat[];
  frame: number;
  progress: number;
  storyTime: number;
  audioVolume: number;
  audioViseme: MouthViseme;
}) {
  const lipRef = useRef<LipSyncLiveSignal>({
    volume: 0,
    spectralCentroid: 0.5,
    activeViseme: "closed",
  });

  // STRICT LIP-SYNC RULE: Pet mouth moves ONLY inside exact speakingRanges, following real audio amplitude & viseme!
  const speakingNow = isInRanges(pet.speakingRanges, frame);
  lipRef.current.volume = speakingNow ? audioVolume : 0;
  lipRef.current.activeViseme = speakingNow ? audioViseme : "closed";

  const px = THREE.MathUtils.lerp(pet.posStart[0], pet.posEnd[0], progress);
  const py = THREE.MathUtils.lerp(pet.posStart[1], pet.posEnd[1], progress);
  const pz = THREE.MathUtils.lerp(pet.posStart[2], pet.posEnd[2], progress);
  const ry = THREE.MathUtils.lerp(pet.rotYStart, pet.rotYEnd, progress);

  const { expression: catExp, pose: catPose } = resolveCatStateAtFrame(pet, frame);
  const resolvedTarget = resolveEntityTargetPoint(pet.lookAtTarget, humans, pets, frame, progress);

  let headYaw = pet.headYaw ?? 0;
  let headPitch = pet.headPitch ?? 0;
  let gazeX = 0;
  let gazeY = 0;

  if (resolvedTarget && catPose !== "passedAway" && catPose !== "sleeping") {
    const myEyeY = getPetEyeHeight(pet, catPose, py);
    const ang = computeLocalLookAngles(px, myEyeY, pz, ry, resolvedTarget);
    headYaw = ang.headYaw;
    headPitch = ang.headPitch;
    gazeX = ang.gazeX;
    gazeY = ang.gazeY;
  }

  const blinkOffset = useMemo(() => hashBlinkOffset(pet.id), [pet.id]);

  if (pet.species === "dog") {
    return (
      <DogCharacter25D
        variant={pet.dogVariant ?? "golden"}
        expression={pet.dogExpression ?? "neutral"}
        lipSyncRef={lipRef}
        position={[px, py, pz]}
        rotation={[0, ry, 0]}
        scale={pet.scale ?? 1}
        headYaw={headYaw}
        headPitch={headPitch}
        gazeX={gazeX}
        gazeY={gazeY}
        deterministicTime={storyTime}
        blinkOffset={blinkOffset}
      />
    );
  }

  // Synchronize Roki's subtle tactile head-dip/ear response smoothly with Mila's petting hand approach!
  let petBlend = 1.0;
  if (pet.beingPetted) {
    const petter = humans.find((h) => h.pose === "petting" || h.poseTimeline?.some((st) => st.pose === "petting"));
    if (petter) {
      const rp = resolveHumanPoseAtFrame(petter, frame);
      petBlend = rp.activePose === "petting" ? THREE.MathUtils.smoothstep(rp.gestureBlend, 0.35, 1.0) : 0;
    }
  }

  return (
    <CatCharacter25D
      variant={pet.catVariant ?? "roki"}
      pose={catPose}
      expression={catExp}
      lipSyncRef={lipRef}
      position={[px, py, pz]}
      rotation={[0, ry, 0]}
      scale={pet.scale ?? 1}
      headYaw={headYaw}
      headPitch={headPitch}
      gazeX={gazeX}
      gazeY={gazeY}
      deterministicTime={storyTime}
      blinkOffset={blinkOffset}
      beingPetted={pet.beingPetted ?? false}
      petBlend={petBlend}
    />
  );
}

interface LightingSpec {
  bg: string;
  fogNear: number;
  fogFar: number;
  skyPreset: SkyPreset | null;
  hemiSky: string;
  hemiGround: string;
  hemiInt: number;
  keyPos: [number, number, number];
  keyColor: string;
  keyInt: number;
  fillPos: [number, number, number];
  fillColor: string;
  fillInt: number;
  rimPos: [number, number, number];
  rimColor: string;
  rimInt: number;
  envInt: number;
}

const LIGHTING_RIGS: Record<RokiLightingMood, LightingSpec> = {
  city_day: {
    bg: "#9fcdf5",
    fogNear: 12,
    fogFar: 32,
    skyPreset: "daytime",
    hemiSky: "#d6ecff",
    hemiGround: "#877a6e",
    hemiInt: 1.05,
    keyPos: [5.5, 8.2, 4.8],
    keyColor: "#fff8eb",
    keyInt: 2.35,
    fillPos: [-4.5, 3.2, 3.5],
    fillColor: "#cce4ff",
    fillInt: 0.72,
    rimPos: [-1.8, 3.8, -3.5],
    rimColor: "#fff1d4",
    rimInt: 1.25,
    envInt: 0.55,
  },
  city_golden: {
    bg: "#e3ab82",
    fogNear: 10,
    fogFar: 28,
    skyPreset: "goldenHour",
    hemiSky: "#ffd9b5",
    hemiGround: "#74594a",
    hemiInt: 0.92,
    keyPos: [6.8, 4.2, 4.2],
    keyColor: "#ffc98e",
    keyInt: 2.4,
    fillPos: [-4.2, 2.8, 3.2],
    fillColor: "#c8d4f0",
    fillInt: 0.65,
    rimPos: [-2.0, 3.2, -3.4],
    rimColor: "#ffbe7a",
    rimInt: 1.6,
    envInt: 0.5,
  },
  bedroom_day: {
    bg: "#e9dfd4",
    fogNear: 8,
    fogFar: 22,
    skyPreset: null,
    hemiSky: "#fff7ec",
    hemiGround: "#9e8570",
    hemiInt: 0.95,
    keyPos: [2.8, 3.6, 2.6],
    keyColor: "#fff4e2",
    keyInt: 2.1,
    fillPos: [-2.8, 2.4, 2.8],
    fillColor: "#d9e7fa",
    fillInt: 0.65,
    rimPos: [1.4, 2.4, -1.8],
    rimColor: "#ffebcc",
    rimInt: 1.15,
    envInt: 0.45,
  },
  bedroom_afternoon: {
    bg: "#e6ccb2",
    fogNear: 8,
    fogFar: 22,
    skyPreset: null,
    hemiSky: "#ffe4c4",
    hemiGround: "#876a56",
    hemiInt: 0.88,
    keyPos: [3.2, 2.6, 2.2],
    keyColor: "#ffc888",
    keyInt: 2.25,
    fillPos: [-2.8, 2.2, 2.8],
    fillColor: "#ccd6ee",
    fillInt: 0.58,
    rimPos: [1.5, 2.2, -1.8],
    rimColor: "#ffba70",
    rimInt: 1.5,
    envInt: 0.44,
  },
  bedroom_overcast: {
    bg: "#cfd8e2",
    fogNear: 8,
    fogFar: 22,
    skyPreset: null,
    hemiSky: "#d8e4f0",
    hemiGround: "#7b7f88",
    hemiInt: 0.85,
    keyPos: [2.4, 3.4, 2.8],
    keyColor: "#e6eff7",
    keyInt: 1.65,
    fillPos: [-2.6, 2.2, 2.8],
    fillColor: "#c5d4e6",
    fillInt: 0.62,
    rimPos: [1.2, 2.4, -1.6],
    rimColor: "#d9e8f5",
    rimInt: 1.0,
    envInt: 0.42,
  },
  bedroom_dusk: {
    bg: "#262336",
    fogNear: 7,
    fogFar: 20,
    skyPreset: null,
    hemiSky: "#7a85a8",
    hemiGround: "#594740",
    hemiInt: 0.64,
    keyPos: [-1.8, 2.1, 1.8],
    keyColor: "#ffc78a",
    keyInt: 1.75,
    fillPos: [2.4, 2.2, 2.2],
    fillColor: "#8fa8d4",
    fillInt: 0.55,
    rimPos: [1.5, 2.0, -1.7],
    rimColor: "#e8a882",
    rimInt: 1.25,
    envInt: 0.34,
  },
  bedroom_night: {
    bg: "#171a2b",
    fogNear: 7,
    fogFar: 18,
    skyPreset: null,
    hemiSky: "#5f72a0",
    hemiGround: "#483a36",
    hemiInt: 0.54,
    keyPos: [-1.8, 1.8, 1.5],
    keyColor: "#ffbe75",
    keyInt: 1.65,
    fillPos: [2.4, 2.0, 2.4],
    fillColor: "#6d88be",
    fillInt: 0.48,
    rimPos: [1.4, 2.1, -1.6],
    rimColor: "#84a6e0",
    rimInt: 1.15,
    envInt: 0.28,
  },
  bedroom_golden_silence: {
    bg: "#f0d4b6",
    fogNear: 8,
    fogFar: 22,
    skyPreset: null,
    hemiSky: "#ffe6c8",
    hemiGround: "#8d6d58",
    hemiInt: 0.9,
    keyPos: [2.9, 2.5, 1.8],
    keyColor: "#ffca8a",
    keyInt: 2.3,
    fillPos: [-2.6, 2.2, 2.8],
    fillColor: "#d6dff2",
    fillInt: 0.62,
    rimPos: [1.5, 2.2, -1.8],
    rimColor: "#ffd099",
    rimInt: 1.55,
    envInt: 0.46,
  },
  vet_clinic: {
    bg: "#e2edf0",
    fogNear: 8,
    fogFar: 22,
    skyPreset: null,
    hemiSky: "#f2fbff",
    hemiGround: "#94a2a8",
    hemiInt: 1.0,
    keyPos: [0.4, 3.4, 2.4],
    keyColor: "#f7fcff",
    keyInt: 2.05,
    fillPos: [-2.6, 2.4, 2.4],
    fillColor: "#d4eaf2",
    fillInt: 0.68,
    rimPos: [1.8, 2.5, -1.6],
    rimColor: "#e0f5ff",
    rimInt: 1.1,
    envInt: 0.48,
  },
  home_grief: {
    bg: "#1b2030",
    fogNear: 7,
    fogFar: 20,
    skyPreset: null,
    hemiSky: "#6e82ad",
    hemiGround: "#4f4440",
    hemiInt: 0.58,
    keyPos: [-1.8, 2.5, 2.4],
    keyColor: "#ffcf99",
    keyInt: 1.72,
    fillPos: [2.6, 2.2, 2.4],
    fillColor: "#7892c2",
    fillInt: 0.52,
    rimPos: [0.0, 2.6, -1.8],
    rimColor: "#9eb8e8",
    rimInt: 1.2,
    envInt: 0.3,
  },
  home_golden: {
    bg: "#eed9c2",
    fogNear: 8,
    fogFar: 22,
    skyPreset: null,
    hemiSky: "#ffebd4",
    hemiGround: "#91755e",
    hemiInt: 0.94,
    keyPos: [3.2, 3.2, 2.6],
    keyColor: "#ffd8a3",
    keyInt: 2.2,
    fillPos: [-2.6, 2.2, 2.6],
    fillColor: "#d8e3f5",
    fillInt: 0.62,
    rimPos: [1.4, 2.5, -1.8],
    rimColor: "#ffca8a",
    rimInt: 1.35,
    envInt: 0.45,
  },
  nicu_calm: {
    bg: "#1d2a3d",
    fogNear: 7,
    fogFar: 20,
    skyPreset: null,
    hemiSky: "#b8dcf2",
    hemiGround: "#596a7a",
    hemiInt: 0.78,
    keyPos: [0.6, 3.2, 2.2],
    keyColor: "#e6f6ff",
    keyInt: 1.9,
    fillPos: [-2.4, 2.2, 2.2],
    fillColor: "#9dc8e6",
    fillInt: 0.56,
    rimPos: [0.0, 2.4, -1.6],
    rimColor: "#c4ecff",
    rimInt: 1.15,
    envInt: 0.4,
  },
  nicu_blackout: {
    // Authentic power blackout: dark blue-indigo ambience + crisp rim light so Roki & incubator silhouette stay crystal clear!
    bg: "#0a0e19",
    fogNear: 6,
    fogFar: 16,
    skyPreset: null,
    hemiSky: "#3d5480",
    hemiGround: "#1e2436",
    hemiInt: 0.44,
    keyPos: [-1.4, 2.0, 2.2],
    keyColor: "#7ea4de",
    keyInt: 1.05,
    fillPos: [2.0, 1.4, 2.0],
    fillColor: "#a85c68",
    fillInt: 0.42,
    rimPos: [-0.8, 2.2, -1.4],
    rimColor: "#9cc0ff",
    rimInt: 1.65,
    envInt: 0.2,
  },
  nicu_rescued: {
    bg: "#d6e8f2",
    fogNear: 8,
    fogFar: 22,
    skyPreset: null,
    hemiSky: "#eef8ff",
    hemiGround: "#879aa8",
    hemiInt: 1.02,
    keyPos: [0.8, 3.4, 2.6],
    keyColor: "#fffaf2",
    keyInt: 2.2,
    fillPos: [-2.4, 2.4, 2.4],
    fillColor: "#cbe6f7",
    fillInt: 0.68,
    rimPos: [0.0, 2.6, -1.6],
    rimColor: "#e0f6ff",
    rimInt: 1.25,
    envInt: 0.5,
  },
};

export function RokiFilmScene({
  frame,
  audioEnv,
  motionBlurOverrideRef,
}: RokiFilmSceneProps) {
  const { camera, scene } = useThree();
  const { shot, progress } = useMemo(() => getRokiShotAtFrame(frame), [frame]);
  const storyTime = frame / ROKI_FPS;

  // Dynamic NICU blackout transition inside S17 at exact frame f5555 ("listrik tiba-tiba padam")!
  const effectiveNicuPower: NicuPowerState =
    shot.nicuBlackoutFrame !== undefined
      ? frame >= shot.nicuBlackoutFrame
        ? "blackout"
        : "calm"
      : shot.nicuPower ?? "calm";

  const effectiveMood: RokiLightingMood =
    shot.set === "nicu" && shot.nicuBlackoutFrame !== undefined
      ? frame >= shot.nicuBlackoutFrame
        ? "nicu_blackout"
        : "nicu_calm"
      : shot.lightingMood;

  const rig = LIGHTING_RIGS[effectiveMood];
  const envIdx = Math.min(frame, Math.max(0, (audioEnv?.envelope?.length || 1) - 1));
  const audioVolume = audioEnv?.envelope?.[envIdx] ?? 0;
  const audioCentroid = audioEnv?.centroids?.[envIdx] ?? 0.5;
  const audioViseme: MouthViseme = audioEnv?.visemes?.[envIdx] ?? "closed";

  const lookTargetVec = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    // Imperative background & fog on root scene (never JSX inside a group!)
    if (!scene.background || !(scene.background instanceof THREE.Color)) {
      scene.background = new THREE.Color(rig.bg);
    } else {
      scene.background.set(rig.bg);
    }
    if (!scene.fog || !(scene.fog instanceof THREE.Fog)) {
      scene.fog = new THREE.Fog(rig.bg, rig.fogNear, rig.fogFar);
    } else {
      scene.fog.color.set(rig.bg);
      scene.fog.near = rig.fogNear;
      scene.fog.far = rig.fogFar;
    }

    // Motivated camera movement feel:
    // - smooth: gentle cinema dolly/arc
    // - locked: serene static stillness
    // - handheld: organic emotional closeness
    // - urgentShake: motivated blackout jolt / panic tremor
    // - fastTrack: responsive energetic follow/lateral tracking matched to sprint speed + directional motion blur!
    // - snapPush: brisk emotional push-in with subtle motion momentum
    const style = shot.cameraStyle ?? "smooth";
    const easeCurve = (p: number) => {
      if (style === "fastTrack") {
        return THREE.MathUtils.clamp(0.18 * p * p * (3 - 2 * p) + 0.82 * p, 0, 1);
      }
      if (style === "snapPush") {
        return 1 - Math.pow(1 - p, 2.4);
      }
      if (style === "craneRise") {
        // video-shotcraft opening/crane-rise-reveal: brief 14% hold on detail -> brisk asymmetric lift + soft cushion!
        if (p < 0.14) return 0;
        const u = THREE.MathUtils.clamp((p - 0.14) / 0.86, 0, 1);
        return 1 - Math.pow(1 - u, 2.35);
      }
      return p * p * (3 - 2 * p);
    };

    const smoothP = easeCurve(progress);
    const totalShotFrames = Math.max(1, shot.endFrame - shot.startFrame);
    const prevP = easeCurve(Math.max(0, progress - 1 / totalShotFrames));

    let offX = Math.sin(storyTime * 0.42) * 0.012;
    let offY = Math.cos(storyTime * 0.55) * 0.008;
    if (style === "locked" || style === "craneRise" || style === "orbitArc") {
      offX = 0;
      offY = 0;
    } else if (style === "handheld") {
      offX = Math.sin(storyTime * 1.15) * 0.016 + Math.sin(storyTime * 2.3) * 0.005;
      offY = Math.cos(storyTime * 1.45) * 0.012 + Math.cos(storyTime * 2.7) * 0.004;
    } else if (style === "fastTrack") {
      offX = Math.sin(storyTime * 7.5) * 0.014;
      offY = Math.cos(storyTime * 11.2) * 0.012;
    } else if (style === "urgentShake") {
      const blackoutJolt =
        shot.nicuBlackoutFrame !== undefined && frame >= shot.nicuBlackoutFrame && frame < shot.nicuBlackoutFrame + 16
          ? Math.exp(-(frame - shot.nicuBlackoutFrame) * 0.22) * 0.045
          : 0.014;
      offX = Math.sin(storyTime * 19.0) * blackoutJolt;
      offY = Math.cos(storyTime * 23.0) * blackoutJolt * 0.85;
    }

    const tx = THREE.MathUtils.lerp(shot.targetStart[0], shot.targetEnd[0], smoothP);
    const ty = THREE.MathUtils.lerp(shot.targetStart[1], shot.targetEnd[1], smoothP);
    const tz = THREE.MathUtils.lerp(shot.targetStart[2], shot.targetEnd[2], smoothP);

    let cx = THREE.MathUtils.lerp(shot.cameraStart[0], shot.cameraEnd[0], smoothP) + offX;
    let cy = THREE.MathUtils.lerp(shot.cameraStart[1], shot.cameraEnd[1], smoothP) + offY;
    let cz = THREE.MathUtils.lerp(shot.cameraStart[2], shot.cameraEnd[2], smoothP);

    // video-shotcraft camera/tension-camera-moves: controlled 3D orbital arc around target on climax/reveal beats!
    if (style === "orbitArc") {
      const orbitRad = (shot.orbitDeg ?? 18) * (Math.PI / 180) * (smoothP - 0.5);
      const rx = cx - tx;
      const rz = cz - tz;
      const cosO = Math.cos(orbitRad);
      const sinO = Math.sin(orbitRad);
      cx = tx + rx * cosO + rz * sinO;
      cz = tz - rx * sinO + rz * cosO;
    }

    camera.position.set(cx, cy, cz);
    lookTargetVec.set(tx, ty, tz);
    camera.lookAt(lookTargetVec);

    if (camera instanceof THREE.PerspectiveCamera) {
      const fov = THREE.MathUtils.lerp(shot.fovStart, shot.fovEnd, smoothP);
      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }

    // Deterministic velocity-based Motion Blur ONLY on fast dynamic tracking/push/shock shots (0 blur on calm shots!)
    if (style === "fastTrack" || style === "snapPush") {
      const prevCx = THREE.MathUtils.lerp(shot.cameraStart[0], shot.cameraEnd[0], prevP);
      const prevCy = THREE.MathUtils.lerp(shot.cameraStart[1], shot.cameraEnd[1], prevP);
      const vx = -(cx - offX - prevCx) * 1.15;
      const vy = -(cy - offY - prevCy) * 1.15;
      motionBlurOverrideRef.current.forcedVelocity = [
        THREE.MathUtils.clamp(vx, -0.026, 0.026),
        THREE.MathUtils.clamp(vy, -0.02, 0.02),
      ];
    } else if (
      style === "urgentShake" &&
      shot.nicuBlackoutFrame !== undefined &&
      frame >= shot.nicuBlackoutFrame &&
      frame < shot.nicuBlackoutFrame + 12
    ) {
      const decay = Math.exp(-(frame - shot.nicuBlackoutFrame) * 0.28);
      motionBlurOverrideRef.current.forcedVelocity = [
        Math.sin(storyTime * 21.0) * 0.014 * decay,
        Math.cos(storyTime * 25.0) * 0.012 * decay,
      ];
    } else {
      motionBlurOverrideRef.current.forcedVelocity = [0, 0];
    }
  });

  // Motivated atmospheric particles & subtle volumetric window shafts (NEVER in sterile NICU/vet!)
  const atmospherePreset: AtmospherePreset =
    shot.set === "park"
      ? "park_pollen"
      : shot.set === "porch"
        ? "porch_warm"
        : effectiveMood === "bedroom_afternoon" || effectiveMood === "bedroom_golden_silence"
          ? "golden_dust"
          : effectiveMood === "bedroom_day" || effectiveMood === "home_golden"
            ? "sunlit_dust"
            : "none";
  const showSunShafts =
    (shot.set === "bedroom" || shot.set === "home") &&
    (effectiveMood === "bedroom_day" ||
      effectiveMood === "bedroom_afternoon" ||
      effectiveMood === "bedroom_golden_silence" ||
      effectiveMood === "home_golden");

  return (
    <group name="RokiFilmSceneRoot">
      {/* Physical Environment IBL */}
      <Environment resolution={128} environmentIntensity={rig.envInt}>
        <Lightformer form="rect" intensity={1.8} position={[0, 6, 2]} scale={[8, 4, 1]} color={rig.hemiSky} />
        <Lightformer form="circle" intensity={1.4} position={[5, 3, 2]} scale={3} color={rig.keyColor} />
        <Lightformer form="rect" intensity={0.9} position={[-5, 2, -2]} scale={[5, 4, 1]} color={rig.fillColor} />
      </Environment>

      {/* Animated Atmospheric SkyDome with drifting painterly clouds for Outdoor Shots */}
      {rig.skyPreset && <SkyDome preset={rig.skyPreset} storyTime={storyTime} />}

      {/* Motivated Subtle Atmospheric Particles & Soft Volumetric Window Sunbeams */}
      <AtmosphericParticles
        preset={atmospherePreset}
        deterministicTime={storyTime}
        showSunShafts={showSunShafts}
      />

      {/* Time-of-Day Physical Lighting Rig */}
      <hemisphereLight args={[rig.hemiSky, rig.hemiGround, rig.hemiInt]} />
      <directionalLight
        position={rig.keyPos}
        intensity={rig.keyInt}
        color={rig.keyColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={0.5}
        shadow-camera-far={24}
        shadow-camera-left={-5.5}
        shadow-camera-right={5.5}
        shadow-camera-top={5.5}
        shadow-camera-bottom={-5.5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
      />
      <directionalLight position={rig.fillPos} intensity={rig.fillInt} color={rig.fillColor} />
      <directionalLight position={rig.rimPos} intensity={rig.rimInt} color={rig.rimColor} />

      {/* Grounding Contact Shadows */}
      <ContactShadows
        position={[0, 0.003, 0]}
        opacity={effectiveMood === "nicu_blackout" ? 0.35 : 0.42}
        scale={10}
        blur={2.1}
        far={3.5}
        resolution={256}
        frames={1}
      />

      {/* Dedicated Story Set (7 Distinct Interconnected 3D Worlds!) */}
      {shot.set === "city" && <CityEnvironment hideTraffic={true} hideSkyBackdrop={true} />}
      {shot.set === "park" && (
        <SunnyParkScene
          deterministicTime={storyTime}
          goldenHour={effectiveMood === "city_golden"}
        />
      )}
      {shot.set === "porch" && <HomePorchGardenScene deterministicTime={storyTime} />}
      {shot.set === "bedroom" && (
        <MilaBedroomScene
          mood={shot.bedroomMood ?? "warm_day"}
          showFoodBowl={shot.bedroomFoodBowl ?? true}
          showFeatherToy={shot.bedroomFeatherToy ?? false}
        />
      )}
      {shot.set === "vet" && <VetClinicScene />}
      {shot.set === "home" && (
        <CozyHomeScene mood={shot.homeMood ?? "cold_grief"} hideCoffeeTable={true} />
      )}
      {shot.set === "nicu" && (
        <NicuIncubatorScene powerState={effectiveNicuPower} deterministicTime={storyTime} />
      )}

      {/* Human Cast */}
      {shot.humans.map((member) => (
        <HumanActor
          key={`${shot.id}_${member.id}`}
          member={member}
          humans={shot.humans}
          pets={shot.pets}
          frame={frame}
          progress={progress}
          storyTime={storyTime}
          audioVolume={audioVolume}
          audioCentroid={audioCentroid}
          audioViseme={audioViseme}
        />
      ))}

      {/* Rigged Pets (Roki & Supporting Cats/Dogs) */}
      {shot.pets.map((pet) => (
        <PetActor
          key={`${shot.id}_${pet.id}`}
          pet={pet}
          humans={shot.humans}
          pets={shot.pets}
          frame={frame}
          progress={progress}
          storyTime={storyTime}
          audioVolume={audioVolume}
          audioViseme={audioViseme}
        />
      ))}
    </group>
  );
}
