import { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  createLightPlasterWallTextures,
  createRugFabricTextures,
  createWoodFloorTextures,
} from "../../utils/proceduralTextures";

export type BedroomMood = "warm_day" | "afternoon" | "overcast" | "quiet_dusk" | "warm_night" | "golden_silence";

// Exact known Y top surface of mattress/duvet so Roki rests flush with ZERO floating or clipping!
export const BED_SURFACE_Y = 0.62;

function createCatFrameArt(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 440;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff8ef";
  ctx.fillRect(0, 0, 384, 440);
  // Warm sun circle
  ctx.fillStyle = "#f9dfb6";
  ctx.beginPath();
  ctx.arc(192, 190, 118, 0, Math.PI * 2);
  ctx.fill();
  // Minimalist warm ginger cat silhouette
  ctx.fillStyle = "#e6954c";
  ctx.beginPath();
  ctx.arc(192, 198, 66, 0, Math.PI * 2);
  ctx.fill();
  // Ears
  ctx.beginPath();
  ctx.moveTo(136, 165);
  ctx.lineTo(148, 104);
  ctx.lineTo(182, 146);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(248, 165);
  ctx.lineTo(236, 104);
  ctx.lineTo(202, 146);
  ctx.fill();
  // Cute eyes & smile
  ctx.fillStyle = "#222028";
  ctx.beginPath();
  ctx.arc(168, 192, 8, 0, Math.PI * 2);
  ctx.arc(216, 192, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#4d382c";
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 348, 404);
  ctx.fillStyle = "#5c3f2e";
  ctx.font = "bold 40px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("ROKI", 192, 368);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function MilaBedroomScene({
  mood = "warm_day",
  showFoodBowl = true,
  showFeatherToy = false,
}: {
  mood?: BedroomMood;
  showFoodBowl?: boolean;
  showFeatherToy?: boolean;
}) {
  const wood = useMemo(() => createWoodFloorTextures(3, 3), []);
  const plaster = useMemo(() => createLightPlasterWallTextures(), []);
  const rug = useMemo(() => createRugFabricTextures(), []);
  const catArt = useMemo(() => createCatFrameArt(), []);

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
      catArt.dispose();
    };
  }, [wood, plaster, rug, catArt]);

  const isNight = mood === "warm_night";
  const isDusk = mood === "quiet_dusk";
  const isGolden = mood === "afternoon" || mood === "golden_silence";
  const isOvercast = mood === "overcast";

  const lampOn = isNight || isDusk;
  const lampIntensity = isNight ? 3.2 : isDusk ? 1.85 : 0.0;
  const shadeEmissive = isNight ? 1.3 : isDusk ? 0.85 : 0.05;
  const wallTint = isNight
    ? "#d5ccdc"
    : isDusk
      ? "#ebd8cc"
      : isOvercast
        ? "#e1e6ec"
        : isGolden
          ? "#fff1df"
          : "#fbf4ea";
  const windowGlow = isNight
    ? "#182442"
    : isDusk
      ? "#d4856c"
      : isOvercast
        ? "#c4d0dd"
        : isGolden
          ? "#ffd194"
          : "#cde6ff";

  return (
    <group name="MilaBedroomScene">
      {/* Warm Hardwood PBR Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial
          map={wood.map}
          bumpMap={wood.bumpMap}
          bumpScale={0.015}
          roughnessMap={wood.roughnessMap}
          roughness={0.78}
          color="#c89e76"
        />
      </mesh>

      {/* Soft Woven Bedroom Rug */}
      <mesh position={[0.1, 0.008, 0.35]} receiveShadow>
        <boxGeometry args={[3.4, 0.016, 2.5]} />
        <meshStandardMaterial
          map={rug.map}
          bumpMap={rug.bumpMap}
          bumpScale={0.012}
          roughness={0.94}
          color="#f2dfd4"
        />
      </mesh>

      {/* Back Wall & Side Walls with Light Plaster Texture + Baseboard Molding */}
      <mesh position={[0, 2.1, -2.2]} receiveShadow>
        <boxGeometry args={[10, 4.2, 0.16]} />
        <meshStandardMaterial
          map={plaster.map}
          bumpMap={plaster.bumpMap}
          bumpScale={0.01}
          roughness={0.9}
          color={wallTint}
        />
      </mesh>
      <mesh position={[-3.6, 2.1, 0.4]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[7.2, 4.2, 0.16]} />
        <meshStandardMaterial map={plaster.map} roughness={0.9} color={wallTint} />
      </mesh>
      <mesh position={[3.6, 2.1, 0.4]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[7.2, 4.2, 0.16]} />
        <meshStandardMaterial map={plaster.map} roughness={0.9} color={wallTint} />
      </mesh>
      {/* Cream Wainscoting / Baseboard Trim */}
      <mesh position={[0, 0.11, -2.1]} receiveShadow>
        <boxGeometry args={[9.8, 0.22, 0.06]} />
        <meshStandardMaterial color="#f6efe6" roughness={0.62} />
      </mesh>

      {/* Large Bedroom Window on Back-Right with Pleated Soft Pink-Cream Curtains */}
      <group position={[1.45, 1.72, -2.08]}>
        <mesh>
          <boxGeometry args={[1.65, 1.78, 0.06]} />
          <meshStandardMaterial color="#f5ede4" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[1.46, 1.58]} />
          <meshStandardMaterial
            color={windowGlow}
            emissive={windowGlow}
            emissiveIntensity={isNight ? 0.35 : isGolden ? 1.15 : 0.9}
            roughness={0.18}
          />
        </mesh>
        {/* Mullions */}
        <mesh position={[0, 0, 0.036]}>
          <boxGeometry args={[0.045, 1.62, 0.035]} />
          <meshStandardMaterial color="#f6efe7" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.08, 0.036]}>
          <boxGeometry args={[1.5, 0.045, 0.035]} />
          <meshStandardMaterial color="#f6efe7" roughness={0.55} />
        </mesh>
        {/* Curtain Rod */}
        <mesh position={[0, 0.98, 0.1]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.018, 0.018, 2.15, 12]} />
          <meshStandardMaterial color="#7d5b42" roughness={0.45} metalness={0.35} />
        </mesh>
        {/* Left & Right Pleated Curtains */}
        {[-0.86, 0.86].map((cx, i) => (
          <group key={i} position={[cx, -0.05, 0.1]}>
            {[-0.08, 0, 0.08].map((px, j) => (
              <mesh key={j} position={[px, 0, (j % 2) * 0.025]} castShadow>
                <cylinderGeometry args={[0.052, 0.068, 2.02, 12]} />
                <meshStandardMaterial color="#f2d6db" roughness={0.92} />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* Framed "ROKI" Portrait on Back Wall */}
      <group position={[-0.75, 1.92, -2.09]}>
        <mesh castShadow>
          <boxGeometry args={[0.62, 0.72, 0.045]} />
          <meshStandardMaterial color="#7e5a3e" roughness={0.52} />
        </mesh>
        <mesh position={[0, 0, 0.026]}>
          <planeGeometry args={[0.52, 0.62]} />
          <meshStandardMaterial map={catArt} roughness={0.7} />
        </mesh>
      </group>

      {/* === SCULPTED WOODEN BED (Top mattress surface strictly at Y = BED_SURFACE_Y = 0.62) === */}
      <group position={[-0.45, 0, -0.85]}>
        {/* Wooden Headboard with Sculpted Wood Grain & Recessed Vertical Panel Slats */}
        <mesh position={[0, 0.72, -1.06]} castShadow receiveShadow>
          <boxGeometry args={[1.92, 1.24, 0.09]} />
          <meshStandardMaterial
            map={wood.map}
            bumpMap={wood.bumpMap}
            bumpScale={0.012}
            color="#966846"
            roughness={0.64}
          />
        </mesh>
        {[-0.62, -0.31, 0, 0.31, 0.62].map((sx, idx) => (
          <mesh key={idx} position={[sx, 0.78, -1.01]} castShadow>
            <boxGeometry args={[0.24, 0.92, 0.024]} />
            <meshStandardMaterial map={wood.map} color="#825638" roughness={0.62} />
          </mesh>
        ))}
        <mesh position={[0, 1.36, -1.06]} castShadow>
          <boxGeometry args={[2.0, 0.075, 0.12]} />
          <meshStandardMaterial map={wood.map} color="#784f34" roughness={0.56} />
        </mesh>
        {/* Wooden Bed Base Frame & Corner Legs */}
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.9, 0.24, 2.14]} />
          <meshStandardMaterial map={wood.map} color="#8f6241" roughness={0.64} />
        </mesh>
        {[
          [-0.88, -0.98],
          [0.88, -0.98],
          [-0.88, 0.98],
          [0.88, 0.98],
        ].map(([lx, lz], idx) => (
          <mesh key={idx} position={[lx, 0.1, lz]} castShadow>
            <boxGeometry args={[0.1, 0.2, 0.1]} />
            <meshStandardMaterial color="#6e482e" roughness={0.62} />
          </mesh>
        ))}

        {/* Plush Cream Mattress (top at y=0.58) */}
        <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.78, 0.22, 2.02]} />
          <meshStandardMaterial bumpMap={rug.bumpMap} bumpScale={0.004} color="#f7f1e8" roughness={0.93} />
        </mesh>
        {/* Soft Rose-Peach Quilted Duvet with Subtle Woven Bump (clean warm rose, no dark rug map!) */}
        <mesh position={[0, 0.56, 0.18]} castShadow receiveShadow>
          <boxGeometry args={[1.82, 0.12, 1.62]} />
          <meshStandardMaterial
            bumpMap={rug.bumpMap}
            bumpScale={0.005}
            color="#ebb8c2"
            roughness={0.94}
          />
        </mesh>
        {/* Soft Quilted Fold Ridges on Foot of Bed */}
        <mesh position={[0, 0.624, 0.72]} scale={[1.0, 0.35, 1.0]} castShadow receiveShadow>
          <boxGeometry args={[1.8, 0.06, 0.34]} />
          <meshStandardMaterial bumpMap={rug.bumpMap} bumpScale={0.005} color="#dfa3af" roughness={0.94} />
        </mesh>
        {/* Folded Cream Blanket Accent */}
        <mesh position={[0, 0.58, -0.58]} castShadow receiveShadow>
          <boxGeometry args={[1.81, 0.09, 0.28]} />
          <meshStandardMaterial color="#fdf6ee" roughness={0.93} />
        </mesh>
        {/* Two Fluffy Sculpted Pillows */}
        {[-0.44, 0.44].map((px, i) => (
          <mesh key={i} position={[px, 0.67, -0.78]} rotation={[0.18, 0, 0]} scale={[1.3, 0.52, 0.85]} castShadow receiveShadow>
            <sphereGeometry args={[0.29, 20, 14]} />
            <meshStandardMaterial color="#fff9f2" roughness={0.94} />
          </mesh>
        ))}
      </group>

      {/* Wooden Nightstand + Warm Practical Bedside Lamp */}
      <group position={[-1.82, 0, -1.45]}>
        <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.56, 0.54, 0.48]} />
          <meshStandardMaterial color="#875b3c" roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.62, 0.05, 0.54]} />
          <meshStandardMaterial color="#754d32" roughness={0.56} />
        </mesh>
        {/* Drawer knobs */}
        <mesh position={[0, 0.45, 0.255]}>
          <sphereGeometry args={[0.022, 12, 10]} />
          <meshStandardMaterial color="#d9b25f" roughness={0.35} metalness={0.65} />
        </mesh>
        <mesh position={[0, 0.24, 0.255]}>
          <sphereGeometry args={[0.022, 12, 10]} />
          <meshStandardMaterial color="#d9b25f" roughness={0.35} metalness={0.65} />
        </mesh>
        {/* Bedside Lamp Base & Warm Shade */}
        <mesh position={[0, 0.77, -0.02]} castShadow>
          <cylinderGeometry args={[0.06, 0.088, 0.24, 18]} />
          <meshStandardMaterial color="#e8dcd0" roughness={0.42} />
        </mesh>
        {/* Small Bedside Storybooks Stack */}
        <mesh position={[0.17, 0.665, 0.12]} rotation={[0, 0.18, 0]} castShadow>
          <boxGeometry args={[0.18, 0.036, 0.14]} />
          <meshStandardMaterial color="#6c879e" roughness={0.78} />
        </mesh>
        <mesh position={[0.16, 0.698, 0.11]} rotation={[0, -0.1, 0]} castShadow>
          <boxGeometry args={[0.16, 0.03, 0.13]} />
          <meshStandardMaterial color="#d48c98" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.98, -0.02]} castShadow>
          <cylinderGeometry args={[0.105, 0.17, 0.24, 22]} />
          <meshStandardMaterial
            color="#fff1d8"
            emissive="#ffbe73"
            emissiveIntensity={shadeEmissive}
            roughness={0.82}
          />
        </mesh>
        {lampOn && (
          <pointLight
            position={[0, 0.94, 0.08]}
            intensity={lampIntensity}
            distance={6.5}
            decay={2}
            color="#ffbd72"
          />
        )}
      </group>

      {/* Potted Indoor Plant in Back-Right Corner */}
      <group position={[2.45, 0, -1.65]}>
        <mesh position={[0, 0.2, 0]} castShadow>
          <cylinderGeometry args={[0.17, 0.13, 0.4, 18]} />
          <meshStandardMaterial color="#c87d5e" roughness={0.78} />
        </mesh>
        {[0, 1.1, 2.2, 3.3, 4.4, 5.5].map((ang, idx) => (
          <mesh
            key={idx}
            position={[Math.cos(ang) * 0.14, 0.56 + (idx % 2) * 0.12, Math.sin(ang) * 0.14]}
            rotation={[0.45 * Math.sin(ang), ang, 0.45 * Math.cos(ang)]}
            scale={[0.45, 1.25, 0.18]}
            castShadow
          >
            <sphereGeometry args={[0.18, 12, 10]} />
            <meshStandardMaterial color={idx % 2 === 0 ? "#4e8056" : "#3f6e47"} roughness={0.72} />
          </mesh>
        ))}
      </group>

      {/* Cute Ceramic Cat Food Bowl on Floor */}
      {showFoodBowl && (
        <group position={[0.92, 0.016, 0.72]}>
          <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.12, 0.145, 0.08, 22]} />
            <meshStandardMaterial color="#7aa9c4" roughness={0.32} metalness={0.08} />
          </mesh>
          <mesh position={[0, 0.072, 0]}>
            <cylinderGeometry args={[0.105, 0.105, 0.02, 20]} />
            <meshStandardMaterial color="#8c5a36" roughness={0.9} />
          </mesh>
        </group>
      )}

      {/* Playful Feather Cat Wand Prop */}
      {showFeatherToy && (
        <group position={[0.42, 0.04, 1.02]} rotation={[0, 0.52, 0]}>
          <mesh rotation={[0, 0, Math.PI * 0.48]} castShadow>
            <cylinderGeometry args={[0.009, 0.011, 0.58, 10]} />
            <meshStandardMaterial color="#d49b62" roughness={0.6} />
          </mesh>
          <mesh position={[0.31, 0.02, 0.04]} scale={[1.4, 0.55, 0.75]} castShadow>
            <sphereGeometry args={[0.048, 12, 10]} />
            <meshStandardMaterial color="#f07894" roughness={0.85} />
          </mesh>
        </group>
      )}
    </group>
  );
}
