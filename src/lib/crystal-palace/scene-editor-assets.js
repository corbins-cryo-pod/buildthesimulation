import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createPalaceFinishes} from './palace-finishes.js';
import {tableSurface} from './table-surfaces.js';
import {hideLegacyBenchMeshes} from './legacy-bench-removal.js';

export function createDeviceLibrary(base='/models/crystal-palace-vr/'){
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const sources=new Map(), tiles=new Map(), roots=[], pending=new Map();
  let closed=false;
  function release(root){
    const g=new Set(),m=new Set(),t=new Set();
    root.traverse(n=>{if(n.geometry)g.add(n.geometry);for(const mat of [].concat(n.material||[])){m.add(mat);for(const x of Object.values(mat))if(x?.isTexture)t.add(x);}});
    g.forEach(x=>x.dispose());m.forEach(x=>x.dispose());t.forEach(x=>x.dispose());
  }
  async function load(file){
    const gltf=await loader.loadAsync(base+file);
    if(closed){release(gltf.scene);throw Error('Editor closed');}
    roots.push(gltf.scene);hideLegacyBenchMeshes(gltf.scene);gltf.scene.updateMatrixWorld(true);return gltf.scene;
  }
  function collect(root,detail=false){
    root.traverse(node=>{
      const id=node.userData.equipmentId;if(!id)return;
      if(detail){const old=sources.get(id);if(old)old.high=node;return;}
      let tile=null;for(let p=node.parent;p;p=p.parent)if(p.userData.equipmentCell){tile=p.userData.equipmentCell;break;}
      sources.set(id,{node,tile,label:node.userData.equipmentLabel||id});
    });
  }
  async function start(){const root=await load('machines-grab.glb?v=atrium1');collect(root);return sources;}
  function clone(id,high=false){
    const s=sources.get(id), node=high?s?.high:s?.node;if(!node)return null;
    const copy=node.clone(true);copy.matrix.copy(node.matrixWorld);copy.matrix.decompose(copy.position,copy.quaternion,copy.scale);copy.matrixAutoUpdate=true;return copy;
  }
  async function detail(id){
    const s=sources.get(id);if(!s?.tile)return null;if(s.high)return clone(id,true);
    const tile=s.tile;
    if(!pending.has(tile)){
      const v={'cell-33':'atrium1','cell-34':'atrium1','cell-43':'atrium1','cell-44':'atrium1','cell-41':'controls3','cell-42':'controls2'}[tile];
      pending.set(tile,load('equipment-grab/'+tile+'.glb'+(v?'?v='+v:'')).then(root=>{collect(root,true);tiles.set(tile,root);}).catch(e=>{pending.delete(tile);throw e;}));
    }
    await pending.get(tile);return clone(id,true);
  }
  return {start,clone,detail,sources,dispose(){closed=true;roots.forEach(release);roots.length=0;sources.clear();pending.clear();tiles.clear();}};
}

export function customTablePolygon(spec){
  const {shape,width,depth,radius,arc}=spec;
  if(shape==='straight')return [[-width/2,-depth/2],[width/2,-depth/2],[width/2,depth/2],[-width/2,depth/2]];
  const a=THREE.MathUtils.degToRad(arc)/2, n=Math.max(12,Math.ceil(arc/3)), inner=radius-depth/2,outer=radius+depth/2;
  const outerEdge=[],innerEdge=[];
  for(let i=0;i<=n;i++){const t=-a+2*a*i/n;outerEdge.push([outer*Math.sin(t),radius-outer*Math.cos(t)]);innerEdge.push([inner*Math.sin(t),radius-inner*Math.cos(t)]);}
  return outerEdge.concat(innerEdge.reverse());
}
export function validTableSpec(s){
  return !!s&&['straight','curved'].includes(s.shape)&&[s.width,s.depth,s.radius,s.arc,s.height].every(Number.isFinite)&&s.width>=.5&&s.width<=8&&s.depth>=.4&&s.depth<=2&&s.radius>=s.depth/2+.15&&s.radius<=10&&s.arc>=15&&s.arc<=150&&s.height>=.65&&s.height<=1.2;
}
export function makeCustomTable(spec){
  const polygon=customTablePolygon(spec),group=new THREE.Group();
  const steel=new THREE.MeshStandardMaterial({color:0xc9cfcd,metalness:.72,roughness:.28}), frame=new THREE.MeshStandardMaterial({color:0x737b74,metalness:.55,roughness:.33});
  const finishes=createPalaceFinishes();
  finishes.apply(steel,'steel');
  finishes.apply(frame,'enamel');
  const surface=new THREE.Mesh(tableSurface(polygon,spec.height),steel);group.add(surface);
  const legs=[];
  if(spec.shape==='straight'){for(const x of [-spec.width/2+.12,spec.width/2-.12])for(const z of [-spec.depth/2+.1,spec.depth/2-.1])legs.push([x,z]);}
  else {const a=THREE.MathUtils.degToRad(spec.arc)/2, count=Math.max(2,Math.ceil(spec.radius*a*2/1.5));for(let i=0;i<=count;i++){const t=(-a+(2*a)*i/count)*.9;for(const r of [spec.radius-spec.depth/2+.12,spec.radius+spec.depth/2-.12])legs.push([r*Math.sin(t),spec.radius-r*Math.cos(t)]);}}
  const geometry=new THREE.BoxGeometry(.045,spec.height-.09,.045);
  for(const [x,z] of legs){const m=new THREE.Mesh(geometry,frame);m.position.set(x,(spec.height-.09)/2,z);group.add(m);}
  return {group,polygon,dispose(){finishes.dispose();surface.geometry.dispose();geometry.dispose();steel.dispose();frame.dispose();}};
}
