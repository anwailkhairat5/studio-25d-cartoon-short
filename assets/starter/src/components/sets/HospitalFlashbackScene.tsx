import { useEffect, useMemo } from "react";
import * as THREE from "three";

function createECGTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#08141c";
  ctx.fillRect(0, 0, 512, 320);

  // Subtle medical grid
  ctx.strokeStyle = "rgba(42, 130, 145, 0.22)";
  ctx.lineWidth = 1;
  for (let x = 0; x < 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 320);
    ctx.stroke();
  }
  for (let y = 0; y < 320; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Crisp glowing green ECG waveform
  ctx.strokeStyle = "#4affb5";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(20, 175);
  const pts: Array<[number, number]> = [
    [90, 175],
    [110, 152],
    [128, 175],
    [146, 185],
    [164, 72],
    [182, 218],
    [198, 175],
    [224, 156],
    [248, 175],
    [320, 175],
    [340, 152],
    [358, 175],
    [376, 185],
    [394, 72],
    [412, 218],
    [428, 175],
    [492, 175],
  ];
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.stroke();

  // BPM Header
  ctx.fillStyle = "#5cffc4";
  ctx.font = "bold 46px monospace";
  ctx.fillText("78 BPM", 28, 62);
  ctx.fillStyle = "#68d8ff";
  ctx.font = "600 28px monospace";
  ctx.fillText("SpO2  98%", 318, 60);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Clinical Pale-Cyan 3D Hospital Flashback Room (Age 20 Accident & Kidney Donor Twist Reveal)
 */
export function HospitalFlashbackScene({ isDonorReveal = false }: { isDonorReveal?: boolean }) {
  const ecgTex = useMemo(() => createECGTexture(), []);
  useEffect(() => () => ecgTex.dispose(), [ecgTex]);

  return (
    <group name="HospitalFlashbackScene">
      {/* Clean Pale Clinical Tile Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial color="#d2dfe8" roughness={0.42} metalness={0.05} />
      </mesh>

      {/* Pale Hospital Walls */}
      <mesh position={[0, 2.3, -2.2]} receiveShadow>
        <planeGeometry args={[10, 4.8]} />
        <meshStandardMaterial color={isDonorReveal ? "#dceaf4" : "#cbdbe6"} roughness={0.78} />
      </mesh>
      <mesh position={[-3.5, 2.3, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[10, 4.8]} />
        <meshStandardMaterial color="#c4d6e3" roughness={0.8} />
      </mesh>
      <mesh position={[3.5, 2.3, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[10, 4.8]} />
        <meshStandardMaterial color="#c4d6e3" roughness={0.8} />
      </mesh>

      {/* Soft Glowing Hospital Window Behind Bed (Dramatic Backlight on Twist Reveal!) */}
      <group position={[0, 2.15, -2.14]}>
        <mesh>
          <planeGeometry args={[2.8, 1.9]} />
          <meshStandardMaterial
            color="#e8f6ff"
            emissive="#ccecff"
            emissiveIntensity={isDonorReveal ? 1.55 : 0.95}
            toneMapped={false}
          />
        </mesh>
        {/* Horizontal Venetian Blinds */}
        {[-0.65, -0.35, -0.05, 0.25, 0.55].map((by, i) => (
          <mesh key={i} position={[0, by, 0.03]}>
            <boxGeometry args={[2.76, 0.04, 0.02]} />
            <meshStandardMaterial color="#b4c8d6" roughness={0.6} />
          </mesh>
        ))}
      </group>

      {/* Mint-Blue Privacy Curtain Drawn to Left */}
      <mesh position={[-1.65, 1.55, -0.9]} castShadow>
        <boxGeometry args={[0.14, 2.65, 1.85]} />
        <meshStandardMaterial color="#9fc7d4" roughness={0.88} />
      </mesh>

      {/* Detailed 3D Hospital Bed */}
      <group position={[0, 0, -0.35]}>
        {/* Steel Bed Frame */}
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.32, 0.12, 2.1]} />
          <meshStandardMaterial color="#bcc8d2" metalness={0.55} roughness={0.35} />
        </mesh>
        {/* Bed Legs */}
        {[[-0.58, 0.2, -0.92], [0.58, 0.2, -0.92], [-0.58, 0.2, 0.92], [0.58, 0.2, 0.92]].map(([lx, ly, lz], i) => (
          <mesh key={i} position={[lx, ly, lz]} castShadow>
            <cylinderGeometry args={[0.03, 0.03, 0.4, 12]} />
            <meshStandardMaterial color="#8f9eab" metalness={0.6} roughness={0.35} />
          </mesh>
        ))}
        {/* Headboard */}
        <mesh position={[0, 0.88, -1.04]} castShadow>
          <boxGeometry args={[1.34, 0.88, 0.08]} />
          <meshStandardMaterial color="#e5edf2" roughness={0.55} />
        </mesh>
        {/* Crisp White Mattress */}
        <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.24, 0.18, 2.0]} />
          <meshStandardMaterial color="#f2f6fa" roughness={0.85} />
        </mesh>
        {/* Soft Pillow behind character */}
        <mesh position={[0, 0.78, -0.68]} rotation={[0.45, 0, 0]} castShadow>
          <boxGeometry args={[0.78, 0.22, 0.42]} />
          <meshStandardMaterial color="#ffffff" roughness={0.88} />
        </mesh>
        {/* Pale Cyan Hospital Blanket covering lower legs */}
        <mesh position={[0, 0.69, 0.36]} castShadow receiveShadow>
          <boxGeometry args={[1.28, 0.14, 1.24]} />
          <meshStandardMaterial color="#b4d5e4" roughness={0.88} />
        </mesh>
      </group>

      {/* Chrome IV Drip Stand + Glowing Saline Bag */}
      <group position={[-0.92, 0, -0.78]}>
        <mesh position={[0, 0.04, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.26, 0.06, 16]} />
          <meshStandardMaterial color="#8d9aa6" metalness={0.75} roughness={0.28} />
        </mesh>
        <mesh position={[0, 1.15, 0]} castShadow>
          <cylinderGeometry args={[0.018, 0.022, 2.22, 12]} />
          <meshStandardMaterial color="#cfd8e0" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0.14, 2.22, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.01, 0.01, 0.3, 8]} />
          <meshStandardMaterial color="#cfd8e0" metalness={0.85} roughness={0.22} />
        </mesh>
        {/* Translucent Saline IV Bag */}
        <mesh position={[0.24, 2.02, 0]} castShadow>
          <boxGeometry args={[0.14, 0.26, 0.06]} />
          <meshStandardMaterial
            color="#d8f4ff"
            transparent
            opacity={0.82}
            roughness={0.18}
            emissive="#9be3ff"
            emissiveIntensity={0.45}
          />
        </mesh>
      </group>

      {/* Bedside Glowing ECG Vital Signs Monitor */}
      <group position={[1.02, 0, -0.76]} rotation={[0, -0.32, 0]}>
        <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.58, 0.96, 0.48]} />
          <meshStandardMaterial color="#e4ecf2" roughness={0.55} />
        </mesh>
        <mesh position={[0, 1.24, 0]} castShadow>
          <boxGeometry args={[0.52, 0.38, 0.26]} />
          <meshStandardMaterial color="#2a323b" roughness={0.45} />
        </mesh>
        <mesh position={[0, 1.24, 0.135]}>
          <planeGeometry args={[0.45, 0.29]} />
          <meshStandardMaterial
            map={ecgTex}
            emissive="#4dffbe"
            emissiveMap={ecgTex}
            emissiveIntensity={1.28}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Clinical Overhead Cool-White Soft Lighting */}
      <pointLight position={[0, 3.0, 0.4]} intensity={isDonorReveal ? 3.2 : 2.5} distance={7.5} color="#e2f4ff" />

      {/* On Donor Reveal, drape Raka's recognizable black hoodie over the bedside rail so his identity is instant! */}
      {isDonorReveal && (
        <group position={[-0.78, 0.72, 0.15]} rotation={[0, 0.28, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.38, 0.34, 0.16]} />
            <meshStandardMaterial color="#22252e" roughness={0.88} />
          </mesh>
          <mesh scale={[1.07, 1.07, 1.12]}>
            <boxGeometry args={[0.38, 0.34, 0.16]} />
            <meshBasicMaterial color="#090a0d" side={THREE.BackSide} />
          </mesh>
        </group>
      )}
    </group>
  );
}
