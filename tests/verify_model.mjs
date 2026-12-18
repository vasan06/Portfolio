import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GLTFLoader} from '../web-preview/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import {Box3,Vector3} from '../web-preview/node_modules/three/build/three.module.js';
import {reelFinish} from '../web-preview/src/reel-math.js';

globalThis.ProgressEvent ??= class ProgressEvent {};
const path = new URL('../portions/01-identity-roller/geometry/Portion_01_Roller.glb', import.meta.url);
const buffer = readFileSync(path);
const model = await new GLTFLoader().parseAsync(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength),'');
const reels = [1,2,3].map(i=>model.scene.getObjectByName('REEL_'+i));
const hinge = model.scene.getObjectByName('READOUT_HINGE');
assert.ok(reels.every(Boolean) && hinge, 'All three reel pivots and grounded readout hinge exist');
model.scene.updateMatrixWorld(true);
const bounds = reels.map(r=>new Box3().setFromObject(r));
const gaps = [bounds[1].min.x-bounds[0].max.x,bounds[2].min.x-bounds[1].max.x];
assert.ok(gaps.every(g=>g>0.05), 'Adjacent reels must have lateral clearance');
const others = reels.slice(1).map(r=>({pos:r.position.clone(),rotation:r.rotation.x}));
const child = reels[0].children.find(o=>o.name.includes('icon'));
assert.ok(child,'Engraved graphic is parented to its reel');
const before=child.getWorldPosition(new Vector3());
reels[0].rotation.x+=Math.PI/2;model.scene.updateMatrixWorld(true);
const after=child.getWorldPosition(new Vector3());
assert.ok(before.distanceTo(after)>0.1,'Rotating the reel moves its face artwork');
assert.ok(reels.slice(1).every((r,i)=>r.position.distanceTo(others[i].pos)<1e-6&&Math.abs(r.rotation.x-others[i].rotation)<1e-6),'Other pivots remain stationary');
assert.ok(hinge.position.x>=3.2,'Readout hinge remains on its reserved support');

for(let index=0;index<3;index++)for(let from=0;from<4;from++)for(let to=0;to<4;to++){
 const start=-from*Math.PI/2,desired=-to*Math.PI/2,finish=reelFinish(start,to,index);
 assert.ok(finish<start && Math.abs(Math.sin((finish-desired)/2))<1e-9,'Reel must stop at selected detent');
}
console.log('GLB reel bounds, independent pivots, readout and 48 detent transitions verified.',{gaps});
