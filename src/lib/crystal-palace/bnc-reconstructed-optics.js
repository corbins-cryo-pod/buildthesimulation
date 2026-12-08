// Detailed-only virtual OTPG_4 reconstruction. The 4-channel front pattern
// and configurable channel directions come from Doric figures 1.1a and 1.2.
// The Palace's numbered high-detail collars locate the replacement in its
// equipmentBasis. This is not an exact mechanical CAD or a transmitter.
import {
  BoxGeometry, Group, InstancedMesh, LatheGeometry, Matrix4, MeshStandardMaterial, Vector2, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DEVICE = '11-03';
const CELL = 'cell-53';
const MODEL = '/models/crystal-palace-vr/equipment-grab/'+CELL+'.glb';
const SOURCE = 'https://doriclenses.com/downloads/UserManual/OTPG_MANUAL-V1.1.1.pdf#page=3';
const CAP_NAME = 'mesh_8';
const REBUILD = 'Doric OTPG_4 | reconstructed front BNCs';
const RECONSTRUCTION = 'doric-otpg4-v1';
const X = Object.freeze([-.25375, -.22725, -.20025, -.17385]);
const Y = .01051;
const MOUTH = .04740;
const EXPECTED = Object.freeze([44,44,50,56]);
const vec = (...xyz) => Object.freeze(xyz);

export const BNC_RECONSTRUCTED_OPTICS_PORTS = Object.freeze({
  [DEVICE]: Object.freeze(X.map((x,i)=>{
    const portId='ch-'+(i+1),stationPosition=vec(x,Y,MOUTH);
    return Object.freeze({
      deviceId:DEVICE, deviceName:'Doric OTPG_4', id:portId, portId,
      label:'CH '+(i+1)+' · configurable TTL', connector:'BNC', gender:'female',
      direction:'bidirectional', signal:'trigger', signalKinds:vec('trigger'),
      position:stationPosition, normal:vec(0,0,1), stationPosition, modelPath:MODEL,
      modelNode:'Station_11-03/'+REBUILD+'/Reconstructed BNC rims',
      coordinateSpace:'palace-equipment-basis', stationCell:CELL, source:SOURCE,
      placementConfidence:'reconstructed', requiredReconstruction:RECONSTRUCTION,
      detailOnly:true, routable:false, supportedFixture:null,
      simulation:'Cable placement only. No channel configuration or TTL signal simulation.',
      notes:'Reconstructed from the verified four-channel Doric panel in Detailed mode. The original room overlay had solid blind caps. Direction remains unconfigured.',
    });
  })),
});

function holeProfile(profile){
  const g=new LatheGeometry(profile.map(([r,z])=>new Vector2(r,z)),24);
  g.rotateX(Math.PI/2);return g;
}
function addFour(group,name,geometry,material){
  const items=new InstancedMesh(geometry,material,X.length);items.name=name;
  for(const [i,x] of X.entries())items.setMatrixAt(i,new Matrix4().makeTranslation(x,Y,0));
  items.instanceMatrix.needsUpdate=true;items.computeBoundingSphere();group.add(items);
}
function drawSocketBank(station,basis){
  const group=new Group();
  group.name=REBUILD;
  group.userData.opticsSocketReconstruction='Doric OTPG_4 · OEM panel pattern';
  group.matrixAutoUpdate=false;
  group.matrix.copy(station.matrixWorld).invert().multiply(basis);
  // The original metal collar remains behind the replacement. The front
  // ring and two side lugs are modeled volumes, not a view-facing label.
  const shell=holeProfile([
    [.00423,.0415],[.00546,.0415],[.00559,.0431],[.00557,.04698],[.00536,MOUTH],
    [.00421,MOUTH],[.00400,.04709],[.00400,.04287],[.00423,.0415],
  ]);
  const lug1=new BoxGeometry(.00145,.00228,.00283).translate(.00548,0,.04476);
  const lug2=new BoxGeometry(.00145,.00228,.00283).translate(-.00548,0,.04476);
  const rim=mergeGeometries([shell,lug1,lug2]);
  shell.dispose();lug1.dispose();lug2.dispose();
  addFour(group,'Reconstructed BNC rims',rim,
    new MeshStandardMaterial({name:'Satin nickel | virtual BNC',color:0xbec3c2,metalness:.72,roughness:.29}));
  // A recessed insulator hides the old collar's flat end-face, but does
  // not close the top surface. Separate annular female contact at center.
  const liner=holeProfile([
    [0,.04363],[.00394,.04363],[.00402,.04380],[.00402,.04411],
    [.00396,.04420],[.00103,.04420],[.00091,.04431],[.00091,.04385],
    [0,.04385],[0,.04363],
  ]);
  addFour(group,'Recessed dielectric inserts',liner,
    new MeshStandardMaterial({name:'Doric virtual BNC dielectric',color:0x232a2a,metalness:.05,roughness:.69}));
  const contact=holeProfile([
    [.00034,.04404],[.00078,.04404],[.00085,.04521],[.00072,.04536],
    [.00040,.04536],[.00034,.04527],[.00034,.04404],
  ]);
  addFour(group,'Recessed female center contacts',contact,
    new MeshStandardMaterial({name:'Recessed contacts | illustrative brass',color:0xa78858,metalness:.74,roughness:.26}));
  return group;
}

// Mask only complete black cap triangles in the proven source variant. The
// operation keeps all source vertex attributes and changes only the index.
// Future detail exports that fail this fingerprint remain untouched.
function planRemoval(mesh,basis){
  const g=mesh.geometry,idx=g.index,position=g.attributes.position,color=g.attributes.color;
  if(!idx||idx.count%3||!position||!color||g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity)return null;
  const modelToBasis=basis.clone().invert().multiply(mesh.matrixWorld);
  const v=new Vector3(),classes=new Int8Array(position.count);
  classes.fill(-1);
  for(let i=0;i<position.count;i++){
    if(color.getX(i)>.06||color.getY(i)>.06||color.getZ(i)>.06)continue;
    v.fromBufferAttribute(position,i).applyMatrix4(modelToBasis);
    if(v.z<.04380||v.z>.04520)continue;
    classes[i]=X.findIndex(x=>(v.x-x)**2+(v.y-Y)**2<=.00515**2);
  }
  const removed=[0,0,0,0],keep=[];
  for(let i=0;i<idx.count;i+=3){
    const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2),k=classes[a];
    if(k>=0&&classes[b]===k&&classes[c]===k)removed[k]++;
    else keep.push(a,b,c);
  }
  return removed.every((n,i)=>n===EXPECTED[i])?{keep,removed}:null;
}

