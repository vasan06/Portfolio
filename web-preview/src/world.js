import * as THREE from 'three';
import { classes, classify, routePoint } from './sorter-math.js';
import { reelFinish } from './reel-math.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const $=id=>document.getElementById(id), stage=$('stage'), photo=$('photo'), status=$('status'), view=$('view'), spinBtn=$('spin'), sortBtn=$('sort'), resetBtn=$('reset'), scrub=$('scrub'), state=$('state');
let showPhoto=false,loaded=false,sorting=null;
function setView(on){showPhoto=on;photo.hidden=!on;stage.style.visibility=on?'hidden':'visible';view.textContent=on?'Live 3D':'Cycles render';spinBtn.disabled=on||!loaded||Boolean(sorting)||spinState.some(Boolean);sortBtn.disabled=on||!loaded||Boolean(sorting)||spinState.some(Boolean);resetBtn.disabled=on||!loaded;scrub.disabled=on||!loaded;}
view.onclick=()=>setView(!showPhoto);
let renderer;
try {renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}
catch(e){setView(true);view.disabled=true;status.textContent='WebGL unavailable — showing the Cycles render.';throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<680?1.25:1.5));renderer.setSize(stage.clientWidth,stage.clientHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;renderer.outputColorSpace=THREE.SRGBColorSpace;stage.append(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0xe4cbb0);scene.fog=new THREE.FogExp2(0xe4cbb0,.019);
const camera=new THREE.PerspectiveCamera(37,stage.clientWidth/stage.clientHeight,.1,100);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;controls.enableZoom=false;controls.minPolarAngle=.28;controls.maxPolarAngle=1.38;
const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(new RoomEnvironment(),.05).texture;scene.environmentIntensity=.93;
const gnd=new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.MeshStandardMaterial({color:0xc6a98b,roughness:.73}));gnd.rotation.x=-Math.PI/2;gnd.position.y=-.03;gnd.receiveShadow=true;scene.add(gnd);
scene.add(new THREE.HemisphereLight(0xffedd9,0xa19280,1.8));
const key=new THREE.DirectionalLight(0xffd6a7,2.7);key.position.set(0,11,8);key.castShadow=true;key.shadow.mapSize.set(innerWidth<680?1024:2048,innerWidth<680?1024:2048);key.shadow.camera.left=-11;key.shadow.camera.right=11;key.shadow.camera.top=8;key.shadow.camera.bottom=-8;key.shadow.camera.near=.1;key.shadow.camera.far=26;key.shadow.bias=-.00018;key.shadow.normalBias=.022;scene.add(key);
const fill=new THREE.DirectionalLight(0xe3f3ff,1.25);fill.position.set(5,5,5);scene.add(fill);
const rim=new THREE.DirectionalLight(0xffd7af,1.65);rim.position.set(2,7,-6);scene.add(rim);
function stoneTex(){const c=document.createElement('canvas');c.width=c.height=512;const q=c.getContext('2d'),im=q.createImageData(512,512);let s=232;
for(let i=0;i<im.data.length;i+=4){s=(s*1664525+1013904223)>>>0;const z=174+((s>>>24)/255)*63;im.data[i]=z;im.data[i+1]=z*.81;im.data[i+2]=z*.61;im.data[i+3]=255;}q.putImageData(im,0,0);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(3,3);return tex;}
const stone=stoneTex();
const manifest=window.MODULE, line=new THREE.CatmullRomCurve3(manifest.path.map(([x,y,z])=>new THREE.Vector3(x,z,-y)),false,'centripetal');
const originPos=new THREE.Vector3(-2,10.2,18.8), originTarget=new THREE.Vector3(3.9,1.05,0);
const tourCam=new THREE.CatmullRomCurve3([originPos,new THREE.Vector3(-6.2,4.65,7.6),new THREE.Vector3(-1.8,3.9,7.6),new THREE.Vector3(4.6,4.5,7.0),new THREE.Vector3(8.0,5.0,8.5),new THREE.Vector3(12.5,4.4,8.3)],false,'centripetal');
const tourTarget=new THREE.CatmullRomCurve3([originTarget,new THREE.Vector3(-2.15,1.3,.1),new THREE.Vector3(-.6,.9,1.0),new THREE.Vector3(2.8,.75,.65),new THREE.Vector3(8.53,1.55,-.30),new THREE.Vector3(9.8,1.24,-.20)],false,'centripetal');
const info=[
 [
  ['ABOUT','Keerthivasan R','Software Systems student','PSG College of Arts & Science'],
  ['BUILD','Building what I find missing','Software projects & automation','Turning practical ideas into tools'],
  ['FOCUS','Software engineering','Systems design • problem solving','Learn by building'],
  ['MINDSET','Experiment. Learn. Improve.','Explore how systems work','Build and refine practical solutions']
 ],
 [
  ['EDUCATION','MSc Software Systems','Integrated postgraduate degree','PSG College of Arts & Science'],
  ['PSG CAS','PSG College of Arts & Science','Coimbatore, Tamil Nadu','Software Systems programme'],
  ['2023–28','2023–2028','Integrated master’s programme','Pre-final year student'],
  ['SYSTEMS','Software Systems','Programming • databases • IoT','Theory applied through projects']
 ],
 [
  ['EXPERIENCE','SoftMania Technologies','Associate Software Engineer Intern','June – September 2026'],
  ['CLOUD','Zoom Live Sessions','API Gateway • AWS Lambda','Zoom API integration'],
  ['SYSTEMS','Production integration','Next.js • Lambda • Zoom API','DynamoDB'],
  ['DELIVERY','Production feature delivery','Eligibility • retry mechanism','Dynamic session scheduling']
 ]
];
let sorterPacket, sorterGate, sampleIndex=0;
let model,packet,packetScale,hinge,lid,readoutLabel,drag=false,cameraMove=true,progress=0,wanted=0,focus=0,focusWanted=0,open=0,openWanted=0,selected=0,activeSpin=0,clock=new THREE.Clock();
const reels=[null,null,null],spinState=[null,null,null],face=[0,0,0],hitTargets=[];
const textureCanvas=document.createElement('canvas');textureCanvas.width=1280;textureCanvas.height=720;const ctx=textureCanvas.getContext('2d');const readoutTex=new THREE.CanvasTexture(textureCanvas);readoutTex.colorSpace=THREE.SRGBColorSpace;
function wrapText(c,text,x,y,max,lineHeight){
 let line='',yy=y;for(const part of text.split(' ')){const test=line?line+' '+part:part;if(c.measureText(test).width>max&&line){c.fillText(line,x,yy);line=part;yy+=lineHeight;}else line=test;}if(line)c.fillText(line,x,yy);return yy+lineHeight;
}
function updateReadout(){
 const e=info[selected][face[selected]];ctx.fillStyle='#ede2c7';ctx.fillRect(0,0,1280,720);
 ctx.strokeStyle='#9a7950';ctx.lineWidth=7;ctx.strokeRect(23,23,1234,674);
 ctx.fillStyle=['#246b9a','#2e846b','#a44432'][selected];ctx.font='bold 60px Arial';ctx.textBaseline='top';ctx.fillText(e[0],69,52);
 ctx.fillStyle='#27342d';ctx.font='bold 73px Arial';let y=wrapText(ctx,e[1],69,160,1120,87);
 ctx.fillStyle='#4d574d';ctx.font='48px Arial';y=wrapText(ctx,e[2],69,y+23,1120,63);wrapText(ctx,e[3],69,y+14,1120,63);readoutTex.needsUpdate=true;
 state.textContent=e[0]+' · '+e[1];state.title=e.slice(1).join(' — ');
}
function attachReadout(){
 if(!hinge)return;
 readoutLabel=new THREE.Mesh(new THREE.PlaneGeometry(1.36,.73),new THREE.MeshBasicMaterial({map:readoutTex,toneMapped:false,side:THREE.FrontSide}));
 readoutLabel.rotation.x=-Math.PI/2;readoutLabel.position.set(0,.076,-.44);readoutLabel.visible=false;hinge.add(readoutLabel);updateReadout();
}
function setCamera(t){
 const a=tourCam.getPoint(t),b=tourTarget.getPoint(t);const k=Math.max(1,1.13/camera.aspect);a.copy(b.clone().add(a.sub(b).multiplyScalar(k)));
 if(focus>.001){const tar=new THREE.Vector3(2.55,1.14,.25),pos=new THREE.Vector3(4.1,3.0,5.5);const f=Math.max(1,.85/camera.aspect);pos.copy(tar.clone().add(pos.sub(tar).multiplyScalar(f)));a.lerp(pos,focus);b.lerp(tar,focus);}
 return {a,b};
}
let {a,b}=setCamera(0);camera.position.copy(a);controls.target.copy(b);controls.update();
function travel(n){wanted=THREE.MathUtils.clamp(n,0,1);cameraMove=true;focusWanted=0;openWanted=0;}
scrub.oninput=()=>travel(Number(scrub.value)/100);renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();travel(wanted+e.deltaY*.0012);},{passive:false});
controls.addEventListener('start',()=>{drag=true;cameraMove=false;});controls.addEventListener('end',()=>{drag=false;});
function openInfo(index){selected=index;updateReadout();openWanted=1;focusWanted=1;cameraMove=true;}
function spinOne(index,target=null,token=0){
 if(!loaded||spinState[index])return;
 const r=reels[index];if(!r)return;let next=target??((face[index]+1+Math.floor(Math.random()*3))%4);
 const start=r.rotation.x;const finish=reelFinish(start,next,index);
 spinState[index]={elapsed:0,duration:1.35+index*.31,start,finish,next,token};
 openWanted=0;focusWanted=0;cameraMove=true;state.textContent='Reels spinning…';spinBtn.disabled=true;sortBtn.disabled=true;
}
function spinAll(){if(!loaded||sorting||spinState.some(Boolean))return;activeSpin++;const token=activeSpin;selected=0;for(let k=0;k<3;k++)spinOne(k,null,token);}
function selectReel(index){if(sorting||spinState.some(Boolean))return;activeSpin++;selected=index;spinOne(index,null,activeSpin);}
spinBtn.onclick=spinAll;
const vec=([x,y,z])=>new THREE.Vector3(x,z,-y);
function sortSample(index=null){
 if(!loaded||sorting||!sorterPacket||spinState.some(Boolean))return;
 const category=index??classify(sampleIndex++);
 const c=classes[category];
 sorterPacket.material.color.setHex(c.color);
 sorterPacket.position.copy(vec(manifest.routes[category][0]));
 sorting={category,elapsed:0,duration:2.1};
 sortBtn.disabled=true;spinBtn.disabled=true;openWanted=0;focusWanted=0;wanted=.86;cameraMove=true;
 state.textContent='Classifying '+c.name.toLowerCase()+' sample…';
}
sortBtn.onclick=()=>sortSample();

