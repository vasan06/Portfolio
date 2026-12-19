import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {GLTFLoader} from '../web-preview/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import {Box3,Vector3,Raycaster,CatmullRomCurve3} from '../web-preview/node_modules/three/build/three.module.js';
import {reelFinish} from '../web-preview/src/reel-math.js';

globalThis.ProgressEvent ??= class ProgressEvent {};
const path = new URL('../world-assembly/geometry/Engineering_World.glb.gz', import.meta.url);
const buffer = gunzipSync(readFileSync(path));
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
assert.ok(hinge.position.x<0,'Readout hinge relocated with identity terrace');

for(let index=0;index<3;index++)for(let from=0;from<4;from++)for(let to=0;to<4;to++){
 const start=-from*Math.PI/2,desired=-to*Math.PI/2,finish=reelFinish(start,to,index);
 assert.ok(finish<start && Math.abs(Math.sin((finish-desired)/2))<1e-9,'Reel must stop at selected detent');
}
console.log('GLB reel bounds, independent pivots, readout and 48 detent transitions verified.',{gaps});



// Validate the six physical destination routes against the canonical geometry.
const world = JSON.parse(readFileSync(new URL('../world-assembly/world_module.json',import.meta.url)));
const {makeDrawBag,PORTFOLIO,COLORS}=await import('../web-preview/src/route-logic.js');
const get=n=>{const o=model.scene.getObjectByName(n);assert.ok(o,'Missing '+n);return o;};
const v=([x,y,z])=>new Vector3(x,z,-y);
get('DRAW_CONTROL');get('REDRAW_CONTROL');get('DRAW_HOPPER');get('DATA_PACKET');
assert.equal(PORTFOLIO[2].title,'Projects');assert.equal(PORTFOLIO[3].title,'Certifications & achievements');
assert.equal(COLORS.length,6);assert.equal(world.routes.length,6);assert.equal(world.hub_routes.length,6);
const bag=makeDrawBag(()=>.317);
for(let j=0;j<10;j++)assert.equal(new Set(Array.from({length:6},()=>bag.draw())).size,6);
assert.equal(makeDrawBag(()=>.42).choose(2),2);
const ray=new Raycaster();
for(let i=0;i<6;i++){
  get('ROUTE_'+i);const tray=get('STATION_'+i+'_BASE');get('REDRAW_STATION_'+i);
  const path=new CatmullRomCurve3(world.routes[i].map(v),false,'centripetal');
  const dest=path.getPointAt(1),bbox=new Box3().setFromObject(tray),cx=(bbox.min.x+bbox.max.x)/2;
  assert.ok(Math.abs(dest.x-cx)<.07,'Ball must land in the corresponding tray');
  assert.ok(dest.y>bbox.max.y+.09,'Ball must rest above tray floor');
  assert.ok(path.getLength()>1.5);
  const routed=new CatmullRomCurve3(world.hub_routes[i].map(v),false,'centripetal');
  const socket=v(world.destinations[i].socket);assert.ok(routed.getPointAt(1).distanceTo(socket)<1e-6);
  assert.ok(routed.getLength()>path.getLength());
  const dock=get('DEST_DOCK_RING_'+i);const center=new Box3().setFromObject(dock).getCenter(new Vector3());assert.ok(center.distanceTo(socket)<.05);
  const label=new Box3().setFromObject(get('STATION_'+i+'_LABEL')).getCenter(new Vector3());
  const camera=label.clone().add(new Vector3(0,3,6));
  ray.set(camera,label.clone().sub(camera).normalize());
  assert.ok(ray.intersectObject(get('STATION_'+i+'_NAME'),true).length,'Tray fascia must be clickable');
}
assert.ok(reels[0].getWorldPosition(new Vector3()).y>3,'Elevated identity roller');
assert.ok(world.ramp[0][2]-world.ramp.at(-1)[2]>2,'Downhill road');
console.log('Six routes, tray click targets, colors, redraw bag and elevation verified.');

// Exercise the full physical click and redraw controller with a simulated renderer.
await import('./verify_runtime.mjs');
