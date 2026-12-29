import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../public/vendor/three/three.module.js';
import {initial,apply,serialize,parse,session,settings,profile,raster,measureRaster,capturedPixels,KEY,SAMPLE,LIMIT,SOURCE_SHA,terminal,terminalAction,terminalSteps,heldTerminalOnly,permitted,forensicBytes} from '../public/equipment-prototypes/02-12/current/state.mjs';
import {loadOriginal,decodeOriginal,createRig,command,SOURCE} from '../public/equipment-prototypes/02-12/current/rig.mjs';

const raw=readFileSync(new URL('../public/equipment/02-12/lv100nd.glb',import.meta.url));
const buffer=()=>raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
const sha=b=>createHash('sha256').update(b).digest('hex');
const a=type=>({type});
const fine=deltaUm=>({type:'fine',deltaUm});
const objective=value=>({type:'objective',value});
const light=on=>({type:'light',on});
const stage=(axis,deltaUm)=>({type:'xy',axis,deltaUm});
const boot=[a('pick'),a('seat'),a('coarse'),fine(10),fine(10),fine(10),light(true)];
const full=[...boot,a('capture'),a('coarse'),objective(20),a('coarse'),fine(10),fine(10),fine(10),a('capture'),a('compare')];
const run=(events)=>events.reduce(apply,initial());
const near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<=e,`${a} != ${b}`);
function fixture(raw=null){let actual=raw,writer=true,healthy=true,broken=false,writes=0;const s=session({raw,authority:()=>writer&&healthy,holdAuthority:()=>writer,write:(next,expected)=>{
 if(actual!==expected)throw Error('stale stored bytes');if(broken)throw Error('quota');actual=next;writes++;
 }});return {s,actual:()=>actual,writes:()=>writes,writer:v=>writer=v,healthy:v=>healthy=v,broken:v=>broken=v,external:v=>actual=v}}
