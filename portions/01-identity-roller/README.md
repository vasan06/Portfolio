# Portion 01 — Signal Origin / Identity Roller

Approved first physical module of the complete world. Three independent ceramic reels represent About, Education and Experience. Brass axle supports, mounting feet, selector buttons and readout hinge are grounded. The exit to Portion 02 is defined by `world_module.json`.

## Canonical files
- `geometry/Portion_01_Roller.blend` — editable master; packed fonts, source materials, named pivots and example animation.
- `geometry/Portion_01_Roller.glb` — optimized real-time scene (156,758 triangles).
- `renders/Portion_01_Roller_Render.png` — inspected offline Cycles visual benchmark.
- `modeling/` — source modelling and GLB export scripts.
- `world_module.json` — precise coordinate interface and reel face data.
- `asset-checksums.json` — SHA-256 and original Git blob hashes of the approved binary assets.

## Preview
The [web preview source](../../web-preview/README.md) builds a standalone browser HTML artifact containing the GLB and rendered comparison view. Click an individual reel or use its selector; SPIN rotates all reels. The hinged readout displays personal details. Scroll/scrub the continuous pipeline and drag to orbit.

## Next module
Ribbon seam x=4.8. Top z=0.52, bottom z=0.02; back y=1.04, front y=-0.83. Pipe center (4.8,-0.48,0.69), radius 0.092. Join the original outline before final bevel and extend the existing pipe, not a new isolated base.

Previous mathematical/geometry validation is documented in the handoff. Real browser interaction, FPS and multi-portion integration remain unverified.
