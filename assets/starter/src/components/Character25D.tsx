import { MutableRefObject, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { BoyCharacterVariant, CharacterControlState, MouthViseme } from "../types/studio";
import { CartoonEye2D, CartoonEyeHandle } from "./CartoonEye2D";
import { createTaperedHairLock, HairLockSpec } from "../utils/hairGeometry";
import { RealisticRoseBouquet } from "./props/RealisticRoseBouquet";
import { getFineFabricWeaveMaps } from "../utils/proceduralTextures";
import { computeConversationalGestures, TalkGestureStyle } from "../utils/conversationalGestures";

export interface LipSyncLiveSignal {
  volume: number; // 0..1
  spectralCentroid: number; // 0..1
  activeViseme: MouthViseme;
}

export type BoyHeldPropType = "none" | "envelope" | "soup" | "bouquet";

interface Character25DProps {
  control: CharacterControlState;
  lipSyncRef: MutableRefObject<LipSyncLiveSignal>;
  position?: [number, number, number];
  rotation?: [number, number, number];
  freezeIdle?: boolean;
  variant?: BoyCharacterVariant;
  deterministicTime?: number;
  heldProp?: BoyHeldPropType;
  blinkOffset?: number;
  suppressComicPop?: boolean;
  /** 0..1 continuous motion continuity envelope for wave/stride transitions */
  gestureBlend?: number;
  /** Context-aware conversational gesture style while speaking */
  talkStyle?: TalkGestureStyle;
  /** 0..1 smooth speech onset/offset envelope (prevents idle->talk->idle snaps) */
  talkBlend?: number;
}

interface BoyPalette {
  hoodie: string;
  hoodieShadow: string;
  pocket: string;
  hair: string;
  hairHighlight: string;
  boot: string;
  outfitStyle: "hoodie" | "jacketTie" | "hospital" | "sweater";
  hairStyle: "messy" | "sidePart" | "curlyAfro" | "slickBack";
  bodyScale: [number, number, number];
  hasGlasses?: boolean;
  hasMustache?: boolean;
  hasScarf?: boolean;
  hasStethoscope?: boolean;
  hideHood?: boolean;
}

const BOY_PALETTES: Record<BoyCharacterVariant, BoyPalette> = {
  raka: {
    hoodie: "#242730",
    hoodieShadow: "#181a21",
    pocket: "#2d313c",
    hair: "#22242c",
    hairHighlight: "#313442",
    boot: "#22252e",
    outfitStyle: "hoodie",
    hairStyle: "messy",
    bodyScale: [1.0, 1.0, 1.0],
  },
  ayah: {
    hoodie: "#5c4a3c",
    hoodieShadow: "#423429",
    pocket: "#685445",
    hair: "#42444f",
    hairHighlight: "#7b7f8f",
    boot: "#3b2f28",
    outfitStyle: "jacketTie",
    hairStyle: "sidePart",
    bodyScale: [1.06, 1.05, 1.04],
    hasGlasses: true,
    hasMustache: true,
    hideHood: true,
  },
  raka_hospital: {
    hoodie: "#a8cde0",
    hoodieShadow: "#8ab5cc",
    pocket: "#b6d8e8",
    hair: "#22242c",
    hairHighlight: "#313442",
    boot: "#3b4956",
    outfitStyle: "hospital",
    hairStyle: "messy",
    bodyScale: [1.0, 1.0, 1.0],
    hideHood: true,
  },
  flower_boy: {
    hoodie: "#b88c64",
    hoodieShadow: "#966f4c",
    pocket: "#c49a73",
    hair: "#4e3628",
    hairHighlight: "#6f4e3a",
    boot: "#4a382c",
    outfitStyle: "sweater",
    hairStyle: "curlyAfro",
    bodyScale: [0.95, 0.96, 0.95],
    hasScarf: true,
    hideHood: true,
  },
  vet: {
    hoodie: "#eef3f7",
    hoodieShadow: "#d5e0e8",
    pocket: "#e3ecf2",
    hair: "#2b2f3a",
    hairHighlight: "#494f62",
    boot: "#363c47",
    outfitStyle: "jacketTie",
    hairStyle: "slickBack",
    bodyScale: [0.97, 1.04, 0.97],
    hasGlasses: true,
    hasStethoscope: true,
    hideHood: true,
  },
};

interface SpringScalar {
  value: number;
  velocity: number;
}

function stepSpring(
  spring: SpringScalar,
  target: number,
  stiffness: number,
  damping: number,
  dt: number
): number {
  const force = (target - spring.value) * stiffness;
  spring.velocity = (spring.velocity + force * dt) * Math.exp(-damping * dt);
  spring.value += spring.velocity * dt;
  return spring.value;
}

const INK_BLACK = "#090a0d";
const SKIN_WHITE = "#f4f2ef";
const HOODIE_DARK = "#2d3039";
const HOODIE_SHADOW = "#20222a";
const HAIR_BLACK = "#24262f";
const HAIR_HIGHLIGHT = "#323542";
const BOOT_DARK = "#262932";
const BOOT_SOLE_GREY = "#c2c7d0";

/**
 * Helper to build extruded 2.5D shape + crisp black BackSide outline behind it.
 */
function OutlinedShape25D({
  shape,
  depth = 0.06,
  outlineScale = 1.07,
  outlineZOffset = -0.004,
  color,
  roughness = 0.82,
  emissive = "#000000",
  emissiveIntensity = 0,
  bevelSize = 0.008,
  bevelThickness = 0.008,
  bevelSegments = 3,
  castShadow = true,
  receiveShadow = true,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: {
  shape: THREE.Shape;
  depth?: number;
  outlineScale?: number;
  outlineZOffset?: number;
  color: string;
  roughness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  bevelSize?: number;
  bevelThickness?: number;
  bevelSegments?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  position?: [number, number, number];
  rotation?: [number, number, number];
}) {
  const geo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness,
      bevelSize,
      bevelSegments,
      curveSegments: 32,
    });
    g.translate(0, 0, -depth * 0.5);
    return g;
  }, [shape, depth, bevelSize, bevelThickness, bevelSegments]);

  const outlineGeo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: depth + 0.004,
      bevelEnabled: true,
      bevelThickness: bevelThickness + 0.007,
      bevelSize: bevelSize + 0.011,
      bevelSegments,
      curveSegments: 32,
    });
    g.translate(0, 0, -(depth + 0.004) * 0.5);
    return g;
  }, [shape, depth, bevelSize, bevelThickness, bevelSegments]);

  const fabricMaps = useMemo(() => (roughness >= 0.72 ? getFineFabricWeaveMaps() : null), [roughness]);

  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geo} castShadow={castShadow} receiveShadow={receiveShadow}>
        <meshStandardMaterial
          color={color}
          roughness={roughness}
          metalness={0.04}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          bumpMap={fabricMaps?.bumpMap}
          bumpScale={fabricMaps ? 0.0065 : 0}
          roughnessMap={fabricMaps?.roughnessMap}
        />
      </mesh>
      <mesh
        geometry={outlineGeo}
        position={[0, 0, outlineZOffset]}
        scale={[outlineScale, outlineScale, 1.0]}
      >
        <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

/**
 * Chunky High-Top Sneaker/Boot with grey midsole, laces, and crisp black outline.
 */
function HighTopBoot({ side }: { side: "left" | "right" }) {
  const flip = side === "left" ? -1 : 1;

  return (
    <group rotation={[0, flip * 0.22, 0]}>
      {/* Dark Thin Outsole Base (touches y = 0) */}
      <mesh position={[0, 0.008, 0.032]} castShadow receiveShadow>
        <boxGeometry args={[0.105, 0.016, 0.215]} />
        <meshStandardMaterial color={INK_BLACK} roughness={0.85} />
      </mesh>

      {/* Distinct Light-Grey Midsole */}
      <group position={[0, 0.031, 0.032]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.108, 0.032, 0.218]} />
          <meshStandardMaterial color={BOOT_SOLE_GREY} roughness={0.74} />
        </mesh>
        <mesh position={[0, 0, 0.104]} castShadow receiveShadow>
          <cylinderGeometry args={[0.054, 0.054, 0.032, 20]} />
          <meshStandardMaterial color={BOOT_SOLE_GREY} roughness={0.74} />
        </mesh>
        <mesh scale={[1.11, 1.24, 1.05]}>
          <boxGeometry args={[0.108, 0.032, 0.218]} />
          <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
        </mesh>
        <mesh position={[0, 0, 0.104]} scale={[1.11, 1.24, 1.11]}>
          <cylinderGeometry args={[0.054, 0.054, 0.032, 20]} />
          <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
        </mesh>
      </group>

      {/* Main Boot Upper Body */}
      <group position={[0, 0.078, 0.025]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.102, 0.068, 0.185]} />
          <meshStandardMaterial color={BOOT_DARK} roughness={0.76} />
        </mesh>
        <mesh position={[0, -0.004, 0.088]} scale={[1.0, 0.72, 1.05]} castShadow receiveShadow>
          <sphereGeometry args={[0.052, 20, 16]} />
          <meshStandardMaterial color={BOOT_DARK} roughness={0.74} />
        </mesh>
        <mesh scale={[1.12, 1.12, 1.07]}>
          <boxGeometry args={[0.102, 0.068, 0.185]} />
          <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
        </mesh>
        <mesh position={[0, -0.004, 0.088]} scale={[1.12, 0.84, 1.16]}>
          <sphereGeometry args={[0.052, 20, 16]} />
          <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
        </mesh>
      </group>

      {/* High Ankle Collar Cuff */}
      <group position={[0, 0.15, -0.015]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.056, 0.054, 0.105, 22]} />
          <meshStandardMaterial color={BOOT_DARK} roughness={0.78} />
        </mesh>
        <mesh scale={[1.14, 1.07, 1.14]}>
          <cylinderGeometry args={[0.056, 0.054, 0.105, 22]} />
          <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
        </mesh>
        <mesh position={[0, 0.052, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.054, 0.009, 10, 22]} />
          <meshBasicMaterial color={INK_BLACK} />
        </mesh>
      </group>

      {/* 3 Crisp Curved Shoe Laces */}
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          position={[0, 0.095 + i * 0.022, 0.068 - i * 0.012]}
          rotation={[0.25, 0, Math.PI / 2]}
        >
          <capsuleGeometry args={[0.006, 0.048, 6, 10]} />
          <meshStandardMaterial color="#3c404a" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Sculpted Cartoon White Mitten Hand that looks clean from BOTH front AND 90-degree side profile.
 */
