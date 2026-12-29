import {SOURCE_SHA,SOURCE_POSE} from './state.mjs';
// Narrow loader for this exact internally authored mesh-only glTF, not a general asset importer.
export async function loadRig(T,buffer){
 const v=new DataView(buffer);
 if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==buffer.byteLength||!globalThis.crypto?.subtle)throw Error('Invalid donor or unavailable integrity check.');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),x=>x.toString(16).padStart(2,'0')).join('');
 if(hash!==SOURCE_SHA)throw Error('Authored donor integrity mismatch.');
 const size=v.getUint32(12,true),start=20+size+8,j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,size)));
 if(j.nodes.length!==32||j.meshes.length!==15||j.materials.length!==22||j.extensionsUsed?.length)throw Error('Unexpected authored node layout.');
 const attr=id=>{
  const a=j.accessors[id],b=j.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null,N={VEC3:3,VEC2:2,SCALAR:1}[a.type];
  if(!C||!N||b.byteStride||a.sparse||a.normalized)throw Error('Unsupported donor accessor.');
  return new T.BufferAttribute(new C(buffer,start+(b.byteOffset||0)+(a.byteOffset||0),a.count*N),N);
 };
 const mats=j.materials.map(d=>{
  const p=d.pbrMetallicRoughness,c=p.baseColorFactor;
  return new T.MeshStandardMaterial({name:d.name,color:new T.Color(c[0],c[1],c[2]),metalness:p.metallicFactor,roughness:p.roughnessFactor,side:d.doubleSided?T.DoubleSide:T.FrontSide});
 });
 const map={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv'};
 let triangles=0;
 const nodes=j.nodes.map(d=>{
  const g=new T.Group();g.name=d.name;if(d.translation)g.position.fromArray(d.translation);if(d.rotation)g.quaternion.fromArray(d.rotation);if(d.scale)g.scale.fromArray(d.scale);
  if(d.mesh!==undefined)for(const m of j.meshes[d.mesh].primitives){
   if(m.mode!==undefined&&m.mode!==4)throw Error('Unsupported primitive.');
   const geo=new T.BufferGeometry();for(const [k,id] of Object.entries(m.attributes))geo.setAttribute(map[k],attr(id));geo.setIndex(attr(m.indices));
   triangles+=geo.index.count/3;geo.computeBoundingBox();geo.computeBoundingSphere();
   const mesh=new T.Mesh(geo,mats[m.material]);mesh.name=d.name+'-primitive';g.add(mesh);
  }
  return g;
 });
 for(const [i,d] of j.nodes.entries())for(const child of d.children??[])nodes[i].add(nodes[child]);
 const root=new T.Group();root.name='BTS-FijiG2-source';for(const i of j.scenes[j.scene].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);
 if(triangles!==43712)throw Error('Donor triangle total mismatch.');
 const lookup=n=>{const item=root.getObjectByName(n);if(!item)throw Error('Missing authored node '+n);return item};
 const door=lookup('LoadDoorPivot'),gate=lookup('GateSlide'),travel=lookup('ArmTravelX'),lift=lookup('ArmLiftY'),covers=lookup('InspectionCovers'),lock=lookup('SeatLoadLock'),reactor=lookup('SeatReactor'),carrier=lookup('InertCarrier');
 const sleeves=['SleeveQuarter','SleeveHalf','SleeveThreeQuarter'].map((n,i)=>{const node=lookup(n);return{node,x:node.position.x,fraction:(i+1)/4}});
 const source=lock.getWorldPosition(new T.Vector3()),dest=reactor.getWorldPosition(new T.Vector3()),bench=new T.Vector3(...SOURCE_POSE.bench);
 if(source.distanceTo(new T.Vector3(...SOURCE_POSE.lock))>1e-6||dest.distanceTo(new T.Vector3(...SOURCE_POSE.reactor))>1e-6)throw Error('Source endpoint mismatch.');
 const pad=new T.Mesh(new T.BoxGeometry(.21,.025,.21),new T.MeshStandardMaterial({color:'#8d8170',roughness:.76}));pad.name='BTS virtual staging pad';pad.position.copy(bench);pad.position.y-=.0125;root.add(pad);
 return {root,nodes,door,gate,travel,lift,covers,lock,reactor,carrier,sleeves,source,dest,bench,pad,doorQ:door.quaternion.clone(),gateY:gate.position.y,travelX:travel.position.x,liftY:lift.position.y,triangles,hash};
}
const flags=s=>[s.lid==='open'?1:0,s.gate==='open'?1:0,s.horizontal==='reactor'?1:0,s.vertical==='high'?1:0];
export function poseOf(T,r,s){
 const [door,gate,travel,lift]=flags(s);
 const body=s.custody==='none'||s.custody==='recovered'?r.bench.clone():s.custody==='arm'?r.source.clone().lerp(r.dest,travel).add(new T.Vector3(0,lift*SOURCE_POSE.liftM,0)):s.custody==='reactor'?r.dest.clone():r.source.clone();
 return {axis:[door,gate,travel,lift],body};
}
export function applyPose(T,r,pose,cutaway=false){
 const [d,g,x,y]=pose.axis;
 r.door.quaternion.copy(r.doorQ);r.door.rotateX(SOURCE_POSE.lidDeg*Math.PI/180*d);
 r.gate.position.y=r.gateY+SOURCE_POSE.gateM*g;r.travel.position.x=r.travelX+(r.dest.x-r.source.x)*x;r.lift.position.y=r.liftY+SOURCE_POSE.liftM*y;
 for(const s of r.sleeves)s.node.position.x=s.x+s.fraction*(r.dest.x-r.source.x)*x;
 r.covers.visible=!cutaway;r.door.visible=!cutaway;
 r.root.updateMatrixWorld(true);r.carrier.position.copy(r.carrier.parent.worldToLocal(pose.body.clone()));r.root.updateMatrixWorld(true);
}
export function mixPose(T,from,to,u,command){
 const t=Math.min(1,Math.max(0,u)),ease=t*t*(3-2*t);
 const axis=from.axis.map((v,i)=>v+(to.axis[i]-v)*ease);
 let body=from.body.clone().lerp(to.body,ease);
 if(command==='LOAD'||command==='UNLOAD'){
  // Invented hand-transfer illustration: raise, translate, lower over the open access.
  const a=from.body.clone(),b=to.body.clone(),height=Math.max(a.y,b.y)+.18;
  if(t<.25){body=a.clone();body.y=a.y+(height-a.y)*t/.25;}
  else if(t<.75){body=a.clone().lerp(b,(t-.25)/.5);body.y=height;}
  else{body=b.clone();body.y=height+(b.y-height)*(t-.75)/.25;}
 }
 return {axis,body};
}
const nodeMap={LoadDoorPivot:'lid',GateSlide:'gate',InertCarrier:'sample',ArmLiftY:'lift',ArmTravelX:'travel'};
export function nodeAction(o,root){
 let result=null;for(let x=o;x;x=x.parent){if(!x.visible)return null;if(x===root)return result;if(!result&&nodeMap[x.name])result=nodeMap[x.name]}return null;
}
export const CAMERA_VIEWS=Object.freeze({
 system:{p:[1.90,2.13,2.92],t:[.14,1.01,0]},
 lock:{p:[1.20,1.80,.90],t:[.59,1.23,.02]},
 transfer:{p:[.96,1.82,1.17],t:[.36,1.195,.12]},
 rear:{p:[2.24,2.01,-2.91],t:[.19,1.02,0]}
});
