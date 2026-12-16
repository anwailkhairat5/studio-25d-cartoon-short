import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { createLightPlasterWallTextures } from "../../utils/proceduralTextures";

// Exact known Y top surface of clinic towel on exam table so sick Roki lies flush!
export const EXAM_TABLE_Y = 0.88;

function createVetChartCanvas(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 440;
  c.height = 560;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#f7fbfc";
  ctx.fillRect(0, 0, 440, 560);
  ctx.strokeStyle = "#3a8994";
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 412, 532);
  ctx.fillStyle = "#2b6f7a";
  ctx.font = "bold 34px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("KLINIK HEWAN", 220, 78);
  // Green medical cross
  ctx.fillStyle = "#48a68e";
  ctx.fillRect(195, 112, 50, 140);
  ctx.fillRect(150, 157, 140, 50);
  // Subtle heart-paw lines
  ctx.fillStyle = "#5b7f87";
  ctx.font = "500 22px sans-serif";
  ctx.fillText("Perawatan & Kesehatan", 220, 315);
  ctx.fillStyle = "#d9eef0";
  ctx.fillRect(62, 355, 316, 20);
  ctx.fillRect(62, 395, 260, 20);
  ctx.fillRect(62, 435, 290, 20);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function VetClinicScene() {
  const plaster = useMemo(() => createLightPlasterWallTextures(), []);
  const chartTex = useMemo(() => createVetChartCanvas(), []);

  useEffect(() => {
    return () => {
      plaster.map.dispose();
      plaster.roughnessMap.dispose();
      plaster.bumpMap.dispose();
      chartTex.dispose();
    };
  }, [plaster, chartTex]);

  return (
    <group name="VetClinicScene">
      {/* Clean Light Mint-Grey Tiled Clinic Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial color="#dde6e8" roughness={0.52} metalness={0.05} />
      </mesh>
      {/* Subtle floor tile grid lines */}
      {[-2, -1, 0, 1, 2].map((pos, idx) => (
        <group key={idx}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[pos, 0.002, 0]}>
            <planeGeometry args={[0.015, 8]} />
            <meshStandardMaterial color="#c4d1d4" roughness={0.7} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, pos]}>
            <planeGeometry args={[8, 0.015]} />
            <meshStandardMaterial color="#c4d1d4" roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* Clean Clinic Walls + Mint Wainscoting */}
      <mesh position={[0, 2.1, -2.1]} receiveShadow>
        <boxGeometry args={[10, 4.2, 0.16]} />
        <meshStandardMaterial map={plaster.map} roughness={0.86} color="#eef5f6" />
      </mesh>
      <mesh position={[0, 0.58, -2.0]} receiveShadow>
        <boxGeometry args={[9.8, 1.16, 0.06]} />
        <meshStandardMaterial color="#cce1e3" roughness={0.68} />
      </mesh>
      <mesh position={[-3.4, 2.1, 0.4]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[7, 4.2, 0.16]} />
        <meshStandardMaterial map={plaster.map} roughness={0.88} color="#eef5f6" />
      </mesh>
      <mesh position={[3.4, 2.1, 0.4]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[7, 4.2, 0.16]} />
        <meshStandardMaterial map={plaster.map} roughness={0.88} color="#eef5f6" />
      </mesh>

      {/* Wall Veterinary Chart */}
      <group position={[-0.95, 1.88, -1.99]}>
        <mesh castShadow>
          <boxGeometry args={[0.68, 0.86, 0.035]} />
          <meshStandardMaterial color="#466b73" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[0.6, 0.78]} />
          <meshStandardMaterial map={chartTex} roughness={0.65} />
        </mesh>
      </group>

      {/* Glass Medical Cabinet on Back-Right */}
      <group position={[1.35, 0, -1.62]}>
        <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 1.04, 0.52]} />
          <meshStandardMaterial color="#f5f9fa" roughness={0.42} />
        </mesh>
        <mesh position={[0, 1.56, -0.06]} castShadow receiveShadow>
          <boxGeometry args={[1.12, 1.02, 0.4]} />
          <meshStandardMaterial color="#e6f0f2" roughness={0.38} />
        </mesh>
        {/* Medicine bottles on shelf */}
        {[-0.32, -0.14, 0.08, 0.28].map((bx, i) => (
          <mesh key={i} position={[bx, 1.18, 0.02]} castShadow>
            <cylinderGeometry args={[0.038, 0.038, 0.14, 14]} />
            <meshStandardMaterial color={i % 2 === 0 ? "#5ca9b8" : "#d9896c"} roughness={0.35} />
          </mesh>
        ))}
      </group>

      {/* === STAINLESS STEEL VETERINARY EXAM TABLE (Top Towel strictly at Y = EXAM_TABLE_Y = 0.88) === */}
      <group position={[0, 0, -0.35]}>
        {/* Pedestal Base */}
        <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.88, 0.1, 0.62]} />
          <meshStandardMaterial color="#b2c0c7" roughness={0.32} metalness={0.65} />
        </mesh>
        <mesh position={[0, 0.44, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.17, 0.74, 22]} />
          <meshStandardMaterial color="#c9d5db" roughness={0.28} metalness={0.72} />
        </mesh>
        {/* Brushed Steel Table Top (top at y=0.84) */}
        <mesh position={[0, 0.81, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.42, 0.06, 0.82]} />
          <meshStandardMaterial color="#d9e3e8" roughness={0.26} metalness={0.72} />
        </mesh>
        {/* Soft Folded Pastel Blue Clinic Towel (top strictly at y=0.88) */}
        <mesh position={[0, 0.86, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.98, 0.04, 0.62]} />
          <meshStandardMaterial color="#cde4ec" roughness={0.93} />
        </mesh>
        {/* Small Stethoscope resting neatly on right corner of table */}
        <mesh position={[0.52, 0.855, 0.18]} rotation={[Math.PI / 2, 0, 0.4]}>
          <torusGeometry args={[0.075, 0.011, 10, 22, Math.PI * 1.4]} />
          <meshStandardMaterial color="#2f4150" roughness={0.48} />
        </mesh>
        <mesh position={[0.48, 0.855, 0.25]}>
          <cylinderGeometry args={[0.026, 0.026, 0.014, 16]} />
          <meshStandardMaterial color="#cfd8de" roughness={0.22} metalness={0.85} />
        </mesh>
      </group>

      {/* Overhead Soft Clinical Exam Lamp Fixture */}
      <group position={[0, 2.52, -0.35]}>
        <mesh position={[0, 0.35, 0]}>
          <cylinderGeometry args={[0.028, 0.028, 0.7, 12]} />
          <meshStandardMaterial color="#c0ccd4" roughness={0.35} metalness={0.65} />
        </mesh>
        <mesh castShadow>
          <cylinderGeometry args={[0.24, 0.36, 0.12, 24]} />
          <meshStandardMaterial color="#f2f6f8" roughness={0.38} />
        </mesh>
        <mesh position={[0, -0.062, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.31, 24]} />
          <meshStandardMaterial color="#ffffff" emissive="#f4fbff" emissiveIntensity={1.2} />
        </mesh>
      </group>
    </group>
  );
}
