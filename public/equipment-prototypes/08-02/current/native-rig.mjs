// The 08-02 physical rig has no camera, renderer, canvas, DOM, iframe or
// imported Three instance. Inject the host's existing Three namespace;
// this is the same rig in standalone, Palace, or a future Foundry adapter.
// The caller owns anchor transforms and the donor's loaded geometry.
import {bindMechanism} from './mechanism.mjs';
import {bindOptics} from './optics-rig.mjs';
import {requiredSourceNode,isVerifiedDetailedModelRoot,isVerifiedManualCap} from './model-asset.mjs';
import {opticsOf,validOptics} from './accessories.mjs';
import {lcdDisplay} from './lcd.mjs';
import {rightPanel} from './right-panel.mjs';
import {keypadVisual} from './keypad-visual.mjs';
import {instrumentIdentity} from './identity-plate.mjs';
import {panelOf,GROSS_SUPPORT_RADIUS_UM,MAX_REARWARD_OFFSET_UM,PAYLOAD_YAW_DEG} from './device.mjs';
const activeRoots=new WeakSet();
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

// Unit metric basis; translations and rotations are supported, scaling,
// reflection and sheared ancestors cannot be mistaken for actual equipment.
export function validateMetricRoot(root){
 root.updateWorldMatrix(true,false);
 const e=root.matrixWorld.elements;
 const cols=[[e[0],e[1],e[2]],[e[4],e[5],e[6]],[e[8],e[9],e[10]]];
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const tol=1e-6;
 if(e.some(v=>!Number.isFinite(v))||Math.abs(e[3])+Math.abs(e[7])+Math.abs(e[11])+Math.abs(e[15]-1)>tol||
    cols.some(v=>Math.abs(dot(v,v)-1)>tol)||Math.abs(dot(cols[0],cols[1]))>tol||
    Math.abs(dot(cols[0],cols[2]))>tol||Math.abs(dot(cols[1],cols[2]))>tol||
    Math.abs(root.matrixWorld.determinant()-1)>tol)
  throw Error('4523D requires a rigid, unit-scale metric installation. Do not fit or stretch the donor model.');
 return true;
}
export function createNativeRig(T,root,{programMemory=()=>null}={}){
 if(!T?.Raycaster||!root?.isObject3D)throw Error('Supply the host Three engine and detailed 4523D root.');
 if(activeRoots.has(root))throw Error('This detailed 4523D root already has an active instrument rig.');
 validateMetricRoot(root);
 const part=name=>{const o=root.getObjectByName(name);if(!o)throw Error('Missing physical control '+name);return o;};
 const loopPlus=part('Key_LOOP_PLUS'),loopMinus=part('Key_LOOP_MINUS'),lcdParent=part('Digital_Control');
 const searchPlus=part('Key_SEARCH_PLUS'),searchMinus=part('Key_SEARCH_MINUS'),keyUp=part('Key_UP'),keyDown=part('Key_DOWN'),modeKey=part('Key_MANUAL'),enterKey=part('Key_ENTER'),escapeKey=part('Key_ESC');
 const keyLeft=part('Key_LEFT'),keyRight=part('Key_RIGHT'),keyPlus=part('Key_ADDVALUE'),keyMinus=part('Key_SUBVALUE'),keyAdd=part('Key_ADD'),keySave=part('Key_SAVE'),keyLoad=part('Key_LOAD'),tailPlus=part('Key_TAIL_PLUS'),tailMinus=part('Key_TAIL_MINUS');
 const manual=part('Manual_Z_Trigger'),stitch=part('Stitch_Trigger'),right=part('Temperature_Panel'),lampMount=part('Spotlight');
 const mechanism=bindMechanism(root);
 const {origin,semi,mouse,power,gross,holder,lifter}=mechanism.parts;
 const optics=bindOptics(T,root,{visibleZoomGrip:true});
 let keypadAppearance,identity;
 try{keypadAppearance=keypadVisual(T,part('Keypad'),{photoShape:true});identity=instrumentIdentity(T,part('Enclosure'));}
 catch(e){keypadAppearance?.dispose();identity?.dispose();optics.dispose();throw e;}
 const own={
  coupon:mk(T,0x494d47),gold:mk(T,0xd1a751,{metalness:.42}),guard:mk(T,0xa19b93),
  good:mk(T,0x73bc95,{metalness:.45}),bad:mk(T,0xf28252)
 };
 const {coupon,gold,guard,good,bad}=own;
 const payload=new T.Group();payload.name='08-02 · physical workpiece';origin.add(payload);
 const lcd=lcdDisplay(T,lcdParent);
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
 registerAction(gross,{type:'grossDrag',surface:'Gross_Workholder'});
 registerAction(requiredSourceNode(root,'Tool_Lifter • Anodized charcoal'),{type:'toolLifter',surface:lifter.name});
 for(const name of ['focusLeft','focusRight','zoomLeft','zoomRight']){
  const o=optics.controlFor(name);registerAction(o,{type:'opticsTurn',control:name,surface:o.name});
 }
 for(const name of ['Ocular barrel 0.004','Ocular barrel 1.004']){
  const o=optics.parts.get(name);registerAction(o,{type:'scopeView',surface:o.name});
 }
 // The collar is merged into the donor's graphite housing mesh. Author a
 // narrow grip region around its physically visible 125mm wheel at y37mm;
 // never replace the actual collar mesh. Real occluders still win the ray.
 const rotaryGrip=new T.Group();rotaryGrip.name='Rotary_Collar_Grip';holder.add(rotaryGrip);
 const collarMat=new T.MeshBasicMaterial({visible:false});
 const collarTop=new T.Mesh(new T.RingGeometry(.050,.063,64),collarMat);collarTop.rotation.x=-Math.PI/2;collarTop.position.y=.0434;rotaryGrip.add(collarTop);
 const collarSide=new T.Mesh(new T.CylinderGeometry(.063,.063,.0124,64,1,true),collarMat);collarSide.position.y=.037;rotaryGrip.add(collarSide);
 registerAction(rotaryGrip,{type:'rotateDrag',surface:rotaryGrip.name});
 for(const [node,key,delta] of [[loopPlus,'loop',1],[loopMinus,'loop',-1],[searchPlus,'search',1],[searchMinus,'search',-1],[tailPlus,'tail',1],[tailMinus,'tail',-1],
  [keyUp,'up'],[keyDown,'down'],[keyLeft,'left'],[keyRight,'right'],[keyPlus,'plus'],[keyMinus,'minus'],[keyAdd,'add'],[keySave,'save'],[keyLoad,'load']])
  registerAction(node,{type:'programKey',key,surface:node.name,...(delta?{delta}:{})});
 registerAction(modeKey,{type:'manualMode',surface:modeKey.name});
 registerAction(manual,{type:'manualZ',surface:manual.name});
 registerAction(stitch,{type:'programKey',key:'stitch',surface:stitch.name});
 registerAction(enterKey,{type:'programKey',key:'enter',surface:enterKey.name});
 registerAction(escapeKey,{type:'programKey',key:'escape',surface:escapeKey.name});
 let rightControls;
 try{rightControls=rightPanel(T,right,registerAction);}
 catch(e){
  clearPayload(payload);payload.removeFromParent();lcd.dispose();hitArea.geometry.dispose();hitArea.removeFromParent();helperMaterial.dispose();
  rotaryGrip.removeFromParent();collarTop.geometry.dispose();collarSide.geometry.dispose();collarMat.dispose();
  for(const mat of Object.values(own))mat.dispose();keypadAppearance.dispose();identity.dispose();optics.dispose();mechanism.restoreNeutral();throw e;
 }
 // The selected source-photo geometry has an integrated printed virtual
 // MANUAL indication; no separate LED mesh floating over the new cap.
 const manualLed=null;
 // Source Spotlight is an optional actual mechanism. This authored cone
 // is an interactive area light, not a measured intensity or optical path.
 const lamp=new T.SpotLight(0xffeedb,1.6,.55,Math.PI/7,.45,2);
 lamp.name='Virtual area light';lamp.position.set(0,-.088,.075);lamp.visible=false;lampMount.add(lamp);
 // The actual lamp/optical aim stays at the neutral bond target in machine
 // coordinates, not at the moving specimen. Source §3.1.8 describes the
 // optional bullseye centered under the wedge, not a tracking light.
 root.updateWorldMatrix(true,true);
 const lampTarget=new T.Object3D();lampTarget.name='Virtual fixed illumination target';
 lampTarget.position.copy(root.worldToLocal(origin.getWorldPosition(new T.Vector3())));root.add(lampTarget);lamp.target=lampTarget;
 // Identified but not yet modeled actions must not fall through to a
 // function on an enclosing mesh (e.g. Stitch or Manual Z -> mouse drag).
 const unsupported=(o,message)=>{if(o)registerAction(o,{type:'unsupported',surface:o.name,notice:message});};
 const supportedKeys=new Set([loopPlus,loopMinus,searchPlus,searchMinus,tailPlus,tailMinus,keyUp,keyDown,keyLeft,keyRight,keyPlus,keyMinus,keyAdd,keySave,keyLoad,modeKey,enterKey,escapeKey]);
 root.traverse(o=>{
  if(o.name.startsWith('Key_')&&!supportedKeys.has(o)&&!o.name.includes(' • '))
   unsupported(o,'This physical keypad key is identified but not modeled in the selected 4523D configuration.');
 });

 // Artificially small visual key travel is not an OEM displacement spec.
 // Each physical press has its own transient animation and never modifies
 // the underlying saved operation. Both rejected and accepted presses move.
 const keyPose=new Map([...supportedKeys,stitch].map(node=>[node,{y:node.position.y,until:0}]));
 function pulseSurface(action,now){
  if(!Number.isFinite(now)||!action?.surface)return;
  for(const [node,p] of keyPose)if(node.name===action.surface)p.until=now+160;
  rightControls.pulse(action,now);
 }
 const physicalControl=type=>({power,gesture:semi,mouseDrag:mouse,loopPlus,loopMinus,searchPlus,searchMinus,
  keyUp,keyDown,keyLeft,keyRight,keyPlus,keyMinus,keyAdd,keySave,keyLoad,tailPlus,tailMinus,mode:modeKey,enter:enterKey,escape:escapeKey,stitch,manualZ:manual,grossDrag:gross,rotateDrag:rotaryGrip,toolLifter:lifter,ocularLeft:optics.parts.get('Ocular barrel 0.004'),ocularRight:optics.parts.get('Ocular barrel 1.004')})[type]??optics.controlFor(type)??rightControls.get(type);
 const under=(node,parent)=>{for(let o=node;o;o=o.parent)if(o===parent)return true;return false;};
 const visibleObject=node=>{for(let o=node;o;o=o.parent)if(o.visible===false)return false;return true;};
 const opaque=node=>{const materials=Array.isArray(node.material)?node.material:[node.material];return materials.some(m=>m?.visible!==false&&(m?.opacity??1)>.1);};
 function pick(ray,occluders=[]){
  if(disposed)return null;
  validateMetricRoot(root);
  const hits=ray.intersectObjects([root,...occluders],true);
  for(const [i,hit] of hits.entries()){
   let o=hit.object,action=null;
   while(o){if(!action&&registered.has(o))action=registered.get(o);o=o.parent;}
   if(!visibleObject(hit.object))continue;
   if(action){
    // The inferred collar grip proxy must have a real opaque donor-holder
    // surface immediately behind it, rather than an invisible ring over
    // empty air. First visible obstruction wins; tolerance is 4mm in this
    // exact metric model, not a manufacturing tolerance.
    if(action.surface===rotaryGrip.name&&under(hit.object,rotaryGrip)){
     const witness=hits.slice(i+1).find(h=>visibleObject(h.object)&&opaque(h.object));
     if(!witness||witness.distance-hit.distance>.004||!under(witness.object,holder)||under(witness.object,rotaryGrip))continue;
    }
    return action;
   }
   if(opaque(hit.object))return null;
  }
  return null;
 }

 // Optional source-only direct-hand fixture observation. No normal input
 // invokes this observer. Only the checksum-validated actual parsed root,
 // original Manual Z ownership, and visible donor triangle may qualify.
 let directManualSource=null;
 function manualHandSource(){
  if(disposed||!isVerifiedDetailedModelRoot(root)||!activeRoots.has(root))return null;
  let slider;try{validateMetricRoot(root);slider=requiredSourceNode(root,'Black thumb slider');}catch{return null;}
  if(!isVerifiedManualCap(root,manual,slider)||!visibleObject(slider)||!opaque(slider)||
     slider.geometry?.attributes?.position?.count!==277||slider.geometry?.index?.count!==564||
     registered.get(manual)?.type!=='manualZ')return null;
  if(!directManualSource){
   const contact=(ray,fixture=[])=>{
    if(!manualHandSource())return null;
    if(pick(ray,fixture)?.surface!=='Manual_Z_Trigger')return null;
    const first=ray.intersectObjects([root,...fixture],true).find(hit=>visibleObject(hit.object)&&
      hit.object.isMesh&&opaque(hit.object));
    if(first?.object!==slider||!first.face||!Number.isInteger(first.faceIndex))return null;
    return Object.freeze({object:slider,faceIndex:first.faceIndex,point:first.point.clone(),
      normal:first.face.normal.clone().transformDirection(slider.matrixWorld)});
   };
   directManualSource=Object.freeze({slider,view:Object.freeze({root,manual,slider,contact})});
  }
  const q=directManualSource;
  if(q.slider!==slider)return null;
  // Expose no writable source geometry baseline or registration map.
  return q.view;
 }

 // Record and transform drag in *instrument-local* meters. The model may
 // be translated/yawed by the host. Ray.applyMatrix4 preserves direction
 // under that transform; no world-X/Z or unscaled screen-pixel shortcuts.
 const inverse=new T.Matrix4(),mouseLocal=new T.Vector3();
 function localRay(ray){
  validateMetricRoot(root);
  inverse.copy(root.matrixWorld).invert();
  return ray.ray.clone().applyMatrix4(inverse);
 }
 // Desktop input represents progressive thumb pressure as a normalized
 // machine-local drag toward the Multi Mouse body. The 18 mm input span
 // and 2.8 mm rendered button movement are teaching mappings, not an OEM
 // measurement. A controller can supply normalized analog pressure instead.
 function beginManualDrag(ray){
  if(disposed)return null;
  const local=localRay(ray),center=manual.getWorldPosition(mouseLocal).applyMatrix4(inverse);
  const plane=new T.Plane(new T.Vector3(0,1,0),-center.y),start=local.intersectPlane(plane,new T.Vector3());
  return start?{plane,startX:start.x,startZ:start.z}:null;
 }
 // Non-mutating projection of input travel, used by actual browser ray
 // tests. Operator events still go through real pointer capture and drag.
 function manualDragTarget(ray,demand){
  const start=beginManualDrag(ray);if(!start||!Number.isFinite(demand)||demand<0||demand>1)return null;
  return root.localToWorld(new T.Vector3(start.startX+.018*demand,-start.plane.constant,start.startZ));
 }
 function manualDragDemand(ray,drag){
  if(disposed||!drag)return null;
  const point=localRay(ray).intersectPlane(drag.plane,new T.Vector3());
  return point?Math.round(Math.max(0,Math.min(1,(point.x-drag.startX)/.018))*20)/20:null;
 }
 function fixturePlane(ray,height){
  const local=localRay(ray),center=holder.getWorldPosition(mouseLocal).applyMatrix4(inverse).clone();
  const plane=new T.Plane(new T.Vector3(0,1,0),-(center.y+height)),point=local.intersectPlane(plane,new T.Vector3());
  return point?{plane,point,center}:null;
 }
 function beginGrossDrag(ray,offset){
  if(disposed||!Array.isArray(offset)||offset.length!==2||offset.some(x=>!Number.isFinite(x)))return null;
  const f=fixturePlane(ray,.047);return f?{...f,offset:[...offset]}:null;
 }
 function grossDragStep(ray,drag,offset,fine=[0,0]){
  if(disposed||!drag||!Array.isArray(offset)||offset.length!==2||offset.some(x=>!Number.isFinite(x))||!Array.isArray(fine)||fine.length!==2||fine.some(x=>!Number.isFinite(x)))return null;
  const point=localRay(ray).intersectPlane(drag.plane,new T.Vector3());if(!point)return null;
  const desired=[drag.offset[0]+(point.x-drag.point.x)/um,drag.offset[1]-(point.z-drag.point.z)/um].map(v=>Math.round(v/100)*100);
  desired[1]=Math.min(desired[1],MAX_REARWARD_OFFSET_UM,MAX_REARWARD_OFFSET_UM-fine[1]);
  const length=Math.hypot(...desired),limit=GROSS_SUPPORT_RADIUS_UM;
  const q=length>limit?desired.map(v=>v*limit/length):desired;
  return q.map((v,i)=>v-offset[i]);
 }
 function grossDragTarget(ray,offset,delta){
  const start=beginGrossDrag(ray,offset);if(!start||!Array.isArray(delta)||delta.length!==2||delta.some(v=>!Number.isFinite(v)))return null;
  return root.localToWorld(start.point.clone().add(new T.Vector3(delta[0]*um,0,-delta[1]*um)));
 }
 function beginRotateDrag(ray,turn){
  if(disposed||!Number.isFinite(turn))return null;
  const f=fixturePlane(ray,.0434);if(!f)return null;
  const dx=f.point.x-f.center.x,dz=f.point.z-f.center.z,radius=Math.hypot(dx,dz);if(radius<.02)return null;
  return {...f,radius,angle:Math.atan2(-dz,dx),turn};
 }
 function rotateDragValue(ray,drag){
  if(disposed||!drag)return null;
  const point=localRay(ray).intersectPlane(drag.plane,new T.Vector3());if(!point)return null;
  const dx=point.x-drag.center.x,dz=point.z-drag.center.z;if(Math.hypot(dx,dz)<.02)return null;
  const angle=Math.atan2(-dz,dx),diff=Math.atan2(Math.sin(angle-drag.angle),Math.cos(angle-drag.angle));
  return ((Math.round(drag.turn+diff*180/Math.PI)%360)+360)%360;
 }
 function rotateDragTarget(ray,turn,delta){
  const start=beginRotateDrag(ray,turn);if(!start||!Number.isFinite(delta))return null;
  const a=start.angle+delta*Math.PI/180;
  return root.localToWorld(new T.Vector3(start.center.x+start.radius*Math.cos(a),start.point.y,start.center.z-start.radius*Math.sin(a)));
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
  // The physical Workholder now rotates relative to its donor neutral;
  // the specimen keeps its fixed reference yaw inside that assembly.
  payload.rotation.y=PAYLOAD_YAW_DEG*Math.PI/180;
  const key=JSON.stringify([s.assembly.input.sampleId,s.mounted,s.assembly.revision,s.assembly.pending,s.result?.fromPadId,s.result?.toPadId,s.result?.gapUm,s.result?.ok,s.apex]);
  if(gen===key&&lastInput===s.assembly.input)return;gen=key;lastInput=s.assembly.input;clearPayload(payload);
  if(!s.mounted)return;
  const sub=box(T,.004,.00022,.004,coupon);sub.name='Inert coupon · '+s.assembly.input.sampleId;sub.position.y=-.00012;payload.add(sub);
  for(const pad of s.assembly.input.pads){
   const mark=box(T,pad.sizeUm[0]*um,.000005,pad.sizeUm[1]*um,gold);mark.name='Physical pad '+pad.id;
   mark.position.set((pad.centerUm[0]-s.ctr[0])*um,-.000002,-(pad.centerUm[1]-s.ctr[1])*um);payload.add(mark);
  }
  for(const o of s.assembly.input.keepouts){const [x,y]=o.minUm,[X,Y]=o.maxUm;
   const b=box(T,(X-x)*um,o.topUm*um,(Y-y)*um,guard);b.name='Physical keep-out '+o.id;b.position.set(((X+x)/2-s.ctr[0])*um,o.topUm*.5*um,-((Y+y)/2-s.ctr[1])*um);payload.add(b);}
  for(const b of s.assembly.bonds)if(b.points?.length>1){const w=ribbon(T,b,s,gold),contacts=feet(T,b,s,gold);w.name='Accepted ribbon '+b.bondId;contacts.forEach((c,j)=>c.name='Accepted contact '+(j?b.toPadId:b.fromPadId));payload.add(w,...contacts);}
  if(s.assembly.pending){const a=s.assembly.input.pads.find(p=>p.id===s.assembly.pending.fromPadId);
   const lead=box(T,150*um,25*um,127*um,gold);lead.name='Tentative first ribbon contact '+a.id;
   const b=s.assembly.input.pads.find(p=>p.id===s.assembly.pending.toPadId);
   lead.rotation.y=Math.atan2(b.centerUm[1]-a.centerUm[1],b.centerUm[0]-a.centerUm[0]);
   lead.position.set((a.centerUm[0]-s.ctr[0])*um,12.5*um,-(a.centerUm[1]-s.ctr[1])*um);
   payload.add(lead);
  }
  const q=s.result;
  const same=q?.ok&&s.receipt&&q.fromPadId===s.receipt.fromPadId&&q.toPadId===s.receipt.toPadId;
  if(q?.points?.length>1&&!same){const w=ribbon(T,q,s,q.ok?good:bad),contacts=feet(T,q,s,q.ok?good:bad);w.name='Predicted ribbon route';contacts.forEach((c,j)=>c.name='Predicted contact '+(j?q.toPadId:q.fromPadId));payload.add(w,...contacts);}
  payload.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 }

 function verifyAccessories(s){if(!validOptics(opticsOf(s))||s.toolLifted!==undefined&&typeof s.toolLifted!=='boolean')throw Error('Invalid source optical/lifter state.');}
 function advance(s,time){if(disposed)return;validateMetricRoot(root);verifyAccessories(s);mechanism.advance(s,time);optics.advance(s);rebuild(s);
  let bankInfo=null;try{if(s.program?.dialog==='save'||s.program?.dialog==='load')bankInfo=programMemory(s);}catch{}
  lcd.paint(s,bankInfo);
  const panel=panelOf(s);rightControls.advance(s,time);lamp.visible=s.power&&panel.light;
  keypadAppearance.manualIndicator(s.power&&panel.mode==='manual');
  for(const [node,p] of keyPose)node.position.y=p.y-(time<p.until?.0013:0);
 }
 // Explicit historical pose restoration on the SAME loaded root. This is
 // invoked only after the caller's durable workpiece replacement succeeds.
 // No animated old->new path is implied; that unrecorded motion could
 // cross actual source screws or the combined rear clearance stop.
 function restoreParkedPose(s,time){
  if(disposed||s.phase!=='reset')throw Error('Restore only a verified parked 4523D state.');
  validateMetricRoot(root);verifyAccessories(s);
  mechanism.restoreNeutral();optics.restoreNeutral();rightControls.restoreNeutral();for(const p of keyPose.values())p.until=0;
  advance(s,time);
 }
 function dispose(){
  if(disposed)return;disposed=true;
  clearPayload(payload);payload.removeFromParent();hitArea.geometry.dispose();hitArea.removeFromParent();helperMaterial.dispose();lcd.dispose();rightControls.dispose();keypadAppearance.dispose();identity.dispose();
  rotaryGrip.removeFromParent();collarTop.geometry.dispose();collarSide.geometry.dispose();collarMat.dispose();
  lamp.removeFromParent();lampTarget.removeFromParent();lamp.dispose?.();
  for(const mat of Object.values(own))mat.dispose();
  for(const [node,p] of keyPose)node.position.y=p.y;
  optics.dispose();mechanism.restoreNeutral();root.updateWorldMatrix(true,true);activeRoots.delete(root);
  // Donor mesh/material or externally registered controls are host-owned.
 }
 activeRoots.add(root);
 return {root,mechanism,optics,keypadAppearance,identity,parts:mechanism.parts,payload,hitArea,lcd,rightControls,lamp,manualLed,physicalControl,registerAction,pick,pulseSurface,manualHandSource,beginMouseDrag,mouseDragStep,beginManualDrag,manualDragDemand,manualDragTarget,beginGrossDrag,grossDragStep,grossDragTarget,beginRotateDrag,rotateDragValue,rotateDragTarget,advance,restoreParkedPose,motionReady:mechanism.motionReady,stagePoseReady:mechanism.stagePoseReady,grossPoseReady:mechanism.grossPoseReady,headMotionReady:mechanism.headMotionReady,cyclePoseReady:mechanism.cyclePoseReady,manualContactReady:mechanism.manualContactReady,dispose};
}
