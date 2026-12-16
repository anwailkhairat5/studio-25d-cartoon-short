import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { createCityTextures } from "../utils/cityTextures";

function CityTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      {/* Tree planter border */}
      <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.72, 0.16, 0.72]} />
        <meshStandardMaterial color="#4b4d55" roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.14, 0]}>
        <boxGeometry args={[0.58, 0.06, 0.58]} />
        <meshStandardMaterial color="#362820" roughness={0.95} />
      </mesh>
      {/* Sculpted Trunk */}
      <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.075, 0.11, 1.65, 12]} />
        <meshStandardMaterial color="#593f2f" roughness={0.9} />
      </mesh>
      {/* Painterly Chunky Layered Foliage Canopies */}
      <mesh position={[0, 2.05, 0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.72, 1]} />
        <meshStandardMaterial color="#375e42" roughness={0.82} />
      </mesh>
      <mesh position={[0.42, 1.82, 0.22]} castShadow>
        <dodecahedronGeometry args={[0.46, 1]} />
        <meshStandardMaterial color="#44734d" roughness={0.82} />
      </mesh>
      <mesh position={[-0.4, 1.86, -0.18]} castShadow>
        <dodecahedronGeometry args={[0.5, 1]} />
        <meshStandardMaterial color="#2c4f37" roughness={0.82} />
      </mesh>
      <mesh position={[0.08, 2.48, -0.1]} castShadow>
        <dodecahedronGeometry args={[0.45, 1]} />
        <meshStandardMaterial color="#4e8055" roughness={0.8} />
      </mesh>
    </group>
  );
}

function StreetLamp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Cast-iron base */}
      <mesh position={[0, 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.11, 0.44, 14]} />
        <meshStandardMaterial color="#1f232b" metalness={0.78} roughness={0.38} />
      </mesh>
      {/* Tall Pole */}
      <mesh position={[0, 1.95, 0]} castShadow>
        <cylinderGeometry args={[0.036, 0.052, 3.5, 12]} />
        <meshStandardMaterial color="#232730" metalness={0.8} roughness={0.36} />
      </mesh>
      {/* Curved Arm */}
      <mesh position={[0, 3.62, 0.22]} rotation={[Math.PI / 2.2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.026, 0.5, 10]} />
        <meshStandardMaterial color="#232730" metalness={0.8} roughness={0.36} />
      </mesh>
      {/* Lamp Cap */}
      <mesh position={[0, 3.68, 0.44]}>
        <coneGeometry args={[0.16, 0.12, 16]} />
        <meshStandardMaterial color="#1d2028" metalness={0.75} roughness={0.35} />
      </mesh>
      {/* Glowing Warm Streetlight Globe (creates gorgeous golden bokeh!) */}
      <mesh position={[0, 3.52, 0.44]}>
        <sphereGeometry args={[0.13, 20, 18]} />
        <meshStandardMaterial
          color="#fff1cf"
          emissive="#ffbb66"
          emissiveIntensity={2.8}
          toneMapped={false}
        />
      </mesh>
      <pointLight position={[0, 3.25, 0.48]} intensity={3.2} distance={7.5} decay={2} color="#ffc47a" />
    </group>
  );
}

