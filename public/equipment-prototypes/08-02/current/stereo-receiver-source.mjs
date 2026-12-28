// LOCAL source-bound 12-01 donor loading boundary. No network or evaluation
// of the original HTML/program, no renderer/scene insertion or second mesh.
// The browser host may provide exact existing source bytes; the actual
// stock Three GLTFLoader parses the ONE verified hierarchical donor only.
import {V12_SOURCE,verifyStereoReceiverSource} from './stereo-receiver-fit.mjs';

const admitted=new WeakMap(),loaded=new WeakMap(),claimed=new WeakSet(),used=new WeakSet(),loading=new WeakSet(),knownRoots=new WeakSet();
const check=(v,m)=>{if(!v)throw Error(m);};
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const near=(a,b,t=1e-8)=>finite(a)&&finite(b)&&Math.abs(a-b)<=t;
// Exact stock methods from the host's audited Three namespace. Descriptor
// observation never invokes an instance accessor or replacement callback.
function method(object,key){
 for(let o=object;o;o=Object.getPrototypeOf(o)){
  const d=Object.getOwnPropertyDescriptor(o,key);
  if(d)return Object.hasOwn(d,'value')&&typeof d.value==='function'?d.value:null;
 }
 return null;
}
export function stockStereoSourceMethods(T,object){
 try{
  if(method(object,'onBeforeRender')!==T.Object3D.prototype.onBeforeRender||
     method(object,'onAfterRender')!==T.Object3D.prototype.onAfterRender)return false;
  if(!object.isMesh)return method(object,'raycast')===T.Object3D.prototype.raycast;
  if(method(object,'raycast')!==T.Mesh.prototype.raycast||
     method(object,'getVertexPosition')!==T.Mesh.prototype.getVertexPosition)return false;
  const g=object.geometry;
  if(method(g,'getAttribute')!==T.BufferGeometry.prototype.getAttribute||
     method(g,'getIndex')!==T.BufferGeometry.prototype.getIndex)return false;
  return [g.index,...Object.values(g.attributes)].every(a=>a instanceof T.BufferAttribute&&
   ['getX','getY','getZ'].every(k=>method(a,k)===T.BufferAttribute.prototype[k]));
 }catch{return false;}
}
const expectedSourceScriptLength=622192,expectedBase64Length=1133436;
const MAX_HTML=2_500_000;
async function digest(bytes){
 check(globalThis.crypto?.subtle,'SHA-256 unavailable.');
 return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
}
function rawModel(bytes){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 check(d.getUint32(0,true)===0x46546c67&&d.getUint32(4,true)===2&&d.getUint32(8,true)===bytes.length,'Invalid donor GLB.');
 const j=d.getUint32(12,true),offset=20+j;
 check(d.getUint32(16,true)===0x4e4f534a&&offset+8<=bytes.length,'Invalid donor JSON.');
 const json=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(20,offset)));
 const len=d.getUint32(offset,true);
 check(d.getUint32(offset+4,true)===0x004e4942&&offset+8+len===bytes.length,'Invalid donor BIN.');
 check(json.nodes.length===185&&json.meshes.length===170&&json.materials.length===13&&json.scenes.length===1&&
  json.buffers.length===1&&!json.buffers[0].uri&&!json.images?.length&&!json.textures?.length&&!json.extensionsUsed?.length,
  'Unexpected external or changed source graph.');
 return {json,bin:new DataView(bytes.buffer,bytes.byteOffset+offset+8,len)};
}
export async function verifyStereoExhibit(publishedHtml,workingGzipBytes){
 check(typeof publishedHtml==='string'&&publishedHtml.length>0&&publishedHtml.length<=MAX_HTML,'Supply bounded existing revised HTML text.');
 const html=publishedHtml.replace(/\r\n?/g,'\n');
 // Exact authored element signatures. This is deliberately not a general
 // HTML parser or evaluator. Both payloads are verified cryptographically
 // before any donor parse; other HTML/scripts/links are never executed.
 const models=Array.from(html.matchAll(/<script id="embedded-glb" type="application\/octet-stream">([\s\S]*?)<\/script>/g));
 const programs=Array.from(html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g));
 check(models.length===1&&programs.length===1,'Expected one exact embedded donor and one source program.');
 const program=programs[0][1].replaceAll(';globalThis.BTSViewer?.attach(this);','');
 check(program.length===expectedSourceScriptLength&&program.includes('Multiple instances of Three.js')&&
  await digest(new TextEncoder().encode(program))===V12_SOURCE.revisedScriptSha256,'Existing revised source program digest changed.');
 const base=models[0][1].trim();
 check(base.length===expectedBase64Length&&/^[A-Za-z0-9+/]+={0,2}$/.test(base)&&typeof globalThis.atob==='function','Invalid exact embedded donor encoding.');
 const data=globalThis.atob(base);
 check(data.length===V12_SOURCE.donorByteLength,'Existing donor size changed.');
 const bytes=Uint8Array.from(data,c=>c.charCodeAt(0));
 const proof=await verifyStereoReceiverSource(bytes,workingGzipBytes),raw=rawModel(bytes);
 const witness=Object.freeze({schema:'bts.12-01-revised-source-witness.v1',source:V12_SOURCE,proof,
  exactRevisedProgramVerified:true,programExecuted:false,externalAssetsFetched:false,operationQualified:false});
 admitted.set(witness,{bytes,raw});return witness;
}
const widths={SCALAR:1,VEC2:2,VEC3:3};
const materialStamp=m=>[m.type,...m.color.toArray(),...m.emissive.toArray(),m.emissiveIntensity,m.roughness,m.metalness,m.side,
 m.opacity,m.transparent,m.visible,m.wireframe,m.depthWrite,m.depthTest,m.alphaTest,m.alphaHash,m.alphaMap,m.displacementMap,m.onBeforeCompile,m.onBeforeRender];
