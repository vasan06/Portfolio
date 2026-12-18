# Interactive world preview

This is the code-based runtime for the approved first module. The renderer loads the exact optimized GLB, and the Cycles comparison image is produced from the actual render. The offline HTML embeds both; no external resources or local installations are necessary for the person opening the downloadable artifact in a WebGL2 browser.

## Build (CI or cloud development)
```sh
cd web-preview
npm install --no-audit --no-fund
python -m pip install -r requirements.txt
npm run build
```

Output: `dist/Portion_01_Roller_Preview.html`. The generated bundle and embedded HTML are ignored to prevent duplicating binary assets in Git. The CI workflow produces a downloadable artifact.

## Interaction
Drag to orbit; scroll/scrub to follow the data route. Select a grounded physical control or reel to spin it; use SPIN for all three. The readout unfolds from its supported hinge. Toggle between the real-time scene and Cycles render. Reset restores the neutral position.

## Integration direction
This first module runs alone because later portions are not yet built. Subsequent builds must load the complete ordered set of approved modules using the shared world-assembly manifest. Preserve the existing scene and interface rather than replacing it with disconnected concept previews.

A visual browser interaction and device FPS review is still required. No performance guarantee has been established.
