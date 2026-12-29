// Source-backed optical articulation for the exact hashed 4523D donor.
// The archive GLB merged rigid cosmetic parts by material for efficiency.
// A verified triangle-ownership sidecar recovers its original editable
// object boundaries. Never construct replacement optics or move the fixed
// rail with the scope body. Recovered source triangles/materials/normals
// remain exact; the explicitly authored lateral zoom grip version corrects
// two previously buried selectors, with inferred shafts/scale witnesses.
// No accessory dimensions/travel are asserted as OEM measurements.
import {MODEL_SHA256,requiredSourceNode} from './model-asset.mjs';
import {OPTICAL_OWNERSHIP as MAP} from './optics-ownership.mjs';

import {OPTIC_FOCUS_STEP_M,OPTIC_FOCUS_MAX_TICKS,OPTIC_ZOOM_MAX_TICKS,OPTIC_FIELD_DIAMETER_M,OPTIC_ZOOM_RATIO,OPTIC_PIVOT_MAX_DEG,opticsOf,validOptics,fieldDiameterM,minFocusTick} from './accessories.mjs';
export {opticsOf,validOptics,fieldDiameterM} from './accessories.mjs';
// Authored neutral objective-center-to-bond-plane distance .1286m. This
// differs from the Leica S6 standard 110mm, so no optical calibration or
// measured focal length is implied. The geometric field is inspectable.
const REFERENCE_FOCUS_M=.1286;
const DEG=Math.PI/180;
const ACTIVE=new WeakMap();
const fixed=new Set(['Scope rail clamp','Focus carrier shaft','Focus carrier shaft.001']);
const qsig=indices=>{let x=2166136261;for(const n of indices)x=Math.imul(x^n,16777619)>>>0;return x.toString(16).padStart(8,'0');};
const pose=o=>({position:o.position.clone(),quaternion:o.quaternion.clone(),scale:o.scale.clone()});
const restore=(o,p)=>{o.position.copy(p.position);o.quaternion.copy(p.quaternion);o.scale.copy(p.scale);};
const sourceName=o=>o.userData?.name??o.name;
const validTick=(x,lo,hi)=>Number.isInteger(x)&&x>=lo&&x<=hi;
// Retain exact original attribute values, remapping only indices into a
// compact independent geometry. No unreferenced vertices contaminate bounds
// or ray picks. Original borrowed geometry/material are never disposed.
function sliceGeometry(T,g,run){
 if(!g.index||g.morphAttributes&&Object.keys(g.morphAttributes).length||g.groups.length>1)
  throw Error('Unexpected authored optical primitive.');
 const raw=g.index.array.subarray(run.start*3,(run.start+run.count)*3),mapped=new raw.constructor(raw.length);
 const unique=[],byIndex=new Map();
 for(const [i,k] of raw.entries()){
  if(!byIndex.has(k)){byIndex.set(k,unique.length);unique.push(k);}
  mapped[i]=byIndex.get(k);
 }
 const out=new T.BufferGeometry();
 try{
  for(const [name,a] of Object.entries(g.attributes)){
   if(a.isInterleavedBufferAttribute||!a.array)throw Error('Unexpected optical attribute layout.');
   const arr=new a.array.constructor(unique.length*a.itemSize);
   unique.forEach((k,j)=>arr.set(a.array.subarray(k*a.itemSize,(k+1)*a.itemSize),j*a.itemSize));
   const value=new T.BufferAttribute(arr,a.itemSize,a.normalized);value.name=a.name;out.setAttribute(name,value);
  }
  out.setIndex(new T.BufferAttribute(mapped,1,g.index.normalized));out.computeBoundingBox();out.computeBoundingSphere();
  return out;
 }catch(e){out.dispose();throw e;}
}

