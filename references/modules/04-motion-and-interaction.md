# Module 06 & 07 — Continuous Living Motion, Transition Graph & Physical Interaction

- **Purpose**: Eliminate stiff statue-like idling, snapped pose transitions, and floating hand/prop contacts via layered, hierarchical, bidirectional motion.
- **Activation**: Active for every animated character scene.
- **Inputs**: Shot cast beats (`pose`, `poseTimeline`, `talkStyle`, `speakingRanges`, `lookAtTarget`, `beingPetted`), `config/studio.config.json`.
- **Outputs**: Smooth, physically coherent deterministic per-frame joint transforms across parallel GPU workers.
- **Config Parameters**: `motion.continuous_motion`, `motion.micro_motion_enabled`, `motion.idle_frequency_hz` (`[0.25, 0.45]`), `motion.idle_rotation_degrees` (`[0.5, 1.5]`), `motion.idle_scale_variation_percent` (`[0.5, 2.0]`), `motion.secondary_motion_delay_frames` (`[2, 5]`), `motion.smooth_transitions`, `motion.default_blend_frames` (`18`).
- **Dependencies**: `assets/starter/src/utils/conversationalGestures.ts`, `CharacterGirl25D.tsx`, `Character25D.tsx`, `CatCharacter25D.tsx`.

## 1. Independent Motion Layers (Zero Layer Stomping)
Coordinate all supported rig layers independently:
1. **Root / Locomotion**: Grounded `stride` walk cycle with cubic ease-out deceleration (`1 - (1 - p)^2.1`), `kneeling`, `sittingSick`, `standing`.
2. **Torso & Weight Shift**: Subtle organic breathing + weight shift following gesture dominance (staggered per actor via `blinkOffset` hash — NEVER identical synchronized loops!).
3. **Shoulders → Elbows → Wrists**: Hierarchical phase lag (`shoulder` leads `0.0–0.78`, `elbow` follows `0.10–0.92`, `wrist` lags `0.25–1.0`) with anticipation before lift and follow-through deceleration.
4. **Conversational Upper-Body Layer (`conversationalGestures.ts`)**: Context-matched styles (`warm`, `explaining`, `pleading`, `questioning`, `quiet`, `pointing`) smoothly enveloped by `computeTalkBlend` (8f anticipation before speech, 12f settle after). Automatically damped/suppressed on arms during physical-contact poses (`petting`, `hugging`, `holdingLetter`) so contacts never break.
5. **Head, Gaze & Facial Expression**: True 3D `lookAtTarget` eye tracking + mid-shot `expressionTimeline` + independent lip-sync.
6. **Secondary Motion**: Skirt sway, hair micro-bounce, hoodie drawstrings, cat ear/tail response (`2–5` frames phase lag).
- Allow **intentional stillness** on solemn/quiet emotional beats (`talkStyle: "quiet"`, frozen `passedAway` pose) — stillness is an acting choice, not a bug.

## 2. Bidirectional Transition Graph (`poseTimeline`)
Never treat poses as hard-cut clips. Verify bidirectional paths with smoothstep blending (`16–22` frames):
- `relaxed ↔ waving` (anticipation lift → phase-lagged wave → decelerated lower)
- `relaxed ↔ talking` (`computeTalkBlend` 8f in / 12f out)
- `relaxed ↔ petting` (arm reaches onto target surface → organic glide → gentle withdraw; synced `petBlend` on cat head/ears)
- `stride ↔ relaxed` (ramp-out `walkAmp` + ease-out position curve so feet land grounded without sliding)
- `talking ↔ pointing` / `explaining`

## 3. Physical Contact & Engine Honesty
- **Prop Grips**: Rotate elbows & wrists inward (`wristY ±0.46`, `wristZ ±0.22`) so hands wrap stems/bowls/letters with zero air gap.
- **Petting Contact**: Target exact world crown height (`BED_SURFACE_Y + 0.34m`) with sweeping palm arc + recipient tactile response (`beingPetted` + `petBlend` while alive; zero motion when `passedAway`).
- **Engine Fallback Note**: Our procedural Three.js 2.5D rig uses stylized mitten hands (shoulder → elbow → wrist pivots, no 5-finger skeleton or physics cloth/fur solver). Contact fidelity is achieved via exact world-coordinate reach calibration + multi-frame visual contact strips.

## Validation & Failure Conditions
- **PASS**: Multi-frame strips across transition boundaries show smooth momentum, grounded feet, zero pose pops, zero cuff flicker.
- **FAIL**: Abrupt pose jump, floating hand gap, mesh pass-through, or talking gestures firing on silent listeners.
