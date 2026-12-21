# Engineering World — Interactive 3D Portfolio

## Foundation 1 — React portfolio

The current app is in [app](app/). Use Node.js 22.12+ or 24.

```sh
cd app
npm ci
npm run dev
```

Run `npm test`, then `npm run build && node scripts/verify-dist.mjs`. Serve `app/dist/` from a static HTTP host. The relative asset paths also support subdirectories. No server API, secrets or runtime CDN dependencies are required. The build verifies the original compressed Blender chunks and simplifies the mesh offline. Keep the generated gzip file binary when hosting.

### Explore

- Start the tour, choose a station, swipe vertically or use arrow keys. Drag to orbit. Home returns to the overview.
- Use the terminal icon or Ctrl/Command + K and enter `projects`, `skills`, `lab`, `research`, `whoami` or `contact`.
- Profile opens the accessible portfolio independently of WebGL. Select a project to visit its display.
- Toggle dusk, sound effects and narration independently. Speech depends on browser voice support. The world uses WebGL2 and DecompressionStream.

### Performance checks

On a hardware-accelerated phone and desktop, open the production build and let shaders warm up. Sample `window.worldMetrics` over a minute while orbiting, navigating the project gallery and running the sorter. Check FPS alongside render calls and triangles, then repeat in portrait and landscape. Adaptive resolution targets smooth playback. The 50–60 FPS goal needs hardware measurements. The Cloud software rasterizer is suitable for layout and interaction checks only.

The historical previews below remain reproducible separately.

A continuous miniature engineering world for Keerthivasan R. Mechanical exhibits showcase the portfolio rather than conventional floating navigation.

## Build 6 — approved interactive visual revision (0.6.0)

The active preview is the visual revision with the central sorter, connected physical routes, realistic material treatment, mechanical exhibits, project displays, and the camera tour. The previous Build 5 assets and source remain in their original directories as a validated baseline; the Build 6 additions are isolated under `world-assembly/revision/` and `web-preview/revision/`.

**Run the approved experience locally without installing Blender or downloading browser dependencies:**

```sh
python web-preview/revision/package_preview.py
```

Open `web-preview/dist/Engineering_World_Preview.html` in a WebGL2-capable browser. The imported source reproduced the approved 18,844,395-byte HTML exactly before the privacy review. The public build changes only the phone-reveal control to a contact-detail request via the email form; it has its own verified SHA-256 and stays below 30 MB. No direct telephone number is embedded in the public HTML. The CI workflow also publishes it as the `engineering-world-preview` artifact.

To restore the original editable Blender file and both GLB forms:

```sh
python web-preview/revision/package_preview.py --extract /path/to/output
```

The two chunks of each binary are byte-exact portions, not lower-quality replacements. Reconstruction validates the complete SHA-256 and size. The four original proof renders are preserved under `world-assembly/revision/renders/`; these document the production proof stage and are not claimed to be screenshots of the final WebGL revision.

| Build 6 component | Location |
|---|---|
| Blender and compressed GLB parts | `world-assembly/revision/geometry/` |
| Route layout and base manifest | `world-assembly/revision/` |
| Offline template, runtime and renderer prefix | `web-preview/revision/` |
| Source and test integrity | `world-assembly/revision/asset-checksums.json`, `tests/test_revision_assets.py` |
| Six-route, camera and mechanical simulation | `tests/verify_revision_runtime.cjs` |

**Validation**

```sh
python -m unittest discover -s tests -p 'test_*.py' -v
npm --prefix web-preview install --no-audit --no-fund
npm --prefix web-preview run test:revision
```

The simulation uses a mocked renderer with real model parsing and fixed-step mechanism updates; it does not establish real-device frame rates or every visual interaction. Open the packaged HTML on the target device for those checks. The prior baseline can still be generated with `npm --prefix web-preview run build:legacy`.

**Release notes:** approved 3D revision imported without altering its design; privacy-safe contact request; verified offline reproducibility; six route integrity checks; restored source and proof renders; legacy baseline retained; CI now packages the current version. Remaining visual polish and target-hardware validation are tracked under issues #20–#22. No main-branch merge is performed by this build.

