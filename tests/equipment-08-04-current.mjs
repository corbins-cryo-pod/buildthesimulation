import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../public/vendor/three/three.module.js';
import * as solver from '../public/equipment/08-04/solver.mjs';
import {ORIGINAL,KEY,SCHEMA,LIMIT,SAMPLE,verifyBytes,fetchExact} from '../public/equipment-prototypes/08-04/current/identity.mjs';
import {createModel,initial,terminal,terminalAction,terminalSteps,heldTerminalOnly,poseFor} from '../public/equipment-prototypes/08-04/current/state.mjs';
import {createController,localStorageEvent,forensicUTF16LE} from '../public/equipment-prototypes/08-04/current/controller.mjs';
import {decodeOriginal,createRig,CORRECTION,command} from '../public/equipment-prototypes/08-04/current/rig.mjs';
const root=new URL('../public/',import.meta.url),read=spec=>readFileSync(new URL(spec.path.slice(1),root)),ref=JSON.parse(read(ORIGINAL.reference)),model=createModel(solver,ref);
const buffer=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),sha=b=>createHash('sha256').update(b).digest('hex'),close=(a,b,t=1e-7)=>assert.ok(Math.abs(a-b)<t,`${a} vs ${b}`);
const full=[{type:'light',on:true},{type:'align'},{type:'light',on:false},{type:'park-optics'},{type:'lower-arm'},{type:'record'}],end=[{type:'raise-arm'},{type:'restore-optics'}];
const apply=(events)=>model.replay(events).snapshot,raw=(events)=>model.serialize(events);
function rigFor(){return decodeOriginal(T,buffer(read(ORIGINAL.geometry))).then(r=>createRig(T,r,solver,{canvasFactory:null}))}
test('exact original source and historical bytes; same-length mutation cannot pass',async()=>{
 for(const spec of Object.values(ORIGINAL)){const b=read(spec);assert.equal(b.length,spec.bytes);assert.equal(sha(b),spec.sha256);await verifyBytes(buffer(b),spec);const corrupt=Buffer.from(b);corrupt[0]^=1;await assert.rejects(()=>verifyBytes(buffer(corrupt),spec),/digest mismatch/)}
 assert.ok(Object.isFrozen(ORIGINAL.solver));assert.equal((await fetchExact(ORIGINAL.reference,async()=>({ok:true,arrayBuffer:async()=>buffer(read(ORIGINAL.reference))}))).byteLength,1660)
});
test('source model preserves hierarchy, dimensions and quantified original correction',async()=>{
 const rig=await rigFor(),s=initial();rig.project(s);const i=rig.inspect(s);
 assert.deepEqual(i.topology,{nodes:100,meshes:97,draws:97,triangles:2900,materials:10});assert.deepEqual(i.rootScale,[1,1,1]);assert.equal(i.dieParent,'placer_arm');assert.equal(i.carrierParent,'carrier_stage');
 close(i.original.couponTopM,.1233);close(i.original.insertTopM,.125);close(i.original.downDieBottomM,.123);close(i.original.couponOverlapM,.0003);
 close(i.carrierBodyBottomM,i.insertTopM);close(i.tableBaseGapM,.0009);assert.deepEqual(i.teachingGripLocalM,CORRECTION.authoredGripLocalM);assert.equal(i.originalProxyInteractive,false);
 close(i.original.fullEnvelopeM[0],.955);close(i.original.fullEnvelopeM[1],.700);assert.equal(i.sourceDieBodyCount,1);assert.equal(i.sourceCarrierBodyCount,1)
});
test('actual same die and carrier through 90-degree pivot, optical travel, dry gap and ordered return',async()=>{
 const rig=await rigFor(),die=rig.die,c=rig.coupon;let s=initial();rig.project(s);
 for(const a of [...full,...end]){s=model.apply(s,a);rig.project(s);const i=rig.inspect(s);assert.equal(rig.die,die);assert.equal(rig.coupon,c);assert.equal(i.dieParent,'placer_arm');assert.equal(i.carrierParent,'carrier_stage');
  if(s.armDown){close(i.armRotationRad,Math.PI/2);close(i.bodyGapM,.0001);assert.ok(i.annotatedGapM>.000095);assert.ok(i.teachingGripBottomM>i.insertTopM);close(i.opticsPositionM[0],.113)}
 }
 assert.ok(terminal(s));assert.equal(s.report.revision,1);assert.equal(s.report.physicalBond,false);assert.equal(s.report.conductiveEdge,null)
});
test('source geometry actually matches measured pose in carrier frame, including fixed defect E',async()=>{
 const rig=await rigFor();const s=apply([{type:'park-optics'},{type:'lower-arm'}]);rig.project(s);const rows=solver.observation(poseFor(s.input),false).centers;
 for(const p of rows){const marker=rig.die.getObjectByName('Authored_bump_'+p.id);assert.ok(marker);const w=marker.getWorldPosition(new T.Vector3()),local=rig.coupon.worldToLocal(w);close(local.x*1e6,p.xUm,.1);close(-local.z*1e6,p.yUm,.1)}
 const aligned=apply(full);rig.project(aligned);const r=solver.observation(poseFor(aligned.input),true).centers;
 for(const p of r){const marker=rig.die.getObjectByName('Authored_bump_'+p.id),w=marker.getWorldPosition(new T.Vector3()),local=rig.coupon.worldToLocal(w);close(local.x*1e6,p.xUm,.1);close(-local.z*1e6,p.yUm,.1)}
});
test('nominal sampled pivot sweep stays dry above carrier; authored accessible grip is visible first surface',async()=>{
 const rig=await rigFor(),parked=apply([{type:'park-optics'}]),down=model.apply(parked,{type:'lower-arm'});rig.project(parked);
 const pick=(name,position)=>{const target=rig.anchors()[name],c=new T.OrthographicCamera(-.5,.5,.5,-.5,.00015,20);c.position.fromArray(position);c.lookAt(target);c.updateMatrixWorld(true);const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(0,0),c);return rig.hit(ray)};
 const up=pick('arm',[-.70,.40,.75]);assert.equal(up.kind,'arm');assert.match(up.name,/Authored_pivot_grip_cap/);
 for(let j=0;j<=40;j++){rig.animateFrom(parked,down,j/40);const g=rig.inspect(down);assert.ok(g.bodyGapM>=.0000998,'source body nominal sweep');assert.ok(g.teachingGripBottomM>g.insertTopM,'authored grip nominal sweep');assert.ok(g.tableBaseGapM>=.0005)}
 rig.project(down);const h=pick('arm',[1.36,.98,1.55]);assert.equal(h.kind,'arm');assert.match(h.name,/Authored_pivot_grip_cap/);
 assert.equal(command('arm',parked).type,'lower-arm');assert.equal(command('arm',down).type,'raise-arm');assert.equal(rig.inspect(down).fullCollisionCertification,false)
});
test('original visible source controls and nearest intersection, no target-only through click',async()=>{
 const rig=await rigFor();rig.project(initial());const c=new T.OrthographicCamera(-.9,.9,.65,-.65,.00015,20);c.position.set(1.36,.98,1.55);c.lookAt(.1675,.34,.02);c.updateMatrixWorld(true);
 for(const k of ['optics','light','x','y','z']){const a=rig.anchors()[k].project(c),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(a.x,a.y),c);assert.equal(rig.hit(ray)?.kind,k)}
 const hidden=rig.root.getObjectByName('arm_toggle');assert.ok(hidden);hidden.traverse(x=>assert.equal(x.userData.control,undefined))
});
test('report exact source input, identity, 4/5 dry pairs E zero and unchanged original unrounded solver',()=>{
 const s=apply(full),d=model.diagnostic(s.report);assert.deepEqual(d.live,solver.observation(solver.defaultPose,true));assert.deepEqual(d.live.connections.map(x=>x.status),['geometric-pass','geometric-pass','geometric-pass','geometric-pass','no-overlap']);close(d.live.connections.at(-1).distanceUm,120,1e-9);
 assert.equal(s.report.sample,SAMPLE);assert.equal(s.report.materialModified,false);assert.equal(s.report.operationQualified,false);assert.equal(s.report.physicalBond,false);assert.equal(s.report.measuredElectricalContinuity,false);assert.equal(s.report.conductiveEdge,null);
 assert.match(model.reportCSV(s.report),/BTS-08-04-SYN-DIE,BTS-08-04-SYN-CARRIER,registration-coupon-r1,1,E,E/);assert.throws(()=>model.diagnostic(structuredClone(s.report)),/Exact dry report/);
 const v=model.observe(s,{counterfactual:true});assert.equal(v.connections.filter(x=>x.status==='geometric-pass').length,5);assert.equal(s.report.defect,true);assert.equal(model.diagnostic(s.report).live.connections.at(-1).overlapFraction,0)
});
test('integer-only canonical portable receipt inputs, strict exact replay, all floats separate',()=>{
 const events=[{type:'light',on:true},{type:'pose',input:{xNm:123456,yNm:-234567,thetaMdeg:-4321}},...full.slice(1),...end];
 const str=raw(events),r=model.parse(str);assert.equal(JSON.stringify(r),str);assert.equal(r.schema,SCHEMA);assert.equal(r.snapshot.report.input.xNm,123456);assert.notEqual(model.diagnostic(r.snapshot.report).live.correction.deg,0);
 function nums(o){return typeof o==='number'?[o]:o&&typeof o==='object'?Object.values(o).flatMap(nums):[]}
 assert.ok(nums(r).every(Number.isSafeInteger));assert.throws(()=>model.parse(str+'\n'),/Canonical replay/);
 for(const mutate of [x=>x.snapshot.report.input.xNm++,x=>x.snapshot.report.physicalBond=true,x=>x.snapshot.report.conductiveEdge='fake',x=>x.sourceSHA256='0'.repeat(64),x=>x.events[1].input.xNm=.5,x=>x.events[0].extra=true]){
  const bad=JSON.parse(str);mutate(bad);assert.throws(()=>model.parse(JSON.stringify(bad)))}
});
test('typed invalid inputs, getter and sparse journal cannot execute, strict range',()=>{
 let called=0;const evil={type:'pose',get input(){called++;return {}}};assert.throws(()=>model.apply(initial(),evil));assert.equal(called,0);
 for(const input of [{xNm:250001,yNm:0,thetaMdeg:0},{xNm:0,yNm:0,thetaMdeg:5001},{xNm:-0,yNm:0,thetaMdeg:0},{xNm:NaN,yNm:0,thetaMdeg:0},{xNm:0,yNm:0,thetaMdeg:.5},{xNm:0,yNm:0,thetaMdeg:0,defect:false}])assert.throws(()=>model.apply(apply([{type:'light',on:true}]),{type:'pose',input}));
 assert.throws(()=>model.replay(new Array(2)));assert.throws(()=>model.replay(Object.assign([{type:'align'}],{extra:1})))
});
test('illumination, optic, height, arm and record interlocks; no fake bond',()=>{
 const s=initial();for(const a of [{type:'align'},{type:'lower-arm'},{type:'record'},{type:'jog',axis:'xNm',step:1000}])assert.throws(()=>model.apply(s,a));
 let x=apply([{type:'light',on:true}]);assert.throws(()=>model.apply(x,{type:'park-optics'}));x=model.apply(x,{type:'z',clearanceUm:3200});assert.throws(()=>model.apply(x,{type:'align'}));
 x=apply(full);for(const a of [{type:'restore-optics'},{type:'pose',input:{xNm:0,yNm:0,thetaMdeg:0}},{type:'light',on:true},{type:'z',clearanceUm:3200}])assert.throws(()=>model.apply(x,a));
 const y=model.apply(x,{type:'record'});assert.equal(y.report.parentRevision,1);assert.equal(y.report.revision,2);assert.equal(y.report.sample.materialRevision,0)
});
test('manual jog after alignment starts from actual registered position, preserving prior receipt',()=>{
 let s=apply(full);s=model.apply(s,{type:'raise-arm'});s=model.apply(s,{type:'restore-optics'});s=model.apply(s,{type:'light',on:true});s=model.apply(s,{type:'jog',axis:'xNm',step:100});assert.deepEqual(s.input,{xNm:100,yNm:0,thetaMdeg:0});assert.equal(s.aligned,false);assert.equal(s.report.input.xNm,120000);assert.equal(s.report.revision,1)
});
test('dynamic reserve survives repeated holds and cap, ordered same-body return',()=>{
 let e=full.slice(),s=apply(e);
 while(model.permitted(s,{type:'record'})){e.push({type:'record'});s=apply(e)}
 assert.equal(s.revision,156);assert.equal(terminalSteps(s),2);assert.throws(()=>model.apply(s,{type:'record'}),/reserved/);
 e.push({type:'lost'});s=apply(e);assert.equal(s.revision,157);assert.ok(heldTerminalOnly(s));assert.throws(()=>model.apply(s,{type:'recover'}));
 for(const expected of ['raise-arm','restore-optics']){const a=terminalAction(s);assert.equal(a.type,expected);e.push(a);s=apply(e)}e.push({type:'recover'});s=apply(e);assert.equal(s.revision,160);assert.ok(terminal(s));assert.equal(s.report.sample.dieId,SAMPLE.dieId);assert.equal(model.parse(raw(e)).snapshot.revision,160)
});
test('held nonterminal journal reopens exact raw, explicit recovery retains source pose and historical report',()=>{
 const e=[...full,{type:'lost'}],s=apply(e);assert.equal(s.armDown,true);assert.equal(s.opticsParked,true);assert.ok(s.hold);assert.equal(s.report.revision,1);assert.throws(()=>model.apply(s,{type:'record'}));const x=model.apply(s,{type:'recover'});assert.equal(x.hold,false);assert.equal(x.armDown,true);assert.equal(x.report,s.report)
});
class Memory{
 constructor(raw=null){this.raw=raw;this.writes=0;this.reads=0;this.denyRead=false;this.denyWrite=false;this.afterWrite=null}
 getItem(k){assert.equal(k,KEY);this.reads++;if(this.denyRead)throw Error('read denied');return this.raw}
 setItem(k,v){assert.equal(k,KEY);if(this.denyWrite)throw Error('quota');this.writes++;this.raw=v;if(this.afterWrite)this.afterWrite()}
}
class Locks{
 held=false;async request(key,opts,fn){assert.equal(key,KEY);assert.equal(opts.ifAvailable,true);if(this.held)return fn(null);this.held=true;try{await fn({name:key})}finally{this.held=false}}
}
const tick=()=>new Promise(r=>setImmediate(r));
async function controller(store=new Memory(),locks=new Locks(),probe=()=>true){const c=createController({model,storage:store,locks,probe});await c.rendered();return c}
test('exclusive same key lock: peer cannot write, successor imports exact persisted state',async()=>{
 const store=new Memory(),locks=new Locks(),a=await controller(store,locks),b=await controller(store,locks);
 assert.equal(a.view().writer,true);assert.equal(b.view().writer,false);assert.ok(a.dispatch(full[0]).ok);const old=store.raw;assert.equal(b.dispatch(full[0]).ok,false);b.observeStorage({key:KEY,newValue:old});assert.equal(b.export(),old);a.close();await tick();assert.ok(await b.retry());assert.equal(b.export(),old);assert.ok(b.dispatch(full[1]).ok);b.close()
});
test('no locks means no writes; initial denied read unknown, no fabricated scene or export',async()=>{
 const st=new Memory();const c=await controller(st,null);assert.equal(c.view().writer,false);assert.equal(c.dispatch(full[0]).ok,false);assert.equal(st.writes,0);c.close();
 st.denyRead=true;const d=await controller(st);assert.equal(d.view().session.unknown,true);assert.equal(d.view().session.snapshot,null);assert.equal(d.verifyCurrentForExport(),false);assert.equal(st.writes,0)
});
test('loss durable hold before successor, restore graphics does not silently acquire',async()=>{
 const st=new Memory(),locks=new Locks();let ok=true;const a=await controller(st,locks,()=>ok);for(const e of full)assert.ok(a.dispatch(e).ok);const before=JSON.parse(st.raw);ok=false;const l=a.loss();assert.equal(l.writer,false);assert.ok(JSON.parse(st.raw).snapshot.hold);assert.equal(JSON.parse(st.raw).snapshot.report.revision,before.snapshot.report.revision);
 await tick();ok=true;assert.equal(await a.rendered(),false);assert.equal(a.view().writer,false);const b=await controller(st,locks);assert.ok(b.view().writer);assert.equal(b.dispatch({type:'record'}).ok,false);assert.ok(b.dispatch({type:'recover'}).ok);assert.equal(b.view().session.snapshot.armDown,true);b.close();a.close()
});
test('pre-event actual loss blocks dispatch and records only host hold',async()=>{
 const st=new Memory();let ok=true;const c=await controller(st,new Locks(),()=>ok);assert.ok(c.dispatch(full[0]).ok);const e=JSON.parse(st.raw).events.length;ok=false;assert.equal(c.dispatch(full[1]).ok,false);assert.deepEqual(JSON.parse(st.raw).events.slice(e),[{type:'lost'}]);assert.equal(c.view().writer,false);c.close()
});
test('current terminal-only replacement, incoming exact nonterminal explicit restoration and stale consent races',async()=>{
 const st=new Memory();const c=await controller(st);for(const a of full)assert.ok(c.dispatch(a).ok);assert.throws(()=>c.importToken(),/terminal/);for(const a of end)assert.ok(c.dispatch(a).ok);const t=c.importToken();assert.ok(c.dispatch({type:'light',on:true}).ok);const seen=st.raw;assert.equal(c.replace(raw(full),t,true).ok,false);assert.equal(st.raw,seen);assert.ok(c.dispatch({type:'light',on:false}).ok);
 const t2=c.importToken();assert.ok(c.replace(raw(full),t2,true).ok);assert.equal(st.raw,raw(full));assert.equal(c.view().session.snapshot.armDown,true);c.close()
});
test('known-invalid exact UTF16LE export; repair only separate token; oversize forensic only',async()=>{
 const bad='x\x00\ud800\r\n',st=new Memory(bad);const c=await controller(st);assert.equal(c.view().session.invalid,true);assert.ok(c.verifyCurrentForExport());assert.deepEqual([...forensicUTF16LE(c.export())],[120,0,0,0,0,216,13,0,10,0]);assert.throws(()=>c.importToken(),/Separate/);const t=c.importToken({repairInvalid:true});assert.ok(c.replace(raw([]),t,true).ok);assert.equal(st.raw,raw([]));c.close();
 const huge=new Memory('x'.repeat(LIMIT.rawChars+1)),d=await controller(huge);assert.equal(d.view().session.oversize,true);assert.throws(()=>d.importToken({repairInvalid:true}));assert.ok(d.verifyCurrentForExport());d.close()
});
test('active read denial on replacement releases writer and withholds current export',async()=>{
 const st=new Memory(raw([])),c=await controller(st),t=c.importToken();st.denyRead=true;assert.equal(c.replace(raw(full),t,true).ok,false);assert.equal(c.view().session.unknown,true);assert.equal(c.view().writer,false);assert.equal(c.export(),null);assert.equal(st.writes,0)
});
test('same-tab raw drift and denied export use real reads, no writes/current export',async()=>{
 for(const mode of ['drift','denied']){const st=new Memory(raw(full)),c=await controller(st),n=st.reads;if(mode==='drift')st.raw=raw([]);else st.denyRead=true;assert.equal(c.verifyCurrentForExport(),false);assert.ok(st.reads>n);assert.equal(st.writes,0);assert.equal(c.view().session.snapshot,null);assert.equal(c.view().writer,false)}
});
test('quota fault preserves exact confirmed raw; later trusted local clear makes it unknown',async()=>{
 const st=new Memory(raw([])),c=await controller(st);st.denyWrite=true;assert.equal(c.dispatch(full[0]).ok,false);assert.equal(c.export(),raw([]));assert.equal(c.view().writer,false);assert.equal(st.writes,0);st.raw=null;c.observeStorage({key:null,newValue:null});assert.equal(c.view().session.unknown,true);assert.equal(c.verifyCurrentForExport(),false)
});
test('post-write unconfirmed raw or external clear does not fabricate prior current state',async()=>{
 const st=new Memory(raw([])),c=await controller(st);st.afterWrite=()=>{st.raw=null};assert.equal(c.dispatch(full[0]).ok,false);assert.equal(c.view().session.unknown,true);assert.equal(c.view().writer,false);assert.equal(c.export(),null)
});
test('storage events exact area/trust; unrelated key no change; relevant peer drift unknown including later clear',async()=>{
 const st=new Memory(raw([])),c=await controller(st),area={};assert.equal(localStorageEvent({isTrusted:true,storageArea:area},area),true);assert.equal(localStorageEvent({isTrusted:false,storageArea:area},area),false);assert.equal(localStorageEvent({isTrusted:true,storageArea:{}},area),false);c.observeStorage({key:'bts_theme',newValue:null});assert.equal(c.view().writer,true);st.raw=raw(full);c.observeStorage({key:KEY,newValue:st.raw});assert.equal(c.view().session.unknown,true);assert.equal(c.view().writer,false);st.raw=null;c.observeStorage({key:null,newValue:null});assert.equal(c.export(),null)
});
test('all eight exact independent portable fixture histories replay byte-identically, cross runtime ready',()=>{
 const fixture=JSON.parse(readFileSync(new URL('./fixtures/equipment-08-04-portable.json',import.meta.url)));assert.equal(fixture.schema,'bts.08-04.exact-portable-fixtures.v1');assert.equal(fixture.records.length,8);
 for(const x of fixture.records){assert.equal(sha(x.raw),x.sha256);const q=model.parse(x.raw);assert.equal(model.serialize(q.events),x.raw);assert.equal(JSON.stringify(q),x.raw);if(q.snapshot.report){const d=model.diagnostic(q.snapshot.report);assert.equal(d.live.connections.length,5);assert.equal(d.physicalBond,false)}}
});
test('bounded arbitrary physical carrier pose maps all original features to source numerical geometry',async()=>{
 const rig=await rigFor();for(const input of [{xNm:-250000,yNm:250000,thetaMdeg:5000},{xNm:123456,yNm:-234567,thetaMdeg:-4321}]){
  const s=apply([{type:'light',on:true},{type:'pose',input},{type:'light',on:false},{type:'park-optics'},{type:'lower-arm'}]);rig.project(s);const expected=solver.observation(poseFor(input),false).centers;
  for(const p of expected){const marker=rig.die.getObjectByName('Authored_bump_'+p.id),local=rig.coupon.worldToLocal(marker.getWorldPosition(new T.Vector3()));close(local.x*1e6,p.xUm,.1);close(-local.z*1e6,p.yUm,.1)}
  assert.ok(rig.inspect(s).bodyGapM>.0000998)
 }
});

