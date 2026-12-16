import { MutableRefObject, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CharacterControlState, GirlCharacterVariant, MouthViseme } from "../types/studio";
import { CartoonEye2D, CartoonEyeHandle } from "./CartoonEye2D";
import { createTaperedHairLock, HairLockSpec } from "../utils/hairGeometry";
import { LipSyncLiveSignal } from "./Character25D";
import { RealisticRoseBouquet } from "./props/RealisticRoseBouquet";
import { getFineFabricWeaveMaps } from "../utils/proceduralTextures";
import { computeConversationalGestures, TalkGestureStyle } from "../utils/conversationalGestures";

export type HeldPropType = "none" | "letter" | "envelope" | "soup" | "mansionKey" | "bouquet";

interface CharacterGirl25DProps {
  control: CharacterControlState;
  lipSyncRef: MutableRefObject<LipSyncLiveSignal>;
  position?: [number, number, number];
  rotation?: [number, number, number];
  freezeIdle?: boolean;
  variant?: GirlCharacterVariant;
  deterministicTime?: number;
  heldProp?: HeldPropType;
  blinkOffset?: number;
  suppressComicPop?: boolean;
  /** 0..1 continuous motion continuity envelope for wave/petting/stride transitions */
  gestureBlend?: number;
  /** Context-aware conversational gesture style while speaking */
  talkStyle?: TalkGestureStyle;
  /** 0..1 smooth speech onset/offset envelope (prevents idle->talk->idle snaps) */
  talkBlend?: number;
}

interface GirlPalette {
  hairDark: string;
  hairHighlight: string;
  hairStyle: "long" | "bob" | "bun" | "sidePonytail" | "twinPuffs";
  outfitStyle: "cardigan" | "blazer" | "shawl" | "sundress";
  cardigan: string;
  trim: string;
  bow: string;
  bowDeep: string;
  collar: string;
  skirt: string;
  skirtLength: number;
  sneakerPink: string;
  bodyScale: [number, number, number];
  hasGlasses?: boolean;
  hasHeadband?: boolean;
  hasEarrings?: boolean;
  hasPearlNecklace?: boolean;
  hasNurseCap?: boolean;
  hideBow?: boolean;
}

const GIRL_PALETTES: Record<GirlCharacterVariant, GirlPalette> = {
  mila: {
    hairDark: "#26232b",
    hairHighlight: "#3a3542",
    hairStyle: "long",
    outfitStyle: "cardigan",
    cardigan: "#e88ba3",
    trim: "#f5becb",
    bow: "#f085a2",
    bowDeep: "#cc5978",
    collar: "#fff6f0",
    skirt: "#333748",
    skirtLength: 0.35,
    sneakerPink: "#df7693",
    bodyScale: [0.955, 0.955, 0.955],
  },
  sahabat: {
    hairDark: "#452a20",
    hairHighlight: "#694133",
    hairStyle: "sidePonytail",
    outfitStyle: "blazer",
    cardigan: "#1e7a68",
    trim: "#f0c85a",
    bow: "#f0c24e",
    bowDeep: "#c29224",
    collar: "#fff9ed",
    skirt: "#252b38",
    skirtLength: 0.38,
    sneakerPink: "#2d3240",
    bodyScale: [0.95, 1.005, 0.95],
    hasHeadband: true,
    hasEarrings: true,
    hideBow: true,
  },
  ibu: {
    hairDark: "#3c3b45",
    hairHighlight: "#747685",
    hairStyle: "bun",
    outfitStyle: "shawl",
    cardigan: "#6f5a7e",
    trim: "#e5d7ee",
    bow: "#9f87b0",
    bowDeep: "#6a537b",
    collar: "#f5ede3",
    skirt: "#343242",
    skirtLength: 0.44,
    sneakerPink: "#4b4156",
    bodyScale: [1.01, 1.02, 1.0],
    hasGlasses: true,
    hasPearlNecklace: true,
    hideBow: true,
  },
  flower_girl: {
    hairDark: "#523728",
    hairHighlight: "#7a543e",
    hairStyle: "twinPuffs",
    outfitStyle: "sundress",
    cardigan: "#9f8ad4",
    trim: "#f8e8c8",
    bow: "#f0d49c",
    bowDeep: "#c4a362",
    collar: "#fff8ee",
    skirt: "#8d76c4",
    skirtLength: 0.39,
    sneakerPink: "#b89ce0",
    bodyScale: [0.915, 0.925, 0.915],
    hideBow: true,
  },
  nurse: {
    hairDark: "#2d2834",
    hairHighlight: "#494154",
    hairStyle: "bun",
    outfitStyle: "blazer",
    cardigan: "#63b2b8",
    trim: "#e6f5f6",
    bow: "#4d989e",
    bowDeep: "#397a80",
    collar: "#f5fbfc",
    skirt: "#3d6e78",
    skirtLength: 0.42,
    sneakerPink: "#e8eff2",
    bodyScale: [0.96, 0.985, 0.96],
    hasNurseCap: true,
    hideBow: true,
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
const HAIR_DARK = "#26232b";
const HAIR_HIGHLIGHT = "#3a3542";
const PASTEL_PINK = "#f5becb";
const PASTEL_BLUSH = "#e88ba3";
const BOW_PINK = "#f085a2";
const BOW_DEEP = "#cc5978";
const CREAM_COLLAR = "#fff6f0";
const SKIRT_NAVY = "#333748";
const SNEAKER_WHITE = "#f4f6fa";
const SNEAKER_PINK = "#df7693";
const SNEAKER_SOLE = "#e4e7ee";

function createPleatedSkirtGeometry(
  topR: number,
  botR: number,
  height: number,
  pleats = 14,
  radialSegs = 84,
  heightSegs = 10,
  pleatDepth = 0.022
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(topR, botR, height, radialSegs, heightSegs, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 0.001) continue;
    const theta = Math.atan2(z, x);
    // Normalized height from waist (0) to hem (1)
    const v = THREE.MathUtils.clamp((height * 0.5 - y) / height, 0, 1);
    // Soft sinusoidal fabric pleats + gentle natural bell flare toward hem!
    const flare = Math.pow(v, 1.35);
    const pleat = Math.cos(theta * pleats) * pleatDepth * flare;
    const microFold = Math.sin(theta * (pleats * 0.5) + 0.6) * 0.004 * flare;
    const newR = r + pleat + microFold;
    const scale = newR / r;
    // Soft wavy cloth hemline!
    const hemWave = Math.cos(theta * pleats) * 0.008 * Math.pow(v, 2.2);
    pos.setXYZ(i, x * scale, y + hemWave, z * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

function OutlinedShape25D({
  shape,
  depth = 0.06,
  outlineScale = 1.06,
  outlineZOffset = -0.004,
  color,
  roughness = 0.82,
  bevelSize = 0.012,
  bevelThickness = 0.014,
  bevelSegments = 4,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: {
  shape: THREE.Shape;
  depth?: number;
  outlineScale?: number;
  outlineZOffset?: number;
  color: string;
  roughness?: number;
  bevelSize?: number;
  bevelThickness?: number;
  bevelSegments?: number;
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

  useEffect(() => {
    return () => {
      geo.dispose();
      outlineGeo.dispose();
    };
  }, [geo, outlineGeo]);

  const fabricMaps = useMemo(() => (roughness >= 0.72 ? getFineFabricWeaveMaps() : null), [roughness]);

  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial
          color={color}
          roughness={roughness}
          metalness={0.03}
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
 * Cute 3D Ribbon Bow (hair crown & Peter Pan collar tie).
 */
function CuteRibbonBow({
  position,
  rotation = [0, 0, 0],
  scale = 1,
  color = BOW_PINK,
  centerColor = BOW_DEEP,
  withTails = true,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  color?: string;
  centerColor?: string;
  withTails?: boolean;
}) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group position={[-0.045, 0.006, 0]} rotation={[0, 0, 0.22]}>
        <mesh scale={[1.35, 0.92, 0.55]} castShadow>
          <sphereGeometry args={[0.036, 16, 14]} />
          <meshStandardMaterial color={color} roughness={0.62} />
        </mesh>
        <mesh scale={[1.52, 1.12, 0.72]}>
          <sphereGeometry args={[0.036, 16, 14]} />
          <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
        </mesh>
      </group>
      <group position={[0.045, 0.006, 0]} rotation={[0, 0, -0.22]}>
        <mesh scale={[1.35, 0.92, 0.55]} castShadow>
          <sphereGeometry args={[0.036, 16, 14]} />
          <meshStandardMaterial color={color} roughness={0.62} />
        </mesh>
        <mesh scale={[1.52, 1.12, 0.72]}>
          <sphereGeometry args={[0.036, 16, 14]} />
          <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
        </mesh>
      </group>
      <mesh castShadow>
        <sphereGeometry args={[0.022, 14, 12]} />
        <meshStandardMaterial color={centerColor} roughness={0.58} />
      </mesh>
      <mesh scale={[1.25, 1.25, 1.25]}>
        <sphereGeometry args={[0.022, 14, 12]} />
        <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
      </mesh>
      {withTails && (
        <>
          <group position={[-0.024, -0.048, -0.004]} rotation={[0, 0, -0.24]}>
            <mesh castShadow>
              <capsuleGeometry args={[0.011, 0.055, 6, 10]} />
              <meshStandardMaterial color={color} roughness={0.65} />
            </mesh>
            <mesh scale={[1.38, 1.14, 1.38]}>
              <capsuleGeometry args={[0.011, 0.055, 6, 10]} />
              <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
            </mesh>
          </group>
          <group position={[0.024, -0.048, -0.004]} rotation={[0, 0, 0.24]}>
            <mesh castShadow>
              <capsuleGeometry args={[0.011, 0.055, 6, 10]} />
              <meshStandardMaterial color={color} roughness={0.65} />
            </mesh>
            <mesh scale={[1.38, 1.14, 1.38]}>
              <capsuleGeometry args={[0.011, 0.055, 6, 10]} />
              <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
            </mesh>
          </group>
        </>
      )}
    </group>
  );
}

/**
 * Cute Chunky High-Top Pastel Sneaker-Boot (same solid, iconic silhouette as the Boy's boots,
 * styled in pastel rose-pink & crisp white with high ankle collar that seamlessly hugs her white socks!).
 */
function CuteHighTopSneaker({ side, upperColor = SNEAKER_PINK }: { side: "left" | "right"; upperColor?: string }) {
  const flip = side === "left" ? -1 : 1;

  return (
    <group rotation={[0, flip * 0.2, 0]}>
      {/* Dark Thin Outsole Base (touches y = 0) */}
      <mesh position={[0, 0.008, 0.03]} castShadow receiveShadow>
        <boxGeometry args={[0.102, 0.016, 0.208]} />
        <meshStandardMaterial color={INK_BLACK} roughness={0.85} />
      </mesh>

      {/* Crisp White Chunky Midsole */}
      <group position={[0, 0.03, 0.03]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.105, 0.032, 0.212]} />
          <meshStandardMaterial color={SNEAKER_SOLE} roughness={0.72} />
        </mesh>
        <mesh position={[0, 0, 0.1]} castShadow receiveShadow>
          <cylinderGeometry args={[0.052, 0.052, 0.032, 20]} />
          <meshStandardMaterial color={SNEAKER_SOLE} roughness={0.72} />
        </mesh>
        <mesh scale={[1.11, 1.24, 1.05]}>
          <boxGeometry args={[0.105, 0.032, 0.212]} />
          <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
        </mesh>
        <mesh position={[0, 0, 0.1]} scale={[1.11, 1.24, 1.11]}>
          <cylinderGeometry args={[0.052, 0.052, 0.032, 20]} />
          <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
        </mesh>
      </group>

      {/* Pastel Rose-Pink Upper + Crisp White Rounded Toe Cap */}
      <group position={[0, 0.076, 0.024]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.098, 0.066, 0.178]} />
          <meshStandardMaterial color={upperColor} roughness={0.72} />
        </mesh>
        {/* Crisp White Rubber Toe Cap (Converse-style cute high-top!) */}
        <mesh position={[0, -0.004, 0.084]} scale={[1.0, 0.72, 1.04]} castShadow receiveShadow>
          <sphereGeometry args={[0.05, 20, 16]} />
          <meshStandardMaterial
            color={SNEAKER_WHITE}
            roughness={0.68}
            emissive="#ffffff"
            emissiveIntensity={0.12}
          />
        </mesh>
        <mesh scale={[1.12, 1.13, 1.07]}>
          <boxGeometry args={[0.098, 0.066, 0.178]} />
          <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
        </mesh>
        <mesh position={[0, -0.004, 0.084]} scale={[1.12, 0.85, 1.16]}>
          <sphereGeometry args={[0.05, 20, 16]} />
          <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
        </mesh>
      </group>

      {/* High Ankle Collar Cuff (extends up to y = 0.195, wrapping seamlessly around white sock!) */}
      <group position={[0, 0.145, -0.014]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.054, 0.052, 0.1, 22]} />
          <meshStandardMaterial color={SNEAKER_PINK} roughness={0.74} />
        </mesh>
        <mesh scale={[1.14, 1.07, 1.14]}>
          <cylinderGeometry args={[0.054, 0.052, 0.1, 22]} />
          <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
        </mesh>
        {/* Crisp Rolled Cuff Lip */}
        <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.052, 0.009, 10, 22]} />
          <meshStandardMaterial color={CREAM_COLLAR} roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.14, 1.14, 1.3]}>
          <torusGeometry args={[0.052, 0.009, 10, 22]} />
          <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
        </mesh>
      </group>

      {/* 3 Crisp Cream/White Curved Shoe Laces */}
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          position={[0, 0.094 + i * 0.022, 0.064 - i * 0.012]}
          rotation={[0.25, 0, Math.PI / 2]}
        >
          <capsuleGeometry args={[0.006, 0.046, 6, 10]} />
          <meshStandardMaterial color={CREAM_COLLAR} roughness={0.75} />
        </mesh>
      ))}
    </group>
  );
}

