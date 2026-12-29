import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";import crypto from "node:crypto";import zlib from "node:zlib";
import * as M from "../src/lib/equipment/04-03/solver.mjs";
import {SOURCE,makeStation,JOURNAL_MAX,terminal,recoveryCost} from "../public/equipment-prototypes/04-03/current/state.mjs";
import {storeSession,acquireLease,KEY,forensicBytes,isLocalStorageMutation} from "../public/equipment-prototypes/04-03/current/session.mjs";
import {makeGeometry,T,POSES,motionProgress,transferSegment,createFrameMotion,makeTrenchSection,SECTION_SCALE,LOADLOCK_POSITION,CHAMBER_POSITION,applyCustodyVisibility,projectWhenRecovered,sectionReferenceLayout,makeSectionScaleGeometry} from "../public/equipment-prototypes/04-03/current/rig.mjs";
const read=p=>fs.readFileSync(new URL(p,import.meta.url)),j=p=>JSON.parse(read(p)),sha=b=>crypto.createHash("sha256").update(b).digest("hex");
const model=read("../public/equipment/04-03/cobra.glb"),native=read("../public/simulations/crystal-palace/working-models/04-03.glb.gz"),example=j("../public/equipment/04-03/example.json"),machine=makeStation(M,example),arr=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),json=b=>JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
const go=(s,...actions)=>actions.reduce((e,a)=>Array.isArray(a)?machine.append(e,...a):machine.append(e,a),s);
const chamber=(base=machine.make())=>go(base,"lid","load","lid","gate","transfer","gate"),calculated=()=>go(chamber(),"calculate"),returned=()=>go(calculated(),"gate","return","gate","lid","remove","lid");
const consent={confirmed:true,contextReady:()=>true};
function memory(initial=null){let raw=initial,denied=false,writes=0,quota=false;return {getItem(){if(denied)throw Error("read denied");return raw},setItem(k,v){if(quota)throw Error("quota");raw=v;writes++},raw:()=>raw,clearExternal:()=>{raw=null},deny:()=>denied=true,allow:()=>denied=false,quota:()=>quota=true,writes:()=>writes}}
test("exact maintained direct GLB/glTF/source/fixture/schema, historical donor, solver byte mirror and embedded data",()=>{
 const pins={model:"../public/equipment/04-03/cobra.glb",gltf:"../public/equipment/04-03/cobra.gltf",source:"../public/equipment/04-03/model-source.json",solver:"../src/lib/equipment/04-03/solver.mjs",example:"../public/equipment/04-03/example.json",outputSchema:"../public/equipment/04-03/output-schema.json",installed:"../public/simulations/crystal-palace/working-models/04-03.glb.gz"};
 for(const [k,p] of Object.entries(pins))assert.equal(sha(read(p)),SOURCE[k],k);
 assert.deepEqual(read("../public/equipment-prototypes/04-03/current/solver.mjs"),read(pins.solver));assert.equal(sha(zlib.gunzipSync(native)),SOURCE.decoded);assert.equal(json(zlib.gunzipSync(native)).nodes.length,147);
 const embedded=j(pins.gltf),raw=Buffer.from(embedded.buffers[0].uri.split(",")[1],"base64");delete embedded.buffers[0].uri;
 assert.deepEqual(embedded,json(model));assert.deepEqual(raw,model.subarray(28+model.readUInt32LE(12)));assert.equal(sha(raw),"12ec07a96e42b558aaec1ac639b9fb8ca5207c217993dfdb7b42f46865fa7e3d");
});
test("all 320 source names, transforms, hierarchy, 311 mesh instances and 10,392 expanded triangles",()=>{
 const g=makeGeometry(arr(model)),j=json(model);let nodes=0,mesh=0,tri=0;
 for(const n of j.nodes){const o=g.get(n.name);if(n.translation)assert.deepEqual(o.position.toArray(),n.translation);if(n.scale)assert.deepEqual(o.scale.toArray(),n.scale);if(n.rotation)n.rotation.forEach((v,i)=>assert.ok(Math.abs(o.quaternion.toArray()[i]-v)<1e-7));for(const c of n.children??[])assert.equal(g.get(j.nodes[c].name).parent.name,n.name)}
 g.root.traverse(x=>{if(x.name)nodes++;if(x.isMesh){mesh++;tri+=(x.geometry.index?.count??x.geometry.attributes.position.count)/3}});
 assert.deepEqual([nodes,mesh,tri],[320,311,10392]);assert.equal(j.meshes.length,24);assert.equal(j.materials.length,12);
 const carrier=g.get("carrier"),wafer=g.get("wafer_150mm"),marker=g.get("pattern_marker");assert.equal(wafer.parent,carrier);assert.equal(marker.parent,carrier);assert.deepEqual(wafer.scale.toArray(),[.15,.003,.15]);assert.deepEqual(carrier.position.toArray(),LOADLOCK_POSITION);
 const uid=wafer.uuid,mid=marker.uuid;carrier.position.fromArray(CHAMBER_POSITION);g.root.updateMatrixWorld(true);assert.deepEqual(carrier.position.toArray(),CHAMBER_POSITION);assert.equal(wafer.uuid,uid);assert.equal(marker.uuid,mid);assert.deepEqual(wafer.getWorldPosition(new T.Vector3()).toArray(),[0,1.1689999999999998,.02]);assert.equal(g.get("lid_handle").parent,g.get("lid_pivot"));
});
test("source lid handle first-ray visible in front and loadlock metric poses",()=>{
 const g=makeGeometry(arr(model));for(const p of [POSES.front,POSES.loadlock]){const ratio=1.25,cam=new T.OrthographicCamera(-p.width/2,p.width/2,p.width/(2*ratio),-p.width/(2*ratio),.00015,25);cam.position.fromArray(p.position);cam.lookAt(new T.Vector3(...p.target));cam.updateMatrixWorld();const pt=g.get("lid_handle").localToWorld(new T.Vector3(0,0,.4)).project(cam),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(pt.x,pt.y),cam);assert.equal(ray.intersectObject(g.root,true)[0].object.name,"lid_handle")}
});
test("actual source fixture through dry custody, exact synthetic report only",()=>{
 const e=calculated(),s=e.state;assert.deepEqual(s.result,example);assert.equal(s.specimen.id,example.sampleId);assert.equal(s.specimen.physicalMaterialRevision,0);assert.equal(s.result.revision,1);assert.equal(s.result.depthUm,10);assert.equal(s.result.remainingMaskUm,.9);assert.equal(s.result.nominalBottomWidthUm,20);assert.equal(s.result.wall.length,321);assert.equal(M.countScallops(s.result),20);
 for(const k of ["physicalMaterialRevisionChanged","actualEtching","actualPlasma","measuredCalibration","measuredMetrology","processQualified","hardwareControl","physicalCollisionQualified"])assert.equal(s.flags[k],false,k);
 assert.equal(s.flags.syntheticReportRevisionChanged,true);assert.equal(terminal(returned().state),true);assert.deepEqual(returned().state.result,s.result);
});
test("original model default and lag comparison exact, alternative cases don't change physical wafer",()=>{
 const one=go(chamber(go(machine.make(),["select",1])),"calculate"),two=go(chamber(go(machine.make(),["select",2])),"calculate");
 assert.deepEqual(one.state.result,M.simulate(M.defaults));assert.deepEqual(two.state.result,M.simulate({...M.defaults,lag:.3}));assert.equal(M.countScallops(two.state.result),100);assert.ok(two.state.result.depthUm<one.state.result.depthUm);assert.deepEqual(one.state.specimen,two.state.specimen);
});
test("exact 3D wall vertices and source mask in equal x/z scale, no physical wafer modification",()=>{
 for(const result of [example,M.simulate(M.defaults),M.simulate({...M.defaults,lag:.3})]){
  const sec=makeTrenchSection(result);assert.equal(sec.scale,SECTION_SCALE);assert.equal(sec.scale,.003);assert.equal(sec.depth,result.depthUm);assert.equal(sec.mask,result.remainingMaskUm);assert.equal(sec.axialViewUm,20);
  for(const [name,key] of [["Analytical_left_silicon","leftXUm"],["Analytical_right_silicon","rightXUm"]]){
   const o=sec.group.getObjectByName(name),a=o.geometry.attributes.position,points=new Set();
   for(let i=0;i<a.count;i++)points.add([a.getX(i),a.getY(i)].map(x=>Math.fround(x)).join(","));
   for(const p of result.wall)assert.ok(points.has([Math.fround(p[key]),Math.fround(-p.zUm)].join(",")),"Missing source vertex "+p.zUm);
  }
  const mask=sec.group.getObjectByName("Analytical_left_remaining_mask");assert.equal(mask.geometry.parameters.height,result.remainingMaskUm);assert.equal(mask.position.y,result.remainingMaskUm/2);
 }
});
test("source dry guard ordering, invalid controls, no duplicate report",()=>{
 const empty=machine.make(),r=calculated();assert.throws(()=>go(empty,"load"),/Open/);assert.throws(()=>go(empty,"gate"),/Close/);assert.throws(()=>go(empty,"calculate"),/Wafer/);
 const load=go(empty,"lid","load");assert.throws(()=>go(load,"gate"),/Close/);assert.throws(()=>go(load,"transfer"),/Close/);
 const closed=go(load,"lid");assert.throws(()=>go(closed,"transfer"),/retract/);assert.throws(()=>go(r,"lid"),/Return/);assert.throws(()=>go(r,"return"),/Retract/);assert.throws(()=>go(r,"calculate"),/no prior/);assert.throws(()=>go(go(r,"hold"),"gate"),/held/);assert.throws(()=>go(closed,["select",1]),/returned/);assert.throws(()=>go(empty,["select",9]),/payload/);assert.throws(()=>go(empty,"plasma"),/Malformed/);
});
test("immutable journal replays all exact scientific values, rejects forged state, report, flag, source and sequence",()=>{
 const e=returned();assert(Object.isFrozen(e.state.result.wall));assert.deepEqual(machine.parse(JSON.stringify(e)),e);
 for(const mutate of [x=>x.state.specimen.physicalMaterialRevision=1,x=>x.state.flags.actualEtching=true,x=>x.state.result.wall[0].leftXUm=999,x=>x.state.result.depthUm=20,x=>x.source.solver="other",x=>x.journal[1].seq=10]){let x=JSON.parse(JSON.stringify(e));mutate(x);assert.throws(()=>machine.parse(JSON.stringify(x)))}
});
test("dynamic reserve to exact cap from held chamber, independent ordered terminal recovery",()=>{
 let e=machine.make();for(let i=0;i<114;i++)e=go(e,"lid");e=go(chamber(e),"hold");assert.equal(e.journal.length,121);assert.equal(recoveryCost(e.state),7);assert.throws(()=>go(e,"gate"),/held/);e=go(e,"release");assert.throws(()=>go(e,"hold"),/recovery reserve/);e=go(e,"gate","return","gate","lid","remove","lid");assert.equal(e.journal.length,JOURNAL_MAX);assert(terminal(e.state));assert.throws(()=>go(e,"lid"),/limit/);
});
test("storage denied read at startup exposes null state and no export or repair; recovered raw exact after allowed reload",()=>{
 const raw=JSON.stringify(calculated()),store=memory(raw);store.deny();const s=storeSession(machine,store);s.acquire();
 assert.equal(s.recoveredEnvelope,null);assert.equal(s.writable,false);assert.equal(s.canExport,false);assert.equal(s.canRepair,false);assert.equal(s.canImport,false);assert.equal(s.storageFault,true);
 assert.throws(()=>s.export(),/unavailable/);assert.throws(()=>s.act("lid"),/Read-only/);assert.equal(store.raw(),raw);assert.equal(store.writes(),0);
 store.allow();s.acquire();assert.equal(s.export(),raw);assert.equal(s.recoveredEnvelope.state.custody,"chamber");assert.equal(s.writable,true);
});
test("active CAS read refusal or external drift invalidates recovered state, writer and export",()=>{
 const store=memory(JSON.stringify(machine.make())),s=storeSession(machine,store);s.acquire();
 const raw=store.raw(),token=s.beginImport();store.deny();assert.throws(()=>s.prepareImport(token,JSON.stringify(chamber()),consent),/Storage hold/);
 assert.equal(s.recoveredEnvelope,null);assert.equal(s.writable,false);assert.equal(s.canExport,false);assert.equal(store.raw(),raw);assert.equal(store.writes(),0);
 store.allow();s.acquire();store.setItem(KEY,"external raw");assert.throws(()=>s.act("lid"),/Storage hold/);assert.equal(s.recoveredEnvelope,null);assert.equal(s.canExport,false);assert.equal(store.raw(),"external raw");
});
test("cross-document localStorage.clear key null invalidates recovered custody and writer immediately; unrelated areas ignored",()=>{
 const raw=JSON.stringify(calculated()),storage=memory(raw),differentArea={},s=storeSession(machine,storage);s.acquire();
 assert.equal(isLocalStorageMutation({key:KEY,storageArea:storage},storage),true);
 assert.equal(isLocalStorageMutation({key:null,storageArea:storage},storage),true);
 assert.equal(isLocalStorageMutation({key:null,storageArea:differentArea},storage),false);
 assert.equal(isLocalStorageMutation({key:"other",storageArea:storage},storage),false);
 const token=s.recoveredEnvelope;assert.equal(token.state.custody,"chamber");
 storage.clearExternal();if(isLocalStorageMutation({key:null,storageArea:storage},storage))s.external();
 assert.equal(s.recoveredEnvelope,null);assert.equal(s.canExport,false);assert.equal(s.canImport,false);assert.equal(s.canRepair,false);assert.equal(s.writable,false);assert.equal(s.storageFault,true);
 assert.throws(()=>s.export(),/unavailable/);assert.throws(()=>s.act("gate"),/Read-only/);
 assert.equal(storage.raw(),null);assert.equal(storage.writes(),0);
});
test("export rechecks exact storage without mutation, no stale cached bytes",()=>{
 const stored=JSON.stringify(returned()),store=memory(stored),s=storeSession(machine,store);s.acquire();assert.equal(s.export(),stored);
 store.setItem(KEY,"different raw");assert.throws(()=>s.export(),/Storage hold/);assert.equal(s.recoveredEnvelope,null);assert.equal(s.canExport,false);assert.equal(s.writable,false);assert.equal(store.raw(),"different raw");
});
test("injected quota failure never publishes invented canonical state or overwrites prior raw",()=>{
 const raw=JSON.stringify(machine.make()),store=memory(raw),s=storeSession(machine,store);s.acquire();store.quota();assert.throws(()=>s.act("lid"),/Storage hold/);
 assert.equal(store.raw(),raw);assert.equal(store.writes(),0);assert.equal(s.recoveredEnvelope,null);assert.equal(s.writable,false);
});
test("stale asynchronous upload, changed context, lease and duplicate import cannot mutate raw",async()=>{
 const store=memory(),s=storeSession(machine,store);s.acquire();const token=s.beginImport();let release;const waiting=new Promise(r=>release=r);
 const pending=(async()=>s.completeImport(token,await waiting,consent))();s.act("lid");s.act("load");const old=s.export();release(JSON.stringify(chamber()));await assert.rejects(pending,/station changed/);assert.equal(store.raw(),old);
 s.act("remove");s.act("lid");let t=s.beginImport();assert.throws(()=>s.prepareImport(t,s.export(),consent),/Duplicate/);
 t=s.beginImport();const p=s.prepareImport(t,JSON.stringify(calculated()),consent);s.lose();s.release();s.restore();s.acquire();assert.throws(()=>s.commitImport(p,consent),/station changed/);
 t=s.beginImport();const q=s.prepareImport(t,JSON.stringify(calculated()),consent);assert.throws(()=>s.commitImport(q,{confirmed:false,contextReady:()=>true}),/confirmation/);
 s.commitImport(q,consent);assert.equal(s.recoveredEnvelope.state.custody,"chamber");assert.equal(s.canImport,false);assert.throws(()=>s.beginImport(),/Return wafer/);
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
 let cb;const store=memory(),s=storeSession(machine,store);s.acquire();s.act("lid");s.act("load");const raw=s.export();
 const f=createFrameMotion({request:x=>{cb=x;return 1},cancel:()=>{},now:()=>1000,available:()=>true});
 let faults=0;f.start(1200,t=>{assert.equal(t,0);throw Error("synthetic draw fault")},()=>assert.fail("settled"),()=>{faults++;s.lose()});
 const stale=cb;cb(999.75);stale(3000);assert.equal(faults,1);assert.equal(f.busy,false);assert.equal(store.raw(),raw);assert.equal(s.recoveredEnvelope.state.custody,"loadlock");assert.equal(s.writable,false);
 
});

