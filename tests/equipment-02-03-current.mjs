import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import zlib from "node:zlib";
import crypto from "node:crypto";
import {EXAMPLE,expose,verify} from "../public/equipment/02-03/solver.mjs";
import {makeStation,SOURCE,recoveryCost,terminal,JOURNAL_MAX} from "../public/equipment-prototypes/02-03/current/state.mjs";
import {storeSession,acquireLease,KEY,forensicBytes} from "../public/equipment-prototypes/02-03/current/session.mjs";
import {makeGeometry,T} from "../public/equipment-prototypes/02-03/current/rig.mjs";
const machine=makeStation(expose,EXAMPLE);
const flow=["window","mount","vacuum","aid","window","register","calculate"];
const ready=()=>flow.reduce((e,t)=>machine.append(e,t),machine.make());
const arr=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const hash=b=>crypto.createHash("sha256").update(b).digest("hex");
const gltf=fs.readFileSync(new URL("../public/equipment/02-03/mla150.gltf",import.meta.url));
const compressed=fs.readFileSync(new URL("../public/simulations/crystal-palace/working-models/02-03.glb.gz",import.meta.url));
const glb=zlib.gunzipSync(compressed);
test("all actual pinned sources and maintained solver",()=>{
 assert.equal(hash(gltf),SOURCE.model);assert.equal(hash(compressed),SOURCE.installed);assert.equal(hash(glb),SOURCE.decoded);
 assert.equal(hash(fs.readFileSync(new URL("../public/equipment/02-03/solver.mjs",import.meta.url))),SOURCE.solver);assert.ok(verify().every(v=>v.pass));
});
test("geometry retains original hierarchy, same-body coupon, exact compatible native details",()=>{
 const {root,n,extra}=makeGeometry(arr(gltf),arr(glb));
 const authored=JSON.parse(gltf);
 for(const source of authored.nodes){
  const x=n(source.name);if(source.translation)assert.deepEqual(x.position.toArray(),source.translation);
  if(source.scale)assert.deepEqual(x.scale.toArray(),source.scale);
 }
 assert.equal(extra.length,20);assert.equal(new Set(extra).size,20);
 assert.equal(n("coupon").parent.name,"stage");assert.equal(n("coupon_surface").parent.name,"coupon");
 assert.equal(n("rail_inner_-032").parent.name,"working_area");assert.equal(n("clamp_pin_-014").parent.name,"stage");
 const json=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)));
 root.updateMatrixWorld(true);
 for(const name of extra){
  const source=json.nodes.find(x=>x.name===name);const expected=new T.Matrix4().makeTranslation(0,0,1.15).multiply(new T.Matrix4().fromArray(source.matrix));
  for(let i=0;i<16;i++)assert.ok(Math.abs(n(name).matrixWorld.elements[i]-expected.elements[i])<1e-7,name);
 }
 let triangles=0;root.traverse(x=>{if(x.isMesh&&!x.userData.inferredInstalledDetail)triangles+=x.geometry.index.count/3});assert.equal(triangles,7056);
});
test("verified workpiece custody; prediction identical without changing material revision",()=>{
 const e=ready(),s=e.state;
 assert.equal(s.custody,"chuck");assert.equal(s.vacuum,true);assert.equal(s.window,false);assert.equal(s.aid,false);
 assert.deepEqual(s.result.prediction,expose(EXAMPLE));assert.equal(s.job.parentRevision,0);
 assert.equal(s.result.prediction.revision,1);assert.equal(s.result.flags.materialRevisionChanged,false);
 assert.equal(s.result.flags.physicalMetrology,false);assert.equal(s.result.flags.actualOpticalExposure,false);
 assert.equal(s.result.flags.operationQualified,false);assert.equal(s.result.flags.calibrated,false);
});
test("dose and second stripe inputs use source solver; overlay changes invalidate registration",()=>{
 let e=machine.make();
 for(const [name,value] of [["dose_mJ_cm2",40],["offset_um",4],["overlay_um",3]])e=machine.append(e,"set",{name,value});
 for(const t of flow)e=machine.append(e,t);
 assert.deepEqual(e.state.result.prediction,expose({...EXAMPLE,dose_mJ_cm2:40,offset_um:4,overlay_um:3}));
 e=machine.append(e,"set",{name:"overlay_um",value:2});assert.equal(e.state.registered,null);assert.equal(e.state.result,null);
 assert.throws(()=>machine.append(e,"calculate"),/Register/);
});
test("reject unregistered, premature closure, vacuum and invalid command without mutation",()=>{
 const e=machine.make();for(const t of ["mount","vacuum","aid","register","calculate","retrieve","reset"])assert.throws(()=>machine.append(e,t));
 const open=machine.append(e,"window"),mounted=machine.append(open,"mount");
 assert.throws(()=>machine.append(mounted,"window"),/Clamp/);
 assert.throws(()=>machine.append(mounted,"aid"),/Hold/);
 for(const value of [NaN,Infinity,-21,21,"4"])assert.throws(()=>machine.append(e,"set",{name:"offset_um",value}));
 assert.equal(e.journal.length,0);assert.ok(Object.isFrozen(e.state));assert.ok(Object.isFrozen(mounted.state.job.shapes));
});
test("safe virtual stop disables commands and invalidates authored registration",()=>{
 let e=ready();e=machine.append(e,"stop");assert.equal(e.state.registered,null);assert.equal(e.state.stopped,true);
 assert.throws(()=>machine.append(e,"calculate"),/held/);e=machine.append(e,"reset");assert.equal(e.state.stopped,false);
 assert.throws(()=>machine.append(e,"calculate"),/Register/);
});
test("retrieval preserves original sample identity, dimensions, R0 material and prior prediction",()=>{
 let e=ready();const before=e.state.result;for(const t of ["window","vacuum","retrieve","window"])e=machine.append(e,t);
 assert.equal(e.state.custody,"rack");assert.equal(e.state.job.sampleId,EXAMPLE.sampleId);assert.equal(e.state.job.parentRevision,0);assert.deepEqual(e.state.result,before);
});
test("strict replay rejects tampering at state, source, result and journal",()=>{
 const e=ready(),raw=JSON.stringify(e);assert.deepEqual(machine.parse(raw),e);
 const tamper=f=>{let x=JSON.parse(raw);f(x);assert.throws(()=>machine.parse(JSON.stringify(x)))};
 tamper(x=>x.state.custody="rack");tamper(x=>x.source.model="x");tamper(x=>x.state.result.prediction.grid.dose[0]+=1);tamper(x=>x.journal[2].seq=99);tamper(x=>x.journal[0].payload=1);tamper(x=>x.state.job.parentRevision=1);
});
const consent={confirmed:true,contextReady:()=>true};
function memory(){let raw=null;return {getItem(){return raw},setItem(k,r){raw=r}}}
test("lease absence, synchronous context loss and release refuse writes; recovery preserves raw",()=>{
 const storage=memory(),s=storeSession(machine,storage);assert.throws(()=>s.act("window"),/Read-only/);s.acquire();s.act("window");let raw=storage.getItem(KEY);
 s.lose();assert.throws(()=>s.act("mount"),/Read-only/);assert.equal(storage.getItem(KEY),raw);s.restore();s.act("mount");s.release();assert.throws(()=>s.act("vacuum"),/Read-only/);
 const successor=storeSession(machine,storage);successor.acquire();assert.equal(successor.envelope.state.custody,"chuck");
});
test("storage and import failures cannot publish a partial state",()=>{
 const storage=memory(),s=storeSession(machine,storage);s.acquire();s.act("light");const before=s.export();
 const token=s.beginImport();assert.throws(()=>s.completeImport(token,'{"invalid":1}',consent));assert.equal(s.export(),before);assert.equal(storage.getItem(KEY),before);
 storage.setItem(KEY,"corrupt");assert.throws(()=>s.act("window"),/Storage hold/);assert.equal(s.export(),before);assert.equal(s.writable,false);
 const invalid=storeSession(machine,storage);invalid.acquire();assert.equal(invalid.writable,false);assert.match(invalid.error,/Stored record refused/);
});
test("lease unsupported or denied remains inspection only",async()=>{
 const s=storeSession(machine,memory());let notice;
 await acquireLease(s,v=>notice=v,null);assert.match(notice,/unavailable/);assert.equal(s.writable,false);
 await acquireLease(s,v=>notice=v,{request:async(key,opts,cb)=>cb(null)});assert.match(notice,/Another/);assert.equal(s.writable,false);
});