export function bindOptics(T,root,{visibleZoomGrip=false}={}){
 if(ACTIVE.has(root))throw Error('The exact optical root already has a live binding.');
 if(MAP.glbSha256!==MODEL_SHA256||MAP.triangleCount!==3220)throw Error('Optical ownership does not match the original donor.');
 const optic=requiredSourceNode(root,'Optics_Cluster'),leftFocus=requiredSourceNode(root,'Focus_Knob_L'),rightFocus=requiredSourceNode(root,'Focus_Knob_R');
 const originals=[],owned=[],extra=[],extraMaterials=[],parts=new Map(),focus0=[pose(leftFocus),pose(rightFocus)];
 const pivot=new T.Group();pivot.name='08-02 optical pivot (authored)';
 const carrier=new T.Group();carrier.name='08-02 common focus carriage (authored)';
 pivot.add(carrier);
 let disposed=false,committed=false;
 // Validate every complete packed-primitive partition before installing
 // any new node or changing original visibility. The exact source asset
 // hash is checked by detailedModel; primitive signature guards injection.
 const descriptors=MAP.meshes.map(d=>{
  const mesh=requiredSourceNode(root,d.mesh),g=mesh.geometry;
  if(!mesh.isMesh||mesh.parent!==optic||!g?.index||g.index.count!==d.triangleCount*3||
   g.attributes.position.count!==d.vertexCount||qsig(g.index.array)!==d.indexFNV32||
   Array.isArray(mesh.material)||mesh.matrixAutoUpdate===false)throw Error('Optical donor primitive differs: '+d.mesh);
  let next=0;
  for(const r of d.runs){
   if(r.start!==next||!Number.isInteger(r.count)||r.count<=0||parts.has(r.part))throw Error('Invalid optical ownership partition.');
   next+=r.count;parts.set(r.part,null);
  }
  if(next!==d.triangleCount)throw Error('Incomplete optical triangle partition.');
  return {d,mesh};
 });
 if(parts.size!==MAP.sourceObjects||[...parts.keys()].some(k=>typeof k!=='string'))throw Error('Incomplete source optical inventory.');
 function cleanup(){
  if(disposed)return;disposed=true;
  for(const mesh of extra){mesh.removeFromParent();mesh.geometry.dispose();}
  for(const mat of extraMaterials)mat.dispose();
  for(const {group,mesh} of owned){group.removeFromParent();mesh.geometry.dispose();}
  pivot.removeFromParent();
  for(const {mesh,visible} of originals)mesh.visible=visible;
  restore(leftFocus,focus0[0]);restore(rightFocus,focus0[1]);
  if(committed)ACTIVE.delete(root);
 }
 try{
  for(const {d,mesh} of descriptors){
   mesh.updateMatrix();originals.push({mesh,visible:mesh.visible});
   for(const run of d.runs){
    const group=new T.Group();group.name=run.part;group.userData={sourceOpticalPart:run.part,sourcePackedMesh:d.mesh,sourceTriangleStart:run.start,sourceTriangleCount:run.count};
    group.position.fromArray(run.position);group.quaternion.fromArray(run.quaternion);group.updateMatrix();
    // Express the donor mesh-local coordinates beneath its original
    // editable object's exact pivot. Neutral world triangles are unchanged.
    const child=new T.Mesh(sliceGeometry(T,mesh.geometry,run),mesh.material);
    child.name=run.part+' · donor triangles';child.castShadow=mesh.castShadow;child.receiveShadow=mesh.receiveShadow;
    child.frustumCulled=mesh.frustumCulled;child.renderOrder=mesh.renderOrder;child.layers.mask=mesh.layers.mask;
    child.matrixAutoUpdate=false;child.matrix.copy(group.matrix).invert().multiply(mesh.matrix);child.matrixWorldNeedsUpdate=true;
    group.add(child);owned.push({group,mesh:child});
    (fixed.has(run.part)?optic:carrier).add(group);parts.set(run.part,group);
   }
  }
  for(const {mesh} of originals)mesh.visible=false;
  optic.add(pivot);ACTIVE.set(root,true);committed=true;
 }catch(e){cleanup();throw e;}
 const leftZoom=parts.get('Fine zoom knurled selector'),rightZoom=parts.get('Fine zoom knurled selector.001'),
  lens=parts.get('Objective coated glass');
 if(!leftZoom||!rightZoom||!lens){cleanup();throw Error('Required optical subpart missing.');}
 const sourceZoomPose=[pose(leftZoom),pose(rightZoom)];
 // The donor's original 13mm zoom selectors were fully inside the opaque
 // binocular cast. Leica S family manual pp27,32 describes visible lateral
 // drive knobs on both sides, with right-side scale. K&S Fig2-12 confirms
 // zoom knob placement on its microscope. Preserve exact source meshes and
 // expose a small, explicitly inferred lateral grip correction only in the
 // current single instrument. The unmodified source is still testable.
 const enhancement=visibleZoomGrip?{source:'Leica S Series manual pp27,32; K&S Fig2-12',selectorShiftMm:15.73,shaftDiameterMm:6,shaftLengthMm:11}:null;
 if(visibleZoomGrip){
  try{
   const nickel=parts.get('Focus carrier shaft').children[0].material;
   const tickMat=new T.MeshBasicMaterial({color:0xe3d9c3,toneMapped:false});extraMaterials.push(tickMat);
   [leftZoom,rightZoom].forEach((o,i)=>{
    const sign=i===0?-1:1;o.position.x=sign*.0615;o.quaternion.setFromAxisAngle(new T.Vector3(0,0,1),-sign*Math.PI/2);
    const shaft=new T.Mesh(new T.CylinderGeometry(.003,.003,.011,24),nickel);shaft.name='Inferred lateral zoom shaft '+(i?'R':'L');shaft.rotation.z=-sign*Math.PI/2;shaft.position.set(sign*.0575,o.position.y,o.position.z);shaft.userData.inferred=true;carrier.add(shaft);extra.push(shaft);
    // Right dial: small source-informed virtual scale witness, not the
    // original continuous manufacturer magnification markings.
    if(i===1)for(let k=0;k<11;k++){
     const a=k*.75*Math.PI/10,mark=new T.Mesh(new T.BoxGeometry(.00035,.00009,.0009),tickMat);mark.name='Virtual zoom scale witness '+k;
     mark.position.set(.005*Math.sin(a),.00369,.005*Math.cos(a));mark.rotation.y=a;mark.userData.inferred=true;o.add(mark);extra.push(mark);
    }
   });
  }catch(e){cleanup();throw e;}
 }
 const zoom0=[pose(leftZoom),pose(rightZoom)];
 const tempQ=new T.Quaternion(),tempV=new T.Vector3(),axis=new T.Vector3();
 function advance(s){
  if(disposed)throw Error('Optical binding released.');
  const opt=opticsOf(s);if(!validOptics(opt))throw Error('Invalid saved virtual optical settings.');
  pivot.quaternion.setFromEuler(new T.Euler(opt.pitchDeg*DEG,opt.yawDeg*DEG,0,'YXZ'));
  carrier.position.set(0,opt.focusTick*OPTIC_FOCUS_STEP_M,0);
  [leftFocus,rightFocus].forEach((o,i)=>{restore(o,focus0[i]);o.rotateX(opt.focusTick*Math.PI/12);});
  [leftZoom,rightZoom].forEach((o,i)=>{restore(o,zoom0[i]);o.rotateY(opt.zoomTick*(.75*Math.PI/OPTIC_ZOOM_MAX_TICKS)*(visibleZoomGrip&&i===0?-1:1));});
 }
 function restoreNeutral(){advance({});}
 // The geometric central inspection camera emanates from the actual
 // authored moving objective. No fabricated stereo optics, calibrated depth
 // of field, magnification or measured resolution. Real focus error uses
 // actual versioned geometry and the authored neutral focal plane.
 function geometry(s,tip,camera=null,aspect=1,{visibility=true}={}){
  if(disposed)throw Error('Optical binding released.');
  if(!Number.isFinite(aspect)||aspect<=0||!tip?.isObject3D)throw Error('Invalid geometric inspection target.');
  root.updateWorldMatrix(true,true);
  const center=lens.getWorldPosition(new T.Vector3());
  carrier.getWorldQuaternion(tempQ);axis.set(0,-1,0).applyQuaternion(tempQ).normalize();
  const target=tip.getWorldPosition(new T.Vector3()),delta=target.clone().sub(center);
  const axial=delta.dot(axis),lateral=delta.addScaledVector(axis,-axial).length();
  const diameter=fieldDiameterM(s);
  let firstOpaqueSurface=null,viewObstructed=false;
  if(visibility&&axial>0){
   // Check exactly the parallel scene ray at the tip's projected location,
   // not a fabricated clear view. Start under the actual objective glass.
   const ray=new T.Raycaster(center.clone().add(delta),axis.clone(),.001,axial+.0002);
   const visible=o=>{for(let n=o;n;n=n.parent)if(n.visible===false)return false;return true;};
   const hit=ray.intersectObject(root,true).find(h=>visible(h.object)&&(Array.isArray(h.object.material)?h.object.material:[h.object.material]).some(m=>m?.visible!==false&&(m?.opacity??1)>.1));
   if(hit){firstOpaqueSurface=sourceName(hit.object);viewObstructed=hit.distance<axial-.0002;}
  }
  if(camera){
   if(!camera.isOrthographicCamera)throw Error('Geometric inspection requires a shared-renderer orthographic camera.');
   camera.position.copy(center);camera.up.set(0,0,-1).applyQuaternion(tempQ);camera.lookAt(tempV.copy(center).add(axis));
   camera.near=.001;camera.far=.30;camera.left=-diameter/2;camera.right=diameter/2;camera.top=diameter/(2*aspect);camera.bottom=-diameter/(2*aspect);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  }
  return {center:center.toArray(),axis:axis.toArray(),target:target.toArray(),axialDistanceMm:axial*1000,
   focusErrorMm:(axial-REFERENCE_FOCUS_M)*1000,lateralTargetErrorMm:lateral*1000,fieldDiameterMm:diameter*1000,
   tipWithinField:axial>0&&lateral<=diameter/2,viewObstructed,firstOpaqueSurface,referenceDistanceMm:REFERENCE_FOCUS_M*1000};
 }
 const controls={focusLeft:leftFocus,focusRight:rightFocus,zoomLeft:leftZoom,zoomRight:rightZoom,lens};
 const controlFor=type=>controls[type]??null;
 // True knob axis/location in host world coordinates. Focus x axis is in
 // its source assembly; zoom local y is source cylinder axis after export.
 function turnPlane(type,ray){
  const node=controlFor(type);if(!node||type==='lens'||disposed)return null;
  root.updateWorldMatrix(true,true);node.getWorldQuaternion(tempQ);
  const center=node.getWorldPosition(new T.Vector3()),normal=new T.Vector3(type.startsWith('focus')?1:0,type.startsWith('zoom')?(visibleZoomGrip&&type==='zoomLeft'?-1:1):0,0).applyQuaternion(tempQ).normalize();
  const plane=new T.Plane().setFromNormalAndCoplanarPoint(normal,center),hit=ray.ray.intersectPlane(plane,new T.Vector3());
  if(!hit||hit.distanceTo(center)<.001)return null;
  return {center,normal,plane,vector:hit.sub(center)};
 }
 const maxTick=type=>type.startsWith('focus')?OPTIC_FOCUS_MAX_TICKS:OPTIC_ZOOM_MAX_TICKS;
 const radiansPerTick=type=>type.startsWith('focus')?Math.PI/12:.75*Math.PI/OPTIC_ZOOM_MAX_TICKS;
 function beginTurn(type,ray,s){
  const t=turnPlane(type,ray);if(!t)return null;
  const opt=opticsOf(s),key=type.startsWith('focus')?'focusTick':'zoomTick';
  return {...t,type,key,base:opt[key],minimum:key==='focusTick'?minFocusTick(opt.pitchDeg):0};
 }
 function turnValue(ray,drag){
  if(!drag)return null;
  const hit=ray.ray.intersectPlane(drag.plane,new T.Vector3());if(!hit)return null;
  const v=hit.sub(drag.center);if(v.length()<.001)return null;
  const angle=Math.atan2(drag.normal.dot(drag.vector.clone().cross(v)),drag.vector.dot(v));
  return Math.max(drag.minimum,Math.min(maxTick(drag.type),drag.base+Math.round(angle/radiansPerTick(drag.type))));
 }
 function turnTarget(drag,value){
  if(!drag||!validTick(value,drag.minimum,maxTick(drag.type)))return null;
  const angle=(value-drag.base)*radiansPerTick(drag.type);
  if(Math.abs(angle)>Math.PI-1e-7)return null;
  return drag.vector.clone().applyAxisAngle(drag.normal,angle).add(drag.center);
 }
 return {parts,controls,pivot,carrier,optic,enhancement,sourceZoomPose,advance,restoreNeutral,geometry,beginTurn,turnValue,turnTarget,dispose:cleanup,controlFor};
}
