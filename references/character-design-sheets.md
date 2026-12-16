# Character Design Sheets & Silhouette Diversity Standard

> **Zero Clone Rule**: NEVER create a new character by duplicating an existing mesh and swapping only hair or shirt colors. Every distinct character MUST be recognizable in **pure black silhouette** through proportion, hairstyle geometry, outfit cut, and signature accessories.

---

## 1. Cast Design Sheet Registry (Current Production Library)

### Hero Cast (LOCKED — Preserve 100% Consistency Across All Shots)
| Character | Component / Variant | Proportions (`bodyScale`) | Hair & Head Silhouette | Costume & Material | Signature Accessories | Base Body Language |
|---|---|---|---|---|---|---|
| **Mila** | `CharacterGirl25D` (`mila`) | `[0.955, 0.955, 0.955]` | Full 360° long wavy dark hair + side curtains + top crown loft | Pastel pink fine-weave cardigan, cream placket & Peter Pan collar, 14-pleat navy skirt, white socks + pink high-top sneakers | Pink crown ribbon bow + collar ribbon bow tie | Gentle, expressive, tender posture |
| **Raka** | `Character25D` (`raka`) | `[1.0, 1.0, 1.0]` | Messy center-parted dark tapered locks | Oversized dark charcoal woven hoodie with kangaroo pocket & drawstrings, stick legs, chunky grey-sole boots | Hood back drape + swinging drawstrings | Relaxed, warm, grounded stance |
| **Roki** | `CatCharacter25D` (`roki` / `roki_young`) | `1.0` / `0.92` | Rounded feline head, soft peach inner ears, subtle forehead tabby marks, velvety micro-fur | Warm orange tabby fur, cream chest/muzzle/paws, dedicated sitting vs horizontal lying loaf bodies | Red collar + metallic golden bell | Loyal, calm, soft ear/tail responsiveness |

### Supporting Cast (Structurally Diversified Silhouettes — Zero Recolor Clones!)
| Character | Component / Variant | Proportions (`bodyScale`) | Distinct Hair Geometry | Distinct Costume Cut | Unique Silhouette Accessories |
|---|---|---|---|---|---|
| **Sahabat** | `CharacterGirl25D` (`sahabat`) | `[0.95, 1.005, 0.95]` (taller athletic) | **High Side Ponytail** with gold tie & cascading drop lock | Tailored V-neck emerald blazer + sharp lapels + gold-buckled waist belt | Golden satin headband + pearl earrings |
| **Flower Girl** | `CharacterGirl25D` (`flower_girl`) | `[0.915, 0.925, 0.915]` (petite youthful) | **Cute Low Twin Side Puffs** with cream ribbons | Lavender square-neck sundress + cream waist trim | Twin ribbon hair ties |
| **Ibu** | `CharacterGirl25D` (`ibu`) | `[1.01, 1.02, 1.0]` (taller warm elder) | **Low Pinned Chignon Bun** + gold pearl hairpin | Draped cream knit shawl over plum tunic + longer modest midi skirt (`0.44`) | Classic spectacles + pearl necklace |
| **Nurse** | `CharacterGirl25D` (`nurse`) | `[0.96, 0.985, 0.96]` (crisp clinical) | Neat pinned bun under nurse cap | Teal clinical scrub jacket + crisp collar + white clinical shoes | **Sculpted White Nurse Cap with Teal Medical Cross** |
| **Ayah** | `Character25D` (`ayah`) | `[1.06, 1.05, 1.04]` (broader, taller father) | **Mature Side-Part** with **silver temple streaks** | Structured brown tweed jacket + crisp white shirt + navy tie | Round glasses + warm mustache |
| **Flower Boy** | `Character25D` (`flower_boy`) | `[0.95, 0.96, 0.95]` (slim youthful) | **Fluffy Sculpted Curly Crown (`curlyAfro`)** | Warm tan knit sweater with cream chest stripe | **Sculpted Burgundy Knitted Neck Scarf with Draped Tail** |
| **Vet** | `Character25D` (`vet`) | `[0.97, 1.04, 0.97]` (tall lean clinician) | **Sleek Swept-Up Crown Crest (`slickBack`)** | White medical lab coat + collar & tie | **Sculpted 3D Stethoscope Draped Around Neck** + glasses |

---

## 2. Pre-Creation Diversity Audit Checklist (For Every New Character)

Before adding a new cast member to any story:
1. **Silhouette Test**: If filled solid black, can you tell this character apart from every existing character in the scene?
2. **Proportion Check**: Adjust `bodyScale` (height, shoulder breadth, petiteness) to match age & role.
3. **Hair Geometry Check**: Pick or sculpt a distinct hairstyle structure (`long`, `bob`, `bun`, `sidePonytail`, `twinPuffs`, `messy`, `sidePart`, `curlyAfro`, `slickBack`, braids, cap/hat) — never reuse the exact same hair mesh on two characters standing side-by-side!
4. **Costume & Prop Marker**: Add at least one unmistakable structural garment or accessory (scarf, stethoscope, nurse cap, shawl, blazer belt, glasses, backpack, apron) rather than swapping hex colors alone.
5. **Multi-Angle Sheet Verification**: Check Front, 3/4, and Side views so hair, collars, and accessories have zero clipping or Z-fighting before full render.
