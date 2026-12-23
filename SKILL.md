---
name: studio-25d-cartoon-short
description: >-
  High-craft, modular production system for 2.5D Hybrid animated cartoon shorts (9:16 vertical or
  16:9 cinema) combining React Three Fiber / Three.js procedural rigged characters, ElevenLabs VO
  lip-sync, Remotion (@remotion/three) composition, speedramp spline & drone fly-through camera
  choreography, cinematic 3-point PBR lighting, dynamic DoF/motion blur, and lazy optional
  integrations (Remotion Maps/Captions, HyperFrames, Kinetic Typography, Earshot/Real-Sound,
  glTF/Mocap). Designed for crisp, bug-free execution on both flagship and lightweight models.
---

# Studio 2.5D Hybrid Cartoon Short — Production System (v3)

> **Core Identity (Non-Negotiable):** Keep the signature **2.5D rigged doodle-in-cinematic-3D-PBR** look — bold crisp ink outlines, expressive circular eyes, procedural multi-joint rigs, rich PBR environments, smooth living motion, and cinematic lighting. **NEVER** output flat untextured rooms, static statue characters, primitive placeholder props, jarring same-world jump cuts, or robotic audio chimes.
>
> **Mandatory Starter Engine Reuse:** Copy **`assets/starter/`** (relative to this `SKILL.md`) into any new project (`npm install`) and directly import its verified rigs and helpers. **NEVER** rewrite approved hero meshes (`raka`, `mila`, `roki`) from text descriptions. Inspect `assets/reference/character-lineup-qa.jpg`, `motion-continuity-qa.jpg`, and `vfx-smoke-reflection-qa.jpg` for visual parity.

---

## 1. Visual, Motion & Cinematography Standards (High-Craft Rules)

Apply these four pillars contextually to every 3D scene so the final film looks expensive, alive, and cinematic (while strictly respecting user style choices from Intake):

1. **Living Motion & Expressive Performance (Anti-Patung):**
   - Characters MUST stay subtly alive even when idle: breathing chest/shoulder drift, staggered eye blinks (`blinkOffset`), micro head/posture shifts, and `2–5` frame secondary lag (hair, skirt sway, drawstrings, pet ears/tail).
   - Use smooth curves only: cubic smoothstep / spring-damping, anticipation before big actions, and follow-through settle via `poseTimeline` + `computeTalkBlend` + `conversationalGestures.ts`. **NEVER** hard-switch poses (`if (frame > X) pose = "B"` without blending).
   - Intentional quiet stillness is allowed ONLY on solemn/emotional pauses (keep subtle breathing/blinks active; only `passedAway` freezes completely).
2. **Speedramp Spline & Drone Fly-Through Camera (Anti-Jump Cut):**
   - Keep camera organically alive (subtle handheld drift, slow push-in, `orbitArc`, or motivated angle shifts matching emotion; reserve `locked` strictly for deliberate comedic deadpan or solemn stillness).
   - **Within the same world/location**, avoid jarring jump cuts: use **`speedrampSpline`** (3D Bezier/Catmull-Rom spline with `slow_fast_slow` speedramp: slow depart → fast sweep → smooth cushion lock-on at Target B). *(Motivated OTS shot/reverse-shot dialogue cuts or cross-world flashback cuts remain valid.)*
   - **For long-distance / multi-zone moves**, use **`droneSwoop`** (*Drone Pull-Back & Swoop*): camera pulls back & climbs to aerial establishing altitude, glides swiftly across the environment, and swoops down smoothly onto the next character/point.
3. **Dynamic Motion Blur & Auto-Focus Depth of Field:**
   - Enable directional velocity-based **Motion Blur** automatically during `speedrampSpline`, `droneSwoop`, `fastTrack`, `whipPan`, `rapidDolly`, and `fpvFlythrough` (handled deterministically by `evaluateCameraChoreography`), while keeping calm/dialogue shots razor-sharp (`forcedVelocity = [0, 0]`).
   - Use dynamic auto-focus **Depth of Field** tracking the hero or key prop (`focusTarget → focusTargetEnd`, updated imperatively on `dof.target` in `useFrame`) so foreground and background blur softly without haloing character outlines.
