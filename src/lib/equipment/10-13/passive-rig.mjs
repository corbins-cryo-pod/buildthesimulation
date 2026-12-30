// Exact independent engineering assets, with the existing detailed TiN
// geometry batched without replacing a site by a picking plane or a new mesh.
// Source original transforms, material and visibility comparator remain separate.
import * as T from 'three';
const need=(x,m)=>{if(!x)throw Error(m)};
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const finite=a=>a.every(Number.isFinite);
export const ASSETS=Object.freeze(['shank','assembly','history']);
export const VIEWS=Object.freeze(['whole','site','tip','side']);
export function validateMap(map){
 need(Array.isArray(map)&&map.length===960,'Missing original 960-site map');
 for(let i=0;i<960;i++){const p=map[i];need(p.siteId===i&&Number.isInteger(p.row)&&p.row===Math.floor(i/2)&&p.sizeUm===12&&p.zUm===12&&finite([p.xUm,p.yUm,p.zUm,p.sizeUm]),'Original coordinate identity unavailable')}
 return map;
}
export function sourceBatch(source,map,name){
 validateMap(map);need(name==='shank'||name==='assembly','Unknown original engineering source');
 need(source.isGroup&&source.children.length===1,'Original source root unavailable');
 const root=source.children[0],expected=name==='shank'?966:1133;
 need(root.children.length===expected&&same(root.scale.toArray(),[.001,.001,.001])&&root.userData?.specification?.revision==='BTS-NPX1-R1','Original metric root or variant unavailable');
 const sites=Array(960).fill(null),others=[];
 for(const child of root.children){
  const i=child.userData?.site_id;
  if(Number.isInteger(i)){need(i>=0&&i<960&&!sites[i]&&child.isMesh&&child.parent===root&&same(child.scale.toArray(),[1,1,1])&&same(child.quaternion.toArray(),[0,0,0,1])&&child.children.length===0&&child.userData.row===map[i].row,'Original source site identity unavailable');sites[i]=child}
  else {need(child.isMesh&&child.parent===root&&child.children.length===0,'Unexpected original source object');others.push(child)}
 }
 need(sites.every(Boolean)&&others.length===expected-960,'Incomplete original source assembly');
 const first=sites[0],geom=first.geometry,material=first.material;need(!Array.isArray(material)&&geom.getIndex()?.count===1794*3,'Original detailed site geometry unavailable');
 for(let i=0;i<960;i++){const o=sites[i],q=map[i];need(o.geometry===geom&&o.material===material&&o.visible&&o.position.toArray().every((x,k)=>Math.abs(x*.001*1e6-[q.xUm,q.yUm,q.zUm][k])<=2e-9),'Original site mesh, material or coordinate changed')}
 // Exact native original per-site local matrix (the existing mm→m root is
 // untouched). Keep original source meshes attached but hide duplicate draws.
 const batch=new T.InstancedMesh(geom,material,960);batch.name='NPX1 original relief — exact instanced source';batch.userData.sourceMesh=geom.uuid;
 for(let i=0;i<960;i++){const o=sites[i];o.updateMatrix();batch.setMatrixAt(i,o.matrix);o.visible=false}
 batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();root.add(batch);
 const check=new T.Matrix4();for(let i=0;i<960;i++){batch.getMatrixAt(i,check);const a=sites[i].matrix.toArray(),b=check.toArray();
  // Native GPU InstancedMesh matrices are Float32. Require precisely that
  // representation of each original binary64 source transform, no ad hoc
  // fitted coordinates or extra scale. This is a display precision limit.
  need(b.every((x,k)=>x===Math.fround(a[k])),'Exact native instance transform changed')}
 return {name,source,root,batch,sites,others,geometry:geom,material};
}
function visible(m){for(let p=m;p;p=p.parent)if(!p.visible)return false;return true}
// This verified historical GLB has 203 flat, explicit authored matrices.
// GLTFLoader decomposes them into descriptive TRS, then normal world updates
// recompose them. Keep the same loader nodes/geometry/material/hierarchy,
// but restore their exact authored local coefficients (including zero sign).
export function preserveHistoryMatrices(gltf,verifiedBytes){
 const d=new DataView(verifiedBytes);need(d.byteLength>=20&&d.getUint32(0,true)===0x46546c67&&d.getUint32(4,true)===2&&d.getUint32(8,true)===d.byteLength&&d.getUint32(16,true)===0x4e4f534a,'Original history GLB directory unavailable');
 const n=d.getUint32(12,true);need(n>0&&n+20<=d.byteLength,'Original history JSON unavailable');
 const raw=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(verifiedBytes,20,n)));
 const {scene,parser}=gltf,defs=raw.nodes,loaded=parser.json.nodes,list=raw.scenes?.[raw.scene??0]?.nodes;
 need(scene.isGroup&&scene.children.length===203&&defs?.length===203&&loaded?.length===203&&list?.length===203&&new Set(list).size===203,'Original flat history node roster unavailable');
 const plan=[],seen=new Set();
 for(let k=0;k<scene.children.length;k++){
  const o=scene.children[k],a=parser.associations.get(o),i=list[k],v=defs[i],p=loaded[i];
  need(Number.isInteger(i)&&i>=0&&i<203&&!seen.has(i)&&o.isMesh&&o.parent===scene&&o.children.length===0&&a?.nodes===i&&((i===196&&v?.mesh===196&&v.extensions?.EXT_mesh_gpu_instancing&&o.isInstancedMesh&&Object.keys(a).length===1)||(i!==196&&!o.isInstancedMesh&&a.meshes===v?.mesh&&a.primitives===0))&&p?.mesh===v.mesh&&!v.children&&!Object.hasOwn(v,'translation')&&!Object.hasOwn(v,'rotation')&&!Object.hasOwn(v,'scale'),'Original history loader node association changed');
  const m=v.matrix;need(Array.isArray(m)&&m.length===16&&finite(m)&&Array.isArray(p.matrix)&&p.matrix.length===16&&m.every((x,j)=>Object.is(x,p.matrix[j])),'Original history authored matrix unavailable');
  plan.push([o,m]);seen.add(i);
 }
 need(seen.size===203,'Incomplete original history matrix roster');
 for(const [o,m]of plan){o.matrix.fromArray(m);o.matrixAutoUpdate=false}
 scene.updateMatrixWorld(true);
 return scene;
}
export function buildRig(shank,assembly,history,map){
 const variants={shank:sourceBatch(shank,map,'shank'),assembly:sourceBatch(assembly,map,'assembly')};
 need(history.isGroup&&history.children.length===203,'Original separate installed history unavailable');
 const historyMeshes=[];history.traverse(o=>{if(o.isMesh)historyMeshes.push(o)});need(historyMeshes.length===203&&historyMeshes.every(m=>m.userData?.site_id===undefined),'Original history source identity unavailable');
 const root=new T.Group(),anchor=new T.Group();root.name='NPX1 source-preserving separate inspection';anchor.name='Display translation only';root.add(anchor);
 anchor.add(shank,assembly);root.add(history);
 const ring=new T.Mesh(new T.RingGeometry(10e-6,13e-6,36),new T.MeshBasicMaterial({color:0xcaa05c,side:T.DoubleSide,depthWrite:false}));
 ring.name='Selected-site mark — nonphysical';ring.raycast=()=>{};anchor.add(ring);
 let current='shank';
 function selectAsset(name){need(ASSETS.includes(name),'Unknown source asset');current=name;shank.visible=name==='shank';assembly.visible=name==='assembly';history.visible=name==='history';ring.visible=name!=='history'}
 function pose(state,map){need(Number.isInteger(state.yShiftUm)&&Math.abs(state.yShiftUm)<=5000,'Display offset unavailable');anchor.position.set(0,state.yShiftUm*1e-6,0);const p=map[state.bank*384+state.channel];need(p,'Selected original site unavailable');ring.position.set(p.xUm*1e-6,p.yUm*1e-6,13.2e-6);root.updateMatrixWorld(true)}
 function nearest(ray){
  root.updateMatrixWorld(true);const v=variants[current],targets=current==='history'?historyMeshes: [v.batch,...v.others];
  // Include every visible original source surface (including package and
  // passivation). Only a first exact original relief face can select a site.
  const hits=ray.intersectObjects(targets.filter(visible),false);if(!hits.length)return null;
  function identify(h){const m=h.object,i=h.instanceId;
   return {sourceAsset:current,object:m.name,meshUUID:m.uuid,sourceUUID:v&&m===v.batch?v.sites[i]?.uuid??null:m.uuid,siteId:v&&m===v.batch&&Number.isInteger(i)?i:null,distance:h.distance,faceIndex:h.faceIndex,point:h.point.toArray()};
  }
  const h=identify(hits[0]);
  if(h.siteId!==null&&hits.slice(1).some(q=>q.distance===h.distance&&identify(q).siteId!==h.siteId))return {...h,siteId:null};
  return h;
 }
 selectAsset('shank');
 return {root,anchor,variants,history,historyMeshes,ring,selectAsset,pose,nearest,current:()=>current};
}
// Fixed authored metric fields, not an adaptive object fit. A selected macro
// follows the known original site coordinate; its field size does not vary.
export function fixedView(asset,view,site,shift){
 need(ASSETS.includes(asset)&&VIEWS.includes(view)&&site&&finite([site.xUm,site.yUm,site.zUm,shift]),'Invalid source view');
 if(asset==='history')return {eye:[.47,1.23,-.09],target:[.07475,.979,-.5977862417325377],height:.42,near:.001,far:3,view:'whole'};
 const y=shift*1e-6,sy=site.yUm*1e-6+y,sx=site.xUm*1e-6;
 if(view==='site')return {eye:[sx,sy,.001],target:[sx,sy,12e-6],height:.00014,near:.000001,far:.25,view};
 if(view==='tip')return {eye:[0,.00029+y,.0012],target:[0,.00029+y,0],height:.00062,near:.000001,far:.25,view};
 if(asset==='assembly'){return {eye:view==='side'?[.11,.039+y,.007]:[.039,.051+y,.115],target:[0,.036+y,.003],height:.092,near:.000001,far:.5,view}}
 return {eye:view==='side'?[.018,.005+y,.001]:[.003,.006+y,.018],target:[0,.005+y,0],height:.0135,near:.000001,far:.25,view};
}
