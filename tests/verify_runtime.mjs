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
const win=new El();win.MODEL_GZIP_B64=fs.readFileSync(path.join(root,'world-assembly/geometry/Engineering_World.glb.gz')).toString('base64');win.MODULE=JSON.parse(fs.readFileSync(path.join(root,'world-assembly/world_module.json'),'utf8'));globalThis.window=win;win.open=()=>{};
let src=fs.readFileSync(path.join(root,'web-preview/src/world.js'),'utf8');
src=src.replace("import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';","import {TestRenderer,TestControls as OrbitControls} from '../../tests/runtime-stubs.mjs';")
.replace("new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false})","new TestRenderer()")
.replace("const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(new RoomEnvironment(),.06).texture;","")
.replace("let realDt=clock.getDelta(),dt=Math.min(realDt,.06);","let realDt=1/30,dt=1/30;");
src += "\nwindow._test={camera,controls,renderer,scene,centers,activate,hit,get ready(){return ready},get current(){return lastStation},get arrived(){return stationOpen},get open(){return displayWanted},get draw(){return draw},get cameraMode(){return cameraMode},get display(){return display},get packet(){return packet},get cloudCenters(){return cloudCenters},get cloudActive(){return cloudActive},get cloudRun(){return cloudRun},get cloudPacket(){return cloudPacket},get cloudPanel(){return cloudPanelIndex},get model(){return model},get destinations(){return destinations},get wanted(){return wanted},get progress(){return progress},get finalPanel(){return finalPanel},get activeTrace(){return activeTrace},get arm(){return arm},get armPanel(){return armPanel},get armRun(){return armRun},get armReading(){return armReading}};";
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
 assert.equal(t.current,i);frame(450);
 assert.equal(t.arrived,i,'Ball must arrive at destination');assert.ok(t.packet.position.distanceTo(t.destinations[i].socket)<.04,'Packet ends at real destination socket');assert.ok(Math.abs(t.progress-t.destinations[i].progress)<.001,'Tour begins at destination');assert.equal(t.open,1);assert.ok(t.display.visible);
 details.push({station:i,hit,arrived:t.arrived,display:t.display.visible,ball:t.packet.position.toArray().map(x=>+x.toFixed(2))});
}
// Redraw from the screen or the physical knob must lead to another destination.
const old=t.current;t.activate('redraw');assert.notEqual(t.current,old);frame(450);assert.equal(t.arrived,t.current);
t.renderer.domElement.fire('wheel',{deltaY:-400});frame(60);assert.equal(t.cameraMode,'tour');

const cloudClicks=[];
for(let i=0;i<5;i++){
 const obj=t.model.getObjectByName('CLOUD_STAGE_'+i+'_NAME');assert.ok(obj);
 const pos=new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3());
 t.camera.position.copy(pos.clone().add(new THREE.Vector3(0,2.4,6)));t.controls.target.copy(pos);t.controls.update();t.scene.updateMatrixWorld(true);
 t.display.visible=false;const a=click(pos);assert.equal(a,'cloud:'+i,'Cloud stage is directly clickable');frame(55);
 assert.equal(t.cloudPanel,i);assert.ok(t.display.visible);
 cloudClicks.push({stage:i,click:a,visible:t.display.visible});
}
// Test the actual physical RUN PIPELINE control, not only the state machine.
t.display.visible=false;const send=t.model.getObjectByName('CLOUD_SEND_CONTROL');assert.ok(send);
const sendPos=new THREE.Box3().setFromObject(send).getCenter(new THREE.Vector3());
t.camera.position.copy(sendPos.clone().add(new THREE.Vector3(0,4,4.5)));t.controls.target.copy(sendPos);t.controls.update();t.scene.updateMatrixWorld(true);
assert.equal(click(sendPos),'cloudsend');let visited=new Set();
for(let j=0;j<300;j++){frame();visited.add(t.cloudActive);}
assert.deepEqual([...visited],[0,1,2,3,4]);assert.equal(t.cloudRun,null);assert.equal(t.cloudPanel,4);assert.ok(t.display.visible);
console.log(JSON.stringify({previousStations:details,redraw:true,wheelTravel:true,cloudClicks,visited:[...visited],finished:t.cloudPanel===4},null,2));