test('source and model identity exact, unchanged original computational source',()=>{
 assert.equal(raw.length,SOURCE.bytes);assert.equal(sha(raw),SOURCE_SHA);
 assert.equal(sha(readFileSync(new URL('../public/equipment/02-12/solver.mjs',import.meta.url))),'b37d51f5a4cf7454e51513e40bcbe8b460054794e334f8b33b532ed9eac47c49');
 assert.equal(KEY,'bts.instrument.02-12.inspection.v1');assert.deepEqual(SAMPLE.bodyMm,[26,19,1]);
});
test('one specimen custody, park/center interlock, no silent invalid state',()=>{
 let s=initial();assert.throws(()=>apply(s,a('seat')));assert.throws(()=>apply(s,a('coarse')));
 s=apply(s,a('pick'));assert.throws(()=>apply(s,a('pick')));
 s=apply(s,stage('x',10));assert.throws(()=>apply(s,a('seat')),/center/);
 s=apply(s,stage('x',-10));s=apply(s,a('seat'));assert.equal(s.custody,'seated');
 s=apply(s,a('coarse'));assert.throws(()=>apply(s,a('lift')),/Park/);
 assert.throws(()=>apply(s,objective(20)),/Park/);
 assert.throws(()=>apply(s,fine(-1)),/limit/);
 assert.throws(()=>apply(s,a('capture')),/illumination/);
 s=apply(s,a('coarse'));s=apply(s,a('lift'));s=apply(s,a('return'));assert.equal(s.custody,'tray');
});
test('actual two independent captured raster rows and comparison, same identity and physical scale',()=>{
 const s=run(full),r=s.comparison,p10=s.captures[10],p20=s.captures[20];
 assert.deepEqual(r.pixelPitch,[80,160]);assert.deepEqual(r.physicalPitchUm,[40,40]);assert.deepEqual(r.revisions,[1,2]);
 assert.equal(r.toleranceUm,.5);assert.equal(r.agreesWithinOnePixel,true);assert.deepEqual(r.referenceWithinOnePixel,[true,true]);
 assert.deepEqual(p10.optical.scale.fovUm,[256,160]);assert.deepEqual(p20.optical.scale.fovUm,[128,80]);assert.equal(p10.sample.sampleId,p20.sample.sampleId);assert.equal(p10.sample.sampleRevision,p20.sample.sampleRevision);
 assert.equal(r.measuredPhysical,false);assert.equal(r.calibratedHardware,false);assert.equal(r.operationQualified,false);
 for(const c of [p10,p20]){
  const p=capturedPixels(c),m=measureRaster(profile(c.optical.settings),p);
  assert.equal(p.length,512*320);assert.equal(m.pitchUm,c.optical.measurement.pitchUm);
 }
 assert.notEqual(p10.image.crc32,p20.image.crc32);
});
test('real comparison requires same settings, actual captures, no repeat and defocus reduces original image contrast',()=>{
 let s=run(boot);assert.throws(()=>apply(s,a('compare')));
 const c=apply(s,a('capture'));s=apply(s,fine(10));s=apply(s,a('capture'));assert.ok(s.captures[10].optical.optics.finePatchContrastTransfer<c.captures[10].optical.optics.finePatchContrastTransfer);
 const pair=run(full);assert.throws(()=>apply(pair,a('compare')),/already/);
 const mismatch=run([...full.slice(0,-2),stage('x',10),a('capture')]);
 assert.throws(()=>apply(mismatch,a('compare')),/same XY/);
});
test('canonical exact replay, immutable views and hostile action refusal',()=>{
 const s=serialize(full),q=parse(s);assert.equal(serialize(q.events),s);assert.ok(Object.isFrozen(q.snapshot.captures[20].optical.settings));assert.throws(()=>q.snapshot.captures[20].optical.settings.xUm=9);
 assert.throws(()=>parse(s+'\n'),/canonical/);const p=JSON.parse(s);p.snapshot.custody='tray';assert.throws(()=>parse(JSON.stringify(p)),/replay/);
 let touched=false;assert.throws(()=>apply(initial(),{get type(){touched=true;return 'pick'}}));assert.equal(touched,false);
 assert.throws(()=>apply(initial(),{type:'xy',axis:'x',deltaUm:NaN}));assert.throws(()=>apply(initial(),{type:'light',on:1}));assert.throws(()=>apply(initial(),{type:'objective',value:50}));
});
test('exclusive authority, same raw, stale imports, no write from read-only observer',()=>{
 const f=fixture();assert.equal(f.actual(),null);assert.equal(f.writes(),0);
 f.s.dispatch(a('pick'));const before=f.actual();f.writer(false);
 assert.throws(()=>f.s.dispatch(a('seat')),/Inspection/);assert.equal(f.actual(),before);assert.equal(f.s.lose().raw,before);
 const peer=fixture(before);peer.writer(false);assert.equal(peer.s.export(),before);assert.equal(peer.s.view().readOnly,true);
 f.writer(true);f.s.dispatch(a('seat'));const after=f.actual();assert.throws(()=>f.s.replace(before,before,true),/Stale/);assert.equal(f.actual(),after);
 assert.throws(()=>f.s.replace(before,after,false),/confirmation/);
 assert.throws(()=>f.s.replace(before,after,true),/terminal custody/);assert.equal(f.actual(),after);
 f.s.dispatch(a('lift'));f.s.dispatch(a('return'));const terminalRaw=f.actual();
 f.s.replace(before,terminalRaw,true);assert.equal(f.actual(),before);
});
test('actual session durable hold and failure behavior; explicit recovery never resumes light',()=>{
 const f=fixture();for(const e of boot)f.s.dispatch(e);const before=f.actual(),w=f.writes();
 f.healthy(false);const h=f.s.lose();assert.equal(h.snapshot.hold,true);assert.equal(h.snapshot.light,false);assert.equal(f.writes(),w+1);assert.notEqual(h.raw,before);
 f.healthy(true);assert.throws(()=>f.s.dispatch(a('capture')),/hold/);f.s.dispatch(a('recover'));assert.equal(f.s.view().snapshot.light,false);assert.equal(f.s.view().snapshot.custody,'seated');
 f.broken(true);f.healthy(false);const prior=f.actual();const failed=f.s.lose();assert.equal(failed.failed,true);assert.equal(failed.snapshot.hold,false);assert.equal(f.actual(),prior);
 f.healthy(true);assert.throws(()=>f.s.dispatch(light(true)),/Inspection/);
});
test('invalid or externally changed stored raw is preserved, explicit valid replace only',()=>{
 const f=fixture('corrupt');assert.equal(f.s.view().invalid,true);assert.equal(f.s.export(),'corrupt');assert.throws(()=>f.s.dispatch(a('pick')));
 assert.equal(f.s.view().snapshot,null);assert.throws(()=>f.s.replace(serialize([]),'corrupt',true),/repair token/);
 f.s.replace(serialize([]),'corrupt',true,f.s.repairToken());assert.equal(f.s.view().invalid,false);
 f.external('changed elsewhere');assert.throws(()=>f.s.dispatch(a('pick')),/stale/);assert.equal(f.actual(),'changed elsewhere');assert.equal(f.s.view().failed,true);
});
test('exact binary donor rejects altered content and wrong HTTP, no fallback',async()=>{
 const bad=buffer();new Uint8Array(bad)[bad.byteLength-5]^=1;await assert.rejects(decodeOriginal(T,bad),/integrity/);
 let urls=[];await assert.rejects(loadOriginal(T,async u=>{urls.push(u);return {ok:false}}),/unavailable/);assert.deepEqual(urls,[SOURCE.url]);
});
test('named original geometry and 1:1 specimen motion, working distances, two-detent axis and real body custody',async()=>{
 const model=await decodeOriginal(T,buffer());let nodes=0,meshes=0;model.traverse(o=>{nodes++;if(o.isMesh)meshes++});assert.equal(nodes,71);assert.equal(meshes,68);
 const root=model,rig=createRig(T,root);
 let s=initial();rig.project(s);let p=rig.inspect(s);assert.equal(p.bodyParent,root.name);assert.equal(p.specimenId,'BTS-LV100ND-CARRIER-A');near(p.modelBaseWidthM,.251);near(p.modelBaseDepthM,.386);near(p.stageDatumM,.1895);
 s=run(boot);rig.project(s);p=rig.inspect(s);assert.equal(p.bodyParent,'stage_translation');near(p.workingGapM,.0175);near(p.objectiveAxisM[0],0);near(p.objectiveAxisM[2],.078);
 const prior=p.bodyWorldCenterM;let jog=apply(s,stage('x',10));jog=apply(jog,stage('y',-10));rig.project(jog);const q=rig.inspect(jog);
 near(q.bodyWorldCenterM[0]-prior[0],-10e-6);near(q.bodyWorldCenterM[2]-prior[2],10e-6);
 const twenty=run([...boot,a('coarse'),objective(20),a('coarse'),fine(10),fine(10),fine(10)]);rig.project(twenty);const p20=rig.inspect(twenty);near(p20.workingGapM,.0045);near(p20.objectiveAxisM[0],0);near(p20.objectiveAxisM[2],.078);
 const one=root.getObjectByName('inert_micrometer_coupon');assert.ok(one);
 const back=run([...full,a('coarse'),a('lift'),a('return')]);rig.project(back);assert.equal(one,root.getObjectByName('inert_micrometer_coupon'));assert.equal(rig.inspect(back).bodyParent,root.name);
 let count=0;root.traverse(o=>{if(o.name==='inert_micrometer_coupon')count++});assert.equal(count,1);
});
test('physical named controls dispatch same typed commands and first visible geometry occludes hidden targets',async()=>{
 const root=await decodeOriginal(T,buffer()),rig=createRig(T,root),s=initial();rig.project(s);
 const ray=new T.Raycaster(new T.Vector3(-.5,.121,-.035),new T.Vector3(1,0,0)),hit=rig.hit(ray);assert.equal(hit.kind,'fine');
 assert.deepEqual(command(hit.kind,s,{direction:-1,step:1}),fine(-1));
 const on=new T.Raycaster(new T.Vector3(.067,.065,.3),new T.Vector3(0,0,-1));const h=rig.hit(on);assert.equal(h?.kind,'light');
 assert.deepEqual(command(h.kind,s),light(true));
 assert.deepEqual(command('coupon',s),a('pick'));assert.deepEqual(command('seat',apply(s,a('pick'))),a('seat'));assert.deepEqual(command('objective',s),objective(20));assert.equal(command('solid-housing',s),null);
});

