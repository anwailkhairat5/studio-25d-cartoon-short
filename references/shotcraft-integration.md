# Video-Shotcraft Integration Guide for Studio 2.5D Hybrid Animation

> **Upstream Source (Bundled Locally)**: `references/video-shotcraft/` from [Vincentwei1021/video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) (51 cinematography/transition/rhythm/opening/outro recipe cards + `aesthetic-rules.md` + `sequences/`).
> Use this bridge whenever planning shots in **Stage 4.2 (`PLAN.md`)** and reviewing visual rhythm in **Stage 4.4 / 4.6 QA**.

---

## 1. Contextual Shot Decision Matrix (From `video-shotcraft` → 3D/2.5D R3F Engine)

Never pick a camera move just because it looks flashy — select from the catalog below based on **narrative function, emotion, spatial relationship, tempo, and prior shot contrast**:

| Narrative Need / Emotion | `video-shotcraft` Recipe Card | 3D/2.5D Camera Implementation (`cameraStyle` / Framing) | Usage Cap (`P4` Anti-Repetition) |
|---|---|---|---|
| **Opening World Reveal (Detail → Full World)** | `opening/crane-rise-reveal.md` | `cameraStyle: "craneRise"` — brief hold on intimate opening detail (e.g. pets/prop), then asymmetric crane lift & pull-back (`bezier(0.2, 0, 0.25, 1)`) with soft cushion settle | Max **1×** per film (never pair with `drone-dive-landing`!) |
| **Global → Focal Entry (World → Subject)** | `camera/space-camera-moves.md` (`drone-dive-landing`) | High wide establishing → swift 82% drive + 18% soft cushion deceleration onto hero subject | Max **1×** per film (mutually exclusive with `craneRise`!) |
| **Emotional Awe / Shock Reveal ("Stop Time")** | `camera/tension-camera-moves.md` (`bullet-time-freeze-orbit`) | `cameraStyle: "orbitArc"` — controlled 18°–38° smooth orbital arc around subject in 3D space while emotion holds | Max **1–2×** per film (reserve for twist/climax!) |
| **Poignant Solitude / Final Closure** | `camera/tension-camera-moves.md` (`pull-back-isolation`) | Slow continuous dolly-out + gentle elevation + `R1` breathing hold (`≥ 1.5–2.6s` settle at end) | Closing act / grief beat |
| **Spatial Depth Survey (Sidewalk / Room / Crowd)** | `camera/depth-layer-moves.md` | Multiplane parallax tracking (distinct foreground props, crisp midground hero, softly blurred background) | Whenever establishing movement across space |
| **High-Urgency Sprint / Chase** | `transition/shot-transitions.md` (`whip-pan` speed blur) | `cameraStyle: "fastTrack"` — linear-weighted lateral follow + deterministic velocity-driven directional motion blur | Action/panic peaks ONLY (0 blur on calm/dialogue!) |
| **Sudden Shock / Blackout Impact** | `effects/impact-feedback.md` + `R4` | `cameraStyle: "urgentShake"` — exponential decay jolt (`exp(-dt * 0.22)`) on exact event frame | **R4 Cap: ≤ 3 whole-frame impacts per entire film!** |
| **Intimate Dialogue / Confessional** | `Q3` + `Q6` | Eye-level Medium Close-Up + reverse OTS / reaction shots; `handheld` ONLY for raw emotional crying/pleading, `smooth` for calm dialogue | Alternate speaker MCU ↔ listener reaction ↔ insert detail |
| **Sacred Quiet Grief / Stillness** | `Q3` + `R1` | `cameraStyle: "locked"` — zero drift, pure emotional breathing room | Quiet emotional valleys |
| **Overhead / High-Angle Vulnerability** | `camera/overhead-camera-moves.md` (`tilt-reveal`) | High-angle down toward small pet/subject or low-to-high tilt unveiling scale | Small subjects, vulnerability, or scale contrast |

---

## 2. Seamless Transition Grammar (`references/video-shotcraft/references/shots/transition/shot-transitions.md`)

**Rule: One seam = ONE intentional transition (never stack flash + whip-pan + dark fade on the same cut!).**

1. **`whiteFlash` (`flash-cut` / `white-flash-logo-simplify-cut.md`)**: Soft pearlescent warm-white exposure bell straddling the cut frame (`±7f`) — use when entering/exiting warm emotional memories or visual match-cuts (`Present Hand → Past Hand`). Never use as random decorative glint (`Q4`).
2. **`darkFade` (Solemn Dip)**: Controlled dark exposure dip (`±9f`) — use for heavy tonal shifts (e.g., entering/exiting tragic hospital blackout flashbacks).
3. **Visual Match-Cut & Spatial Callback**: Reuse identical camera geometry/hand placement across two timelines (`Present Dusk → Past Golden Afternoon`) so the edit carries emotional contrast without words.
4. **Hard Cut**: Use purposefully inside active dialogue (Speaker MCU ↔ Listener Reaction ↔ Hand/Object Insert) where optical dissolves would feel mushy.

---

## 3. Mandatory `video-shotcraft` Aesthetic Rules Audited Before Every Render (`references/video-shotcraft/references/aesthetic-rules.md`)

- **`R1` Breathing Hold**: Key emotional reveals, twist pauses, and closing frames MUST hold cleanly (`≥ 1s`) after motion lands — never cut away mid-settle!
- **`R2` Acceleration > Constant Speed**: Avoid robotic linear camera slides; use smoothstep / asymmetric ease-in-out / cushion curves.
- **`R3` Err on Calm & Readable**: Give opening arcs `≥ 3s` and never rush emotional expressions; viewers should never feel disoriented.
- **`R4` Whole-Frame Impact Cap (`≤ 3` per Film)**: Full-screen camera jolts, shock shakes, and blackout slams are precious — max 3 per film, well-spaced.
- **`Q3` Stability Default**: Keep camera smooth/steady by default; use gentle `handheld` strictly on motivated intimate/crying beats — zero accidental jitter.
- **`Q6` Readability Over Gimmick Angles**: Never let stylized angles crop faces, obscure eye contact, or make subtitles hard to read.
- **`Q11` Mobile Readability Floor**: On `1080×1920`, keep narrative subtitles `≥ 56px` (`58px` standard) and verify key details remain unmistakable when scaled down to 480px phone width.
- **`P4` Anti-Repetition Check**: Before finalizing `PLAN.md`, scan consecutive shots — if 3+ adjacent shots share the same framing + camera movement without an intentional motif/match-cut reason, replace one with an appropriate alternative (OTS, reaction, high/low angle, insert detail, crane, or orbit)!
