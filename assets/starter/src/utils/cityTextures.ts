import * as THREE from "three";

export interface CityTextureSet {
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  sidewalkMap: THREE.CanvasTexture;
  sidewalkBump: THREE.CanvasTexture;
  cafeSignTex: THREE.CanvasTexture;
  adPosterTex: THREE.CanvasTexture;
  brickWallMap: THREE.CanvasTexture;
}

function makeTex(canvas: HTMLCanvasElement, rx: number, ry: number, isColor: boolean) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createCityTextures(): CityTextureSet {
  const rand = seeded(2026);

  // 1. Asphalt road texture
  const aCan = document.createElement("canvas");
  const abCan = document.createElement("canvas");
  aCan.width = abCan.width = 512;
  aCan.height = abCan.height = 512;
  const aCtx = aCan.getContext("2d")!;
  const abCtx = abCan.getContext("2d")!;

  aCtx.fillStyle = "#252830";
  aCtx.fillRect(0, 0, 512, 512);
  abCtx.fillStyle = "#808080";
  abCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6500; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const v = 28 + Math.floor(rand() * 34);
    aCtx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    aCtx.fillRect(x, y, 2.2, 2.2);
    const bv = 70 + Math.floor(rand() * 115);
    abCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    abCtx.fillRect(x, y, 2, 2);
  }

  // 2. Sidewalk concrete paver tiles
  const sCan = document.createElement("canvas");
  const sbCan = document.createElement("canvas");
  sCan.width = sbCan.width = 512;
  sCan.height = sbCan.height = 512;
  const sCtx = sCan.getContext("2d")!;
  const sbCtx = sbCan.getContext("2d")!;

  sCtx.fillStyle = "#6c6a6b";
  sCtx.fillRect(0, 0, 512, 512);
  sbCtx.fillStyle = "#909090";
  sbCtx.fillRect(0, 0, 512, 512);

  const grid = 4;
  const cell = 512 / grid;
  for (let gx = 0; gx < grid; gx++) {
    for (let gy = 0; gy < grid; gy++) {
      const shade = 104 + Math.floor((rand() - 0.5) * 18);
      sCtx.fillStyle = `rgb(${shade + 4},${shade + 1},${shade - 2})`;
      sCtx.fillRect(gx * cell + 3, gy * cell + 3, cell - 6, cell - 6);
      // Subtle speckles
      for (let k = 0; k < 65; k++) {
        const px = gx * cell + 4 + rand() * (cell - 8);
        const py = gy * cell + 4 + rand() * (cell - 8);
        sCtx.fillStyle = rand() > 0.5 ? "rgba(255,245,235,0.08)" : "rgba(20,18,22,0.09)";
        sCtx.fillRect(px, py, 3, 3);
      }
      sbCtx.strokeStyle = "#262626";
      sbCtx.lineWidth = 5;
      sbCtx.strokeRect(gx * cell, gy * cell, cell, cell);
    }
  }
  sCtx.strokeStyle = "rgba(32,30,34,0.65)";
  sCtx.lineWidth = 4;
  for (let i = 0; i <= grid; i++) {
    sCtx.beginPath();
    sCtx.moveTo(i * cell, 0);
    sCtx.lineTo(i * cell, 512);
    sCtx.stroke();
    sCtx.beginPath();
    sCtx.moveTo(0, i * cell);
    sCtx.lineTo(512, i * cell);
    sCtx.stroke();
  }

  // 3. Cafe neon sign "KOPI SENJA"
  const cCan = document.createElement("canvas");
  cCan.width = 512;
  cCan.height = 160;
  const cCtx = cCan.getContext("2d")!;
  cCtx.fillStyle = "#18141c";
  cCtx.fillRect(0, 0, 512, 160);
  cCtx.strokeStyle = "#f5a65b";
  cCtx.lineWidth = 8;
  cCtx.strokeRect(10, 10, 492, 140);
  cCtx.fillStyle = "#ffe5ba";
  cCtx.font = "bold 62px 'Space Grotesk', sans-serif";
  cCtx.textAlign = "center";
  cCtx.textBaseline = "middle";
  cCtx.fillText("KOPI SENJA", 256, 72);
  cCtx.fillStyle = "#f5a65b";
  cCtx.font = "600 22px 'Inter', sans-serif";
  cCtx.fillText("COFFEE  •  BAKERY  •  CITY CORNER", 256, 122);

  // 4. Bus stop glowing ad poster
  const adCan = document.createElement("canvas");
  adCan.width = 320;
  adCan.height = 480;
  const adCtx = adCan.getContext("2d")!;
  const grad = adCtx.createLinearGradient(0, 0, 0, 480);
  grad.addColorStop(0, "#1c2c4a");
  grad.addColorStop(0.55, "#c45b6d");
  grad.addColorStop(1, "#f7b267");
  adCtx.fillStyle = grad;
  adCtx.fillRect(0, 0, 320, 480);
  adCtx.fillStyle = "#fff5e4";
  adCtx.beginPath();
  adCtx.arc(160, 190, 72, 0, Math.PI * 2);
  adCtx.fill();
  adCtx.fillStyle = "#181d2b";
  adCtx.font = "bold 34px 'Space Grotesk', sans-serif";
  adCtx.textAlign = "center";
  adCtx.fillText("ES KOPI", 160, 340);
  adCtx.fillStyle = "#fff5e4";
  adCtx.font = "600 22px 'Inter', sans-serif";
  adCtx.fillText("PROMO SORE 15K", 160, 385);

  // 5. Warm brick / architectural city wall
  const bCan = document.createElement("canvas");
  bCan.width = 512;
  bCan.height = 512;
  const bCtx = bCan.getContext("2d")!;
  bCtx.fillStyle = "#4c3833";
  bCtx.fillRect(0, 0, 512, 512);
  const rows = 16;
  const cols = 8;
  const bh = 512 / rows;
  const bw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const jitter = (rand() - 0.5) * 24;
      bCtx.fillStyle = `rgb(${Math.round(126 + jitter)}, ${Math.round(78 + jitter * 0.65)}, ${Math.round(64 + jitter * 0.5)})`;
      bCtx.fillRect(c * bw + off + 2, r * bh + 2, bw - 4, bh - 4);
    }
  }

  return {
    asphaltMap: makeTex(aCan, 8, 3, true),
    asphaltBump: makeTex(abCan, 8, 3, false),
    sidewalkMap: makeTex(sCan, 7, 2.5, true),
    sidewalkBump: makeTex(sbCan, 7, 2.5, false),
    cafeSignTex: makeTex(cCan, 1, 1, true),
    adPosterTex: makeTex(adCan, 1, 1, true),
    brickWallMap: makeTex(bCan, 3, 2, true),
  };
}
