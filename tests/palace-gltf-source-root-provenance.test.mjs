import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {parsePinnedPalaceSourceRoot,observePinnedPalaceSourceRoot} from '../src/lib/crystal-palace/gltf-source-root-provenance.js';
const path=name=>new URL('../public/models/crystal-palace-vr/'+name,import.meta.url);
const sources={palace:['palace-detail.glb',42,'32a9749cb198ad9256695c1cd000bab12721ee02'],machines:['machines-grab.glb',32,'5484b2f3cad534bc111e504722612ce3ea7a92a4']};
const url=(name,origin='https://buildthesimulation.com')=>origin+'/models/crystal-palace-vr/'+name+'?v=atrium1';
const bytes=async name=>{const b=await readFile(path(name));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
const cache=root=>{const result=[];root.traverse(n=>result.push([n.id,n.matrix.toArray(),n.matrixWorld.toArray(),n.matrixWorldNeedsUpdate]));return result;};
test('real pinned Palace and machine GLTFLoader/Meshopt root association, source identity only',async t=>{
 const old=new Map(['self','createImageBitmap','ProgressEvent'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 // Node has no browser image decoder. Only the exact embedded-image loader
 // boundary is a synthetic image stand-in; parser, actual model bytes,
 // node/mesh/Geo/instancing/association and Meshopt are real.
 const imageCalls=[];
 Object.defineProperty(globalThis,'self',{value:globalThis,configurable:true});
 Object.defineProperty(globalThis,'createImageBitmap',{value:async blob=>{assert.ok(blob.size>0);assert.match(blob.type,/^image\/(png|jpeg)$/);imageCalls.push({size:blob.size,type:blob.type});return {width:1,height:1,close(){}};},configurable:true});
 Object.defineProperty(globalThis,'ProgressEvent',{value:class ProgressEvent{constructor(type,init){this.type=type;Object.assign(this,init);}},configurable:true});
 t.after(()=>{for(const [k,d] of old)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];});
 for(const [id,[file,count,git]] of Object.entries(sources)){
  const scene=new T.Scene(),data=await bytes(file),owner=await parsePinnedPalaceSourceRoot(id,url(file),data,scene);
  assert.ok(owner);assert.equal(observePinnedPalaceSourceRoot(owner,scene),null);const root=owner.root;assert.equal(root.parent,null);
  scene.add(root);const initial=cache(scene),q=observePinnedPalaceSourceRoot(owner,scene);assert.ok(q);
  assert.equal(q.source,id);assert.equal(q.assetGitBlob,git);assert.equal(q.assetSha256,createHash('sha256').update(new Uint8Array(data)).digest('hex'));assert.equal(q.object,root);
  assert.equal(q.directSourceChildren.length,count);assert.deepEqual(q.directSourceChildren.map(r=>r.object),root.children);assert.equal(new Set(q.directSourceChildren.map(r=>r.nodeIndex)).size,count);
  assert.equal(q.completeScene,false);assert.equal(q.subtreeCoverage,false);assert.equal(q.renderedVisibilityVerified,false);assert.equal(q.actualUploadVerified,false);assert.equal(q.inputAuthority,false);
  assert.deepEqual(cache(scene),initial);assert.equal(observePinnedPalaceSourceRoot({...owner},scene),null);assert.equal(observePinnedPalaceSourceRoot(owner,new T.Scene()),null);
  const fake=root.clone();fake.name=root.name;scene.add(fake);assert.equal(observePinnedPalaceSourceRoot({root:fake},scene),null);scene.remove(fake);
  root.position.y=.1;root.visible=false;const hidden=observePinnedPalaceSourceRoot(owner,scene);assert.ok(hidden);assert.equal(hidden.visible,false);assert.equal(hidden.sourceTransformVerified,false);
  root.children[0].visible=false;const childHidden=observePinnedPalaceSourceRoot(owner,scene);assert.equal(childHidden.directSourceChildren[0].visible,false);
  const wrong=new T.Group();scene.add(wrong);wrong.add(root);assert.equal(observePinnedPalaceSourceRoot(owner,scene),null);
  scene.add(root);assert.equal(observePinnedPalaceSourceRoot(owner,scene),null,'observed ownership loss has retired this handle');
 }
 assert.equal(imageCalls.length,3);console.log('Actual stock pinned parser embedded images handed to synthetic Node image boundary:',JSON.stringify(imageCalls));
});
test('pinned source rejects wrong bytes, custom URL, foreign scene and fake loader before any parse',async()=>{
 const scene=new T.Scene(),[file]=sources.machines,data=await bytes(file);
 const wrong=data.slice(0);new Uint8Array(wrong)[100]^=1;
 assert.equal(await parsePinnedPalaceSourceRoot('machines',url(file),wrong,scene),null);
 for(const u of [url(file,'https://example.test'),url(file).replace('?v=atrium1',''),url(file)+'&v=atrium1',url(file)+'#x',url('machines-overview.glb'),url('palace-detail.glb')])
  assert.equal(await parsePinnedPalaceSourceRoot('machines',u,data,scene),null);
 assert.equal(await parsePinnedPalaceSourceRoot('forest',url('forest-detail.glb'),data,scene),null);
 assert.equal(await parsePinnedPalaceSourceRoot('machines',url(file),data,new T.Group()),null);
 assert.equal(await parsePinnedPalaceSourceRoot('machines',url(file),new Uint8Array(data),scene),null);
 const original=GLTFLoader.prototype.parseAsync;let calls=0;
 try{GLTFLoader.prototype.parseAsync=()=>{calls++;return {scene:new T.Group()};};assert.equal(await parsePinnedPalaceSourceRoot('machines',url(file),data,scene),null);assert.equal(calls,0);}
 finally{GLTFLoader.prototype.parseAsync=original;}
});
test('actual original machines direct child replacement/removal and explicit producer retirement refuse',async()=>{
 const [file]=sources.machines,data=await bytes(file),scene=new T.Scene();
 const owner=await parsePinnedPalaceSourceRoot('machines',url(file,'http://127.0.0.1:4321'),data,scene);assert.ok(owner);
 scene.add(owner.root);assert.ok(observePinnedPalaceSourceRoot(owner,scene));
 const removed=owner.root.children[0],fake=removed.clone();owner.root.remove(removed);owner.root.add(fake);
 assert.equal(observePinnedPalaceSourceRoot(owner,scene),null);owner.root.remove(fake);owner.root.add(removed);
 assert.equal(observePinnedPalaceSourceRoot(owner,scene),null);
 const fresh=await parsePinnedPalaceSourceRoot('machines',url(file),data,scene);scene.add(fresh.root);assert.ok(observePinnedPalaceSourceRoot(fresh,scene));
 fresh.retire();assert.equal(observePinnedPalaceSourceRoot(fresh,scene),null);assert.equal(fresh.root.parent,scene);
});
test('actual ArrayBuffer species substitution cannot lend caller mutable bytes; plain caller mutation cannot alter private pinned parser input',async()=>{
 const scene=new T.Scene(),[file]=sources.machines,data=await bytes(file);
 let calls=0;
 class ForgedSpecies extends ArrayBuffer{constructor(n){super(n);calls++;return data;}}
 Object.defineProperty(data,'constructor',{value:{[Symbol.species]:ForgedSpecies},configurable:true});
 const malicious=parsePinnedPalaceSourceRoot('machines',url(file),data,scene);
 new Uint8Array(data)[100]^=1;
 assert.equal(await malicious,null);assert.equal(calls,0);
 const plain=await bytes(file),pending=parsePinnedPalaceSourceRoot('machines',url(file),plain,scene);
 new Uint8Array(plain)[100]^=1;
 const exact=await pending;assert.ok(exact);scene.add(exact.root);
 const witness=observePinnedPalaceSourceRoot(exact,scene);assert.ok(witness);assert.equal(witness.directSourceChildren.length,32);
 assert.notEqual(createHash('sha256').update(new Uint8Array(plain)).digest('hex'),witness.assetSha256);
 const dynamic=new ArrayBuffer(1992228,{maxByteLength:1992240});
 if(dynamic.resizable===true){new Uint8Array(dynamic).set(new Uint8Array(await bytes(file)));assert.equal(await parsePinnedPalaceSourceRoot('machines',url(file),dynamic,scene),null);}
});
test('actual fluent Meshopt setter replacement returning fake parser is never invoked or admitted',async()=>{
 const scene=new T.Scene(),[file]=sources.machines,data=await bytes(file),d=Object.getOwnPropertyDescriptor(GLTFLoader.prototype,'setMeshoptDecoder');
 let setters=0,parses=0;
 try{
  GLTFLoader.prototype.setMeshoptDecoder=function(){setters++;return {parseAsync(){parses++;return {scene:new T.Group()};}};};
  assert.equal(await parsePinnedPalaceSourceRoot('machines',url(file),data,scene),null);assert.deepEqual([setters,parses],[0,0]);
  Object.defineProperty(GLTFLoader.prototype,'setMeshoptDecoder',d);
  const pending=parsePinnedPalaceSourceRoot('machines',url(file),data,scene);
  Object.defineProperty(GLTFLoader.prototype,'setMeshoptDecoder',{configurable:true,get(){setters++;return d.value;}});
  assert.equal(await pending,null);assert.deepEqual([setters,parses],[0,0]);
 }finally{Object.defineProperty(GLTFLoader.prototype,'setMeshoptDecoder',d);}
 const fresh=await parsePinnedPalaceSourceRoot('machines',url(file),data,scene);assert.ok(fresh);scene.add(fresh.root);assert.ok(observePinnedPalaceSourceRoot(fresh,scene));
});

test('QA actual shared loader parses each source once and records current direct source roots; real added preparation root refuses',async t=>{
 const {createObservedPalaceSourceLoader,observePalaceGltfProducer}=await import('../src/lib/crystal-palace/gltf-source-root-provenance.js');
 const {createRootRosterFrameDiagnostic}=await import('../src/lib/crystal-palace/palace-root-roster-frame-diagnostic.js');
 const {createArchitectureDetail}=await import('../src/lib/crystal-palace/palace-architecture-detail.js');
 const {finishOuterBalcony}=await import('../src/lib/crystal-palace/palace-balcony.js');
 const old=new Map(['self','createImageBitmap','ProgressEvent'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)])),imageCalls=[];
 Object.defineProperty(globalThis,'self',{value:globalThis,configurable:true});
 Object.defineProperty(globalThis,'createImageBitmap',{value:async blob=>{assert.ok(blob.size>0);imageCalls.push(blob.size);return {width:1,height:1,close(){}};},configurable:true});
 Object.defineProperty(globalThis,'ProgressEvent',{value:class ProgressEvent{constructor(type,init){this.type=type;Object.assign(this,init);}},configurable:true});
 t.after(()=>{for(const [k,d] of old)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];});
 const scene=new T.Scene(),producer=createObservedPalaceSourceLoader(scene),p=await producer.parseModel('palace',url(sources.palace[0]),await bytes(sources.palace[0])),m=await producer.parseModel('machines',url(sources.machines[0]),await bytes(sources.machines[0]));
 assert.equal(imageCalls.length,3,'one actual stock parse traversed exact embedded images once');
 const initial=observePalaceGltfProducer(producer,scene);assert.deepEqual(initial.map(r=>[r.id,r.status,r.parseCount]),[['palace','source-unknown',1],['machines','source-unknown',1]]);
 const palaceOriginal=p.scene.children.slice();
 // Actual current authored prep, not a guessed name or synthetic substitute.
 finishOuterBalcony(p.scene,9.39);createArchitectureDetail(p.scene);
 scene.add(p.scene);scene.add(m.scene);assert.ok(producer.observeAttached('palace'));assert.ok(producer.observeAttached('machines'));
 const roots=observePalaceGltfProducer(producer,scene);assert.equal(roots[1].status,'source-observed');assert.equal(roots[1].source.object,m.scene);assert.equal(roots[1].parseCount,1);
 if(p.scene.children.length!==palaceOriginal.length){assert.equal(roots[0].status,'source-unknown');assert.equal(roots[0].reason,'source-root-preparation-association-changed');}
 else assert.equal(roots[0].status,'source-observed');
 const ids=new WeakMap();let serial=0;const identify=o=>{if(!ids.has(o))ids.set(o,++serial);return ids.get(o);};
 const d=createRootRosterFrameDiagnostic(scene,identify,true);assert.ok(d.bind('gltf',producer));
 const token={};assert.ok(d.begin(token));for(const stage of ['before','after','return'])assert.ok(d.sample(token,stage));
 const q=d.finish(token,true,1,1),r=q.stages[0].observation;assert.ok(r.available);
 assert.deepEqual(r.gltfSources.map(s=>[s.id,s.status,s.parseCount]),roots.map(s=>[s.id,s.status,s.parseCount]));
 assert.equal(r.roots.length,2);assert.equal(q.completeScene,false);assert.equal(q.inputAuthority,false);assert.equal(q.renderedVisibilityVerified,false);
 assert.ok(r.gltfSources[1].children.length===32);
 assert.equal(observePalaceGltfProducer({...producer},scene),null);assert.equal(observePalaceGltfProducer(producer,new T.Scene()),null);
 const fake=m.scene.clone();fake.name=m.scene.name;scene.add(fake);assert.equal(observePalaceGltfProducer(producer,scene)[1].source.object,m.scene);scene.remove(fake);
 scene.remove(m.scene);const missing=observePalaceGltfProducer(producer,scene);assert.equal(missing[1].status,'source-unknown');scene.add(m.scene);assert.equal(observePalaceGltfProducer(producer,scene)[1].status,'source-unknown');
 producer.retire();assert.equal(observePalaceGltfProducer(producer,scene),null);
 console.log('Actual local raw→prepared direct source identity:',JSON.stringify({initial:palaceOriginal.length,prepared:p.scene.children.length,palace:roots[0].status,machines:roots[1].status,parseCount:roots.map(r=>r.parseCount)}));
});
test('QA unknown URL or digest still parses original actual bytes once, actual malformed parse error propagates without retry',async()=>{
 const {createObservedPalaceSourceLoader,observePalaceGltfProducer}=await import('../src/lib/crystal-palace/gltf-source-root-provenance.js');
 const scene=new T.Scene(),[file]=sources.machines;
 const custom=createObservedPalaceSourceLoader(scene),unknown=await custom.parseModel('machines',url(file).replace('?v=atrium1','?v=other'),await bytes(file));
 scene.add(unknown.scene);assert.ok(custom.observeAttached('machines'));let r=observePalaceGltfProducer(custom,scene)[1];
 assert.equal(r.status,'source-unknown');assert.equal(r.reason,'source-url-unapproved');assert.equal(r.parseCount,1);assert.equal(r.object,unknown.scene);assert.equal(r.source,null);
 // Change a harmless JSON character in the exact valid source GLB name:
 // original bytes still parse one real stock result but cannot be branded.
 const changed=await bytes(file),u=new Uint8Array(changed),offset=Buffer.from(u).indexOf('Equipment overview cell-12');
 assert.ok(offset>0);u[offset]=78;
 const wrong=createObservedPalaceSourceLoader(scene),actual=await wrong.parseModel('machines',url(file),changed);
 scene.add(actual.scene);assert.ok(wrong.observeAttached('machines'));r=observePalaceGltfProducer(wrong,scene)[1];assert.equal(r.reason,'source-digest-mismatch');assert.equal(r.parseCount,1);assert.equal(r.status,'source-unknown');
 assert.ok(actual.scene.children.some(x=>x.name.startsWith('Nquipment')));
 const bad=createObservedPalaceSourceLoader(scene);await assert.rejects(()=>bad.parseModel('machines',url(file),new ArrayBuffer(32)));
 r=observePalaceGltfProducer(bad,scene)[1];assert.equal(r.status,'not-loaded');assert.equal(r.parseCount,1);
});
