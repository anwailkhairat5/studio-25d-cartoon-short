# Add-on Module — Advanced Facial & Emotion Expression Engine
Version: 1.0
Integration mode: additive-only
Target rig: existing 2.5D stylized character rigs; adapters must be verified against actual rig controls

## Safety contract
- Preserve existing character silhouettes, facial design, eye geometry, signature style, and current rig APIs.
- Do not replace a working rig or introduce static expression images. Use procedural atomic controls, recipe configs, blending, and timeline overrides.
- Before runtime integration, inspect the actual rig files (`Character25D.tsx`, `CharacterGirl25D.tsx`, `CatCharacter25D.tsx`, `DogCharacter25D.tsx`, `CartoonEye2D.tsx`) and map only controls that exist. Some listed controls may need a compatible adapter or may not be anatomically meaningful for every character.
- A recipe is a target pose, not a guarantee that every rig supports all controls. Unsupported controls must be ignored with a diagnostic, not crash rendering.
- All values, weights, intensity, asymmetry, timing, and overrides are configurable. Keep the existing render path and defaults unchanged unless the module is explicitly enabled.

## Layer 1 — Atomic controls
Canonical controls use normalized values. Default range is 0–1; signed controls such as gaze and head tilt may use -1–1. Left/right controls remain independent. Values are semantic targets and must be mapped through rig-specific adapters.

### Brows
`browInnerUp_L/R`, `browInnerDown_L/R`, `browOuterUp_L/R`, `browSqueeze`

### Eyes and gaze
`eyeWide_L/R`, `eyeSquint_L/R`, `eyelidDroop_L/R`, `eyeBlink_L/R`, `pupilScale`, `gazeX`, `gazeY`

### Nose and cheeks
`noseSneer_L/R`, `cheekRaise_L/R`

### Mouth and jaw
`jawOpen`, `mouthCornerUp_L/R`, `mouthCornerDown_L/R`, `mouthStretch_L/R`, `mouthPucker`, `lipPress`, `lipTremble`, `teethClench`

### Head and upper body
`headPitch`, `headTilt`, `shoulderTension`, `shoulderBounceHz`, `microTremor`

Clamp controls to their supported range. Where a rig only has a single symmetrical control, average L/R values only as a documented fallback; never claim asymmetry is preserved when the rig cannot represent it.

## Layer 2 — Recipe library
Emotion recipes live in `config/emotions_library.json`, separate from scene scripts. Recipes contain atomic targets, head/shoulder posture, default attack/hold/release timing, blink policy, and optional notes. Values should be treated as art-directable starting points, not universal facial truth.

## Layer 3 — Intensity and blending
- Intensity is clamped to 0–1 and scales recipe offsets from the neutral baseline.
- Support two-recipe blending with explicit weights. Normalize weights when their sum exceeds 1; the remaining weight belongs to the neutral/base pose unless `normalizeWeights` is configured otherwise.
- Blend numeric controls linearly by default; for controls with opposing semantics (e.g. eyeWide and eyeSquint), apply a conflict resolver so the result does not drive both to extreme values simultaneously.
- Blend head posture and shoulder dynamics alongside facial controls.
- Provide deterministic timing and seeded micro-dynamics so parallel renders remain reproducible.
- Support per-control manual overrides at shot, character, and frame/timeline level.

## Layer 4 — Micro-beats and curves
Each expression supports attack, hold, and release durations in frames or seconds. Default interpolation is smoothstep/ease-in-out; optional `snap` curves are allowed for shock, recoil, and sudden realization. Emotional sequences can specify timestamped phases, e.g. shock → gaze drop → lip tremble. Phases must be explicit and must not invent story or dialogue.
- Fast shock/realization: configurable 3–5 frame attack.
- Slow disappointment/pride: configurable 12–20 frame attack.
- Tremor is enabled only when requested by recipe/intensity and must be capped to avoid visual noise.
- Shoulder oscillation uses a configurable frequency; default recipes can suggest 4–6 Hz for laughter/sobbing, but amplitude must remain restrained and configurable.