test('canonical dense journal refuses accessor arrays without executing getters',()=>{
 let touched=false;const arr=[a('pick')];Object.defineProperty(arr,'0',{get(){touched=true;return a('pick')}});
 assert.throws(()=>serialize(arr),/dense plain data array/);assert.equal(touched,false);
 assert.throws(()=>serialize(Array(1)),/dense plain data array/);
});
test('source controller one lock, active/passive raw, genuine host-probe loss and stale import token',async()=>{
 const {createController}=await import('../public/equipment-prototypes/02-12/current/controller.mjs');
 let raw=null,count=0,held=false,keyNames=[],aHealth=true,bHealth=true,quota=false;
 const storage={getItem:k=>{assert.equal(k,KEY);return raw},setItem:(k,v)=>{assert.equal(k,KEY);if(quota)throw Error('quota');raw=v;count++}};
 const locks={async request(name,o,fn){keyNames.push(name);assert.equal(o.ifAvailable,true);if(held)return fn(null);held=true;try{return await fn({name})}finally{held=false}}};
 const a=createController({storage,locks,probe:()=>aHealth}),b=createController({storage,locks,probe:()=>bHealth});
 assert.equal(a.view().writer,false);assert.equal(count,0);assert.equal(await a.rendered(),true);assert.equal(await b.rendered(),false);
 assert.ok(a.dispatch({type:'pick'}).ok);const before=raw;assert.equal(b.refresh().session.raw,before);assert.equal(b.dispatch({type:'seat'}).ok,false);assert.equal(raw,before);
 assert.throws(()=>a.importToken(),/terminal custody/);
 assert.ok(a.dispatch({type:'return'}).ok);const token=a.importToken();assert.ok(a.dispatch({type:'pick'}).ok);
 assert.ok(a.dispatch({type:'seat'}).ok);assert.equal(a.replace(before,token,true).ok,false);
 aHealth=false;assert.equal(a.dispatch({type:'coarse'}).ok,false);assert.equal(parse(raw).snapshot.hold,true);assert.equal(parse(raw).snapshot.custody,'seated');
 await new Promise(r=>setTimeout(r,0));assert.equal(await b.retry(),true);assert.equal(b.view().session.raw,raw);assert.equal(b.dispatch({type:'capture'}).ok,false);
 assert.ok(b.dispatch({type:'recover'}).ok);assert.ok(b.dispatch({type:'light',on:true}).ok);
 quota=true;bHealth=false;const prior=raw;b.loss();assert.equal(b.view().session.failed,true);assert.equal(raw,prior);bHealth=true;assert.equal(await b.rendered(),false);assert.equal(await b.retry(),false);
 assert.ok(keyNames.every(k=>k===KEY));a.close();b.close();
});
test('controller unsupported locks or source not observed cannot write',async()=>{
 const {createController}=await import('../public/equipment-prototypes/02-12/current/controller.mjs');
 let reads=0,writes=0,healthy=false;const c=createController({storage:{getItem:()=>{reads++;return null},setItem:()=>writes++},locks:null,probe:()=>healthy});
 assert.equal(await c.rendered(),false);assert.equal(c.dispatch({type:'pick'}).ok,false);healthy=true;
 assert.equal(await c.rendered(),false);assert.equal(c.view().writer,false);assert.equal(c.dispatch({type:'pick'}).ok,false);assert.equal(writes,0);assert.ok(reads>=1);c.close();
});

