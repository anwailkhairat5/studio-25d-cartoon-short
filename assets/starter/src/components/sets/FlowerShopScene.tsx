import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RealisticRoseBouquet, SculptedRoseBloom } from "../props/RealisticRoseBouquet";
import {
  createCobblestonePavingTextures,
  createLimestoneAshlarTextures,
} from "../../utils/proceduralTextures";

function createFloristSignTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 192;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#1b392a";
  ctx.fillRect(0, 0, 768, 192);
  ctx.strokeStyle = "#e8c474";
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 740, 164);
  ctx.fillStyle = "#fff5de";
  ctx.font = "bold 62px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("TOKO BUNGA SENJA", 384, 118);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Rich, Living Parisian-Style Florist Boutique Corner (S02 "Ada yang memberi bunga"):
 * - Recessed 3D display window with interior wood shelves, ceramic vases, glowing Edison pendant bulbs & mullion lattice
 *   (NO flat pale yellow background!)
 * - Textured cobblestone sidewalk & limestone facade
 * - Tiered cedar display carts + hanging wrought-iron blooming flower baskets + sculpted bouquets
 */
export function FlowerShopScene() {
  const signTex = useMemo(() => createFloristSignTexture(), []);
  const cobble = useMemo(() => createCobblestonePavingTextures(5, 5), []);
  const stone = useMemo(() => createLimestoneAshlarTextures(4, 3), []);

  useEffect(() => {
    return () => {
      signTex.dispose();
      cobble.map.dispose();
      cobble.roughnessMap.dispose();
      cobble.bumpMap.dispose();
      stone.map.dispose();
      stone.roughnessMap.dispose();
      stone.bumpMap.dispose();
    };
  }, [signTex, cobble, stone]);

  return (
    <group name="FlowerShopScene">
      {/* Textured Warm Cobblestone Boutique Sidewalk */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial
          map={cobble.map}
          bumpMap={cobble.bumpMap}
          bumpScale={0.025}
          color="#cfc2b2"
          roughness={0.82}
        />
      </mesh>
      {/* Stone Curb */}
      <mesh position={[0, 0.05, 2.35]} receiveShadow>
        <boxGeometry args={[18, 0.1, 0.36]} />
        <meshStandardMaterial color="#b5a899" roughness={0.76} />
      </mesh>

      {/* Cream Limestone & Sage-Green Timber Florist Boutique Facade */}
      <group position={[0, 0, -2.05]}>
        <mesh position={[0, 2.4, -0.55]} castShadow receiveShadow>
          <boxGeometry args={[8.4, 4.9, 0.7]} />
          <meshStandardMaterial
            map={stone.map}
            bumpMap={stone.bumpMap}
            bumpScale={0.018}
            color="#f2e6d6"
            roughness={0.76}
          />
        </mesh>

        {/* Sage-Green Paneled Lower Wainscoting */}
        <mesh position={[0, 0.56, -0.14]} castShadow receiveShadow>
          <boxGeometry args={[8.4, 1.12, 0.14]} />
          <meshStandardMaterial color="#2b523d" roughness={0.72} />
        </mesh>
        {[-3.0, -2.0, -1.0, 0, 1.0, 2.0, 3.0].map((px, i) => (
          <mesh key={i} position={[px, 0.56, -0.05]}>
            <boxGeometry args={[0.07, 0.94, 0.05]} />
            <meshStandardMaterial color="#38684e" roughness={0.68} />
          </mesh>
        ))}

        {/* ================= RECESSED 3D BOUTIQUE DISPLAY WINDOW (RICH INTERIOR DEPTH!) ================= */}
        <group position={[0, 1.88, -0.12]}>
          {/* Outer Forest-Green Timber Frame */}
          <mesh position={[-1.78, 0, 0.08]}>
            <boxGeometry args={[0.16, 1.92, 0.24]} />
            <meshStandardMaterial color="#234030" roughness={0.62} />
          </mesh>
          <mesh position={[1.78, 0, 0.08]}>
            <boxGeometry args={[0.16, 1.92, 0.24]} />
            <meshStandardMaterial color="#234030" roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.94, 0.08]}>
            <boxGeometry args={[3.72, 0.16, 0.24]} />
            <meshStandardMaterial color="#234030" roughness={0.62} />
          </mesh>
          <mesh position={[0, -0.94, 0.08]}>
            <boxGeometry args={[3.72, 0.16, 0.26]} />
            <meshStandardMaterial color="#234030" roughness={0.62} />
          </mesh>

          {/* Warm Cozy Recessed Boutique Interior Wall */}
          <mesh position={[0, 0, -0.34]}>
            <planeGeometry args={[3.44, 1.76]} />
            <meshStandardMaterial color="#593f2d" roughness={0.85} />
          </mesh>
          {/* Interior Wooden Display Shelves Filled with Ceramic Vases & Colorful Blooms */}
          {[-0.36, 0.2].map((sy, si) => (
            <group key={si} position={[0, sy, -0.2]}>
              <mesh>
                <boxGeometry args={[3.28, 0.06, 0.26]} />
                <meshStandardMaterial color="#875d3f" roughness={0.68} />
              </mesh>
              {[-1.15, -0.58, 0.0, 0.58, 1.15].map((vx, vi) => (
                <group key={vi} position={[vx, 0.16, 0.02]}>
                  <mesh>
                    <cylinderGeometry args={[0.075, 0.095, 0.24, 12]} />
                    <meshStandardMaterial
                      color={["#e2d4be", "#b85d48", "#4d7463", "#e8c88c", "#d6a498"][(vi + si) % 5]}
                      roughness={0.42}
                    />
                  </mesh>
                  <SculptedRoseBloom
                    position={[0, 0.16, 0.02]}
                    color={["#d9384e", "#f4a65a", "#f28aa6", "#9f78d4", "#e84a5f"][(vi + si) % 5]}
                    scale={1.35}
                  />
                </group>
              ))}
            </group>
          ))}
          {/* 3 Warm Glowing Hanging Edison Pendant Bulbs Inside Boutique Window */}
          {[-0.95, 0.0, 0.95].map((bx, i) => (
            <group key={i} position={[bx, 0.62, -0.08]}>
              <mesh position={[0, 0.16, 0]}>
                <cylinderGeometry args={[0.008, 0.008, 0.3, 6]} />
                <meshStandardMaterial color="#232220" />
              </mesh>
              <mesh>
                <sphereGeometry args={[0.072, 12, 10]} />
                <meshStandardMaterial
                  color="#fff0c6"
                  emissive="#ffc266"
                  emissiveIntensity={1.65}
                  toneMapped={false}
                />
              </mesh>
            </group>
          ))}
          {/* Warm Boutique Interior Spill Light */}
          <pointLight position={[0, 0.3, 0.22]} intensity={2.6} distance={6.5} decay={1.6} color="#ffc97a" />

          {/* Crisp Mullion Window Dividers + Subtle Translucent Glass Pane */}
          {[-0.86, 0.0, 0.86].map((mx, i) => (
            <mesh key={i} position={[mx, 0, 0.12]}>
              <boxGeometry args={[0.045, 1.76, 0.04]} />
              <meshStandardMaterial color="#254232" roughness={0.6} />
            </mesh>
          ))}
          <mesh position={[0, 0.05, 0.12]}>
            <boxGeometry args={[3.44, 0.045, 0.04]} />
            <meshStandardMaterial color="#254232" roughness={0.6} />
          </mesh>
        </group>

        {/* Hanging Florist Signboard */}
        <mesh position={[0, 3.24, 0.08]} castShadow>
          <boxGeometry args={[2.9, 0.68, 0.09]} />
          <meshStandardMaterial map={signTex} roughness={0.5} />
        </mesh>

        {/* Striped Sage & Cream Boutique Awning */}
        <group position={[0, 2.8, 0.48]} rotation={[0.38, 0, 0]}>
          {[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map((ax, i) => (
            <mesh key={i} position={[ax, 0, 0]} castShadow>
              <boxGeometry args={[0.6, 0.06, 1.18]} />
              <meshStandardMaterial color={i % 2 === 0 ? "#2c5a41" : "#faf3e6"} roughness={0.82} />
            </mesh>
          ))}
        </group>

        {/* Hanging Wrought-Iron Flower Baskets Flanking the Window */}
        {[-2.15, 2.15].map((bx, i) => (
          <group key={i} position={[bx, 2.22, 0.25]}>
            <mesh position={[0, 0.16, -0.14]} rotation={[0.3, 0, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 0.38, 6]} />
              <meshStandardMaterial color="#1f2328" metalness={0.65} roughness={0.38} />
            </mesh>
            <mesh castShadow>
              <cylinderGeometry args={[0.2, 0.12, 0.18, 12]} />
              <meshStandardMaterial color="#5c3e2a" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.08, 0]} scale={[1.25, 0.72, 1.25]}>
              <dodecahedronGeometry args={[0.2, 1]} />
              <meshStandardMaterial color="#2a5d36" roughness={0.84} />
            </mesh>
            <SculptedRoseBloom position={[-0.09, 0.18, 0.09]} color="#e84b68" scale={1.45} />
            <SculptedRoseBloom position={[0.09, 0.19, 0.07]} color="#f5a858" scale={1.4} />
            <SculptedRoseBloom position={[0.0, 0.22, -0.05]} color="#f28aa6" scale={1.5} />
          </group>
        ))}

        {/* Wooden Tiered Flower Display Carts with Real Sculpted Bouquets! */}
        {[-1.55, 1.55].map((dx, idx) => (
          <group key={idx} position={[dx, 0, 0.52]}>
            <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.18, 0.76, 0.62]} />
              <meshStandardMaterial color="#6e4a31" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.88, -0.14]} castShadow>
              <boxGeometry args={[1.1, 0.24, 0.34]} />
              <meshStandardMaterial color="#7d563a" roughness={0.75} />
            </mesh>
            {[-0.32, 0.32].map((bx, bi) => (
              <group key={bi} position={[bx, 0.92, 0.08]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.14, 0.11, 0.3, 16]} />
                  <meshStandardMaterial color="#8f9aa3" metalness={0.55} roughness={0.42} />
                </mesh>
                <RealisticRoseBouquet position={[0, 0.14, 0]} scale={0.78} rotation={[0.08, bi * 1.1, 0]} />
              </group>
            ))}
          </group>
        ))}

        {/* Warm Brass Boutique Wall Lanterns */}
        {[-2.25, 2.25].map((lx, i) => (
          <group key={i} position={[lx, 2.66, 0.16]}>
            <mesh>
              <sphereGeometry args={[0.11, 12, 10]} />
              <meshStandardMaterial color="#fff0c8" emissive="#ffc86e" emissiveIntensity={1.65} toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
