// Narrow local 08-01 source geometry prerequisite. Extracted from the
// independently reviewed nominal stock helper without a general scene or
// table traversal. No rendering, GPU upload, hand or input authority.
import {observeOwnedNominalVertexHook,observeOwnedLampScene} from './palace-lamps.js';
import {observedMaterialHook} from './palace-probes.js';
import {observeOwnedSubmittedFrameScene} from './palace-submitted-frame-qa.js';
const own=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);if(!d||!Object.hasOwn(d,'value'))throw Error('unsupported-own-data:'+k);return d.value;};
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const integer=(x,min=0)=>Number.isSafeInteger(x)&&x>=min;
const list=(a,n=null)=>{if(!Array.isArray(a)||(n!==null&&a.length!==n)||Reflect.ownKeys(a).length!==a.length+1)throw Error('unsupported-dense-array');return Array.from({length:a.length},(_,i)=>own(a,String(i)));};
const nums=(a,n)=>{const r=list(a,n);if(!r.every(finite))throw Error('invalid-finite-array');return r;};
const stockTyped=a=>{if(!a||['length','buffer','byteLength','byteOffset','constructor'].some(k=>Object.hasOwn(a,k))||Object.hasOwn(a,Symbol.iterator)||![Float32Array,Float64Array,Uint8Array,Uint16Array,Uint32Array,Int8Array,Int16Array].some(C=>Object.getPrototypeOf(a)===C.prototype))throw Error('unsupported-typed-array');return a;};
// Scoped stock GPU ownership preflight: an ordinary upload callback can
// change even a far source after nominal observation. Never invoke the
// callback, permit a custom owner, or infer an actual rendered-frame proof.
const effectiveDescriptor=(o,k)=>{for(let n=o;n;n=Object.getPrototypeOf(n)){const d=Object.getOwnPropertyDescriptor(n,k);if(d)return d;}return null;};
const sameDescriptor=(a,b)=>a===null||b===null?a===b:['value','get','set','enumerable','configurable','writable'].every(k=>Object.is(a[k],b[k]));
const allowedAttrs=T=>[T.BufferAttribute,T.Float32BufferAttribute,T.Float64BufferAttribute,T.Uint16BufferAttribute,T.Uint32BufferAttribute,T.Uint8BufferAttribute,T.Int8BufferAttribute,T.Int16BufferAttribute,T.InstancedBufferAttribute].filter(Boolean).map(C=>C.prototype);
function stockGpuMetadata(T,a){
 const inter=Object.getPrototypeOf(a)===T.InterleavedBufferAttribute.prototype,p=Object.getPrototypeOf(a);
 if(!inter&&!allowedAttrs(T).includes(p))throw Error('unsupported-attribute-owner');
 if(Object.hasOwn(a,'isGLBufferAttribute')||Object.hasOwn(a,'isFloat16BufferAttribute'))throw Error('unsupported-attribute-owner');
 const owner=inter?own(a,'data'):a,base=inter?T.InterleavedBuffer.prototype:T.BufferAttribute.prototype;
 if(inter&&(Object.getPrototypeOf(owner)!==base||own(a,'isInterleavedBufferAttribute')!==true||own(owner,'isInterleavedBuffer')!==true))throw Error('unsupported-interleaved-owner');
 if(!inter&&(own(owner,'isBufferAttribute')!==true||own(owner,'gpuType')!==T.FloatType))throw Error('unsupported-gpu-type');
 const hooks=['onUploadCallback','onUpload','clearUpdateRanges','addUpdateRange','setUsage','needsUpdate'];
 for(const k of hooks){
  if(Object.hasOwn(owner,k)||!sameDescriptor(effectiveDescriptor(owner,k),effectiveDescriptor(base,k)))throw Error('unsupported-gpu-buffer-hook');
  if(inter&&(Object.hasOwn(a,k)||!sameDescriptor(effectiveDescriptor(a,k),effectiveDescriptor(T.InterleavedBufferAttribute.prototype,k))))throw Error('unsupported-gpu-attribute-hook');
 }
 if(Object.hasOwn(owner,'isGLBufferAttribute')||Object.hasOwn(owner,'isFloat16BufferAttribute'))throw Error('unsupported-gpu-buffer-owner');
 const raw=stockTyped(own(owner,'array')),count=own(owner,'count'),version=own(owner,'version'),usage=own(owner,'usage'),ranges=own(owner,'updateRanges'),size=own(a,'itemSize'),normalized=own(a,'normalized');
 if(!integer(count,1)||!integer(version)||![T.StaticDrawUsage,T.DynamicDrawUsage].includes(usage)||list(ranges).length!==0||!integer(size,1)||typeof normalized!=='boolean'||
   (typeof SharedArrayBuffer!=='undefined'&&raw.buffer instanceof SharedArrayBuffer))throw Error('unsupported-gpu-buffer-metadata');
 const stride=inter?own(owner,'stride'):size,offset=inter?own(a,'offset'):0;
 if(!integer(stride,size)||!integer(offset)||offset+size>stride||raw.length!==count*stride)throw Error('unsupported-gpu-buffer-layout');
 return {inter,owner,raw,count,stride,offset,normalized,size};
}
const rawAttr=(T,a,size,index=false)=>{
 const {inter,raw,count:n,stride,offset,normalized,size:s}=stockGpuMetadata(T,a);
 if(s!==size)throw Error('unsupported-attribute-metadata');
 if(index&&(normalized||inter||![Uint8Array,Uint16Array,Uint32Array].some(C=>Object.getPrototypeOf(raw)===C.prototype)))throw Error('unsupported-index');
 const p=Object.getPrototypeOf(raw),normalize=normalized?new Map([[Uint8Array.prototype,v=>v/255],[Uint16Array.prototype,v=>v/65535],[Uint32Array.prototype,v=>v/4294967295],[Int8Array.prototype,v=>Math.max(v/127,-1)],[Int16Array.prototype,v=>Math.max(v/32767,-1)],[Float32Array.prototype,v=>v],[Float64Array.prototype,v=>v]]).get(p):v=>v;
 if(!normalize)throw Error('unsupported-normalization');
 const values=index?new Uint32Array(n):new Float64Array(n*size);
 for(let i=0;i<n;i++)for(let j=0;j<size;j++){const v=normalize(raw[i*stride+offset+j]);if(!finite(v))throw Error('nonfinite-attribute');values[i*size+j]=v;}
 return {n,values};
};
function stockVector(v,C,keys){if(Object.getPrototypeOf(v)!==C.prototype)throw Error('unsupported-transform-vector');const a=keys.map(k=>own(v,k));if(!a.every(finite))throw Error('nonfinite-transform');return a;}
function local(T,n){
 if(own(n,'matrixWorldAutoUpdate')!==true)throw Error('unsupported-world-update');
 const auto=own(n,'matrixAutoUpdate');if(typeof auto!=='boolean')throw Error('unsupported-transform-mode');
 let m;
 if(auto){const p=stockVector(own(n,'position'),T.Vector3,['x','y','z']),q=stockVector(own(n,'quaternion'),T.Quaternion,['_x','_y','_z','_w']),s=stockVector(own(n,'scale'),T.Vector3,['x','y','z']);m=new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion(...q),new T.Vector3(...s));}
 else{const source=own(n,'matrix');if(Object.getPrototypeOf(source)!==T.Matrix4.prototype)throw Error('unsupported-matrix');m=new T.Matrix4().fromArray(nums(own(source,'elements'),16));}
 if(!m.elements.every(finite)||m.elements[3]!==0||m.elements[7]!==0||m.elements[11]!==0||Math.abs(m.elements[15])<1e-9)throw Error('unsupported-affine-transform');return m;
}
function visible(o){const v=own(o,'visible');if(typeof v!=='boolean')throw Error('unsupported-visibility');return v;}
function layers(T,o){const l=own(o,'layers'),m=own(l,'mask');if(Object.getPrototypeOf(l)!==T.Layers.prototype||!Number.isInteger(m)||m< -2147483648||m>4294967295)throw Error('unsupported-layer');return m|0;}
function materialStatus(T,m,lightingOwner){
 const C=[T.MeshStandardMaterial,T.MeshPhysicalMaterial,T.MeshBasicMaterial,T.MeshPhongMaterial,T.MeshLambertMaterial].find(C=>C&&Object.getPrototypeOf(m)===C.prototype);if(!C)throw Error('unsupported-material-class');
 const defs=Object.getOwnPropertyDescriptor(m,'defines'),expected=C===T.MeshStandardMaterial?['STANDARD']:C===T.MeshPhysicalMaterial?['STANDARD','PHYSICAL']:[];
 if(expected.length){if(!defs||!Object.hasOwn(defs,'value')||Object.getPrototypeOf(defs.value)!==Object.prototype||Reflect.ownKeys(defs.value).length!==expected.length||expected.some(k=>own(defs.value,k)!==''))throw Error('unsupported-material-defines');}else if(defs)throw Error('unsupported-material-defines');
 const d=Object.getOwnPropertyDescriptor(m,'displacementMap');if(C===T.MeshBasicMaterial?!!d:!d||!Object.hasOwn(d,'value')||d.value!==null)throw Error('unsupported-displacement');
 if(observedMaterialHook(m,'onBeforeRender')!==T.Material.prototype.onBeforeRender||
   !(observedMaterialHook(m,'onBeforeCompile')===T.Material.prototype.onBeforeCompile&&observedMaterialHook(m,'customProgramCacheKey')===T.Material.prototype.customProgramCacheKey||observeOwnedNominalVertexHook(lightingOwner,m).ok===true))throw Error('unsupported-material-hook');
 const opaque={transparent:false,opacity:1,alphaMap:null,_alphaTest:0,alphaHash:false,wireframe:false,depthTest:true,depthWrite:true,colorWrite:true,stencilWrite:false,polygonOffset:false,depthFunc:T.LessEqualDepth,blending:T.NormalBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation,blendSrcAlpha:null,blendDstAlpha:null,blendEquationAlpha:null,alphaToCoverage:false,premultipliedAlpha:false,forceSinglePass:false,clipIntersection:false,clipShadows:false};
 const clipping=own(m,'clippingPlanes');return Object.entries(opaque).every(([k,v])=>own(m,k)===v)&&!Object.hasOwn(m,'alphaTest')&&[T.FrontSide,T.BackSide,T.DoubleSide].includes(own(m,'side'))&&(clipping===null||Array.isArray(clipping)&&list(clipping).length===0);
}
function stockObjectHook(T,o){if(observedMaterialHook(o,'onBeforeRender')!==T.Object3D.prototype.onBeforeRender||observedMaterialHook(o,'onAfterRender')!==T.Object3D.prototype.onAfterRender)throw Error('unsupported-object-hook');}
// Entire current nominal indexed vertex bound, NOT stale cached boundingBox.
// One scan per geometry *per observation*, instanced rows use actual current
// stock owned array; geometry/instance arrays are not updated or cached.
function localBound(T,g){
 if(!(g instanceof T.BufferGeometry)||Reflect.ownKeys(own(g,'morphAttributes')).length)throw Error('unsupported-morph-geometry');
 const attrs=own(g,'attributes'),idx=own(g,'index');
 // All actual vertex-buffer owners can execute an upload callback, not
 // merely positions. Inspect the literal own-data attributes before any
 // nominal exclusion (no invocation, no GPU buffer readback).
 for(const key of Reflect.ownKeys(attrs)){if(typeof key!=='string')throw Error('unsupported-attribute-key');stockGpuMetadata(T,own(attrs,key));}
 const pos=rawAttr(T,own(attrs,'position'),3),index=idx===null?null:rawAttr(T,idx,1,true);
 const count=index?index.n:pos.n,range=own(g,'drawRange'),start=own(range,'start'),length=own(range,'count');
 if(!integer(start)||!(length===Infinity||integer(length))||start>count)throw Error('unsupported-draw-range');
 // Retain all indexed vertices, irrespective of any current restricted
 // material groups/range: conservative enclosure, no silent trimming.
 const b=new T.Box3(),p=new T.Vector3();
 for(let i=0;i<count;i++){const j=index?index.values[i]:i;if(j>=pos.n)throw Error('invalid-index');b.expandByPoint(p.fromArray(pos.values,j*3));}
 if(b.isEmpty())throw Error('empty-geometry');return {b,triangles:Math.ceil(count/3),positionCount:pos.n};
}
function exactOrdinarySourceMesh(T,mesh,g){
 return Object.getPrototypeOf(mesh)===T.Mesh.prototype&&own(mesh,'isMesh')===true&&own(mesh,'type')==='Mesh'&&
  !['isInstancedMesh','isSkinnedMesh','isBatchedMesh','instanceMatrix','instanceColor','morphTexture','skeleton','bindMatrix','bindMatrixInverse','bindMode'].some(k=>Object.hasOwn(mesh,k))&&
  own(mesh,'count')===1&&own(mesh,'morphTargetDictionary')===undefined&&own(mesh,'morphTargetInfluences')===undefined&&
  Object.getPrototypeOf(g)===T.BufferGeometry.prototype&&own(g,'isBufferGeometry')===true&&
  !['isInstancedBufferGeometry','instanceCount'].some(k=>Object.hasOwn(g,k))&&
  own(g,'morphTargetsRelative')===false;
}
export function captureOriginalNominalStockMesh(T,mesh,scene=null,lightingOwner=null){
 try{
  if(Object.getPrototypeOf(mesh)!==T.Mesh.prototype||lightingOwner!==null&&!observeOwnedLampScene(lightingOwner,scene))return null;
  stockObjectHook(T,mesh);
  const g=own(mesh,'geometry'),m=own(mesh,'material'),attrs=own(g,'attributes'),idx=own(g,'index');
  if(!exactOrdinarySourceMesh(T,mesh,g)||idx===null||!materialStatus(T,m,null)||!visible(m)||
    observedMaterialHook(m,'onBeforeCompile')!==T.Material.prototype.onBeforeCompile||
    observedMaterialHook(m,'customProgramCacheKey')!==T.Material.prototype.customProgramCacheKey)return null;
  const morph=Object.getOwnPropertyDescriptor(mesh,'morphTargetInfluences');
  if(morph&&(!Object.hasOwn(morph,'value')||morph.value!==undefined&&morph.value!==null&&list(morph.value).length!==0))return null;
  const keys=Reflect.ownKeys(attrs);if(keys.some(k=>typeof k!=='string'))return null;
  function buffer(a){
   const q=stockGpuMetadata(T,a),raw=q.raw,owner=q.owner,version=own(owner,'version'),usage=own(owner,'usage');
   const bytes=new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength),copy=new Uint8Array(bytes.length);
   for(let i=0;i<bytes.length;i++)copy[i]=bytes[i];
   return {a,q,version,usage,copy,rawBuffer:raw.buffer,byteOffset:raw.byteOffset,byteLength:raw.byteLength};
  }
  const saved=keys.map(k=>buffer(own(attrs,k))),index=buffer(idx),range=own(g,'drawRange'),groups=own(g,'groups');
  if(list(groups).length!==0||own(range,'start')!==0||own(range,'count')!==Infinity)return null;
  const initial=localBound(T,g);
  function same(saved,a){
   if(a!==saved.a)return false;const q=stockGpuMetadata(T,a),raw=q.raw;
   if(Object.keys(saved.q).some(k=>!Object.is(q[k],saved.q[k]))||own(q.owner,'version')!==saved.version||own(q.owner,'usage')!==saved.usage||
    raw.buffer!==saved.rawBuffer||raw.byteOffset!==saved.byteOffset||raw.byteLength!==saved.byteLength)return false;
   const bytes=new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);
   return bytes.length===saved.copy.length&&saved.copy.every((v,i)=>v===bytes[i]);
  }
  const initialSummary=Object.freeze({localBox:Object.freeze([...initial.b.min.toArray(),...initial.b.max.toArray()]),positions:initial.positionCount,indexReferences:index.q.count,triangles:initial.triangles});
  return Object.freeze({initial:initialSummary,observe(){
   try{
    if(!exactOrdinarySourceMesh(T,mesh,g))return null;
    stockObjectHook(T,mesh);
    const currentMorph=Object.getOwnPropertyDescriptor(mesh,'morphTargetInfluences');
    if(currentMorph&&(!Object.hasOwn(currentMorph,'value')||currentMorph.value!==undefined&&currentMorph.value!==null&&list(currentMorph.value).length!==0))return null;
    if(own(mesh,'geometry')!==g||own(mesh,'material')!==m||own(g,'attributes')!==attrs||own(g,'index')!==idx||
      own(g,'drawRange')!==range||own(range,'start')!==0||own(range,'count')!==Infinity||own(g,'groups')!==groups||list(groups).length!==0||
      Reflect.ownKeys(own(g,'morphAttributes')).length!==0||!visible(m)||!materialStatus(T,m,lightingOwner))return null;
    const hook=lightingOwner===null?
      (observedMaterialHook(m,'onBeforeCompile')===T.Material.prototype.onBeforeCompile&&observedMaterialHook(m,'customProgramCacheKey')===T.Material.prototype.customProgramCacheKey?null:false):
      (observeOwnedLampScene(lightingOwner,scene)?observeOwnedNominalVertexHook(lightingOwner,m):false);
    if(hook===false||hook!==null&&(hook.ok!==true||hook.stockBase!==true||hook.lampWorldPositionVaryingOnly!==true||typeof hook.fragmentProbe!=='boolean'||
       hook.inputAuthority!==false||hook.operationQualified!==false||hook.renderedVisibilityVerified!==false))return null;
    const current=Reflect.ownKeys(attrs);
    if(current.length!==keys.length||current.some((k,i)=>k!==keys[i]||!same(saved[i],own(attrs,k)))||!same(index,idx))return null;
    return Object.freeze({...initialSummary,materialHook:hook===null?'original-stock':hook.reason,fragmentProbe:hook?.fragmentProbe??false});
   }catch{return null;}
  }});
 }catch{return null;}
}