function CartoonHand({ side }: { side: "left" | "right" }) {
  const innerDir = side === "left" ? 1 : -1;
  return (
    <group>
      {/* Seamless wrist plug joining cleanly into the sleeve cuff */}
      <mesh position={[0, -0.005, 0]} castShadow>
        <sphereGeometry args={[0.028, 14, 12]} />
        <meshStandardMaterial
          color={SKIN_WHITE}
          roughness={0.82}
          emissive="#f5eee6"
          emissiveIntensity={0.14}
        />
      </mesh>
      {/* Rounded palm & fingers mitten (slightly wider front-to-back in profile so it never looks thin/flat) */}
      <mesh position={[0, -0.042, 0.004]} scale={[0.88, 1.15, 0.82]} castShadow>
        <sphereGeometry args={[0.036, 18, 16]} />
        <meshStandardMaterial
          color={SKIN_WHITE}
          roughness={0.82}
          emissive="#f5eee6"
          emissiveIntensity={0.14}
        />
      </mesh>
      <mesh position={[0, -0.042, 0.004]} scale={[1.05, 1.3, 0.99]}>
        <sphereGeometry args={[0.036, 18, 16]} />
        <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
      </mesh>
      {/* Naturally angled front-inner thumb */}
      <mesh
        position={[innerDir * 0.022, -0.03, 0.022]}
        rotation={[0.45, 0, innerDir * -0.45]}
        castShadow
      >
        <capsuleGeometry args={[0.0115, 0.022, 8, 12]} />
        <meshStandardMaterial
          color={SKIN_WHITE}
          roughness={0.82}
          emissive="#f5eee6"
          emissiveIntensity={0.14}
        />
      </mesh>
      <mesh
        position={[innerDir * 0.022, -0.03, 0.022]}
        rotation={[0.45, 0, innerDir * -0.45]}
        scale={[1.42, 1.24, 1.42]}
      >
        <capsuleGeometry args={[0.0115, 0.022, 8, 12]} />
        <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

/**
 * Seamless 2.5D Hoodie Arm built with continuous rounded capsules centered on Shoulder & Elbow pivots,
 * so there are ZERO awkward dark seams or disconnected tubes even from 90-degree side profile!
 */
function HoodieArm({
  side,
  shoulderRef,
  elbowRef,
  wristRef,
  sleeveColor = HOODIE_DARK,
  cuffColor = HOODIE_SHADOW,
}: {
  side: "left" | "right";
  shoulderRef: MutableRefObject<THREE.Group | null>;
  elbowRef: MutableRefObject<THREE.Group | null>;
  wristRef: MutableRefObject<THREE.Group | null>;
  sleeveColor?: string;
  cuffColor?: string;
}) {
  const dir = side === "left" ? -1 : 1;

  return (
    <group
      ref={(el) => {
        shoulderRef.current = el;
      }}
      name={`${side === "left" ? "Left" : "Right"}ShoulderPivot`}
      position={[dir * 0.188, 0.455, 0.005]}
    >
      {/* Continuous Upper Sleeve Capsule (top cap centered cleanly at shoulder pivot [0,0,0]) */}
      <mesh position={[0, -0.105, 0]} castShadow receiveShadow>
        <capsuleGeometry args={[0.056, 0.21, 10, 20]} />
        <meshStandardMaterial color={sleeveColor} roughness={0.85} />
      </mesh>
      {/* Smooth Uniform BackSide Outline wrapping the entire upper arm + elbow ball seamlessly */}
      <mesh position={[0, -0.105, 0]}>
        <capsuleGeometry args={[0.066, 0.21, 10, 20]} />
        <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
      </mesh>

      {/* Elbow Pivot positioned cleanly at bottom hemisphere center [0, -0.21, 0] */}
      <group
        ref={(el) => {
          elbowRef.current = el;
        }}
        name={`${side === "left" ? "Left" : "Right"}ElbowPivot`}
        position={[0, -0.21, 0]}
      >
        {/* Forearm Sleeve Capsule stops cleanly INSIDE upper cuff (zero forearm/cuff Z-fighting!) */}
        <mesh position={[0, -0.064, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.052, 0.128, 10, 20]} />
          <meshStandardMaterial color={sleeveColor} roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.064, 0]}>
          <capsuleGeometry args={[0.061, 0.128, 10, 20]} />
          <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
        </mesh>

        {/* Ribbed Wrist Cuff sleeves cleanly over forearm hem with non-overlapping BackSide outline */}
        <mesh position={[0, -0.198, 0]} castShadow>
          <cylinderGeometry args={[0.057, 0.05, 0.06, 20]} />
          <meshStandardMaterial color={cuffColor} roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.198, 0]}>
          <cylinderGeometry args={[0.065, 0.058, 0.068, 20]} />
          <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
        </mesh>

        {/* Articulated Wrist + White Mitten Hand */}
        <group
          ref={(el) => {
            wristRef.current = el;
          }}
          position={[0, -0.232, 0.002]}
        >
          <CartoonHand side={side} />
        </group>
      </group>
    </group>
  );
}

/**
 * Multi-Shape Lip-Sync Mouth Renderer.
 */
function DynamicMouth({ visemeRef }: { visemeRef: MutableRefObject<MouthViseme> }) {
  const neutralRef = useRef<THREE.Group>(null);
  const closedRef = useRef<THREE.Group>(null);
  const aRef = useRef<THREE.Group>(null);
  const eRef = useRef<THREE.Group>(null);
  const iRef = useRef<THREE.Group>(null);
  const oRef = useRef<THREE.Group>(null);
  const uRef = useRef<THREE.Group>(null);
  const surprisedRef = useRef<THREE.Group>(null);
  const smileRef = useRef<THREE.Group>(null);
  const sadRef = useRef<THREE.Group>(null);

  const smileGeo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.034, 0.007, 0),
      new THREE.Vector3(0, -0.018, 0),
      new THREE.Vector3(0.034, 0.007, 0)
    );
    return new THREE.TubeGeometry(curve, 18, 0.0055, 8, false);
  }, []);

  const sadGeo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.031, -0.008, 0),
      new THREE.Vector3(0, 0.012, 0),
      new THREE.Vector3(0.031, -0.008, 0)
    );
    return new THREE.TubeGeometry(curve, 18, 0.0055, 8, false);
  }, []);

  useFrame(() => {
    const v = visemeRef.current;
    if (neutralRef.current) neutralRef.current.visible = v === "neutral";
    if (closedRef.current) closedRef.current.visible = v === "closed";
    if (aRef.current) aRef.current.visible = v === "A";
    if (eRef.current) eRef.current.visible = v === "E";
    if (iRef.current) iRef.current.visible = v === "I";
    if (oRef.current) oRef.current.visible = v === "O";
    if (uRef.current) uRef.current.visible = v === "U";
    if (surprisedRef.current) surprisedRef.current.visible = v === "surprised";
    if (smileRef.current) smileRef.current.visible = v === "smile";
    if (sadRef.current) sadRef.current.visible = v === "sad";
  });

  return (
    <group position={[0, -0.102, 0.172]} rotation={[0.42, 0, 0]}>
      <group ref={neutralRef}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.0055, 0.042, 6, 12]} />
          <meshBasicMaterial color={INK_BLACK} />
        </mesh>
      </group>
      <group ref={closedRef} visible={false}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.0045, 0.056, 6, 12]} />
          <meshBasicMaterial color={INK_BLACK} />
        </mesh>
      </group>
      <group ref={aRef} visible={false}>
        <mesh scale={[1.15, 0.95, 1]}>
          <circleGeometry args={[0.034, 24]} />
          <meshBasicMaterial color={INK_BLACK} />
        </mesh>
        <mesh position={[0, 0, 0.002]} scale={[0.92, 0.72, 1]}>
          <circleGeometry args={[0.031, 24]} />
          <meshBasicMaterial color="#2a1219" />
        </mesh>
        <mesh position={[0, -0.011, 0.004]} scale={[0.75, 0.42, 1]}>
          <circleGeometry args={[0.025, 18]} />
          <meshBasicMaterial color="#d46b79" />
        </mesh>
      </group>
      <group ref={eRef} visible={false}>
        <mesh scale={[1.42, 0.64, 1]}>
          <circleGeometry args={[0.032, 24]} />
          <meshBasicMaterial color={INK_BLACK} />
        </mesh>
        <mesh position={[0, 0, 0.002]} scale={[1.18, 0.44, 1]}>
          <circleGeometry args={[0.03, 24]} />
          <meshBasicMaterial color="#2a1219" />
        </mesh>
        <mesh position={[0, 0.007, 0.004]}>
          <planeGeometry args={[0.048, 0.009]} />
          <meshBasicMaterial color="#f5f6f8" />
        </mesh>
      </group>
      <group ref={iRef} visible={false}>
        <mesh scale={[1.25, 0.42, 1]}>
          <circleGeometry args={[0.028, 22]} />
          <meshBasicMaterial color={INK_BLACK} />
        </mesh>
        <mesh position={[0, 0, 0.002]} scale={[1.0, 0.22, 1]}>
          <circleGeometry args={[0.025, 22]} />
          <meshBasicMaterial color="#e8eaef" />
        </mesh>
      </group>
      <group ref={oRef} visible={false}>
        <mesh scale={[0.85, 1.05, 1]}>
          <circleGeometry args={[0.029, 24]} />
          <meshBasicMaterial color={INK_BLACK} />
        </mesh>
        <mesh position={[0, 0, 0.002]} scale={[0.62, 0.82, 1]}>
          <circleGeometry args={[0.026, 24]} />
          <meshBasicMaterial color="#2a1219" />
        </mesh>
      </group>
      <group ref={uRef} visible={false}>
        <mesh>
          <circleGeometry args={[0.018, 20]} />
          <meshBasicMaterial color={INK_BLACK} />
        </mesh>
        <mesh position={[0, 0, 0.002]}>
          <circleGeometry args={[0.011, 18]} />
          <meshBasicMaterial color="#2c141a" />
        </mesh>
      </group>
      <group ref={surprisedRef} visible={false}>
        <mesh scale={[0.92, 1.28, 1]}>
          <circleGeometry args={[0.036, 28]} />
          <meshBasicMaterial color={INK_BLACK} />
        </mesh>
        <mesh position={[0, 0, 0.002]} scale={[0.72, 1.04, 1]}>
          <circleGeometry args={[0.033, 28]} />
          <meshBasicMaterial color="#251017" />
        </mesh>
        <mesh position={[0, -0.018, 0.004]} scale={[0.6, 0.36, 1]}>
          <circleGeometry args={[0.024, 18]} />
          <meshBasicMaterial color="#d8707e" />
        </mesh>
      </group>
      <group ref={smileRef} visible={false}>
        <mesh geometry={smileGeo}>
          <meshBasicMaterial color={INK_BLACK} />
        </mesh>
      </group>
      <group ref={sadRef} visible={false}>
        <mesh geometry={sadGeo}>
          <meshBasicMaterial color={INK_BLACK} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Full 360-degree Sculpted 3D Messy Hair with middle-part bangs, soft natural hairline,
 * side tufts, and full layered back-of-head/nape locks (zero flat slabs or bald back!).
 */
