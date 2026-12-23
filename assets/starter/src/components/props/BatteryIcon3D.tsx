import { useEffect, useMemo } from "react";
import * as THREE from "three";

interface BatteryIcon3DProps {
  percent: number; // 0..100
  position: [number, number, number];
  storyTime: number;
  blinkWhenLow?: boolean;
  scale?: number;
}

function createPercentBadgeTexture(pct: number, fillHex: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 112;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 112);

  // Pill background
  ctx.fillStyle = "rgba(12, 16, 24, 0.86)";
  ctx.strokeStyle = fillHex;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(14, 12, 228, 88, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 52px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`${Math.round(pct)}%`, 128, 58);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Floating 3D Holographic Battery Icon with selective Bloom emissive bar + crisp percentage badge.
 */
export function BatteryIcon3D({
  percent,
  position,
  storyTime,
  blinkWhenLow = true,
  scale = 1,
}: BatteryIcon3DProps) {
  const clamped = Math.max(1, Math.min(100, Math.round(percent)));
  const fillRatio = Math.max(0.06, clamped / 100);

  const fillColor =
    clamped <= 10
      ? "#ff3b47"
      : clamped <= 35
        ? "#ff9f2e"
        : clamped <= 60
          ? "#ffd23f"
          : "#3be881";

  // Low-battery 1% pulse (smooth deterministic blink, never harsh flicker)
  const isCritical = clamped <= 5 && blinkWhenLow;
  const pulse = isCritical ? 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(storyTime * 7.5)) : 1.0;

  const badgeTex = useMemo(() => createPercentBadgeTexture(clamped, fillColor), [clamped, fillColor]);
  useEffect(() => () => badgeTex.dispose(), [badgeTex]);

  const hoverY = Math.sin(storyTime * 2.4 + position[0]) * 0.025;
  const barWidth = 0.34 * fillRatio;
  const barOffsetX = -0.17 + barWidth * 0.5;

  return (
    <group position={[position[0], position[1] + hoverY, position[2]]} scale={scale}>
      {/* Outer dark glass casing */}
      <mesh>
        <boxGeometry args={[0.42, 0.22, 0.08]} />
        <meshStandardMaterial color="#181e2b" roughness={0.25} metalness={0.6} transparent opacity={0.88} />
      </mesh>
      {/* Positive terminal nub */}
      <mesh position={[0.23, 0, 0]}>
        <boxGeometry args={[0.045, 0.1, 0.06]} />
        <meshStandardMaterial color="#c4cfde" roughness={0.3} metalness={0.8} />
      </mesh>
      {/* Glowing emissive charge bar (triggers subtle Bloom!) */}
      <mesh position={[barOffsetX, 0, 0.015]}>
        <boxGeometry args={[barWidth, 0.14, 0.06]} />
        <meshStandardMaterial
          color={fillColor}
          emissive={fillColor}
          emissiveIntensity={(1.35 + (clamped === 100 ? 0.45 : 0)) * pulse}
          roughness={0.2}
        />
      </mesh>
      {/* Crisp readable percentage pill above casing */}
      <mesh position={[0, 0.22, 0.01]}>
        <planeGeometry args={[0.42, 0.18]} />
        <meshBasicMaterial map={badgeTex} transparent />
      </mesh>
    </group>
  );
}
