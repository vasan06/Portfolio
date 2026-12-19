import * as THREE from 'three';
export const ARM_STAGES=[
 {title:'Robotic arm',pages:[['MOTION CONTROL','Articulated shoulder and elbow','Programmed pick-and-place sequence','Illustrative automation mechanism']]},
 {title:'Circuit board',pages:[['ARDUINO / MQ-3','Sensor input and conditional logic','Prototype simulation with analog readings','Testing and debugging RGB output']]},
 {title:'Sample hopper',pages:[['TEST SAMPLES','Discrete input samples','Repeatable test cases','Each run cycles a different simulated reading']]},
 {title:'Signal indicators',pages:[['THRESHOLD CLASSIFICATION','Green: below 250','Amber: 250–399 · Red: 400+','Upper threshold is a demo setting']]},
 {title:'Gearbox',pages:[['CONTROL FLOW','Process a sample through decision logic','Activate the matching status output','Mechanical visualization of computation']]},
 {title:'Data cylinder',pages:[['RESULT TRANSMISSION','Animated packet carries the test result','Read the simulated sensor value','No physical sensor or network connected']]}
];
export const ARM_COLORS=['#245a7c','#20835d','#ed993a','#d68737','#a17c2f','#2780ae'];
const v=([x,y,z])=>new THREE.Vector3(x,z,-y);
const smooth=t=>t*t*(3-2*t);
export function setupArm(scene,model,m){
 const groups={};
 for(const [prefix,anchor] of [['ARM_UPPER_',m.shoulder],['ARM_FORE_',m.elbow],['ARM_WRIST_',m.wrist],['ARM_GEAR_A_',m.gearCenters[0]],['ARM_GEAR_B_',m.gearCenters[1]]]){
  const g=new THREE.Group();g.name=prefix+'pivot';g.position.copy(v(anchor));scene.add(g);groups[prefix]=g;
  const parts=[];model.traverse(o=>{if(o.isMesh&&o.name.startsWith(prefix)) parts.push(o);});
  scene.updateMatrixWorld(true);for(const o of parts)g.attach(o);
 }
 const payload=model.getObjectByName('ARM_PAYLOAD');scene.attach(payload);const lights=[0,1,2].map(i=>model.getObjectByName('ARM_LAMP_'+i));
 const signal=new THREE.Mesh(new THREE.SphereGeometry(.102,20,14),new THREE.MeshStandardMaterial({color:0x42baff,emissive:0x42baff,emissiveIntensity:2.6}));scene.add(signal);signal.visible=false;
 for(const l of lights){if(l){l.material=l.material.clone();l.material.emissiveIntensity=.08;}}
 return {groups,payload,lights,signal,manifest:m,gearAngle:0,result:-1};
}
export function poseArm(arm,x,z){
 const m=arm.manifest,dx=x-m.shoulder[0],dz=z-m.shoulder[2],[l1,l2]=m.lengths;
 const q=Math.acos(THREE.MathUtils.clamp((dx*dx+dz*dz-l1*l1-l2*l2)/(2*l1*l2),-1,1));
 const a=Math.atan2(dz,dx)+Math.atan2(l2*Math.sin(q),l1+l2*Math.cos(q)),b=a-q;
 const sx=m.shoulder[0],sz=m.shoulder[2],sy=m.shoulder[1];
 const ex=sx+l1*Math.cos(a),ez=sz+l1*Math.sin(a);
 arm.groups.ARM_UPPER_.rotation.z=a-m.angles[0];
 arm.groups.ARM_FORE_.position.set(ex,ez,-sy);arm.groups.ARM_FORE_.rotation.z=b-m.angles[1];
 arm.groups.ARM_WRIST_.position.set(x,z,-sy);
}
export function resetArmPose(arm){const m=arm.manifest;arm.payload.position.copy(v(m.pickup));arm.signal.visible=false;arm.result=-1;poseArm(arm,m.wrist[0],m.wrist[2]);}
export function startArmRun(arm,previous){
 resetArmPose(arm);return {t:0,reading:[233,323,476][previous%3],phase:0,done:false};
}
export function advanceArm(arm,run,dt){
 const m=arm.manifest;run.t+=dt;const t=run.t;
 const p=m.pickup,s=m.place,w=m.wrist,g=m.gripperDepth;
 const points=[[0,w[0],w[2]],[1.20,p[0],p[2]+g],[1.75,p[0],p[2]+g],[3.0,p[0],8.30],[4.2,s[0],8.30],[5.5,s[0],s[2]+g],[6.0,s[0],s[2]+g],[7.25,w[0],w[2]]];
 let j=0;while(j<points.length-2&&t>points[j+1][0])j++;
 const A=points[j],B=points[j+1],u=smooth(THREE.MathUtils.clamp((t-A[0])/(B[0]-A[0]),0,1));
 const x=THREE.MathUtils.lerp(A[1],B[1],u),z=THREE.MathUtils.lerp(A[2],B[2],u);
 poseArm(arm,x,z);
 if(t>=1.75&&t<6)arm.payload.position.set(x,z-g,-p[1]);else if(t>=6)arm.payload.position.copy(v(s));
 if(t>=7.25){
  run.phase=1;arm.result=run.reading<250?0:run.reading<400?1:2;
  arm.gearAngle+=dt*2.3;
  arm.groups.ARM_GEAR_A_.rotation.z=arm.gearAngle;
  arm.groups.ARM_GEAR_B_.rotation.z=-arm.gearAngle*1.6;
 }
 if(t>=8.55){
  run.phase=2;arm.signal.visible=true;
  arm.signal.position.copy(v(m.transmission[0])).lerp(v(m.transmission[1]),THREE.MathUtils.clamp((t-8.55)/1.30,0,1));
 }
 if(t>=10.35){run.done=true;arm.signal.visible=false;}
 return run;
}
export function updateArmLamps(arm,dt){const cols=[0x29c68a,0xffaa31,0xff4c40];arm.lights.forEach((l,i)=>{if(l){l.material.emissive.set(cols[i]);l.material.emissiveIntensity=THREE.MathUtils.lerp(l.material.emissiveIntensity,arm.result===i?2.2:.07,1-Math.exp(-6*dt));}});}