function PetiteCartoonHand({ side }: { side: "left" | "right" }) {
  const innerDir = side === "left" ? 1 : -1;
  return (
    <group scale={0.9}>
      <mesh position={[0, -0.004, 0]} castShadow>
        <sphereGeometry args={[0.025, 14, 12]} />
        <meshStandardMaterial
          color={SKIN_WHITE}
          roughness={0.82}
          emissive="#f5eee6"
          emissiveIntensity={0.14}
        />
      </mesh>
      <mesh position={[0, -0.039, 0.004]} scale={[0.85, 1.14, 0.8]} castShadow>
        <sphereGeometry args={[0.034, 18, 16]} />
        <meshStandardMaterial
          color={SKIN_WHITE}
          roughness={0.82}
          emissive="#f5eee6"
          emissiveIntensity={0.14}
        />
      </mesh>
      <mesh position={[0, -0.039, 0.004]} scale={[1.03, 1.29, 0.98]}>
        <sphereGeometry args={[0.034, 18, 16]} />
        <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
      </mesh>
      <mesh
        position={[innerDir * 0.02, -0.028, 0.02]}
        rotation={[0.45, 0, innerDir * -0.45]}
        castShadow
      >
        <capsuleGeometry args={[0.0105, 0.02, 8, 12]} />
        <meshStandardMaterial
          color={SKIN_WHITE}
          roughness={0.82}
          emissive="#f5eee6"
          emissiveIntensity={0.14}
        />
      </mesh>
      <mesh
        position={[innerDir * 0.02, -0.028, 0.02]}
        rotation={[0.45, 0, innerDir * -0.45]}
        scale={[1.44, 1.24, 1.44]}
      >
        <capsuleGeometry args={[0.0105, 0.02, 8, 12]} />
        <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

function CuteCardiganArm({
  side,
  shoulderRef,
  elbowRef,
  wristRef,
  sleeveColor = PASTEL_BLUSH,
  cuffColor = CREAM_COLLAR,
}: {
  side: "left" | "right";
  shoulderRef: MutableRefObject<THREE.Group | null>;
  elbowRef: MutableRefObject<THREE.Group | null>;
  wristRef: MutableRefObject<THREE.Group | null>;
  sleeveColor?: string;
  cuffColor?: string;
}) {
  const dir = side === "left" ? -1 : 1;
  const fabricMaps = useMemo(() => getFineFabricWeaveMaps(), []);

  return (
    <group
      ref={(el) => {
        shoulderRef.current = el;
      }}
      position={[dir * 0.168, 0.445, 0.005]}
    >
      <mesh position={[0, -0.1, 0]} castShadow receiveShadow>
        <capsuleGeometry args={[0.049, 0.195, 10, 20]} />
        <meshStandardMaterial
          color={sleeveColor}
          roughness={0.86}
          bumpMap={fabricMaps.bumpMap}
          bumpScale={0.006}
          roughnessMap={fabricMaps.roughnessMap}
        />
      </mesh>
      <mesh position={[0, -0.1, 0]}>
        <capsuleGeometry args={[0.059, 0.195, 10, 20]} />
        <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
      </mesh>

      <group
        ref={(el) => {
          elbowRef.current = el;
        }}
        position={[0, -0.198, 0]}
      >
        {/* Forearm Sleeve Capsule stops cleanly INSIDE upper cuff (zero forearm/cuff Z-fighting!) */}
        <mesh position={[0, -0.058, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.045, 0.116, 10, 20]} />
          <meshStandardMaterial
            color={sleeveColor}
            roughness={0.86}
            bumpMap={fabricMaps.bumpMap}
            bumpScale={0.006}
            roughnessMap={fabricMaps.roughnessMap}
          />
        </mesh>
        <mesh position={[0, -0.058, 0]}>
          <capsuleGeometry args={[0.053, 0.116, 10, 20]} />
          <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
        </mesh>

        {/* Cream Ribbed Cuff sleeves cleanly over forearm hem with non-overlapping BackSide outline */}
        <mesh position={[0, -0.178, 0]} castShadow>
          <cylinderGeometry args={[0.053, 0.047, 0.056, 20]} />
          <meshStandardMaterial color={cuffColor} roughness={0.82} />
        </mesh>
        <mesh position={[0, -0.178, 0]}>
          <cylinderGeometry args={[0.06, 0.054, 0.064, 20]} />
          <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
        </mesh>

        <group
          ref={(el) => {
            wristRef.current = el;
          }}
          position={[0, -0.212, 0.002]}
        >
          <PetiteCartoonHand side={side} />
        </group>
      </group>
    </group>
  );
}

function GirlDynamicMouth({ visemeRef }: { visemeRef: MutableRefObject<MouthViseme> }) {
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
      new THREE.Vector3(-0.032, 0.007, 0),
      new THREE.Vector3(0, -0.017, 0),
      new THREE.Vector3(0.032, 0.007, 0)
    );
    return new THREE.TubeGeometry(curve, 18, 0.0052, 8, false);
  }, []);

  const sadGeo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.03, -0.008, 0),
      new THREE.Vector3(0, 0.012, 0),
      new THREE.Vector3(0.03, -0.008, 0)
    );
    return new THREE.TubeGeometry(curve, 18, 0.0052, 8, false);
  }, []);

  useEffect(() => {
    return () => {
      smileGeo.dispose();
      sadGeo.dispose();
    };
  }, [smileGeo, sadGeo]);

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
    <group position={[0, -0.1, 0.172]} rotation={[0.42, 0, 0]}>
      <group ref={neutralRef}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.005, 0.036, 6, 12]} />
          <meshBasicMaterial color={INK_BLACK} />
        </mesh>
      </group>
      <group ref={closedRef} visible={false}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.0044, 0.048, 6, 12]} />
          <meshBasicMaterial color={INK_BLACK} />
        </mesh>
      </group>
      <group ref={aRef} visible={false}>
        <mesh scale={[1.08, 0.92, 1]}>
          <circleGeometry args={[0.032, 24]} />
          <meshBasicMaterial color={INK_BLACK} />
        </mesh>
        <mesh position={[0, 0, 0.002]} scale={[0.86, 0.7, 1]}>
          <circleGeometry args={[0.029, 24]} />
          <meshBasicMaterial color="#2a1219" />
        </mesh>
        <mesh position={[0, -0.01, 0.004]} scale={[0.72, 0.42, 1]}>
          <circleGeometry args={[0.023, 18]} />
          <meshBasicMaterial color="#eb7b92" />
        </mesh>
      </group>
      <group ref={eRef} visible={false}>
        <mesh scale={[1.34, 0.62, 1]}>
          <circleGeometry args={[0.03, 24]} />
          <meshBasicMaterial color={INK_BLACK} />
        </mesh>
        <mesh position={[0, 0, 0.002]} scale={[1.1, 0.42, 1]}>
          <circleGeometry args={[0.028, 24]} />
          <meshBasicMaterial color="#2a1219" />
        </mesh>
        <mesh position={[0, 0.006, 0.004]}>
          <planeGeometry args={[0.044, 0.008]} />
          <meshBasicMaterial color="#f5f6f8" />
        </mesh>
      </group>
      <group ref={iRef} visible={false}>
        <mesh scale={[1.18, 0.4, 1]}>
          <circleGeometry args={[0.026, 22]} />
          <meshBasicMaterial color={INK_BLACK} />
        </mesh>
        <mesh position={[0, 0, 0.002]} scale={[0.94, 0.22, 1]}>
          <circleGeometry args={[0.023, 22]} />
          <meshBasicMaterial color="#e8eaef" />
        </mesh>
      </group>
      <group ref={oRef} visible={false}>
        <mesh scale={[0.84, 1.02, 1]}>
          <circleGeometry args={[0.027, 24]} />
          <meshBasicMaterial color={INK_BLACK} />
        </mesh>
        <mesh position={[0, 0, 0.002]} scale={[0.62, 0.8, 1]}>
          <circleGeometry args={[0.024, 24]} />
          <meshBasicMaterial color="#2a1219" />
        </mesh>
      </group>
      <group ref={uRef} visible={false}>
        <mesh>
          <circleGeometry args={[0.017, 20]} />
          <meshBasicMaterial color={INK_BLACK} />
        </mesh>
        <mesh position={[0, 0, 0.002]}>
          <circleGeometry args={[0.01, 18]} />
          <meshBasicMaterial color="#2c141a" />
        </mesh>
      </group>
      <group ref={surprisedRef} visible={false}>
        <mesh scale={[0.9, 1.24, 1]}>
          <circleGeometry args={[0.034, 28]} />
          <meshBasicMaterial color={INK_BLACK} />
        </mesh>
        <mesh position={[0, 0, 0.002]} scale={[0.7, 1.0, 1]}>
          <circleGeometry args={[0.031, 28]} />
          <meshBasicMaterial color="#251017" />
        </mesh>
        <mesh position={[0, -0.016, 0.004]} scale={[0.58, 0.36, 1]}>
          <circleGeometry args={[0.022, 18]} />
          <meshBasicMaterial color="#eb7b92" />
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
 * Full 360-degree Continuous Long Wavy Hair + Pastel Ribbon Bow:
 * Lush continuous side-curtain drapes completely cover the sides of the head in 90-degree side profile!
 */
