# Studio 2.5D Cartoon Short — Self-Contained AI Animation Skill

An end-to-end, self-contained AI agent skill for producing **2.5D Hybrid animated cartoon shorts** (`9:16` TikTok/Reels/Shorts or `16:9` YouTube) with **Three.js (React Three Fiber)**, `@react-three/postprocessing`, adaptive audio-driven lip-sync, layered conversational gestures, and integrated **`video-shotcraft`** cinematography recipes.

Because this skill bundles the **exact procedural character rigs, shaders, PBR textures, and 3D sets** inside `assets/starter/`, anyone who installs this skill gets **100% identical character art style, outlines, eyes, hair, and visual craft** on Windows, macOS, or Linux!

---

## Visual Reference (Bundled Engine Output)

| Cast Diversity, Shotcraft & Conversational Gestures | Motion Continuity, Petting Contact & Flashback Dissolves |
|---|---|
| ![Cast Diversity & Shotcraft QA](assets/reference/character-lineup-qa.jpg) | ![Motion Continuity QA](assets/reference/motion-continuity-qa.jpg) |

---

## What's Inside

```text
studio-25d-cartoon-short/
├── SKILL.md                           # Full production workflow & strict quality standards
├── assets/
│   ├── starter/                       # Ready-to-copy React Three Fiber 2.5D engine & exact character rigs!
│   │   └── src/
│   │       ├── components/            # Character25D, CharacterGirl25D, CatCharacter25D, DogCharacter25D, CartoonEye2D, CinematicPostFX
│   │       ├── components/sets/       # SunnyPark, HomePorch, Bedroom, CozyHome, City, VetClinic, NICU, FlowerShop, Cemetery, SkyDome, AtmosphericParticles
│   │       ├── components/props/      # RealisticRoseBouquet, SculptedSupercar3D, LuxuryMansionEstate, SculptedDiamondRing
│   │       └── utils/                 # conversationalGestures.ts, hairGeometry.ts, proceduralTextures.ts
│   ├── scripts/
│   │   ├── render-film.mjs            # Cross-platform GPU Playwright frame renderer (Win/macOS/Linux)
│   │   ├── build_lipsync_env.py       # Adaptive per-phrase AGC + multi-viseme lip-sync generator
│   │   └── sync-starter.mjs           # 1-command sync helper for skill author updates
│   └── reference/                     # Visual look-check & motion QA reference sheets
└── references/
    ├── shotcraft-integration.md       # Shot decision matrix & anti-repetition rules
    ├── character-design-sheets.md     # Silhouette diversity registry & design sheets
    └── video-shotcraft/               # 51 bundled cinematography & transition cards (MIT / Vincentwei1021)
```

---

## Install (For Anyone Using This Skill)

### Option 1: Via `npx skills` (Recommended — Easy Auto-Updates!)
```bash
npx skills add anwailkhairat5/studio-25d-cartoon-short
```

### Option 2: Direct `git clone` into your Agent Skills Directory
- **Antigravity:**
  ```bash
  git clone https://github.com/anwailkhairat5/studio-25d-cartoon-short.git ~/.gemini/config/skills/studio-25d-cartoon-short
  ```
- **Claude Code:**
  ```bash
  git clone https://github.com/anwailkhairat5/studio-25d-cartoon-short.git ~/.claude/skills/studio-25d-cartoon-short
  ```

### Updating to the Latest Version
```bash
cd ~/.gemini/config/skills/studio-25d-cartoon-short
git pull
```

---

## Usage

Trigger the skill directly in chat:
> `/studio-25d-cartoon-short` — lalu kirim naskah, audio voiceover (`.mp3`/`.wav`), atau minta 10 ide cerita!

The agent will:
1. Confirm format (`9:16` / `16:9`), subtitles, audio mode (`Full Mix` / `SFX Only` / `Music Only` / `VO Only`), and camera/motion energy style.
2. Copy `assets/starter/` into a new project folder (`npm install`) so all characters use the exact bundled 2.5D rigs.
3. Align voiceover timing, plan varied `video-shotcraft` shots, run multi-frame Motion & Lip-Sync QA, and render the finished MP4.

---

## Author Sync Workflow (Keeping GitHub Updated Automatically)

Whenever you upgrade characters, sets, or shaders in your working studio project:
```bash
cd ~/.gemini/config/skills/studio-25d-cartoon-short
node assets/scripts/sync-starter.mjs <path-to-your-studio-25d-animator>
git add .
git commit -m "Update character rigs & sets"
git push
```
Anyone who installed your skill will receive the exact same character & visual upgrades as soon as they pull/update!

---

## Credits & License
- Core Studio 2.5D Cartoon Short skill & starter engine: MIT License (`LICENSE`).
- Bundled cinematography & transition recipe cards in `references/video-shotcraft/`: adapted from [Vincentwei1021/video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) (see `references/video-shotcraft/LICENSE`).
