import { useEffect, useMemo } from "react";
import * as THREE from "three";

/**
 * Builds a true aerodynamic supercar side-profile body using ExtrudeGeometry + smooth bevels
 * (low wedge splitter nose -> curved front hood -> swept fender arch -> sculpted mid-engine deck -> rear tail).
 */
function createSupercarBodyGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  // X = longitudinal length (-2.25 rear -> +2.25 front nose), Y = height (0.18 ground clearance -> 0.85 rear deck)
  s.moveTo(-2.22, 0.24);
  // Lower rear diffuser rise -> flat carbon undertray -> front chin splitter
  s.lineTo(-1.72, 0.16);
  s.lineTo(1.75, 0.15);
  s.lineTo(2.26, 0.2);
  // Sharp aerodynamic front nose tip & curved low hood
  s.bezierCurveTo(2.3, 0.34, 2.15, 0.48, 1.85, 0.56);
  // Front fender crest over front wheel arch
  s.bezierCurveTo(1.48, 0.68, 1.12, 0.72, 0.72, 0.68);
  // Beltline sweeping into muscular mid-engine rear haunch
  s.bezierCurveTo(0.1, 0.66, -0.55, 0.76, -1.08, 0.84);
  // Rear engine deck & Kammback tail
  s.bezierCurveTo(-1.62, 0.87, -2.02, 0.82, -2.2, 0.72);
  s.lineTo(-2.25, 0.42);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 1.66,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 5,
    curveSegments: 24,
  });
  // Center along Z, then rotate so +Z is forward nose and X is width!
  geo.translate(0, 0, -0.83);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a sleek teardrop fastback cockpit greenhouse canopy (swept windshield -> curved roof -> sloping rear louver deck).
 */
function createCabinCanopyGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-1.25, 0.68);
  s.lineTo(0.88, 0.62);
  // Steeply raked supercar windshield
  s.bezierCurveTo(0.55, 0.88, 0.22, 1.08, -0.15, 1.12);
  // Low roof crown flowing smoothly into fastback rear spine
  s.bezierCurveTo(-0.56, 1.14, -0.92, 0.96, -1.25, 0.74);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 1.16,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.06,
    bevelSegments: 5,
    curveSegments: 20,
  });
  geo.translate(0, 0, -0.58);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Detailed 5-Y-Spoke Sport Alloy Wheel with low-profile tire, brake disc & golden brake caliper
 */
function SupercarWheel({ side }: { side: "left" | "right" }) {
  const flip = side === "left" ? -1 : 1;
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      {/* Wide Low-Profile Rubber Tire with Beveled Shoulder */}
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.34, 0.34, 0.28, 30]} />
        <meshStandardMaterial color="#16181e" roughness={0.84} />
      </mesh>
      <mesh position={[0, flip * 0.135, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.31, 0.032, 10, 28]} />
        <meshStandardMaterial color="#1a1c24" roughness={0.8} />
      </mesh>
      {/* Deep-Dish Dark Gunmetal Alloy Rim Barrel */}
      <mesh>
        <cylinderGeometry args={[0.245, 0.245, 0.292, 24]} />
        <meshStandardMaterial color="#2a2f3a" metalness={0.85} roughness={0.22} />
      </mesh>
      {/* Ventilated Metallic Brake Rotor Disc */}
      <mesh position={[0, flip * 0.05, 0]}>
        <cylinderGeometry args={[0.19, 0.19, 0.03, 20]} />
        <meshStandardMaterial color="#8f96a3" metalness={0.82} roughness={0.34} />
      </mesh>
      {/* Bright Gold Performance Brake Caliper */}
      <mesh position={[0.12, flip * 0.115, -0.05]}>
        <boxGeometry args={[0.09, 0.048, 0.13]} />
        <meshStandardMaterial color="#f2bc2e" metalness={0.65} roughness={0.25} />
      </mesh>
      {/* 5 Sculpted Metallic Y-Spokes seated prominently on outer rim face */}
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <mesh position={[0.11, flip * 0.152, 0.018]} rotation={[0, 0.18, 0]}>
              <boxGeometry args={[0.21, 0.024, 0.024]} />
              <meshStandardMaterial color="#e0e5ee" metalness={0.92} roughness={0.14} />
            </mesh>
            <mesh position={[0.11, flip * 0.152, -0.018]} rotation={[0, -0.18, 0]}>
              <boxGeometry args={[0.21, 0.024, 0.024]} />
              <meshStandardMaterial color="#e0e5ee" metalness={0.92} roughness={0.14} />
            </mesh>
          </group>
        );
      })}
      {/* Center-Lock Hub Cap */}
      <mesh position={[0, flip * 0.16, 0]}>
        <cylinderGeometry args={[0.052, 0.052, 0.024, 16]} />
        <meshStandardMaterial color="#cf2032" metalness={0.75} roughness={0.22} />
      </mesh>
    </group>
  );
}