resetBtn.onclick=()=>{
 if(!loaded)return;activeSpin++;for(let k=0;k<3;k++){spinState[k]=null;face[k]=0;reels[k].rotation.x=0;}
 sorting=null;sampleIndex=0;if(sorterPacket){sorterPacket.position.copy(vec(manifest.sorter.hopper_center));sorterPacket.material.color.setHex(0x42b69a);}sortBtn.disabled=showPhoto;openWanted=0;focusWanted=0;wanted=0;cameraMove=true;selected=0;updateReadout();state.textContent='About · Education · Experience';spinBtn.disabled=false;
}
const ray=new THREE.Raycaster(),p=new THREE.Vector2();let down=null;
function hitAt(e){const q=renderer.domElement.getBoundingClientRect();p.set((e.clientX-q.left)/q.width*2-1,-(e.clientY-q.top)/q.height*2+1);ray.setFromCamera(p,camera);return ray.intersectObjects(hitTargets,true)[0];}
function searchAction(o){while(o){if(o.userData.action)return o.userData.action;o=o.parent;}return null;}
renderer.domElement.addEventListener('pointerdown',e=>down={x:e.clientX,y:e.clientY});
renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>7||!loaded)return;const h=hitAt(e);const action=h&&searchAction(h.object);if(action==='sort')sortSample();else if(action?.startsWith('class'))sortSample(Number(action.slice(5)));else if(action==='spin')spinAll();else if(action?.startsWith('reel'))selectReel(Number(action.slice(4)));else if(action==='readout'){if(openWanted){openWanted=0;focusWanted=0;cameraMove=true;}else openInfo(selected);}});
renderer.domElement.addEventListener('pointermove',e=>{if(!drag&&loaded)renderer.domElement.style.cursor=hitAt(e)?'pointer':'grab';});
addEventListener('resize',()=>{camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix();renderer.setSize(stage.clientWidth,stage.clientHeight);cameraMove=true;});
const bytes=Uint8Array.from(atob(window.MODEL_B64),c=>c.charCodeAt(0));new GLTFLoader().parse(bytes.buffer,'',gltf=>{
 model=gltf.scene;model.traverse(o=>{
  if(o.isMesh){
   o.castShadow=true;o.receiveShadow=true;const m=o.material,n=m.name.toLowerCase();
   if(n.includes('sandstone')){m.color.set(0xe1c097);m.roughness=.75;const pos=o.geometry.attributes.position;if(!o.geometry.attributes.uv){const uv=[];for(let i=0;i<pos.count;i++)uv.push(pos.getX(i)*.2,pos.getZ(i)*.2+pos.getY(i)*.2);o.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));}m.map=stone;m.bumpMap=stone;m.bumpScale=.022;}
   if(n.includes('optical borosilicate')){m.transmission=0;m.transparent=true;m.opacity=.20;m.depthWrite=false;m.color.set(0xd9eef4);m.roughness=.09;o.castShadow=false;}
   if(n.includes('conduit glass')){m.transmission=0;m.transparent=true;m.opacity=.30;m.depthWrite=false;m.color.set(0xa8d7f1);m.roughness=.1;o.castShadow=false;}
   if(n.includes('emissive')||n.includes('signal white')){m.emissive.set(0x2998ff);m.emissiveIntensity=2.0;m.toneMapped=false;}
  }
  const match=o.name.match(/^REEL_([123])$/);if(match){const k=Number(match[1])-1;reels[k]=o;o.userData.action='reel'+k;hitTargets.push(o);}
  if(o.name.startsWith('SELECT_ABOUT')){o.userData.action='reel0';hitTargets.push(o);}if(o.name.startsWith('SELECT_EDU')){o.userData.action='reel1';hitTargets.push(o);}if(o.name.startsWith('SELECT_WORK')){o.userData.action='reel2';hitTargets.push(o);}
  if(o.name.startsWith('SPIN_CONTROL')){o.userData.action='spin';hitTargets.push(o);}
  if(o.name==='READOUT_HINGE'){hinge=o;o.userData.action='readout';hitTargets.push(o);}
  if(o.name==='READOUT_LID_LABEL')lid=o;
  if(o.name==='DATA_PACKET'){packet=o;packetScale=o.scale.clone();}
  if(o.name==='SORTER_PACKET'){sorterPacket=o;sorterPacket.material=o.material.clone();}
  if(o.name==='SORTER_GATE')sorterGate=o;
  if(o.name.startsWith('SORT_CONTROL')||o.name.startsWith('Sort_switch_engraving')||o.name.startsWith('Sort switch engraving')){o.userData.action='sort';hitTargets.push(o);}
  for(let i=0;i<classes.length;i++)if(o.name.includes('Tray')&&o.name.includes(classes[i].name)){o.userData.action='class'+i;hitTargets.push(o);}

 });scene.add(model);attachReadout();
 if(reels.some(r=>!r)||!hinge||!sorterPacket||!sorterGate)throw new Error('Missing required world mechanism nodes.');
 loaded=true;status.textContent='';spinBtn.disabled=false;sortBtn.disabled=false;resetBtn.disabled=false;scrub.disabled=false;state.textContent='About · Education · Experience';
},err=>{status.textContent='3D asset failed to load. Switch to Cycles render.';console.error(err);});
function ease(t){return 1-Math.pow(1-t,3);}
let samples=0,seconds=0;
function frame(){
 requestAnimationFrame(frame);const realDt=clock.getDelta(),dt=Math.min(realDt,.05),s=1-Math.exp(-8*dt);let finished=false;
 for(let k=0;k<3;k++){
 const st=spinState[k];if(!st)continue;st.elapsed+=dt;const t=Math.min(st.elapsed/st.duration,1);reels[k].rotation.x=st.start+(st.finish-st.start)*ease(t);
 if(t===1){face[k]=st.next;reels[k].rotation.x=-face[k]*Math.PI/2;spinState[k]=null;finished=true;}
 }
 if(sorting){
  sorting.elapsed+=dt;
  const t=Math.min(1,sorting.elapsed/sorting.duration);
  sorterPacket.position.copy(vec(routePoint(manifest.routes[sorting.category],t)));
  if(t===1){const c=classes[sorting.category];state.textContent=c.name+' · '+c.skills;sorting=null;sortBtn.disabled=showPhoto;spinBtn.disabled=showPhoto;}
 }
 if(finished&&!spinState.some(Boolean)){spinBtn.disabled=showPhoto;sortBtn.disabled=showPhoto;openInfo(selected);}
 progress=THREE.MathUtils.lerp(progress,wanted,s);focus=THREE.MathUtils.lerp(focus,focusWanted,s);open=THREE.MathUtils.lerp(open,openWanted,s);
 if(Math.abs(progress-wanted)<.001)progress=wanted;
 if(hinge){hinge.rotation.x=open*1.38;if(readoutLabel)readoutLabel.visible=open>.045;if(lid)lid.visible=open<.045;}
 if(packet){const t=Math.min(progress*.975+.010,.999);packet.position.copy(line.getPoint(t));packet.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),line.getTangent(t));packet.scale.copy(packetScale).multiplyScalar(1+.07*Math.sin(clock.elapsedTime*5));}
 if(cameraMove&&!drag){const {a,b}=setCamera(progress);camera.position.lerp(a,s);controls.target.lerp(b,s);if(camera.position.distanceTo(a)<.008&&controls.target.distanceTo(b)<.008&&Math.abs(focus-focusWanted)<.003&&progress===wanted)cameraMove=false;}
 scrub.value=Math.round(progress*100);controls.update();if(!showPhoto){renderer.render(scene,camera);samples++;seconds+=realDt;if(seconds>=2){window.worldMetrics={fps:Math.round(samples/seconds),triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls};samples=0;seconds=0;}}
}
frame();

