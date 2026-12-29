import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import * as solver from "../public/equipment/03-03/current/solver.mjs";
import {SOURCE,makeStation,JOURNAL_MAX,terminal} from "../public/equipment/03-03/current/state.mjs";
import {KEY,storeSession,forensicBytes,acquireLease} from "../public/equipment/03-03/current/session.mjs";
import {createReplacementConsent} from "../public/equipment/03-03/current/consent.mjs";
const data=p=>readFileSync(new URL("../"+p,import.meta.url));
const map=JSON.parse(data("public/equipment/03-03/demo-rate-map.json"));
const machine=makeStation(solver,map);
const H=b=>createHash("sha256").update(b).digest("hex");
const setup=(value=null)=>{let raw=value,failRead=false,failWrite=false;let writes=0;const storage={getItem(){if(failRead)throw Error("read");return raw},setItem(k,v){if(failWrite)throw Error("write");raw=v;writes++}};return {storage,get raw(){return raw},get writes(){return writes},external(v){raw=v},denyRead(){failRead=true},denyWrite(){failWrite=true}}};
const walk=(...types)=>types.reduce((e,t)=>machine.append(e,...(Array.isArray(t)?t:[t])),machine.make());
test("immutable frozen source assets and exact solver copy",()=>{
 const refs={geometry:"public/equipment/03-03/model-source.json",gltf:"public/equipment/03-03/pvd75.gltf",map:"public/equipment/03-03/demo-rate-map.json",solver:"src/lib/equipment/03-03/solver.mjs",installed:"public/simulations/crystal-palace/working-models/03-03.glb.gz"};
 for(const [k,p] of Object.entries(refs))assert.equal(H(data(p)),SOURCE[k]);
 assert.deepEqual(data("public/equipment/03-03/current/solver.mjs"),data(refs.solver));assert.deepEqual(map,solver.exampleCalibration());
 const source=JSON.parse(data(refs.geometry)),gltf=JSON.parse(data(refs.gltf));assert.equal(source.nodes.length,gltf.nodes.length);assert.deepEqual(new Set(source.nodes.map(n=>n.name)),new Set(gltf.nodes.map(n=>n.name)));
 for(const n of ["door_pivot","stage_pivot","shutter_pivot","sample_wafer","door_handle","emergency_stop","target_face_0","qcm_sensor","pressure_gauge_body"])assert(gltf.nodes.some(x=>x.name===n));
});
test("same body transfer, shutter dry motion, rotation and synthetic solver ratio; never material mutation",()=>{
 let e=walk("door","shutter","shutter","transfer",["rotate",90],"door","compare");
 assert.equal(e.state.custody,"stage");assert.equal(e.state.bodyId,"WITNESS-001");assert.equal(e.state.materialRevision,0);assert.equal(e.state.angle,90);
 assert.equal(e.state.result.short.center_nm,60);assert.equal(e.state.result.long.center_nm,120);assert.equal(e.state.result.centerRatio,2);
 assert.equal(e.state.result.flags.physicalDeposition,false);assert.equal(e.state.result.flags.measuredCalibration,false);assert.equal(e.state.result.flags.operationQualified,false);
 assert.equal(e.state.result.short.stress,null);assert(Object.isFrozen(e.state.result));assert(Object.isFrozen(e.journal));
 assert.deepEqual(machine.parse(JSON.stringify(e)),e);
 e=machine.append(e,"recover");assert(terminal(e.state));assert.equal(e.state.bodyId,"WITNESS-001");assert.equal(e.state.result.centerRatio,2);
});
test("missing map, wrong custody, unsafe dry control transitions and malformed payload refused",()=>{
 assert.throws(()=>walk("transfer"),/Open door/);assert.throws(()=>walk("compare"),/Close occupied/);assert.throws(()=>walk("door","shutter","door"),/Park inspection/);
 assert.throws(()=>walk("door","transfer","shutter"),/empty/);
 assert.throws(()=>walk(["map","missing"],"door","transfer","door","compare"),/Missing matching rate/);
 assert.throws(()=>walk("door","transfer",["rotate",NaN]),/payload/);
 assert.throws(()=>walk("stop","door"),/held/);
});
test("deterministic replay rejects changed state, source and event payloads",()=>{
 const e=walk("door","transfer","door","compare"),raw=JSON.stringify(e);
 let x=JSON.parse(raw);x.state.materialRevision=1;assert.throws(()=>machine.parse(JSON.stringify(x)),/replay mismatch/);
 x=JSON.parse(raw);x.source.map="bad";assert.throws(()=>machine.parse(JSON.stringify(x)),/source mismatch/);
 x=JSON.parse(raw);x.journal[1].seq=1;assert.throws(()=>machine.parse(JSON.stringify(x)),/Sequence mismatch/);
 x=JSON.parse(raw);x.journal[2].payload={bad:true};assert.throws(()=>machine.parse(JSON.stringify(x)),/payload/);
});
test("recovery budget across repeated hold/recover cycles and last event",()=>{
 let e=machine.make();for(let i=0;i<62;i++){e=machine.append(e,"stop");e=machine.append(e,"recover")}
 assert.equal(e.journal.length,124);
 e=machine.append(e,"door");e=machine.append(e,"transfer");e=machine.append(e,"stop");
 assert.equal(e.journal.length,127);assert.throws(()=>machine.append(e,"door"),/held/);
 e=machine.append(e,"recover");assert.equal(e.journal.length,JOURNAL_MAX);assert(terminal(e.state));
 assert.throws(()=>machine.append(e,"stop"),/Journal limit/);
 let e2=machine.make();for(let i=0;i<126;i++)e2=machine.append(e2,"door");
 e2=machine.append(e2,"door");assert.throws(()=>machine.append(e2,"stop"),/Recovery event reserved/);
 assert(terminal(machine.append(e2,"recover").state));
});
test("writer required, context loss and storage change fail closed",()=>{
 const x=setup(),s=storeSession(machine,x.storage);
 assert.throws(()=>s.act("door"),/Read-only/);assert.equal(x.writes,0);s.acquire();s.act("door");
 s.lose();assert.throws(()=>s.act("transfer"),/Read-only/);s.restore();s.act("transfer");
 s.release();assert.throws(()=>s.act("door"),/Read-only/);s.acquire();x.external("different");assert.throws(()=>s.act("door"),/Storage changed/);
 assert.equal(x.raw,"different");assert.equal(s.writable,false);
});
test("failed storage reads/writes do not authorize a new state",()=>{
 let x=setup();x.denyRead();let s=storeSession(machine,x.storage);s.acquire();assert.equal(s.writable,false);assert.throws(()=>s.export());
 x=setup();s=storeSession(machine,x.storage);s.acquire();const head=s.envelope;x.denyWrite();assert.throws(()=>s.act("door"),/Storage hold/);assert.equal(s.envelope,head);assert.equal(x.raw,null);assert.equal(s.writable,false);
});
test("single writer lease denied when peer holds, fallback inspection only",async()=>{
 const x=setup(),s=storeSession(machine,x.storage);let status="";
 const release=await acquireLease(s,m=>status=m,{request:async(k,opt,cb)=>{assert.equal(k,KEY);assert.equal(opt.ifAvailable,true);await cb(null);}});
 assert.match(status,/Another station tab/);assert.equal(s.writable,false);release();
 const release2=await acquireLease(s,m=>status=m,null);assert.match(status,/unavailable/);release2();
});
test("import token captured before async read invalidated by state, lease, graphics, storage epoch",()=>{
 const imported=JSON.stringify(walk("door","transfer","door","compare","recover"));
 for(const perturb of [
  s=>{s.act("door");s.act("recover")},
  s=>{s.release();s.acquire()},
  s=>{s.lose();s.restore()},
  s=>s.external()
 ]){
  const x=setup(),s=storeSession(machine,x.storage);s.acquire();const token=s.beginImport();perturb(s);const raw=x.raw;
  assert.throws(()=>s.prepareImport(token,imported,{contextReady:()=>true}),/Import canceled/);assert.equal(x.raw,raw);
 }
});
test("post-consent stale preparation, nonterminal current custody and confirmation rejection",()=>{
 const raw=JSON.stringify(walk("door","transfer","door","compare","recover")),x=setup(),s=storeSession(machine,x.storage);s.acquire();
 const p=s.prepareImport(s.beginImport(),raw,{contextReady:()=>true});s.act("door");s.act("recover");const before=x.raw;
 assert.throws(()=>s.commitImport(p,{confirmed:true,contextReady:()=>true}),/Import canceled/);assert.equal(x.raw,before);
 s.act("door");assert.throws(()=>s.beginImport(),/Return coupon/);s.act("recover");
 const p2=s.prepareImport(s.beginImport(),raw,{contextReady:()=>true});assert.throws(()=>s.commitImport(p2,{confirmed:false,contextReady:()=>true}),/confirmation/);
 assert.throws(()=>s.commitImport(p2,{confirmed:true,contextReady:()=>false}),/rendering context/);
 s.commitImport(p2,{confirmed:true,contextReady:()=>true});assert.equal(x.raw,raw);assert.equal(s.envelope.state.result.centerRatio,2);
 assert.throws(()=>s.commitImport(p2,{confirmed:true,contextReady:()=>true}),/Validated replacement/);
});
test("corrupt raw exact UTF-16LE export including unpaired surrogates, explicitly confirmed repair",()=>{
 const corrupt="  broken\uD800\u0000\r\n";const x=setup(corrupt),s=storeSession(machine,x.storage);s.acquire();
 assert.equal(s.corrupt,true);assert.equal(s.writable,false);assert.equal(s.exportRaw(),corrupt);
 const bytes=forensicBytes(s.exportRaw()),view=new DataView(bytes.buffer);assert.equal(bytes.length,corrupt.length*2);
 for(let i=0;i<corrupt.length;i++)assert.equal(view.getUint16(i*2,true),corrupt.charCodeAt(i));
 assert.throws(()=>s.beginImport(),/Return coupon/);const p=s.prepareImport(s.beginImport(true),JSON.stringify(machine.make()),{contextReady:()=>true});
 assert.throws(()=>s.commitImport(p,{confirmed:false,contextReady:()=>true}),/confirmation/);assert.equal(x.raw,corrupt);
 s.commitImport(p,{confirmed:true,contextReady:()=>true});assert.equal(s.corrupt,false);assert.equal(x.writes,1);assert(terminal(s.envelope.state));
 const y=setup();const empty=storeSession(machine,y.storage);assert.equal(empty.hasStoredRaw,false);assert.throws(()=>empty.exportRaw(),/No stored/);
});
test("repair authority/raw cannot drift before consent",()=>{
 const x=setup("bad"),s=storeSession(machine,x.storage);s.acquire();const p=s.prepareImport(s.beginImport(true),JSON.stringify(machine.make()),{contextReady:()=>true});x.external("different bad");
 assert.throws(()=>s.commitImport(p,{confirmed:true,contextReady:()=>true}),/Storage changed/);assert.equal(x.raw,"different bad");assert.equal(x.writes,0);
});
test("actual vendor Three decoded source geometry retains named parent and local metre transforms",async()=>{
 const source=JSON.parse(data("public/equipment/03-03/model-source.json")),gltf=JSON.parse(data("public/equipment/03-03/pvd75.gltf"));
 // Resolve the same browser import-map entries into Node file URLs, no renderer emulation.
 const base=new URL("../public/vendor/three/",import.meta.url);
 const raw=data("public/equipment/03-03/current/rig.mjs").toString().replace('"three"',JSON.stringify(new URL("three.module.js",base).href)).replace('"three/addons/controls/OrbitControls.js"',JSON.stringify(new URL("OrbitControls.js",base).href));
 const {decodeModel}=await import("data:text/javascript;base64,"+Buffer.from(raw).toString("base64"));
 const {model,byName}=decodeModel(gltf,source);
 assert.equal(byName.size,162);assert.equal(model.children.length,142);
 for(const spec of source.nodes){
  const o=byName.get(spec.name);assert.deepEqual(o.position.toArray(),spec.position);assert.deepEqual(o.scale.toArray(),spec.scale);
  assert.equal(o.parent.name,spec.parent||"frozen-03-03");
  if(spec.shape!==null){assert(o.isMesh);assert(o.geometry.attributes.position.count>0);assert(o.geometry.index.count>0);}
 }
 const wafer=byName.get("sample_wafer");assert.equal(wafer.parent.name,"stage_pivot");assert.equal(wafer.scale.x,.1);
 assert.equal(byName.get("base_plinth").scale.x,1.194);assert.equal(byName.get("top_header").position.y,1.855);
});

