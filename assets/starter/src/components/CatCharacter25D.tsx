import { MutableRefObject, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CartoonEye2D, CartoonEyeHandle } from "./CartoonEye2D";
import { LipSyncLiveSignal } from "./Character25D";
import { getSoftFurMicroMaps } from "../utils/proceduralTextures";

export type CatVariant = "roki" | "roki_young" | "friend_cat";
export type CatPose =
  | "sitting"
  | "standing"
  | "playing"
  | "sleeping"
  | "lyingHappy"
  | "lyingSick"
  | "passedAway"
  | "runningPanic"
  | "shoutingUp";

export type CatExpression =
  | "neutral"
  | "happy"
  | "curious"
  | "loving"
  | "sick"
  | "weak"
  | "sleeping"
  | "passedAway"
  | "panicked"
  | "shouting";

export interface CatCharacter25DProps {
  variant?: CatVariant;
  pose?: CatPose;
  expression?: CatExpression;
  lipSyncRef: MutableRefObject<LipSyncLiveSignal>;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  headYaw?: number;
  headPitch?: number;
  gazeX?: number;
  gazeY?: number;
  deterministicTime?: number;
  blinkOffset?: number;
  beingPetted?: boolean;
  /** 0..1 tactile petting intensity synchronized to Mila's hand approach & lift */
  petBlend?: number;
}

interface CatPalette {
  furMain: string;
  furCream: string;
  furStripe: string;
  innerEar: string;
  nose: string;
  collar: string;
  bell: string;
  lidColor: string;
}

const CAT_PALETTES: Record<CatVariant, CatPalette> = {
  roki: {
    furMain: "#e5964a",
    furCream: "#fbf2e3",
    furStripe: "#ba682b",
    innerEar: "#f2aba6",
    nose: "#e5848c",
    collar: "#c63d44",
    bell: "#f0c454",
    lidColor: "#e5964a",
  },
  roki_young: {
    furMain: "#eda053",
    furCream: "#fff6e8",
    furStripe: "#c46e2c",
    innerEar: "#f5b3ad",
    nose: "#ec8a92",
    collar: "#d2454c",
    bell: "#f5cc5c",
    lidColor: "#eda053",
  },
  friend_cat: {
    furMain: "#727c8f",
    furCream: "#f6f7fa",
    furStripe: "#4b5466",
    innerEar: "#f0b4b8",
    nose: "#e596a0",
    collar: "#3f8fb8",
    bell: "#e8d274",
    lidColor: "#727c8f",
  },
};

const INK = "#090a0d";

function createSeatedTorsoGeo(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.118, 0.012),
    new THREE.Vector2(0.146, 0.06),
    new THREE.Vector2(0.148, 0.135),
    new THREE.Vector2(0.128, 0.22),
    new THREE.Vector2(0.102, 0.285),
    new THREE.Vector2(0.072, 0.325),
    new THREE.Vector2(0.001, 0.34),
  ];
  return new THREE.LatheGeometry(pts, 30);
}

function createEarGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.052, 0);
  shape.quadraticCurveTo(-0.044, 0.066, 0.0, 0.114);
  shape.quadraticCurveTo(0.044, 0.066, 0.052, 0);
  shape.quadraticCurveTo(0.0, -0.01, -0.052, 0);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.008,
    bevelSegments: 3,
    curveSegments: 18,
  });
  g.translate(0, 0, -0.011);
  return g;
}

function createSeatedTailGeo(): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.02, 0.025, -0.11),
    new THREE.Vector3(0.09, 0.095, -0.2),
    new THREE.Vector3(0.14, 0.19, -0.23),
    new THREE.Vector3(0.11, 0.255, -0.19),
  ]);
  return new THREE.TubeGeometry(curve, 24, 0.024, 12, false);
}

/**
 * Dedicated ground-hugging horizontal curled tail for lying / sleeping / sick poses!
 * Sweeps cleanly around Roki's flank right on top of the duvet — NEVER sticks over his back!
 */
function createLyingTailGeo(): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.028, -0.17),
    new THREE.Vector3(-0.09, 0.024, -0.22),
    new THREE.Vector3(-0.185, 0.022, -0.16),
    new THREE.Vector3(-0.205, 0.022, -0.03),
    new THREE.Vector3(-0.165, 0.024, 0.09),
  ]);
  return new THREE.TubeGeometry(curve, 24, 0.024, 12, false);
}

function createWhiskerGeo(dir: number, angleY: number): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(dir * 0.05, angleY * 0.016, 0.008),
    new THREE.Vector3(dir * 0.102, angleY * 0.028 - 0.005, 0.002),
  ]);
  return new THREE.TubeGeometry(curve, 10, 0.0034, 6, false);
}

