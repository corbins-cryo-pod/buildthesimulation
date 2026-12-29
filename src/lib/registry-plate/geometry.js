import * as T from 'three';
import {buildDeviceMesh,disposeDeviceMesh} from '../devices/geometry.js';
import {getDeviceModel} from '../devices/catalog.js';
import {makeExtra} from './extra-meshes.js';

function names(kind,name,owner,idx) {
 if(kind==='npx-assembly'){
  // GLTFLoader sanitizes spaces and punctuation before placing mesh names.
  const s=name.toLowerCase().replaceAll('_',' ');
  if(/^site |tip reference/.test(s))return 'contacts';
  if(/^shank/.test(s))return 'shank';
  if(/^terminal/.test(s))return 'terminal';
  if(/polyimide/.test(s))return 'flex';
  if(/route|gold|land|appearance pad/.test(s))return 'routes';
  if(/reconstructed|passive/.test(s))return 'electronics';
  return 'base';
 }
 if(owner==='licensed')return /^contact-/.test(name)?'contacts':'insulator';
 if(owner==='contacts')return 'contacts';
 if(kind==='utah')return idx===0?'base':'shanks';
 if(kind==='neuralink')return idx===0?'housing':idx===1?'tab':'threads';
 if(kind==='connexus')return idx===0?'housing':idx<3?'face':'wires';
 if(kind==='stentrode')return name==='scaffold-strut'?'scaffold':name==='contact-mount'?'collars':'lead';
 if(kind==='carbon-row')return idx%3===0?'cores':'sleeves';
 return 'body';
}
const v=()=>new T.Vector3();
function customSamples(mesh){
 const data=mesh.userData.featureSamples || [];return data.map(f=>{const p=new T.Vector3(...f.point).applyMatrix4(mesh.matrixWorld),bounds=new T.Box3().setFromCenterAndSize(new T.Vector3(...f.point),new T.Vector3(...f.size)).applyMatrix4(mesh.matrixWorld);return {p,bounds,name:mesh.name};});
}
function worldPoint(mesh){
 const a=mesh.geometry?.attributes?.position;if(!a?.count)return null;
 // Pick a real vertex near the local centroid rather than attaching a callout
 // at a bounding-box centre (which can be an empty lumen or an inter-shank gap).
 mesh.geometry.computeBoundingBox();const center=mesh.geometry.boundingBox.getCenter(v()),p=v(),point=v();let best=Infinity;
 const step=Math.max(1,Math.floor(a.count/80));for(let i=0;i<a.count;i+=step){p.fromBufferAttribute(a,i);const d=p.distanceToSquared(center);if(d<best){best=d;point.copy(p);}}
 return point.applyMatrix4(mesh.matrixWorld);
}
export async function loadPlateGeometry(record){
 let source;
 if(record.glb){
   const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
   source=(await new GLTFLoader().loadAsync(record.glb)).scene;source.scale.setScalar(1000);
 }else if(record.extra)source=makeExtra(record);
 else source=buildDeviceMesh(getDeviceModel(record.modelId),true).group;
 source.updateMatrixWorld(true);
 const sceneRoot=new T.Group(), parts=[];const byKey=new Map();
 for(const [id,title,detail] of record.parts){const group=new T.Group();group.name=id;sceneRoot.add(group);const part={id,title,detail,group,items:[],bounds:new T.Box3(),samples:[]};parts.push(part);byKey.set(id,part);}
 source.traverse(mesh=>{
   if(!mesh.isMesh)return;
   const owner=record.license?'licensed':mesh.parent?.name==='contact-surfaces'?'contacts':'bodies';
   const key=mesh.userData.registryPart||names(record.kind,mesh.name,owner,mesh.parent.children.indexOf(mesh));
   const part=byKey.get(key);if(!part)throw new Error('Unmapped structural group: '+key);
   const box=new T.Box3().setFromObject(mesh);part.bounds.union(box);part.items.push(mesh);
 });
 const resources={geoms:new Set(),mats:new Set(),textures:new Set(),instances:[]};
 for (const part of parts){
    if(!part.items.length)continue;
    const refs=part.items;
    // Preserve windows/contacts as individually addressable representative feature bounds even when batches render in one draw call.
    const samples=[0,.15,.40,.65,.85,.99].map(q=>refs[Math.min(refs.length-1,Math.floor(q*refs.length))]);
    part.samples=[...new Set(samples)].flatMap(mesh=>{if(mesh.userData.featureSamples)return customSamples(mesh);if(record.kind==='bisc'&&part.id==='contacts'){const pos=mesh.geometry.attributes.position;const list=[];for(const idx of [0,12319,32896,50040,65535]){const a=v().fromBufferAttribute(pos,4*idx),b=v().fromBufferAttribute(pos,4*idx+2);list.push({p:a.clone().add(b).multiplyScalar(.5),bounds:new T.Box3().setFromPoints([a,b]),name:mesh.name});}return list;}return [{p:worldPoint(mesh),bounds:new T.Box3().setFromObject(mesh),name:mesh.name}];}).filter(o=>o.p);
    // Exporters may duplicate identical Plane/Circle/Cylinder instances. Group
    // by validated geometry object or exact unmodified primitive dimensions
    // within a single part. Never merge arbitrary BufferGeometry by appearance.
    const buckets=new Map();
    for(const mesh of refs){
      const g=mesh.geometry;const m=mesh.material;if(!g.attributes.normal)g.computeVertexNormals();
      resources.geoms.add(g);const ma=Array.isArray(m)?m:[m];for(const item of ma){resources.mats.add(item);for(const value of Object.values(item))if(value?.isTexture)resources.textures.add(value);}
      const procedural=!record.glb && ['planar-probe','prima','argus'].includes(record.kind) && ['CircleGeometry','PlaneGeometry'].includes(g.type);
      const gkey=procedural ? g.type+JSON.stringify(g.parameters):g.uuid;
      const key=gkey+ma.map(x=>x.uuid).join('-');if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(mesh);
    }
    for(const group of buckets.values()){
      if(group.length>=4){
       const inst=new T.InstancedMesh(group[0].geometry,group[0].material,group.length);group.forEach((mesh,i)=>inst.setMatrixAt(i,mesh.matrixWorld));
       if(record.id==='BTSD-0001')inst.userData.instanceSites=group.map(m=>m.userData.siteId??null);
       if(record.kind==='connexus')inst.userData.physical=group.map(o=>o.userData);
       if(record.kind==='neuralink')inst.userData.marks=group.map(m=>m.userData.marks);
       if(['time4h','stentrode'].includes(record.kind))inst.userData.instanceMap=group.map(m=>m.userData);
       if(record.id==='BTSD-ACAD-0051'&&group[0].userData.registryPart){
         inst.name=group[0].userData.part;
         inst.userData={part:inst.name,registryPart:part.id,instances:group.map(m=>m.userData)};
       }
       inst.computeBoundingSphere();inst.computeBoundingBox();inst.frustumCulled=true;part.group.add(inst);resources.instances.push(inst);
      }else for(const mesh of group){const copy=new T.Mesh(mesh.geometry,mesh.material);copy.matrixAutoUpdate=false;copy.matrix.copy(mesh.matrixWorld);
        if(mesh.userData.registryPart||record.kind==="stentrode"||record.id==="BTSD-0001"){copy.name=mesh.name;copy.userData=mesh.userData;}
        part.group.add(copy);}
    }
    part.count=refs.length;part.items=[]; // never retain an additional render scene
 }
 source.clear();sceneRoot.updateMatrixWorld(true);
 return {root:sceneRoot,parts:parts.filter(p=>p.count),dispose(){sceneRoot.clear();resources.instances.forEach(m=>m.dispose());resources.geoms.forEach(g=>g.dispose());resources.mats.forEach(m=>m.dispose());resources.textures.forEach(t=>t.dispose());}};
}
