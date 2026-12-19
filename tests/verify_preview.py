"""Ensure CI artifact embeds exactly the canonical model."""
import base64
import hashlib
import gzip
import re
from pathlib import Path
root = Path(__file__).resolve().parents[1]
artifact = root/'web-preview'/'dist'/'Engineering_World_Preview.html'
html = artifact.read_text(encoding='utf-8')
encoded = re.search(r'window\.MODEL_GZIP_B64="([^"]+)"', html)
assert encoded, 'Missing embedded GLB'
model = gzip.decompress(base64.b64decode(encoded.group(1), validate=True))
assert artifact.stat().st_size < 30_000_000, "Artifact must be smaller than 30 MB"
original = root/'world-assembly'/'geometry'/'Engineering_World.glb.gz'
assert hashlib.sha256(model).digest() == hashlib.sha256(gzip.decompress(original.read_bytes())).digest()
for placeholder in ['__MODEL__','__MANIFEST__','__PHOTO__','__BUNDLE__']:
    assert placeholder not in html, f'Missing template value {placeholder}'
assert all(tag not in html for tag in ['<button', '<input', '<header', '<footer'])
assert 'REDRAW' in html and 'HOPPER' in html and 'cloudsend' in html and 'armrun' in html
assert 'Engineering World' in html
print('Offline HTML contains the canonical model and menu-free physical controls.')