// Execute the actual app handlers without inventing a local browser result.
// Source is extracted at named function boundaries and evaluated with deterministic
// mocked browser scheduling/DOM; the storage/controller underneath is real.
const appSource=readFileSync(new URL('../public/equipment-prototypes/08-04/current/app.mjs',import.meta.url),'utf8');
function sourceBetween(start,end){const a=appSource.indexOf(start),b=appSource.indexOf(end,a);assert.ok(a>=0&&b>a,'Exact app source boundaries');return appSource.slice(a,b)}
test('actual app storage listener: denied getter on trusted relevant clear withdraws known display/export, not known other area',async()=>{
 const {runInNewContext}=await import('node:vm');
 for(const scenario of ['captured-local','captured-key','captured-change','unknown-area','permitted-clear','changed-area']){
  const st=new Memory(raw(full)),locks=new Locks(),area={},other={},dom=new Map(),element=id=>{if(!dom.has(id))dom.set(id,{hidden:false,disabled:false,checked:true,dataset:{},children:['stale'],replaceChildren(){this.children=[]}});return dom.get(id)};
  const visibleLabels=[{hidden:false}],labels={hidden:false,querySelectorAll:()=>visibleLabels},canvas={hidden:false},overlay={hidden:false},rig={root:{visible:true}};
  let denied=!['permitted-clear','changed-area'].includes(scenario),listener=null;
  const win={addEventListener:(type,fn)=>{assert.equal(type,'storage');listener=fn}};
  Object.defineProperty(win,'localStorage',{get(){if(denied)throw Error('browser storage getter denied');return scenario==='changed-area'?other:area}});
  const ctx={ctrl:null,capturedStorageArea:scenario==='unknown-area'?null:area,KEY,localStorageEvent,window:win,
   consentedGeneration:null,importConsent:null,forensicSaved:null,model,LIMIT,motion:null,lastSnapshot:initial(),lastRay:{old:true},lastAction:{old:true},rig,canvas,overlay,labels,graphicsOK:()=>true,
   $:element,text:(id,value)=>{element(id).textContent=value},q:()=>[],terminalAction,terminalSteps,known:()=>ctx.ctrl?.view().session.snapshot??null,stopMotion:()=>{ctx.motion=null}};
  runInNewContext(sourceBetween('function sync(v){','function trusted('),ctx);
  runInNewContext(sourceBetween('function handleStorage(e){',"window.addEventListener('pagehide'"),ctx);
  assert.equal(typeof listener,'function');
  // Actual controller with the exact app's notification handler for the unknown
  // transition. The setup starts already displaying a resident active revision.
  const c=createController({model,storage:st,locks,probe:()=>true,notify:v=>{if(v.session.unknown)ctx.sync(v)}});
  ctx.ctrl=c;assert.ok(await c.rendered());assert.equal(c.view().writer,true);
  const reads=st.reads,knownRaw=st.raw;
  listener({isTrusted:false,key:null,storageArea:area,newValue:null});
  listener({isTrusted:true,key:'bts_theme',storageArea:area,newValue:null});
  assert.equal(st.reads,reads);assert.equal(c.export(),knownRaw);assert.equal(c.view().writer,true);
  if(scenario!=='unknown-area'){
   listener({isTrusted:true,key:null,storageArea:other,newValue:null});
   assert.equal(c.view().writer,true);assert.equal(c.export(),knownRaw);
  }
  st.raw=scenario==='captured-change'?raw([]):null;const key=['captured-key','captured-change'].includes(scenario)?KEY:null;listener({isTrusted:true,key,storageArea:scenario==='unknown-area'?null:area,newValue:st.raw});
  assert.equal(c.view().session.unknown,true);assert.equal(c.view().writer,false);assert.equal(c.export(),null);assert.equal(c.verifyCurrentForExport(),false);assert.equal(st.writes,0);
  assert.equal(canvas.hidden,true);assert.equal(overlay.hidden,true);assert.equal(labels.hidden,true);assert.equal(rig.root.visible,false);assert.equal(visibleLabels[0].hidden,true);assert.deepEqual(element('pairs').children,[]);assert.equal(element('report-summary').textContent,'No current report projection.');assert.equal(element('export-raw').disabled,true);assert.equal(element('report-json').disabled,true);assert.equal(element('report-csv').disabled,true);assert.equal(ctx.lastRay,null);assert.equal(ctx.lastAction,null);c.close()
 }
});
test('actual app scheduler clamps negative/regressing timestamps, cancels old tokens, ignores stale callbacks and reaches exact newest endpoint',async()=>{
 const {runInNewContext}=await import('node:vm');
 let now=100,next=1,healthy=true,known=true;const callbacks=new Map(),cancelled=[],events=[],rig={root:{visible:true},project(s){events.push(['project',s.id])},animateFrom(a,b,k){events.push(['animate',a.id,b.id,k])}};
 const ctx={motion:null,raf:0,performance:{now:()=>now},rig,drawLabels:()=>{},render:()=>{},graphicsOK:()=>healthy,known:()=>known,viewName:'overall',snapView:()=>{},sync:()=>events.push(['sync']),ctrl:{view:()=>({})},
  requestAnimationFrame:cb=>{const id=next++;callbacks.set(id,cb);return id},cancelAnimationFrame:id=>cancelled.push(id)};
 runInNewContext(sourceBetween('function scheduleMotion(from,to){','function fmt('),ctx);
 const A={id:'A'},B={id:'B'},C={id:'C'},D={id:'D'},E={id:'E'};
 ctx.scheduleMotion(A,B);const initial=ctx.raf,oldFrame=callbacks.get(initial),oldToken=ctx.motion;
 oldFrame(90);assert.deepEqual(events.at(-1),['animate','A','B',0]);const later=callbacks.get(ctx.raf);later(310);assert.equal(events.at(-1)[3],.5);
 const regression=callbacks.get(ctx.raf);regression(150);assert.equal(events.at(-1)[3],.5);
 const stale=callbacks.get(ctx.raf),staleId=ctx.raf;ctx.stopMotion();assert.equal(ctx.motion,null);assert.ok(cancelled.includes(staleId));
 now=400;ctx.scheduleMotion(C,D);const newToken=ctx.motion,newId=ctx.raf,newFrame=callbacks.get(newId),n=events.length;
 assert.notEqual(oldToken,newToken);stale(1000);oldFrame(1000);assert.equal(ctx.motion,newToken);assert.equal(ctx.raf,newId);assert.equal(events.length,n);
 newFrame(390);assert.deepEqual(events.at(-1),['animate','C','D',0]);
 const fin=callbacks.get(ctx.raf);fin(999);assert.deepEqual(events.slice(-3),[['animate','C','D',1],['project','D'],['sync']]);assert.equal(ctx.motion,null);assert.equal(ctx.raf,0);assert.equal(events.filter(x=>x[0]==='project'&&x[1]==='B').length,0);
 const n2=events.length;newFrame(2000);fin(2000);assert.equal(events.length,n2);
 now=1200;ctx.scheduleMotion(D,E);const interrupted=callbacks.get(ctx.raf),n3=events.length;healthy=false;interrupted(1500);assert.equal(ctx.motion,null);assert.equal(ctx.raf,0);assert.equal(events.length,n3);
 healthy=true;now=1600;ctx.scheduleMotion(D,E);const replaced=callbacks.get(ctx.raf);const replacedId=ctx.raf;ctx.scheduleMotion(E,A);const fresh=ctx.motion,freshId=ctx.raf,n5=events.length;assert.ok(cancelled.includes(replacedId));replaced(2500);assert.equal(ctx.motion,fresh);assert.equal(ctx.raf,freshId);assert.equal(events.length,n5);ctx.stopMotion();
 known=false;ctx.scheduleMotion(D,E);const unknown=callbacks.get(ctx.raf);const n4=events.length;unknown(2000);assert.equal(ctx.motion,null);assert.equal(events.length,n4);
});
