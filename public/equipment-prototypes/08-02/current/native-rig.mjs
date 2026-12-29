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
import {acceptedRecipeFromAssembly,createAcceptedWorkpieceMaterials,createAcceptedWorkpieceMeshes,predictedRibbonMeshes} from './workpiece-geometry.mjs';
function nominalMaterialHook(m,key){
 for(let o=m;o;o=Object.getPrototypeOf(o)){
  const d=Object.getOwnPropertyDescriptor(o,key);
  if(d)return Object.hasOwn(d,'value')&&typeof d.value==='function'?d.value:null;
 }return null;
}
function nominalMaterialClass(T,m){
 if(!m)return null;
 const p=Object.getPrototypeOf(m);
 for(const C of [T.MeshStandardMaterial,T.MeshPhysicalMaterial,T.MeshBasicMaterial,T.MeshPhongMaterial,T.MeshLambertMaterial])
  if(C&&p===C.prototype)return C;
 return null;
}
function nominalVertexFlags(T,m){
 const C=nominalMaterialClass(T,m);if(!C)return false;
 const d=Object.getOwnPropertyDescriptor(m,'defines'),expected=C===T.MeshStandardMaterial?['STANDARD']:C===T.MeshPhysicalMaterial?['STANDARD','PHYSICAL']:[];
 if(expected.length){
  if(!d||!Object.hasOwn(d,'value')||Object.getPrototypeOf(d.value)!==Object.prototype)return false;
  const keys=Reflect.ownKeys(d.value);
  if(keys.length!==expected.length||expected.some(k=>{const v=Object.getOwnPropertyDescriptor(d.value,k);return !v||!Object.hasOwn(v,'value')||v.value!=='';}))return false;
 }else if(d)return false;
 const displacement=Object.getOwnPropertyDescriptor(m,'displacementMap');
 return C===T.MeshBasicMaterial?!displacement:!!displacement&&Object.hasOwn(displacement,'value')&&displacement.value===null;
}
function nominalOpaqueFlags(T,m){
 if(!nominalVertexFlags(T,m))return false;
 const values={visible:true,transparent:false,opacity:1,alphaMap:null,_alphaTest:0,alphaHash:false,wireframe:false,
  depthTest:true,depthWrite:true,colorWrite:true,stencilWrite:false,polygonOffset:false,depthFunc:T.LessEqualDepth,
  blending:T.NormalBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation,
  blendSrcAlpha:null,blendDstAlpha:null,blendEquationAlpha:null,alphaToCoverage:false,premultipliedAlpha:false,
  forceSinglePass:false,clipIntersection:false,clipShadows:false};
 const own=k=>Object.getOwnPropertyDescriptor(m,k);
 const data=k=>{const d=own(k);return d&&Object.hasOwn(d,'value')?d.value:undefined;};
 if(Object.entries(values).some(([k,v])=>data(k)!==v)||own('alphaTest')||
  ![T.FrontSide,T.BackSide,T.DoubleSide].includes(data('side')))return false;
 const clipping=data('clippingPlanes');return clipping===null||Array.isArray(clipping)&&clipping.length===0;
}

