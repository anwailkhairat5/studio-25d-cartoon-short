import { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  createCobblestonePavingTextures,
  createWoodFloorTextures,
} from "../../utils/proceduralTextures";

function ParkTree({
  position,
  scale = 1,
  swayPhase = 0,
  t = 0,
}: {
  position: [number, number, number];
  scale?: number;
  swayPhase?: number;
  t?: number;
}) {
  const sway = Math.sin(t * 1.15 + swayPhase) * 0.028;
  return (
    <group position={position} scale={scale}>
      {/* Sculpted tapered tree trunk */}
      <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.12, 0.2, 2.3, 12]} />
        <meshStandardMaterial color="#6e4f38" roughness={0.92} />
      </mesh>
      {/* Gently swaying layered leafy canopy */}
      <group position={[0, 2.35, 0]} rotation={[sway * 0.5, 0, sway]}>
        <mesh position={[0, 0.25, 0]} castShadow>
          <sphereGeometry args={[0.92, 18, 14]} />
          <meshStandardMaterial color="#588c4e" roughness={0.88} />
        </mesh>
        <mesh position={[-0.62, 0.02, 0.28]} castShadow>
          <sphereGeometry args={[0.66, 16, 12]} />
          <meshStandardMaterial color="#6ca358" roughness={0.88} />
        </mesh>
        <mesh position={[0.65, 0.08, -0.18]} castShadow>
          <sphereGeometry args={[0.7, 16, 12]} />
          <meshStandardMaterial color="#4e7e46" roughness={0.88} />
        </mesh>
        <mesh position={[0.1, 0.78, 0.12]} castShadow>
          <sphereGeometry args={[0.62, 16, 12]} />
          <meshStandardMaterial color="#7bb262" roughness={0.86} />
        </mesh>
      </group>
    </group>
  );
}

