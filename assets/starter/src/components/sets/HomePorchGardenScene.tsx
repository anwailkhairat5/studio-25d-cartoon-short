import { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  createCobblestonePavingTextures,
  createLightPlasterWallTextures,
  createWoodFloorTextures,
} from "../../utils/proceduralTextures";

function createWelcomeMatTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#b58b60";
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = "#6e4c30";
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, 472, 216);
  ctx.fillStyle = "#4d321c";
  ctx.font = "bold 56px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("WELCOME", 256, 148);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Charming Family Home Front Porch & Sunny Garden Entryway
 * - Used for loyal Roki sitting on the welcome mat waiting for Mila to come home ("menungguku pulang")!
 * - Detailed wood porch deck, paneled front door with brass knob & glass window, terracotta planters,
 *   white garden picket fence, cobblestone garden walkway, and swaying green garden foliage!
 */
export function HomePorchGardenScene({
  deterministicTime = 0,
}: {
  deterministicTime?: number;
}) {
  const wood = useMemo(() => createWoodFloorTextures(3, 2), []);
  const plaster = useMemo(() => createLightPlasterWallTextures(), []);
  const cobble = useMemo(() => createCobblestonePavingTextures(), []);
  const matTex = useMemo(() => createWelcomeMatTexture(), []);

  useEffect(() => {
    return () => {
      wood.map.dispose();
      wood.roughnessMap.dispose();
      wood.bumpMap.dispose();
      plaster.map.dispose();
      plaster.roughnessMap.dispose();
      plaster.bumpMap.dispose();
      cobble.map.dispose();
      cobble.roughnessMap.dispose();
      cobble.bumpMap.dispose();
      matTex.dispose();
    };
  }, [wood, plaster, cobble, matTex]);

  const sway = Math.sin(deterministicTime * 1.2) * 0.03;

  return (
    <group name="HomePorchGardenScene">
      {/* Warm Front Lawn & Cobblestone Garden Path (Y = 0) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, 1.5]} receiveShadow>
        <planeGeometry args={[20, 14]} />
        <meshStandardMaterial color="#7da85c" roughness={0.94} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.85]} receiveShadow>
        <planeGeometry args={[3.4, 5.2]} />
        <meshStandardMaterial
          map={cobble.map}
          bumpMap={cobble.bumpMap}
          bumpScale={0.014}
          roughness={0.86}
          color="#e0d6c8"
        />
      </mesh>

      {/* Raised Timber Front Porch Landing (top flush at Y = 0.02 for door & mat area) */}
      <mesh position={[0, -0.06, -1.1]} receiveShadow>
        <boxGeometry args={[6.4, 0.14, 2.2]} />
        <meshStandardMaterial map={wood.map} color="#9e7452" roughness={0.76} />
      </mesh>

      {/* Cozy Cream-Plaster House Exterior Facade */}
      <mesh position={[0, 2.2, -2.05]} receiveShadow>
        <boxGeometry args={[9.6, 4.4, 0.24]} />
        <meshStandardMaterial
          map={plaster.map}
          bumpMap={plaster.bumpMap}
          bumpScale={0.01}
          color="#f7efe2"
          roughness={0.88}
        />
      </mesh>
      {/* Stone Base Plinth along Exterior Wall */}
      <mesh position={[0, 0.34, -1.91]} receiveShadow>
        <boxGeometry args={[9.6, 0.68, 0.08]} />
        <meshStandardMaterial color="#b9b0a4" roughness={0.88} />
      </mesh>

      {/* Warm Paneled Wooden Front Door with Glass Upper Panes & Brass Handle */}
      <group position={[0.18, 0, -1.88]}>
        {/* Door Frame */}
        <mesh position={[0, 1.18, 0]} castShadow>
          <boxGeometry args={[1.34, 2.36, 0.12]} />
          <meshStandardMaterial color="#fbf6ee" roughness={0.55} />
        </mesh>
        {/* Solid Wood Door Leaf */}
        <mesh position={[0, 1.15, 0.035]} castShadow receiveShadow>
          <boxGeometry args={[1.14, 2.24, 0.06]} />
          <meshStandardMaterial map={wood.map} color="#825538" roughness={0.62} />
        </mesh>
        {/* Upper Frosted Warm Door Window */}
        <mesh position={[0, 1.62, 0.07]}>
          <planeGeometry args={[0.74, 0.66]} />
          <meshStandardMaterial color="#ffebd0" emissive="#ffd191" emissiveIntensity={0.55} roughness={0.2} />
        </mesh>
        <mesh position={[0, 1.62, 0.076]}>
          <boxGeometry args={[0.04, 0.68, 0.02]} />
          <meshStandardMaterial color="#73482e" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.62, 0.076]}>
          <boxGeometry args={[0.76, 0.04, 0.02]} />
          <meshStandardMaterial color="#73482e" roughness={0.6} />
        </mesh>
        {/* Brass Door Handle */}
        <mesh position={[0.42, 1.06, 0.1]}>
          <sphereGeometry args={[0.038, 14, 14]} />
          <meshStandardMaterial color="#dfb85b" roughness={0.28} metalness={0.8} />
        </mesh>
        {/* Warm Porch Wall Lantern Sconce */}
        <group position={[-0.86, 1.85, 0.08]}>
          <mesh>
            <boxGeometry args={[0.14, 0.24, 0.14]} />
            <meshStandardMaterial color="#2b2e36" roughness={0.45} metalness={0.6} />
          </mesh>
          <mesh position={[0, -0.02, 0.02]}>
            <sphereGeometry args={[0.065, 12, 10]} />
            <meshStandardMaterial color="#fff3d6" emissive="#ffc773" emissiveIntensity={1.2} />
          </mesh>
        </group>
      </group>

      {/* Woven "WELCOME" Doormat right in front of Front Door! */}
      <mesh position={[0.18, 0.02, -0.78]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1.08, 0.58]} />
        <meshStandardMaterial map={matTex} roughness={0.95} />
      </mesh>

      {/* Flanking Terracotta Flowering Planters */}
      {[-0.95, 1.32].map((px, idx) => (
        <group key={idx} position={[px, 0.01, -1.35]}>
          <mesh position={[0, 0.18, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.13, 0.36, 18]} />
            <meshStandardMaterial color="#c47452" roughness={0.8} />
          </mesh>
          <group position={[0, 0.42, 0]} rotation={[0, 0, sway * (idx === 0 ? 1 : -1)]}>
            <mesh castShadow>
              <sphereGeometry args={[0.24, 14, 12]} />
              <meshStandardMaterial color="#4e8246" roughness={0.88} />
            </mesh>
            {[-0.1, 0.08, 0.0].map((bx, j) => (
              <mesh key={j} position={[bx, 0.15, 0.12 - j * 0.06]}>
                <sphereGeometry args={[0.048, 10, 8]} />
                <meshStandardMaterial color={idx === 0 ? "#f296ae" : "#ffd270"} roughness={0.72} />
              </mesh>
            ))}
          </group>
        </group>
      ))}

      {/* Cozy Side Window with Warm Curtains (Back-Left) */}
      <group position={[-2.05, 1.68, -1.91]}>
        <mesh>
          <boxGeometry args={[1.28, 1.32, 0.08]} />
          <meshStandardMaterial color="#faf4ea" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0, 0.045]}>
          <planeGeometry args={[1.12, 1.16]} />
          <meshStandardMaterial color="#ffe8c8" emissive="#ffd496" emissiveIntensity={0.48} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0, 0.055]}>
          <boxGeometry args={[0.04, 1.18, 0.025]} />
          <meshStandardMaterial color="#faf4ea" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0, 0.055]}>
          <boxGeometry args={[1.14, 0.04, 0.025]} />
          <meshStandardMaterial color="#faf4ea" roughness={0.55} />
        </mesh>
      </group>

      {/* White Wooden Garden Picket Fence along Left & Right Edges */}
      {[-2.8, 2.8].map((fx, side) => (
        <group key={side} position={[fx, 0, 0.4]} rotation={[0, side === 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
          <mesh position={[0, 0.35, 0]}>
            <boxGeometry args={[3.6, 0.06, 0.04]} />
            <meshStandardMaterial color="#f5f2ec" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.72, 0]}>
            <boxGeometry args={[3.6, 0.06, 0.04]} />
            <meshStandardMaterial color="#f5f2ec" roughness={0.7} />
          </mesh>
          {[-1.5, -1.0, -0.5, 0, 0.5, 1.0, 1.5].map((px, i) => (
            <mesh key={i} position={[px, 0.48, 0.02]} castShadow>
              <boxGeometry args={[0.12, 0.94, 0.035]} />
              <meshStandardMaterial color="#f7f4ee" roughness={0.72} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