/**
 * True Sculpted Aerodynamic 3D Supercar (NO boxy primitives!)
 */
export function SculptedSupercar3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}) {
  const bodyGeo = useMemo(() => createSupercarBodyGeometry(), []);
  const cabinGeo = useMemo(() => createCabinCanopyGeometry(), []);

  useEffect(() => {
    return () => {
      bodyGeo.dispose();
      cabinGeo.dispose();
    };
  }, [bodyGeo, cabinGeo]);

  return (
    <group position={position} rotation={rotation} scale={scale} name="SculptedSupercar3D">
      {/* Main Aerodynamic Contoured Metallic Crimson Chassis */}
      <mesh geometry={bodyGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#c81628"
          roughness={0.14}
          metalness={0.48}
          clearcoat={1.0}
          clearcoatRoughness={0.06}
        />
      </mesh>

      {/* Sculpted Hood Center Power Bulge & Side Shoulder Creases */}
      <mesh position={[0, 0.64, 1.38]} rotation={[0.18, 0, 0]} castShadow>
        <boxGeometry args={[0.88, 0.06, 1.15]} />
        <meshPhysicalMaterial color="#b91224" roughness={0.15} metalness={0.48} clearcoat={1.0} />
      </mesh>

      {/* Tinted Fastback Glass Cabin Canopy */}
      <mesh geometry={cabinGeo} castShadow>
        <meshPhysicalMaterial
          color="#10151f"
          roughness={0.05}
          metalness={0.65}
          clearcoat={1.0}
          clearcoatRoughness={0.04}
        />
      </mesh>

      {/* Body-Color Roof Cap Accent over Greenhouse */}
      <mesh position={[0, 1.13, -0.22]} castShadow>
        <boxGeometry args={[1.04, 0.048, 0.72]} />
        <meshPhysicalMaterial color="#c81628" roughness={0.14} metalness={0.48} clearcoat={1.0} />
      </mesh>

      {/* Carbon-Fiber Front Aero Chin Splitter & Recessed Hex Grille */}
      <mesh position={[0, 0.16, 2.26]} castShadow>
        <boxGeometry args={[1.88, 0.055, 0.36]} />
        <meshStandardMaterial color="#181b22" roughness={0.38} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.3, 2.29]}>
        <boxGeometry args={[1.56, 0.19, 0.08]} />
        <meshStandardMaterial color="#0f1116" roughness={0.6} />
      </mesh>
      {/* Front Grille Horizontal Aero Blades */}
      {[-0.48, 0.48].map((gx, i) => (
        <mesh key={i} position={[gx, 0.3, 2.34]}>
          <boxGeometry args={[0.48, 0.024, 0.05]} />
          <meshStandardMaterial color="#2a2f3a" metalness={0.6} roughness={0.3} />
        </mesh>
      ))}
      {/* Golden Shield Front Nose Emblem */}
      <mesh position={[0, 0.47, 2.26]} rotation={[0.42, 0, 0]}>
        <cylinderGeometry args={[0.045, 0.032, 0.015, 5]} />
        <meshStandardMaterial color="#f2c852" metalness={0.9} roughness={0.18} />
      </mesh>

      {/* Razor-Sharp Angular LED DRL Headlight Clusters (Left & Right, flush along curved fender!) */}
      {[-0.64, 0.64].map((hx, i) => {
        const dir = i === 0 ? -1 : 1;
        return (
          <group key={i} position={[hx, 0.48, 2.08]} rotation={[0.32, dir * 0.24, dir * -0.08]}>
            {/* Recessed Dark Headlight Housing */}
            <mesh>
              <boxGeometry args={[0.42, 0.095, 0.18]} />
              <meshStandardMaterial color="#11141a" roughness={0.18} metalness={0.5} />
            </mesh>
            {/* Glowing Sharp Y-Shaped LED Signature */}
            <mesh position={[0, 0.014, 0.095]}>
              <boxGeometry args={[0.36, 0.028, 0.025]} />
              <meshStandardMaterial
                color="#ffffff"
                emissive="#e6f5ff"
                emissiveIntensity={2.3}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[dir * 0.08, -0.022, 0.095]} rotation={[0, 0, dir * 0.35]}>
              <boxGeometry args={[0.22, 0.022, 0.025]} />
              <meshStandardMaterial
                color="#ffffff"
                emissive="#d8f0ff"
                emissiveIntensity={2.1}
                toneMapped={false}
              />
            </mesh>
          </group>
        );
      })}

      {/* Sculpted Side Mid-Engine Air Intake Scoops & Carbon Side Skirts */}
      {[-1, 1].map((dir) => (
        <group key={`side-${dir}`}>
          {/* Deep Carbon Air Scoop Blade */}
          <mesh position={[dir * 0.94, 0.56, -0.45]} rotation={[0, dir * 0.16, 0]}>
            <boxGeometry args={[0.09, 0.34, 0.85]} />
            <meshStandardMaterial color="#14171e" roughness={0.42} metalness={0.3} />
          </mesh>
          {/* Carbon Lower Side Skirt */}
          <mesh position={[dir * 0.96, 0.18, 0.02]} castShadow>
            <boxGeometry args={[0.08, 0.08, 2.15]} />
            <meshStandardMaterial color="#171a21" roughness={0.4} metalness={0.35} />
          </mesh>
          {/* Aerodynamic Side Wing Mirrors on Angled Stalks */}
          <group position={[dir * 0.92, 0.78, 0.58]}>
            <mesh rotation={[0, 0, dir * -0.45]}>
              <boxGeometry args={[0.16, 0.03, 0.06]} />
              <meshStandardMaterial color="#181b22" roughness={0.4} />
            </mesh>
            <mesh position={[dir * 0.1, 0.04, -0.02]} castShadow>
              <boxGeometry args={[0.17, 0.09, 0.11]} />
              <meshPhysicalMaterial color="#c81628" roughness={0.14} metalness={0.48} clearcoat={1.0} />
            </mesh>
          </group>
        </group>
      ))}

      {/* Slatted Rear Engine Bay Louvers + Red V10 Intake Glow */}
      <group position={[0, 0.87, -1.28]} rotation={[-0.14, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.92, 0.05, 0.98]} />
          <meshStandardMaterial color="#14171e" roughness={0.25} metalness={0.6} />
        </mesh>
        {[-0.32, -0.12, 0.08, 0.28].map((lz, i) => (
          <mesh key={i} position={[0, 0.032, lz]} rotation={[0.25, 0, 0]}>
            <boxGeometry args={[0.84, 0.02, 0.09]} />
            <meshStandardMaterial color="#232732" roughness={0.35} metalness={0.5} />
          </mesh>
        ))}
      </group>

      {/* Carbon-Fiber Swan-Neck Rear Aero Wing */}
      <group position={[0, 0.98, -2.08]}>
        <mesh rotation={[-0.08, 0, 0]} castShadow>
          <boxGeometry args={[1.92, 0.042, 0.32]} />
          <meshStandardMaterial color="#161920" roughness={0.32} metalness={0.45} />
        </mesh>
        {/* Wing Endplates */}
        {[-0.96, 0.96].map((ex, i) => (
          <mesh key={i} position={[ex, -0.02, 0]} castShadow>
            <boxGeometry args={[0.032, 0.18, 0.36]} />
            <meshPhysicalMaterial color="#c81628" roughness={0.15} metalness={0.48} clearcoat={1.0} />
          </mesh>
        ))}
        {/* Swan-Neck Struts */}
        {[-0.48, 0.48].map((sx, i) => (
          <mesh key={i} position={[sx, -0.14, 0.06]} rotation={[0.2, 0, 0]}>
            <boxGeometry args={[0.048, 0.26, 0.14]} />
            <meshStandardMaterial color="#181b22" roughness={0.35} />
          </mesh>
        ))}
      </group>

      {/* Rear Sculpted LED Taillight Blade, Carbon Diffuser & Quad Chrome Exhausts */}
      <mesh position={[0, 0.64, -2.26]}>
        <boxGeometry args={[1.76, 0.062, 0.05]} />
        <meshStandardMaterial color="#ff243c" emissive="#ff1e38" emissiveIntensity={2.2} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.26, -2.26]}>
        <boxGeometry args={[1.72, 0.26, 0.12]} />
        <meshStandardMaterial color="#12151c" roughness={0.5} />
      </mesh>
      {[-0.36, -0.22, 0.22, 0.36].map((ex, i) => (
        <mesh key={i} position={[ex, 0.28, -2.31]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.048, 0.048, 0.12, 14]} />
          <meshStandardMaterial color="#d4dae4" metalness={0.92} roughness={0.16} />
        </mesh>
      ))}

      {/* 4 Detailed 5-Y-Spoke Alloy Wheels with Wheel Well Housings */}
      {[
        { pos: [-0.94, 0.34, 1.32] as [number, number, number], side: "left" as const },
        { pos: [0.94, 0.34, 1.32] as [number, number, number], side: "right" as const },
        { pos: [-0.96, 0.35, -1.32] as [number, number, number], side: "left" as const },
        { pos: [0.96, 0.35, -1.32] as [number, number, number], side: "right" as const },
      ].map((w, idx) => (
        <group key={idx} position={w.pos}>
          <SupercarWheel side={w.side} />
        </group>
      ))}
    </group>
  );
}

