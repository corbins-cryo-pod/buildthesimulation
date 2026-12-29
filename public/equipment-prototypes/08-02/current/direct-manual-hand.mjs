// Isolated source-model fixture only. No renderer, browser event listener,
// actuator, device reducer, or hardware-force/hand-skin claim.
export const DIRECT_MANUAL_TRAVEL_M=.0028;
const EPS=1e-8,TOUCH=1e-7,RIGID_EPS=1e-6; // Stock WebXR matrices are float32; collision EPS unchanged.
const fingers=['thumb','index-finger','middle-finger','ring-finger','pinky-finger'];
const chains=fingers.map(name=>[name+'-metacarpal',name+'-phalanx-proximal',...(name==='thumb'?[]:[name+'-phalanx-intermediate']),name+'-phalanx-distal',name+'-tip']);
export const HAND_JOINTS=Object.freeze(['wrist',...chains.flat()]);
const links=Object.freeze(chains.flatMap(c=>c.map((to,i)=>Object.freeze([i?c[i-1]:'wrist',to]))));
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const near=(a,b,t=EPS)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<=t);
const finite=a=>a.length>0&&a.every(Number.isFinite);
const refused=reason=>Object.freeze({ok:false,reason,inputAuthority:false,physicalFitVerified:false});
const valid=extra=>Object.freeze({ok:true,reason:null,inputAuthority:false,physicalFitVerified:false,...extra});
const visible=o=>{for(;o;o=o.parent)if(o.visible===false)return false;return true;};
const materialVisible=o=>(Array.isArray(o.material)?o.material:[o.material]).some(m=>m&&m.visible!==false);
const fromScene=(node,scene)=>{for(let p=node;p;p=p.parent)if(p===scene)return true;return false;};
function rigid(T,m){
 const x=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion();m.decompose(x,q,s);
 return finite(m.elements)&&near([s.x,s.y,s.z],[1,1,1],RIGID_EPS)&&near(m.elements,new T.Matrix4().compose(x,q,s).elements,RIGID_EPS)&&m.determinant()>0;
}
function localChain(T,node,scene){
 const chain=[];
 for(let p=node;p!==scene;p=p.parent){
  if(!p)return null;
  const pos=new T.Vector3(),scale=new T.Vector3(),rot=new T.Quaternion();p.matrix.decompose(pos,rot,scale);
  if(!finite([...p.matrix.elements,...pos.toArray(),...scale.toArray(),...rot.toArray()])||
     !near(p.matrix.elements,new T.Matrix4().compose(pos,rot,scale).elements,1e-7)||Math.min(...scale.toArray())<=0)return null;
  chain.push({node:p,pos,scale,rot});
 }
 return chain;
}
// Bound geometry locally, not arbitrary physical trajectories: the CPU
// fixture interpolates each current finite TRS translation and shortest
// rotation, with constant scale. The bound encloses every linear/slerp
// intermediate, not merely endpoint triangles. Unknown scale/paths refuse.
function movementBound(a,b){
 if(a.node!==b.node||a.geometry!==b.geometry||a.position!==b.position||a.index!==b.index||
    !same(a.raw,b.raw)||!same(a.indices,b.indices)||a.chain.length!==b.chain.length)return null;
 let radius=a.radius,d=0;
 for(let i=0;i<a.chain.length;i++){
  const x=a.chain[i],y=b.chain[i];
  if(x.node!==y.node||!near(x.scale.toArray(),y.scale.toArray(),EPS))return null;
  const k=Math.max(x.scale.x,x.scale.y,x.scale.z),angle=x.rot.angleTo(y.rot);
  d=k*d+x.pos.distanceTo(y.pos)+2*k*radius*Math.sin(angle/2);
  radius=k*radius+Math.max(x.pos.length(),y.pos.length());
 }
 return d;
}
function snapshot(T,rig,scene){
 const src=rig.manualHandSource?.();if(!src||!fromScene(src.root,scene))return null;
 scene.updateMatrixWorld(true);
 if(!rigid(T,src.root.matrixWorld))return null;
 const frame=src.root.matrixWorld.clone(),inverse=frame.clone().invert(),meshes=[];
 let invalid=false;
 scene.traverse(o=>{
  if(invalid||!visible(o)||!o.isMesh||!materialVisible(o))return;
  const g=o.geometry,p=g?.attributes?.position,ix=g?.index;
  if(o.isInstancedMesh||o.isSkinnedMesh||!p||p.itemSize!==3||p.normalized!==false||!(p.array instanceof Float32Array)||p.isInterleavedBufferAttribute||
     Object.values(g.morphAttributes??{}).some(a=>a.length)||ix&&(ix.isInterleavedBufferAttribute||ix.itemSize!==1||ix.normalized!==false||
       !(ix.array instanceof Uint8Array||ix.array instanceof Uint16Array||ix.array instanceof Uint32Array))){invalid=true;return;}
  const chain=localChain(T,o,scene);if(!chain){invalid=true;return;}
  const raw=Array.from(p.array),indices=ix?Array.from(ix.array):Array.from({length:p.count},(_,i)=>i);
  if(!finite(raw)||raw.length!==3*p.count||!indices.length||indices.length%3||indices.some(i=>!Number.isInteger(i)||i<0||i>=p.count)){invalid=true;return;}
  const matrix=inverse.clone().multiply(o.matrixWorld);
  const points=[];let radius=0;
  for(let i=0;i<raw.length;i+=3){
   const v=new T.Vector3(raw[i],raw[i+1],raw[i+2]);radius=Math.max(radius,v.length());points.push(v.applyMatrix4(matrix));
  }
  const triangles=[];const bounds=new T.Box3();
  for(let i=0;i<indices.length;i+=3){
   const a=points[indices[i]],b=points[indices[i+1]],c=points[indices[i+2]],box=new T.Box3().setFromPoints([a,b,c]);
   triangles.push({tri:new T.Triangle(a,b,c),box,faceIndex:i/3});bounds.union(box);
  }
  meshes.push({node:o,payload:fromScene(o,rig.payload),geometry:g,position:p,index:ix,raw,indices,chain,points,triangles,bounds,radius,cap:o===src.slider});
 });
 const cap=meshes.find(o=>o.cap);
 return invalid||!cap?null:{src,frame,meshes,cap,fixture:scene.children.filter(o=>o!==src.root&&!fromScene(src.root,o))};
}
// Synthetic local protocol uses the same shape as actual XRFrame access.
// No source gamepad, ray, pinch value, or handedness-derived pressure.
export function readManualHandJoints(T,frame,source,reference,worldToMachine,rigWorld){
 if(!source?.hand||source.hand.size!==25||source.targetRayMode!=='tracked-pointer'||
    !['left','right'].includes(source.handedness)||!frame||typeof frame.getJointPose!=='function')return null;
 try{
  const hand=source.hand,handedness=source.handedness,keys=[...hand.keys()];if(keys.length!==25||new Set(keys).size!==25||HAND_JOINTS.some(k=>!keys.includes(k)))return null;
  const original=Object.fromEntries(HAND_JOINTS.map(name=>[name,hand.get(name)]));
  const matrix=worldToMachine.clone().multiply(rigWorld),joints={};
  if(!rigid(T,matrix))return null;
  for(const name of HAND_JOINTS){
   const joint=original[name],p=joint&&frame.getJointPose(joint,reference),m=p?.transform?.matrix,r=p?.radius;
   if(!joint||joint.jointName!==name||!m||m.length!==16||!finite(Array.from(m))||!Number.isFinite(r)||r<=0||r>.05)return null;
   const t=new T.Matrix4().fromArray(m);if(!rigid(T,t))return null;
   joints[name]={object:joint,center:new T.Vector3().setFromMatrixPosition(t).applyMatrix4(matrix),radius:r};
  }
  if(new Set(Object.values(joints).map(q=>q.object)).size!==25||source.hand!==hand||source.handedness!==handedness||
     source.targetRayMode!=='tracked-pointer'||hand.size!==25||HAND_JOINTS.some(k=>hand.get(k)!==original[k]))return null;
  return {frame,source,hand,handedness,reference,joints,gap:joints['thumb-tip'].center.distanceTo(joints['index-finger-tip'].center)};
 }catch{return null;}
}
function pointDistance(T,tri,p){
 const q=tri.closestPointToPoint(p,new T.Vector3());let d=q.distanceTo(p);
 if(Number.isFinite(d))return d;
 const [a,b,c]=[tri.a,tri.b,tri.c],line=new T.Line3(),v=new T.Vector3();
 return Math.min(a.distanceTo(p),b.distanceTo(p),c.distanceTo(p),...[[a,b],[b,c],[c,a]].map(([x,y])=>line.set(x,y).closestPointToPoint(p,true,v).distanceTo(p)).filter(Number.isFinite));
}
function pointAndRadius(a,b,u,t){
 const p=a[0].center.clone().lerp(a[1].center,u),q=b[0].center.clone().lerp(b[1].center,u);
 const ru=(1-u)*a[0].radius+u*a[1].radius,rv=(1-u)*b[0].radius+u*b[1].radius;
 return {center:p.lerp(q,t),radius:ru+(rv-ru)*t};
}
function shiftJoint(j,d){return {...j,center:j.center.clone().sub(d)};}
// Continuous conservative proxy over both time and tapered bone parameter.
// A bilinear patch lies in its four corner convex hull; signed plane
// distances and Lipschitz lower bounds certify every intermediate point.
// Numeric equality only on the specific intended cap patch. No sample grid
// can produce a positive result; unresolved near geometry refuses.
function clearPatch(T,A,B,triangle,inflation,t0,t1,u0,u1,depth,allowPatch){
 const params=[[u0,t0],[u1,t0],[u0,t1],[u1,t1]],corners=params.map(([u,t])=>pointAndRadius(A,B,u,t));
 const rad=Math.max(...corners.map(q=>q.radius))+inflation;
 const box=new T.Box3().setFromPoints(corners.map(q=>q.center)).expandByScalar(rad+EPS);
 if(!box.intersectsBox(triangle.box))return true;
 const n=triangle.tri.getNormal(new T.Vector3()),tol=allowPatch?-EPS:EPS;
 if(n.lengthSq()>.99){
  const plane=side=>corners.every(q=>side*n.dot(q.center.clone().sub(triangle.tri.a))>=q.radius+inflation+tol);
  if(plane(1)||plane(-1))return true;
 }
 const h=pointAndRadius(A,B,(u0+u1)/2,(t0+t1)/2);
 const spread=Math.max(...corners.map(q=>q.center.distanceTo(h.center))),d=pointDistance(T,triangle.tri,h.center);
 if(d-spread>=rad+tol)return true;
 if(d<h.radius+inflation-EPS||depth>=18)return false;
 // Choose subdivision with largest center/radius variation.
 const du=Math.max(corners[0].center.distanceTo(corners[1].center)+Math.abs(corners[0].radius-corners[1].radius),
  corners[2].center.distanceTo(corners[3].center)+Math.abs(corners[2].radius-corners[3].radius));
 const dt=Math.max(corners[0].center.distanceTo(corners[2].center)+Math.abs(corners[0].radius-corners[2].radius),
  corners[1].center.distanceTo(corners[3].center)+Math.abs(corners[1].radius-corners[3].radius));
 if(du>=dt&&u1-u0>0){const u=(u0+u1)/2;return clearPatch(T,A,B,triangle,inflation,t0,t1,u0,u,depth+1,allowPatch)&&clearPatch(T,A,B,triangle,inflation,t0,t1,u,u1,depth+1,allowPatch);}
 if(t1-t0>0){const t=(t0+t1)/2;return clearPatch(T,A,B,triangle,inflation,t0,t,u0,u1,depth+1,allowPatch)&&clearPatch(T,A,B,triangle,inflation,t,t1,u0,u1,depth+1,allowPatch);}
 return false;
}
function capContact(T,snapshot,sample){
 const thumb=sample.joints['thumb-tip'],p=thumb.center,r=thumb.radius,cap=snapshot.cap;
 let best=Infinity,match=null,point=null;
 for(const t of cap.triangles){
  const q=t.tri.closestPointToPoint(p,new T.Vector3()),d=q.distanceTo(p);
  if(Number.isFinite(d)&&d<best){best=d;match=t;point=q;}
 }
 if(!match||Math.abs(best-r)>TOUCH)return null;
 const n=match.tri.getNormal(new T.Vector3());
 // Button's real exposed left/bevel patch, actual outward facing surface.
 if(n.x>-.1||n.dot(p.clone().sub(point))<r-TOUCH)return null;
 const ray=new T.Raycaster(p.clone().applyMatrix4(snapshot.frame),point.clone().sub(p).normalize().transformDirection(snapshot.frame),0,r+TOUCH*2);
 const first=snapshot.src.contact(ray,snapshot.fixture);
 if(!first||first.object!==snapshot.src.slider||first.point.clone().applyMatrix4(snapshot.frame.clone().invert()).distanceTo(point)>TOUCH)return null;
 return {faceIndex:first.faceIndex,point,normal:n,plane:n.dot(point)};
}
function sameJointOwner(a,b){return a.source===b.source&&a.hand===b.hand&&a.reference===b.reference&&
 HAND_JOINTS.every(k=>a.joints[k].object===b.joints[k].object&&Math.abs(a.joints[k].radius-b.joints[k].radius)<=EPS);}
