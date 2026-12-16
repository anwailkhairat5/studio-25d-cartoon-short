import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { SculptedLilyCluster } from "../props/RealisticRoseBouquet";

function createHeadstoneTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 640;
  const ctx = c.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, 640);
  grad.addColorStop(0, "#8f98a6");
  grad.addColorStop(1, "#606a78");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 640);

  for (let i = 0; i < 2800; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.045)" : "rgba(10,14,22,0.07)";
    ctx.fillRect((i * 173) % 512, (i * 293) % 640, 3, 3);
  }

  ctx.strokeStyle = "rgba(28, 34, 44, 0.62)";
  ctx.lineWidth = 8;
  ctx.strokeRect(38, 52, 436, 536);
  ctx.strokeStyle = "rgba(210, 220, 232, 0.25)";
  ctx.lineWidth = 3;
  ctx.strokeRect(52, 66, 408, 508);

  ctx.fillStyle = "#1d232d";
  ctx.textAlign = "center";
  ctx.font = "italic 600 32px Georgia, serif";
  ctx.fillText("Dalam Kenangan", 256, 185);

  ctx.font = "bold 56px Georgia, serif";
  ctx.fillText("RAKA", 256, 282);

  ctx.strokeStyle = "rgba(28, 34, 44, 0.65)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(132, 326);
  ctx.lineTo(380, 326);
  ctx.stroke();

  ctx.font = "italic 500 28px Georgia, serif";
  ctx.fillText("Cinta yang abadi", 256, 392);
  ctx.fillText("hidup selamanya", 256, 434);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Layered Sculpted Cypress / Memorial Pine Tree (multi-tiered foliage, NOT a single cone!)
 */
function LayeredCypressTree({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.19, 1.45, 10]} />
        <meshStandardMaterial color="#3b2f26" roughness={0.92} />
      </mesh>
      <mesh position={[0, 1.65, 0]} castShadow>
        <coneGeometry args={[0.92, 1.7, 12]} />
        <meshStandardMaterial color="#223e37" roughness={0.88} />
      </mesh>
      <mesh position={[0, 2.55, 0]} castShadow>
        <coneGeometry args={[0.74, 1.65, 12]} />
        <meshStandardMaterial color="#2a4b42" roughness={0.86} />
      </mesh>
      <mesh position={[0, 3.4, 0]} castShadow>
        <coneGeometry args={[0.52, 1.45, 12]} />
        <meshStandardMaterial color="#31564c" roughness={0.84} />
      </mesh>
    </group>
  );
}

/**
 * Rich Atmospheric Rainy Twilight Memorial Park & Cemetery (Act 6 Climax):
 * - Layered depth: foreground ferns & wet cobble curbs, classical stepped granite monument + sculpted white lilies,
 *   neighboring obelisks/crosses/headstones, Victorian wrought-iron streetlamps, stone gate pillars,
 *   multi-tiered cypress trees, low twilight mist, and deterministic gentle rain!
 */