const sameStamp=(a,b)=>a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
function verifyBufferAttribute(model,attribute,i,position=false){
 const {json,bin}=model,a=json.accessors[i],v=json.bufferViews[a.bufferView],width=widths[a.type];
 const size=a.componentType===5126?4:a.componentType===5123?2:0,read=size===4?'getFloat32':'getUint16';
 check(a&&v&&width&&size&&v.buffer===0&&!a.sparse&&!a.normalized&&!v.byteStride&&
    attribute?.itemSize===width&&attribute.count===a.count&&attribute.normalized===false&&
    Object.getPrototypeOf(attribute.array)===(size===4?Float32Array:Uint16Array).prototype,
    'Parsed geometry attribute is not the exact supported stock format.');
 const offset=(v.byteOffset??0)+(a.byteOffset??0),length=width*a.count;
 check(attribute.array.length===length&&offset>=0&&offset+length*size<=bin.byteLength,'Parsed attribute range changed.');
 for(let j=0;j<length;j++)check(Object.is(attribute.array[j],bin[read](offset+j*size,true)),'Parsed geometry bytes differ from authenticated donor.');
 if(position)check(attribute.itemSize===3,'Parsed position format changed.');
}
function verifyParsed(T,gltf,raw){
 const root=gltf?.scene,parser=gltf?.parser,j=raw.json;
 check(root instanceof T.Group&&stockStereoSourceMethods(T,root)&&root.parent===null&&root.children.length===1&&root.visible===true&&
  root.position.lengthSq()===0&&root.quaternion.equals(new T.Quaternion())&&root.scale.equals(new T.Vector3(1,1,1))&&
  gltf.scenes?.length===1&&gltf.scenes[0]===root&&JSON.stringify(parser?.json)===JSON.stringify(j),
  'Parsed scene is not the verified original source hierarchy.');
 const byIndex=new Map(),byName=new Map(),visit=[];
 root.traverse(o=>{if(o===root)return;const a=parser.associations.get(o);
  check(o instanceof T.Object3D&&stockStereoSourceMethods(T,o),'Parsed source contains custom ray/render/attribute methods.');
  check(Number.isInteger(a?.nodes)&&j.nodes[a.nodes]&&!byIndex.has(a.nodes),
   'Parsed source node association missing or ambiguous.');
  const n=j.nodes[a.nodes];check(!byName.has(n.name)&&o.name===T.PropertyBinding.sanitizeNodeName(n.name),'Parsed source name mismatch.');
  byIndex.set(a.nodes,o);byName.set(n.name,o);visit.push({o,index:a.nodes,a,n});
 });
 check(byIndex.size===185,'Parsed source omitted or duplicated nodes.');
 let meshes=0,vertices=0,triangles=0;
 const rootIds=j.scenes[j.scene??0].nodes;
 check(root.children.length===rootIds.length&&root.children.every((o,i)=>o===byIndex.get(rootIds[i])),'Parsed scene root changed.');
 for(const {o,index,a,n} of visit){
  const t=n.translation??[0,0,0],q=n.rotation??[0,0,0,1],s=n.scale??[1,1,1];
  check(!n.matrix&&o.matrixAutoUpdate===true&&o.matrixWorldAutoUpdate===true&&o.visible===true&&
   o.position.toArray().every((v,i)=>near(v,t[i]))&&o.quaternion.toArray().every((v,i)=>near(v,q[i]))&&
   o.scale.toArray().every((v,i)=>near(v,s[i])),'Parsed source neutral local pose changed.');
  const children=n.children??[];
  check(o.children.length===children.length&&o.children.every((child,i)=>child===byIndex.get(children[i])),
   'Parsed node hierarchy changed.');
  if(n.mesh===undefined){check(!o.isMesh,'Unexpected parsed mesh.');continue;}
  const mesh=j.meshes[n.mesh];
  check(o instanceof T.Mesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&mesh.primitives.length===1&&
   a.meshes===n.mesh&&a.primitives===0&&o.geometry instanceof T.BufferGeometry&&o.material instanceof T.MeshStandardMaterial&&
   o.geometry.boundingBox&&o.geometry.boundingSphere&&!Array.isArray(o.material)&&!o.morphTargetInfluences?.length,
   'Parsed stock geometry/material shape changed.');
  const p=mesh.primitives[0],map={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv'};
  check((p.mode??4)===4&&Object.keys(o.geometry.attributes).length===Object.keys(p.attributes).length&&
   parser.associations.get(o.material)?.materials===p.material,'Parsed primitive/material association changed.');
  const rawMaterial=j.materials[p.material],m=o.material,params=rawMaterial.pbrMetallicRoughness,b= params.baseColorFactor;
  // Exact current source uses only simple opaque, double-sided stock PBR
  // materials with no maps, shaders, clipping or displacement.
  check(rawMaterial.doubleSided===true&&m.side===T.DoubleSide&&m.name===rawMaterial.name&&
   m.color.toArray().every((x,i)=>Object.is(x,b[i]))&&m.opacity===b[3]&&
   m.roughness===params.roughnessFactor&&m.metalness===params.metallicFactor&&
   m.emissive.toArray().every(x=>x===0)&&m.emissiveIntensity===1&&m.transparent===false&&
   m.visible===true&&m.wireframe===false&&m.depthWrite===true&&m.depthTest===true&&
   m.alphaTest===0&&!m.alphaHash&&!m.map&&!m.alphaMap&&!m.displacementMap&&!m.normalMap&&!m.emissiveMap&&
   !m.clippingPlanes?.length&&m.onBeforeCompile===T.Material.prototype.onBeforeCompile&&
   m.onBeforeRender===T.Material.prototype.onBeforeRender,'Parsed material is not exact source PBR.');
  const positionAccessor=j.accessors[p.attributes.POSITION],box=o.geometry.boundingBox,sphere=o.geometry.boundingSphere;
  const middle=box.getCenter(new T.Vector3()),radius=box.getSize(new T.Vector3()).length()/2;
  check(box.min.toArray().every((x,i)=>near(x,positionAccessor.min[i]))&&box.max.toArray().every((x,i)=>near(x,positionAccessor.max[i]))&&
   sphere.center.distanceTo(middle)<1e-8&&near(sphere.radius,radius),'Parsed geometry source bounds changed.');
  for(const [key,i] of Object.entries(p.attributes)){
   check(map[key]!==undefined,'Unexpected source attribute.');
   verifyBufferAttribute(raw,o.geometry.getAttribute(map[key]),i,key==='POSITION');
  }
  verifyBufferAttribute(raw,o.geometry.index,p.indices);
  check(o.geometry.drawRange.start===0&&o.geometry.drawRange.count===Infinity&&!o.geometry.groups.length,
   'Unexpected source draw range or groups.');
  meshes++;vertices+=o.geometry.attributes.position.count;triangles+=o.geometry.index.count/3;
 }
 check(meshes===170&&vertices===20440&&triangles===18708,'Parsed exact source geometry count mismatch.');
 return {root,byName,byIndex,meshes,vertices,triangles,materials:visit.filter(x=>x.o.isMesh).map(({o})=>({o,material:o.material,stamp:materialStamp(o.material)}))};
}
export async function loadVerifiedStereoDonor(T,loader,witness,{disposeModel}={}){
 const source=admitted.get(witness);
 check(source&&!used.has(witness)&&!loading.has(witness)&&typeof loader?.parseAsync==='function'&&typeof disposeModel==='function','Use unused verified source, stock host loader and explicit disposal.');
 loading.add(witness);
 // Copy the private bytes for the host loader, so no caller can change the
 // verified snapshot. There is deliberately no second parse of working GLB.
 let gltf;
 try{
  gltf=await loader.parseAsync(source.bytes.slice().buffer,'');
  check(gltf?.scene&&!knownRoots.has(gltf.scene),'Loader returned an already registered donor root.');
  const parsed=verifyParsed(T,gltf,source.raw);
  const handle=Object.freeze({schema:'bts.12-01-donor-handle.v1',root:parsed.root,source:witness,
   geometry:Object.freeze({meshes:parsed.meshes,vertices:parsed.vertices,triangles:parsed.triangles}),
   renderAuthority:false,operationQualified:false});
  loaded.set(handle,{...parsed,gltf,raw:source.raw,T});knownRoots.add(parsed.root);used.add(witness);return handle;
 }catch(e){if(gltf?.scene&&!knownRoots.has(gltf.scene)){try{disposeModel(gltf.scene);}catch(cleanup){throw new AggregateError([e,cleanup],'Donor parse verification and cleanup failed.',{cause:e});}}throw e;}finally{loading.delete(witness);}
}
// This checks the exact private loaded identity, not a caller-supplied wrapper
// or copied scene. One rig may ever claim this donor handle; normal routes can
// reposition/reuse the same live rig, not create duplicate rigs on it.
export function claimVerifiedStereoDonor(T,handle){
 const p=loaded.get(handle);
 check(p&&p.T===T&&!claimed.has(p.root),'Unverified or already claimed native stereo donor.');
 const q=verifyParsed(T,p.gltf,p.raw);
 check(q.root===p.root&&q.byIndex.size===p.byIndex.size&&[...q.byIndex].every(([i,o])=>p.byIndex.get(i)===o)&&
  p.materials.every(s=>s.o.material===s.material&&sameStamp(materialStamp(s.material),s.stamp)),
  'Verified donor was changed before binding.');
 claimed.add(p.root);
 // Bindings are a fresh map, not mutable authority over the source verifier.
 return {root:p.root,nodes:new Map(p.byName),source:handle.source};
}
