// The 08-02 physical rig has no camera, renderer, canvas, DOM, iframe or
// imported Three instance. Inject the host's existing Three namespace;
// this is the same rig in standalone, Palace, or a future Foundry adapter.
// The caller owns anchor transforms and the donor's loaded geometry.
import {bindMechanism} from './mechanism.mjs';
import {bindOptics} from './optics-rig.mjs';
import {requiredSourceNode} from './model-asset.mjs';
import {opticsOf,validOptics} from './accessories.mjs';
import {lcdDisplay} from './lcd.mjs';
import {rightPanel} from './right-panel.mjs';
import {keypadVisual} from './keypad-visual.mjs';
import {instrumentIdentity} from './identity-plate.mjs';
import {panelOf,GROSS_SUPPORT_RADIUS_UM,MAX_REARWARD_OFFSET_UM,PAYLOAD_YAW_DEG} from './device.mjs';
import {acceptedRecipeFromAssembly,createAcceptedWorkpieceMaterials,createAcceptedWorkpieceMeshes,predictedRibbonMeshes} from './workpiece-geometry.mjs';
import {createSourceVisualLifetime,createDisposableSourceVisualPermit,SOURCE_VISUAL_SCOPE} from './workpiece-source-ownership.mjs';
// Only the actual constructor closure can bind its existing source payload.
// This registry exposes no live source mutation; the fixture facade below
// is available solely to an isolated Node test against private memory.
const sourceVisualOwners=new WeakMap(),sourceFixtureReceivers=new WeakMap(),sourceTravelerBridges=new WeakSet(),candidateCarrierScopes=new WeakMap();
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
 let sourceFixture=null,sourceLife=null,sourceFixtureUsed=false;
 const sourceCycleReady=mechanism.cyclePoseReady,sourceGrossReady=mechanism.grossPoseReady,sourceHeadReady=mechanism.headMotionReady;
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
 // The private fixture may observe the ordinary source reset only
 // through these exact source-authored functions. Never trust a mutable
 // replacement callback as the mechanism, even if it produces similar
 // final geometry. This extra identity guard is not a live input API.
 const carrierAdvanceMethods=[[mechanism,'advance'],[optics,'advance'],[lcd,'paint'],[rightControls,'advance'],[keypadAppearance,'manualIndicator'],
  [mechanism,'cyclePoseReady'],[mechanism,'grossPoseReady'],[mechanism,'headMotionReady']].map(([o,k])=>[o,k,Object.getOwnPropertyDescriptor(o,k)?.value]);
 const carrierMethodsCurrent=()=>carrierAdvanceMethods.every(([o,k,fn])=>typeof fn==='function'&&Object.getOwnPropertyDescriptor(o,k)?.value===fn);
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
  // Only the isolated fixture has a new pre-attachment provenance stamp.
  // Keep its exact factory-issued geometry handles until that private owner
  // accepts them; an unattached failure cannot rely on clearPayload.
  let unownedIssued=null;
  try{
   const recipe=acceptedRecipeFromAssembly(s.assembly,s.ctr);
   const accepted=createAcceptedWorkpieceMeshes(T,recipe,own);
   if(sourceFixture?.stage==='source'&&!sourceLife){
    unownedIssued=accepted.map(m=>m.geometry);
    sourceLife=createSourceVisualLifetime(sourceFixture.permit,T,root,origin,payload,accepted,own,recipe);
    unownedIssued=null; // exact private source owner now owns cleanup
   }
   payload.add(...accepted);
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
  }catch(error){
   if(sourceLife){try{sourceLife.releaseRig();}catch(cleanup){throw new AggregateError([error,cleanup],'Local source fixture construction and cleanup failed.',{cause:error});}}
   else if(unownedIssued){
    const errors=[error];
    // Exact stock factory-issued geometry only. No attachments/foreign
    // resources or accepted material (still owned by original rig).
    for(const g of new Set(unownedIssued))try{T.BufferGeometry.prototype.dispose.call(g);}catch(cleanup){errors.push(cleanup);}
    if(errors.length>1)throw new AggregateError(errors,'Local source issuance and geometry cleanup failed.',{cause:error});
   }else clearPayload(payload);
   throw error;
  }
 }

 function verifyAccessories(s){if(!validOptics(opticsOf(s))||s.toolLifted!==undefined&&typeof s.toolLifted!=='boolean')throw Error('Invalid source optical/lifter state.');}
 let privateCarrierResetAdvance=false;
 function guardSourceFixture(s){
  if(sourceFixture&&sourceFixture.device!==s)throw Error('Local source fixture refuses a replacement or mounted duplicate.');
  if(sourceFixture&&String(sourceFixture.stage).startsWith('carrier-')&&!privateCarrierResetAdvance)throw Error('Local source fixture refuses unowned carrier mechanism movement.');
 }
 function advance(s,time){if(disposed)return;guardSourceFixture(s);validateMetricRoot(root);verifyAccessories(s);mechanism.advance(s,time);optics.advance(s);rebuild(s);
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
  if(sourceFixture)throw Error('Restore unavailable in the local visual fixture.');
  validateMetricRoot(root);verifyAccessories(s);
  mechanism.restoreNeutral();optics.restoreNeutral();rightControls.restoreNeutral();for(const p of keyPose.values())p.until=0;
  advance(s,time);
 }
 function dispose(){
  if(disposed)return;disposed=true;
  let sourceReleaseError=null;
  if(sourceLife){try{sourceLife.releaseRig();}catch(e){sourceReleaseError=e;}}
  else clearPayload(payload);
  try{sourceFixture?.onRigDispose();}catch(e){sourceReleaseError??=e;}
  payload.removeFromParent();hitArea.geometry.dispose();hitArea.removeFromParent();helperMaterial.dispose();lcd.dispose();rightControls.dispose();keypadAppearance.dispose();identity.dispose();
  rotaryGrip.removeFromParent();collarTop.geometry.dispose();collarSide.geometry.dispose();collarMat.dispose();
  lamp.removeFromParent();lampTarget.removeFromParent();lamp.dispose?.();
  for(const [kind,mat] of Object.entries(own))if(!sourceLife||!['coupon','gold','guard'].includes(kind))mat.dispose();
  for(const [node,p] of keyPose)node.position.y=p.y;
  optics.dispose();mechanism.restoreNeutral();root.updateWorldMatrix(true,true);activeRoots.delete(root);currentRegistryOwner.delete(root);
  // Donor mesh/material or externally registered controls are host-owned.
  if(sourceReleaseError)throw sourceReleaseError;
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

 const fixtureOwner=Object.freeze({
  available:()=>{
   const desc=Object.getOwnPropertyDescriptor(payload,'children'),a=desc?.value,p=Object.getOwnPropertyDescriptor(payload,'parent');
   return !disposed&&!sourceFixtureUsed&&!sourceFixture&&lastInput===null&&gen===''&&p?.value===origin&&Array.isArray(a)&&
    Object.getPrototypeOf(a)===Array.prototype&&Object.getOwnPropertyDescriptor(a,'length')?.value===0&&Reflect.ownKeys(a).length===1;
  },
  start(device,onRigDispose,permit){
   if(!fixtureOwner.available()||!device.mounted||!device.power||device.phase!=='reset'||device.assembly.pending||
      device.assembly.revision!==1||device.assembly.input.sampleId!=='package-fanout-01')throw Error('Require fresh actual native source rig and existing accepted mounted teaching coupon.');
   sourceFixtureUsed=true;sourceFixture={device,stage:'source',onRigDispose,permit};
   advance(device,10000000);
   if(!fixtureOwner.ready(device))throw Error('Actual accepted teaching source pose or visual is not parked/current.');
   return true;
  },
  ready(device){
   try{return !disposed&&sourceFixture?.stage==='source'&&sourceFixture.device===device&&device.mounted===true&&device.power===true&&
    device.phase==='reset'&&!device.assembly.pending&&(device.manualDemand??0)===0&&!device.program?.dialog&&!panelOf(device).stitchPending&&
    device.assembly.revision===1&&device.assembly.input.sampleId==='package-fanout-01'&&10000001>=Math.max(device.headReadyAt,device.stageReadyAt)&&
    mechanism.cyclePoseReady===sourceCycleReady&&mechanism.grossPoseReady===sourceGrossReady&&mechanism.headMotionReady===sourceHeadReady&&
    sourceCycleReady(device)&&sourceGrossReady(device)&&sourceHeadReady(device)&&sourceLife?.sourceIntact()===true;
   }catch{return false;}
  },
  afterWrittenRemoval(device){
   if(disposed||sourceFixture?.stage!=='source'||device.mounted!==false||device.phase!=='reset'||device.assembly.revision!==1)
    throw Error('Unverified disposable source removal.');
   // No source input or public permission. Only called by the private
   // fixture below after exact one-write readback and typed replay.
   sourceLife.take();sourceFixture.device=device;
   if(sourceLife.report()?.status==='carrier'){
    // In this explicit local geometrical illustration only, retain the
    // original verified parked donor during the bare-body extraction.
    // The ordinary real reducer already wrote Remove. Its existing
    // unmounted animation is required at the source home before carry.
    sourceFixture.stage='carrier-extract';
   }else{sourceFixture.stage='travel';advance(device,10000002);}
   if(payload.children.length!==0)throw Error('Source holder is not empty after fixture removal.');
   return true;
  },
  reconcile(){
   if(!sourceFixture||!sourceLife)return false;
   sourceFixture.stage='reconciliation';sourceFixture.device=null;sourceLife.hideCommitted();return true;
  },
  carrierFixtureReady:()=>carrierMethodsCurrent(),
  configureCarrier:scope=>carrierMethodsCurrent()&&sourceLife?.configureCarrier(scope)===true,
  stepCarrier:distance=>sourceLife?.stepCarrier(distance)??null,
  // Private source owner only. This report is bound to the exact retained
  // reducer device object, not merely a matching visual phase or receipt.
  carrierOwnerReport(device){
   if(disposed||!sourceFixture||sourceFixture.device!==device||
      !['carrier-extract','carrier-resetting','carrier-settled'].includes(sourceFixture.stage))return null;
   const observed=sourceLife?.report();
   return !disposed&&sourceFixture.device===device&&['carrier-extract','carrier-resetting','carrier-settled'].includes(sourceFixture.stage)?observed:null;
  },
  settleCarrier(checkRetained){
   // checkRetained is the actual private fixture's closure below; this
   // owner is never exposed as a public callback or authority API.
   if(disposed||!carrierMethodsCurrent()||sourceFixture?.stage!=='carrier-extract'||!checkRetained()||
      sourceLife?.report()?.carrierIllustration?.phase!=='source-home')return null;
   const s=sourceFixture.device;
   if(!checkRetained()||!sourceLife.beginCarrierReset(s))return null;
   sourceFixture.stage='carrier-resetting';
   const resetOwnerCurrent=()=>!disposed&&sourceFixture?.stage==='carrier-resetting'&&sourceFixture.device===s;
   const requireResetCustody=()=>{
    if(!checkRetained()||!resetOwnerCurrent())throw Error('Private source literal/lease/owner changed during ordinary carrier reset.');
   };
   // Exact unchanged source advance, sampled at the ordinary bounded
   // synthetic fixture clock only; no assertions about real instrument
   // timing or physical firmware. Source reset is observed each sample.
   // A reentrant fixture event within an ordinary advance can finish
   // that current call, but may not admit another sample or a receipt.
   try{
    for(let i=1;i<=16;i++){
     requireResetCustody();
     if(!carrierMethodsCurrent())throw Error('Ordinary source reset function changed.');
     const time=10000000+i*100;privateCarrierResetAdvance=true;
     try{advance(s,time);}finally{privateCarrierResetAdvance=false;}
     requireResetCustody();
     if(!carrierMethodsCurrent())throw Error('Ordinary source reset function changed.');
     sourceLife.observeCarrierReset(s,time);
     requireResetCustody();
    }
    requireResetCustody();
    if(!sourceCycleReady(s)||!sourceGrossReady(s)||!sourceHeadReady(s))throw Error('Ordinary modeled unmounted source did not settle.');
    const evidence=sourceLife.finishCarrierReset(s);
    requireResetCustody();
    sourceFixture.stage='carrier-settled';return evidence;
   }finally{privateCarrierResetAdvance=false;}
  },
  startCarrier:()=>sourceFixture?.stage==='carrier-settled'&&carrierMethodsCurrent()&&sourceLife?.startCarrier()===true,
  startCandidateSeat:()=>sourceFixture?.stage==='carrier-settled'&&carrierMethodsCurrent()&&sourceLife?.startCandidateSeat()===true,
  returnHome:()=>sourceLife?.returnHome()===true,
  releaseTraveler:()=>sourceLife?.releaseTraveler()===true,
  reserveReceiver:()=>sourceLife?.reserveReceiver()??null,
  report:()=>sourceLife?.report()??null,
  visual:()=>sourceLife?.visual()??null
 });
 const result={root,mechanism,optics,keypadAppearance,identity,parts:mechanism.parts,payload,hitArea,lcd,rightControls,lamp,manualLed,physicalControl,registerAction,observeRegisteredTriangle,pick,pulseSurface,beginMouseDrag,mouseDragStep,beginManualDrag,manualDragDemand,manualDragTarget,beginGrossDrag,grossDragStep,grossDragTarget,beginRotateDrag,rotateDragValue,rotateDragTarget,advance,restoreParkedPose,motionReady:mechanism.motionReady,stagePoseReady:mechanism.stagePoseReady,grossPoseReady:mechanism.grossPoseReady,headMotionReady:mechanism.headMotionReady,cyclePoseReady:mechanism.cyclePoseReady,manualContactReady:mechanism.manualContactReady,dispose};
 // Only this newly introduced method is protected; all prior rig properties retain their existing semantics.
 Object.defineProperty(result,'observeRegisteredTriangle',{value:observeRegisteredTriangle,enumerable:true,writable:false,configurable:false});
 Object.defineProperty(result,'observeRegisteredTriangleIdentity',{value:observeRegisteredTriangleIdentity,enumerable:true,writable:false,configurable:false});
 nativeRegistryRigs.set(result,registryOwner);currentRegistryOwner.set(root,registryOwner);sourceVisualOwners.set(result,fixtureOwner);return result;
}