4. **Cinematic Lighting, Soft Shadows & Rich Layered Worlds:**
   - **Renderer & Lighting:** Always enable `THREE.ACESFilmicToneMapping` (balanced exposure), IBL (`<Environment>` + `<Lightformer>` from starter, or HDRI/EXR if local file exists), **Three-Point Lighting** (warm/contrasting Key + soft Fill + strong Rim separating silhouette from background), high-res soft shadows (`PCFSoftShadowMap`, `2048×2048`, `bias -0.0004`, `normalBias 0.035`), and `<ContactShadows>` (plus optional subtle SSAO/AO on `final` quality) so feet and props ground firmly.
   - **PBR Materials & 3-Layer Set Depth:** Use `MeshStandardMaterial` / `MeshPhysicalMaterial` with varied `roughness`, `metalness`, and `bump`/`normal` maps (`getFineFabricWeaveMaps()`, `getSoftFurMicroMaps()`, `proceduralTextures.ts`) — never flat solid plastic. Populate every set in **3 depth layers**: **Foreground props** + **Midground hero/furniture** + **Background atmospheric depth** (`SkyDome`, motivated sunlit dust / light `VolumetricSmoke3D` haze).

**Verified Starter Runtime API (Use ONLY Real Exports — Never Hallucinate Props):**
- **Rigs:** `Character25D`, `CharacterGirl25D`, `CatCharacter25D`, `DogCharacter25D`, `CartoonEye2D`
- **Motion & Camera:** `evaluateCameraChoreography` (`src/utils/cameraChoreography.ts`: `locked`, `smooth`, `handheld`, `urgentShake`, `fastTrack`, `snapPush`, `rapidDolly`, `crashZoom`, `whipPan`, `fpvFlythrough`, `speedrampSpline`, `droneSwoop`, `craneRise`, `orbitArc`, `waypoints`, `midWaypoint`, `swoopHeight`, `speedRamp`), `computeConversationalGestures` (`src/utils/conversationalGestures.ts`)
- **VFX & PostFX:** `CinematicPostFX` (supports `qualityMode="draft" | "production"`), `VolumetricSmoke3D` (8 presets), `ConditionalPlanarReflection` (strictly `enabled` gated), `AtmosphericParticles`, `SkyDome`, `resolveStudioConfig` / `QUALITY_MODE_PRESETS` / `resolveQualityMode` (`src/config/studioConfig.ts`)

---

## 2. Smart Lazy-Loading & Optional Integration Slots (Zero Context Bloat)

**Rule for Lightweight Models (e.g., Gemini Helium):** Do **NOT** preload all reference docs or external skills at turn 0. Load ONLY what the active phase or scene genuinely requires.

### Internal Skill Modules (`config/studio.config.json` = shared defaults)
| Reference File | Load ONLY When... |
|---|---|
| `references/modules/01-director-brain-and-story.md` | Planning story beats or auditing an existing project. |
| `references/modules/02-viral-shorts-retention.md` | **Opt-in:** User asks for viral Shorts hooks / 35–60s retention structure. |
| `references/modules/03-character-dna-and-worlds.md` + `character-design-sheets.md` | Designing new supporting cast or multi-location 3D sets. |
| `references/modules/04-motion-and-interaction.md` | Animating petting, prop grips, or bidirectional pose transitions. |
| `references/modules/05-camera-and-shotcraft.md` + `shotcraft-integration.md` | Building `work/PLAN.md` shot list or complex spline/drone moves. |
| `references/modules/06-volumetric-smoke-vfx.md` | Scene genuinely needs smoke, haze, explosions, or magical mist. |
| `references/modules/07-lighting-materials-reflections.md` | Tuning time-of-day rigs, PBR micro-maps, or wet planar reflections. |
| `references/modules/08-audio-lipsync-flashbacks.md` | Aligning VO, mixing foley/music, or designing flashback transitions. |
| `references/modules/09-render-optimization-and-qa.md` | Setting quality profiles (`preview`/`balanced`/`final`) & QA gates. |
| `references/modules/10-realism-physicality.md` & `11-advanced-facial-expression.md` + `config/emotions_library.json` | **Optional Additive Design Guides ONLY:** Inspect actual `assets/starter/` rig props first — never assume unimplemented atomic blendshapes exist at runtime. |

