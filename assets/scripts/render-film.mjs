#!/usr/bin/env node
/**
 * Cross-Platform Deterministic GPU Frame Renderer for Studio 2.5D Cartoon Short.
 * Works identically on Windows, macOS, and Linux — auto-detects Chrome/Chromium!
 *
 * Usage:
 *   node render-film.mjs --mode=roki --frames=9330 --width=1080 --height=1920 --out=./work/frames --workers=2
 */
import fs from "fs";
import os from "os";
import path from "path";
import { chromium } from "playwright-core";

function parseArgs() {
  const args = {};
  for (const raw of process.argv.slice(2)) {
    const m = raw.match(/^--([^=]+)=(.*)$/);
    if (m) args[m[1]] = m[2];
  }
  return args;
}

function detectChromeExecutable() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const platform = os.platform();
  const candidates =
    platform === "win32"
      ? [
          "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
          path.join(process.env.LOCALAPPDATA || "", "Google\\Chrome\\Application\\chrome.exe"),
          "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
        ]
      : platform === "darwin"
        ? [
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Chromium.app/Contents/MacOS/Chromium",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
          ]
        : [
            "/usr/bin/google-chrome",
            "/usr/bin/google-chrome-stable",
            "/usr/bin/chromium",
            "/usr/bin/chromium-browser",
          ];
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  return undefined; // fallback to Playwright's bundled Chromium if installed
}

async function main() {
  const args = parseArgs();
  const baseUrl = args.url || process.env.STUDIO_URL || "http://localhost:5173";
  const mode = args.mode || "roki";
  const totalFrames = Number(args.frames || process.env.TOTAL_FRAMES || "300");
  const width = Number(args.width || "1080");
  const height = Number(args.height || "1920");
  const workers = Number(args.workers || process.env.WORKERS || "2");
  const resume = (args.resume ?? process.env.RESUME ?? "1") !== "0";
  const readyFlag = args.readyFlag || "__ROKI_READY";
  const framesDir = path.resolve(process.cwd(), args.out || "work/frames");

  fs.mkdirSync(framesDir, { recursive: true });
  const pending = [];
  for (let f = 0; f < totalFrames; f++) {
    const p = path.join(framesDir, `${String(f).padStart(5, "0")}.jpg`);
    if (resume && fs.existsSync(p) && fs.statSync(p).size > 3500) continue;
    pending.push(f);
  }
  console.log(`Studio 2.5D Render (${width}x${height}): ${pending.length} pending / ${totalFrames} total (${workers} workers)`);
  if (pending.length === 0) return;

  const executablePath = detectChromeExecutable();
  const launchArgs = [
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--enable-webgl",
    "--ignore-gpu-blocklist",
    "--force_high_performance_gpu",
    `--window-size=${width},${height}`,
  ];
  if (os.platform() === "win32") {
    launchArgs.push("--use-gl=angle", "--use-angle=d3d11");
  }

  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: launchArgs,
  });

  const chunkSize = Math.ceil(pending.length / workers);
  const chunks = [];
  for (let w = 0; w < workers; w++) {
    const slice = pending.slice(w * chunkSize, (w + 1) * chunkSize);
    if (slice.length > 0) chunks.push(slice);
  }

  const tStart = Date.now();
  let completed = 0;

  try {
    await Promise.all(
      chunks.map(async (slice, workerIdx) => {
        const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
        const page = await context.newPage();
        page.on("pageerror", (err) => console.error("[PAGEERROR]", err.message));
        await page.goto(`${baseUrl}/?mode=${mode}&render=1&subs=0&frame=${slice[0]}`, {
          waitUntil: "networkidle",
          timeout: 60000,
        });
        await page.waitForFunction((flag) => window[flag] === true, readyFlag, { timeout: 30000 });

        let prevFrame = -999;
        try {
          for (const f of slice) {
            const extraWait = f !== prevFrame + 1;
            const b64 = await page.evaluate(
              async ({ fr, extra }) => {
                await window.__SET_FRAME(fr);
                if (extra) await new Promise((r) => requestAnimationFrame(r));
                const c = document.querySelector("canvas");
                return c.toDataURL("image/jpeg", 0.94).slice(23);
              },
              { fr: f, extra: extraWait }
            );
            prevFrame = f;
            fs.writeFileSync(path.join(framesDir, `${String(f).padStart(5, "0")}.jpg`), Buffer.from(b64, "base64"));
            completed++;
            if (completed % 500 === 0 || completed === pending.length) {
              const elapsed = (Date.now() - tStart) / 1000;
              const fps = completed / Math.max(0.1, elapsed);
              const eta = (pending.length - completed) / Math.max(0.1, fps);
              console.log(
                `[W${workerIdx}] ${completed}/${pending.length} (${((completed / pending.length) * 100).toFixed(1)}%) | ${fps.toFixed(1)} fps | ETA ${eta.toFixed(0)}s`
              );
            }
          }
        } finally {
          await context.close();
        }
      })
    );
  } finally {
    await browser.close();
  }
  console.log(`Finished rendering ${completed} frames in ${((Date.now() - tStart) / 1000).toFixed(1)}s!`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
