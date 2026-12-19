import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {reelFinish} from './reel-math.js';
import {COLORS,PORTFOLIO,makeDrawBag} from './route-logic.js';
import {CLOUD_STAGES,CLOUD_COLORS,beginCloud,advanceCloud} from './cloud-flow.js';
import {ARM_STAGES,ARM_COLORS,setupArm,resetArmPose,startArmRun,advanceArm,updateArmLamps} from './arm-motion.js';
const stage=document.querySelector('#stage'),fallback=document.querySelector('#fallback'),status=document.querySelector('#status');
const manifest=window.MODULE, V=([x,y,z])=>new THREE.Vector3(x,z,-y);
const clamp=THREE.MathUtils.clamp, lerp=THREE.MathUtils.lerp, smooth=t=>t*t*(3-2*t);
const setStatus=msg=>{status.textContent=msg;};
let renderer;
try {renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false});}
catch(err){fallback.hidden=false;setStatus('WebGL is unavailable in this viewer. Open the downloaded HTML in Chrome or Edge to interact.');throw err;}
renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.15:1.35));
renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.09;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;stage.appendChild(renderer.domElement);
renderer.domElement.setAttribute('tabindex','0');renderer.domElement.setAttribute('aria-label','Scroll to travel. Drag to orbit. Shift-scroll or pinch to zoom. Click physical controls.');
let scene=new THREE.Scene();scene.background=new THREE.Color(0xe1c5a5);scene.fog=new THREE.FogExp2(0xe1c5a5,.009);
const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(new RoomEnvironment(),.06).texture;scene.environmentIntensity=1.10;
const camera=new THREE.PerspectiveCamera(38,innerWidth/innerHeight,.08,160);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.10;controls.enablePan=true;controls.enableZoom=true;controls.zoomSpeed=.9;controls.minDistance=1.75;controls.maxDistance=58;controls.minPolarAngle=.12;controls.maxPolarAngle=1.48;controls.enableRotate=true;
controls.mouseButtons.LEFT=THREE.MOUSE.ROTATE;controls.mouseButtons.RIGHT=THREE.MOUSE.PAN;
controls.touches.ONE=THREE.TOUCH.ROTATE;controls.touches.TWO=THREE.TOUCH.DOLLY_PAN;
// Consistent tactile luminous environment. Studio shadows shift with the active area.
const fcan=document.createElement('canvas');fcan.width=fcan.height=512;const fc=fcan.getContext('2d');
const gr=fc.createRadialGradient(250,225,5,256,256,350);gr.addColorStop(0,'#f8e9d6');gr.addColorStop(.5,'#d9b997');gr.addColorStop(1,'#af8c6e');fc.fillStyle=gr;fc.fillRect(0,0,512,512);
const ft=new THREE.CanvasTexture(fcan);ft.colorSpace=THREE.SRGBColorSpace;
const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0xffffff,map:ft,roughness:.86}));floor.rotation.x=-Math.PI/2;floor.position.set(15,-.055,-3);floor.receiveShadow=true;scene.add(floor);
scene.add(new THREE.HemisphereLight(0xfff3df,0xac927a,1.7));
const key=new THREE.DirectionalLight(0xffd8aa,2.9);key.castShadow=true;key.shadow.mapSize.set(innerWidth<700?1024:2048,innerWidth<700?1024:2048);
Object.assign(key.shadow.camera,{left:-16,right:16,top:11,bottom:-11,near:.1,far:50});key.shadow.normalBias=.016;key.shadow.bias=-.00016;scene.add(key,key.target);
const fill=new THREE.DirectionalLight(0xe1efff,1.36),rim=new THREE.DirectionalLight(0xffd7aa,1.48);scene.add(fill,fill.target,rim,rim.target);
const T=new THREE.Vector3();
function lighting(center,dt){T.set(center.x,1.25,center.z);const a=1-Math.exp(-3*dt);
 key.target.position.lerp(T,a);key.position.lerp(T.clone().add(new THREE.Vector3(-8,16,12)),a);
 fill.target.position.lerp(T,a);fill.position.lerp(T.clone().add(new THREE.Vector3(8,10,8)),a);
 rim.target.position.lerp(T,a);rim.position.lerp(T.clone().add(new THREE.Vector3(1,14,-9)),a);
}
function stoneTex(){const c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d'),im=q.createImageData(256,256);let s=232;
 for(let i=0;i<im.data.length;i+=4){s=(s*1664525+1013904223)>>>0;const z=181+((s>>>24)/255)*51;im.data[i]=z;im.data[i+1]=z-15;im.data[i+2]=z-32;im.data[i+3]=255;}q.putImageData(im,0,0);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(3,3);return tex;}
