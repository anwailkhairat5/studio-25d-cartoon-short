# Module 12 & 13 — Rendering Optimization, Single-Frame Gate & Autonomous QA Repair Loop

- **Purpose**: Maximize visual quality within hardware/time limits via adaptive quality profiles and catch defects early using staged pre-render gates and a disciplined root-cause repair loop.
- **Activation**: Always active before, during, and after rendering.
- **Inputs**: Built scene, `config/studio.config.json`, `assets/scripts/render-film.mjs`.
- **Outputs**: Representative keyframe check, multi-frame motion/lip-sync QA sheets, verified final MP4, 30-tile MP4 contact sheet, honest QA status report (`PASS / FAIL / NEEDS REVIEW / NOT TESTED`).
- **Config Parameters**: `render.quality_profile` (`preview` | `balanced` | `final`), `render.fps` (`30`), `render.keyframe_gate`, `render.full_render_requires_validation`, `render.optimize_for_performance`, `qa.root_cause_repair`, `qa.final_output_inspection`, `qa.report_unverified_items`.
- **Dependencies**: `assets/starter/src/config/studioConfig.ts`, `assets/scripts/render-film.mjs`, `ffmpeg`.

## 1. Quality Toggle (`QUALITY_MODE`) & Adaptive Quality Profiles (`studioConfig.ts`)
- **`QUALITY_MODE = "draft"`**: Disables heavy post-processing (`DoF`, `Motion Blur`, `SSAO`, `MSAA=0`) and sets standard `1024×1024` shadows for smooth **60 fps Live Preview** in Vite / Remotion Studio (`?qualityMode=draft`), or optional fast **`540p 15fps`** draft video export.
- **`QUALITY_MODE = "production"`**: Full cinematic stack (`DoF`, `Motion Blur`, `SSAO`/`ContactShadows`, `2048×2048 PCFSoftShadowMap`, `4× MSAA`) for **Lookdev PNG stills** and **Final MP4 Render**.

| Profile | Resolution Scale (`dpr`) | MSAA | Shadow Map | Smoke Slices | Reflection Res | JPEG Quality | Use Case |
|---|---|---|---|---|---|---|---|
| `preview` | `0.5` | `0` | `1024` | `6` | `256` | `0.82` | Rapid blocking, keyframe & draft checks |
| `balanced` | `1.0` | `4×` | `2048` | `10` | `512` | `0.94` | Standard RTX GPU full short-form production |
| `final` | `1.0` | `4×` | `2048` | `14` | `512` | `0.96` | Hero close-up showcase / heavy volumetric shots |

- Avoid re-rendering the entire film when only one shot changes: use `RESUME=1` or targeted frame ranges when iterating on a single shot!

## 2. Interactive 3-Checkpoint Approval Flow (Mandatory Stop at Every Stage)
1. **Checkpoint 1 — Lookdev Stills (`QUALITY_MODE = "production"`)**:
   - Capture **3–4 PNG still frames** on key hero/lighting/VFX/dialogue scenes in `"production"` mode, inspect via `read_file` (fix framing/clipping/lighting first), then **STOP** and present their paths for user visual ACC.
2. **Checkpoint 2 — Live Preview & Motion Draft (`QUALITY_MODE = "draft"`)**:
   - After user ACC on Lookdev, start local dev server (**Remotion Studio** or **Vite** with `?qualityMode=draft`) for smooth 60 fps real-time timeline playback and share the `localhost` URL (or export a fast `540p 15fps` draft video). Verify multi-frame motion/transitions/lip-sync, then **STOP** and wait for user ACC on camera & character movement.
3. **Checkpoint 3 — Final Render & Encoded MP4 Verification (`QUALITY_MODE = "production"`)**:
   - **ONLY after user ACC on Checkpoint 2**, render full native MP4 in `"production"` mode, check frame count (`N/N`), zero tiny/corrupt/black frames, measured loudness (`-14.0 LUFS`), AND extract a **12–30 tile contact sheet directly from the final encoded MP4** to inspect visually via `read_file`!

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