const armObjects=['ARM_STAGE_0_motor_base','ARM_STAGE_1_printed_circuit_board','ARM_STAGE_2_glass_hopper','ARM_LAMP_1','ARM_STAGE_4_glass_housing','ARM_STAGE_5_transmission_glass_cell'];
let armClicks=[];
for(let i=0;i<armObjects.length;i++){
 t.renderer.domElement.fire('wheel',{deltaY:1});frame(80);t.display.visible=false;
 const obj=t.model.getObjectByName(armObjects[i]);assert.ok(obj,armObjects[i]);
 const p=new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3());
 t.camera.position.copy(p.clone().add(new THREE.Vector3(0,3.2,5)));t.controls.target.copy(p);t.controls.update();t.scene.updateMatrixWorld(true);
 const a=click(p);assert.equal(a,'arm:'+i,'Physical arm stage click '+i);frame(55);assert.equal(t.armPanel,i);assert.ok(t.display.visible);armClicks.push(a);
}
t.renderer.domElement.fire('wheel',{deltaY:1});frame(80);t.display.visible=false;
const runControl=t.model.getObjectByName('ARM_RUN_CONTROL');
const p=new THREE.Box3().setFromObject(runControl).getCenter(new THREE.Vector3());t.camera.position.copy(p.clone().add(new THREE.Vector3(0,4.3,4.3)));t.controls.target.copy(p);t.controls.update();t.scene.updateMatrixWorld(true);
assert.equal(click(p),'armrun','Run switch click');const arm=t.arm;const payloadInitial=arm.payload.position.clone();let phase=new Set();let maxLift=0;let minLift=100;
for(let j=0;j<345;j++){frame();if(t.armRun)phase.add(t.armRun.phase);maxLift=Math.max(maxLift,arm.payload.position.y);minLift=Math.min(minLift,arm.payload.position.y);}
assert.deepEqual([...phase],[0,1,2]);assert.equal(t.armPanel,5);assert.equal(t.armReading,233);assert.equal(arm.result,0);assert.ok(arm.payload.position.distanceTo(payloadInitial)>1.0);assert.ok(maxLift-minLift>.7);
console.log(JSON.stringify({armClicks,phases:[...phase],result:t.armReading,payload:arm.payload.position.toArray(),lift:maxLift-minLift,completed:true}));

const finalNames={heatmap:'P5_ivory_calendar_backplane',research:'P5_RESEARCH_CASE',wireless:'P5_wireless_display',analytics:'P6_dashboard_display',timeline:'P6_lower_timeline_strip',mobile:'P7_phone_ivory_active_display',layers:'P7_colored_tech_inset_2'};
let finalClicks=[];
for(const [key,name] of Object.entries(finalNames)){
 t.renderer.domElement.fire('wheel',{deltaY:1});frame(70);t.display.visible=false;
 const object=t.model.getObjectByName(name);assert.ok(object,'Missing '+name);
 const point=new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3());
 t.camera.position.copy(point.clone().add(new THREE.Vector3(0,1.75,5)));t.controls.target.copy(point);t.controls.update();t.scene.updateMatrixWorld(true);
 const action=click(point);assert.equal(action,'final:'+key,'Clickable '+key);frame(65);assert.equal(t.finalPanel,key);assert.ok(t.display.visible);finalClicks.push(action);
}
const prev=t.wanted;t.renderer.domElement.fire('wheel',{deltaY:2500});frame(180);assert.ok(t.wanted>prev+2,'Loop wraps without clamping');assert.equal(t.cameraMode,'tour');
console.log(JSON.stringify({finalClicks,continuousTour:true,progress:t.progress,wanted:t.wanted}));

// Exercise the second and third samples directly against the actual loaded movable parts.
const {startArmRun,advanceArm}=await import('../web-preview/src/arm-motion.js');
for(const [index,reading,expected] of [[1,323,1],[2,476,2]]){
 let cycle=startArmRun(arm,index);
 for(let j=0;j<345;j++){advanceArm(arm,cycle,1/30);if(cycle.done)break;}
 assert.ok(cycle.done);assert.equal(cycle.reading,reading);assert.equal(arm.result,expected);
}
console.log('All three demo threshold bands passed.');
// Scroll during a running sequence must not force the camera to snap back on completion.
t.activate('armrun');frame(30);t.renderer.domElement.fire('wheel',{deltaY:-150});frame(340);
assert.equal(t.cameraMode,'tour');assert.equal(t.armRun,null);
console.log('Manual travel retains control while test completes.');

// Manual navigation must also survive a cloud pipeline finishing.
t.activate('cloudsend');frame(30);t.renderer.domElement.fire('wheel',{deltaY:180});frame(300);
assert.equal(t.cameraMode,'tour');assert.equal(t.cloudRun,null);assert.equal(t.cloudPacket.visible,false);
console.log('Manual travel retains control while cloud run completes.');