const stone=stoneTex();
const shots=[
 {p:0.0,look:[13.0,2.7,-2.8],off:[-1.3,19.0,40.0],fov:38},
 {p:0.1022,look:[-1.15,3.40,.15],off:[-3.6,4.1,10.4],fov:36},
 {p:0.1971,look:[4.7,2.48,.30],off:[-1.1,3.6,7.8],fov:38},
 {p:0.2847,look:[7.85,1.12,.0],off:[-3.2,3.45,8.5],fov:38},
 {p:0.3723,look:[13.05,1.75,0.6],off:[-.4,6.3,14.0],fov:36},
 {p:0.4453,look:[13.12,2.15,.47],off:[0,4.3,10.5],fov:38},
 {p:0.511,look:[19.4,1.30,.03],off:[-2.6,4.0,8.0],fov:38},
 {p:0.584,look:[20.4,2.80,-3.1],off:[-2.0,4.1,8.1],fov:38},
 {p:0.6643,look:[25.35,4.18,-7.0],off:[-2.0,6.5,13.5],fov:38},
 {p:0.73,look:[25.45,4.42,-7.0],off:[.3,4.4,11.0],fov:37},
 {p:.80,look:[31.55,4.5,-11.6],off:[3.7,4.8,9.0],fov:38},
 {p:.89,look:[25.0,7.0,-16.18],off:[.9,7.0,16.0],fov:39},
 {p:1,look:[24.1,7.25,-16.2],off:[-1.2,5.5,14.0],fov:38}
];
function shot(t){let i=0;while(i<shots.length-2&&t>shots[i+1].p)i++;const a=shots[i],b=shots[i+1],k=smooth(clamp((t-a.p)/(b.p-a.p),0,1));
 const target=new THREE.Vector3(...a.look).lerp(new THREE.Vector3(...b.look),k),offset=new THREE.Vector3(...a.off).lerp(new THREE.Vector3(...b.off),k);
 offset.multiplyScalar(Math.max(.86,1.67/camera.aspect));return {target,pos:target.clone().add(offset),fov:lerp(a.fov,b.fov,k)};
}
const startProgress=.94; // The approved preview opens at the new portion.
const opening=shot(startProgress);camera.position.copy(opening.pos);camera.fov=opening.fov;camera.updateProjectionMatrix();controls.target.copy(opening.target);controls.update();lighting(opening.target,1);
let wanted=startProgress,progress=startProgress,cameraMode='tour',manual=false,ready=false,draw=null,lastStation=-1,selectedPage=0,stationOpen=-1,displayRaise=0,displayWanted=0;
let arm,armRun=null,armPanel=-1,armReading=null,armCount=0;
const armCenters=manifest.arm.stages.map(V);
let cloudPanelIndex=-1,cloudRun=null,cloudPacket,cloudGear,cloudActive=-1,cloudLamps=[];
let packet,signal,model,hinge,reels=[null,null,null],face=[0,0,0],spins=[null,null,null],lid,readoutLabel,identitySelected=0,idOpen=0,idWanted=0;
const routes=manifest.routes.map(r=>new THREE.CatmullRomCurve3(r.map(V),false,'centripetal'));
const centers=manifest.station_centers.map(V);
const cloudCenters=manifest.cloud.stages.map(V),cloudAnchors=manifest.cloud.anchors.map(V);
const cloudSegments=manifest.cloud.segments.map(r=>new THREE.CatmullRomCurve3(r.map(V),false,'centripetal'));
const signalPath=new THREE.CatmullRomCurve3(manifest.path.map(V),false,'centripetal');
const bag=makeDrawBag();
const targets=[];const raycaster=new THREE.Raycaster();const ndc=new THREE.Vector2();
function mark(o,a){o.userData.action=a;targets.push(o);}
const proxyMaterial=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false});
function proxy(a,center,size){const o=new THREE.Mesh(new THREE.BoxGeometry(...size),proxyMaterial);o.position.copy(center);o.userData.proxy=true;scene.add(o);mark(o,a);return o;}
// Physical glass display attached to the selected station. Only one opens at once.
const display=new THREE.Group();display.visible=false;
const displayFrame=new THREE.Mesh(new THREE.BoxGeometry(2.77,1.65,.16),new THREE.MeshStandardMaterial({color:0xc8a061,metalness:.69,roughness:.30}));
display.add(displayFrame);
const canvas=document.createElement('canvas');canvas.width=1360;canvas.height=820;const ctx=canvas.getContext('2d');
const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const screen=new THREE.Mesh(new THREE.PlaneGeometry(2.58,1.48),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));screen.position.z=.086;display.add(screen);mark(screen,'panel');
const edge=new THREE.Mesh(new THREE.BoxGeometry(2.64,1.54,.035),new THREE.MeshStandardMaterial({color:0x35342b,metalness:.36,roughness:.3}));edge.position.z=.059;display.add(edge);
const stem=new THREE.Mesh(new THREE.CylinderGeometry(.055,.085,.68,16),new THREE.MeshStandardMaterial({color:0xb58b47,metalness:.72,roughness:.25}));stem.position.y=-1.04;display.add(stem);
const nextKnob=new THREE.Mesh(new THREE.CylinderGeometry(.105,.105,.065,24),new THREE.MeshStandardMaterial({color:0xe3bf86,metalness:.6,roughness:.25}));nextKnob.rotation.x=Math.PI/2;nextKnob.position.set(1.22,-.64,.126);display.add(nextKnob);mark(nextKnob,'panel');
scene.add(display);
function wrap(c,str,x,y,w,lh){let l='',yy=y;for(const word of str.split(' ')){let test=l?l+' '+word:word;if(c.measureText(test).width>w&&l){c.fillText(l,x,yy);l=word;yy+=lh;}else l=test;}if(l)c.fillText(l,x,yy);return yy+lh;}
function drawScreen(){
 if(stationOpen<0&&cloudPanelIndex<0&&armPanel<0)return;
 const isArm=armPanel>=0,isCloud=cloudPanelIndex>=0;const item=isArm?ARM_STAGES[armPanel]:isCloud?CLOUD_STAGES[cloudPanelIndex]:PORTFOLIO[stationOpen],p=isArm&&armPanel===5&&armReading!==null?['SIMULATED SENSOR RESULT','Analog sample: '+armReading,'Status: '+(armReading<250?'LOW / GREEN':armReading<400?'MODERATE / AMBER':'HIGH / RED'),'Click RUN AGAIN to test another value']:item.pages[selectedPage],col=isArm?ARM_COLORS[armPanel]:isCloud?CLOUD_COLORS[cloudPanelIndex]:COLORS[stationOpen];
 ctx.fillStyle='#f9f4e9';ctx.fillRect(0,0,1360,820);
 ctx.fillStyle=col;ctx.fillRect(0,0,22,820);
 ctx.fillStyle='#605648';ctx.font='600 49px Arial';ctx.textBaseline='top';ctx.fillText(item.title.toUpperCase(),65,40,1215);
 ctx.fillStyle='#302d29';ctx.font='700 70px Arial';let y=wrap(ctx,p[0],65,136,1215,79)+27;
 ctx.fillStyle='#695d4f';ctx.font='48px Arial';
 for(const line of p.slice(1))y=wrap(ctx,line,65,y,1210,59)+20;
 ctx.strokeStyle='#d8c7a8';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(65,704);ctx.lineTo(1295,704);ctx.stroke();
 ctx.fillStyle=col;ctx.font='bold 39px Arial';ctx.fillText(isArm||isCloud?'RUN AGAIN':'REDRAW',65,739);
 ctx.fillStyle='#665547';ctx.font='bold 37px Arial';ctx.textAlign='center';ctx.fillText(isArm?(armPanel+1)+' / 6':isCloud?(cloudPanelIndex+1)+' / 5':stationOpen===5&&selectedPage===0?'OPEN GITHUB':(selectedPage+1)+' / '+item.pages.length,680,740);
 ctx.textAlign='right';ctx.fillText(isArm||isCloud?'NEXT STAGE  ›':'NEXT  ›',1288,740);ctx.textAlign='left';tex.needsUpdate=true;
}
function openStation(i){armPanel=-1;cloudPanelIndex=-1;stationOpen=i;selectedPage=0;displayWanted=1;display.visible=true;display.position.copy(centers[i]).add(new THREE.Vector3(0,.45,-.34));displayRaise=0;drawScreen();}
function closeStation(){displayWanted=0;}
function showCloud(i){armPanel=-1;cloudPanelIndex=i;stationOpen=-1;selectedPage=0;displayWanted=1;display.visible=true;displayRaise=0;drawScreen();}
function openCloud(i){
 if(!ready)return;stopArm();cloudRun=null;draw=null;packet.visible=false;cloudActive=i;cloudPacket.visible=false;idWanted=0;manual=false;cameraMode='cloudstage';wanted=progress=.68;showCloud(i);
}
function startCloud(){
 if(!ready)return;stopArm();draw=null;packet.visible=false;idWanted=0;closeStation();cloudPanelIndex=-1;display.visible=false;displayRaise=0;cloudRun=beginCloud();cloudActive=0;cloudPacket.position.copy(cloudAnchors[0]);cloudPacket.visible=true;cameraMode='cloudrun';manual=false;wanted=progress=.68;
}

