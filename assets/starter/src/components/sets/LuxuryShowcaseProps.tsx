import * as THREE from "three";

const INK = "#090a0d";

/**
 * Illuminated 3D Luxury Mansion Facade (Columns, Balcony, Glowing Golden Windows, Hedges & Fountain)
 */
export function LuxuryMansionBackdrop({
  position = [0, 0, -4.5],
  scale = 1,
}: {
  position?: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale} name="LuxuryMansionBackdrop">
      {/* Marble Courtyard Terrace */}
      <mesh position={[0, 0.08, 1.4]} receiveShadow>
        <boxGeometry args={[8.4, 0.16, 4.4]} />
        <meshStandardMaterial color="#e6dfd4" roughness={0.62} />
      </mesh>
      {/* Grand Steps */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 0.16 + i * 0.14, 0.55 - i * 0.25]} castShadow receiveShadow>
          <boxGeometry args={[2.6 + i * 0.2, 0.14, 0.45]} />
          <meshStandardMaterial color="#efe8dc" roughness={0.58} />
        </mesh>
      ))}

      {/* Main Cream-Marble Mansion Body */}
      <mesh position={[0, 2.3, -1.2]} castShadow receiveShadow>
        <boxGeometry args={[6.8, 4.2, 2.6]} />
        <meshStandardMaterial color="#f2eadf" roughness={0.68} />
      </mesh>
      {/* Left & Right Wings */}
      {[-4.2, 4.2].map((wx, idx) => (
        <mesh key={idx} position={[wx, 1.85, -0.7]} castShadow receiveShadow>
          <boxGeometry args={[2.4, 3.3, 2.4]} />
          <meshStandardMaterial color="#ebe2d5" roughness={0.7} />
        </mesh>
      ))}

      {/* Classical Pediment & Dark Slate Roof */}
      <mesh position={[0, 4.75, -1.1]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[4.4, 1.35, 4]} />
        <meshStandardMaterial color="#2c3240" roughness={0.65} />
      </mesh>
      <mesh position={[0, 4.25, 0.2]} castShadow>
        <boxGeometry args={[3.4, 0.35, 0.9]} />
        <meshStandardMaterial color="#f6efe6" roughness={0.55} />
      </mesh>

      {/* 4 Grand Marble Pillars */}
      {[-1.35, -0.55, 0.55, 1.35].map((px, i) => (
        <mesh key={i} position={[px, 2.3, 0.35]} castShadow>
          <cylinderGeometry args={[0.14, 0.16, 3.7, 16]} />
          <meshStandardMaterial color="#faf5ee" roughness={0.48} />
        </mesh>
      ))}

      {/* Grand Double Door with Golden Trim */}
      <mesh position={[0, 1.35, 0.12]}>
        <boxGeometry args={[1.05, 1.8, 0.12]} />
        <meshStandardMaterial color="#3b261b" roughness={0.45} />
      </mesh>
      <mesh position={[0, 1.35, 0.19]}>
        <boxGeometry args={[0.04, 1.75, 0.03]} />
        <meshStandardMaterial color="#f2c65a" metalness={0.8} roughness={0.22} />
      </mesh>

      {/* Glowing Warm Golden Luxury Windows (Trigger Selective Bloom!) */}
      {[-2.4, 2.4, -4.2, 4.2].map((wx, wi) =>
        [1.45, 3.1].map((wy, yi) => (
          <group key={`${wi}-${yi}`} position={[wx, wy, wi >= 2 ? 0.52 : 0.12]}>
            <mesh>
              <boxGeometry args={[1.02, 1.12, 0.08]} />
              <meshStandardMaterial color="#2a241e" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0, 0.045]}>
              <planeGeometry args={[0.88, 0.98]} />
              <meshStandardMaterial
                color="#ffe3a3"
                emissive="#ffca6b"
                emissiveIntensity={1.38}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))
      )}

      {/* Ornate Marble Fountain in Courtyard */}
      <group position={[0, 0.25, 2.2]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.92, 0.82, 0.32, 24]} />
          <meshStandardMaterial color="#e8e2d8" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.15, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.8, 24]} />
          <meshStandardMaterial color="#67b8d6" roughness={0.12} metalness={0.25} emissive="#4fa8cc" emissiveIntensity={0.25} />
        </mesh>
        <mesh position={[0, 0.45, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.22, 0.72, 16]} />
          <meshStandardMaterial color="#efe9df" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.82, 0]} castShadow>
          <cylinderGeometry args={[0.42, 0.14, 0.16, 20]} />
          <meshStandardMaterial color="#efe9df" roughness={0.5} />
        </mesh>
      </group>

      {/* Manicured Cypress Hedges */}
      {[-2.8, -2.0, 2.0, 2.8].map((hx, idx) => (
        <mesh key={idx} position={[hx, 0.65, 1.35]} castShadow>
          <sphereGeometry args={[0.48, 16, 14]} />
          <meshStandardMaterial color="#2b5734" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Sleek Glossy Red 3D Supercar (Aerodynamic wedge silhouette, glowing LED headlights/taillights, alloy wheels)
 */
export function LuxurySupercar3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} rotation={rotation} scale={scale} name="LuxurySupercar3D">
      {/* Main Glossy Crimson Wedge Body */}
      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.88, 0.44, 4.15]} />
        <meshPhysicalMaterial
          color="#cf182b"
          roughness={0.16}
          metalness={0.45}
          clearcoat={1.0}
          clearcoatRoughness={0.08}
        />
      </mesh>
      {/* Low Aerodynamic Front Nose Slope */}
      <mesh position={[0, 0.34, 1.85]} rotation={[0.26, 0, 0]} castShadow>
        <boxGeometry args={[1.82, 0.3, 1.05]} />
        <meshPhysicalMaterial color="#d81b2e" roughness={0.15} metalness={0.45} clearcoat={1.0} />
      </mesh>
      {/* Sleek Tinted Glass Cockpit Canopy */}
      <mesh position={[0, 0.8, -0.15]} scale={[1, 0.85, 1.45]} castShadow>
        <boxGeometry args={[1.42, 0.44, 1.38]} />
        <meshPhysicalMaterial color="#141821" roughness={0.08} metalness={0.75} clearcoat={1.0} />
      </mesh>
      {/* Rear Wing Spoiler */}
      <mesh position={[0, 0.84, -1.92]} castShadow>
        <boxGeometry args={[1.84, 0.06, 0.36]} />
        <meshStandardMaterial color="#181a20" roughness={0.35} metalness={0.4} />
      </mesh>
      {[-0.62, 0.62].map((sx, i) => (
        <mesh key={i} position={[sx, 0.68, -1.88]}>
          <boxGeometry args={[0.07, 0.3, 0.22]} />
          <meshStandardMaterial color="#181a20" roughness={0.4} />
        </mesh>
      ))}

      {/* Razor-Sharp Glowing White LED Headlights */}
      {[-0.64, 0.64].map((hx, i) => (
        <mesh key={i} position={[hx, 0.46, 2.26]} rotation={[0.1, i === 0 ? -0.18 : 0.18, 0]}>
          <boxGeometry args={[0.42, 0.09, 0.08]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#e8f6ff"
            emissiveIntensity={2.2}
            toneMapped={false}
          />
        </mesh>
      ))}
      {/* Glowing Crimson Tail Light Bar */}
      <mesh position={[0, 0.52, -2.09]}>
        <boxGeometry args={[1.68, 0.075, 0.05]} />
        <meshStandardMaterial
          color="#ff2e44"
          emissive="#ff2a40"
          emissiveIntensity={2.1}
          toneMapped={false}
        />
      </mesh>

      {/* 4 Sport Wheels + Gold Brake Caliper Accent */}
      {[
        [-0.94, 0.32, 1.24],
        [0.94, 0.32, 1.24],
        [-0.94, 0.32, -1.24],
        [0.94, 0.32, -1.24],
      ].map(([wx, wy, wz], idx) => (
        <group key={idx} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.32, 0.32, 0.24, 24]} />
            <meshStandardMaterial color="#15171d" roughness={0.82} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.21, 0.21, 0.255, 18]} />
            <meshStandardMaterial color="#d2d7e0" metalness={0.88} roughness={0.2} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.07, 0.07, 0.265, 12]} />
            <meshStandardMaterial color="#e0b23c" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Velvet Diamond Ring Box (Hero insert prop for "cincin berlian")
 */