### Optional External Skill Slots (Call Strictly On-Demand — Zero Conflict)
| Slot | Skill(s) to Load On-Demand | When to Activate & Clean Boundary |
|---|---|---|
| **A. Remotion & Maps** | `remotion-best-practices`, `remotion-captions`, `remotion-maps`, `remotion-render` | When wrapping the 3D scene in `@remotion/three` (`<ThreeCanvas>`), adding animated 2D overlays/captions, automated location map B-roll, or rendering via Remotion (matches Global Rules `~/.gemini/GEMINI.md`). |
| **B. HyperFrames 2D FX** | `hyperframes`, `hyperframes-registry` | Only when the user asks for 2D motion-graphic overlays, animated UI cards, charts, CRT/glitch FX, or HTML-rendered title cards layered cleanly over or between 3D shots. |
| **C. Kinetic Typography** | `vo-kinetic-type` | Only when adding smooth, beat/VO-synced kinetic text hooks, emphasis callouts, or punchline titles (blend/composite via Remotion or Screen overlay; keep inside 9:16 safe zone). |
| **D. Realistic Audio** | `earshot` (primary foley/ambience), `real-sound` (licensed music/recordings) | Whenever user audio mode includes SFX (`Full Mix` / `SFX Only`) or music (`Full Mix` / `Backsound Only`). **Check-then-use:** verify `earshot` CLI is available → generate cues (`earshot make --spec` / `build` / `kit`) and place via `peak_s`/`onset_s`; if unavailable on the host PC, log clearly and use clean layered procedural foley (NEVER raw sine chimes on cuts!). |
| **E. Mocap / glTF** | `threejs-loaders`, `threejs-animation` | Only when importing external glTF/Mixamo skeletal mocap animations for specialized characters/props — never overwrite approved procedural 2.5D hero rigs unless requested. |
| **Core Three.js Docs** | `threejs-fundamentals`, `threejs-lighting`, `threejs-materials` | Load **just-in-time** ONLY when authoring custom GLSL shaders, advanced shadow rigs, or new material pipelines beyond `assets/starter/`. |

---

## 3. Dual-Track Render Architecture & Interactive Preview Toggle (`QUALITY_MODE`)

### A. Render Track Selection (Aligned with `~/.gemini/GEMINI.md`)
Pick ONE clear render track in Phase 0 so there is zero conflict:
- **Track A — Remotion Combined Workflow (`@remotion/three`):** Use whenever the video combines 3D/2.5D scenes with **Remotion captions, kinetic typography (Slot C), 2D motion overlays, map B-roll (Slot A), or Remotion MP4 rendering**. Pass `const frame = useCurrentFrame()` into the deterministic 3D scene (`storyTime = frame / fps`) inside `<ThreeCanvas>`, and manage sequencing/overlays/audio/export in Remotion.
- **Track B — Fast GPU Headless (`assets/scripts/render-film.mjs` + FFmpeg ASS):** Use for rapid pure-3D GPU rendering (`~30+ fps` on RTX) without Remotion 2D layers. Because `render-film.mjs` captures `<canvas>` only, **ALWAYS burn subtitles/text via FFmpeg ASS** (9:16 default: `Segoe UI` Bold `58px`, outline `4.8`, shadow `2.8`, steady `MarginV = 420`), never rely on HTML `<div>` overlays!