// Call before registration while parsed mesh world matrices are still in the
// original room frame. If the detailed tile is evicted/reloaded, the same test
// gates the fresh copy. The low-detail base asset is never modified.
export function prepareReconstructedOptics(scene){
  const unchanged={applied:false,removedTriangles:0};
  if(!scene?.updateWorldMatrix)return unchanged;
  scene.updateWorldMatrix(true,true);
  let station;
  scene.traverse(o=>{if(o.userData.equipmentId===DEVICE)station=o;});
  if(!station||station.children.some(o=>o.name===REBUILD))return unchanged;
  const native=station.userData.equipmentBasis;
  if(!Array.isArray(native)||native.length!==16||!native.every(Number.isFinite))return unchanged;
  const cap=station.getObjectByName(CAP_NAME);
  if(!cap?.isMesh)return unchanged;
  const basis=new Matrix4().fromArray(native);
  if(Math.abs(basis.determinant()-1)>.001)return unchanged;
  const removal=planRemoval(cap,basis);
  if(!removal)return unchanged;
  const original=cap.geometry, cleaned=original.clone();
  cleaned.setIndex(removal.keep);
  const replacement=drawSocketBank(station,basis);
  cap.geometry=cleaned;
  station.add(replacement);
  station.userData.bncReconstruction=RECONSTRUCTION;
  // If the source buffer happened to be instanced by another object keep
  // its lifetime under that object; otherwise preserve only the cloned one.
  let stillReferenced=false;
  scene.traverse(o=>{if(o.geometry===original)stillReferenced=true;});
  if(!stillReferenced)original.dispose();
  station.updateWorldMatrix(true,true);
  return {applied:true,removedTriangles:removal.removed.reduce((a,b)=>a+b,0)};
}
