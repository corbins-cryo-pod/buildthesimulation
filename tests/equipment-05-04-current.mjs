import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../public/vendor/three/three.module.js';
import * as solver from '../public/equipment/05-04/solver.mjs';
import {ORIGINAL,PORTABLE_RECEIPTS,KEY,SCHEMA,LEGACY_SCHEMA,SAMPLE,LIMIT,loadScience,verifyPortableReceipts,forensicBytes} from '../public/equipment-prototypes/05-04/current/identity.mjs';
import {createModel,initial,terminal,terminalSteps,terminalAction,heldTerminalOnly,reflection,straight} from '../public/equipment-prototypes/05-04/current/state.mjs';
import {decodeOriginal,createRig,command} from '../public/equipment-prototypes/05-04/current/rig.mjs';
import {createController,localStorageEvent} from '../public/equipment-prototypes/05-04/current/controller.mjs';
const root=new URL('../public/',import.meta.url),bytes=p=>fs.readFileSync(new URL(p.replace(/^\//,''),root)),sha=b=>createHash('sha256').update(b).digest('hex');
const array=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),reference=JSON.parse(bytes(ORIGINAL.reference.path));
const receiptTable=await verifyPortableReceipts(array(bytes(PORTABLE_RECEIPTS.path)));
const model=createModel(solver,reference,receiptTable),act=type=>({type}),power=on=>({type:'power',on}),vac=on=>({type:'vacuum',on}),index=(side,angle)=>({type:'index',side,angle});
const boot=[act('pick'),act('seat'),power(true),vac(true),act('align')];
const change=angle=>[act('park'),...['source','detector'].flatMap(side=>[{type:'pull',side},index(side,angle),{type:'release',side}]),act('align')];
const full=[...boot,act('acquire'),...change(65),act('acquire'),...change(75),act('acquire')];
const combined={type:'fit',mode:'combined',angle:null},single={type:'fit',mode:'single',angle:70};
const run=events=>events.reduce(model.apply,initial()),near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<=e,`${a} != ${b}`);
function fixture(raw=null){
 let actual=raw,writer=true,healthy=true,broken=false,writes=0;const s=model.session({raw,authority:()=>writer&&healthy,holdAuthority:()=>writer,write:(n,e)=>{if(actual!==e)throw Error('stale');if(broken)throw Error('quota');actual=n;writes++}});
 return {s,raw:()=>actual,writes:()=>writes,writer:v=>writer=v,healthy:v=>healthy=v,broken:v=>broken=v};
}
test('all original source bytes pinned, including historical comparator and independent reference',()=>{
 for(const spec of Object.values(ORIGINAL)){const b=bytes(spec.path);assert.equal(b.length,spec.bytes);assert.equal(sha(b),spec.sha256)}
 const historical=bytes('/simulations/crystal-palace/working-models/05-04.glb.gz');
 assert.equal(sha(historical),'808329d788ecb5334440006b22b2fbab05a028f8353bab2d93c75541c0cc9e83');
 assert.equal(SAMPLE.id,'DIELECTRIC-REF-1234');assert.equal(SAMPLE.materialRevision,0);assert.equal(reference.rows.length,81);
});
test('source Blob import path verifies exact solver and reference before evaluation; changed binaries refuse',async()=>{
 let evaluated=0;
 const fetcher=async p=>({ok:true,arrayBuffer:async()=>array(bytes(p))});
 const imported=await loadScience(fetcher,async b=>{evaluated++;assert.equal(sha(new Uint8Array(b)),ORIGINAL.solver.sha256);return import('data:text/javascript;base64,'+Buffer.from(b).toString('base64'))});
 assert.equal(evaluated,1);assert.equal(imported.solver.AOI[2],75);assert.equal(imported.reference.rows.length,81);assert.deepEqual(imported.receipts,receiptTable);
 for(const changed of [ORIGINAL.solver.path,ORIGINAL.reference.path,PORTABLE_RECEIPTS.path]){
  await assert.rejects(loadScience(async p=>({ok:true,arrayBuffer:async()=>{const b=Buffer.from(bytes(p));if(p===changed)b[25]^=1;return array(b)}}),async()=>{evaluated++;return solver}),/integrity/);
 }
 assert.equal(evaluated,1);
});
test('exact independent multiangle reference captures and original fixed-index fit; one-datum ambiguity',()=>{
 const s=run([...full,combined]);assert.equal(s.report.input.rows.length,81);
 assert.deepEqual(s.report.input.rows,reference.rows);assert.deepEqual(s.report.captureRevisions,[2,1,3]);
 near(s.report.fit.thicknessNm,123.39999995042275,1e-9);near(s.report.fit.rmsDeg,9.860005692600097e-8,1e-12);
 assert.equal(s.report.fit.diagnostics.status,'unique-in-search');assert.equal(s.report.fit.parentRevision,0);assert.equal(s.report.fit.revision,1);assert.equal(s.report.withinReferenceInterval,true);
 assert.equal(s.report.measuredPhysical,false);assert.equal(s.report.materialModified,false);assert.equal(s.report.calibratedHardware,false);assert.equal(s.report.operationQualified,false);
 const q=model.apply(s,single);assert.equal(q.report.fit.rowCount,1);assert.equal(q.report.fit.diagnostics.status,'multiple-orders');assert.ok(q.report.fit.diagnostics.candidateCount>1);assert.equal(q.report.withinReferenceInterval,false);assert.equal(q.archive,s.report);
 assert.deepEqual(q.report.input.rows,reference.rows.filter(r=>r.angleDeg===70&&r.wavelengthNm===600));
 const alias=600/(2*Math.sqrt(1.46**2-Math.sin(70*Math.PI/180)**2));near(alias,268.48093652001535,1e-8);
});
test('physical custody, virtual clamp and independent pulled-indexer sequence refuse bad acquisition',()=>{
 let s=initial();assert.throws(()=>model.apply(s,act('seat')));assert.throws(()=>model.apply(s,vac(true)));assert.throws(()=>model.apply(s,index('source',65)),/Pull/);
 s=run(boot);assert.ok(reflection(s));assert.throws(()=>model.apply(s,act('lift')));assert.throws(()=>model.apply(s,vac(false)));assert.throws(()=>model.apply(s,{type:'pull',side:'source'}),/Park/);
 s=model.apply(s,act('park'));s=model.apply(s,{type:'pull',side:'source'});assert.throws(()=>model.apply(s,{type:'pull',side:'detector'}),/one indexer/);
 s=model.apply(s,index('source',65));s=model.apply(s,{type:'release',side:'source'});assert.throws(()=>model.apply(s,act('align')),/match/);
 assert.throws(()=>model.apply(s,act('acquire')),/Matched/);
 s=model.apply(s,{type:'pull',side:'source'});s=model.apply(s,index('source',90));s=model.apply(s,{type:'release',side:'source'});
 s=model.apply(s,{type:'pull',side:'detector'});s=model.apply(s,index('detector',90));s=model.apply(s,{type:'release',side:'detector'});
 assert.throws(()=>model.apply(s,act('acquire')),/90°/);assert.throws(()=>model.apply(s,act('align')),/reflected/);assert.equal(straight(s),false);
 for(const a of [vac(false),act('lift'),act('return')])s=model.apply(s,a);assert.equal(straight(s),true);
});
test('active fit becomes archived on physical change, captures clear on lifting or new mount; no stale current fit',()=>{
 let s=run([...full,combined]);const report=s.report;
 s=model.apply(s,act('park'));assert.equal(s.report,null);assert.equal(s.archive,report);assert.equal(Object.values(s.captures).filter(Boolean).length,3);
 s=model.apply(s,vac(false));s=model.apply(s,act('lift'));assert.equal(Object.values(s.captures).filter(Boolean).length,0);
 s=model.apply(s,act('seat'));assert.equal(s.mountSeq,2);assert.equal(s.report,null);assert.equal(s.archive,report);
 assert.throws(()=>model.apply(s,combined),/same specimen/);
});
test('canonical exact journal, strict identities and malicious array/action accessors never execute',()=>{
 const raw=model.serialize([...full,combined]);const r=model.parse(raw);assert.equal(model.serialize(r.events),raw);assert.ok(Object.isFrozen(r.snapshot.report.fit));
 assert.throws(()=>model.parse(raw+'\n'),/Canonical/);const spoof=JSON.parse(raw);spoof.snapshot.custody='tray';assert.throws(()=>model.parse(JSON.stringify(spoof)),/Canonical/);
 let touched=false;assert.throws(()=>model.apply(initial(),{get type(){touched=true;return 'pick'}}));assert.equal(touched,false);
 const arr=[act('pick')];Object.defineProperty(arr,'0',{get(){touched=true;return act('pick')}});assert.throws(()=>model.serialize(arr),/Dense/);assert.equal(touched,false);
 assert.throws(()=>model.apply(initial(),{type:'index',side:'source',angle:71}),/detent/);
});
test('worst mounted active journal consumes only ordered reserve on repeated hold and terminal recovery',()=>{
 const events=[];for(let i=0;i<74;i++)events.push(power(true),power(false));events.push(...boot);
 const f=fixture(model.serialize(events));let s=f.s.view().snapshot;assert.equal(s.revision,153);assert.equal(LIMIT.events-s.revision,terminalSteps(s)+2);assert.ok(reflection(s));
 const prior=f.raw();assert.throws(()=>f.s.dispatch(act('acquire')),/reserved/);assert.equal(f.raw(),prior);
 assert.throws(()=>f.s.replace(model.serialize([]),prior,true),/terminal/);
 f.healthy(false);s=f.s.lose().snapshot;f.healthy(true);assert.ok(s.hold&&heldTerminalOnly(s));assert.equal(s.power,false);
 assert.throws(()=>f.s.dispatch(act('recover')),/terminal/);
 while(terminalSteps(s)>0){const n=terminalAction(s);assert.ok(model.permitted(s,n));f.s.dispatch(n);s=f.s.view().snapshot;assert.ok(s.hold);const before=f.raw();f.healthy(false);assert.equal(f.s.lose().raw,before);f.healthy(true)}
 f.s.dispatch(act('recover'));assert.ok(terminal(f.s.view().snapshot));assert.equal(f.s.view().snapshot.revision,159);
 const end=f.raw();assert.throws(()=>f.s.dispatch(act('pick')),/reserved/);f.healthy(false);assert.equal(f.s.lose().raw,end);f.healthy(true);
 f.s.replace(model.serialize([]),end,true);assert.ok(terminal(f.s.view().snapshot));
});
test('replacement only terminal current pose and separate invalid raw repair, exact UTF16LE',()=>{
 const f=fixture();f.s.dispatch(act('pick'));assert.throws(()=>f.s.replace(model.serialize([]),f.raw(),true),/terminal/);
 f.s.dispatch(act('return'));const saved=model.serialize(boot);f.s.replace(saved,f.raw(),true);assert.equal(f.raw(),saved);assert.equal(f.s.view().snapshot.custody,'seated');
 const bad=String.fromCharCode(120,0,0xd800,13,10,0xdfff),g=fixture(bad);
 assert.equal(g.s.view().snapshot,null);assert.equal(g.s.view().invalid,true);
 assert.deepEqual(Array.from(forensicBytes(bad)),[120,0,0,0,0,216,13,0,10,0,255,223]);
 assert.throws(()=>g.s.replace(model.serialize([]),bad,true),/repair token/);const t=g.s.repairToken();g.s.replace(model.serialize([]),bad,true,t);assert.ok(terminal(g.s.view().snapshot));
});
function lockFixture(raw=null){
 let actual=raw,held=false,deny=false,quota=false,writes=0,reads=0;
 const storage={getItem(){reads++;if(deny)throw Error('deny');return actual},setItem(k,v){assert.equal(k,KEY);if(quota)throw Error('quota');actual=v;writes++}};
 const locks={async request(name,o,fn){assert.equal(name,KEY);assert.equal(o.ifAvailable,true);if(held)return fn(null);held=true;try{return await fn({name})}finally{held=false}}};
 return {storage,locks,raw:()=>actual,writes:()=>writes,reads:()=>reads,deny:v=>deny=v,quota:v=>quota=v,external:v=>{actual=v},held:()=>held};
}
test('one active writer, passive exact bytes, genuine host probe loss, durable hold and failed store',async()=>{
 const f=lockFixture(),healthy={a:true,b:true};const a=createController({model,...f,probe:()=>healthy.a}),b=createController({model,...f,probe:()=>healthy.b});
 assert.equal(await a.rendered(),true);assert.equal(await b.rendered(),false);
 for(const action of boot)assert.ok(a.dispatch(action).ok);
 const before=f.raw();b.observeStorage({key:KEY,newValue:before});assert.equal(b.export(),before);assert.equal(b.dispatch(act('acquire')).ok,false);
 healthy.a=false;assert.equal(a.dispatch(act('acquire')).ok,false);const held=f.raw();assert.notEqual(held,before);assert.equal(model.parse(held).snapshot.hold,true);assert.equal(model.parse(held).snapshot.vacuum,true);assert.equal(model.parse(held).snapshot.power,false);
 await new Promise(r=>setTimeout(r,0));assert.equal(await b.retry(),true);assert.equal(b.export(),held);assert.ok(b.dispatch(act('recover')).ok);
 assert.equal(model.parse(f.raw()).snapshot.power,false);assert.equal(model.parse(f.raw()).snapshot.custody,'seated');
 f.quota(true);healthy.b=false;const prior=f.raw();b.loss();assert.equal(f.raw(),prior);assert.equal(b.view().writer,false);assert.equal(b.view().session.failed,true);a.close();b.close();
});
test('initial and active denied storage read plus actual key or global clear revoke lease and suppress all current raw/state/export',async()=>{
 const f=lockFixture(model.serialize([]));f.deny(true);const a=createController({model,...f,probe:()=>true});
 assert.equal(a.view().session.unknown,true);assert.equal(a.view().session.snapshot,null);assert.equal(a.export(),null);assert.equal(await a.rendered(),false);a.close();
 f.deny(false);const b=createController({model,...f,probe:()=>true});assert.equal(await b.rendered(),true);const token=b.importToken(),before=f.raw();f.deny(true);
 assert.equal(b.replace(model.serialize(boot),token,true).ok,false);assert.equal(b.view().writer,false);assert.equal(b.view().session.unknown,true);assert.equal(b.export(),null);assert.equal(f.raw(),before);assert.equal(f.writes(),0);
 f.deny(false);await new Promise(r=>setTimeout(r,0));const c=createController({model,...f,probe:()=>true});assert.equal(await c.rendered(),true);
 f.external(null);c.observeStorage({key:KEY,newValue:null});assert.equal(c.view().lease,false);assert.equal(c.view().session.snapshot,null);assert.equal(c.export(),null);
 await new Promise(r=>setTimeout(r,0));const d=createController({model,...f,probe:()=>true});assert.equal(await d.rendered(),true);
 d.observeStorage({key:null,newValue:null});assert.equal(d.view().session.unknown,true);assert.equal(d.view().canReplace,false);assert.equal(d.export(),null);
 b.close();c.close();d.close();
});
test('consent raw/epoch/context identity and peer raw drift refuse mutation, retain both observations',async()=>{
 const f=lockFixture(model.serialize([]));const c=createController({model,...f,probe:()=>true});assert.equal(await c.rendered(),true);
 let t=c.importToken();assert.equal(c.replace(model.serialize(boot),{...t},true).ok,false);assert.equal(f.writes(),0);
 c.cancelConsent();assert.equal(c.replace(model.serialize(boot),t,true).ok,false);
 t=c.importToken();assert.ok(c.dispatch(act('pick')).ok);assert.equal(c.tokenValid(t),false);assert.equal(c.replace(model.serialize([]),t,true).ok,false);
 assert.ok(c.dispatch(act('return')).ok);t=c.importToken();const before=f.raw(),peer=model.serialize([power(true)]);f.external(peer);
 assert.equal(c.replace(model.serialize(boot),t,true).ok,false);assert.equal(f.raw(),peer);assert.equal(c.view().writer,false);assert.equal(c.view().conflict.priorObserved,before);assert.equal(c.view().conflict.externalObserved,peer);c.close();
});
test('source readiness and known-invalid explicit separate repair, no fake unknown source',async()=>{
 const f=lockFixture(String.fromCharCode(0,0xd800,13,10)),ok={v:false};const c=createController({model,...f,probe:()=>ok.v});
 assert.equal(await c.rendered(),false);assert.equal(c.export(),f.raw());assert.equal(c.view().session.snapshot,null);assert.equal(c.dispatch(act('pick')).ok,false);
 ok.v=true;assert.equal(await c.rendered(),true);assert.throws(()=>c.importToken(),/Separate/);const t=c.importToken({repairInvalid:true});
 assert.equal(c.replace(model.serialize([]),t,true).ok,true);assert.ok(terminal(c.view().session.snapshot));assert.equal(c.replace(model.serialize(boot),t,true).ok,false);c.close();
});
async function decoded(){return createRig(T,await decodeOriginal(T,array(bytes(ORIGINAL.geometry.path))))}
test('exact original source geometry, signed detents, real sample body and authored park displacement',async()=>{
 const rig=await decoded(),body=rig.sample;let s=initial();rig.project(s);let p=rig.inspect(s);
 assert.deepEqual(p.rootScale,[1,1,1]);assert.equal(p.sourceTopology.nodes,11);assert.equal(p.sourceTopology.draws,36);assert.equal(p.sourceTopology.triangles,6662);
 near(p.nominalDonorEnvelopeM[0],.480,1e-6);near(p.nominalDonorEnvelopeM[1],.300,1e-6);near(p.nominalDonorEnvelopeM[2],.31051,1e-6);
 near(p.actualSourceAngleDeg,70);near(p.actualDetectorAngleDeg,70);near(p.stageYPositionM,-.005);assert.equal(body.parent,rig.root);
 s=run(boot);rig.project(s);p=rig.inspect(s);assert.equal(body.parent.name,'stage');near(p.sampleTopM,.089,1e-7);assert.equal(p.beamVisible,true);
 s=model.apply(s,act('park'));rig.project(s);near(rig.inspect(s).sampleTopM,.084,1e-7);assert.equal(rig.inspect(s).beamVisible,false);
 s=model.apply(s,{type:'pull',side:'source'});rig.project(s);near(rig.inspect(s).sourceIndexerM[2],-.047);
 s=model.apply(s,index('source',65));rig.project(s);near(rig.inspect(s).actualSourceAngleDeg,65);near(rig.inspect(s).actualDetectorAngleDeg,70);
 s=model.apply(s,{type:'release',side:'source'});rig.project(s);near(rig.inspect(s).sourceIndexerM[2],-.055);
 s=run([...boot,...change(75)]);rig.project(s);near(rig.inspect(s).actualSourceAngleDeg,75);near(rig.inspect(s).actualDetectorAngleDeg,75);assert.equal(rig.inspect(s).beamVisible,true);
 // Original source body returns, no duplicated specimen or geometry rescaling.
 for(const a of [act('park'),vac(false),act('lift'),act('return')])s=model.apply(s,a);rig.project(s);assert.equal(rig.sample,body);assert.equal(body.parent,rig.root);
 let count=0,sourceDraws=0;rig.root.traverse(o=>{if(o.name==='sample')count++;if(o.userData.original===true)sourceDraws++});assert.equal(count,1);assert.equal(sourceDraws,36);
 for(const side of ['source','detector'])for(const a of [{type:'pull',side},index(side,90),{type:'release',side}])s=model.apply(s,a);
 rig.project(s);p=rig.inspect(s);near(p.actualSourceAngleDeg,90);near(p.actualDetectorAngleDeg,90);assert.equal(p.straightThroughInspection,true);assert.equal(rig.root.getObjectByName('Authored_nominal_optical_path').geometry.attributes.position.count,2);
});
test('actual first-visible model ray selects original indexers and authored support grips without housing teleport',async()=>{
 const rig=await decoded(),s=initial();rig.project(s);
 const visible=(name,target,dir,width)=>{
  const c=new T.OrthographicCamera(-width/2,width/2,width/3,-width/3,.002,8);c.position.copy(new T.Vector3(...target)).add(new T.Vector3(...dir).normalize().multiplyScalar(1.3));c.lookAt(new T.Vector3(...target));c.updateMatrixWorld(true);
  const anchor=rig.anchorPoints()[name].clone().project(c),r=new T.Raycaster();
  for(const radius of [0,.015,.03,.06,.10,.16])for(const [dx,dy]of [[0,0],[radius,0],[-radius,0],[0,radius],[0,-radius],[radius,radius],[-radius,radius],[radius,-radius],[-radius,-radius]]){r.setFromCamera(new T.Vector2(anchor.x+dx,anchor.y+dy),c);const h=rig.hit(r);if(h?.kind===name)return h;}
  return null;
 };
 for(const [side,sign]of [['source',-1],['detector',1]]){
  const t=[sign*.156,.174,.018],d=[sign*.28,.08,1],i=visible(side+'-indexer',t,d,.36),g=visible(side+'-support',t,d,.36);
  assert.ok(i,side+' indexer first visible');assert.ok(g,side+' support first visible');
  assert.deepEqual(command(i.kind,s),{type:'pull',side});assert.deepEqual(command(g.kind,s,{angle:65}),index(side,65));
 }
 const coupon=visible('sample',[-.095,.066,.210],[-.25,.45,1],.32);assert.ok(coupon);assert.deepEqual(command(coupon.kind,s),act('pick'));
 const invalid=Buffer.from(bytes(ORIGINAL.geometry.path));invalid[invalid.length-4]^=1;await assert.rejects(decodeOriginal(T,array(invalid)),/integrity/);
});
test('metric macro rays expose original power, vacuum and chuck seat surfaces',async()=>{
 const rig=await decoded(),s=initial();rig.project(s);
 function first(name,t,d,width){
  const c=new T.OrthographicCamera(-width/2,width/2,width/3,-width/3,.002,8),target=new T.Vector3(...t);c.position.copy(target).add(new T.Vector3(...d).normalize().multiplyScalar(1.3));c.lookAt(target);c.updateMatrixWorld(true);
  const anchor=rig.anchorPoints()[name].clone().project(c),ray=new T.Raycaster();for(const radius of [0,.015,.03,.06,.1,.16,.25])for(const [x,y]of [[0,0],[radius,0],[-radius,0],[0,radius],[0,-radius],[radius,radius],[-radius,radius],[radius,-radius],[-radius,-radius]]){ray.setFromCamera(new T.Vector2(anchor.x+x,anchor.y+y),c);const h=rig.hit(ray);if(h?.kind===name)return h}return null;
 }
 assert.ok(first('power',[-.13,.252,-.045],[-.15,.03,1],.20));assert.ok(first('vacuum',[.164,.035,.129],[.28,-.15,1],.20));
 rig.project(model.apply(s,act('pick')));assert.ok(first('stage',[0,.080,.045],[.16,.44,1],.29));
});

test('storage event requires genuine browser delivery and exact localStorage area identity',()=>{
 const local={},session={};
 assert.equal(localStorageEvent({isTrusted:true,storageArea:local},local),true);
 for(const event of [null,{isTrusted:false,storageArea:local},{isTrusted:true,storageArea:session},{isTrusted:true,storageArea:null},{storageArea:local}])assert.equal(localStorageEvent(event,local),false);
 assert.equal(localStorageEvent({isTrusted:true,storageArea:null},null),false);
});
function expectUnknown(c){
 const v=c.view();assert.equal(v.session.unknown,true);assert.equal(v.session.rawKnown,false);
 assert.equal(v.session.record,null);assert.equal(v.session.snapshot,null);assert.equal(v.session.raw,null);
 assert.equal(v.conflict,null);assert.equal(c.export(),null);assert.equal(v.writer,false);assert.equal(v.lease,false);assert.equal(v.canReplace,false);
}
test('faulted peer drift keeps exact inspected result only until genuine key clear, never adopts re-added bytes',async()=>{
 const f=lockFixture(model.serialize([])),c=createController({model,...f,probe:()=>true});assert.equal(await c.rendered(),true);
 assert.ok(c.dispatch(act('pick')).ok);const prior=f.raw(),external=model.serialize([...full,combined]);
 f.external(external);c.observeStorage({key:KEY,newValue:external});
 assert.equal(c.view().conflict.priorObserved,prior);assert.equal(c.view().conflict.externalObserved,external);
 assert.equal(c.export(),external);assert.equal(c.view().session.snapshot.report.fit.rowCount,81);assert.equal(c.view().writer,false);
 const writes=f.writes(),g=c.view().generation;c.observeStorage({key:'unrelated',newValue:null});assert.equal(c.view().generation,g);
 c.observeStorage({key:KEY,newValue:external});assert.equal(c.export(),external);assert.equal(c.view().generation,g);
 f.external(null);c.observeStorage({key:KEY,newValue:null});expectUnknown(c);assert.equal(f.writes(),writes);
 f.external(external);c.observeStorage({key:KEY,newValue:external});expectUnknown(c);assert.equal(await c.retry(),false);assert.equal(f.raw(),external);assert.equal(f.writes(),writes);c.close();
});
test('faulted actual quota retains exact previous raw, global clear stays unknown despite re-add before delivery',async()=>{
 const f=lockFixture(model.serialize([...full,combined])),h={ok:true},c=createController({model,...f,probe:()=>h.ok});assert.equal(await c.rendered(),true);
 const prior=f.raw();f.quota(true);h.ok=false;c.loss();assert.equal(c.view().session.failed,true);
 assert.equal(c.view().session.snapshot.report.fit.rowCount,81);assert.equal(c.export(),prior);assert.equal(f.raw(),prior);
 c.observeStorage({key:KEY,newValue:prior});assert.equal(c.export(),prior);assert.equal(f.writes(),0);
 // Clear then rapid re-add can precede delivery of the genuine clear notification.
 f.external(null);f.external(prior);c.observeStorage({key:null,newValue:null});expectUnknown(c);assert.equal(f.raw(),prior);assert.equal(f.writes(),0);
 h.ok=true;assert.equal(await c.rendered(),false);assert.equal(await c.retry(),false);expectUnknown(c);c.close();
});
test('faulted relevant non-null mismatch and denied read withdraw prior projection without adopting external bytes',async()=>{
 for(const reason of ['changed','denied']){
  const f=lockFixture(model.serialize([])),c=createController({model,...f,probe:()=>true});assert.equal(await c.rendered(),true);
  const observed=model.serialize([act('pick')]);f.external(observed);c.observeStorage({key:KEY,newValue:observed});assert.equal(c.export(),observed);
  const later=model.serialize([...boot]);f.external(later);if(reason==='denied')f.deny(true);
  c.observeStorage({key:KEY,newValue:later});expectUnknown(c);assert.equal(f.raw(),later);assert.equal(f.writes(),0);
  f.deny(false);c.observeStorage({key:KEY,newValue:later});expectUnknown(c);assert.equal(await c.retry(),false);c.close();
 }
});

test('public export guard reads live exact valid and invalid bytes without changing cached CAS, state, lease or consent',async()=>{
 for(const saved of [model.serialize([]),model.serialize([...full,combined]),String.fromCharCode(120,0,0xd800,13,10,0xdfff)]){
  const f=lockFixture(saved),notices=[];const c=createController({model,...f,probe:()=>true,notify:v=>notices.push(v)});assert.equal(await c.rendered(),true);
  const token=c.view().canReplace?c.importToken({repairInvalid:c.view().session.invalid}):null,prior=c.view(),n=f.reads(),m=notices.length;
  assert.equal(c.export(),saved);assert.equal(f.reads(),n);assert.equal(c.verifyCurrentForExport(),true);assert.equal(f.reads(),n+1);assert.equal(notices.length,m+1);
  assert.equal(c.export(),saved);assert.equal(c.view().generation,prior.generation);assert.equal(c.view().session.record,prior.session.record);assert.equal(c.view().writer,true);assert.equal(f.writes(),0);if(token)assert.equal(c.tokenValid(token),true);c.close();
 }
});
test('active denied export-time read withdraws known current report, all raw and authority without write',async()=>{
 const saved=model.serialize([...full,combined]),f=lockFixture(saved),notices=[];const c=createController({model,...f,probe:()=>true,notify:v=>notices.push(v)});assert.equal(await c.rendered(),true);
 const n=f.reads();f.deny(true);assert.equal(c.export(),saved);assert.equal(c.view().session.snapshot.report.fit.rowCount,81);assert.equal(f.reads(),n);
 assert.equal(c.verifyCurrentForExport(),false);assert.equal(f.reads(),n+1);expectUnknown(c);assert.equal(notices.at(-1).session.unknown,true);assert.equal(f.raw(),saved);assert.equal(f.writes(),0);
 f.deny(false);assert.equal(c.verifyCurrentForExport(),false);assert.equal(await c.retry(),false);expectUnknown(c);c.close();
});
test('same-tab exact raw drift before export never adopts observed external state or writes',async()=>{
 const saved=model.serialize([...full,combined]),f=lockFixture(saved),c=createController({model,...f,probe:()=>true});assert.equal(await c.rendered(),true);
 const external=model.serialize([]),n=f.reads();f.external(external);assert.equal(c.export(),saved);assert.equal(f.reads(),n);assert.equal(c.view().session.snapshot.report.fit.rowCount,81);
 assert.equal(c.verifyCurrentForExport(),false);assert.equal(f.reads(),n+1);expectUnknown(c);assert.equal(f.raw(),external);assert.equal(f.writes(),0);
 assert.equal(await c.retry(),false);c.close();
 const g=lockFixture(saved),d=createController({model,...g,probe:()=>true});assert.equal(await d.rendered(),true);
 g.external(null);assert.equal(d.verifyCurrentForExport(),false);expectUnknown(d);assert.equal(g.raw(),null);assert.equal(g.writes(),0);d.close();
});
test('faulted quota known prior remains exportable only while live raw exact; later mismatch refuses',async()=>{
 const saved=model.serialize([...full,combined]),f=lockFixture(saved),h={ok:true},c=createController({model,...f,probe:()=>h.ok});assert.equal(await c.rendered(),true);
 f.quota(true);h.ok=false;c.loss();assert.equal(c.view().session.failed,true);const n=f.reads();
 assert.equal(c.verifyCurrentForExport(),true);assert.equal(f.reads(),n+1);assert.equal(c.export(),saved);assert.equal(c.view().writer,false);assert.equal(f.writes(),0);
 const other=model.serialize([]);f.external(other);assert.equal(c.verifyCurrentForExport(),false);expectUnknown(c);assert.equal(f.raw(),other);assert.equal(f.writes(),0);c.close();
});

const legacyFixture=JSON.parse(fs.readFileSync(new URL('./fixtures/equipment-05-04-legacy-v1.json',import.meta.url)));
const oldRaw=name=>legacyFixture.records.find(x=>x.file===name).raw;
function legacyNode(raw){
 const p=JSON.parse(raw);p.schema=LEGACY_SCHEMA;delete p.receiptTableSHA256;
 for(const r of [p.snapshot.report,p.snapshot.archive])if(r){r.schema='bts.alpha-se.reference-report.v1';delete r.fitAuthority;r.provenance='Original independent synthetic characteristic-matrix reference; unchanged recursive Fresnel fixed-index fit.'}
 return JSON.stringify(p);
}
test('exact portable table source verified, forged bytes or object cannot become model authority',async()=>{
 const b=bytes(PORTABLE_RECEIPTS.path);assert.equal(b.length,PORTABLE_RECEIPTS.bytes);assert.equal(sha(b),PORTABLE_RECEIPTS.sha256);
 assert.throws(()=>createModel(solver,reference,JSON.parse(b)),/verified portable/);assert.throws(()=>{receiptTable.receipts.combined.fit.thicknessNm=9},TypeError);
 const bad=Buffer.from(b);bad[bad.length-10]^=1;await assert.rejects(verifyPortableReceipts(array(bad)),/integrity/);
 assert.equal(Object.keys(receiptTable.receipts).length,4);assert.equal(Object.keys(receiptTable.legacyChrome.receipts).length,2);
});
test('portable V2 receipt replay never depends on live runtime transcendental computation; exact all four full outputs',()=>{
 const offline=createModel({...solver,fit(){throw Error('live diagnostic deliberately unavailable')}},reference,receiptTable);
 const fits=[combined,...[65,70,75].map(angle=>({type:'fit',mode:'single',angle}))];
 for(const a of fits){
  const key=a.mode==='combined'?'combined':String(a.angle),raw=model.serialize([...full,a]),fresh=offline.serialize([...full,a]),q=offline.parse(raw);
  assert.equal(raw,fresh);assert.equal(q.schema,SCHEMA);assert.equal(q.receiptTableSHA256,PORTABLE_RECEIPTS.sha256);
  const report=q.snapshot.report,r=receiptTable.receipts[key];assert.equal(report.fitAuthority.fitSHA256,r.fitSHA256);assert.equal(report.fitAuthority.inputSHA256,r.inputSHA256);
  assert.equal(JSON.stringify(report.fit),JSON.stringify(r.fit));assert.equal(sha(Buffer.from(JSON.stringify(report.fit))),r.fitSHA256);
  assert.equal(report.fitAuthority.runtime,'Node v24.24.0');assert.throws(()=>offline.liveDiagnostic(report),/deliberately unavailable/);
  assert.equal(model.liveDiagnostic(report).rowCount,r.fit.rowCount);assert.equal(model.serialize(q.events),raw);
  const tamper=JSON.parse(raw);tamper.snapshot.report.fit.rmsDeg+=1e-12;assert.throws(()=>model.parse(JSON.stringify(tamper)),/Canonical/);
  const input=JSON.parse(raw);input.snapshot.report.input.rows[0].psiDeg+=1e-12;assert.throws(()=>model.parse(JSON.stringify(input)),/Canonical/);
  const pin=JSON.parse(raw);pin.receiptTableSHA256='0'.repeat(64);assert.throws(()=>model.parse(JSON.stringify(pin)),/receipt identity/);
 }
});
test('all fourteen original actual Chrome V1 raws exactly validated, read-only and retained without any write',()=>{
 assert.equal(legacyFixture.records.length,14);
 for(const x of legacyFixture.records){
  assert.equal(sha(Buffer.from(x.raw)),x.sha256);const p=model.parse(x.raw),f=fixture(x.raw),v=f.s.view();
  assert.equal(JSON.stringify(p),x.raw);assert.equal(v.legacy,true);assert.equal(v.readOnly,true);assert.equal(v.invalid,false);assert.equal(f.s.export(),x.raw);
  assert.equal(v.legacyProfile,p.events.some(a=>a.type==='fit')?'legacy-chrome':'legacy-no-fit');
  assert.throws(()=>f.s.dispatch(act('pick')),/Inspection only/);assert.equal(f.s.lose().raw,x.raw);assert.equal(f.writes(),0);
 }
});
test('exact supported Node legacy profiles all four; mixed, tampered and unsupported Chrome historical fits refused',()=>{
 for(const a of [combined,...[65,70,75].map(angle=>({type:'fit',mode:'single',angle}))]){
  const raw=legacyNode(model.serialize([...full,a])),f=fixture(raw);assert.equal(f.s.view().legacy,true);assert.equal(f.s.view().legacyProfile,'legacy-node');assert.equal(model.parse(raw).schema,LEGACY_SCHEMA);
 }
 const old=JSON.parse(oldRaw('combined-session.json'));old.snapshot.archive.fit=receiptTable.receipts[70].fit;
 const mixed=JSON.stringify(old);assert.throws(()=>model.parse(mixed),/Canonical/);
 const bad=JSON.parse(oldRaw('combined-session.json'));bad.snapshot.report.fit.rmsDeg+=1e-13;const badRaw=JSON.stringify(bad);assert.throws(()=>model.parse(badRaw),/Canonical/);const f=fixture(badRaw);assert.equal(f.s.view().invalid,true);assert.equal(f.s.view().legacyUnsupported,true);assert.equal(f.s.export(),badRaw);assert.throws(()=>f.s.repairToken(),/forensic-export only/);assert.throws(()=>f.s.replace(model.serialize([]),badRaw,true),/forensic-export only/);assert.equal(f.writes(),0);
 // Discarded 65° fit still must replay under one complete historical profile.
 const events=[...full,{type:'fit',mode:'single',angle:65},{type:'fit',mode:'single',angle:70},combined];
 const x=JSON.parse(legacyNode(model.serialize(events)));x.snapshot.report.fit=receiptTable.legacyChrome.receipts.combined.fit;x.snapshot.archive.fit=receiptTable.legacyChrome.receipts[70].fit;
 assert.throws(()=>model.parse(JSON.stringify(x)),/Canonical/);
});
test('legacy mounted or held state cannot be cleared, moved, silently migrated or graphics-written even after raw export',async()=>{
 for(const name of ['combined-session.json','graphics-held.json']){
  const raw=oldRaw(name),f=lockFixture(raw),h={ok:true},c=createController({model,...f,probe:()=>h.ok});assert.equal(await c.rendered(),true);
  assert.equal(c.view().session.legacy,true);assert.equal(c.view().session.readOnly,true);assert.equal(c.view().canReplace,false);
  assert.equal(c.verifyCurrentForExport({rawDownload:true}),true);assert.equal(c.noteLegacyRawExport(raw),true);
  assert.equal(c.view().canReplace,false);assert.throws(()=>c.importToken(),/terminal/);
  assert.equal(c.dispatch(act('park')).ok,false);h.ok=false;c.loss();assert.equal(f.raw(),raw);assert.equal(f.writes(),0);assert.equal(c.view().writer,false);c.close();
 }
});
test('legacy terminal replacement needs explicit raw export then exact consent, no automatic rewrite or stale export proof',async()=>{
 const raw=oldRaw('terminal-session.json'),f=lockFixture(raw),c=createController({model,...f,probe:()=>true});assert.equal(await c.rendered(),true);
 assert.equal(c.view().session.legacy,true);assert.equal(c.view().canReplace,false);assert.throws(()=>c.importToken(),/Export exact legacy/);
 assert.equal(c.noteLegacyRawExport(raw),false);assert.equal(c.verifyCurrentForExport(),true);assert.equal(c.noteLegacyRawExport(raw),false);
 assert.equal(c.verifyCurrentForExport({rawDownload:true}),true);assert.equal(c.noteLegacyRawExport(raw),true);assert.equal(c.view().canReplace,true);
 const t=c.importToken();assert.equal(c.replace(model.serialize([]),t,false).ok,false);assert.equal(f.raw(),raw);assert.equal(f.writes(),0);
 const t2=c.importToken();assert.equal(c.replace(model.serialize([]),t2,true).ok,true);assert.equal(c.view().session.legacy,false);assert.equal(c.view().session.record.schema,SCHEMA);assert.equal(f.writes(),1);c.close();
 const g=lockFixture(raw),d=createController({model,...g,probe:()=>true});assert.equal(await d.rendered(),true);assert.equal(d.verifyCurrentForExport({rawDownload:true}),true);assert.equal(d.noteLegacyRawExport(raw),true);
 const tok=d.importToken(),external=oldRaw('repair-terminal.json');g.external(external);d.observeStorage({key:KEY,newValue:external});assert.equal(d.replace(model.serialize([]),tok,true).ok,false);assert.equal(g.raw(),external);assert.equal(g.writes(),0);d.close();
});
test('legacy exact terminal near cap and quota/GL faults preserve raw, revoke stale replacement and proof',async()=>{
 const raw=oldRaw('capacity-terminal.json');
 for(const fault of ['quota','graphics']){
  const f=lockFixture(raw),h={ok:true},c=createController({model,...f,probe:()=>h.ok});assert.equal(await c.rendered(),true);assert.equal(c.view().session.snapshot.revision,159);
  assert.equal(c.verifyCurrentForExport({rawDownload:true}),true);assert.equal(c.noteLegacyRawExport(raw),true);const token=c.importToken();
  if(fault==='quota')f.quota(true);else{h.ok=false;c.loss()}
  assert.equal(c.replace(model.serialize([]),token,true).ok,false);assert.equal(f.raw(),raw);assert.equal(f.writes(),0);assert.equal(c.view().writer,false);assert.equal(c.view().canReplace,false);c.close();
 }
});

test('exact Node24-authored V2 fixture all seven histories replays byte-for-byte in this runtime',()=>{
 const b=fs.readFileSync(new URL('./fixtures/equipment-05-04-portable-v2.json',import.meta.url));
 assert.equal(sha(b),'a68a7a22ba6a8a06049f07b44fd756640603f494d90de3e0c70ccb6ef3e22883');
 const f=JSON.parse(b);assert.equal(f.writerRuntime,'v24.24.0');assert.equal(f.receiptTableSHA256,PORTABLE_RECEIPTS.sha256);assert.equal(f.records.length,7);
 for(const x of f.records){assert.equal(sha(Buffer.from(x.raw)),x.sha256);assert.equal(model.serialize(model.parse(x.raw).events),x.raw)}
});

test('oversize observed raw is forensic-only with no parse or reset, even with recognized legacy prefix',async()=>{
 const raw='{"schema":"'+LEGACY_SCHEMA+'","unknown":"'+('x'.repeat(LIMIT.rawChars))+'"}',f=lockFixture(raw),c=createController({model,...f,probe:()=>true});assert.equal(await c.rendered(),true);
 assert.equal(c.view().session.oversize,true);assert.equal(c.view().session.invalid,true);assert.equal(c.view().canReplace,false);assert.equal(c.verifyCurrentForExport({rawDownload:true}),true);assert.equal(c.export(),raw);
 assert.throws(()=>c.importToken({repairInvalid:true}),/forensic-export only/);assert.equal(c.dispatch(act('pick')).ok,false);assert.equal(f.raw(),raw);assert.equal(f.writes(),0);c.close();
});
