import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import {
  createBrushedMetalTextures,
  createMonitorScreenTexture,
  createPlasterWallTextures,
  createPosterTexture,
  createRugFabricTextures,
  createWalnutWoodTextures,
  createWoodFloorTextures,
} from "../utils/proceduralTextures";

function PottedPlant({
  position,
  scale = 1,
  potColor = "#b96444",
}: {
  position: [number, number, number];
  scale?: number;
  potColor?: string;
}) {
  const leafShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.12, 0.08, 0.16, 0.28, 0.0, 0.42);
    s.bezierCurveTo(-0.16, 0.28, -0.12, 0.08, 0, 0);
    return s;
  }, []);

  const leaves = useMemo(
    () => [
      { rotY: 0.0, tilt: 0.42, len: 0.36, y: 0.34, scale: 1.0, color: "#2d5239" },
      { rotY: 0.95, tilt: 0.58, len: 0.32, y: 0.32, scale: 0.92, color: "#366143" },
      { rotY: 1.9, tilt: 0.48, len: 0.38, y: 0.36, scale: 1.05, color: "#254530" },
      { rotY: 2.85, tilt: 0.65, len: 0.3, y: 0.3, scale: 0.86, color: "#3b6948" },
      { rotY: 3.85, tilt: 0.52, len: 0.35, y: 0.35, scale: 0.98, color: "#2c4f37" },
      { rotY: 4.85, tilt: 0.62, len: 0.31, y: 0.31, scale: 0.9, color: "#345d40" },
      { rotY: 5.55, tilt: 0.28, len: 0.44, y: 0.4, scale: 0.85, color: "#3f704e" },
      { rotY: 1.4, tilt: 0.25, len: 0.42, y: 0.38, scale: 0.82, color: "#2e553b" },
    ],
    []
  );

  return (
    <group position={position} scale={scale}>
      {/* Ceramic/Terracotta Pot */}
      <mesh position={[0, 0.17, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.17, 0.125, 0.34, 24]} />
        <meshStandardMaterial color={potColor} roughness={0.78} metalness={0.04} />
      </mesh>
      {/* Pot Rim */}
      <mesh position={[0, 0.33, 0]} castShadow receiveShadow>
        <torusGeometry args={[0.168, 0.018, 12, 28]} />
        <meshStandardMaterial color={potColor} roughness={0.75} />
      </mesh>
      {/* Soil */}
      <mesh position={[0, 0.32, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.155, 20]} />
        <meshStandardMaterial color="#2a211b" roughness={0.95} />
      </mesh>
      {/* Stems & Leaves */}
      {leaves.map((l, idx) => (
        <group key={idx} rotation={[0, l.rotY, 0]} position={[0, 0.28, 0]}>
          <group rotation={[l.tilt, 0, 0]}>
            <mesh position={[0, l.len * 0.5, 0]} castShadow>
              <cylinderGeometry args={[0.008, 0.012, l.len, 8]} />
              <meshStandardMaterial color="#2a4831" roughness={0.7} />
            </mesh>
            <mesh
              position={[0, l.len, 0]}
              rotation={[0.55, 0, 0]}
              scale={l.scale}
              castShadow
              receiveShadow
            >
              <extrudeGeometry
                args={[
                  leafShape,
                  {
                    depth: 0.006,
                    bevelEnabled: true,
                    bevelThickness: 0.004,
                    bevelSize: 0.004,
                    bevelSegments: 2,
                  },
                ]}
              />
              <meshStandardMaterial
                color={l.color}
                roughness={0.48}
                metalness={0.04}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

function BookshelfUnit({
  position,
  walnut,
  metal,
}: {
  position: [number, number, number];
  walnut: ReturnType<typeof createWalnutWoodTextures>;
  metal: ReturnType<typeof createBrushedMetalTextures>;
}) {
  const shelfHeights = [0.22, 0.66, 1.1, 1.54, 1.98];
  const bookPalette = [
    "#c97a4b",
    "#3a506b",
    "#d9cbb8",
    "#5b3a3a",
    "#3d5a4c",
    "#2c303a",
    "#b88c4a",
    "#734f5a",
    "#475d73",
  ];

  const bookRows = useMemo(() => {
    const rows: Array<
      Array<{ x: number; w: number; h: number; d: number; color: string; tilt: number }>
    > = [];
    shelfHeights.slice(0, 4).forEach((_y, rowIdx) => {
      const books: Array<{
        x: number;
        w: number;
        h: number;
        d: number;
        color: string;
        tilt: number;
      }> = [];
      let cursor = -0.54;
      const count = rowIdx === 2 ? 7 : 10;
      for (let i = 0; i < count; i++) {
        const seed = rowIdx * 31 + i * 17;
        const w = 0.032 + ((seed * 13) % 24) * 0.0014;
        const h = 0.19 + ((seed * 7) % 11) * 0.011;
        const d = 0.2 + ((seed * 5) % 6) * 0.012;
        const tilt = i === count - 1 && rowIdx % 2 === 0 ? -0.18 : 0;
        books.push({
          x: cursor + w * 0.5,
          w,
          h,
          d,
          color: bookPalette[(rowIdx * 3 + i) % bookPalette.length],
          tilt,
        });
        cursor += w + 0.007;
        if (rowIdx === 1 && i === 4) cursor += 0.18; // gap for decor prop
        if (rowIdx === 2 && i === 3) cursor += 0.24;
      }
      rows.push(books);
    });
    return rows;
  }, []);

  return (
    <group position={position}>
      {/* Steel vertical frame posts */}
      {[
        [-0.64, 1.12, -0.17],
        [0.64, 1.12, -0.17],
        [-0.64, 1.12, 0.17],
        [0.64, 1.12, 0.17],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]} castShadow receiveShadow>
          <boxGeometry args={[0.032, 2.24, 0.032]} />
          <meshStandardMaterial
            map={metal.map}
            roughnessMap={metal.roughnessMap}
            bumpMap={metal.bumpMap}
            bumpScale={0.005}
            metalness={0.82}
            roughness={0.38}
          />
        </mesh>
      ))}

      {/* Back Cross Braces */}
      <mesh position={[0, 1.12, -0.185]} rotation={[0, 0, 0.52]}>
        <boxGeometry args={[0.014, 2.2, 0.012]} />
        <meshStandardMaterial color="#1d2026" metalness={0.8} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.12, -0.185]} rotation={[0, 0, -0.52]}>
        <boxGeometry args={[0.014, 2.2, 0.012]} />
        <meshStandardMaterial color="#1d2026" metalness={0.8} roughness={0.4} />
      </mesh>

      {/* Wooden Shelves + Warm Recessed LED Strips */}
      {shelfHeights.map((y, idx) => (
        <group key={idx} position={[0, y, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.32, 0.034, 0.36]} />
            <meshStandardMaterial
              map={walnut.map}
              roughnessMap={walnut.roughnessMap}
              bumpMap={walnut.bumpMap}
              bumpScale={0.01}
              roughness={0.62}
              metalness={0.05}
            />
          </mesh>
          {/* Warm amber LED accent strip underneath upper shelves (creates gorgeous bokeh!) */}
          {idx >= 1 && idx <= 3 && (
            <mesh position={[0, -0.02, -0.12]}>
              <boxGeometry args={[1.18, 0.012, 0.014]} />
              <meshStandardMaterial
                color="#ffd28a"
                emissive="#ffaa4c"
                emissiveIntensity={2.1}
                toneMapped={false}
              />
            </mesh>
          )}
        </group>
      ))}

      {/* Books on Shelves */}
      {bookRows.map((books, rIdx) => (
        <group key={rIdx} position={[0, shelfHeights[rIdx] + 0.017, 0]}>
          {books.map((b, bIdx) => (
            <mesh
              key={bIdx}
              position={[b.x, b.h * 0.5, 0.02]}
              rotation={[0, 0, b.tilt]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[b.w, b.h, b.d]} />
              <meshStandardMaterial color={b.color} roughness={0.78} metalness={0.04} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Small Glowing Edison Accent Lamp on Shelf 3 (rich bokeh orb!) */}
      <group position={[0.38, shelfHeights[2] + 0.017, 0.04]}>
        <mesh position={[0, 0.04, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.065, 0.08, 16]} />
          <meshStandardMaterial color="#272a32" metalness={0.75} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.14, 0]}>
          <sphereGeometry args={[0.052, 20, 20]} />
          <meshStandardMaterial
            color="#fff0cc"
            emissive="#ffb65c"
            emissiveIntensity={3.2}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Vintage Camera Prop on Shelf 2 */}
      <group position={[-0.08, shelfHeights[1] + 0.085, 0.05]} rotation={[0, -0.35, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.15, 0.095, 0.075]} />
          <meshStandardMaterial color="#1f2228" roughness={0.45} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.05]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.034, 0.038, 0.055, 20]} />
          <meshStandardMaterial color="#111318" roughness={0.25} metalness={0.85} />
        </mesh>
      </group>

      {/* Ceramic Vase & Small Plant on Top Shelf */}
      <group position={[-0.36, shelfHeights[4] + 0.017, 0.02]}>
        <mesh position={[0, 0.11, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.075, 0.22, 20]} />
          <meshStandardMaterial color="#d4c7b4" roughness={0.55} />
        </mesh>
      </group>
      <PottedPlant position={[0.32, shelfHeights[4] + 0.017, 0.02]} scale={0.48} potColor="#4a5568" />
    </group>
  );
}

