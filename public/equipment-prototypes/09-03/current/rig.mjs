import {ORIGINAL,EMBEDDED,fetchExact,verifyBytes,freeze} from './identity.mjs';
const req=(a,m)=>{if(!a)throw Error(m)};
export const SOURCE_ROOT='Original Keithley 2450 documentary exterior 09-03';
export const EXTERIOR=freeze(['chassis','front_legend','lcd','lcd_art','rotary_encoder','output_key','jack_sense_hi','jack_force_hi','jack_sense_lo','jack_force_lo','jack_earth','sense_mode','rear_panel']);
export const OMITTED=freeze(['coupon','force_hi_lead','force_lo_lead','sense_hi_lead','sense_lo_lead']);
export const RIG_NAMES=EXTERIOR;
export async function decodeOriginal(T,bytes,canContinue=()=>true){await verifyBytes(bytes,ORIGINAL.geometry);if(!canContinue())return null;const d=new DataView(bytes),len=d.getUint32(12,true);
 req(d.getUint32(0,true)===0x46546c67&&d.getUint32(4,true)===2&&d.getUint32(8,true)===bytes.byteLength&&len===35672&&d.getUint32(16,true)===0x4e4f534a&&d.getUint32(20+len,true)===EMBEDDED.bytes&&d.getUint32(24+len,true)===0x004e4942,'Unexpected exact original GLB container.');
 const j=JSON.parse(new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes.slice(20,20+len))),bin=bytes.slice(28+len);await verifyBytes(bin,EMBEDDED);if(!canContinue())return null;
 req(j.asset.version==='2.0'&&j.nodes.length===18&&j.meshes.length===18&&j.materials.length===20&&j.accessors.length===139&&j.buffers.length===1&&j.buffers[0].byteLength===bin.byteLength&&j.scenes.length===1&&j.scenes[0].nodes.length===18&&!j.images?.length&&!j.animations?.length&&JSON.stringify(j.extensionsUsed)==='["KHR_mesh_quantization"]'&&JSON.stringify(j.nodes.map(n=>n.name))===JSON.stringify([...EXTERIOR,...OMITTED]),'Unexpected original exact topology.');
 const mats=j.materials.map(m=>{const p=m.pbrMetallicRoughness;return new T.MeshStandardMaterial({name:m.name,color:new T.Color(...p.baseColorFactor.slice(0,3)),opacity:p.baseColorFactor[3],transparent:m.alphaMode==='BLEND',depthWrite:m.alphaMode!=='BLEND',metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,side:m.doubleSided?T.DoubleSide:T.FrontSide,emissive:new T.Color(...(m.emissiveFactor??[0,0,0]))})});
 // Keep the original normalized signed quantized vertex and normal values
 // and source strides rather than remeshing or fitting to an invented box.
 const attr=i=>{const a=j.accessors[i],b=j.bufferViews[a.bufferView],offset=(b.byteOffset??0)+(a.byteOffset??0);req(b.buffer===0&&!a.sparse&&(a.byteOffset??0)===0,'Unexpected exact source accessor.');
  if(a.componentType===5123&&a.type==='SCALAR'&&!a.normalized&&!b.byteStride)return new T.BufferAttribute(new Uint16Array(bin,offset,a.count),1);
  const C=a.componentType===5122?Int16Array:a.componentType===5120?Int8Array:null,B=C?.BYTES_PER_ELEMENT;req(C&&a.type==='VEC3'&&a.normalized===true&&b.byteStride===B*4&&b.byteLength===a.count*b.byteStride,'Unexpected original quantized attribute.');
  return new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new C(bin,offset,b.byteLength/B),4),3,0,true)
 };
 const root=new T.Group();root.name=SOURCE_ROOT;let draws=0,tris=0;
 const nodes=j.nodes.map(n=>{req(!n.matrix&&!n.children?.length&&Number.isInteger(n.mesh),'Unexpected source node hierarchy.');const group=new T.Group();group.name=n.name;group.userData.original=true;group.userData.sourceNode=n.name;group.userData.originalExtras=freeze(n.extras??{});group.position.fromArray(n.translation??[0,0,0]);group.quaternion.fromArray(n.rotation??[0,0,0,1]);group.scale.fromArray(n.scale??[1,1,1]);
  for(const [i,p] of j.meshes[n.mesh].primitives.entries()){req((p.mode??4)===4&&Object.keys(p.attributes).join(',')==='POSITION,NORMAL'&&p.indices!==undefined,'Unexpected source primitive.');const g=new T.BufferGeometry();g.setAttribute('position',attr(p.attributes.POSITION));g.setAttribute('normal',attr(p.attributes.NORMAL));g.setIndex(attr(p.indices));g.computeBoundingBox();g.computeBoundingSphere();const mesh=new T.Mesh(g,mats[p.material]);mesh.name=n.name+' · '+i;mesh.userData.original=true;mesh.userData.sourceName=n.name;mesh.userData.sourcePrimitive=i;group.add(mesh);draws++;tris+=g.index.count/3}
  return group});
 req(draws===55&&tris===23939,'Original exact geometry count mismatch.');for(const i of j.scenes[0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);return root
}
export async function loadOriginal(T,fetcher=fetch,canContinue=()=>true){const bytes=await fetchExact(ORIGINAL.geometry,fetcher);if(!canContinue())return null;return decodeOriginal(T,bytes,canContinue)}
export function createRig(T,root){
 req(root.name===SOURCE_ROOT&&root.children.length===18,'Exact original source required.');
 const get=k=>{const n=root.getObjectByName(k);req(n&&n.userData.sourceNode===k,'Missing original '+k);return n},nodes=Object.fromEntries(RIG_NAMES.map(k=>[k,get(k)])),all=Object.fromEntries([...EXTERIOR,...OMITTED].map(k=>[k,get(k)]));
 for(const k of OMITTED)all[k].visible=false;root.updateMatrixWorld(true);
 const originalDraws=[];root.traverse(o=>{if(o.isMesh&&o.userData.original)originalDraws.push(o)});
 const visible=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return false;return true};
 function pose(){root.updateMatrixWorld(true)} // Documentary exterior never animates electrical connections or output.
 function hit(ray){if(!root.visible)return null;root.updateMatrixWorld(true);const q=ray.intersectObject(root,true).find(v=>visible(v.object));if(!q)return null;const o=q.object;return {name:o.name,sourceName:o.userData.sourceName,uuid:o.uuid,sourceNodeUUID:o.parent.uuid,sourcePrimitive:o.userData.sourcePrimitive,original:!!o.userData.original,point:q.point.toArray(),distance:q.distance,uv:q.uv?.toArray()??null}}
 // These authored clicks navigate an archive. They are not OEM operation,
 // output activation or electrical connection. Every terminal remains inert.
 function command(h){return h?.original&&h.sourceName==='rotary_encoder'?{type:'caseNext'}:h?.original&&h.sourceName==='output_key'?{type:'next'}:null}
 function anchorCandidates(){root.updateMatrixWorld(true);const out={};for(const [k,o] of Object.entries(nodes)){if(!visible(o))continue;const b=new T.Box3().setFromObject(o),c=b.getCenter(new T.Vector3()),v=b.getSize(new T.Vector3()),points=[[0,0,0],[0,.4,0],[0,0,.4],[0,0,-.4],[.4,0,0],[-.4,0,0],[.2,.4,0],[-.2,.4,0],[0,.4,.25],[0,.4,-.25]].map(([x,y,z])=>c.clone().add(new T.Vector3(v.x*x,v.y*y,v.z*z)));
  // Disjoint original lettering or a ring may miss an AABB center. Add
  // bounded deterministic original face centroids, not invisible proxies.
  for(const mesh of o.children){const a=mesh.geometry.attributes.position,ix=mesh.geometry.index,nt=ix.count/3;for(let s=0;s<Math.min(12,nt);s++){const k=Math.floor(s*nt/Math.min(12,nt))*3,u=new T.Vector3(),v2=new T.Vector3(),w=new T.Vector3();u.fromBufferAttribute(a,ix.getX(k));v2.fromBufferAttribute(a,ix.getX(k+1));w.fromBufferAttribute(a,ix.getX(k+2));points.push(u.add(v2).add(w).multiplyScalar(1/3).applyMatrix4(mesh.matrixWorld))}}
  out[k]=points}return out}
 function inspect(){root.updateMatrixWorld(true);const envelope=new T.Box3();for(const k of EXTERIOR)envelope.union(new T.Box3().setFromObject(all[k]));const exteriorDraws=originalDraws.filter(o=>EXTERIOR.includes(o.userData.sourceName)),count=a=>a.reduce((n,m)=>n+m.geometry.index.count/3,0);return {sourceUUID:root.uuid,sourceVisible:root.visible,sourceNodes:root.children.length,sourceDraws:originalDraws.length,sourceTriangles:count(originalDraws),exteriorDraws:exteriorDraws.length,exteriorTriangles:count(exteriorDraws),envelope:[envelope.min.toArray(),envelope.max.toArray()],excludedOriginalAccessories:OMITTED.map(k=>({name:k,uuid:all[k].uuid,visible:visible(all[k])})),nodes:root.children.map(o=>({name:o.name,uuid:o.uuid,visible:visible(o),matrix:o.matrixWorld.toArray(),draws:o.children.map(m=>({uuid:m.uuid,sourceName:m.userData.sourceName,primitive:m.userData.sourcePrimitive,geometryUUID:m.geometry.uuid,material:m.material.name,matrix:m.matrixWorld.toArray()}))})),anchors:Object.fromEntries(Object.entries(nodes).map(([k,o])=>[k,new T.Box3().setFromObject(o).getCenter(new T.Vector3()).toArray()]))}}
 return Object.freeze({root,nodes,all,originalDraws,pose,hit,command,anchorCandidates,inspect})
}