### B. Interactive Preview & Quality Toggle (`QUALITY_MODE` — Mandatory in Every New Project)
Every animation project MUST wire the automatic **`QUALITY_MODE`** switch (`"draft"` | `"production"`, via `QUALITY_MODE_PRESETS` & `resolveQualityMode()` in `src/config/studioConfig.ts` and `<CinematicPostFX qualityMode={qualityMode} />`):
- **`"draft"` (Live Preview & Motion Check):** Temporarily disables heavy post-processing (`Depth of Field`, `Motion Blur`, `SSAO`, `MSAA=0`) and uses standard shadow resolution (`1024×1024`) so browser timeline playback runs smoothly at **60 fps**.
- **`"production"` (Lookdev Stills & Final Render MP4):** Enables full cinematic visual stack (`DoF`, `Motion Blur`, `SSAO` / `<ContactShadows>`, `PCFSoftShadowMap 2048×2048`, `4× MSAA`, selective `Bloom`, `ACESFilmicToneMapping`).

---

## 4. Six-Phase Production State Machine (Zero → Verified MP4)

Execute strictly in order. Do NOT advance until the current **Pass Gate** is satisfied.

### Phase 0 — Mandatory Intake
Confirm missing preferences concisely (skip anything already specified by the user):
1. **Entry path:** `A. VO ready` (→ Phase 1.2) | `B. Story ready, need ElevenLabs VO script` (→ Phase 1.1) | `C. Need 10 story ideas` (→ 10 numbered ideas: Title, Hook, Twist, Visual Highlights, Fact/Fiction) | `D. Visual-only / Silent Comedy` (no VO → Phase 2).
2. **Format:** `9:16` (`1080×1920`) or `16:9` (`1920×1080`), `30 fps`, flexible duration matching story/VO (never truncate to 60s unless asked), optional Viral Shorts mode.
3. **Subtitles / Kinetic Text:** `Karaoke highlight` / `Kinetic emphasis (Slot C)` / `Static clean` / `None`.
4. **Audio Mode:** `Full Mix` (VO + Music `-6 dB` + Organic Foley) | `SFX Only` (zero music) | `Backsound Only` (zero SFX) | `VO Only`.
5. **Camera & FX Style:** `Cinematic Natural` | `Dynamic Cinematic` (default: speedramp spline, subtle drift, DoF) | `Expressive` | `High-Energy` (drone swoop, whip pan, VFX) | `Custom`. Strictly obey user limits!
6. **Render Track:** `Track A (Remotion @remotion/three)` or `Track B (Fast GPU render-film.mjs + FFmpeg)`.
- **Pass Gate:** All 6 choices locked.

### Phase 1 — Script `[ekspresi]` & Exact Audio Alignment
- **1.1 Expressive VO Script (if Path B):** Write clean read-aloud copy (`~2.2–3.4 words/sec`) with emotional tags (`[lembut]`, `[tersenyum hangat]`, `[berbisik]`, `[terkejut]`, `[suara bergetar]`) saved to `work/vo_script_tagged.txt`. Wait for user's clean `.mp3`/`.wav` upload.
- **1.2 Alignment & Lip-Sync (when VO exists):**
  - Strip all `[...]` tags → `work/script.txt` (zero leaked tags!).
  - Decode VO to 16kHz mono WAV, load as `numpy.float32` array, run `faster-whisper` (`small`, `cpu`, `int8`, `vad_filter=False`) forced-aligned to `work/script.txt` → `work/phrases.json` + `public/story/*_subtitles.json`.
  - Run `assets/scripts/build_lipsync_env.py` → adaptive per-phrase AGC + multi-viseme `public/story/*_audio_env.json`.
  - **Strict Speech Rule:** Mouths stay **100% closed** during narration and quote intros (*"Dia berkata..."*). Enable lip-sync **ONLY** inside exact waveform-verified `speakingRanges: [[startFrame, endFrame]]` on the speaking character alone.
- **Pass Gate:** Exact `totalFrames = round((voDuration + tail) * 30)`, zero leaked `[...]` tags, verified `speakingRanges`.

