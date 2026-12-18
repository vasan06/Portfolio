# Roller modeling source

The checked-in Blender master is the canonical approved edit-ready asset. The prior procedural modeling code is preserved with its output paths adapted to this repository.

From the repository root in a Blender-capable cloud development environment:

```sh
blender -b -P portions/01-identity-roller/modeling/build.py
blender -b -P portions/01-identity-roller/modeling/export_web.py
```

The first command rebuilds the master and render; the second exports the optimized GLB from the current editable master. The approved master has packed fonts; a fresh procedural recreation on a different machine may use a font fallback. Do not regenerate approved assets merely to initialize the repository. If geometry is intentionally regenerated, visually validate the output and update asset checksums only after review. The preview build does not require Blender.
