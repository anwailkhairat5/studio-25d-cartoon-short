---
name: studio-25d-cartoon-short
description: >-
  Modular, high-craft end-to-end production system for 2.5D Hybrid animated cartoon shorts (9:16
  vertical or 16:9 cinema) using Three.js (React Three Fiber) + @react-three/postprocessing in the
  user's signature 2.5D rigged doodle-in-cinematic-3D-PBR style. Orchestrates 13 selectively
  activated modules: Director Brain, Opt-in Viral Shorts Retention, Character DNA, Living 3D World
  Builder, Motion & Transition Graph, Physical Interaction, Dynamic Camera & Video-Shotcraft,
  Procedural Volumetric Smoke VFX, Organic Lighting & Conditional Planar Reflections, Adaptive
  Lip-Sync & Organic Audio Mix, Adaptive Render Optimization, and Autonomous QA Repair Loop.
---

# Studio 2.5D Hybrid Cartoon Short — Modular Production Orchestrator (v2)

> **Non-Negotiable Quality Bar ("Zero AI Slop" & 100% Character Fidelity)**: Every video, character, prop, VFX volume, and environment built with this skill MUST look like an intentional, polished 3D/2.5D animated film — NEVER primitive placeholder boxes/spheres, stiff mannequins, flat untextured walls, floating props, flickering cuffs, sphere-dot smoke clouds, or mechanical audio chimes.
>
> **MANDATORY STARTER ENGINE REUSE (Portable Across Any PC)**: This skill is **100% self-contained** and bundles the exact procedural 2.5D character rigs (`Character25D.tsx`, `CharacterGirl25D.tsx`, `CatCharacter25D.tsx`, `DogCharacter25D.tsx`, `CartoonEye2D.tsx`), conversational gestures, dynamic camera choreography (`cameraChoreography.ts`), procedural volumetric smoke (`VolumetricSmoke3D.tsx`), conditional planar reflections (`ConditionalPlanarReflection.tsx`), shared typed config (`studioConfig.ts`), post-processing, and 3D worlds inside **`assets/starter/`** (relative to this `SKILL.md` folder). **ALWAYS copy `assets/starter/` into the user's new project folder (`npm install`) and directly import/extend its bundled rigs — NEVER rewrite hero character meshes from scratch from text descriptions!** Inspect `assets/reference/character-lineup-qa.jpg` and `assets/reference/motion-continuity-qa.jpg` for visual style parity.

---

## Modular Architecture & Selective Activation (Load ONLY What the Scene Needs)

Shared configuration source of truth: **`config/studio.config.json`** (mirrored at runtime by `assets/starter/src/config/studioConfig.ts`).
Do NOT load all reference modules blindly on every prompt. Activate ONLY the modules needed for the active phase and scene:

| Module(s) | Reference File | When to Activate |
|---|---|---|
| **01–02** Audit, Orchestration, Director Brain & Narrative Integrity | `references/modules/01-director-brain-and-story.md` | **Always** before writing scripts, modifying an existing project, or planning shots. |
| **03** Viral Storytelling & Retention Engine | `references/modules/02-viral-shorts-retention.md` | **Opt-in ONLY** when user asks for Shorts/TikTok/Reels viral hooks, 10 viral ideas, or retention optimization. Never force onto heartfelt long-form narrative stories! |
| **04–05** Character DNA, Silhouette Diversity & Living 3D Worlds | `references/modules/03-character-dna-and-worlds.md` + `references/character-design-sheets.md` | Whenever introducing characters, props, or multi-location 3D worlds. |
| **06–07** Motion Continuity, Transition Graph & Physical Interaction | `references/modules/04-motion-and-interaction.md` | Whenever animating gestures, locomotion, petting, prop grips, or bidirectional pose transitions. |
| **08** Dynamic Camera Choreography & `video-shotcraft` | `references/modules/05-camera-and-shotcraft.md` + `references/shotcraft-integration.md` + `references/video-shotcraft/` | Whenever designing shot plans, camera moves (`smooth`/`locked`/`handheld`/`urgentShake`/`fastTrack`/`snapPush`/`rapidDolly`/`crashZoom`/`whipPan`/`fpvFlythrough`/`craneRise`/`orbitArc`), speed ramps, or transitions. |
| **09** Volumetric Smoke & Fluid VFX | `references/modules/06-volumetric-smoke-vfx.md` | **Only** when a scene genuinely needs atmospheric haze, chimney/fire smoke, explosion plumes, impact dust, or magical mist (`VolumetricSmoke3D`). |
| **10** Materials, Lighting, Atmosphere & Conditional Reflections | `references/modules/07-lighting-materials-reflections.md` | Whenever configuring time-of-day light rigs, PBR micro-textures, or wet/glossy planar reflections (`ConditionalPlanarReflection`, strictly `enabled={false}` on dry matte surfaces). |
| **11** Audio, Adaptive Lip-Sync & Flashback Transitions | `references/modules/08-audio-lipsync-flashbacks.md` | During VO alignment, per-phrase adaptive AGC lip-sync, foley/music mixing, and Past↔Present transitions. |
| **12–13** Render Optimization & Autonomous QA Repair Loop | `references/modules/09-render-optimization-and-qa.md` | Before and after rendering (`--quality=preview|balanced|final`, `--keyframe=N`, multi-frame QA, and honest verification ledger). |

