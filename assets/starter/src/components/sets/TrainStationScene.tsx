import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { createLightPlasterWallTextures, createWoodFloorTextures } from "../../utils/proceduralTextures";

interface TrainStationSceneProps {
  frame: number;
  storyTime: number;
}

function createStationSignTexture(title: string, sub: string, bg: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, 488, 168);
  ctx.fillStyle = fg;
  ctx.font = "bold 46px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(title, 256, 86);
  ctx.font = "600 28px 'Segoe UI', sans-serif";
  ctx.fillText(sub, 256, 142);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Full 3D PBR Morning City Train Station Platform:
 * - Concrete platform tiles, tactile yellow safety strip, wooden corner bench,
 *   steel canopy pillars & overhead beams, station clock & departure sign.
 * - Animated commuter train arrives smoothly before f1251 and slides doors open!
 */
export function TrainStationScene({ frame }: TrainStationSceneProps) {
  const plaster = useMemo(() => createLightPlasterWallTextures(), []);
  const wood = useMemo(() => createWoodFloorTextures(2, 1), []);
  const signTex = useMemo(
    () => createStationSignTexture("STASIUN KOTA", "JALUR 1  •  07:15", "#132238", "#ffd466"),
    []
  );

  useEffect(() => {
    return () => {
      plaster.map.dispose();
      plaster.roughnessMap.dispose();
      plaster.bumpMap.dispose();
      wood.map.dispose();
      wood.roughnessMap.dispose();
      wood.bumpMap.dispose();
      signTex.dispose();
    };
  }, [plaster, wood, signTex]);

  // Train arrival: slides from x = -28 into x = -1.2 between f1120 and f1260, doors open f1255..1300
  const arriveP = frame < 1120 ? 0 : Math.min(1, (frame - 1120) / 135);
  const easeArrive = 1 - Math.pow(1 - arriveP, 3);
  const trainX = -32 + easeArrive * 31.2;
  const doorOpen = frame < 1252 ? 0 : Math.min(1, (frame - 1252) / 28);

  return (
    <group>
      {/* Platform concrete slab */}
      <mesh position={[0, -0.04, 0.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[32, 8.2]} />
        <meshStandardMaterial
          map={plaster.map}
          roughnessMap={plaster.roughnessMap}
          bumpMap={plaster.bumpMap}
          bumpScale={0.015}
          color="#c8cdd4"
          roughness={0.86}
        />
      </mesh>

      {/* Yellow tactile safety line along track edge */}
      <mesh position={[0, 0.005, -2.55]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[32, 0.24]} />
        <meshStandardMaterial color="#e5b832" roughness={0.78} />
      </mesh>

      {/* Track bed & steel rails behind platform */}
      <mesh position={[0, -0.32, -5.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[48, 5.2]} />
        <meshStandardMaterial color="#3c4048" roughness={0.94} />
      </mesh>
      {[-3.9, -5.3].map((rz, idx) => (
        <mesh key={idx} position={[0, -0.25, rz]}>
          <boxGeometry args={[48, 0.08, 0.1]} />
          <meshStandardMaterial color="#7b8694" roughness={0.35} metalness={0.82} />
        </mesh>
      ))}

      {/* Back platform wall / pillars & canopy roof (z=4.2 behind camera track) */}
      {[-6.5, -2.2, 2.2, 6.5].map((px, idx) => (
        <mesh key={idx} position={[px, 2.0, 4.2]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 4.0, 0.24]} />
          <meshStandardMaterial color="#2f3b4a" roughness={0.45} metalness={0.65} />
        </mesh>
      ))}
      <mesh position={[0, 4.05, 1.2]} castShadow receiveShadow>
        <boxGeometry args={[20, 0.22, 6.8]} />
        <meshStandardMaterial color="#2b3442" roughness={0.65} metalness={0.4} />
      </mesh>

      {/* Hanging station sign */}
      <group position={[0.1, 3.25, 1.4]}>
        <mesh castShadow>
          <boxGeometry args={[2.1, 0.78, 0.12]} />
          <meshStandardMaterial color="#182232" roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.065]}>
          <planeGeometry args={[1.98, 0.7]} />
          <meshBasicMaterial map={signTex} />
        </mesh>
      </group>

      {/* Wooden corner bench behind Kakek (zero leg clipping!) */}
      <group position={[-1.55, 0, 1.48]} rotation={[0, 0.35, 0]}>
        <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.75, 0.08, 0.56]} />
          <meshStandardMaterial
            map={wood.map}
            roughnessMap={wood.roughnessMap}
            color="#9e6d47"
            roughness={0.68}
          />
        </mesh>
        <mesh position={[0, 0.78, -0.24]} rotation={[0.12, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.75, 0.42, 0.07]} />
          <meshStandardMaterial
            map={wood.map}
            roughnessMap={wood.roughnessMap}
            color="#8e603d"
            roughness={0.68}
          />
        </mesh>
        {[-0.72, 0.72].map((bx, i) => (
          <mesh key={i} position={[bx, 0.22, 0]} castShadow>
            <boxGeometry args={[0.1, 0.44, 0.48]} />
            <meshStandardMaterial color="#2a313c" roughness={0.4} metalness={0.7} />
          </mesh>
        ))}
      </group>

      {/* Animated Commuter Train */}
      <group position={[trainX, 1.32, -4.6]}>
        {/* Main carriage body */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[18.5, 2.75, 2.35]} />
          <meshStandardMaterial color="#e8edf2" roughness={0.35} metalness={0.25} />
        </mesh>
        {/* Accent stripe */}
        <mesh position={[0, -0.45, 1.18]}>
          <boxGeometry args={[18.5, 0.38, 0.03]} />
          <meshStandardMaterial color="#2b6cb0" roughness={0.35} />
        </mesh>
        {/* Windows */}
        {[-6.2, -3.6, 2.4, 5.0].map((wx, wi) => (
          <mesh key={wi} position={[wx, 0.32, 1.18]}>
            <planeGeometry args={[1.8, 0.95]} />
            <meshStandardMaterial color="#9cc5e8" emissive="#d2ecff" emissiveIntensity={0.35} roughness={0.12} metalness={0.5} />
          </mesh>
        ))}
        {/* Sliding double doors at center (x = -0.6..0.6) */}
        <mesh position={[-0.45 - doorOpen * 0.72, -0.1, 1.19]}>
          <boxGeometry args={[0.85, 2.1, 0.05]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.5} />
        </mesh>
        <mesh position={[0.45 + doorOpen * 0.72, -0.1, 1.19]}>
          <boxGeometry args={[0.85, 2.1, 0.05]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.5} />
        </mesh>
        {/* Glowing interior doorway */}
        <mesh position={[0, -0.1, 1.14]}>
          <planeGeometry args={[1.65, 2.05]} />
          <meshStandardMaterial color="#fff7e2" emissive="#ffe5b5" emissiveIntensity={0.85} />
        </mesh>
      </group>
    </group>
  );
}
