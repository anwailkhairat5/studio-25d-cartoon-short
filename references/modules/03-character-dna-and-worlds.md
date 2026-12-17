# Module 04 & 05 — Character DNA Consistency & World Builder Intelligence

- **Purpose**: Maintain 100% consistent hero character identities, prevent recolored supporting-cast clones, scale visual detail by camera distance, and build coherent multi-location 3D worlds.
- **Activation**: Active for every story project.
- **Inputs**: Cast list, approved Character Bible (`references/character-design-sheets.md`), story location beats.
- **Outputs**: Consistent rigged cast (`assets/starter/src/components/Character*.tsx`), structurally diverse supporting cast, connected 3D sets with spatial continuity.
- **Config Parameters**: `lighting.preserve_original_style`, `render.optimize_for_performance`.
- **Dependencies**: `references/character-design-sheets.md`, `assets/starter/src/components/`.

## 1. Character Bible & Distance-Scaled Detail (Module 04)
- **Hero Lock**: Reuse exact bundled rigs (`Character25D.tsx`, `CharacterGirl25D.tsx`, `CatCharacter25D.tsx`, `DogCharacter25D.tsx`, `CartoonEye2D.tsx`) from `assets/starter/`. NEVER rewrite approved heroes (`mila`, `raka`, `roki`) from text descriptions or alter their proportions/outfits across shots.
- **Zero Recolor Clones**: Consult `references/character-design-sheets.md`. Every new/secondary character MUST differ in silhouette (`bodyScale`, hairstyle geometry, costume cut, structural accessories like scarves, stethoscopes, nurse caps, shawls, glasses).
- **Camera-Distance LOD**:
  - **Hero Close-Up**: Prioritize circular eye catchlights, micro-weave cloth (`getFineFabricWeaveMaps()`), velvety fur (`getSoftFurMicroMaps()`), clean seams, and zero Z-fighting.
  - **Medium Shot**: Preserve silhouette clarity, readable facial emotion, and grounded footwear contact.
  - **Background Crowd (`CityNPCs`)**: Use lightweight silhouettes & varied simple props without hero-level mesh cost.
- **Model Defect Diagnostics**: When diagnosing eye/limb/clipping bugs, inspect geometry, offsets, parenting, and lighting from Front, 3/4, and Side views before altering design.

## 2. World Builder & Environment Intelligence (Module 05)
- **Story-Driven Multi-Location Worlds**: Never trap a multi-act story inside one room with tinted lights. Choose locations motivated by story beats (city streets, sunlit parks, home porches, bedrooms, living rooms, clinics, NICU/hospitals, shops, cemeteries, or new custom sculpted sets).
- **Every 3D Set Must Define**:
  1. Spatial layout, navigable paths, and exact surface contact heights (e.g., `BED_SURFACE_Y`, `EXAM_TABLE_Y`, floor `y = 0`).
  2. Foreground, midground, and background depth layers for camera parallax.
  3. Motivated practical & directional light sources matching time-of-day.
  4. Relevant subtle environmental motion (swaying foliage, drifting clouds in `SkyDome`, fountain jets, sunlit motes) — never random motion everywhere.
  5. Clear camera routes without geometry collisions or unintended wall clipping.
- **Anti-Repetition & Spatial Continuity**: When revisiting a location for narrative continuity, vary blocking, angle, scale, or lighting mood intentionally. Maintain consistent left-right spatial geography across cuts.

## Validation & Fallback
- **PASS**: Silhouette test distinguishes every cast member; feet/paws rest cleanly on surfaces; zero primitive placeholder hero props.
- **FAIL**: Recolored clone cast, floating props/feet, or single-room repetition across multi-location story beats.
- **Fallback**: For distant skyline or dense crowd backgrounds, use instanced/low-poly stylized backdrops behind soft DOF bokeh.
