#!/usr/bin/env node
/**
 * Author Maintenance Helper: Syncs updated 2.5D character rigs, sets, shaders & utils
 * from your local working studio project straight into this skill's `assets/starter/`
 * (automatically excluding node_modules, work, out, dist, and personal MP3s!).
 *
 * Usage:
 *   node assets/scripts/sync-starter.mjs /path/to/studio-25d-animator
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const skillRoot = path.resolve(__dirname, "..", "..");
const starterDir = path.join(skillRoot, "assets", "starter");
const sourceDir = process.argv[2] ? path.resolve(process.argv[2]) : null;

if (!sourceDir || !fs.existsSync(path.join(sourceDir, "src"))) {
  console.error("Usage: node assets/scripts/sync-starter.mjs <path-to-studio-25d-animator>");
  process.exit(1);
}

const rootFiles = ["index.html", "package.json", "tsconfig.json", "vite.config.ts"];
fs.mkdirSync(starterDir, { recursive: true });
for (const f of rootFiles) {
  const srcFile = path.join(sourceDir, f);
  if (fs.existsSync(srcFile)) {
    fs.copyFileSync(srcFile, path.join(starterDir, f));
  }
}

const dstSrc = path.join(starterDir, "src");
if (fs.existsSync(dstSrc)) fs.rmSync(dstSrc, { recursive: true, force: true });
fs.cpSync(path.join(sourceDir, "src"), dstSrc, { recursive: true });

console.log(`Synced clean starter engine from:\n  ${sourceDir}\nto:\n  ${starterDir}`);
console.log("Next: run `git status`, `git add .`, `git commit`, and `git push` to publish your updates!");
