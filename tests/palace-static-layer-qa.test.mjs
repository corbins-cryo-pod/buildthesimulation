import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createStaticLayerEvidence,PALACE_LAYER_ASSET_SHA256,staticLayerHooksQualified,staticLayerCameraCoherent} from '../src/lib/crystal-palace/palace-static-layer-qa.js';
import {createArchitectureDetail} from '../src/lib/crystal-palace/palace-architecture-detail.js';
import {createIronworkFinish} from '../src/lib/crystal-palace/palace-ironwork.js';
import {createPalaceLamps} from '../src/lib/crystal-palace/palace-lamps.js';
import {createPalaceDaylight} from '../src/lib/crystal-palace/palace-daylight.js';

const data=readFileSync(new URL('../public/models/crystal-palace-vr/palace-detail.glb',import.meta.url));
assert.equal(createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex'),'32a9749cb198ad9256695c1cd000bab12721ee02');
const jlen=data.readUInt32LE(12),g=JSON.parse(data.subarray(20,20+jlen)),bin=data.subarray(28+jlen);
await MeshoptDecoder.ready;
const views=new Map(),comp={5120:['getInt8',1,Int8Array],5121:['getUint8',1,Uint8Array],5122:['getInt16',2,Int16Array],5123:['getUint16',2,Uint16Array],5125:['getUint32',4,Uint32Array],5126:['getFloat32',4,Float32Array]},width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
function bufferView(i){
 if(views.has(i))return views.get(i);
 const b=g.bufferViews[i],c=b.extensions?.EXT_meshopt_compression;let out;
 if(c){out=new Uint8Array(c.count*c.byteStride);MeshoptDecoder.decodeGltfBuffer(out,c.count,c.byteStride,bin.subarray(c.byteOffset??0,(c.byteOffset??0)+c.byteLength),c.mode,c.filter??'NONE')}
 else{assert.equal(b.buffer,0);out=bin.subarray(b.byteOffset??0,(b.byteOffset??0)+b.byteLength)}
 views.set(i,out);return out;
}
function attr(i){
 const a=g.accessors[i],b=g.bufferViews[a.bufferView],bytes=bufferView(a.bufferView),[get,size,Type]=comp[a.componentType],n=width[a.type],stride=b.byteStride??n*size,offset=a.byteOffset??0;
 // Stock GLTFLoader creates a typed view over the decoded bufferView, with
 // a dedicated interleaved slice if stride differs from item bytes.
 if(stride!==n*size){
   const start=Math.floor(offset/stride)*stride,raw=new Type(bytes.buffer,bytes.byteOffset+start,a.count*stride/size);
   return new T.InterleavedBufferAttribute(new T.InterleavedBuffer(raw,stride/size),n,(offset%stride)/size,!!a.normalized);
 }
 return new T.BufferAttribute(new Type(bytes.buffer,bytes.byteOffset+offset,a.count*n),n,!!a.normalized);
}
function exactMesh(i){
 const p=g.meshes[i].primitives[0],n=g.nodes.find(x=>x.mesh===i),at=n.extensions.EXT_mesh_gpu_instancing.attributes;
 const tr=attr(at.TRANSLATION),rot=attr(at.ROTATION),scale=attr(at.SCALE);
 const geo=new T.BufferGeometry();
 for(const [name,index] of Object.entries(p.attributes))geo.setAttribute({POSITION:'position',NORMAL:'normal',COLOR_0:'color'}[name],attr(index));
 geo.setIndex(attr(p.indices));
 const m=g.materials[p.material];assert.equal(m.alphaMode??'OPAQUE','OPAQUE');
 const mat=new T.MeshStandardMaterial({name:m.name,vertexColors:true,side:m.doubleSided?T.DoubleSide:T.FrontSide,metalness:m.pbrMetallicRoughness.metallicFactor,roughness:m.pbrMetallicRoughness.roughnessFactor});
 const mesh=new T.InstancedMesh(geo,mat,tr.count);mesh.name='mesh_'+i;
 const matrix=new T.Matrix4(),a=new T.Vector3(),b=new T.Quaternion(),c=new T.Vector3();
 for(let j=0;j<tr.count;j++){a.fromBufferAttribute(tr,j);b.set(rot.getX(j),rot.getY(j),rot.getZ(j),rot.getW(j));c.fromBufferAttribute(scale,j);mesh.setMatrixAt(j,matrix.compose(a,b,c));}
 mesh.updateMatrixWorld(true);return {mesh,source:mesh.instanceMatrix.array.slice()};
}
const ids=[29,15,22,9];
const projection=new T.Matrix4().fromArray([.843720783658329,0,0,0,0,1.5398649638145827,0,0,0,0,-1.0002143086759296,-1,0,0,-.09000964389041682,0]);
const cameras=[['cold',0,1.62,5.8,0,0],['worktop',7.87,1.62,-3.88,-.24,-.4],['gallery',8.83,11.02,9.55,-2.36,-.31],['ridge',-.42,1.62,-16.75,1.20,.30],['palm',.65,1.62,16.75,-2.01,.20]].map(([name,x,y,z,yaw,pitch])=>{
 const c=new T.PerspectiveCamera(66,1033/566,.045,420);c.name=name;assert.deepEqual(c.projectionMatrix.elements,projection.elements);c.position.set(x,y,z);c.quaternion.setFromEuler(new T.Euler(pitch,yaw,0,'YXZ'));c.updateMatrixWorld(true);return c;
});
const fr=c=>new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse),c.coordinateSystem);
function sourceRows(mesh,source,ord){
 const a=[];for(const i of ord)for(let k=0;k<16;k++)a.push(source[i*16+k]);
 assert.equal(mesh.count,ord.length);assert.deepEqual(Array.from(mesh.instanceMatrix.array.subarray(0,16*ord.length)),a);assert.equal(mesh.visible,ord.length>0);
}
function ordinals(mesh,source){
 const a=[];for(let i=0;i<mesh.count;i++){
  const matches=[];for(let j=0;j<source.length/16;j++)if(Array.from({length:16},(_,k)=>Object.is(mesh.instanceMatrix.array[i*16+k],source[j*16+k])).every(Boolean))matches.push(j);
  assert.equal(matches.length,1);a.push(matches[0]);
 }
 return a;
}
function proveOutside(mesh,source,excluded,views){
 const pos=mesh.geometry.attributes.position,index=mesh.geometry.index,transform=new T.Matrix4(),p=new T.Vector3(),q=new T.Vector3(),r=new T.Vector3();
 for(const i of excluded){
  transform.fromArray(source,i*16).premultiply(mesh.matrixWorld);
  for(let n=0;n<index.count;n+=3){
   p.fromBufferAttribute(pos,index.getX(n)).applyMatrix4(transform);q.fromBufferAttribute(pos,index.getX(n+1)).applyMatrix4(transform);r.fromBufferAttribute(pos,index.getX(n+2)).applyMatrix4(transform);
   for(const f of views)assert.ok(f.planes.some(x=>x.distanceToPoint(p)<0&&x.distanceToPoint(q)<0&&x.distanceToPoint(r)<0),'complete triangle potentially visible');
  }
 }
}
function rawState(mesh){return {g:mesh.geometry,m:mesh.material,attributes:Object.fromEntries(Object.entries(mesh.geometry.attributes).map(([k,a])=>[k,{a,values:Array.from(a.array)}])),index:mesh.geometry.index,indexValues:Array.from(mesh.geometry.index.array)};}
function noSourceChange(mesh,s){assert.equal(mesh.geometry,s.g);assert.equal(mesh.material,s.m);assert.equal(mesh.geometry.index,s.index);assert.deepEqual(Array.from(mesh.geometry.index.array),s.indexValues);for(const [k,x] of Object.entries(s.attributes)){assert.equal(mesh.geometry.attributes[k],x.a);assert.deepEqual(Array.from(x.a.array),x.values);}}
async function fixture(qa=true,{assetBytes=data,badHook=false}={}){
 const root=new T.Group(),scene=new T.Scene(),evidence=qa?createStaticLayerEvidence():null;
 // Other original Near/Far layers stay in the same unmodified shared mechanism.
 const others=g.meshes.map((m,i)=>[i,g.materials[m.primitives[0].material]?.name]).filter(([i,n])=>!ids.includes(i)&&['Far / Gallery / Metal','Near / Gallery / Wood','Far / Upper / Joinery','Far / Window / Joinery'].includes(n)).map(x=>x[0]);
 const rows=[...ids,...others].map(exactMesh);
 for(const {mesh} of rows)root.add(mesh);
 if(badHook)rows[0].mesh.material.onBeforeCompile=()=>{};
 if(evidence){await evidence.verifyAsset(assetBytes);if(assetBytes===data)assert.equal(evidence.report.assetSha256,PALACE_LAYER_ASSET_SHA256);}
 const finish=createIronworkFinish(root,evidence?.captureStaticHooks);finish('charcoal');
 const lamps=createPalaceLamps(scene,evidence?.captureStaticHooks);
 const daylight=createPalaceDaylight({scene,renderer:{shadowMap:{},xr:{isPresenting:false}},detailed:true,probes:lamps.probeUniforms});
 daylight.prepareModel('palace',root);
 const shadows=[];root.traverse(o=>{if(o.name.startsWith('Shadow • ')){o.onBeforeShadow();const full=o.count;o.onAfterShadow();shadows.push({o,full,bytes:Array.from(o.instanceMatrix.array),material:o.material,before:o.onBeforeShadow,after:o.onAfterShadow});}});
 const update=createArchitectureDetail(root,evidence);lamps.prepare(root);scene.add(root);scene.updateMatrixWorld(true);update.sealStaticLayers?.();
 return {root,scene,evidence,rows,shadows,update,dispose:()=>{daylight.dispose();finish.dispose();lamps.dispose();}};
}
test('actual original decoded source GLB plus stock shader hooks and existing owner: five views + stereo no false triangle exclusion, exact shared order and bytes',async()=>{
 const a=await fixture(false),b=await fixture(true),before=b.rows.map(r=>rawState(r.mesh));let coldSaved=0;
 try{
  const views=[...cameras,new T.ArrayCamera([cameras[0],cameras[2]])];
  for(const camera of views){
   a.update(new T.Vector3(),camera);b.update(new T.Vector3(),camera,true);
   const planes=(camera.isArrayCamera?camera.cameras:[camera]).map(fr);
   assert.equal(b.evidence.report.layers.length,4);
   for(let j=0;j<b.rows.length;j++){
    const x=a.rows[j],y=b.rows[j],shared=ordinals(x.mesh,x.source);
    const w=b.evidence.report.layers.find(r=>r.mesh===y.mesh.name);
    if(w){assert.equal(w.eligible,true,w.reason);assert.equal(w.prefixVerified,true);assert.deepEqual(w.shared,shared);assert.deepEqual(w.chosen,shared.filter(i=>w.chosen.includes(i)));
      sourceRows(y.mesh,y.source,w.chosen);const excluded=shared.filter(i=>!w.chosen.includes(i));proveOutside(y.mesh,y.source,excluded,planes);
      if(camera===cameras[0])coldSaved+=(shared.length-w.chosen.length)*y.mesh.geometry.index.count/3;
    }else sourceRows(y.mesh,y.source,shared);
    noSourceChange(y.mesh,before[j]);
   }
  }
  assert.equal(coldSaved,75622);
  assert.ok(b.shadows.length>0);
  for(const s of b.shadows){
   assert.equal(s.o.castShadow,true);assert.equal(s.o.count,0);assert.equal(s.o.material,s.material);
   assert.deepEqual(Array.from(s.o.instanceMatrix.array),s.bytes);assert.equal(s.o.onBeforeShadow,s.before);assert.equal(s.o.onAfterShadow,s.after);
   s.o.onBeforeShadow();assert.equal(s.o.count,s.full);s.o.onAfterShadow();assert.equal(s.o.count,0);
  }
  // Disabling the bounded extra pass restores stock shared selection,
  // even with an unchanged camera/shared bay state.
  b.update(new T.Vector3(),views.at(-1),false);
  for(let j=0;j<b.rows.length;j++)sourceRows(b.rows[j].mesh,b.rows[j].source,ordinals(a.rows[j].mesh,a.rows[j].source));
 }finally{a.dispose();b.dispose();}
});
test('actual same-camera stale raw positions/index, shader hook, pending parent and live compact row fail back without geometry or source changes',async()=>{
 for(const kind of ['raw-position','raw-index','shader-hook','pending-parent','compact-row','displacement','morph','getter','material-callback','scene-callback','ancestor-callback','geometry-getter','valid-replaced-array']){
  const a=await fixture(false),b=await fixture(true),camera=cameras[0],y=b.rows[0];
  try{
   a.update(new T.Vector3(),camera);b.update(new T.Vector3(),camera,true);
   const initial=b.evidence.report.layers.find(r=>r.mesh===y.mesh.name);assert.ok(initial.eligible&&initial.chosen.length<initial.shared.length);
   let restore=()=>{};
   if(kind==='raw-position'){const raw=y.mesh.geometry.attributes.position.array,old=raw[0];raw[0]^=1;restore=()=>{raw[0]=old;};}
   if(kind==='raw-index'){const raw=y.mesh.geometry.index.array,old=raw[0];raw[0]^=1;restore=()=>{raw[0]=old;};}
   if(kind==='shader-hook'){const m=y.mesh.material,old=m.onBeforeCompile;m.onBeforeCompile=()=>{};restore=()=>{m.onBeforeCompile=old;};}
   if(kind==='pending-parent'){b.root.position.x=1;restore=()=>{b.root.position.x=0;};}
   if(kind==='compact-row')y.mesh.instanceMatrix.array[12]+=1000;
   if(kind==='displacement'){y.mesh.material.displacementMap=new T.Texture();restore=()=>{y.mesh.material.displacementMap=null;};}
   if(kind==='morph'){y.mesh.geometry.morphAttributes.position=[y.mesh.geometry.attributes.position];restore=()=>{delete y.mesh.geometry.morphAttributes.position;};}
   if(kind==='material-callback'){let called=0;y.mesh.material.onBeforeRender=()=>{called++;};restore=()=>{assert.equal(called,0);delete y.mesh.material.onBeforeRender;};}
   if(kind==='scene-callback'){let called=0;b.scene.onBeforeRender=()=>{called++;};restore=()=>{assert.equal(called,0);delete b.scene.onBeforeRender;};}
   if(kind==='ancestor-callback'){let called=0;b.root.onBeforeRender=()=>{called++;};restore=()=>{assert.equal(called,0);delete b.root.onBeforeRender;};}
   if(kind==='geometry-getter'){
    const attrs=y.mesh.geometry.attributes,d=Object.getOwnPropertyDescriptor(attrs,'position'),real=d.value,raw=new Uint16Array(real.array.length),fake=new T.InterleavedBufferAttribute(new T.InterleavedBuffer(raw,real.data.stride),3,real.offset,false);
    let called=0;Object.defineProperty(attrs,'position',{configurable:true,enumerable:true,get(){called++;return called<=3?fake:real;}});
    restore=()=>{assert.equal(called,0);Object.defineProperty(attrs,'position',d);};
   }
   if(kind==='valid-replaced-array'){
    const inst=y.mesh.instanceMatrix,original=inst.array;inst.array=original.slice();restore=()=>{assert.equal(inst.array,original);};
   }
   if(kind==='getter'){const attr=y.mesh.geometry.index,d=Object.getOwnPropertyDescriptor(attr,'array');let called=0;Object.defineProperty(attr,'array',{configurable:true,get(){called++;return d.value;}});restore=()=>{assert.equal(called,0);Object.defineProperty(attr,'array',d);};}

   try{
    b.update(new T.Vector3(),camera,true);
    const result=b.evidence.report.layers.find(r=>r.mesh===y.mesh.name);
    assert.equal(result.eligible,false);assert.deepEqual(result.chosen,result.shared);sourceRows(y.mesh,y.source,ordinals(a.rows[0].mesh,a.rows[0].source));
   }finally{restore();}
   b.update(new T.Vector3(),camera,true);assert.equal(b.evidence.report.layers.find(r=>r.mesh===y.mesh.name).eligible,false);
  }finally{a.dispose();b.dispose();}
 }
});