---

## Stage 1: Mandatory Intake (ALWAYS Ask Before Building)

Before writing scripts or building scenes, confirm the user's exact production preferences (skip questions already explicitly answered in the prompt; use `ask_question` or crisp numbered choices when multiple options remain):

1. **Mulai dari tahap mana?**
   - **A. Voiceover sudah siap** (user uploads `.mp3`/`.wav` + script text → jump to **Stage 4**).
   - **B. Naskah / alur sudah ada, butuh script VO siap salin** (polish into expressive VO script with `[ekspresi]` tags in **Stage 3**, wait for uploaded VO, then enter **Stage 4**).
   - **C. Butuh 10 ide cerita & naskah** (proceed to **Stage 2**).
2. **Format & Spesifikasi Video**:
   - **Rasio layar**: `9:16 Vertical` (`1080×1920`, TikTok / Reels / Shorts) atau `16:9 Cinema` (`1920×1080`, YouTube).
   - **Durasi**: fleksibel mengikuti keutuhan cerita & panjang voiceover (**JANGAN** memaksa potong/batasi 60 detik kecuali user meminta!).
   - **Mode Storytelling** *(opsional, aktifkan Module 03 hanya bila dipilih)*: `Drama / Narasi Sinematik Bebas` (default) vs `Viral Shorts Retention (35–60s Six-Beat Hook)`.
   - **FPS & Bahasa**: default `30 fps`, bahasa Indonesia atau English.
3. **Subtitle / Caption**:
   - **Perlu subtitle atau tidak?** (`Ya — karaoke highlight per kata` / `Ya — statis rapi` / `Tanpa subtitle`).
   - Default `9:16`: **Fontsize `58px`** bold `Segoe UI`, outline `4.8`, shadow `2.8`, posisi konstan **`MarginV = 420`** (~74–75% dari atas layar), zero overlap antar-cue.
4. **Opsi Audio (Backsound & Sound Effect)**:
   - **Full Mix (Disarankan)**: Voiceover + Backsound Musik (`-6 dB`) + Organic Foley SFX (`peak ≤ 0.7×` voice).
   - **SFX Saja (Tanpa Backsound Musik)**: Voiceover + Organic Foley SFX alami & ambience ruang saja.
   - **Backsound Saja (Tanpa SFX)**: Voiceover + Backsound Musik (`-6 dB`) saja.
   - **Voiceover Saja**: Master VO bersih (`-14 LUFS`) tanpa musik maupun SFX.
5. **Gaya Motion, Kamera & Efek Visual** *(Tanyakan singkat jika belum disebut user)*:
   - **A. Cinematic Natural**: kamera halus & stabil, minim efek tambahan, fokus cerita & emosi (ideal untuk drama/haru).
   - **B. Dynamic Cinematic**: lebih banyak variasi sudut, tracking/POV, handheld lembut, transisi bermotivasi.
   - **C. Expressive Animation**: akting, ekspresi & gestur lebih hidup, komposisi lebih berani, aksen visual halus bila cocok.
   - **D. High-Energy / Stylized**: pergerakan energik, whip pan, crash zoom, FPV flythrough, motion blur, camera shake bermotivasi, VFX asap/refleksi bila sesuai adegan.
   - **E. Custom**: user bebas memilih/menonaktifkan efek tertentu (handheld, camera shake saat dampak/panik, POV, follow/tracking, orbit, motion blur, whip pan, volumetric smoke, atau simbol komik `!`/`?`).
   - **Aturan Patuh**: Selalu ikuti pilihan user secara ketat. Jangan diam-diam menambahkan simbol komik, camera shake agresif, whip pan, atau asap/refleksi yang tidak relevan jika user memilih gaya natural!

---