function MessyPartedHair({
  hairRef,
  palette,
}: {
  hairRef: MutableRefObject<THREE.Group | null>;
  palette: BoyPalette;
}) {
  const lockSpecs = useMemo<Array<{ spec: HairLockSpec; highlight?: boolean }>>(
    () => [
      // === FRONT MIDDLE-PART BANGS (plush, fluffy, wavy curtain bangs above eyebrows!) ===
      {
        // Primary Left Full Sweeping Curtain Bang
        spec: {
          points: [
            [0.008, 0.262, 0.075],
            [-0.075, 0.222, 0.168],
            [-0.172, 0.142, 0.162],
            [-0.232, 0.042, 0.105],
          ],
          radiiX: [0.064, 0.088, 0.068, 0.016],
          radiiY: [0.038, 0.044, 0.034, 0.011],
        },
      },
      {
        // Secondary Left Outer Forehead / Cheek Framing Lock
        spec: {
          points: [
            [-0.04, 0.258, 0.035],
            [-0.162, 0.205, 0.125],
            [-0.248, 0.115, 0.078],
            [-0.274, 0.018, 0.028],
          ],
          radiiX: [0.066, 0.082, 0.062, 0.018],
          radiiY: [0.038, 0.044, 0.034, 0.011],
        },
      },
      {
        // Primary Right Full Curly Middle-Part Bang
        spec: {
          points: [
            [-0.006, 0.264, 0.075],
            [0.082, 0.224, 0.17],
            [0.18, 0.14, 0.164],
            [0.236, 0.045, 0.11],
          ],
          radiiX: [0.064, 0.09, 0.07, 0.016],
          radiiY: [0.038, 0.045, 0.034, 0.011],
        },
      },
      {
        // Right Signature Fluffy Outward Flick / Temple Lock
        spec: {
          points: [
            [0.045, 0.258, 0.035],
            [0.172, 0.205, 0.122],
            [0.262, 0.128, 0.072],
            [0.308, 0.085, 0.036],
          ],
          radiiX: [0.064, 0.078, 0.052, 0.012],
          radiiY: [0.038, 0.042, 0.03, 0.01],
        },
      },

      // === PLUSH VOLUMINOUS CROWN & MESSY TOP SILHOUETTE LOCKS ===
      {
        // High Loft Left Crown Volume Swoop
        highlight: true,
        spec: {
          points: [
            [0.03, 0.292, -0.02],
            [-0.085, 0.298, 0.042],
            [-0.208, 0.248, 0.034],
            [-0.298, 0.165, -0.012],
          ],
          radiiX: [0.082, 0.104, 0.078, 0.022],
          radiiY: [0.048, 0.056, 0.042, 0.014],
        },
      },
      {
        // High Loft Right Crown Volume Swoop
        highlight: true,
        spec: {
          points: [
            [-0.028, 0.295, -0.015],
            [0.095, 0.304, 0.045],
            [0.218, 0.248, 0.038],
            [0.305, 0.168, -0.01],
          ],
          radiiX: [0.082, 0.106, 0.078, 0.022],
          radiiY: [0.048, 0.058, 0.042, 0.014],
        },
      },
      {
        // Top Fluffy Cowlick / Center-Crown Wave (gives unmistakable plush silhouette!)
        highlight: true,
        spec: {
          points: [
            [-0.055, 0.285, 0.052],
            [0.015, 0.315, -0.032],
            [0.072, 0.275, -0.142],
            [0.095, 0.175, -0.215],
          ],
          radiiX: [0.084, 0.112, 0.098, 0.046],
          radiiY: [0.046, 0.058, 0.048, 0.024],
        },
      },
      {
        // Extra Upper-Left Messy Peak Lock (matches reference fluffy left crest!)
        spec: {
          points: [
            [-0.02, 0.282, -0.055],
            [-0.145, 0.278, -0.028],
            [-0.258, 0.212, -0.025],
            [-0.315, 0.132, -0.032],
          ],
          radiiX: [0.072, 0.088, 0.064, 0.016],
          radiiY: [0.042, 0.048, 0.034, 0.011],
        },
      },

      // === FULL LEFT & RIGHT SIDEBURN / OVER-EAR TEMPLE LAYERS (smooth 90° side profile, zero harsh notch!) ===
      {
        // Left Over-Ear Temple Bridge Lock (connects bangs seamlessly over top of ear to back hair!)
        spec: {
          points: [
            [-0.095, 0.242, 0.01],
            [-0.218, 0.145, 0.015],
            [-0.252, 0.045, 0.012],
            [-0.232, -0.022, 0.015],
          ],
          radiiX: [0.072, 0.076, 0.058, 0.016],
          radiiY: [0.042, 0.044, 0.032, 0.011],
        },
      },
      {
        // Right Over-Ear Temple Bridge Lock
        spec: {
          points: [
            [0.095, 0.242, 0.01],
            [0.218, 0.145, 0.015],
            [0.252, 0.045, 0.012],
            [0.232, -0.022, 0.015],
          ],
          radiiX: [0.072, 0.076, 0.058, 0.016],
          radiiY: [0.042, 0.044, 0.032, 0.011],
        },
      },
      {
        // Left Behind-Ear Messy Fluffy Tuft
        spec: {
          points: [
            [-0.148, 0.21, -0.04],
            [-0.254, 0.112, -0.052],
            [-0.282, 0.012, -0.058],
            [-0.252, -0.075, -0.06],
          ],
          radiiX: [0.076, 0.082, 0.06, 0.018],
          radiiY: [0.044, 0.046, 0.034, 0.012],
        },
      },
      {
        // Right Behind-Ear Messy Fluffy Tuft
        spec: {
          points: [
            [0.148, 0.21, -0.04],
            [0.254, 0.112, -0.052],
            [0.282, 0.012, -0.058],
            [0.252, -0.075, -0.06],
          ],
          radiiX: [0.076, 0.082, 0.06, 0.018],
          radiiY: [0.044, 0.046, 0.034, 0.012],
        },
      },

      // === FULL VOLUMINOUS LAYERED BACK-OF-HEAD & NAPE LOCKS (smooth overlapping tapered tips!) ===
      {
        // Back Center Main Plush Layer (smoothly tapers into nape)
        spec: {
          points: [
            [0.0, 0.272, -0.065],
            [0.0, 0.17, -0.202],
            [0.0, 0.02, -0.218],
            [0.0, -0.135, -0.158],
          ],
          radiiX: [0.105, 0.118, 0.095, 0.02],
          radiiY: [0.052, 0.055, 0.042, 0.014],
        },
      },
      {
        // Back Inner-Left Blending Lock (closes gap smoothly between center & mid-left)
        spec: {
          points: [
            [-0.055, 0.262, -0.068],
            [-0.092, 0.155, -0.188],
            [-0.102, 0.005, -0.198],
            [-0.082, -0.125, -0.145],
          ],
          radiiX: [0.082, 0.092, 0.072, 0.016],
          radiiY: [0.046, 0.048, 0.036, 0.012],
        },
      },
      {
        // Back Inner-Right Blending Lock (closes gap smoothly between center & mid-right)
        spec: {
          points: [
            [0.055, 0.262, -0.068],
            [0.092, 0.155, -0.188],
            [0.102, 0.005, -0.198],
            [0.082, -0.125, -0.145],
          ],
          radiiX: [0.082, 0.092, 0.072, 0.016],
          radiiY: [0.046, 0.048, 0.036, 0.012],
        },
      },
      {
        // Back Mid-Left Sweeping Nape Lock
        spec: {
          points: [
            [-0.105, 0.248, -0.068],
            [-0.162, 0.142, -0.168],
            [-0.175, -0.005, -0.178],
            [-0.148, -0.118, -0.128],
          ],
          radiiX: [0.088, 0.096, 0.074, 0.016],
          radiiY: [0.046, 0.048, 0.036, 0.012],
        },
      },
      {
        // Back Mid-Right Sweeping Nape Lock
        spec: {
          points: [
            [0.105, 0.248, -0.068],
            [0.162, 0.142, -0.168],
            [0.175, -0.005, -0.178],
            [0.148, -0.118, -0.128],
          ],
          radiiX: [0.088, 0.096, 0.074, 0.016],
          radiiY: [0.046, 0.048, 0.036, 0.012],
        },
      },
      {
        // Back Far-Left Lower Layer
        spec: {
          points: [
            [-0.162, 0.208, -0.072],
            [-0.228, 0.095, -0.122],
            [-0.228, -0.022, -0.132],
            [-0.192, -0.105, -0.102],
          ],
          radiiX: [0.076, 0.084, 0.062, 0.015],
          radiiY: [0.042, 0.044, 0.032, 0.011],
        },
      },
      {
        // Back Far-Right Lower Layer
        spec: {
          points: [
            [0.162, 0.208, -0.072],
            [0.228, 0.095, -0.122],
            [0.228, -0.022, -0.132],
            [0.192, -0.105, -0.102],
          ],
          radiiX: [0.076, 0.084, 0.062, 0.015],
          radiiY: [0.042, 0.044, 0.032, 0.011],
        },
      },
    ],
    []
  );

  const builtLocks = useMemo(
    () =>
      lockSpecs.map(({ spec, highlight }) => ({
        ...createTaperedHairLock(spec, 0.01),
        highlight: Boolean(highlight),
      })),
    [lockSpecs]
  );

  useEffect(() => {
    return () => {
      builtLocks.forEach((l) => {
        l.geometry.dispose();
        l.outlineGeometry.dispose();
      });
    };
  }, [builtLocks]);

  return (
    <group
      ref={(el) => {
        hairRef.current = el;
      }}
      name="MessyPartedHair"
    >
      {/* Smooth Natural Skull Base Cap: tilted cleanly back so front rim NEVER peeks under bangs even during surprised bounce! */}
      <group rotation={[-0.72, 0, 0]} position={[0, 0.018, -0.016]}>
        <mesh scale={[1.04, 0.98, 0.84]} castShadow receiveShadow>
          <sphereGeometry args={[0.242, 36, 28, 0, Math.PI * 2, 0, Math.PI * 0.44]} />
          <meshStandardMaterial color={palette.hair} roughness={0.82} />
        </mesh>
        <mesh scale={[1.09, 1.03, 0.89]}>
          <sphereGeometry args={[0.242, 36, 28, 0, Math.PI * 2, 0, Math.PI * 0.44]} />
          <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
        </mesh>
      </group>

      {/* 14 Organic Sculpted 3D Tapered Hair Locks wrapping Front, Crown, Sides & Full Back */}
      {builtLocks.map((lock, idx) => (
        <group key={idx}>
          <mesh geometry={lock.geometry} castShadow receiveShadow>
            <meshStandardMaterial
              color={lock.highlight ? palette.hairHighlight : palette.hair}
              roughness={lock.highlight ? 0.58 : 0.72}
              metalness={0.04}
            />
          </mesh>
          <mesh geometry={lock.outlineGeometry}>
            <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
          </mesh>
        </group>
      ))}

      {/* Sculpted Curly Crown Tufts (Flower Boy unmistakable youthful silhouette!) */}
      {palette.hairStyle === "curlyAfro" && (
        <group position={[0, 0.25, 0.01]}>
          {[
            [-0.14, 0.03, 0.04, 0.088],
            [0.0, 0.075, 0.03, 0.105],
            [0.14, 0.03, 0.04, 0.088],
            [-0.1, 0.055, -0.09, 0.095],
            [0.1, 0.055, -0.09, 0.095],
            [0.0, 0.04, -0.14, 0.092],
          ].map(([cx, cy, cz, r], i) => (
            <group key={i} position={[cx, cy, cz]}>
              <mesh castShadow>
                <sphereGeometry args={[r, 14, 12]} />
                <meshStandardMaterial color={i % 2 === 0 ? palette.hair : palette.hairHighlight} roughness={0.8} />
              </mesh>
              <mesh scale={1.11}>
                <sphereGeometry args={[r, 12, 10]} />
                <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Mature Silver Temple Streaks (Ayah elder silhouette!) */}
      {palette.hairStyle === "sidePart" && (
        <>
          {[-1, 1].map((dir) => (
            <mesh key={dir} position={[dir * 0.228, 0.055, 0.05]} scale={[0.55, 1.35, 0.85]}>
              <sphereGeometry args={[0.042, 12, 10]} />
              <meshStandardMaterial color="#a6acb8" roughness={0.74} />
            </mesh>
          ))}
        </>
      )}

      {/* Sleek Swept-Up Crown Crest (Vet distinct tall clinical silhouette!) */}
      {palette.hairStyle === "slickBack" && (
        <group position={[0, 0.28, 0.04]} rotation={[-0.25, 0, 0]}>
          <mesh scale={[1.35, 0.65, 1.25]} castShadow>
            <sphereGeometry args={[0.105, 18, 14]} />
            <meshStandardMaterial color={palette.hairHighlight} roughness={0.48} />
          </mesh>
          <mesh scale={[1.45, 0.76, 1.34]}>
            <sphereGeometry args={[0.105, 16, 12]} />
            <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/**
 * Oversized Black Hoodie Torso with softer rounded profile bevel, hood collar, kangaroo pocket, and drawstrings.
 */
function OversizedHoodieTorso({
  drawstringLeftRef,
  drawstringRightRef,
  palette,
}: {
  drawstringLeftRef: MutableRefObject<THREE.Group | null>;
  drawstringRightRef: MutableRefObject<THREE.Group | null>;
  palette: BoyPalette;
}) {
  const bodyShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.18, 0.0);
    s.lineTo(0.18, 0.0);
    s.bezierCurveTo(0.19, 0.14, 0.172, 0.36, 0.152, 0.49);
    s.bezierCurveTo(0.11, 0.535, -0.11, 0.535, -0.152, 0.49);
    s.bezierCurveTo(-0.172, 0.36, -0.19, 0.14, -0.18, 0.0);
    s.closePath();
    return s;
  }, []);

  const pocketShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.112, 0.0);
    s.lineTo(0.112, 0.0);
    s.lineTo(0.08, 0.132);
    s.lineTo(-0.08, 0.132);
    s.closePath();
    return s;
  }, []);

  const hoodBackShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.145, 0.02);
    s.bezierCurveTo(-0.19, 0.08, -0.17, 0.17, -0.09, 0.175);
    s.bezierCurveTo(-0.02, 0.15, 0.02, 0.15, 0.09, 0.175);
    s.bezierCurveTo(0.17, 0.17, 0.19, 0.08, 0.145, 0.02);
    s.bezierCurveTo(0.08, -0.02, -0.08, -0.02, -0.145, 0.02);
    s.closePath();
    return s;
  }, []);

  return (
    <group name="OversizedHoodie">
      {/* Main Oversized Hoodie Body with plump rounded bevel for clean 3/4 & side profile */}
      <OutlinedShape25D
        shape={bodyShape}
        depth={0.13}
        color={palette.hoodie}
        roughness={0.86}
        outlineScale={1.06}
        bevelSize={0.022}
        bevelThickness={0.036}
        bevelSegments={5}
        position={[0, 0, 0]}
      />

      {/* Ribbed Bottom Hem Band */}
      <group position={[0, 0.024, 0.002]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.376, 0.052, 0.182]} />
          <meshStandardMaterial color={palette.hoodieShadow} roughness={0.9} />
        </mesh>
        <mesh scale={[1.05, 1.18, 1.09]}>
          <boxGeometry args={[0.376, 0.052, 0.182]} />
          <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
        </mesh>
      </group>

      {/* Kangaroo Front Pocket */}
      {!palette.hideHood && (
        <OutlinedShape25D
          shape={pocketShape}
          depth={0.022}
          color={palette.pocket}
          roughness={0.86}
          outlineScale={1.09}
          bevelSize={0.005}
          bevelThickness={0.005}
          position={[0, 0.062, 0.104]}
        />
      )}

      {/* Draped Hood Resting Behind Shoulders */}
      {!palette.hideHood && (
        <OutlinedShape25D
          shape={hoodBackShape}
          depth={0.105}
          color={palette.hoodie}
          roughness={0.86}
          outlineScale={1.07}
          bevelSize={0.016}
          bevelThickness={0.018}
          bevelSegments={4}
          position={[0, 0.435, -0.058]}
          rotation={[0.22, 0, 0]}
        />
      )}

      {/* Structured Shirt, Collar & Tie (Ayah distinct silhouette!) */}
      {palette.outfitStyle === "jacketTie" && (
        <>
          <mesh position={[0, 0.37, 0.102]} rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.075, 0.24, 3]} />
            <meshStandardMaterial color="#f5efe6" roughness={0.78} />
          </mesh>
          {/* Classic Tie */}
          <mesh position={[0, 0.31, 0.114]} castShadow>
            <boxGeometry args={[0.032, 0.25, 0.014]} />
            <meshStandardMaterial color="#30384c" roughness={0.65} />
          </mesh>
          {/* Jacket Lapels */}
          {[-1, 1].map((dir) => (
            <mesh key={dir} position={[dir * 0.06, 0.36, 0.109]} rotation={[0, 0, dir * -0.26]} castShadow>
              <boxGeometry args={[0.048, 0.25, 0.018]} />
              <meshStandardMaterial color="#4a3b30" roughness={0.78} />
            </mesh>
          ))}
        </>
      )}

      {/* Knit Sweater Collar & Chest Stripe (Flower Shop Boyfriend distinct silhouette!) */}
      {palette.outfitStyle === "sweater" && (
        <>
          <mesh position={[0, 0.34, 0.102]}>
            <boxGeometry args={[0.35, 0.055, 0.015]} />
            <meshStandardMaterial color="#f3e7d5" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.495, 0.025]} rotation={[Math.PI / 2.2, 0, 0]}>
            <torusGeometry args={[0.068, 0.022, 12, 22]} />
            <meshStandardMaterial color="#f3e7d5" roughness={0.85} />
          </mesh>
        </>
      )}

      {/* Warm Knitted Neck Scarf with Draped Tail (Flower Boy unmistakable silhouette!) */}
      {palette.hasScarf && (
        <group position={[0, 0.485, 0.025]}>
          <mesh rotation={[Math.PI / 2.2, 0, 0]} castShadow>
            <torusGeometry args={[0.095, 0.036, 12, 24]} />
            <meshStandardMaterial color="#8f363a" roughness={0.88} />
          </mesh>
          <mesh rotation={[Math.PI / 2.2, 0, 0]} scale={[1.1, 1.1, 1.15]}>
            <torusGeometry args={[0.095, 0.036, 10, 20]} />
            <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
          </mesh>
          <mesh position={[0.068, -0.115, 0.092]} rotation={[0.06, 0, -0.08]} castShadow>
            <boxGeometry args={[0.062, 0.18, 0.022]} />
            <meshStandardMaterial color="#8f363a" roughness={0.88} />
          </mesh>
          <mesh position={[0.068, -0.115, 0.092]} rotation={[0.06, 0, -0.08]} scale={[1.14, 1.06, 1.32]}>
            <boxGeometry args={[0.062, 0.18, 0.022]} />
            <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
          </mesh>
        </group>
      )}

      {/* Sculpted 3D Medical Stethoscope Draped Around Neck (Vet unmistakable silhouette!) */}
      {palette.hasStethoscope && (
        <group position={[0, 0.475, 0.028]}>
          <mesh rotation={[Math.PI * 0.44, 0, 0]} castShadow>
            <torusGeometry args={[0.096, 0.014, 10, 24, Math.PI * 1.45]} />
            <meshStandardMaterial color="#27323f" roughness={0.48} />
          </mesh>
          <mesh position={[-0.088, -0.12, 0.085]} castShadow>
            <cylinderGeometry args={[0.011, 0.011, 0.22, 10]} />
            <meshStandardMaterial color="#27323f" roughness={0.48} />
          </mesh>
          <mesh position={[0.088, -0.1, 0.085]} castShadow>
            <cylinderGeometry args={[0.011, 0.011, 0.18, 10]} />
            <meshStandardMaterial color="#27323f" roughness={0.48} />
          </mesh>
          <mesh position={[-0.088, -0.23, 0.09]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.028, 0.028, 0.014, 16]} />
            <meshStandardMaterial color="#d0d9e2" metalness={0.82} roughness={0.22} />
          </mesh>
        </group>
      )}

      {/* Front Collar Fold Ring */}
      <mesh position={[0, 0.515, 0.02]} rotation={[Math.PI / 2.25, 0, 0]} castShadow>
        <torusGeometry args={[0.072, 0.022, 12, 24]} />
        <meshStandardMaterial color={palette.hoodieShadow} roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.515, 0.02]} rotation={[Math.PI / 2.25, 0, 0]} scale={[1.14, 1.14, 1.18]}>
        <torusGeometry args={[0.072, 0.022, 12, 24]} />
        <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
      </mesh>

      {/* Left Swaying Hoodie Drawstring + Rounded Aglet Knot */}
      {!palette.hideHood && (
        <>
          <group
            ref={(el) => {
              drawstringLeftRef.current = el;
            }}
            position={[-0.038, 0.495, 0.114]}
          >
            <mesh position={[0, -0.088, 0]} castShadow>
              <cylinderGeometry args={[0.0075, 0.0075, 0.175, 10]} />
              <meshStandardMaterial color="#111217" roughness={0.75} />
            </mesh>
            <mesh position={[0, -0.178, 0]} castShadow>
              <sphereGeometry args={[0.015, 12, 12]} />
              <meshStandardMaterial color="#111217" roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.088, -0.004]}>
              <cylinderGeometry args={[0.01, 0.01, 0.176, 10]} />
              <meshBasicMaterial color="#4a4e5c" side={THREE.BackSide} />
            </mesh>
          </group>

          {/* Right Swaying Hoodie Drawstring + Rounded Aglet Knot */}
          <group
            ref={(el) => {
              drawstringRightRef.current = el;
            }}
            position={[0.038, 0.495, 0.114]}
          >
            <mesh position={[0, -0.084, 0]} castShadow>
              <cylinderGeometry args={[0.0075, 0.0075, 0.168, 10]} />
              <meshStandardMaterial color="#111217" roughness={0.75} />
            </mesh>
            <mesh position={[0, -0.172, 0]} castShadow>
              <sphereGeometry args={[0.015, 12, 12]} />
              <meshStandardMaterial color="#111217" roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.084, -0.004]}>
              <cylinderGeometry args={[0.01, 0.01, 0.17, 10]} />
              <meshBasicMaterial color="#4a4e5c" side={THREE.BackSide} />
            </mesh>
          </group>
        </>
      )}
    </group>
  );
}

