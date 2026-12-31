import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../public/vendor/three/three.module.js';
import {OrbitControls} from '../public/vendor/three/OrbitControls.js';
import * as solver from '../public/equipment/12-02/reticle.mjs';
import {KEY,SCHEMA,FIXTURE,FLAGS,SOURCES,HISTORY_DECODED,LIMIT,MAX_BYTES,createCodec,createCustody,canonicalUTF8,encodeUnits,decodeUnits} from '../public/equipment-prototypes/12-02/current/session.mjs';
import {ASSETS,VIEWS,EXPECTED,HISTORY_OFFSET,parseGLB,sourceAccessor,buildRig,fixedView} from '../public/equipment-prototypes/12-02/current/rig.mjs';
import {trustedAt,sourceStorageEvent,nativeLoss,installOuterRender,deferredTheme,verifiedBytes,guardCanvasPointers,bindNativeOrbitPointers,pointerCanvasPoint} from '../public/equipment-prototypes/12-02/current/pointer.mjs';
const f=p=>read(new URL('../'+p,import.meta.url)),j=p=>JSON.parse(f(p)),sha=b=>createHash('sha256').update(b).digest('hex'),git=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const original=n=>j('public/equipment/12-02/'+n),inputs=['reference-plan.json','example-pitch.json','verification.json','vr-station.json','references.json'].map(original);
const codec=createCodec(solver,...inputs),decode=raw=>codec.parseRaw(raw).state;
const event=(action,value=null)=>({action,value});
const apply=(raw,...events)=>events.reduce((a,e)=>codec.appendRaw(a,e),raw);
const model=f('public'+SOURCES.model.path),history=gunzipSync(f('public'+SOURCES.history.path)),rig=()=>buildRig(T,model,history,inputs[3]);
const expected={model:'d06af80a2a4d1d4905d02614a7dffd289883835e',history:'b5a88f2fc1f5dceff85f20abec0369da4c4285f4',solver:'7f52ae2c5418f79c3309023856090633c2780975',interaction:'4cd5b76366a9a21fa12c3da3d638d0ab065fb307',plan:'ad483f792006c7d8c40c9bb3f6febd96fdba66a9',archive:'3073b9ca752b6a52cbd676f5049a924226d582b9',verification:'5696e9531fadd2133639b242d2e840a69f1cbb76',references:'87c6d7e970da2a0bb83ce7b9ac61f73fee93c4ca'};
test('immutable original pin manifest and distinct historic compressed + decoded identities',()=>{
 const manifest=j('public/equipment-prototypes/12-02/current/model-manifest.json');
 assert.equal(manifest.equipment,'12-02');assert.deepEqual(Object.keys(SOURCES).sort(),Object.keys(expected).sort());
 for(const [k,p] of Object.entries(SOURCES)){const b=f('public'+p.path);assert.equal(b.length,p.bytes);assert.equal(sha(b),p.sha256);assert.equal(git(b),expected[k]);assert.equal(manifest.assets[k==='model'?'direct':k].git,expected[k]);assert.equal(manifest.assets[k==='model'?'direct':k].sha256,p.sha256)}
 assert.equal(history.length,HISTORY_DECODED.bytes);assert.equal(sha(history),HISTORY_DECODED.sha256);assert.equal(manifest.assets.history.decodedSHA256,HISTORY_DECODED.sha256);
 assert.notEqual(sha(history),sha(model));assert.equal(manifest.scope.physicalOperation,false);assert.equal(manifest.scope.formalEngineeringAcceptance,false);
 assert.equal(git(f('tests/equipment-12-02-ti2.mjs')),'b52c55acd4cf60218ef0d948ffe6c69fab31ae6d');
});
test('canonical null start without durable bytes, source exact identity and archive distinct',()=>{
 assert.deepEqual(codec.initial(),{sequence:0,sealed:false,mag:10,defocusUm:0,measurementRevision:0,measured:false,error:null});
 const blank=codec.parseRaw(null);assert.equal(blank.raw,null);assert.equal(blank.record.schema,SCHEMA);assert.equal(blank.record.fixture,FIXTURE);assert.deepEqual(blank.record.flags,FLAGS);
 assert.equal(codec.parseRaw(codec.blankRaw()).raw,codec.blankRaw());assert.equal(codec.report(blank.state).original,null);assert.deepEqual(codec.archived(),inputs[1]);assert(Object.isFrozen(codec.archived().result));
});
test('10×, 20× and original measurement arithmetic/raster exact against source',()=>{
 let raw=apply(null,event('measure'));let state=decode(raw),report=codec.report(state);
 assert.deepEqual(report.original,inputs[1]);assert.equal(state.measurementRevision,1);assert.equal(report.result.meanSpacingPx,50);assert.equal(report.result.measuredPitchUm,36.5);assert.equal(report.scale.fovWidthUm,292);
 assert.deepEqual(codec.raster(state),solver.image({mag:10,defocusUm:0}));
 raw=apply(raw,event('toggle'),event('measure'));state=decode(raw);report=codec.report(state);
 assert.equal(state.sequence,3);assert.equal(state.mag,20);assert.equal(state.measurementRevision,2);assert.equal(report.result.meanSpacingPx,100);assert.equal(report.result.measuredPitchUm,36.5);assert.equal(report.scale.fovWidthUm,146);assert.deepEqual(report.pose,solver.pose({mag:20,defocusUm:0}));
 assert.deepEqual(codec.raster(state),solver.image({mag:20,defocusUm:0}));assert.equal(codec.raster(state).length,400*256);
 assert.equal(report.original.measurementRevision,2);assert.equal(report.authoritative,false);assert(!raw.includes('meanSpacingPx'));assert(!raw.includes('nosepieceY'));
});
test('original focus refusal, reset, exact measurement revision and recovery',()=>{
 let raw=apply(null,event('measure'),event('objective',20),event('focus',8),event('measure'));let s=decode(raw);assert.equal(s.sequence,4);assert.equal(s.measurementRevision,1);assert.equal(s.measured,false);assert.match(s.error,/focus band/);assert.equal(codec.report(s).result,null);assert.equal(codec.report(s).original,null);assert.deepEqual(codec.raster(s),solver.image({mag:20,defocusUm:8}));
 raw=apply(raw,event('focus',0),event('measure'));s=decode(raw);assert.equal(s.measurementRevision,2);assert.equal(s.measured,true);
 raw=apply(raw,event('reset'));s=decode(raw);assert.equal(s.sequence,7);assert.equal(s.measurementRevision,0);assert.equal(s.mag,10);assert.equal(s.measured,false);assert.equal(s.error,null);
 for(const mag of [10,20])for(const defocusUm of [-2,-1,0,1,2]){const r=apply(null,event('objective',mag),event('focus',defocusUm),event('measure'));const state=decode(r),st=solver.createStation();st.dispatch('objective',mag);st.dispatch('focus',defocusUm);st.dispatch('measure');assert.equal(state.measurementRevision,st.read().revision);assert.deepEqual(codec.report(state).result,st.read().result)}
});
test('strict event grammar and capacity seal; noncanonical duplicate/float/identity refused',()=>{
 for(const e of [null,{},event('objective','10'),event('objective',40),event('focus',NaN),event('focus',-0),event('focus',Infinity),event('focus',.1),event('focus',-11),event('toggle',1),event('measure',false),event('unknown'),{action:'toggle',value:null,extra:true}])assert.throws(()=>codec.appendRaw(null,e));
 let raw=codec.blankRaw();for(let i=0;i<LIMIT-1;i++)raw=codec.appendRaw(raw,event('toggle'));assert.equal(decode(raw).sequence,LIMIT-1);assert.throws(()=>codec.appendRaw(raw,event('toggle')),/reserved/);raw=codec.appendRaw(raw,event('seal'));assert.equal(decode(raw).sealed,true);assert.throws(()=>codec.appendRaw(raw,event('reset')));
 const good=apply(null,event('focus',1),event('measure')),v=JSON.parse(good);
 const forged=[good+' ',good.replace('"sequence":2','"sequence":2,"sequence":2'),good.replace('"value":1','"value":1.0'),good.replace('"schema":"'+SCHEMA+'"','"schema":"bts.02-12.other"'),good.replace(FIXTURE,'other'),JSON.stringify({...v,checkpoint:{...v.checkpoint,measurementRevision:9}}),JSON.stringify({...v,flags:{...FLAGS,physicalOperation:true}}),JSON.stringify({...v,sources:{...v.sources,model:'0'.repeat(64)}}),JSON.stringify({checkpoint:v.checkpoint,...v}),'{'];
 for(const b of forged)assert.throws(()=>codec.parseRaw(b));
});
test('strict canonical native-file UTF-8 and exact arbitrary forensic code units',()=>{
 const raw=apply(null,event('measure')),b=new TextEncoder().encode(raw);assert.equal(canonicalUTF8(b),raw);
 for(const bad of [new Uint8Array(),Uint8Array.from([239,187,191,...b]),Uint8Array.from([0xc3,0x28]),Uint8Array.from([0xed,0xa0,0x80]),new Uint8Array(MAX_BYTES+1)])assert.throws(()=>canonicalUTF8(bad));
 for(const value of ['', '\ufeff', '\ud800x\udfff\u0000', 'µ•'])assert.equal(decodeUnits(encodeUnits(value)),value);assert.throws(()=>decodeUnits(new Uint8Array(1)));
});
function storageHarness(initial=null){let raw=initial,held=true,reads=0,writes=0,mode='',withdrawn=[];const storage={getItem(k){assert.equal(k,KEY);reads++;if(mode==='denyread')throw Error('denied');return raw},setItem(k,v){assert.equal(k,KEY);writes++;if(mode==='quota')throw Error('quota');if(mode==='badwrite'){raw='changed after attempted write';throw Error('bad')};raw=mode==='readback'?'wrong':v}};const a=createCustody({storage,holds:()=>held,onWithdraw:m=>withdrawn.push(m)}),first=a.begin();if(first.known)a.bind(codec,first);return {a,storage,get raw(){return raw},set raw(x){raw=x},get held(){return held},set held(x){held=x},get reads(){return reads},get writes(){return writes},get mode(){return mode},set mode(x){mode=x},withdrawn}}
test('modeled custody: exclusive writer, exact null and stale raw/epoch, quota preserves source',()=>{
 const h=storageHarness();let t=h.a.current();assert.equal(h.writes,0);h.held=false;assert.equal(h.a.apply(event('measure'),t).ok,false);assert.equal(h.raw,null);h.held=true;t=h.a.current();assert(h.a.apply(event('measure'),t).ok);assert.equal(h.writes,1);const before=h.raw;
 assert.equal(h.a.apply(event('toggle'),t).ok,false);assert.equal(h.raw,before);h.mode='quota';assert.equal(h.a.apply(event('toggle'),h.a.current()).ok,false);assert.equal(h.raw,before);h.mode='';h.raw='foreign-peer';assert.equal(h.a.current().known,false);assert.equal(h.withdrawn.length,1);assert.equal(h.a.apply(event('toggle'),t).ok,false);assert.equal(h.raw,'foreign-peer');
});
test('modeled custody: captured local ABA, foreign/session ignore, storage unknown and mismatch terminal',()=>{
 const h=storageHarness(),t=h.a.current();h.a.relevant({trusted:false,area:'local',key:KEY,newValue:'B'});h.a.relevant({trusted:true,area:'foreign',key:KEY,newValue:'B'});h.a.relevant({trusted:true,area:'session',key:KEY,newValue:'B'});h.a.relevant({trusted:true,area:'local',key:'other',newValue:'B'});assert(h.a.same(t,true));h.a.relevant({trusted:true,area:'local',key:KEY,newValue:'B'});assert.equal(h.a.current().known,false);assert.equal(h.writes,0);assert.equal(h.raw,null);
 const denied=createCustody({storage:{getItem(){throw Error('denied')}},holds:()=>true});assert.equal(denied.begin().known,false);
 const q=storageHarness();q.mode='readback';assert.equal(q.a.apply(event('measure'),q.a.current()).ok,false);assert.equal(q.a.current().known,false);assert.equal(q.raw,'wrong');
 const dirty=storageHarness();dirty.mode='badwrite';const r=dirty.a.apply(event('measure'),dirty.a.current());assert(!r.ok);assert(!r.view.known);assert(!r.message.includes('prior bytes retained'));
});
test('modeled explicit import/repair token, duplicate no-write and exact corruption recovery',()=>{
 const h=storageHarness(),a=h.a.current(),good=apply(null,event('measure'));assert.equal(h.a.replace(codec.blankRaw(),a).ok,false);assert.equal(h.writes,0);assert.equal(h.a.replace(good,a).ok,true);assert.equal(h.raw,good);assert.equal(h.writes,1);assert.equal(h.a.replace(good,h.a.current()).ok,false);assert.equal(h.writes,1);assert.equal(h.a.replace(codec.blankRaw(),a).ok,false);
 const x=storageHarness('\ud800x'),bad=x.a.current();assert(bad.known&&!bad.valid);assert.equal(x.a.replace(codec.blankRaw(),bad,{repair:true,forensic:'wrong'}).ok,false);assert.equal(x.writes,0);assert.equal(x.a.replace(codec.blankRaw(),bad,{repair:true,forensic:'\ud800x'}).ok,true);assert.equal(x.writes,1);assert(x.a.current().valid);
 const y=storageHarness(),token=y.a.current();y.raw='peer';assert.equal(y.a.replace(good,token).ok,false);assert.equal(y.writes,0);
});
test('exact source fetch pin, same-length adversarial bytes, retired source token modeled',async()=>{
 const b=Uint8Array.from([1,2,3]),good=async()=>({ok:true,arrayBuffer:async()=>b.buffer});assert.deepEqual(new Uint8Array(await verifiedBytes('/source',3,sha(b),good)),b);
 await assert.rejects(()=>verifiedBytes('/source',3,sha(b),async()=>({ok:true,arrayBuffer:async()=>Uint8Array.from([1,2,4]).buffer})),/hash/);
 await assert.rejects(()=>verifiedBytes('/source',3,sha(b),good,()=>false),/retired/);
 let live=true;await assert.rejects(()=>verifiedBytes('/source',3,sha(b),async()=>({ok:true,arrayBuffer:async()=>{live=false;return b.buffer}}),()=>live),/retired/);
});
test('exact direct/historical GLB hierarchy, primitives, original source materials and transforms',()=>{
 const r=rig();
 for(const [asset,d] of [['direct',r.direct],['history',r.historical]]){
  assert.deepEqual(d.counts,EXPECTED[asset]);const doc=d.source,j=doc.j;
  for(const [i,n]of j.nodes.entries()){
   const group=d.nodes[i];assert.equal(group.name,n.name);
   if(asset==='history'){assert.equal(group.matrixAutoUpdate,false);assert.deepEqual(group.matrix.elements,n.matrix)}
   else{assert.deepEqual(group.position.toArray(),n.translation);assert.deepEqual(group.scale.toArray(),n.scale??[1,1,1]);assert.deepEqual(group.quaternion.toArray(),n.rotation??[0,0,0,1]);for(const child of n.children??[])assert.equal(d.nodes[child].parent,group)}
   if(n.mesh===undefined)continue;
   for(const [k,p] of j.meshes[n.mesh].primitives.entries()){
    const mesh=group.children.find(c=>d.tags.get(c)?.primitive===k);assert(mesh);assert.equal(d.tags.get(mesh).nodeIndex,i);
    for(const [a,b]of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']]){if(p.attributes[a]!==undefined)assert.deepEqual(mesh.geometry.attributes[b].array,sourceAccessor(doc,p.attributes[a]).arr);else assert.equal(mesh.geometry.attributes[b],undefined)}
    assert.deepEqual(mesh.geometry.index.array,sourceAccessor(doc,p.indices).arr);assert.equal(mesh.material.flatShading,p.attributes.NORMAL===undefined);
    const m=j.materials[p.material];assert.equal(mesh.material.opacity,m.pbrMetallicRoughness.baseColorFactor[3]);assert.equal(mesh.material.transparent,m.alphaMode==='BLEND');assert.equal(mesh.material.metalness,m.pbrMetallicRoughness.metallicFactor);
    if(asset==='history')assert.equal(d.tags.get(mesh).action,null);
   }
  }
 }
 assert.deepEqual(r.historicDatum.position.toArray(),HISTORY_OFFSET);assert.deepEqual(r.historicDatum.scale.toArray(),[1,1,1]);assert.deepEqual(r.historicDatum.quaternion.toArray(),[0,0,0,1]);
 assert.deepEqual(r.direct.nodes[63].children.map(o=>r.direct.nodes.indexOf(o)),[64,65,66,67,68,69,70,71,72,73]);
});
const close=(a,b,e=1e-10)=>assert(Math.abs(a-b)<e, a+' != '+b);
test('documentary physical base, stage, arm and retained exact source-only turret movement',()=>{
 const r=rig(),n=r.direct.nodes;const bounds=o=>new T.Box3().setFromObject(o,true),b=bounds(n[1]);close(b.max.x-b.min.x,.24);close(b.max.z-b.min.z,.4953);close(bounds(n[50]).max.y,.3405);close(bounds(n[25]).max.y,.668);close(bounds(n[50]).max.x-bounds(n[50]).min.x,.4576);
 const hist=r.historical.nodes.map(o=>o.matrix.elements.slice()),direct=n.map(o=>[o.position.toArray(),o.quaternion.toArray(),o.scale.toArray()]);
 r.setPose(solver.pose({mag:20,defocusUm:8}));close(n[63].position.y,.252008);close(n[63].rotation.y,-2*Math.PI/3);assert.equal(n[63].position.z,-.002);
 const x=n[68].getWorldPosition(new T.Vector3()).x;close(x,0);for(let i=0;i<n.length;i++)if(i!==63)assert.deepEqual([n[i].position.toArray(),n[i].quaternion.toArray(),n[i].scale.toArray()],direct[i]);
 assert.deepEqual(r.historical.nodes.map(o=>o.matrix.elements.slice()),hist);r.setPose(solver.pose({mag:10,defocusUm:0}));close(n[63].position.y,.252);close(n[63].rotation.y,0);
 assert.throws(()=>r.setPose({nosepieceY:.4,nosepieceRotationRad:0}));
});
function camera(asset,view,aspect){const f=fixedView(asset,view),w=Math.max(f.width,f.height*aspect),c=new T.OrthographicCamera(-w/2,w/2,w/aspect/2,-w/aspect/2,f.near,f.far);c.position.fromArray(f.eye);c.lookAt(...f.target);c.updateMatrixWorld(true);return c}
test('common whole cameras frame actual original vertices at wide and narrow modeled viewports',()=>{
 const r=rig();for(const name of VIEWS.slice(0,5)){assert.deepEqual(fixedView('direct',name),fixedView('history',name));for(const asset of ASSETS){
  r.selectAsset(asset);for(const aspect of [.60,1,1.7,2.0]){const c=camera(asset,name,aspect);for(const m of (asset==='direct'?r.direct:r.historical).meshes){const a=m.geometry.attributes.position;for(let i=0;i<a.count;i++){const p=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld).project(c);assert(Math.abs(p.x)<.99&&Math.abs(p.y)<.99,asset+' '+name+' '+aspect+' '+p.toArray())}}}
 }}
});
test('modeled real-source nearest-hit owner and passive occlusion, original three virtual surfaces only',()=>{
 const r=rig(),ray=new T.Raycaster(),found=new Set();let passiveOccludes=false;
 for(const view of ['controls','reticle']){const c=camera('direct',view,1.25);for(let i=0;i<35;i++)for(let j=0;j<35;j++){ray.setFromCamera({x:-1+2*i/34,y:-1+2*j/34},c);const h=r.nearest(ray),all=ray.intersectObject(r.direct.root,true);if(!h)continue;assert.equal(h.sourceUUID,all[0].object.uuid);assert(h.source&&!h.authored);
  if(h.action)found.add(h.originalName);
  else if(all.slice(1).some(q=>r.direct.tags.get(q.object)?.action))passiveOccludes=true;
 }}
 assert.deepEqual([...found].sort(),Object.keys(solver.targets).sort());assert(passiveOccludes,'A visible passive primitive must block at least one modeled through-hit');
 r.selectAsset('history');const c=camera('history','controls',1.25);let seen=0;for(let i=0;i<20;i++)for(let j=0;j<20;j++){ray.setFromCamera({x:-1+2*i/19,y:-1+2*j/19},c);const h=r.nearest(ray);if(h){seen++;assert.equal(h.asset,'history');assert.equal(h.action,null)}}assert(seen>10);
 r.root.visible=false;assert.equal(r.nearest(ray),null);
});
test('modeled trust, strict canvas point and native context loss guard',()=>{
 const doc={elementFromPoint:()=>canvas},canvas={ownerDocument:doc,isConnected:true,getBoundingClientRect:()=>({left:0,top:0,right:100,bottom:80,width:100,height:80})},e={isTrusted:true,currentTarget:canvas,target:canvas,pointerId:1,clientX:10,clientY:10};
 assert(trustedAt(e,canvas));assert(pointerCanvasPoint(e,canvas,doc));assert(!pointerCanvasPoint({...e,isTrusted:false},canvas,doc));assert(!pointerCanvasPoint({...e,clientX:101},canvas,doc));assert(!pointerCanvasPoint({...e,target:{}},canvas,doc));
 assert(nativeLoss(canvas,{canvas,isContextLost:()=>true},e));assert(!nativeLoss(canvas,{canvas,isContextLost:()=>false},e));assert(!nativeLoss(canvas,{canvas:{},isContextLost:()=>true},e));
 const store={},session={};assert.deepEqual(sourceStorageEvent({storageArea:store,isTrusted:true,key:KEY,newValue:'x'},store,session),{trusted:true,area:'local',key:KEY,newValue:'x'});assert.equal(sourceStorageEvent({storageArea:session,isTrusted:true},store,session).area,'session');
});
test('modeled pinned OrbitControls native-owner guard: genuine held movement and hover retirement distinct',()=>{
 const makeTarget=()=>({listeners:new Map(),addEventListener(t,f){const a=this.listeners.get(t)??new Set();a.add(f);this.listeners.set(t,a)},removeEventListener(t,f){this.listeners.get(t)?.delete(f)}});
 const doc=makeTarget(),captures=new Set(),canvas={...makeTarget(),ownerDocument:doc,isConnected:true,style:{},clientWidth:700,clientHeight:500,getRootNode:()=>doc,setPointerCapture:i=>captures.add(i),hasPointerCapture:i=>captures.has(i),releasePointerCapture:i=>captures.delete(i)};
 const camera=new T.OrthographicCamera(-.5,.5,.5,-.5,.01,10);camera.position.set(.7,.6,1.0);const controls=new OrbitControls(camera,canvas);controls.enableDamping=false;let retired=0;
 const undoGuard=guardCanvasPointers(canvas),dispose=bindNativeOrbitPointers(controls,canvas,()=>retired++);
 const e=(type,id=1,buttons=1,clientX=100,clientY=100,pointerType='mouse',trusted=true)=>({type,isTrusted:trusted,pointerId:id,pointerType,button:type==='pointerup'?0:0,buttons,clientX,clientY,pageX:clientX,pageY:clientY,target:canvas,currentTarget:type==='pointerdown'||type==='pointercancel'?canvas:doc,ctrlKey:false,metaKey:false,shiftKey:false});
 try{
  const before=camera.position.toArray();controls._onPointerDown(e('pointerdown',1,1,100,100,'mouse',false));assert.equal(controls._pointers.length,0);assert.deepEqual(camera.position.toArray(),before);
  controls._onPointerDown(e('pointerdown'));assert.deepEqual(controls._pointers,[1]);assert(captures.has(1));
  controls._onPointerDown(e('pointerdown',2,1,100,100,'pen'));assert.deepEqual(controls._pointers,[1]);controls._onPointerMove(e('pointermove',2,1,180,120,'pen'));assert.deepEqual(camera.position.toArray(),before);
  controls._onPointerMove(e('pointermove',1,1,145,115));const moved=camera.position.toArray();assert.notDeepEqual(moved,before);
  controls._onPointerMove(e('pointermove',1,0,250,220));assert.deepEqual(camera.position.toArray(),moved);assert.deepEqual(controls._pointers,[]);assert.equal(controls.state,-1);assert.equal(captures.size,0);assert.equal(retired,1);
  controls._onPointerDown(e('pointerdown',3,1,100,100,'pen'));assert.deepEqual(controls._pointers,[3]);controls._onPointerUp(e('pointerup',3,0,100,100,'pen'));assert.deepEqual(controls._pointers,[]);
  controls._onPointerDown(e('pointerdown',4,1,110,100,'touch'));controls._onPointerDown(e('pointerdown',5,1,160,100,'touch'));assert.deepEqual(controls._pointers,[4,5]);controls._onPointerMove(e('pointermove',5,1,180,100,'touch'));assert(controls._pointers.length===2);controls._onPointerUp(e('pointerup',5,0,180,100,'touch'));controls._onPointerUp(e('pointerup',4,0,110,100,'touch'));assert.equal(controls._pointers.length,0);
 }finally{dispose();undoGuard()}
 assert.equal(captures.size,0);
});
test('modeled final render authority and cancelable theme queue',()=>{
 let draws=0,denied=0,live=true;const renderer={render(){draws++;if(draws===2)throw Error('boom')}};installOuterRender(renderer,()=>live,()=>denied++);renderer.render({});assert.equal(draws,1);live=false;renderer.render({});assert.equal(draws,1);live=true;renderer.render({});assert.equal(draws,2);assert.equal(denied,1);
 let q=[],cancelled=[],applied=0;const d=deferredTheme({schedule:cb=>(q.push(cb),q.length),cancel:id=>cancelled.push(id),apply:()=>applied++});d.request();d.request();assert.equal(q.length,1);q[0]();assert.equal(applied,1);d.request();d.retire();q[1]();assert.equal(applied,1);assert.deepEqual(cancelled,[2]);
});
test('current entry retains physical scope and no uncontrolled source import',()=>{
 const d='public/equipment-prototypes/12-02/current/',html=f(d+'index.html').toString(),app=f(d+'app.mjs').toString();
 assert(html.includes('Original synthetic 400 × 256 pixel crop'));assert(html.includes('No actual imaging'));assert(html.includes('9 mm documentary spacing'));assert(html.includes('id="ti2-plaque"'));assert(html.includes('input id="ti2-focus" type="range"'));
 assert(app.includes("new Blob([b.solver],{type:'text/javascript'})"));assert(app.includes('await import(url)'));assert(app.includes('URL.revokeObjectURL(url)'));assert(!app.includes('GLTFLoader'));assert(app.includes('sourceStorageEvent(e,storage,session)'));assert(app.includes("if(raw===(p.a.raw??codec.blankRaw()))"));assert(app.includes('installOuterRender(renderer,'));
});