export function inspectNominalStockLocalTransform(T,node,frameOwner=null){
 try{
  // Only the actual created QA scene wrapper owner may permit this one
  // Scene transform-only read. Never a supplied callback or boolean,
  // and all non-Scene ancestors/meshes still require stock hooks.
  if(frameOwner!==null){
   if(Object.getPrototypeOf(node)!==T.Scene.prototype||!observeOwnedSubmittedFrameScene(frameOwner,node))return null;
  }else stockObjectHook(T,node);
  const m=local(T,node);if(m.elements[15]!==1)return null;
 return Object.freeze({matrix:Object.freeze(m.toArray()),visible:visible(node),layerMask:layers(T,node)});}catch{return null;}
}

// Exact CPU geometry component only for the authenticated resting source
// producer. Never validates material hooks, visibility, workpiece or input.
export function captureExactRestGeometry(T,mesh){
 try{
  const g=own(mesh,'geometry'),m=own(mesh,'material');
  if(!exactOrdinarySourceMesh(T,mesh,g))return null;stockObjectHook(T,mesh);
  const attrs=own(g,'attributes'),idx=own(g,'index'),range=own(g,'drawRange'),groups=own(g,'groups'),morph=own(g,'morphAttributes');
  if(idx===null||list(groups).length!==0||own(range,'start')!==0||own(range,'count')!==Infinity||Reflect.ownKeys(morph).length!==0)return null;
  const keys=Reflect.ownKeys(attrs);if(keys.some(k=>typeof k!=='string'))return null;
  function buffer(a){
   const q=stockGpuMetadata(T,a),raw=q.raw,owner=q.owner,version=own(owner,'version'),usage=own(owner,'usage');
   const bytes=new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength),copy=new Uint8Array(bytes.length);
   for(let i=0;i<copy.length;i++)copy[i]=bytes[i];
   return {a,q,version,usage,copy,rawBuffer:raw.buffer,byteOffset:raw.byteOffset,byteLength:raw.byteLength};
  }
  const saved=keys.map(k=>buffer(own(attrs,k))),index=buffer(idx),initial=localBound(T,g);
  const summary=Object.freeze({localBox:Object.freeze([...initial.b.min.toArray(),...initial.b.max.toArray()]),positions:initial.positionCount,
    indexReferences:index.q.count,triangles:initial.triangles});
  function same(prior,a){
   if(a!==prior.a)return false;const q=stockGpuMetadata(T,a),raw=q.raw;
   if(Object.keys(prior.q).some(k=>!Object.is(q[k],prior.q[k]))||own(q.owner,'version')!==prior.version||own(q.owner,'usage')!==prior.usage||
      raw.buffer!==prior.rawBuffer||raw.byteOffset!==prior.byteOffset||raw.byteLength!==prior.byteLength)return false;
   const bytes=new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength);if(bytes.length!==prior.copy.length)return false;
   for(let i=0;i<bytes.length;i++)if(bytes[i]!==prior.copy[i])return false;return true;
  }
  return Object.freeze({initial:summary,observe(){
   try{
    if(!exactOrdinarySourceMesh(T,mesh,g)||own(mesh,'geometry')!==g||own(mesh,'material')!==m||own(g,'attributes')!==attrs||own(g,'index')!==idx||
       own(g,'drawRange')!==range||own(range,'start')!==0||own(range,'count')!==Infinity||own(g,'groups')!==groups||list(groups).length!==0||
       own(g,'morphAttributes')!==morph||Reflect.ownKeys(morph).length!==0)return null;
    stockObjectHook(T,mesh);const current=Reflect.ownKeys(attrs);
    if(current.length!==keys.length||current.some((k,i)=>k!==keys[i]||!same(saved[i],own(attrs,k)))||!same(index,idx))return null;
    return summary;
   }catch{return null;}
  }});
 }catch{return null;}
}