// A pure EventTarget fixture, not browser evidence. The trusted flag exercises the
// handler branch; real trusted pointer/keyboard/Escape events belong to browser QA.
function consentFixture(){
 class Button extends EventTarget {textContent="";focused=false;focus(){this.focused=true}}
 class Dialog extends EventTarget {
  open=false;shows=0;closes=0;
  showModal(){this.open=true;this.shows++}
  close(){this.open=false;this.closes++;this.dispatchEvent(new Event("close"))}
 }
 const dialog=new Dialog(),title=new Button(),message=new Button(),cancel=new Button(),accept=new Button();
 return {dialog,title,message,cancel,accept,consent:createReplacementConsent({dialog,title,message,cancel,accept})};
}
function trigger(target,trusted=false,type="click"){
 const event=new Event(type,{cancelable:true});
 if(trusted)Object.defineProperty(event,"isTrusted",{value:true});
 target.dispatchEvent(event);return event;
}
test("pending explicit consent rejects overlapping requests and synthetic affirmative",async()=>{
 const f=consentFixture(),p=f.consent.ask();assert(f.dialog.open&&f.cancel.focused&&f.consent.pending);
 trigger(f.accept);assert(f.dialog.open&&f.consent.pending);
 assert.throws(()=>f.consent.ask(),/Another replacement/);
 trigger(f.accept,true);assert.equal(await p,true);assert.equal(f.dialog.closes,1);assert.equal(f.consent.pending,false);
 trigger(f.accept,true);assert.equal(f.dialog.closes,1);
});
test("trusted cancel, Escape, external close and lifecycle abort never affirm",async()=>{
 const f=consentFixture();let p=f.consent.ask(true);
 assert.match(f.title.textContent,/Repair/);assert.match(f.message.textContent,/exact recovery bytes/);assert.match(f.accept.textContent,/Repair/);
 trigger(f.cancel,true);assert.equal(await p,false);
 p=f.consent.ask();assert(trigger(f.dialog,true,"cancel").defaultPrevented);assert.equal(await p,false);
 p=f.consent.ask();f.dialog.close();assert.equal(await p,false);
 p=f.consent.ask();f.consent.abort();assert.equal(await p,false);
 assert.equal(f.consent.pending,false);assert.equal(f.dialog.open,false);
});
test("unavailable or failed modal cannot authorize or leave a pending request",async()=>{
 const f=consentFixture();f.dialog.showModal=undefined;assert.throws(()=>f.consent.ask(),/unavailable/);
 f.dialog.showModal=()=>{};await assert.rejects(f.consent.ask(),/did not open/);assert.equal(f.consent.pending,false);
 f.dialog.showModal=()=>{throw Error("not allowed")};await assert.rejects(f.consent.ask(),/not allowed/);assert.equal(f.consent.pending,false);
});
test("peer drift observed during asynchronous consent invalidates the prepared replay",async()=>{
 const x=setup(),s=storeSession(machine,x.storage),f=consentFixture();s.acquire();s.act("door");s.act("recover");
 const incoming=JSON.stringify(walk("door","transfer","door","compare","recover")),external=JSON.stringify(walk(["map","missing"],"door","recover"));
 const prepared=s.prepareImport(s.beginImport(),incoming,{contextReady:()=>true}),pending=f.consent.ask();
 assert(Object.isFrozen(prepared)&&Object.isFrozen(prepared.token));x.external(external);s.external();
 assert.equal(s.writable,false);trigger(f.accept,true);
 assert.throws(()=>s.commitImport(prepared,{confirmed:undefined,contextReady:()=>true}),/confirmation/);
 const confirmed=await pending;assert.equal(confirmed,true);
 assert.throws(()=>s.commitImport(prepared,{confirmed,contextReady:()=>true}),/Import canceled/);assert.equal(x.raw,external);assert.equal(x.writes,2);
});
test("async negative and context/lease-loss decisions retain exact raw; fresh affirmative may restore",async()=>{
 const x=setup(),s=storeSession(machine,x.storage),f=consentFixture();s.acquire();s.act("door");s.act("recover");
 const incoming=JSON.stringify(walk("door","transfer","door","compare","recover")),before=x.raw;
 let prepared=s.prepareImport(s.beginImport(),incoming,{contextReady:()=>true}),p=f.consent.ask();
 trigger(f.cancel,true);let confirmed=await p;assert.equal(confirmed,false);
 assert.throws(()=>s.commitImport(prepared,{confirmed,contextReady:()=>true}),/confirmation/);assert.equal(x.raw,before);
 prepared=s.prepareImport(s.beginImport(),incoming,{contextReady:()=>true});p=f.consent.ask();s.lose();s.release();trigger(f.accept,true);confirmed=await p;
 assert.throws(()=>s.commitImport(prepared,{confirmed,contextReady:()=>false}),/rendering context/);
 s.restore();s.acquire();assert.throws(()=>s.commitImport(prepared,{confirmed,contextReady:()=>true}),/Import canceled/);assert.equal(x.raw,before);
 prepared=s.prepareImport(s.beginImport(),incoming,{contextReady:()=>true});p=f.consent.ask();trigger(f.accept,true);confirmed=await p;
 s.commitImport(prepared,{confirmed,contextReady:()=>true});assert.equal(x.raw,incoming);
});
