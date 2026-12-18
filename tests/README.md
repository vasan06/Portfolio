# Validation matrix

| Test | Automated evidence | Status at import |
|---|---|---|
| Approved binary SHA-256 and Git blob integrity | test_world_assets.py | Original hashes compared during import |
| File headers, GLB pivot hierarchy and triangle budget | test_world_assets.py | Prior model parsed and checked |
| World interface and ordered modules | test_world_assets.py | Interface verified |
| Reel movement, clearances, 48 detent transitions | verify_model.mjs | Prior mathematical and geometry validation |
| Runtime bundle and offline HTML embedding | CI build + verify_preview.py | Pending fresh CI execution |
| Chrome/Android live click, reset, scroll, orbit, readout | Manual review | Pending |
| Mobile/desktop 30–60 FPS target | Device profiling | Pending |
| Portion 02 seamless geometry join | Future integration | Not started |

Run the Python tests, install web-preview dependencies, then run Node geometry tests and package verification. A passing structural check is not evidence of photorealistic WebGL output or device FPS.
