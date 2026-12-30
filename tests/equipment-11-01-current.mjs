import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync}from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync}from 'node:zlib';
import * as T from 'three';
import {OrbitControls}from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader}from 'three/addons/loaders/GLTFLoader.js';
import * as solver from '../public/equipment/11-01/solver.mjs';
import {SOURCES,HISTORY_DECODED,KEY,FIXTURE,LIMIT,MAX_BYTES,createCodec,createCustody,decodeUnits,encodeUnits}from '../public/equipment/11-01/passive-session.mjs';
import {ASSETS,VIEWS,HISTORY_OFFSET,buildRig,fixedView,drawDetachedIllustration}from '../src/lib/equipment/11-01/passive-rig.mjs';
const bytes=k=>readFileSync(new URL('../public'+SOURCES[k].path,import.meta.url)),json=k=>JSON.parse(bytes(k)),codec=createCodec(solver,json('archive'),json('example')),sha=b=>createHash('sha256').update(b).digest('hex'),arr=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const A=codec.appendRaw(null,{action:'next',value:null}),B=codec.appendRaw(A,{action:'next',value:null});
const makeRecorder=()=>{const rows=[],ctx=new Proxy({}, {get:(t,k)=>t[k]??((...args)=>rows.push([k,...args])),set:(t,k,v)=>(t[k]=v,rows.push(['set',k,v]),true)});return {rows,ctx,canvas:{getContext:()=>ctx}}};
async function originalRig(){const l=new GLTFLoader(),d=bytes('model'),h=gunzipSync(bytes('history')),direct=await l.parseAsync(arr(d),''),history=await l.parseAsync(arr(h),''),r=makeRecorder(),rig=buildRig(direct,history,arr(d),arr(h),json('interaction'),()=>r.canvas);return {rig,direct,history,r,d,h}}
test('all nine immutable station source pins including old direct, separate installed, original verification, exact fixture and original solver',()=>{
 for(const [k,v]of Object.entries(SOURCES)){const b=bytes(k);assert.equal(b.length,v.bytes);assert.equal(sha(b),v.sha256)}
 const h=gunzipSync(bytes('history'));assert.equal(h.length,HISTORY_DECODED.bytes);assert.equal(sha(h),HISTORY_DECODED.sha256);assert.deepEqual(json('assetMetrics'),{bytes:199756,nodes:15,primitives:11,triangles:3602});assert.equal(json('verification').rows.length,16);assert.ok(json('verification').rows.every(x=>x.pass===true));
});
test('exact immutable original fixed data and all three source-derived reports, never a signal',()=>{
 assert.deepEqual(codec.initial(),{sequence:0,sealed:false,index:0});
 let r=null;for(let i=0;i<3;i++){const p=codec.parseRaw(r),q=codec.report(p.state);assert.deepEqual(q,json('example')[i]);assert.equal(q.kind,'synthetic-abstract-display');assert.equal(q.shareUnit,'dimensionless');assert.equal(q.total,[8,16,0][i]);assert.deepEqual(q.marks.map(m=>m.share),i===2?[null,null,null]:[.125,.375,.5]);assert.equal(Object.hasOwn(q,'power'),false);r=codec.appendRaw(r,{action:'next',value:null})}
});
test('original solver capability restricted to exact fixed archive and all expected example reports',()=>{
 let a=json('archive');a.cards[0].counts=[1,2,4];a.cards[1].counts=[2,4,8];assert.doesNotThrow(()=>solver.validate(a));assert.throws(()=>createCodec(solver,a,json('example')),/exact original fixed archive/i);
 let e=json('example');e[2].marks[0].share=0;assert.throws(()=>createCodec(solver,json('archive'),e),/example reports/);
 a=json('archive');e=json('example');const c=createCodec(solver,a,e);a.cards[0].counts[0]=8;e[0].marks[0].count=7;assert.deepEqual(c.report(c.initial()),json('example')[0]);
});
test('all canonical transitions and exact event/revision; no arbitrary samples or algorithm inputs',()=>{
 let raw=null;for(const e of [{action:'next',value:null},{action:'select',value:2},{action:'reset',value:null},{action:'seal',value:null}])raw=codec.appendRaw(raw,e);
 let p=codec.parseRaw(raw);assert.deepEqual(p.state,{sequence:4,sealed:true,index:0});assert.equal(p.raw,raw);assert.deepEqual(p.record.events,[{action:'next',value:null},{action:'select',value:2},{action:'reset',value:null},{action:'seal',value:null}]);assert.throws(()=>codec.appendRaw(raw,{action:'next',value:null}),/sealed/);assert.throws(()=>{p.state.index=2},TypeError);
 for(const e of [{action:'select',value:3},{action:'select',value:-1},{action:'select',value:true},{action:'select',value:'1'},{action:'select',value:1.5},{action:'current',value:1},{action:'next',value:0},{action:'reset',value:0},{action:'seal',value:false},{action:'next',value:null,port:'fake'}])assert.throws(()=>codec.appendRaw(null,e));
});
test('source-pinned exact canonical record rejects forged sources, checkpoint/order, noncanonical strings and oversize',()=>{
 for(const mutate of [r=>r.fixture='different',r=>r.deviceState='active',r=>r.sources.solver='0'.repeat(64),r=>r.checkpoint.index=2,r=>r.checkpoint.sequence=0,r=>r.events[0].value=true,r=>r.events[0].extra=1,r=>r.extra=true]){const r=JSON.parse(A);mutate(r);assert.throws(()=>codec.parseRaw(JSON.stringify(r)))}
 assert.throws(()=>codec.parseRaw(A+'\n'));assert.throws(()=>codec.parseRaw('x'.repeat(MAX_BYTES/2+1)));
});
test('bounded journal last reserved terminal entry exact, no stranded virtual action or device output',()=>{
 let raw=null;for(let i=0;i<LIMIT-1;i++)raw=codec.appendRaw(raw,{action:'next',value:null});assert.equal(codec.parseRaw(raw).state.sequence,LIMIT-1);assert.throws(()=>codec.appendRaw(raw,{action:'next',value:null}),/reserved/);let sealed=codec.appendRaw(raw,{action:'seal',value:null});assert.equal(codec.parseRaw(sealed).state.sequence,LIMIT);assert.equal(codec.parseRaw(sealed).state.sealed,true);assert.throws(()=>codec.appendRaw(sealed,{action:'reset',value:null}));
});
function custody(raw=A,held=true){let current=raw,deny=false,quota=false,writes=0,attempts=0,withdraw=0;const storage={getItem(k){assert.equal(k,KEY);if(deny)throw Error('denied');return current},setItem(k,v){assert.equal(k,KEY);attempts++;if(quota)throw Error('quota');writes++;current=v}};const a=createCustody({storage,holds:()=>held,onWithdraw(){withdraw++;held=false}});return {a,begin(){const n=a.begin();if(n.known)a.bind(codec,n);return a.current()},setRaw(v){current=v},deny:()=>deny=true,quota:()=>quota=true,release:()=>held=false,get raw(){return current},get writes(){return writes},get attempts(){return attempts},get withdraws(){return withdraw}}}
test('exact current raw check, no previous owner stale projection/adoption/export after peer drift without notification',()=>{
 const h=custody(),t=h.begin();assert.equal(t.raw,A);h.setRaw(B);assert.equal(h.a.same(t),false);const a=h.a.current();assert.equal(a.known,false);assert.equal(a.raw,null);assert.equal(a.state,null);assert.equal(a.authority,false);assert.equal(h.raw,B);assert.equal(h.writes,0);assert.equal(h.withdraws,1);assert.equal(h.a.apply({action:'next',value:null},t).ok,false);
});
test('trusted captured B→A event and clear retire even if actual store has already restored, foreign or synthetic inert',()=>{
 for(const ev of [{key:KEY,newValue:B},{key:null,newValue:null},{key:KEY,newValue:null}]){const h=custody(),t=h.begin();h.a.relevant({trusted:true,area:'local',...ev});assert.equal(h.a.current().known,false);assert.equal(h.raw,A);assert.equal(h.writes,0);assert.equal(h.withdraws,1)}
 const h=custody();h.begin();for(const ev of [{trusted:false,area:'local',key:null,newValue:null},{trusted:true,area:'session',key:KEY,newValue:B},{trusted:true,area:'foreign',key:KEY,newValue:B},{trusted:true,area:'local',key:'other',newValue:B}])h.a.relevant(ev);assert.equal(h.a.current().raw,A);assert.equal(h.withdraws,0);
});
test('initial denied read and active denied getter sticky unknown, no stale report or write',()=>{
 let h=custody();h.deny();assert.equal(h.begin().known,false);assert.equal(h.writes,0);h=custody();const t=h.begin();h.deny();assert.equal(h.a.replace(B,t).ok,false);assert.equal(h.a.current().state,null);assert.equal(h.raw,A);assert.equal(h.writes,0);assert.equal(h.withdraws,1);
});
test('read-only initial peer can inspect matching raw, no writes/consent, existing owner stale consent and quota retain exact bytes',()=>{
 let h=custody(A,false),t=h.begin();assert.equal(t.valid,true);assert.equal(t.authority,false);assert.equal(h.a.apply({action:'next',value:null},t).ok,false);assert.equal(h.a.replace(B,t).ok,false);assert.equal(h.writes,0);
 h=custody();t=h.begin();h.release();assert.equal(h.a.replace(B,t).ok,false);assert.equal(h.raw,A);assert.equal(h.writes,0);
 h=custody();t=h.begin();h.quota();assert.equal(h.a.apply({action:'next',value:null},t).ok,false);assert.equal(h.raw,A);assert.equal(h.writes,0);assert.equal(h.attempts,1);assert.equal(h.a.current().valid,true);
});
test('exact one write and one source-only record; import CAS and explicit current corrupt forensic repair',()=>{
 let h=custody(null),t=h.begin();let q=h.a.apply({action:'next',value:null},t);assert.equal(q.ok,true);assert.equal(h.raw,A);assert.equal(h.writes,1);assert.equal(h.a.replace(B,t).ok,false);assert.equal(h.raw,A);assert.equal(h.writes,1);
 let invalid='x\0\ud800\r\n';h=custody(invalid);t=h.begin();assert.equal(t.valid,false);assert.equal(h.a.replace(codec.blankRaw(),t,{repair:true,forensic:'x'}).ok,false);assert.equal(h.raw,invalid);assert.equal(h.writes,0);assert.equal(h.a.replace(codec.blankRaw(),t,{repair:true,forensic:invalid}).ok,true);assert.equal(h.raw,codec.blankRaw());assert.equal(h.writes,1);
});
test('BOM-free exact UTF16 units preserve NUL/lone-surrogate/CRLF, strict invalid byte cases',()=>{
 const raw='x\0\ud800\r\n',encoded=encodeUnits(raw);assert.deepEqual([...encoded],[120,0,0,0,0,216,13,0,10,0]);assert.equal(decodeUnits(encoded),raw);assert.equal(decodeUnits(encodeUnits(A)),A);
 for(const b of [new Uint8Array(),new Uint8Array([1]),new Uint8Array([255,254,65,0]),new Uint8Array([254,255,0,65]),new Uint8Array(MAX_BYTES+2)])assert.throws(()=>decodeUnits(b));
});
test('exact old direct source and historical separate nominal bounds, source panel original hit and no physical control',async()=>{
 const {rig,direct,history}=await originalRig();assert.deepEqual(HISTORY_OFFSET,[.06199999898672104,-.928,.615]);assert.deepEqual(rig.sourceBounds.cabinet.size,[.17499999701976776,.05000000107975211,.10500000417232513]);assert.deepEqual(rig.sourceBounds.history.size,[.17499999701976776,.05000000074505806,.10507500171661377]);assert.equal(rig.sourceBounds.history.min[1],0);
 let ray=new T.Raycaster(new T.Vector3(-.154,.09,.5),new T.Vector3(0,0,-1));let h=rig.nearest(ray);assert.equal(h.originalName,'detached_count_card_panel');assert.equal(h.action,'next');assert.equal(h.index,1);rig.setArtwork(false);assert.equal(rig.nearest(ray).sourceUUID,h.sourceUUID);rig.setArtwork(true);assert.equal(rig.nearest(ray).sourceUUID,h.sourceUUID);
 ray=new T.Raycaster(new T.Vector3(.107,.5,.004),new T.Vector3(0,-1,0));h=rig.nearest(ray);assert.ok(h.originalName.includes('knob')||h.originalName.includes('relief'));assert.equal(h.action,null);rig.selectAsset('history');assert.equal(rig.artwork.visible,false);assert.equal(rig.nearest(ray).action,null);assert.equal(direct.scene.visible,false);assert.equal(history.scene.visible,true);
});
test('authored card texture draws exact static symbol marks and no source material/transform mutation',async()=>{
 const {rig,direct,history,r}=await originalRig(),before=[];for(const g of [direct.scene,history.scene])g.traverse(o=>{if(o.isMesh)before.push([o,o.material,o.matrix.toArray(),o.geometry])});
 for(let i=0;i<3;i++){r.rows.length=0;let state=codec.parseRaw(codec.appendRaw(null,{action:'select',value:i})).state,report=codec.report(state);rig.pose(report);const fills=r.rows.filter(x=>x[0]==='fill').length;assert.equal(fills,report.total);assert.equal(r.rows.filter(x=>x[0]==='arc').length,report.marks[0].count);assert.equal(r.rows.filter(x=>x[0]==='rect').length,report.marks[1].count);assert.equal(r.rows.filter(x=>x[0]==='closePath').length,report.marks[2].count);assert.ok(r.rows.find(x=>x[0]==='fillText'&&x[1]==='TOTAL  '+report.total));}
 for(const [o,m,matrix,g]of before){assert.equal(o.material,m);assert.equal(o.geometry,g);assert.deepEqual(o.matrix.toArray(),matrix)}assert.ok(rig.artwork.position.z>rig.sourceBounds.panel.max[2]);assert.equal(rig.artwork.parent,rig.root);assert.deepEqual(rig.artwork.geometry.parameters,{width:.124,height:.072,widthSegments:1,heightSegments:1});
 const wrong=structuredClone(codec.report(codec.initial()));wrong.marks[0].count=2;assert.throws(()=>drawDetachedIllustration(r.ctx,wrong));
});
test('fixed common metric cameras inspect whole direct and matched cabinet original geometry, card macro original panel only',async()=>{
 const {rig,direct,history}=await originalRig();const meshes=o=>{const a=[];o.traverse(x=>{if(x.isMesh)a.push(x)});return a};
 const point=new T.Vector3(),cameraFor=(asset,view,w,h)=>{const v=fixedView(asset,view),f=v.width,c=new T.OrthographicCamera(-f/2,f/2,f*h/w/2,-f*h/w/2,v.near,v.far),orbit=new OrbitControls(c,null);c.position.fromArray(v.eye);orbit.target.fromArray(v.target);c.zoom=1;orbit.update();c.updateProjectionMatrix();c.updateMatrixWorld(true);return c};
 const verify=(o,cam)=>{let count=0;for(const m of meshes(o)){const a=m.geometry.attributes.position;for(let i=0;i<a.count;i++){const p=point.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld).project(cam);assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<=1,JSON.stringify({name:m.name,p:p.toArray()}));count++}}return count};
 for(const [w,h]of [[1100,600],[360,400]]) {
  for(const v of VIEWS){if(v==='card'){rig.selectAsset('direct');assert.ok(verify(direct.scene.getObjectByName('detached_count_card_panel'),cameraFor('direct',v,w,h)));continue}
   for(const asset of ASSETS){rig.selectAsset(asset);const z=cameraFor(asset,v,w,h),source=asset==='history'?rig.historicalAnchor:v==='whole'?direct.scene:direct.scene.getObjectByName('doric_ledd1_dormant_housing');assert.ok(verify(source,z));if(v==='whole')assert.equal(z.right-z.left,.50)}
   assert.deepEqual(fixedView('direct',v),fixedView('history',v));
  }
 }
 assert.throws(()=>fixedView('history','card'));
});
