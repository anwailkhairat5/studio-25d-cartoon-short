# Module 03 — Viral Storytelling & Retention Engine (Opt-In Short-Form Module)

- **Purpose**: Optimize short-form vertical videos (TikTok / Reels / YouTube Shorts) for curiosity, clarity, visual-first hooks, and high retention.
- **Activation**: **OPT-IN ONLY** — activate ONLY when `story.shorts_retention_enabled: true` OR user explicitly requests Shorts, viral storytelling, retention optimization, or social-media hook structure. **NEVER force this structure onto long-form or user-supplied full scripts unless requested.**
- **Inputs**: Topic/naskah/ideas request, target duration, optional real post-publication retention analytics.
- **Outputs**: Curiosity-gap filtered concept, 6-beat visual-first storyboard, timed SRT/ASS subtitles, optional retention diagnostics.
- **Config Parameters**: `story.shorts_retention_enabled`, `story.target_duration_seconds` (default `[35, 60]`), `story.hook_duration_seconds` (`1`), `story.loop_enabled`, `story.story_recipe`, `story.mute_test_enabled`, `story.retention_targets` (`stayed_to_watch_pct: 70`, `avg_percentage_viewed_pct: 100`).
- **Dependencies**: Module 01 (Director Brain), Module 11 (Audio timing for exact subtitles).

## 1. Topic & Curiosity-Gap Filter (Before Scripting)
Evaluate every short-form idea against three filters:
1. **Relatability**: Connects immediately to a recognizable experience, object, or human dilemma (avoid generic textbook trivia).
2. **Curiosity Trigger** (pick at least one organic mechanism, never cliché):
   - Ordinary event → unexpectedly huge consequence
   - Underestimated person/object → unexpectedly decisive
   - Clever loophole changes an impossible rule
   - One strange world rule whose consequences escalate
   - Familiar situation hiding an emotional explanation
3. **Title Gap**: Creates an honest unanswered question without clickbait or spoiling the payoff. If weak, explain why and propose a sharper angle before scripting.

## 2. Configurable Six-Beat Architecture (Default 35–60s)
- **Beat 1 — Instant Visual Hook (0–1s)**: Show the visual anomaly, consequence, or striking action immediately before relying on narration.
- **Beat 2 — Subject & Stakes**: Establish who/what matters and what is at risk with minimal exposition.
- **Beat 3 — Friction**: Introduce the constraint, contradiction, or obstacle.
- **Beat 4 — Escalation & Twist**: Raise stakes through concrete changes (zero filler/repetition).
- **Beat 5 — Delayed Payoff**: Deliver the emotional reveal or resolution at peak curiosity.
- **Beat 6 — Seamless Loop Bridge (Optional)**: When `loop_enabled: true`, craft the final frame/sentence/sound to connect smoothly back to frame 0.
- Cut any sentence or shot that fails to advance story, clarify context, or deepen emotion; never tack on a preachy moral lecture after the story already landed.

## 3. Selectable Story Recipes (`story.story_recipe`)
| Preset | Narrative Logic | Escalation Method | Reveal & Ending |
|---|---|---|---|
| `one_strange_rule` | World obeys 1 unusual rule | Rule pushes protagonist into corner | Unexpected hidden sacrifice/application of rule |
| `hidden_why` | Strange habit or refusal observed | Frustration builds across beats | Flashback/clue reframes entire behavior |
| `ordinary_to_huge` | Tiny mundane trigger | Domino chain of escalating consequences | Visual zoom-out showing full scale |
| `what_if` | Counterfactual premise | Concrete personal test cases | Surprising ironic/emotional payoff |
| `time_contrast` | Parallel Past vs Present | Alternating callbacks deepen gap | Match-cut merges timelines into quiet closure |

## 4. Visual-First Mute Test & Retention Analytics Diagnostics
- **Mute Test**: Verify a viewer can follow core visual progression with audio muted (except where a spoken line itself is the mystery). Subtitles MUST follow real aligned VO timing, never guessed timestamps.
- **Post-Publication Analytics (ONLY when user supplies real data — NEVER fabricate numbers!)**:
  - `stayed_to_watch < target` (default 70%) → inspect 0–1s visual hook, opening line, and immediate clarity.
  - `avg_percentage_viewed < target` (default 100%) → inspect mid-video pacing, excess duration, payoff timing, and loop bridge.
  - Graph drop-offs → tie exact drop timestamp to the specific shot/sentence/transition.
  - Without real data, label any retention advice clearly as an **unverified hypothesis**.

## Validation & Fallback
- **FAIL**: Weak/slow opening hook (>2s exposition), premature reveal, filler lines, or fabricated analytics.
- **Fallback**: If user provides a complete narrative script longer than 60s, preserve full duration and narrative fidelity instead of compressing into 60s.