function stopArm(){if(armRun&&arm)resetArmPose(arm);armRun=null;if(armPanel>=0){armPanel=-1;displayWanted=0;display.visible=false;}if(arm)arm.signal.visible=false;}
function openArm(i){if(!ready)return;if(armRun)resetArmPose(arm);draw=null;cloudRun=null;packet.visible=false;cloudPacket.visible=false;idWanted=0;armRun=null;arm.signal.visible=false;cloudPanelIndex=-1;stationOpen=-1;selectedPage=0;armPanel=i;displayWanted=1;display.visible=true;displayRaise=0;manual=false;cameraMode='armstage';wanted=progress=.94;drawScreen();}
function runArm(){if(!ready||!arm)return;draw=null;cloudRun=null;packet.visible=false;cloudPacket.visible=false;idWanted=0;closeStation();display.visible=false;stationOpen=-1;cloudPanelIndex=-1;armPanel=-1;armRun=startArmRun(arm,armCount++);armReading=null;manual=false;cameraMode='armrun';wanted=progress=.94;}
const idInfo=[
 [['ABOUT','Keerthivasan R','MSc Software Systems · PSG CAS','Building what I find missing'],['BUILD','Software systems student','Practical projects & automation','Learning by building'],['FOCUS','Software engineering','Backend development · Systems','Problem solving'],['MINDSET','Experiment. Learn. Improve.','Develop practical tools','Continuous improvement']],
 [['EDUCATION','MSc Software Systems','PSG College of Arts & Science','Integrated degree · 2023–2028'],['PSG CAS','Coimbatore','Postgraduate integrated program','Software Systems'],['2023–28','2023–2028','Pre-final year student','Software Systems'],['SYSTEMS','Software Systems','Programming · Databases · IoT','Applied project work']],
 [['EXPERIENCE','SoftMania Technologies','Associate Software Engineer Intern','Jun–Sep 2026'],['CLOUD','Zoom Live Sessions','API Gateway · Lambda','Zoom API · DynamoDB'],['SYSTEMS','Production integration','Next.js → Lambda → Zoom','DynamoDB'],['DELIVERY','Production feature delivery','Eligibility · Retry mechanism','Dynamic session scheduling']]
];
const ic=document.createElement('canvas');ic.width=1280;ic.height=720;const ix=ic.getContext('2d');const it=new THREE.CanvasTexture(ic);it.colorSpace=THREE.SRGBColorSpace;
function identityScreen(){const v=idInfo[identitySelected][face[identitySelected]];ix.fillStyle='#eae0cc';ix.fillRect(0,0,1280,720);ix.textBaseline='top';ix.fillStyle='#246a92';ix.font='bold 62px Arial';ix.fillText(v[0],60,45);ix.fillStyle='#282e2a';ix.font='bold 72px Arial';let y=wrap(ix,v[1],60,155,1150,80)+25;ix.fillStyle='#584f45';ix.font='48px Arial';y=wrap(ix,v[2],60,y,1150,65)+13;wrap(ix,v[3],60,y,1150,65);it.needsUpdate=true;}
function spin(index=null){
 if(spins.some(Boolean)||draw)return;stopArm();cloudRun=null;if(cloudPacket)cloudPacket.visible=false;closeStation();idWanted=0;cameraMode='identity';wanted=progress=.1022;manual=false;
 const ii=index===null?[0,1,2]:[index];identitySelected=ii[0];
 for(const k of ii){const r=reels[k];if(!r)continue;const next=(face[k]+1+Math.floor(Math.random()*3))%4;spins[k]={start:r.rotation.x,finish:reelFinish(r.rotation.x,next,k),next,elapsed:0,duration:1.25+k*.25};}
}
function startDraw(i=null){
 if(!ready)return;
 stopArm();cloudRun=null;if(cloudPacket)cloudPacket.visible=false;const choice=i===null?bag.draw():bag.choose(i);lastStation=choice;wanted=progress=.43;
 closeStation();idWanted=0;cameraMode='draw';manual=false;
 draw={id:choice,phase:'lead',elapsed:0,duration:Math.max(2.5,routes[choice].getLength()*.49)};
 packet.visible=false;packet.material.color.set(COLORS[choice]);packet.material.emissive.set(COLORS[choice]);packet.material.emissiveIntensity=.23;
}
function getFocus(anchor,off,fov=39){const s=Math.max(.82,1.38/camera.aspect);return {target:anchor,pos:anchor.clone().add(new THREE.Vector3(...off).multiplyScalar(s)),fov};}
function updateCamera(dt){
 let desired;
 if(cameraMode==='tour'){progress=lerp(progress,wanted,1-Math.exp(-7*dt));desired=shot(progress);}
 else if(cameraMode==='identity'){desired=getFocus(new THREE.Vector3(-1.1,3.6,.05),[-2.7,3.4,9.0],36);}
 else if(cameraMode==='idreadout'){desired=getFocus(new THREE.Vector3(2.67,3.36,.35),[1.3,2.1,5.1],36);}
 else if(cameraMode==='draw'&&draw){
  if(draw.phase==='lead'){desired=getFocus(V(manifest.hopper).add(new THREE.Vector3(0,-.45,.3)),[0,2.35,7.5],38);}
  else {const u=clamp(draw.elapsed/draw.duration,0,1),p=routes[draw.id].getPointAt(u),t=routes[draw.id].getTangentAt(u);const target=p.clone().add(new THREE.Vector3(t.x*.38,.15,t.z*.22));desired=getFocus(target,[-t.x*.55,2.65,5.7],40);}
 }
 else if(cameraMode==='armrun'&&armRun){const focus=armRun.phase===0?new THREE.Vector3(21.55,7.4,-16.22):armRun.phase===1?armCenters[3].clone():armCenters[5].clone();desired=getFocus(focus,[-.35,3.6,8.9],38);}
 else if(cameraMode==='armstage'&&armPanel>=0){const p=armCenters[armPanel].clone().add(new THREE.Vector3(0,.90,.62));desired=getFocus(p,[.15,2.0,6.9],36);}
 else if(cameraMode==='cloudrun'&&cloudRun){const i=cloudRun.stage;const anchor=cloudRun.phase==='travel'?cloudPacket.position.clone().add(new THREE.Vector3(0,.57,-.62)):cloudCenters[i].clone();desired=getFocus(anchor,[-.25,2.65,6.6],38);}
 else if(cameraMode==='cloudstage'&&cloudPanelIndex>=0){const p=cloudCenters[cloudPanelIndex].clone().add(new THREE.Vector3(0,1.02,.46));desired=getFocus(p,[.15,2.2,6.45],35);}
 else if(cameraMode==='station'&&lastStation>=0){const p=centers[lastStation].clone().add(new THREE.Vector3(0,.79,-.2));desired=getFocus(p,[0,1.8,5.0],35);}
 if(desired&&!manual){const k=1-Math.exp(-5.7*dt);camera.position.lerp(desired.pos,k);controls.target.lerp(desired.target,k);camera.fov=lerp(camera.fov,desired.fov,k);camera.updateProjectionMatrix();}
 lighting(controls.target,dt);
}
function actionFor(o){
 for(let q=o;q;q=q.parent)if(q.userData.action)return q.userData.action;
 return null;
}
function hit(e){const r=renderer.domElement.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(ndc,camera);
 const hits=raycaster.intersectObjects(targets,true).filter(h=>{let o=h.object;while(o){if(!o.visible)return false;o=o.parent;}return true;});
 // Prioritize real physical surfaces over broad invisible tap hitboxes.
 for(const h of [...hits.filter(h=>!h.object.userData.proxy),...hits.filter(h=>h.object.userData.proxy)]){
   const a=actionFor(h.object);if(!a)continue;
   if(a==='panel'&&h.object===screen&&h.uv&&h.uv.y<.16){if(h.uv.x<.27)return armPanel>=0?'armrun':cloudPanelIndex>=0?'cloudsend':'redraw';if(h.uv.x>.68)return 'panel';if(stationOpen===5&&selectedPage===0)return 'github';}
   return a;
 }return null;}
