import { useEffect, useMemo } from "react";
import * as THREE from "three";

function createLetterCanvasTexture(mode: "envelope" | "openLetter"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 768;
  const ctx = canvas.getContext("2d")!;

  // Warm handmade cream parchment paper
  const grad = ctx.createLinearGradient(0, 0, 1024, 768);
  grad.addColorStop(0, "#fdf6e7");
  grad.addColorStop(0.5, "#f8edd7");
  grad.addColorStop(1, "#efe0c2");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 768);

  // Subtle paper grain
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(120,90,50,0.03)" : "rgba(255,255,255,0.06)";
    ctx.fillRect((i * 197) % 1024, (i * 313) % 768, 3, 2);
  }

  if (mode === "envelope") {
    // Fold lines
    ctx.strokeStyle = "rgba(130, 104, 72, 0.35)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(20, 20);
    ctx.lineTo(512, 410);
    ctx.lineTo(1004, 20);
    ctx.stroke();

    // Wax red seal
    ctx.fillStyle = "#b53344";
    ctx.beginPath();
    ctx.arc(512, 412, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#7e1d2b";
    ctx.lineWidth = 6;
    ctx.stroke();

    // Handwritten label
    ctx.fillStyle = "#3a2c22";
    ctx.font = "italic 600 58px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("Untukmu, Sayang", 512, 600);
  } else {
    // Border frame
    ctx.strokeStyle = "rgba(176, 138, 86, 0.45)";
    ctx.lineWidth = 6;
    ctx.strokeRect(42, 42, 940, 684);

    // Faint ruled lines
    ctx.strokeStyle = "rgba(160, 130, 96, 0.18)";
    ctx.lineWidth = 2;
    for (let y = 165; y <= 650; y += 64) {
      ctx.beginPath();
      ctx.moveTo(85, y);
      ctx.lineTo(939, y);
      ctx.stroke();
    }

    ctx.fillStyle = "#2f241c";
    ctx.textAlign = "left";
    ctx.font = "italic 700 44px Georgia, serif";
    ctx.fillText("Sayang,", 102, 152);

    ctx.font = "italic 500 36px Georgia, serif";
    ctx.fillText("Mungkin aku tidak bisa memberimu", 102, 232);
    ctx.fillText("supercar atau mansion mewah...", 102, 296);

    ctx.fillText("Tapi jauh sebelum kamu meminta,", 102, 392);
    ctx.fillStyle = "#8a2936";
    ctx.font = "italic 700 38px Georgia, serif";
    ctx.fillText("aku sudah memberikan sebagian diriku,", 102, 456);
    ctx.fillText("agar kamu tetap bisa hidup.", 102, 520);

    ctx.fillStyle = "#5c4a3c";
    ctx.font = "italic 500 32px Georgia, serif";
    ctx.textAlign = "right";
    ctx.fillText("— Selalu mencintaimu", 910, 646);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Diegetic 3D Hero Letter / Wax-Sealed Envelope for Close-Up Emotional Inserts
 */
export function LetterInsertProp({
  mode = "openLetter",
  position = [0, 1.25, 0],
  rotation = [0, 0, 0],
  scale = 1,
  glowIntensity = 0.25,
}: {
  mode?: "envelope" | "openLetter";
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  glowIntensity?: number;
}) {
  const tex = useMemo(() => createLetterCanvasTexture(mode), [mode]);
  useEffect(() => () => tex.dispose(), [tex]);

  return (
    <group position={position} rotation={rotation} scale={scale} name="LetterInsertProp">
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.92, 0.69, 0.018]} />
        <meshStandardMaterial
          map={tex}
          roughness={0.82}
          emissive="#ffe2aa"
          emissiveIntensity={glowIntensity}
        />
      </mesh>
      <mesh scale={[1.03, 1.03, 1.35]}>
        <boxGeometry args={[0.92, 0.69, 0.018]} />
        <meshBasicMaterial color="#090a0d" side={THREE.BackSide} />
      </mesh>
    </group>
  );
}
