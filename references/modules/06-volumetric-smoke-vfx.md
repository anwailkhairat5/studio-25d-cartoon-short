# Module 09 — Volumetric Smoke & Fluid Blending VFX Engine

- **Purpose**: Render smooth, continuous, depth-layered volumetric smoke that moves and dissipates like gas in 3D space — NEVER dots, cotton clumps, flat sprites, or flickering puff grids.
- **Activation**: **CONDITIONAL** — activate ONLY when a scene's narrative, weather, cooking/fire, impact, magic, or atmosphere explicitly calls for smoke (`smoke.enabled !== false`). NEVER scatter decorative smoke in clean interiors or sterile clinics.
- **Inputs**: `preset` (1 of 8 behavior presets), world `position`, `scale`, `opacity`, `color`, `rimColor`, `wind`, `deterministicTime`, `qualityProfile`.
- **Outputs**: Deterministic, temporally stable WebGL volumetric layered shader volume (`assets/starter/src/components/vfx/VolumetricSmoke3D.tsx`).
- **Config Parameters**: `smoke.enabled`, `smoke.simulation_mode`, `smoke.fluid_blending`, `smoke.particle_supplement`, `smoke.volumetric_quality` (`preview: 6 slices`, `balanced: 10 slices`, `final: 14 slices`), `smoke.dissipation`, `smoke.temporal_stability_check`.
- **Dependencies**: `VolumetricSmoke3D.tsx`, `studioConfig.ts`.

## 1. Engine Implementation & Honest Capability Disclosure
- **Actual WebGL Implementation**: `VolumetricSmoke3D.tsx` renders stacked depth-ordered volumetric shader slices driven by **3-octave domain-warped continuous 3D FBM curl-flow noise** (large-scale rolling expansion + medium curling turbulence + fine wispy breakup), smooth radial/vertical soft-mask dissipation, directional key-light absorption, and backlit rim scattering.
- **Honest Disclosure**: This is a real-time WebGL **procedural volumetric density-field shader**, NOT an offline Eulerian 3D Navier-Stokes fluid grid solver (e.g. Blender Mantaflow / Houdini Pyro). Do NOT claim offline fluid-sim caching when running in WebGL — state accurately that it uses continuous procedural volumetric slices with deterministic time!

## 2. Eight Physically Distinct Behavior Presets (`SmokePresetId`)
Each preset alters real advection, buoyancy, curl frequency, expansion curve, and density falloff (NEVER just a hex color swap):
| Preset | Motion & Turbulence Behavior | Density & Dissipation | Typical Use |
|---|---|---|---|
| `thin_atmospheric_haze` | Slow broad horizontal drift, ultra-low turbulence | Very translucent (`0.16–0.24`), wide soft falloff | Sunlit dusty rooms, distant city air |
| `rising_smoke` | Steady vertical buoyancy + gentle S-curve curl | Medium core narrowing & thinning upward | Chimney, candle, hot tea/soup steam, campfire |
| `rolling_ground_smoke` | Low horizontal advection hugging ground + slow roll | Dense near base (`y=0`), feathered top ceiling | Twilight cemetery, misty morning park |
| `explosion_smoke` | Rapid radial burst expansion (`t^0.55`) → rolling billow | Heavy turbulent core, bright backlit edge flash | Dramatic blast / vehicle accident cue |
| `impact_smoke` | Brisk outward ground ring puff decelerating swiftly | Short lifespan (`1.5–2.5s`), soft outer ring fade | Heavy landing, door slam dust, tire screech |
| `magical_smoke` | Helical upward swirl + subtle iridescent backlit rim | Silky ribbon wisps, glowing translucent edges | Fantasy reveal, dream portal transition |
| `underwater_plume` | Viscous slow buoyant billow + undulating current | Soft cloudy edges, cool blue-teal light scatter | Underwater ink/sand plume, hydrothermal vent |
| `dense_industrial_smoke` | Strong angled wind shear + thick rolling billows | High internal self-occlusion, dark shadowed core | Factory stacks, engine exhaust |

## 3. Temporal Stability Validation & Fallbacks
- **Check in Motion (Multiple Frames)**: Verify zero crawling noise flicker, zero visible individual dots/circles, zero hard rectangular plane edges, zero clipping through hero faces, and smooth gradual fade-out.
- **Fallback**: On `preview` quality profile, automatically drop slice count to `6` for fast iteration; disable completely (`enabled: false`) on scenes where smoke adds no story value.
