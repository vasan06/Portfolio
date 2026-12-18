# Handoff — Build 1

## Current state
- Repository: vasan06/Portfolio; branch build-1; base main.
- Scope: foundation plus approved Portion 01 identity roller only.
- Issues: #1 repository/handoff, #2 roller assets, #3 validation, #4 Portion 02 backlog.
- Do not merge or begin Portion 02 until owner review.

## Canonical assets
`portions/01-identity-roller/geometry/Portion_01_Roller.blend` — editable master (approved model; named independent pivots).
`portions/01-identity-roller/geometry/Portion_01_Roller.glb` — optimized web scene.
`portions/01-identity-roller/renders/Portion_01_Roller_Render.png` — Cycles visual benchmark.
`portions/01-identity-roller/world_module.json` — seam and pipeline geometry contract.
`portions/01-identity-roller/modeling/` — procedural source and optimized GLB export.
`web-preview/` — browser source; build an embedded offline preview rather than checking in duplicated embedded assets.

## Current validation evidence
Prior modelling pass: three independent reel pivots; approximately 0.125 lateral clearance; 156,758 triangles; 48 mathematical reel start/stop combinations tested. Build 1 CI [passed](https://github.com/vasan06/Portfolio/actions/runs/50335626332) on head `1343192a`: binary integrity, GLB hierarchy and clearances, detent logic, preview build and artifact embedding were verified. WebGL interaction on an actual browser and device FPS have not been visually verified; keep that review item open.

## Next owner-approved work
Portion 02 Algorithm Laboratory: model hopper/sorter, mechanically supported gates and trays from the approved reference. Start at the interface in world_module.json. Reuse shared materials and include Portion 01 in the new assembled preview. No disconnected island. Open only after acceptance of Build 1. Use build-2 and issue #4.