test("stale async import cannot overwrite newly mounted coupon; mounted restoration requires terminal current plus explicit consent",async()=>{
 const storage=memory(),s=storeSession(machine,storage);s.acquire();
 const empty=JSON.stringify(machine.make()),token=s.beginImport();
 let release;const read=new Promise(resolve=>release=resolve);
 const pending=(async()=>{const raw=await read;return s.completeImport(token,raw,consent)})();
 s.act("window");s.act("mount");const mounted=s.export();
 release(empty);await assert.rejects(pending,/station changed|not eligible/);
 assert.equal(s.export(),mounted);assert.equal(storage.getItem(KEY),mounted);assert.equal(s.envelope.state.custody,"chuck");
 assert.equal(s.canImport,false);assert.throws(()=>s.beginImport(),/Return coupon/);
 for(const action of ["vacuum","aid","vacuum","retrieve","window"])s.act(action);
 const recovered=s.export(),allowed=s.beginImport();assert.equal(s.canImport,true);
 assert.throws(()=>s.completeImport(allowed,mounted,{confirmed:false,contextReady:()=>true}),/confirmation/);
 assert.equal(storage.getItem(KEY),recovered);
 s.completeImport(allowed,mounted,consent);assert.equal(s.export(),mounted);assert.equal(s.envelope.state.custody,"chuck");
});
test("stale import invalidated by context loss/restore, lease release/reacquire, external raw and context during replay",()=>{
 const storage=memory(),s=storeSession(machine,storage);s.acquire();s.act("light");
 const raw=s.export(),incoming=JSON.stringify(machine.make());
 let token=s.beginImport();s.lose();s.restore();assert.throws(()=>s.completeImport(token,incoming,consent),/station changed/);assert.equal(raw,storage.getItem(KEY));
 token=s.beginImport();s.release();s.acquire();assert.throws(()=>s.completeImport(token,incoming,consent),/station changed/);assert.equal(raw,storage.getItem(KEY));
 token=s.beginImport();let calls=0;assert.throws(()=>s.completeImport(token,incoming,{confirmed:true,contextReady:()=>++calls===1}),/context unavailable/);assert.equal(raw,storage.getItem(KEY));
 token=s.beginImport();storage.setItem(KEY,incoming);assert.throws(()=>s.completeImport(token,raw,consent),/Storage hold/);assert.equal(incoming,storage.getItem(KEY));assert.equal(s.writable,false);
});
test("corrupt exact raw export including unpaired UTF-16, explicit validated repair, no automatic replacement",()=>{
 const storage=memory(),damaged="not JSON \u0000 "+String.fromCharCode(0xd800)+"\r\n";
 storage.setItem(KEY,damaged);
 const s=storeSession(machine,storage);
 assert.equal(s.export(),damaged);assert.deepEqual(Buffer.from(forensicBytes(s.export())),Buffer.from(damaged,"utf16le"));
 assert.equal(s.corrupt,true);assert.equal(s.canRepair,false);assert.equal(storage.getItem(KEY),damaged);
 s.acquire();assert.equal(s.writable,false);assert.equal(s.canImport,false);assert.equal(s.canRepair,true);
 assert.throws(()=>s.beginImport(false),/Return coupon/);
 const r=s.beginImport(true);
 assert.throws(()=>s.completeImport(r,'{"bad":1}',consent));assert.equal(storage.getItem(KEY),damaged);
 assert.throws(()=>s.completeImport(r,JSON.stringify(ready()),{confirmed:false,contextReady:()=>true}),/confirmation/);
 assert.equal(s.export(),damaged);assert.equal(storage.getItem(KEY),damaged);
 s.completeImport(r,JSON.stringify(ready()),consent);
 assert.equal(s.corrupt,false);assert.equal(s.writable,true);assert.equal(s.envelope.state.custody,"chuck");
 assert.deepEqual(machine.parse(storage.getItem(KEY)),ready());
});
test("damaged-record repair token cannot overwrite changed raw or new lease",()=>{
 const storage=memory();storage.setItem(KEY,"first damaged");
 const s=storeSession(machine,storage);s.acquire();
 let token=s.beginImport(true);s.release();s.acquire();
 assert.throws(()=>s.completeImport(token,JSON.stringify(machine.make()),consent),/station changed/);
 token=s.beginImport(true);storage.setItem(KEY,"new damaged");
 assert.throws(()=>s.completeImport(token,JSON.stringify(machine.make()),consent),/Storage hold/);
 assert.equal(storage.getItem(KEY),"new damaged");assert.equal(s.export(),"first damaged");
});
test("dynamic reserve prevents stranding and recovers worst mounted aid/hold state at exact cap",()=>{
 let e=machine.make();e=machine.append(e,"window");e=machine.append(e,"mount");
 assert.equal(recoveryCost(e.state),5);
 while(e.journal.length<121)e=machine.append(e,"light");
 e=machine.append(e,"stop");assert.equal(e.journal.length,122);assert.equal(recoveryCost(e.state),6);
 e=machine.append(e,"reset");assert.equal(e.journal.length,123);
 assert.throws(()=>machine.append(e,"light"),/recovery reserve/);
 const oldUnrecoverable=JSON.parse(JSON.stringify(e));oldUnrecoverable.journal.push({seq:124,type:"light",payload:null});oldUnrecoverable.state.light=!oldUnrecoverable.state.light;
 assert.throws(()=>machine.parse(JSON.stringify(oldUnrecoverable)),/recovery reserve/);
 assert.equal(e.state.custody,"chuck");assert.equal(e.journal.length,123);
 for(const action of ["vacuum","aid","vacuum","retrieve","window"])e=machine.append(e,action);
 assert.equal(e.journal.length,JOURNAL_MAX);assert.equal(recoveryCost(e.state),0);assert.equal(terminal(e.state),true);
 assert.deepEqual(machine.parse(JSON.stringify(e)),e);
 assert.throws(()=>machine.append(e,"light"),/Journal limit/);
});
test("closed registered mount reserves exact recovery; terminal journal remains replacement-eligible at cap",()=>{
 let e=ready();assert.equal(recoveryCost(e.state),4);
 // Avoid recalculating/serializing the predicted grid in every cap event; clear
 // output using a valid dose command while retaining unchanged held geometry.
 e=machine.append(e,"set",{name:"dose_mJ_cm2",value:80});
 while(e.journal.length<124)e=machine.append(e,"light");
 assert.throws(()=>machine.append(e,"light"),/recovery reserve/);
 for(const action of ["window","vacuum","retrieve","window"])e=machine.append(e,action);
 assert.equal(e.journal.length,128);assert.equal(terminal(e.state),true);
 const storage=memory(),s=storeSession(machine,storage);s.acquire();
 s.completeImport(s.beginImport(),JSON.stringify(e),consent);assert.equal(s.canImport,true);
 s.completeImport(s.beginImport(),JSON.stringify(machine.make()),consent);assert.equal(s.envelope.journal.length,0);
});
test("validated prepared import cannot commit after change while waiting for explicit replacement consent",()=>{
 const storage=memory(),s=storeSession(machine,storage);s.acquire();s.act("light");
 const incoming=JSON.stringify(ready()),prepared=s.prepareImport(s.beginImport(),incoming,consent);
 const before=s.export();assert.throws(()=>s.commitImport(prepared,{confirmed:false,contextReady:()=>true}),/confirmation/);
 assert.equal(storage.getItem(KEY),before);
 s.act("window");s.act("mount");const during=s.export();
 assert.throws(()=>s.commitImport(prepared,consent),/station changed/);assert.equal(storage.getItem(KEY),during);
 const fresh=storeSession(machine,memory());fresh.acquire();
 const p=fresh.prepareImport(fresh.beginImport(),incoming,consent);fresh.lose();fresh.restore();
 assert.throws(()=>fresh.commitImport(p,consent),/station changed/);
});
