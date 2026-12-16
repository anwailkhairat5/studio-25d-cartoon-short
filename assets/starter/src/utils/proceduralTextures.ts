import * as THREE from "three";

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Generates warm realistic hardwood plank floor PBR maps (albedo, roughness, bump).
 */
export function createWoodFloorTextures(repeatX = 3, repeatY = 3): PBRTextureSet {
  const size = 1024;
  const albedoCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  albedoCanvas.width = roughCanvas.width = bumpCanvas.width = size;
  albedoCanvas.height = roughCanvas.height = bumpCanvas.height = size;

  const aCtx = albedoCanvas.getContext("2d")!;
  const rCtx = roughCanvas.getContext("2d")!;
  const bCtx = bumpCanvas.getContext("2d")!;

  const rand = seededRand(42);
  const plankRows = 8;
  const plankH = size / plankRows;

  aCtx.fillStyle = "#5c3d28";
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#989898";
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#888888";
  bCtx.fillRect(0, 0, size, size);

  for (let row = 0; row < plankRows; row++) {
    const y = row * plankH;
    const joints = 2;
    const offset = (row % 2) * (size * 0.37) + rand() * 90;

    for (let j = -1; j <= joints; j++) {
      const plankW = size / joints;
      const x0 = j * plankW + (offset % plankW);

      const tone = (rand() - 0.5) * 26;
      const r = Math.min(255, Math.max(40, Math.round(118 + tone)));
      const g = Math.min(255, Math.max(30, Math.round(78 + tone * 0.72)));
      const b = Math.min(255, Math.max(20, Math.round(50 + tone * 0.5)));

      aCtx.fillStyle = `rgb(${r},${g},${b})`;
      aCtx.fillRect(x0, y, plankW, plankH);

      const roughBase = Math.round(135 + (rand() - 0.5) * 35);
      rCtx.fillStyle = `rgb(${roughBase},${roughBase},${roughBase})`;
      rCtx.fillRect(x0, y, plankW, plankH);

      // Wood grain fibers
      const grainLines = 36;
      for (let gIdx = 0; gIdx < grainLines; gIdx++) {
        const gy = y + (gIdx / grainLines) * plankH;
        const alpha = 0.05 + rand() * 0.12;
        const dark = rand() > 0.35;
        aCtx.strokeStyle = dark
          ? `rgba(42, 24, 12, ${alpha})`
          : `rgba(175, 125, 84, ${alpha * 0.65})`;
        aCtx.lineWidth = 1 + rand() * 2.2;
        aCtx.beginPath();
        const waveAmp = 1.5 + rand() * 4;
        const waveFreq = 0.008 + rand() * 0.012;
        const phase = rand() * Math.PI * 2;
        for (let px = x0; px <= x0 + plankW; px += 24) {
          const py = gy + Math.sin(px * waveFreq + phase) * waveAmp;
          if (px === x0) aCtx.moveTo(px, py);
          else aCtx.lineTo(px, py);
        }
        aCtx.stroke();

        // Subtle grain bump & roughness variation
        bCtx.strokeStyle = dark
          ? `rgba(60, 60, 60, ${alpha * 0.9})`
          : `rgba(180, 180, 180, ${alpha * 0.7})`;
        bCtx.lineWidth = 1.2;
        bCtx.beginPath();
        bCtx.moveTo(x0, gy);
        bCtx.lineTo(x0 + plankW, gy);
        bCtx.stroke();
      }

      // Plank vertical seam
      aCtx.fillStyle = "rgba(24, 14, 8, 0.85)";
      aCtx.fillRect(x0, y, 3, plankH);
      rCtx.fillStyle = "rgb(235, 235, 235)";
      rCtx.fillRect(x0, y, 3, plankH);
      bCtx.fillStyle = "rgb(25, 25, 25)";
      bCtx.fillRect(x0, y, 4, plankH);
    }

    // Horizontal plank groove
    aCtx.fillStyle = "rgba(22, 13, 8, 0.85)";
    aCtx.fillRect(0, y, size, 3.5);
    rCtx.fillStyle = "rgb(240, 240, 240)";
    rCtx.fillRect(0, y, size, 3.5);
    bCtx.fillStyle = "rgb(20, 20, 20)";
    bCtx.fillRect(0, y, size, 4);
  }

  return {
    map: configureTexture(albedoCanvas, repeatX, repeatY, true),
    roughnessMap: configureTexture(roughCanvas, repeatX, repeatY, false),
    bumpMap: configureTexture(bumpCanvas, repeatX, repeatY, false),
  };
}