### Phase 2 — Spatial Coordinate Contract & Shot Blueprint (`work/PLAN.md`)
**BEFORE writing any 3D JSX**, write `work/PLAN.md` containing:
1. **Spatial Blocking Table (Anti-Collision & Anti-Occlusion):**
   - `Entity (Actor / Furniture / Pillar / Wall) | Position (x, y, z) | Footprint / Height | Notes`
   - Verify: (a) **Camera Sightline Clearance** — no pillars, awnings, or front walls intersect `cameraStart → cameraEnd`; (b) **Zero Clipping** — seated/standing feet & legs clear benches/tables with exact surface heights (`y = 0`, `BED_SURFACE_Y`, etc.); (c) **9:16 Safe Zone** (`x: 10%–85%`, `y: 12%–74%`) includes hair, bows, and floating icons above heads!
2. **Shot Table (`video-shotcraft` + Speedramp):**
   - `Shot | Frames | Dialogue/Beat | Location & 3-Layer Props | Lighting Mood | Camera (`speedrampSpline`/`droneSwoop`/`orbitArc`/etc.) | Cast (`poseTimeline`, `talkStyle`, `lookAtTarget`, `speakingRanges`) | SFX/Kinetic Cue`
   - Enforce **`P4` Anti-Repetition** (no 3+ identical consecutive framings), **`R4`** (`≤ 3` whole-frame shakes/flashes per film), and **One Seam = One Transition**.
- **Pass Gate:** `work/PLAN.md` covers frame `0` to `totalFrames` with zero sightline/clipping conflicts.

### Phase 3 — 3D World, Cast & Motion Implementation
- Bootstrap from `assets/starter/` (`npm install`) or reuse existing studio workspace.
- Implement `src/story/<film>Story.ts`, custom sculpted PBR sets/props, `src/components/<Film>FilmScene.tsx`, and player/Remotion composition using `evaluateCameraChoreography`, `CinematicPostFX`, and `resolveStudioConfig`.
- Keep **all** animation purely deterministic from `storyTime = frame / fps` (zero accumulated `useFrame` delta!).
- **Pass Gate:** `npx tsc --noEmit` exits `0`.

### Phase 4 — Interactive Staged Approval Gate (**WAJIB BERHENTI DI TIAP CHECKPOINT**)
**NEVER skip straight to Final Render MP4.** Execute these mandatory user checkpoints in order (after internal self-check & repair of any glaring defects, max 3 internal passes):

1. **Checkpoint 1 — Lookdev Stills (`QUALITY_MODE = "production"`):**
   - Render **3–4 key still frames (PNG)** in `"production"` mode covering hero character, lighting mood, VFX/environment depth, and dialogue/lip-sync.
   - Inspect via `read_file` (fix occlusion, clipping, headroom, or lighting defects first), then **STOP** and present the exact PNG file paths to the user for visual, lighting, and environment **ACC**.
2. **Checkpoint 2 — Live Preview & Motion Draft (`QUALITY_MODE = "draft"`):**
   - **ONLY after Lookdev is approved (ACC)**, start the local dev server (**Remotion Studio** for Track A or **Vite** `?qualityMode=draft` for Track B) in `"draft"` mode so browser playback runs smoothly at 60 fps, and share the clickable **`localhost` URL** so the user can scrub/play the timeline real-time (or render a fast **`540p 15fps`** draft MP4 if requested/headless).
   - **STOP** and wait for the user's **ACC** on camera choreography, character motion, and timing before proceeding.
- **Pass Gate:** Explicit user **ACC** on both Checkpoint 1 (Lookdev) and Checkpoint 2 (Live Preview / Motion Draft).

