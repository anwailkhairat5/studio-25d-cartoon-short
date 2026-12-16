---
name: studio-25d-cartoon-short
description: >-
  End-to-end high-craft production pipeline for 2.5D Hybrid animated cartoon shorts (9:16 vertical
  or 16:9 cinema) using Three.js (React Three Fiber) + @react-three/postprocessing in the user's
  signature 2.5D rigged doodle-in-cinematic-3D-PBR style. Guides Intake (format, subtitles, audio
  mode: full mix / SFX only / music only / VO only) -> 10 Ideas -> Expressive Script with
  [ekspresi] VO tags -> Voiceover Timing -> Shot Plan -> High-Craft 3D Worlds & Rigged Cast ->
  Safe-Zone & Multi-Frame Temporal QA -> Organic Audio Mix -> Finished MP4.
---

# Studio 2.5D Hybrid Cartoon Short: Idea → Script → Voiceover → Finished MP4

> **Non-Negotiable Quality Bar ("Zero AI Slop" & 100% Character Fidelity)**: Every video, character, prop, and environment built with this skill MUST look like an intentional, polished 3D/2.5D animated film — NEVER primitive placeholder boxes/spheres, stiff mannequins, flat untextured walls, floating props, flickering cuffs, or mechanical audio chimes.
>
> **MANDATORY STARTER ENGINE REUSE (Portable Across Any PC)**: This skill is **100% self-contained** and bundles the exact procedural 2.5D character rigs (`Character25D.tsx`, `CharacterGirl25D.tsx`, `CatCharacter25D.tsx`, `DogCharacter25D.tsx`, `CartoonEye2D.tsx`), conversational gesture engine, hair/fabric/fur generators, post-processing, and 3D worlds inside **`assets/starter/`** (relative to this `SKILL.md` folder). **ALWAYS copy `assets/starter/` into the user's new project folder (`npm install`) and directly import/extend its bundled rigs — NEVER rewrite hero character meshes from scratch from text descriptions!** Inspect `assets/reference/character-lineup-qa.jpg` and `assets/reference/motion-continuity-qa.jpg` to verify visual style parity.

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
   - **FPS & Bahasa**: default `30 fps`, bahasa Indonesia atau English.
3. **Subtitle / Caption**:
   - **Perlu subtitle atau tidak?** (`Ya — karaoke highlight per kata` / `Ya — statis rapi` / `Tanpa subtitle`).
   - Jika pakai subtitle pada format `9:16`: default **Fontsize `58px`** bold `Segoe UI`, outline `4.8`, shadow `2.8`, posisi **konstan & stabil** di **`MarginV = 420`** (~74–75% dari atas layar — nyaman dibaca di HP, bebas lonjakan vertikal antar-shot, bersih di bawah wajah/tangan/prop, dan aman di atas bar tombol bawah), zero overlap antar-cue.
4. **Opsi Audio (Backsound & Sound Effect)**:
   - **Full Mix (Disarankan)**: Voiceover + Backsound Musik (`-6 dB`) + Organic Foley SFX (`peak ≤ 0.7×` voice).
   - **SFX Saja (Tanpa Backsound Musik)**: Voiceover + Organic Foley SFX alami & ambience ruang saja (musik dimatikan total).
   - **Backsound Saja (Tanpa SFX)**: Voiceover + Backsound Musik (`-6 dB`) saja.
   - **Voiceover Saja**: Master VO bersih (`-14 LUFS`) tanpa musik maupun SFX.