test('exact asset digest and audited source hook chain required; actual shader adds only varyings and preserves project vertex',async()=>{
 const stock=await fixture(false),good=await fixture(true),bad=await fixture(true,{badHook:true}),wrong=await fixture(true,{assetBytes:new Uint8Array([1,2,3])});
 try{
  for(const f of [stock,good,bad,wrong])f.update(new T.Vector3(),cameras[0],true);
  for(const r of bad.evidence.report.layers){if(r.mesh==='mesh_29'){assert.equal(r.eligible,false);assert.deepEqual(r.chosen,r.shared);}}
  assert.equal(staticLayerHooksQualified(bad.rows[0].mesh.material),false);
  assert.equal(wrong.evidence.report.assetVerified,false);
  assert.throws(()=>{wrong.evidence.report.assetVerified=true;},TypeError);
  assert.throws(()=>{wrong.evidence.report={assetVerified:true};},TypeError);
  await wrong.evidence.verifyAsset(data);assert.equal(wrong.evidence.report.assetVerified,false);
  assert.equal(wrong.evidence.prepare(wrong.rows[0].mesh,wrong.rows[0].source),null);
  assert.throws(()=>{good.evidence.report.layers[0].chosen.push(999);},TypeError);
  for(const r of wrong.evidence.report.layers){assert.equal(r.eligible,false);assert.deepEqual(r.chosen,r.shared);}
  for(const {mesh} of good.rows.slice(0,4)){
   assert.equal(staticLayerHooksQualified(mesh.material),true);
   const shader={uniforms:{},vertexShader:'#include <project_vertex>\n/* exact gl_Position remains here */',fragmentShader:''};
   mesh.material.onBeforeCompile(shader,{});
   assert.equal((shader.vertexShader.match(/#include <project_vertex>/g)||[]).length,1);
   assert.ok(shader.vertexShader.includes('/* exact gl_Position remains here */'));
   assert.equal(/\btransformed\s*=|\bgl_Position\s*=/.test(shader.vertexShader),false);
  }
 }finally{stock.dispose();good.dispose();bad.dispose();wrong.dispose();}
});
test('actual camera changes re-evaluate same ordered shared bay selection independently',async()=>{
 const b=await fixture(true);let observed=false;const seen=new Map();
 try{
  for(const yaw of [-.18,-.15,-.12,-.09,-.06,-.03,0,.03,.06,.09,.12,.15,.18]){
   const c=cameras[0].clone();c.rotation.y=yaw;c.updateMatrixWorld(true);b.update(new T.Vector3(),c,true);
   const r=b.evidence.report.layers.find(x=>x.mesh==='mesh_29');assert.equal(r.eligible,true);
   const k=JSON.stringify(r.shared),old=seen.get(k);
   if(old&&JSON.stringify(old)!==JSON.stringify(r.chosen)){observed=true;break;}seen.set(k,r.chosen);
  }
  assert.equal(observed,true,'source views should change exact layer choice while shared bays stay identical');
 }finally{b.dispose();}
});

test('bounded local Node measurement on exact stock interleaved byte guards, not GPU/browser',async t=>{
 const b=await fixture(true),camera=cameras[0],samples=[];
 try{
  for(let j=0;j<80;j++){
   b.update(new T.Vector3(),camera,true);
   const rows=b.evidence.report.layers;
   assert.ok(rows.every(r=>r.eligible&&r.prefixVerified));
   assert.equal(rows.reduce((n,r)=>n+r.guardBytes,0),1839880);
   if(j>=20)samples.push(rows.reduce((n,r)=>n+r.guardMs,0));
  }
  samples.sort((a,b)=>a-b);t.diagnostic('Exact four decoded source guard bytes 1,839,880; local warmed Node select guard sum median '+samples[Math.floor(samples.length/2)].toFixed(3)+'ms p95 '+samples[Math.floor(samples.length*.95)].toFixed(3)+'ms. Not browser/GPU or performance qualification.');
 }finally{b.dispose();}
});

test('actual initial geometry getter refuses before any stock bounding setup, zero arbitrary reads',async()=>{
 const evidence=createStaticLayerEvidence();await evidence.verifyAsset(data);
 const {mesh}=exactMesh(29),root=new T.Group();root.add(mesh);
 const attrs=mesh.geometry.attributes,d=Object.getOwnPropertyDescriptor(attrs,'position'),real=d.value;
 const fake=new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Uint16Array(real.array.length),real.data.stride),3,real.offset,false);
 let called=0;Object.defineProperty(attrs,'position',{configurable:true,enumerable:true,get(){called++;return called<=3?fake:real;}});
 try{
  const update=createArchitectureDetail(root,evidence);
  assert.equal(called,0);assert.equal(update(new T.Vector3(),cameras[0],true),false);assert.equal(called,0);
  assert.equal(evidence.failed(),true);assert.equal(evidence.frame().failure.reason,'unsupported-initial-geometry-descriptors');
 }finally{Object.defineProperty(attrs,'position',d);}
});
test('actual compact owner accessor corruption cannot restore; explicit permanent failure before another update, zero getter reads',async()=>{
 const b=await fixture(true),y=b.rows[0],c=cameras[0];
 try{
   assert.equal(b.update(new T.Vector3(),c,true),true);assert.equal(y.mesh.count,13);
   const owner=y.mesh.instanceMatrix,d=Object.getOwnPropertyDescriptor(owner,'array');let called=0;
   Object.defineProperty(owner,'array',{configurable:true,get(){called++;return d.value;}});
   try{
    assert.equal(b.update(new T.Vector3(),c,true),false);assert.equal(called,0);
    const q=b.evidence.frame();assert.equal(q.failure.reason,'original-shared-owner-restoration-unavailable');assert.equal(q.restoredShared,false);assert.equal(q.detached,true);
    assert.equal(q.restorations.find(r=>r.mesh===y.mesh.name).restored,false);
    assert.equal(b.update(new T.Vector3(),cameras[2],true),false);assert.equal(called,0);
   }finally{Object.defineProperty(owner,'array',d);}
 }finally{b.dispose();}
});
test('actual bounded release restores exact shared owner once, detaches guards/reports, and later frames use stock owner',async()=>{
 const a=await fixture(false),b=await fixture(true),c=cameras[0];
 try{
   a.update(new T.Vector3(),c);b.update(new T.Vector3(),c,true);
   assert.equal(b.update.releaseStaticLayers(),true);
   const done=b.evidence.frame();assert.equal(done.detached,true);assert.equal(done.active,false);assert.equal(done.restoredShared,true);assert.equal(done.failure,null);
   assert.equal(done.restorations.length,4);assert.ok(done.restorations.every(x=>x.restored&&x.actualCount===x.shared.length));
   assert.equal(b.update.releaseStaticLayers,undefined);assert.equal(b.evidence.captureStaticHooks(b.rows[0].mesh.material),false);
   for(let j=0;j<b.rows.length;j++)sourceRows(b.rows[j].mesh,b.rows[j].source,ordinals(a.rows[j].mesh,a.rows[j].source));
   const version=b.rows[0].mesh.instanceMatrix.version;
   b.update(new T.Vector3(),c,true);assert.equal(b.rows[0].mesh.instanceMatrix.version,version);assert.deepEqual(b.evidence.frame(),done);
   a.update(new T.Vector3(),cameras[2]);b.update(new T.Vector3(),cameras[2],true);
   for(let j=0;j<b.rows.length;j++)sourceRows(b.rows[j].mesh,b.rows[j].source,ordinals(a.rows[j].mesh,a.rows[j].source));
   assert.deepEqual(b.evidence.frame(),done);
 }finally{a.dispose();b.dispose();}
});
test('actual VR QA failure function stops loop and makes stage inert without reporting a fabricated context loss',()=>{
 const source=readFileSync(new URL('../src/lib/crystal-palace/palace-vr.js',import.meta.url),'utf8');
 const from=source.indexOf('  function stopStaticLayerQA(){'),to=source.indexOf('  function detachStaticLayerQA(){',from);assert.ok(from>0&&to>from);
 const stage={inert:false},report={},calls=[],failure=Object.freeze({failure:{reason:'original-shared-owner-restoration-unavailable'}});
 const stop=new Function('staticLayerEvidence','renderProvenance','stage','announce','renderer',source.slice(from,to)+'\nreturn stopStaticLayerQA;')(
  {failed:()=>true,frame:()=>failure},{report},stage,x=>calls.push(x),{setAnimationLoop:x=>calls.push(x)});
 assert.equal(stop(),true);assert.equal(stage.inert,true);assert.equal(report.staticLayerCompletion,failure);assert.equal(calls[1],null);
 assert.match(calls[0],/Static layer QA stopped/);assert.doesNotMatch(calls[0],/context loss/i);
 assert.match(source,/if\(stopStaticLayerQA\(\)\)return;[\s\S]*?if\(updateArchitecture\?\./);
});

test('actual source GPU instance metadata changes retire exact culling and restore stock writable owner before draw',async()=>{
 const a=await fixture(false),c=cameras[0];a.update(new T.Vector3(),c);
 try{
  for(const change of [{itemSize:8,count:18},{meshPerAttribute:2},{normalized:true},{gpuType:T.IntType},{usage:T.StaticDrawUsage},{isInstancedBufferAttribute:false}]){
   const b=await fixture(true),y=b.rows[0];
   try{
    assert.equal(b.update(new T.Vector3(),c,true),true);assert.equal(y.mesh.count,13);
    const owner=y.mesh.instanceMatrix,sourceArray=owner.array,version=owner.version;
    Object.assign(owner,change);
    assert.equal(b.update(new T.Vector3(),c,true),true);
    const r=b.evidence.frame().layers.find(x=>x.mesh===y.mesh.name);
    assert.equal(r.eligible,false);assert.equal(r.reason,'source-or-current-owner-changed');assert.deepEqual(r.chosen,r.shared);
    assert.equal(y.mesh.instanceMatrix,owner);assert.equal(owner.array,sourceArray);
    assert.equal(owner.itemSize,16);assert.equal(owner.count,36);assert.equal(owner.meshPerAttribute,1);assert.equal(owner.normalized,false);
    assert.equal(owner.gpuType,T.FloatType);assert.equal(owner.usage,T.DynamicDrawUsage);assert.equal(owner.isInstancedBufferAttribute,true);
    assert.equal(owner.version,version+1);sourceRows(y.mesh,y.source,ordinals(a.rows[0].mesh,a.rows[0].source));
    assert.equal(b.update.releaseStaticLayers(),true);assert.equal(b.evidence.frame().restoredShared,true);
   }finally{b.dispose();}
  }
 }finally{a.dispose();}
});
test('actual initial owner accessors, malformed metadata and arbitrary stock methods stop before any bounding read',async()=>{
 for(const kind of ['slot','array','itemSize','count','normalized','meshPerAttribute','gpuType','version','getMatrixAt','computeBoundingSphere','onUploadCallback','bad-metadata']){
  const evidence=createStaticLayerEvidence();await evidence.verifyAsset(data);
  const {mesh}=exactMesh(29),root=new T.Group();root.add(mesh);
  const owner=mesh.instanceMatrix;let called=0;
  const target=['slot','getMatrixAt','computeBoundingSphere'].includes(kind)?mesh:owner,k=kind==='slot'?'instanceMatrix':kind;
  if(kind==='bad-metadata')owner.meshPerAttribute=2;
  else if(['getMatrixAt','computeBoundingSphere','onUploadCallback'].includes(kind))target[k]=()=>{called++;};
  else {const d=Object.getOwnPropertyDescriptor(target,k);Object.defineProperty(target,k,{configurable:true,get(){called++;return d.value;}});}
  const update=createArchitectureDetail(root,evidence);
  assert.equal(called,0,kind);assert.equal(update(new T.Vector3(),cameras[0],true),false,kind);
  assert.equal(called,0,kind);assert.equal(evidence.frame().failure.reason,'unsupported-initial-instance-descriptors',kind);assert.equal(evidence.frame().restoredShared,false);
 }
});
test('actual compact GPU metadata accessors/version/unknown callbacks cannot certify a restoration or later render',async()=>{
 for(const kind of ['itemSize','meshPerAttribute','version','usage','onUploadCallback','updateRanges']){
  const b=await fixture(true),mesh=b.rows[0].mesh;
  try{
   assert.equal(b.update(new T.Vector3(),cameras[0],true),true);assert.equal(mesh.count,13);
   const owner=mesh.instanceMatrix;let called=0;
   if(kind==='version')owner.version=0;
   else if(kind==='onUploadCallback')owner.onUploadCallback=()=>{called++;};
   else{const d=Object.getOwnPropertyDescriptor(owner,kind);Object.defineProperty(owner,kind,{configurable:true,get(){called++;return d.value;}});}
   assert.equal(b.update(new T.Vector3(),cameras[0],true),false,kind);assert.equal(called,0,kind);
   const q=b.evidence.frame();assert.equal(q.restoredShared,false,kind);assert.equal(q.failure.reason,'original-shared-owner-restoration-unavailable',kind);
   assert.equal(q.restorations.find(r=>r.mesh===mesh.name).restored,false,kind);
   assert.equal(b.update(new T.Vector3(),cameras[2],true),false,kind);assert.equal(called,0,kind);
  }finally{b.dispose();}
 }
});

test('actual stale cold camera/ancestor/projection cannot exclude visible geometry; late fresh source view re-evaluates',async()=>{
 const b=await fixture(true),c=cameras[0].clone(),parent=new T.Group();
 parent.add(c);parent.updateMatrixWorld(true);
 try{
  assert.equal(staticLayerCameraCoherent(c),true);
  b.update(new T.Vector3(),c,true);assert.equal(b.rows[0].mesh.count,13);
  c.position.set(8,9,0);c.rotation.y=1.4;
  assert.equal(staticLayerCameraCoherent(c),false);
  b.update(new T.Vector3(),c,true);
  const stale=b.evidence.frame().layers.find(x=>x.mesh==='mesh_29');
  assert.equal(stale.eligible,false);assert.equal(stale.reason,'incoherent-final-camera');assert.equal(stale.chosen.length,36);
  sourceRows(b.rows[0].mesh,b.rows[0].source,Array.from({length:36},(_,i)=>i));
  c.updateWorldMatrix(true,false);assert.equal(staticLayerCameraCoherent(c),true);
  b.update(new T.Vector3(),c,true);
  const fresh=b.evidence.frame().layers.find(x=>x.mesh==='mesh_29');assert.equal(fresh.eligible,true);
  proveOutside(b.rows[0].mesh,b.rows[0].source,fresh.shared.filter(i=>!fresh.chosen.includes(i)),[fr(c)]);
  parent.position.x=2;assert.equal(staticLayerCameraCoherent(c),false);
  b.update(new T.Vector3(),c,true);assert.equal(b.evidence.frame().layers.find(x=>x.mesh==='mesh_29').chosen.length,36);
  c.updateWorldMatrix(true,false);assert.equal(staticLayerCameraCoherent(c),true);
  c.zoom=2;assert.equal(staticLayerCameraCoherent(c),false);
  b.update(new T.Vector3(),c,true);assert.equal(b.evidence.frame().layers.find(x=>x.mesh==='mesh_29').chosen.length,36);
  c.updateProjectionMatrix();assert.equal(staticLayerCameraCoherent(c),true);
  b.update(new T.Vector3(),c,false);c.zoom=1;c.updateProjectionMatrix();b.update(new T.Vector3(),c,true);
  const final=b.evidence.frame().layers.find(x=>x.mesh==='mesh_29');assert.equal(final.eligible,true);
  proveOutside(b.rows[0].mesh,b.rows[0].source,final.shared.filter(i=>!final.chosen.includes(i)),[fr(c)]);
  c.projectionMatrix.elements[0]*=2;assert.equal(staticLayerCameraCoherent(c),false);
  b.update(new T.Vector3(),c,true);assert.equal(b.evidence.frame().layers.find(x=>x.mesh==='mesh_29').chosen.length,36);
 }finally{b.dispose();}
});
test('actual normal animation keeps original early architecture pass and rechecks final QA camera after late map projection',()=>{
 const s=readFileSync(new URL('../src/lib/crystal-palace/palace-vr.js',import.meta.url),'utf8');
 const early=s.indexOf('updateArchitecture?.(eyePosition,viewCamera,false)'),late=s.indexOf('culture.mapOpen&&camera.zoom!==1',early),final=s.indexOf('updateArchitecture?.(eyePosition,camera,true)',late),submit=s.indexOf('renderProvenance.capture(renderPalace',final);
 assert.ok(early>0&&early<late&&late<final&&final<submit);
 assert.match(s.slice(late,submit),/if\(staticLayerEvidence\?\.isActive\(\)\)[\s\S]*?if\(housingView\|\|cinematic\|\|renderer.xr.isPresenting\|\|performanceMode!==.balanced.\)detachStaticLayerQA\(\)/);
});

test('actual decoded GPU geometry owner callbacks stop QA before an upload can move the source mesh, including all owners and initial',async()=>{
 for(const [kind,method,accessor] of [['index','onUploadCallback',false],['position','onUploadCallback',false],['normal','onUploadCallback',false],['color','onUploadCallback',false],['position','onUploadCallback',true],['index','clearUpdateRanges',false]]){
  const b=await fixture(true),y=b.rows[0],mesh=y.mesh;
  try{
   assert.equal(b.update(new T.Vector3(),cameras[0],true),true);assert.equal(mesh.count,13);
   const a=kind==='index'?mesh.geometry.index:mesh.geometry.attributes[kind],owner=a.isInterleavedBufferAttribute?a.data:a;
   let invoked=0;const initial=mesh.position.clone();
   const callback=()=>{invoked++;mesh.position.x+=1000;};
   if(accessor)Object.defineProperty(owner,method,{configurable:true,get(){invoked++;return callback;}});
   else owner[method]=callback;
   try{
    assert.equal(b.update(new T.Vector3(),cameras[0],true),false,kind);assert.equal(invoked,0);assert.deepEqual(mesh.position,initial);
    const q=b.evidence.frame();assert.equal(q.failure.reason,'unknown-geometry-upload-hook');assert.equal(q.restoredShared,false);
    assert.equal(q.restorations.find(r=>r.mesh===mesh.name).restored,true);
    assert.equal(b.update(new T.Vector3(),cameras[2],true),false);assert.equal(invoked,0);
   }finally{delete owner[method];}
  }finally{b.dispose();}
 }
 const {mesh}=exactMesh(29),root=new T.Group(),evidence=createStaticLayerEvidence();await evidence.verifyAsset(data);root.add(mesh);
 let invoked=0;const owner=mesh.geometry.attributes.position.data;
 Object.defineProperty(owner,'onUploadCallback',{configurable:true,get(){invoked++;return ()=>{invoked++;};}});
 const u=createArchitectureDetail(root,evidence);
 assert.equal(u(new T.Vector3(),cameras[0],true),false);assert.equal(invoked,0);
 assert.equal(evidence.frame().failure.reason,'unsupported-initial-geometry-descriptors');
});
test('actual index/position/normal/color GPU buffer metadata and range changes retire extra culling without falsifying shared geometry',async()=>{
 const a=await fixture(false),c=cameras[0];a.update(new T.Vector3(),c);
 try{
  for(const [kind,field,value] of [['index','usage',T.DynamicDrawUsage],['index','gpuType',T.IntType],
    ['position','usage',T.DynamicDrawUsage],['normal','version',1],['color','updateRanges',[{start:0,count:3}]],
    ['position','stride',2]]){
   const b=await fixture(true),y=b.rows[0],mesh=y.mesh;
   try{
    assert.equal(b.update(new T.Vector3(),c,true),true);assert.equal(mesh.count,13);
    const attr=kind==='index'?mesh.geometry.index:mesh.geometry.attributes[kind],owner=attr.isInterleavedBufferAttribute?attr.data:attr;
    const before=owner[field];owner[field]=value;
    try{
     assert.equal(b.update(new T.Vector3(),c,true),true,kind+field);
     const r=b.evidence.frame().layers.find(r=>r.mesh===mesh.name);assert.equal(r.eligible,false);assert.deepEqual(r.chosen,r.shared);
     sourceRows(mesh,y.source,ordinals(a.rows[0].mesh,a.rows[0].source));
    }finally{owner[field]=before;}
    assert.equal(b.update.releaseStaticLayers(),true);
   }finally{b.dispose();}
  }
 }finally{a.dispose();}
});
