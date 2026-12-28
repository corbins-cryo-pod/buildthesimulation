// Evidence-only exact original Near layer selection. No material/geometry,
// index, attribute, source asset, shadow or quality changes. Raw content
// equality is deliberately performed before each additional exclusion.
import {Box3,Vector3,Matrix4,Quaternion,Material,MeshStandardMaterial,Object3D,InstancedMesh,Group,Scene,BufferAttribute,InterleavedBufferAttribute,InterleavedBuffer,InstancedBufferAttribute,BufferGeometry,StaticDrawUsage,DynamicDrawUsage,FloatType,Camera,PerspectiveCamera,ArrayCamera,WebGLCoordinateSystem} from 'three';
import {staticFinishHookReceipt} from './palace-finishes.js';
import {staticLampHookReceipt} from './palace-lamps.js';
import {staticProbeHookReceipt} from './palace-probes.js';
export const PALACE_LAYER_ASSET_SHA256='1b359c7ec811244d21f7d6726d061fbba8108d0ef1543f5fbcfc180e8afd5701';
const specs=Object.freeze({
 mesh_29:{material:'Near / Gallery / Metal',indices:64434,vertices:26061,instances:36},
 mesh_15:{material:'Near / Upper / Joinery',indices:48999,vertices:15390,instances:36},
 mesh_22:{material:'Near / Shoulder / Joinery',indices:44214,vertices:17361,instances:36},
 mesh_9:{material:'Near / Window / Joinery',indices:43683,vertices:13049,instances:32},
});
const names=new Set(Object.values(specs).map(s=>s.material));
const own=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o??{},k);return d&&Object.hasOwn(d,'value')?d.value:undefined;};
const same=(a,b)=>a?.length===b.length&&b.every((v,i)=>Object.is(a[i],v));
const finite=(a,n)=>a?.length===n&&Array.from({length:n},(_,i)=>a[i]).every(Number.isFinite);
const stockRaw=a=>ArrayBuffer.isView(a)&&[Uint16Array.prototype,Int16Array.prototype,Uint8Array.prototype,Float32Array.prototype].includes(Object.getPrototypeOf(a))&&
 !Object.getOwnPropertySymbols(a).length&&!['length','byteLength','byteOffset','buffer','constructor','values','entries','keys','slice','subarray','set','at','every','map','forEach'].some(k=>Object.hasOwn(a,k));