5. **Gaya Motion, Kamera & Efek Visual** *(Tanyakan singkat jika belum disebut user — jangan ulangi pertanyaan yang sudah dijawab!)*:
   - **A. Cinematic Natural**: kamera halus & stabil, minim efek tambahan, fokus cerita & emosi (ideal untuk drama/haru).
   - **B. Dynamic Cinematic**: lebih banyak variasi sudut, tracking/POV, handheld lembut, transisi bermotivasi.
   - **C. Expressive Animation**: akting, ekspresi & gestur lebih hidup, komposisi lebih berani, aksen visual halus bila cocok.
   - **D. High-Energy / Stylized**: pergerakan energik, whip pan, motion blur, camera shake bermotivasi, efek visual lebih terasa.
   - **E. Custom**: user bebas memilih/menonaktifkan efek tertentu (handheld, camera shake saat dampak/panik, POV, follow/tracking, orbit, motion blur, whip pan, atau simbol komik/ekspresi seperti `!`/`?`/keringat).
   - **Aturan Patuh**: Selalu ikuti pilihan user secara ketat. Jangan diam-diam menambahkan simbol komik, camera shake agresif, atau whip pan jika user memilih gaya natural/tanpa efek!

---

## Stage 2: 10 Video Ideas (Jika User Meminta Ide)
Berikan tepat **10 ide** bernomor dalam satu balasan dan minta user membalas nomor pilihan (atau `"lagi"`):
- **Judul** (5–8 kata yang memancing rasa ingin tahu).
- **Hook line**: kalimat pembuka tajam berupa paradoks/konflik/fakta mengejutkan tanpa basa-basi.
- **Twist / Payoff**: 1 baris penutup emosional atau ironis.
- **Kenapa keren dianimasikan**: 2–3 momen visual kunci (properti sculpted, perubahan cahaya/waktu, ekspresi).
- **Fakta atau Fiksi**: jujur apakah kisah orisinal, legenda rakyat, atau sejarah terverifikasi (`search_web`).

---

## Stage 3: Expressive Voiceover Script (Dengan Tag `[ekspresi]`)
Saat menyiapkan naskah voiceover siap salin (mis. untuk ElevenLabs v3 / TTS ekspresif / rekaman):
- Tulis teks **bersih siap baca** (tanpa arahan kamera/shot di dalam blok VO), dengan ritme alami `~2.2–3.4 kata/detik` sesuai genre (lebih pelan & menyentuh untuk drama, lebih cepat untuk komedi).
- **WAJIB tambahkan penanda ekspresi `[ekspresi]`** pada kalimat/momen emosional kunci agar hasil suara ElevenLabs/VO terdengar hidup dan manusiawi, misalnya:
  - Indonesia: `[lembut]`, `[tersenyum hangat]`, `[antusias]`, `[hela napas pelan]`, `[nada iri]`, `[ragu]`, `[suara pelan]`, `[berbisik]`, `[jeda pelan]`, `[terkejut]`, `[suara bergetar]`, `[menahan tangis]`, `[lirih penuh sesal]`.
  - English: `[softly]`, `[warm smile]`, `[excited]`, `[gentle sigh]`, `[hesitant]`, `[whispering]`, `[shocked]`, `[voice trembling]`, `[holding back tears]`.
- Letakkan `[ekspresi]` hanya pada transisi emosi/intonasi yang bermakna (jangan menumpuk di setiap kata).
- **Dual-File Hygiene (Wajib)**:
  - Simpan versi bertanda `[ekspresi]` untuk disalin user (`work/vo_script_tagged.txt`).
  - Saat masuk Stage 4 (alignment `faster-whisper` & subtitle), **hapus seluruh tag `[...]` secara otomatis** ke `work/script.txt` agar tag ekspresi **tidak pernah bocor** ke subtitle video!
- Sertakan estimasi durasi, ringkasan rencana visual (karakter, lokasi, properti kunci), tips ekspor audio bersih tanpa musik latar (`.mp3`/`.wav`), lalu tunggu user mengupload audio VO.

---

## Visual & Engineering Standards (Locked High-Craft Rules — Mandatory for EVERY Project)