## Stage 2: 10 Video Ideas (Jika User Meminta Ide)
Read `references/modules/01-director-brain-and-story.md` (and `references/modules/02-viral-shorts-retention.md` if the user wants viral Shorts hooks). Deliver **10 numbered ideas** in one reply and ask the user to reply with a number (or `"lagi"`):
- **Judul** (5–8 kata dengan curiosity gap jujur, tanpa clickbait).
- **Hook line**: kalimat pembuka tajam berupa paradoks/konflik/fakta mengejutkan tanpa basa-basi.
- **Twist / Payoff**: 1 baris penutup emosional atau ironis.
- **Kenapa keren dianimasikan**: 2–3 momen visual kunci (properti sculpted, perubahan cahaya/waktu, ekspresi, VFX bila cocok).
- **Fakta atau Fiksi**: jujur apakah kisah orisinal, legenda rakyat, atau sejarah terverifikasi (`search_web`).

---

## Stage 3: Expressive Voiceover Script (Dengan Tag `[ekspresi]`)
- Tulis teks **bersih siap baca** (tanpa arahan kamera/shot di dalam blok VO), ritme alami `~2.2–3.4 kata/detik` sesuai genre.
- **WAJIB tambahkan penanda ekspresi `[ekspresi]`** pada transisi emosi/intonasi kunci (Indonesia: `[lembut]`, `[tersenyum hangat]`, `[antusias]`, `[hela napas pelan]`, `[ragu]`, `[suara pelan]`, `[berbisik]`, `[terkejut]`, `[suara bergetar]`, `[menahan tangis]`; English: `[softly]`, `[warm smile]`, `[hesitant]`, `[whispering]`, `[voice trembling]`).
- **Dual-File Hygiene**: Simpan versi bertanda ke `work/vo_script_tagged.txt` dan strip otomatis seluruh `[...]` ke `work/script.txt` sebelum `faster-whisper` alignment agar tag tidak pernah bocor ke subtitle.
- Sertakan estimasi durasi, ringkasan rencana visual, tips ekspor audio bersih (`.mp3`/`.wav`), lalu tunggu user mengupload audio VO.

---

## Stage 4: End-to-End Modular Production Pipeline

### 4.1 Timing & Exact Alignment (`work/timing.py` + `assets/scripts/build_lipsync_env.py`)
Read `references/modules/08-audio-lipsync-flashbacks.md`.
- Strip `[...]` VO tags → `work/script.txt`. Decode VO to 16kHz WAV; run `faster-whisper` (`small`, CPU `int8`, `vad_filter=False`) forced-aligned to ground-truth `work/script.txt`.
- Generate `public/story/*_subtitles.json` and adaptive per-phrase AGC + multi-viseme `public/story/*_audio_env.json` (`build_lipsync_env.py`).
- Compute `total_frames = round(duration * 30)`. Never edit/stretch VO; lock every shot cut to exact word `startFrame` timestamps.

### 4.2 Director's Shot Plan (`work/PLAN.md`)
Read `references/modules/01-director-brain-and-story.md`, `references/modules/05-camera-and-shotcraft.md`, and `references/shotcraft-integration.md`.
- For each scene, define Director Brain intent (what audience learns, feels, what stays hidden, visual priority, what changes start→end).
- Write table `shot | frames | words | location & sculpted props | time-of-day lighting | shotcraft recipe & cameraStyle | speedRamp | VFX/reflection | transitionIn | cast (pose/poseTimeline/talkStyle/exp/lookAt/speakingRanges) | SFX cue`.
- Enforce **`P4` Anti-Repetition** (no 3+ identical consecutive shots), **`R4`** (`≤ 3` whole-frame shake/flash impacts per film), and **One Seam = One Transition**.

### 4.3 World, Cast, VFX & Story Implementation
Read relevant modules (`03-character-dna-and-worlds.md`, `04-motion-and-interaction.md`, `06-volumetric-smoke-vfx.md`, `07-lighting-materials-reflections.md`).
- **Bootstrap**: Copy `assets/starter/` into the user's new project folder (or reuse existing bootstrapped workspace), run `npm install`, and build `src/story/<film>Story.ts`, `src/components/<Film>FilmScene.tsx`, and `src/components/<Film>ProductionPlayer.tsx` on top of the exact bundled rigs and utilities:
  - Camera: `evaluateCameraChoreography` (`src/utils/cameraChoreography.ts`)
  - Config & Quality Profiles: `resolveStudioConfig` (`src/config/studioConfig.ts`)
  - Gestures: `src/utils/conversationalGestures.ts`
  - Volumetric Smoke (when motivated): `VolumetricSmoke3D` (`src/components/vfx/VolumetricSmoke3D.tsx`)
  - Conditional Wet/Glossy Reflections (strictly `enabled` gated): `ConditionalPlanarReflection` (`src/components/vfx/ConditionalPlanarReflection.tsx`)
- Verify `npx tsc --noEmit` exits `0`.

