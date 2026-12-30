import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as solver from '../public/equipment/10-13/solver.mjs';
import {KEY,FIXTURE,SCHEMA,SOURCES,HISTORY_DECODED,initial,checkState,reduce,blankRaw,parseRaw,appendRaw,verifyFixture,projectResult,encodeUnits,decodeUnits,createCustody,LIMIT} from '../public/equipment/10-13/passive-session.mjs';
import {buildRig,sourceBatch,fixedView,validateMap,preserveHistoryMatrices} from '../src/lib/equipment/10-13/passive-rig.mjs';
import {plotSpec} from '../src/lib/equipment/10-13/passive-plot.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const bytes=k=>readFileSync(new URL('../public'+SOURCES[k].path,import.meta.url)),json=k=>JSON.parse(bytes(k).toString()),map=solver.parseMap(bytes('map').toString()),archive=json('fixture');
const ev=(action,value=null)=>({action,value}),chain=(...e)=>e.reduce(appendRaw,null),run=(...e)=>parseRaw(chain(...e)).state;
globalThis.self??=globalThis;
globalThis.ProgressEvent??=class ProgressEvent{constructor(a,b={}){Object.assign(this,b)}};
globalThis.createImageBitmap??=async blob=>{const a=new Uint8Array(await blob.arrayBuffer()),d=new DataView(a.buffer);assert.deepEqual([...a.slice(0,8)],[137,80,78,71,13,10,26,10]);assert.equal(String.fromCharCode(...a.slice(12,16)),'IHDR');return{width:d.getUint32(16),height:d.getUint32(20),close(){}}};
async function parse(b,history=false){const a=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),g=await new GLTFLoader().parseAsync(a,'');return history?preserveHistoryMatrices(g,a):g.scene}
async function build(){const [a,b,h]=await Promise.all([parse(bytes('shank')),parse(bytes('assembly')),parse(gunzipSync(bytes('history')),true)]);return buildRig(a,b,h,map)}
test('all immutable original source pins, separate decoded historical asset and original fixed archive',()=>{
 for(const [k,v]of Object.entries(SOURCES)){const b=bytes(k);assert.equal(b.length,v.bytes,k);assert.equal(sha(b),v.sha256,k)}
 const h=gunzipSync(bytes('history'));assert.equal(h.length,HISTORY_DECODED.bytes);assert.equal(sha(h),HISTORY_DECODED.sha256);assert.deepEqual(verifyFixture(solver,archive),archive);
 for(const patch of [{variant:'Neuropixels 2.0'},{sampleId:'other'},{revision:2},{dcUv:11},{extra:true}])assert.throws(()=>verifyFixture(solver,{...archive,...patch}));
 assert.throws(()=>verifyFixture({...solver,siteSha256:'other'},archive));
});
test('canonical journal identity, original per-site virtual map and group limits at exact boundaries',()=>{
 const startup=parseRaw(null);assert.equal(startup.raw,null);assert.equal(startup.state.channel,7);assert.equal(startup.state.bank,0);assert.equal(startup.state.preview,false);
 assert.equal(JSON.parse(blankRaw()).schema,SCHEMA);assert.equal(JSON.parse(blankRaw()).fixture,FIXTURE);assert.equal(JSON.parse(blankRaw()).variant,'Neuropixels 1.0');
 for(let i=0;i<960;i++){const s=run(ev('site',i));assert.equal(s.bank,Math.floor(i/384));assert.equal(s.channel,i%384);assert.equal(map[s.bank*384+s.channel].siteId,i);}
 const s=run(ev('channel',383),ev('bank',2));assert.equal(s.channel,0);
 for(const [a,v]of [['bank',3],['site',960],['site',-1],['site',-0],['channel',384],['shift',5001],['shift',.5],['shift',NaN],['shift',-0],['run',true],['import',archive]])assert.throws(()=>appendRaw(null,ev(a,v)));
 assert.throws(()=>appendRaw(chain(ev('bank',2)),ev('channel',192)));
});
test('fixed original solver report matches exact published source archive and is not embedded in durable state',()=>{
 const s=run(ev('run'));const r=projectResult(solver,map,s,archive),expected=solver.replay(map,solver.initial());assert.deepEqual(r,expected);
 const {trace,bankAt0,...summary}=r;const read=n=>readFileSync(new URL('../public/equipment/10-13/'+n,import.meta.url),'utf8');assert.deepEqual({...summary,sampleCount:trace.timeS.length},JSON.parse(read('example-summary.json')));assert.equal(solver.csv(r),read('example-trace.csv'));
 const raw=chain(ev('run'));assert.ok(!raw.includes('voltageV')&&!raw.includes('bankAt0')&&!raw.includes('initialV'));assert.ok(Object.isFrozen(r.trace.voltageV));
 assert.throws(()=>projectResult({...solver,replay:()=>({...r,bank:1})},map,s,archive));
});
test('bank, site and display translation preserve fixed original mathematical signal, no physical routing',()=>{
 const a=projectResult(solver,map,run(ev('run')),archive),b=projectResult(solver,map,run(ev('bank',1),ev('run')),archive),c=projectResult(solver,map,run(ev('site',959),ev('shift',-5000),ev('run')),archive);
 assert.equal(a.selected.siteId,7);assert.equal(b.selected.siteId,391);assert.equal(c.selected.siteId,959);assert.equal(c.bankAt0.length,192);assert.equal(a.selected.initialV,solver.volts(archive,map[7],0));assert.equal(b.selected.initialV,solver.volts(archive,map[391],0));
 const d=projectResult(solver,map,run(ev('site',959),ev('run')),archive);assert.deepEqual(c.trace,d.trace);assert.equal(c.selected.worldUm[1],d.selected.worldUm[1]-5000);assert.equal(c.selected.yUm,d.selected.yUm);
 const e=run(ev('run'),ev('site',8));assert.equal(e.preview,false);assert.equal(projectResult(solver,map,e,archive),null);
});
test('strict canonical replay, exact source identity, capacity reserve and terminal seal',()=>{
 const a=chain(ev('site',2),ev('run'));assert.equal(parseRaw(a).raw,a);assert.throws(()=>parseRaw(a+' '));const j=JSON.parse(a);for(const change of [v=>v.variant='Neuropixels 2.0',v=>v.mapRevision='other',v=>v.sources.shank='other',v=>v.events[0].value=3,v=>v.checkpoint.preview=false,v=>v.events[0].extra=true]){let v=structuredClone(j);change(v);assert.throws(()=>parseRaw(JSON.stringify(v)))}
 let raw=null;for(let i=0;i<LIMIT-1;i++)raw=appendRaw(raw,ev('site',i));assert.equal(parseRaw(raw).state.revision,127);assert.throws(()=>appendRaw(raw,ev('run')));const sealed=appendRaw(raw,ev('seal'));assert.equal(parseRaw(sealed).state.revision,128);assert.equal(parseRaw(sealed).state.sealed,true);assert.throws(()=>appendRaw(sealed,ev('site',0)));
});
test('UTF16 forensic exact code units, lone surrogate/NUL/CRLF roundtrip and BOM refusal',()=>{
 const raw=String.fromCharCode(65,0,13,10,55296,55357,56832,56320,90);assert.deepEqual([...encodeUnits(raw)],[65,0,0,0,13,0,10,0,0,216,61,216,0,222,0,220,90,0]);assert.equal(decodeUnits(encodeUnits(raw)),raw);
 assert.throws(()=>decodeUnits(Uint8Array.of(255,254,65,0)));assert.throws(()=>decodeUnits(Uint8Array.of(65)));assert.throws(()=>parseRaw(raw));
});
function custody(raw=null,held=true){let reads=0,writes=0,withdraw=0,deny=false,fail=false;const storage={getItem(k){assert.equal(k,KEY);reads++;if(deny)throw Error('denied');return raw},setItem(k,v){assert.equal(k,KEY);writes++;if(fail)throw Error('quota');raw=v}};const auth=createCustody({storage,holds:()=>held,onWithdraw(){withdraw++;held=false}});return {auth,peer:r=>{raw=r},deny:()=>deny=true,quota:()=>fail=true,owner:r=>held=r,get raw(){return raw},get reads(){return reads},get writes(){return writes},get withdrawal(){return withdraw}}}
test('exclusive exact write/readback; readonly cannot adopt peer drift; stale token remains refused',()=>{
 const h=custody(),a=h.auth.begin();assert.equal(a.authority,true);let q=h.auth.apply(ev('site',8),a);assert.equal(q.ok,true);assert.equal(h.writes,1);assert.equal(parseRaw(h.raw).state.channel,8);assert.equal(h.auth.apply(ev('run'),a).ok,false);
 const peer=chain(ev('site',9));h.peer(peer);const p=h.auth.current();assert.equal(p.known,false);assert.equal(h.raw,peer);assert.equal(h.withdrawal,1);assert.equal(h.auth.begin().known,false);assert.equal(h.auth.apply(ev('run'),q.view).ok,false);assert.equal(h.writes,1);
 const f=custody(null,false),before=f.auth.begin();assert.equal(before.authority,false);assert.equal(f.auth.apply(ev('run'),before).ok,false);f.peer(peer);f.owner(true);assert.equal(f.auth.current().known,false);assert.equal(f.writes,0);
});
test('sticky trusted captured B→A, clear→A, early explicit key removal/clear and denied storage',()=>{
 const A=chain(ev('site',1)),B=chain(ev('site',2));
 for(const phase of ['known','early'])for(const data of [{key:KEY,newValue:B},{key:null,newValue:null},{key:KEY,newValue:null}]){
  const h=custody(A);if(phase==='known')h.auth.begin();const n=h.reads;h.auth.relevant({trusted:true,area:'local',...data},phase==='early');assert.equal(h.withdrawal,1);assert.equal(h.reads,n);assert.equal(h.auth.begin().known,false);assert.equal(h.raw,A);assert.equal(h.writes,0)
 }
 const f=custody(A);f.auth.begin();let n=f.reads;for(const a of [{trusted:false,area:'local',key:KEY,newValue:B},{trusted:true,area:'session',key:KEY,newValue:B},{trusted:true,area:'foreign',key:null,newValue:null},{trusted:true,area:'local',key:'other',newValue:B}])f.auth.relevant(a);assert.equal(f.reads,n);assert.equal(f.withdrawal,0);
 const g=custody(A);g.deny();assert.equal(g.auth.begin().known,false);assert.equal(g.withdrawal,1);assert.equal(g.writes,0);
});
test('actual exact write refusal preserves raw and explicit stale import, forensic repair and ownership',()=>{
 const A=chain(ev('site',1)),B=chain(ev('site',2)),h=custody(A),token=h.auth.begin();h.quota();assert.equal(h.auth.apply(ev('run'),token).ok,false);assert.equal(h.raw,A);
 const f=custody(A),stale=f.auth.begin();f.peer(B);assert.equal(f.auth.replace(blankRaw(),stale).ok,false);assert.equal(f.raw,B);assert.equal(f.writes,0);
 const malformed=String.fromCharCode(65,55296,0),g=custody(malformed),a=g.auth.begin();assert.equal(a.valid,false);assert.equal(a.known,true);assert.equal(g.auth.replace(blankRaw(),a,{repair:true,forensic:'wrong'}).ok,false);assert.equal(g.auth.replace(blankRaw(),a,{repair:true,forensic:malformed}).ok,true);assert.equal(g.raw,blankRaw());
});
test('actual pinned original Three GLTFLoader source relief/material/960 anchors and independent native Float32 transform receipts',async()=>{
 const r=await build(),m=new T.Matrix4();assert.equal(T.REVISION,'182');assert.equal(r.historyMeshes.length,203);
 let residual=0;
 for(const [k,v]of Object.entries(r.variants)){
  assert.equal(v.sites.length,960);assert.equal(v.geometry.index.count,5382);assert.equal(v.batch.geometry,v.geometry);assert.equal(v.batch.material,v.material);assert.equal(v.material.name,'TiN');assert.deepEqual(v.root.scale.toArray(),[.001,.001,.001]);assert.equal(v.others.length,k==='shank'?6:173);
  for(let i=0;i<960;i++){const o=v.sites[i];assert.equal(o.geometry,v.geometry);assert.equal(o.material,v.material);assert.equal(o.userData.site_id,i);assert.equal(o.visible,false);v.batch.getMatrixAt(i,m);const a=o.matrix.toArray(),b=m.toArray();assert.deepEqual(b,a.map(Math.fround));for(let j=12;j<15;j++)residual=Math.max(residual,Math.abs(a[j]-b[j])*.001*1e6)}
 }
 assert.ok(residual>0);console.log('Native Float32 original site matrix maximum absolute translation residual µm',residual);
});
test('actual historical loader source node associations preserve every explicit original authored raw local matrix exactly',async()=>{
 const b=gunzipSync(bytes('history')),a=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),g=await new GLTFLoader().parseAsync(a,'');
 const n=new DataView(a).getUint32(12,true),raw=JSON.parse(new TextDecoder().decode(new Uint8Array(a,20,n))),nodes=raw.nodes,old=g.scene.children.slice(),associations=g.parser.associations;
 g.scene.updateMatrixWorld(true);let mismatch=0,numeric=0,residual=0;
 for(const [i,o]of old.entries()){const m=nodes[i].matrix;assert.equal(associations.get(o).nodes,i);if(i===196){assert.equal(o.isInstancedMesh,true);assert.deepEqual(associations.get(o),{nodes:196});assert.equal(nodes[i].mesh,196);assert.equal(await g.parser.getDependency('node',i),o)}else assert.equal(associations.get(o).meshes,nodes[i].mesh);if(!o.matrix.elements.every((x,j)=>Object.is(x,m[j])))mismatch++;if(!o.matrix.elements.every((x,j)=>x===m[j]))numeric++;for(let j=0;j<16;j++)residual=Math.max(residual,Math.abs(o.matrix.elements[j]-m[j]))}
 assert.equal(mismatch,175);assert.equal(numeric,1);assert.equal(residual,6.668809507741314e-17);
 const original=old.map(o=>({matrix:o.matrix.toArray(),geometry:o.geometry,material:o.material,parent:o.parent,position:o.position.toArray(),quaternion:o.quaternion.toArray(),scale:o.scale.toArray()}));
 const historicBatch=old[196],instanceArray=historicBatch.instanceMatrix.array.slice(),instanceAttribute=historicBatch.instanceMatrix;assert.equal(historicBatch.count,960);assert.equal(historicBatch.geometry.attributes.position.count,4);
 const idx=associations.get(old[199]).nodes;associations.get(old[199]).nodes=198;assert.throws(()=>preserveHistoryMatrices(g,a),/association/);assert.ok(old.every((o,i)=>o.matrixAutoUpdate&&o.matrix.elements.every((x,j)=>Object.is(x,original[i].matrix[j]))));associations.get(old[199]).nodes=idx;
 const value=g.parser.json.nodes[199].matrix[0];g.parser.json.nodes[199].matrix[0]=0;assert.throws(()=>preserveHistoryMatrices(g,a),/matrix/);assert.ok(old.every(o=>o.matrixAutoUpdate));g.parser.json.nodes[199].matrix[0]=value;
 assert.equal(preserveHistoryMatrices(g,a),g.scene);g.scene.updateMatrixWorld(true);
 for(const [i,o]of old.entries()){const z=original[i];assert.equal(g.scene.children[i],o);assert.equal(o.geometry,z.geometry);assert.equal(o.material,z.material);assert.equal(o.parent,z.parent);assert.deepEqual(o.position.toArray(),z.position);assert.deepEqual(o.quaternion.toArray(),z.quaternion);assert.deepEqual(o.scale.toArray(),z.scale);assert.equal(o.matrixAutoUpdate,false);assert.ok(o.matrix.elements.every((x,j)=>Object.is(x,nodes[i].matrix[j])))}
 assert.equal(historicBatch.instanceMatrix,instanceAttribute);assert.deepEqual(historicBatch.instanceMatrix.array,instanceArray);assert.equal(historicBatch.count,960);
 console.log('Actual original historical local matrices: loader pre-restore mismatches',mismatch,'numeric',numeric,'max',residual,'after exact',old.length);
 const rig=await build(),scene=rig.history;rig.pose(run(ev('shift',2000)),map);scene.updateMatrixWorld(true);assert.ok(scene.children.every((o,i)=>o.matrixAutoUpdate===false&&o.matrix.elements.every((x,j)=>Object.is(x,nodes[i].matrix[j]))));
});
test('actual exact whole-source nearest front rays at every original shank site; assembly same source IDs, rear/static/history refusal',async()=>{
 const r=await build(),ray=new T.Raycaster();r.pose(initial(),map);
 for(let i=0;i<960;i++){const p=map[i];ray.set(new T.Vector3(p.xUm*1e-6,p.yUm*1e-6,.001),new T.Vector3(0,0,-1));const h=r.nearest(ray);assert.equal(h?.siteId,i,'source site '+i);assert.equal(h.sourceUUID,r.variants.shank.sites[i].uuid);assert.equal(h.sourceAsset,'shank');assert.ok(Number.isInteger(h.faceIndex))}
 const p=map[7];ray.set(new T.Vector3(p.xUm*1e-6,p.yUm*1e-6,-.001),new T.Vector3(0,0,1));assert.equal(r.nearest(ray).siteId,null);
 r.selectAsset('assembly');for(let i=0;i<960;i++){const q=map[i];ray.set(new T.Vector3(q.xUm*1e-6,q.yUm*1e-6,.001),new T.Vector3(0,0,-1));const h=r.nearest(ray);assert.equal(h?.siteId,i);assert.equal(h.sourceUUID,r.variants.assembly.sites[i].uuid)}
 ray.set(new T.Vector3(0,.015,.1),new T.Vector3(0,0,-1));const a=r.nearest(ray);assert.ok(a);assert.equal(a.siteId,null);
 r.selectAsset('history');assert.equal(r.ring.visible,false);assert.equal(r.variants.shank.source.visible,false);assert.equal(r.variants.assembly.source.visible,false);ray.set(new T.Vector3(.07475,.979,.5),new T.Vector3(0,0,-1));const h=r.nearest(ray);if(h)assert.equal(h.siteId,null);
});
test('exact source display shift, no history transform or source root rescale; matched fixed metric fields whole and macro',async()=>{
 const r=await build();const base=r.history.matrixWorld.toArray(),before=r.variants.shank.root.matrixWorld.toArray();r.pose(run(ev('shift',2000)),map);assert.equal(r.anchor.position.y,.002);assert.equal(r.variants.shank.root.matrixWorld.elements[13],before[13]+.002);assert.deepEqual(r.history.matrixWorld.toArray(),base);
 const p=map[7],ray=new T.Raycaster(new T.Vector3(p.xUm*1e-6,p.yUm*1e-6+.002,.001),new T.Vector3(0,0,-1));assert.equal(r.nearest(ray).siteId,7);
 for(const asset of ['shank','assembly','history']){
  r.selectAsset(asset);const f=fixedView(asset,'whole',p,2000);const obj=asset==='history'?r.history:r.variants[asset].source;const bounds=new T.Box3().setFromObject(obj);
  for(const aspect of [.8,.9,1,1.28,1.6]){const c=new T.OrthographicCamera(-f.height*aspect/2,f.height*aspect/2,f.height/2,-f.height/2,f.near,f.far);c.position.fromArray(f.eye);c.lookAt(new T.Vector3(...f.target));c.updateMatrixWorld(true);c.updateProjectionMatrix();for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){const q=new T.Vector3(x,y,z).project(c);assert.ok(Math.abs(q.x)<1&&Math.abs(q.y)<1&&Math.abs(q.z)<1,JSON.stringify({asset,aspect,q:q.toArray()}))}}
 }
 assert.equal(fixedView('shank','site',p,0).height,.00014);assert.equal(fixedView('assembly','site',p,2000).height,.00014);
});
test('fixed synthetic SVG chart model uses exact original samples and signed labels at ordinary narrow sizes',()=>{
 for(const width of [230,260,300,700]){const r=projectResult(solver,map,run(ev('run')),archive),p=plotSpec(r,width);assert.equal(p.points.length,1001);assert.deepEqual(p.points.map(x=>x.voltageV),r.trace.voltageV);assert.deepEqual(p.xTicks,[0,.5,1]);assert.ok(p.points.every(v=>Number.isFinite(v.x)&&Number.isFinite(v.y)&&v.x>=p.left&&v.x<=p.right&&v.y>=p.top&&v.y<=p.bottom));assert.equal(p.points[0].x,p.left);assert.equal(p.points.at(-1).x,p.right)}
});
