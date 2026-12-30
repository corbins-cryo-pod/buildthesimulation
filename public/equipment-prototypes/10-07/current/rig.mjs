import {ORIGINAL,EMBEDDED,fetchExact,verifyBytes,freeze} from './identity.mjs';
const req=(a,m)=>{if(!a)throw Error(m)};
export const SOURCE_ROOT='Original MP-285/T documentary geometry 10-07';
export const RIG_NAMES=freeze(['controller','stand','stage_base','slide_x','slide_xy','slide_z','sample_base','inert_cube','joystick','joy_xy','joy_x','joy_y','joy_z']);
export const ORIGIN=freeze([.2085,.125,.016]);
export const ALL_ACTIONS=freeze({joy_xy:{type:'caseNext'},joy_x:{type:'fixture',id:'rotated-axis'},joy_y:{type:'fixture',id:'positive-bound'},joy_z:{type:'fixture',id:'negative-z'}});
export async function decodeOriginal(T,bytes,canContinue=()=>true){
 await verifyBytes(bytes,ORIGINAL.geometry);if(!canContinue())return null;
 const d=new DataView(bytes),len=d.getUint32(12,true);
 req(d.getUint32(0,true)===0x46546c67&&d.getUint32(4,true)===2&&d.getUint32(8,true)===bytes.byteLength&&len===25092&&d.getUint32(16,true)===0x4e4f534a&&d.getUint32(20+len,true)===EMBEDDED.bytes&&d.getUint32(24+len,true)===0x004e4942,'Unexpected exact original GLB container.');
 const j=JSON.parse(new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes.slice(20,20+len))),bin=bytes.slice(28+len);
 await verifyBytes(bin,EMBEDDED);if(!canContinue())return null;
 req(j.asset.version==='2.0'&&j.nodes.length===13&&j.meshes.length===13&&j.materials.length===14&&j.accessors.length===108&&j.buffers.length===1&&j.buffers[0].byteLength===bin.byteLength&&j.scenes.length===1&&j.scenes[0].nodes.length===13&&!j.images?.length&&!j.animations?.length&&same(j.nodes.map(n=>n.name),RIG_NAMES),'Unexpected exact original topology.');
 const mats=j.materials.map(m=>{const p=m.pbrMetallicRoughness;return new T.MeshStandardMaterial({name:m.name,color:new T.Color(...p.baseColorFactor.slice(0,3)),opacity:p.baseColorFactor[3],transparent:m.alphaMode==='BLEND',depthWrite:m.alphaMode!=='BLEND',metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,side:m.doubleSided?T.DoubleSide:T.FrontSide,emissive:new T.Color(...(m.emissiveFactor??[0,0,0]))})});
 const attr=i=>{const a=j.accessors[i],b=j.bufferViews[a.bufferView],offset=(b.byteOffset??0)+(a.byteOffset??0);req(b.buffer===0&&!a.sparse&&!a.normalized&&!b.byteStride&&(a.byteOffset??0)===0,'Unexpected original source accessor.');
  if(a.componentType===5123&&a.type==='SCALAR'&&b.byteLength===a.count*2)return new T.BufferAttribute(new Uint16Array(bin,offset,a.count),1);
  req(a.componentType===5126&&a.type==='VEC3'&&b.byteLength===a.count*12,'Unexpected original vertex or normal.');return new T.BufferAttribute(new Float32Array(bin,offset,a.count*3),3)
 };
 const source=new T.Group();source.name=SOURCE_ROOT;let draws=0,tris=0;
 for(const n of j.nodes){req(!n.matrix&&!n.children?.length&&Number.isInteger(n.mesh),'Unexpected original source node.');const group=new T.Group();group.name=n.name;group.userData.original=true;group.userData.sourceNode=n.name;group.userData.originalExtras=freeze(n.extras??{});group.position.fromArray(n.translation??[0,0,0]);group.quaternion.fromArray(n.rotation??[0,0,0,1]);group.scale.fromArray(n.scale??[1,1,1]);req(n.mesh===source.children.length,'Unexpected original mesh order.');
  for(const [i,p] of j.meshes[n.mesh].primitives.entries()){req((p.mode??4)===4&&Object.keys(p.attributes).join(',')==='POSITION,NORMAL'&&p.indices!==undefined,'Unexpected source primitive.');const g=new T.BufferGeometry();g.setAttribute('position',attr(p.attributes.POSITION));g.setAttribute('normal',attr(p.attributes.NORMAL));g.setIndex(attr(p.indices));g.computeBoundingBox();g.computeBoundingSphere();const mesh=new T.Mesh(g,mats[p.material]);mesh.name=n.name+' · '+i;mesh.userData.original=true;mesh.userData.sourceName=n.name;mesh.userData.sourcePrimitive=i;group.add(mesh);draws++;tris+=g.index.count/3}
  source.add(group)
 }
 req(draws===36&&tris===2108&&same(j.scenes[0].nodes,Array.from({length:13},(_,i)=>i)),'Exact original geometry count mismatch.');source.updateMatrixWorld(true);return source
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export async function loadOriginal(T,fetcher=fetch,canContinue=()=>true){const bytes=await fetchExact(ORIGINAL.geometry,fetcher);if(!canContinue())return null;return decodeOriginal(T,bytes,canContinue)}
export function poseOffsets(q){req(Array.isArray(q)&&q.length===3&&q.every(Number.isFinite),'Exact finite authored pose required.');return [[q[0]/1000,0,0],[q[0]/1000,0,-q[1]/1000],[q[0]/1000,q[2]/1000,-q[1]/1000]]}
export function markerPosition(p){req(Array.isArray(p)&&p.length===3&&p.every(Number.isFinite),'Exact finite inert coordinate required.');return [ORIGIN[0]+p[0]/1000,ORIGIN[1]+p[2]/1000,ORIGIN[2]-p[1]/1000]}
export function createRig(T,source){
 req(source.name===SOURCE_ROOT&&source.children.length===13,'Exact original source required.');
 const root=new T.Group();root.name='MP-285/T original with separate schematic reference';root.add(source);
 const nodes=Object.fromEntries(RIG_NAMES.map(k=>{const n=source.getObjectByName(k);req(n&&n.userData.sourceNode===k,'Missing original '+k);return [k,n]}));
 const movers=['slide_x','slide_xy','slide_z'].map(k=>[nodes[k],nodes[k].position.clone()]);
 const originalDraws=[];source.traverse(o=>{if(o.isMesh&&o.userData.original)originalDraws.push(o)});
 const guides=new T.Group();guides.name='Separate schematic coordinate reference, not actual hardware';root.add(guides);
 const mark=new T.Mesh(new T.SphereGeometry(.0026,16,10),new T.MeshBasicMaterial({color:'#f4ad4c'}));mark.name='Abstract sample-frame mark';mark.userData={original:false,sourceName:'datum-marker',sourcePrimitive:null};guides.add(mark);
 // Original viewer's three short schematic axes, not physical machine parts.
 // Keep them as non-solid guide lines and visible cone tips; all solid tips
 // and the marker are included in nearest-surface ray testing as passive.
 const o=new T.Vector3(...ORIGIN);
 for(const [dir,color,name] of [[[1,0,0],0xc26755,'reference X'],[[0,0,-1],0x4d9e70,'reference Y'],[[0,1,0],0x4291bc,'reference Z']]){
  const v=new T.Vector3(...dir),arrow=new T.ArrowHelper(v,o,.023,color,.005,.004);arrow.name=name;arrow.line.raycast=()=>{};arrow.cone.userData={original:false,sourceName:name,sourcePrimitive:null};guides.add(arrow)
 }
 const visible=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return false;return true};
 let currentPose={local:[0,0,0],sample:[4,-2,1],yaw:null};
 function pose(d){const r=d?.originalDiagnostic??null,q=r?.local.appliedStageMm??[0,0,0],p=r?.sample.tipSampleMm??[4,-2,1];const offsets=poseOffsets(q);movers.forEach(([n,home],i)=>n.position.copy(home).add(new T.Vector3(...offsets[i])));mark.position.fromArray(markerPosition(p));currentPose={local:[...q],sample:[...p],yaw:r?.sample.yawAboutPlusZDeg??null};root.updateMatrixWorld(true)}
 function hit(ray){if(!root.visible)return null;root.updateMatrixWorld(true);const q=ray.intersectObject(root,true).find(v=>visible(v.object));if(!q)return null;const o=q.object;return {name:o.name,sourceName:o.userData.sourceName??null,uuid:o.uuid,sourceNodeUUID:o.parent.uuid,sourcePrimitive:o.userData.sourcePrimitive??null,original:o.userData.original===true,point:q.point.toArray(),distance:q.distance,uv:q.uv?.toArray()??null}}
 // Four true original visible prop groups navigate the finite archive.
 // The original author extras remain untouched: this is not OEM operation.
 function command(h){return h?.original&&ALL_ACTIONS[h.sourceName]?{...ALL_ACTIONS[h.sourceName]}:null}
 function anchorCandidates(){root.updateMatrixWorld(true);const out={};for(const [k,o] of Object.entries({...nodes,'datum-marker':mark})){if(!visible(o))continue;const b=new T.Box3().setFromObject(o),c=b.getCenter(new T.Vector3()),v=b.getSize(new T.Vector3()),points=[[0,0,0],[0,.4,0],[0,0,.4],[0,0,-.4],[.4,0,0],[-.4,0,0],[.2,.4,0],[-.2,.4,0],[0,.4,.25],[0,.4,-.25]].map(([x,y,z])=>c.clone().add(new T.Vector3(v.x*x,v.y*y,v.z*z)));
  for(const mesh of o.isMesh?[o]:o.children){if(!mesh.isMesh)continue;const a=mesh.geometry.attributes.position,ix=mesh.geometry.index;if(!ix)continue;const nt=ix.count/3;for(let s=0;s<Math.min(16,nt);s++){const k=Math.floor(s*nt/Math.min(16,nt))*3,u=new T.Vector3(),v2=new T.Vector3(),w=new T.Vector3();u.fromBufferAttribute(a,ix.getX(k));v2.fromBufferAttribute(a,ix.getX(k+1));w.fromBufferAttribute(a,ix.getX(k+2));points.push(u.add(v2).add(w).multiplyScalar(1/3).applyMatrix4(mesh.matrixWorld))}}
  out[k]=points}return out
 }
 function inspect(){root.updateMatrixWorld(true);const envelope=new T.Box3().setFromObject(source);return {sourceUUID:source.uuid,sourceVisible:visible(source),sourceNodes:source.children.length,sourceDraws:originalDraws.length,sourceTriangles:originalDraws.reduce((n,m)=>n+m.geometry.index.count/3,0),envelope:[envelope.min.toArray(),envelope.max.toArray()],pose:{local:[...currentPose.local],sample:[...currentPose.sample],yaw:currentPose.yaw},schematicMarker:{uuid:mark.uuid,position:mark.position.toArray(),original:false},stationaryCubeUUID:nodes.inert_cube.uuid,nodes:source.children.map(o=>({name:o.name,uuid:o.uuid,visible:visible(o),matrix:o.matrixWorld.toArray(),draws:o.children.map(m=>({uuid:m.uuid,sourceName:m.userData.sourceName,primitive:m.userData.sourcePrimitive,geometryUUID:m.geometry.uuid,material:m.material.name,matrix:m.matrixWorld.toArray()}))})),anchors:Object.fromEntries(Object.entries({...nodes,'datum-marker':mark}).map(([k,o])=>[k,new T.Box3().setFromObject(o).getCenter(new T.Vector3()).toArray()]))}}
 pose(null);return Object.freeze({root,source,nodes:{...nodes,'datum-marker':mark},originalDraws,pose,hit,command,anchorCandidates,inspect})
}