const activeRoots=new WeakSet();
// Separate provenance brand for the read-only scoped attribution. This
// does not certify a live operation or current full-scene visibility.
const nativeRegistryRigs=new WeakMap(),sourceAttributionOwners=new WeakMap(),currentRegistryOwner=new WeakMap();
const nativeInventorySources=new WeakMap();
// An actual constructor-owned inventory print, not a control registration.
// The supplied point is a scoped nominal geometry observation, NO input.
export function isNativeInventorySource(rig,expected){
 try{
  const q=nativeInventorySources.get(rig),o=q?.mesh;
  if(!q||!activeRoots.has(q.root)||currentRegistryOwner.get(q.root)!==nativeRegistryRigs.get(rig)||
     o!==expected?.object||q.geometry!==expected.geometry||q.material!==expected.material||
     ![208,209].includes(expected.faceIndex)||o.parent!==q.enclosure||
     o.geometry!==q.geometry||!Array.isArray(o.material)||o.material.length!==2||
     o.material[0]!==q.oldMaterial||o.material[1]!==q.material||q.material.map!==q.texture)return false;
  const own=(v,k)=>{const d=Object.getOwnPropertyDescriptor(v,k);return d&&Object.hasOwn(d,'value')?d.value:undefined;};
  const g=q.geometry,idx=own(own(g,'index'),'array'),pos=own(own(own(g,'attributes'),'position'),'array'),groups=own(g,'groups');
  const ids=[439,449,742,439,742,734],corners=[[.144,.027,.35],[.267,.027,.35],[.267,.066,.35],[.144,.027,.35],[.267,.066,.35],[.144,.066,.35]];
  if(!idx||!pos||!Array.isArray(groups)||groups.length!==3||groups[1].start!==624||groups[1].count!==6||groups[1].materialIndex!==1||
    ids.some((v,i)=>idx[624+i]!==v))return false;
  const T=q.T,local=own(o,'matrixAutoUpdate')===true?new T.Matrix4().compose(o.position,o.quaternion,o.scale):o.matrix;
  if(ids.some((v,i)=>new T.Vector3().fromArray(pos,v*3).applyMatrix4(local).toArray().some((a,j)=>!Number.isFinite(a)||Math.abs(a-corners[i][j])>1e-6)))return false;
  const chain=[];for(let n=o;n;n=n.parent){
    if(chain.includes(n)||own(n,'visible')!==true||own(n,'matrixWorldAutoUpdate')!==true||
      n.parent&&!n.parent.children.includes(n))return false;chain.push(n);
  }
  if(!chain.includes(q.root)||!chain.at(-1)?.isScene)return false;
  const world=new T.Matrix4(),enclosureWorld=new T.Matrix4();
  for(let i=chain.length-1;i>=0;i--){
    const n=chain[i],m=own(n,'matrixAutoUpdate')===true?new T.Matrix4().compose(n.position,n.quaternion,n.scale):n.matrix;
    if(!m?.elements?.every(Number.isFinite))return false;world.multiply(m);if(n===q.enclosure)enclosureWorld.copy(world);
  }
  if(!Array.isArray(expected.matrixWorld)||expected.matrixWorld.length!==16||!world.elements.every((v,i)=>v===expected.matrixWorld[i])||
     !Array.isArray(expected.pointWorldM)||expected.pointWorldM.length!==3||!expected.pointWorldM.every(Number.isFinite))return false;
  const p=new T.Vector3().fromArray(expected.pointWorldM).applyMatrix4(enclosureWorld.invert());
  return p.x>=.149&&p.x<=.261&&p.y>=.031&&p.y<=.061&&Math.abs(p.z-.35)<1e-7;
 }catch{return false;}
}