## Build 5 — complete connected engineering world

Portion 1 is raised on a carved sandstone arch. A descending road and continuous blue signal conduit connect it to the lower-level Portfolio Router. The transparent hopper, six branch tubes and physically labelled destinations form an interactive navigation mechanism.

- Blue — Languages & tools
- Green — Hard & soft skills
- Orange — Projects
- Red — Certifications & achievements
- Purple — Research & publications
- Yellow — Contact & profiles

Tap the physical hopper or **TAP TO DRAW** switch to release a ball. The non-repeating draw bag selects a destination; the camera follows that ball, and a physical display rises at the selected exhibit destination. Tap any selected tray to visit it directly. Redraw via the physical switch, station knob, or display. Drag to orbit/tilt; scroll to travel between levels; Shift-scroll or pinch to zoom. On touch, vertical swipe travels and horizontal drag rotates. All external menus, progress bars and headers are removed.

Actual project and skill examples are displayed. Research, contact and certification details that have not been confirmed are explicitly marked as pending; no invented credentials are claimed.

| Portion | Exhibit | Status |
|---|---|---|
| 01 | Signal Origin / Identity roller | Approved |
| 02 | Portfolio Router | Approved |
| 03 | Cloud and code | Approved |
| 04 | Robotic automation laboratory | Approved |
| 05 | Contribution observatory and research | Base implemented |
| 06 | Dashboard and media | Base implemented |
| 07 | Mobile and architecture | Base implemented |

The elevated third terrace demonstrates the SoftMania Zoom Live Sessions workflow: Next.js → API Gateway → AWS Lambda → Zoom API → DynamoDB. Tap the physical **RUN PIPELINE** switch to follow a simulated data packet, or tap a stage to inspect the contribution. The demo does not make real cloud requests. Scroll downward from the router to ascend the connecting road.

The fourth terrace climbs behind the cloud exhibit. Tap **RUN TEST CELL** to animate the robotic arm as it transfers a sample to the circuit board, selects the status lamp, rotates the gears and transmits the result. Directly select the six mechanisms for in-world details. The reference is a simulation inspired by the Arduino/MQ-3 prototype, not a live sensor or a physical robot. The demo cycles readings 233, 323 and 476; green below 250, amber from 250 to 399, red from 400 (upper threshold illustrative).

## Master and runtime

- `world-assembly/geometry/Engineering_World.blend` — editable combined master.
- `world-assembly/geometry/Engineering_World.glb.gz` — losslessly compressed browser model; the HTML embeds the gzip bytes and the browser decompresses the original GLB locally. To extract manually use `gzip -dc world-assembly/geometry/Engineering_World.glb.gz > Engineering_World.glb`.
- `world-assembly/renders/Engineering_World_Render.png` — Cycles reference render.
- `world-assembly/world_module.json` — elevation, route geometry and station data.
- `portions/` — modelling sources; **do not change approved portions without preview and owner approval**.
- `web-preview/` — interactive preview source.
- `tests/` — asset, model, route and simulated runtime checks.

The existing GitHub Actions workflow packages a self-contained HTML preview. Open the downloaded HTML in a WebGL2-capable desktop browser; no Blender install is required.

```sh
npm --prefix web-preview install --no-audit --no-fund
python -m pip install -r web-preview/requirements.txt
npm --prefix web-preview run build
python -m unittest discover -s tests -p 'test_*.py' -v
node tests/verify_model.mjs
python tests/verify_preview.py
```

The preview targets 30 FPS with material batching, adaptive resolution and a compact offline model. Actual hardware FPS and WebGL visual quality still require browser testing on the target device.

## Rebuilding the source