/**
 * Generates dark walnut wood grain PBR textures for desk & bookshelf.
 */
export function createWalnutWoodTextures(): PBRTextureSet {
  const size = 512;
  const albedoCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  albedoCanvas.width = roughCanvas.width = bumpCanvas.width = size;
  albedoCanvas.height = roughCanvas.height = bumpCanvas.height = size;

  const aCtx = albedoCanvas.getContext("2d")!;
  const rCtx = roughCanvas.getContext("2d")!;
  const bCtx = bumpCanvas.getContext("2d")!;
  const rand = seededRand(108);

  aCtx.fillStyle = "#4c3222";
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#8c8c8c";
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 160; i++) {
    const y = rand() * size;
    const dark = rand() > 0.3;
    const alpha = 0.06 + rand() * 0.16;
    aCtx.strokeStyle = dark
      ? `rgba(26, 15, 9, ${alpha})`
      : `rgba(128, 86, 56, ${alpha * 0.7})`;
    aCtx.lineWidth = 1 + rand() * 3;
    aCtx.beginPath();
    const freq = 0.01 + rand() * 0.015;
    const amp = 2 + rand() * 5;
    const ph = rand() * Math.PI * 2;
    for (let x = 0; x <= size; x += 16) {
      const py = y + Math.sin(x * freq + ph) * amp;
      if (x === 0) aCtx.moveTo(x, py);
      else aCtx.lineTo(x, py);
    }
    aCtx.stroke();

    rCtx.strokeStyle = dark
      ? `rgba(170, 170, 170, ${alpha})`
      : `rgba(110, 110, 110, ${alpha})`;
    rCtx.lineWidth = 2;
    rCtx.beginPath();
    rCtx.moveTo(0, y);
    rCtx.lineTo(size, y);
    rCtx.stroke();

    bCtx.strokeStyle = dark
      ? `rgba(55, 55, 55, ${alpha})`
      : `rgba(175, 175, 175, ${alpha})`;
    bCtx.lineWidth = 1.5;
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(size, y);
    bCtx.stroke();
  }

  return {
    map: configureTexture(albedoCanvas, 2, 1, true),
    roughnessMap: configureTexture(roughCanvas, 2, 1, false),
    bumpMap: configureTexture(bumpCanvas, 2, 1, false),
  };
}

/**
 * Generates cozy woven fabric rug PBR maps.
 */
export function createRugFabricTextures(): PBRTextureSet {
  const size = 512;
  const albedoCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  albedoCanvas.width = roughCanvas.width = bumpCanvas.width = size;
  albedoCanvas.height = roughCanvas.height = bumpCanvas.height = size;

  const aCtx = albedoCanvas.getContext("2d")!;
  const rCtx = roughCanvas.getContext("2d")!;
  const bCtx = bumpCanvas.getContext("2d")!;
  const rand = seededRand(777);

  // Warm charcoal-oatmeal woven base
  aCtx.fillStyle = "#363338";
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#e6e6e6";
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  // Woven cross-hatch threads
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const checker = ((x >> 2) + (y >> 2)) % 2 === 0;
      const jitter = (rand() - 0.5) * 16;
      const base = checker ? 62 + jitter : 48 + jitter;
      aCtx.fillStyle = `rgb(${Math.round(base + 4)}, ${Math.round(base)}, ${Math.round(base + 2)})`;
      aCtx.fillRect(x, y, 4, 4);

      const bVal = checker ? 165 : 92;
      bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
      bCtx.fillRect(x, y, 3, 3);
    }
  }

  // Warm terracotta & cream studio border stripes
  aCtx.strokeStyle = "#b56a45";
  aCtx.lineWidth = 14;
  aCtx.strokeRect(26, 26, size - 52, size - 52);

  aCtx.strokeStyle = "rgba(232, 218, 198, 0.55)";
  aCtx.lineWidth = 4;
  aCtx.strokeRect(46, 46, size - 92, size - 92);

  // Subtle geometric diamond motifs
  aCtx.strokeStyle = "rgba(220, 195, 165, 0.22)";
  aCtx.lineWidth = 3;
  for (let gx = 96; gx <= size - 96; gx += 64) {
    for (let gy = 96; gy <= size - 96; gy += 64) {
      aCtx.beginPath();
      aCtx.moveTo(gx, gy - 14);
      aCtx.lineTo(gx + 14, gy);
      aCtx.lineTo(gx, gy + 14);
      aCtx.lineTo(gx - 14, gy);
      aCtx.closePath();
      aCtx.stroke();
    }
  }

  return {
    map: configureTexture(albedoCanvas, 1, 1, true),
    roughnessMap: configureTexture(roughCanvas, 1, 1, false),
    bumpMap: configureTexture(bumpCanvas, 1, 1, false),
  };
}

