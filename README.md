# Engineering World — Interactive 3D Portfolio

A continuous miniature engineering world for Keerthivasan R. Mechanical exhibits showcase software systems, practical projects, experience and skills. No conventional card portfolio.

## Build 2

The identity roller and algorithm sorter inhabit one editable Blender master. Both use the same sandstone ribbon, material palette and transparent blue conduit. The sorter uses a grounded glass hopper, classification manifold and three collection trays: DATA, LOGIC and SYSTEMS. Click the physical switch or a tray to send a sample along a real output tube.

| Portion | Exhibit | Status |
|---|---|---|
| 01 | Signal Origin / Identity roller | Implemented |
| 02 | Algorithm Laboratory | Implemented; visual review pending |
| 03 | Cloud and code | Planned |
| 04 | Robotic crane | Planned |
| 05 | Contributions and research | Planned |
| 06 | Dashboard | Planned |
| 07 | Mobile | Planned |

## Master and runtime

- `world-assembly/geometry/Engineering_World.blend` — one editable master with named collections.
- `world-assembly/geometry/Engineering_World.glb` — combined WebGL model.
- `world-assembly/renders/Engineering_World_Render.png` — Cycles benchmark.
- `world-assembly/world_module.json` — connection route, sorter paths and Portion 3 interface.
- `portions/` — procedural modelling sources; previous standalone assets remain in Git history.
- `web-preview/` — interactive runtime; `tests/` — validation.

The GitHub Actions **Validate portfolio world** workflow publishes the self-contained HTML artifact. Open in a WebGL2 browser without installing Blender. In cloud development, build it with:

```sh
npm --prefix web-preview install --no-audit --no-fund
python -m pip install -r web-preview/requirements.txt
npm --prefix web-preview run build
```

Drag to orbit; scroll or scrub along the data route; activate reels and the sorter. Toggle to the actual Cycles render. Manual mobile/desktop visual and FPS review is still required. The live renderer exposes rolling FPS, draw calls and triangle counts as `window.worldMetrics` for measurement.

## Rebuilding

To regenerate Portion 2 from scratch, use the Build 1 Blender baseline from Git history or rebuild it using the Portion 1 modelling source. Set `WORLD_SOURCE` to that file and `WORLD_OUT` to a working directory; run `blender -b --python portions/02-algorithm-lab/extend_world.py`. Export the open master with `WORLD_OUT` set using `blender -b --python world-assembly/modeling/export_world.py`. For future portions, extend the combined master directly, maintaining its named collections and shared seam.

Build branches start with `build-`. Issues and PR descriptions carry implementation notes, manual test results and release details; owner reviews and merges.