test('near-capacity approached illuminated specimen always reaches terminal and preserves future hold/recover',()=>{
 const f=fixture();for(const e of [...boot,stage('x',30),stage('y',-30),stage('y',1)])f.s.dispatch(e);
 let i=0;while(true){try{f.s.dispatch({type:'intensity',percent:i++%2?100:110})}catch(e){assert.match(e.message,/reserved/);break}}
 let s=f.s.view().snapshot;assert.ok(s.light&&s.custody==='seated'&&!terminal(s));assert.equal(LIMIT.events-s.revision,terminalSteps(s)+2);
 const prior=f.actual();assert.throws(()=>f.s.dispatch(a('capture')),/reserved/);assert.equal(f.actual(),prior);
 assert.equal(permitted(s,{type:'light',on:false}),true);assert.throws(()=>f.s.replace(serialize([]),prior,true),/terminal custody/);
 while(!terminal(s)){const n=terminalAction(s);assert.ok(n&&permitted(s,n));f.s.dispatch(n);s=f.s.view().snapshot}
 assert.equal(s.revision,LIMIT.events-2);assert.equal(s.custody,'tray');
 f.healthy(false);assert.ok(f.s.lose().snapshot.hold);f.healthy(true);f.s.dispatch(a('recover'));
 assert.equal(f.s.view().snapshot.revision,LIMIT.events);assert.ok(terminal(f.s.view().snapshot));
 const ended=f.actual();f.healthy(false);assert.equal(f.s.lose().raw,ended);f.healthy(true);assert.throws(()=>f.s.dispatch(a('pick')),/exhausted/);
 f.s.replace(serialize([]),ended,true);assert.ok(terminal(f.s.view().snapshot));
});
test('low-budget held terminal path retains hold through repeated genuine loss',()=>{
 const f=fixture();for(const e of [...boot,stage('x',30),stage('x',-1),stage('y',30)])f.s.dispatch(e);
 let i=0;while(true){try{f.s.dispatch({type:'intensity',percent:i++%2?100:110})}catch(e){assert.match(e.message,/reserved/);break}}
 f.healthy(false);const raw=f.s.lose().raw;f.healthy(true);let s=f.s.view().snapshot;
 if(!heldTerminalOnly(s)){f.s.dispatch(a('recover'));f.healthy(false);f.s.lose();f.healthy(true);s=f.s.view().snapshot}
 assert.ok(heldTerminalOnly(s));assert.equal(s.light,false);assert.equal(s.custody,'seated');
 assert.throws(()=>f.s.dispatch(a('recover')),/ordered terminal custody/);assert.throws(()=>f.s.dispatch(a('return')),/hold/);
 assert.throws(()=>f.s.replace(serialize([]),f.actual(),true),/terminal custody/);
 while(terminalSteps(s)>0){
  const n=terminalAction(s);assert.ok(permitted(s,n));f.s.dispatch(n);s=f.s.view().snapshot;assert.ok(s.hold);
  const previous=f.actual();f.healthy(false);assert.equal(f.s.lose().raw,previous);f.healthy(true);
 }
 assert.equal(s.custody,'tray');assert.equal(s.xUm,0);assert.equal(s.yUm,0);assert.ok(s.hold);
 f.s.dispatch(a('recover'));assert.ok(terminal(f.s.view().snapshot));assert.ok(f.s.view().snapshot.revision<=LIMIT.events);
 assert.equal(parse(f.actual()).snapshot.custody,'tray');assert.notEqual(f.actual(),raw);
});
test('parked objective requires centered XY; replacement restores validated pose only from terminal',()=>{
 const f=fixture();f.s.dispatch(stage('x',30));const offset=f.actual();
 assert.throws(()=>f.s.dispatch(objective(20)),/center/);assert.equal(f.actual(),offset);
 assert.throws(()=>f.s.replace(serialize(boot),offset,true),/terminal custody/);
 f.s.dispatch(stage('x',-30));const parked=f.actual();const source=serialize(boot);
 f.s.replace(source,parked,true);assert.equal(f.actual(),source);assert.equal(f.s.view().snapshot.custody,'seated');
 const active=f.actual();assert.throws(()=>f.s.replace(serialize([]),active,true),/terminal custody/);
 assert.equal(f.actual(),active);assert.equal(f.s.view().snapshot.light,true);
});
test('exact invalid NUL lone surrogate CRLF forensic bytes and explicit repair',()=>{
 const corrupt=String.fromCharCode(120,0,0xd800,13,10,0xdfff),f=fixture(corrupt);
 assert.equal(f.s.view().snapshot,null);assert.equal(f.s.view().record,null);assert.equal(f.s.view().rawKnown,true);
 assert.deepEqual(Array.from(forensicBytes(corrupt)),[120,0,0,0,0,216,13,0,10,0,255,223]);
 assert.throws(()=>f.s.replace(serialize([]),corrupt,true),/repair token/);
 const first=f.s.repairToken(),second=f.s.repairToken();
 assert.throws(()=>f.s.replace(serialize([]),corrupt,true,first),/repair token/);assert.equal(f.actual(),corrupt);
 f.s.replace(serialize([]),corrupt,true,second);assert.ok(terminal(f.s.view().snapshot));assert.equal(f.writes(),1);
});
test('controller denied initial or active consent-CAS reads suppress current state and release without writes',async()=>{
 const {createController}=await import('../public/equipment-prototypes/02-12/current/controller.mjs');
 let actual=serialize([]),deny=true,writer=false,writes=0;
 const storage={getItem(){if(deny)throw Error('denied');return actual},setItem(k,v){writes++;actual=v}};
 const locks={async request(name,o,fn){if(writer)return fn(null);writer=true;try{return await fn({name})}finally{writer=false}}};
 const c=createController({storage,locks,probe:()=>true});
 assert.equal(c.view().session.unknown,true);assert.equal(c.view().session.snapshot,null);assert.equal(c.export(),null);
 assert.equal(await c.rendered(),false);assert.equal(c.view().writer,false);assert.equal(writes,0);c.close();
 deny=false;const d=createController({storage,locks,probe:()=>true});assert.equal(await d.rendered(),true);
 const prior=actual,token=d.importToken();deny=true;const result=d.replace(serialize(boot),token,true);
 assert.equal(result.ok,false);assert.equal(d.view().writer,false);assert.equal(d.view().lease,false);assert.match(d.view().fault,/read unavailable/);
 assert.equal(d.view().session.snapshot,null);assert.equal(d.view().session.record,null);assert.equal(d.view().session.unknown,true);assert.equal(d.export(),prior);assert.equal(actual,prior);assert.equal(writes,0);
 deny=false;await new Promise(r=>setTimeout(r,0));const p=createController({storage,locks,probe:()=>true});assert.equal(await p.rendered(),true);assert.equal(p.export(),prior);assert.ok(terminal(p.view().session.snapshot));p.close();d.close();
});
test('controller invalid repair consent separately explicit, identity-bound, cancelled, one-use and stale CAS',async()=>{
 const {createController}=await import('../public/equipment-prototypes/02-12/current/controller.mjs');let actual=String.fromCharCode(0,0xd800,13,10),writes=0;
 const storage={getItem:()=>actual,setItem:(k,v)=>{actual=v;writes++}};
 const locks={request:(n,o,cb)=>cb({name:n})};
 const c=createController({storage,locks,probe:()=>true});assert.equal(await c.rendered(),true);
 assert.equal(c.view().session.snapshot,null);assert.throws(()=>c.importToken(),/acknowledgment/);
 let t=c.importToken({repairInvalid:true});assert.equal(c.tokenValid(t),true);
 assert.equal(c.replace(serialize([]),{...t},true).ok,false);assert.equal(writes,0);
 c.cancelConsent();assert.equal(c.replace(serialize([]),t,true).ok,false);
 t=c.importToken({repairInvalid:true});const q=actual;assert.equal(c.replace(serialize([]),t,false).ok,false);assert.equal(actual,q);assert.equal(writes,0);
 t=c.importToken({repairInvalid:true});assert.equal(c.replace(serialize([]),t,true).ok,true);assert.equal(writes,1);
 assert.equal(c.replace(serialize(boot),t,true).ok,false);assert.equal(writes,1);
 t=c.importToken();actual='changed outside';assert.equal(c.replace(serialize(boot),t,true).ok,false);assert.equal(c.view().writer,false);assert.equal(actual,'changed outside');assert.equal(writes,1);c.close();
});
