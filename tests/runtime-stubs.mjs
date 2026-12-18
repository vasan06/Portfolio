import * as THREE from '../web-preview/node_modules/three/build/three.module.js';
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
 constructor(camera){this.camera=camera;this.target=new THREE.Vector3();this.mouseButtons={};this.touches={};}
 addEventListener(){}update(){this.camera.lookAt(this.target);this.camera.updateMatrixWorld(true);}
}