function CuteLongWavyHair({
  swayRef,
  palette,
}: {
  swayRef: MutableRefObject<THREE.Group | null>;
  palette: GirlPalette;
}) {
  const lockSpecs = useMemo<Array<{ spec: HairLockSpec; highlight?: boolean }>>(
    () => [
      // === PLUSH TOP-CROWN VOLUME LOCKS (completely fills top-down crown with fluffy feminine loft!) ===
      {
        // Top-Left Fluffy Crown Arch (starts right at center part and lofts gracefully over top-left!)
        highlight: true,
        spec: {
          points: [
            [0.015, 0.295, 0.035],
            [-0.085, 0.312, 0.01],
            [-0.195, 0.268, -0.015],
            [-0.258, 0.145, -0.035],
          ],
          radiiX: [0.092, 0.112, 0.095, 0.042],
          radiiY: [0.048, 0.058, 0.048, 0.025],
        },
      },
      {
        // Top-Right Fluffy Crown Arch
        highlight: true,
        spec: {
          points: [
            [-0.015, 0.295, 0.035],
            [0.085, 0.312, 0.01],
            [0.195, 0.268, -0.015],
            [0.258, 0.145, -0.035],
          ],
          radiiX: [0.092, 0.112, 0.095, 0.042],
          radiiY: [0.048, 0.058, 0.048, 0.025],
        },
      },
      {
        // Top Center-Back Crown Cushion (fills the exact top center so top-down view is 100% plush & full!)
        highlight: true,
        spec: {
          points: [
            [0.0, 0.292, 0.06],
            [0.0, 0.318, -0.025],
            [0.0, 0.275, -0.135],
            [0.0, 0.145, -0.215],
          ],
          radiiX: [0.088, 0.125, 0.118, 0.065],
          radiiY: [0.045, 0.062, 0.055, 0.032],
        },
      },
      // === FRONT CURTAIN BANGS (fluffy, higher loft framing forehead cleanly above brows!) ===
      {
        spec: {
          points: [
            [0.01, 0.285, 0.078],
            [-0.075, 0.238, 0.168],
            [-0.168, 0.148, 0.165],
            [-0.224, 0.015, 0.122],
          ],
          radiiX: [0.068, 0.09, 0.068, 0.018],
          radiiY: [0.04, 0.046, 0.034, 0.011],
        },
      },
      {
        spec: {
          points: [
            [-0.01, 0.285, 0.078],
            [0.078, 0.238, 0.168],
            [0.17, 0.148, 0.165],
            [0.224, 0.015, 0.122],
          ],
          radiiX: [0.068, 0.09, 0.068, 0.018],
          radiiY: [0.04, 0.046, 0.034, 0.011],
        },
      },
      // === FRONT CHEEK-TO-SHOULDER FRAMING TENDRILS ===
      {
        spec: {
          points: [
            [-0.06, 0.255, 0.035],
            [-0.195, 0.165, 0.09],
            [-0.242, -0.02, 0.078],
            [-0.228, -0.22, 0.095],
            [-0.192, -0.38, 0.11],
          ],
          radiiX: [0.068, 0.08, 0.074, 0.065, 0.018],
          radiiY: [0.038, 0.042, 0.038, 0.034, 0.012],
        },
      },
      {
        spec: {
          points: [
            [0.06, 0.255, 0.035],
            [0.195, 0.165, 0.09],
            [0.242, -0.02, 0.078],
            [0.228, -0.22, 0.095],
            [0.192, -0.38, 0.11],
          ],
          radiiX: [0.068, 0.08, 0.074, 0.065, 0.018],
          radiiY: [0.038, 0.042, 0.038, 0.034, 0.012],
        },
      },

      // === FULL CONTINUOUS SIDE-OF-HEAD LONG CURTAINS (100% covers side head & ears in 90° profile!) ===
      {
        // Left Front-Mid Side Curtain (bridges cheek tendril smoothly across ear!)
        highlight: true,
        spec: {
          points: [
            [-0.07, 0.268, 0.0],
            [-0.215, 0.175, 0.015],
            [-0.256, 0.005, 0.005],
            [-0.254, -0.21, -0.005],
            [-0.225, -0.42, -0.015],
          ],
          radiiX: [0.084, 0.098, 0.098, 0.088, 0.022],
          radiiY: [0.044, 0.048, 0.046, 0.04, 0.014],
        },
      },
      {
        // Left Mid-Back Side Curtain (bridges ear seamlessly into back hair!)
        spec: {
          points: [
            [-0.115, 0.252, -0.03],
            [-0.232, 0.125, -0.065],
            [-0.262, -0.06, -0.075],
            [-0.26, -0.275, -0.072],
            [-0.232, -0.455, -0.08],
          ],
          radiiX: [0.084, 0.096, 0.095, 0.086, 0.022],
          radiiY: [0.044, 0.046, 0.044, 0.038, 0.014],
        },
      },
      {
        // Right Front-Mid Side Curtain
        highlight: true,
        spec: {
          points: [
            [0.07, 0.268, 0.0],
            [0.215, 0.175, 0.015],
            [0.256, 0.005, 0.005],
            [0.254, -0.21, -0.005],
            [0.225, -0.42, -0.015],
          ],
          radiiX: [0.084, 0.098, 0.098, 0.088, 0.022],
          radiiY: [0.044, 0.048, 0.046, 0.04, 0.014],
        },
      },
      {
        // Right Mid-Back Side Curtain
        spec: {
          points: [
            [0.115, 0.252, -0.03],
            [0.232, 0.125, -0.065],
            [0.262, -0.06, -0.075],
            [0.26, -0.275, -0.072],
            [0.232, -0.455, -0.08],
          ],
          radiiX: [0.084, 0.096, 0.095, 0.086, 0.022],
          radiiY: [0.044, 0.046, 0.044, 0.038, 0.014],
        },
      },

      // === LUSH LONG CASCADING WAVY BACK HAIR ===
      {
        spec: {
          points: [
            [0.0, 0.275, -0.055],
            [0.0, 0.145, -0.205],
            [0.0, -0.08, -0.235],
            [0.0, -0.31, -0.21],
            [0.0, -0.52, -0.23],
          ],
          radiiX: [0.11, 0.13, 0.132, 0.118, 0.028],
          radiiY: [0.048, 0.054, 0.052, 0.046, 0.016],
        },
      },
      {
        spec: {
          points: [
            [-0.085, 0.26, -0.055],
            [-0.145, 0.125, -0.182],
            [-0.175, -0.09, -0.205],
            [-0.185, -0.31, -0.185],
            [-0.165, -0.495, -0.202],
          ],
          radiiX: [0.095, 0.112, 0.114, 0.1, 0.024],
          radiiY: [0.046, 0.05, 0.048, 0.042, 0.015],
        },
      },
      {
        spec: {
          points: [
            [0.085, 0.26, -0.055],
            [0.145, 0.125, -0.182],
            [0.175, -0.09, -0.205],
            [0.185, -0.31, -0.185],
            [0.165, -0.495, -0.202],
          ],
          radiiX: [0.095, 0.112, 0.114, 0.1, 0.024],
          radiiY: [0.046, 0.05, 0.048, 0.042, 0.015],
        },
      },
      {
        spec: {
          points: [
            [-0.15, 0.225, -0.055],
            [-0.222, 0.075, -0.132],
            [-0.245, -0.13, -0.145],
            [-0.245, -0.335, -0.13],
            [-0.215, -0.47, -0.142],
          ],
          radiiX: [0.084, 0.098, 0.096, 0.084, 0.022],
          radiiY: [0.044, 0.046, 0.044, 0.038, 0.014],
        },
      },
      {
        spec: {
          points: [
            [0.15, 0.225, -0.055],
            [0.222, 0.075, -0.132],
            [0.245, -0.13, -0.145],
            [0.245, -0.335, -0.13],
            [0.215, -0.47, -0.142],
          ],
          radiiX: [0.084, 0.098, 0.096, 0.084, 0.022],
          radiiY: [0.044, 0.046, 0.044, 0.038, 0.014],
        },
      },
    ],
    []
  );

  const builtLocks = useMemo(() => {
    const isBob = palette.hairStyle === "bob";
    const isBun = palette.hairStyle === "bun";
    return lockSpecs
      .filter((_, idx) => {
        // For pinned-up bun (Ibu), skip the long hanging back cascade locks (last 5 locks)
        if (isBun && idx >= lockSpecs.length - 5) return false;
        return true;
      })
      .map(({ spec, highlight }, idx) => {
        // For shoulder-length bob or pinned-up bun, trim hanging lower points cleanly!
        let nextSpec = spec;
        if (isBob || isBun) {
          const minY = isBun ? -0.09 : -0.22;
          const pts = spec.points.map(([x, y, z]): [number, number, number] => [
            x,
            y < minY ? minY + (y - minY) * 0.22 : y,
            z,
          ]);
          nextSpec = { ...spec, points: pts };
        }
        return {
          ...createTaperedHairLock(nextSpec, 0.01),
          highlight: Boolean(highlight) || (isBun && idx % 3 === 0),
        };
      });
  }, [lockSpecs, palette.hairStyle]);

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
        swayRef.current = el;
      }}
      name="CuteLongWavyHair"
    >
      {/* Smooth Skull Base Cap tilted far back so its front rim can NEVER peek into the forehead part while walking! */}
      <group rotation={[-0.88, 0, 0]} position={[0, 0.024, -0.024]}>
        <mesh scale={[1.045, 0.985, 0.845]} castShadow receiveShadow>
          <sphereGeometry args={[0.242, 36, 28, 0, Math.PI * 2, 0, Math.PI * 0.4]} />
          <meshStandardMaterial color={palette.hairDark} roughness={0.78} />
        </mesh>
        <mesh scale={[1.095, 1.035, 0.895]}>
          <sphereGeometry args={[0.242, 36, 28, 0, Math.PI * 2, 0, Math.PI * 0.4]} />
          <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
        </mesh>
      </group>

      {builtLocks.map((lock, idx) => (
        <group key={idx}>
          <mesh geometry={lock.geometry} castShadow receiveShadow>
            <meshStandardMaterial
              color={lock.highlight ? palette.hairHighlight : palette.hairDark}
              roughness={lock.highlight ? 0.56 : 0.7}
              metalness={0.04}
            />
          </mesh>
          <mesh geometry={lock.outlineGeometry}>
            <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
          </mesh>
        </group>
      ))}

      {/* Cute Pastel Hair Ribbon Bow perched cleanly ON TOP of the plush crown (Mila signature!) */}
      {!palette.hideBow && (
        <CuteRibbonBow
          position={[-0.195, 0.312, 0.118]}
          rotation={[-0.18, -0.26, 0.46]}
          scale={1.12}
          color={palette.bow}
          centerColor={palette.bowDeep}
          withTails={false}
        />
      )}

      {/* Chic Golden Satin Headband (Sahabat distinct silhouette!) */}
      {palette.hasHeadband && (
        <mesh position={[0, 0.115, 0.035]} rotation={[-0.25, 0, 0]} castShadow>
          <torusGeometry args={[0.256, 0.016, 10, 32, Math.PI * 1.15]} />
          <meshStandardMaterial color="#f2c85b" metalness={0.62} roughness={0.28} />
        </mesh>
      )}

      {/* Elegant Pinned-Up Chignon Hair Bun + Hairpin (Ibu & Nurse silhouette!) */}
      {palette.hairStyle === "bun" && (
        <group position={[0, 0.08, -0.255]}>
          <mesh scale={[1.05, 0.95, 0.9]} castShadow>
            <sphereGeometry args={[0.115, 22, 18]} />
            <meshStandardMaterial color={palette.hairDark} roughness={0.78} />
          </mesh>
          <mesh scale={[1.14, 1.04, 0.99]}>
            <sphereGeometry args={[0.115, 22, 18]} />
            <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
          </mesh>
          <mesh position={[0.075, 0.045, 0.02]} rotation={[0, 0, -0.6]}>
            <cylinderGeometry args={[0.006, 0.006, 0.16, 8]} />
            <meshStandardMaterial color="#d8b66c" metalness={0.7} roughness={0.25} />
          </mesh>
        </group>
      )}

      {/* High Energetic Side Ponytail with Gold Tie (Sahabat unmistakable silhouette!) */}
      {palette.hairStyle === "sidePonytail" && (
        <group position={[0.23, 0.22, -0.09]} rotation={[0.18, 0.22, -0.52]}>
          <mesh position={[0, 0.015, 0]} castShadow>
            <torusGeometry args={[0.045, 0.016, 10, 20]} />
            <meshStandardMaterial color={palette.trim} roughness={0.45} metalness={0.25} />
          </mesh>
          <mesh position={[0.04, -0.14, -0.04]} scale={[0.82, 1.55, 0.88]} castShadow>
            <sphereGeometry args={[0.098, 20, 16]} />
            <meshStandardMaterial color={palette.hairDark} roughness={0.72} />
          </mesh>
          <mesh position={[0.04, -0.14, -0.04]} scale={[0.92, 1.63, 0.97]}>
            <sphereGeometry args={[0.098, 18, 14]} />
            <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
          </mesh>
          <mesh position={[0.075, -0.28, -0.05]} scale={[0.62, 1.15, 0.65]} castShadow>
            <sphereGeometry args={[0.068, 16, 12]} />
            <meshStandardMaterial color={palette.hairHighlight} roughness={0.62} />
          </mesh>
        </group>
      )}

      {/* Cute Low Twin Side Puffs with Cream Ribbons (Flower Girl distinct silhouette!) */}
      {palette.hairStyle === "twinPuffs" && (
        <>
          {[-1, 1].map((dir) => (
            <group key={dir} position={[dir * 0.248, -0.015, -0.06]}>
              <mesh scale={[0.92, 1.05, 0.92]} castShadow>
                <sphereGeometry args={[0.092, 18, 16]} />
                <meshStandardMaterial color={palette.hairDark} roughness={0.74} />
              </mesh>
              <mesh scale={[1.02, 1.14, 1.02]}>
                <sphereGeometry args={[0.092, 16, 14]} />
                <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
              </mesh>
              <mesh position={[-dir * 0.04, 0.058, 0.032]} rotation={[0, 0, dir * 0.4]}>
                <torusGeometry args={[0.034, 0.012, 8, 18]} />
                <meshStandardMaterial color={palette.trim} roughness={0.68} />
              </mesh>
            </group>
          ))}
        </>
      )}

      {/* Classic Crisp White Nurse Cap with Teal Cross (Nurse unmistakable silhouette!) */}
      {palette.hasNurseCap && (
        <group position={[0, 0.305, 0.025]} rotation={[-0.14, 0, 0]}>
          <mesh scale={[1.38, 0.68, 0.52]} castShadow>
            <boxGeometry args={[0.16, 0.14, 0.08]} />
            <meshStandardMaterial color="#f5fafc" roughness={0.65} />
          </mesh>
          <mesh scale={[1.48, 0.78, 0.64]}>
            <boxGeometry args={[0.16, 0.14, 0.08]} />
            <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
          </mesh>
          {/* Teal Medical Cross */}
          <mesh position={[0, 0.004, 0.024]}>
            <boxGeometry args={[0.055, 0.016, 0.005]} />
            <meshStandardMaterial color="#2a9aa3" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.004, 0.024]}>
            <boxGeometry args={[0.016, 0.055, 0.005]} />
            <meshStandardMaterial color="#2a9aa3" roughness={0.5} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/**
 * Distinct Female Torso Silhouettes:
 * - "cardigan" (Mila): Cute Pastel Pink Cardigan + Peter Pan Collar + Pink Ribbon Bow Tie + Pearl Buttons
 * - "blazer" (Sahabat): Tailored V-Neck Emerald Blazer + Sharp Lapels + Gold Waist Belt
 * - "shawl" (Ibu): Warm Draped Cream Shawl Wrap + Pearl Necklace
 * - "sundress" (Flower Shop Woman): Soft Square-Neck Lavender Sundress + Ribbon Waistband
 */