function FlowerCluster({
  position,
  petalColor = "#f29cb0",
}: {
  position: [number, number, number];
  petalColor?: string;
}) {
  return (
    <group position={position}>
      {[
        [0, 0, 0],
        [-0.14, 0, 0.09],
        [0.13, 0, -0.07],
        [0.04, 0, 0.14],
      ].map(([fx, _, fz], idx) => (
        <group key={idx} position={[fx, 0, fz]}>
          {/* Green stem & leaves */}
          <mesh position={[0, 0.09, 0]} castShadow>
            <cylinderGeometry args={[0.008, 0.01, 0.18, 6]} />
            <meshStandardMaterial color="#487c43" roughness={0.8} />
          </mesh>
          <mesh position={[0.03, 0.06, 0]} rotation={[0, 0, -0.6]} scale={[1.2, 0.35, 0.6]}>
            <sphereGeometry args={[0.025, 8, 6]} />
            <meshStandardMaterial color="#5a944e" roughness={0.82} />
          </mesh>
          {/* Sculpted 5-petal blossom + warm yellow center */}
          <group position={[0, 0.185, 0]} rotation={[0.18, idx * 1.1, 0]}>
            {[0, 1, 2, 3, 4].map((p) => {
              const a = (p / 5) * Math.PI * 2;
              return (
                <mesh
                  key={p}
                  position={[Math.cos(a) * 0.028, 0, Math.sin(a) * 0.028]}
                  scale={[1.0, 0.38, 0.72]}
                  rotation={[0, -a, 0]}
                >
                  <sphereGeometry args={[0.022, 8, 6]} />
                  <meshStandardMaterial color={petalColor} roughness={0.72} />
                </mesh>
              );
            })}
            <mesh position={[0, 0.006, 0]}>
              <sphereGeometry args={[0.015, 8, 8]} />
              <meshStandardMaterial color="#f5cf58" roughness={0.6} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

/**
 * Lush Sunlit City Park & Lawn 3D Environment
 * - Rolling green park meadow, paved cobblestone path, wooden park bench, wrought-iron lamppost,
 *   gently swaying layered trees, sculpted flowerbeds, and distant city skyline silhouettes!
 */
export function SunnyParkScene({
  deterministicTime = 0,
  goldenHour = false,
}: {
  deterministicTime?: number;
  goldenHour?: boolean;
}) {
  const cobble = useMemo(() => createCobblestonePavingTextures(), []);
  const wood = useMemo(() => createWoodFloorTextures(2, 1), []);

  useEffect(() => {
    return () => {
      cobble.map.dispose();
      cobble.roughnessMap.dispose();
      cobble.bumpMap.dispose();
      wood.map.dispose();
      wood.roughnessMap.dispose();
      wood.bumpMap.dispose();
    };
  }, [cobble, wood]);

  return (
    <group name="SunnyParkScene">
      {/* Lush Sunlit Park Grass Lawn */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.012, 0]} receiveShadow>
        <planeGeometry args={[36, 36]} />
        <meshStandardMaterial color={goldenHour ? "#749450" : "#7ca85b"} roughness={0.94} />
      </mesh>

      {/* Main Paved Cobblestone Park Walkway (Characters stand solidly at Y = 0!) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.25]} receiveShadow>
        <planeGeometry args={[24, 3.1]} />
        <meshStandardMaterial
          map={cobble.map}
          bumpMap={cobble.bumpMap}
          bumpScale={0.014}
          roughnessMap={cobble.roughnessMap}
          roughness={0.86}
          color="#ddd4c8"
        />
      </mesh>
      {/* Stone Border Edging along walkway */}
      <mesh position={[0, 0.025, -1.34]} receiveShadow>
        <boxGeometry args={[24, 0.06, 0.14]} />
        <meshStandardMaterial color="#bfb8ae" roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.025, 1.84]} receiveShadow>
        <boxGeometry args={[24, 0.06, 0.14]} />
        <meshStandardMaterial color="#bfb8ae" roughness={0.88} />
      </mesh>

      {/* Sculpted Wooden Park Bench with Dark Cast-Iron Legs (Back-Right Midground) */}
      <group position={[1.45, 0, -1.78]} rotation={[0, -0.14, 0]}>
        {/* Wooden Seat Slats */}
        {[-0.14, 0, 0.14].map((sz, i) => (
          <mesh key={i} position={[0, 0.44, sz]} castShadow receiveShadow>
            <boxGeometry args={[1.62, 0.045, 0.11]} />
            <meshStandardMaterial map={wood.map} color="#9c6c46" roughness={0.7} />
          </mesh>
        ))}
        {/* Wooden Backrest Slats */}
        {[0.68, 0.84].map((by, i) => (
          <mesh key={i} position={[0, by, -0.22]} rotation={[-0.18, 0, 0]} castShadow>
            <boxGeometry args={[1.62, 0.11, 0.04]} />
            <meshStandardMaterial map={wood.map} color="#8f613d" roughness={0.72} />
          </mesh>
        ))}
        {/* Cast-Iron Bench Frames */}
        {[-0.68, 0.68].map((lx, i) => (
          <group key={i} position={[lx, 0, 0]}>
            <mesh position={[0, 0.22, 0.16]} castShadow>
              <boxGeometry args={[0.055, 0.44, 0.055]} />
              <meshStandardMaterial color="#272c35" roughness={0.48} metalness={0.55} />
            </mesh>
            <mesh position={[0, 0.44, -0.2]} castShadow>
              <boxGeometry args={[0.055, 0.88, 0.055]} />
              <meshStandardMaterial color="#272c35" roughness={0.48} metalness={0.55} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Classic Wrought-Iron Park Lamppost (Back-Left) */}
      <group position={[-1.75, 0, -1.75]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.14, 0.44, 14]} />
          <meshStandardMaterial color="#252b34" roughness={0.45} metalness={0.62} />
        </mesh>
        <mesh position={[0, 1.65, 0]} castShadow>
          <cylinderGeometry args={[0.042, 0.068, 2.7, 14]} />
          <meshStandardMaterial color="#252b34" roughness={0.45} metalness={0.62} />
        </mesh>
        <mesh position={[0, 3.05, 0]}>
          <sphereGeometry args={[0.16, 16, 14]} />
          <meshStandardMaterial
            color="#fff6e0"
            emissive="#ffd28a"
            emissiveIntensity={goldenHour ? 1.45 : 0.35}
            roughness={0.22}
          />
        </mesh>
      </group>

      {/* Sculpted Hedges & Flowerbeds along Park Edge */}
      {[-3.4, -0.6, 2.8, 5.2].map((hx, i) => (
        <mesh key={i} position={[hx, 0.32, -2.55]} scale={[1.8, 0.85, 0.95]} castShadow receiveShadow>
          <sphereGeometry args={[0.48, 16, 12]} />
          <meshStandardMaterial color={i % 2 === 0 ? "#4f8247" : "#5d9152"} roughness={0.92} />
        </mesh>
      ))}
      <FlowerCluster position={[-1.15, 0, -1.65]} petalColor="#f49db2" />
      <FlowerCluster position={[0.45, 0, -1.72]} petalColor="#ffd978" />
      <FlowerCluster position={[2.45, 0, -1.68]} petalColor="#c4a6f0" />
      <FlowerCluster position={[-2.45, 0, -1.62]} petalColor="#f5a87e" />

      {/* Gently Swaying Park Trees at Varied Depths */}
      <ParkTree position={[-3.1, 0, -3.6]} scale={1.15} swayPhase={0.3} t={deterministicTime} />
      <ParkTree position={[2.95, 0, -4.1]} scale={1.28} swayPhase={1.7} t={deterministicTime} />
      <ParkTree position={[-0.35, 0, -5.8]} scale={1.38} swayPhase={2.9} t={deterministicTime} />
      <ParkTree position={[5.8, 0, -5.2]} scale={1.22} swayPhase={4.1} t={deterministicTime} />

      {/* Distant Stylized City Skyline Silhouettes Beyond Park */}
      {[
        { x: -7.5, z: -13.5, w: 2.8, h: 7.5, c: "#899eb5" },
        { x: -4.0, z: -14.2, w: 3.2, h: 9.8, c: "#7d92ab" },
        { x: 0.4, z: -14.8, w: 3.0, h: 8.4, c: "#8ea3ba" },
        { x: 4.5, z: -13.8, w: 3.4, h: 10.6, c: "#788da6" },
        { x: 8.2, z: -14.0, w: 2.8, h: 7.8, c: "#889db3" },
      ].map((b, idx) => (
        <mesh key={idx} position={[b.x, b.h * 0.5, b.z]}>
          <boxGeometry args={[b.w, b.h, 2.4]} />
          <meshStandardMaterial color={goldenHour ? "#9e8896" : b.c} roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}
