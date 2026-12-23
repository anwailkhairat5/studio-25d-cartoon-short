# Module 11 & Flashback Continuity — Audio, Lip-Sync Intelligence & Memory Transitions

- **Purpose**: Guarantee frame-accurate audio/VO synchronization, active lip-sync across whispers and shouts alike, strict silence on off-screen narration, organic audio mixing, and emotionally coherent flashback transitions.
- **Activation**: Active for every voiced/narrated production.
- **Inputs**: User VO (`.mp3`/`.wav`), clean stripped script (`work/script.txt`), user Intake audio mode (`Full Mix` / `SFX Only` / `Backsound Only` / `VO Only`).
- **Outputs**: `work/phrases.json`, `public/story/*_audio_env.json`, `public/story/*_subtitles.json`, `work/subtitles.srt`, `work/subtitles.ass`, verified `work/mix.wav`.
- **Config Parameters**: `audio.mode`, `audio.lip_sync_validation`, `audio.adaptive_local_agc`, `audio.final_render_audio_check`, `audio.offscreen_narration_lip_sync` (`false`), `audio.target_lufs` (`-14.0`).
- **Dependencies**: `assets/scripts/build_lipsync_env.py`, skill `earshot` (CLI `earshot make` / `build` / `kit` / `measure` / optional `[listen]`), `faster-whisper`, `ffmpeg`, `conversationalGestures.ts`.

## 1. Audio Alignment & Strict Narration vs Direct-Speech Rules
- Strip `[ekspresi]` tags from `work/vo_script_tagged.txt` → `work/script.txt` before `faster-whisper` alignment (`vad_filter=False`) so tags NEVER leak into subtitles.
- Never guess word timings or cut/stretch user VO. Align every shot cut and `speakingRanges: [[startFrame, endFrame]]` to actual measured waveform/word timestamps.
- **Off-Screen Narration (`offscreen_narration_lip_sync: false`)**: All on-screen characters keep mouths 100% closed during narration and narrator quote intros (*"Dia berkata..."*).
- **Visible Direct Speech**: Only the actual speaking character opens their mouth inside exact waveform-verified `speakingRanges`, paired with context-matched `talkStyle` gestures while listeners stay quiet and react with eye contact.

## 2. Adaptive Per-Phrase Local AGC Lip-Sync (`assets/scripts/build_lipsync_env.py`)
- Never use a single global RMS threshold — soft/whispered dialogue has 5–10× lower RMS than cries and will freeze mid-sentence!
- Run `build_lipsync_env.py` to normalize each phrase by its local 88th-percentile RMS + gamma `0.72` + 2-frame consonant hangover + language syllable visemes (`A/E/I/O/U/closed`).

## 3. Organic Sound Mix & Level Targets (`earshot` Integration)
- Strictly obey user Intake audio mode (if `SFX Only`, output ZERO backsound music; if `Backsound Only` or `VO Only`, do NOT generate or mix SFX!).
- **Generate Foley & Ambience with `earshot` (Portable Check-Then-Use)**:
  - Check whether `earshot` is available in `PATH` (or configured via `$env:EARSHOT_BIN` / virtual environment). If available, prefer a single spec (`earshot make --spec work/sfx_spec.json -o work/sfx`) so all one-shots and ambience beds share a balanced relative level, or `earshot make "description in English" -o work/sfx/<name>.wav` for single cues. If `earshot` is not installed on the current machine, log it honestly and fall back to layered procedural foley (NEVER raw sine chimes on cuts).
  - Read the returned line: require `clean`; if `earshot makes no X` appears, build it from recorded parts via `earshot build` instead of using a mismatched stand-in.
  - Align placement using the measured `peak_s` (for hits/whooshes: `start = cue_time - peak_s`) or `onset_s` / `events_s` (`--json` output).
  - For motion-design accents when appropriate, use `earshot kit` / `earshot sfx`. (For sourcing full licensed music/recordings, use sibling skill `real-sound`.)
- **Listening & QA (when `earshot[listen]` extra is installed)**:
  - Run `earshot measure work/mix.wav` (exact LUFS / dBTP / LRA / bands).
  - Optionally run `earshot timeline <film.mp4> --cues work/cues.json`, `earshot sheet <film.mp4> -o work/audio_sheet.png`, and `earshot critique <film.mp4>` to verify sync and spot masking/gaps before final delivery.
- Music (when enabled): `-6.0 dB` vs voice gated RMS; drops cleanly before major plot twists.
- Organic SFX (when enabled): multi-layered story-motivated foley (never synthetic chimes on every cut), peaks capped `≤ 0.70×` voice peak.
- Master loudness: 1 linear gain to `-14.0 LUFS` + `-1 dBFS` limiter (`aac -b:a 192k`).

## 4. Flashbacks, Memory & Emotional Continuity
- Select flashback transition by emotional role (never default to black-and-white automatically!):
  - Warm emotional memory / visual match-cut → `whiteFlash` (`±7f` pearlescent dissolve) + subtle warm `isFlashback: "warm"` halo.
  - Tragic/solemn timeline shift → `darkFade` (`±9f`) + crisp cool `isFlashback: "cool"` grade.
  - Active dialogue or sharp shock → clean hard cut or audio bridge.
- Connect Past and Present via visual callbacks & matching camera/hand geometry (`Present stroking silent Roki → Past stroking healthy Roki`), never inventing unsupported memories.

## Validation & Failure Conditions
- **PASS**: Start, middle, and end frames of EVERY visible speaker window verified visually; whispers articulate; narration stays 100% closed; final encoded MP4 audio stays locked in sync with zero drift.
- **FAIL**: Frozen mouth during audible speech, mouth moving during narration, leaked `[ekspresi]` subtitle tag, or music present in `SFX Only` mode.
