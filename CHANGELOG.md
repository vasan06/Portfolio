# Release notes

## Build 1 — 2026-12-18 (review candidate)

### Added
- Seven-portion world directory structure, shared material palette, assembly manifest, and handoff.
- Approved editable identity-roller Blender asset, GLB and Cycles benchmark render; SHA-256 and Git blob checksums.
- Procedural modeling and GLB export scripts, independent reel controls, grounded hinged readout and offline browser preview builder.
- Test cases for asset integrity, GLB structure, triangle budget, module seam, independent reel motion, 48 detent transitions and generated preview embedding.
- GitHub Actions workflow for verification and a downloadable self-contained HTML artifact.
- Contributor strategy, issue/PR templates, architecture, metadata proposal and review checklist.

### Validation
The imported binary geometry and render were checked against their original Git object hashes. Previous model validation established three independent reel pivots, approximately 0.125 lateral clearance and 156,758 triangles. Fresh CI [passed](https://github.com/vasan06/Portfolio/actions/runs/50335626332) on head `1343192a`, including the generated HTML artifact. Live browser interaction and device FPS remain for manual review.

### Scope
Portion 01 only. Portions 02–07 remain planned; no unapproved assets generated. No production deployment or tag/release published. Do not merge the review candidate until the owner approves.