function PassingCityCar({
  zLane,
  speed,
  color,
  startOffset,
}: {
  zLane: number;
  speed: number;
  color: string;
  startOffset: number;
}) {
  const carRef = useRef<THREE.Group>(null);
  const dir = speed >= 0 ? 1 : -1;

  useFrame((state) => {
    if (!carRef.current) return;
    const span = 26;
    const raw = (state.clock.elapsedTime * speed + startOffset) % span;
    const x = raw < 0 ? raw + span - span * 0.5 : raw - span * 0.5;
    carRef.current.position.x = x;
  });

  return (
    <group ref={carRef} position={[startOffset, 0, zLane]} rotation={[0, dir > 0 ? 0 : Math.PI, 0]}>
      {/* Main Chassis */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.15, 0.48, 0.98]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.35} />
      </mesh>
      {/* Cabin Roof */}
      <mesh position={[-0.12, 0.84, 0]} castShadow>
        <boxGeometry args={[1.18, 0.42, 0.86]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.35} />
      </mesh>
      {/* Tinted Windows */}
      <mesh position={[-0.12, 0.85, 0]}>
        <boxGeometry args={[1.2, 0.3, 0.88]} />
        <meshStandardMaterial color="#1d283b" roughness={0.18} metalness={0.65} />
      </mesh>
      {/* Headlights (Warm Glow) */}
      {[-0.32, 0.32].map((wz, idx) => (
        <mesh key={idx} position={[1.09, 0.44, wz]}>
          <boxGeometry args={[0.04, 0.12, 0.18]} />
          <meshStandardMaterial
            color="#fff4d6"
            emissive="#ffdf9e"
            emissiveIntensity={2.6}
            toneMapped={false}
          />
        </mesh>
      ))}
      {/* Taillights (Ruby Glow) */}
      {[-0.32, 0.32].map((wz, idx) => (
        <mesh key={idx} position={[-1.09, 0.46, wz]}>
          <boxGeometry args={[0.04, 0.11, 0.18]} />
          <meshStandardMaterial
            color="#ff5a66"
            emissive="#ff3344"
            emissiveIntensity={2.4}
            toneMapped={false}
          />
        </mesh>
      ))}
      {/* 4 Wheels */}
      {[
        [-0.65, 0.2, 0.48],
        [0.65, 0.2, 0.48],
        [-0.65, 0.2, -0.48],
        [0.65, 0.2, -0.48],
      ].map((p, idx) => (
        <mesh key={idx} position={p as [number, number, number]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.2, 0.12, 16]} />
          <meshStandardMaterial color="#15171d" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

export function CityEnvironment({
  storyTime,
  hideTraffic = false,
  hideSkyBackdrop = false,
}: {
  storyTime?: number;
  hideTraffic?: boolean;
  hideSkyBackdrop?: boolean;
}) {
  const tex = useMemo(() => createCityTextures(), []);

  useEffect(() => {
    return () => {
      Object.values(tex).forEach((t) => t.dispose());
    };
  }, [tex]);

  // Distant city skyline buildings
  const skyline = useMemo(
    () => [
      { x: -12, z: -13.5, w: 3.2, h: 9.5, d: 3.0, color: "#1d2231" },
      { x: -8.2, z: -14.2, w: 3.6, h: 12.2, d: 3.2, color: "#22283a" },
      { x: -3.8, z: -15.0, w: 4.2, h: 14.5, d: 3.5, color: "#1a2030" },
      { x: 1.2, z: -14.5, w: 3.8, h: 11.4, d: 3.2, color: "#242a3d" },
      { x: 5.8, z: -13.8, w: 4.0, h: 13.6, d: 3.4, color: "#1c2132" },
      { x: 10.5, z: -14.2, w: 3.6, h: 10.2, d: 3.2, color: "#232839" },
    ],
    []
  );

  return (
    <group name="UrbanCityEnvironment">
      {/* ================= GOLDEN-HOUR SUNSET SKY BACKDROP ================= */}
      {!hideSkyBackdrop && (
        <>
          <mesh position={[0, 7.5, -18]}>
            <planeGeometry args={[48, 22]} />
            <meshBasicMaterial color="#e89464" />
          </mesh>
          {/* Glowing Sunset Horizon Band */}
          <mesh position={[-5, 3.2, -17.6]}>
            <circleGeometry args={[3.4, 32]} />
            <meshStandardMaterial
              color="#ffe3b5"
              emissive="#ffae60"
              emissiveIntensity={2.0}
              toneMapped={false}
            />
          </mesh>
        </>
      )}

      {/* ================= MAIN SIDEWALK (CHARACTERS STAND AT Y = 0!) ================= */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.5]} receiveShadow>
        <planeGeometry args={[28, 4.6]} />
        <meshStandardMaterial
          map={tex.sidewalkMap}
          bumpMap={tex.sidewalkBump}
          bumpScale={0.015}
          roughness={0.86}
          metalness={0.04}
        />
      </mesh>
      {/* Raised Concrete Curb Edge between Sidewalk & Road */}
      <mesh position={[0, -0.055, 1.82]} castShadow receiveShadow>
        <boxGeometry args={[28, 0.13, 0.2]} />
        <meshStandardMaterial color="#878586" roughness={0.88} />
      </mesh>
      {/* Back Curb & Second Far Sidewalk across the Road */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, -5.8]} receiveShadow>
        <planeGeometry args={[28, 4.0]} />
        <meshStandardMaterial map={tex.sidewalkMap} roughness={0.9} color="#57565a" />
      </mesh>

      {/* ================= FRONT CITY ROAD + ZEBRA CROSSWALK ================= */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.11, 5.1]} receiveShadow>
        <planeGeometry args={[28, 6.6]} />
        <meshStandardMaterial
          map={tex.asphaltMap}
          bumpMap={tex.asphaltBump}
          bumpScale={0.018}
          roughness={0.88}
          metalness={0.05}
        />
      </mesh>
      {/* White Road Lane Dashes */}
      {[-9, -6, -3, 0, 3, 6, 9].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, -0.104, 5.1]}>
          <planeGeometry args={[1.6, 0.14]} />
          <meshStandardMaterial color="#e6e6e2" roughness={0.8} />
        </mesh>
      ))}
      {/* Zebra Crosswalk Stripes on Right Side */}
      {[-1.4, -0.7, 0.0, 0.7, 1.4].map((zOff, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[4.5, -0.103, 5.1 + zOff]}>
          <planeGeometry args={[1.9, 0.36]} />
          <meshStandardMaterial color="#ecece8" roughness={0.78} />
        </mesh>
      ))}

      {/* ================= CORNER CAFE "KOPI SENJA" BUILDING (BACK-LEFT/CENTER) ================= */}
      <group position={[-1.4, 0, -4.4]}>
        {/* Main Brick Cafe Building */}
        <mesh position={[0, 3.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.4, 6.0, 3.4]} />
          <meshStandardMaterial map={tex.brickWallMap} roughness={0.86} />
        </mesh>
        {/* Architectural Cornice Ledge */}
        <mesh position={[0, 3.18, 1.76]} castShadow>
          <boxGeometry args={[6.6, 0.18, 0.24]} />
          <meshStandardMaterial color="#2a2830" roughness={0.75} />
        </mesh>
        {/* Warm Glowing Cafe Ground-Floor Storefront Windows */}
        {[-1.55, 0.65].map((wx, idx) => (
          <group key={idx} position={[wx, 1.38, 1.72]}>
            {/* Window Frame */}
            <mesh castShadow>
              <boxGeometry args={[1.88, 2.05, 0.1]} />
              <meshStandardMaterial color="#1f222a" roughness={0.5} metalness={0.4} />
            </mesh>
            {/* Glowing Warm Cafe Interior Glass */}
            <mesh position={[0, 0, 0.055]}>
              <planeGeometry args={[1.7, 1.85]} />
              <meshStandardMaterial
                color="#ffe0ad"
                emissive="#ffab52"
                emissiveIntensity={1.65}
                toneMapped={false}
              />
            </mesh>
            {/* Mullion Bar */}
            <mesh position={[0, 0, 0.065]}>
              <boxGeometry args={[0.05, 1.85, 0.04]} />
              <meshStandardMaterial color="#1f222a" roughness={0.5} />
            </mesh>
          </group>
        ))}

        {/* Cafe Entrance Door */}
        <group position={[2.32, 1.2, 1.72]}>
          <mesh castShadow>
            <boxGeometry args={[1.05, 2.4, 0.1]} />
            <meshStandardMaterial color="#3c261c" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.3, 0.058]}>
            <planeGeometry args={[0.72, 1.2]} />
            <meshStandardMaterial
              color="#ffe5ba"
              emissive="#ffb663"
              emissiveIntensity={1.45}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Striped Terracotta & Cream Cafe Awning */}
        <group position={[-0.45, 2.68, 2.25]} rotation={[0.38, 0, 0]}>
          {Array.from({ length: 10 }, (_, idx) => (
            <mesh key={idx} position={[-2.025 + idx * 0.45, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.45, 0.06, 1.15]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? "#c45447" : "#f4eadb"}
                roughness={0.84}
              />
            </mesh>
          ))}
        </group>

        {/* Glowing Neon Signboard "KOPI SENJA" */}
        <mesh position={[-0.35, 3.68, 1.82]} castShadow>
          <boxGeometry args={[2.85, 0.88, 0.14]} />
          <meshStandardMaterial color="#1a1820" roughness={0.5} metalness={0.5} />
        </mesh>
        <mesh position={[-0.35, 3.68, 1.9]}>
          <planeGeometry args={[2.72, 0.78]} />
          <meshStandardMaterial
            map={tex.cafeSignTex}
            emissiveMap={tex.cafeSignTex}
            emissive="#ffd496"
            emissiveIntensity={1.45}
            toneMapped={false}
          />
        </mesh>

        {/* Second-Floor Apartment Windows */}
        {[-1.9, 0.0, 1.9].map((wx, idx) => (
          <group key={idx} position={[wx, 4.75, 1.72]}>
            <mesh>
              <boxGeometry args={[1.1, 1.25, 0.08]} />
              <meshStandardMaterial color="#20242e" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0, 0.046]}>
              <planeGeometry args={[0.92, 1.08]} />
              <meshStandardMaterial
                color={idx === 1 ? "#ffd79c" : "#263147"}
                emissive={idx === 1 ? "#ffaa52" : "#182235"}
                emissiveIntensity={idx === 1 ? 1.25 : 0.4}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}

        {/* Outdoor Bistro Cafe Table + 2 Iced Coffee Cups on Sidewalk! */}
        <group position={[-1.4, 0, 2.38]}>
          <mesh position={[0, 0.38, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.06, 0.76, 12]} />
            <meshStandardMaterial color="#1e222a" metalness={0.8} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.77, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.38, 0.38, 0.045, 22]} />
            <meshStandardMaterial color="#7b5239" roughness={0.6} />
          </mesh>
          {/* Leftover Iced Coffee Cup on Cafe Table (Easter egg for the story!) */}
          <mesh position={[0.1, 0.87, 0.05]} castShadow>
            <cylinderGeometry args={[0.045, 0.036, 0.14, 14]} />
            <meshStandardMaterial color="#c89265" roughness={0.3} />
          </mesh>
          <mesh position={[0.1, 0.96, 0.05]}>
            <cylinderGeometry args={[0.008, 0.008, 0.09, 8]} />
            <meshStandardMaterial color="#f5a65b" roughness={0.5} />
          </mesh>
        </group>

        {/* Warm Cafe Spill Light */}
        <pointLight position={[-0.3, 1.8, 2.4]} intensity={2.8} distance={6.5} decay={2} color="#ffb969" />
      </group>

      {/* ================= MODERN URBAN BOOKSHOP / OFFICE BUILDING (BACK-RIGHT) ================= */}
      <group position={[4.5, 0, -4.6]}>
        <mesh position={[0, 3.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.8, 7.2, 3.6]} />
          <meshStandardMaterial color="#2c3342" roughness={0.82} />
        </mesh>
        {/* Warm Glowing Ground-Floor Shopfront */}
        <mesh position={[0, 1.35, 1.82]}>
          <planeGeometry args={[3.6, 2.0]} />
          <meshStandardMaterial
            color="#a9dbff"
            emissive="#58b9f5"
            emissiveIntensity={1.05}
            toneMapped={false}
          />
        </mesh>
        {/* Upper Office Windows Grid */}
        {[-1.2, 0, 1.2].map((wx) =>
          [3.4, 5.2].map((wy) => (
            <mesh key={`${wx}-${wy}`} position={[wx, wy, 1.82]}>
              <planeGeometry args={[0.85, 1.05]} />
              <meshStandardMaterial
                color={wx === 0 && wy === 3.4 ? "#ffe2b0" : "#1b2436"}
                emissive={wx === 0 && wy === 3.4 ? "#ffae54" : "#1c2a44"}
                emissiveIntensity={wx === 0 && wy === 3.4 ? 1.35 : 0.45}
                toneMapped={false}
              />
            </mesh>
          ))
        )}
      </group>

      {/* ================= BUS STOP SHELTER WITH GLOWING COFFEE AD POSTER (RIGHT-MID) ================= */}
      <group position={[2.65, 0, -1.75]}>
        {/* Steel Pillars */}
        {[-0.95, 0.95].map((px, i) => (
          <mesh key={i} position={[px, 1.15, -0.35]} castShadow>
            <boxGeometry args={[0.07, 2.3, 0.07]} />
            <meshStandardMaterial color="#20252e" metalness={0.82} roughness={0.35} />
          </mesh>
        ))}
        {/* Roof Canopy */}
        <mesh position={[0, 2.32, 0.05]} castShadow>
          <boxGeometry args={[2.25, 0.08, 1.05]} />
          <meshStandardMaterial color="#252a35" metalness={0.7} roughness={0.38} />
        </mesh>
        {/* Glass Back Panel */}
        <mesh position={[0, 1.2, -0.35]}>
          <boxGeometry args={[1.82, 1.95, 0.03]} />
          <meshStandardMaterial color="#8eb4d6" transparent opacity={0.22} roughness={0.1} metalness={0.3} />
        </mesh>
        {/* Glowing Lightbox Ad Poster ("ES KOPI PROMO SORE 15K") */}
        <group position={[1.1, 1.15, 0.02]}>
          <mesh castShadow>
            <boxGeometry args={[0.14, 1.72, 1.02]} />
            <meshStandardMaterial color="#1a1e26" metalness={0.8} roughness={0.35} />
          </mesh>
          <mesh position={[-0.075, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[0.88, 1.56]} />
            <meshStandardMaterial
              map={tex.adPosterTex}
              emissiveMap={tex.adPosterTex}
              emissive="#ffd6b0"
              emissiveIntensity={1.25}
              toneMapped={false}
            />
          </mesh>
        </group>
        {/* Wooden Bus Stop Bench */}
        <mesh position={[-0.05, 0.46, -0.05]} castShadow receiveShadow>
          <boxGeometry args={[1.45, 0.07, 0.42]} />
          <meshStandardMaterial color="#7c543a" roughness={0.72} />
        </mesh>
        {[-0.55, 0.45].map((lx, i) => (
          <mesh key={i} position={[lx, 0.22, -0.05]} castShadow>
            <boxGeometry args={[0.07, 0.44, 0.36]} />
            <meshStandardMaterial color="#1e222b" metalness={0.8} roughness={0.35} />
          </mesh>
        ))}
      </group>

      {/* ================= STREET PROPS: LAMPS, TREES, HYDRANT, TRAFFIC LIGHT ================= */}
      <StreetLamp position={[-3.35, 0, 1.32]} />
      <StreetLamp position={[3.85, 0, 1.32]} />
      <CityTree position={[-4.55, 0, -1.6]} scale={1.1} />
      <CityTree position={[5.35, 0, -1.4]} scale={1.0} />

      {/* Red Fire Hydrant */}
      <group position={[-2.25, 0, 1.35]}>
        <mesh position={[0, 0.28, 0]} castShadow>
          <cylinderGeometry args={[0.095, 0.115, 0.56, 14]} />
          <meshStandardMaterial color="#c94343" roughness={0.5} metalness={0.25} />
        </mesh>
        <mesh position={[0, 0.58, 0]} castShadow>
          <sphereGeometry args={[0.1, 14, 12]} />
          <meshStandardMaterial color="#c94343" roughness={0.5} />
        </mesh>
      </group>

      {/* ================= DISTANT CITY SKYLINE SILHOUETTES ================= */}
      {skyline.map((b, idx) => (
        <group key={idx} position={[b.x, b.h * 0.5 - 0.5, b.z]}>
          <mesh>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial color={b.color} roughness={0.9} />
          </mesh>
          {/* Tiny warm glowing skyline window dots */}
          {[0.25, 0.0, -0.25].map((wyOff, wi) => (
            <mesh key={wi} position={[0, wyOff * b.h, b.d * 0.5 + 0.02]}>
              <planeGeometry args={[b.w * 0.65, 0.22]} />
              <meshStandardMaterial
                color="#ffd696"
                emissive="#ffae57"
                emissiveIntensity={1.5}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* ================= PASSING STYLIZED CITY CARS ================= */}
      {!hideTraffic && (
        <>
          <PassingCityCar zLane={3.65} speed={4.4} color="#c95454" startOffset={-6} />
          <PassingCityCar zLane={6.45} speed={-5.2} color="#3b5e85" startOffset={5} />
        </>
      )}
    </group>
  );
}