// Pure EventTarget fixture, not a claim about trusted browser events.
import {createReplacementConsent} from "../public/equipment-prototypes/04-03/current/consent.mjs";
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
 const before=JSON.stringify(returned()),incoming=JSON.stringify(calculated()),external=JSON.stringify(go(returned(),"lid")),store=memory(before),s=storeSession(machine,store),f=consentFixture();s.acquire();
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

test("unknown saved state conceals every moving source object and custody projection; exact known restoration keeps the same body",()=>{
 const g=makeGeometry(arr(model)),carrier=g.get("carrier"),lid=g.get("lid_pivot"),gate=g.get("transfer_gate"),wafer=g.get("wafer_150mm"),marker=g.get("pattern_marker"),bundle=new T.Group(),sectionAnchor=new T.Group(),parts={carrier,lid,gate,wafer,marker,bundle,sectionAnchor};
 carrier.add(bundle);bundle.add(wafer,marker);const identity=[wafer.uuid,marker.uuid],known=calculated().state,store=memory(JSON.stringify(calculated())),s=storeSession(machine,store);s.acquire();
 carrier.position.fromArray(CHAMBER_POSITION);applyCustodyVisibility(s.recoveredEnvelope.state,parts);
 assert(Object.values(parts).every(o=>o.visible));let calls=0;assert.deepEqual(projectWhenRecovered(known,()=>{calls++;return [11,22]}),[11,22]);
 const raw=store.raw();store.deny();assert.throws(()=>s.export(),/Storage hold/);assert.equal(s.recoveredEnvelope,null);applyCustodyVisibility(null,parts);
 assert(Object.values(parts).every(o=>!o.visible));assert.equal(projectWhenRecovered(null,()=>{calls++;return [33,44]}),null);assert.equal(calls,1);assert.deepEqual(carrier.position.toArray(),CHAMBER_POSITION);assert.equal(store.raw(),raw);assert.equal(store.writes(),0);
 store.allow();s.acquire();applyCustodyVisibility(s.recoveredEnvelope.state,parts);
 assert(Object.values(parts).every(o=>o.visible));assert.equal(s.export(),raw);assert.deepEqual([wafer.uuid,marker.uuid],identity);assert.equal(wafer.parent,bundle);assert.equal(marker.parent,bundle);
});

