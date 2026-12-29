import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import * as T from '../public/vendor/three/three.module.js';
import * as solver from '../public/equipment/10-09/solver.mjs';
import {ORIGINAL,KEY,LIMIT,PORTS,STORED,CHANNELS,SAMPLE,verifyBytes,fetchExact} from '../public/equipment-prototypes/10-09/current/identity.mjs';
import {createModel,terminal} from '../public/equipment-prototypes/10-09/current/state.mjs';
import {createController,localStorageEvent,forensicUTF16LE} from '../public/equipment-prototypes/10-09/current/controller.mjs';
import {decodeOriginal,createRig,command,CONTROLS} from '../public/equipment-prototypes/10-09/current/rig.mjs';
import {layoutLabels,projectFeatureGroup,overlap} from '../public/equipment-prototypes/10-09/current/labels.mjs';
import {drawChart,graphPlan} from '../public/equipment-prototypes/10-09/current/chart.mjs';
const root=new URL('../public/',import.meta.url),read=spec=>readFileSync(new URL(spec.path.slice(1),root)),json=spec=>JSON.parse(read(spec)),reference=json(ORIGINAL.reference),example=json(ORIGINAL.example),manifest=json(ORIGINAL.manifest),verification=json(ORIGINAL.verification),model=createModel(solver,reference,example,verification);
const buffer=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),sha=b=>createHash('sha256').update(b).digest('hex'),raw=e=>model.serialize(e),snapshot=e=>model.replay(e).snapshot;
const select=channelId=>({type:'select',channelId}),align={type:'align'},lost={type:'lost'},recover={type:'recover'},replay={type:'read'};
const close=(a,b,t=1e-7)=>assert.ok(Math.abs(a-b)<t,a+' vs '+b);
const common={overall:[[.52,.37,.86],[0,.026,.06],.72],front:[[0,.026,1.06],[0,.026,.06],.72],rear:[[0,.026,-.94],[0,.026,.06],.72],left:[[-1,.026,.06],[0,.026,.06],.72],right:[[1,.026,.06],[0,.026,.06],.72]};
const fakeCanvas=()=>({width:0,height:0,getContext:()=>({fillRect(){},fillText(){}})});
async function rigFor(){return createRig(T,await decodeOriginal(T,buffer(read(ORIGINAL.geometry))),manifest,{canvasFactory:fakeCanvas})}
function cameraFor(p,t,w,h,width){const c=new T.OrthographicCamera(-width/2,width/2,width*h/w/2,-width*h/w/2,.00015,20);c.position.fromArray(p);c.lookAt(new T.Vector3().fromArray(t));c.updateMatrixWorld(true);return c}
function visibleHits(r,c,w=1560,h=1010){const out={};for(const [kind,ps] of Object.entries(r.anchorCandidates()))for(const p of ps){const v=p.clone().project(c);if(Math.abs(v.x)>1||Math.abs(v.y)>1||Math.abs(v.z)>1)continue;const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(v.x,v.y),c);const hit=r.hit(ray);if(hit?.kind===kind){out[kind]={kind,x:(v.x+1)*w/2,y:(1-v.y)*h/2,hit};break}}return out}
test('six exact source pins and all same-length tamper negatives',async()=>{
 for(const spec of Object.values(ORIGINAL)){const b=read(spec);assert.equal(b.length,spec.bytes);assert.equal(sha(b),spec.sha256);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),spec.git);await verifyBytes(buffer(b),spec);const a=Buffer.from(b);a[3]^=1;await assert.rejects(()=>verifyBytes(buffer(a),spec),/digest mismatch/)}
 await assert.rejects(()=>fetchExact(ORIGINAL.reference,async()=>({ok:false,status:404})),/404/);assert.equal((await fetchExact(ORIGINAL.reference,async()=>({ok:true,arrayBuffer:async()=>buffer(read(ORIGINAL.reference))}))).byteLength,1040)
});
test('exact original four signed fixed traces and native marker/reference/peak values, no measured claims',()=>{
 const cases=[['A-01',40,0,.012],['A-02',42,1,-.010],['B-01',46,3,.016],['C-01',38,-1,.008]];
 for(const [id,k,rel,v] of cases){const s=snapshot([select(id)]),d=model.diagnostic(s.receipt),w=d.waveform;assert.deepEqual(w,solver.replay(id));assert.equal(w.playback.markerIndex,k);assert.equal(w.playback.relativeToAms,rel);assert.equal(w.playback.peakAbsV,Math.abs(v));assert.equal(w.channels[0].samples[k],v);assert.equal(w.channels[0].samples[k+6],v*.5);assert.equal(w.channels[0].samples[k+10],0);assert.equal(w.channels[0].samples.length,121);assert.equal(d.physicalStimulation,false);assert.equal(d.hardwareConnected,false);assert.equal(d.measuredBiology,false);assert.equal(d.resampled,false);assert.equal(s.receipt.headstageId,PORTS[id[0]].headstageId);assert.equal(model.reportCSV(s.receipt),solver.csv(w));if(id==='A-01')assert.deepEqual(w,example)}
});
test('all 81 catalogued choices, no fabricated D or A32 stream, original family boundaries',()=>{
 assert.equal(CHANNELS.length,81);assert.equal(STORED.length,4);
 for(const id of CHANNELS){const s=snapshot([select(id)]);if(STORED.includes(id))assert.ok(s.receipt);else{assert.equal(s.receipt,null);assert.equal(s.readCount,0);assert.equal(s.outcome,id==='D-01'?'empty-port':'no-stored-stream')}}
 for(const id of ['B-17','D-02','A-00','C-33','Z-01'])assert.throws(()=>model.apply(model.initial(),select(id)),/Unknown catalogued/)
});
test('successful repeated native read revision increments; missing source clears old trace, no generated zero samples',()=>{
 let s=snapshot([select('A-02'),align,replay]);assert.equal(s.readCount,2);assert.equal(s.receipt.readRevision,2);assert.equal(s.relative,true);const w=model.diagnostic(s.receipt).waveform;assert.equal(w.revision,2);assert.equal(w.parentRevision,1);assert.equal(w.playback.relativeToAms,1);
 s=model.apply(s,select('D-01'));assert.equal(s.receipt,null);assert.equal(s.readCount,2);assert.equal(s.outcome,'empty-port');s=model.apply(s,select('C-01'));assert.equal(s.receipt.readRevision,3);assert.equal(model.diagnostic(s.receipt).waveform.revision,3)
});
test('alignment toggles labels only with byte-identical original report/CSV and source identity',()=>{
 const a=snapshot([select('B-01')]),b=model.apply(a,align);assert.equal(a.receipt,b.receipt);assert.deepEqual(model.diagnostic(a.receipt),model.diagnostic(b.receipt));assert.equal(model.reportCSV(a.receipt),model.reportCSV(b.receipt));assert.equal(b.relative,true);assert.equal(b.readCount,1)
});
test('canonical portable input only, no numerical arrays or forged source receipt/admission',()=>{
 const e=[select('A-02'),align,select('B-01'),replay],r=raw(e),s=model.parse(r);assert.equal(model.serialize(s.events),r);assert.equal(JSON.stringify(s),r);assert.ok(!r.includes('"samples"'));assert.ok(!r.includes('"peakAbsV"'));assert.throws(()=>model.diagnostic({...s.snapshot.receipt}));
 const bad=JSON.parse(r);bad.snapshot.receipt.channelId='A-01';assert.throws(()=>model.parse(JSON.stringify(bad)),/Canonical/);assert.throws(()=>model.parse(' '+r),/Canonical/);
 for(const a of [{type:'read',samples:[]},{type:'stimulate'},{type:'select',channelId:'D-01',dose:1},{get type(){throw Error('getter executed')}}])assert.throws(()=>model.apply(model.initial(),a));assert.throws(()=>model.replay(new Array(1)))
});
test('two reserved event slots and exact loss/recovery at terminal cap',()=>{
 const e=Array.from({length:158},()=>align);const s=snapshot(e);assert.equal(s.revision,158);assert.throws(()=>model.apply(s,replay),/reserved/);const h=model.apply(s,lost);assert.equal(h.revision,159);assert.equal(h.hold,true);assert.throws(()=>model.apply(h,align),/Recover/);const r=model.apply(h,recover);assert.equal(r.revision,160);assert.ok(terminal(r));assert.throws(()=>model.apply(r,replay),/exhausted/)
});
test('original source geometry metric envelope, preserved normals, three fixed lead/headstage identities and empty D',async()=>{
 const r=await rigFor(),s=model.initial();r.project(s);const i=r.inspect(s);assert.deepEqual(i.topology,{nodes:14,meshes:14,draws:46,triangles:4748,materials:14,sourceNormals:true});assert.deepEqual(i.rootScale,[1,1,1]);assert.equal(i.sourceBodyCount,14);assert.equal(i.sourceUnmoved,true);i.sourceEnvelope.size.forEach((v,k)=>close(v,[.483,.04765,.34455][k]));assert.equal(i.sampleId,SAMPLE.sampleId);assert.equal(i.connections[3].headstageNode,null);assert.equal(i.connections[3].leadNode,null);assert.equal(i.connections[3].capacity,0);assert.ok(i.connections.every(q=>!q.physicalConnected));
 const original=r.nodes.head_A.children[0];assert.ok(original.geometry.attributes.normal);assert.equal(original.userData.original,true)
});
test('real source group identity unchanged across all selections including missing D; selection outlines not geometry or electrical state',async()=>{
 const r=await rigFor(),a=r.inspect(model.initial());for(const id of ['A-02','B-01','C-01','D-01','A-32']){const s=snapshot([select(id)]);r.project(s);const b=r.inspect(s);assert.equal(b.sourceUnmoved,true);assert.deepEqual(b.sourceTransforms,a.sourceTransforms);assert.deepEqual(b.connections.map(x=>[x.sourcePortUUID,x.sourceHeadUUID,x.sourceLeadUUID]),a.connections.map(x=>[x.sourcePortUUID,x.sourceHeadUUID,x.sourceLeadUUID]));assert.equal(b.connections.find(x=>x.selected).portId,'RHS-'+id[0]);assert.equal(b.stimulationDelivered,false)}
});
test('all ten genuine source nearest rays; no through-click from rear and no fabricated face controls',async()=>{
 const r=await rigFor();r.project(model.initial());const c=cameraFor(...common.overall.slice(0,2),1560,1010,.72),hits=visibleHits(r,c);assert.deepEqual(Object.keys(hits).sort(),[...CONTROLS].sort());
 for(const [k,v] of Object.entries(hits)){assert.ok(v.hit.name.startsWith(k+'__source_'));assert.deepEqual(command(k),select(k.slice(-1)+'-01'))}
 const rear=cameraFor(...common.rear.slice(0,2),1560,1010,.72),hidden=visibleHits(r,rear);assert.equal(hidden.port_A,undefined);assert.equal(command('face'),null);assert.equal(command('Authored_port_A_legend'),null)
});
test('common five fixed metric views frame original source vertices and source macro retains feature bounds',async()=>{
 const r=await rigFor();r.project(model.initial());for(const [p,t] of Object.values(common)){const c=cameraFor(p,t,1560,1010,.72);r.root.traverse(o=>{if(!o.isMesh||!o.userData.original)return;const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){const v=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c);assert.ok(Math.abs(v.x)<=1&&Math.abs(v.y)<=1)}})}
 for(const k of 'ABC'){const node=r.nodes['head_'+k],t=node.position.toArray(),p=node.position.clone().add(new T.Vector3(.032,.072,.080)).toArray(),c=cameraFor(p,t,1560,1010,.052),features=projectFeatureGroup(T,node,c,1560,1010);assert.equal(features.features.length,4);assert.ok(features.bounds.left>0&&features.bounds.right<1560&&features.bounds.top>0&&features.bounds.bottom<1010)}
});
test('label layout disjoint, margin protected from actual source projection and pointer presentation only',async()=>{
 const r=await rigFor();r.project(model.initial());const c=cameraFor(...common.overall.slice(0,2),350,350,.72),items=Object.values(visibleHits(r,c,350,350)).map(v=>({...v,width:70,height:18}));const out=layoutLabels({width:350,height:350,items,rail:true,avoid:[{left:0,top:323,right:135,bottom:350}]});
 assert.equal(out.omitted.length,0);for(const [i,a] of out.placed.entries()){assert.ok(a.left>=0&&a.right<=350&&a.top>=0&&a.bottom<=350);assert.ok(out.placed.slice(0,i).every(b=>!overlap(a,b,3)));assert.equal(a.leader.x1,items.find(x=>x.kind===a.kind).x)}
 const node=r.nodes.head_A,p=node.position.clone().add(new T.Vector3(.032,.072,.08)).toArray(),t=node.position.toArray(),m=cameraFor(p,t,350,350,.052),g=projectFeatureGroup(T,node,m,350,350),h=visibleHits(r,m,350,350).head_A;
 const a=layoutLabels({width:350,height:350,items:[{...h,width:80,height:18}],micro:true,featureBounds:g.bounds});assert.equal(a.placed.length,1);assert.equal(a.placed[0].leader,null);assert.ok(!overlap(a.placed[0],g.bounds,3))
});
test('native vs aligned chart positions exactly equal; original stored steps, source signed amplitude and marker, no resample',()=>{
 const a=graphPlan(349,318,false),b=graphPlan(349,318,true);for(let i=0;i<121;i++){assert.equal(a.x(i),b.x(i));assert.equal(a.tick(i)-b.tick(i),20)}for(const v of [-.02,-.01,0,.01,.02])assert.equal(a.y(v),b.y(v));
 const calls=[],ctx=new Proxy({}, {set(o,k,v){o[k]=v;calls.push([k,v]);return true},get(o,k){if(k in o)return o[k];return (...v)=>calls.push([k,...v])}});
 const w=model.diagnostic(snapshot([select('A-02')]).receipt).waveform,base=model.baseline(),style={bg:'#e5dcc8',ink:'#24221e',grid:'#afa38b',gold:'#826332',teal:'#31717a',muted:'#665c4e'};
 drawChart(ctx,{width:698,height:636},349,318,style,true,w,base);assert.deepEqual(calls.find(x=>x[0]==='setTransform'),['setTransform',2,0,0,2,0,0]);assert.ok(calls.some(x=>x[0]==='fillText'&&x[1]==='Time relative to A-01 (ms)'));assert.ok(calls.some(x=>x[0]==='arc'&&x[1]===b.x(42)&&x[2]===b.y(-.010)));assert.ok(calls.some(x=>x[0]==='lineTo'&&x[1]===b.x(42)&&x[2]===b.y(0)));assert.ok(calls.some(x=>x[0]==='lineTo'&&x[1]===b.x(42)&&x[2]===b.y(-.010)));assert.equal(calls.filter(x=>x[0]==='save').length,calls.filter(x=>x[0]==='restore').length)
});
class Memory{
 constructor(raw=null){this.raw=raw;this.writes=0;this.reads=0;this.denyRead=false;this.denyWrite=false;this.afterWrite=null}
 getItem(k){assert.equal(k,KEY);this.reads++;if(this.denyRead)throw Error('read denied');return this.raw}
 setItem(k,v){assert.equal(k,KEY);if(this.denyWrite)throw Error('quota');this.writes++;this.raw=v;this.afterWrite?.()}
}
class Locks{held=false;async request(key,opts,fn){assert.equal(key,KEY);assert.equal(opts.ifAvailable,true);if(this.held)return fn(null);this.held=true;try{await fn({name:key})}finally{this.held=false}}}
const tick=()=>new Promise(r=>setImmediate(r));
async function controller(store=new Memory(),locks=new Locks(),probe=()=>true){const c=createController({model,storage:store,locks,probe});await c.rendered();return c}
test('first lease, peer read-only actual exact bytes, successor, no phantom writer',async()=>{
 const st=new Memory(),locks=new Locks(),a=await controller(st,locks),b=await controller(st,locks);assert.equal(a.view().writer,true);assert.equal(b.view().writer,false);assert.ok(a.dispatch(select('A-02')).ok);const old=st.raw;assert.equal(b.dispatch(select('D-01')).ok,false);b.observeStorage({key:KEY,newValue:old});assert.equal(b.export(),old);assert.ok(b.verifyCurrentForProjection());a.close();await tick();assert.ok(await b.retry());assert.equal(b.export(),old);assert.ok(b.dispatch(select('D-01')).ok);assert.equal(b.view().session.snapshot.receipt,null);b.close()
});
test('no locks and initial denial fail closed without fabricated current source',async()=>{
 const st=new Memory(),a=await controller(st,null);assert.equal(a.view().writer,false);assert.equal(a.dispatch(replay).ok,false);assert.equal(st.writes,0);a.close();st.denyRead=true;const b=await controller(st);assert.equal(b.view().session.unknown,true);assert.equal(b.view().session.snapshot,null);assert.equal(b.verifyCurrentForExport(),false);assert.equal(b.verifyCurrentForProjection(),false)
});
test('real pre-event graphics loss blocks new replay, retains last receipt, explicit recovery and lease',async()=>{
 const st=new Memory(),locks=new Locks();let ok=true;const a=await controller(st,locks,()=>ok);assert.ok(a.dispatch(select('B-01')).ok);const prior=JSON.parse(st.raw).snapshot.receipt;ok=false;assert.equal(a.dispatch(select('C-01')).ok,false);assert.deepEqual(JSON.parse(st.raw).events,[select('B-01'),lost]);assert.deepEqual(JSON.parse(st.raw).snapshot.receipt,prior);assert.equal(a.view().writer,false);await tick();ok=true;assert.equal(await a.rendered(),false);assert.ok(await a.retry());assert.equal(a.dispatch(replay).ok,false);assert.ok(a.dispatch(recover).ok);assert.ok(a.dispatch(select('C-01')).ok);a.close()
});
test('prior owner lost and changed exact raw before restore/retry or event becomes sticky unknown, no adoption',async()=>{
 for(const mode of ['rendered','observed','projection']){let good=true;const st=new Memory(raw([replay])),locks=new Locks(),a=await controller(st,locks,()=>good);good=false;a.loss();const external=raw([select('C-01')]),n=st.writes;st.raw=external;good=true;if(mode==='rendered')await a.rendered();else if(mode==='observed')a.observeStorage({key:KEY,newValue:external});else a.verifyCurrentForProjection();assert.equal(a.view().session.unknown,true);assert.equal(a.export(),null);assert.equal(a.view().writer,false);assert.equal(st.writes,n);assert.equal(await a.retry(),false)}
});
test('independent active getter/export drift and denial hide exact state, zero own writes',async()=>{
 for(const call of ['verifyCurrentForProjection','verifyCurrentForExport'])for(const mode of ['drift','denied']){const st=new Memory(raw([replay])),c=await controller(st),n=st.reads;if(mode==='drift')st.raw=raw([select('C-01')]);else st.denyRead=true;assert.equal(c[call](),false);assert.ok(st.reads>n);assert.equal(st.writes,0);assert.equal(c.view().session.unknown,true);assert.equal(c.view().writer,false);assert.equal(c.export(),null)}
});
test('terminal-only replacement, stale consent CAS, exact valid held restoration and explicit recovery',async()=>{
 const st=new Memory(raw([replay])),c=await controller(st),t=c.importToken();assert.ok(c.dispatch(align).ok);const current=st.raw;assert.equal(c.replace(raw([select('C-01')]),t,true).ok,false);assert.equal(st.raw,current);
 const held=raw([select('A-02'),lost]),u=c.importToken();assert.ok(c.replace(held,u,true).ok);assert.equal(st.raw,held);assert.throws(()=>c.importToken(),/terminal/);assert.ok(c.dispatch(recover).ok);c.close()
});
test('peer changed raw after consent and active denied read refuse replacement, no adoption/write',async()=>{
 for(const mode of ['drift','denied']){const st=new Memory(raw([])),c=await controller(st),t=c.importToken();if(mode==='drift')st.raw=raw([select('C-01')]);else st.denyRead=true;assert.equal(c.replace(raw([replay]),t,true).ok,false);assert.equal(c.view().session.unknown,true);assert.equal(c.view().writer,false);assert.equal(st.writes,0)}
});
test('known invalid exact UTF16LE forensic, explicit repair, oversize cannot repair',async()=>{
 const bad='x\x00\ud800\r\n',st=new Memory(bad),c=await controller(st);assert.ok(c.verifyCurrentForExport());assert.deepEqual([...forensicUTF16LE(c.export())],[120,0,0,0,0,216,13,0,10,0]);assert.throws(()=>c.importToken(),/Separate/);assert.ok(c.replace(raw([]),c.importToken({repairInvalid:true}),true).ok);assert.equal(st.raw,raw([]));c.close();
 const huge=new Memory('x'.repeat(LIMIT.rawChars+1)),d=await controller(huge);assert.ok(d.view().session.oversize);assert.throws(()=>d.importToken({repairInvalid:true}));assert.ok(d.verifyCurrentForExport());d.close()
});
test('quota exact confirmed raw remains only until later trusted clear; postwrite drift unknown',async()=>{
 const st=new Memory(raw([])),c=await controller(st);st.denyWrite=true;assert.equal(c.dispatch(replay).ok,false);assert.equal(c.export(),raw([]));assert.equal(c.view().writer,false);assert.equal(st.writes,0);st.raw=null;c.observeStorage({key:null,newValue:null});assert.equal(c.view().session.unknown,true);assert.equal(c.verifyCurrentForExport(),false);
 const other=new Memory(raw([])),a=await controller(other);other.afterWrite=()=>{other.raw=null};assert.equal(a.dispatch(replay).ok,false);assert.equal(a.view().session.unknown,true);assert.equal(a.export(),null)
});
test('trusted area discrimination and postfault clear; unrelated and synthetic events ignored',async()=>{
 const st=new Memory(raw([])),c=await controller(st),area={};assert.equal(localStorageEvent({isTrusted:true,storageArea:area},area),true);assert.equal(localStorageEvent({isTrusted:false,storageArea:area},area),false);assert.equal(localStorageEvent({isTrusted:true,storageArea:{}},area),false);c.observeStorage({key:'bts_theme',newValue:null});assert.equal(c.view().writer,true);st.raw=raw([replay]);c.observeStorage({key:KEY,newValue:st.raw});assert.equal(c.view().session.unknown,true);st.raw=null;c.observeStorage({key:null,newValue:null});assert.equal(c.export(),null)
});
const app=readFileSync(new URL('../public/equipment-prototypes/10-09/current/app.mjs',import.meta.url),'utf8');
function extract(a,b){const x=app.indexOf(a),y=app.indexOf(b,x+1);assert.ok(x>=0&&y>x);return app.slice(x,y)}
test('actual app relevant trusted storage listener denied getter revokes, known other area ignored',()=>{
 const src=extract('function handleStorage(e){',"window.addEventListener('storage'"),area={},events=[],ctx={KEY,ctrl:{storageUnavailable:r=>events.push(r),observeStorage:e=>events.push(e)},capturedStorageArea:area,window:{},localStorageEvent};Object.defineProperty(ctx.window,'localStorage',{get(){throw Error('denied')}});runInNewContext(src,ctx);ctx.handleStorage({isTrusted:true,key:null,storageArea:{}});assert.equal(events.length,0);ctx.handleStorage({isTrusted:false,key:null,storageArea:area});assert.equal(events.length,0);ctx.handleStorage({isTrusted:true,key:null,storageArea:area});assert.match(events[0],/getter denied/)
});
test('actual app pre-Three trusted context guard rejects synthetic, duplicate loss, invalid restore',()=>{
 let lostNow=false,stops=0,prevents=0;const ctx={renderer:{getContext:()=>({isContextLost:()=>lostNow})},observedGraphicsLoss:false,acceptedLossEvents:new WeakSet()};runInNewContext(extract('function guardGraphicsEvent(e){','function onGraphicsLost'),ctx);
 const e=(type,isTrusted)=>({type,isTrusted,stopImmediatePropagation(){stops++},preventDefault(){prevents++}});
 const fake=e('webglcontextlost',false);ctx.guardGraphicsEvent(fake);assert.equal(stops,1);assert.equal(ctx.acceptedLossEvents.has(fake),false);
 lostNow=true;const real=e('webglcontextlost',true);ctx.guardGraphicsEvent(real);assert.equal(prevents,1);assert.equal(ctx.acceptedLossEvents.has(real),true);ctx.guardGraphicsEvent(e('webglcontextlost',true));assert.equal(stops,2);ctx.guardGraphicsEvent(e('webglcontextrestored',true));assert.equal(stops,3);lostNow=false;const restored=e('webglcontextrestored',true);ctx.guardGraphicsEvent(restored);assert.equal(ctx.acceptedLossEvents.has(restored),true)
});
test('actual app visual replay stale RAF is inert and negative timestamp clamped',()=>{
 let called=[],pending=[],oldReceipt={},newReceipt={},s={receipt:oldReceipt,relative:false};const c={playback:null,playRAF:0,performance:{now:()=>100},drawGraph:(s,n)=>called.push([s.receipt,n]),known:()=>s,graphicsOK:()=>true,currentForDisplay:()=>true,plot:{hidden:false},requestAnimationFrame:fn=>{pending.push(fn);return pending.length},cancelAnimationFrame:()=>{}};
 runInNewContext(extract('function stopPlayback(){','function drawGraph('),c);c.schedulePlayback(s);let f=pending.shift();f(90);assert.equal(c.playback.shown,1);s={receipt:newReceipt,relative:false};c.schedulePlayback(s);const n=called.length;f(1200);assert.equal(called.length,n);assert.equal(c.playback.receipt,newReceipt)
});
test('portable fixture histories canonical exact in each runtime',()=>{
 const f=JSON.parse(readFileSync(new URL('./fixtures/equipment-10-09-portable.json',import.meta.url)));assert.equal(f.schema,'bts.10-09.exact-portable-fixtures.v1');assert.equal(f.records.length,10);
 for(const x of f.records){assert.equal(sha(x.raw),x.sha256);const r=model.parse(x.raw);assert.equal(JSON.stringify(r),x.raw);assert.equal(model.serialize(r.events),x.raw);if(r.snapshot.receipt)assert.deepEqual(model.diagnostic(r.snapshot.receipt).waveform,solver.replay(r.snapshot.receipt.channelId,r.snapshot.receipt.readRevision-1))}
});
test('actual close notification clears UI instead of returning early with cached projection',()=>{
 const elements=new Map(),$=k=>{if(!elements.has(k))elements.set(k,{checked:false,disabled:false,textContent:''});return elements.get(k)},text=(k,v)=>{$(k).textContent=v};let hidden=0;
 const c={$ ,text,channel:$('channel'),ctrl:{verifyCurrentForProjection(){throw Error('closed controller must not re-read projection')}},consentedGeneration:null,importConsent:null,forensicSaved:null,clearProjection(){hidden++},graphicsOK:()=>true,PORTS,model,known:()=>null};
 runInNewContext(extract('function sync(v){','function trusted('),c);c.sync({closed:true,healthy:false,writer:false,waiting:false,fault:null,blockedAfterLoss:false,generation:1,canReplace:false,session:{snapshot:model.initial(),rawKnown:true,unknown:false,invalid:false,raw:raw([])}});
 assert.equal(hidden,1);assert.equal($('read').disabled,true);assert.equal($('report-json').disabled,true)
});
test('lease callback notification drift cannot return true for an already revoked writer',async()=>{
 const st=new Memory(raw([])),locks=new Locks();let c;c=createController({model,storage:st,locks,probe:()=>true,notify:v=>{if(v.writer){st.raw=raw([select('B-01')]);c.verifyCurrentForProjection()}}});assert.equal(await c.rendered(),false);assert.equal(c.view().session.unknown,true);assert.equal(c.view().writer,false);assert.equal(st.writes,0)
});
test('closed writer discards cached raw and current source projection without storage write',async()=>{
 const st=new Memory(raw([replay])),c=await controller(st),prior=st.raw,n=st.writes;c.close();assert.equal(c.view().closed,true);assert.equal(c.view().session.unknown,true);assert.equal(c.view().session.snapshot,null);assert.equal(c.export(),null);assert.equal(c.verifyCurrentForExport(),false);assert.equal(st.raw,prior);assert.equal(st.writes,n)
});