const stockAttr=a=>{
 const p=Object.getPrototypeOf(a??{});
 return [BufferAttribute.prototype,InterleavedBufferAttribute.prototype,InstancedBufferAttribute.prototype].includes(p)&&
 ['getX','getY','getZ','getW','getComponent'].every(k=>!Object.hasOwn(a,k)&&a[k]===p[k]);
};
// WebGLAttributes calls onUploadCallback after buffer upload, inside the
// actual renderer, and may call clearUpdateRanges before it. Capture only
// the stock audited GPU buffer owners, never invoke object-owned callbacks.
const gpuOwnerMethods=['onUploadCallback','clearUpdateRanges','addUpdateRange','setUsage','needsUpdate'];
const forbiddenGpuFlags=['isGLBufferAttribute','isFloat16BufferAttribute'];
// Pin the stock imported realm's effective GPU method descriptors once.
// No alternate prototype, instance override, or later prototype replacement
// is accepted; this is not a guarantee against an already-corrupted realm.
const gpuMethodDescriptor=(p,k)=>{for(let q=p;q;q=Object.getPrototypeOf(q)){const d=Object.getOwnPropertyDescriptor(q,k);if(d)return d;}return null;};
const gpuPrototypes=[BufferAttribute.prototype,InterleavedBuffer.prototype,InstancedBufferAttribute.prototype,InterleavedBufferAttribute.prototype];
const gpuStock=new Map(gpuPrototypes.map(p=>[p,gpuOwnerMethods.map(k=>gpuMethodDescriptor(p,k))]));
const sameGpuDescriptor=(a,b)=>a===null||b===null?a===b:['value','get','set','writable','enumerable','configurable'].every(k=>Object.is(a[k],b[k]));
const gpuMethodsStock=a=>{
 const p=Object.getPrototypeOf(a??{}),stock=gpuStock.get(p);
 return !!stock&&gpuOwnerMethods.every((k,i)=>!Object.hasOwn(a,k)&&sameGpuDescriptor(gpuMethodDescriptor(p,k),stock[i]));
};
function stockGpuOwnerHooks(a){
 const p=Object.getPrototypeOf(a??{});
 return [BufferAttribute.prototype,InterleavedBuffer.prototype,InstancedBufferAttribute.prototype].includes(p)&&
  gpuMethodsStock(a)&&forbiddenGpuFlags.every(k=>!Object.hasOwn(a,k));
}
function stockGpuAttributeHooks(a){
 const p=Object.getPrototypeOf(a??{});
 if(!stockAttr(a))return false;
 if(p===InterleavedBufferAttribute.prototype){
  return gpuMethodsStock(a)&&forbiddenGpuFlags.every(k=>!Object.hasOwn(a,k))&&stockGpuOwnerHooks(own(a,'data'));
 }
 return stockGpuOwnerHooks(a);
}
// Explicitly retire the bounded QA renderer if a known geometry owner has
// an unknown upload/method callback. Restoring shared instance rows alone
// does not make a future upload callback safe. Existing unsupported geometry
// descriptors are handled by the original shared-selection fallback.
export function staticLayerGeometryUploadHooksOK(mesh){
 try{
  const g=own(mesh,'geometry'),attrs=own(g,'attributes'),index=own(g,'index');
  const rows=[index,...['position','normal','color'].map(k=>own(attrs,k))];
  return rows.every(a=>!a||stockGpuAttributeHooks(a));
 }catch{return false;}
}
function attrMeta(a){
 if(!stockGpuAttributeHooks(a))return null;
 const inter=Object.getPrototypeOf(a)===InterleavedBufferAttribute.prototype,itemSize=own(a,'itemSize'),normalized=own(a,'normalized');
 let owner=a,array,count,version,stride=itemSize,offset=0;
 if(inter){
  if(['array','count','version','stride','gpuType','usage','updateRanges','isBufferAttribute','isInstancedBufferAttribute'].some(k=>Object.hasOwn(a,k))||
     own(a,'isInterleavedBufferAttribute')!==true)return null;
  owner=own(a,'data');if(Object.getPrototypeOf(owner??{})!==InterleavedBuffer.prototype)return null;
  stride=own(owner,'stride');offset=own(a,'offset');
  if(own(owner,'isInterleavedBuffer')!==true||['gpuType','isBufferAttribute','isInstancedBufferAttribute','isInterleavedBufferAttribute'].some(k=>Object.hasOwn(owner,k)))return null;
 }else if(['data','offset','stride','isInterleavedBufferAttribute','isInterleavedBuffer'].some(k=>Object.hasOwn(a,k))||
    own(a,'isBufferAttribute')!==true||own(a,'gpuType')!==FloatType)return null;
 if(!inter&&(Object.getPrototypeOf(a)===InstancedBufferAttribute.prototype?own(a,'isInstancedBufferAttribute')!==true:Object.hasOwn(a,'isInstancedBufferAttribute')))return null;
 array=own(owner,'array');count=own(owner,'count');version=own(owner,'version');
 const usage=own(owner,'usage'),ranges=own(owner,'updateRanges'),gpuType=inter?undefined:own(owner,'gpuType');
 if(![StaticDrawUsage,DynamicDrawUsage].includes(usage)||!emptyStockRanges(ranges))return null;
 if(!stockRaw(array)||!Number.isInteger(count)||count<1||!Number.isInteger(itemSize)||itemSize<1||!Number.isInteger(version)||version<0||
    typeof normalized!=='boolean'||!Number.isInteger(stride)||stride<itemSize||!Number.isInteger(offset)||offset<0||offset+itemSize>stride||
    count*stride!==array.length||(typeof SharedArrayBuffer!=='undefined'&&array.buffer instanceof SharedArrayBuffer))return null;
 return {owner,array,inter,count,version,itemSize,normalized,stride,offset,usage,ranges,gpuType};
}
function byteWitness(a){
 const m=attrMeta(a);if(!m)return null;
 const raw=new Uint8Array(m.array.buffer,m.array.byteOffset,m.array.byteLength),copy=raw.slice();
 const current=new DataView(raw.buffer,raw.byteOffset,raw.byteLength),saved=new DataView(copy.buffer);
 const unchanged=()=>{
   const q=attrMeta(a);if(!q||!Object.keys(m).every(k=>Object.is(q[k],m[k])))return false;
   let i=0;for(;i+4<=raw.length;i+=4)if(current.getUint32(i,true)!==saved.getUint32(i,true))return false;
   for(;i<raw.length;i++)if(raw[i]!==copy[i])return false;
   return raw.length===copy.length;
 };
 return {...m,bytes:copy.length,unchanged,u16:(i,k=0)=>saved.getUint16(2*(i*m.stride+m.offset+k),true)};
}
function transformChain(mesh){
 const rows=[],seen=new Set();
 for(let p=mesh;p;p=p.parent){
   if(seen.has(p)||![InstancedMesh.prototype,Group.prototype,Scene.prototype,Object3D.prototype].includes(Object.getPrototypeOf(p))||
      p.updateMatrix!==Object3D.prototype.updateMatrix||p.updateMatrixWorld!==Object3D.prototype.updateMatrixWorld||
      p.updateWorldMatrix!==Object3D.prototype.updateWorldMatrix||Object.hasOwn(p,'onBeforeRender')||Object.hasOwn(p,'onAfterRender')||
      p.onBeforeRender!==Object3D.prototype.onBeforeRender||p.onAfterRender!==Object3D.prototype.onAfterRender||!p.matrixWorldAutoUpdate)return null;
   seen.add(p);
   const local=p.matrix.elements.slice(),world=p.matrixWorld.elements.slice(),t=[p.position.x,p.position.y,p.position.z],
     q=[p.quaternion.x,p.quaternion.y,p.quaternion.z,p.quaternion.w],scale=[p.scale.x,p.scale.y,p.scale.z],
     rotation=[p.rotation.x,p.rotation.y,p.rotation.z,p.rotation.order];
   if(!finite(local,16)||!finite(world,16)||![...t,...q,...scale,...rotation.slice(0,3)].every(Number.isFinite)||
      typeof p.matrixAutoUpdate!=='boolean')return null;
   if(p.matrixAutoUpdate&&!same(local,new Matrix4().compose(new Vector3(...t),new Quaternion(...q),new Vector3(...scale)).elements))return null;
   rows.push({p,parent:p.parent,local,world,t,q,scale,rotation,auto:p.matrixAutoUpdate});
 }
 const effective=new Matrix4();for(let i=rows.length-1;i>=0;i--){
   effective.multiply(new Matrix4().fromArray(rows[i].local));if(!same(rows[i].world,effective.elements))return null;
 }
 return rows;
}
const sameChain=(a,b)=>b?.length===a.length&&a.every((r,i)=>{
 const s=b[i];return r.p===s.p&&r.parent===s.parent&&r.auto===s.auto&&['local','world','t','q','scale','rotation'].every(k=>same(r[k],s[k]));
});
// The renderer may update world matrices at submission. Never trust a stale
// projection or a pending camera/ancestor transform for extra exclusions.
// Supported real QA path is stock WebGL perspective; stereo is tested only.
// Numeric equality treats signed zero identically; no geometric tolerance.
const cameraEqual=(a,b)=>a?.length===b.length&&b.every((v,i)=>a[i]===v);
function coherentPerspective(c){
 if(Object.getPrototypeOf(c??{})!==PerspectiveCamera.prototype||!c.matrixWorldAutoUpdate||
    c.updateMatrix!==Object3D.prototype.updateMatrix||c.updateMatrixWorld!==Camera.prototype.updateMatrixWorld||
    c.updateWorldMatrix!==Camera.prototype.updateWorldMatrix||c.updateProjectionMatrix!==PerspectiveCamera.prototype.updateProjectionMatrix||
    c.coordinateSystem!==WebGLCoordinateSystem||c.reversedDepth||c.view!==null||c.filmOffset!==0||
    ![c.fov,c.aspect,c.near,c.far,c.zoom].every(Number.isFinite)||c.fov<=0||c.fov>=180||c.aspect<=0||c.near<=0||c.far<=c.near||c.zoom<=0)return false;
 const local=c.matrix.elements,world=c.matrixWorld.elements,inv=c.matrixWorldInverse.elements,projection=c.projectionMatrix.elements,pinv=c.projectionMatrixInverse.elements;
 if(![local,world,inv,projection,pinv].every(x=>finite(x,16))||
    c.matrixAutoUpdate&&!cameraEqual(local,new Matrix4().compose(c.position,c.quaternion,c.scale).elements))return false;
 const parent=c.parent?transformChain(c.parent):[];
 if(!parent)return false;
 const expected=new Matrix4();
 if(parent.length)expected.fromArray(parent[0].world);
 expected.multiply(c.matrix);
 if(!cameraEqual(world,expected.elements)||!cameraEqual(inv,expected.clone().invert().elements))return false;
 // Match the exact stock PerspectiveCamera projection formula for the
 // supported zero-offset, no-view, normal-depth production camera.
 const top=c.near*Math.tan(Math.PI/180*.5*c.fov)/c.zoom,height=2*top,width=c.aspect*height,left=-.5*width;
 const p=new Matrix4().makePerspective(left,left+width,top,top-height,c.near,c.far,c.coordinateSystem,false);
 return cameraEqual(projection,p.elements)&&cameraEqual(pinv,p.clone().invert().elements);
}
export function staticLayerCameraCoherent(c){
 try{
  if(Object.getPrototypeOf(c??{})===ArrayCamera.prototype){
   const a=own(c,'cameras');return Array.isArray(a)&&a.length===2&&[0,1].every(i=>coherentPerspective(own(a,String(i))));
  }
  return coherentPerspective(c);
 }catch{return false;}
}
function geometryMeta(g){
 if(Object.getPrototypeOf(g??{})!==BufferGeometry.prototype)return null;
 const index=own(g,'index'),attributes=own(g,'attributes'),groups=own(g,'groups'),drawRange=own(g,'drawRange');
 if(!index||Object.getPrototypeOf(attributes??{})!==Object.prototype||!Array.isArray(groups)||groups.length||
    Object.getPrototypeOf(drawRange??{})!==Object.prototype||Object.getOwnPropertySymbols(attributes).length)return null;
 const start=own(drawRange,'start'),count=own(drawRange,'count'),keys=Object.keys(attributes);
 if(start!==0||!(count===Infinity||Number.isInteger(count)&&count>=0)||keys.length!==3||
    !['position','normal','color'].every(k=>keys.includes(k)))return null;
 const rows=keys.map(key=>({key,a:own(attributes,key)}));
 if(rows.some(x=>!attrMeta(x.a))||!attrMeta(index))return null;
 return {index,attributes,groups,drawRange,start,count,rows};
}
export function staticLayerGeometryDescriptorsOK(mesh){
 try{return !!geometryMeta(own(mesh,'geometry'));}catch{return false;}
}
function safeMaterial(mesh,spec){
 const m=own(mesh,'material'),g=own(mesh,'geometry');
 return Object.getPrototypeOf(m??{})===MeshStandardMaterial.prototype&&own(m,'name')===spec.material&&
  own(m,'transparent')===false&&own(m,'opacity')===1&&own(m,'_alphaTest')===0&&!Object.hasOwn(m,'alphaTest')&&
  own(m,'wireframe')===false&&own(m,'depthWrite')===true&&own(m,'displacementMap')===null&&
  !Object.hasOwn(m,'onBeforeRender')&&m.onBeforeRender===Material.prototype.onBeforeRender&&
  own(mesh,'castShadow')===false&&!mesh.isSkinnedMesh&&!mesh.isBatchedMesh&&own(mesh,'morphTexture')===null&&
  !Object.hasOwn(mesh,'onBeforeRender')&&!Object.hasOwn(mesh,'onAfterRender')&&
  mesh.onBeforeRender===Object3D.prototype.onBeforeRender&&mesh.onAfterRender===Object3D.prototype.onAfterRender&&
  Object.hasOwn(Object.getOwnPropertyDescriptor(mesh,'customDepthMaterial')??{},'value')&&own(mesh,'customDepthMaterial')===undefined&&
  Object.hasOwn(Object.getOwnPropertyDescriptor(mesh,'customDistanceMaterial')??{},'value')&&own(mesh,'customDistanceMaterial')===undefined&&
  !!own(g,'morphAttributes')&&Object.keys(own(g,'morphAttributes')).length===0;
}
// Module-private receipts are recorded only by the actual audited wrapper
// sites. A caller cannot register a pretend shader or choose a proof callback.
export function staticLayerHooksQualified(m){
 const f=staticFinishHookReceipt(m),l=staticLampHookReceipt(m),p=staticProbeHookReceipt(m);
 if(!names.has(own(m,'name'))||!f||!l||f.beforeStock!==true||l.beforeData!==true||!['iron','steel'].includes(f.kind)||
    f.beforeCompile!==Material.prototype.onBeforeCompile||f.beforeKey!==Material.prototype.customProgramCacheKey||
    l.beforeCompile!==f.afterCompile||l.beforeKey!==f.afterKey)return false;
 if(p&&(p.beforeData!==true||p.beforeCompile!==l.afterCompile||p.beforeKey!==l.afterKey))return false;
 const final=p??l;
 return own(m,'onBeforeCompile')===final.afterCompile&&own(m,'customProgramCacheKey')===final.afterKey;
}
const margin=.001;
const littleEndian=new Uint8Array(new Uint16Array([1]).buffer)[0]===1;
function planesFor(frusta,count){
 if(!Number.isInteger(count)||count<1||count>2||frusta.length<count)return null;
 const out=[];for(let i=0;i<count;i++){
   const p=frusta[i]?.planes;
   if(!Array.isArray(p)||p.length!==6)return null;
   const row=[];for(let j=0;j<6;j++){
    const n=p[j]?.normal,v=[n?.x,n?.y,n?.z,p[j]?.constant];
    if(!v.every(Number.isFinite)||Math.abs(Math.hypot(v[0],v[1],v[2])-1)>=1e-5)return null;
    row.push(v);
   }out.push(row);
 }
 return out;
}
function intersects(planes,b){return planes.every(([x,y,z,c])=>{
 const d=x*(x>=0?b.max.x:b.min.x)+y*(y>=0?b.max.y:b.min.y)+z*(z>=0?b.max.z:b.min.z)+c;
 return !Number.isFinite(d)||d>=0;
});}
// Exact stock GPU-instancing owner contract for this audited source only.
// Check descriptors before stock bounds/getMatrixAt or any source copy.
const writableOwn=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o??{},k);return !!d&&Object.hasOwn(d,'value')&&d.writable;};
const instanceFields={itemSize:16,normalized:false,meshPerAttribute:1,isBufferAttribute:true,isInstancedBufferAttribute:true,gpuType:FloatType};
const emptyStockRanges=r=>Array.isArray(r)&&Object.getPrototypeOf(r)===Array.prototype&&Reflect.ownKeys(r).length===1&&own(r,'length')===0;
const instanceMethods=['getX','getY','getZ','getW','getComponent','setUsage','clearUpdateRanges','addUpdateRange','onUploadCallback','needsUpdate'];
function instanceDescriptors(mesh,owner){
 return Object.getPrototypeOf(mesh??{})===InstancedMesh.prototype&&Object.getPrototypeOf(owner??{})===InstancedBufferAttribute.prototype&&
  ['instanceMatrix','count','visible'].every(k=>writableOwn(mesh,k))&&
  ['getMatrixAt','computeBoundingSphere'].every(k=>!Object.hasOwn(mesh,k)&&mesh[k]===InstancedMesh.prototype[k])&&
  ['array','count','usage','updateRanges','version',...Object.keys(instanceFields)].every(k=>writableOwn(owner,k))&&
  instanceMethods.every(k=>!Object.hasOwn(owner,k))&&
  ['isInterleavedBufferAttribute','isGLBufferAttribute','isFloat16BufferAttribute'].every(k=>!Object.hasOwn(owner,k))&&
  Number.isSafeInteger(own(owner,'version'))&&own(owner,'version')>=0;
}
function instanceMetadata(owner,length,usage){
 const array=own(owner,'array'),ranges=own(owner,'updateRanges');
 return stockRaw(array)&&Object.getPrototypeOf(array)===Float32Array.prototype&&array.length===length&&
  own(owner,'count')===length/16&&Object.entries(instanceFields).every(([k,v])=>own(owner,k)===v)&&
  own(owner,'usage')===usage&&emptyStockRanges(ranges);
}
export function staticLayerInstanceDescriptorsOK(mesh){
 try{
  const spec=specs[own(mesh,'name')],owner=own(mesh,'instanceMatrix');
  return !!spec&&instanceDescriptors(mesh,owner)&&own(mesh,'count')===spec.instances&&own(mesh,'visible')===true&&
   [StaticDrawUsage,DynamicDrawUsage].includes(own(owner,'usage'))&&instanceMetadata(owner,spec.instances*16,own(owner,'usage'));
 }catch{return false;}
}
export function captureStaticLayerInstanceOwner(mesh,source){
 try{
  const owner=own(mesh,'instanceMatrix'),array=own(owner,'array'),ranges=own(owner,'updateRanges');
  if(!staticLayerInstanceDescriptorsOK(mesh)||own(owner,'usage')!==DynamicDrawUsage||!stockRaw(source)||source.length!==array.length)return null;
  let version=own(owner,'version');
  const valid=()=>{try{return instanceDescriptors(mesh,owner)&&own(mesh,'instanceMatrix')===owner&&own(owner,'array')===array&&
   own(owner,'updateRanges')===ranges&&own(owner,'version')===version&&instanceMetadata(owner,source.length,DynamicDrawUsage);}catch{return false;}};
  const restore=selection=>{
   // A version change or unknown callback/descriptor cannot certify the
   // existing renderer buffer; stop QA rather than report a false restore.
   if(!instanceDescriptors(mesh,owner)||own(owner,'version')!==version||version>=Number.MAX_SAFE_INTEGER||
      !stockRaw(array)||array.length!==source.length||own(owner,'updateRanges')!==ranges||!emptyStockRanges(ranges))return false;
   owner.array=array;owner.count=source.length/16;owner.usage=DynamicDrawUsage;
   for(const [k,v] of Object.entries(instanceFields))owner[k]=v;
   mesh.instanceMatrix=owner;
   let count=0;
   for(const i of selection){for(let k=0;k<16;k++)array[count*16+k]=source[i*16+k];count++;}
   mesh.count=count;mesh.visible=count>0;owner.needsUpdate=true;version++;
   if(!valid()||own(mesh,'count')!==selection.length||own(mesh,'visible')!==(selection.length>0))return false;
   for(let n=0;n<selection.length;n++)for(let k=0;k<16;k++)if(!Object.is(array[n*16+k],source[selection[n]*16+k]))return false;
   return true;
  };
  return {owner,array,valid,restore};
 }catch{return null;}
}
function compactMatches(mesh,source,selected,instance,ownerArray){
 const actual=own(mesh,'instanceMatrix'),a=attrMeta(actual);
 if(!instanceDescriptors(mesh,actual)||!instanceMetadata(actual,source.length,DynamicDrawUsage)||actual!==instance||!a||a.array!==ownerArray||a.array.constructor!==Float32Array||a.count!==source.length/16||a.itemSize!==16||
    mesh.count!==selected.length||mesh.visible!==(selected.length>0))return false;
 for(let i=0;i<selected.length;i++)for(let k=0;k<16;k++)if(!Object.is(a.array[i*16+k],source[selected[i]*16+k]))return false;
 return true;
}
// Called solely by existing full-source owner before its first compaction.
// The supplied source remains a private owner copy, never a compacted buffer.
export function prepareStaticLayerQA(mesh,source){
 try{
   const spec=specs[mesh.name],g=own(mesh,'geometry'),m=own(mesh,'material'),instance=own(mesh,'instanceMatrix'),ownerArray=own(instance,'array'),meta=geometryMeta(g);
   if(!littleEndian||!spec||Object.getPrototypeOf(mesh)!==InstancedMesh.prototype||!safeMaterial(mesh,spec)||!meta||!(meta.count===Infinity||meta.count>=spec.indices)||
      !stockRaw(source)||Object.getPrototypeOf(source)!==Float32Array.prototype||source.length!==spec.instances*16)return null;
   const initial=Array.from({length:spec.instances},(_,i)=>i);
   if(!compactMatches(mesh,source,initial,instance,ownerArray))return null;
   const index=meta.index,ix=byteWitness(index),attrs=meta.rows.map(({key,a})=>({key,a,w:byteWitness(a)})),
      pos=attrs.find(x=>x.key==='position')?.w;
   if(!ix||!pos||attrs.length!==3||attrs.some(x=>!x.w)||ix.inter||ix.normalized||ix.itemSize!==1||
      Object.getPrototypeOf(ix.array)!==Uint16Array.prototype||ix.count!==spec.indices||
      pos.normalized||pos.itemSize!==3||Object.getPrototypeOf(pos.array)!==Uint16Array.prototype||pos.count!==spec.vertices||
      !attrs.some(x=>x.key==='normal'&&x.w.normalized&&Object.getPrototypeOf(x.w.array)===Int16Array.prototype)||
      !attrs.some(x=>x.key==='color'&&x.w.normalized&&Object.getPrototypeOf(x.w.array)===Uint8Array.prototype))return null;
   const local=new Box3(),p=new Vector3();
   for(let j=0;j<ix.count;j++){const n=ix.u16(j);if(n>=pos.count)return null;local.expandByPoint(p.set(pos.u16(n),pos.u16(n,1),pos.u16(n,2)));}
   let chain=null,bounds=null,retired=false;
   const original=source.slice(); // never used as compacted destination
   const stable=()=>{
     if(own(mesh,'geometry')!==g||own(mesh,'material')!==m||!safeMaterial(mesh,spec))return false;
     const q=geometryMeta(g);
     return !!q&&['index','attributes','groups','drawRange','start','count'].every(k=>Object.is(q[k],meta[k]))&&
       ix.unchanged()&&attrs.every((x,i)=>q.rows[i].key===x.key&&q.rows[i].a===x.a&&x.w.unchanged());
   };
   function seal(selected){
     try{
       if(!staticLayerHooksQualified(m)||!stable()||!compactMatches(mesh,source,selected,instance,ownerArray))return false;
       chain=transformChain(mesh);if(!chain)return false;
       const w=new Matrix4().fromArray(chain[0].world);bounds=[];
       for(let i=0;i<spec.instances;i++){
         const matrix=new Matrix4().fromArray(original,i*16).premultiply(w),e=matrix.elements;
         if(!finite(e,16)||Math.abs(e[3])+Math.abs(e[7])+Math.abs(e[11])+Math.abs(e[15]-1)>1e-6||Math.abs(matrix.determinant())<1e-20){bounds=null;return false;}
         bounds.push(local.clone().applyMatrix4(matrix).expandByScalar(margin));
       }return true;
     }catch{return false;}
   }
   function select(shared,previous,frusta,count,active){
     const then=performance.now(),fallback=reason=>({chosen:shared,eligible:false,reason,guardMs:performance.now()-then});
     if(!active)return fallback('inactive');
     try{
       if(retired||!bounds||!chain)return fallback('unsealed-or-retired');
       if(!same(source,original)||!compactMatches(mesh,source,previous,instance,ownerArray)||!staticLayerHooksQualified(m)||!sameChain(chain,transformChain(mesh))||!stable()){
         retired=true;return fallback('source-or-current-owner-changed');
       }
       const planes=planesFor(frusta,count);if(!planes)return fallback('invalid-current-frusta');
       const chosen=shared.filter(i=>planes.some(p=>intersects(p,bounds[i])));
       return {chosen,eligible:true,reason:'exact-indexed-bounds',guardMs:performance.now()-then};
     }catch{retired=true;return fallback('source-check-exception');}
   }
   return {seal,select,indexCount:spec.indices,verify:selected=>{try{return same(source,original)&&compactMatches(mesh,source,selected,instance,ownerArray);}catch{return false;}},retire:()=>{retired=true;},bytes:ix.bytes+attrs.reduce((n,x)=>n+x.w.bytes,0)};
 }catch{return null;}
}
export function createStaticLayerEvidence(){
 let active=true,verified=false,checked=false,assetSha256=null,layers=[],failure=null,detached=false,restoredShared=null,restorations=Object.freeze([]);
 const scope='Exact indexed AABB QA only; CPU guard included, no performance or shadow/loss claim';
 const immutableRows=rows=>Object.freeze(rows.map(x=>Object.freeze({...x,shared:Object.freeze(x.shared.slice()),chosen:Object.freeze(x.chosen.slice())})));
 const frame=()=>Object.freeze({active,assetVerified:verified,assetSha256,scope,layers:immutableRows(layers),failure,detached,restoredShared,restorations});
 const evidence={
   captureStaticHooks:m=>active&&names.has(own(m,'name')),
   hasLayer:mesh=>Object.hasOwn(specs,mesh.name),
   preflight:staticLayerGeometryDescriptorsOK,
   preflightInstance:staticLayerInstanceDescriptorsOK,
   async verifyAsset(bytes){
     if(checked||!active)return;checked=true;
     try{const d=await crypto.subtle.digest('SHA-256',bytes);assetSha256=Array.from(new Uint8Array(d),x=>x.toString(16).padStart(2,'0')).join('');verified=assetSha256===PALACE_LAYER_ASSET_SHA256;}
     catch{verified=false;}
   },
   prepare:(mesh,source)=>active&&verified?prepareStaticLayerQA(mesh,source):null,
   recordLayers:rows=>{if(active)layers=immutableRows(rows);},
   fail:(reason,mesh)=>{if(!failure)failure=Object.freeze({reason,mesh:mesh??null});active=false;},
   finish:(restored,rows=[])=>{active=false;detached=true;restoredShared=restored===true;restorations=Object.freeze(rows.map(r=>Object.freeze({...r,shared:Object.freeze(r.shared.slice())})));},
   failed:()=>failure!==null,
   isActive:()=>active,
   frame
 };
 Object.defineProperty(evidence,'report',{get:frame,enumerable:true});
 return Object.freeze(evidence);
}
