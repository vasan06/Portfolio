"""Offline checks of approved binary content and module interface."""
import hashlib
import gzip
import json
import struct
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MODULE = ROOT / 'world-assembly'
GLB = MODULE / 'geometry' / 'Engineering_World.glb.gz'

def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))

class WorldAssetTests(unittest.TestCase):
    def test_asset_integrity(self):
        for asset in read_json(MODULE / 'asset-checksums.json')['assets']:
            p = ROOT / asset['path']
            with self.subTest(asset=p.name):
                self.assertTrue(p.is_file())
                data = p.read_bytes()
                self.assertEqual(len(data), asset['size'])
                self.assertEqual(hashlib.sha256(data).hexdigest(), asset['sha256'])
                header = f'blob {len(data)}\0'.encode()
                self.assertEqual(hashlib.sha1(header + data).hexdigest(), asset['gitBlobSha'])

    def test_source_asset_formats(self):
        with (MODULE / 'geometry' / 'Engineering_World.blend').open('rb') as f:
            self.assertIn(f.read(4), [b'BLEN', b'\x28\xb5\x2f\xfd']) # compressed Blender master
        with (MODULE / 'renders' / 'Engineering_World_Render.png').open('rb') as f:
            self.assertEqual(f.read(8), b'\x89PNG\r\n\x1a\n')
            self.assertEqual(f.read(8), b'\x00\x00\x00\rIHDR')
            self.assertEqual(struct.unpack('>II', f.read(8)), (1800, 1080))

    def test_glb_hierarchy_and_budget(self):
        data=gzip.decompress(GLB.read_bytes())
        expected=read_json(MODULE / 'asset-checksums.json')['uncompressedModel']
        self.assertEqual(len(data),expected['size'])
        self.assertEqual(hashlib.sha256(data).hexdigest(),expected['sha256'])
        with gzip.open(GLB,'rb') as f:
            magic, version, total = struct.unpack('<4sII', f.read(12))
            self.assertEqual((magic, version, total), (b'glTF', 2, len(data)))
            length, chunk_type = struct.unpack('<II', f.read(8))
            self.assertEqual(chunk_type, 0x4E4F534A)
            gltf = json.loads(f.read(length))
        nodes = {node.get('name'): node for node in gltf['nodes']}
        for name in ['REEL_1', 'REEL_2', 'REEL_3', 'READOUT_HINGE']:
            self.assertIn(name, nodes)
            self.assertTrue(nodes[name].get('children'))
        triangles = sum(
            gltf['accessors'][p['indices']]['count'] // 3
            for m in gltf['meshes'] for p in m['primitives']
            if 'indices' in p
        )
        self.assertGreater(triangles, 180000)
        self.assertLess(triangles, 720000)
        for name in ['WORLD_RIBBON_01','GROUND_LEVEL_SANDSTONE','DRAW_CONTROL','REDRAW_CONTROL','DRAW_HOPPER'] + [f'ROUTE_{i}' for i in range(6)] + [f'STATION_{i}_BASE' for i in range(6)]:
            self.assertIn(name,nodes)
        for name in ['CLOUD_SEND_CONTROL'] + [f'CLOUD_STAGE_{i}_NAME' for i in range(5)] + [f'CLOUD_REQUEST_TUBE_{i}' for i in range(4)]:
            self.assertIn(name,nodes)
        for name in ['ARM_RUN_CONTROL','ARM_PAYLOAD','ARM_TERRACE sandstone','ARM_UPPER_joint shell','ARM_FORE_joint shell','ARM_WRIST_tool block'] + [f'ARM_LAMP_{i}' for i in range(3)]:
            if name=='ARM_TERRACE sandstone': self.assertIn('ARM TERRACE sandstone',nodes)
            else: self.assertIn(name,nodes)

    def test_world_assembly_and_seam(self):
        world = read_json(ROOT / 'world-assembly' / 'manifest.json')
        self.assertEqual([p['id'] for p in world['portions']], list(range(1, 8)))
        self.assertEqual(world['portions'][0]['status'], 'approved-module')
        for portion in world['portions']:
            if portion['status'] != 'planned': self.assertTrue((ROOT / portion['path']).is_dir())
        module = read_json(ROOT / world['portions'][0]['interface'])
        seam = module['interface']
        self.assertEqual(seam['x'], 4.8)
        self.assertEqual(seam['base_top_z'], 0.52)
        self.assertEqual(seam['base_bottom_z'], 0.02)
        self.assertEqual(seam['back_y'], 1.04)
        self.assertEqual(seam['front_y'], -0.83)
        self.assertEqual(seam['pipe_radius'], 0.092)
        self.assertEqual(module['path'][-1], seam['pipe_center'])
        combined=read_json(ROOT/world['master']['interface'])
        for a,b in zip(combined['path'],module['path']):
            self.assertAlmostEqual(a[0],b[0],places=5)
            self.assertAlmostEqual(a[1],b[1],places=5)
            self.assertAlmostEqual(a[2],b[2]+combined['height'],places=5)
        self.assertEqual(len(combined['routes']),6)
        self.assertEqual(len(combined['station_centers']),6)
        self.assertEqual(combined['keys'],['TOOLS','SKILLS','PROJECTS','ACHIEVEMENTS','RESEARCH','CONTACT'])
        self.assertGreater(combined['ramp'][0][2]-combined['ramp'][-1][2],2)
        self.assertEqual(world['portions'][1]['status'],'approved-module')
        self.assertEqual(world['portions'][2]['status'],'approved-module')
        cloud=combined['cloud']
        self.assertEqual(len(cloud['stages']),5)
        self.assertEqual(len(cloud['segments']),4)
        self.assertEqual(len(cloud['anchors']),5)
        self.assertGreater(cloud['ramp'][-1][2]-cloud['ramp'][0][2],2)
        arm=combined['arm']
        self.assertEqual(world['portions'][3]['status'],'approved-module')
        self.assertEqual(cloud['path'][-1],arm['path'][0])
        self.assertEqual(combined['path'][-len(arm['path']):],arm['path'])
        self.assertGreater(arm['ramp'][-1][2]-arm['ramp'][0][2],2)
        self.assertEqual(len(arm['stages']),6)
        self.assertEqual(len(arm['lamps']),3)
        self.assertEqual(len(arm['gearCenters']),2)
        self.assertGreater(arm['elevation'],cloud['elevation'])
        import math
        for point in [arm['pickup'],arm['place']]:
            distance=math.hypot(point[0]-arm['shoulder'][0],point[2]+arm['gripperDepth']-arm['shoulder'][2])
            self.assertLess(distance,sum(arm['lengths']))
        for i,segment in enumerate(cloud['segments']):
            for a,b in zip(segment[0],cloud['anchors'][i]): self.assertAlmostEqual(a,b,places=5)
            for a,b in zip(segment[-1],cloud['anchors'][i+1]): self.assertAlmostEqual(a,b,places=5)
        self.assertEqual(len(module['reels']), 3)
        self.assertTrue(all(len(r['faces']) == 4 for r in module['reels']))

if __name__ == '__main__':
    unittest.main(verbosity=2)

