import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import zlib from "node:zlib";
import * as M from "../src/lib/equipment/04-04/solver.mjs";
import * as D from "../public/equipment/05-01/solver.mjs";
import {SOURCE,makeStation,actualHandoff,JOURNAL_MAX,terminal,recoveryCost} from "../public/equipment-prototypes/04-04/current/state.mjs";
import {storeSession,acquireLease,KEY,forensicBytes,isLocalStorageMutation} from "../public/equipment-prototypes/04-04/current/session.mjs";
import {makeGeometry,T,POSES,motionProgress,transferSegment,createFrameMotion,mapColor} from "../public/equipment-prototypes/04-04/current/rig.mjs";
const read=p=>fs.readFileSync(new URL(p,import.meta.url)),j=p=>JSON.parse(read(p)),sha=b=>crypto.createHash("sha256").update(b).digest("hex");
const model=read("../public/equipment/04-04/nanoquest.glb"),native=read("../public/simulations/crystal-palace/working-models/04-04.glb.gz");
const input=j("../public/equipment/04-04/example.json"),example=j("../public/equipment/04-04/example-result.json"),prior=j("../public/equipment/05-01/ionmill-input-example.json"),verify=j("../public/equipment/05-01/handoff-verification.json");
const machine=makeStation(M,D,input,example,prior,verify),arr=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),json=b=>JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
const go=(s,...actions)=>actions.reduce((e,a)=>Array.isArray(a)?machine.append(e,...a):machine.append(e,a),s);
const stage=()=>go(machine.make(),"door","load","door"),calculated=()=>go(stage(),"shutter","calculate"),returned=()=>go(calculated(),"shutter","door","retrieve","door");
const consent={confirmed:true,contextReady:()=>true};
function memory(initial=null){let raw=initial,denied=false,writes=0,quota=false;return {getItem(){if(denied)throw Error("read denied");return raw},setItem(k,v){if(quota)throw Error("quota");raw=v;writes++},raw:()=>raw,clearExternal:()=>{raw=null},deny:()=>denied=true,allow:()=>denied=false,quota:()=>quota=true,writes:()=>writes}}
test("all maintained sources, exact solver mirror, historical native and downstream witness pinned",()=>{
 const pins={model:"../public/equipment/04-04/nanoquest.glb",solver:"../src/lib/equipment/04-04/solver.mjs",input:"../public/equipment/04-04/example.json",example:"../public/equipment/04-04/example-result.json",downstream:"../public/equipment/05-01/solver.mjs",downstreamExample:"../public/equipment/05-01/ionmill-input-example.json",downstreamVerification:"../public/equipment/05-01/handoff-verification.json",installed:"../public/simulations/crystal-palace/working-models/04-04.glb.gz"};
 for(const [k,p] of Object.entries(pins))assert.equal(sha(read(p)),SOURCE[k],k);
 assert.deepEqual(read("../public/equipment-prototypes/04-04/current/solver.mjs"),read(pins.solver));assert.equal(sha(zlib.gunzipSync(native)),SOURCE.decoded);
 assert.deepEqual(M.runMill(input,M.defaults),example);
 const initialMapped=D.sample(prior,verify.row),run=D.scan({...D.initial(),sample:initialMapped.value,range:6.5});
 assert.equal(run.result.sampleId,verify.sampleId);assert.equal(run.result.sampleRevision,verify.sampleRevision);
 for(const r of run.result.runs)assert.ok(Math.abs(r.signedStepUm-verify.actualUm)<=verify.toleranceUm);
});
test("all original source names, direct metric nodes, transforms and 15,096 expanded triangles retained",()=>{
 const g=makeGeometry(arr(model)),j=json(model);let nodes=0,mesh=0,tri=0;
 for(const n of j.nodes){
  const o=g.get(n.name);if(n.translation)assert.deepEqual(o.position.toArray(),n.translation);
  if(n.scale)assert.deepEqual(o.scale.toArray(),n.scale);
  if(n.rotation)n.rotation.forEach((v,i)=>assert.ok(Math.abs(o.quaternion.toArray()[i]-v)<1e-7));
  for(const child of n.children??[])assert.equal(g.get(j.nodes[child].name).parent.name,n.name);
 }
 g.root.traverse(x=>{if(x.name){nodes++;if(x.isMesh){mesh++;tri+=x.geometry.attributes.position.count/3}}});
 assert.deepEqual([nodes,mesh,tri],[119,115,15096]);
 assert.equal(g.get("Coupon").parent.name,"Stage_spin");assert.equal(g.get("Stage_spin").parent.name,"Stage_tilt");assert.equal(g.get("Stage_tilt").parent.name,"Door_hinge_pivot");
 assert.equal(g.get("100mm_carrier_retainer").scale.x,.1);assert.equal(g.get("Coupon").scale.x,.01);
 assert.deepEqual(g.get("Coupon").getWorldPosition(new T.Vector3()).toArray(),[-.19,1.1,.22199999999999998]);
 const pivot=g.get("Door_hinge_pivot");pivot.rotation.y=-Math.PI*.64;g.root.updateMatrixWorld(true);
 assert.ok(g.get("Coupon").getWorldPosition(new T.Vector3()).z>.65);
});
test("source front cap is actual first-ray visible from fixed front metric pose",()=>{
 const g=makeGeometry(arr(model)),p=POSES.front,ratio=1.25,cam=new T.OrthographicCamera(-p.width/2,p.width/2,p.width/(2*ratio),-p.width/(2*ratio),.00015,25);
 cam.position.fromArray(p.position);cam.lookAt(new T.Vector3(...p.target));cam.updateMatrixWorld();
 const point=g.get("Front_black_cap").localToWorld(new T.Vector3(0,0,.5)).project(cam),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(point.x,point.y),cam);
 assert.equal(ray.intersectObject(g.root,true)[0].object.name,"Front_black_cap");
});
test("source calculation and same-body original Dektak handoff exact default, map revision distinct from physical",()=>{
 const e=calculated(),s=e.state;assert.deepEqual(s.result,example);assert.deepEqual(s.sample,example.sample);
 assert.equal(s.sample.sampleId,input.sampleId);assert.equal(s.physicalMaterialRevision,0);assert.equal(s.sample.revision,1);assert.equal(s.result.parentRevision,0);
 assert.equal(s.sample.thicknessNm.filter(v=>v===200).length,2048);assert.equal(s.sample.thicknessNm.filter(v=>v===140).length,2048);assert.equal(s.result.meanRemovedNm,30);
 assert.equal(s.handoff.row,32);assert.equal(s.handoff.sampleId,s.sample.sampleId);assert.equal(s.handoff.sampleRevision,1);assert.equal(s.handoff.result.classification,"simulated");
 assert.ok(s.handoff.result.runs.every(q=>Math.abs(q.signedStepUm+.06)<1e-10));assert.deepEqual(s.handoff,actualHandoff(D,JSON.parse(JSON.stringify(s.result))));
 assert.equal(s.flags.physicalMaterialRevisionChanged,false);assert.equal(s.flags.operationQualified,false);assert.equal(s.flags.hardwareControl,false);
 assert.equal(s.flags.measuredMaterialCalibration,false);assert.equal(s.flags.measuredMetrology,false);
 const r=returned();assert.equal(terminal(r.state),true);assert.deepEqual(r.state.result,s.result);assert.deepEqual(r.state.handoff,s.handoff);
});
test("alternate authored geometry uses same maintained solver, no invented map or actual recipe",()=>{
 const e=go(stage(),["pose",1],"shutter","calculate");const r=M.runMill(input,{...M.defaults,angle:45,azimuth:180});assert.deepEqual(e.state.result,r);
 assert.equal(e.state.result.sample.sampleId,input.sampleId);assert.equal(e.state.physicalMaterialRevision,0);assert.equal(e.state.handoff.sampleRevision,1);
 assert.equal(terminal(go(e,"shutter","park","door","retrieve","door").state),true);
});
test("ordered dry guards and no duplicate modeled calculation",()=>{
 const empty=machine.make(),mounted=stage(),r=calculated();assert.throws(()=>go(empty,"load"),/Open/);
 assert.throws(()=>go(empty,"shutter"),/Close/);assert.throws(()=>go(mounted,"calculate"),/Closed/);
 assert.throws(()=>go(go(mounted,["pose",1]),"door"),/Park/);assert.throws(()=>go(go(mounted,"shutter"),"door"),/Park/);
 assert.throws(()=>go(r,"calculate"),/no prior/);assert.throws(()=>go(r,"retrieve"),/Open/);assert.throws(()=>go(go(r,"hold"),"shutter"),/held/);
 assert.throws(()=>go(mounted,["pose",9]),/payload/);assert.throws(()=>go(empty,"vent"),/Malformed/);
});
test("immutable exact replay refuses modified source, state, flags, sample, receiver or sequence",()=>{
 const e=returned();assert.equal(Object.isFrozen(e.state.sample.thicknessNm),true);assert.deepEqual(machine.parse(JSON.stringify(e)),e);
 for(const mutate of [x=>x.state.sample.revision=0,x=>x.state.flags.hardwareControl=true,x=>x.state.result.sample.thicknessNm[0]=9,x=>x.state.handoff.result.sampleId="WRONG",x=>x.source.solver="other",x=>x.journal[1].seq=10]){
  const x=JSON.parse(JSON.stringify(e));mutate(x);assert.throws(()=>machine.parse(JSON.stringify(x)));
 }
});
test("dynamic ordered recovery reserve reaches exact cap from worst held/posed/shutter-mounted state",()=>{
 let e=machine.make();for(let i=0;i<116;i++)e=go(e,"door");
 e=go(e,"door","load","door",["pose",1],"shutter","hold");assert.equal(e.journal.length,122);assert.equal(recoveryCost(e.state),6);
 assert.throws(()=>go(e,"door"),/held/);e=go(e,"release");assert.equal(e.journal.length,123);
 assert.throws(()=>go(e,"hold"),/recovery reserve/);e=go(e,"shutter","park","door","retrieve","door");
 assert.equal(e.journal.length,JOURNAL_MAX);assert.equal(terminal(e.state),true);assert.throws(()=>go(e,"door"),/limit/);
});
test("storage denied read at startup exposes null state and no export or repair; recovered raw exact after allowed reload",()=>{
 const raw=JSON.stringify(calculated()),store=memory(raw);store.deny();const s=storeSession(machine,store);s.acquire();
 assert.equal(s.recoveredEnvelope,null);assert.equal(s.writable,false);assert.equal(s.canExport,false);assert.equal(s.canRepair,false);assert.equal(s.canImport,false);assert.equal(s.storageFault,true);
 assert.throws(()=>s.export(),/unavailable/);assert.throws(()=>s.act("door"),/Read-only/);assert.equal(store.raw(),raw);assert.equal(store.writes(),0);
 store.allow();s.acquire();assert.equal(s.export(),raw);assert.equal(s.recoveredEnvelope.state.custody,"stage");assert.equal(s.writable,true);
});
test("active CAS read refusal or external drift invalidates recovered state, writer and export",()=>{
 const store=memory(JSON.stringify(machine.make())),s=storeSession(machine,store);s.acquire();
 const raw=store.raw(),token=s.beginImport();store.deny();assert.throws(()=>s.prepareImport(token,JSON.stringify(stage()),consent),/Storage hold/);
 assert.equal(s.recoveredEnvelope,null);assert.equal(s.writable,false);assert.equal(s.canExport,false);assert.equal(store.raw(),raw);assert.equal(store.writes(),0);
 store.allow();s.acquire();store.setItem(KEY,"external raw");assert.throws(()=>s.act("door"),/Storage hold/);assert.equal(s.recoveredEnvelope,null);assert.equal(s.canExport,false);assert.equal(store.raw(),"external raw");
});
test("cross-document localStorage.clear key null invalidates recovered custody and writer immediately; unrelated areas ignored",()=>{
 const raw=JSON.stringify(calculated()),storage=memory(raw),differentArea={},s=storeSession(machine,storage);s.acquire();
 assert.equal(isLocalStorageMutation({key:KEY,storageArea:storage},storage),true);
 assert.equal(isLocalStorageMutation({key:null,storageArea:storage},storage),true);
 assert.equal(isLocalStorageMutation({key:null,storageArea:differentArea},storage),false);
 assert.equal(isLocalStorageMutation({key:"other",storageArea:storage},storage),false);
 const token=s.recoveredEnvelope;assert.equal(token.state.custody,"stage");
 storage.clearExternal();if(isLocalStorageMutation({key:null,storageArea:storage},storage))s.external();
 assert.equal(s.recoveredEnvelope,null);assert.equal(s.canExport,false);assert.equal(s.canImport,false);assert.equal(s.canRepair,false);assert.equal(s.writable,false);assert.equal(s.storageFault,true);
 assert.throws(()=>s.export(),/unavailable/);assert.throws(()=>s.act("shutter"),/Read-only/);
 assert.equal(storage.raw(),null);assert.equal(storage.writes(),0);
});
test("export rechecks exact storage without mutation, no stale cached bytes",()=>{
 const stored=JSON.stringify(returned()),store=memory(stored),s=storeSession(machine,store);s.acquire();assert.equal(s.export(),stored);
 store.setItem(KEY,"different raw");assert.throws(()=>s.export(),/Storage hold/);assert.equal(s.recoveredEnvelope,null);assert.equal(s.canExport,false);assert.equal(s.writable,false);assert.equal(store.raw(),"different raw");
});
test("injected quota failure never publishes invented canonical state or overwrites prior raw",()=>{
 const raw=JSON.stringify(machine.make()),store=memory(raw),s=storeSession(machine,store);s.acquire();store.quota();assert.throws(()=>s.act("door"),/Storage hold/);
 assert.equal(store.raw(),raw);assert.equal(store.writes(),0);assert.equal(s.recoveredEnvelope,null);assert.equal(s.writable,false);
});
test("stale asynchronous upload, changed context, lease and duplicate import cannot mutate raw",async()=>{
 const store=memory(),s=storeSession(machine,store);s.acquire();const token=s.beginImport();let release;const waiting=new Promise(r=>release=r);
 const pending=(async()=>s.completeImport(token,await waiting,consent))();s.act("door");s.act("load");const old=s.export();release(JSON.stringify(stage()));await assert.rejects(pending,/station changed/);assert.equal(store.raw(),old);
 s.act("retrieve");s.act("door");let t=s.beginImport();assert.throws(()=>s.prepareImport(t,s.export(),consent),/Duplicate/);
 t=s.beginImport();const p=s.prepareImport(t,JSON.stringify(calculated()),consent);s.lose();s.release();s.restore();s.acquire();assert.throws(()=>s.commitImport(p,consent),/station changed/);
 t=s.beginImport();const q=s.prepareImport(t,JSON.stringify(calculated()),consent);assert.throws(()=>s.commitImport(q,{confirmed:false,contextReady:()=>true}),/confirmation/);
 s.commitImport(q,consent);assert.equal(s.recoveredEnvelope.state.custody,"stage");assert.equal(s.canImport,false);assert.throws(()=>s.beginImport(),/Return coupon/);
 assert.equal(store.raw(),JSON.stringify(calculated()));
});
test("exact forensic UTF16LE includes high and low surrogate, NUL and CRLF; explicit replay repair",()=>{
 const bad="invalid "+String.fromCharCode(0xd800,0,0xdc00,13,10),store=memory(bad),s=storeSession(machine,store);s.acquire();
 assert.equal(s.corrupt,true);assert.equal(s.recoveredEnvelope,null);assert.equal(s.canRepair,true);assert.equal(s.canExport,true);assert.deepEqual(Buffer.from(forensicBytes(s.export())),Buffer.from(bad,"utf16le"));
 const t=s.beginImport(true);assert.throws(()=>s.completeImport(t,"{}",consent));assert.equal(store.raw(),bad);assert.throws(()=>s.completeImport(t,JSON.stringify(calculated()),{confirmed:false,contextReady:()=>true}),/confirmation/);
 s.completeImport(t,JSON.stringify(calculated()),consent);assert.equal(s.corrupt,false);assert.equal(s.export(),JSON.stringify(calculated()));
});
test("unsupported or denied Web Locks remains inspection-only, initial read refusal releases acquired lock",async()=>{
 const s=storeSession(machine,memory());let msg;await acquireLease(s,m=>msg=m,null);assert.match(msg,/unavailable/);assert.equal(s.writable,false);
 await acquireLease(s,m=>msg=m,{request:async(k,o,cb)=>cb(null)});assert.match(msg,/Another/);assert.equal(s.writable,false);
 const store=memory();store.deny();const a=storeSession(machine,store);let exited=false;await acquireLease(a,()=>{},{request:async(k,o,cb)=>{await cb({});exited=true}});await Promise.resolve();assert.equal(exited,true);assert.equal(a.writable,false);
});
test("bounded negative and overrun RAF, generation cancellation and canonical durable raw retained",()=>{
 assert.equal(motionProgress(999.75,1000,650),0);assert.equal(motionProgress(3000,1000,650),1);assert.deepEqual(transferSegment(-1,6),{index:0,fraction:0});assert.deepEqual(transferSegment(2,6),{index:4,fraction:1});
 let cb;const store=memory(),s=storeSession(machine,store);s.acquire();s.act("door");s.act("load");const raw=s.export();
 const f=createFrameMotion({request:x=>{cb=x;return 1},cancel:()=>{},now:()=>1000,available:()=>true});
 let faults=0;f.start(1200,t=>{assert.equal(t,0);throw Error("synthetic draw fault")},()=>assert.fail("settled"),()=>{faults++;s.lose()});
 const stale=cb;cb(999.75);stale(3000);assert.equal(faults,1);assert.equal(f.busy,false);assert.equal(store.raw(),raw);assert.equal(s.recoveredEnvelope.state.custody,"stage");assert.equal(s.writable,false);
 assert.notDeepEqual(mapColor(140),mapColor(200));
});

