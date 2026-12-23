# Add-on Module — Animation Realism & Physicality
Version: 1.0
Integration mode: additive-only
Target pipeline: existing Three.js / React Three Fiber 2.5D hybrid pipeline
Source of truth: `config/studio.config.json`, mirrored by `assets/starter/src/config/studioConfig.ts`

## Safety contract: preserve existing behavior
- This module is additive. Do not replace, rename, or rewrite existing rigs, motion utilities, camera choreography, lighting systems, audio pipeline, quality profiles, or render scripts.
- Do not change the signature 2.5D rigged doodle-in-cinematic-3D-PBR art style.
- Before implementing any runtime behavior, inspect the existing source and extend the smallest compatible seam. If a feature cannot be supported by the current rig/runtime, document it as unsupported or provide a disabled-by-default adapter; never pretend it is implemented.
- All controls in this module are configurable. Defaults below are conservative and intended for fast/balanced rendering.
- Existing explicit scene/user choices take priority over this module. A module must not silently add aggressive shake, DOF, smoke, reflections, or other effects.

## Activation
Add a `realismPhysicality` config group. Each sub-feature can be disabled per scene. Missing keys must resolve to safe defaults without breaking old scene files.

```json
{
  "realismPhysicality": {
    "enabled": true,
    "locomotion": { "enabled": true, "footLock": true, "strideSync": true, "turnAnticipationFrames": 4, "bankDegrees": 4 },
    "facialMicroLife": { "enabled": true, "blinkMinSeconds": 2.5, "blinkMaxSeconds": 5.0, "blinkClosedFrames": 3, "eyeSaccades": true },
    "propContact": { "enabled": true, "requireVisualContactForSfx": true, "contactToleranceFrames": 1 },
    "cameraLens": { "enabled": true, "dofEnabled": true, "dofFocusRange": 0.16, "microHandheld": false, "handheldAmplitude": 0.0015, "handheldFrequencyHz": 0.25 },
    "lightingMaterials": { "enabled": true, "contactShadow": true, "ambientOcclusion": true, "motivatedKeyRim": true, "temperatureContrast": true },
    "livedInDetails": { "enabled": true, "asymmetryEnabled": true, "rotationJitterDegreesMin": 2, "rotationJitterDegreesMax": 8, "environmentLife": true },
    "foleyEvents": { "enabled": true, "exportEventLedger": true, "maxTimingOffsetFrames": 1 }
  }
}
```

## 1. Grounded Motion & Natural Pathfinding
- Prefer authored keyframes, motion-capture-derived curves, or existing animation clips for primary actions. Procedural curves may support transitions and secondary motion, but must not replace expressive authored motion with rigid sine-wave motion.
- Synchronize root translation to stride phase and step length. If no foot-contact data exists, use a conservative gait estimate and mark it as approximate; do not claim true foot locking.
- At foot plant, hold the planted foot in world space while the root moves, then release it at toe-off. Blend into/out of foot lock over configurable frames to avoid snapping.
- For turns around obstacles, order anticipation as gaze/head → shoulders → torso/root. Default anticipation is 4 frames, clamped to configurable 3–6 frames when supported. Use configurable subtle banking (default 4°, allowed 3–6°).
- Use existing collision/obstacle systems where available. Add lightweight bounds only to objects that participate in navigation or contact; do not add colliders indiscriminately to decorative scenery.
- On rig mismatch, disable only the incompatible sub-feature and log a clear note.

## 2. Facial Micro-Life
- On close-up and medium shots, enable micro-life only when the character rig exposes compatible controls.
- Blink interval is configurable (default randomized range 2.5–5 seconds); closed duration defaults to 3 frames at 30 fps. Use deterministic seeded timing based on scene/character identity so parallel renders remain identical.
- Eye saccades should be small, purposeful, and target-aware: conversation partner, prop, point of interest, then return to the intended gaze. Do not add random wandering during intense focus, shock, or deliberate stare.
- Brows, cheeks, and mouth micro-movements should be driven by the active emotion and speaking state. Avoid uncontrolled procedural facial motion.
- Respect user-authored keyframes and expression overrides. Micro-life is an additive layer and must be able to be disabled per character/shot.