function activate(a){
 if(!a||!ready)return;
 if(a==='armrun')runArm();
 else if(a.startsWith('arm:'))openArm(Number(a.split(':')[1]));
 else if(a==='cloudsend')startCloud();
 else if(a.startsWith('cloud:'))openCloud(Number(a.split(':')[1]));
 else if(a==='draw'||a==='redraw')startDraw();
 else if(a.startsWith('station:'))startDraw(Number(a.split(':')[1]));
 else if(a.startsWith('reel:'))spin(Number(a.split(':')[1]));
 else if(a==='spin')spin();
 else if(a==='identityReadout'){idWanted=idWanted>.5?0:1;identityScreen();cameraMode=idWanted?'idreadout':'identity';manual=false;}
 else if(a==='github'){window.open('https://github.com/vasan06','_blank','noopener,noreferrer');}
 else if(a==='panel'&&armPanel>=0&&displayWanted){openArm((armPanel+1)%6);}
 else if(a==='panel'&&cloudPanelIndex>=0&&displayWanted){openCloud((cloudPanelIndex+1)%5);}
 else if(a==='panel'&&stationOpen>=0&&displayWanted){selectedPage=(selectedPage+1)%PORTFOLIO[stationOpen].pages.length;drawScreen();}
}
let down=null,dragging=false,contactPointers=new Set(),lastHover=0;
renderer.domElement.addEventListener('pointerdown',e=>{contactPointers.add(e.pointerId);if(contactPointers.size===1){down={x:e.clientX,y:e.clientY,id:e.pointerId,touch:e.pointerType==='touch'};dragging=false;}else{down=null;manual=true;cameraMode='free';}});
renderer.domElement.addEventListener('pointermove',e=>{if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>6){dragging=true;manual=true;cameraMode='free';}const now=performance.now();if(dragging||now-lastHover>65){lastHover=now;renderer.domElement.style.cursor=!dragging&&ready&&hit(e)?'pointer':dragging?'grabbing':'grab';}});
renderer.domElement.addEventListener('pointerup',e=>{if(down&&down.id===e.pointerId){
 const dx=e.clientX-down.x,dy=e.clientY-down.y;
 if(!dragging&&Math.hypot(dx,dy)<9){const a=hit(e);if(a){manual=false;activate(a);}}
 else if(down.touch&&Math.abs(dy)>55&&Math.abs(dy)>1.65*Math.abs(dx)){cameraMode='tour';manual=false;closeStation();idWanted=0;wanted=clamp(wanted-dy*.0025,0,1);}
 }contactPointers.delete(e.pointerId);down=null;dragging=false;});