/**
 * Full 2.5D Procedural Rigged Character with natural spring-damped motion,
 * anatomical forward-bending elbows, circular-clipped cartoon eyes, and beat-synced talking gestures.
 */
export function Character25D({
  control,
  lipSyncRef,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  freezeIdle = false,
  variant = "raka",
  deterministicTime,
  heldProp = "none",
  blinkOffset = 1.4,
  suppressComicPop = false,
  gestureBlend = 1.0,
  talkStyle = "explaining",
  talkBlend = 0.0,
}: Character25DProps) {
  const palette = BOY_PALETTES[variant];
  // Skeleton Rig Pivot Refs
  const rootRef = useRef<THREE.Group>(null);
  const torsoPivotRef = useRef<THREE.Group>(null);
  const neckPivotRef = useRef<THREE.Group>(null);
  const headPivotRef = useRef<THREE.Group>(null);
  const hairRef = useRef<THREE.Group | null>(null);

  const leftShoulderPivotRef = useRef<THREE.Group | null>(null);
  const leftElbowPivotRef = useRef<THREE.Group | null>(null);
  const leftWristPivotRef = useRef<THREE.Group | null>(null);
  const rightShoulderPivotRef = useRef<THREE.Group | null>(null);
  const rightElbowPivotRef = useRef<THREE.Group | null>(null);
  const rightWristPivotRef = useRef<THREE.Group | null>(null);

  const leftHipPivotRef = useRef<THREE.Group>(null);
  const leftKneePivotRef = useRef<THREE.Group>(null);
  const leftAnklePivotRef = useRef<THREE.Group>(null);
  const rightHipPivotRef = useRef<THREE.Group>(null);
  const rightKneePivotRef = useRef<THREE.Group>(null);
  const rightAnklePivotRef = useRef<THREE.Group>(null);

  const drawstringLeftRef = useRef<THREE.Group | null>(null);
  const drawstringRightRef = useRef<THREE.Group | null>(null);

  // Facial Feature Refs
  const leftEyeRef = useRef<CartoonEyeHandle>(null);
  const rightEyeRef = useRef<CartoonEyeHandle>(null);
  const leftEyeScaleRef = useRef<THREE.Group>(null);
  const rightEyeScaleRef = useRef<THREE.Group>(null);
  const leftBrowPivotRef = useRef<THREE.Group>(null);
  const rightBrowPivotRef = useRef<THREE.Group>(null);
  const surprisedMarkRef = useRef<THREE.Group>(null);

  // Spring physics states for organic overshoot & settle
  const springs = useRef({
    headYaw: { value: 0.14, velocity: 0 },
    headPitch: { value: -0.02, velocity: 0 },
    headRoll: { value: -0.025, velocity: 0 },
    torsoY: { value: 0.72, velocity: 0 },
    torsoTwist: { value: 0.08, velocity: 0 },
    squashY: { value: 1.0, velocity: 0 },
    lShoulderPitch: { value: 0.05, velocity: 0 },
    lShoulderAbduct: { value: 0.12, velocity: 0 },
    lElbowFlex: { value: 0.14, velocity: 0 },
    lElbowInward: { value: 0.04, velocity: 0 },
    rShoulderPitch: { value: 0.06, velocity: 0 },
    rShoulderAbduct: { value: 0.12, velocity: 0 },
    rElbowFlex: { value: 0.16, velocity: 0 },
    rElbowInward: { value: 0.04, velocity: 0 },
    drawstringSway: { value: 0, velocity: 0 },
    hairBounce: { value: 0, velocity: 0 },
  });

  const prevExpressionRef = useRef(control.expression);
  const prevPoseRef = useRef(control.pose);
  const activeVisemeRef = useRef<MouthViseme>("neutral");

  // Natural blinking & realistic saccade hold-and-dart timers
  const blinkTimerRef = useRef<number>(2.4);
  const blinkProgressRef = useRef<number>(0);
  const doubleBlinkPendingRef = useRef<boolean>(false);
  const saccadeTimerRef = useRef<number>(1.4);
  const saccadeOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const eyeAnimState = useRef({
    pupilX: 0,
    pupilY: 0,
    pupilRadius: 0.28,
    leftUpperLid: 0,
    rightUpperLid: 0,
    leftLowerLid: 0,
    rightLowerLid: 0,
    leftLidTilt: 0,
    rightLidTilt: 0,
    lidCurve: 0,
  });

  const browGeo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.034, 0, 0),
      new THREE.Vector3(0, 0.011, 0),
      new THREE.Vector3(0.034, -0.002, 0)
    );
    return new THREE.TubeGeometry(curve, 14, 0.006, 8, false);
  }, []);

  useFrame((state, rawDelta) => {
    const isDet = deterministicTime !== undefined;
    const dt = isDet ? 1 / 30 : Math.min(rawDelta, 0.045);
    const t = isDet ? deterministicTime : state.clock.elapsedTime;
    const snapLerp = isDet ? 1.0 : 0.24;
    const { expression, pose, autoBlink, eyeGazeX, eyeGazeY, mouthOverride, lipSyncMode, joints } =
      control;
    const sp = springs.current;

    // Trigger natural impulse reaction on expression or pose switches!
    if (prevExpressionRef.current !== expression) {
      if (expression === "surprised" && !freezeIdle) {
        sp.squashY.velocity += 0.95; // crisp cartoon shock jump-stretch!
        sp.torsoY.velocity += 0.35;
        sp.hairBounce.velocity += 0.45;
      } else if (!freezeIdle && autoBlink) {
        // Pixar trick: brief natural blink on expression shift
        blinkProgressRef.current = 1.0;
      }
      prevExpressionRef.current = expression;
    }
    if (prevPoseRef.current !== pose) {
      if (!freezeIdle) {
        sp.squashY.velocity -= 0.45; // tiny anticipation dip into new pose
      }
      prevPoseRef.current = pose;
    }

    const liveVol = lipSyncMode !== "off" ? lipSyncRef.current.volume : 0;
    const liveSpec = lipSyncMode !== "off" ? lipSyncRef.current.spectralCentroid : 0.5;
    const isSpeaking = !freezeIdle && (expression === "talking" || liveVol > 0.14);

    // 1. Multi-shape Lip-Sync Viseme Selection (phoneme-exact mouthOverride takes priority while liveVol drives subtle talking body motion!)
    let targetViseme: MouthViseme = "neutral";
    if (mouthOverride) {
      targetViseme = mouthOverride;
      lipSyncRef.current.activeViseme = targetViseme;
    } else if (lipSyncMode !== "off") {
      if (liveVol < 0.08) {
        targetViseme = expression === "happy" ? "smile" : "closed";
      } else if (liveVol < 0.24) {
        targetViseme = liveSpec > 0.55 ? "I" : "U";
      } else if (liveVol < 0.48) {
        targetViseme = liveSpec > 0.52 ? "E" : "O";
      } else {
        targetViseme = liveSpec > 0.65 ? "E" : liveSpec < 0.3 ? "O" : "A";
      }
      lipSyncRef.current.activeViseme = targetViseme;
    } else {
      switch (expression) {
        case "surprised":
          targetViseme = "surprised";
          break;
        case "happy":
        case "loving":
          targetViseme = "smile";
          break;
        case "sad":
        case "crying":
          targetViseme = "sad";
          break;
        case "envious":
          targetViseme = "closed";
          break;
        case "talking": {
          const talkCycle = Math.floor(t * 7.2) % 6;
          const map: MouthViseme[] = ["A", "E", "O", "I", "U", "A"];
          targetViseme = freezeIdle ? "A" : map[talkCycle];
          break;
        }
        case "annoyed":
        case "suspicious":
          targetViseme = "closed";
          break;
        default:
          targetViseme = "neutral";
      }
      lipSyncRef.current.activeViseme = targetViseme;
    }
    activeVisemeRef.current = targetViseme;

    // 2. Natural Phase-Staggered Blinking (never synchronized lockstep across actors!)
    let blinkAmount = 0;
    if (isDet) {
      if (autoBlink && !freezeIdle) {
        const blinkPeriod = 4.1 + (blinkOffset % 0.8);
        const cycle = (t + blinkOffset) % blinkPeriod;
        if (cycle < 0.17) {
          blinkAmount = Math.pow(Math.sin((cycle / 0.17) * Math.PI), 1.35);
        }
      }
    } else {
      if (autoBlink && !freezeIdle) {
        blinkTimerRef.current -= dt;
        if (blinkTimerRef.current <= 0) {
          blinkProgressRef.current = 1.0;
          if (doubleBlinkPendingRef.current) {
            doubleBlinkPendingRef.current = false;
            blinkTimerRef.current = 2.8 + (Math.sin(t * 17.3) * 0.5 + 0.5) * 2.6;
          } else {
            const doDouble = Math.sin(t * 31.7) > 0.55;
            doubleBlinkPendingRef.current = doDouble;
            blinkTimerRef.current = doDouble ? 0.24 : 2.6 + (Math.cos(t * 11.1) * 0.5 + 0.5) * 2.5;
          }
        }
      } else {
        blinkProgressRef.current = 0;
      }
      if (blinkProgressRef.current > 0) {
        blinkProgressRef.current = Math.max(0, blinkProgressRef.current - dt * 6.8);
      }
      blinkAmount = Math.pow(Math.sin(blinkProgressRef.current * Math.PI), 1.35);
    }

    // 3. Subtle Organic Eye Micro-Saccades (alive attention without pulling eyes off target face!)
    if (isDet) {
      saccadeOffsetRef.current = freezeIdle
        ? { x: 0, y: 0 }
        : {
            x: Math.sin(t * 0.82 + blinkOffset * 2.7) * 0.018,
            y: Math.cos(t * 0.68 + blinkOffset * 1.9) * 0.012,
          };
    } else if (!freezeIdle) {
      saccadeTimerRef.current -= dt;
      if (saccadeTimerRef.current <= 0) {
        saccadeTimerRef.current = 1.1 + (Math.sin(t * 9.3) * 0.5 + 0.5) * 1.9;
        saccadeOffsetRef.current = {
          x: Math.sin(t * 43.1) * 0.055,
          y: Math.cos(t * 29.7) * 0.035 + (pose === "thinking" ? 0.14 : 0),
        };
      }
    } else {
      saccadeOffsetRef.current = { x: 0, y: 0 };
    }

    // 4. Multi-Frequency Organic Breathing + Compact, Natural Relaxed Walk Cycle!
    const gBlend = THREE.MathUtils.clamp(gestureBlend, 0, 1);
    const breathPrimary = freezeIdle ? 0 : Math.sin(t * 1.65);
    const breathSecondary = freezeIdle ? 0 : Math.sin(t * 0.72 + 1.1);
    const isWalking = !freezeIdle && pose === "stride";
    const walkAmp = isWalking ? THREE.MathUtils.smoothstep(gBlend, 0, 0.85) : 0;
    const walkPhase = isWalking ? t * 4.8 : 0;
    const walkSin = Math.sin(walkPhase) * walkAmp;
    const walkCos = Math.cos(walkPhase) * walkAmp;
    const walkBob = ((-Math.cos(walkPhase * 2.0) * 0.5 + 0.5) * 0.024 - 0.009) * walkAmp;
    const walkSwayX = Math.sin(walkPhase) * 0.017 * walkAmp;
    const walkLeanX = 0.048 * walkAmp;
    const walkArmLagSin = Math.sin(walkPhase - 0.35) * walkAmp;

    const weightShift = isWalking ? walkSwayX : freezeIdle ? 0 : Math.sin(t * 0.68) * 0.014;
    const talkEnergy = isSpeaking
      ? Math.max(liveVol, expression === "talking" ? 0.45 + Math.sin(t * 8.4) * 0.35 : 0)
      : 0;
    const effTalkBlend = !freezeIdle ? (talkBlend > 0.001 ? talkBlend : isSpeaking ? 1.0 : 0.0) : 0;
    const conv = computeConversationalGestures(
      t,
      talkStyle,
      effTalkBlend,
      talkEnergy,
      blinkOffset * 1.9
    );
    const talkNod = conv.headNod;

    // Lively pose-specific procedural choreography with smooth hierarchical wave envelope!
    const waveEnv = !freezeIdle && pose === "waving" ? THREE.MathUtils.smoothstep(gBlend, 0.25, 0.92) : 0;
    const waveOsc = waveEnv * Math.sin(t * 7.2);
    const waveWristLag = waveEnv * Math.sin(t * 7.2 - 0.6);

    const isHugging = pose === "hugging";
    const isSittingSick = pose === "sittingSick";
    const isHoldingProp = pose === "holdingLetter" || heldProp !== "none";

    // Step Torso & Squash-Stretch Springs
    const baseTorsoY = isSittingSick ? 0.44 : 0.72;
    const targetTorsoY = baseTorsoY + breathPrimary * 0.0085 + walkBob + talkEnergy * 0.008;
    const torsoY = isDet ? targetTorsoY : stepSpring(sp.torsoY, targetTorsoY, 130, 14, dt);
    const targetSquashY =
      1.0 + talkEnergy * 0.016 + (isWalking ? Math.cos(walkPhase * 2.0) * 0.024 : 0);
    const squashY = isDet ? targetSquashY : stepSpring(sp.squashY, targetSquashY, 180, 13, dt);
    const squashXZ = 1.0 / Math.sqrt(Math.max(0.85, squashY));
    const targetTorsoTwist =
      (isWalking ? -walkSin * 0.18 : joints.torsoTwist) + conv.torsoTwist + breathSecondary * 0.02;
    const torsoTwist = isDet ? targetTorsoTwist : stepSpring(sp.torsoTwist, targetTorsoTwist, 100, 12, dt);

    if (torsoPivotRef.current) {
      torsoPivotRef.current.position.y = torsoY;
      torsoPivotRef.current.position.x = weightShift + conv.weightShiftX;
      torsoPivotRef.current.scale.set(squashXZ, squashY, squashXZ);
      torsoPivotRef.current.rotation.y = torsoTwist;
      torsoPivotRef.current.rotation.z =
        -(weightShift + conv.weightShiftX) * 1.5 + (isWalking ? walkSin * 0.048 : freezeIdle ? 0 : Math.sin(t * 0.92) * 0.014);
      torsoPivotRef.current.rotation.x =
        walkLeanX + conv.torsoLeanX + breathPrimary * 0.016 + talkEnergy * 0.016 + (isHugging ? 0.09 : isSittingSick ? -0.22 : 0);
    }

    // 5. Spring-Damped Neck & Head Follow-Through (alive listening nods & organic micro-sway!)
    const listenNod =
      !freezeIdle && !isSpeaking && !isWalking && !isHugging
        ? Math.sin(t * 1.05 + blinkOffset) * 0.02
        : 0;
    const targetYaw =
      joints.headYaw + (freezeIdle ? 0 : Math.sin(t * 0.65 + blinkOffset) * 0.024 + conv.headYaw);
    const targetPitch =
      joints.headPitch +
      talkNod +
      listenNod +
      (expression === "sad" ? 0.05 : 0) +
      (isWalking ? -0.045 + Math.cos(walkPhase * 2.0 - 0.5) * 0.042 : breathPrimary * 0.015);
    const targetRoll =
      joints.headRoll +
      conv.headRoll +
      (isHugging ? 0.06 : 0) +
      (isWalking ? -walkSin * 0.04 : freezeIdle ? 0 : Math.cos(t * 0.78 + blinkOffset) * 0.018 + waveOsc * 0.035);

    const headYaw = isDet ? targetYaw : stepSpring(sp.headYaw, targetYaw, 115, 13, dt);
    const headPitch = isDet ? targetPitch : stepSpring(sp.headPitch, targetPitch, 125, 14, dt);
    const headRoll = isDet ? targetRoll : stepSpring(sp.headRoll, targetRoll, 110, 13, dt);

    if (neckPivotRef.current) {
      neckPivotRef.current.rotation.y = headYaw * 0.32;
      neckPivotRef.current.rotation.x = headPitch * 0.3;
      neckPivotRef.current.rotation.z = headRoll * 0.25;
    }
    if (headPivotRef.current) {
      headPivotRef.current.rotation.y = headYaw * 0.68;
      headPivotRef.current.rotation.x = headPitch * 0.7;
      headPivotRef.current.rotation.z = headRoll * 0.75;
    }

    // Hair secondary micro-bounce (kept strictly upward/subtle so skullcap never dips into forehead!)
    const hairBounce = isDet ? 0.002 : stepSpring(sp.hairBounce, -sp.torsoY.velocity * 0.025, 160, 14, dt);
    if (hairRef.current) {
      hairRef.current.position.y = THREE.MathUtils.clamp(hairBounce, -0.003, 0.014);
    }

    // 6. Anatomically Natural Left & Right Arm Kinematics + Authentic Wrapping Embrace + Snug Prop Grips
    const shoulderBreath = breathPrimary * 0.024;
    const isHoldingSoup = heldProp === "soup";
    const isHoldingBouquet = heldProp === "bouquet";
    const poseLArmPitch = isHugging
      ? 0.92
      : isHoldingBouquet
        ? 0.62
        : isHoldingSoup
          ? 0.54
          : isHoldingProp
            ? 0.56
            : isWalking
              ? -walkSin * 0.32
              : joints.leftShoulderPitch;
    const poseRArmPitch = isHugging
      ? 0.86
      : isHoldingBouquet
        ? 0.62
        : isHoldingSoup
          ? 0.54
          : isHoldingProp
            ? 0.56
            : isWalking
              ? walkSin * 0.32
              : joints.rightShoulderPitch;
    const poseLElbow = isHugging
      ? 0.65
      : isHoldingBouquet
        ? 1.04
        : isHoldingSoup
          ? 1.04
          : isHoldingProp
            ? 1.05
            : isWalking
              ? 0.16 + Math.max(0, -walkArmLagSin) * 0.36
              : joints.leftElbowFlex;
    const poseRElbow = isHugging
      ? 0.72
      : isHoldingBouquet
        ? 1.04
        : isHoldingSoup
          ? 1.04
          : isHoldingProp
            ? 1.05
            : isWalking
              ? 0.16 + Math.max(0, walkArmLagSin) * 0.36
              : joints.rightElbowFlex;
    const poseLInward = isHugging
      ? 0.52
      : isHoldingBouquet
        ? 0.48
        : isHoldingSoup
          ? 0.42
          : isHoldingProp
            ? 0.32
            : joints.leftElbowInward;
    const poseRInward = isHugging
      ? 0.52
      : isHoldingBouquet
        ? 0.48
        : isHoldingSoup
          ? 0.42
          : isHoldingProp
            ? 0.32
            : joints.rightElbowInward;

    const armConvMult = isHugging || isHoldingProp ? 0 : 1.0;
    const lPitchTarget = poseLArmPitch + conv.lShoulderPitch * armConvMult;
    const lAbductTarget =
      (isHugging ? 0.36 : joints.leftShoulderAbduct) + shoulderBreath + conv.lShoulderAbduct * armConvMult;
    const lFlexTarget = Math.max(0, poseLElbow + conv.lElbowFlex * armConvMult);
    const lInwardTarget = poseLInward + conv.lElbowInward * armConvMult;
    const rPitchTarget = poseRArmPitch + conv.rShoulderPitch * armConvMult;
    const rAbductTarget =
      (isHugging ? 0.32 : joints.rightShoulderAbduct) +
      shoulderBreath +
      waveOsc * 0.05 +
      conv.rShoulderAbduct * armConvMult;
    const rFlexTarget = Math.max(0, poseRElbow + conv.rElbowFlex * armConvMult);
    const rInwardTarget = poseRInward + waveOsc * 0.32 + conv.rElbowInward * armConvMult;

    const lPitch = isDet ? lPitchTarget : stepSpring(sp.lShoulderPitch, lPitchTarget, 115, 13, dt);
    const lAbduct = isDet ? lAbductTarget : stepSpring(sp.lShoulderAbduct, lAbductTarget, 110, 13, dt);
    const lFlex = isDet ? lFlexTarget : stepSpring(sp.lElbowFlex, lFlexTarget, 125, 13, dt);
    const lInward = isDet ? lInwardTarget : stepSpring(sp.lElbowInward, lInwardTarget, 100, 13, dt);

    const rPitch = isDet ? rPitchTarget : stepSpring(sp.rShoulderPitch, rPitchTarget, 115, 13, dt);
    const rAbduct = isDet ? rAbductTarget : stepSpring(sp.rShoulderAbduct, rAbductTarget, 110, 13, dt);
    const rFlex = isDet ? rFlexTarget : stepSpring(sp.rElbowFlex, rFlexTarget, 125, 13, dt);
    const rInward = isDet ? rInwardTarget : stepSpring(sp.rElbowInward, rInwardTarget, 125, 12, dt);

    // Apply Left Arm (negative X = forward swing, negative Z = outward raise!)
    if (leftShoulderPivotRef.current) {
      leftShoulderPivotRef.current.rotation.set(-lPitch, 0, -lAbduct);
    }
    if (leftElbowPivotRef.current) {
      leftElbowPivotRef.current.rotation.set(-lFlex, 0, lInward);
    }
    if (leftWristPivotRef.current) {
      leftWristPivotRef.current.rotation.set(
        isHoldingProp ? -0.18 : conv.lWristPitch * armConvMult,
        isHoldingProp ? 0.46 : 0.25 + conv.lWristRoll * armConvMult,
        isHoldingProp ? 0.22 : 0.05
      );
    }

    // Apply Right Arm (negative X = forward swing, positive Z = outward raise!)
    if (rightShoulderPivotRef.current) {
      rightShoulderPivotRef.current.rotation.set(-rPitch, 0, rAbduct);
    }
    if (rightElbowPivotRef.current) {
      rightElbowPivotRef.current.rotation.set(-rFlex, 0, -rInward);
    }
    if (rightWristPivotRef.current) {
      rightWristPivotRef.current.rotation.set(
        pose === "waving" ? 0.12 : isHoldingProp ? -0.18 : conv.rWristPitch * armConvMult,
        pose === "waving" ? 0.2 : isHoldingProp ? -0.46 : -0.25 + conv.rWristRoll * armConvMult,
        pose === "waving" ? -waveWristLag * 0.34 : isHoldingProp ? -0.22 : 0
      );
    }

    // 7. Legs: SittingSick, Walk Cycle, or Standing with TRUE Ankle Pivot Inside Boot Collar
    if (leftHipPivotRef.current && leftKneePivotRef.current && leftAnklePivotRef.current) {
      if (isSittingSick) {
        leftHipPivotRef.current.position.y = 0.46;
        leftHipPivotRef.current.rotation.x = -1.35;
        leftKneePivotRef.current.rotation.x = 0.15;
        leftAnklePivotRef.current.rotation.x = 0.2;
      } else if (isWalking) {
        const lHip = -walkSin * 0.28;
        const lKnee = Math.max(0, walkCos) * 0.44 + 0.05;
        const lAnkle = (-lHip - lKnee) * 0.85 + walkSin * 0.15;
        leftHipPivotRef.current.position.y = 0.76 + walkBob * 0.7;
        leftHipPivotRef.current.rotation.x = THREE.MathUtils.lerp(leftHipPivotRef.current.rotation.x, lHip, snapLerp);
        leftKneePivotRef.current.rotation.x = THREE.MathUtils.lerp(leftKneePivotRef.current.rotation.x, lKnee, snapLerp);
        leftAnklePivotRef.current.rotation.x = THREE.MathUtils.lerp(leftAnklePivotRef.current.rotation.x, lAnkle, snapLerp);
      } else {
        leftHipPivotRef.current.position.y = THREE.MathUtils.lerp(leftHipPivotRef.current.position.y, 0.76, snapLerp);
        leftHipPivotRef.current.rotation.x = THREE.MathUtils.lerp(leftHipPivotRef.current.rotation.x, -joints.legStride * 0.38, snapLerp);
        leftKneePivotRef.current.rotation.x = THREE.MathUtils.lerp(leftKneePivotRef.current.rotation.x, Math.max(0, joints.legStride * 0.4), snapLerp);
        leftAnklePivotRef.current.rotation.x = THREE.MathUtils.lerp(
          leftAnklePivotRef.current.rotation.x,
          -(leftHipPivotRef.current.rotation.x + leftKneePivotRef.current.rotation.x),
          snapLerp
        );
      }
    }
    if (rightHipPivotRef.current && rightKneePivotRef.current && rightAnklePivotRef.current) {
      if (isSittingSick) {
        rightHipPivotRef.current.position.y = 0.46;
        rightHipPivotRef.current.rotation.x = -1.35;
        rightKneePivotRef.current.rotation.x = 0.15;
        rightAnklePivotRef.current.rotation.x = 0.2;
      } else if (isWalking) {
        const rHip = walkSin * 0.28;
        const rKnee = Math.max(0, -walkCos) * 0.44 + 0.05;
        const rAnkle = (-rHip - rKnee) * 0.85 - walkSin * 0.15;
        rightHipPivotRef.current.position.y = 0.76 + walkBob * 0.7;
        rightHipPivotRef.current.rotation.x = THREE.MathUtils.lerp(rightHipPivotRef.current.rotation.x, rHip, snapLerp);
        rightKneePivotRef.current.rotation.x = THREE.MathUtils.lerp(rightKneePivotRef.current.rotation.x, rKnee, snapLerp);
        rightAnklePivotRef.current.rotation.x = THREE.MathUtils.lerp(rightAnklePivotRef.current.rotation.x, rAnkle, snapLerp);
      } else {
        rightHipPivotRef.current.position.y = THREE.MathUtils.lerp(rightHipPivotRef.current.position.y, 0.76, snapLerp);
        rightHipPivotRef.current.rotation.x = THREE.MathUtils.lerp(rightHipPivotRef.current.rotation.x, joints.legStride * 0.38, snapLerp);
        rightKneePivotRef.current.rotation.x = THREE.MathUtils.lerp(rightKneePivotRef.current.rotation.x, Math.max(0, -joints.legStride * 0.4), snapLerp);
        rightAnklePivotRef.current.rotation.x = THREE.MathUtils.lerp(
          rightAnklePivotRef.current.rotation.x,
          -(rightHipPivotRef.current.rotation.x + rightKneePivotRef.current.rotation.x),
          snapLerp
        );
      }
    }

    // 8. Pendulum Spring Physics on Hoodie Drawstrings
    const stringTarget =
      -sp.torsoTwist.velocity * 0.12 - weightShift * 3.2 + (freezeIdle ? 0 : Math.sin(t * 2.2) * 0.025);
    const stringSway = stepSpring(sp.drawstringSway, stringTarget, 85, 6.5, dt);
    if (drawstringLeftRef.current) drawstringLeftRef.current.rotation.z = stringSway;
    if (drawstringRightRef.current) drawstringRightRef.current.rotation.z = stringSway * 0.88 + 0.01;

    // 9. Circular-Clipped Eye Gaze (Wide Readable Travel), Eyelids & Clean Happy-Closed Arc
    const targetPupilX =
      THREE.MathUtils.clamp(eyeGazeX, -1, 1) * 0.46 + saccadeOffsetRef.current.x;
    const targetPupilY =
      THREE.MathUtils.clamp(eyeGazeY, -1, 1) * 0.4 + saccadeOffsetRef.current.y;
    const useHappyClosed = isHugging && expression === "loving" && !isSpeaking;

    let targetLeftUpper = 0.0;
    let targetRightUpper = 0.0;
    let targetLeftLower = 0.0;
    let targetRightLower = 0.0;
    let targetLeftTilt = 0.0;
    let targetRightTilt = 0.0;
    let targetLidCurve = 0.0;

    if (expression === "suspicious") {
      targetLeftUpper = 0.46;
      targetLeftLower = 0.24;
      targetLeftTilt = -0.05;
      targetRightUpper = 0.0;
      targetRightLower = 0.0;
      targetLidCurve = 0.02;
    } else if (expression === "annoyed") {
      targetLeftUpper = 0.42;
      targetRightUpper = 0.42;
      targetLeftLower = 0.14;
      targetRightLower = 0.14;
      targetLeftTilt = -0.26;
      targetRightTilt = 0.26;
    } else if (expression === "happy" || expression === "loving") {
      if (isHugging && expression === "loving" && !isSpeaking) {
        targetLeftUpper = 0.52;
        targetRightUpper = 0.52;
        targetLeftLower = 0.36;
        targetRightLower = 0.36;
        targetLidCurve = -0.24;
      } else {
        targetLeftLower = expression === "loving" ? 0.32 : 0.22;
        targetRightLower = expression === "loving" ? 0.32 : 0.22;
        targetLidCurve = -0.2;
      }
    } else if (expression === "sad" || expression === "crying") {
      targetLeftUpper = 0.24;
      targetRightUpper = 0.24;
      targetLeftLower = 0.12;
      targetRightLower = 0.12;
      targetLeftTilt = 0.24;
      targetRightTilt = -0.24;
      targetLidCurve = 0.08;
    }

    const es = eyeAnimState.current;
    es.pupilX = THREE.MathUtils.lerp(es.pupilX, targetPupilX, snapLerp);
    es.pupilY = THREE.MathUtils.lerp(es.pupilY, targetPupilY, snapLerp);
    es.pupilRadius = THREE.MathUtils.lerp(
      es.pupilRadius,
      expression === "surprised" ? 0.22 : 0.28,
      snapLerp
    );
    es.leftUpperLid = THREE.MathUtils.lerp(es.leftUpperLid, targetLeftUpper, snapLerp);
    es.rightUpperLid = THREE.MathUtils.lerp(es.rightUpperLid, targetRightUpper, snapLerp);
    es.leftLowerLid = THREE.MathUtils.lerp(es.leftLowerLid, targetLeftLower, snapLerp);
    es.rightLowerLid = THREE.MathUtils.lerp(es.rightLowerLid, targetRightLower, snapLerp);
    es.leftLidTilt = THREE.MathUtils.lerp(es.leftLidTilt, targetLeftTilt, snapLerp);
    es.rightLidTilt = THREE.MathUtils.lerp(es.rightLidTilt, targetRightTilt, snapLerp);
    es.lidCurve = THREE.MathUtils.lerp(es.lidCurve, targetLidCurve, snapLerp);

    const finalLeftUpper = Math.min(1.0, Math.max(es.leftUpperLid, blinkAmount));
    const finalRightUpper = Math.min(1.0, Math.max(es.rightUpperLid, blinkAmount));
    const finalLeftLower = Math.min(1.0, Math.max(es.leftLowerLid, blinkAmount * 0.92));
    const finalRightLower = Math.min(1.0, Math.max(es.rightLowerLid, blinkAmount * 0.92));
    const blinkCurve = THREE.MathUtils.lerp(es.lidCurve, 0.14, blinkAmount);
    const leftTiltNow = THREE.MathUtils.lerp(es.leftLidTilt, 0.0, blinkAmount);
    const rightTiltNow = THREE.MathUtils.lerp(es.rightLidTilt, 0.0, blinkAmount);

    leftEyeRef.current?.setState({
      pupilX: es.pupilX,
      pupilY: es.pupilY,
      pupilRadius: es.pupilRadius,
      upperLid: finalLeftUpper,
      lowerLid: finalLeftLower,
      lidTilt: leftTiltNow,
      lidCurve: blinkCurve,
      happyClosed: useHappyClosed,
    });
    rightEyeRef.current?.setState({
      pupilX: es.pupilX,
      pupilY: es.pupilY,
      pupilRadius: es.pupilRadius,
      upperLid: finalRightUpper,
      lowerLid: finalRightLower,
      lidTilt: rightTiltNow,
      lidCurve: blinkCurve,
      happyClosed: useHappyClosed,
    });

    // Safe scale pop on surprised (1.065x stays strictly non-overlapping between left & right eye!)
    const targetEyeScaleX = expression === "surprised" ? 1.065 : 1.0;
    const targetEyeScaleY =
      (expression === "surprised" ? 1.065 : 1.0) * (1.0 - blinkAmount * 0.09);
    if (leftEyeScaleRef.current && rightEyeScaleRef.current) {
      const eyeLerp = isDet ? 1.0 : 0.24;
      const eyeYLerp = isDet ? 1.0 : 0.35;
      leftEyeScaleRef.current.scale.x = THREE.MathUtils.lerp(
        leftEyeScaleRef.current.scale.x,
        targetEyeScaleX,
        eyeLerp
      );
      leftEyeScaleRef.current.scale.y = THREE.MathUtils.lerp(
        leftEyeScaleRef.current.scale.y,
        targetEyeScaleY,
        eyeYLerp
      );
      rightEyeScaleRef.current.scale.x = THREE.MathUtils.lerp(
        rightEyeScaleRef.current.scale.x,
        targetEyeScaleX,
        eyeLerp
      );
      rightEyeScaleRef.current.scale.y = THREE.MathUtils.lerp(
        rightEyeScaleRef.current.scale.y,
        targetEyeScaleY,
        eyeYLerp
      );
    }

    // 10. Expressive Eyebrows
    let lBrowY = 0.098;
    let rBrowY = 0.098;
    let lBrowRot = 0.05;
    let rBrowRot = -0.05;

    if (expression === "surprised") {
      lBrowY = 0.128;
      rBrowY = 0.128;
      lBrowRot = 0.24;
      rBrowRot = -0.24;
    } else if (expression === "talking") {
      const lift = talkEnergy * 0.022;
      lBrowY = 0.104 + lift;
      rBrowY = 0.104 + lift;
      lBrowRot = 0.1;
      rBrowRot = -0.1;
    } else if (expression === "happy" || expression === "loving") {
      lBrowY = 0.114;
      rBrowY = 0.114;
      lBrowRot = 0.14;
      rBrowRot = -0.14;
    } else if (expression === "sad" || expression === "crying") {
      lBrowY = 0.112;
      rBrowY = 0.112;
      lBrowRot = 0.32;
      rBrowRot = -0.32;
    } else if (expression === "annoyed") {
      lBrowY = 0.088;
      rBrowY = 0.088;
      lBrowRot = -0.34;
      rBrowRot = 0.34;
    } else if (expression === "suspicious") {
      lBrowY = 0.088;
      rBrowY = 0.122;
      lBrowRot = -0.1;
      rBrowRot = -0.18;
    }

    const browLerp = isDet ? 1.0 : 0.22;
    if (leftBrowPivotRef.current) {
      leftBrowPivotRef.current.position.y = THREE.MathUtils.lerp(
        leftBrowPivotRef.current.position.y,
        lBrowY,
        browLerp
      );
      leftBrowPivotRef.current.rotation.z = THREE.MathUtils.lerp(
        leftBrowPivotRef.current.rotation.z,
        lBrowRot,
        browLerp
      );
    }
    if (rightBrowPivotRef.current) {
      rightBrowPivotRef.current.position.y = THREE.MathUtils.lerp(
        rightBrowPivotRef.current.position.y,
        rBrowY,
        browLerp
      );
      rightBrowPivotRef.current.rotation.z = THREE.MathUtils.lerp(
        rightBrowPivotRef.current.rotation.z,
        rBrowRot,
        browLerp
      );
    }

    // Surprised comic "!!" pop marks (tightly paired near upper-right hair silhouette)
    if (surprisedMarkRef.current) {
      const showComicPop = expression === "surprised" && !suppressComicPop;
      surprisedMarkRef.current.visible = showComicPop;
      if (showComicPop) {
        const pop = freezeIdle ? 0.86 : 0.86 + Math.sin(t * 9) * 0.045;
        surprisedMarkRef.current.scale.setScalar(pop);
      }
    }
  });

  return (
    <group ref={rootRef} name="MainCharacter25D" position={position} rotation={rotation} scale={palette.bodyScale}>
      {/* ================= STICK LEGS (LEFT & RIGHT HIP -> KNEE -> ANKLE PIVOTS) ================= */}
      <group ref={leftHipPivotRef} name="LeftHipPivot" position={[-0.085, 0.76, 0]}>
        <mesh position={[0, -0.145, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.019, 0.0185, 0.29, 14]} />
          <meshStandardMaterial color={INK_BLACK} roughness={0.72} />
        </mesh>
        {/* Left Knee Pivot */}
        <group ref={leftKneePivotRef} name="LeftKneePivot" position={[0, -0.29, 0]}>
          <mesh position={[0, -0.175, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.0185, 0.018, 0.35, 14]} />
            <meshStandardMaterial color={INK_BLACK} roughness={0.72} />
          </mesh>
          {/* TRUE ANKLE PIVOT at y = -0.31 (world y = +0.16, right INSIDE the boot collar!) */}
          <group ref={leftAnklePivotRef} name="LeftAnklePivot" position={[0, -0.31, 0]}>
            <group position={[0, -0.16, 0]}>
              <HighTopBoot side="left" />
            </group>
          </group>
        </group>
      </group>

      <group ref={rightHipPivotRef} name="RightHipPivot" position={[0.085, 0.76, 0]}>
        <mesh position={[0, -0.145, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.019, 0.0185, 0.29, 14]} />
          <meshStandardMaterial color={INK_BLACK} roughness={0.72} />
        </mesh>
        <group ref={rightKneePivotRef} name="RightKneePivot" position={[0, -0.29, 0]}>
          <mesh position={[0, -0.175, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.0185, 0.018, 0.35, 14]} />
            <meshStandardMaterial color={INK_BLACK} roughness={0.72} />
          </mesh>
          {/* TRUE ANKLE PIVOT inside right boot collar so boot NEVER detaches while walking! */}
          <group ref={rightAnklePivotRef} name="RightAnklePivot" position={[0, -0.31, 0]}>
            <group position={[0, -0.16, 0]}>
              <HighTopBoot side="right" />
            </group>
          </group>
        </group>
      </group>

      {/* ================= TORSO PIVOT (OVERSIZED BLACK HOODIE / VARIANT) ================= */}
      <group ref={torsoPivotRef} name="TorsoPivot" position={[0, 0.72, 0]}>
        <OversizedHoodieTorso
          drawstringLeftRef={drawstringLeftRef}
          drawstringRightRef={drawstringRightRef}
          palette={palette}
        />

        {/* Optional Held Story Prop (Envelope, Soup Bowl, Bouquet) */}
        {heldProp !== "none" && (
          <group position={[0, 0.28, 0.27]}>
            {heldProp === "envelope" && (
              <group rotation={[-0.18, 0, 0.03]}>
                <mesh castShadow>
                  <boxGeometry args={[0.21, 0.135, 0.015]} />
                  <meshStandardMaterial color="#f5ebd4" roughness={0.82} />
                </mesh>
                <mesh scale={[1.055, 1.075, 1.32]}>
                  <boxGeometry args={[0.21, 0.135, 0.015]} />
                  <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
                </mesh>
                <mesh position={[-0.05, 0.033, 0.01]} rotation={[0, 0, -0.56]}>
                  <boxGeometry args={[0.114, 0.0045, 0.002]} />
                  <meshStandardMaterial color="#baa584" roughness={0.85} />
                </mesh>
                <mesh position={[0.05, 0.033, 0.01]} rotation={[0, 0, 0.56]}>
                  <boxGeometry args={[0.114, 0.0045, 0.002]} />
                  <meshStandardMaterial color="#baa584" roughness={0.85} />
                </mesh>
                <mesh position={[0, 0, 0.0115]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                  <cylinderGeometry args={[0.022, 0.024, 0.007, 18]} />
                  <meshStandardMaterial color="#b83444" roughness={0.4} metalness={0.08} />
                </mesh>
              </group>
            )}
            {heldProp === "soup" && (
              <group position={[0, -0.02, -0.015]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.092, 0.06, 0.082, 20]} />
                  <meshStandardMaterial color="#f4efe6" roughness={0.35} />
                </mesh>
                <mesh position={[0, 0.036, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <circleGeometry args={[0.084, 20]} />
                  <meshStandardMaterial color="#e49b38" roughness={0.25} emissive="#e49b38" emissiveIntensity={0.22} />
                </mesh>
                {/* Delicate rising soup steam wisps */}
                {[-0.025, 0.0, 0.028].map((sx, si) => (
                  <mesh key={si} position={[sx, 0.09 + si * 0.018, 0]} scale={[0.5, 1.5, 0.5]}>
                    <sphereGeometry args={[0.016, 10, 8]} />
                    <meshBasicMaterial color="#fff9ef" transparent opacity={0.32} depthWrite={false} />
                  </mesh>
                ))}
              </group>
            )}
            {heldProp === "bouquet" && (
              <RealisticRoseBouquet position={[0, -0.05, -0.025]} rotation={[0.32, 0.1, 0]} scale={0.88} />
            )}
          </group>
        )}

        {/* Seamless Articulated Left & Right Hoodie Arms */}
        <HoodieArm
          side="left"
          shoulderRef={leftShoulderPivotRef}
          elbowRef={leftElbowPivotRef}
          wristRef={leftWristPivotRef}
          sleeveColor={palette.hoodie}
          cuffColor={palette.hoodieShadow}
        />
        <HoodieArm
          side="right"
          shoulderRef={rightShoulderPivotRef}
          elbowRef={rightElbowPivotRef}
          wristRef={rightWristPivotRef}
          sleeveColor={palette.hoodie}
          cuffColor={palette.hoodieShadow}
        />

        {/* ================= NECK PIVOT -> HEAD PIVOT ================= */}
        <group ref={neckPivotRef} name="NeckPivot" position={[0, 0.52, 0.005]}>
          <mesh position={[0, 0.062, 0]} castShadow>
            <cylinderGeometry args={[0.023, 0.025, 0.125, 16]} />
            <meshStandardMaterial
              color={SKIN_WHITE}
              roughness={0.82}
              emissive="#f5eee6"
              emissiveIntensity={0.14}
            />
          </mesh>
          <mesh position={[0, 0.062, 0]} scale={[1.38, 1.04, 1.38]}>
            <cylinderGeometry args={[0.023, 0.025, 0.125, 16]} />
            <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
          </mesh>

          {/* ================= HEAD PIVOT ================= */}
          <group ref={headPivotRef} name="HeadPivot" position={[0, 0.34, 0.01]}>
            <mesh scale={[1.02, 0.96, 0.8]} castShadow receiveShadow>
              <sphereGeometry args={[0.238, 36, 30]} />
              <meshStandardMaterial
                color={SKIN_WHITE}
                roughness={0.84}
                metalness={0.0}
                emissive="#f5efe8"
                emissiveIntensity={0.22}
              />
            </mesh>
            <mesh scale={[1.078, 1.018, 0.858]}>
              <sphereGeometry args={[0.238, 36, 30]} />
              <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
            </mesh>

            {/* Left & Right Cartoon Ears */}
            {[-1, 1].map((dir) => (
              <group key={dir} position={[dir * 0.228, -0.022, -0.02]}>
                <mesh scale={[0.85, 1.0, 0.65]} castShadow>
                  <sphereGeometry args={[0.044, 16, 14]} />
                  <meshStandardMaterial
                    color={SKIN_WHITE}
                    roughness={0.84}
                    emissive="#f5eee6"
                    emissiveIntensity={0.18}
                  />
                </mesh>
                <mesh scale={[1.12, 1.24, 0.9]}>
                  <sphereGeometry args={[0.044, 16, 14]} />
                  <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
                </mesh>
              </group>
            ))}

            {/* Messy Black Hair with Middle-Part Bangs */}
            <MessyPartedHair hairRef={hairRef} palette={palette} />

            {/* ================= DYNAMIC FACE (FLUSH ON HEAD ELLIPSOID, ZERO FLOATING!) ================= */}
            <group name="FaceGroup">
              {/* Curved circular-clipped eyes hugging the round head surface flush with 100% intact black outline ring */}
              <group position={[-0.078, 0.014, 0.192]} rotation={[0, -0.2, 0]}>
                <group ref={leftEyeScaleRef}>
                  <CartoonEye2D ref={leftEyeRef} position={[0, 0, 0]} size={0.146} curvature={0.011} />
                </group>
              </group>

              <group position={[0.078, 0.014, 0.192]} rotation={[0, 0.2, 0]}>
                <group ref={rightEyeScaleRef}>
                  <CartoonEye2D ref={rightEyeRef} position={[0, 0, 0]} size={0.146} curvature={0.011} />
                </group>
              </group>

              {/* Expressive Left & Right Eyebrows sitting flush along the curved forehead */}
              <group ref={leftBrowPivotRef} position={[-0.075, 0.094, 0.172]} rotation={[-0.36, -0.22, 0]}>
                <mesh geometry={browGeo}>
                  <meshBasicMaterial color={INK_BLACK} />
                </mesh>
              </group>
              <group ref={rightBrowPivotRef} position={[0.075, 0.094, 0.172]} rotation={[-0.36, 0.22, 0]}>
                <mesh geometry={browGeo}>
                  <meshBasicMaterial color={INK_BLACK} />
                </mesh>
              </group>

              {/* Multi-Shape Dynamic Lip-Sync Mouth */}
              <DynamicMouth visemeRef={activeVisemeRef} />

              {/* Optional Glasses & Warm Mustache (Ayah variant) */}
              {palette.hasGlasses && (
                <group position={[0, 0.014, 0.206]}>
                  <mesh position={[-0.078, 0, 0]}>
                    <torusGeometry args={[0.068, 0.006, 8, 24]} />
                    <meshStandardMaterial color="#2c2d35" metalness={0.5} roughness={0.35} />
                  </mesh>
                  <mesh position={[0.078, 0, 0]}>
                    <torusGeometry args={[0.068, 0.006, 8, 24]} />
                    <meshStandardMaterial color="#2c2d35" metalness={0.5} roughness={0.35} />
                  </mesh>
                  <mesh position={[0, 0.01, 0]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.0045, 0.0045, 0.025, 8]} />
                    <meshStandardMaterial color="#2c2d35" metalness={0.5} roughness={0.35} />
                  </mesh>
                </group>
              )}
              {palette.hasMustache && (
                <group position={[0, -0.068, 0.184]} rotation={[0.35, 0, 0]}>
                  <mesh position={[-0.022, 0, 0]} rotation={[0, 0, Math.PI / 2 + 0.16]}>
                    <capsuleGeometry args={[0.0085, 0.034, 6, 10]} />
                    <meshStandardMaterial color="#4a4d58" roughness={0.85} />
                  </mesh>
                  <mesh position={[0.022, 0, 0]} rotation={[0, 0, Math.PI / 2 - 0.16]}>
                    <capsuleGeometry args={[0.0085, 0.034, 6, 10]} />
                    <meshStandardMaterial color="#4a4d58" roughness={0.85} />
                  </mesh>
                </group>
              )}

              {/* Crisp Comic "!!" Pop Accents nestled closer to upper-right hair silhouette */}
              <group ref={surprisedMarkRef} position={[0.325, 0.255, 0.07]} visible={false}>
                <group rotation={[0, 0, -0.22]}>
                  <mesh position={[0, 0.045, 0]}>
                    <capsuleGeometry args={[0.012, 0.068, 6, 10]} />
                    <meshBasicMaterial color="#f5a65b" />
                  </mesh>
                  <mesh position={[0, 0.045, -0.003]} scale={[1.38, 1.15, 1.38]}>
                    <capsuleGeometry args={[0.012, 0.068, 6, 10]} />
                    <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
                  </mesh>
                  <mesh position={[0, -0.02, 0]}>
                    <sphereGeometry args={[0.013, 12, 12]} />
                    <meshBasicMaterial color="#f5a65b" />
                  </mesh>
                  <mesh position={[0, -0.02, -0.003]} scale={[1.35, 1.35, 1.35]}>
                    <sphereGeometry args={[0.013, 12, 12]} />
                    <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
                  </mesh>
                </group>
                <group position={[0.058, -0.018, 0]} rotation={[0, 0, -0.38]}>
                  <mesh position={[0, 0.04, 0]}>
                    <capsuleGeometry args={[0.01, 0.058, 6, 10]} />
                    <meshBasicMaterial color="#f5a65b" />
                  </mesh>
                  <mesh position={[0, 0.04, -0.003]} scale={[1.38, 1.15, 1.38]}>
                    <capsuleGeometry args={[0.01, 0.058, 6, 10]} />
                    <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
                  </mesh>
                  <mesh position={[0, -0.018, 0]}>
                    <sphereGeometry args={[0.011, 12, 12]} />
                    <meshBasicMaterial color="#f5a65b" />
                  </mesh>
                  <mesh position={[0, -0.018, -0.003]} scale={[1.35, 1.35, 1.35]}>
                    <sphereGeometry args={[0.011, 12, 12]} />
                    <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
                  </mesh>
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