// Actual source fixture brand only, never a caller-supplied receipt/plan.
// A browser or production client cannot request a local receiver borrow.
// Private Node-fixture scope only, bound to the actual source rig's current
// literal and one existing carrier. No generic source authority.
export function observeDisposableNativeCarrierScope(scope,action,transfer,root){
 try{return candidateCarrierScopes.get(scope)?.(action,transfer,root)===true;}catch{return false;}
}
export function readDisposableNativeCarrierSourcePlan(scope,transfer,root){
 try{return candidateCarrierScopes.get(scope)?.('fit-plan',transfer,root)??null;}catch{return null;}
}
export function isDisposableNativeSourceTravelerBridge(bridge){return sourceTravelerBridges.has(bridge);}
export async function reserveDisposableNativeSourceTraveler(fixture,receiverScope){
 if(typeof globalThis.window!=='undefined'||globalThis.process?.release?.name!=='node'||!globalThis.process?.env?.NODE_TEST_CONTEXT)
  throw Error('Disposable source receiver bridge is available only in the Node test runner.');
 await import('node:worker_threads');
 // Dynamically obtain the EXACT receiver module's private-scope
 // observer after the Node gate. No arbitrary callback/boolean, and no
 // static native-rig -> receiver-rig module cycle.
 const {observeDisposableStereoSourceScope}=await import('./stereo-receiver-rig.mjs');
 const actual=sourceFixtureReceivers.get(fixture);
 if(!actual||!observeDisposableStereoSourceScope(receiverScope,'reserve'))return null;
 return actual.reserve(receiverScope,observeDisposableStereoSourceScope);
}
// Explicit disposable test fixture, not a native host or source action API.
// Use a real Node named lock over PRIVATE in-memory fixture Storage only.
// Browser/user storage cannot be supplied or accessed; no production gate
// or caller-supplied boolean. Actual source entrance remains unavailable.
export async function createDisposableNativeSourceTransferFixture(rig,mountedRaw){
 if(typeof globalThis.window!=='undefined'||globalThis.process?.release?.name!=='node'||!globalThis.process?.env?.NODE_TEST_CONTEXT)
  throw Error('Disposable native visual transfer is available only in the Node test runner.');
 await import('node:worker_threads');
 const owner=sourceVisualOwners.get(rig),locks=globalThis.navigator?.locks;
 if(!owner?.available()||typeof locks?.request!=='function'||typeof mountedRaw!=='string')throw Error('Require genuine fresh native rig and private fixture source.');
 const api=await import('./session.mjs'),source=await import('./coupon-inspection-handoff.mjs'),codec=await import('./station-custody-live-codec.mjs');
 const originalSha=await source.exactRawSha256(mountedRaw);
 if(originalSha!=='c2eedcf52c566162d8e60d5fb01f5ea846dd983cdd75658628c11ce6e7cc5d98')throw Error('Require exact archived mounted r1 teaching source.');
 const lease=await api.acquireEditorLease(locks,api.STORAGE_KEY);
 if(!lease.held())throw Error('Actual fixture editor lock unavailable.');
 let raw=mountedRaw,reads=0,attempts=0,writes=0,externalChanges=0,closed=false,committing=false,fault=null,nestedTicket=null,nestedResult=null,readFault=false;
 let preparedState=null,lastResult=null,sourceRetired=false,carrierPrepared=false,candidateCarrier=null,candidatePreparing=false,carrierWrittenLiteral=null;
 const tickets=new WeakMap(),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const freeze=Object.freeze;
 const scope=()=>({scope:SOURCE_VISUAL_SCOPE,fixtureOnly:true,durable:false,productionMutationAvailable:false,actualInputVerified:false,
  operationQualified:false,sceneApplied:false,actualPlacementVerified:false,storageWrites:writes});
 const refuse=(code,extra={})=>freeze({ok:false,code,...scope(),...extra});
 const storage={
  getItem(key){if(key!==api.STORAGE_KEY)throw Error('Wrong private fixture key.');reads++;if(readFault){readFault=false;throw Error('Injected private readback fault.');}return raw;},
  setItem(key,next){
   if(key!==api.STORAGE_KEY||typeof next!=='string')throw Error('Wrong private fixture key/value.');
   attempts++;
   const f=fault;fault=null;
   if(f==='quota-before-write')throw new DOMException('Injected private fixture quota refusal.','QuotaExceededError');
   if(f==='nested-before-write'){nestedResult=commit(nestedTicket);nestedTicket=null;}
   raw=next;writes++;
   if(f==='throw-after-write')throw Error('Injected fault after private fixture write.');
   if(f==='readback-unavailable')readFault=true;
  }
 };
 const store=api.createSessionStore(storage,api.STORAGE_KEY,lease.held),start=store.initial,archived=JSON.parse(mountedRaw);
 const originalReceipt=api.assemblyReceipt(start),originalBank=store.programBank();
 const retireSource=()=>{sourceRetired=true;lease.release();};
 const current=()=>{
  if(closed||committing||sourceRetired||preparedState||writes>0)return false;
  if(!lease.held()||raw!==mountedRaw||!store.isCurrent()){retireSource();return false;}
  return owner.ready(start.device);
 };
 try{
  if(!owner.available()||!lease.held()||!store.isCurrent()||!start.device.mounted||!same(api.snapshotSession(start),archived.activeRun)||
    !same(originalBank,archived.programBank)||start.events.length!==57||start.device.assembly.revision!==1||originalBank.revision!==1)
    throw Error('Exact mounted archive replay/bank differs.');
  const permit=await createDisposableSourceVisualPermit();
  if(!owner.available()||!lease.held()||!store.isCurrent())throw Error('Source fixture changed while creating its private Node permit.');
  owner.start(start.device,()=>lease.release(),permit);
 }catch(e){
  lease.release();
  // Exact private fixture setup failure evidence, never production data.
  // No prepare/remove can run before successful setup.
  if(e instanceof Error)Object.defineProperty(e,'fixtureEvidence',{value:freeze({fixtureOnly:true,writes,attempts,priorLiteralRetained:raw===mountedRaw,productionMutationAvailable:false})});
  throw e;
 }
 // A separate, explicit Node fixture path. Its helper is outside public
 // and the built site; only the genuine fixture owner prepares its exact
 // local scene/source geometry. No arbitrary caller path or placement.
 async function prepareCarrierIllustration(receiverRig,receiverProof){
  if(carrierPrepared||candidatePreparing||!current()||!owner.carrierFixtureReady())return refuse('LOCAL_CARRIER_PREPARATION_REFUSED');
  let prepared=null;
  try{
   const {prepareCarrierVisualization}=await import('../../../../tests/helpers/workpiece-carrier-visual.mjs');
   if(!current())return refuse('LOCAL_CARRIER_PREPARATION_REFUSED');
   prepared=prepareCarrierVisualization(rig,receiverRig,receiverProof);
   if(!current()||!owner.configureCarrier(prepared)){prepared.cleanup();return refuse('LOCAL_CARRIER_PREPARATION_REFUSED');}
   carrierPrepared=true;return freeze({ok:true,code:'LOCAL_CARRIER_ILLUSTRATION_PREPARED',...scope(),carrier:prepared.report()});
  }catch(e){if(prepared)try{prepared.cleanup();}catch{}return refuse('LOCAL_CARRIER_PREPARATION_REFUSED',{notice:String(e?.message??e)});}
 }
 // Separate explicit detached candidate. No caller-supplied fit, pose
 // override, receipt or callback; the exact cloned owner row and source
 // geometry are produced inside test-only helpers. Browser path absent.
 async function prepareCandidateCarrierIllustration(receiverRig,receiverProof,receiverToken){
  if(candidatePreparing||carrierPrepared||!current()||!owner.carrierFixtureReady())return refuse('LOCAL_CANDIDATE_CARRIER_PREPARATION_REFUSED');
  candidatePreparing=true;let prepared=null,receiverScope=null,success=false;
  const auth=freeze({kind:'private-node-candidate-carrier-source-scope'}),expectedRoot=receiverRig?.root;
  const literalCurrent=()=>!closed&&!sourceRetired&&lease.held()&&
   ((writes===0&&raw===mountedRaw)||(writes===1&&carrierWrittenLiteral!==null&&raw===carrierWrittenLiteral&&
      (committing||preparedState!==null&&lastResult?.session.device.mounted===false)));
  candidateCarrierScopes.set(auth,(action,transfer,root)=>{
   if(root!==expectedRoot)return false;
   if(action==='retire'){
    // Receiver owner loss never authorizes further motion. Source owns
    // the only cleanup, and keeps a changed literal untouched.
    if(writes===1){retireCarrier();}
    else {retireSource();try{prepared?.cleanup();}catch{}}
    return true;
   }
   if(!literalCurrent())return false;
   if(action==='observe')return candidatePreparing||candidateCarrier===prepared&&carrierPrepared;
   if(action==='attach'||action==='fit-plan'){
    const v=owner.visual(),ok=carrierPrepared&&candidateCarrier===prepared&&writes===1&&transfer===v?.transfer&&
      preparedState.source.source.sampleId==='package-fanout-01'&&preparedState.source.source.revision===1&&
      preparedState.source.geometrySha256==='9427bd8903694a0f491b680296e5e4aa0d4176a2326cff9d41fc2ba7a2e6d4b1'&&
      lastResult.session.events.at(-1).index===58&&prepared?.readyForReceiver(transfer,root)===true;
    return action==='attach'?ok:ok?preparedState.source:null;
   }
   return false;
  });
  try{
   const {openDisposableStereoCarrierScope}=await import('./stereo-receiver-rig.mjs');
   const {prepareCarrierVisualization}=await import('../../../../tests/helpers/workpiece-carrier-visual.mjs');
   if(!current())return refuse('LOCAL_CANDIDATE_CARRIER_PREPARATION_REFUSED');
   receiverScope=openDisposableStereoCarrierScope(receiverRig,receiverToken,auth,receiverProof);
   if(!receiverScope)return refuse('LOCAL_CANDIDATE_CARRIER_PREPARATION_REFUSED',{notice:'Exact private actual receiver owner/service scope unavailable.'});
   prepared=prepareCarrierVisualization(rig,receiverRig,receiverProof,{receiverScope,traveler:owner.visual()});
   if(!current()||!owner.configureCarrier(prepared))return refuse('LOCAL_CANDIDATE_CARRIER_PREPARATION_REFUSED');
   candidateCarrier=prepared;carrierPrepared=true;success=true;
   return freeze({ok:true,code:'LOCAL_CANDIDATE_CARRIER_PREPARED',...scope(),carrier:prepared.report()});
  }catch(e){return refuse('LOCAL_CANDIDATE_CARRIER_PREPARATION_REFUSED',{notice:String(e?.message??e)});}
  finally{
   candidatePreparing=false;
   if(!success){candidateCarrierScopes.delete(auth);try{if(prepared)prepared.cleanup();else receiverScope?.release();}catch{}}
  }
 }
 // A private exact literal/lease observation, not a generic caller
 // attestation. Keep it side-effect-free so the actual ordinary reset can
 // stop at the first stale sample before any further advance. The outer
 // fixture's existing reconciliation path owns the only cleanup.
 function carrierRetainedCurrent(){
  return carrierPrepared&&!closed&&!sourceRetired&&preparedState!==null&&lastResult!==null&&writes===1&&
   lastResult.session.device.mounted===false&&raw===preparedState.raw&&lease.held();
 }
 function retireCarrier(){
  if(carrierPrepared&&preparedState){retireSource();try{owner.reconcile();}catch{}}
 }
 function currentCarrier(expectedPhase=null){
  if(!carrierRetainedCurrent()){retireCarrier();return false;}
  const observed=owner.carrierOwnerReport(lastResult.session.device);
  // The report itself inspects actual current scoped scene objects. A
  // reentrant private raw change during that inspection cannot make its
  // positive result a current receipt.
  if(!carrierRetainedCurrent()||observed?.status!=='carrier'||observed.travelerIntact!==true){
   retireCarrier();return false;
  }
  return expectedPhase===null||observed.carrierIllustration?.phase===expectedPhase;
 }
 function stepCarrierIllustration(distance){
  const phase=owner.report()?.carrierIllustration?.phase,limit=phase==='extract'||phase==='receiver-seat'?.001:phase==='carry'?.02:0;
  if(typeof distance!=='number'||!Number.isFinite(distance)||distance<=0||distance>limit)return refuse('LOCAL_CARRIER_STEP_OUTSIDE_ACTIVE_PATH');
  if(!currentCarrier())return refuse('LOCAL_CARRIER_NOT_CURRENT');
  try{
   const out=owner.stepCarrier(distance);
   if(!out||!currentCarrier(out.phase))throw Error('Local carrier source integrity or current receipt refused.');
   return freeze({ok:true,code:'LOCAL_CARRIER_ILLUSTRATION_STEP',...scope(),carrierStep:out});
  }catch(e){retireCarrier();return refuse('LOCAL_CARRIER_RECONCILIATION_REQUIRED',{notice:String(e?.message??e),retainedLiteral:raw});}
 }
 function settleCarrierSourceIllustration(){
  if(!currentCarrier())return refuse('LOCAL_CARRIER_NOT_CURRENT');
  if(owner.report()?.carrierIllustration?.phase!=='source-home')return refuse('LOCAL_CARRIER_NOT_AT_SOURCE_HOME');
  try{
   const result=owner.settleCarrier(carrierRetainedCurrent);
   if(!result||!currentCarrier('source-ready-to-carry'))throw Error('Actual modeled source reset or current receipt refused.');
   return freeze({ok:true,code:'LOCAL_CARRIER_SOURCE_RESET_VERIFIED',...scope(),resetEvidence:result});
  }catch(e){retireCarrier();return refuse('LOCAL_CARRIER_RECONCILIATION_REQUIRED',{notice:String(e?.message??e),retainedLiteral:raw});}
 }
 function startCarrierIllustration(){
  if(!currentCarrier())return refuse('LOCAL_CARRIER_NOT_CURRENT');
  try{
   const started=owner.startCarrier();
   if(!currentCarrier(started?'carry':null))throw Error('Local carrier source integrity or current receipt refused.');
   return started?freeze({ok:true,code:'LOCAL_CARRIER_ILLUSTRATION_STARTED',...scope()}):refuse('LOCAL_CARRIER_NOT_AT_SOURCE_HOME');
  }catch(e){retireCarrier();return refuse('LOCAL_CARRIER_RECONCILIATION_REQUIRED',{notice:String(e?.message??e),retainedLiteral:raw});}
 }
 function startCandidateSeatIllustration(){
  if(!candidateCarrier||!currentCarrier())return refuse('LOCAL_CANDIDATE_SEAT_NOT_CURRENT');
  if(owner.report()?.carrierIllustration?.phase!=='receiver-landing')return refuse('LOCAL_CANDIDATE_SEAT_NOT_AT_LANDING');
  try{
   const started=owner.startCandidateSeat();
   if(!started||!currentCarrier('receiver-seat'))throw Error('Current actual candidate receiver seat scope refused.');
   return freeze({ok:true,code:'LOCAL_CANDIDATE_SEAT_ILLUSTRATION_STARTED',...scope()});
  }catch(e){retireCarrier();return refuse('LOCAL_CARRIER_RECONCILIATION_REQUIRED',{notice:String(e?.message??e),retainedLiteral:raw});}
 }
 async function prepareRemoval(){
  if(!current())return refuse('SOURCE_OR_LITERAL_REFUSED');
  try{
   const prediction=api.advanceSession(start,{type:'mount',now:10000001});
   if(!prediction.ok||prediction.session===start)throw Error('Existing source reducer refused removal.');
   const expectedRaw=JSON.stringify({schema:api.STATION_SAVE_SCHEMA,activeRun:api.snapshotSession(prediction.session),programBank:originalBank}),
    expectedSha=await source.exactRawSha256(expectedRaw),verified=await codec.openLiveCustodyEnvelope(expectedRaw,expectedSha);
   if(expectedRaw.length!==22055||expectedSha!=='4e23cc71d52cfc2d52bf7669cfa790cfeff980a1fdae48ec5d084c380188de50'||
      verified.sequence!==0||verified.seat!==source.SEATS.home||verified.source.geometrySha256!=='9427bd8903694a0f491b680296e5e4aa0d4176a2326cff9d41fc2ba7a2e6d4b1'||
      !same(verified.source.source.receipt,originalReceipt)||!same(verified.data.programBank,originalBank)||verified.data.activeRun.setup.mounted!==false||
      prediction.session.events.length!==58||!same(prediction.session.events.slice(0,-1),start.events))throw Error('Exact planned unmount receipt changed.');
   if(!current())return refuse('STALE_SOURCE_PREPARATION');
   const ticket=freeze({kind:'private-disposable-source-removal',candidateRawSha256:expectedSha});
   tickets.set(ticket,{expectedRaw,expectedSha,verified,prediction});return freeze({ok:true,code:'SOURCE_REMOVAL_FIXTURE_PREPARED',ticket,...scope()});
  }catch(e){return refuse('SOURCE_REPLAY_REFUSED',{notice:String(e?.message??e)});}
 }
 function commit(ticket){
  const p=tickets.get(ticket);if(p)tickets.delete(ticket);
  if(!p)return refuse('UNTRUSTED_OR_CONSUMED_TICKET');
  if(committing)return refuse('REENTRANT_COMMIT');
  if(!current())return refuse('SOURCE_OR_LITERAL_REFUSED');
  committing=true;const priorWrites=writes;
  try{
   const result=api.applyDurably(start,{type:'mount',now:10000001},store);
   let observed=null;try{observed=storage.getItem(api.STORAGE_KEY);}catch{}
   if(!result.ok||observed!==p.expectedRaw||writes!==priorWrites+1||!same(api.snapshotSession(result.session),p.verified.data.activeRun)||
      !same(api.assemblyReceipt(result.session),originalReceipt)){
    if(writes===priorWrites&&observed===mountedRaw){retireSource();return refuse('WRITE_REFUSED_PRIOR_UNCHANGED');}
    retireSource();
    try{owner.reconcile();}catch(e){return refuse('RECONCILIATION_REQUIRED',{notice:String(e?.message??e),retainedLiteral:raw,actualFixtureWriteCount:writes});}
    return refuse('RECONCILIATION_REQUIRED',{retainedLiteral:raw,actualFixtureWriteCount:writes});
   }
   // Synchronous exact raw readback passed. The body is still the original
   // source visual here. Move it BEFORE normal advance would destroy it.
   if(candidateCarrier)carrierWrittenLiteral=p.expectedRaw;
   try{owner.afterWrittenRemoval(result.session.device);}
   catch(e){
    retireSource();let failure=String(e?.message??e);try{owner.reconcile();}catch(cleanup){failure+='; '+cleanup.message;}
    return refuse('RECONCILIATION_REQUIRED',{notice:failure,retainedLiteral:raw,actualFixtureWriteCount:writes});
   }
   preparedState=p.verified;lastResult=result;
   return freeze({ok:true,code:carrierPrepared?'DISPOSABLE_SOURCE_BODY_CARRIER_ILLUSTRATION':'DISPOSABLE_SOURCE_BODY_DETACHED',...scope(),actualFixtureWriteCount:writes,localVisualRelocated:true,
    exactReadback:true,rawSha256:p.expectedSha,geometrySha256:p.verified.source.geometrySha256,revision:result.session.device.assembly.revision,
    eventIndex:result.session.events.at(-1).index,programBankRevision:originalBank.revision});
  }finally{committing=false;}
 }
 function returnHome(){
  if(closed||!preparedState||!lastResult||sourceRetired||lastResult.session.device.mounted!==false)return refuse('NO_CURRENT_DETACHED_FIXTURE');
  if(raw!==preparedState.raw){retireSource();try{owner.reconcile();}catch{}return refuse('RECONCILIATION_REQUIRED',{retainedLiteral:raw});}
  try{if(!owner.returnHome()){if(owner.report()?.status==='reconciliation-required'){retireSource();return refuse('RECONCILIATION_REQUIRED',{retainedLiteral:raw});}return refuse('STALE_OR_RETURNED_VISUAL');}}
  catch(e){retireSource();try{owner.reconcile();}catch{}return refuse('RECONCILIATION_REQUIRED',{notice:String(e?.message??e),retainedLiteral:raw});}
  return freeze({ok:true,code:'SAME_LOCAL_BODY_RETURNED_TO_DETACHED_HOME',...scope(),localVisualRelocated:true,returnedUnmounted:true});
 }
 function close(){
  if(closed)return false;closed=true;
  try{owner.releaseTraveler();}finally{lease.release();}
  return true;
 }
 const facade=freeze({scope:SOURCE_VISUAL_SCOPE,fixtureOnly:true,prepareCarrierIllustration,prepareCandidateCarrierIllustration,settleCarrierSourceIllustration,startCarrierIllustration,startCandidateSeatIllustration,stepCarrierIllustration,prepareRemoval,commit,returnHome,close,
  raw:()=>raw,stats:()=>freeze({reads,attempts,writes,externalChanges,sourceRetired,leaseObservedActive:lease.held(),productionMutationAvailable:false}),
  report:owner.report,visual:owner.visual,nestedResult:()=>nestedResult,
  // Explicit disposable memory faults; never caller storage or a live
  // success/authority boolean. Real model mutation is separately observed.
  injectFault(kind,ticket=null){
   if(closed||fault!==null||!['quota-before-write','throw-after-write','readback-unavailable','nested-before-write'].includes(kind))
    throw Error('Unknown/overlapping private fixture fault.');
   if(kind==='nested-before-write'){if(!tickets.has(ticket))throw Error('Need exact private prepared ticket.');nestedTicket=ticket;}
   else if(ticket!==null)throw Error('Unexpected ticket.');
   fault=kind;return true;
  },
  replaceLiteralForTest(value){if(closed||typeof value!=='string')throw Error('Require private fixture literal.');raw=value;externalChanges++;return true;}
 });
 function receiverSourceCurrent(){
  if(closed||sourceRetired||!preparedState||!lastResult||writes!==1||lastResult.session.device.mounted!==false)return false;
  if(raw!==preparedState.raw){
   retireSource();try{owner.reconcile();}catch{}return false;
  }
  return true;
 }
 sourceFixtureReceivers.set(facade,Object.freeze({
  reserve(receiverScope,observeReceiver){
   if(!observeReceiver(receiverScope,'reserve')||!receiverSourceCurrent()||owner.report()?.status!=='transfer'||owner.report()?.travelerIntact!==true)return null;
   const borrow=owner.reserveReceiver();if(!borrow)return null;
   const plan=preparedState.source; // exact trusted structural source plan, geometry only
   const receipt=freeze({fixtureOnly:true,sourceStationId:'08-02',sourceRawSha256:preparedState.rawSha256,
    geometrySha256:plan.geometrySha256,sourceModelSha256:plan.source.modelSha256,sampleId:plan.source.sampleId,sourceRevision:plan.source.revision,
    eventIndex:lastResult.session.events.at(-1).index,programBankRevision:originalBank.revision,actualFixtureWrites:writes,
    exactFixtureReadback:true,actualInputVerified:false,productionMutationAvailable:false,operationQualified:false,sourceMounted:false});
   const bridge=freeze({receipt,plan,visual:owner.visual(),
    // Actual private source ownership and current exact literal checked
    // independently of any hypothetical fit plan produced by the receiver.
    intact:attached=>receiverSourceCurrent()&&borrow.intact(attached),
    attach:(tray,receiverRoot,y)=>receiverSourceCurrent()&&observeReceiver(receiverScope,'attach',tray,receiverRoot,y)&&borrow.attach(tray,receiverRoot,y),
    confirm:()=>receiverSourceCurrent()&&observeReceiver(receiverScope,'confirm')&&borrow.confirm(),
    detach:()=>receiverSourceCurrent()&&observeReceiver(receiverScope,'detach')&&borrow.detach(),
    release:()=>borrow.release()
   });sourceTravelerBridges.add(bridge);return bridge;
  }
 }));
 return facade;
}
