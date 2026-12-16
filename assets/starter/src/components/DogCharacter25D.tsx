import { MutableRefObject, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CartoonEye2D, CartoonEyeHandle } from "./CartoonEye2D";
import { LipSyncLiveSignal } from "./Character25D";
import { getSoftFurMicroMaps } from "../utils/proceduralTextures";

export type DogVariant = "golden" | "brown";
export type DogExpression = "neutral" | "happy" | "tired" | "hungry";

interface DogCharacter25DProps {
  variant?: DogVariant;
  expression?: DogExpression;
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
}

const DOG_PALETTES = {
  golden: {
    furMain: "#deb068",
    furLight: "#f7e6c4",
    ear: "#bf8842",
    collar: "#3d7ab8",
    tag: "#f2ca58",
    lid: "#deb068",
  },
  brown: {
    furMain: "#8d6346",
    furLight: "#d8bda4",
    ear: "#63412b",
    collar: "#b84b44",
    tag: "#e6c86a",
    lid: "#8d6346",
  },
};

const INK = "#090a0d";

function createDogTorsoGeo(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.13, 0.02),
    new THREE.Vector2(0.165, 0.08),
    new THREE.Vector2(0.16, 0.18),
    new THREE.Vector2(0.145, 0.28),
    new THREE.Vector2(0.115, 0.36),
    new THREE.Vector2(0.08, 0.4),
    new THREE.Vector2(0.001, 0.42),
  ];
  return new THREE.LatheGeometry(pts, 26);
}

function createFloppyEarGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.042, 0.02);
  s.quadraticCurveTo(-0.058, -0.06, -0.036, -0.145);
  s.quadraticCurveTo(0.0, -0.168, 0.036, -0.145);
  s.quadraticCurveTo(0.056, -0.06, 0.042, 0.02);
  s.quadraticCurveTo(0.0, 0.038, -0.042, 0.02);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 3,
    curveSegments: 16,
  });
  g.translate(0, 0, -0.011);
  return g;
}

function createDogTailGeo(): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.06, -0.11),
    new THREE.Vector3(0, 0.16, -0.18),
    new THREE.Vector3(0, 0.23, -0.15),
  ]);
  return new THREE.TubeGeometry(curve, 18, 0.028, 10, false);
}

function createDogSmileGeo(): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.038, 0.006, 0),
    new THREE.Vector3(0, -0.012, 0.005),
    new THREE.Vector3(0.038, 0.006, 0),
  ]);
  return new THREE.TubeGeometry(curve, 14, 0.0048, 8, false);
}