export function CemeteryTwilightScene({
  storyTime = 0,
  goldenBreakthrough = 0,
}: {
  storyTime?: number;
  goldenBreakthrough?: number;
}) {
  const stoneTex = useMemo(() => createHeadstoneTexture(), []);
  useEffect(() => () => stoneTex.dispose(), [stoneTex]);

  const rainDrops = useMemo(() => {
    const arr: Array<{ x: number; z: number; offset: number; speed: number; len: number }> = [];
    for (let i = 0; i < 72; i++) {
      const seed = i * 97.31;
      arr.push({
        x: ((Math.sin(seed) * 0.5 + 0.5) * 7.4) - 3.7,
        z: ((Math.cos(seed * 1.7) * 0.5 + 0.5) * 6.8) - 3.4,
        offset: (i * 0.173) % 1.0,
        speed: 1.55 + (i % 5) * 0.22,
        len: 0.22 + (i % 3) * 0.07,
      });
    }
    return arr;
  }, []);

  return (
    <group name="CemeteryTwilightScene">
      {/* Soft Overhead Twilight Moonlight Wash so entire memorial park reads with rich cinematic depth */}
      <pointLight position={[-0.8, 5.4, -1.0]} intensity={3.8} distance={20} decay={1.25} color="#9bc0f0" />

      {/* Damp Mossy Rolling Memorial Park Lawn */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[32, 32]} />
        <meshStandardMaterial color="#2a4239" roughness={0.9} />
      </mesh>

      {/* Wet Cobblestone Walkway + Carved Low Stone Border Curbs */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <group key={i} position={[0, 0.015, 0.35 + i * 0.66]}>
          <mesh receiveShadow>
            <boxGeometry args={[1.05, 0.032, 0.56]} />
            <meshStandardMaterial color="#526073" roughness={0.42} metalness={0.18} />
          </mesh>
          {/* Left & Right Carved Path Curbs */}
          <mesh position={[-0.62, 0.04, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.14, 0.09, 0.62]} />
            <meshStandardMaterial color="#687689" roughness={0.72} />
          </mesh>
          <mesh position={[0.62, 0.04, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.14, 0.09, 0.62]} />
            <meshStandardMaterial color="#687689" roughness={0.72} />
          </mesh>
        </group>
      ))}

      {/* ================= HERO STEPPED GRANITE MEMORIAL MONUMENT ================= */}
      <group position={[0, 0, -0.82]}>
        {/* Outer Carved Stone Plot Kerb */}
        <mesh position={[0, 0.09, 0.36]} castShadow receiveShadow>
          <boxGeometry args={[1.32, 0.18, 1.48]} />
          <meshStandardMaterial color="#4e5866" roughness={0.78} />
        </mesh>
        {/* Inner Mossy Grass Grave Bed */}
        <mesh position={[0, 0.19, 0.36]} receiveShadow>
          <boxGeometry args={[1.06, 0.04, 1.22]} />
          <meshStandardMaterial color="#23382c" roughness={0.94} />
        </mesh>

        {/* Two-Step Carved Granite Plinth */}
        <mesh position={[0, 0.18, -0.34]} castShadow receiveShadow>
          <boxGeometry args={[1.24, 0.2, 0.5]} />
          <meshStandardMaterial color="#586373" roughness={0.74} />
        </mesh>
        <mesh position={[0, 0.34, -0.34]} castShadow receiveShadow>
          <boxGeometry args={[1.06, 0.16, 0.38]} />
          <meshStandardMaterial color="#677385" roughness={0.7} />
        </mesh>

        {/* Sculpted Classical Headstone Tablet + Fluted Side Pilasters + Arch Cornice */}
        <mesh position={[0, 0.96, -0.35]} castShadow receiveShadow>
          <boxGeometry args={[0.88, 1.12, 0.24]} />
          <meshStandardMaterial color="#717d8f" roughness={0.7} />
        </mesh>
        {[-0.46, 0.46].map((px, i) => (
          <mesh key={i} position={[px, 0.96, -0.34]} castShadow>
            <boxGeometry args={[0.1, 1.14, 0.28]} />
            <meshStandardMaterial color="#626d7d" roughness={0.72} />
          </mesh>
        ))}
        {/* Rounded Arch Top + Cornice Molding (seated cleanly behind front marble plaque!) */}
        <mesh position={[0, 1.52, -0.35]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.45, 0.45, 0.22, 28]} />
          <meshStandardMaterial color="#717d8f" roughness={0.7} />
        </mesh>
        <mesh position={[0, 1.52, -0.23]}>
          <torusGeometry args={[0.44, 0.025, 8, 28, Math.PI]} />
          <meshStandardMaterial color="#8793a6" roughness={0.62} />
        </mesh>

        {/* Crisp Engraved Marble Plaque seated cleanly in front of stone tablet & arch */}
        <mesh position={[0, 0.98, -0.215]}>
          <planeGeometry args={[0.74, 0.94]} />
          <meshStandardMaterial map={stoneTex} roughness={0.72} />
        </mesh>

        {/* Sculpted White Memorial Lilies & Deep Red Remembrance Rose (NO white spheres!) */}
        <SculptedLilyCluster position={[0.0, 0.22, 0.04]} scale={1.15} />
      </group>

      {/* ================= VICTORIAN WROUGHT-IRON PATH LANTERNS (WARM GOLDEN BOKEH!) ================= */}
      {[
        [-1.58, 0, -0.68],
        [1.58, 0, -0.68],
        [-2.45, 0, -2.95],
        [2.45, 0, -2.95],
        [0.0, 0, -4.8],
      ].map(([lx, ly, lz], idx) => (
        <group key={idx} position={[lx, ly, lz]}>
          {/* Carved Stone Lantern Base */}
          <mesh position={[0, 0.16, 0]} castShadow>
            <boxGeometry args={[0.28, 0.32, 0.28]} />
            <meshStandardMaterial color="#48515e" roughness={0.78} />
          </mesh>
          {/* Tapered Wrought-Iron Lamp Post */}
          <mesh position={[0, 0.92, 0]} castShadow>
            <cylinderGeometry args={[0.042, 0.068, 1.28, 10]} />
            <meshStandardMaterial color="#212630" metalness={0.65} roughness={0.38} />
          </mesh>
          {/* Glowing Glass Lantern Housing + Cap */}
          <mesh position={[0, 1.68, 0]}>
            <cylinderGeometry args={[0.14, 0.1, 0.28, 6]} />
            <meshStandardMaterial
              color="#ffe4ad"
              emissive="#ffbb5c"
              emissiveIntensity={1.68}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, 1.9, 0]} castShadow>
            <coneGeometry args={[0.2, 0.18, 6]} />
            <meshStandardMaterial color="#212630" metalness={0.6} roughness={0.4} />
          </mesh>
          {idx < 4 && (
            <pointLight
              position={[0, 1.62, 0.15]}
              intensity={(idx < 2 ? 3.5 : 2.6) + goldenBreakthrough * 0.9}
              distance={8.0}
              decay={1.45}
              color="#ffc575"
            />
          )}
        </group>
      ))}

      {/* ================= VARIED SURROUNDING MEMORIAL MONUMENTS (OBELISKS, ARCHES, CROSSES) ================= */}
      {/* Classical Stone Obelisk Left */}
      <group position={[-2.5, 0, -2.2]}>
        <mesh position={[0, 0.25, 0]} castShadow>
          <boxGeometry args={[0.68, 0.5, 0.68]} />
          <meshStandardMaterial color="#58667a" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.15, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.26, 1.45, 4]} />
          <meshStandardMaterial color="#65758b" roughness={0.78} />
        </mesh>
      </group>
      {/* Carved Stone Cross Right */}
      <group position={[2.6, 0, -2.4]}>
        <mesh position={[0, 0.2, 0]} castShadow>
          <boxGeometry args={[0.62, 0.4, 0.45]} />
          <meshStandardMaterial color="#5a687c" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.05, 0]} castShadow>
          <boxGeometry args={[0.16, 1.35, 0.14]} />
          <meshStandardMaterial color="#697990" roughness={0.78} />
        </mesh>
        <mesh position={[0, 1.32, 0]} castShadow>
          <boxGeometry args={[0.66, 0.15, 0.14]} />
          <meshStandardMaterial color="#697990" roughness={0.78} />
        </mesh>
      </group>
      {/* Distant Arched Headstones */}
      {[
        [-1.7, 0, -4.1],
        [1.8, 0, -4.2],
        [-3.3, 0, -4.6],
        [3.4, 0, -4.5],
      ].map(([gx, gy, gz], idx) => (
        <group key={idx} position={[gx, gy, gz]}>
          <mesh position={[0, 0.48, 0]} castShadow>
            <boxGeometry args={[0.56, 0.96, 0.16]} />
            <meshStandardMaterial color="#546377" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.96, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.28, 0.28, 0.16, 14]} />
            <meshStandardMaterial color="#546377" roughness={0.82} />
          </mesh>
        </group>
      ))}

      {/* Multi-Tiered Cypress & Memorial Pine Silhouette Framing */}
      <LayeredCypressTree position={[-3.6, 0, -3.1]} scale={1.12} />
      <LayeredCypressTree position={[3.5, 0, -3.3]} scale={1.2} />
      <LayeredCypressTree position={[-2.3, 0, -6.2]} scale={1.38} />
      <LayeredCypressTree position={[2.6, 0, -6.0]} scale={1.28} />
      <LayeredCypressTree position={[0.2, 0, -7.2]} scale={1.45} />

      {/* Ornate Wrought-Iron Perimeter Fence + Stone Pillars */}
      <group position={[0, 0, -5.6]}>
        <mesh position={[0, 1.25, 0]}>
          <boxGeometry args={[14, 0.06, 0.06]} />
          <meshStandardMaterial color="#1d222b" metalness={0.55} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.35, 0]}>
          <boxGeometry args={[14, 0.06, 0.06]} />
          <meshStandardMaterial color="#1d222b" metalness={0.55} roughness={0.55} />
        </mesh>
        {[-4.5, -1.5, 1.5, 4.5].map((px, i) => (
          <mesh key={i} position={[px, 0.85, 0]} castShadow>
            <boxGeometry args={[0.38, 1.7, 0.38]} />
            <meshStandardMaterial color="#424c5c" roughness={0.8} />
          </mesh>
        ))}
        {Array.from({ length: 29 }).map((_, i) => (
          <mesh key={i} position={[-7 + i * 0.5, 0.72, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 1.48, 6]} />
            <meshStandardMaterial color="#1d222b" metalness={0.55} roughness={0.55} />
          </mesh>
        ))}
      </group>

      {/* Subtle Low Atmospheric Twilight Ground Mist */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.22, -2.5]}>
        <planeGeometry args={[16, 10]} />
        <meshBasicMaterial color="#4f6c96" transparent opacity={0.11} depthWrite={false} />
      </mesh>

      {/* Deterministic Falling Twilight Drizzle Rain Streaks */}
      <group name="TwilightRain">
        {rainDrops.map((drop, i) => {
          const y = 4.6 - ((storyTime * drop.speed + drop.offset) % 1.0) * 4.8;
          return (
            <mesh key={i} position={[drop.x, y, drop.z]} rotation={[0, 0, -0.06]}>
              <cylinderGeometry args={[0.004, 0.004, drop.len, 4]} />
              <meshBasicMaterial color="#9fc2e8" transparent opacity={0.32 * (1 - goldenBreakthrough * 0.5)} />
            </mesh>
          );
        })}
      </group>

      {/* Final Emotional Warm Golden Sky Ray Breaking Gently Over Mila & Grave */}
      {goldenBreakthrough > 0.02 && (
        <group position={[0, 2.6, -0.4]}>
          <pointLight
            position={[0.6, 1.4, 0.8]}
            intensity={goldenBreakthrough * 4.8}
            distance={9}
            color="#ffd38c"
          />
          <mesh rotation={[0.15, 0, -0.22]}>
            <cylinderGeometry args={[0.45, 1.55, 5.4, 24, 1, true]} />
            <meshBasicMaterial
              color="#ffe0a6"
              transparent
              opacity={goldenBreakthrough * 0.14}
              side={THREE.DoubleSide}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}