/**
 * Generates matte architectural plaster wall PBR textures.
 */
export function createPlasterWallTextures(): PBRTextureSet {
  const size = 512;
  const albedoCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  albedoCanvas.width = roughCanvas.width = bumpCanvas.width = size;
  albedoCanvas.height = roughCanvas.height = bumpCanvas.height = size;

  const aCtx = albedoCanvas.getContext("2d")!;
  const rCtx = roughCanvas.getContext("2d")!;
  const bCtx = bumpCanvas.getContext("2d")!;
  const rand = seededRand(901);

  aCtx.fillStyle = "#2b2f38";
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#dcdcdc";
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  // Soft cloudy plaster mottling
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 14 + rand() * 48;
    const light = rand() > 0.5;
    const grad = aCtx.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, light ? "rgba(65, 71, 84, 0.08)" : "rgba(22, 24, 30, 0.09)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    aCtx.fillStyle = grad;
    aCtx.beginPath();
    aCtx.arc(x, y, rad, 0, Math.PI * 2);
    aCtx.fill();

    const bVal = light ? 148 : 108;
    bCtx.fillStyle = `rgba(${bVal},${bVal},${bVal},0.16)`;
    bCtx.beginPath();
    bCtx.arc(x, y, rad * 0.45, 0, Math.PI * 2);
    bCtx.fill();
  }

  return {
    map: configureTexture(albedoCanvas, 2, 2, true),
    roughnessMap: configureTexture(roughCanvas, 2, 2, false),
    bumpMap: configureTexture(bumpCanvas, 2, 2, false),
  };
}

/**
 * Generates clean neutral-ivory architectural plaster wall PBR textures so material color & lights
 * accurately express Daytime, Golden Hour, Warm Night, and Cold Moonlight without dark-base crushing!
 */
export function createLightPlasterWallTextures(): PBRTextureSet {
  const size = 512;
  const albedoCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  albedoCanvas.width = roughCanvas.width = bumpCanvas.width = size;
  albedoCanvas.height = roughCanvas.height = bumpCanvas.height = size;

  const aCtx = albedoCanvas.getContext("2d")!;
  const rCtx = roughCanvas.getContext("2d")!;
  const bCtx = bumpCanvas.getContext("2d")!;
  const rand = seededRand(919);

  aCtx.fillStyle = "#e6e2dc";
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#dcdcdc";
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 16 + rand() * 52;
    const light = rand() > 0.5;
    const grad = aCtx.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, light ? "rgba(255, 252, 246, 0.14)" : "rgba(182, 174, 162, 0.13)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    aCtx.fillStyle = grad;
    aCtx.beginPath();
    aCtx.arc(x, y, rad, 0, Math.PI * 2);
    aCtx.fill();

    const bVal = light ? 152 : 104;
    bCtx.fillStyle = `rgba(${bVal},${bVal},${bVal},0.18)`;
    bCtx.beginPath();
    bCtx.arc(x, y, rad * 0.45, 0, Math.PI * 2);
    bCtx.fill();
  }

  return {
    map: configureTexture(albedoCanvas, 2, 2, true),
    roughnessMap: configureTexture(roughCanvas, 2, 2, false),
    bumpMap: configureTexture(bumpCanvas, 2, 2, false),
  };
}

/**
 * Generates brushed dark anodized metal PBR textures.
 */
