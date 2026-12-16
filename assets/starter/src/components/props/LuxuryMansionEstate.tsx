import { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  createCobblestonePavingTextures,
  createLimestoneAshlarTextures,
  createSlateRoofTileTextures,
} from "../../utils/proceduralTextures";
import { SculptedRoseBloom } from "./RealisticRoseBouquet";

/**
 * Living Animated 3-Tier Classical Marble Courtyard Fountain:
 * - Sculpted LatheGeometry basin & multi-tier column
 * - 6 shimmering parabolic water jets cascading from top finial -> mid bowl -> basin
 * - Animated concentric water ripples & subtle foam rings driven by storyTime!
 */
function LivingMarbleFountain({
  position,
  storyTime = 0,
}: {
  position: [number, number, number];
  storyTime?: number;
}) {
  const basinGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(1.12, 0.0),
      new THREE.Vector2(1.18, 0.14),
      new THREE.Vector2(1.24, 0.38),
      new THREE.Vector2(1.34, 0.46),
      new THREE.Vector2(1.16, 0.46),
      new THREE.Vector2(1.08, 0.22),
      new THREE.Vector2(0.0, 0.22),
    ];
    return new THREE.LatheGeometry(pts, 36);
  }, []);

  const tierGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.3, 0.0),
      new THREE.Vector2(0.2, 0.24),
      new THREE.Vector2(0.15, 0.58),
      new THREE.Vector2(0.66, 0.74),
      new THREE.Vector2(0.72, 0.83),
      new THREE.Vector2(0.56, 0.83),
      new THREE.Vector2(0.15, 0.74),
      new THREE.Vector2(0.11, 1.08),
      new THREE.Vector2(0.38, 1.19),
      new THREE.Vector2(0.41, 1.26),
      new THREE.Vector2(0.07, 1.26),
      new THREE.Vector2(0.0, 1.44),
    ];
    return new THREE.LatheGeometry(pts, 32);
  }, []);

  const upperJetGeo = useMemo(() => {
    const c = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.02, 1.62, 0),
      new THREE.Vector3(0.34, 1.72, 0),
      new THREE.Vector3(0.54, 1.02, 0)
    );
    return new THREE.TubeGeometry(c, 16, 0.018, 8, false);
  }, []);

  const lowerJetGeo = useMemo(() => {
    const c = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.58, 1.0, 0),
      new THREE.Vector3(0.84, 0.94, 0),
      new THREE.Vector3(0.95, 0.36, 0)
    );
    return new THREE.TubeGeometry(c, 16, 0.02, 8, false);
  }, []);

  useEffect(() => {
    return () => {
      basinGeo.dispose();
      tierGeo.dispose();
      upperJetGeo.dispose();
      lowerJetGeo.dispose();
    };
  }, [basinGeo, tierGeo, upperJetGeo, lowerJetGeo]);

  const pulse = 1.0 + Math.sin(storyTime * 4.2) * 0.04;
  const ripple1 = 0.52 + ((storyTime * 0.35) % 0.52);
  const ripple2 = 0.52 + ((storyTime * 0.35 + 0.26) % 0.52);

  return (
    <group position={position} name="LivingMarbleFountain">
      {/* Carved Octagonal Marble Base Plinth */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.45, 1.52, 0.08, 8]} />
        <meshStandardMaterial color="#e0d6c6" roughness={0.58} />
      </mesh>
      <mesh geometry={basinGeo} position={[0, 0.06, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#efe8dc" roughness={0.44} />
      </mesh>
      <mesh geometry={tierGeo} position={[0, 0.26, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#f6f0e5" roughness={0.4} />
      </mesh>

      {/* Sparkling Translucent Aqua Basin Water */}
      <mesh position={[0, 0.43, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[1.15, 36]} />
        <meshPhysicalMaterial
          color="#4ab4d4"
          roughness={0.07}
          metalness={0.14}
          clearcoat={1.0}
          emissive="#2d88a8"
          emissiveIntensity={0.28}
        />
      </mesh>
      {/* Mid-Tier Pool Water */}
      <mesh position={[0, 1.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.6, 24]} />
        <meshPhysicalMaterial color="#58c2e0" roughness={0.08} clearcoat={1.0} emissive="#3a98b8" emissiveIntensity={0.25} />
      </mesh>

      {/* Animated Concentric Expanding Water Ripples */}
      {[ripple1, ripple2].map((rad, i) => (
        <mesh key={i} position={[0, 0.438, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[rad, rad + 0.032, 32]} />
          <meshBasicMaterial
            color="#e8fbff"
            transparent
            opacity={Math.max(0.05, (1.04 - rad) * 0.65)}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* 6 Parabolic Cascading Water Arcs + Sparkling Splash Foam */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const ang = (i / 6) * Math.PI * 2;
        return (
          <group key={i} rotation={[0, ang, 0]}>
            <mesh geometry={upperJetGeo} scale={[1, pulse, 1]}>
              <meshPhysicalMaterial
                color="#ddf8ff"
                roughness={0.05}
                transparent
                opacity={0.78}
                emissive="#9be8ff"
                emissiveIntensity={0.35}
              />
            </mesh>
            <mesh geometry={lowerJetGeo} scale={[1, pulse, 1]}>
              <meshPhysicalMaterial
                color="#d8f6ff"
                roughness={0.05}
                transparent
                opacity={0.72}
                emissive="#90e2ff"
                emissiveIntensity={0.3}
              />
            </mesh>
            {/* White Splash Foam Cluster in Basin */}
            <mesh position={[0.94, 0.445, 0]} scale={[1.1, 0.38, 1.1]}>
              <sphereGeometry args={[0.075 + Math.sin(storyTime * 6 + i) * 0.012, 10, 8]} />
              <meshBasicMaterial color="#effcff" transparent opacity={0.72} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
      {/* Top Plume Crown */}
      <mesh position={[0, 1.72, 0]} scale={[0.9, 1.35 * pulse, 0.9]}>
        <sphereGeometry args={[0.07, 12, 10]} />
        <meshBasicMaterial color="#ebfbff" transparent opacity={0.82} depthWrite={false} />
      </mesh>
    </group>
  );
}

/**
 * Ornate Classical Stone Urn Planter Overflowing with Sculpted Roses
 */
function ClassicalRoseUrn({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.42, 0.24, 0.42]} />
        <meshStandardMaterial color="#e5dccb" roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.36, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.14, 0.32, 16]} />
        <meshStandardMaterial color="#efe7d8" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.54, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.23, 0.035, 8, 18]} />
        <meshStandardMaterial color="#f2eadc" roughness={0.52} />
      </mesh>
      {/* Lush Dark Green Foliage Mound */}
      <mesh position={[0, 0.62, 0]} scale={[1.15, 0.72, 1.15]} castShadow>
        <dodecahedronGeometry args={[0.24, 1]} />
        <meshStandardMaterial color="#275432" roughness={0.84} />
      </mesh>
      {/* Sculpted Crimson & Blush Roses */}
      <SculptedRoseBloom position={[-0.1, 0.76, 0.1]} color="#d6334c" scale={1.55} />
      <SculptedRoseBloom position={[0.11, 0.75, 0.08]} color="#f07c98" scale={1.5} />
      <SculptedRoseBloom position={[0.0, 0.82, -0.02]} color="#c92842" scale={1.65} />
      <SculptedRoseBloom position={[-0.08, 0.72, -0.1]} color="#f7b2c4" scale={1.4} />
    </group>
  );
}

/**
 * Tall Arched Classical French Window with Stone Architrave, Keystone, Mullions & Warm Chandelier Glow
 */
function ArchedFrenchWindow({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh>
        <boxGeometry args={[1.04, 1.38, 0.12]} />
        <meshStandardMaterial color="#f0e7d8" roughness={0.58} />
      </mesh>
      <mesh position={[0, 0.69, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.52, 0.52, 0.12, 24, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color="#f0e7d8" roughness={0.58} />
      </mesh>
      {/* Decorative Carved Keystone */}
      <mesh position={[0, 1.18, 0.04]}>
        <boxGeometry args={[0.14, 0.2, 0.1]} />
        <meshStandardMaterial color="#f7f1e6" roughness={0.5} />
      </mesh>
      {/* Window Sill Cornice */}
      <mesh position={[0, -0.71, 0.06]} castShadow>
        <boxGeometry args={[1.16, 0.1, 0.2]} />
        <meshStandardMaterial color="#e8dfd0" roughness={0.55} />
      </mesh>
      {/* Warm Illuminated Interior Glass */}
      <mesh position={[0, 0.0, 0.065]}>
        <planeGeometry args={[0.84, 1.22]} />
        <meshStandardMaterial color="#ffe7ba" emissive="#ffc974" emissiveIntensity={1.25} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.61, 0.065]}>
        <circleGeometry args={[0.42, 24, 0, Math.PI]} />
        <meshStandardMaterial color="#ffe7ba" emissive="#ffc974" emissiveIntensity={1.25} toneMapped={false} />
      </mesh>
      {/* Crisp French Mullion Lattice */}
      <mesh position={[0, 0.2, 0.08]}>
        <boxGeometry args={[0.04, 1.62, 0.035]} />
        <meshStandardMaterial color="#3c332b" roughness={0.55} />
      </mesh>
      {[-0.28, 0.16, 0.58].map((my, i) => (
        <mesh key={i} position={[0, my, 0.08]}>
          <boxGeometry args={[0.86, 0.038, 0.035]} />
          <meshStandardMaterial color="#3c332b" roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Full High-Craft European Neoclassical Luxury Mansion Estate (S03 Hero Scene):
 * - Textured Limestone Ashlar masonry + quoins + dentil cornice + recessed pediment crest
 * - Textured Mansard Slate Roof + 3 glowing arched dormer windows + wrought-iron cresting + chimneys
 * - Living Animated 3-Tier Marble Fountain with 6 cascading water jets & ripples
 * - Cobblestone courtyard paving, manicured hedges, classical rose urns, layered sunlit trees & warm uplights!
 */
export function LuxuryMansionEstateScene({ storyTime = 0 }: { storyTime?: number }) {
  const limestone = useMemo(() => createLimestoneAshlarTextures(4, 3), []);
  const slateRoof = useMemo(() => createSlateRoofTileTextures(6, 3), []);
  const cobble = useMemo(() => createCobblestonePavingTextures(6, 6), []);

  const pedimentGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-2.55, 0);
    s.lineTo(2.55, 0);
    s.lineTo(0, 1.25);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.78,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    g.translate(0, 0, -0.39);
    return g;
  }, []);

  const tympanumGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-2.05, 0.14);
    s.lineTo(2.05, 0.14);
    s.lineTo(0, 1.02);
    s.closePath();
    return new THREE.ShapeGeometry(s);
  }, []);

  useEffect(() => {
    return () => {
      pedimentGeo.dispose();
      tympanumGeo.dispose();
      limestone.map.dispose();
      limestone.roughnessMap.dispose();
      limestone.bumpMap.dispose();
      slateRoof.map.dispose();
      slateRoof.roughnessMap.dispose();
      slateRoof.bumpMap.dispose();
      cobble.map.dispose();
      cobble.roughnessMap.dispose();
      cobble.bumpMap.dispose();
    };
  }, [pedimentGeo, tympanumGeo, limestone, slateRoof, cobble]);

  return (
    <group name="LuxuryMansionEstateScene">
      {/* Lush Sunlit Estate Lawn */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[44, 44]} />
        <meshStandardMaterial color="#345c38" roughness={0.92} />
      </mesh>

      {/* Textured European Cobblestone Courtyard & Grand Driveway */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0.4]} receiveShadow>
        <circleGeometry args={[5.8, 40]} />
        <meshStandardMaterial
          map={cobble.map}
          bumpMap={cobble.bumpMap}
          bumpScale={0.025}
          roughness={0.74}
          color="#e5dccf"
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, 5.2]} receiveShadow>
        <planeGeometry args={[4.6, 8.6]} />
        <meshStandardMaterial
          map={cobble.map}
          bumpMap={cobble.bumpMap}
          bumpScale={0.025}
          roughness={0.76}
          color="#e2d8ca"
        />
      </mesh>
      {/* Carved Stone Driveway Curbs + Trimmed Boxwood Hedges */}
      {[-2.42, 2.42].map((hx, i) => (
        <group key={i} position={[hx, 0, 5.2]}>
          <mesh position={[0, 0.08, 0]} receiveShadow>
            <boxGeometry args={[0.24, 0.16, 7.6]} />
            <meshStandardMaterial color="#dfd6c8" roughness={0.68} />
          </mesh>
          <mesh position={[i === 0 ? -0.42 : 0.42, 0.36, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.62, 0.72, 7.2]} />
            <meshStandardMaterial color="#2a5733" roughness={0.88} />
          </mesh>
        </group>
      ))}

      {/* ================= GRAND NEOCLASSICAL 2-STORY LUXURY MANSION ================= */}
      <group position={[0, 0, -4.4]}>
        {/* Raised Carved Limestone Podium */}
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <boxGeometry args={[13.2, 0.56, 5.0]} />
          <meshStandardMaterial
            map={limestone.map}
            bumpMap={limestone.bumpMap}
            bumpScale={0.022}
            roughness={0.7}
            color="#e3d9ca"
          />
        </mesh>

        {/* Central Pavilion Core with Limestone Ashlar Masonry */}
        <mesh position={[0, 2.9, -0.3]} castShadow receiveShadow>
          <boxGeometry args={[5.4, 4.9, 3.7]} />
          <meshStandardMaterial
            map={limestone.map}
            bumpMap={limestone.bumpMap}
            bumpScale={0.022}
            roughness={0.64}
            color="#f6efe4"
          />
        </mesh>
        {/* Horizontal Carved Stone Belt Course */}
        <mesh position={[0, 2.75, 1.56]} castShadow>
          <boxGeometry args={[13.0, 0.16, 0.18]} />
          <meshStandardMaterial color="#ebe2d4" roughness={0.56} />
        </mesh>

        {/* Left & Right Symmetrical Estate Wings */}
        {[-4.4, 4.4].map((wx, idx) => (
          <group key={idx} position={[wx, 2.48, -0.5]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[3.7, 4.1, 3.3]} />
              <meshStandardMaterial
                map={limestone.map}
                bumpMap={limestone.bumpMap}
                bumpScale={0.02}
                roughness={0.66}
                color="#f2e9dc"
              />
            </mesh>
            {/* Textured Mansard Slate Wing Roof */}
            <mesh position={[0, 2.62, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
              <cylinderGeometry args={[1.55, 2.65, 1.25, 4]} />
              <meshStandardMaterial
                map={slateRoof.map}
                bumpMap={slateRoof.bumpMap}
                bumpScale={0.025}
                roughness={0.56}
                metalness={0.14}
              />
            </mesh>
            {/* Wing Dormer Window */}
            <ArchedFrenchWindow position={[0, 2.52, 1.48]} scale={0.48} />
            {/* Upper & Lower Arched French Windows */}
            <ArchedFrenchWindow position={[0, -0.62, 1.66]} />
            <ArchedFrenchWindow position={[0, 1.05, 1.66]} />
          </group>
        ))}

        {/* Grand Portico Marble Steps + 4 Classical Rose Urn Planters */}
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0, 0.1 + i * 0.14, 2.52 - i * 0.28]} castShadow receiveShadow>
            <boxGeometry args={[4.0 + (3 - i) * 0.24, 0.14, 0.42]} />
            <meshStandardMaterial color="#f0e7da" roughness={0.54} />
          </mesh>
        ))}
        <ClassicalRoseUrn position={[-2.42, 0.0, 2.55]} />
        <ClassicalRoseUrn position={[2.42, 0.0, 2.55]} />
        <ClassicalRoseUrn position={[-2.12, 0.56, 1.65]} />
        <ClassicalRoseUrn position={[2.12, 0.56, 1.65]} />

        {/* 4 Fluted Corinthian-Style Columns */}
        {[-1.82, -0.82, 0.82, 1.82].map((cx, i) => (
          <group key={i} position={[cx, 0.52, 1.78]}>
            <mesh position={[0, 0.18, 0]} castShadow>
              <boxGeometry args={[0.46, 0.36, 0.46]} />
              <meshStandardMaterial color="#f5efe6" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.39, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.19, 0.035, 8, 20]} />
              <meshStandardMaterial color="#f8f3eb" roughness={0.46} />
            </mesh>
            <mesh position={[0, 2.28, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.15, 0.18, 3.85, 20]} />
              <meshStandardMaterial color="#faf5ee" roughness={0.44} />
            </mesh>
            <mesh position={[0, 4.26, 0]} castShadow>
              <cylinderGeometry args={[0.25, 0.15, 0.3, 16]} />
              <meshStandardMaterial color="#f5efe6" roughness={0.48} />
            </mesh>
            <mesh position={[0, 4.46, 0]}>
              <boxGeometry args={[0.48, 0.12, 0.48]} />
              <meshStandardMaterial color="#f5efe6" roughness={0.48} />
            </mesh>
          </group>
        ))}

        {/* Ornate Entablature Cornice + Dentil Molding + Recessed Carved Pediment + Gold Medallion */}
        <mesh position={[0, 5.08, 1.74]} castShadow>
          <boxGeometry args={[5.0, 0.38, 0.94]} />
          <meshStandardMaterial color="#f6efe6" roughness={0.5} />
        </mesh>
        {/* Dentil Cornice Blocks */}
        {Array.from({ length: 15 }).map((_, i) => (
          <mesh key={i} position={[-2.1 + i * 0.3, 4.86, 2.22]}>
            <boxGeometry args={[0.14, 0.1, 0.12]} />
            <meshStandardMaterial color="#ece3d5" roughness={0.54} />
          </mesh>
        ))}
        <mesh geometry={pedimentGeo} position={[0, 5.26, 1.74]} castShadow>
          <meshStandardMaterial color="#f7f0e6" roughness={0.5} />
        </mesh>
        <mesh geometry={tympanumGeo} position={[0, 5.26, 2.18]}>
          <meshStandardMaterial color="#dfd4c4" roughness={0.62} />
        </mesh>
        {/* Gilded Neoclassical Pediment Medallion */}
        <mesh position={[0, 5.72, 2.2]} castShadow>
          <torusGeometry args={[0.22, 0.042, 10, 24]} />
          <meshStandardMaterial color="#e8be63" metalness={0.8} roughness={0.26} />
        </mesh>

        {/* Textured Central Mansard Slate Roof + Glowing Arched Dormer Windows + Stone Chimneys */}
        <mesh position={[0, 6.08, -0.3]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <cylinderGeometry args={[2.3, 3.85, 1.55, 4]} />
          <meshStandardMaterial
            map={slateRoof.map}
            bumpMap={slateRoof.bumpMap}
            bumpScale={0.025}
            roughness={0.54}
            metalness={0.14}
          />
        </mesh>
        {/* Roof Ridge Wrought-Iron & Gold Finial Cresting */}
        <mesh position={[0, 6.92, -0.3]}>
          <boxGeometry args={[3.2, 0.06, 0.06]} />
          <meshStandardMaterial color="#d8b058" metalness={0.78} roughness={0.28} />
        </mesh>
        {/* 2 Stone Chimneys Framing the Roof */}
        {[-1.65, 1.65].map((cx, i) => (
          <group key={i} position={[cx, 6.75, -1.25]}>
            <mesh castShadow>
              <boxGeometry args={[0.55, 1.15, 0.55]} />
              <meshStandardMaterial color="#e5dccd" roughness={0.68} />
            </mesh>
            <mesh position={[0, 0.62, 0]}>
              <boxGeometry args={[0.68, 0.12, 0.68]} />
              <meshStandardMaterial color="#efe7da" roughness={0.6} />
            </mesh>
          </group>
        ))}

        {/* Grand Mahogany Double Entrance Doors + Brass Handles + Warm Lantern Sconces */}
        <group position={[0, 1.58, 1.58]}>
          <mesh>
            <boxGeometry args={[1.66, 2.28, 0.12]} />
            <meshStandardMaterial color="#e5dcd0" roughness={0.52} />
          </mesh>
          <mesh position={[-0.36, -0.05, 0.07]}>
            <boxGeometry args={[0.68, 2.02, 0.05]} />
            <meshStandardMaterial color="#3c2317" roughness={0.44} />
          </mesh>
          <mesh position={[0.36, -0.05, 0.07]}>
            <boxGeometry args={[0.68, 2.02, 0.05]} />
            <meshStandardMaterial color="#3c2317" roughness={0.44} />
          </mesh>
          {[-0.08, 0.08].map((hx, i) => (
            <mesh key={i} position={[hx, -0.1, 0.12]}>
              <cylinderGeometry args={[0.018, 0.018, 0.34, 10]} />
              <meshStandardMaterial color="#f2c85c" metalness={0.88} roughness={0.18} />
            </mesh>
          ))}
          {/* Warm Glowing Portico Wall Sconces + Practical Uplight Spill */}
          {[-1.08, 1.08].map((sx, i) => (
            <group key={i} position={[sx, 0.32, 0.14]}>
              <mesh>
                <sphereGeometry args={[0.12, 14, 12]} />
                <meshStandardMaterial color="#fff2cc" emissive="#ffc866" emissiveIntensity={1.65} toneMapped={false} />
              </mesh>
              <pointLight position={[0, 0, 0.3]} intensity={2.2} distance={5.5} decay={1.6} color="#ffc978" />
            </group>
          ))}
        </group>

        {/* Second-Floor Juliet Balcony + Ornate Wrought-Iron Balustrade + Glowing Arched Window */}
        <group position={[0, 3.55, 1.62]}>
          <mesh position={[0, -0.62, 0.26]} castShadow>
            <boxGeometry args={[1.95, 0.14, 0.56]} />
            <meshStandardMaterial color="#f0e7da" roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.14, 0.48]}>
            <boxGeometry args={[1.88, 0.05, 0.05]} />
            <meshStandardMaterial color="#1f222a" metalness={0.68} roughness={0.32} />
          </mesh>
          {[-0.84, -0.56, -0.28, 0, 0.28, 0.56, 0.84].map((rx, i) => (
            <mesh key={i} position={[rx, -0.36, 0.48]}>
              <cylinderGeometry args={[0.016, 0.016, 0.44, 8]} />
              <meshStandardMaterial color="#1f222a" metalness={0.68} roughness={0.32} />
            </mesh>
          ))}
          <ArchedFrenchWindow position={[0, 0.14, -0.06]} />
        </group>
      </group>

      {/* ================= LIVING ANIMATED 3-TIER MARBLE FOUNTAIN ================= */}
      <LivingMarbleFountain position={[0, 0.02, 0.45]} storyTime={storyTime} />

      {/* ================= GRAND WROUGHT-IRON ESTATE GATES & STONE GATEPOSTS ================= */}
      {[-2.55, 2.55].map((gx, i) => (
        <group key={i} position={[gx, 0, 3.25]}>
          <mesh position={[0, 1.15, 0]} castShadow>
            <boxGeometry args={[0.64, 2.3, 0.64]} />
            <meshStandardMaterial map={limestone.map} roughness={0.62} color="#ece3d5" />
          </mesh>
          <mesh position={[0, 2.38, 0]} castShadow>
            <boxGeometry args={[0.78, 0.16, 0.78]} />
            <meshStandardMaterial color="#f4ece0" roughness={0.55} />
          </mesh>
          <mesh position={[0, 2.66, 0]}>
            <sphereGeometry args={[0.21, 16, 14]} />
            <meshStandardMaterial color="#fff2cc" emissive="#ffc768" emissiveIntensity={1.65} toneMapped={false} />
          </mesh>
          <mesh position={[i === 0 ? -2.9 : 2.9, 0.65, 0]} castShadow>
            <boxGeometry args={[5.2, 1.3, 0.36]} />
            <meshStandardMaterial map={limestone.map} roughness={0.68} color="#e4dbcd" />
          </mesh>
        </group>
      ))}

      {/* Layered Sunlit Ornamental Estate Trees & Cypresses (rich botanical depth framing mansion!) */}
      {[
        [-4.2, 0, -0.6, 1.2],
        [4.2, 0, -0.6, 1.2],
        [-5.8, 0, -2.5, 1.4],
        [5.8, 0, -2.5, 1.4],
        [-7.2, 0, -5.8, 1.75],
        [7.2, 0, -5.8, 1.75],
      ].map(([tx, ty, tz, s], idx) => (
        <group key={idx} position={[tx, ty, tz]} scale={s}>
          <mesh position={[0, 0.55, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.16, 1.1, 10]} />
            <meshStandardMaterial color="#423023" roughness={0.88} />
          </mesh>
          <mesh position={[0, 1.85, 0]} castShadow>
            <coneGeometry args={[0.64, 2.4, 14]} />
            <meshStandardMaterial color="#255430" roughness={0.84} />
          </mesh>
          <mesh position={[0, 2.65, 0]} castShadow>
            <coneGeometry args={[0.46, 1.65, 14]} />
            <meshStandardMaterial color="#2f663a" roughness={0.82} />
          </mesh>
          <mesh position={[0.22, 1.5, 0.18]} castShadow>
            <dodecahedronGeometry args={[0.42, 1]} />
            <meshStandardMaterial color="#376e3f" roughness={0.84} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