export function DiamondRingBoxProp({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} rotation={rotation} scale={scale} name="DiamondRingBoxProp">
      {/* Deep Crimson Velvet Box Base */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.22, 0.08, 0.22]} />
        <meshStandardMaterial color="#4e1222" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.04, 0]} scale={[1.05, 1.08, 1.05]}>
        <boxGeometry args={[0.22, 0.08, 0.22]} />
        <meshBasicMaterial color={INK} side={THREE.BackSide} />
      </mesh>
      {/* Open Hinged Lid */}
      <group position={[0, 0.08, -0.105]} rotation={[-1.25, 0, 0]}>
        <mesh position={[0, 0.02, 0.105]} castShadow>
          <boxGeometry args={[0.22, 0.04, 0.22]} />
          <meshStandardMaterial color="#4e1222" roughness={0.92} />
        </mesh>
        <mesh position={[0, -0.001, 0.105]}>
          <boxGeometry args={[0.19, 0.008, 0.19]} />
          <meshStandardMaterial color="#f5ede4" roughness={0.65} />
        </mesh>
      </group>
      {/* Gold Ring Band */}
      <mesh position={[0, 0.115, 0]} rotation={[0.18, 0, 0]} castShadow>
        <torusGeometry args={[0.044, 0.008, 12, 24]} />
        <meshStandardMaterial color="#f4cd68" metalness={0.92} roughness={0.14} />
      </mesh>
      {/* Sparkling Faceted Diamond Crown (selective bloom trigger!) */}
      <mesh position={[0, 0.172, 0.006]} rotation={[0.2, 0.4, 0]}>
        <octahedronGeometry args={[0.032, 0]} />
        <meshStandardMaterial
          color="#e8f9ff"
          emissive="#c4f0ff"
          emissiveIntensity={1.65}
          roughness={0.05}
          metalness={0.2}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
