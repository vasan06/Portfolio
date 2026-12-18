"""Ensure CI artifact embeds exactly the canonical model."""
import base64
import hashlib
import re
from pathlib import Path
root = Path(__file__).resolve().parents[1]
artifact = root/'web-preview'/'dist'/'Engineering_World_Preview.html'
html = artifact.read_text(encoding='utf-8')
encoded = re.search(r'window\.MODEL_B64="([^"]+)"', html)
assert encoded, 'Missing embedded GLB'
model = base64.b64decode(encoded.group(1), validate=True)
original = root/'world-assembly'/'geometry'/'Engineering_World.glb'
assert hashlib.sha256(model).digest() == hashlib.sha256(original.read_bytes()).digest()
for placeholder in ['__MODEL__','__MANIFEST__','__PHOTO__','__BUNDLE__']:
    assert placeholder not in html, f'Missing template value {placeholder}'
assert 'Spin reels' in html and 'Sort sample' in html and 'Cycles render' in html
print('Offline HTML contains the verified model and controls.')