/**
 * Dedicated Upscale Modern Boulevard / Showroom Plaza for the Supercar Hero Shot (S04)
 */
export function SupercarBoulevardScene({
  carPos = [0, 0, 0],
  carRotY = 0.62,
}: {
  carPos?: [number, number, number];
  carRotY?: number;
}) {
  return (
    <group name="SupercarBoulevardScene">
      {/* Polished Dark Slate Showroom Plaza & Wet Asphalt Avenue */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#232730" roughness={0.34} metalness={0.22} />
      </mesh>
      {/* Clean Raised Stone Curb & Luxury Boutique Walkway behind car */}
      <mesh position={[0, 0.07, -3.2]} receiveShadow>
        <boxGeometry args={[24, 0.14, 4.2]} />
        <meshStandardMaterial color="#4c4e57" roughness={0.62} />
      </mesh>
      {/* Modern Glass Luxury Tower & Showroom Facade in Background Bokeh */}
      <group position={[0, 0, -5.2]}>
        <mesh position={[0, 3.2, 0]} receiveShadow>
          <boxGeometry args={[12, 6.4, 1.2]} />
          <meshStandardMaterial color="#1c222e" roughness={0.28} metalness={0.55} />
        </mesh>
        {/* Warm Golden Showroom Windows */}
        {[-3.4, 0, 3.4].map((wx, i) => (
          <mesh key={i} position={[wx, 2.0, 0.64]}>
            <planeGeometry args={[2.6, 3.2]} />
            <meshStandardMaterial color="#ffe4b5" emissive="#ffc46b" emissiveIntensity={1.25} toneMapped={false} />
          </mesh>
        ))}
        {/* Sleek Architectural Columns */}
        {[-5.0, -1.7, 1.7, 5.0].map((cx, i) => (
          <mesh key={i} position={[cx, 3.2, 0.68]} castShadow>
            <boxGeometry args={[0.38, 6.4, 0.25]} />
            <meshStandardMaterial color="#d8d4cc" roughness={0.45} />
          </mesh>
        ))}
      </group>
      {/* Warm Modern Boulevard Streetlamps */}
      {[-3.2, 3.2].map((lx, i) => (
        <group key={i} position={[lx, 0, -2.2]}>
          <mesh position={[0, 2.2, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.075, 4.4, 12]} />
            <meshStandardMaterial color="#242730" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, 4.45, 0.35]}>
            <boxGeometry args={[0.24, 0.09, 0.72]} />
            <meshStandardMaterial color="#fff0cf" emissive="#ffd080" emissiveIntensity={1.7} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Sculpted Crimson Supercar Hero Centerpiece */}
      <SculptedSupercar3D position={carPos} rotation={[0, carRotY, 0]} scale={0.68} />
    </group>
  );
}