function CuteGirlTorso({ palette }: { palette: GirlPalette }) {
  const bodyShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.162, 0.0);
    s.lineTo(0.162, 0.0);
    s.bezierCurveTo(0.17, 0.14, 0.155, 0.35, 0.14, 0.475);
    s.bezierCurveTo(0.1, 0.515, -0.1, 0.515, -0.14, 0.475);
    s.bezierCurveTo(-0.155, 0.35, -0.17, 0.14, -0.162, 0.0);
    s.closePath();
    return s;
  }, []);

  return (
    <group name="CuteGirlTorso">
      <OutlinedShape25D
        shape={bodyShape}
        depth={0.12}
        color={palette.cardigan}
        roughness={0.82}
        outlineScale={1.06}
        bevelSize={0.02}
        bevelThickness={0.032}
        bevelSegments={5}
      />

      {palette.outfitStyle === "cardigan" && (
        <>
          {/* Cream Bottom Hem Band */}
          <group position={[0, 0.024, 0.002]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.342, 0.048, 0.168]} />
              <meshStandardMaterial color={palette.collar} roughness={0.85} />
            </mesh>
            <mesh scale={[1.05, 1.2, 1.09]}>
              <boxGeometry args={[0.342, 0.048, 0.168]} />
              <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
            </mesh>
          </group>
          {/* Cream Inner Blouse Placket (proud of bevel front z=0.092 for zero Z-fighting) */}
          <mesh position={[0, 0.26, 0.096]}>
            <boxGeometry args={[0.085, 0.42, 0.012]} />
            <meshStandardMaterial color={palette.collar} roughness={0.82} />
          </mesh>
          {[0.14, 0.24, 0.34].map((by, i) => (
            <mesh key={i} position={[0, by, 0.106]} castShadow>
              <sphereGeometry args={[0.012, 12, 12]} />
              <meshStandardMaterial color="#fff9fb" roughness={0.3} metalness={0.1} />
            </mesh>
          ))}
          {/* Cute Rounded Cream Peter Pan Collar */}
          {[-1, 1].map((dir) => (
            <group
              key={dir}
              position={[dir * 0.068, 0.478, 0.072]}
              rotation={[0.25, dir * -0.18, dir * -0.32]}
            >
              <mesh scale={[1.35, 0.78, 0.48]} castShadow>
                <sphereGeometry args={[0.048, 16, 14]} />
                <meshStandardMaterial color={palette.collar} roughness={0.8} />
              </mesh>
              <mesh scale={[1.5, 0.96, 0.65]}>
                <sphereGeometry args={[0.048, 16, 14]} />
                <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
              </mesh>
            </group>
          ))}
          {/* Adorable Neckline Ribbon Bow Tie */}
          <CuteRibbonBow
            position={[0, 0.445, 0.108]}
            scale={0.78}
            color={palette.bow}
            centerColor={palette.bowDeep}
            withTails={true}
          />
        </>
      )}

      {palette.outfitStyle === "blazer" && (
        <>
          {/* Cream Inner Silk V-Neck Top (inverted triangle pointing cleanly downward!) */}
          <mesh position={[0, 0.36, 0.098]} rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.078, 0.25, 3]} />
            <meshStandardMaterial color={palette.collar} roughness={0.68} />
          </mesh>
          {/* Tailored Angled Blazer Lapels */}
          {[-1, 1].map((dir) => (
            <mesh key={dir} position={[dir * 0.056, 0.36, 0.105]} rotation={[0, 0, dir * -0.26]} castShadow>
              <boxGeometry args={[0.044, 0.24, 0.018]} />
              <meshStandardMaterial color="#155d4f" roughness={0.72} />
            </mesh>
          ))}
          {/* Sleek Gold-Buckled Waist Belt */}
          <mesh position={[0, 0.055, 0.005]} castShadow>
            <boxGeometry args={[0.352, 0.042, 0.184]} />
            <meshStandardMaterial color="#232833" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.055, 0.102]} castShadow>
            <boxGeometry args={[0.068, 0.052, 0.016]} />
            <meshStandardMaterial color="#f2c85b" metalness={0.85} roughness={0.22} />
          </mesh>
        </>
      )}

      {palette.outfitStyle === "shawl" && (
        <>
          {/* Warm Draped Cream Shawl Collar over Shoulders */}
          <mesh position={[0, 0.44, 0.01]} rotation={[0.16, 0, 0]} scale={[1.15, 0.62, 0.85]} castShadow>
            <torusGeometry args={[0.145, 0.055, 12, 24]} />
            <meshStandardMaterial color={palette.collar} roughness={0.86} />
          </mesh>
          {/* Classic Pearl Necklace */}
          {[-0.06, -0.036, -0.012, 0.012, 0.036, 0.06].map((px, i) => (
            <mesh key={i} position={[px, 0.465 - Math.abs(px) * 0.42, 0.105]} castShadow>
              <sphereGeometry args={[0.011, 10, 10]} />
              <meshStandardMaterial color="#fffaf2" roughness={0.22} metalness={0.12} />
            </mesh>
          ))}
        </>
      )}

      {palette.outfitStyle === "sundress" && (
        <>
          {/* Soft Cream Lace Square Neckline */}
          <mesh position={[0, 0.445, 0.098]}>
            <boxGeometry args={[0.15, 0.065, 0.014]} />
            <meshStandardMaterial color={palette.collar} roughness={0.82} />
          </mesh>
          {/* Waist Sash Belt */}
          <mesh position={[0, 0.045, 0.004]} castShadow>
            <boxGeometry args={[0.348, 0.048, 0.178]} />
            <meshStandardMaterial color={palette.trim} roughness={0.78} />
          </mesh>
        </>
      )}
    </group>
  );
}

/**
 * Full 360° Rigged Cute Female Character with:
 * - Continuous silky long wavy hair covering sides of head cleanly + pastel ribbon bow
 * - Cute pastel cardigan, Peter Pan collar, bow tie, pleated skirt, white knee-high socks & high-top pastel sneakers
 * - Feminine eyelashes, rosy cheek blush, 9-viseme lip-sync, spring physics & fluid 4-phase walk cycle!
 */
