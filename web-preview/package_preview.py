"""Package the verified world assets into a self-contained offline preview."""
from pathlib import Path
from PIL import Image
import base64
import io

ROOT = Path(__file__).resolve().parent
MODULE = ROOT.parent / 'portions' / '01-identity-roller'
MODEL = MODULE / 'geometry' / 'Portion_01_Roller.glb'
RENDER = MODULE / 'renders' / 'Portion_01_Roller_Render.png'
MANIFEST = MODULE / 'world_module.json'
DIST = ROOT / 'dist'
DIST.mkdir(exist_ok=True)
photo = io.BytesIO()
with Image.open(RENDER) as source:
    source.convert('RGB').save(photo, 'JPEG', quality=94, optimize=True)
values = {
    '__MODEL__': base64.b64encode(MODEL.read_bytes()).decode(),
    '__PHOTO__': base64.b64encode(photo.getvalue()).decode(),
    '__MANIFEST__': MANIFEST.read_text(encoding='utf-8'),
    '__BUNDLE__': (ROOT / 'bundle.js').read_text(encoding='utf-8'),
}
html = (ROOT / 'template.html').read_text(encoding='utf-8')
for placeholder, value in values.items():
    if html.count(placeholder) != 1:
        raise ValueError(f'Expected exactly one template placeholder: {placeholder}')
    html = html.replace(placeholder, value)
target = DIST / 'Portion_01_Roller_Preview.html'
target.write_text(html, encoding='utf-8')
print(f'Built {target.name} ({target.stat().st_size:,} bytes)')