function createCatSmileGeo(): THREE.TubeGeometry {
  // Cute gentle ":3" feline mouth
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.031, 0.004, 0),
    new THREE.Vector3(-0.015, -0.009, 0.003),
    new THREE.Vector3(0.0, 0.003, 0.004),
    new THREE.Vector3(0.015, -0.009, 0.003),
    new THREE.Vector3(0.031, 0.004, 0),
  ]);
  return new THREE.TubeGeometry(curve, 18, 0.0042, 8, false);
}

function createCatGentleQuietMouthGeo(): THREE.TubeGeometry {
  // Soft, tender, slightly parted quiet kitten mouth (NEVER an angry frown!)
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.021, -0.002, 0),
    new THREE.Vector3(0.0, -0.005, 0.003),
    new THREE.Vector3(0.021, -0.002, 0),
  ]);
  return new THREE.TubeGeometry(curve, 12, 0.0038, 8, false);
}

export function CatCharacter25D({
  variant = "roki",
  pose = "sitting",
  expression = "neutral",
  lipSyncRef,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  headYaw = 0,
  headPitch = 0,
  gazeX = 0,
  gazeY = 0,
  deterministicTime,
  blinkOffset = 1.1,
  beingPetted = false,
  petBlend = 1.0,
}: CatCharacter25DProps) {
  const pal = CAT_PALETTES[variant];
  const furMaps = useMemo(() => getSoftFurMicroMaps(), []);

  const uprightBodyRef = useRef<THREE.Group>(null);
  const uprightTorsoRef = useRef<THREE.Group>(null);
  const lyingBodyRef = useRef<THREE.Group>(null);
  const lyingTorsoRef = useRef<THREE.Group>(null);
  const headPivotRef = useRef<THREE.Group>(null);
  const leftEarRef = useRef<THREE.Group>(null);
  const rightEarRef = useRef<THREE.Group>(null);
  const tailPivotRef = useRef<THREE.Group>(null);
  const lyingTailRef = useRef<THREE.Group>(null);
  const frontLeftPawRef = useRef<THREE.Group>(null);
  const frontRightPawRef = useRef<THREE.Group>(null);
  const backLeftPawRef = useRef<THREE.Group>(null);
  const backRightPawRef = useRef<THREE.Group>(null);

  const leftEyeRef = useRef<CartoonEyeHandle>(null);
  const rightEyeRef = useRef<CartoonEyeHandle>(null);

  const mouthClosedRef = useRef<THREE.Mesh>(null);
  const mouthQuietRef = useRef<THREE.Mesh>(null);
  const mouthOpenRef = useRef<THREE.Group>(null);

  const geos = useMemo(() => {
    return {
      torso: createSeatedTorsoGeo(),
      ear: createEarGeo(),
      tailSeated: createSeatedTailGeo(),
      tailLying: createLyingTailGeo(),
      smile: createCatSmileGeo(),
      quietMouth: createCatGentleQuietMouthGeo(),
      wL1: createWhiskerGeo(-1, 0.62),
      wL2: createWhiskerGeo(-1, 0.0),
      wL3: createWhiskerGeo(-1, -0.62),
      wR1: createWhiskerGeo(1, 0.62),
      wR2: createWhiskerGeo(1, 0.0),
      wR3: createWhiskerGeo(1, -0.62),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [geos]);

  const isLying = pose === "sleeping" || pose === "lyingHappy" || pose === "lyingSick" || pose === "passedAway";

  useFrame(({ clock }) => {
    const t = deterministicTime !== undefined ? deterministicTime : clock.getElapsedTime();
    const isDead = pose === "passedAway" || expression === "passedAway";
    const isSleeping = pose === "sleeping" || expression === "sleeping";
    const isSick = pose === "lyingSick" || expression === "sick" || expression === "weak";
    const isPanic =
      pose === "runningPanic" || pose === "shoutingUp" || expression === "panicked" || expression === "shouting";

    // Subtle organic breathing (stops completely on passedAway, shallow & slow when sick)
    const breathSpeed = isPanic ? 4.8 : isSick ? 1.1 : isSleeping ? 1.2 : 2.0;
    const breathAmp = isDead ? 0.0 : isSick ? 0.014 : isPanic ? 0.032 : 0.018;
    const breath = Math.sin(t * breathSpeed + blinkOffset) * breathAmp;

    // 1. Toggle dedicated upright vs dedicated lying cat anatomy!
    if (uprightBodyRef.current) uprightBodyRef.current.visible = !isLying;
    if (lyingBodyRef.current) lyingBodyRef.current.visible = isLying;

    if (!isLying && uprightBodyRef.current) {
      if (pose === "standing" || pose === "runningPanic") {
        const runBob = pose === "runningPanic" ? Math.abs(Math.sin(t * 14.5)) * 0.042 : 0;
        uprightBodyRef.current.position.set(0, 0.145 + runBob, 0);
        uprightBodyRef.current.rotation.set(pose === "runningPanic" ? 0.86 : 0.72, 0, 0);
      } else if (pose === "shoutingUp") {
        const tenseBounce = Math.sin(t * 7.2) * 0.008;
        uprightBodyRef.current.position.set(0, 0.02 + tenseBounce, 0);
        uprightBodyRef.current.rotation.set(-0.06, 0, 0);
      } else if (pose === "playing") {
        uprightBodyRef.current.position.set(0, 0.015 + Math.abs(Math.sin(t * 3.8)) * 0.014, 0);
        uprightBodyRef.current.rotation.set(0.06, 0, Math.sin(t * 2.4) * 0.045);
      } else {
        // Classic natural upright seated cat with subtle weight shift!
        const weightShift = Math.sin(t * 0.65 + blinkOffset) * 0.012;
        uprightBodyRef.current.position.set(weightShift, 0, 0);
        uprightBodyRef.current.rotation.set(0.05, 0, -weightShift * 1.4);
      }
      if (uprightTorsoRef.current) {
        uprightTorsoRef.current.scale.set(1 + breath * 0.6, 1 + breath * 0.45, 1 + breath * 0.85);
      }
    }

    if (isLying && lyingTorsoRef.current) {
      // Gentle sleeping/sick ribcage rise and fall flush on duvet!
      lyingTorsoRef.current.scale.set(
        0.96 + breath * 0.7,
        0.74 + breath * 1.15,
        1.38 + breath * 0.45
      );
    }

    // Subtle organic tactile response when being gently stroked by Mila (only while alive!)
    const petW = beingPetted && !isDead ? THREE.MathUtils.clamp(petBlend, 0, 1) : 0;
    const petCycle = petW > 0.01 ? Math.sin(t * 2.15 - 0.35) * petW : 0;
    const petPress = petW > 0.01 ? Math.max(0, Math.sin(t * 2.15 - 0.35)) * petW : 0;

    // 2. Head placement & organic rotation (separate exact ergonomic anchor for lying vs seated!)
    if (headPivotRef.current) {
      if (isLying) {
        const restY = isDead || isSleeping ? 0.128 : 0.155;
        const sickBreathNod = isDead ? 0 : breath * 0.85;
        headPivotRef.current.position.set(0, restY + breath * 0.14 - petPress * 0.009, 0.172);
        headPivotRef.current.rotation.set(
          (isDead || isSleeping ? 0.16 : 0.04) + headPitch * 0.55 + sickBreathNod + petPress * 0.075,
          headYaw * 0.62,
          (isDead ? 0.16 : isSleeping ? 0.12 : 0.06) + petCycle * 0.035
        );
      } else if (pose === "standing" || pose === "runningPanic") {
        headPivotRef.current.position.set(0, 0.34, 0.25);
        headPivotRef.current.rotation.set(
          -0.06 + headPitch * 0.65,
          headYaw * 0.72,
          pose === "runningPanic" ? Math.sin(t * 14.5) * 0.05 : 0
        );
      } else if (pose === "shoutingUp") {
        headPivotRef.current.position.set(0, 0.365, 0.03);
        headPivotRef.current.rotation.set(-0.32 + headPitch * 0.5, headYaw * 0.6, Math.sin(t * 8.5) * 0.025);
      } else {
        const idleYaw = Math.sin(t * 0.85 + blinkOffset) * 0.045;
        const idleRoll = pose === "playing" ? Math.sin(t * 2.8) * 0.11 : Math.cos(t * 0.7 + blinkOffset) * 0.035;
        // When healthy seated Roki is being petted, he leans warmly upward into Mila's palm!
        headPivotRef.current.position.set(0, 0.352 + petPress * 0.008, 0.025);
        headPivotRef.current.rotation.set(headPitch * 0.85 - petPress * 0.08, headYaw + idleYaw, idleRoll + petCycle * 0.04);
      }
    }

    // 3. Articulated expressive feline ears (soft side droop when sick/sad, subtle fold during head stroke!)
    const earDroop = (isDead ? 0.38 : isSick ? 0.32 : isSleeping ? 0.22 : 0.0) + petPress * 0.18;
    const earBack = (isPanic ? -0.28 : 0.0) - petPress * 0.14;
    const earTwitch =
      !isDead && !isSleeping && !isSick && Math.sin(t * 1.7 + blinkOffset * 3.1) > 0.94 ? 0.13 : 0;
    if (leftEarRef.current) {
      leftEarRef.current.rotation.set(earBack, 0, 0.22 + earDroop + earTwitch);
    }
    if (rightEarRef.current) {
      rightEarRef.current.rotation.set(earBack, 0, -0.22 - earDroop);
    }

    // 4. Upright paws animation
    if (!isLying && frontLeftPawRef.current && frontRightPawRef.current) {
      if (pose === "playing") {
        frontLeftPawRef.current.rotation.set(-0.12, 0, 0);
        frontRightPawRef.current.rotation.set(-1.12 - Math.sin(t * 6.0) * 0.38, 0, -0.16);
      } else if (pose === "runningPanic") {
        const stride = Math.sin(t * 14.5) * 0.65;
        frontLeftPawRef.current.rotation.set(-0.62 + stride, 0, 0);
        frontRightPawRef.current.rotation.set(-0.62 - stride, 0, 0);
      } else if (pose === "shoutingUp") {
        frontLeftPawRef.current.rotation.set(-1.12, 0, 0.12);
        frontRightPawRef.current.rotation.set(-1.12, 0, -0.12);
      } else {
        frontLeftPawRef.current.rotation.set(-0.08, 0, 0);
        frontRightPawRef.current.rotation.set(-0.08, 0, 0);
      }
    }
    if (!isLying && backLeftPawRef.current && backRightPawRef.current) {
      if (pose === "runningPanic") {
        const stride = Math.sin(t * 14.5 + Math.PI) * 0.6;
        backLeftPawRef.current.rotation.set(-0.52 + stride, 0, 0);
        backRightPawRef.current.rotation.set(-0.52 - stride, 0, 0);
      } else {
        backLeftPawRef.current.rotation.set(0, 0, 0);
        backRightPawRef.current.rotation.set(0, 0, 0);
      }
    }

    // 5. Tail animation (upright graceful S-swish vs subtle cozy tip sway when lying!)
    if (!isLying && tailPivotRef.current) {
      if (isPanic) {
        tailPivotRef.current.rotation.set(-0.35, Math.sin(t * 12) * 0.22, 0);
      } else {
        const swish =
          Math.sin(t * (pose === "playing" ? 4.0 : 1.65) + blinkOffset) *
          (pose === "playing" ? 0.34 : 0.2);
        tailPivotRef.current.rotation.set(0.06, swish, swish * 0.24);
      }
    }
    if (isLying && lyingTailRef.current) {
      const tinySway = isDead || isSleeping ? 0 : Math.sin(t * 0.85 + blinkOffset) * 0.03;
      lyingTailRef.current.rotation.set(0, tinySway, 0);
    }

    // 6. BIG SOULFUL GENTLE EYES — FIXED SAD/SICK LID TILT SIGN (`/ \`, NEVER angry `\ /`!)
    const blinkCycle = (t + blinkOffset) % 4.15;
    const blinkAmt =
      isDead || isSleeping
        ? 1.0
        : blinkCycle > 3.98
          ? Math.sin(((blinkCycle - 3.98) / 0.17) * Math.PI)
          : 0.0;

    const happyClosed = expression === "happy" || expression === "loving";
    const peacefulClosed = isDead || isSleeping;
    let upperLid = blinkAmt;
    let lowerLid = 0;
    let sadDroopTilt = 0; // POSITIVE on left eye, NEGATIVE on right eye -> gentle tender "/ \"!
    let pupilRadius = 0.35;

    if (expression === "sick" || expression === "weak") {
      upperLid = Math.max(blinkAmt, expression === "weak" ? 0.42 : 0.3);
      lowerLid = 0.06;
      sadDroopTilt = 0.22; // Soft puppy-cat sad/tired outer-corner droop!
      pupilRadius = 0.37; // Big tender dilated sweet pupils!
    } else if (expression === "panicked" || expression === "shouting") {
      upperLid = blinkAmt * 0.25;
      pupilRadius = 0.25;
    } else if (expression === "curious") {
      pupilRadius = 0.39;
    }

    const px = THREE.MathUtils.clamp(gazeX * 0.3, -0.32, 0.32);
    const py = THREE.MathUtils.clamp(gazeY * 0.26, -0.26, 0.26);

    leftEyeRef.current?.setState({
      pupilX: px,
      pupilY: py,
      pupilRadius,
      upperLid,
      lowerLid,
      lidTilt: sadDroopTilt, // +tilt lowers -X (outer left corner) -> GENTLE SAD "/"!
      lidCurve: 0.1,
      happyClosed,
      peacefulClosed,
    });
    rightEyeRef.current?.setState({
      pupilX: px,
      pupilY: py,
      pupilRadius,
      upperLid,
      lowerLid,
      lidTilt: -sadDroopTilt, // -tilt lowers +X (outer right corner) -> GENTLE SAD "\"!
      lidCurve: 0.1,
      happyClosed,
      peacefulClosed,
    });

    // 7. STRICT MULTI-VISEME LIP-SYNC MOUTH: opens ONLY inside exact active direct-speech speakingRanges!
    const vol = lipSyncRef.current?.volume ?? 0;
    const vis = lipSyncRef.current?.activeViseme ?? "closed";
    const isSpeakingNow = vol > 0.08 && vis !== "closed";
    if (mouthClosedRef.current && mouthQuietRef.current && mouthOpenRef.current) {
      mouthClosedRef.current.visible = !isSpeakingNow && !isSick && !isPanic;
      mouthQuietRef.current.visible = !isSpeakingNow && (isSick || isPanic);
      mouthOpenRef.current.visible = isSpeakingNow;
      if (isSpeakingNow) {
        const shapeX =
          expression === "shouting"
            ? 1.2
            : vis === "E" || vis === "I"
              ? 1.24
              : vis === "U" || vis === "O"
                ? 0.78
                : 1.04;
        const shapeY =
          expression === "shouting"
            ? 0.95 + Math.min(1, vol * 1.3) * 0.85
            : (vis === "A" ? 1.25 : vis === "O" ? 1.1 : 0.82) * (0.62 + Math.min(1, vol) * 0.65);
        mouthOpenRef.current.scale.set(shapeX, shapeY, 1);
      }
    }
  });

  return (
    <group position={position} rotation={rotation} scale={scale} name={`CatCharacter25D_${variant}`}>
      {/* ================================================================= */}
      {/* 1. DEDICATED UPRIGHT / SEATED / STANDING / RUNNING / SHOUTING BODY */}
      {/* ================================================================= */}
      <group ref={uprightBodyRef} visible={!isLying}>
        <group ref={uprightTorsoRef}>
          <mesh geometry={geos.torso} castShadow receiveShadow>
            <meshStandardMaterial
              color={pal.furMain}
              roughness={0.89}
              metalness={0.01}
              bumpMap={furMaps.bumpMap}
              bumpScale={0.008}
              roughnessMap={furMaps.roughnessMap}
            />
          </mesh>
          <mesh geometry={geos.torso} scale={[1.052, 1.028, 1.052]}>
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </mesh>
          {/* Soft Cream Chest & Belly Ruff */}
          <mesh position={[0, 0.185, 0.098]} scale={[0.84, 1.12, 0.56]} castShadow>
            <sphereGeometry args={[0.094, 20, 16]} />
            <meshStandardMaterial color={pal.furCream} roughness={0.92} />
          </mesh>
          {/* Subtle Flush Back Tabby Stripes */}
          {[0.12, 0.185, 0.245].map((yPos, idx) => (
            <mesh key={idx} position={[0, yPos, -0.104]} rotation={[0.08, 0, 0]} scale={[1.22, 0.19, 0.42]}>
              <sphereGeometry args={[0.07, 14, 10]} />
              <meshStandardMaterial color={pal.furStripe} roughness={0.9} />
            </mesh>
          ))}
          {/* Red Collar + Glossy Golden Bell */}
          <mesh position={[0, 0.305, 0.01]} rotation={[Math.PI * 0.5 + 0.08, 0, 0]} castShadow>
            <torusGeometry args={[0.086, 0.016, 12, 26]} />
            <meshStandardMaterial color={pal.collar} roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.305, 0.01]} rotation={[Math.PI * 0.5 + 0.08, 0, 0]} scale={[1.06, 1.06, 1.14]}>
            <torusGeometry args={[0.086, 0.018, 10, 24]} />
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </mesh>
          <mesh position={[0, 0.285, 0.105]} castShadow>
            <sphereGeometry args={[0.02, 14, 14]} />
            <meshStandardMaterial color={pal.bell} roughness={0.28} metalness={0.72} />
          </mesh>
          <mesh position={[0, 0.285, 0.105]} scale={1.14}>
            <sphereGeometry args={[0.02, 12, 12]} />
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </mesh>
        </group>

        {/* Seated Hind Haunches & Cream Paws */}
        {[-0.094, 0.094].map((hx, idx) => (
          <group
            key={idx}
            ref={idx === 0 ? backLeftPawRef : backRightPawRef}
            position={[hx, 0.072, -0.02]}
          >
            <mesh scale={[0.84, 1.04, 1.14]} castShadow>
              <sphereGeometry args={[0.066, 16, 14]} />
              <meshStandardMaterial color={pal.furMain} roughness={0.89} />
            </mesh>
            <mesh position={[0, -0.052, 0.048]} scale={[0.82, 0.54, 1.24]} castShadow>
              <sphereGeometry args={[0.041, 14, 12]} />
              <meshStandardMaterial color={pal.furCream} roughness={0.9} />
            </mesh>
            <mesh position={[0, -0.052, 0.048]} scale={[0.91, 0.64, 1.33]}>
              <sphereGeometry args={[0.041, 12, 10]} />
              <meshBasicMaterial color={INK} side={THREE.BackSide} />
            </mesh>
          </group>
        ))}

        {/* Seated Front Legs & Cream Paws */}
        {[-0.066, 0.066].map((fx, idx) => (
          <group
            key={idx}
            ref={idx === 0 ? frontLeftPawRef : frontRightPawRef}
            position={[fx, 0.195, 0.088]}
          >
            <mesh position={[0, -0.082, 0]} castShadow>
              <capsuleGeometry args={[0.027, 0.115, 8, 14]} />
              <meshStandardMaterial color={pal.furMain} roughness={0.89} />
            </mesh>
            <mesh position={[0, -0.082, 0]} scale={[1.14, 1.05, 1.14]}>
              <capsuleGeometry args={[0.027, 0.115, 8, 12]} />
              <meshBasicMaterial color={INK} side={THREE.BackSide} />
            </mesh>
            <mesh position={[0, -0.155, 0.018]} scale={[0.95, 0.62, 1.18]} castShadow>
              <sphereGeometry args={[0.035, 14, 12]} />
              <meshStandardMaterial color={pal.furCream} roughness={0.9} />
            </mesh>
            <mesh position={[0, -0.155, 0.018]} scale={[1.05, 0.72, 1.28]}>
              <sphereGeometry args={[0.035, 12, 10]} />
              <meshBasicMaterial color={INK} side={THREE.BackSide} />
            </mesh>
          </group>
        ))}

        {/* Upright Graceful S-Tail */}
        <group ref={tailPivotRef} position={[0, 0.078, -0.11]}>
          <mesh geometry={geos.tailSeated} castShadow>
            <meshStandardMaterial color={pal.furMain} roughness={0.88} />
          </mesh>
          <mesh geometry={geos.tailSeated} scale={[1.12, 1.08, 1.06]}>
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </mesh>
        </group>
      </group>

      {/* ================================================================= */}
      {/* 2. DEDICATED LYING / SLEEPING / SICK / PASSED-AWAY CAT ANATOMY!    */}
      {/*    Rests flush & cozily on duvet/towel with tucked paws & flat tail */}
      {/* ================================================================= */}
      <group ref={lyingBodyRef} visible={isLying}>
        {/* Warm Horizontal Curled Loaf Torso resting flush on mattress */}
        <group ref={lyingTorsoRef} position={[0, 0.105, -0.025]} scale={[0.96, 0.74, 1.38]}>
          <mesh castShadow receiveShadow>
            <sphereGeometry args={[0.148, 28, 22]} />
            <meshStandardMaterial
              color={pal.furMain}
              roughness={0.9}
              metalness={0.01}
              bumpMap={furMaps.bumpMap}
              bumpScale={0.008}
              roughnessMap={furMaps.roughnessMap}
            />
          </mesh>
          <mesh scale={1.045}>
            <sphereGeometry args={[0.148, 24, 18]} />
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </mesh>
          {/* Soft Tabby Back Stripes flush along spine */}
          {[-0.045, 0.01, 0.065].map((zOff, i) => (
            <mesh key={i} position={[0, 0.132, zOff]} scale={[1.05, 0.14, 0.22]}>
              <sphereGeometry args={[0.088, 14, 10]} />
              <meshStandardMaterial color={pal.furStripe} roughness={0.92} />
            </mesh>
          ))}
        </group>

        {/* Soft Cream Chest Cushion tucked neatly under chin */}
        <mesh position={[0, 0.088, 0.145]} scale={[0.92, 0.74, 0.72]} castShadow>
          <sphereGeometry args={[0.088, 18, 14]} />
          <meshStandardMaterial color={pal.furCream} roughness={0.92} />
        </mesh>

        {/* Visible Red Collar & Golden Bell resting gently on front chest */}
        <mesh position={[0, 0.105, 0.155]} rotation={[Math.PI * 0.25, 0, 0]}>
          <torusGeometry args={[0.084, 0.015, 10, 24]} />
          <meshStandardMaterial color={pal.collar} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.065, 0.232]} castShadow>
          <sphereGeometry args={[0.02, 14, 14]} />
          <meshStandardMaterial color={pal.bell} roughness={0.28} metalness={0.72} />
        </mesh>

        {/* Two Cozy Tucked Front Paws resting forward on blanket right under chin! */}
        {[-0.064, 0.064].map((px, idx) => (
          <group key={idx} position={[px, 0.032, 0.205]}>
            <mesh scale={[0.92, 0.58, 1.38]} castShadow receiveShadow>
              <sphereGeometry args={[0.042, 16, 12]} />
              <meshStandardMaterial color={pal.furCream} roughness={0.91} />
            </mesh>
            <mesh scale={[1.02, 0.68, 1.46]}>
              <sphereGeometry args={[0.042, 14, 10]} />
              <meshBasicMaterial color={INK} side={THREE.BackSide} />
            </mesh>
          </group>
        ))}

        {/* Two Folded Cozy Hind Haunches tucked neatly beside flanks */}
        {[-0.118, 0.118].map((hx, idx) => (
          <group key={idx} position={[hx, 0.068, -0.095]}>
            <mesh scale={[0.72, 0.82, 1.25]} castShadow receiveShadow>
              <sphereGeometry args={[0.075, 16, 14]} />
              <meshStandardMaterial color={pal.furMain} roughness={0.9} />
            </mesh>
            <mesh scale={[0.8, 0.9, 1.32]}>
              <sphereGeometry args={[0.075, 14, 12]} />
              <meshBasicMaterial color={INK} side={THREE.BackSide} />
            </mesh>
          </group>
        ))}

        {/* Dedicated Ground-Hugging Curled Horizontal Tail sweeping cleanly around flank + solid rounded tip! */}
        <group ref={lyingTailRef}>
          <mesh geometry={geos.tailLying} castShadow receiveShadow>
            <meshStandardMaterial color={pal.furMain} roughness={0.89} />
          </mesh>
          <mesh geometry={geos.tailLying} scale={[1.05, 1.15, 1.05]}>
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </mesh>
          <mesh position={[-0.165, 0.024, 0.09]} castShadow>
            <sphereGeometry args={[0.025, 12, 10]} />
            <meshStandardMaterial color={pal.furCream} roughness={0.9} />
          </mesh>
          <mesh position={[-0.165, 0.024, 0.09]} scale={1.16}>
            <sphereGeometry args={[0.025, 10, 8]} />
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </mesh>
        </group>
      </group>

      {/* ================================================================= */}
      {/* 3. SCULPTED EXPRESSIVE FELINE HEAD (Shared cleanly across poses!)  */}
      {/* ================================================================= */}
      <group ref={headPivotRef} position={[0, 0.352, 0.025]}>
        {/* Rounded Warm Feline Head */}
        <mesh position={[0, 0.075, 0]} scale={[1.1, 0.94, 0.96]} castShadow receiveShadow>
          <sphereGeometry args={[0.146, 30, 24]} />
          <meshStandardMaterial
            color={pal.furMain}
            roughness={0.88}
            metalness={0.01}
            bumpMap={furMaps.bumpMap}
            bumpScale={0.0085}
            roughnessMap={furMaps.roughnessMap}
          />
        </mesh>
        <mesh position={[0, 0.075, 0]} scale={[1.152, 0.992, 1.012]}>
          <sphereGeometry args={[0.146, 24, 20]} />
          <meshBasicMaterial color={INK} side={THREE.BackSide} />
        </mesh>

        {/* Soft Cream Lower Muzzle & Chin */}
        <mesh position={[-0.048, 0.032, 0.112]} scale={[1.04, 0.82, 0.72]} castShadow>
          <sphereGeometry args={[0.052, 16, 14]} />
          <meshStandardMaterial color={pal.furCream} roughness={0.91} />
        </mesh>
        <mesh position={[0.048, 0.032, 0.112]} scale={[1.04, 0.82, 0.72]} castShadow>
          <sphereGeometry args={[0.052, 16, 14]} />
          <meshStandardMaterial color={pal.furCream} roughness={0.91} />
        </mesh>
        <mesh position={[0, 0.018, 0.112]} scale={[1.02, 0.72, 0.65]}>
          <sphereGeometry args={[0.046, 14, 12]} />
          <meshStandardMaterial color={pal.furCream} roughness={0.91} />
        </mesh>

        {/* Smooth Flush Forehead Tabby Stripes (flat painted markings hugging crown cleanly!) */}
        {[-0.034, 0, 0.034].map((xOff, i) => (
          <mesh
            key={i}
            position={[xOff, 0.166 - Math.abs(xOff) * 0.2, 0.072]}
            rotation={[0.88, 0, -xOff * 2.2]}
            scale={[0.24, 0.7, 0.08]}
          >
            <sphereGeometry args={[0.03, 10, 8]} />
            <meshStandardMaterial color={pal.furStripe} roughness={0.9} />
          </mesh>
        ))}

        {/* Articulated Left & Right Cat Ears */}
        <group ref={leftEarRef} position={[-0.094, 0.172, -0.005]} rotation={[0, 0, 0.22]}>
          <mesh geometry={geos.ear} castShadow>
            <meshStandardMaterial color={pal.furMain} roughness={0.88} />
          </mesh>
          <mesh geometry={geos.ear} scale={[1.13, 1.09, 1.13]}>
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </mesh>
          <mesh geometry={geos.ear} position={[0, 0.01, 0.013]} scale={[0.6, 0.66, 0.44]}>
            <meshStandardMaterial color={pal.innerEar} roughness={0.8} />
          </mesh>
        </group>
        <group ref={rightEarRef} position={[0.094, 0.172, -0.005]} rotation={[0, 0, -0.22]}>
          <mesh geometry={geos.ear} castShadow>
            <meshStandardMaterial color={pal.furMain} roughness={0.88} />
          </mesh>
          <mesh geometry={geos.ear} scale={[1.13, 1.09, 1.13]}>
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </mesh>
          <mesh geometry={geos.ear} position={[0, 0.01, 0.013]} scale={[0.6, 0.66, 0.44]}>
            <meshStandardMaterial color={pal.innerEar} roughness={0.8} />
          </mesh>
        </group>

        {/* Big Soulful Expressive Cartoon Eyes with Glossy Catchlights */}
        <CartoonEye2D
          ref={leftEyeRef}
          position={[-0.056, 0.09, 0.136]}
          rotation={[0, -0.2, 0]}
          size={0.098}
          curvature={0.009}
          side="left"
          lidColor={pal.lidColor}
        />
        <CartoonEye2D
          ref={rightEyeRef}
          position={[0.056, 0.09, 0.136]}
          rotation={[0, 0.2, 0]}
          size={0.098}
          curvature={0.009}
          side="right"
          lidColor={pal.lidColor}
        />

        {/* Delicate Soft Pink Triangle Nose */}
        <mesh position={[0, 0.054, 0.15]} rotation={[0, 0, Math.PI]} scale={[1.12, 0.85, 0.7]}>
          <coneGeometry args={[0.016, 0.019, 3]} />
          <meshStandardMaterial color={pal.nose} roughness={0.45} />
        </mesh>

        {/* Tapered Curved Whiskers */}
        <group position={[-0.092, 0.038, 0.105]}>
          <mesh geometry={geos.wL1}><meshBasicMaterial color={INK} /></mesh>
          <mesh geometry={geos.wL2}><meshBasicMaterial color={INK} /></mesh>
          <mesh geometry={geos.wL3}><meshBasicMaterial color={INK} /></mesh>
        </group>
        <group position={[0.092, 0.038, 0.105]}>
          <mesh geometry={geos.wR1}><meshBasicMaterial color={INK} /></mesh>
          <mesh geometry={geos.wR2}><meshBasicMaterial color={INK} /></mesh>
          <mesh geometry={geos.wR3}><meshBasicMaterial color={INK} /></mesh>
        </group>

        {/* Strict Lip-Sync Cat Mouth */}
        <group position={[0, 0.028, 0.146]}>
          <mesh ref={mouthClosedRef} geometry={geos.smile}>
            <meshBasicMaterial color={INK} />
          </mesh>
          <mesh ref={mouthQuietRef} geometry={geos.quietMouth} visible={false}>
            <meshBasicMaterial color={INK} />
          </mesh>
          <group ref={mouthOpenRef} visible={false} position={[0, -0.006, 0.004]}>
            <mesh scale={[1.15, 1.0, 0.4]}>
              <sphereGeometry args={[0.026, 16, 12]} />
              <meshBasicMaterial color="#2a0d12" />
            </mesh>
            <mesh position={[0, -0.009, 0.007]} scale={[0.78, 0.55, 0.35]}>
              <sphereGeometry args={[0.021, 12, 10]} />
              <meshBasicMaterial color="#e36d7c" />
            </mesh>
            <mesh scale={[1.28, 1.14, 0.45]}>
              <sphereGeometry args={[0.026, 14, 10]} />
              <meshBasicMaterial color={INK} side={THREE.BackSide} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