export function CharacterGirl25D({
  control,
  lipSyncRef,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  freezeIdle = false,
  variant = "mila",
  deterministicTime,
  heldProp = "none",
  blinkOffset = 0.7,
  suppressComicPop = false,
  gestureBlend = 1.0,
  talkStyle = "explaining",
  talkBlend = 0.0,
}: CharacterGirl25DProps) {
  const palette = GIRL_PALETTES[variant];
  const skirtFabricMaps = useMemo(() => getFineFabricWeaveMaps(), []);
  const rootRef = useRef<THREE.Group>(null);
  const tearsGroupRef = useRef<THREE.Group>(null);
  const leftTearDropRef = useRef<THREE.Mesh>(null);
  const rightTearDropRef = useRef<THREE.Mesh>(null);
  const heldPropGroupRef = useRef<THREE.Group>(null);
  const torsoPivotRef = useRef<THREE.Group>(null);
  const skirtPivotRef = useRef<THREE.Group>(null);
  const neckPivotRef = useRef<THREE.Group>(null);
  const headPivotRef = useRef<THREE.Group>(null);
  const hairSwayRef = useRef<THREE.Group | null>(null);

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

  const leftEyeRef = useRef<CartoonEyeHandle>(null);
  const rightEyeRef = useRef<CartoonEyeHandle>(null);
  const leftEyeScaleRef = useRef<THREE.Group>(null);
  const rightEyeScaleRef = useRef<THREE.Group>(null);
  const leftBrowPivotRef = useRef<THREE.Group>(null);
  const rightBrowPivotRef = useRef<THREE.Group>(null);
  const leftBlushMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const rightBlushMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const surprisedMarkRef = useRef<THREE.Group>(null);

  const springs = useRef({
    headYaw: { value: 0.1, velocity: 0 },
    headPitch: { value: -0.02, velocity: 0 },
    headRoll: { value: 0.04, velocity: 0 },
    torsoY: { value: 0.72, velocity: 0 },
    torsoTwist: { value: 0.06, velocity: 0 },
    squashY: { value: 1.0, velocity: 0 },
    lShoulderPitch: { value: 0.06, velocity: 0 },
    lShoulderAbduct: { value: 0.12, velocity: 0 },
    lElbowFlex: { value: 0.16, velocity: 0 },
    lElbowInward: { value: 0.05, velocity: 0 },
    rShoulderPitch: { value: 0.06, velocity: 0 },
    rShoulderAbduct: { value: 0.12, velocity: 0 },
    rElbowFlex: { value: 0.18, velocity: 0 },
    rElbowInward: { value: 0.05, velocity: 0 },
    skirtSway: { value: 0, velocity: 0 },
    hairBounce: { value: 0, velocity: 0 },
  });

  const prevExpressionRef = useRef(control.expression);
  const prevPoseRef = useRef(control.pose);
  const activeVisemeRef = useRef<MouthViseme>("neutral");

  const blinkTimerRef = useRef<number>(2.1);
  const blinkProgressRef = useRef<number>(0);
  const doubleBlinkPendingRef = useRef<boolean>(false);
  const saccadeTimerRef = useRef<number>(1.3);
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
      new THREE.Vector3(-0.032, -0.002, 0),
      new THREE.Vector3(0, 0.011, 0),
      new THREE.Vector3(0.032, -0.002, 0)
    );
    return new THREE.TubeGeometry(curve, 14, 0.005, 8, false);
  }, []);

  const pleatedSkirtGeo = useMemo(
    () => createPleatedSkirtGeometry(0.155, 0.272, palette.skirtLength, 14, 84, 10, 0.022),
    [palette.skirtLength]
  );
  const pleatedSkirtTrimGeo = useMemo(
    () => createPleatedSkirtGeometry(0.258, 0.274, 0.034, 14, 84, 3, 0.022),
    []
  );

  useEffect(() => {
    return () => {
      browGeo.dispose();
      pleatedSkirtGeo.dispose();
      pleatedSkirtTrimGeo.dispose();
    };
  }, [browGeo, pleatedSkirtGeo, pleatedSkirtTrimGeo]);

  useFrame((state, rawDelta) => {
    const isDet = deterministicTime !== undefined;
    const dt = isDet ? 1 / 30 : Math.min(rawDelta, 0.045);
    const t = isDet ? deterministicTime : state.clock.elapsedTime;
    const snapLerp = isDet ? 1.0 : 0.24;
    const { expression, pose, autoBlink, eyeGazeX, eyeGazeY, mouthOverride, lipSyncMode, joints } =
      control;
    const sp = springs.current;

    if (prevExpressionRef.current !== expression) {
      if (expression === "surprised" && !freezeIdle) {
        sp.squashY.velocity += 0.9;
        sp.torsoY.velocity += 0.32;
        sp.hairBounce.velocity += 0.32;
      } else if (!freezeIdle && autoBlink) {
        blinkProgressRef.current = 1.0;
      }
      prevExpressionRef.current = expression;
    }
    if (prevPoseRef.current !== pose) {
      if (!freezeIdle) sp.squashY.velocity -= 0.42;
      prevPoseRef.current = pose;
    }

    const liveVol = lipSyncMode !== "off" ? lipSyncRef.current.volume : 0;
    const liveSpec = lipSyncMode !== "off" ? lipSyncRef.current.spectralCentroid : 0.5;
    const isSpeaking = !freezeIdle && (expression === "talking" || liveVol > 0.14);

    // 1. Multi-shape Lip-Sync Viseme (phoneme-exact mouthOverride takes priority while liveVol drives subtle talking body motion!)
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

    // 2. Natural Phase-Staggered Blink (never mechanical lockstep across actors!)
    let blinkAmount = 0;
    if (isDet) {
      if (autoBlink && !freezeIdle) {
        const blinkPeriod = 3.8 + (blinkOffset % 0.9);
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
            blinkTimerRef.current = 2.6 + (Math.sin(t * 15.1) * 0.5 + 0.5) * 2.4;
          } else {
            const doDouble = Math.sin(t * 27.3) > 0.52;
            doubleBlinkPendingRef.current = doDouble;
            blinkTimerRef.current = doDouble ? 0.23 : 2.5 + (Math.cos(t * 10.7) * 0.5 + 0.5) * 2.4;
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

    // 3. Subtle Organic Eye Micro-Saccades (keeps eyes alive without pulling gaze off target face!)
    if (isDet) {
      saccadeOffsetRef.current = freezeIdle
        ? { x: 0, y: 0 }
        : {
            x: Math.sin(t * 0.85 + blinkOffset * 3.1) * 0.018,
            y: Math.cos(t * 0.72 + blinkOffset * 2.3) * 0.012 + (pose === "thinking" ? 0.06 : 0),
          };
    } else if (!freezeIdle) {
      saccadeTimerRef.current -= dt;
      if (saccadeTimerRef.current <= 0) {
        saccadeTimerRef.current = 1.2 + (Math.sin(t * 8.9) * 0.5 + 0.5) * 1.8;
        saccadeOffsetRef.current = {
          x: Math.sin(t * 39.4) * 0.05,
          y: Math.cos(t * 25.1) * 0.032 + (pose === "thinking" ? 0.14 : 0),
        };
      }
    } else {
      saccadeOffsetRef.current = { x: 0, y: 0 };
    }

    // 4. Organic Breathing + Compact, Natural Relaxed Walk Cycle with Smooth Deceleration Envelope!
    const gBlend = THREE.MathUtils.clamp(gestureBlend, 0, 1);
    const breathPrimary = freezeIdle ? 0 : Math.sin(t * 1.72 + 0.5);
    const breathSecondary = freezeIdle ? 0 : Math.sin(t * 0.76 + 1.4);
    const isWalking = !freezeIdle && pose === "stride";
    const walkAmp = isWalking ? THREE.MathUtils.smoothstep(gBlend, 0, 0.85) : 0;
    const walkPhase = isWalking ? t * 4.8 : 0;
    const walkSin = Math.sin(walkPhase) * walkAmp;
    const walkCos = Math.cos(walkPhase) * walkAmp;
    // Gentle double-frequency walk bob (natural everyday walk, decelerates cleanly to grounded stop!)
    const walkBob = ((-Math.cos(walkPhase * 2.0) * 0.5 + 0.5) * 0.022 - 0.008) * walkAmp;
    const walkSwayX = Math.sin(walkPhase) * 0.016 * walkAmp;
    const walkLeanX = 0.042 * walkAmp;
    const walkArmLagSin = Math.sin(walkPhase - 0.35) * walkAmp;

    const weightShift = isWalking ? walkSwayX : freezeIdle ? 0 : Math.sin(t * 0.72) * 0.014;
    const talkEnergy = isSpeaking
      ? Math.max(liveVol, expression === "talking" ? 0.45 + Math.sin(t * 8.2) * 0.35 : 0)
      : 0;
    const effTalkBlend = !freezeIdle ? (talkBlend > 0.001 ? talkBlend : isSpeaking ? 1.0 : 0.0) : 0;
    const conv = computeConversationalGestures(
      t,
      talkStyle,
      effTalkBlend,
      talkEnergy,
      blinkOffset * 2.1
    );
    const talkNod = conv.headNod;

    // Hierarchical wave envelope: arm raises first -> oscillation flows shoulder->elbow->wrist -> decelerates cleanly!
    const waveEnv = !freezeIdle && pose === "waving" ? THREE.MathUtils.smoothstep(gBlend, 0.25, 0.92) : 0;
    const waveOsc = waveEnv * Math.sin(t * 7.4);
    const waveWristLag = waveEnv * Math.sin(t * 7.4 - 0.62);

    const isKneeling = pose === "kneeling";
    const isHugging = pose === "hugging";
    const isHoldingLetter = pose === "holdingLetter" || (isKneeling && heldProp !== "none");
    const isSittingSick = pose === "sittingSick";
    const crySob = expression === "crying" && !freezeIdle ? Math.sin(t * 6.5) * 0.008 : 0;

    const baseHipY = isKneeling ? 0.42 : isSittingSick ? 0.46 : 0.74;
    const baseTorsoY = isKneeling ? 0.4 : isSittingSick ? 0.44 : 0.72;

    const targetTorsoY = baseTorsoY + breathPrimary * 0.008 + walkBob + talkEnergy * 0.007 + crySob;
    const torsoY = isDet ? targetTorsoY : stepSpring(sp.torsoY, targetTorsoY, 130, 14, dt);
    const targetSquashY =
      1.0 + talkEnergy * 0.015 + (isWalking ? Math.cos(walkPhase * 2.0) * 0.022 : 0);
    const squashY = isDet ? targetSquashY : stepSpring(sp.squashY, targetSquashY, 180, 13, dt);
    const squashXZ = 1.0 / Math.sqrt(Math.max(0.85, squashY));
    const targetTorsoTwist =
      (isWalking ? -walkSin * 0.16 : joints.torsoTwist) + conv.torsoTwist + breathSecondary * 0.022;
    const torsoTwist = isDet ? targetTorsoTwist : stepSpring(sp.torsoTwist, targetTorsoTwist, 100, 12, dt);

    if (torsoPivotRef.current) {
      torsoPivotRef.current.position.y = torsoY;
      torsoPivotRef.current.position.x = weightShift + conv.weightShiftX;
      torsoPivotRef.current.scale.set(squashXZ, squashY, squashXZ);
      torsoPivotRef.current.rotation.y = torsoTwist;
      torsoPivotRef.current.rotation.z =
        -(weightShift + conv.weightShiftX) * 1.6 + (isWalking ? walkSin * 0.045 : freezeIdle ? 0 : Math.sin(t * 0.95) * 0.015);
      torsoPivotRef.current.rotation.x =
        walkLeanX +
        conv.torsoLeanX +
        breathPrimary * 0.014 +
        talkEnergy * 0.014 +
        (isKneeling ? 0.14 : isHugging ? 0.08 : isSittingSick ? -0.18 : 0);
    }

    // Lively Skirt Sway & Walk Bounce
    const skirtTarget =
      -weightShift * 2.4 -
      (isDet ? 0 : sp.torsoTwist.velocity * 0.045) +
      (isWalking ? walkSin * 0.14 : Math.sin(t * 1.45 + blinkOffset) * 0.032);
    const skirtSway = isDet ? skirtTarget : stepSpring(sp.skirtSway, skirtTarget, 85, 8.5, dt);
    if (skirtPivotRef.current) {
      skirtPivotRef.current.position.y = baseHipY + walkBob * 0.85 + breathPrimary * 0.003;
      skirtPivotRef.current.position.x = weightShift * 0.85;
      skirtPivotRef.current.rotation.z = skirtSway * 0.52;
      skirtPivotRef.current.rotation.y = torsoTwist * 0.58 + Math.cos(t * 1.15 + blinkOffset) * 0.025;
      skirtPivotRef.current.rotation.x =
        walkLeanX * 0.45 +
        breathPrimary * 0.015 +
        (isKneeling ? -0.22 : isSittingSick ? -0.35 : 0);
    }

    // 5. Head & Neck Spring Follow-Through (alive listening micro-motion, heavier solemnity in grief!)
    const isGrief = expression === "sad" || expression === "crying";
    const idleFreq = isGrief ? 0.45 : 0.75;
    const listenNod =
      !freezeIdle && !isSpeaking && !isWalking && !isGrief && !isHugging
        ? Math.sin(t * 1.15 + blinkOffset) * 0.022
        : 0;
    const targetYaw =
      joints.headYaw + (freezeIdle ? 0 : Math.sin(t * idleFreq + blinkOffset) * 0.024 + conv.headYaw);
    const targetPitch =
      joints.headPitch +
      talkNod +
      listenNod +
      (expression === "crying" ? 0.06 + Math.sin(t * 3.4) * 0.018 : expression === "sad" ? 0.045 : 0) +
      (isWalking ? -0.04 + Math.cos(walkPhase * 2.0 - 0.5) * 0.04 : breathPrimary * 0.014);
    const targetRoll =
      joints.headRoll +
      conv.headRoll +
      (isHugging ? -0.06 : 0.025) +
      (isWalking ? -walkSin * 0.04 : freezeIdle ? 0 : Math.cos(t * (idleFreq + 0.12) + blinkOffset) * 0.018 + waveOsc * 0.04);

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

    const hairBounce = isDet ? 0.002 : stepSpring(sp.hairBounce, -sp.torsoY.velocity * 0.02, 160, 14, dt);
    if (hairSwayRef.current) {
      hairSwayRef.current.position.y = THREE.MathUtils.clamp(hairBounce, -0.002, 0.012);
    }

    // 6. Natural Forward-Bending Arms + Authentic Wrapping Hug Embrace + Emotionally Grounded Poses
    const shoulderBreath = breathPrimary * (isGrief ? 0.015 : 0.024);
    const griefDroop = isGrief && !isHoldingLetter && !isHugging ? -0.04 : 0;
    const poseLArmPitch = isHugging
      ? 0.78
      : isHoldingLetter
        ? 0.56
        : isWalking
          ? -walkSin * 0.3
          : joints.leftShoulderPitch;
    const poseRArmPitch = isHugging
      ? 0.78
      : isHoldingLetter
        ? 0.56
        : isWalking
          ? walkSin * 0.3
          : joints.rightShoulderPitch;
    const poseLElbow = isHugging
      ? 0.68
      : isHoldingLetter
        ? 1.08
        : isWalking
          ? 0.16 + Math.max(0, -walkArmLagSin) * 0.34
          : joints.leftElbowFlex;
    const poseRElbow = isHugging
      ? 0.68
      : isHoldingLetter
        ? 1.08
        : isWalking
          ? 0.16 + Math.max(0, walkArmLagSin) * 0.34
          : joints.rightElbowFlex;
    const poseLInward = isHugging ? 0.44 : isHoldingLetter ? 0.22 : joints.leftElbowInward;
    const poseRInward = isHugging ? 0.44 : isHoldingLetter ? 0.22 : joints.rightElbowInward;
    // Smooth organic emotional quiver (zero high-frequency Nyquist flicker!)
    const tremble = isHoldingLetter && expression === "crying" ? Math.sin(t * 4.2) * 0.004 : 0;
    const isPetting = control.pose === "petting";
    // Hierarchical 4-phase organic petting arc with smooth anticipation/reach-in & gentle lift follow-through!
    const petShoulderW = isPetting ? THREE.MathUtils.smoothstep(gBlend, 0.0, 0.78) : 0;
    const petElbowW = isPetting ? THREE.MathUtils.smoothstep(gBlend, 0.12, 0.92) : 0;
    const petStrokeW = isPetting ? THREE.MathUtils.smoothstep(gBlend, 0.32, 1.0) : 0;
    const petAnticipation = isPetting ? -0.055 * Math.sin(gBlend * Math.PI) : 0;
    const petPhase = isPetting && !freezeIdle ? (t * 2.15) : 0;
    const petGlide = isPetting && !freezeIdle ? Math.sin(petPhase) * petStrokeW : 0;
    const petLift = isPetting && !freezeIdle ? Math.max(0, Math.cos(petPhase)) * petStrokeW : 0;

    // Suppress arm talking layer during physical-contact poses (hugging/holding/petting) so hands stay grounded!
    const armConvMult = isHugging || isHoldingLetter ? 0 : isPetting ? 0.25 : 1.0;
    const lPitchTarget = poseLArmPitch + conv.lShoulderPitch * armConvMult + tremble;
    const lAbductTarget =
      (isHugging ? 0.24 : joints.leftShoulderAbduct) + shoulderBreath + griefDroop + conv.lShoulderAbduct * armConvMult;
    const lFlexTarget = Math.max(0, poseLElbow + conv.lElbowFlex * armConvMult);
    const lInwardTarget = poseLInward + conv.lElbowInward * armConvMult;
    const rPitchTarget = isPetting
      ? THREE.MathUtils.lerp(joints.rightShoulderPitch, 1.18, petShoulderW) + petAnticipation + petGlide * 0.16 - petLift * 0.06 + tremble
      : poseRArmPitch + conv.rShoulderPitch * armConvMult + tremble;
    const rAbductTarget =
      (isHugging
        ? 0.26
        : isPetting
          ? THREE.MathUtils.lerp(joints.rightShoulderAbduct, 0.14, petShoulderW) + petGlide * 0.04
          : joints.rightShoulderAbduct) +
      shoulderBreath +
      griefDroop +
      waveOsc * 0.05 +
      (isPetting ? 0 : conv.rShoulderAbduct * armConvMult);
    const rFlexTarget = isPetting
      ? Math.max(0.08, THREE.MathUtils.lerp(joints.rightElbowFlex, 0.24, petElbowW) - petGlide * 0.14 + petLift * 0.1)
      : Math.max(0, poseRElbow + conv.rElbowFlex * armConvMult);
    const rInwardTarget = isPetting
      ? THREE.MathUtils.lerp(joints.rightElbowInward, 0.32, petElbowW) + petGlide * 0.1
      : poseRInward + waveOsc * 0.34 + conv.rElbowInward * armConvMult;

    const lPitch = isDet ? lPitchTarget : stepSpring(sp.lShoulderPitch, lPitchTarget, 115, 13, dt);
    const lAbduct = isDet ? lAbductTarget : stepSpring(sp.lShoulderAbduct, lAbductTarget, 110, 13, dt);
    const lFlex = isDet ? lFlexTarget : stepSpring(sp.lElbowFlex, lFlexTarget, 125, 13, dt);
    const lInward = isDet ? lInwardTarget : stepSpring(sp.lElbowInward, lInwardTarget, 100, 13, dt);

    const rPitch = isDet ? rPitchTarget : stepSpring(sp.rShoulderPitch, rPitchTarget, 115, 13, dt);
    const rAbduct = isDet ? rAbductTarget : stepSpring(sp.rShoulderAbduct, rAbductTarget, 110, 13, dt);
    const rFlex = isDet ? rFlexTarget : stepSpring(sp.rElbowFlex, rFlexTarget, 125, 13, dt);
    const rInward = isDet ? rInwardTarget : stepSpring(sp.rElbowInward, rInwardTarget, 125, 12, dt);

    if (leftShoulderPivotRef.current) leftShoulderPivotRef.current.rotation.set(-lPitch, 0, -lAbduct);
    if (leftElbowPivotRef.current) leftElbowPivotRef.current.rotation.set(-lFlex, 0, lInward);
    if (leftWristPivotRef.current) {
      leftWristPivotRef.current.rotation.set(
        isHoldingLetter ? -0.18 : conv.lWristPitch * armConvMult,
        isHoldingLetter ? 0.48 : 0.22 + conv.lWristRoll * armConvMult,
        isHoldingLetter ? 0.24 : 0.05
      );
    }

    if (rightShoulderPivotRef.current) rightShoulderPivotRef.current.rotation.set(-rPitch, 0, rAbduct);
    if (rightElbowPivotRef.current) rightElbowPivotRef.current.rotation.set(-rFlex, 0, -rInward);
    if (rightWristPivotRef.current) {
      rightWristPivotRef.current.rotation.set(
        isPetting
          ? 0.28 + petGlide * 0.18
          : pose === "waving"
            ? 0.12
            : isHoldingLetter
              ? -0.18
              : conv.rWristPitch * armConvMult,
        isPetting
          ? -0.35
          : pose === "waving"
            ? 0.2
            : isHoldingLetter
              ? -0.48
              : -0.22 + conv.rWristRoll * armConvMult,
        isPetting ? -0.12 + petLift * 0.1 : pose === "waving" ? -waveWristLag * 0.36 : isHoldingLetter ? -0.24 : 0
      );
    }

    if (heldPropGroupRef.current) {
      heldPropGroupRef.current.position.y = 0.275 + tremble * 0.32;
      heldPropGroupRef.current.rotation.z = tremble * 0.45;
    }

    // 7. Legs: Kneeling, SittingSick, Walk Cycle, or Standing with TRUE Ankle Pivot!
    if (leftHipPivotRef.current && leftKneePivotRef.current && leftAnklePivotRef.current) {
      if (isKneeling) {
        leftHipPivotRef.current.position.y = 0.42;
        leftHipPivotRef.current.rotation.x = -0.32;
        leftKneePivotRef.current.rotation.x = 1.92;
        leftAnklePivotRef.current.rotation.x = -0.3;
      } else if (isSittingSick) {
        leftHipPivotRef.current.position.y = 0.46;
        leftHipPivotRef.current.rotation.x = -1.35;
        leftKneePivotRef.current.rotation.x = 0.15;
        leftAnklePivotRef.current.rotation.x = 0.2;
      } else if (isWalking) {
        const lHip = -walkSin * 0.27;
        const lKnee = Math.max(0, walkCos) * 0.42 + 0.05;
        const lAnkle = (-lHip - lKnee) * 0.85 + walkSin * 0.14;
        leftHipPivotRef.current.position.y = 0.74 + walkBob * 0.7;
        leftHipPivotRef.current.rotation.x = THREE.MathUtils.lerp(leftHipPivotRef.current.rotation.x, lHip, snapLerp);
        leftKneePivotRef.current.rotation.x = THREE.MathUtils.lerp(leftKneePivotRef.current.rotation.x, lKnee, snapLerp);
        leftAnklePivotRef.current.rotation.x = THREE.MathUtils.lerp(leftAnklePivotRef.current.rotation.x, lAnkle, snapLerp);
      } else {
        const s = joints.legStride * 0.55;
        leftHipPivotRef.current.position.y = THREE.MathUtils.lerp(leftHipPivotRef.current.position.y, 0.74, snapLerp);
        leftHipPivotRef.current.rotation.x = THREE.MathUtils.lerp(leftHipPivotRef.current.rotation.x, -s * 0.35, snapLerp);
        leftKneePivotRef.current.rotation.x = THREE.MathUtils.lerp(leftKneePivotRef.current.rotation.x, Math.max(0, s * 0.38), snapLerp);
        leftAnklePivotRef.current.rotation.x = THREE.MathUtils.lerp(
          leftAnklePivotRef.current.rotation.x,
          -(leftHipPivotRef.current.rotation.x + leftKneePivotRef.current.rotation.x),
          snapLerp
        );
      }
    }
    if (rightHipPivotRef.current && rightKneePivotRef.current && rightAnklePivotRef.current) {
      if (isKneeling) {
        rightHipPivotRef.current.position.y = 0.42;
        rightHipPivotRef.current.rotation.x = -0.32;
        rightKneePivotRef.current.rotation.x = 1.92;
        rightAnklePivotRef.current.rotation.x = -0.3;
      } else if (isSittingSick) {
        rightHipPivotRef.current.position.y = 0.46;
        rightHipPivotRef.current.rotation.x = -1.35;
        rightKneePivotRef.current.rotation.x = 0.15;
        rightAnklePivotRef.current.rotation.x = 0.2;
      } else if (isWalking) {
        const rHip = walkSin * 0.27;
        const rKnee = Math.max(0, -walkCos) * 0.42 + 0.05;
        const rAnkle = (-rHip - rKnee) * 0.85 - walkSin * 0.14;
        rightHipPivotRef.current.position.y = 0.74 + walkBob * 0.7;
        rightHipPivotRef.current.rotation.x = THREE.MathUtils.lerp(rightHipPivotRef.current.rotation.x, rHip, snapLerp);
        rightKneePivotRef.current.rotation.x = THREE.MathUtils.lerp(rightKneePivotRef.current.rotation.x, rKnee, snapLerp);
        rightAnklePivotRef.current.rotation.x = THREE.MathUtils.lerp(rightAnklePivotRef.current.rotation.x, rAnkle, snapLerp);
      } else {
        const s = joints.legStride * 0.55;
        rightHipPivotRef.current.position.y = THREE.MathUtils.lerp(rightHipPivotRef.current.position.y, 0.74, snapLerp);
        rightHipPivotRef.current.rotation.x = THREE.MathUtils.lerp(rightHipPivotRef.current.rotation.x, s * 0.35, snapLerp);
        rightKneePivotRef.current.rotation.x = THREE.MathUtils.lerp(rightKneePivotRef.current.rotation.x, Math.max(0, -s * 0.38), snapLerp);
        rightAnklePivotRef.current.rotation.x = THREE.MathUtils.lerp(
          rightAnklePivotRef.current.rotation.x,
          -(rightHipPivotRef.current.rotation.x + rightKneePivotRef.current.rotation.x),
          snapLerp
        );
      }
    }

    // 8. Eyes (with Feminine Eyelashes, Wide Readable Gaze Travel, & Clean Happy-Closed Arc!)
    const targetPupilX =
      THREE.MathUtils.clamp(eyeGazeX, -1, 1) * 0.46 + saccadeOffsetRef.current.x;
    const targetPupilY =
      THREE.MathUtils.clamp(eyeGazeY, -1, 1) * 0.4 + saccadeOffsetRef.current.y;
    const useHappyClosed = isHugging && expression === "loving";

    let targetLeftUpper = 0.0;
    let targetRightUpper = 0.0;
    let targetLeftLower = 0.0;
    let targetRightLower = 0.0;
    let targetLeftTilt = 0.0;
    let targetRightTilt = 0.0;
    let targetLidCurve = 0.0;

    if (expression === "suspicious" || expression === "envious") {
      targetLeftUpper = expression === "envious" ? 0.34 : 0.46;
      targetRightUpper = expression === "envious" ? 0.34 : 0.0;
      targetLeftLower = 0.2;
      targetRightLower = expression === "envious" ? 0.2 : 0.0;
      targetLeftTilt = expression === "envious" ? -0.14 : -0.05;
      targetRightTilt = expression === "envious" ? 0.14 : 0.0;
      targetLidCurve = 0.02;
    } else if (expression === "annoyed") {
      targetLeftUpper = 0.42;
      targetRightUpper = 0.42;
      targetLeftLower = 0.14;
      targetRightLower = 0.14;
      targetLeftTilt = -0.26;
      targetRightTilt = 0.26;
    } else if (expression === "happy" || expression === "loving") {
      // Warm peaceful closed eyes when resting tenderly in an embrace!
      if (isHugging && expression === "loving") {
        targetLeftUpper = 0.88;
        targetRightUpper = 0.88;
        targetLeftLower = 0.48;
        targetRightLower = 0.48;
        targetLidCurve = -0.28;
      } else {
        targetLeftLower = expression === "loving" ? 0.32 : 0.24;
        targetRightLower = expression === "loving" ? 0.32 : 0.24;
        targetLidCurve = -0.22;
      }
    } else if (expression === "sad" || expression === "crying") {
      targetLeftUpper = expression === "crying" ? 0.32 : 0.22;
      targetRightUpper = expression === "crying" ? 0.32 : 0.22;
      targetLeftLower = expression === "crying" ? 0.22 : 0.1;
      targetRightLower = expression === "crying" ? 0.22 : 0.1;
      targetLeftTilt = 0.26;
      targetRightTilt = -0.26;
      targetLidCurve = 0.1;
    }

    const es = eyeAnimState.current;
    es.pupilX = THREE.MathUtils.lerp(es.pupilX, targetPupilX, snapLerp);
    es.pupilY = THREE.MathUtils.lerp(es.pupilY, targetPupilY, snapLerp);
    es.pupilRadius = THREE.MathUtils.lerp(
      es.pupilRadius,
      expression === "surprised" ? 0.23 : expression === "crying" ? 0.32 : 0.29,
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

    leftEyeRef.current?.setState({
      pupilX: es.pupilX,
      pupilY: es.pupilY,
      pupilRadius: es.pupilRadius,
      upperLid: finalLeftUpper,
      lowerLid: finalLeftLower,
      lidTilt: THREE.MathUtils.lerp(es.leftLidTilt, 0.0, blinkAmount),
      lidCurve: blinkCurve,
      happyClosed: useHappyClosed,
    });
    rightEyeRef.current?.setState({
      pupilX: es.pupilX,
      pupilY: es.pupilY,
      pupilRadius: es.pupilRadius,
      upperLid: finalRightUpper,
      lowerLid: finalRightLower,
      lidTilt: THREE.MathUtils.lerp(es.rightLidTilt, 0.0, blinkAmount),
      lidCurve: blinkCurve,
      happyClosed: useHappyClosed,
    });

    const targetEyeScaleX = expression === "surprised" ? 1.06 : 1.0;
    const targetEyeScaleY =
      (expression === "surprised" ? 1.06 : 1.0) * (1.0 - blinkAmount * 0.09);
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

    const targetBlush =
      expression === "happy" ? 0.72 : expression === "surprised" ? 0.58 : 0.42;
    const blushLerp = isDet ? 1.0 : 0.15;
    if (leftBlushMatRef.current) {
      leftBlushMatRef.current.opacity = THREE.MathUtils.lerp(
        leftBlushMatRef.current.opacity,
        targetBlush,
        blushLerp
      );
    }
    if (rightBlushMatRef.current) {
      rightBlushMatRef.current.opacity = THREE.MathUtils.lerp(
        rightBlushMatRef.current.opacity,
        targetBlush,
        blushLerp
      );
    }

    let lBrowY = 0.098;
    let rBrowY = 0.098;
    let lBrowRot = 0.06;
    let rBrowRot = -0.06;
    if (expression === "surprised") {
      lBrowY = 0.126;
      rBrowY = 0.126;
      lBrowRot = 0.22;
      rBrowRot = -0.22;
    } else if (expression === "talking") {
      const lift = talkEnergy * 0.02;
      lBrowY = 0.104 + lift;
      rBrowY = 0.104 + lift;
      lBrowRot = 0.1;
      rBrowRot = -0.1;
    } else if (expression === "happy" || expression === "loving") {
      lBrowY = 0.114;
      rBrowY = 0.114;
      lBrowRot = 0.16;
      rBrowRot = -0.16;
    } else if (expression === "sad" || expression === "crying") {
      lBrowY = 0.112;
      rBrowY = 0.112;
      lBrowRot = 0.34;
      rBrowRot = -0.34;
    } else if (expression === "envious") {
      lBrowY = 0.092;
      rBrowY = 0.092;
      lBrowRot = -0.22;
      rBrowRot = 0.22;
    } else if (expression === "annoyed") {
      lBrowY = 0.088;
      rBrowY = 0.088;
      lBrowRot = -0.32;
      rBrowRot = 0.32;
    } else if (expression === "suspicious") {
      lBrowY = 0.088;
      rBrowY = 0.12;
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

    if (surprisedMarkRef.current) {
      // Suppress playful comic "!!" pop marks during dramatic letter/envelope reveals or serious scenes!
      const showComicPop = expression === "surprised" && !isHoldingLetter && !suppressComicPop;
      surprisedMarkRef.current.visible = showComicPop;
      if (showComicPop) {
        const pop = freezeIdle ? 0.85 : 0.85 + Math.sin(t * 9) * 0.045;
        surprisedMarkRef.current.scale.setScalar(pop);
      }
    }

    // Animated glossy teardrops when crying!
    if (tearsGroupRef.current) {
      const showTears = expression === "crying";
      tearsGroupRef.current.visible = showTears;
      if (showTears) {
        const dropPhaseL = (t * 1.35) % 1.0;
        const dropPhaseR = (t * 1.35 + 0.48) % 1.0;
        if (leftTearDropRef.current) {
          leftTearDropRef.current.position.y = -0.046 - dropPhaseL * 0.09;
          leftTearDropRef.current.scale.setScalar(0.75 + Math.sin(dropPhaseL * Math.PI) * 0.45);
        }
        if (rightTearDropRef.current) {
          rightTearDropRef.current.position.y = -0.046 - dropPhaseR * 0.09;
          rightTearDropRef.current.scale.setScalar(0.75 + Math.sin(dropPhaseR * Math.PI) * 0.45);
        }
      }
    }
  });

  return (
    <group
      ref={rootRef}
      name="GirlCharacter25D"
      position={position}
      rotation={rotation}
      scale={palette.bodyScale}
    >
      {/* ================= LEGS, WHITE KNEE-HIGH SOCKS & CHUNKY HIGH-TOP PASTEL SNEAKERS ================= */}
      {/* Left Leg */}
      <group ref={leftHipPivotRef} position={[-0.076, 0.74, 0]}>
        <mesh position={[0, -0.145, 0]} castShadow>
          <cylinderGeometry args={[0.017, 0.0165, 0.29, 14]} />
          <meshStandardMaterial color={INK_BLACK} roughness={0.72} />
        </mesh>
        <group ref={leftKneePivotRef} position={[0, -0.29, 0]}>
          {/* White Knee-High Sock extending deeply inside the high-top sneaker collar (ZERO GAP!) */}
          <mesh position={[0, -0.175, 0]} castShadow>
            <cylinderGeometry args={[0.022, 0.02, 0.35, 16]} />
            <meshStandardMaterial
              color={SNEAKER_WHITE}
              roughness={0.78}
              emissive="#ffffff"
              emissiveIntensity={0.18}
            />
          </mesh>
          <mesh position={[0, -0.175, 0]} scale={[1.34, 1.02, 1.34]}>
            <cylinderGeometry args={[0.022, 0.02, 0.35, 16]} />
            <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
          </mesh>
          {/* Cute Pastel Sock Top Stripe */}
          <mesh position={[0, -0.025, 0]}>
            <cylinderGeometry args={[0.0255, 0.0255, 0.022, 16]} />
            <meshStandardMaterial color={palette.trim} roughness={0.8} />
          </mesh>
          {/* TRUE ANKLE PIVOT at y = -0.30 (world y = +0.15, right INSIDE the boot ankle collar!) */}
          <group ref={leftAnklePivotRef} position={[0, -0.3, 0]}>
            <group position={[0, -0.15, 0]}>
              <CuteHighTopSneaker side="left" upperColor={palette.sneakerPink} />
            </group>
          </group>
        </group>
      </group>

      {/* Right Leg */}
      <group ref={rightHipPivotRef} position={[0.076, 0.74, 0]}>
        <mesh position={[0, -0.145, 0]} castShadow>
          <cylinderGeometry args={[0.017, 0.0165, 0.29, 14]} />
          <meshStandardMaterial color={INK_BLACK} roughness={0.72} />
        </mesh>
        <group ref={rightKneePivotRef} position={[0, -0.29, 0]}>
          <mesh position={[0, -0.175, 0]} castShadow>
            <cylinderGeometry args={[0.022, 0.02, 0.35, 16]} />
            <meshStandardMaterial
              color={SNEAKER_WHITE}
              roughness={0.78}
              emissive="#ffffff"
              emissiveIntensity={0.18}
            />
          </mesh>
          <mesh position={[0, -0.175, 0]} scale={[1.34, 1.02, 1.34]}>
            <cylinderGeometry args={[0.022, 0.02, 0.35, 16]} />
            <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
          </mesh>
          <mesh position={[0, -0.025, 0]}>
            <cylinderGeometry args={[0.0255, 0.0255, 0.022, 16]} />
            <meshStandardMaterial color={palette.trim} roughness={0.8} />
          </mesh>
          {/* TRUE ANKLE PIVOT inside right boot collar so shoe NEVER detaches from leg! */}
          <group ref={rightAnklePivotRef} position={[0, -0.3, 0]}>
            <group position={[0, -0.15, 0]}>
              <CuteHighTopSneaker side="right" upperColor={palette.sneakerPink} />
            </group>
          </group>
        </group>
      </group>

      {/* ================= SCULPTED 14-PLEAT FLOWING FABRIC SKIRT (NOT A RIGID CONE!) ================= */}
      <group ref={skirtPivotRef} name="SkirtPivot" position={[0, 0.74, 0]}>
        <group position={[0, -palette.skirtLength * 0.5, 0]}>
          <mesh geometry={pleatedSkirtGeo} scale={[1.05, 1.0, 0.88]} castShadow receiveShadow>
            <meshStandardMaterial
              color={palette.skirt}
              roughness={0.86}
              bumpMap={skirtFabricMaps.bumpMap}
              bumpScale={0.0065}
              roughnessMap={skirtFabricMaps.roughnessMap}
            />
          </mesh>
          <mesh geometry={pleatedSkirtGeo} scale={[1.1, 1.03, 0.93]}>
            <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
          </mesh>
          <mesh
            geometry={pleatedSkirtTrimGeo}
            position={[0, -palette.skirtLength * 0.39, 0]}
            scale={[1.075, 1.0, 0.905]}
          >
            <meshStandardMaterial color={palette.trim} roughness={0.78} />
          </mesh>
        </group>
      </group>

      {/* ================= TORSO PIVOT (CUTE PASTEL CARDIGAN) ================= */}
      <group ref={torsoPivotRef} name="TorsoPivot" position={[0, 0.72, 0]}>
        <CuteGirlTorso palette={palette} />

        {/* Optional Held Story Prop (Letter, Envelope, Mansion Key, Bouquet, Soup) */}
        {heldProp !== "none" && (
          <group ref={heldPropGroupRef} position={[0, 0.275, 0.262]}>
            {heldProp === "letter" && (
              <group rotation={[-0.2, 0, 0.03]}>
                <mesh castShadow>
                  <boxGeometry args={[0.21, 0.155, 0.01]} />
                  <meshStandardMaterial color="#fbf3e1" roughness={0.85} emissive="#fff2d6" emissiveIntensity={0.22} />
                </mesh>
                <mesh scale={[1.055, 1.075, 1.35]}>
                  <boxGeometry args={[0.21, 0.155, 0.01]} />
                  <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
                </mesh>
                {[-0.044, -0.016, 0.012, 0.04].map((ly, idx) => (
                  <mesh key={idx} position={[0, ly, 0.0075]}>
                    <boxGeometry args={[idx === 3 ? 0.1 : 0.148, 0.006, 0.002]} />
                    <meshBasicMaterial color="#6e5a46" />
                  </mesh>
                ))}
              </group>
            )}
            {heldProp === "envelope" && (
              <group rotation={[-0.16, 0, -0.03]}>
                <mesh castShadow>
                  <boxGeometry args={[0.205, 0.132, 0.014]} />
                  <meshStandardMaterial color="#f5ebd4" roughness={0.82} />
                </mesh>
                <mesh scale={[1.055, 1.075, 1.32]}>
                  <boxGeometry args={[0.205, 0.132, 0.014]} />
                  <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
                </mesh>
                {/* Clean Diagonal Envelope Flap Creases (proud by 3mm, zero Z-fighting) */}
                <mesh position={[-0.049, 0.032, 0.0095]} rotation={[0, 0, -0.56]}>
                  <boxGeometry args={[0.112, 0.0045, 0.002]} />
                  <meshStandardMaterial color="#baa584" roughness={0.85} />
                </mesh>
                <mesh position={[0.049, 0.032, 0.0095]} rotation={[0, 0, 0.56]}>
                  <boxGeometry args={[0.112, 0.0045, 0.002]} />
                  <meshStandardMaterial color="#baa584" roughness={0.85} />
                </mesh>
                {/* Sculpted 3D Beveled Crimson Wax Seal */}
                <mesh position={[0, 0.0, 0.011]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                  <cylinderGeometry args={[0.022, 0.024, 0.007, 18]} />
                  <meshStandardMaterial color="#b83444" roughness={0.4} metalness={0.08} />
                </mesh>
                <mesh position={[0, 0.0, 0.0145]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.015, 0.015, 0.002, 16]} />
                  <meshStandardMaterial color="#962332" roughness={0.48} />
                </mesh>
              </group>
            )}
            {heldProp === "mansionKey" && (
              <group position={[0.16, 0.06, 0.04]} rotation={[0.2, 0.3, -0.4]}>
                <mesh castShadow>
                  <torusGeometry args={[0.036, 0.009, 10, 20]} />
                  <meshStandardMaterial color="#ffd45a" metalness={0.85} roughness={0.2} emissive="#ffbf38" emissiveIntensity={0.35} />
                </mesh>
                <mesh position={[0, -0.075, 0]} castShadow>
                  <cylinderGeometry args={[0.008, 0.008, 0.1, 10]} />
                  <meshStandardMaterial color="#ffd45a" metalness={0.85} roughness={0.2} />
                </mesh>
                <mesh position={[0.018, -0.105, 0]}>
                  <boxGeometry args={[0.032, 0.018, 0.01]} />
                  <meshStandardMaterial color="#ffd45a" metalness={0.85} roughness={0.2} />
                </mesh>
              </group>
            )}
            {heldProp === "bouquet" && (
              <RealisticRoseBouquet position={[0, 0.02, 0.04]} rotation={[0.24, -0.1, 0]} scale={0.92} />
            )}
          </group>
        )}

        <CuteCardiganArm
          side="left"
          shoulderRef={leftShoulderPivotRef}
          elbowRef={leftElbowPivotRef}
          wristRef={leftWristPivotRef}
          sleeveColor={palette.cardigan}
          cuffColor={palette.collar}
        />
        <CuteCardiganArm
          side="right"
          shoulderRef={rightShoulderPivotRef}
          elbowRef={rightElbowPivotRef}
          wristRef={rightWristPivotRef}
          sleeveColor={palette.cardigan}
          cuffColor={palette.collar}
        />

        {/* ================= NECK PIVOT -> HEAD PIVOT (PROPORTIONATE SHORT DOODLE NECK!) ================= */}
        <group ref={neckPivotRef} name="NeckPivot" position={[0, 0.492, 0.005]}>
          <mesh position={[0, 0.032, 0]} castShadow>
            <cylinderGeometry args={[0.022, 0.024, 0.082, 16]} />
            <meshStandardMaterial
              color={SKIN_WHITE}
              roughness={0.82}
              emissive="#f5eee6"
              emissiveIntensity={0.14}
            />
          </mesh>
          <mesh position={[0, 0.032, 0]} scale={[1.38, 1.0, 1.38]}>
            <cylinderGeometry args={[0.022, 0.024, 0.082, 16]} />
            <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
          </mesh>

          {/* ================= HEAD PIVOT (SEATED NATURALLY ON SHORT NECK!) ================= */}
          <group ref={headPivotRef} name="HeadPivot" position={[0, 0.262, 0.01]}>
            <mesh scale={[1.01, 0.96, 0.8]} castShadow receiveShadow>
              <sphereGeometry args={[0.234, 36, 30]} />
              <meshStandardMaterial
                color={SKIN_WHITE}
                roughness={0.84}
                emissive="#f5efe8"
                emissiveIntensity={0.22}
              />
            </mesh>
            <mesh scale={[1.068, 1.018, 0.858]}>
              <sphereGeometry args={[0.234, 36, 30]} />
              <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
            </mesh>

            {/* Continuous 360° Silky Hair + Variant Accessories */}
            <CuteLongWavyHair swayRef={hairSwayRef} palette={palette} />

            {/* Optional Chic Golden Hoop Earrings (Sahabat!) */}
            {palette.hasEarrings && (
              <>
                <mesh position={[-0.228, -0.052, 0.02]} rotation={[0, Math.PI / 2, 0]}>
                  <torusGeometry args={[0.028, 0.0055, 8, 20]} />
                  <meshStandardMaterial color="#f5cb5c" metalness={0.85} roughness={0.22} />
                </mesh>
                <mesh position={[0.228, -0.052, 0.02]} rotation={[0, Math.PI / 2, 0]}>
                  <torusGeometry args={[0.028, 0.0055, 8, 20]} />
                  <meshStandardMaterial color="#f5cb5c" metalness={0.85} roughness={0.22} />
                </mesh>
              </>
            )}

            {/* ================= CUTE FEMININE FACE ================= */}
            <group name="GirlFaceGroup">
              <group position={[-0.077, 0.012, 0.19]} rotation={[0, -0.2, 0]}>
                <group ref={leftEyeScaleRef}>
                  <CartoonEye2D
                    ref={leftEyeRef}
                    position={[0, 0, 0]}
                    size={0.144}
                    curvature={0.011}
                    eyelashes={true}
                    side="left"
                  />
                </group>
              </group>
              <group position={[0.077, 0.012, 0.19]} rotation={[0, 0.2, 0]}>
                <group ref={rightEyeScaleRef}>
                  <CartoonEye2D
                    ref={rightEyeRef}
                    position={[0, 0, 0]}
                    size={0.144}
                    curvature={0.011}
                    eyelashes={true}
                    side="right"
                  />
                </group>
              </group>

              {/* Soft Rosy Pastel Cheek Blushes */}
              <mesh
                position={[-0.108, -0.064, 0.165]}
                rotation={[0.26, -0.44, 0.08]}
                scale={[1.45, 0.78, 1]}
              >
                <circleGeometry args={[0.025, 20]} />
                <meshBasicMaterial
                  ref={leftBlushMatRef}
                  color="#f596ac"
                  transparent
                  opacity={0.44}
                  depthWrite={false}
                />
              </mesh>
              <mesh
                position={[0.108, -0.064, 0.165]}
                rotation={[0.26, 0.44, -0.08]}
                scale={[1.45, 0.78, 1]}
              >
                <circleGeometry args={[0.025, 20]} />
                <meshBasicMaterial
                  ref={rightBlushMatRef}
                  color="#f596ac"
                  transparent
                  opacity={0.44}
                  depthWrite={false}
                />
              </mesh>

              {/* Slim Arched Feminine Eyebrows */}
              <group
                ref={leftBrowPivotRef}
                position={[-0.074, 0.094, 0.171]}
                rotation={[-0.36, -0.22, 0]}
              >
                <mesh geometry={browGeo}>
                  <meshBasicMaterial color={INK_BLACK} />
                </mesh>
              </group>
              <group
                ref={rightBrowPivotRef}
                position={[0.074, 0.094, 0.171]}
                rotation={[-0.36, 0.22, 0]}
              >
                <mesh geometry={browGeo}>
                  <meshBasicMaterial color={INK_BLACK} />
                </mesh>
              </group>

              {/* Multi-Shape Dynamic Lip-Sync Mouth */}
              <GirlDynamicMouth visemeRef={activeVisemeRef} />

              {/* Optional Thin Reading Glasses (Ibu variant) */}
              {palette.hasGlasses && (
                <group position={[0, 0.012, 0.205]}>
                  <mesh position={[-0.077, 0, 0]}>
                    <torusGeometry args={[0.068, 0.0055, 8, 24]} />
                    <meshStandardMaterial color="#8f6d46" metalness={0.65} roughness={0.3} />
                  </mesh>
                  <mesh position={[0.077, 0, 0]}>
                    <torusGeometry args={[0.068, 0.0055, 8, 24]} />
                    <meshStandardMaterial color="#8f6d46" metalness={0.65} roughness={0.3} />
                  </mesh>
                  <mesh position={[0, 0.01, 0]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.004, 0.004, 0.024, 8]} />
                    <meshStandardMaterial color="#8f6d46" metalness={0.65} roughness={0.3} />
                  </mesh>
                </group>
              )}

              {/* Animated Glossy 3D Teardrops when crying */}
              <group ref={tearsGroupRef} visible={false}>
                {/* Subtle watery lower eye wells */}
                <mesh position={[-0.077, -0.036, 0.194]} rotation={[0.1, -0.2, 0]} scale={[1.6, 0.5, 0.6]}>
                  <sphereGeometry args={[0.02, 12, 10]} />
                  <meshStandardMaterial color="#9cdbff" transparent opacity={0.82} roughness={0.12} emissive="#6ec8ff" emissiveIntensity={0.35} />
                </mesh>
                <mesh position={[0.077, -0.036, 0.194]} rotation={[0.1, 0.2, 0]} scale={[1.6, 0.5, 0.6]}>
                  <sphereGeometry args={[0.02, 12, 10]} />
                  <meshStandardMaterial color="#9cdbff" transparent opacity={0.82} roughness={0.12} emissive="#6ec8ff" emissiveIntensity={0.35} />
                </mesh>
                {/* Falling glossy teardrop beads */}
                <mesh ref={leftTearDropRef} position={[-0.088, -0.07, 0.188]} scale={[0.75, 1.3, 0.75]}>
                  <sphereGeometry args={[0.014, 12, 12]} />
                  <meshStandardMaterial color="#a8e2ff" transparent opacity={0.9} roughness={0.1} emissive="#7ed2ff" emissiveIntensity={0.4} />
                </mesh>
                <mesh ref={rightTearDropRef} position={[0.088, -0.07, 0.188]} scale={[0.75, 1.3, 0.75]}>
                  <sphereGeometry args={[0.014, 12, 12]} />
                  <meshStandardMaterial color="#a8e2ff" transparent opacity={0.9} roughness={0.1} emissive="#7ed2ff" emissiveIntensity={0.4} />
                </mesh>
              </group>

              {/* Crisp Cute Pink Comic "!!" Pop Accents */}
              <group ref={surprisedMarkRef} position={[0.32, 0.25, 0.07]} visible={false}>
                <group rotation={[0, 0, -0.22]}>
                  <mesh position={[0, 0.045, 0]}>
                    <capsuleGeometry args={[0.012, 0.068, 6, 10]} />
                    <meshBasicMaterial color="#f590aa" />
                  </mesh>
                  <mesh position={[0, 0.045, -0.003]} scale={[1.38, 1.15, 1.38]}>
                    <capsuleGeometry args={[0.012, 0.068, 6, 10]} />
                    <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
                  </mesh>
                  <mesh position={[0, -0.02, 0]}>
                    <sphereGeometry args={[0.013, 12, 12]} />
                    <meshBasicMaterial color="#f590aa" />
                  </mesh>
                  <mesh position={[0, -0.02, -0.003]} scale={[1.35, 1.35, 1.35]}>
                    <sphereGeometry args={[0.013, 12, 12]} />
                    <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
                  </mesh>
                </group>
                <group position={[0.058, -0.018, 0]} rotation={[0, 0, -0.38]}>
                  <mesh position={[0, 0.04, 0]}>
                    <capsuleGeometry args={[0.01, 0.058, 6, 10]} />
                    <meshBasicMaterial color="#f590aa" />
                  </mesh>
                  <mesh position={[0, 0.04, -0.003]} scale={[1.38, 1.15, 1.38]}>
                    <capsuleGeometry args={[0.01, 0.058, 6, 10]} />
                    <meshBasicMaterial color={INK_BLACK} side={THREE.BackSide} />
                  </mesh>
                  <mesh position={[0, -0.018, 0]}>
                    <sphereGeometry args={[0.011, 12, 12]} />
                    <meshBasicMaterial color="#f590aa" />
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
