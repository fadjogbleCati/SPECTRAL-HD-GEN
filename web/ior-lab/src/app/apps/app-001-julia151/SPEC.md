# APP-001 · Julia-151 · 4D hyperspatial model — specification

| Item | Value |
|---|---|
| Framework | v2.0, Appendix A, Case 01 (Steps 1–3); figures F04, F29, F30, F31; experiment EXP-GEO-001 |
| Evidence | E3 overall. Geometry (rotations, projections, measures) E1; the reconstruction E3; physical origin E4 (not claimed) |
| Kernel | `@ior/hdgen-kernel` `julia151()` = `HdGen.Geometry.Julia151` (C#); golden vectors `contracts/golden/kernel-v1.json` |
| Route | `/apps/app-001-julia151` |

## Model
Port of `_julia151_points()` in `v2.0/build/figures.py`: one central ball (r = 0.05) and five spiral sequences of 30.
For each element the transform is p′ = R_XZ(γ) R_YZ(β) R_XW(α) diag(1, 1, λz, λw) p, then ℝ⁴ → ℝ³ (orthographic or perspective with distance d), then ℝ³ → ℝ² by the camera.

## Controls (all original controls of the working conversation)
- Step 1: viewing angle (0–90°), spatial depth (0–100 %), top / spatial / side views. Added: azimuth, perspective or orthographic camera.
- Step 3: render mode solid / wireframe / shadow; YZ, XZ and XW rotation (−180…180°); hyperspatial depth (0–100 %); 2D projection / 3D projection / 4D rotation presets. Added: XW animation, 4D perspective projection, colour by hidden w, ground grid, drop lines.
- Ground formation view (off / side by side / inset): what a 3D observer finds on the field, P_xy of the rotated 4D object drawn as a crop formation from above (one flattened disc per element, exact projection).
- UI kit: reset, fullscreen, export JSON (parameters + metrics), CSV (151 elements), PNG (view), URL (parameters in the hash).

## Results (real time)
Element count; Σπr²; shadow area on the ground with overlaps removed (raster 0.005); overlap %; Σ ⁴⁄₃πr³; Σ ½π²r⁴; share of ‖p‖² in w; RMS visible shift caused by XW; z and w ranges; max|RᵀR − I|; agreement with the C# kernel through IorLab.Api when online.

## Acceptance
- Presets "3D projection" and "4D rotation" at top view reproduce the solid and XW 50° panels of F31.
- With all rotations at 0 the top view is independent of both depths (P_xy(H) = C): unit tests in C# and TS.
- Works with networking disabled (Playwright offline test).