### 4.4 Mandatory Pre-Render QA Gate & Autonomous Repair Loop
Read `references/modules/09-render-optimization-and-qa.md`. **NEVER launch a full render before passing:**
1. **Single-Keyframe Fast Check** (`node assets/scripts/render-film.mjs ... --keyframe=N --quality=preview`) on hero/night/VFX/dialogue frames.
2. **Safe-Zone Look-Check & Multi-Frame Temporal Continuity**:
   - Inspect **bidirectional motion transitions** (`idle ↔ talking`, `idle ↔ waving`, `idle ↔ petting`, `stride ↔ stop`), cast silhouette diversity, physical prop/petting contact, audio-driven soft & loud lip-sync vs silent narration, volumetric smoke softness (zero hard plane edges or sphere dots), reflection plausibility, and steady 9:16 safe-zone subtitles via `read_file`.
3. **Repair Loop**: If any check fails, diagnose root cause, patch, and re-inspect affected frames (max 3 targeted passes before escalating clearly to the user). Never fabricate visual inspection results!

### 4.5 Organic Cinema Sound Design & Deterministic Mix (`work/audio.py` → `work/mix.py`)
Read `references/modules/08-audio-lipsync-flashbacks.md`.
- Strictly honor user Intake audio mode (`Full Mix` / `SFX Only` / `Backsound Only` / `VO Only`).
- Keep SFX organic and restrained (never synthetic sine chimes on cuts; peak `≤ 0.70×` voice peak), music locked to `-6.0 dB` gated RMS vs voice, and voice normalized to `-14.0 LUFS` / `-1 dBFS`.

### 4.6 Fast GPU Deterministic Render, Final Master & 30-Tile MP4 QA
Read `references/modules/09-render-optimization-and-qa.md`.
- Render deterministically via `assets/scripts/render-film.mjs` (`--quality=preview|balanced|final`, `--workers=2`, `--force_high_performance_gpu`, `4× MSAA`).
- Finalize via FFmpeg (`libx264 -crf 17 -preset medium -pix_fmt yuv420p -movflags +faststart`, `aac -b:a 192k`), verify frame/black/freeze integrity, extract a **30-tile contact sheet from the final MP4**, inspect via `read_file`, and deliver with an honest QA verification summary.

---

## Engine Gotchas (Never Regress!)
1. **Imperative DOF (`@react-three/postprocessing`)**: NEVER pass dynamic `worldFocusDistance` as a JSX prop to `<DepthOfField>`. Use a constant initial `target` and update `dof.target` + `dof.cocMaterial.worldFocusRange` imperatively in `useFrame`.
2. **`THREE.Scene` Background & Fog**: Set `scene.background` and `scene.fog` directly on `scene` via `useThree()`, NEVER inside a child `<group>`.
3. **Neutral Plaster Texture Base**: Use `createLightPlasterWallTextures()` (`#e6e2dc` base) for walls lit by time-of-day moods — dark-charcoal texture maps (`#2b2f38`) crush walls to black under `map * color`.
4. **Circular Eyes (`CartoonEye2D`)**: Never use rectangular eyelid planes; keep eye separation `±0.077..0.080`, surprised scale `<= 1.065x`, and use `happyClosed: true` for closed smiling eyes.
5. **Flush Face Features & Back-Tilted Skullcap**: Keep mouth (`z=0.172, rx=+0.42`), brows (`z=0.171, rx=-0.36`), curved eyes (`uCurvature=0.011`), and tilted skullcap (`rx=-0.72..-0.88`, `thetaLength=0.40..0.44π`).
6. **True Ankle Pivot & Non-Overlapping Cuffs**: Place `AnklePivot` inside the boot/sneaker collar (`y=+0.15..0.16`); stop forearm capsules cleanly inside upper wrist cuffs with zero flat coplanar circle caps.
7. **Deterministic Frame Snapping**: When `deterministicTime !== undefined`, snap all `lerp` factors (`eyeScale`, `blush`, `brows`, `legs`, `eyelids`) and VFX/camera timing to pure functions of `deterministicTime` so parallel render workers produce 100% identical frames.
8. **Selective Bloom Threshold**: Lock `<Bloom luminanceThreshold={1.12}>` and keep skin `emissiveIntensity <= 0.22` so clean ivory faces never glow like lightbulbs.
9. **FFmpeg Mid-Video Fade Trap**: Never chain mid-video `fade=t=in:st=X` inside FFmpeg `-vf` — it turns all frames prior to `X` solid black! Keep only opening fade-in (`st=0`) and closing fade-out in FFmpeg; do internal transitions inside the 3D renderer or separate concat clips.
10. **Volumetric Smoke & Reflections Discipline**: Never use sphere-cluster smoke blobs (`<sphereGeometry>` arrays) or leave `ConditionalPlanarReflection` enabled on dry matte surfaces. Always gate reflections by `enabled`, keep `depthWrite: false` on volumetric smoke slices, and scale slice count / reflection resolution via `QUALITY_PROFILES`.