### 1. Character Identity, Proportions & Anti-Primitive Design
- **NEVER use static cropped PNGs for hero cast, and NEVER clone one body with simple color swaps.**
- **Consistent Hero Identities & True Character Design Diversity**:
  - Lock clear visual signatures for approved hero cast (`mila`, `raka`, `roki`) across EVERY shot, angle, lighting mood, and location — never alter an approved hero design without user direction.
  - **ZERO Recolor Clones**: Consult `references/character-design-sheets.md` before creating or auditing supporting cast! Every distinct character MUST differ structurally in **silhouette, `bodyScale` proportions, hairstyle geometry** (`long`, `bob`, `bun`, `sidePonytail`, `twinPuffs`, `messy`, `sidePart`, `curlyAfro`, `slickBack`), **outfit cut**, and **signature accessories** (scarf, stethoscope, nurse cap, shawl, blazer belt, glasses, pearl hairpin, silver temples) so every cast member reads unmistakably even in pure black silhouette.
  - **Natural Proportions & Close-Up Material Fidelity**:
  - **Male (`Character25D.tsx`)**: crisp black BackSide ink outline (`#090a0d`), warm porcelain-ivory skin (`#f4f2ef`, soft `emissiveIntensity: 0.14–0.22` — NEVER flat chalk-white `0.44`!), messy 360° tapered hair, oversized hoodie / tailored jacket / sweater with subtle woven cloth micro-bump/roughness (`getFineFabricWeaveMaps()`), stick legs, chunky high-top boots with true `AnklePivot` inside boot collar (`y = +0.16`).
  - **Female (`CharacterGirl25D.tsx`)**: proportionate **short doodle neck** (`NeckPivot y = 0.492`, height `0.082`, `HeadPivot y = 0.262`), continuous 360° wavy/bob/bun hair covering side-of-head cleanly, **sculpted 14-pleat flared fabric skirt** (`createPleatedSkirtGeometry` with wavy cloth hem, live sway & fine woven fabric maps — NEVER a stiff smooth cylinder cone!), socks seated seamlessly inside high-top sneakers (`AnklePivot y = +0.15`).
  - **Crowd / Minor NPCs**: lightweight `CityNPCs` rigs sharing the same visual DNA (round white heads, crisp black outlines, blinking `CartoonEye2D`, varied simple props; keep detail LOD proportional to screen size).
  - **Animals & Non-Human Cast**: Build true stylized anatomy (proper sitting vs horizontal lying bodies, tucked paws, ground-hugging curved tails, gentle emotional eyelids `/ \` for sick/sad vs `\ /` for angry, velvety directional micro-fur sheen `getSoftFurMicroMaps()`). Always place animal eyes cleanly proud of curved head spheres with safe clearance above the muzzle/snout, and inspect from front, 3/4, and side angles to guarantee **zero eye clipping**.

### 2. Zero-Flicker Geometry, Grips & Renderer Stability
- **Non-Overlapping Forearm-to-Cuff Rule**: Forearm sleeve capsules MUST stop cleanly INSIDE the upper cuff (`≥ 11 mm` radial clearance, `≥ 30 mm` above cuff bottom). Cuff outlines use explicit larger `BackSide` cylinders — **NEVER** place a coplanar flat `<circleGeometry>` cap flush with a cuff bottom!
- **Coplanar Z-Clearance**: Keep `≥ 6 mm` physical Z-clearance on chest plackets, buttons, lapels, ties, skirt hem trim, envelope flaps, 3D wax seals, and ruled letter lines so zero Z-fighting ever occurs at any angle.
- **No High-Frequency Tremble Jitter**: Never use Nyquist-aliasing oscillation (`sin(t * 28)`). Keep emotional hand quiver smooth (`sin(t * 4.2) * 0.004`).
- **Physical Prop Grips & Tactile Interactions (ZERO Floating Props or Hovering Hands)**: When holding a bouquet, soup bowl, envelope, or letter, rotate both elbows & wrists inward (`wristY ±0.46`, `wristZ ±0.22`) so hands physically wrap around the stem/rim/paper edges with zero air gap. For petting/touching interactions, drive a coordinated shoulder → elbow → wrist stroking arc that physically contacts the head/surface without clipping, paired with subtle tactile response on the recipient (gentle head dip / ear relax while alive; motionless when unresponsive).
- **Antialiasing & Shadow Stability**: Always use `<EffectComposer multisampling={4}>` (4× MSAA on RTX GPU) and directional shadow bias `-0.0004` / `normalBias={0.035}` to eliminate thin-outline shimmer and shadow acne.

### 3. Audio-Driven Lip-Sync, True 3D Eye Contact & Alive Performance
- **Strict Narration vs Audio-Driven Direct-Speech Lip-Sync**:
  - **Narration & narrator quote intros** (*"Di kotaku..."*, *"Dia hanya tersenyum. Katanya..."*): ALL character mouths stay **100% silent** (`lipSyncMode: "off"`). Characters still breathe, blink, gaze, and react emotionally.
  - **Direct character dialog** (even if read by the same narrator voice): activate audio-driven lip-sync ONLY inside exact waveform-verified `speakingRanges: [[startFrame, endFrame]]` on the speaking character alone while listeners maintain eye contact and react.
  - **Adaptive Per-Phrase Local AGC + Multi-Viseme Articulation (CRITICAL)**: Never rely on a single global RMS threshold — soft or whispered lines (e.g., `"Aku lapar."`, `"Maaf..."`) have 5–10× lower amplitude than shouts and will freeze shut under a global divisor! Normalize RMS per spoken phrase (e.g., 88th-percentile local AGC + gamma curve + 2-frame consonant hangover) and map exact spoken syllables to multi-shape visemes (`A/E/I/O/U/closed`) so even quiet whispers articulate naturally across every word.
- **True 3D Target Look-At Eye Contact**:
  - Use world-space `lookAtTarget` (actor ID or `[x, y, z]` prop point) with **exact gender & pose eye heights** (Boy standing `1.58m`, sitting `1.28m`; Girl standing `1.42m`, sitting `1.18m`, kneeling `1.12m`) and right-handed Three.js inverse Y-rotation (`localX = dx*cos(ry) - dz*sin(ry)`, `localZ = dx*sin(ry) + dz*cos(ry)`).
  - Wide readable pupil travel (`0.46` X / `0.40` Y) + crisp **white specular eye catchlight** in `CartoonEye2D.tsx` so gaze locks unmistakably onto the partner's eyes or story props (flowers, soup, ring, medical record, envelope, letter, grave).
- **Clean Happy-Closed Eyes (`uHappyClosed`)**:
  - For peaceful closed-eye smiles and tender hugs, use `CartoonEye2D`'s `happyClosed: true` shader mode (clean single curved happy arc `◠ ◠`, zero outer ring, zero sleepy/derpy pupil slit!).
  - Suppress goofy comic `"!!"` surprise marks during serious/dramatic scenes (e.g., when holding a tragic letter/envelope).
- **Natural Conversational Gestures & Layered Animation Independence**:
  - **NEVER leave a speaking character stiff in static idle OR recycle one uniform sine-wave arm gesture for all dialogue!**
  - Use the shared layered conversational engine (`src/utils/conversationalGestures.ts` — `talkStyle`: `"warm" | "explaining" | "pleading" | "questioning" | "quiet" | "pointing" | "none"`) paired with a smooth 10-frame speech onset/offset envelope (`talkBlend`) so `idle ↔ talking` flows organically with asymmetric left/right hand phrasing, subtle torso twist, weight shift, and confirming head nods.
  - Match gestures to emotional meaning: active warm/explaining beats when storytelling, restrained chest-level trembling when pleading/crying, asymmetric palm-open tilt when questioning, and **intentional stillness (`"quiet"`) for hushed whispers** (*stillness is acting, not a bug!*). Keep **listeners** free of talking gestures (use eye contact + attentive micro-nods only).
  - Keep animation layers independent: lower-body locomotion (`stride`/`kneeling`), upper-body conversational gestures, and facial lip-sync/expressions compose cleanly without overwriting one another (suppress arm talk layer automatically during physical-contact poses like `petting`/`hugging`/`holdingLetter`).
- **Motion Continuity, Bidirectional Seamless Transitions & Hierarchical Pose Blending (ZERO Snapped Pose Jumps!)**:
  - Treat every character action as ONE continuous physical flow (`poseTimeline` + deterministic cubic smoothstep blending over `16–22` frames), NEVER disconnected pose clips!
  - Drive arm gestures hierarchically (**shoulder leads → elbow follows → wrist lags**) with subtle anticipation before lift and clean deceleration back into idle. Verify **bidirectional transitions** (`idle ↔ talking`, `idle ↔ waving`, `idle ↔ petting`, `stride ↔ grounded stop`, `talking ↔ pointing`) and scale recipient tactile response (`petBlend`) synchronously as hands arrive and lift.
- **Living Idle & Mid-Shot Emotional Progression**:
  - Stagger blink phases per actor (`blinkOffset` hash — never synchronized mechanical blinking).
  - Include subtle organic breathing, attentive listening micro-nods, heavier posture droop in grief, and mid-shot `expressionTimeline` keyframes (e.g., polite smile → neutral → envy; shock → disbelief → crying) so expressions evolve organically *inside* shots, not only on cuts.
- **Physical Grounding**: Never clip seated legs through tables or float feet off the ground; hide or reposition foreground furniture cleanly during seated/embrace intimacy shots.

### 4. High-Craft Non-Primitive Props & Living 3D Environments
- **Sculpted Hero Objects (ZERO Placeholders)**:
  - Every story-important object MUST be immediately recognizable with sculpted silhouette, curvature, bevels, and accurate PBR materials — e.g. `RealisticRoseBouquet` (cupped spiral petals, pointed leaves, conical kraft wrap, satin bow), `SculptedSupercar3D` (extruded wedge aero body, fastback glass canopy, Y-DRL, 5-Y-spoke wheels), `LuxuryMansionEstate` (textured limestone ashlar, slate mansard roof + dormers + chimneys, dentil cornice, gilded pediment medallion, **living animated 6-jet marble fountain** with ripples, cobblestone courtyard, rose urns, hedges & estate trees), `SculptedDiamondRing` (`LatheGeometry` faceted diamond + 6 gold prongs + velvet box).
  - Apply the **exact same sculpting & PBR texture bar** to every NEW prop or location requested in future stories (never ship plain spheres/cubes/flat glowing rectangles as finished assets!).
- **Multi-Location Living 3D World, Intentional Flashback Transitions & Motivated Atmosphere**:
  - Never trap a multi-act story or memory montage inside one bedroom or one generic street corner! Build multiple logically connected 3D worlds motivated by the story and VO (interiors, sunlit parks, home porches/gardens, city blocks, clinics/hospitals, etc.) with real foreground/midground/background depth, natural foliage/architecture, and varied materials.
  - **Intentional Flashback Transitions**: Separate Past vs Present intentionally using soft pearlescent warm-white memory dissolves (`whiteFlash`), solemn dark dips (`darkFade`), visual match-cuts (same hand/angle across two timelines), and subtle nostalgic warm/cool atmosphere halos (`isFlashback: "warm" | "cool"`) rather than unmotivated raw cuts or heavy gimmicky filters.
  - **Animated Sky & Motivated Subtle Particles**: Always pass `storyTime={storyTime}` into `<SkyDome />` so clouds drift naturally; add `<AtmosphericParticles />` (sunlit dust motes + soft diagonal volumetric window sunbeams indoors, gentle wind-drifting pollen outdoors) ONLY where the setting motivates them — NEVER scatter decorative particles in sterile hospital/clinic rooms!
  - Build deep architectural interiors: recessed 3D shop windows with interior shelves & Edison pendants (`FlowerShopScene`), pleated multi-fold linen curtains, wall wainscoting, crown molding, practical lamps, framed diegetic art (`CozyHomeScene`), textured outdoor stone/cobble/foliage (`SunnyParkScene`, `HomePorchGardenScene`), and procedural **`SkyDome.tsx`** gradient skies with drifting clouds, sun halos, or twinkling twilight stars!
  - Always attach `scene.background` and `scene.fog` directly to `THREE.Scene` via `useThree()` (NEVER as JSX inside a `<group>`!).

### 5. True Time-of-Day Cinematic Lighting & Framing
- **Distinct Physical Light Rigs per Time-of-Day** (NOT flat tint swaps!):
  - **Daytime**: Neutral-ivory plaster base (`createLightPlasterWallTextures()`), high crisp sun angle (`[3.6, 6.8, 3.6]`), blue cloudy window sky, subtle diagonal sunlight shafts, **interior lamps OFF**, neutral-warm sunlight (`#fff6e8`) + airy sky bounce (`#d6e8ff`).
  - **Golden Hour / Afternoon**: Low directional sun (`[-7.2, 2.5, 2.4]`), longer shadows, controlled warm golden key + cool sky shadow fill + hair rim + warm horizon `SkyDome`.
  - **Overcast Morning**: High soft diffused skylight, low contrast, pale grey-blue window bounce.
  - **Warm Night**: Dark navy window sky with city bokeh, low ambient floor, practical floor & ceramic table lamps **ON** (`#ffbe6b`), soft cool window moonlight rim, readable silhouettes on dark outfits & walls.
  - **Cold Moonlit Night / Twilight**: Directional lunar angle from window or warm Victorian path lanterns + twilight `SkyDome`, preserving natural character outfit hues & clear mobile readability.
- **Action-Matched Camera Speed, Deterministic Motion Blur, True Rack Focus & 9:16 Safe-Zone Framing**:
  - Match camera energy to action intensity: `locked` stillness for quiet grief, `smooth` drift for calm beats, `handheld` closeness for raw crying/pleading, **`fastTrack`** (linear-weighted lateral follow + deterministic per-frame velocity-driven directional motion blur) for sprinting/chasing actions, and **`urgentShake`** for impact/blackout jolts — keeping calm/dialogue shots 100% razor-sharp (`forcedVelocity = [0, 0]`).
  - Drive `<DepthOfField>` `dof.target.copy(focusVec)` directly so intentional **Rack Focus** (`focusTarget → focusTargetEnd`) shifts cleanly between subjects without snapping back to world origin.
  - Favor controlled Medium, Medium Close-Up, and measured Close-Ups with breathing room around head, hair, shoulders, hands, and held props inside TikTok/Reels/Shorts safe zones (`x: 10%–85%`, `y: 12%–74%`).

---

## Stage 4: End-to-End Production Pipeline

### 4.1 Timing & Exact Alignment (`work/timing.py`)
- Strip `[...]` VO tags from tagged script → `work/script.txt`.
- Decode VO via FFmpeg to 16kHz WAV and run `faster-whisper` (`small`, CPU `int8`, `vad_filter=False` so early speech is never clipped!) forced-aligned to ground-truth `work/script.txt`.
- Output: `work/phrases.json`, `public/story/*_subtitles.json`, `public/story/*_audio_env.json` (per-frame RMS/ZCR/lowRatio for lip-sync), and `work/subtitles.srt`.
- Compute `total_frames = round(duration * 30)`. Never edit or stretch the user's VO; align EVERY cut (`S01`, `S02`, `S03`, ...) to exact word `startFrame` timestamps!

### 4.2 Shot Plan (`work/PLAN.md`) — Powered by Integrated `video-shotcraft`
- **ALWAYS consult `references/shotcraft-integration.md` (backed by the 51 bundled `video-shotcraft` recipe cards & `aesthetic-rules.md` in `references/video-shotcraft/`) before locking the shot table!**
- Write table `shot | frames | words | location & sculpted props | time-of-day lighting | shotcraft recipe & cameraStyle | transitionIn | cast (pose/poseTimeline/talkStyle/exp/lookAt/speakingRanges) | SFX cue` before coding scenes.
- Apply **`P4` Anti-Repetition Audit**: Verify no 3+ adjacent shots repeat the same framing & camera movement without an intentional motif/match-cut; mix establishing (`craneRise`), wide, medium, MCU, reverse OTS, reaction, high/low angle, insert detail, `orbitArc` (climax reveal), `fastTrack` (sprint + velocity motion blur), and `pull-back-isolation` (finale + `R1` breathing hold).
- Respect **`R4`** (`≤ 3` whole-frame shake/flash impacts per film) and **One Seam = One Transition** (`whiteFlash`, `darkFade`, match-cut, or clean hard cut — never stacked!).

### 4.3 World, Cast & Story Implementation
- **New project bootstrap**: Copy this skill's bundled `assets/starter/` directory into the user's new project folder (or reuse an existing workspace already bootstrapped from `assets/starter/`), run `npm install`, and build the new story (`src/story/<film>Story.ts`, `src/components/<Film>FilmScene.tsx`, `src/components/<Film>ProductionPlayer.tsx`) directly on top of the exact bundled character rigs, shaders, props, and sets.
- Use `assets/scripts/build_lipsync_env.py` for adaptive per-phrase lip-sync generation and `assets/scripts/render-film.mjs` for cross-platform GPU rendering.
- Verify `npx tsc --noEmit` exits `0`.

### 4.4 Mandatory Pre-Render QA (Safe-Zone Look-Check + Multi-Frame Temporal Check)
**NEVER launch a full render before verifying both:**
1. **Safe-Zone Look-Check Contact Sheet**: Capture key hero/night/prop/dialogue shots with subtitles ON and verify:
   - True mutual eye contact & clean catchlights, adorable closed-eye hug arcs, zero clipped heads/props, clear time-of-day lighting, crisp non-primitive assets, exact VO-to-shot sync, steady non-overlapping subtitles.
2. **Bidirectional Transition Continuity, Cast Diversity & Audio-Driven Lip-Sync Check**:
   - Inspect multi-frame motion sequences (NOT just single frames!) across **bidirectional transitions**: `idle → talk → idle`, `idle → wave → idle`, `idle → petting → release`, `stride → grounded stop`, `fastTrack` sprint + motion blur, `craneRise` / `orbitArc` shotcraft moves, and `whiteFlash`/`darkFade` flashback boundaries to prove **continuous momentum, zero pose snaps, zero Z-fighting, and zero cuff flicker**.
   - Inspect a **Character Diversity Lineup** confirming supporting cast silhouettes, proportions, hairstyles, and accessories are distinct (zero recolor clones) while approved hero cast remains 100% consistent.
   - Capture start/mid/end frames of **soft/whispered and regular dialog lines** AND verify non-speaking narration frames stay 100% closed; inspect visually via `read_file` before launching the full render!

### 4.5 Organic Cinema Sound Design & Deterministic Mix (`work/audio.py` → `work/mix.py`)
Respect the user's Intake audio mode (`Full Mix` / `SFX Only` / `Backsound Only` / `VO Only`):
- **Organic Restrained SFX** (when enabled): NEVER fire synthetic sine chimes on every cut! Use multi-layered, story-motivated foley (multi-transient paper unfold, fountain cascade, harmonic Doppler engine pass, soft cloth brush, quiet room air + muted ECG, twist sub-drop, layered drizzle + soft footsteps).
- **Emotional Music** (when enabled): Stops cleanly before major twist lines into a hushed low drone, resolves warmly on the finale.
- **Deterministic Level Verification (`mix.py`)**:
  - Music locked to **`-6.0 dB` vs voice (gated RMS)**.
  - SFX **`≤ -5.5..-6.0 dB`**, peaks strictly capped at **`≤ 0.70×` voice peak**.
  - Print measured levels and confirm before encoding.

### 4.6 Fast GPU Deterministic Render, Final Master & 30-Tile MP4 QA
- Render all frames deterministically (`t = frame / 30`) via Playwright + Chrome with `--force_high_performance_gpu` (`WORKERS=2`, `4× MSAA`, unlocking NVIDIA RTX GPU at `~26–32 fps` → ~3 min for 5,303 native `1080×1920` frames!).
- Run `python work/finalize_video.py`:
  - Generate zero-overlap ASS subtitles (if enabled; steady `Fontsize 58`, `MarginV 420` on 9:16).
  - Verify frame count, zero tiny/corrupt frames, zero unintended black frames, zero frozen streaks (`>= 0.5s`).
  - Final FFmpeg encode: 1 linear gain to `-14.0 LUFS` + `-1 dBFS` limiter, `libx264 -crf 17 -preset medium -pix_fmt yuv420p -movflags +faststart`, `aac -b:a 192k`.
  - Extract a **30-tile contact sheet directly from the final encoded MP4** (`out/qa_sheet.jpg`) and visually inspect it with `read_file` before delivering to the user!

---

## Engine Gotchas (Never Regress!)
1. **Imperative DOF (`@react-three/postprocessing`)**: NEVER pass dynamic `worldFocusDistance` as a JSX prop to `<DepthOfField>`. Use a constant initial `target` and update `dof.target` + `dof.cocMaterial.worldFocusRange` imperatively in `useFrame`.
2. **`THREE.Scene` Background & Fog**: Set `scene.background` and `scene.fog` directly on `scene` via `useThree()`, NEVER inside a child `<group>`.
3. **Neutral Plaster Texture Base**: Use `createLightPlasterWallTextures()` (`#e6e2dc` base) for walls lit by time-of-day moods — dark-charcoal texture maps (`#2b2f38`) crush walls to black under `map * color`.
4. **Circular Eyes (`CartoonEye2D`)**: Never use rectangular eyelid planes; keep eye separation `±0.077..0.080`, surprised scale `<= 1.065x`, and use `happyClosed: true` for closed smiling eyes.
5. **Flush Face Features & Back-Tilted Skullcap**: Keep mouth (`z=0.172, rx=+0.42`), brows (`z=0.171, rx=-0.36`), curved eyes (`uCurvature=0.011`), and tilted skullcap (`rx=-0.72..-0.88`, `thetaLength=0.40..0.44π`).
6. **True Ankle Pivot & Non-Overlapping Cuffs**: Place `AnklePivot` inside the boot/sneaker collar (`y=+0.15..0.16`); stop forearm capsules cleanly inside upper wrist cuffs with zero flat coplanar circle caps.
7. **Deterministic Frame Snapping**: When `deterministicTime !== undefined`, snap all `lerp` factors (`eyeScale`, `blush`, `brows`, `legs`, `eyelids`) to `1.0` so non-sequential/parallel worker frames have zero transition residue.
8. **Selective Bloom Threshold**: Lock `<Bloom luminanceThreshold={1.12}>` and keep skin `emissiveIntensity <= 0.22` so clean ivory faces never glow like lightbulbs.
9. **FFmpeg Mid-Video Fade Trap**: Never chain mid-video `fade=t=in:st=X` inside FFmpeg `-vf` — it turns all frames prior to `X` solid black! Keep only opening fade-in (`st=0`) and closing fade-out in FFmpeg; do internal transitions inside the 3D renderer or separate concat clips.
