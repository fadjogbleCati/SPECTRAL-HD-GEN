# APP-001 · Julia-151 · 4D hyperspatial model — specification

| Item | Value |
|---|---|
| Framework | v2.0, Appendix A, Case 01 (Steps 1–3); figures F04, F29, F30, F31; experiment EXP-GEO-001 |
| Evidence | E3 overall. Geometry (rotations, projections, measures, sections, shadows) E1; the reconstruction E3; physical origin E4 (not claimed) |
| Kernel | `@ior/hdgen-kernel` `julia151()` = `HdGen.Geometry.Julia151` (C#); golden vectors `contracts/golden/kernel-v1.json` |
| View geometry | `camera.ts` (observer camera, framing), `section.ts` (cross-section), `lamp.ts` (point-lamp shadow); TS only, unit-tested |
| Route | `/apps/app-001-julia151` |

## Model
Port of `_julia151_points()` in `v2.0/build/figures.py`: one central ball (r = 0.05) and five spiral sequences of 30.
For each element the transform is p′ = R_XZ(γ) R_YZ(β) R_XW(α) diag(1, 1, λz, λw) p, then ℝ⁴ → ℝ³ (orthographic or perspective with distance d), then ℝ³ → ℝ² by the camera.
Model coordinates have z up; three.js uses (x, z, −y).

## Controls (all original controls of the working conversation)
- Step 1: viewing angle (0–90°), spatial depth (0–100 %), top / spatial / side views. Added: azimuth, perspective or orthographic camera.
- Step 3: render mode solid / wireframe / shadow; YZ, XZ and XW rotation (−180…180°); hyperspatial depth (0–100 %); 2D projection / 3D projection / 4D rotation presets. Added: XW animation, 4D perspective projection, colour by hidden w, ground grid, drop lines.
- UI kit: reset, fullscreen (stage and both panes fill the screen), export JSON (parameters + metrics), CSV (151 elements), PNG (3D view), URL (parameters in the hash).

### Observer and navigation
- Mouse: drag to orbit, right-drag or Shift+drag to move across the field (target stays at constant height), wheel to zoom. No damping, so the saved position is the final one.
- The observer position (`panX`, `panY`) is kept in the URL; "Centre on the object" appears once the observer has moved.
- The 3D view reports its live camera (angles, target, distance, orthographic span) on every change, at most once per frame. The ground view and the top-left angle label follow it during a drag or zoom; the URL is written when the drag ends.

### Ground formation view (off / side by side / inset)
- What a 3D observer finds on the field: P_xy of the rotated 4D object, one flattened disc per element, overlaps merged, on a crop field with rows and tramlines.
- Rendered through the same camera as the 3D view (`camera.ts`: same position, lens, orthographic span, near-plane clipping): low viewing angles show the field foreshortened towards a horizon, 90° gives the aerial view. Crop rows are ground lines with a fixed on-screen width.

### Object and field
- **In the plane** (default, the original view): the field is z = 0 through the object; 2.8-wide grid; original camera framing; footprint only in Shadow mode.
- **Hovering above**: the object centre is at height h above the field (−3 ≤ h ≤ 4; field z = −h), so the object can hover, touch, pass through and go under the field. The field does not depend on the rotation, so it stays still during the XW animation. Wider field (12 units); both views aim between object and field and step back as |h| grows (`framing()`), keeping object and field in view. Additional controls in this mode:
  - **Footprint on the field below the object**: P_xy drawn on the field in the 3D view (hidden in Shadow mode, which always draws it). The footprint discards the height, so it is identical at every h.
  - **Cross-section where the object cuts the field** (`section.ts`): a ball whose centre is at distance d < r from the field cuts it in a disc of radius √(r² − d²); drawn in orange in both views (x-ray through the ball in 3D). Depends on h.
  - **Light for the shadow**: straight down (P_xy) or **point lamp** above the object centre at height L above the field (0.5–12). Each ball casts the exact section of its grazing cone (apex at the lamp, half-angle asin(r/|c − L|)) with the field, sampled at 48 points (`lamp.ts`). A point at height h is projected with scale L/(L − h) from the foot of the lamp, so the shadow grows as the object rises. Balls under the field, or level with or above the lamp, cast no bounded shadow. The lamp is drawn in the 3D view.
- Footprint and shadows are drawn as unions (stencil buffer in 3D, opaque shapes in a translucent group in SVG): overlaps darken once, as a real shadow.

## Results (real time)
Element count; Σπr²; shadow area on the ground with overlaps removed (raster 0.005); overlap %; cross-section with the field (number of discs and union area, raster 0.005, or "none"); point-lamp magnification at the object centre L/(L − h) and number of shadows (lamp on); Σ ⁴⁄₃πr³; Σ ½π²r⁴; share of ‖p‖² in w; RMS visible shift caused by XW; z and w ranges; max|RᵀR − I|; agreement with the C# kernel through IorLab.Api when online.

## Acceptance
- Presets "3D projection" and "4D rotation" at top view reproduce the solid and XW 50° panels of F31.
- With all rotations at 0 the top view is independent of both depths (P_xy(H) = C): unit tests in C# and TS.
- Observer camera (`camera.test.ts`): top view maps x right and y up; ground foreshortened by sin(viewing angle); collapses to the horizon at 0°; azimuth turns the observer; framing is symmetric for a field below or above the object; clipping keeps every vertex in front of the camera.
- Cross-section (`section.test.ts`): full radius through the centre; √(r² − d²) above and below; empty when the field misses the ball.
- Point lamp (`lamp.test.ts`): a ball straight under the lamp casts a circle of radius L·tan(asin(r/(L − h))); the shadow grows with h; a distant lamp tends to the footprint πr²; a ball to the side casts an ellipse stretched away from the lamp; none under the field or level with the lamp.
- In the plane is the default and unchanged; switching to Hovering above shows the height slider; at h = 0 the cross-section appears in both views; the point lamp gives a magnification in the results (Playwright offline test).
- Works with networking disabled (Playwright offline test).