test("authored 10 µm SI reference geometry and labels clear the stage for all three cases; source section scale and axis orientation unchanged",()=>{
 for(const result of [example,M.simulate(M.defaults),M.simulate({...M.defaults,lag:.3})]){
  const sec=makeTrenchSection(result),layout=sectionReferenceLayout(sec),reference=makeSectionScaleGeometry(layout),bar=reference.getObjectByName(layout.bar.name),left=reference.getObjectByName(layout.ticks[0].name),right=reference.getObjectByName(layout.ticks[1].name),board=reference.getObjectByName(layout.board.name),anchor=.962+sec.bottom*SECTION_SCALE;
  assert.equal(bar.geometry.parameters.width,10);assert.equal(layout.bar.lengthUm,10);assert.ok(Math.abs(right.position.x-left.position.x-10)<1e-12);assert.ok(Math.abs(bar.position.x-(left.position.x+right.position.x)/2)<1e-12);assert.equal(left.position.y,right.position.y);assert.equal(left.position.z,right.position.z);
  assert.equal(sec.scale,.003);assert.ok(Math.abs((right.position.x-left.position.x)*sec.scale-.03)<1e-12);
  assert.ok(board.position.x-layout.board.width/2>sec.xExtent);assert.ok(board.position.z>AXIAL_LOCAL());assert.ok(anchor+(board.position.y-layout.board.height/2)*sec.scale>.960);
  for(const s of layout.labels){assert.ok(anchor+(s.y-s.height/2)*sec.scale>.960);assert.ok(s.z>AXIAL_LOCAL());assert.equal(s.height,3.8);assert(s.width>0)}
  assert.deepEqual(layout.labels.map(s=>[s.name,s.text]),[["Analytical_x_label","+x"],["Analytical_z_label","+z into Si"],["Analytical_scale_label","10 µm"]]);
  assert.ok(layout.labels[0].y>layout.axisOrigin[1]);assert.ok(layout.labels[1].x<layout.axisOrigin[0]);assert.ok(layout.labels[1].y<layout.axisOrigin[1]);
  assert.deepEqual(sec.group.children.map(o=>o.name),["Analytical_left_silicon","Analytical_right_silicon","Analytical_illustrative_floor","Analytical_left_remaining_mask","Analytical_right_remaining_mask"]);
 }
 function AXIAL_LOCAL(){return 10}
});
