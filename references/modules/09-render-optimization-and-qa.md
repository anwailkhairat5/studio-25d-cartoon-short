# Module 12 & 13 — Rendering Optimization, Single-Frame Gate & Autonomous QA Repair Loop

- **Purpose**: Maximize visual quality within hardware/time limits via adaptive quality profiles and catch defects early using staged pre-render gates and a disciplined root-cause repair loop.
- **Activation**: Always active before, during, and after rendering.
- **Inputs**: Built scene, `config/studio.config.json`, `assets/scripts/render-film.mjs`.
- **Outputs**: Representative keyframe check, multi-frame motion/lip-sync QA sheets, verified final MP4, 30-tile MP4 contact sheet, honest QA status report (`PASS / FAIL / NEEDS REVIEW / NOT TESTED`).
- **Config Parameters**: `render.quality_profile` (`preview` | `balanced` | `final`), `render.fps` (`30`), `render.keyframe_gate`, `render.full_render_requires_validation`, `render.optimize_for_performance`, `qa.root_cause_repair`, `qa.final_output_inspection`, `qa.report_unverified_items`.
- **Dependencies**: `assets/starter/src/config/studioConfig.ts`, `assets/scripts/render-film.mjs`, `ffmpeg`.

## 1. Adaptive Quality Profiles (`QUALITY_PROFILES` in `studioConfig.ts`)
| Profile | Resolution Scale (`dpr`) | MSAA | Shadow Map | Smoke Slices | Reflection Res | JPEG Quality | Use Case |
|---|---|---|---|---|---|---|---|
| `preview` | `0.5` | `0` | `1024` | `6` | `256` | `0.82` | Rapid blocking, keyframe & timing checks |
| `balanced` | `1.0` | `4×` | `2048` | `10` | `512` | `0.94` | Standard RTX GPU full short-form production |
| `final` | `1.0` | `4×` | `2048` | `14` | `512` | `0.96` | Hero close-up showcase / heavy volumetric shots |

- Avoid re-rendering the entire film when only one shot changes: use `RESUME=1` or targeted frame ranges when iterating on a single shot!

## 2. Staged Validation Gates (Mandatory Before Full Render)
1. **Gate 1 — Single-Frame Keyframe Gate (`--keyframe=N`)**:
   - Capture the most representative hero/action/VFX frame first and inspect via `read_file`: composition, safe zone, character identity, contact shadows, reflection masking, bloom balance, smoke density/edges, and foreground/midground/background depth.
   - If Gate 1 fails, repair the responsible module BEFORE rendering multi-frame strips or full video!
2. **Gate 2 — Multi-Frame Motion, Contact, Smoke & Lip-Sync Validation**:
   - Still frames CANNOT validate motion, flicker, smoke evolution, or lip-sync!
   - Capture temporal strips across: bidirectional transitions (`idle ↔ talk`, `idle ↔ wave`, `idle ↔ pet`, `stride ↔ stop`), physical contacts, fast camera tracking + motion blur, smoke evolution/dissipation, flashback dissolves, AND start/mid/end of soft/whispered dialog lines + silent narration frames.
   - Inspect every strip via `read_file` before full render.
3. **Gate 3 — Final Encoded MP4 Verification**:
   - Check frame count (`N/N`), zero tiny/corrupt frames (`<3 KB`), zero unintended black frames, measured loudness (`-14.0 LUFS`), AND extract a **30-tile contact sheet directly from the final encoded MP4** to inspect visually via `read_file`!

## 3. Autonomous Repair Loop & Honest Status Ledger
Follow strictly for every defect found:
```text
DETECT → CLASSIFY → TRACE ROOT CAUSE → REPAIR → RE-RENDER → RE-TEST → REPORT
```
Log every issue with: `Timestamp/Frame | Observed Problem | Root Cause | Module/File | Fix Applied | Verification Method | Status`.

Allowed Statuses (NEVER mark `PASS` from code edits alone!):
- **`PASS`**: Verified directly on rendered frames / final MP4 output.
- **`FAIL`**: Tested and still incorrect (must repair before delivery).
- **`NEEDS REVIEW`**: Visually subjective choice requiring user sign-off.
- **`NOT TESTED`**: Could not be verified in current environment (report honestly!).