### Phase 5 — Checkpoint 3: Organic Audio Mix, Final Render (`QUALITY_MODE = "production"`) & Output QA
**ONLY execute after user ACC on Checkpoint 2 (camera & character motion):**
1. **Audio Mix (Honor Intake Mode):** Generate organic foley/ambience via Slot D (`earshot` when available, else clean multi-layered procedural foley — zero synthetic cut chimes). Lock music `-6.0 dB` vs gated voice RMS, SFX peak `≤ 0.70×` voice peak, master loudness `-14.0 LUFS` / `-1 dBFS`.
2. **Final Render (`QUALITY_MODE = "production"`):** Export native resolution (`1080×1920` or `1920×1080`, `30 fps`, `libx264 -crf 17 -pix_fmt yuv420p -movflags +faststart`, `aac -b:a 192k`) via Track A (Remotion) or Track B (`render-film.mjs` + FFmpeg ASS) with all cinematic effects enabled.
3. **Final Verification:** Run `ffprobe` (duration, resolution, audio stream), verify zero corrupt/black frames, extract a **12–30 tile contact sheet from the final MP4**, and visually inspect via `read_file` before reporting results honestly (`PASS` / `FAIL` / `NOT TESTED`).

---

## 5. Engine Gotchas (12 Anti-Regression Rules)

1. **Imperative DoF (`@react-three/postprocessing`):** NEVER pass changing `worldFocusDistance` as a JSX prop to `<DepthOfField>`. Use a constant initial `target` and update `dof.target.copy(focusVec)` + `dof.cocMaterial.worldFocusRange` inside `useFrame`.
2. **Root `THREE.Scene` Background & Fog:** Assign `scene.background` and `scene.fog` directly via `useThree()`, NEVER inside a child `<group>`.
3. **Neutral Plaster Base:** Use `createLightPlasterWallTextures()` (`#e6e2dc`) on walls lit by time-of-day moods — dark textures crush walls to black under `map * color`.
4. **Circular Eyes (`CartoonEye2D`):** Never use rectangular eyelid planes; keep eye separation `±0.077..0.080`, surprised scale `<= 1.065x`, and `happyClosed: true` for smiling closed eyes.
5. **Flush Face & Skullcap:** Keep mouth (`z=0.172, rx=+0.42`), brows (`z=0.171, rx=-0.36`), curved eyes (`uCurvature=0.011`), and tilted skullcap (`rx=-0.72..-0.88`, `thetaLength=0.40..0.44π`).
6. **Ankle Pivot & Zero Cuff Flicker:** Seat `AnklePivot` inside footwear collar (`y=+0.15..0.16`); stop forearm capsules inside upper wrist cuffs with zero flat coplanar circle caps.
7. **Deterministic Frame Snapping:** With `deterministicTime !== undefined`, snap internal lerps to `1.0` and derive every prop/smoke/camera transform purely from `frame / fps` so parallel workers stay 100% identical.
8. **Selective Bloom Threshold:** Lock `<Bloom luminanceThreshold={1.12}>` and keep skin `emissiveIntensity <= 0.22` so clean ivory faces never glow.
9. **FFmpeg Mid-Video Fade Trap:** Never chain mid-video `fade=t=in:st=X` inside FFmpeg `-vf` (blacks out all frames before `X`). Only do opening (`st=0`) and closing fade in FFmpeg; handle internal transitions in 3D/Remotion.
10. **Volumetric Smoke & Conditional Reflections:** Never build smoke from sphere arrays; use `VolumetricSmoke3D` (`depthWrite: false`). Gate `ConditionalPlanarReflection` strictly by `enabled={true}` ONLY on wet/polished surfaces.
11. **`faster-whisper` + PyAV Compatibility:** Always decode WAV to a `numpy.float32` array (`16kHz` mono) and pass the array directly to `model.transcribe(audio_np, ...)` to avoid `av.open(..., metadata_errors=...)` crashes.
12. **Canvas-Only Capture & Sightline Clearance:** `render-film.mjs` captures `<canvas>` only (HTML `<div>` subtitles won't appear — use Remotion Track A or FFmpeg ASS). Keep pillars/canopies behind camera Z-planes so moving cameras never clip into dark geometry.
