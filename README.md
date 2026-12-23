# Studio 2.5D Cartoon Short — Modular AI Animation Skill (v3)

An end-to-end, self-contained **modular AI animation production system** for **2.5D Hybrid animated cartoon shorts** (`9:16` TikTok/Reels/Shorts or `16:9` YouTube) powered by **Three.js (React Three Fiber)**, `@react-three/postprocessing`, **Remotion (`@remotion/three`)** dual-track composition, adaptive ElevenLabs VO lip-sync, layered conversational gestures, **speedramp spline & drone fly-through camera choreography**, procedural volumetric smoke VFX, conditional planar reflections, and integrated **`video-shotcraft`** cinematography recipes.

Because this skill bundles the **exact procedural character rigs, shaders, PBR textures, VFX modules, and 3D sets** inside `assets/starter/`, anyone who installs this skill gets **100% identical character art style, outlines, eyes, hair, and visual craft** on Windows, macOS, or Linux!

---

## Visual Reference (Bundled Engine Output)

| Cast Diversity, Shotcraft & Conversational Gestures | Motion Continuity, Petting Contact & Flashback Dissolves |
|---|---|
| ![Cast Diversity & Shotcraft QA](assets/reference/character-lineup-qa.jpg) | ![Motion Continuity QA](assets/reference/motion-continuity-qa.jpg) |

| Volumetric Smoke VFX (8 Presets) & Conditional Planar Reflections |
|---|
| ![Volumetric Smoke & Reflections QA](assets/reference/vfx-smoke-reflection-qa.jpg) |

---

## Modular Architecture & Lazy Optional Integrations (v3)

Designed for crisp, bug-free execution on both flagship and lightweight models (like Gemini Helium), `SKILL.md` orchestrates shared defaults (`config/studio.config.json`), 11 selectively loaded module files, and 5 lazy on-demand integration slots (**Remotion/Maps**, **HyperFrames 2D FX**, **Kinetic Typography**, **Earshot/Real-Sound**, and **Mocap/glTF**):

