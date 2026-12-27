// The 08-02 physical rig has no camera, renderer, canvas, DOM, iframe or
// imported Three instance. Inject the host's existing Three namespace;
// this is the same rig in standalone, Palace, or a future Foundry adapter.
// The caller owns anchor transforms and the donor's loaded geometry.
import {bindMechanism} from './mechanism.mjs';
const um=1e-6;
const mk=(T,color,opts={})=>new T.MeshStandardMaterial({color,roughness:.57,...opts});
function box(T,w,h,d,c){return new T.Mesh(new T.BoxGeometry(w,h,d),c);}
function clearPayload(g){g.traverse(n=>{if(n.geometry)n.geometry.dispose();});g.clear();}
function ribbon(T,q,s,c){
 const pos=[],inds=[],half=q.stock.widthUm/2;
 const first=q.points[0],last=q.points.at(-1),dx=last.xUm-first.xUm,dy=last.yUm-first.yUm,len=Math.hypot(dx,dy);
 const x0=-dy*half/len, y0=dx*half/len;
 for(const p of q.points){
  for(const [j,z] of [[-1,p.lowerZUm],[1,p.lowerZUm],[1,p.upperZUm],[-1,p.upperZUm]])pos.push((p.xUm+x0*j-s.ctr[0])*um,z*um,-(p.yUm+y0*j-s.ctr[1])*um);
 }
 for(let i=1;i<q.points.length;i++){const A=(i-1)*4,B=i*4;for(let j=0;j<4;j++){const k=(j+1)%4;inds.push(A+j,B+j,B+k,A+j,B+k,A+k);}}
 const end=(q.points.length-1)*4;inds.push(0,1,2,0,2,3,end,end+2,end+1,end,end+3,end+2);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(inds);geo.computeVertexNormals();
 return new T.Mesh(geo,c);
}
function feet(T,q,s,c){
 const first=q.points[0],last=q.points.at(-1),angle=Math.atan2(last.yUm-first.yUm,last.xUm-first.xUm);
 return [first,last].map(p=>{const m=box(T,q.stock.footLengthUm*um,q.stock.thicknessUm*um,q.stock.footWidthUm*um,c);
  m.position.set((p.xUm-s.ctr[0])*um,p.centerZUm*um,-(p.yUm-s.ctr[1])*um);m.rotation.y=angle;return m;});
}

