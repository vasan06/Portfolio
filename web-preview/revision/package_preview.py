"""Recreate the privacy-safe, fully offline Build 6 HTML using exact asset bytes."""
from pathlib import Path
import base64
import hashlib
import json
import gzip
import argparse

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "web-preview" / "revision"
ASSETS = ROOT / "world-assembly" / "revision"
CHECKSUMS = json.loads((ASSETS / "asset-checksums.json").read_text())

def reconstruct(name):
    contract = CHECKSUMS["reconstructed"][name]
    data = b"".join((ASSETS / part).read_bytes() for part in contract["parts"])
    if len(data) != contract["size"] or hashlib.sha256(data).hexdigest() != contract["sha256"]:
        raise ValueError(f"Asset reconstruction failed validation: {name}")
    return data

def package():
    model = reconstruct("Engineering_World.glb.gz")
    layout = json.loads((ASSETS / "layout.json").read_text())
    base = json.loads((ASSETS / "base-manifest.json").read_text())
    html = (SOURCE / "head.html").read_text()
    html += '<script>window.WORLD_GZIP_B64=' + json.dumps(base64.b64encode(model).decode()) + ';window.LAYOUT=' + json.dumps(layout, separators=(',', ':')) + ';window.BASE_MANIFEST=' + json.dumps(base, separators=(',', ':')) + ';</script>\n<script>\n'
    html += (SOURCE / "runtime-prefix.js").read_text() + '\n' + (SOURCE / "runtime.js").read_text() + '\n})();\n/*! three.js — MIT License, Copyright 2010–2025 Three.js Authors */\n</script></body></html>'
    binary = html.encode("utf-8")
    if len(binary) >= 30_000_000:
        raise ValueError("Preview exceeds 30 MB budget")
    if hashlib.sha256(binary).hexdigest() != CHECKSUMS["publicPreview"]["sha256"]:
        raise ValueError("Generated preview differs from the verified public revision; update checksum only after review.")
    target = ROOT / "web-preview" / "dist" / "Engineering_World_Preview.html"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(binary)
    print(f"Built {target.name}: {len(binary):,} bytes (verified public HTML)")
    return target

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--extract", type=Path, help="Also restore the editable Blender master and compressed/uncompressed GLB to this directory")
    args = parser.parse_args()
    if args.extract:
        args.extract.mkdir(parents=True, exist_ok=True)
        for name in CHECKSUMS["reconstructed"]:
            (args.extract / name).write_bytes(reconstruct(name))
        (args.extract / "Engineering_World.glb").write_bytes(gzip.decompress(reconstruct("Engineering_World.glb.gz")))
    package()