```text
studio-25d-cartoon-short/
├── SKILL.md                               # Concise v3 orchestrator, 6-Phase State Machine, Dual-Track Remotion/GPU & 12 Engine Gotchas
├── config/
│   ├── studio.config.json                 # Shared quality profiles (preview/balanced/final), camera, VFX, lighting & QA config
│   └── emotions_library.json              # Optional 24-emotion atomic recipe reference (additive add-on)
├── references/
│   ├── modules/
│   │   ├── 01-director-brain-and-story.md         # Audit, Orchestration, Director Brain, Narrative Integrity
│   │   ├── 02-viral-shorts-retention.md           # Opt-in Viral Shorts Storytelling & Six-Beat Retention
│   │   ├── 03-character-dna-and-worlds.md         # Character DNA, Silhouette Diversity & Living 3D Worlds
│   │   ├── 04-motion-and-interaction.md           # Motion Continuity, Transition Graph & Physical Interaction
│   │   ├── 05-camera-and-shotcraft.md             # Dynamic Camera, Speedramp Spline, Drone Swoop & Shotcraft
│   │   ├── 06-volumetric-smoke-vfx.md             # Procedural Multi-Slice 3D FBM Volumetric Smoke (8 Presets)
│   │   ├── 07-lighting-materials-reflections.md   # Time-of-Day Lighting, PBR Micro-Maps & Conditional Reflections
│   │   ├── 08-audio-lipsync-flashbacks.md         # Adaptive Per-Phrase Lip-Sync, Portable Earshot Foley & Flashbacks
│   │   ├── 09-render-optimization-and-qa.md       # Quality Profiles, Keyframe Gate & Autonomous QA Loop
│   │   ├── 10-realism-physicality.md              # Optional Additive Guide: Realism & Physicality
│   │   └── 11-advanced-facial-expression.md       # Optional Additive Guide: Advanced Facial Expression Engine
│   ├── shotcraft-integration.md           # Shot decision matrix & anti-repetition rules
│   ├── character-design-sheets.md         # Silhouette diversity registry & design sheets
│   └── video-shotcraft/                   # 51 bundled cinematography & transition cards (MIT / Vincentwei1021)
└── assets/
    ├── starter/                           # Ready-to-copy React Three Fiber 2.5D engine & exact character rigs!
    │   └── src/
    │       ├── config/                    # studioConfig.ts (runtime typed config + quality presets)
    │       ├── components/                # Character25D, CharacterGirl25D, CatCharacter25D, DogCharacter25D, CartoonEye2D, CinematicPostFX, ProfilePortraitRenderer, VfxShowcasePlayer
    │       ├── components/vfx/            # VolumetricSmoke3D.tsx (8 GLSL presets), ConditionalPlanarReflection.tsx
    │       ├── components/sets/           # TrainStation, SneezeBreakaway, SunnyPark, HomePorch, Bedroom, CozyHome, City, VetClinic, NICU, FlowerShop, Cemetery, SkyDome, AtmosphericParticles
    │       ├── components/props/          # BatteryIcon3D, RealisticRoseBouquet, SculptedSupercar3D, LuxuryMansionEstate, SculptedDiamondRing
    │       └── utils/                     # cameraChoreography.ts (speedrampSpline + droneSwoop), conversationalGestures.ts, hairGeometry.ts, proceduralTextures.ts
    ├── scripts/
    │   ├── render-film.mjs                # Cross-platform GPU Playwright renderer (--quality=preview|balanced|final, --keyframe=N)
    │   ├── build_lipsync_env.py           # Adaptive per-phrase AGC + multi-viseme lip-sync generator
    │   └── sync-starter.mjs               # 1-command sync helper for skill author updates
    └── reference/                         # Visual look-check, motion QA, and VFX QA reference sheets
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

## Usage & Fast CLI Render Controls

Trigger the skill directly in chat:
> `/studio-25d-cartoon-short` — lalu kirim naskah, audio voiceover (`.mp3`/`.wav`), atau minta 10 ide cerita!

Fast single-keyframe QA & adaptive quality renders with the bundled cross-platform renderer:
```bash
# 1. Fast single-keyframe visual QA before full render
node assets/scripts/render-film.mjs --mode=roki --keyframe=120 --quality=preview --out=work/qa_f120.jpg

# 2. Balanced draft render (1080x1920, fast balanced lighting/VFX)
node assets/scripts/render-film.mjs --mode=roki --frames=300 --quality=balanced --out=work/frames

# 3. Final full-resolution 1080x1920 GPU render
node assets/scripts/render-film.mjs --mode=roki --frames=300 --quality=final --workers=2 --out=work/frames
```

---

## Author Sync Workflow (Keeping GitHub Updated Automatically)

Whenever you upgrade characters, VFX, camera utilities, or sets in your working studio project:
```bash
cd ~/.gemini/config/skills/studio-25d-cartoon-short
node assets/scripts/sync-starter.mjs <path-to-your-studio-25d-animator>
git add -A
git commit -m "Update character rigs, VFX & modules"
git push
```
Anyone who installed your skill receives the exact same engine & visual upgrades as soon as they pull/update!

---

## Honest Engine Capabilities & Credits
- **Volumetric Smoke (`VolumetricSmoke3D`)**: Real-time WebGL procedural multi-slice domain-warped 3D FBM GLSL shader volume (deterministic across parallel workers; not an offline Navier-Stokes grid solver).
- **Planar Reflections (`ConditionalPlanarReflection`)**: Single-target `@react-three/drei` `MeshReflectorMaterial` strictly gated by `enabled` so dry matte surfaces incur zero overhead.
- **License**: Core Studio 2.5D Cartoon Short skill & starter engine under MIT License (`LICENSE`). Bundled cinematography & transition recipe cards in `references/video-shotcraft/` adapted from [Vincentwei1021/video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) (see `references/video-shotcraft/LICENSE`).