renderer.domElement.addEventListener('pointercancel',e=>{contactPointers.delete(e.pointerId);down=null;dragging=false;});
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
// Scroll is travel; Shift + scroll or Ctrl + scroll zooms. Pinch zoom is native OrbitControls.
// This capturing listener stops OrbitControls only for plain wheel, leaving zoom available.
renderer.domElement.addEventListener('wheel',e=>{if(e.shiftKey||e.ctrlKey||e.metaKey){manual=true;cameraMode='free';return;}e.preventDefault();e.stopImmediatePropagation();manual=false;cameraMode='tour';closeStation();idWanted=0;wanted=clamp(wanted+e.deltaY*.00086,0,1);},{passive:false,capture:true});
controls.addEventListener('change',()=>{if(dragging){manual=true;cameraMode='free';}});
window.addEventListener('keydown',e=>{
 if(e.key==='r'||e.key==='R'){if(progress>.76)runArm();else if(progress>.51)startCloud();else startDraw();return;}if(e.key==='Escape'){closeStation();idWanted=0;cameraMode='free';return;}
 if(['ArrowDown','ArrowUp','PageDown','PageUp'].includes(e.key)){e.preventDefault();cameraMode='tour';manual=false;closeStation();wanted=clamp(wanted+(['ArrowDown','PageDown'].includes(e.key)?.11:-.11),0,1);}
 if(e.key==='+'||e.key==='='||e.key==='-'){manual=true;cameraMode='free';camera.position.sub(controls.target).multiplyScalar(e.key==='-'?1.14:.88).add(controls.target);}
});
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.15:1.35));});
function actionFromName(name){
 let am=name.match(/^ARM_STAGE_(\d+)_/);if(am)return 'arm:'+am[1];if(/^ARM_(UPPER|FORE|WRIST)_/.test(name))return 'arm:0';if(/^ARM_RUN_/.test(name))return 'armrun';am=name.match(/^ARM_stage_(?:fascia|label)_(\d+)$/);if(am)return 'arm:'+([0,1,3,4,5][Number(am[1])]);if(/^ARM_GEAR_[AB]_/.test(name))return 'arm:4';if(/^ARM_LAMP_/.test(name))return 'arm:3';if(name==='ARM_PAYLOAD')return 'arm:1';
 let m=name.match(/^CLOUD_STAGE_(\d+)_/);if(m)return 'cloud:'+m[1];m=name.match(/^CLOUD_LAMP_(\d+)/);if(m)return 'cloud:'+m[1];if(name==='CLOUD_GEAR')return 'cloud:2';if(/^CLOUD_SEND_/.test(name)||/^CLOUD_REQUEST_TUBE_/.test(name))return 'cloudsend';m=name.match(/^STATION_(\d+)_/);if(m)return 'station:'+m[1];m=name.match(/^ROUTE_(\d+)/);if(m)return 'station:'+m[1];
 if(/^REDRAW_/.test(name))return 'redraw';if(/^DRAW_(?:CONTROL|HOPPER)/.test(name)||/^Hopperball/.test(name))return 'draw';
 m=name.match(/^REEL_([123])$/);if(m)return 'reel:'+(Number(m[1])-1);
 if(name.startsWith('SELECT_ABOUT'))return 'reel:0';if(name.startsWith('SELECT_EDU'))return 'reel:1';if(name.startsWith('SELECT_WORK'))return 'reel:2';if(name.startsWith('SPIN_CONTROL'))return 'spin';if(name==='READOUT_HINGE')return 'identityReadout';
 return null;
}
// Merge stationary geometry by material while retaining mechanism meshes and hit proxies.
function optimizeStatic(root){
 root.updateMatrixWorld(true);
 const bins=new Map(),remove=[];
 root.traverse(o=>{
  if(!o.isMesh||Array.isArray(o.material))return;
  for(let q=o;q;q=q.parent)if(/^REEL_[123]$/.test(q.name)||q.name==='READOUT_HINGE'||q.name==='DATA_PACKET')return;
  const a=actionFor(o);
  if(a)return; // preserve all interactive surfaces individually
  const geo=o.geometry;if(!geo.attributes.position)return;
  const k=o.material.uuid+'|'+Object.keys(geo.attributes).sort().join(',')+'|'+!!geo.index;
  if(!bins.has(k))bins.set(k,[]);bins.get(k).push(o);
 });
 for(const items of bins.values()){
   if(items.length<4)continue;
   let gs=items.map(o=>{let g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);return g;});
   let merged;try{merged=mergeGeometries(gs,false);}catch{}gs.forEach(g=>g.dispose());if(!merged)continue;
   const mesh=new THREE.Mesh(merged,items[0].material);mesh.castShadow=!mesh.material.transparent;mesh.receiveShadow=true;scene.add(mesh);items.forEach(o=>remove.push(o));
 }
 for(const o of remove)o.removeFromParent();
}
const bytes=Uint8Array.from(atob(window.MODEL_B64),c=>c.charCodeAt(0));
new GLTFLoader().parse(bytes.buffer,'',gltf=>{
 model=gltf.scene;scene.add(model);
 model.traverse(o=>{
  const a=actionFromName(o.name);if(a)mark(o,a);
  if(o.isMesh){
   o.castShadow=true;o.receiveShadow=true;
   const m=o.material,n=m.name.toLowerCase();
   if(n.includes('sandstone')){m.color.set(0xe2c39b);m.roughness=.76;const p=o.geometry.attributes.position;
     if(!o.geometry.attributes.uv){let uv=[];for(let i=0;i<p.count;i++)uv.push(p.getX(i)*.16,p.getZ(i)*.16+p.getY(i)*.16);o.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));}
     m.map=stone;m.bumpMap=stone;m.bumpScale=.018;}
   if(n.includes('mint optical glass')||n.includes('amber optical glass')){m.transmission=0;m.transparent=true;m.opacity=.39;m.depthWrite=false;m.roughness=.13;o.castShadow=false;}
   if(n.includes('optical borosilicate')||n.includes('conduit glass')){m.transmission=0;m.transparent=true;m.opacity=n.includes('optical')?.20:.31;m.depthWrite=false;m.color.set(0xb4dbeb);m.roughness=.12;o.castShadow=false;}
   if(n.includes('signal blue')||n.includes('signal white')||n.includes('emissive')){m.emissive.set(0x2998ff);m.emissiveIntensity=2.4;m.toneMapped=false;}
  }
  let m=o.name.match(/^REEL_([123])$/);if(m)reels[Number(m[1])-1]=o;
  if(o.name==='CLOUD_GEAR')cloudGear=o;let cm=o.name.match(/^CLOUD_LAMP_(\d+)$/);if(cm&&o.isMesh){o.material=o.material.clone();cloudLamps[Number(cm[1])]=o;}
  if(o.name==='READOUT_HINGE')hinge=o;if(o.name==='READOUT_LID_LABEL')lid=o;if(o.name==='DATA_PACKET')signal=o;
 });
 // Oversized transparent collision volumes guarantee taps on each physical exhibit at normal camera angles.
 for(let i=0;i<6;i++){
   proxy('station:'+i,centers[i].clone().add(new THREE.Vector3(0,-.14,0)),[1.79,.83,1.47]);
   proxy('redraw',centers[i].clone().add(new THREE.Vector3(.64,.29,-.42)),[.24,.23,.24]);
 }
 for(let i=0;i<3;i++){if(reels[i]){const bbox=new THREE.Box3().setFromObject(reels[i]);proxy('reel:'+i,bbox.getCenter(new THREE.Vector3()),bbox.getSize(new THREE.Vector3()).toArray().map(x=>x*1.035));}}
 proxy('draw',V([13.1,1.6,3.45]),[2,1.27,2]);proxy('draw',V([10.55,-2.72,.83]),[1.6,.24,.54]);proxy('redraw',V([15.67,-2.72,.83]),[1.6,.24,.54]);
 for(let i=0;i<cloudCenters.length;i++){proxy('cloud:'+i,cloudCenters[i].clone().add(new THREE.Vector3(0,-.22,.40)),[1.90,1.85,1.72]);}
 proxy('cloudsend',V(manifest.cloud.button),[1.65,.25,.61]);
 cloudPacket=new THREE.Mesh(new THREE.SphereGeometry(.081,20,14),new THREE.MeshStandardMaterial({color:0x43bcff,emissive:0x31b8ff,emissiveIntensity:2.3,metalness:.2,roughness:.18}));cloudPacket.visible=false;scene.add(cloudPacket);
 for(let i=0;i<armCenters.length;i++)proxy('arm:'+i,armCenters[i],[i===0?2.9:1.75,1.55,1.45]);
 proxy('armrun',V(manifest.arm.button),[1.68,.24,.55]);
 arm=setupArm(scene,model,manifest.arm);
 if(hinge){readoutLabel=new THREE.Mesh(new THREE.PlaneGeometry(1.36,.73),new THREE.MeshBasicMaterial({map:it,toneMapped:false}));readoutLabel.rotation.x=-Math.PI/2;readoutLabel.position.set(0,.076,-.44);readoutLabel.visible=false;hinge.add(readoutLabel);identityScreen();}
 packet=new THREE.Mesh(new THREE.SphereGeometry(.108,24,16),new THREE.MeshStandardMaterial({color:COLORS[0],metalness:.17,roughness:.22,emissive:COLORS[0],emissiveIntensity:.2}));packet.visible=false;packet.castShadow=true;scene.add(packet);
 optimizeStatic(model);ready=true;setStatus('');
 window.portfolioReady=true;
},err=>{fallback.hidden=false;setStatus('3D asset could not load. Showing the rendered world.');console.error(err);});
let clock=new THREE.Clock(),fpsFrames=0,fpsTime=0,renderBudget=1/30,slowWindows=0,pixelRatio=Math.min(devicePixelRatio,innerWidth<700?1.15:1.35);
function animate(){
 requestAnimationFrame(animate);let realDt=clock.getDelta(),dt=Math.min(realDt,.06);
 if(ready){
  let finished=false;
  for(let k=0;k<3;k++){const sp=spins[k];if(!sp)continue;sp.elapsed+=dt;let t=Math.min(sp.elapsed/sp.duration,1);reels[k].rotation.x=lerp(sp.start,sp.finish,1-Math.pow(1-t,3));if(t===1){face[k]=sp.next;reels[k].rotation.x=-sp.next*Math.PI/2;spins[k]=null;finished=true;}}
  if(finished&&!spins.some(Boolean)){identityScreen();idWanted=1;if(!manual)cameraMode='idreadout';}
  idOpen=lerp(idOpen,idWanted,1-Math.exp(-7*dt));if(hinge){hinge.rotation.x=idOpen*1.38;if(readoutLabel)readoutLabel.visible=idOpen>.045;if(lid)lid.visible=idOpen<.045;}
  if(signal){const t=clamp(.02+progress*.96,0,1);signal.position.copy(signalPath.getPoint(t));signal.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),signalPath.getTangent(t));}
  if(draw){
   draw.elapsed+=dt;
   if(draw.phase==='lead'&&draw.elapsed>.85){draw.phase='travel';draw.elapsed=0;packet.visible=true;}
   if(draw.phase==='travel'){
    const u=clamp(draw.elapsed/draw.duration,0,1);packet.position.copy(routes[draw.id].getPointAt(u));
    if(u>=1){const idx=draw.id;draw=null;openStation(idx);if(!manual)cameraMode='station';}
   }
  }
  if(armRun){armRun=advanceArm(arm,armRun,dt);if(armRun.done){armReading=armRun.reading;armRun=null;if(cameraMode==='armrun'&&!manual)openArm(5);}}
  if(arm)updateArmLamps(arm,dt);
  if(cloudRun){
   cloudRun=advanceCloud(cloudRun,dt);cloudActive=cloudRun.stage;
   if(cloudRun.phase==='travel'&&cloudActive<4){cloudPacket.position.copy(cloudSegments[cloudActive].getPointAt(clamp(cloudRun.elapsed/1.24,0,1)));}
   else cloudPacket.position.copy(cloudAnchors[cloudActive]);
   if(cloudRun.done){cloudRun=null;openCloud(4);}
  }
  for(let i=0;i<cloudLamps.length;i++){const l=cloudLamps[i];if(!l)continue;const active=cloudActive===i;l.material.emissive?.set(CLOUD_COLORS[i]);l.material.emissiveIntensity=lerp(l.material.emissiveIntensity??0,active?1.8:.06,1-Math.exp(-7*dt));}
  if(cloudGear&&cloudActive===2)cloudGear.rotation.z+=dt*1.8;
  displayRaise=lerp(displayRaise,displayWanted,1-Math.exp(-6*dt));
  if(armPanel>=0){display.position.copy(armCenters[armPanel]).add(new THREE.Vector3(0,.62+displayRaise*1.15,.58));display.rotation.x=-.12-(1-displayRaise)*1.1;display.scale.setScalar(.35+displayRaise*.66);if(displayRaise<.009&&!displayWanted)display.visible=false;}
  if(cloudPanelIndex>=0&&armPanel<0){
    display.position.copy(cloudCenters[cloudPanelIndex]).add(new THREE.Vector3(0,.40+displayRaise*1.24,.57));
    display.rotation.x=-.12-(1-displayRaise)*1.10;display.scale.setScalar(.35+displayRaise*.66);
    if(displayRaise<.009&&!displayWanted)display.visible=false;
  }

  if(stationOpen>=0&&cloudPanelIndex<0&&armPanel<0){
   display.position.copy(centers[stationOpen]).add(new THREE.Vector3(0,.18+displayRaise*1.31,-.42));
   display.rotation.x=-.08-(1-displayRaise)*1.22;display.scale.setScalar(.35+displayRaise*.65);
   if(displayRaise<.009&&!displayWanted)display.visible=false;
  }
  updateCamera(dt);
 }
 controls.update();renderBudget+=realDt;fpsTime+=realDt;
 if(renderBudget>=1/30-.001){renderer.render(scene,camera);fpsFrames++;renderBudget=Math.max(0,renderBudget-1/30);if(renderBudget>1/15)renderBudget=0;}
 if(fpsTime>=2){const fps=Math.round(fpsFrames/fpsTime);window.worldMetrics={fps,triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls,activeStation:lastStation,activeCloudStage:cloudActive,activeArmStage:armPanel,armReading,mode:cameraMode,loaded:ready};
  if(ready&&fps<22){slowWindows++;if(slowWindows>=2&&pixelRatio>.86){pixelRatio=Math.max(.86,pixelRatio*.88);renderer.setPixelRatio(pixelRatio);renderer.setSize(innerWidth,innerHeight);slowWindows=0;}}else slowWindows=0;
  fpsFrames=0;fpsTime=0;}

}
animate();