## 3. Physical Prop Interaction & SFX Contact Gate
- Important prop events (pick up, hand over, open drawer/door, petting, put down) need a visible contact target: hand-to-prop constraint/IK if available, or a clearly authored contact pose.
- Each event has a visual contact frame and optional release frame. The corresponding foley cue must align to the contact frame, with configurable tolerance (default ±1 frame).
- If visual contact is absent or failed QA, do not play a contact-specific SFX. Either omit it or flag it for repair; ambience and intentional off-screen sounds are separate event types.
- For handovers, define giver/receiver contact and ownership transfer explicitly to prevent hovering props and double ownership.
- Petting must show actual hand/finger contact with the target surface when the shot framing permits it.

## 4. Real-Lens Camera Language
- For narrative dialogue, prefer eye-level, over-the-shoulder, profile, or motivated low/high angles. Top-down views remain allowed when story-motivated (maps, surveillance, geography, stylized transitions).
- DOF is optional and subtle. Keep focus target explicit; avoid excessive blur that hides staging or breaks the established illustrative style.
- Micro-handheld drift is disabled by default. When enabled, use low amplitude and low frequency; never add it to every shot automatically. Use locked camera for deliberate stillness, tripod-like compositions, animation with readability needs, or user requests.
- Respect the existing imperative DOF implementation rule: do not pass a changing `worldFocusDistance` as a dynamic JSX prop to `<DepthOfField>`. Update the existing effect imperatively in `useFrame` if supported by the installed version.
- Camera motion and lens effects are configurable per shot, and must not conflict with existing camera choreography recipes.

## 5. Motivated Lighting & Material Roughness
- Preserve current material palette and art direction. Separate roughness by material class rather than applying one uniform glossy response.
- Suggested starting ranges (not mandatory physical truth): cloth/walls roughness 0.72–0.95; skin/painted stylized surfaces 0.48–0.72; ceramic/glass/metal may use lower roughness only when appropriate to the asset and art style. Glass and metal require material-specific handling; do not blindly share one roughness value.
- Prefer motivated light sources (window, practical lamp, monitor, street light) that explain key/rim/fill direction. A cool exterior source against a warm interior practical is optional, not mandatory.
- Strengthen contact shadows/AO only enough to anchor feet and furniture. Avoid black halos, dirty outlines, or over-darkening the signature clean face materials.
- Planar reflections remain conditional and must stay disabled on dry matte surfaces, following the existing engine gotcha.
- Do not force ray tracing or expensive render paths. Use existing quality profiles and scale AO/reflection resolution by quality tier.

## 6. Lived-In Details & Event-Synced Foley
- Use controlled, seeded variation for background prop rotation (default 2–8°) and spacing. Do not randomize hero props, continuity-critical props, or objects with authored composition.
- Add at least one context-motivated environmental life detail where appropriate: steam from a hot drink, dust in a light beam, subtle water reflection, distant foliage motion, or ambient practical-light variation. Do not add all of these to every scene.
- Build a deterministic event ledger for footsteps, prop contact, doors/drawers, fabric movement, and ambience. Each entry should include event id, event type, scene, frame, timestamp, source/target, expected visual contact, audio asset/cue, and QA status.
- Timestamp rule: `timestampSeconds = frame / fps`; do not infer timing from prose after the final timeline has been authored.
- Event-ledger entries are proposals until matched against the final rendered action and mix. Keep a clear `planned`, `verified`, or `failed` status.

## Suggested event ledger
```json
[
  {
    "id": "prop_pickup_01",
    "type": "prop_contact",
    "sceneId": "scene_01",
    "frame": 148,
    "timestampSeconds": 4.933,
    "source": "character_right_hand",
    "target": "tea_cup",
    "visualContactRequired": true,
    "audioCue": "cup_lift_soft",
    "status": "planned"
  }
]
```

## QA checklist
- [ ] Root movement and stride phase are aligned; no visible foot sliding during planted phases.
- [ ] Turns show anticipation in gaze/head before shoulders and torso.
- [ ] Close/medium shots have intentional gaze and non-mechanical blinking where rig support exists.
- [ ] Every contact SFX has visible contact at the same frame within tolerance.
- [ ] DOF and handheld remain subtle, configurable, and motivated.
- [ ] Material roughness is differentiated by material category and style.
- [ ] Feet/furniture have contact grounding without black halos.
- [ ] Environmental details support context and do not clutter composition.
- [ ] Event ledger is checked against the final render and audio; no planned item is mislabeled verified.

## Integration notes
Append this module to the existing architecture; do not rewrite existing module rows. Add one row to the activation table for this file. Add the config group to the shared config only after inspecting its actual schema and mirror conventions. Runtime integration must be implemented against actual starter files and type-checked; this document alone is not runtime implementation.