export function DogCharacter25D({
  variant = "golden",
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
  blinkOffset = 2.0,
}: DogCharacter25DProps) {
  const pal = DOG_PALETTES[variant];
  const furMaps = useMemo(() => getSoftFurMicroMaps(), []);
  const headRef = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Group>(null);
  const leftEarRef = useRef<THREE.Group>(null);
  const rightEarRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<CartoonEyeHandle>(null);
  const rightEyeRef = useRef<CartoonEyeHandle>(null);
  const mouthClosedRef = useRef<THREE.Mesh>(null);
  const mouthOpenRef = useRef<THREE.Group>(null);

  const geos = useMemo(
    () => ({
      torso: createDogTorsoGeo(),
      ear: createFloppyEarGeo(),
      tail: createDogTailGeo(),
      smile: createDogSmileGeo(),
    }),
    []
  );

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [geos]);

  useFrame(({ clock }) => {
    const t = deterministicTime !== undefined ? deterministicTime : clock.getElapsedTime();
    const isTired = expression === "tired";
    const wagSpeed = isTired ? 1.4 : 6.2;
    const wagAmp = isTired ? 0.12 : 0.42;

    if (tailRef.current) {
      tailRef.current.rotation.set(0.1, Math.sin(t * wagSpeed + blinkOffset) * wagAmp, 0);
    }
    if (headRef.current) {
      headRef.current.rotation.set(
        headPitch + (isTired ? 0.12 : 0) + Math.sin(t * 1.4 + blinkOffset) * 0.025,
        headYaw + Math.sin(t * 0.8 + blinkOffset) * 0.04,
        Math.cos(t * 1.1 + blinkOffset) * 0.04
      );
    }
    if (leftEarRef.current && rightEarRef.current) {
      const earBounce = Math.sin(t * 2.2 + blinkOffset) * 0.05;
      leftEarRef.current.rotation.set(0.05, 0, 0.22 + earBounce);
      rightEarRef.current.rotation.set(0.05, 0, -0.22 - earBounce);
    }

    const blinkCycle = (t + blinkOffset) % 4.1;
    const blinkAmt = blinkCycle > 3.94 ? Math.sin(((blinkCycle - 3.94) / 0.16) * Math.PI) : 0;
    const upperLid = isTired ? Math.max(blinkAmt, 0.48) : blinkAmt;
    const happyClosed = expression === "happy";

    const px = THREE.MathUtils.clamp(gazeX * 0.3, -0.32, 0.32);
    const py = THREE.MathUtils.clamp(gazeY * 0.26, -0.26, 0.26);

    leftEyeRef.current?.setState({
      pupilX: px,
      pupilY: py,
      pupilRadius: 0.33,
      upperLid,
      lowerLid: 0,
      lidTilt: isTired ? -0.1 : 0,
      lidCurve: 0.06,
      happyClosed,
    });
    rightEyeRef.current?.setState({
      pupilX: px,
      pupilY: py,
      pupilRadius: 0.33,
      upperLid,
      lowerLid: 0,
      lidTilt: isTired ? 0.1 : 0,
      lidCurve: 0.06,
      happyClosed,
    });

    const vol = lipSyncRef.current?.volume ?? 0;
    const vis = lipSyncRef.current?.activeViseme ?? "closed";
    const speaking = vol > 0.08 && vis !== "closed";
    if (mouthClosedRef.current && mouthOpenRef.current) {
      mouthClosedRef.current.visible = !speaking;
      mouthOpenRef.current.visible = speaking;
      if (speaking) {
        const shapeX = vis === "E" || vis === "I" ? 1.25 : vis === "U" || vis === "O" ? 0.78 : 1.05;
        const shapeY = vis === "A" ? 1.28 : vis === "O" ? 1.12 : vis === "U" ? 0.85 : 0.75;
        const amp = 0.65 + Math.min(1, vol) * 0.65;
        mouthOpenRef.current.scale.set(shapeX, shapeY * amp, 1);
      }
    }
  });

  return (
    <group position={position} rotation={rotation} scale={scale} name={`DogCharacter25D_${variant}`}>
      {/* Sculpted Seated Dog Body */}
      <mesh geometry={geos.torso} castShadow receiveShadow>
        <meshStandardMaterial
          color={pal.furMain}
          roughness={0.86}
          bumpMap={furMaps.bumpMap}
          bumpScale={0.008}
          roughnessMap={furMaps.roughnessMap}
        />
      </mesh>
      <mesh geometry={geos.torso} scale={[1.055, 1.03, 1.055]}>
        <meshBasicMaterial color={INK} side={THREE.BackSide} />
      </mesh>
      {/* Cream Belly Patch */}
      <mesh position={[0, 0.21, 0.11]} scale={[0.88, 1.15, 0.56]}>
        <sphereGeometry args={[0.105, 18, 14]} />
        <meshStandardMaterial color={pal.furLight} roughness={0.9} />
      </mesh>
      {/* Collar & Brass Tag */}
      <mesh position={[0, 0.37, 0.01]} rotation={[Math.PI * 0.5 + 0.08, 0, 0]} castShadow>
        <torusGeometry args={[0.098, 0.019, 12, 24]} />
        <meshStandardMaterial color={pal.collar} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.345, 0.122]} castShadow>
        <cylinderGeometry args={[0.022, 0.022, 0.008, 16]} />
        <meshStandardMaterial color={pal.tag} roughness={0.3} metalness={0.72} />
      </mesh>

      {/* Front Paws */}
      {[-0.082, 0.082].map((x, idx) => (
        <group key={idx} position={[x, 0.21, 0.105]}>
          <mesh position={[0, -0.095, 0]} castShadow>
            <capsuleGeometry args={[0.032, 0.135, 8, 12]} />
            <meshStandardMaterial color={pal.furMain} roughness={0.86} />
          </mesh>
          <mesh position={[0, -0.095, 0]} scale={[1.14, 1.05, 1.14]}>
            <capsuleGeometry args={[0.032, 0.135, 8, 10]} />
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </mesh>
          <mesh position={[0, -0.18, 0.02]} scale={[0.98, 0.62, 1.25]} castShadow>
            <sphereGeometry args={[0.042, 12, 10]} />
            <meshStandardMaterial color={pal.furLight} roughness={0.88} />
          </mesh>
        </group>
      ))}

      {/* Back Haunches */}
      {[-0.115, 0.115].map((x, idx) => (
        <mesh key={idx} position={[x, 0.085, -0.02]} scale={[0.85, 1.05, 1.2]} castShadow>
          <sphereGeometry args={[0.082, 14, 12]} />
          <meshStandardMaterial color={pal.furMain} roughness={0.86} />
        </mesh>
      ))}

      {/* Wagging Tail */}
      <group ref={tailRef} position={[0, 0.11, -0.13]}>
        <mesh geometry={geos.tail} castShadow>
          <meshStandardMaterial color={pal.furMain} roughness={0.85} />
        </mesh>
        <mesh geometry={geos.tail} scale={[1.12, 1.08, 1.06]}>
          <meshBasicMaterial color={INK} side={THREE.BackSide} />
        </mesh>
      </group>

      {/* Sculpted Friendly Dog Head */}
      <group ref={headRef} position={[0, 0.43, 0.03]}>
        <mesh position={[0, 0.08, 0]} scale={[1.05, 0.96, 1.0]} castShadow>
          <sphereGeometry args={[0.156, 26, 22]} />
          <meshStandardMaterial
            color={pal.furMain}
            roughness={0.85}
            bumpMap={furMaps.bumpMap}
            bumpScale={0.008}
            roughnessMap={furMaps.roughnessMap}
          />
        </mesh>
        <mesh position={[0, 0.08, 0]} scale={[1.105, 1.015, 1.055]}>
          <sphereGeometry args={[0.156, 22, 18]} />
          <meshBasicMaterial color={INK} side={THREE.BackSide} />
        </mesh>

        {/* Rounded Snout / Muzzle (lowered cleanly below eyes so snout NEVER clips lower eye rim!) */}
        <mesh position={[0, 0.026, 0.14]} scale={[1.14, 0.78, 0.92]} castShadow>
          <sphereGeometry args={[0.066, 20, 16]} />
          <meshStandardMaterial color={pal.furLight} roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.026, 0.14]} scale={[1.22, 0.86, 0.99]}>
          <sphereGeometry args={[0.066, 16, 12]} />
          <meshBasicMaterial color={INK} side={THREE.BackSide} />
        </mesh>

        {/* Shiny Dark Dog Nose */}
        <mesh position={[0, 0.056, 0.198]} scale={[1.35, 0.88, 0.85]}>
          <sphereGeometry args={[0.025, 16, 12]} />
          <meshStandardMaterial color="#191a20" roughness={0.25} metalness={0.12} />
        </mesh>

        {/* Floppy Ears */}
        <group ref={leftEarRef} position={[-0.148, 0.13, -0.005]} rotation={[0.05, 0, 0.22]}>
          <mesh geometry={geos.ear} castShadow>
            <meshStandardMaterial color={pal.ear} roughness={0.86} />
          </mesh>
          <mesh geometry={geos.ear} scale={[1.14, 1.08, 1.14]}>
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </mesh>
        </group>
        <group ref={rightEarRef} position={[0.148, 0.13, -0.005]} rotation={[0.05, 0, -0.22]}>
          <mesh geometry={geos.ear} castShadow>
            <meshStandardMaterial color={pal.ear} roughness={0.86} />
          </mesh>
          <mesh geometry={geos.ear} scale={[1.14, 1.08, 1.14]}>
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </mesh>
        </group>

        {/* Symmetrical Cartoon Eyes positioned cleanly proud of forehead surface (ZERO head-sphere clipping from ANY angle!) */}
        <CartoonEye2D
          ref={leftEyeRef}
          position={[-0.062, 0.12, 0.152]}
          rotation={[-0.08, -0.22, 0]}
          size={0.092}
          curvature={0.01}
          side="left"
          lidColor={pal.lid}
        />
        <CartoonEye2D
          ref={rightEyeRef}
          position={[0.062, 0.12, 0.152]}
          rotation={[-0.08, 0.22, 0]}
          size={0.092}
          curvature={0.01}
          side="right"
          lidColor={pal.lid}
        />

        {/* Strict Multi-Viseme Lip-Sync Mouth */}
        <group position={[0, 0.002, 0.196]}>
          <mesh ref={mouthClosedRef} geometry={geos.smile}>
            <meshBasicMaterial color={INK} />
          </mesh>
          <group ref={mouthOpenRef} visible={false} position={[0, -0.005, 0.005]}>
            <mesh scale={[1.2, 1.0, 0.42]}>
              <sphereGeometry args={[0.028, 14, 12]} />
              <meshBasicMaterial color="#2a0d12" />
            </mesh>
            <mesh position={[0, -0.01, 0.008]} scale={[0.8, 0.56, 0.35]}>
              <sphereGeometry args={[0.022, 12, 10]} />
              <meshBasicMaterial color="#eb7382" />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
