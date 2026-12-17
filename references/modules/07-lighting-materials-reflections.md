# Module 10 — Organic Lighting, Materials, Contact Shadows, Reflections & Atmosphere

- **Purpose**: Deliver rich cinematic depth, authentic time-of-day lighting, believable PBR surface response, grounded contact shadows, and conditional planar reflections while strictly preserving the established 2.5D art style.
- **Activation**: Active for every 3D scene.
- **Inputs**: Time-of-day mood, set materials, `config/studio.config.json`.
- **Outputs**: Physical 3-point + IBL lighting rigs, micro-PBR cloth/fur textures, grounded contact shadows, conditional reflections (`ConditionalPlanarReflection.tsx`), restrained bloom & motivated atmosphere.
- **Config Parameters**: `lighting.preserve_original_style`, `lighting.organic_tinted_contrast`, `lighting.contact_shadows`, `lighting.contact_shadow_opacity` (`0.20–0.45`), `lighting.contact_shadow_blur`, `lighting.planar_reflections`, `lighting.planar_reflection_opacity` (`0.20–0.40`), `lighting.bloom_luminance_threshold` (`1.12`), `lighting.atmosphere`.
- **Dependencies**: `proceduralTextures.ts`, `CinematicPostFX.tsx`, `ConditionalPlanarReflection.tsx`, `AtmosphericParticles.tsx`, `SkyDome.tsx`.

## 1. Organic Tinted Contrast (Conditional Preservation Rule)
- **Preserve Approved 2.5D Ink Identity**: Our signature 2.5D characters intentionally use crisp dark-ink outlines (`#090a0d`) — do NOT globally wash them out!
- **Environmental Shadow & Material Tinting**: For 3D environment shadows, fog, night walls, and dark architectural surfaces, prefer rich context-tinted dark tones (deep twilight indigo `#171a2b`, warm espresso `#2a1e18`, cool slate `#1b2030`) rather than dead flat `#000000` voids so dark night scenes remain legible on mobile screens.

## 2. Materials & Micro-Surface Fidelity
- Use `getFineFabricWeaveMaps()` for hero clothing (cardigans, pleated skirts, hoodies, blazers, coats) and `getSoftFurMicroMaps()` for hero animals (`CatCharacter25D`, `DogCharacter25D`) — bump + roughness only so exact brand/character albedos stay untouched!
- Use neutral light plaster base (`createLightPlasterWallTextures()`) for walls lit by time-of-day rigs so lighting moods never crush walls to black.

## 3. Contact Shadows & Conditional Planar Reflections
- **Contact Shadows**: Ground every character, pet, and prop using `<ContactShadows opacity={0.20..0.45} blur={2.1} />` tuned to lighting mood so nothing floats.
- **Conditional Planar Reflections (`ConditionalPlanarReflection.tsx`)**:
  - Enable **ONLY** when the set genuinely features wet ground, rain puddles, polished marble/tile, or reflective glass (`enabled: true`).
  - **NEVER** enable reflections on dry wood, carpets, grass, dirt, or matte sidewalks!
  - Uses lightweight `@react-three/drei` `<MeshReflectorMaterial>` with configurable `opacity` (`0.20–0.40`), `blur` (`[300, 100]`), `roughness`, and subtle water-ripple `normalScale` — NEVER duplicates entire scene geometry!

## 4. Restrained Bloom & Motivated Atmosphere
- Lock `<Bloom luminanceThreshold={1.12} mipmapBlur />` and keep character skin `emissiveIntensity <= 0.22` so bright lamps softly halo while faces never glow like lightbulbs.
- Pass `storyTime` to `<SkyDome />` for drifting clouds; enable `<AtmosphericParticles />` (sunlit dust motes, diagonal window sunbeams, outdoor pollen) ONLY where lighting/weather motivates them.

## Validation & Fallback
- **PASS**: Distinct time-of-day readability, grounded feet, reflections visible ONLY on wet/polished surfaces, restrained bloom.
- **FAIL**: Floating feet, mirror reflections on dry carpet/grass, blown-out white skin glow, or unreadable crushed-black night frames.
- **Fallback**: On `preview` quality profile, lower reflection resolution to `256` or disable planar reflections if GPU budget is tight.
