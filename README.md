# Engineering World — Interactive 3D Portfolio

A miniature software-engineering world for Keerthivasan R. Seven grounded mechanical exhibits form **one continuous sandstone ribbon**, connected by a transparent blue data pipeline. Real projects, experience, education and engineering skills are revealed through the physical mechanisms, not conventional UI cards.

## Build 1
The approved identity roller is the first module. The remaining six portions are reserved but intentionally not modelled.
- Editable Blender geometry, optimized GLB, procedural modelling source and Cycles render.
- Independent reel pivots, physical controls, anchored readout and a published assembly-interface contract.
- A reusable real-time Three.js preview and automated build/test gates.

## World order
| Portion | Exhibit | Status |
|---|---|---|
| 01 | Signal Origin / Identity roller | Approved design; integration validation pending |
| 02 | Algorithm laboratory | Planned |
| 03 | Cloud and code | Planned |
| 04 | Robotic crane | Planned |
| 05 | Contributions and research | Planned |
| 06 | Dashboard | Planned |
| 07 | Mobile | Planned |

## Repository map
- `portions/`: one module per numbered exhibit
- `shared-materials/`: common palette and material contract
- `world-assembly/`: shared coordinates, interfaces and ordered module manifest
- `web-preview/`: reproducible browser preview source
- `tests/`: geometry, integrity, reel and build verification
- `docs/`: architecture, workflow and handoff

See [Handoff](docs/HANDOFF.md), [Architecture](docs/ARCHITECTURE.md), [Contributing](CONTRIBUTING.md), and [Release notes](CHANGELOG.md).

## Preview
Use the GitHub Actions **Validate portfolio world** workflow artifact for the self-contained HTML preview. Open it in a WebGL2-capable browser (no local installation needed for viewing). In a development environment, run the build instructions in [web-preview/README.md](web-preview/README.md).

The Cycles render is the visual benchmark; live WebGL fidelity and device FPS still require review.