export function isNativeSourceAttribution(value,rig,expected){
 const owner=nativeRegistryRigs.get(rig),observed=sourceAttributionOwners.get(value);
 const methodName=observed?.method===owner?.identify?'observeRegisteredTriangleIdentity':'observeRegisteredTriangle';
 const method=Object.getOwnPropertyDescriptor(rig??{},methodName);
 if(!owner||!observed||observed.owner!==owner||currentRegistryOwner.get(owner.root)!==owner||
  !activeRoots.has(owner.root)||method?.value!==observed.method||![owner.observe,owner.identify].includes(observed.method))return false;
 // With no expected sample, this is a provenance brand only, not freshness.
 if(expected===undefined)return true;
 return expected.method===observed.method&&expected.object===observed.object&&expected.geometry===observed.geometry&&
  expected.material===observed.material&&expected.faceIndex===observed.faceIndex&&
  Array.isArray(expected.pointMachineM)&&expected.pointMachineM.length===3&&
  observed.pointMachineM.every((v,i)=>v===expected.pointMachineM[i]);
}
const um=1e-6;
const mk=(T,color,opts={})=>new T.MeshStandardMaterial({color,roughness:.57,...opts});
function box(T,w,h,d,c){return new T.Mesh(new T.BoxGeometry(w,h,d),c);}
function clearPayload(g){g.traverse(n=>{if(n.geometry)n.geometry.dispose();});g.clear();}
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
  ...createAcceptedWorkpieceMaterials(T),
  good:mk(T,0x73bc95,{metalness:.45}),bad:mk(T,0xf28252)
 };
 const {gold,good,bad}=own;
 const payload=new T.Group();payload.name='08-02 · physical workpiece';origin.add(payload);
 const lcd=lcdDisplay(T,lcdParent);
 let gen='',lastInput=null,disposed=false;
 const registryOwner=Object.freeze({root,observe:observeRegisteredTriangle,identify:observeRegisteredTriangleIdentity});

 // Actions are owned by this particular physical instrument. A host can
 // register accessibility plates without mutating unrelated object metadata.
 const registered=new WeakMap();
 // Initial source authoring only. Public registerAction remains available
 // for existing host/accessibility behavior, but such new/replacement
 // records are not native physical-source attribution provenance.
 const authoredActions=new WeakSet(),authoredMeshes=new WeakMap();let authoringSource=true;
 const registerAction=(node,action)=>{
  if(disposed||!node?.isObject3D||!action||typeof action.type!=='string')throw Error('Invalid 4523D action surface.');
  const record=Object.freeze({...action});registered.set(node,record);
  if(authoringSource)authoredActions.add(record);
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


 // Source-only optional cap observer. Reuses the exact initially authored
 // manual action/mesh of this registry, without adding manualZ to either
 // public triangle attribution method or authorizing any input.
 let directManualSource=null;
 function currentManualCap(){
  try{
   if(disposed||!isVerifiedDetailedModelRoot(root)||!activeRoots.has(root)||
      currentRegistryOwner.get(root)!==registryOwner)return null;
   validateMetricRoot(root);
   const slider=requiredSourceNode(root,'Black thumb slider');
   if(!isVerifiedManualCap(root,manual,slider)||!visibleObject(slider)||!opaque(slider))return null;
   const authored=authoredMeshes.get(slider),action=registered.get(manual);
   if(!authored||authored.registrar!==manual||authored.action!==action||!authoredActions.has(action)||
      action.type!=='manualZ'||action.surface!=='Manual_Z_Trigger'||authored.geometry!==slider.geometry||
      authored.position!==slider.geometry.attributes.position||authored.index!==slider.geometry.index)return null;
   const materials=Array.isArray(slider.material)?slider.material:[slider.material];
   if(materials.length!==1||authored.materials.length!==1||authored.materials[0]!==materials[0]||
      !nominalOpaqueFlags(T,materials[0]))return null;
   const path=[];
   for(let n=slider;n;n=n.parent){
    if(path.includes(n))return null;
    path.push(n);if(n===root)break;
    const children=n.parent?.children;
    if(!Array.isArray(children))return null;
    const members=Array.from({length:children.length},(_,i)=>Object.getOwnPropertyDescriptor(children,String(i)));
    if(!members.every(d=>d&&Object.hasOwn(d,'value'))||!members.some(d=>d.value===n))return null;
   }
   if(path.at(-1)!==root||path.length!==authored.path.length||path.some((n,i)=>n!==authored.path[i])||
      path.find(n=>registered.has(n))!==manual)return null;
   return {slider,action};
  }catch{return null;}
 }
 // Only the private contact ray needs current descendant world matrices;
 // the existing compatibility picker is unchanged. Observe exactly this
 // root and explicit fixture roots in the same current scene, never make
 // a full-scene occlusion/visibility claim or perform a renderer draw.
 function refreshManualContactScope(fixture){
  try{
   if(!Array.isArray(fixture))return null;
   const supplied=Array.from({length:fixture.length},(_,i)=>Object.getOwnPropertyDescriptor(fixture,String(i)));
   if(!supplied.every(d=>d&&Object.hasOwn(d,'value')))return null;
   const targets=[root,...supplied.map(d=>d.value)],seen=new Set(),rows=[];
   function childrenOf(n){
    if(!Array.isArray(n?.children))throw Error('unsupported-contact-scope');
    const members=Array.from({length:n.children.length},(_,i)=>Object.getOwnPropertyDescriptor(n.children,String(i)));
    if(!members.every(d=>d&&Object.hasOwn(d,'value')))throw Error('unsupported-contact-scope');
    return members.map(d=>d.value);
   }
   function ancestry(n){
    const path=[];
    for(let o=n;o;o=o.parent){
     if(!o.isObject3D||o.matrixWorldAutoUpdate!==true||path.includes(o))return null;
     path.push(o);
     if(o.parent&&!childrenOf(o.parent).includes(o))return null;
    }
    return path.at(-1)?.isScene?path:null;
   }
   const scene=ancestry(root)?.at(-1);
   if(!scene||targets.some(n=>!n||ancestry(n)?.at(-1)!==scene))return null;
   function collect(n){
    if(!n?.isObject3D||n.matrixWorldAutoUpdate!==true||seen.has(n))throw Error('unsupported-contact-scope');
    seen.add(n);rows.push({node:n,parent:n.parent});
    for(const child of childrenOf(n)){if(child?.parent!==n)throw Error('unsupported-contact-scope');collect(child);}
   }
   for(const n of targets)collect(n);
   for(const n of targets)n.updateWorldMatrix(true,true);
   for(const row of rows){
    if(row.node.parent!==row.parent||!row.node.matrixWorld.elements.every(Number.isFinite))return null;
    row.world=row.node.matrixWorld.elements.slice();
   }
   return {scene,targets,rows};
  }catch{return null;}
 }
 function sameContactScope(a,b){
  return !!a&&!!b&&a.scene===b.scene&&a.targets.length===b.targets.length&&a.targets.every((n,i)=>n===b.targets[i])&&
    a.rows.length===b.rows.length&&a.rows.every((r,i)=>r.node===b.rows[i].node&&r.parent===b.rows[i].parent&&
      r.world.every((v,j)=>v===b.rows[i].world[j]));
 }
 function manualHandSource(){
  const cap=currentManualCap();if(!cap)return null;
  if(!directManualSource){
   const {slider,action}=cap;
   const contact=(ray,fixture=[])=>{
    const before=currentManualCap(),scope=refreshManualContactScope(fixture),current=currentManualCap();
    if(!before||before.slider!==slider||before.action!==action||!scope||
       !current||current.slider!==slider||current.action!==action||
       pick(ray,scope.targets.slice(1))!==action)return null;
    const first=ray.intersectObjects(scope.targets,true).find(hit=>visibleObject(hit.object)&&
      hit.object.isMesh&&opaque(hit.object));
    const currentScope=refreshManualContactScope(fixture),after=currentManualCap();
    if(!sameContactScope(scope,currentScope)||!after||after.slider!==slider||after.action!==action||first?.object!==slider||
       !first.face||!Number.isInteger(first.faceIndex)||first.faceIndex<0||
       first.faceIndex*3+2>=slider.geometry.index.count)return null;
    return Object.freeze({object:slider,faceIndex:first.faceIndex,point:first.point.clone(),
      normal:first.face.normal.clone().transformDirection(slider.matrixWorld)});
   };
   directManualSource=Object.freeze({slider,action,view:Object.freeze({root,manual,slider,contact})});
  }
  return directManualSource.slider===cap.slider&&directManualSource.action===cap.action?directManualSource.view:null;
 }

 // Pure registrar attribution of an actual scoped geometric triangle.
 // This deliberately does not call pick(), validateMetricRoot(), source
 // raycast/world updates, operation/lease/pose gates or any action. No
 // input authority: the caller must separately establish current scope,
 // rendered-frame, exact live hand identity and all scene blockers.
 function observeRegisteredTriangle(request){return observeRegistryTriangle(request,true);}
 function observeRegisteredTriangleIdentity(request){return observeRegistryTriangle(request,false);}
 function observeRegistryTriangle({scene,object,geometry,material,faceIndex,pointMachineM,layerMask}={},stockHook){
  const receipt=(ok,reason,fields={})=>Object.freeze({kind:stockHook?'registry-triangle-attribution':'registry-triangle-identity-only',ok,reason,
   materialHookVerified:ok&&stockHook,
   completeScene:false,renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false,...fields});
  try{
   const own=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);if(!d||!Object.hasOwn(d,'value'))throw Error('unsupported-data');return d.value;};
   const finite=v=>typeof v==='number'&&Number.isFinite(v);
   if(disposed||!scene?.isScene||scene.parent!==null||!object?.isMesh||object.isInstancedMesh||object.isSkinnedMesh||object.isBatchedMesh||
    !Number.isInteger(faceIndex)||faceIndex<0||!Array.isArray(pointMachineM)||pointMachineM.length!==3||
    ![0,1,2].every(i=>Object.hasOwn(pointMachineM,i)&&finite(pointMachineM[i]))||
    !Number.isInteger(layerMask)||layerMask< -2147483648||layerMask>4294967295||object.geometry!==geometry)
    return receipt(false,'unsupported-source-triangle');
   const sourceLayers=own(object,'layers'),sourceMask=own(sourceLayers,'mask');
   if(Object.getPrototypeOf(sourceLayers)!==T.Layers.prototype||!Number.isInteger(sourceMask)||
      sourceMask< -2147483648||sourceMask>4294967295||!(sourceMask&layerMask))return receipt(false,'unsupported-source-layer');
   const chain=[];
   for(let n=object;n;n=n.parent){
    if(chain.includes(n)||!n.isObject3D||own(n,'visible')!==true||n.matrixWorldAutoUpdate!==true)return receipt(false,'source-membership-unavailable');
    chain.push(n);if(n===scene)break;
    if(!n.parent?.children.includes(n))return receipt(false,'source-membership-unavailable');
   }
   const rootIndex=chain.indexOf(root);
   if(chain.at(-1)!==scene||rootIndex<0||chain.includes(hitArea)||chain.includes(rotaryGrip))return receipt(false,'source-membership-unavailable');
   // The actual weak registry is authoritative only about source
   // attribution. Never infer action from mesh names or enclosing centers.
   const registrar=chain.slice(0,rootIndex+1).find(n=>registered.has(n)),action=registrar&&registered.get(registrar);
   if(!action||!authoredActions.has(action)||!(action.type==='power'||action.type==='toolLifter'||
      action.type==='programKey'&&['up','down','left','right','loop'].includes(action.key)))
    return receipt(false,'unsupported-or-unregistered-source');
   const authored=authoredMeshes.get(object),currentMaterials=Array.isArray(object.material)?object.material:[object.material];
   const path=chain.slice(0,rootIndex+1);
   if(!authored||authored.registrar!==registrar||authored.action!==action||authored.geometry!==geometry||
      authored.position!==geometry?.attributes?.position||authored.index!==geometry?.index||
      authored.materials.length!==currentMaterials.length||authored.materials.some((m,i)=>m!==currentMaterials[i])||
      authored.path.length!==path.length||authored.path.some((n,i)=>n!==path[i]))
    return receipt(false,'unrecognized-authored-source-mesh');
   if(!Object.isFrozen(action)||typeof action.surface!=='string'||!action.surface||
      Reflect.ownKeys(action).some(k=>!['type','surface','key','delta'].includes(k)||
        !Object.hasOwn(Object.getOwnPropertyDescriptor(action,k),'value'))||
      (action.type==='programKey'?(action.key==='loop'?![-1,1].includes(action.delta):Object.hasOwn(action,'delta')):
        Object.hasOwn(action,'key')||Object.hasOwn(action,'delta')))
    return receipt(false,'unsupported-source-action');
   const g=geometry,attrs=own(g,'attributes'),position=own(attrs,'position'),index=own(g,'index');
   if(!g.isBufferGeometry||Object.keys(own(g,'morphAttributes')).length||object.morphTargetInfluences?.length||
     !(position instanceof T.BufferAttribute)||position.getX!==T.BufferAttribute.prototype.getX||
     position.getY!==T.BufferAttribute.prototype.getY||position.getZ!==T.BufferAttribute.prototype.getZ||
     own(position,'itemSize')!==3||own(position,'normalized')!==false)return receipt(false,'unsupported-source-geometry');
   const points=own(position,'array'),count=own(position,'count');
   if(![Float32Array.prototype,Float64Array.prototype].includes(Object.getPrototypeOf(points))||Object.hasOwn(points,'length')||
     Object.hasOwn(points,Symbol.iterator)||!Number.isInteger(count)||points.length!==count*3)return receipt(false,'unsupported-source-geometry');
   let indices=null,total=count;
   if(index!==null){
    if(!(index instanceof T.BufferAttribute)||index.getX!==T.BufferAttribute.prototype.getX||
      own(index,'itemSize')!==1||own(index,'normalized')!==false)return receipt(false,'unsupported-source-geometry');
    indices=own(index,'array');total=own(index,'count');
    if(![Uint8Array.prototype,Uint16Array.prototype,Uint32Array.prototype].includes(Object.getPrototypeOf(indices))||
      Object.hasOwn(indices,'length')||Object.hasOwn(indices,Symbol.iterator)||indices.length!==total)return receipt(false,'unsupported-source-geometry');
   }
   const i=3*faceIndex,drawRange=own(g,'drawRange'),range={start:own(drawRange,'start'),count:own(drawRange,'count')},
     list=Array.isArray(object.material)?object.material:[object.material];
   if(!Number.isInteger(range.start)||range.start<0||!(range.count===Infinity||Number.isInteger(range.count)&&range.count>=0)||
      i+2>=total||i<range.start||i+2>=range.start+range.count)return receipt(false,'unsupported-source-face');
   let selected=list;
   if(Array.isArray(object.material)){
    const groups=own(g,'groups');
    if(!Array.isArray(groups)||!Array.from({length:groups.length},(_,k)=>Object.hasOwn(groups,k)&&
      Object.hasOwn(Object.getOwnPropertyDescriptor(groups,k),'value')).every(Boolean))return receipt(false,'unsupported-source-group');
    const ranges=groups.map(q=>({start:own(q,'start'),count:own(q,'count'),materialIndex:own(q,'materialIndex')}));
    if(ranges.some(q=>!Number.isInteger(q.start)||q.start<0||q.start%3||!Number.isInteger(q.count)||q.count<0||q.count%3||
      !Number.isInteger(q.materialIndex)))return receipt(false,'unsupported-source-group');
    selected=ranges.filter(q=>i>=q.start&&i+2<q.start+q.count).map(q=>list[q.materialIndex]);
   }
   // All overlapping drawn groups for this face must agree exactly.
   if(!selected.length||selected.some(m=>m!==material)||!nominalOpaqueFlags(T,material)||
     nominalMaterialHook(material,'onBeforeRender')!==T.Material.prototype.onBeforeRender||
     stockHook&&(nominalMaterialHook(material,'onBeforeCompile')!==T.Material.prototype.onBeforeCompile||
       nominalMaterialHook(material,'customProgramCacheKey')!==T.Material.prototype.customProgramCacheKey))
    return receipt(false,'unsupported-source-material');
   const vertex=k=>{const j=indices?indices[k]:k;
    if(!Number.isInteger(j)||j<0||j>=count)throw Error('invalid-source-index');
    const a=[points[3*j],points[3*j+1],points[3*j+2]];
    if(!a.every(finite))throw Error('invalid-source-vertex');return new T.Vector3().fromArray(a);};
   // Exact current mesh-to-machine local transform; private matrices only.
   const toMachine=new T.Matrix4();
   for(let j=rootIndex-1;j>=0;j--){
    const n=chain[j],m=n.matrixAutoUpdate===true?new T.Matrix4().compose(n.position,n.quaternion,n.scale):n.matrix.clone();
    if(!m.elements.every(finite)||Math.abs(m.determinant())<1e-12)return receipt(false,'unsupported-source-transform');
    toMachine.multiply(m);
   }
   const a=vertex(i).applyMatrix4(toMachine),b=vertex(i+1).applyMatrix4(toMachine),c=vertex(i+2).applyMatrix4(toMachine);
   const triangle=new T.Triangle(a,b,c),point=new T.Vector3().fromArray(pointMachineM);
   if(!(triangle.getArea()>0)||triangle.closestPointToPoint(point,new T.Vector3()).distanceTo(point)>1e-8)
    return receipt(false,'machine-point-not-on-current-source-face');
   const value=receipt(true,'registered-current-source-triangle',{action,meshName:object.name,faceIndex,
    pointMachineM:Object.freeze(point.toArray())});
   sourceAttributionOwners.set(value,Object.freeze({owner:registryOwner,method:stockHook?observeRegisteredTriangle:observeRegisteredTriangleIdentity,object,geometry,material,faceIndex,pointMachineM:value.pointMachineM}));return value;
  }catch{return receipt(false,'source-attribution-unavailable');}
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
  if(gen===key&&lastInput===s.assembly.input)return;
  gen='';lastInput=null;clearPayload(payload);
  if(!s.mounted){gen=key;lastInput=s.assembly.input;return;}
  try{
   const recipe=acceptedRecipeFromAssembly(s.assembly,s.ctr);
   payload.add(...createAcceptedWorkpieceMeshes(T,recipe,own));
  if(s.assembly.pending){const a=s.assembly.input.pads.find(p=>p.id===s.assembly.pending.fromPadId);
   const lead=box(T,150*um,25*um,127*um,gold);lead.name='Tentative first ribbon contact '+a.id;
   const b=s.assembly.input.pads.find(p=>p.id===s.assembly.pending.toPadId);
   lead.rotation.y=Math.atan2(b.centerUm[1]-a.centerUm[1],b.centerUm[0]-a.centerUm[0]);
   lead.position.set((a.centerUm[0]-s.ctr[0])*um,12.5*um,-(a.centerUm[1]-s.ctr[1])*um);
   payload.add(lead);
  }
  const q=s.result;
  const same=q?.ok&&s.receipt&&q.fromPadId===s.receipt.fromPadId&&q.toPadId===s.receipt.toPadId;
  if(q?.points?.length>1&&!same)payload.add(...predictedRibbonMeshes(T,q,s.ctr,q.ok?good:bad));
  payload.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  gen=key;lastInput=s.assembly.input;
  }catch(error){clearPayload(payload);throw error;}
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
  optics.dispose();mechanism.restoreNeutral();root.updateWorldMatrix(true,true);activeRoots.delete(root);currentRegistryOwner.delete(root);
  // Donor mesh/material or externally registered controls are host-owned.
 }
 // Capture real authored source object identities after all intentional
 // donor/keypad/optics constructor geometry and material setup. We bind
 // no names and no cached transforms: legitimate mechanism motion or
 // in-place material color/emissive state can still be observed, but a
 // newly attached child, reparent or replacement mesh cannot inherit a
 // source action merely through the enclosing registered ancestor.
 root.traverse(node=>{
  if(!node.isMesh||!node.geometry)return;
  const path=[];for(let n=node;n;n=n.parent){path.push(n);if(n===root)break;}
  const registrar=path.find(n=>registered.has(n)),action=registrar&&registered.get(registrar);
  if(!action||!authoredActions.has(action))return;
  authoredMeshes.set(node,Object.freeze({registrar,action,geometry:node.geometry,
   position:node.geometry.attributes.position,index:node.geometry.index,
   materials:Object.freeze(Array.isArray(node.material)?node.material.slice():[node.material]),path:Object.freeze(path)}));
 });
 authoringSource=false;activeRoots.add(root);
 const result={root,mechanism,optics,keypadAppearance,identity,parts:mechanism.parts,payload,hitArea,lcd,rightControls,lamp,manualLed,physicalControl,registerAction,observeRegisteredTriangle,pick,pulseSurface,manualHandSource,beginMouseDrag,mouseDragStep,beginManualDrag,manualDragDemand,manualDragTarget,beginGrossDrag,grossDragStep,grossDragTarget,beginRotateDrag,rotateDragValue,rotateDragTarget,advance,restoreParkedPose,motionReady:mechanism.motionReady,stagePoseReady:mechanism.stagePoseReady,grossPoseReady:mechanism.grossPoseReady,headMotionReady:mechanism.headMotionReady,cyclePoseReady:mechanism.cyclePoseReady,manualContactReady:mechanism.manualContactReady,dispose};
 // Only this newly introduced method is protected; all prior rig properties retain their existing semantics.
 Object.defineProperty(result,'observeRegisteredTriangle',{value:observeRegisteredTriangle,enumerable:true,writable:false,configurable:false});
 Object.defineProperty(result,'manualHandSource',{value:manualHandSource,enumerable:true,writable:false,configurable:false});
 Object.defineProperty(result,'observeRegisteredTriangleIdentity',{value:observeRegisteredTriangleIdentity,enumerable:true,writable:false,configurable:false});
 Object.defineProperty(result,'observeInventoryTriangle',{value:expected=>isNativeInventorySource(result,expected),enumerable:true,writable:false,configurable:false});
 nativeRegistryRigs.set(result,registryOwner);currentRegistryOwner.set(root,registryOwner);
 nativeInventorySources.set(result,Object.freeze({T,root,mesh:identity.mesh,enclosure:identity.enclosure,
  geometry:identity.geometry,material:identity.material,oldMaterial:identity.oldMaterial,texture:identity.texture}));return result;
}