export function createBrushedMetalTextures(): PBRTextureSet {
  const size = 256;
  const albedoCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  albedoCanvas.width = roughCanvas.width = bumpCanvas.width = size;
  albedoCanvas.height = roughCanvas.height = bumpCanvas.height = size;

  const aCtx = albedoCanvas.getContext("2d")!;
  const rCtx = roughCanvas.getContext("2d")!;
  const bCtx = bumpCanvas.getContext("2d")!;
  const rand = seededRand(303);

  aCtx.fillStyle = "#23262d";
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#6e6e6e";
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 320; i++) {
    const y = rand() * size;
    const v = 30 + Math.round(rand() * 24);
    aCtx.fillStyle = `rgba(${v},${v + 2},${v + 6},0.25)`;
    aCtx.fillRect(0, y, size, 1);

    const rv = 85 + Math.round(rand() * 55);
    rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.35)`;
    rCtx.fillRect(0, y, size, 1);

    const bv = 110 + Math.round(rand() * 36);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    bCtx.fillRect(0, y, size, 1);
  }

  return {
    map: configureTexture(albedoCanvas, 2, 2, true),
    roughnessMap: configureTexture(roughCanvas, 2, 2, false),
    bumpMap: configureTexture(bumpCanvas, 2, 2, false),
  };
}

/**
 * Generates a realistic glowing ultrawide animation-workstation monitor texture.
 */
export function createMonitorScreenTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 440;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // Dark NLE / 3D Editor background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#0b1220");
  bg.addColorStop(1, "#121b2e");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Top toolbar
  ctx.fillStyle = "#162137";
  ctx.fillRect(0, 0, w, 34);
  ctx.fillStyle = "#f5a65b";
  ctx.beginPath();
  ctx.arc(20, 17, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#58c7f3";
  ctx.fillRect(36, 12, 110, 10);
  ctx.fillStyle = "#344666";
  ctx.fillRect(160, 12, 80, 10);
  ctx.fillRect(250, 12, 80, 10);

  // Left Outliner panel
  ctx.fillStyle = "#0e1729";
  ctx.fillRect(12, 46, 178, 224);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i === 2 ? "rgba(88, 199, 243, 0.25)" : "rgba(255,255,255,0.06)";
    ctx.fillRect(22, 60 + i * 24, 156, 16);
    ctx.fillStyle = i === 2 ? "#58c7f3" : "#6a7e9e";
    ctx.fillRect(30, 65 + i * 24, 70 + ((i * 23) % 55), 6);
  }

  // Center Viewport preview (warm studio scene glow)
  const vpGrad = ctx.createRadialGradient(480, 150, 20, 480, 158, 220);
  vpGrad.addColorStop(0, "#3b2c2a");
  vpGrad.addColorStop(0.55, "#192338");
  vpGrad.addColorStop(1, "#0d1322");
  ctx.fillStyle = vpGrad;
  ctx.fillRect(204, 46, 560, 224);

  // Grid & stylized character silhouette inside monitor viewport
  ctx.strokeStyle = "rgba(88, 199, 243, 0.14)";
  ctx.lineWidth = 1;
  for (let x = 224; x < 760; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 46);
    ctx.lineTo(x, 270);
    ctx.stroke();
  }
  ctx.fillStyle = "#f5a65b";
  ctx.beginPath();
  ctx.arc(484, 132, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#222836";
  ctx.fillRect(466, 158, 36, 52);

  // Right Inspector / Waveform scopes
  ctx.fillStyle = "#0e1729";
  ctx.fillRect(778, 46, 234, 224);
  ctx.strokeStyle = "#58c7f3";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 794; x < 996; x += 6) {
    const py = 115 + Math.sin(x * 0.08) * 26 + Math.cos(x * 0.19) * 14;
    if (x === 794) ctx.moveTo(x, py);
    else ctx.lineTo(x, py);
  }
  ctx.stroke();

  ctx.strokeStyle = "#f5a65b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 794; x < 996; x += 6) {
    const py = 205 + Math.cos(x * 0.06) * 22 + Math.sin(x * 0.13) * 11;
    if (x === 794) ctx.moveTo(x, py);
    else ctx.lineTo(x, py);
  }
  ctx.stroke();

  // Bottom Timeline tracks
  ctx.fillStyle = "#0c1322";
  ctx.fillRect(12, 282, w - 24, 146);

  const trackColors = ["#58c7f3", "#f5a65b", "#34d399", "#a78bfa"];
  for (let t = 0; t < 4; t++) {
    const ty = 296 + t * 32;
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    ctx.fillRect(24, ty, w - 48, 22);
    ctx.fillStyle = trackColors[t];
    ctx.globalAlpha = 0.72;
    ctx.fillRect(44 + t * 65, ty + 3, 210 + (t % 2) * 120, 16);
    ctx.fillRect(410 + t * 40, ty + 3, 180 + t * 35, 16);
    ctx.fillRect(730, ty + 3, 190 - t * 20, 16);
    ctx.globalAlpha = 1;
  }

  // Red playhead
  ctx.fillStyle = "#f43f5e";
  ctx.fillRect(520, 282, 3, 146);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates stylized framed cinema poster art textures.
 */
export function createPosterTexture(variant: "sunset" | "studio"): THREE.CanvasTexture {
  const w = 384;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  if (variant === "sunset") {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#1c243b");
    grad.addColorStop(0.55, "#b35847");
    grad.addColorStop(1, "#f2b872");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "#fff1d6";
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.44, 74, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#161926";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.lineTo(w * 0.34, h * 0.56);
    ctx.lineTo(w * 0.68, h * 0.68);
    ctx.lineTo(w, h * 0.54);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = "#161b26";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "#f5a65b";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.42, 95, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#58c7f3";
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.42, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e6e9f0";
    ctx.fillRect(72, h * 0.72, 240, 12);
    ctx.fillStyle = "rgba(230,233,240,0.45)";
    ctx.fillRect(108, h * 0.78, 168, 8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates carved warm European limestone ashlar masonry PBR textures for luxury mansion facades.
 */
export function createLimestoneAshlarTextures(repeatX = 4, repeatY = 3): PBRTextureSet {
  const size = 512;
  const albedoCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  albedoCanvas.width = roughCanvas.width = bumpCanvas.width = size;
  albedoCanvas.height = roughCanvas.height = bumpCanvas.height = size;

  const aCtx = albedoCanvas.getContext("2d")!;
  const rCtx = roughCanvas.getContext("2d")!;
  const bCtx = bumpCanvas.getContext("2d")!;
  const rand = seededRand(1204);

  aCtx.fillStyle = "#e6ddd0";
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#b8b8b8";
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#969696";
  bCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + offset;
      const y = r * rh;
      const v = Math.round((rand() - 0.5) * 14);
      aCtx.fillStyle = `rgb(${232 + v}, ${222 + v}, ${207 + v})`;
      aCtx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
      const bv = Math.round(148 + (rand() - 0.5) * 20);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
      // Recessed mortar grooves
      aCtx.strokeStyle = "rgba(130, 118, 102, 0.55)";
      aCtx.lineWidth = 3;
      aCtx.strokeRect(x, y, cw, rh);
      bCtx.strokeStyle = "rgb(52,52,52)";
      bCtx.lineWidth = 3.5;
      bCtx.strokeRect(x, y, cw, rh);
    }
  }
  for (let i = 0; i < 600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    aCtx.fillStyle = rand() > 0.5 ? "rgba(255,250,242,0.12)" : "rgba(155,140,122,0.10)";
    aCtx.fillRect(x, y, 4 + rand() * 8, 3 + rand() * 5);
  }

  return {
    map: configureTexture(albedoCanvas, repeatX, repeatY, true),
    roughnessMap: configureTexture(roughCanvas, repeatX, repeatY, false),
    bumpMap: configureTexture(bumpCanvas, repeatX, repeatY, false),
  };
}

/**
 * Generates scalloped European slate roof shingle PBR textures.
 */
export function createSlateRoofTileTextures(repeatX = 5, repeatY = 3): PBRTextureSet {
  const size = 512;
  const albedoCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  albedoCanvas.width = roughCanvas.width = bumpCanvas.width = size;
  albedoCanvas.height = roughCanvas.height = bumpCanvas.height = size;

  const aCtx = albedoCanvas.getContext("2d")!;
  const rCtx = roughCanvas.getContext("2d")!;
  const bCtx = bumpCanvas.getContext("2d")!;
  const rand = seededRand(2401);

  aCtx.fillStyle = "#2b3547";
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#989898";
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#888888";
  bCtx.fillRect(0, 0, size, size);

  const rows = 10;
  const cols = 8;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + offset;
      const y = r * rh;
      const tone = Math.round((rand() - 0.5) * 18);
      aCtx.fillStyle = `rgb(${44 + tone}, ${55 + tone}, ${72 + tone})`;
      aCtx.fillRect(x + 1, y + 1, cw - 2, rh - 2);
      // Bottom shingle shadow lip
      aCtx.fillStyle = "rgba(14, 19, 28, 0.7)";
      aCtx.fillRect(x, y + rh - 4, cw, 4);
      aCtx.fillStyle = "rgba(120, 142, 175, 0.22)";
      aCtx.fillRect(x + 2, y + 2, cw - 4, 3);
      bCtx.fillStyle = "rgb(42,42,42)";
      bCtx.fillRect(x, y + rh - 4, cw, 4);
    }
  }

  return {
    map: configureTexture(albedoCanvas, repeatX, repeatY, true),
    roughnessMap: configureTexture(roughCanvas, repeatX, repeatY, false),
    bumpMap: configureTexture(bumpCanvas, repeatX, repeatY, false),
  };
}

/**
 * Generates warm European stone cobblestone courtyard paving PBR textures.
 */
export function createCobblestonePavingTextures(repeatX = 5, repeatY = 5): PBRTextureSet {
  const size = 512;
  const albedoCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  albedoCanvas.width = roughCanvas.width = bumpCanvas.width = size;
  albedoCanvas.height = roughCanvas.height = bumpCanvas.height = size;

  const aCtx = albedoCanvas.getContext("2d")!;
  const rCtx = roughCanvas.getContext("2d")!;
  const bCtx = bumpCanvas.getContext("2d")!;
  const rand = seededRand(3311);

  aCtx.fillStyle = "#8a7f72";
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#c8c8c8";
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#484848";
  bCtx.fillRect(0, 0, size, size);

  const rows = 12;
  const cols = 8;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off;
      const y = r * rh;
      const v = Math.round((rand() - 0.5) * 28);
      aCtx.fillStyle = `rgb(${198 + v}, ${188 + v}, ${174 + v})`;
      aCtx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
      const bv = Math.round(168 + (rand() - 0.5) * 30);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
    }
  }

  return {
    map: configureTexture(albedoCanvas, repeatX, repeatY, true),
    roughnessMap: configureTexture(roughCanvas, repeatX, repeatY, false),
    bumpMap: configureTexture(bumpCanvas, repeatX, repeatY, false),
  };
}


export interface MicroSurfaceMaps {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

let cachedFabricMaps: MicroSurfaceMaps | null = null;
let cachedFurMaps: MicroSurfaceMaps | null = null;

/**
 * Clean, subtle cotton/knit fabric micro-weave maps (bump + roughness only — preserves exact outfit albedo!).
 * Cached as a singleton so all characters share GPU memory with zero flicker or noise artifacts.
 */
export function getFineFabricWeaveMaps(): MicroSurfaceMaps {
  if (cachedFabricMaps) return cachedFabricMaps;
  const size = 256;
  const bumpCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  bumpCanvas.width = roughCanvas.width = size;
  bumpCanvas.height = roughCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d")!;
  const rCtx = roughCanvas.getContext("2d")!;

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#d8d8d8";
  rCtx.fillRect(0, 0, size, size);

  const step = 4;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const parity = ((x / step + y / step) | 0) % 2;
      const bVal = parity === 0 ? 152 : 106;
      const rVal = parity === 0 ? 210 : 232;
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(x, y, step - 1, step - 1);
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fillRect(x, y, step - 1, step - 1);
    }
  }
  bCtx.fillStyle = "rgba(180,180,180,0.16)";
  for (let x = 0; x < size; x += 16) {
    bCtx.fillRect(x, 0, 2, size);
  }

  cachedFabricMaps = {
    bumpMap: configureTexture(bumpCanvas, 6, 6, false),
    roughnessMap: configureTexture(roughCanvas, 6, 6, false),
  };
  return cachedFabricMaps;
}

/**
 * Directional velvety micro-fur bump & roughness sheen maps for stylized animals (Roki & dogs).
 * Adds soft organic rim-light softness in close-ups without looking dirty or noisy.
 */
export function getSoftFurMicroMaps(): MicroSurfaceMaps {
  if (cachedFurMaps) return cachedFurMaps;
  const size = 256;
  const bumpCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  bumpCanvas.width = roughCanvas.width = size;
  bumpCanvas.height = roughCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d")!;
  const rCtx = roughCanvas.getContext("2d")!;
  const rand = seededRand(8821);

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#d4d4d4";
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 8 + rand() * 14;
    const sway = (rand() - 0.5) * 3.5;
    const bright = rand() > 0.45;
    bCtx.strokeStyle = bright ? "rgba(176,176,176,0.34)" : "rgba(86,86,86,0.30)";
    bCtx.lineWidth = 1.2;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + sway, y + len);
    bCtx.stroke();

    rCtx.strokeStyle = bright ? "rgba(196,196,196,0.28)" : "rgba(232,232,232,0.28)";
    rCtx.lineWidth = 1.4;
    rCtx.beginPath();
    rCtx.moveTo(x, y);
    rCtx.lineTo(x + sway, y + len);
    rCtx.stroke();
  }

  cachedFurMaps = {
    bumpMap: configureTexture(bumpCanvas, 3.5, 3.5, false),
    roughnessMap: configureTexture(roughCanvas, 3.5, 3.5, false),
  };
  return cachedFurMaps;
}