## Layer 5 — Non-destructive overlays
Evaluate in a stable order:
1. Base rig pose and authored timeline
2. Emotion recipe(s) and manual atomic overrides
3. Lip-sync / viseme overlay
4. Auto-blink and gaze saccades
5. Optional micro-tremor / secondary motion
6. Final rig limits and deterministic output

Lip-sync must not erase emotional mouth-corner, brow, eye, or asymmetry offsets. It may drive jaw opening and viseme-specific mouth shape, with configurable blending weights. When a recipe calls for an intense stare (e.g. `dendam_sinis`, `syok_membeku`), blink suppression/slowing is configurable, never hard-coded. Manual timeline values have the highest priority.

## Suggested API contract
Implement this as a pure helper or adapter compatible with the existing animation state system. The following is an interface example, not a claim that this API already exists:

```ts
type ExpressionOptions = {
  intensity?: number;                // 0..1
  blendWith?: { name: string; weight: number };
  duration?: number;                 // seconds
  attack?: number;                   // seconds
  hold?: number;                     // seconds
  release?: number;                  // seconds
  curve?: "smooth" | "easeIn" | "easeOut" | "snap";
  overrides?: Partial<AtomicFaceControls>;
  timeline?: Array<{
    at: number;                      // seconds from cue start
    expression?: string;
    intensity?: number;
    overrides?: Partial<AtomicFaceControls>;
  }>;
};

function setExpression(
  name: string,
  options: ExpressionOptions = {}
): ExpressionCue;
```

Expected behavior:
- Validate recipe name and option ranges.
- Return a cue object for timeline scheduling; avoid hidden global state.
- Resolve recipe + blend + manual overrides through one deterministic evaluator.
- If the current scene format uses a different representation, adapt this contract to that format instead of forcing this signature.
- Provide `evaluateExpressionAtTime(cue, seconds, basePose, overlays)` or an equivalent pure function for deterministic rendering.
- Provide `listExpressions()` and `getExpressionRecipe(name)` only if they fit existing helper conventions.
- Unit tests should cover intensity=0/1, blend normalization, manual override precedence, missing recipe, unsupported rig control, and lip-sync coexistence.

## Story/genre adaptation
- Comedy: broad readable reactions, asymmetry, anticipation, controlled squash/pose accents where compatible with existing style.
- Drama/sadness: slower attack, gaze drop, restrained mouth/eyebrow changes, breath and shoulder release.
- Horror/fear: gaze lock or dart, asymmetric tension, delayed response, controlled tremor; avoid generic constant shaking.
- Romance: soft eye contact, subtle cheek/mouth changes, pauses and reciprocal gaze.
- Fantasy/awe: eye widening, pupil scale only if supported, head lift, gaze tracking toward the reveal.
- Anger/betrayal: asymmetric smirk or lip press, brow tension, controlled jaw and gaze transitions.
These are directing suggestions, not forced genre presets. Story context and user direction always win.

## QA checklist
- [ ] Rig controls were inspected and mapped to actual available properties.
- [ ] At least 24 recipes load from JSON and validate.
- [ ] Left/right asymmetry works where the rig supports it.
- [ ] Intensity, blend, timing, and manual overrides work deterministically.
- [ ] Lip-sync coexists with emotion shapes without flattening the face.
- [ ] Blink and gaze auto-life respect overrides and intense-stare policies.
- [ ] Multi-stage emotional cues render in the correct timestamp order.
- [ ] Existing character appearance remains unchanged at neutral/default settings.

## Integration notes
Append this module to the current architecture and add one row to the activation table. Do not replace existing `lookAt`, `exp`, speaking ranges, eye controls, or rig logic until their implementation has been inspected. Add JSON loading and typed adapters only after verifying the project's module format and asset-loading conventions.