function verifySweep(T,prev,next,A,B,{contact=null,capTravel=0,predicted=false}={}){
 if(!prev||!next||!A||!B||!sameJointOwner(A,B)||!near(prev.frame.elements,next.frame.elements)||prev.meshes.length!==next.meshes.length)return refused('source-frame-or-hand-changed');
 const sweepBox=new T.Box3().setFromPoints([...Object.values(A.joints),...Object.values(B.joints)].map(q=>q.center)).expandByScalar(.05+Math.abs(capTravel));
 const parts=[...HAND_JOINTS.map(k=>[k,k]),...links];
 for(let k=0;k<prev.meshes.length;k++){
  const x=prev.meshes[k],y=next.meshes[k],inflation=movementBound(x,y);
  if(inflation===null)return refused('fixture-source-geometry-changed');
  let capShift=new T.Vector3();
  if(x.cap){
   if(predicted&&x.points.some((v,i)=>!near(y.points[i].toArray(),v.toArray())))return refused('actual-cap-changed-before-proposal');
   if(!y.cap)return refused('cap-identity-changed');
   capShift=predicted?new T.Vector3(capTravel,0,0):y.points[0].clone().sub(x.points[0]);
   if(!near(capShift.toArray(),[capTravel,0,0])||!predicted&&x.points.some((v,i)=>!near(y.points[i].clone().sub(v).toArray(),capShift.toArray())))return refused('actual-cap-translation-mismatch');
  }else if(!x.bounds.clone().expandByScalar(inflation).intersectsBox(sweepBox))continue;
  for(const [u,v] of parts){
   const a=[A.joints[u],A.joints[v]],b=[B.joints[u],B.joints[v]].map(j=>x.cap?shiftJoint(j,capShift):j),extra=x.cap?0:inflation;
   const maxR=Math.max(...a.map(q=>q.radius),...b.map(q=>q.radius))+extra+EPS;
   const bb=new T.Box3().setFromPoints([...a,...b].map(q=>q.center)).expandByScalar(maxR);
   if(!bb.intersectsBox(x.bounds))continue;
   for(const tr of x.triangles){
    if(!bb.intersectsBox(tr.box))continue;
    const n=tr.tri.getNormal(new T.Vector3());
    const intended=x.cap&&contact&&v==='thumb-tip'&&n.dot(contact.normal)>1-1e-7&&Math.abs(n.dot(tr.tri.a)-contact.plane)<=TOUCH;
    if(!clearPatch(T,a,b,tr,extra,0,1,0,1,0,intended))return refused('fixture-sweep-obstructed:'+x.node.name+':'+u+'→'+v);
   }
  }
 }
 return valid({jointCount:25,boneCount:24,continuousProxyVerified:true,scope:'source-local-linear-joint-sweep-only'});
}
// A source-only fixture observer. Private snapshot/hand identities remain
// inside closure. It never changes the reducer or operates the real scene.
export function createDirectManualFixture(T,{rig,scene,admission}){
 let previous=null,held=null,cycle=null,armed=null,opening=null;const seenFrames=new WeakSet();
 function liveAdmission(a,frame,source){
  return !!a?.owner&&!!a.lease?.held()&&a.graphicsHealthy===true&&a.active===true&&
   a.xrSession===frame?.session&&a.xrSession.visibilityState==='visible'&&!!a.reference&&!!a.rigWorld&&
   Array.from(a.xrSession.inputSources??[]).includes(source)&&!!a.run&&
   !!a.journal?.matchesCurrent(a.run)&&a.journal.isWritable();
 }
 function current(c){
  try{
   const a=admission(),q=c.a,{frame,source,hand,handedness,joints}=c.sample;
   if(!liveAdmission(a,frame,source)||a.owner!==q.owner||a.lease!==q.lease||a.journal!==q.journal||
      a.run!==q.run||a.xrSession!==q.xrSession||a.reference!==q.reference||
      !near(a.rigWorld.elements,q.rigWorld.elements)||source.hand!==hand||source.handedness!==handedness||
      source.targetRayMode!=='tracked-pointer'||hand.size!==25||HAND_JOINTS.some(k=>hand.get(k)!==joints[k].object))return false;
   const src=rig.manualHandSource?.();if(src!==c.geometry.src||!fromScene(src.root,scene))return false;
   scene.updateMatrixWorld(true);return near(src.root.matrixWorld.elements,c.geometry.frame.elements);
  }catch{return false;}
 }
 function sampleFrame(frame,source){
  try{
   const actual=admission();if(!liveAdmission(actual,frame,source))return null;
   const a={...actual,rigWorld:actual.rigWorld.clone()},src=rig.manualHandSource?.();
   if(!src||!fromScene(src.root,scene))return null;
   scene.updateMatrixWorld(true);const before=src.root.matrixWorld.clone();
   const sample=readManualHandJoints(T,frame,source,a.reference,before.clone().invert(),a.rigWorld);
   if(!sample)return null;
   // Geometry is sampled after every raw joint callback, not before one
   // that may replace the local owner or move the actual fixture.
   const geometry=snapshot(T,rig,scene);
   if(!geometry||geometry.src!==src||!near(before.elements,geometry.frame.elements))return null;
   const result={a,geometry,sample};
   return current(result)?result:null;
  }catch{return null;}
 }
 const sameOwner=(q,p)=>q.a.owner===p.a.owner&&q.a.lease===p.a.lease&&q.a.journal===p.a.journal&&q.a.xrSession===p.a.xrSession&&
   q.a.reference===p.a.reference&&near(q.a.rigWorld.elements,p.a.rigWorld.elements)&&
   sameJointOwner(q.sample,p.sample);
 function newFrame(frame){if(!frame||typeof frame!=='object'||seenFrames.has(frame))return false;seenFrames.add(frame);return true;}
 const sameInput=(x,y)=>x.epoch===y.epoch&&JSON.stringify(x.device.assembly.input)===JSON.stringify(y.device.assembly.input);
 const prefix=(x,y)=>sameInput(x,y)&&x.events.length<=y.events.length&&x.events.every((v,i)=>JSON.stringify(v)===JSON.stringify(y.events[i]));
 function exactSuffix(old,next,type,check=()=>true){
  const e=next.events.at(-1);return prefix(old,next)&&next.events.length===old.events.length+1&&e.action===type&&e.ok===true&&check(e);
 }
 function pendingLoopCurrent(c){
  if(!cycle)return true;
  if(!sameOwner(c,cycle)||!prefix(cycle.a.run,c.a.run)||c.a.run.device.phase!=='loop'||
     c.a.run.device.assembly.revision!==cycle.a.run.device.assembly.revision)return false;
  const suffix=c.a.run.events.slice(cycle.a.run.events.length);
  return suffix.length>=1&&suffix.length<=2&&suffix[0].action==='manualRelease'&&suffix[0].ok===true&&
    (suffix.length===1||suffix[1].action==='aim'&&suffix[1].ok===true);
 }
 function loss(source,reason){
  // A foreign source cannot retire a legitimate hold. The source-only
  // caller still owns the durable cancellation and must compare its owner.
  const own=held??cycle??previous;
  if(own?.sample.source===source){const a=admission(),same=a?.owner===own.a.owner&&a.lease===own.a.lease&&a.journal===own.a.journal;cancel();return Object.freeze({...refused(reason),localCancellationRequired:same});}
  return refused(reason);
 }
 function observe(frame,source){
  const c=sampleFrame(frame,source);if(!c)return refused('current-source-or-frame-unavailable');
  const {sample,geometry}=c;const contact=capContact(T,geometry,sample);
  const result=verifySweep(T,geometry,geometry,sample,sample,{contact});
  return result.ok?(current(c)?valid({contact:!!contact,pinchGapM:sample.gap,jointCount:25,boneCount:24,scope:'synthetic-or-actual-frame-local-fixture-only'}):refused('current-observation-changed')):result;
 }
 function arm(frame,source){
  const a=admission();
  // Raw edges cannot read pressure or start the reducer. A prior genuine
  // open joint sample from this same source is necessary.
  if(!previous||held||cycle&&cycle.sample.source!==source||previous.sample.source!==source||
     a?.owner!==previous.a.owner||a.lease!==previous.a.lease||a.journal!==previous.a.journal||!a.journal?.matchesCurrent(a.run)||!a.journal.isWritable()||!a.lease.held()||!a.active||!a.graphicsHealthy||
     a.xrSession!==frame?.session||a.xrSession!==previous.a.xrSession||a.reference!==previous.a.reference||
     a.xrSession.visibilityState!=='visible'||!Array.from(a.xrSession.inputSources).includes(source))return refused('raw-arm-needs-current-open-source');
  armed={source,owner:a.owner,lease:a.lease,session:a.xrSession,reference:a.reference};
  return valid({state:'armed-only'});
 }
 function acquire(frame,source){
  const c=sampleFrame(frame,source);
  if(!c)return loss(source,'current-source-or-frame-unavailable');
  if(held)return refused('physical-hold-active');
  if(!pendingLoopCurrent(c))return loss(source,'foreign-or-stale-loop');
  if(!newFrame(frame))return loss(source,'replayed-current-frame');
  const contact=capContact(T,c.geometry,c.sample);
  if(!previous||!sameOwner(previous,c)){
   armed=null;previous=null;
   if(c.sample.gap<.028)return refused('fresh-geometric-pinch-required');
   const check=verifySweep(T,c.geometry,c.geometry,c.sample,c.sample,{contact});
   if(!check.ok)return check;
   if(!current(c))return loss(source,'current-admission-changed');
   previous=c;return valid({state:'open',demand:0});
  }
  if(previous.sample.frame===frame)return refused('replayed-current-frame');
  const sweep=verifySweep(T,previous.geometry,c.geometry,previous.sample,c.sample,{contact});
  if(!sweep.ok){previous=armed=null;return sweep;}
  if(!current(c))return loss(source,'current-admission-changed');
  previous=c;
  if(c.sample.gap>=.028)return valid({state:'open',demand:0});
  // Close threshold is a source-fixture proxy, selected separately from
  // IWER's button threshold. Stock default 1.0 is ~2mm; 0.95 is ~6mm.
  if(c.sample.gap>.004)return valid({state:'closing',demand:0});
  if(!armed||armed.source!==source||armed.owner!==c.a.owner||armed.lease!==c.a.lease||
     armed.session!==c.a.xrSession||armed.reference!==c.a.reference||!contact){
   previous=armed=null;return refused('actual-fresh-cap-pinch-unavailable');
  }
  held={...c,start:c.sample.joints['thumb-tip'].center.clone(),contact,demand:0};cycle=held;previous=armed=null;
  return valid({state:'acquired',demand:0,surface:'Manual_Z_Trigger',proxy:true});
 }
 function proposed(frame,source){
  const c=sampleFrame(frame,source);if(!held||!c||!sameOwner(held,c)||!newFrame(frame))return loss(source,'held-current-same-hand-required');
  const prior=held.a.run,next=c.a.run;
  if(prior!==next&&!(['reset','loop'].includes(prior.device.phase)&&held.demand===0&&exactSuffix(prior,next,'manualStart',e=>e.phaseAfter.startsWith('manualApproach')&&e.revisionBefore===e.revisionAfter)))return loss(source,'current-run-changed-during-acquisition');
  // A real IWER select success follows its release threshold, which is
  // later than the first geometric withdrawal. Preview the actual safe
  // opening only after backoff to the neutral rendered cap. No reducer
  // action/release is admitted merely by this preview.
  if(opening&&!opening.rawSuccess||!opening&&held.demand===0&&c.sample.gap>.004)
   return openingStep(c,source,false);
  if(opening||c.sample.gap>.012)return loss(source,'pinch-open-or-lost');
  const dx=c.sample.joints['thumb-tip'].center.x-held.start.x;
  if(dx< -TOUCH||dx>DIRECT_MANUAL_TRAVEL_M+TOUCH)return loss(source,'outside-modeled-cap-travel');
  const demand=Math.abs(dx-DIRECT_MANUAL_TRAVEL_M)<=EPS?1:Math.abs(dx)<=EPS?0:Math.max(0,Math.min(1,dx/DIRECT_MANUAL_TRAVEL_M));
  const travel=(demand-held.demand)*DIRECT_MANUAL_TRAVEL_M;
  const nextPoint=held.contact.point.clone().add(new T.Vector3(travel,0,0));
  const expected=nextPoint.clone().addScaledVector(held.contact.normal,c.sample.joints['thumb-tip'].radius);
  if(expected.distanceTo(c.sample.joints['thumb-tip'].center)>TOUCH)return loss(source,'thumb-left-actual-cap-patch');
  const check=verifySweep(T,held.geometry,c.geometry,held.sample,c.sample,{contact:held.contact,capTravel:travel,predicted:true});
  if(!check.ok)return loss(source,check.reason);
  if(!current(c))return loss(source,'current-admission-changed');
  held.pending={...c,demand,travel,frame};
  return valid({state:'proposed',demand,capTravelM:travel});
 }
 function confirm(frame,source){
  if(opening||!held?.pending||held.pending.frame!==frame)return loss(source,'no-current-proposed-frame');
  const c=sampleFrame(frame,source),pending=held.pending;
  if(!c||!sameOwner(held,c)||!sameOwner(pending,c)||HAND_JOINTS.some(k=>c.sample.joints[k].center.distanceTo(pending.sample.joints[k].center)>EPS))return loss(source,'current-proposal-observation-changed');
  if(pending.a.run!==c.a.run&&!exactSuffix(pending.a.run,c.a.run,'manualMove',e=>e.payload.value===pending.demand&&e.phaseBefore===e.phaseAfter&&e.revisionBefore===e.revisionAfter))return loss(source,'current-run-changed-during-demand');
  if(c.a.run.device.manualDemand!==pending.demand)return loss(source,'demand-not-accepted-by-current-reducer');
  const contact=capContact(T,c.geometry,c.sample);
  if(!contact)return loss(source,'actual-post-motion-cap-contact-unavailable');
  const check=verifySweep(T,held.geometry,c.geometry,held.sample,c.sample,{contact:held.contact,capTravel:pending.travel});
  if(!check.ok)return loss(source,check.reason);
  if(!current(c))return loss(source,'current-admission-changed');
  held={...c,start:held.start,contact,demand:pending.demand};cycle=held;
  return valid({state:'confirmed',demand:held.demand,actualCapConfirmed:true,sourceContact:true});
 }
 function currentContact(frame,source){
  const c=sampleFrame(frame,source);
  if(opening||!held||!c||!sameOwner(held,c)||held.sample.frame!==frame||held.a.run!==c.a.run){if(!opening&&held?.sample.source===source)loss(source,'contact-frame-or-owner-lost');return false;}
  if(held.demand!==1)return false;
  if(!capContact(T,c.geometry,c.sample)||!verifySweep(T,c.geometry,c.geometry,c.sample,c.sample,{contact:held.contact}).ok||!current(c)){loss(source,'current-contact-source-lost');return false;}
  return true;
 }
 function afterAcceptedContact(frame,source){
  const c=sampleFrame(frame,source);
  if(!held||opening||!c||!sameOwner(held,c)||held.sample.frame!==frame||held.demand!==1||
     HAND_JOINTS.some(k=>c.sample.joints[k].center.distanceTo(held.sample.joints[k].center)>EPS))return loss(source,'post-contact-current-owner-required');
  const old=held.a.run,next=c.a.run,e=next.events.at(-1);
  if(next.epoch!==old.epoch||next.device.assembly.input!==old.device.assembly.input&&
     JSON.stringify(next.device.assembly.input)!==JSON.stringify(old.device.assembly.input)||
     next.events.length!==old.events.length+1||!old.events.every((v,i)=>JSON.stringify(v)===JSON.stringify(next.events[i]))||
     e?.action!=='manualContact'||e.ok!==true||e.payload?.recordProgram!==true||e.payload?.poseReady!==true||
     e.phaseBefore!==old.device.phase||e.phaseAfter!==next.device.phase||
     !['manualApproach1','manualApproach2'].includes(e.phaseBefore)||
     !['manualContact1','manualContact2'].includes(e.phaseAfter)||e.revisionBefore!==old.device.assembly.revision||
     e.revisionAfter!==next.device.assembly.revision||e.revisionAfter-e.revisionBefore!==(e.phaseBefore==='manualApproach2'?1:0))return loss(source,'no-exact-accepted-contact-suffix');
  const contact=capContact(T,c.geometry,c.sample);
  if(!contact)return loss(source,'actual-current-cap-lost-after-contact');
  const baseBefore={...held.geometry,meshes:held.geometry.meshes.filter(m=>!m.payload)},
   baseAfter={...c.geometry,meshes:c.geometry.meshes.filter(m=>!m.payload)};
  const swept=verifySweep(T,baseBefore,baseAfter,held.sample,c.sample,{contact:held.contact});
  if(!swept.ok)return loss(source,swept.reason);
  // Discrete regenerated physical coupon geometry is not interpolated or
  // rebased generally. Both actual source states must independently clear.
  for(const [g,j,p] of [[held.geometry,held.sample,held.contact],[c.geometry,c.sample,contact]]){
   const check=verifySweep(T,g,g,j,j,{contact:p});if(!check.ok)return loss(source,check.reason);
  }
  if(!current(c))return loss(source,'current-admission-changed');
  held={...c,start:held.start,contact,demand:1};cycle=held;
  return valid({state:'accepted-contact-reobserved',revision:e.revisionAfter});
 }
 function cancel(){previous=held=cycle=armed=opening=null;}
 function rawRelease(source,frame,success){
  if(!held||held.sample.source!==source||frame?.session!==held.a.xrSession)return refused("foreign-release-edge");
  const a=admission();if(a?.owner!==held.a.owner||a.lease!==held.a.lease||!a.lease.held()||a.reference!==held.a.reference||a.xrSession!==held.a.xrSession||a.xrSession.visibilityState!=='visible'||!a.journal?.matchesCurrent(a.run)||a.run!==held.a.run||!Array.from(a.xrSession.inputSources).includes(source))return loss(source,'release-owner-lost');
  if(!success)return loss(source,"end-only-cancel");
  if(held.demand!==0||a.run.device.manualDemand!==0||opening?.rawSuccess)return loss(source,'release-before-neutral-backoff-or-duplicate');
  opening={source,session:frame.session,rawSuccess:true};return valid({state:"release-pending-joints"});
 }
 function openingStep(c,source,success){
  if(!held||!c||!sameOwner(held,c)||held.a.run!==c.a.run||held.demand!==0||c.a.run.device.manualDemand!==0||
     opening&&(opening.source!==source||opening.session!==c.a.xrSession)||c.sample.gap<=.004||
     c.sample.gap<held.sample.gap-EPS||!opening&&c.sample.gap<=held.sample.gap+EPS)return loss(source,'opening-not-current-neutral-increasing');
  const sweep=verifySweep(T,held.geometry,c.geometry,held.sample,c.sample,{contact:held.contact});
  if(!sweep.ok)return loss(source,sweep.reason);
  if(!current(c))return loss(source,'current-admission-changed');
  if(!opening)opening={source,session:c.a.xrSession,rawSuccess:false};
  held={...c,start:held.start,contact:held.contact,demand:0};cycle=held;
  if(!success||!opening.rawSuccess||c.sample.gap<.028)
   return valid({state:success?'opening':'opening-preview',demand:0,pinchGapM:c.sample.gap});
  cycle=['manualContact1','manualApproach2'].includes(c.a.run.device.phase)?held:null;held=opening=previous=null;
  return valid({state:'released',demand:0,pinchGapM:c.sample.gap});
 }
 function release(frame,source){
  if(held&&held.sample.source!==source)return refused('foreign-release-source');
  const c=sampleFrame(frame,source);
  if(!held||!c||!sameOwner(held,c)||!opening?.rawSuccess||opening.source!==source||!newFrame(frame)||held.a.run!==c.a.run)return loss(source,'release-not-currently-tracked-open');
  return openingStep(c,source,true);
 }
 return Object.freeze({observe,arm,acquire,proposed,confirm,currentContact,afterAcceptedContact,cancel,rawRelease,release});
}
