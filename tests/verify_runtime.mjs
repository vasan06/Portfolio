import * as THREE from '../web-preview/node_modules/three/build/three.module.js';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
class El{
 constructor(){this.events={};this.style={};this.textContent='';this.hidden=false;this.width=0;this.height=0;}
 addEventListener(type,fn){(this.events[type]??=[]).push(fn);}
 fire(type,e={}){for(const f of this.events[type]||[])f({preventDefault(){},stopImmediatePropagation(){},...e});}
 appendChild(){} setAttribute(){} getBoundingClientRect(){return {left:0,top:0,width:1280,height:800};}
 getContext(){return {createRadialGradient:()=>({addColorStop(){}}),fillRect(){},strokeRect(){},fillText(){},measureText(s){return {width:s.length*26}},createImageData(w,h){return {data:new Uint8Array(w*h*4)}},putImageData(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}};}
}
export class TestRenderer{
 constructor(){this.domElement=new El();this.shadowMap={};this.capabilities={getMaxAnisotropy:()=>8};this.info={render:{triangles:0,calls:0}}}
 setPixelRatio(){}setSize(){}render(s,c){s.updateMatrixWorld(true);c.updateMatrixWorld(true);}
}
export class TestControls{
 constructor(camera){this.camera=camera;this.target=new THREE.Vector3();}
 addEventListener(){}update(){this.camera.lookAt(this.target);this.camera.updateMatrixWorld(true);}
}
globalThis.ProgressEvent??=class ProgressEvent {};
globalThis.innerWidth=1280;globalThis.innerHeight=800;globalThis.devicePixelRatio=1;
const els=new Map();globalThis.document={querySelector(s){if(!els.has(s))els.set(s,new El());return els.get(s)},createElement(){return new El()}};
let queue=[];globalThis.requestAnimationFrame=f=>queue.push(f);
const win=new El();win.MODEL_B64=gunzipSync(fs.readFileSync(path.join(root,'world-assembly/geometry/Engineering_World.glb.gz'))).toString('base64');win.MODULE=JSON.parse(fs.readFileSync(path.join(root,'world-assembly/world_module.json'),'utf8'));globalThis.window=win;win.open=()=>{};
let src=fs.readFileSync(path.join(root,'web-preview/src/world.js'),'utf8');
src=src.replace("import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';","import {TestRenderer,TestControls as OrbitControls} from '../../tests/runtime-stubs.mjs';")
.replace("new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false})","new TestRenderer()")
.replace("const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(new RoomEnvironment(),.06).texture;","")
.replace("let realDt=clock.getDelta(),dt=Math.min(realDt,.06);","let realDt=1/30,dt=1/30;");
src += "\nwindow._test={camera,controls,renderer,scene,centers,activate,hit,get ready(){return ready},get current(){return lastStation},get arrived(){return stationOpen},get open(){return displayWanted},get draw(){return draw},get cameraMode(){return cameraMode},get display(){return display},get packet(){return packet},get cloudCenters(){return cloudCenters},get cloudActive(){return cloudActive},get cloudRun(){return cloudRun},get cloudPacket(){return cloudPacket},get cloudPanel(){return cloudPanelIndex},get model(){return model}};";
const generated=path.join(root,'web-preview/src/.runtime-test-generated.mjs');
fs.writeFileSync(generated,src);
try {await import(pathToFileURL(generated));} finally {fs.rmSync(generated,{force:true});}
for(let j=0;j<200&&!window.portfolioReady;j++)await new Promise(r=>setTimeout(r,20));
assert.ok(window.portfolioReady,'Model loaded in runtime harness');
let t=window._test;
const frame=(n=1)=>{for(let i=0;i<n;i++){const f=queue.shift();if(!f)throw Error('Missing frame');f();}};
const click=(p)=>{
 let ndc=p.clone().project(t.camera);const x=(ndc.x+1)*640,y=(1-ndc.y)*400;
 let hit=t.hit({clientX:x,clientY:y});
 const el=t.renderer.domElement;el.fire('pointerdown',{clientX:x,clientY:y,pointerId:1,pointerType:'mouse'});el.fire('pointerup',{clientX:x,clientY:y,pointerId:1,pointerType:'mouse'});
 return hit;
};
let details=[];
for(let i=0;i<6;i++){
 const pos=t.centers[i].clone().add(new THREE.Vector3(0,-.25,.78));
 t.camera.position.copy(pos.clone().add(new THREE.Vector3(0,2.5,6)));t.controls.target.copy(pos);t.controls.update();
 t.scene.updateMatrixWorld(true);
 const hit=click(pos);assert.equal(hit,'station:'+i,'Physical click must choose correct station');
 assert.equal(t.current,i);frame(250);
 assert.equal(t.arrived,i,'Ball must arrive at station');assert.equal(t.open,1);assert.ok(t.display.visible);
 details.push({station:i,hit,arrived:t.arrived,display:t.display.visible,ball:t.packet.position.toArray().map(x=>+x.toFixed(2))});
}
// Redraw from the screen or the physical knob must lead to another destination.
const old=t.current;t.activate('redraw');assert.notEqual(t.current,old);frame(250);assert.equal(t.arrived,t.current);
t.renderer.domElement.fire('wheel',{deltaY:-400});frame(60);assert.equal(t.cameraMode,'tour');
const cloudClicks=[];
for(let i=0;i<5;i++){
 const obj=t.model.getObjectByName('CLOUD_STAGE_'+i+'_NAME');assert.ok(obj);
 const pos=new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3());
 t.camera.position.copy(pos.clone().add(new THREE.Vector3(0,2.4,6)));t.controls.target.copy(pos);t.controls.update();t.scene.updateMatrixWorld(true);
 const a=click(pos);assert.equal(a,'cloud:'+i,'Cloud stage is directly clickable');frame(55);
 assert.equal(t.cloudPanel,i);assert.ok(t.display.visible);
 cloudClicks.push({stage:i,click:a,visible:t.display.visible});
}
// Test the actual physical RUN PIPELINE control, not only the state machine.
const send=t.model.getObjectByName('CLOUD_SEND_CONTROL');assert.ok(send);
const sendPos=new THREE.Box3().setFromObject(send).getCenter(new THREE.Vector3());
t.camera.position.copy(sendPos.clone().add(new THREE.Vector3(0,4,4.5)));t.controls.target.copy(sendPos);t.controls.update();t.scene.updateMatrixWorld(true);
assert.equal(click(sendPos),'cloudsend');let visited=new Set();
for(let j=0;j<300;j++){frame();visited.add(t.cloudActive);}
assert.deepEqual([...visited],[0,1,2,3,4]);assert.equal(t.cloudRun,null);assert.equal(t.cloudPanel,4);assert.ok(t.display.visible);
console.log(JSON.stringify({previousStations:details,redraw:true,wheelTravel:true,cloudClicks,visited:[...visited],finished:t.cloudPanel===4},null,2));