// Execute the actual station boundary, actual app render/sync/clear code,
// real controller and pinned shared theme adapter in a deterministic mock
// renderer. This is not a browser/GPU proof; it localizes the sixth actual
// stale callback and guards direct native renderer invocation independently.
const sharedTheme=readFileSync(new URL('../public/scripts/viewer-theme.js',import.meta.url),'utf8');
function fakeDrawElement(){return {checked:false,disabled:false,hidden:false,textContent:'',value:'',selectedIndex:0,replaceChildren(){this.cleared=true}}}
async function drawBoundaryHarness({store=new Memory(raw([replay])),locks=new Locks(),attached=true}={}){
 const elements=new Map(),$=k=>{if(!elements.has(k))elements.set(k,fakeDrawElement());return elements.get(k)},text=(k,v)=>{$(k).textContent=v};
 const raf=[],listeners=new Map(),draws=[],labelDraws=[],reentrant=[],attrs=new Set();
 const canvas={...fakeDrawElement(),dataset:{},isConnected:true,setAttribute(k){attrs.add(k)},hasAttribute:k=>attrs.has(k)};
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.00015,20),source=new T.Group();scene.add(source);scene.background=new T.Color('#e8dfce');
 let lostNow=false,selected=null,reenter=false;
 const renderer={domElement:canvas,xr:{isPresenting:false},getRenderTarget:()=>null,getScissorTest:()=>false,getClearAlpha:()=>1,getContext:()=>({isContextLost:()=>lostNow}),dispose(){},
  render(s,c){draws.push({scene:s,camera:c,raw:store.raw,sourceVisible:source.visible,canvasHidden:canvas.hidden,selected});if(reenter){reenter=false;reentrant.push(renderer.render(s,c))}}
 };
 const window={addEventListener(type,fn){(listeners.get(type)??listeners.set(type,[]).get(type)).push(fn)},removeEventListener(type,fn){listeners.set(type,(listeners.get(type)??[]).filter(f=>f!==fn))},dispatchEvent(e){for(const fn of listeners.get(e.type)??[])fn(e)}};
 const ctx={renderer,scene,camera,canvas,sourceReady:false,ctrl:null,rig:{root:source,project(s){selected=s.selected}},plot:fakeDrawElement(),labels:fakeDrawElement(),labelLayout:null,channel:$('channel'),PORTS,STORED,LIMIT,model,$,text,
  tableRows(){},drawGraph(){},drawLabels(){labelDraws.push(selected)},pressed:null,press:null,lastRay:null,lastAction:null,playback:null,playRAF:0,consentedGeneration:null,importConsent:null,forensicSaved:null,
  window,document:{documentElement:{dataset:{theme:'light'}}},getComputedStyle:()=>({getPropertyValue:()=> '#e8dfce'}),MutationObserver:class{observe(){}},Event,
  requestAnimationFrame:fn=>{raf.push(fn);return raf.length},cancelAnimationFrame(){},devicePixelRatio:1
 };
 // Match publication ordering: shared theme attachment is captured first.
 if(attached){runInNewContext(sharedTheme,ctx);assert.equal(ctx.BTSViewer.attach(renderer),renderer)}
 runInNewContext(extract('const dpr=()=>','function setTheme')+extract('function installProjectionRenderBoundary','function schedulePlayback')+extract('function clearProjection(){','function dispatch(')+extract('function sync(v){','function trusted('),ctx);
 ctx.installProjectionRenderBoundary(renderer);
 assert.equal(ctx.render(),false);assert.equal(draws.length,0);assert.equal(labelDraws.length,0);
 ctx.ctrl=createController({model,storage:store,locks,probe:ctx.graphicsOK,notify:v=>ctx.sync(v)});
 ctx.sourceReady=true;ctx.sync(ctx.ctrl.view());await ctx.ctrl.rendered();
 const flush=()=>{let n=0;while(raf.length){assert.ok(n++<20,'unexpected recursive animation');raf.shift()()}};
 flush();
 return {ctx,renderer,scene,camera,source,canvas,store,locks,draws,labelDraws,reentrant,raf,attrs,flush,queueTheme(){window.dispatchEvent(new Event('bts:viewer-theme'));assert.equal(raf.length,1);return raf.shift()},setLost(v){lostNow=v},reenter(){reenter=true}}
}
test('exact station boundary wraps attached and raw renderer once, valid direct labels and healthy original theme callback',async()=>{
 assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(sharedTheme)+'\0').update(sharedTheme).digest('hex'),'672f4c6c1284474c5ccd99e40e187baecc88e3af');
 assert.match(app,/renderer=new T\.WebGLRenderer\([^;]+\);installProjectionRenderBoundary\(renderer\);renderer\.setPixelRatio/);
 for(const attached of [true,false]){
  const h=await drawBoundaryHarness({attached}),{ctx,renderer,scene,camera,draws,labelDraws,store}=h;
  assert.equal(ctx.renderer,renderer);if(attached)assert.ok(h.attrs.has('data-bts-3d'));
  const d=draws.length,l=labelDraws.length,n=store.writes,rawBefore=store.raw;h.reenter();
  assert.equal(ctx.render(),true);assert.equal(draws.length,d+1);assert.equal(labelDraws.length,l+1);assert.deepEqual(h.reentrant,[false]);assert.equal(draws.at(-1).scene,scene);assert.equal(draws.at(-1).camera,camera);assert.equal(draws.at(-1).raw,rawBefore);
  assert.equal(renderer.render(new T.Scene(),camera),false);assert.equal(renderer.render(scene,new T.OrthographicCamera()),false);assert.equal(draws.length,d+1);
  if(attached){const oldDraw=draws.length,oldLabel=labelDraws.length,callback=h.queueTheme();callback();assert.equal(draws.length,oldDraw+1);assert.equal(labelDraws.length,oldLabel);assert.equal(draws.at(-1).raw,rawBefore);assert.equal(draws.at(-1).selected,'A-01')}
  assert.equal(store.writes,n);assert.equal(ctx.ctrl.view().writer,true);ctx.ctrl.close();await tick()
 }
});
test('actual shared queued dynamic renderer boundary refuses stale external B before underlying draw or own getter',async()=>{
 const h=await drawBoundaryHarness(),{ctx,draws,labelDraws,store,locks,canvas,source}=h;const d=draws.length,l=labelDraws.length,n=store.writes;assert.equal(ctx.ctrl.view().writer,true);
 const callback=h.queueTheme(),external=raw([select('B-01')]);store.raw=external;callback();
 // No projection/getter invoked before callback; actual controller notify
 // executes actual app sync/clearProjection in the refused draw.
 assert.equal(draws.length,d);assert.equal(labelDraws.length,l);assert.equal(source.visible,false);assert.equal(canvas.hidden,true);assert.equal(ctx.plot.hidden,true);assert.equal(ctx.labels.hidden,true);assert.equal(ctx.channel.selectedIndex,-1);
 const v=ctx.ctrl.view();assert.equal(v.session.unknown,true);assert.equal(v.session.raw,null);assert.equal(v.session.snapshot,null);assert.equal(v.writer,false);assert.equal(store.raw,external);assert.equal(store.writes,n);assert.equal(ctx.$('report-json').disabled,true);await tick();assert.equal(locks.held,false);
 assert.equal(ctx.render(),false);assert.equal(draws.length,d);assert.equal(store.raw,external)
});
test('queued actual renderer boundary fails closed on denied read and external clear without adopting or drawing',async()=>{
 for(const mode of ['denied','clear']){
  const h=await drawBoundaryHarness(),{ctx,draws,labelDraws,store,locks,source,canvas}=h;const d=draws.length,l=labelDraws.length,n=store.writes,old=store.raw;const deferred=h.queueTheme();
  if(mode==='denied')store.denyRead=true;else store.raw=null;deferred();
  assert.equal(draws.length,d);assert.equal(labelDraws.length,l);assert.equal(source.visible,false);assert.equal(canvas.hidden,true);assert.equal(ctx.ctrl.view().session.unknown,true);assert.equal(ctx.ctrl.view().writer,false);assert.equal(store.writes,n);assert.equal(store.raw,mode==='clear'?null:old);await tick();assert.equal(locks.held,false)
 }
});
test('renderer boundary preserves known read-only inspection, rejects unavailable initial/corrupt/context and hidden projections',async()=>{
 const ro=await drawBoundaryHarness({locks:null});assert.equal(ro.ctx.ctrl.view().writer,false);let d=ro.draws.length;assert.equal(ro.ctx.render(),true);assert.equal(ro.draws.length,d+1);assert.equal(ro.store.writes,0);ro.ctx.ctrl.close();
 const held=new Locks();held.held=true;const peer=await drawBoundaryHarness({locks:held});assert.equal(peer.ctx.ctrl.view().writer,false);d=peer.draws.length;assert.equal(peer.ctx.render(),true);assert.equal(peer.draws.length,d+1);assert.equal(peer.store.writes,0);peer.ctx.ctrl.close();
 const invalid=await drawBoundaryHarness({store:new Memory('invalid')});assert.equal(invalid.ctx.ctrl.view().session.invalid,true);assert.equal(invalid.ctx.render(),false);assert.equal(invalid.draws.length,0);assert.equal(invalid.canvas.hidden,true);invalid.ctx.ctrl.close();await tick();
 const deniedStore=new Memory();deniedStore.denyRead=true;const denied=await drawBoundaryHarness({store:deniedStore});assert.equal(denied.ctx.ctrl.view().session.unknown,true);assert.equal(denied.ctx.render(),false);assert.equal(denied.draws.length,0);assert.equal(denied.store.writes,0);
 const normal=await drawBoundaryHarness();d=normal.draws.length;const n=normal.store.writes,l=normal.labelDraws.length;const deferred=normal.queueTheme();normal.setLost(true);deferred();assert.equal(normal.draws.length,d);assert.equal(normal.labelDraws.length,l);assert.equal(normal.store.writes,n);normal.setLost(false);
 normal.canvas.hidden=true;assert.equal(normal.ctx.render(),false);normal.canvas.hidden=false;normal.source.visible=false;assert.equal(normal.ctx.render(),false);assert.equal(normal.draws.length,d);assert.equal(normal.store.writes,n);normal.ctx.ctrl.close();await tick()
});
