# Module 11 & Flashback Continuity — Audio, Lip-Sync Intelligence & Memory Transitions

- **Purpose**: Guarantee frame-accurate audio/VO synchronization, active lip-sync across whispers and shouts alike, strict silence on off-screen narration, organic audio mixing, and emotionally coherent flashback transitions.
- **Activation**: Active for every voiced/narrated production.
- **Inputs**: User VO (`.mp3`/`.wav`), clean stripped script (`work/script.txt`), user Intake audio mode (`Full Mix` / `SFX Only` / `Backsound Only` / `VO Only`).
- **Outputs**: `work/phrases.json`, `public/story/*_audio_env.json`, `public/story/*_subtitles.json`, `work/subtitles.srt`, `work/subtitles.ass`, verified `work/mix.wav`.
- **Config Parameters**: `audio.mode`, `audio.lip_sync_validation`, `audio.adaptive_local_agc`, `audio.final_render_audio_check`, `audio.offscreen_narration_lip_sync` (`false`), `audio.target_lufs` (`-14.0`).
- **Dependencies**: `assets/scripts/build_lipsync_env.py`, `faster-whisper`, `ffmpeg`, `conversationalGestures.ts`.

## 1. Audio Alignment & Strict Narration vs Direct-Speech Rules
- Strip `[ekspresi]` tags from `work/vo_script_tagged.txt` → `work/script.txt` before `faster-whisper` alignment (`vad_filter=False`) so tags NEVER leak into subtitles.
- Never guess word timings or cut/stretch user VO. Align every shot cut and `speakingRanges: [[startFrame, endFrame]]` to actual measured waveform/word timestamps.
- **Off-Screen Narration (`offscreen_narration_lip_sync: false`)**: All on-screen characters keep mouths 100% closed during narration and narrator quote intros (*"Dia berkata..."*).
- **Visible Direct Speech**: Only the actual speaking character opens their mouth inside exact waveform-verified `speakingRanges`, paired with context-matched `talkStyle` gestures while listeners stay quiet and react with eye contact.

## 2. Adaptive Per-Phrase Local AGC Lip-Sync (`assets/scripts/build_lipsync_env.py`)
- Never use a single global RMS threshold — soft/whispered dialogue has 5–10× lower RMS than cries and will freeze mid-sentence!
- Run `build_lipsync_env.py` to normalize each phrase by its local 88th-percentile RMS + gamma `0.72` + 2-frame consonant hangover + language syllable visemes (`A/E/I/O/U/closed`).

## 3. Organic Sound Mix & Level Targets
- Strictly obey user Intake audio mode (if `SFX Only`, output ZERO backsound music!).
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