// Pure EventTarget fixture, not a claim about trusted browser events.
import {createReplacementConsent} from "../public/equipment-prototypes/04-04/current/consent.mjs";
function consentFixture(){
 class Button extends EventTarget{textContent="";focused=false;focus(){this.focused=true}}
 class Dialog extends EventTarget{open=false;shows=0;closes=0;showModal(){this.open=true;this.shows++}close(){this.open=false;this.closes++;this.dispatchEvent(new Event("close"))}}
 const dialog=new Dialog(),title=new Button(),message=new Button(),cancel=new Button(),accept=new Button();
 return {dialog,title,message,cancel,accept,consent:createReplacementConsent({dialog,title,message,cancel,accept})};
}
function trigger(target,trusted=false,type="click"){
 const e=new Event(type,{cancelable:true});if(trusted)Object.defineProperty(e,"isTrusted",{value:true});target.dispatchEvent(e);return e;
}
test("one nonblocking consent at a time, initial negative focus, synthetic affirmative refused",async()=>{
 const f=consentFixture(),p=f.consent.ask();assert(f.dialog.open&&f.cancel.focused&&f.consent.pending);
 trigger(f.accept);assert(f.dialog.open&&f.consent.pending);assert.throws(()=>f.consent.ask(),/Another replacement/);
 trigger(f.accept,true);assert.equal(await p,true);assert.equal(f.dialog.closes,1);assert.equal(f.consent.pending,false);trigger(f.accept,true);assert.equal(f.dialog.closes,1);
});
test("trusted cancel, Escape, external close and lifecycle abort never affirm",async()=>{
 const f=consentFixture();let p=f.consent.ask(true);assert.match(f.title.textContent,/Repair/);assert.match(f.message.textContent,/exact recovery bytes/);
 trigger(f.cancel,true);assert.equal(await p,false);
 p=f.consent.ask();assert(trigger(f.dialog,true,"cancel").defaultPrevented);assert.equal(await p,false);
 p=f.consent.ask();f.dialog.close();assert.equal(await p,false);
 p=f.consent.ask();assert.equal(f.consent.abort(),true);assert.equal(await p,false);assert.equal(f.dialog.open,false);assert.equal(f.consent.pending,false);
});
test("unavailable or failed dialog never authorizes",async()=>{
 const f=consentFixture();f.dialog.showModal=undefined;assert.throws(()=>f.consent.ask(),/unavailable/);
 f.dialog.showModal=()=>{};await assert.rejects(f.consent.ask(),/did not open/);assert.equal(f.consent.pending,false);
 f.dialog.showModal=()=>{throw Error("not allowed")};await assert.rejects(f.consent.ask(),/not allowed/);assert.equal(f.consent.pending,false);
});
test("peer exact storage drift observed while pending consent immediately holds, later trusted affirmative cannot commit",async()=>{
 const before=JSON.stringify(returned()),incoming=JSON.stringify(calculated()),external=JSON.stringify(go(returned(),"door")),store=memory(before),s=storeSession(machine,store),f=consentFixture();s.acquire();
 const prepared=s.prepareImport(s.beginImport(),incoming,consent),p=f.consent.ask();assert(Object.isFrozen(prepared)&&Object.isFrozen(prepared.token));
 store.setItem(KEY,external);assert.equal(store.raw(),external);s.external();
 assert.equal(s.writable,false);assert.equal(s.recoveredEnvelope,null);assert.equal(s.canExport,false);assert.equal(store.raw(),external);
 trigger(f.accept,true);const confirmed=await p;assert.equal(confirmed,true);
 assert.throws(()=>s.commitImport(prepared,{confirmed,contextReady:()=>true}),/station changed/);assert.equal(store.raw(),external);assert.equal(store.writes(),1);
});
test("async cancellation and context/lease change cannot replace; fresh trusted affirmative succeeds",async()=>{
 const before=JSON.stringify(returned()),incoming=JSON.stringify(calculated()),store=memory(before),s=storeSession(machine,store),f=consentFixture();s.acquire();
 let prepared=s.prepareImport(s.beginImport(),incoming,consent),p=f.consent.ask();trigger(f.cancel,true);assert.equal(await p,false);
 assert.throws(()=>s.commitImport(prepared,{confirmed:false,contextReady:()=>true}),/confirmation/);assert.equal(store.raw(),before);
 prepared=s.prepareImport(s.beginImport(),incoming,consent);p=f.consent.ask();s.lose();s.release();trigger(f.accept,true);const confirmed=await p;
 assert.throws(()=>s.commitImport(prepared,{confirmed,contextReady:()=>false}),/rendering context/);
 s.restore();s.acquire();assert.throws(()=>s.commitImport(prepared,{confirmed,contextReady:()=>true}),/station changed/);assert.equal(store.raw(),before);
 prepared=s.prepareImport(s.beginImport(),incoming,consent);p=f.consent.ask();trigger(f.accept,true);s.commitImport(prepared,{confirmed:await p,contextReady:()=>true});
 assert.equal(store.raw(),incoming);assert.equal(store.writes(),1);
});
