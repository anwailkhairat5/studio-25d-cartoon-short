import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { createLightPlasterWallTextures, createRugFabricTextures, createWoodFloorTextures } from "../../utils/proceduralTextures";

interface SneezeBreakawaySetProps {
  frame: number;
  storyTime: number;
}

/**
 * Physical PBR 3D Set for "WHAT IF EVERY SNEEZE DOUBLED YOUR SIZE?":
 * - Interior living room (wood floor, rug, sofa, coffee table, flower pot, breakaway ceiling at y=3.2m)
 * - Breakaway house exterior & roof planks (burst upward/outward on Sneeze #2 at f326!)
 * - Neighborhood street, trees, lamppost & parked car (react to Sneeze #3 shockwave at f496!)
 * - High-altitude clouds at y=20..24m for the 16x punchline at f816..900!
 */
export function SneezeBreakawaySet({ frame, storyTime }: SneezeBreakawaySetProps) {
  const wood = useMemo(() => createWoodFloorTextures(4, 4), []);
  const plaster = useMemo(() => createLightPlasterWallTextures(), []);
  const rug = useMemo(() => createRugFabricTextures(), []);

  useEffect(() => {
    return () => {
      wood.map.dispose();
      wood.roughnessMap.dispose();
      wood.bumpMap.dispose();
      plaster.map.dispose();
      plaster.roughnessMap.dispose();
      plaster.bumpMap.dispose();
      rug.map.dispose();
      rug.roughnessMap.dispose();
      rug.bumpMap.dispose();
    };
  }, [wood, plaster, rug]);

  const isExterior = frame >= 270;

  // Sneeze #1 (f176): Ceiling bump rattle
  const ceilShake =
    frame >= 176 && frame < 210
      ? Math.exp(-(frame - 176) * 0.14) * Math.sin((frame - 176) * 1.4) * 0.08
      : 0;

  // Sneeze #2 (f326): Breakaway roof explosion!
  const roofProgress = frame >= 326 ? Math.min(1, (frame - 326) / 36) : 0;
  const roofLiftL = roofProgress * 2.4;
  const roofLiftR = roofProgress * 2.6;

  // Sneeze #3 (f496): Street shockwave reaction (lamppost bend + car slide)
  const shockP = frame >= 496 ? Math.min(1, (frame - 496) / 28) : 0;
  const lampBend = shockP * 0.42;
  const carSlideX = shockP * 1.45;

  // Floating golden pollen speck for S01 & S05!
  const showPollenS01 = frame < 126;
  const showPollenS05 = frame >= 690 && frame < 775;

  return (
    <group>
      {/* Living room floor & rug */}
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[7.2, 6.2]} />
        <meshStandardMaterial
          map={wood.map}
          roughnessMap={wood.roughnessMap}
          bumpMap={wood.bumpMap}
          bumpScale={0.015}
          roughness={0.76}
          metalness={0.04}
        />
      </mesh>

      <mesh position={[0, 0.005, 0.25]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[3.4, 2.3]} />
        <meshStandardMaterial
          map={rug.map}
          roughnessMap={rug.roughnessMap}
          bumpMap={rug.bumpMap}
          bumpScale={0.02}
          color="#d7c2aa"
          roughness={0.92}
        />
      </mesh>

      {/* Cozy Sofa (right-rear) */}
      <group position={[1.45, 0, -0.95]} rotation={[0, -0.25, 0]}>
        <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.65, 0.44, 0.82]} />
          <meshStandardMaterial color="#4f6d7a" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.62, -0.32]} castShadow receiveShadow>
          <boxGeometry args={[1.65, 0.56, 0.2]} />
          <meshStandardMaterial color="#445f6b" roughness={0.88} />
        </mesh>
        <mesh position={[-0.75, 0.42, 0]} castShadow>
          <boxGeometry args={[0.18, 0.48, 0.82]} />
          <meshStandardMaterial color="#445f6b" roughness={0.88} />
        </mesh>
        <mesh position={[0.75, 0.42, 0]} castShadow>
          <boxGeometry args={[0.18, 0.48, 0.82]} />
          <meshStandardMaterial color="#445f6b" roughness={0.88} />
        </mesh>
      </group>

      {/* Coffee table + Potted Flower & Pepper Shaker (left-front) */}
      <group position={[-1.05, 0, 0.45]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.06, 0.58]} />
          <meshStandardMaterial color="#7a5236" roughness={0.62} metalness={0.05} />
        </mesh>
        {[
          [-0.36, -0.21],
          [0.36, -0.21],
          [-0.36, 0.21],
          [0.36, 0.21],
        ].map(([lx, lz], idx) => (
          <mesh key={idx} position={[lx, 0.21, lz]} castShadow>
            <cylinderGeometry args={[0.025, 0.02, 0.42, 8]} />
            <meshStandardMaterial color="#4b3222" roughness={0.7} />
          </mesh>
        ))}
        {/* Potted Flower */}
        <mesh position={[-0.18, 0.54, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.065, 0.16, 12]} />
          <meshStandardMaterial color="#c46d4c" roughness={0.78} />
        </mesh>
        <mesh position={[-0.18, 0.67, 0]} castShadow>
          <dodecahedronGeometry args={[0.11, 1]} />
          <meshStandardMaterial color="#5c9e56" roughness={0.75} />
        </mesh>
        <mesh position={[-0.18, 0.77, 0.03]} castShadow>
          <sphereGeometry args={[0.045, 10, 10]} />
          <meshStandardMaterial color="#f6c945" roughness={0.55} />
        </mesh>
        {/* Pepper Shaker */}
        <mesh position={[0.2, 0.51, 0.06]} castShadow>
          <cylinderGeometry args={[0.035, 0.04, 0.12, 12]} />
          <meshStandardMaterial color="#e8eaee" roughness={0.32} metalness={0.25} />
        </mesh>
        <mesh position={[0.2, 0.58, 0.06]} castShadow>
          <sphereGeometry args={[0.034, 10, 10]} />
          <meshStandardMaterial color="#b9c0c9" roughness={0.25} metalness={0.85} />
        </mesh>
      </group>

      {/* Interior Walls (Back + Left + Right) */}
      <mesh position={[0, 1.65, -2.5]} receiveShadow castShadow>
        <boxGeometry args={[7.2, 3.3, 0.22]} />
        <meshStandardMaterial
          map={plaster.map}
          roughnessMap={plaster.roughnessMap}
          bumpMap={plaster.bumpMap}
          bumpScale={0.01}
          color="#f2e7d8"
          roughness={0.85}
        />
      </mesh>
      <mesh position={[-3.5, 1.65, 0]} receiveShadow castShadow>
        <boxGeometry args={[0.22, 3.3, 6.2]} />
        <meshStandardMaterial
          map={plaster.map}
          roughnessMap={plaster.roughnessMap}
          color="#eadccf"
          roughness={0.85}
        />
      </mesh>
      <mesh position={[3.5, 1.65, 0]} receiveShadow castShadow>
        <boxGeometry args={[0.22, 3.3, 6.2]} />
        <meshStandardMaterial
          map={plaster.map}
          roughnessMap={plaster.roughnessMap}
          color="#eadccf"
          roughness={0.85}
        />
      </mesh>

      {/* Interior Ceiling (visible inside S01-S02, shakes on Sneeze #1 bump!) */}
      {!isExterior && (
        <group position={[0, 3.25 + ceilShake, 0]}>
          <mesh receiveShadow>
            <boxGeometry args={[7.2, 0.16, 6.2]} />
            <meshStandardMaterial color="#f6efe6" roughness={0.9} />
          </mesh>
          {/* Ceiling lamp */}
          <mesh position={[0, -0.14, 0]}>
            <cylinderGeometry args={[0.26, 0.34, 0.14, 16]} />
            <meshStandardMaterial color="#fff1d6" emissive="#ffdca8" emissiveIntensity={1.25} roughness={0.4} />
          </mesh>
        </group>
      )}

      {/* Exterior Front Wall Cutaway + Breakaway Gable Roof + Neighborhood Street */}
      {isExterior && (
        <group>
          {/* Front exterior facade lower half (cutaway doorway look) */}
          <mesh position={[-2.2, 1.65, 2.95]} castShadow receiveShadow>
            <boxGeometry args={[2.6, 3.3, 0.24]} />
            <meshStandardMaterial color="#e8d8c6" roughness={0.86} />
          </mesh>
          <mesh position={[2.2, 1.65, 2.95]} castShadow receiveShadow>
            <boxGeometry args={[2.6, 3.3, 0.24]} />
            <meshStandardMaterial color="#e8d8c6" roughness={0.86} />
          </mesh>

          {/* Breakaway Pitched Roof Panels (explode open at f326!) */}
          <group
            position={[-1.95 - roofLiftL * 0.85, 4.15 + roofLiftL, 0.2]}
            rotation={[0, 0, 0.56 + roofProgress * 0.65]}
          >
            <mesh castShadow receiveShadow>
              <boxGeometry args={[4.4, 0.24, 6.6]} />
              <meshStandardMaterial color="#9c4234" roughness={0.82} />
            </mesh>
          </group>
          <group
            position={[1.95 + roofLiftR * 0.85, 4.15 + roofLiftR, 0.2]}
            rotation={[0, 0, -0.56 - roofProgress * 0.72]}
          >
            <mesh castShadow receiveShadow>
              <boxGeometry args={[4.4, 0.24, 6.6]} />
              <meshStandardMaterial color="#9c4234" roughness={0.82} />
            </mesh>
          </group>

          {/* Neighborhood Ground, Sidewalk & Street */}
          <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[140, 140]} />
            <meshStandardMaterial color="#6a9e52" roughness={0.94} />
          </mesh>
          <mesh position={[0, -0.03, 7.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[120, 6.5]} />
            <meshStandardMaterial color="#3c4048" roughness={0.88} />
          </mesh>
          <mesh position={[0, -0.02, 4.1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[120, 1.4]} />
            <meshStandardMaterial color="#b9b5ad" roughness={0.88} />
          </mesh>

          {/* Neighbor Houses (miniature scale reference!) */}
          {[
            [-11.5, -1.5, "#d8c8b0", "#49697a"],
            [11.5, -1.5, "#d9cfc2", "#8e513e"],
            [-22.0, -5.0, "#cfd6de", "#55687a"],
            [22.0, -5.0, "#e2d4be", "#7d4f3c"],
          ].map(([hx, hz, wallC, roofC], idx) => (
            <group key={idx} position={[hx as number, 0, hz as number]}>
              <mesh position={[0, 1.65, 0]} castShadow receiveShadow>
                <boxGeometry args={[6.4, 3.3, 5.4]} />
                <meshStandardMaterial color={wallC as string} roughness={0.86} />
              </mesh>
              <mesh position={[0, 4.15, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
                <coneGeometry args={[4.8, 2.2, 4]} />
                <meshStandardMaterial color={roofC as string} roughness={0.82} />
              </mesh>
            </group>
          ))}

          {/* Trees */}
          {[
            [-6.4, 2.6],
            [6.6, 2.8],
            [-16.2, 4.5],
            [16.5, 4.2],
          ].map(([tx, tz], idx) => (
            <group key={idx} position={[tx, 0, tz]} rotation={[0, 0, idx % 2 === 0 ? shockP * 0.24 : -shockP * 0.22]}>
              <mesh position={[0, 1.35, 0]} castShadow>
                <cylinderGeometry args={[0.22, 0.3, 2.7, 10]} />
                <meshStandardMaterial color="#684932" roughness={0.9} />
              </mesh>
              <mesh position={[0, 3.2, 0]} castShadow>
                <dodecahedronGeometry args={[1.35, 1]} />
                <meshStandardMaterial color="#4b8a42" roughness={0.85} />
              </mesh>
            </group>
          ))}

          {/* Streetlamp (bends outward on Sneeze #3 shockwave!) */}
          <group position={[-4.8, 0, 4.2]} rotation={[0, 0, lampBend]}>
            <mesh position={[0, 2.2, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.09, 4.4, 10]} />
              <meshStandardMaterial color="#2b303a" roughness={0.45} metalness={0.7} />
            </mesh>
            <mesh position={[0.35, 4.35, 0]}>
              <sphereGeometry args={[0.22, 12, 12]} />
              <meshStandardMaterial color="#fff3cf" emissive="#ffd98a" emissiveIntensity={1.2} />
            </mesh>
          </group>

          {/* Parked Sedan (slides sideways on Sneeze #3 shockwave!) */}
          <group position={[5.2 + carSlideX, 0.45, 7.2]} rotation={[0, -0.08 + shockP * 0.2, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[3.4, 0.72, 1.55]} />
              <meshStandardMaterial color="#d45242" roughness={0.3} metalness={0.45} />
            </mesh>
            <mesh position={[-0.15, 0.56, 0]} castShadow>
              <boxGeometry args={[1.85, 0.52, 1.35]} />
              <meshStandardMaterial color="#d45242" roughness={0.28} metalness={0.45} />
            </mesh>
            {[
              [-1.05, -0.28, 0.78],
              [1.05, -0.28, 0.78],
              [-1.05, -0.28, -0.78],
              [1.05, -0.28, -0.78],
            ].map(([wx, wy, wz], wi) => (
              <mesh key={wi} position={[wx, wy, wz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.32, 0.32, 0.2, 14]} />
                <meshStandardMaterial color="#1d2026" roughness={0.85} />
              </mesh>
            ))}
          </group>

          {/* High-Altitude Soft Clouds for 8x & 16x punchline! */}
          {[
            [-6.5, 19.5, -6.0, 2.2],
            [5.8, 21.0, -4.5, 2.6],
            [-2.2, 23.2, -9.0, 3.0],
            [8.5, 17.8, -8.5, 2.0],
          ].map(([cx, cy, cz, cs], ci) => (
            <group key={ci} position={[cx + Math.sin(storyTime * 0.3 + ci) * 0.8, cy, cz]} scale={cs}>
              <mesh position={[0, 0, 0]}>
                <sphereGeometry args={[1.0, 14, 12]} />
                <meshStandardMaterial color="#ffffff" roughness={0.95} />
              </mesh>
              <mesh position={[-0.85, -0.18, 0.1]}>
                <sphereGeometry args={[0.72, 12, 10]} />
                <meshStandardMaterial color="#f5f8fc" roughness={0.95} />
              </mesh>
              <mesh position={[0.85, -0.2, -0.1]}>
                <sphereGeometry args={[0.76, 12, 10]} />
                <meshStandardMaterial color="#f5f8fc" roughness={0.95} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Drifting Golden Pollen Speck (S01 & S05 tickle trigger) */}
      {(showPollenS01 || showPollenS05) && (
        <mesh
          position={
            showPollenS01
              ? [Math.sin(storyTime * 2.5) * 0.18, 1.48 + Math.cos(storyTime * 3.1) * 0.06, 0.35]
              : [Math.sin(storyTime * 3.2) * 0.12, 12.15 + Math.cos(storyTime * 2.4) * 0.08, 1.25]
          }
        >
          <sphereGeometry args={[showPollenS05 ? 0.09 : 0.025, 10, 10]} />
          <meshStandardMaterial color="#ffe46b" emissive="#ffd447" emissiveIntensity={1.6} />
        </mesh>
      )}
    </group>
  );
}