export function createNativeRig(T,root){
 if(!T?.Raycaster||!root?.isObject3D)throw Error('Supply the host Three engine and detailed 4523D root.');
 const mechanism=bindMechanism(root);
 const {origin,semi,mouse,power}=mechanism.parts;
 const own={
  coupon:mk(T,0x494d47),gold:mk(T,0xd1a751,{metalness:.42}),guard:mk(T,0xa19b93),
  good:mk(T,0x73bc95,{metalness:.45}),bad:mk(T,0xf28252)
 };
 const {coupon,gold,guard,good,bad}=own;
 const payload=new T.Group();payload.name='08-02 · physical workpiece';origin.add(payload);
 let gen='',lastInput=null,disposed=false;

 // Actions are owned by this particular physical instrument. A host can
 // register accessibility plates without mutating unrelated object metadata.
 const registered=new WeakMap();
 const registerAction=(node,action)=>{
  if(disposed||!node?.isObject3D||!action||typeof action.type!=='string')throw Error('Invalid 4523D action surface.');
  registered.set(node,Object.freeze({...action}));
 };
 const helperMaterial=new T.MeshBasicMaterial({visible:false});
 const hitArea=box(T,.023,.020,.025,helperMaterial);
 hitArea.name='08-02 · Semi Auto hit tolerance';semi.add(hitArea);
 registerAction(hitArea,{type:'gesture',surface:'Semi_Auto_Trigger'});
 registerAction(semi,{type:'gesture',surface:'Semi_Auto_Trigger'});
 registerAction(power,{type:'power',surface:'Power_Rocker'});
 registerAction(mouse,{type:'mouseDrag',surface:'Multi_Mouse'});
 const physicalControl=type=>({power,gesture:semi,mouseDrag:mouse})[type]??null;
 function pick(ray,occluders=[]){
  if(disposed)return null;
  for(const hit of ray.intersectObjects([root,...occluders],true)){
   let o=hit.object,action=null,visible=true;
   while(o){visible=visible&&o.visible!==false;if(!action&&registered.has(o))action=registered.get(o);o=o.parent;}
   if(!visible)continue;
   if(action)return action;
   const materials=Array.isArray(hit.object.material)?hit.object.material:[hit.object.material];
   if(materials.some(m=>m?.visible!==false&&(m?.opacity??1)>.1))return null;
  }
  return null;
 }

 // Record and transform drag in *instrument-local* meters. The model may
 // be translated/yawed by the host. Ray.applyMatrix4 preserves direction
 // under that transform; no world-X/Z or unscaled screen-pixel shortcuts.
 const inverse=new T.Matrix4(),mouseLocal=new T.Vector3();
 function localRay(ray){
  root.updateWorldMatrix(true,false);
  inverse.copy(root.matrixWorld).invert();
  return ray.ray.clone().applyMatrix4(inverse);
 }
 function beginMouseDrag(ray,offset){
  if(disposed||!Array.isArray(offset)||offset.length!==2||offset.some(x=>!Number.isFinite(x)))return null;
  const local=localRay(ray);
  mouse.getWorldPosition(mouseLocal);mouseLocal.applyMatrix4(inverse);
  const plane=new T.Plane(new T.Vector3(0,1,0),-mouseLocal.y);
  const origin=local.intersectPlane(plane,new T.Vector3());
  if(!origin)return null;
  return {plane,origin,offset:[...offset]};
 }
 function mouseDragStep(ray,drag,offset){
  if(disposed||!drag||!Array.isArray(offset)||offset.length!==2||offset.some(x=>!Number.isFinite(x)))return null;
  const point=localRay(ray).intersectPlane(drag.plane,new T.Vector3());
  if(!point)return null;
  const clamp=x=>Math.max(-7000,Math.min(7000,x));
  const desired=[drag.offset[0]+(point.x-drag.origin.x)/(6*um),drag.offset[1]-(point.z-drag.origin.z)/(6*um)];
  // Round normal fine movement to the 10µm teaching jog. At the endpoint,
  // clamp the final absolute coordinate so a fractional rotated alignment
  // cannot round to an out-of-travel command.
  return desired.map((v,i)=>v>=7000?7000-offset[i]:v<=-7000?-7000-offset[i]:
   clamp(offset[i]+Math.round((v-offset[i])/10)*10)-offset[i]);
 }
 function rebuild(s){
  payload.rotation.y=s.turnDeg*Math.PI/180;
  const key=JSON.stringify([s.assembly.input.sampleId,s.mounted,s.assembly.revision,s.assembly.pending,s.result?.fromPadId,s.result?.toPadId,s.result?.gapUm,s.result?.ok,s.apex]);
  if(gen===key&&lastInput===s.assembly.input)return;gen=key;lastInput=s.assembly.input;clearPayload(payload);
  if(!s.mounted)return;
  const sub=box(T,.004,.00022,.004,coupon);sub.position.y=-.00012;payload.add(sub);
  for(const pad of s.assembly.input.pads){
   const mark=box(T,pad.sizeUm[0]*um,.000005,pad.sizeUm[1]*um,gold);
   mark.position.set((pad.centerUm[0]-s.ctr[0])*um,-.000002,-(pad.centerUm[1]-s.ctr[1])*um);payload.add(mark);
  }
  for(const o of s.assembly.input.keepouts){const [x,y]=o.minUm,[X,Y]=o.maxUm;
   const b=box(T,(X-x)*um,o.topUm*um,(Y-y)*um,guard);b.position.set(((X+x)/2-s.ctr[0])*um,o.topUm*.5*um,-((Y+y)/2-s.ctr[1])*um);payload.add(b);}
  for(const b of s.assembly.bonds)if(b.points?.length>1)payload.add(ribbon(T,b,s,gold),...feet(T,b,s,gold));
  if(s.assembly.pending){const a=s.assembly.input.pads.find(p=>p.id===s.assembly.pending.fromPadId);
   const lead=box(T,150*um,25*um,127*um,gold);
   const b=s.assembly.input.pads.find(p=>p.id===s.assembly.pending.toPadId);
   lead.rotation.y=Math.atan2(b.centerUm[1]-a.centerUm[1],b.centerUm[0]-a.centerUm[0]);
   lead.position.set((a.centerUm[0]-s.ctr[0])*um,12.5*um,-(a.centerUm[1]-s.ctr[1])*um);
   payload.add(lead);
  }
  const q=s.result;
  const same=q?.ok&&s.receipt&&q.fromPadId===s.receipt.fromPadId&&q.toPadId===s.receipt.toPadId;
  if(q?.points?.length>1&&!same)payload.add(ribbon(T,q,s,q.ok?good:bad),...feet(T,q,s,q.ok?good:bad));
 }

 function advance(s,time){if(disposed)return;mechanism.advance(s,time);rebuild(s);}
 function dispose(){
  if(disposed)return;disposed=true;
  clearPayload(payload);payload.removeFromParent();hitArea.geometry.dispose();hitArea.removeFromParent();helperMaterial.dispose();
  for(const mat of Object.values(own))mat.dispose();
  // Donor mesh/material or externally registered controls are host-owned.
 }
 return {root,mechanism,parts:mechanism.parts,payload,hitArea,physicalControl,registerAction,pick,beginMouseDrag,mouseDragStep,advance,motionReady:mechanism.motionReady,dispose};
}
