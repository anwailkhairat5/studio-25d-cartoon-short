# Module 08 — Dynamic Camera Movement, Shotcraft & High-Energy Cinematography

- **Purpose**: Provide action-responsive, story-motivated camera choreography uniting Three.js 3D camera physics with our bundled `video-shotcraft` recipe library (`references/shotcraft-integration.md` + `references/video-shotcraft/`).
- **Activation**: Active for every shot plan and film scene implementation.
- **Inputs**: Director brief, action intensity, character blocking, `config/studio.config.json`, `references/shotcraft-integration.md`.
- **Outputs**: Per-shot deterministic camera poses, FOV curves, rack-focus targets, and conditional velocity-based motion blur via `assets/starter/src/utils/cameraChoreography.ts`.
- **Config Parameters**: `camera.movement_mode`, `camera.static_shots_allowed`, `camera.dynamic_action_camera`, `camera.speed_ramping_enabled`, `camera.motion_blur_enabled`, `camera.motion_blur_strength`, `camera.max_whole_frame_impacts_per_film` (`3`), `camera.safe_framing`, `camera.push_in_fov_change_percent` (`[3, 8]`).
- **Dependencies**: `references/shotcraft-integration.md`, `references/video-shotcraft/references/shots/`, `assets/starter/src/utils/cameraChoreography.ts`, `CinematicPostFX.tsx`.

## 1. Exact Camera Terminology & Supported Techniques (`cameraChoreography.ts`)
Never conflate distinct techniques:
- `locked` / `static`: Intentional zero-drift stillness for quiet grief or solemn reveals.
- `smooth`: Natural smoothstep dolly/pan/tilt with subtle breathing drift.
- `handheld`: Organic low-amplitude emotional drift (crying, pleading, raw intimacy).
- `rapidDolly`: Fast physical camera translation toward/away from subject (distinct from zoom!).
- `crashZoom`: Very rapid focal-length/FOV change (`fovStart → fovEnd` with sharp exponential punch — distinct from physical dolly!).
- `whipPan`: Fast rotational lateral sweep with directional speed-blur peak & brake-tail ease-out settle (`shot-transitions.md`).
- `fastTrack`: Linear-weighted responsive tracking matched to sprinting/chasing speed + deterministic screen-space velocity motion blur.
- `fpvFlythrough`: High-energy banked 3D camera path weaving through environment geometry with smooth look-ahead.
- `speedrampSpline`: Anti-jump-cut same-world 3D Bezier/Catmull-Rom spline (`midWaypoint` or `waypoints`) with automatic `slow_fast_slow` speedramp (slow depart → fast mid-glide → smooth cushion lock-on) and directional velocity motion blur.
- `droneSwoop`: Long-distance "Drone Pull-Back & Swoop" — pulls back & rises by `swoopHeight` to establishing aerial altitude, glides rapidly across the world, and swoops down smoothly onto the destination character/point with subtle aerial banking roll and velocity motion blur.
- `orbitArc`: Controlled 18°–42° 3D orbital sweep around subject (`tension-camera-moves.md`).
- `craneRise`: Detail hold → brisk asymmetric lift & pull-back (`opening/crane-rise-reveal.md`).
- `urgentShake`: Exponentially decaying impact/blackout jolt (capped at `≤ 3` whole-frame impacts per film per `R4`!).
- `speedRamp`: Configurable piecewise time-remap (`slow → fast → slow` or `fast → cushion`) applied to camera progress when `speed_ramping_enabled` is active.

## 2. Action-Responsive Rules & Continuous One-Shot Design
- **Anti-Jump-Cut Continuous Travel**: Within the same 3D world, use `speedrampSpline` or `droneSwoop` (for long distance / multi-zone moves) instead of jarring jump cuts; keep motivated OTS dialogue reverse-shots and cross-world flashback cuts when they serve story clarity.
- **Fast Action & Speedramps**: Match subject velocity (`fastTrack`, `whipPan`, `fpvFlythrough`, `speedrampSpline`, `droneSwoop`) with proportional directional motion blur (`forcedVelocity`) — zero out velocity automatically on arrival so landing frames stay razor-sharp.
- **Calm / Emotional Beats**: Keep `forcedVelocity = [0, 0]` (razor-sharp faces & eyes!) with restrained push-in (`3–8%` FOV or gentle dolly), `orbitArc`, or `locked` stillness.
- **Rack Focus**: Interpolate `focusTarget → focusTargetEnd` and drive `dof.target.copy(focusVec)` directly in `CinematicPostFX.tsx`.
- **Continuous One-Shot Paths**: Supported via waypoint splines or doorway/foreground occlusion wipes when spatially plausible; never force a oner when a clean cut improves emotional clarity.
- **9:16 Safe-Zone Framing**: Keep faces, eyes, gestures, and hero props inside `x: 10%–85%`, `y: 12%–74%` throughout camera travel.

## Validation & Fallback
- **PASS**: Camera speed matches action energy; zero geometry clipping; anti-repetition (`P4`) verified; safe zones respected across start/mid/end frames.
- **FAIL**: Slow camera dragging on fast action, excessive shake (`>3` impacts), FOV zoom misused as dolly, or faces cropped during motion.
- **Fallback**: If `motion_blur_enabled: false` or hardware profile is `preview`, cleanly set `forcedVelocity = [0, 0]` while keeping camera choreography curves intact.