Build or recover the approved standalone Portion 1 Blender master from repository history. Set `WORLD_SOURCE` to its absolute path and `WORLD_OUT` to a temporary output directory; run `blender -b --python portions/02-algorithm-lab/extend_world.py`. The source preserves the reel mechanism while constructing its elevated plinth, descending road and six-output router. Export the combined master with `WORLD_OUT` set and `blender -b --python world-assembly/modeling/export_world.py`. Use `world-assembly/modeling/render_world.py` to recreate the Cycles render. Copy verified outputs into the canonical asset paths and update their checksums. Compress the exported model using `gzip -n -9 -c Engineering_World.glb > Engineering_World.glb.gz`; retain the decompressed SHA-256 in the asset manifest.

Build 3 adds the approved terrace to the prior master. For a reproducible source build, set `WORLD_SOURCE` and `WORLD_MANIFEST` to the Portion 1–2 master and its module JSON, and `WORLD_OUT` to a temporary output directory. Run `blender -b --python portions/03-cloud-code/extend_world.py`, then the shared exporter and `world-assembly/modeling/render_cloud.py`.

For Build 4, set `WORLD_SOURCE` and `WORLD_MANIFEST` to the approved Portion 1–3 master and module JSON, and `WORLD_OUT` to a temporary output directory. Run `blender -b --python portions/04-robotic-crane/extend_world.py`, the shared exporter and `world-assembly/modeling/render_arm.py`. Recompress the GLB losslessly and update the checksum manifest.

For Build 5, recover the exact Build 4 master and interface from the merged commit ac89bf8c. Set WORLD_SOURCE and WORLD_SOURCE_MANIFEST to those absolute file paths and WORLD_OUT to a separate writable output directory. Run:

```sh
blender -b --python world-assembly/modeling/extend_complete_world.py
blender -b --python world-assembly/modeling/export_world.py
blender -b --python world-assembly/modeling/render_world.py
gzip -n -9 -c "$WORLD_OUT/Engineering_World.glb" > "$WORLD_OUT/Engineering_World.glb.gz"
```

Copy the verified artifacts to the canonical paths (the render script accepts WORLD_RENDER for output); update SHA-256 and Git blob checksums. The Blender source may use the default font when the optional Inter font is not installed.

Every new build branch starts from the latest `main`. The owner reviews and merges; no automatic main-branch merge.

## Release notes — Build 4 (0.4.0)

- Added the full reference-inspired robotic assembly on a grounded higher terrace and ascending connector; retained all earlier approved exhibits.
- Integrated articulated pick-and-place, sample hopper, indicators, gearbox and data transmission with in-world stage inspection.
- Existing reel, sorter and cloud interactions retained; scroll, orbit and zoom remain menu-free.
- Updated lossless canonical model archive, editable source, combined render and close render.
- Added tests for six direct arm selections, complete pick-and-place, all three simulated readings, and user-controlled travel; updated asset/decompression and offline bundle checks.
- Code review: fixed interrupted-arm reset, preserved camera control when scrolling during a run, and made engraved stage fascias selectable.
- Known limitations: demo thresholds are illustrative, no real sensor/network integration, and target-device WebGL visual quality/FPS are unverified (see #3 and #6).

Tracking: #9 (model), #10 (runtime), #11 (regression), #12 (release/review).

## Release notes — Build 5 (0.5.0)

- Seven connected venues with relocated identity, central router, cloud and arm; contribution/research, dashboard/media and mobile/architecture exhibits.
- Six colored routes terminate at distinct physical docks; scrolling resumes a repeating tour from each destination. R redraws, physical controls remain selectable, drag and Shift-scroll/pinch support inspection.
- Owner-supplied contribution milestone: 1,100. Calendar, charts, timeline and phone UI are illustrative, not live telemetry. Publications, certificates and contact details await confirmation.
- Lossless gzip decode in-browser, no CDN; generated preview is below 30 MB, exact decoded SHA-256 checked.
- Automated regression checks include 48 reel detents, six arrival routes, five cloud stages, six arm stages, all three simulated readings, seven final interaction targets, looping travel, and manual travel while automation finishes.
- Known limitations: actual WebGL FPS/visual quality still needs device QA (#3, #6); detailed landscape, photographs, actual project screenshots and more realistic route/conduit joins remain refinement items.

Tracking: #15 (hub and world), #14 (final exhibits), #17 (compact preview), #16 (regression/review).
