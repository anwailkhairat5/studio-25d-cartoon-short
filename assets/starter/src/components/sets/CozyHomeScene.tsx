import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { createLightPlasterWallTextures, createRugFabricTextures, createWoodFloorTextures } from "../../utils/proceduralTextures";

export type HomeMood = "warm_day" | "warm_night" | "cold_grief" | "overcast_morning";

function createSignCanvas(title: string, subtitle: string, bg: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, 476, 284);
  ctx.fillStyle = fg;
  ctx.font = "bold 54px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(title, 256, 152);
  ctx.font = "500 30px sans-serif";
  ctx.fillText(subtitle, 256, 215);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Full 3D PBR Cozy Home Living Room with mood-driven lighting & story props:
 * - Warm Honey Day / Cozy Night / Cold Desaturated Grief / Overcast Morning
 * - Toggleable props: "5 TAHUN" framed photo, steaming soup bowl, medical pill bottles & REKAM MEDIS,
 *   house key & TABUNGAN passbook, Raka's folded black hoodie on empty chair!
 */
export function CozyHomeScene({
  mood = "warm_day",
  showMedicalProps = false,
  showLegacyProps = false,
  showEmptyHoodie = false,
  showSoupOnTable = false,
  hideCoffeeTable = false,
}: {
  mood?: HomeMood;
  showMedicalProps?: boolean;
  showLegacyProps?: boolean;
  showEmptyHoodie?: boolean;
  showSoupOnTable?: boolean;
  hideCoffeeTable?: boolean;
}) {
  const wood = useMemo(() => createWoodFloorTextures(3, 3), []);
  const plaster = useMemo(() => createLightPlasterWallTextures(), []);
  const rug = useMemo(() => createRugFabricTextures(), []);
  const photoTex = useMemo(() => createSignCanvas("5 TAHUN", "Selalu Bersama", "#fff6eb", "#5c3b2e"), []);
  const medTex = useMemo(() => createSignCanvas("REKAM MEDIS", "Hasil Pemeriksaan", "#f5f8fc", "#234a74"), []);
  const bankTex = useMemo(() => createSignCanvas("TABUNGAN", "Untuk Masa Depanmu", "#1e4b3c", "#f3d88b"), []);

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
      photoTex.dispose();
      medTex.dispose();
      bankTex.dispose();
    };
  }, [wood, plaster, rug, photoTex, medTex, bankTex]);

  const isCold = mood === "cold_grief";
  const isWarmNight = mood === "warm_night";
  const isNight = isWarmNight || isCold;
  const isMorning = mood === "overcast_morning";
  const isDay = mood === "warm_day";

  const lampColor = isCold ? "#e6bd8a" : "#ffbe6b";
  // Practical lamps are ON at night and OFF during bright daytime / morning!
  const lampIntensity = isCold ? 1.35 : isWarmNight ? 3.8 : 0.0;
  const tableLampIntensity = isCold ? 1.05 : isWarmNight ? 2.5 : 0.0;
  const lampShadeEmissive = isCold ? 0.52 : isWarmNight ? 1.32 : 0.05;
  const windowGlow = isCold
    ? "#243a66"
    : isWarmNight
      ? "#15213d"
      : isMorning
        ? "#c4d2e0"
        : "#cce5ff";

  return (
    <group name="CozyHomeScene">
      {/* Hardwood PBR Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial
          map={wood.map}
          bumpMap={wood.bumpMap}
          bumpScale={0.015}
          roughness={0.62}
          color={isCold ? "#8fa2ba" : isWarmNight ? "#c8ad90" : "#e6d2bc"}
        />
      </mesh>

      {/* Woven Living Room Rug */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0.1]} receiveShadow>
        <planeGeometry args={[4.2, 3.0]} />
        <meshStandardMaterial map={rug.map} bumpMap={rug.bumpMap} bumpScale={0.012} roughness={0.92} color={isCold ? "#8d9fb8" : "#ecdcc8"} />
      </mesh>

      {/* Back & Side Walls (true light plaster base -> bright airy Day, moody practical-lit Night, moonlit Grief!) */}
      <mesh position={[0, 2.2, -2.5]} receiveShadow>
        <planeGeometry args={[10, 4.6]} />
        <meshStandardMaterial
          map={plaster.map}
          bumpMap={plaster.bumpMap}
          bumpScale={0.014}
          roughness={0.86}
          color={isCold ? "#556885" : isWarmNight ? "#7d6859" : isMorning ? "#d4dbe3" : "#efe6da"}
        />
      </mesh>
      <mesh position={[-3.8, 2.2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[10, 4.6]} />
        <meshStandardMaterial color={isCold ? "#4c5d78" : isWarmNight ? "#705d50" : isMorning ? "#c8d0da" : "#e5dacb"} roughness={0.88} />
      </mesh>
      <mesh position={[3.8, 2.2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[10, 4.6]} />
        <meshStandardMaterial color={isCold ? "#4c5d78" : isWarmNight ? "#705d50" : isMorning ? "#c8d0da" : "#e5dacb"} roughness={0.88} />
      </mesh>

      {/* Lower Wood Wainscoting & Chair Rail Molding (adds crisp architectural depth on back wall!) */}
      <mesh position={[0, 0.52, -2.47]} receiveShadow>
        <boxGeometry args={[10, 1.0, 0.04]} />
        <meshStandardMaterial color={isCold ? "#425169" : isWarmNight ? "#664e3d" : "#967860"} roughness={0.78} />
      </mesh>
      <mesh position={[0, 1.04, -2.44]} castShadow>
        <boxGeometry args={[10, 0.06, 0.07]} />
        <meshStandardMaterial color={isCold ? "#536580" : isWarmNight ? "#7a5e49" : "#a8886e"} roughness={0.72} />
      </mesh>
      {[-3.0, -2.0, -1.0, 0.0, 1.0, 2.0, 3.0].map((wx, i) => (
        <mesh key={i} position={[wx, 0.52, -2.445]}>
          <boxGeometry args={[0.04, 0.88, 0.02]} />
          <meshStandardMaterial color={isCold ? "#4f617a" : isWarmNight ? "#755a46" : "#a38368"} roughness={0.75} />
        </mesh>
      ))}

      {/* Wooden Baseboard */}
      <mesh position={[0, 0.08, -2.43]}>
        <boxGeometry args={[10, 0.16, 0.06]} />
        <meshStandardMaterial color="#3c2d22" roughness={0.7} />
      </mesh>

      {/* Panoramic Living Room Window with Time-of-Day Sky & Natural Window Bounce */}
      <group position={[1.45, 2.05, -2.44]}>
        <mesh>
          <boxGeometry args={[2.3, 1.85, 0.1]} />
          <meshStandardMaterial color="#3a2c22" roughness={0.65} />
        </mesh>
        <mesh position={[0, 0, 0.055]}>
          <planeGeometry args={[2.06, 1.62]} />
          <meshStandardMaterial
            color={windowGlow}
            emissive={windowGlow}
            emissiveIntensity={isCold ? 0.85 : isWarmNight ? 0.65 : isMorning ? 0.95 : 1.05}
          />
        </mesh>
        {/* Crisp Daylight Sky Clouds (Daytime ONLY — unmistakable midday look!) */}
        {isDay && (
          <group position={[0, 0.18, 0.07]}>
            <mesh position={[-0.42, 0.18, 0]} scale={[2.2, 0.62, 1]}>
              <circleGeometry args={[0.24, 18]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
            </mesh>
            <mesh position={[0.38, -0.05, 0]} scale={[2.5, 0.58, 1]}>
              <circleGeometry args={[0.22, 18]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.78} />
            </mesh>
          </group>
        )}
        {/* Realistic Window Light Bounce: Bright Natural Daylight by Day, Soft Moonlight by Night */}
        <pointLight
          position={[0, -0.05, 0.95]}
          intensity={isCold ? 3.2 : isWarmNight ? 1.45 : isMorning ? 2.4 : 3.2}
          distance={9.5}
          decay={1.45}
          color={isCold ? "#8ab4ec" : isWarmNight ? "#6e98d9" : isMorning ? "#dce8f5" : "#f2f7ff"}
        />
        {/* Distant City Skyline Silhouette & Warm Bokeh Lights Outside Window */}
        {isNight && (
          <group position={[0, -0.35, 0.072]}>
            {[-0.65, -0.25, 0.18, 0.58].map((bx, i) => (
              <mesh key={i} position={[bx, 0.18 + (i % 2) * 0.14, 0]}>
                <planeGeometry args={[0.32, 0.65 + (i % 2) * 0.25]} />
                <meshBasicMaterial color="#18233a" />
              </mesh>
            ))}
            {[[-0.6, 0.3], [-0.2, 0.15], [0.22, 0.42], [0.6, 0.22]].map(([lx, ly], i) => (
              <mesh key={i} position={[lx, ly, 0.012]}>
                <circleGeometry args={[0.045, 14]} />
                <meshStandardMaterial
                  color="#ffd485"
                  emissive="#ffbf59"
                  emissiveIntensity={isCold ? 0.9 : 1.5}
                  toneMapped={false}
                />
              </mesh>
            ))}
          </group>
        )}
        {/* Window Cross Mullions */}
        <mesh position={[0, 0, 0.09]}>
          <boxGeometry args={[0.06, 1.68, 0.04]} />
          <meshStandardMaterial color="#3a2c22" roughness={0.65} />
        </mesh>
        <mesh position={[0, 0, 0.09]}>
          <boxGeometry args={[2.1, 0.06, 0.04]} />
          <meshStandardMaterial color="#3a2c22" roughness={0.65} />
        </mesh>
        {/* Multi-Fold Pleated Soft Linen Curtains + Brass Rod Framing Window (NOT stiff single tubes!) */}
        <mesh position={[0, 1.04, 0.14]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.022, 0.022, 2.8, 12]} />
          <meshStandardMaterial color="#b89862" metalness={0.68} roughness={0.32} />
        </mesh>
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 1.16, -0.08, 0.14]}>
            {[-0.12, -0.04, 0.04, 0.12].map((fx, fi) => (
              <mesh
                key={fi}
                position={[fx, 0, (fi % 2 === 0 ? 0.032 : -0.015)]}
                scale={[0.82, 1.0, 1.15]}
                castShadow
              >
                <cylinderGeometry args={[0.058, 0.072, 2.16, 12]} />
                <meshStandardMaterial
                  color={isCold ? "#6a7c99" : fi % 2 === 0 ? "#e7d7c5" : "#d8c5b0"}
                  roughness={0.92}
                />
              </mesh>
            ))}
          </group>
        ))}
        {/* Soft Diagonal Sunlit Shafts Streaming Into Room During Daytime */}
        {isDay && (
          <mesh position={[-0.38, -0.35, 1.25]} rotation={[0.42, 0.25, 0.22]}>
            <planeGeometry args={[1.95, 2.75]} />
            <meshBasicMaterial
              color="#fff6e0"
              transparent
              opacity={0.075}
              depthWrite={false}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        )}
      </group>

      {/* Architectural Upper Crown Molding Along Ceiling Line */}
      <mesh position={[0, 3.62, -2.43]}>
        <boxGeometry args={[10, 0.14, 0.12]} />
        <meshStandardMaterial color={isCold ? "#60738e" : isWarmNight ? "#947b69" : "#f5ede2"} roughness={0.78} />
      </mesh>

      {/* Lived-In Wooden Bookshelf with Colorful Books & Ceramic Vase (Left Back Corner) */}
      <group position={[-2.45, 0, -2.05]}>
        <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 2.1, 0.36]} />
          <meshStandardMaterial color="#5c3e2b" roughness={0.65} />
        </mesh>
        {[0.45, 0.98, 1.52].map((sy, si) => (
          <group key={si} position={[0, sy, 0.05]}>
            <mesh>
              <boxGeometry args={[0.84, 0.04, 0.32]} />
              <meshStandardMaterial color="#472f20" roughness={0.7} />
            </mesh>
            {[-0.28, -0.16, -0.04, 0.08, 0.22].map((bx, bi) => (
              <mesh key={bi} position={[bx, 0.16, 0.03]} rotation={[0, 0, bi === 4 ? -0.16 : 0]} castShadow>
                <boxGeometry args={[0.085, 0.28 + (bi % 2) * 0.05, 0.2]} />
                <meshStandardMaterial
                  color={
                    isCold
                      ? ["#3d4e66", "#4b5a72", "#354257", "#53647e", "#2d394c"][bi]
                      : ["#b84a45", "#3c6b5c", "#d69e4a", "#4a6185", "#94647a"][bi]
                  }
                  roughness={0.82}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* Potted Botanical Houseplant (Right Corner Depth) */}
      <group position={[2.25, 0, -1.75]}>
        <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.2, 0.14, 0.44, 16]} />
          <meshStandardMaterial color="#a65f44" roughness={0.78} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <group key={i} position={[0, 0.42, 0]} rotation={[0.48, a, 0]}>
              <mesh position={[0, 0.24, 0.12]} rotation={[0.55, 0, 0]} scale={[1.1, 1.8, 0.18]} castShadow>
                <sphereGeometry args={[0.11, 12, 10]} />
                <meshStandardMaterial color={isCold ? "#28423f" : "#2f6b3e"} roughness={0.68} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* Framed "5 TAHUN" Couple Picture on Back Wall */}
      <group position={[-1.35, 2.05, -2.44]}>
        <mesh castShadow>
          <boxGeometry args={[0.92, 0.62, 0.05]} />
          <meshStandardMaterial color="#593c28" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0, 0.028]}>
          <planeGeometry args={[0.8, 0.5]} />
          <meshStandardMaterial map={photoTex} roughness={0.6} />
        </mesh>
      </group>

      {/* Plush Cozy Sofa */}
      <group position={[-0.2, 0, -1.55]}>
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.35, 0.38, 0.88]} />
          <meshStandardMaterial color={isCold ? "#62728b" : "#8b7465"} roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.68, -0.34]} castShadow receiveShadow>
          <boxGeometry args={[2.35, 0.56, 0.22]} />
          <meshStandardMaterial color={isCold ? "#596880" : "#7e6759"} roughness={0.92} />
        </mesh>
        {[-1.12, 1.12].map((ax, i) => (
          <mesh key={i} position={[ax, 0.45, 0]} castShadow>
            <boxGeometry args={[0.2, 0.52, 0.88]} />
            <meshStandardMaterial color={isCold ? "#55647c" : "#776154"} roughness={0.92} />
          </mesh>
        ))}
        {/* Soft Throw Pillows */}
        <mesh position={[-0.75, 0.58, -0.15]} rotation={[0.1, 0.25, 0.14]} castShadow>
          <boxGeometry args={[0.36, 0.34, 0.12]} />
          <meshStandardMaterial color={isCold ? "#8396b2" : "#e5a39e"} roughness={0.9} />
        </mesh>
        <mesh position={[0.72, 0.58, -0.15]} rotation={[0.1, -0.22, -0.12]} castShadow>
          <boxGeometry args={[0.36, 0.34, 0.12]} />
          <meshStandardMaterial color={isCold ? "#7588a4" : "#f2d6a7"} roughness={0.9} />
        </mesh>
      </group>

      {/* Right-Side Wooden End Table + Practical Ceramic Table Lamp (balances night room illumination!) */}
      <group position={[1.48, 0, -1.55]}>
        <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.28, 0.26, 0.05, 20]} />
          <meshStandardMaterial color="#6e4b34" roughness={0.58} />
        </mesh>
        <mesh position={[0, 0.28, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.08, 0.54, 14]} />
          <meshStandardMaterial color="#523726" roughness={0.65} />
        </mesh>
        {/* Ceramic Lamp Base & Glowing Linen Shade */}
        <mesh position={[0, 0.72, 0]} castShadow>
          <sphereGeometry args={[0.11, 16, 14]} />
          <meshStandardMaterial color={isCold ? "#6d83a2" : "#d8c3a5"} roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.96, 0]}>
          <cylinderGeometry args={[0.13, 0.2, 0.24, 20, 1, true]} />
          <meshStandardMaterial
            color="#fff2da"
            emissive={lampColor}
            emissiveIntensity={lampShadeEmissive}
            side={THREE.DoubleSide}
            toneMapped={!isNight}
          />
        </mesh>
        {tableLampIntensity > 0 && (
          <pointLight
            position={[0, 0.98, 0.15]}
            intensity={tableLampIntensity}
            distance={6.8}
            decay={1.6}
            color={lampColor}
          />
        )}
      </group>

      {/* Warm Standing Floor Lamp */}
      <group position={[-1.95, 0, -1.68]}>
        <mesh position={[0, 0.03, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.24, 0.06, 20]} />
          <meshStandardMaterial color="#2c2927" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.92, 0]} castShadow>
          <cylinderGeometry args={[0.024, 0.028, 1.78, 12]} />
          <meshStandardMaterial color="#3c3733" metalness={0.55} roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.82, 0]}>
          <cylinderGeometry args={[0.2, 0.32, 0.38, 22, 1, true]} />
          <meshStandardMaterial
            color="#fff1d6"
            emissive={lampColor}
            emissiveIntensity={lampShadeEmissive}
            side={THREE.DoubleSide}
            toneMapped={!isNight}
          />
        </mesh>
        {lampIntensity > 0 && (
          <pointLight position={[0, 1.72, 0.25]} intensity={lampIntensity} distance={8.5} decay={1.55} color={lampColor} />
        )}
      </group>

      {/* Wooden Coffee / Side Table for Hero Props (hidden cleanly during sofa/hug intimacy shots so legs never clip!) */}
      {!hideCoffeeTable && (
      <group position={[0.0, 0, -0.22]}>
        <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.38, 0.07, 0.72]} />
          <meshStandardMaterial color="#6e4b34" roughness={0.52} />
        </mesh>
        {[
          [-0.58, 0.25, -0.26],
          [0.58, 0.25, -0.26],
          [-0.58, 0.25, 0.26],
          [0.58, 0.25, 0.26],
        ].map(([lx, ly, lz], i) => (
          <mesh key={i} position={[lx, ly, lz]} castShadow>
            <cylinderGeometry args={[0.028, 0.022, 0.5, 10]} />
            <meshStandardMaterial color="#4b3222" roughness={0.62} />
          </mesh>
        ))}

        {/* Optional Soup Bowl & Warm Mug (Sick-Care Beat) */}
        {showSoupOnTable && (
          <group position={[0.1, 0.56, 0.04]}>
            <mesh position={[-0.16, 0.055, 0]} castShadow>
              <cylinderGeometry args={[0.11, 0.075, 0.09, 18]} />
              <meshStandardMaterial color="#f5efe6" roughness={0.35} />
            </mesh>
            <mesh position={[-0.16, 0.096, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.098, 18]} />
              <meshStandardMaterial color="#e09a38" roughness={0.28} />
            </mesh>
            <mesh position={[0.18, 0.06, 0.05]} castShadow>
              <cylinderGeometry args={[0.048, 0.045, 0.11, 16]} />
              <meshStandardMaterial color="#d8e3ec" roughness={0.3} />
            </mesh>
          </group>
        )}

        {/* Optional Hidden Illness Props: Amber Pill Bottles + "REKAM MEDIS" Report */}
        {showMedicalProps && (
          <group position={[0, 0.56, 0.02]}>
            {/* Folded Medical Report Document */}
            <mesh position={[0.14, 0.012, 0.02]} rotation={[-Math.PI / 2, 0, -0.14]} receiveShadow>
              <planeGeometry args={[0.42, 0.28]} />
              <meshStandardMaterial map={medTex} roughness={0.78} />
            </mesh>
            {/* 2 Amber Prescription Pill Bottles + Spilled White Pills */}
            <group position={[-0.24, 0.075, -0.02]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.042, 0.042, 0.14, 18]} />
                <meshStandardMaterial color="#b85b1c" roughness={0.24} transparent opacity={0.9} />
              </mesh>
              <mesh position={[0, 0.078, 0]} castShadow>
                <cylinderGeometry args={[0.046, 0.046, 0.028, 18]} />
                <meshStandardMaterial color="#f3f5f8" roughness={0.4} />
              </mesh>
              <mesh position={[0, 0, 0.043]}>
                <planeGeometry args={[0.06, 0.075]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
            <group position={[-0.13, 0.058, 0.1]} rotation={[0.04, 0.3, 1.48]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.036, 0.036, 0.115, 16]} />
                <meshStandardMaterial color="#a84e16" roughness={0.24} />
              </mesh>
              <mesh position={[0, 0.062, 0]}>
                <cylinderGeometry args={[0.04, 0.04, 0.022, 16]} />
                <meshStandardMaterial color="#f3f5f8" roughness={0.4} />
              </mesh>
            </group>
            {[[-0.04, 0.01, 0.14], [-0.08, 0.01, 0.18], [0.01, 0.01, 0.17]].map(([px, py, pz], i) => (
              <mesh key={i} position={[px, py, pz]} rotation={[0, i * 0.9, Math.PI / 2]}>
                <capsuleGeometry args={[0.008, 0.014, 6, 8]} />
                <meshStandardMaterial color="#f6f7fa" roughness={0.35} />
              </mesh>
            ))}
          </group>
        )}

        {/* Optional Legacy Props: Golden House Key + "TABUNGAN" Passbook */}
        {showLegacyProps && (
          <group position={[0, 0.56, 0.04]}>
            <mesh position={[-0.16, 0.018, 0]} rotation={[0, 0.12, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.34, 0.028, 0.22]} />
              <meshStandardMaterial map={bankTex} roughness={0.55} />
            </mesh>
            {/* Golden House Key */}
            <group position={[0.2, 0.02, 0.04]} rotation={[Math.PI / 2, 0, -0.45]}>
              <mesh castShadow>
                <torusGeometry args={[0.045, 0.01, 10, 20]} />
                <meshStandardMaterial color="#f2c44e" metalness={0.86} roughness={0.2} emissive="#f2b830" emissiveIntensity={0.28} />
              </mesh>
              <mesh position={[0, -0.09, 0]}>
                <cylinderGeometry args={[0.009, 0.009, 0.12, 10]} />
                <meshStandardMaterial color="#f2c44e" metalness={0.86} roughness={0.2} />
              </mesh>
              <mesh position={[0.022, -0.125, 0]}>
                <boxGeometry args={[0.036, 0.02, 0.01]} />
                <meshStandardMaterial color="#f2c44e" metalness={0.86} roughness={0.2} />
              </mesh>
            </group>
          </group>
        )}
      </group>
      )}

      {/* Empty Wooden Chair with Raka's Folded Black Hoodie (Cold Grief Beat!) */}
      {showEmptyHoodie && (
        <group position={[1.25, 0, -0.75]} rotation={[0, -0.45, 0]}>
          <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.56, 0.06, 0.54]} />
            <meshStandardMaterial color="#4e3729" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.82, -0.24]} castShadow>
            <boxGeometry args={[0.54, 0.68, 0.06]} />
            <meshStandardMaterial color="#4e3729" roughness={0.65} />
          </mesh>
          {[[-0.22, 0.23, -0.22], [0.22, 0.23, -0.22], [-0.22, 0.23, 0.22], [0.22, 0.23, 0.22]].map(([lx, ly, lz], i) => (
            <mesh key={i} position={[lx, ly, lz]} castShadow>
              <cylinderGeometry args={[0.022, 0.02, 0.46, 10]} />
              <meshStandardMaterial color="#3c291e" roughness={0.7} />
            </mesh>
          ))}
          {/* Raka's Folded Black Hoodie Draped Over Empty Chair */}
          <mesh position={[0, 0.56, 0.02]} scale={[1.1, 0.45, 0.95]} castShadow>
            <boxGeometry args={[0.38, 0.32, 0.36]} />
            <meshStandardMaterial color="#242730" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.56, 0.02]} scale={[1.15, 0.5, 1.0]}>
            <boxGeometry args={[0.38, 0.32, 0.36]} />
            <meshBasicMaterial color="#090a0d" side={THREE.BackSide} />
          </mesh>
        </group>
      )}
    </group>
  );
}