function FloatingDustMotes() {
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, spriteTex } = useMemo(() => {
    const count = 65;
    const arr = new Float32Array(count * 3);
    let s = 1337;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    for (let i = 0; i < count; i++) {
      // Concentrate gently in the window light shaft region (left-to-center midground)
      arr[i * 3] = -2.5 + rand() * 3.8;
      arr[i * 3 + 1] = 0.45 + rand() * 2.1;
      arr[i * 3 + 2] = -1.6 + rand() * 2.6;
    }

    // Soft circular radial-glow sprite canvas
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d")!;
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255, 232, 195, 1.0)");
    grad.addColorStop(0.35, "rgba(255, 215, 160, 0.55)");
    grad.addColorStop(1, "rgba(255, 200, 140, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return { positions: arr, spriteTex: tex };
  }, []);

  useEffect(() => {
    return () => spriteTex.dispose();
  }, [spriteTex]);

  useFrame((state) => {
    if (!pointsRef.current) return;
    const t = state.clock.elapsedTime;
    pointsRef.current.position.y = Math.sin(t * 0.35) * 0.035;
    pointsRef.current.position.x = Math.cos(t * 0.22) * 0.025;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={spriteTex}
        color="#ffe2b5"
        size={0.036}
        transparent
        opacity={0.32}
        alphaTest={0.01}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export function StudioRoom() {
  const woodFloor = useMemo(() => createWoodFloorTextures(3.5, 3.5), []);
  const walnut = useMemo(() => createWalnutWoodTextures(), []);
  const rug = useMemo(() => createRugFabricTextures(), []);
  const plaster = useMemo(() => createPlasterWallTextures(), []);
  const metal = useMemo(() => createBrushedMetalTextures(), []);
  const monitorTex = useMemo(() => createMonitorScreenTexture(), []);
  const posterSunset = useMemo(() => createPosterTexture("sunset"), []);
  const posterStudio = useMemo(() => createPosterTexture("studio"), []);

  // Soft feathered gradient alpha texture for volumetric sunbeams (zero hard edges!)
  const sunbeamTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d")!;
    // Fade smoothly horizontally from left (window) to right (room), and vertically at top & bottom edges
    const horiz = ctx.createLinearGradient(0, 0, 256, 0);
    horiz.addColorStop(0.0, "rgba(255, 214, 152, 0.0)");
    horiz.addColorStop(0.14, "rgba(255, 214, 152, 0.85)");
    horiz.addColorStop(0.55, "rgba(255, 196, 124, 0.38)");
    horiz.addColorStop(1.0, "rgba(255, 185, 110, 0.0)");
    ctx.fillStyle = horiz;
    ctx.fillRect(0, 0, 256, 256);

    ctx.globalCompositeOperation = "destination-in";
    const vert = ctx.createLinearGradient(0, 0, 0, 256);
    vert.addColorStop(0.0, "rgba(0,0,0,0)");
    vert.addColorStop(0.26, "rgba(0,0,0,1)");
    vert.addColorStop(0.74, "rgba(0,0,0,1)");
    vert.addColorStop(1.0, "rgba(0,0,0,0)");
    ctx.fillStyle = vert;
    ctx.fillRect(0, 0, 256, 256);

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      [woodFloor, walnut, rug, plaster, metal].forEach((set) => {
        set.map.dispose();
        set.roughnessMap.dispose();
        set.bumpMap.dispose();
      });
      monitorTex.dispose();
      posterSunset.dispose();
      posterStudio.dispose();
      sunbeamTex.dispose();
    };
  }, [woodFloor, walnut, rug, plaster, metal, monitorTex, posterSunset, posterStudio, sunbeamTex]);

  return (
    <group name="StudioRoom">
      {/* ================= FLOOR & WOVEN RUG ================= */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.3]} receiveShadow>
        <planeGeometry args={[9.5, 9.5]} />
        <meshStandardMaterial
          map={woodFloor.map}
          roughnessMap={woodFloor.roughnessMap}
          bumpMap={woodFloor.bumpMap}
          bumpScale={0.018}
          roughness={0.72}
          metalness={0.04}
        />
      </mesh>

      {/* Cozy Woven Area Rug under character */}
      <mesh position={[0.05, 0.005, -0.08]} receiveShadow>
        <boxGeometry args={[2.8, 0.01, 2.2]} />
        <meshStandardMaterial
          map={rug.map}
          roughnessMap={rug.roughnessMap}
          bumpMap={rug.bumpMap}
          bumpScale={0.022}
          roughness={0.94}
          metalness={0.0}
        />
      </mesh>

      {/* ================= ARCHITECTURAL WALLS & CEILING ================= */}
      {/* Back Wall */}
      <mesh position={[0.2, 1.7, -2.3]} receiveShadow>
        <planeGeometry args={[9.0, 3.6]} />
        <meshStandardMaterial
          map={plaster.map}
          roughnessMap={plaster.roughnessMap}
          bumpMap={plaster.bumpMap}
          bumpScale={0.012}
          roughness={0.9}
          metalness={0.02}
        />
      </mesh>

      {/* Right Wall */}
      <mesh position={[3.35, 1.7, 0.8]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[8.0, 3.6]} />
        <meshStandardMaterial
          map={plaster.map}
          roughnessMap={plaster.roughnessMap}
          bumpMap={plaster.bumpMap}
          bumpScale={0.012}
          color="#262a33"
          roughness={0.92}
        />
      </mesh>

      {/* Ceiling */}
      <mesh position={[0.2, 3.4, 0.8]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9.0, 8.0]} />
        <meshStandardMaterial color="#1d2028" roughness={0.95} />
      </mesh>

      {/* Wooden Baseboard Trim (Back & Right) */}
      <mesh position={[0.2, 0.07, -2.28]} receiveShadow>
        <boxGeometry args={[8.8, 0.14, 0.03]} />
        <meshStandardMaterial color="#2a1f18" roughness={0.68} />
      </mesh>
      <mesh position={[3.33, 0.07, 0.8]} receiveShadow>
        <boxGeometry args={[0.03, 0.14, 7.6]} />
        <meshStandardMaterial color="#2a1f18" roughness={0.68} />
      </mesh>

      {/* Acoustic Wood Slat Accent Panel on Back Wall (warm oak tones behind dark character!) */}
      <group position={[-0.08, 1.55, -2.27]}>
        <mesh receiveShadow>
          <boxGeometry args={[1.42, 2.7, 0.025]} />
          <meshStandardMaterial color="#2a2420" roughness={0.95} />
        </mesh>
        {Array.from({ length: 16 }, (_, idx) => (
          <mesh key={idx} position={[-0.63 + idx * 0.084, 0, 0.022]} castShadow receiveShadow>
            <boxGeometry args={[0.048, 2.68, 0.028]} />
            <meshStandardMaterial
              map={walnut.map}
              roughnessMap={walnut.roughnessMap}
              roughness={0.58}
              color="#b5835c"
            />
          </mesh>
        ))}
      </group>

      {/* Framed Minimalist Posters on Back Wall */}
      <group position={[-1.55, 1.98, -2.26]}>
        <mesh castShadow>
          <boxGeometry args={[0.56, 0.72, 0.032]} />
          <meshStandardMaterial color="#16181f" roughness={0.5} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0, 0.018]}>
          <planeGeometry args={[0.48, 0.64]} />
          <meshStandardMaterial map={posterSunset} roughness={0.55} />
        </mesh>
      </group>
      <group position={[-0.92, 2.08, -2.26]}>
        <mesh castShadow>
          <boxGeometry args={[0.48, 0.62, 0.032]} />
          <meshStandardMaterial color="#16181f" roughness={0.5} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0, 0.018]}>
          <planeGeometry args={[0.41, 0.55]} />
          <meshStandardMaterial map={posterStudio} roughness={0.55} />
        </mesh>
      </group>

      {/* ================= LEFT WALL + CINEMATIC GOLDEN HOUR WINDOW ================= */}
      <group position={[-2.85, 0, 0]}>
        {/* Lower wall below window */}
        <mesh position={[0, 0.42, 0.4]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[7.2, 0.84]} />
          <meshStandardMaterial map={plaster.map} roughness={0.9} />
        </mesh>
        {/* Upper wall above window */}
        <mesh position={[0, 3.0, 0.4]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[7.2, 0.86]} />
          <meshStandardMaterial map={plaster.map} roughness={0.9} />
        </mesh>
        {/* Wall segment behind window (z < -1.1) */}
        <mesh position={[0, 1.7, -2.05]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[1.9, 2.0]} />
          <meshStandardMaterial map={plaster.map} roughness={0.9} />
        </mesh>
        {/* Wall segment in front of window (z > 1.3) */}
        <mesh position={[0, 1.7, 2.5]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[2.4, 2.0]} />
          <meshStandardMaterial map={plaster.map} roughness={0.9} />
        </mesh>

        {/* Glowing Golden-Hour Window Sky Backdrop */}
        <mesh position={[-0.18, 1.72, 0.1]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.42, 1.78]} />
          <meshStandardMaterial
            color="#ffdcb0"
            emissive="#ffae63"
            emissiveIntensity={2.15}
            toneMapped={false}
          />
        </mesh>

        {/* Window Outer Wood Frame + Mullions */}
        {/* Bottom Sill */}
        <mesh position={[0.08, 0.83, 0.1]} castShadow receiveShadow>
          <boxGeometry args={[0.26, 0.06, 2.54]} />
          <meshStandardMaterial map={walnut.map} roughness={0.55} />
        </mesh>
        {/* Top Frame */}
        <mesh position={[0.02, 2.59, 0.1]} castShadow>
          <boxGeometry args={[0.14, 0.07, 2.52]} />
          <meshStandardMaterial map={walnut.map} roughness={0.55} />
        </mesh>
        {/* Left/Right Frame Jambs */}
        <mesh position={[0.02, 1.71, -1.12]} castShadow>
          <boxGeometry args={[0.14, 1.78, 0.08]} />
          <meshStandardMaterial map={walnut.map} roughness={0.55} />
        </mesh>
        <mesh position={[0.02, 1.71, 1.32]} castShadow>
          <boxGeometry args={[0.14, 1.78, 0.08]} />
          <meshStandardMaterial map={walnut.map} roughness={0.55} />
        </mesh>
        {/* Center Vertical & Horizontal Mullions */}
        <mesh position={[0.0, 1.71, 0.1]} castShadow>
          <boxGeometry args={[0.06, 1.76, 0.048]} />
          <meshStandardMaterial color="#2d2018" roughness={0.5} />
        </mesh>
        <mesh position={[0.0, 1.71, 0.1]} castShadow>
          <boxGeometry args={[0.06, 0.048, 2.42]} />
          <meshStandardMaterial color="#2d2018" roughness={0.5} />
        </mesh>

        {/* Window Sill Decor: Small Potted Succulent & Notebook */}
        <PottedPlant position={[0.1, 0.86, -0.78]} scale={0.44} potColor="#c7835c" />
        <mesh position={[0.1, 0.885, 0.72]} rotation={[0, 0.25, 0]} castShadow>
          <boxGeometry args={[0.18, 0.04, 0.24]} />
          <meshStandardMaterial color="#3c4c63" roughness={0.8} />
        </mesh>

        {/* Soft Feathered Volumetric Sunbeam Light Shafts (zero hard rectangular edges!) */}
        <mesh position={[1.38, 1.48, -0.58]} rotation={[0.05, 0.08, -0.52]}>
          <planeGeometry args={[3.3, 1.75]} />
          <meshBasicMaterial
            map={sunbeamTex}
            color="#ffd194"
            transparent
            opacity={0.14}
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh position={[1.25, 1.38, 0.55]} rotation={[-0.05, -0.06, -0.56]}>
          <planeGeometry args={[2.9, 1.5]} />
          <meshBasicMaterial
            map={sunbeamTex}
            color="#ffc47d"
            transparent
            opacity={0.09}
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      {/* ================= CREATOR DESK WORKSTATION ================= */}
      <group position={[-1.25, 0, -1.52]} rotation={[0, 0.16, 0]}>
        {/* Thick Walnut Desktop */}
        <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.76, 0.055, 0.8]} />
          <meshStandardMaterial
            map={walnut.map}
            roughnessMap={walnut.roughnessMap}
            bumpMap={walnut.bumpMap}
            bumpScale={0.012}
            roughness={0.52}
            metalness={0.05}
          />
        </mesh>

        {/* Brushed Steel Frame Legs */}
        {[
          [-0.78, 0.37, -0.32],
          [0.78, 0.37, -0.32],
          [-0.78, 0.37, 0.32],
          [0.78, 0.37, 0.32],
        ].map((p, idx) => (
          <mesh key={idx} position={p as [number, number, number]} castShadow receiveShadow>
            <boxGeometry args={[0.045, 0.74, 0.045]} />
            <meshStandardMaterial
              map={metal.map}
              roughnessMap={metal.roughnessMap}
              metalness={0.85}
              roughness={0.34}
            />
          </mesh>
        ))}
        {/* Side leg crossbars */}
        <mesh position={[-0.78, 0.12, 0]} castShadow>
          <boxGeometry args={[0.04, 0.035, 0.64]} />
          <meshStandardMaterial color="#1d2026" metalness={0.85} roughness={0.35} />
        </mesh>
        <mesh position={[0.78, 0.12, 0]} castShadow>
          <boxGeometry args={[0.04, 0.035, 0.64]} />
          <meshStandardMaterial color="#1d2026" metalness={0.85} roughness={0.35} />
        </mesh>

        {/* Felt Desk Mat */}
        <mesh position={[0.04, 0.78, 0.12]} receiveShadow>
          <boxGeometry args={[0.88, 0.006, 0.38]} />
          <meshStandardMaterial color="#23262e" roughness={0.95} />
        </mesh>

        {/* Glowing Ultrawide Studio Monitor */}
        <group position={[0.02, 0.78, -0.18]}>
          {/* Base & Neck */}
          <mesh position={[0, 0.01, 0]} castShadow>
            <boxGeometry args={[0.28, 0.018, 0.18]} />
            <meshStandardMaterial color="#1e222a" metalness={0.85} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.18, -0.04]} castShadow>
            <boxGeometry args={[0.055, 0.34, 0.04]} />
            <meshStandardMaterial color="#1e222a" metalness={0.85} roughness={0.3} />
          </mesh>
          {/* Bezel Chassis */}
          <mesh position={[0, 0.36, 0.01]} castShadow receiveShadow>
            <boxGeometry args={[0.98, 0.44, 0.034]} />
            <meshStandardMaterial color="#14171e" roughness={0.42} metalness={0.65} />
          </mesh>
          {/* Emissive Screen Display */}
          <mesh position={[0, 0.36, 0.029]}>
            <planeGeometry args={[0.93, 0.39]} />
            <meshStandardMaterial
              map={monitorTex}
              emissiveMap={monitorTex}
              emissive="#c4e8ff"
              emissiveIntensity={1.25}
              roughness={0.2}
              toneMapped={false}
            />
          </mesh>
          {/* Soft Cyan Bias Glow Strip behind monitor */}
          <mesh position={[0, 0.36, -0.018]}>
            <boxGeometry args={[0.76, 0.02, 0.012]} />
            <meshStandardMaterial
              color="#58c7f3"
              emissive="#47b8f0"
              emissiveIntensity={2.2}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Secondary Compact Side Monitor */}
        <group position={[0.64, 0.78, -0.08]} rotation={[0, -0.45, 0]}>
          <mesh position={[0, 0.16, -0.02]} castShadow>
            <boxGeometry args={[0.04, 0.3, 0.035]} />
            <meshStandardMaterial color="#1d2028" metalness={0.85} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.34, 0]} castShadow>
            <boxGeometry args={[0.3, 0.42, 0.028]} />
            <meshStandardMaterial color="#14171e" roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.34, 0.016]}>
            <planeGeometry args={[0.26, 0.38]} />
            <meshStandardMaterial
              map={monitorTex}
              emissiveMap={monitorTex}
              emissive="#98d4ff"
              emissiveIntensity={0.85}
              roughness={0.22}
            />
          </mesh>
        </group>

        {/* Mechanical Keyboard + Mouse */}
        <group position={[0.0, 0.794, 0.14]}>
          <mesh castShadow>
            <boxGeometry args={[0.36, 0.02, 0.13]} />
            <meshStandardMaterial color="#1c2029" roughness={0.55} metalness={0.35} />
          </mesh>
          {/* Subtle keyboard backlight strip */}
          <mesh position={[0, 0.011, 0]}>
            <planeGeometry args={[0.32, 0.095]} />
            <meshStandardMaterial
              color="#343b4a"
              emissive="#f5a65b"
              emissiveIntensity={0.45}
              roughness={0.7}
            />
          </mesh>
        </group>
        <mesh position={[0.29, 0.793, 0.15]} castShadow>
          <boxGeometry args={[0.065, 0.026, 0.105]} />
          <meshStandardMaterial color="#20242e" roughness={0.4} metalness={0.2} />
        </mesh>

        {/* Ceramic Coffee Mug */}
        <group position={[0.48, 0.825, 0.18]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.042, 0.038, 0.092, 18]} />
            <meshStandardMaterial color="#e5dcd0" roughness={0.32} />
          </mesh>
          <mesh position={[0.044, 0, 0]}>
            <torusGeometry args={[0.024, 0.007, 10, 18]} />
            <meshStandardMaterial color="#e5dcd0" roughness={0.32} />
          </mesh>
        </group>

        {/* Articulated Studio Desk Lamp (Warm Key Accent + Bloom Bulb!) */}
        <group position={[-0.68, 0.78, -0.15]} rotation={[0, 0.45, 0]}>
          <mesh position={[0, 0.018, 0]} castShadow>
            <cylinderGeometry args={[0.085, 0.095, 0.035, 22]} />
            <meshStandardMaterial color="#1d2027" metalness={0.82} roughness={0.32} />
          </mesh>
          {/* Lower arm */}
          <mesh position={[0.04, 0.19, 0]} rotation={[0, 0, -0.24]} castShadow>
            <cylinderGeometry args={[0.012, 0.012, 0.36, 10]} />
            <meshStandardMaterial color="#252830" metalness={0.85} roughness={0.3} />
          </mesh>
          {/* Upper arm */}
          <mesh position={[0.17, 0.41, 0]} rotation={[0, 0, -0.82]} castShadow>
            <cylinderGeometry args={[0.011, 0.011, 0.32, 10]} />
            <meshStandardMaterial color="#252830" metalness={0.85} roughness={0.3} />
          </mesh>
          {/* Conical Metal Lamp Shade */}
          <group position={[0.31, 0.46, 0]} rotation={[0, 0, 0.48]}>
            <mesh castShadow>
              <coneGeometry args={[0.105, 0.15, 22, 1, true]} />
              <meshStandardMaterial
                color="#23262e"
                metalness={0.72}
                roughness={0.35}
                side={THREE.DoubleSide}
              />
            </mesh>
            {/* Glowing Warm Tungsten Bulb */}
            <mesh position={[0, -0.04, 0]}>
              <sphereGeometry args={[0.036, 16, 16]} />
              <meshStandardMaterial
                color="#fff2d2"
                emissive="#ffba5c"
                emissiveIntensity={3.4}
                toneMapped={false}
              />
            </mesh>
          </group>
        </group>

        {/* Studio Condenser Microphone on Boom Arm */}
        <group position={[-0.55, 0.78, 0.24]}>
          <mesh position={[0.08, 0.18, 0]} rotation={[0, 0, -0.35]} castShadow>
            <cylinderGeometry args={[0.009, 0.009, 0.38, 8]} />
            <meshStandardMaterial color="#1c1f26" metalness={0.85} roughness={0.35} />
          </mesh>
          <mesh position={[0.17, 0.36, 0.04]} rotation={[0.25, 0, -0.3]} castShadow>
            <capsuleGeometry args={[0.026, 0.065, 8, 16]} />
            <meshStandardMaterial color="#282c36" metalness={0.78} roughness={0.32} />
          </mesh>
        </group>
      </group>

      {/* Swivel Studio Chair angled near desk */}
      <group position={[-1.65, 0, -0.62]} rotation={[0, 0.72, 0]}>
        {/* Star Base */}
        <mesh position={[0, 0.06, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.3, 0.04, 5]} />
          <meshStandardMaterial color="#1c1f26" metalness={0.8} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.26, 0]} castShadow>
          <cylinderGeometry args={[0.03, 0.035, 0.38, 12]} />
          <meshStandardMaterial color="#1a1d24" metalness={0.85} roughness={0.3} />
        </mesh>
        {/* Cushioned Seat */}
        <mesh position={[0, 0.47, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.48, 0.08, 0.46]} />
          <meshStandardMaterial color="#272b36" roughness={0.88} />
        </mesh>
        {/* Cushioned Backrest */}
        <mesh position={[0, 0.82, -0.21]} rotation={[-0.1, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.45, 0.62, 0.075]} />
          <meshStandardMaterial color="#272b36" roughness={0.88} />
        </mesh>
      </group>

      {/* ================= BOOKSHELF + INDOOR PLANTS ================= */}
      <BookshelfUnit position={[1.38, 0, -1.96]} walnut={walnut} metal={metal} />

      {/* Tall Lush Indoor Potted Plant (Back Right) */}
      <PottedPlant position={[2.42, 0, -1.32]} scale={1.55} potColor="#b56447" />

      {/* Medium Potted Plant (Back Left near window corner) */}
      <PottedPlant position={[-2.38, 0, -1.78]} scale={1.1} potColor="#d3c5b2" />

      {/* Warm Practical Wall Sconce on Right Wall (extra cinematic warmth in wide shots) */}
      <group position={[3.3, 1.95, -0.4]}>
        <mesh>
          <boxGeometry args={[0.04, 0.26, 0.12]} />
          <meshStandardMaterial color="#1c1f26" metalness={0.8} roughness={0.35} />
        </mesh>
        <mesh position={[-0.04, 0, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.22, 16]} />
          <meshStandardMaterial
            color="#ffdfae"
            emissive="#ffaa4c"
            emissiveIntensity={2.4}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Atmospheric floating dust motes in the sunbeam */}
      <FloatingDustMotes />
    </group>
  );
}
