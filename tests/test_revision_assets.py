"""Build 6 binary integrity, verified public HTML and connected-world layout regression."""
from pathlib import Path
import base64
import gzip
import hashlib
import json
import math
import re
import struct
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
REVISION = ROOT / 'world-assembly' / 'revision'
CONTRACT = json.loads((REVISION / 'asset-checksums.json').read_text())

def reconstruct(name):
    return b''.join((REVISION / part).read_bytes() for part in CONTRACT['reconstructed'][name]['parts'])

class RevisionAssetTests(unittest.TestCase):
    def assert_identity(self, data, contract):
        self.assertEqual(len(data), contract['size'])
        self.assertEqual(hashlib.sha256(data).hexdigest(), contract['sha256'])
        self.assertEqual(hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest(), contract['gitBlobSha'])

    def test_parts_and_renders(self):
        for asset in CONTRACT['assets']:
            with self.subTest(asset=asset['path']):
                data=(REVISION / asset['path']).read_bytes()
                self.assert_identity(data, asset)
                if asset['path'].endswith('.png'):
                    self.assertEqual(data[:8], b'\x89PNG\r\n\x1a\n')
                    self.assertGreaterEqual(struct.unpack('>II', data[16:24])[0], 1400)

    def test_reconstructed_master_and_browser_model(self):
        for name, contract in CONTRACT['reconstructed'].items():
            self.assert_identity(reconstruct(name), contract)
        self.assertIn(reconstruct('Engineering_World.blend')[:4], (b'BLEN', b'\x28\xb5\x2f\xfd'))
        raw = gzip.decompress(reconstruct('Engineering_World.glb.gz'))
        self.assert_identity(raw, CONTRACT['uncompressedModel'])
        self.assertEqual(struct.unpack_from('<4sII', raw), (b'glTF', 2, len(raw)))
        size, kind=struct.unpack_from('<I4s',raw,12)
        self.assertEqual(kind,b'JSON')
        doc=json.loads(raw[20:20+size])
        nodes=doc['nodes']
        for node in nodes:
            for key in ('translation','rotation','scale','matrix'):
                if key in node:
                    self.assertTrue(all(math.isfinite(v) for v in node[key]))
        names=[n.get('name','').lower() for n in nodes]
        for marker in ('hopper ball','arm shoulder servo','arm elbow servo','arm wrist servo','transmission gear','magnetic lift carriage','p6 dashboard display','draw_control','reel_'):
            self.assertTrue(any(marker in n for n in names), marker)

    def test_closed_loop_and_all_six_destinations(self):
        layout=json.loads((REVISION/'layout.json').read_text())
        self.assertLess(math.dist(layout['mainPath'][0],layout['mainPath'][-1]),1e-5)
        self.assertEqual(len(layout['branchPaths']),6)
        self.assertEqual(len(layout['routes']),6)
        self.assertTrue(all(math.dist(r[-1],layout['identityPath'][4])<1e-4 for r in layout['branchPaths']))
        self.assertTrue(all(math.dist(r[-1],q)<.15 for r,q in zip(layout['routes'],layout['station_centers'])))
        self.assertEqual(layout['keys'],['TOOLS','SKILLS','PROJECTS','ACHIEVEMENTS','RESEARCH','CONTACT'])

    def test_verified_public_offline_html(self):
        subprocess.run([sys.executable,str(ROOT/'web-preview/revision/package_preview.py')],check=True)
        artifact=(ROOT/'web-preview/dist/Engineering_World_Preview.html').read_bytes()
        self.assert_identity(artifact,CONTRACT['publicPreview'])
        self.assertLess(len(artifact),30_000_000)
        self.assertNotIn(b'tel:', (ROOT/'web-preview/revision/head.html').read_bytes())
        self.assertNotIn(b'phone-reveal', artifact)
        self.assertIn(b'request-contact', artifact)
        encoded=re.search(rb'window.WORLD_GZIP_B64="([^"]+)"',artifact)
        self.assertIsNotNone(encoded)
        self.assertEqual(base64.b64decode(encoded.group(1),validate=True),reconstruct('Engineering_World.glb.gz'))

if __name__ == '__main__':
    unittest.main(verbosity=2)
