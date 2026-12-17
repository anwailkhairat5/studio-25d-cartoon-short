# Module 01 & 02 — Project Audit, Orchestration & Director Brain

- **Purpose**: Audit existing project state before edits, selectively activate only relevant skill modules, and enforce story-first directing decisions before generating shots.
- **Activation**: Always active at project start and before every scene plan (`work/PLAN.md`).
- **Inputs**: User request, script/VO audio, existing workspace files, `config/studio.config.json`.
- **Outputs**: Concise project audit summary, activated module list, scene-by-scene director brief.
- **Config Parameters**: `story.mode`, `lighting.preserve_original_style`, `render.quality_profile`.
- **Dependencies**: None (root orchestrator).

## 1. Mandatory Pre-Edit Audit & Preservation Rules
Before editing any existing animation project:
1. Read existing story timeline, character rigs, sets, lighting, and scripts — trace real implementation instead of assuming capabilities from docs.
2. Preserve established art direction, approved hero designs (`mila`, `raka`, `roki`), and working pipeline features.
3. Never invent plot events, character relationships, dialogue, or backstory unsupported by the user's story or VO.
4. Activate ONLY the modules needed for the current project and scene (e.g., do NOT activate Module 03 Viral Shorts on a 5-minute narrative drama unless requested; do NOT activate Module 09 Smoke on a clean clinic scene).

## 2. Director Brain Checklist (Mandatory Per Scene)
Before picking any camera angle, movement, effect, or transition for a scene, answer:
1. **Comprehension**: What single fact or action must the audience understand?
2. **Emotion**: What should the audience feel (warmth, envy, tension, shock, grief, relief)?
3. **Mystery Discipline**: What information MUST remain hidden until the exact reveal beat?
4. **Visual Priority**: Which character, expression, hand gesture, or prop owns focus?
5. **Delta**: What visibly changes between the start and end of the shot?
6. **Energy Need**: Does this beat need stillness, slow push-in, intimacy, spectacle, or fast action?
7. **Visual Storytelling**: What can be shown visually (behavior, object, callback) without relying solely on spoken dialogue?

## Validation Rules & Failure Conditions
- **PASS**: Every shot in `work/PLAN.md` maps cleanly to a narrative/emotional motivation and respects mystery discipline.
- **FAIL**: Generic repetitive shots, premature twist spoilers, or decorative VFX/camera tricks lacking narrative purpose.
- **Fallback**: If a script lacks visual cues, stage grounded spatial blocking and emotional reaction beats without inventing new plot events.