test('native caption ink correction is exact and limited to seven previously thin roles',()=>{
 const dir='public/equipment-prototypes/12-02/current/',css=f(dir+'station.css'),html=f(dir+'index.html');
 const original=css.subarray(0,4527),tail=css.subarray(4527,4663);
 assert.equal(sha(original),'624f574300265d3b8b8a956c4d800c5a55ca1d17acc91d3040fe219b40f3d6be');
 assert.equal(git(original),'51c2b669d31a86e540b473bfb9969ec4069920bc');
 assert.equal(tail.toString('utf8'),'.head p,#ti2-chart dt,#ti2-chart dd,.records button,.records label,#scope-footer,#rights-footer{-webkit-text-stroke:.55px currentColor}\n');
 const match=/^([^{}]+)\{(-webkit-text-stroke):(\.55px currentColor)\}\n$/.exec(tail.toString('utf8'));
 assert(match);assert.deepEqual(match[1].split(','),['.head p','#ti2-chart dt','#ti2-chart dd','.records button','.records label','#scope-footer','#rights-footer']);
 assert.equal(match[2],'-webkit-text-stroke');assert.equal(match[3],'.55px currentColor');
 // No original markup, font, color, size, layout or controls can change in this correction.
 assert.equal(html.length,7315);assert.equal(sha(html),'bf465bf1039b6453ada77fc00b942cfb52cbc48aa3b72833b4262795733e9c38');
 assert.equal(git(html),'29bd0831eda94ab9bdad9a2bb53d931983186374');
 const dom=html.toString('utf8');
 assert.match(dom,/<header class="head"><p class="kicker">[^<]+<\/p><h1>[^<]+<\/h1><p>/);
 assert.match(dom,/<section id="ti2-chart"[^>]*>[\s\S]*?<dl><dt>Fixture<\/dt><dd id="ti2-fixture">/);
 assert.match(dom,/<div class="records"><h2>[^<]+<\/h2><button[^>]*>[\s\S]*?<label[^>]*>/);
 assert.match(dom,/<footer><p id="scope-footer">/);assert.match(dom,/<p id="rights-footer">/);
});

test('residual native caption ink correction targets only five exact markup roles',()=>{
 const dir='public/equipment-prototypes/12-02/current/',css=f(dir+'station.css'),html=f(dir+'index.html');
 const prior=css.subarray(0,4663),tail=css.subarray(4663).toString('utf8');
 assert.equal(sha(prior),'11fadc565ccdb9fbfc070a467105fa5041b86a85842156a5ea841a73d1b2b917');
 assert.equal(git(prior),'62c8a3e1654dde8444c4466db97aff2105a85a3a');
 const stroke=['.head > p:not(.kicker)','#ti2-chart dt:last-of-type','#ti2-scale','#scope-footer','#rights-footer'];
 const size=stroke.slice(1);
 assert.equal(tail,stroke.join(',')+'{-webkit-text-stroke:1px currentColor}\n'+size.join(',')+'{font-size:16px}\n');
 // The exact original markup establishes the selector inventory; no wording,
 // data, columns, responsive breakpoints, fonts, palette or geometry is edited.
 assert.equal(html.length,7315);assert.equal(sha(html),'bf465bf1039b6453ada77fc00b942cfb52cbc48aa3b72833b4262795733e9c38');
 assert.equal(git(html),'29bd0831eda94ab9bdad9a2bb53d931983186374');
 const dom=html.toString('utf8'),head=dom.match(/<header class="head">([\s\S]*?)<\/header>/)[1];
 assert.deepEqual([...head.matchAll(/<p([^>]*)>/g)].map(x=>x[1]),[' class="kicker"','']);
 const chart=dom.match(/<section id="ti2-chart"[^>]*>([\s\S]*?)<\/section>/)[1];
 const lists=[...chart.matchAll(/<dl>([\s\S]*?)<\/dl>/g)];assert.equal(lists.length,1);
 const dt=[...lists[0][1].matchAll(/<dt>([^<]*)<\/dt>/g)].map(x=>x[1]);
 assert.equal(dt.length,7);assert.equal(dt.at(-1),'Modeled turret angle · Y');
 assert.match(lists[0][1],/<dt>Nominal sample pixel<\/dt><dd id="ti2-scale">—<\/dd>/);
 for(const id of ['scope-footer','rights-footer'])assert.equal([...dom.matchAll(new RegExp('<p id="'+id+'">','g'))].length,1);
});
