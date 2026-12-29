import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";import crypto from "node:crypto";import zlib from "node:zlib";
import * as M from "../public/equipment/05-06/resmap.mjs";
import {SOURCE,makeStation,JOURNAL_MAX,terminal,recoveryCost,SITES,ANGLES,parked} from "../public/equipment-prototypes/05-06/current/state.mjs";
import {storeSession,acquireLease,KEY,forensicBytes,isLocalStorageMutation,canRevealHeldCanvas} from "../public/equipment-prototypes/05-06/current/session.mjs";
import {makeGeometry,sourceImageBytes,T,POSES,motionProgress,transferSegment,createFrameMotion,sourcePose,scanPoses,applyCustodyVisibility,projectWhenRecovered,pitchReference} from "../public/equipment-prototypes/05-06/current/rig.mjs";
const read=p=>fs.readFileSync(new URL(p,import.meta.url)),j=p=>JSON.parse(read(p)),sha=b=>crypto.createHash("sha256").update(b).digest("hex"),near=(a,b,e=1e-10)=>assert.ok(Math.abs(a-b)<=e,String([a,b,e]));
const d="../public/equipment/05-06/",model=read(d+"resmap-178.glb"),native=read("../public/simulations/crystal-palace/working-models/05-06.glb.gz"),fixture=j(d+"film-example.json"),example=j(d+"example-map.json"),voltage=j(d+"voltage-map-example.json"),csv=read(d+"example-map.csv").toString(),machine=makeStation(M,fixture,example,voltage,csv),arr=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),json=b=>JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
const textureFixture=()=>[new T.Texture(),new T.Texture()],geometry=()=>makeGeometry(arr(model),textureFixture());
const go=(s,...actions)=>actions.reduce((e,a)=>Array.isArray(a)?machine.append(e,...a):machine.append(e,a),s);
const mounted=(base=machine.make())=>go(base,"lid","load","lid"),calculated=()=>go(mounted(),"scan"),returned=()=>go(calculated(),"park","lid","remove","lid");
const consent={confirmed:true,contextReady:()=>true};
function memory(initial=null){let raw=initial,denied=false,writes=0,quota=false;return {getItem(){if(denied)throw Error("read denied");return raw},setItem(k,v){if(quota)throw Error("quota");raw=v;writes++},raw:()=>raw,clearExternal:()=>{raw=null},deny:()=>denied=true,allow:()=>denied=false,quota:()=>quota=true,writes:()=>writes}}
test("exact direct model, two original plaque PNGs, historical archive, scientific fixtures and unchanged maintained solver",()=>{
 const pins={model:d+"resmap-178.glb",solver:d+"resmap.mjs",references:d+"reference-cases.json",manifest:d+"xr-manifest.json",film:d+"film-example.json",voltage:d+"voltage-map-example.json",example:d+"example-map.json",csv:d+"example-map.csv",schema:d+"contract.schema.json",verification:d+"verification.json",installed:"../public/simulations/crystal-palace/working-models/05-06.glb.gz"};
 for(const [k,p] of Object.entries(pins))assert.equal(sha(read(p)),SOURCE[k],k);assert.deepEqual(read("../public/equipment-prototypes/05-06/current/solver.mjs"),read(pins.solver));assert.equal(sha(zlib.gunzipSync(native)),SOURCE.decoded);assert.equal(json(zlib.gunzipSync(native)).nodes.length,43);
 const textures=sourceImageBytes(arr(model));assert.deepEqual(textures.map(v=>[v.byteLength,sha(new Uint8Array(v))]),[[18751,"77cf18ecdcc43de6c0231a246a19a4eb48eae2511f3da80f6466dac306f6680d"],[6765,"73b22d5c5cc1db03f5d3fe0420248f31ab8cd43b351dd2c2944178e271aff2ee"]]);
 assert.equal(machine.supplied.sampleId,fixture.sampleId);assert.deepEqual(machine.supplied,M.inferVoltageMap(voltage));
});
test("all source names, transforms, 37 primitives and 7536 triangles, exact texture binding",()=>{
 const textures=textureFixture(),g=makeGeometry(arr(model),textures),j=json(model);let n=0,m=0,t=0,map=[];
 for(const a of j.nodes){const o=g.get(a.name);assert.deepEqual(o.position.toArray(),a.translation);for(const c of a.children??[])assert.equal(g.get(j.nodes[c].name).parent.name,a.name)}
 g.root.traverse(o=>{if(o.name)n++;if(o.isMesh){m++;t+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;if(o.material.map)map.push(o.material.map)}});
 assert.deepEqual([n,m,t],[18,37,7536]);assert.equal(j.meshes.length,16);assert.equal(j.materials.length,15);assert.deepEqual(map,textures);
 const film=g.get("film"),chuck=g.get("chuck_rotor");assert.equal(film.parent,chuck);assert.equal(chuck.parent,g.get("stage_xz"));assert.equal(g.get("P1").parent,g.get("probe_yaw"));
});
test("original scene kinematics map every source contact to original solver x/+y-away, exact 1 mm pitch and seated tip plane",()=>{
 const g=geometry(),film=g.get("film"),stage=g.get("stage_xz"),chuck=g.get("chuck_rotor"),yaw=g.get("probe_yaw"),lift=g.get("probe_lift"),head=g.get("shield_hinge");
 for(const site of SITES)for(const angle of ANGLES)for(const down of [false,true]){
  const p=sourcePose({site,angleRad:angle,headDown:down,lidOpen:false});stage.position.z=p.stageZ;chuck.rotation.y=p.chuckY;yaw.rotation.y=p.yawY;lift.position.y=p.liftY;head.rotation.x=p.lidX;g.root.updateMatrixWorld(true);
  const actual=[1,2,3,4].map(i=>g.get("P"+i).getWorldPosition(new T.Vector3())),pred=M.tips(site,angle);
  for(let i=0;i<4;i++){const local=film.worldToLocal(actual[i].clone());near(local.x,pred[i].xM);near(-local.z,pred[i].yM);near(local.y,.2082+(down?0:.007));if(i)near(actual[i].distanceTo(actual[i-1]),.001)}
  near(actual[3].distanceTo(actual[0]),.003);
 }
 assert.deepEqual(sourcePose({site:{xM:0,yM:0},angleRad:0,headDown:false,lidOpen:true}),{stageZ:.029,chuckY:0,yawY:0,liftY:-.042,lidX:-1.7});
});
test("source named first hits shield, physical probe and side hotspot with no through-click",()=>{
 const g=geometry(),pers=(name,local,pose,hidden=[])=>{
  const p=POSES[pose],cam=new T.OrthographicCamera(-p.width/2,p.width/2,p.width/2.5,-p.width/2.5,.00008,15);cam.position.fromArray(p.position);cam.lookAt(new T.Vector3(...p.target));cam.updateMatrixWorld();const q=g.get(name).localToWorld(new T.Vector3(...local)).project(cam),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(q.x,q.y),cam);
  const hit=ray.intersectObject(g.root,true).find(h=>{for(let o=h.object;o;o=o.parent)if(hidden.includes(o.name))return false;return true});let o=hit?.object;while(o&&!o.name)o=o.parent;return o?.name
 };
 assert.equal(pers("shield",[0,-.01,.338],"shield"),"shield");
 assert.equal(pers("probe_lift",[0,.238,.012],"head",["shield"]),"probe_lift");
 assert.equal(pers("run_switch",[.001,0,0],"switch"),"run_switch");
});
test("original numerical map and CSV exact, dry material never changes, source scan poses raise before travel",()=>{
 const e=calculated(),s=e.state;assert.deepEqual(s.result,example);assert.equal(M.sheetCSV(s.result),csv);assert.equal(s.physicalMaterialRevision,0);assert.deepEqual(s.specimen,fixture);assert.equal(s.result.revision,1);assert.equal(s.result.rows.length,7);for(const r of s.result.rows){near(r.sheetOhmSq,100,1e-9);near(r.estimatedOffsetV,.0005,1e-12)}
 const path=scanPoses(s,mounted().state);assert.equal(path.length,22);for(let i=1;i<path.length;i+=3){near(path[i].liftY,-.042);near(path[i+1].liftY,-.049);near(path[i+2].liftY,-.042);for(const k of ["stageZ","chuckY","yawY"]){assert.equal(path[i][k],path[i+1][k]);assert.equal(path[i+1][k],path[i+2][k])}}assert.deepEqual(path.at(-1),sourcePose(s));
 for(const k of ["physicalMaterialRevisionChanged","measuredVoltage","measuredResistance","measuredCalibration","actualElectricalContact","actualCurrent","hardwareControl","processQualified","physicalCollisionQualified","patternedPVDConversion"])assert.equal(s.flags[k],false);
 assert.equal(terminal(returned().state),true);assert.deepEqual(returned().state.result,s.result);
});
test("paired/single and negative drive authored cases use exact source spot calculation and signed roles",()=>{
 for(const [cur,rev,bd,angle] of [[0,0,0,0],[0,1,0,1],[1,0,1,0],[1,1,0,1]]){
  const e=go(mounted(go(machine.make(),["recipe",0],["current",cur],["reverse",rev],["boundary",bd])),["move",1],["angle",angle],"head","run"),s=e.state,r=s.result.rows[0],q=M.measurement(fixture,s.site,s.angleRad,s);
  for(const [k,v] of Object.entries(q))assert.deepEqual(r[k],v);assert.equal(s.physicalMaterialRevision,0);if(rev===0)near(r.sheetOhmSq,100);else assert.notEqual(r.sheetOhmSq,100);
  assert.equal(Math.sign(r.currentA),cur===1?-1:1);assert.equal(r.contactIds.join(","),"P1,P2,P3,P4");
 }
 const ring=go(mounted(go(machine.make(),["recipe",2])),"scan");assert.equal(ring.state.result.rows.length,9);assert.deepEqual(ring.state.specimen,fixture);
});
test("dry source guard, invalid coverage, no duplicate report or invalid physical transition",()=>{
 const empty=machine.make(),m=mounted(),spot=mounted(go(empty,["recipe",0]));assert.throws(()=>go(empty,"load"),/Open/);assert.throws(()=>go(empty,"head"),/Close/);assert.throws(()=>go(m,"run"),/matching/);assert.throws(()=>go(m,"head"),/Manual/);
 const bad=go(spot,["move",5]);assert.throws(()=>go(bad,"head"),/P4/);assert.equal(bad.state.headDown,false);assert.equal(bad.state.result,null);
 const seated=go(spot,["move",1],"head");assert.throws(()=>go(seated,"lid"),/Raise/);assert.throws(()=>go(seated,["move",0]),/Raise/);assert.throws(()=>go(seated,"scan"),/matching/);
 const r=go(seated,"run");assert.throws(()=>go(r,"run"),/One analytical report/);assert.throws(()=>go(go(r,"hold"),"head"),/held/);
 assert.throws(()=>go(spot,["recipe",99]),/payload/);
});
test("immutable report and specimen replay rejects tampered identity, values, flags and source",()=>{
 const r=returned();assert(Object.isFrozen(r.state.result.rows));assert.deepEqual(machine.parse(JSON.stringify(r)),r);
 for(const mutate of [x=>x.state.specimen.revision=1,x=>x.state.physicalMaterialRevision=1,x=>x.state.flags.measuredResistance=true,x=>x.state.result.rows[0].voltageV=999,x=>x.source.model="other",x=>x.journal[1].seq=10]){let x=JSON.parse(JSON.stringify(r));mutate(x);assert.throws(()=>machine.parse(JSON.stringify(x)))}
});
test("ordered hard cap preserves recovery from held, seated, angled edge spot",()=>{
 let e=go(machine.make(),["recipe",0]);for(let i=0;i<114;i++)e=go(e,"lid");e=go(mounted(e),["move",1],["angle",1],"head","hold");assert.equal(e.journal.length,122);assert.equal(recoveryCost(e.state),6);e=go(e,"release");assert.throws(()=>go(e,"hold"),/recovery reserve/);e=go(e,"head","park","lid","remove","lid");assert.equal(e.journal.length,128);assert(terminal(e.state));assert.throws(()=>go(e,"lid"),/limit/);
});
test("actual source pitch reference has exact one millimetre endpoints, separate from source tips",()=>{
 const g=pitchReference(),bar=g.getObjectByName("Authored_1mm_pitch_bar"),a=g.getObjectByName("Authored_pitch_tick_0"),b=g.getObjectByName("Authored_pitch_tick_1");assert.equal(bar.geometry.parameters.width,.001);near(b.position.x-a.position.x,.001);assert.equal(a.position.y,b.position.y);assert.equal(a.position.z,b.position.z);
});
test("storage denied read at startup exposes null state and no export or repair; recovered raw exact after allowed reload",()=>{
 const raw=JSON.stringify(calculated()),store=memory(raw);store.deny();const s=storeSession(machine,store);s.acquire();
 assert.equal(s.recoveredEnvelope,null);assert.equal(s.writable,false);assert.equal(s.canExport,false);assert.equal(s.canRepair,false);assert.equal(s.canImport,false);assert.equal(s.storageFault,true);
 assert.throws(()=>s.export(),/unavailable/);assert.throws(()=>s.act("lid"),/Read-only/);assert.equal(store.raw(),raw);assert.equal(store.writes(),0);
 store.allow();s.acquire();assert.equal(s.export(),raw);assert.equal(s.recoveredEnvelope.state.custody,"chuck");assert.equal(s.writable,true);
});
test("active CAS read refusal or external drift invalidates recovered state, writer and export",()=>{
 const store=memory(JSON.stringify(machine.make())),s=storeSession(machine,store);s.acquire();
 const raw=store.raw(),token=s.beginImport();store.deny();assert.throws(()=>s.prepareImport(token,JSON.stringify(mounted()),consent),/Storage hold/);
 assert.equal(s.recoveredEnvelope,null);assert.equal(s.writable,false);assert.equal(s.canExport,false);assert.equal(store.raw(),raw);assert.equal(store.writes(),0);
 store.allow();s.acquire();store.setItem(KEY,"external raw");assert.throws(()=>s.act("lid"),/Storage hold/);assert.equal(s.recoveredEnvelope,null);assert.equal(s.canExport,false);assert.equal(store.raw(),"external raw");
});
test("cross-document localStorage.clear key null invalidates recovered custody and writer immediately; unrelated areas ignored",()=>{
 const raw=JSON.stringify(calculated()),storage=memory(raw),differentArea={},s=storeSession(machine,storage);s.acquire();
 assert.equal(isLocalStorageMutation({isTrusted:true,key:KEY,storageArea:storage},storage),true);
 assert.equal(isLocalStorageMutation({isTrusted:true,key:null,storageArea:storage},storage),true);
 assert.equal(isLocalStorageMutation({isTrusted:true,key:null,storageArea:differentArea},storage),false);
 assert.equal(isLocalStorageMutation({isTrusted:true,key:"other",storageArea:storage},storage),false);
 assert.equal(isLocalStorageMutation({isTrusted:false,key:KEY,storageArea:storage},storage),false);assert.equal(isLocalStorageMutation({key:null,storageArea:storage},storage),false);
 const token=s.recoveredEnvelope;assert.equal(token.state.custody,"chuck");
 storage.clearExternal();if(isLocalStorageMutation({isTrusted:true,key:null,storageArea:storage},storage))s.external();
 assert.equal(s.recoveredEnvelope,null);assert.equal(s.canExport,false);assert.equal(s.canImport,false);assert.equal(s.canRepair,false);assert.equal(s.writable,false);assert.equal(s.storageFault,true);
 assert.throws(()=>s.export(),/unavailable/);assert.throws(()=>s.act("head"),/Read-only/);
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
 const pending=(async()=>s.completeImport(token,await waiting,consent))();s.act("lid");s.act("load");const old=s.export();release(JSON.stringify(mounted()));await assert.rejects(pending,/station changed/);assert.equal(store.raw(),old);
 s.act("remove");s.act("lid");let t=s.beginImport();assert.throws(()=>s.prepareImport(t,s.export(),consent),/Duplicate/);
 t=s.beginImport();const p=s.prepareImport(t,JSON.stringify(calculated()),consent);s.lose();s.release();s.restore();s.acquire();assert.throws(()=>s.commitImport(p,consent),/station changed/);
 t=s.beginImport();const q=s.prepareImport(t,JSON.stringify(calculated()),consent);assert.throws(()=>s.commitImport(q,{confirmed:false,contextReady:()=>true}),/confirmation/);
 s.commitImport(q,consent);assert.equal(s.recoveredEnvelope.state.custody,"chuck");assert.equal(s.canImport,false);assert.throws(()=>s.beginImport(),/Return film/);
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
 const stale=cb;cb(999.75);stale(3000);assert.equal(faults,1);assert.equal(f.busy,false);assert.equal(store.raw(),raw);assert.equal(s.recoveredEnvelope.state.custody,"chuck");assert.equal(s.writable,false);
 
});

test("ordered scan renders every exact raised, seated and retracted endpoint even at five FPS",()=>{
 const path=scanPoses(calculated().state,mounted().state),draws=[];let next,settled=0,clock=1000;
 const f=createFrameMotion({request:x=>{next=x;return 1},cancel:()=>{},now:()=>clock,available:()=>true});
 f.startOrdered(path.length-1,150,(index,fraction)=>{const pose=fraction===1?path[index+1]:Object.fromEntries(Object.keys(path[index]).map(k=>[k,path[index][k]+(path[index+1][k]-path[index][k])*fraction]));draws.push({index,fraction,pose})},()=>settled++,e=>assert.fail(e));
 for(let i=0;f.busy&&i<100;i++){clock+=200;next(clock)}
 assert(!f.busy);assert.equal(settled,1);
 assert.deepEqual(draws.filter(x=>x.fraction===1).map(x=>x.pose),path.slice(1));
 for(let i=0;i<path.length-1;i++){const group=draws.filter(x=>x.index===i);assert(group.some(x=>x.fraction>0&&x.fraction<1));assert.equal(group.at(-1).fraction,1);if(i%3===0)assert(group.every(x=>x.pose.liftY===-.042))}
 assert.equal(draws.filter(x=>x.pose.liftY===-.049).length,7);
});
test("ordered scan overrun, backwards timestamp, cancellation and failed draw retain canonical durable raw",()=>{
 const session=storeSession(machine,memory());session.acquire();for(const a of ["lid","load","lid","scan"])session.act(a);
 const raw=session.export();let next,available=true,settled=0,failures=0,draws=[];
 const f=createFrameMotion({request:x=>{next=x;return 1},cancel:()=>{},now:()=>1000,available:()=>available});
 const start=()=>f.startOrdered(3,150,(i,q)=>draws.push([i,q]),()=>settled++,()=>{failures++;session.lose()});
 start();next(999);next(10000);next(1000);next(10001);next(20000);next(20001);
 assert.deepEqual(draws,[[0,0],[0,.5],[0,.5],[0,1],[1,.5],[1,1]]);
 const stale=next;f.cancel();stale(99999);assert(!f.busy);assert.equal(draws.length,6);assert.equal(settled,0);assert.equal(failures,0);
 start();available=false;next(100000);assert(!f.busy);assert.equal(failures,1);assert.equal(session.recoveredEnvelope.state.result.revision,1);assert.equal(session.writable,false);assert.equal(JSON.stringify(session.recoveredEnvelope),raw);assert.equal(settled,0);
});

// Pure EventTarget fixture, not a claim about trusted browser events.
import {createReplacementConsent} from "../public/equipment-prototypes/05-06/current/consent.mjs";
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

test("unknown recovered record conceals all moving source geometry and projection; raw restoration retains same film",()=>{
 const g=geometry(),film=g.get("film"),parts={lid:g.get("shield_hinge"),stage:g.get("stage_xz"),chuck:g.get("chuck_rotor"),lift:g.get("probe_lift"),yaw:g.get("probe_yaw"),film,tipsLabels:pitchReference()};
 const id=film.uuid,known=calculated().state,store=memory(JSON.stringify(calculated())),s=storeSession(machine,store);s.acquire();
 applyCustodyVisibility(known,parts,true);assert(Object.values(parts).every(o=>o.visible));let calls=0;assert.deepEqual(projectWhenRecovered(known,()=>{calls++;return [11,22]}),[11,22]);
 const raw=store.raw();store.deny();assert.throws(()=>s.export(),/Storage hold/);assert.equal(s.recoveredEnvelope,null);applyCustodyVisibility(null,parts,true);assert(Object.values(parts).every(o=>!o.visible));assert.equal(projectWhenRecovered(null,()=>{calls++;return [33,44]}),null);assert.equal(calls,1);assert.equal(store.raw(),raw);assert.equal(store.writes(),0);
 store.allow();s.acquire();applyCustodyVisibility(s.recoveredEnvelope.state,parts,true);assert(Object.values(parts).every(o=>o.visible));assert.equal(s.export(),raw);assert.equal(film.uuid,id);
});
test("source tip macro first ray reaches all four real tips both raised and seated; 100 px/mm at fixed 1600 px view",()=>{
 const g=geometry();
 for(const s of [{site:{xM:.047,yM:0},angleRad:0,headDown:false,lidOpen:false},{site:{xM:.047,yM:0},angleRad:Math.PI/2,headDown:true,lidOpen:false}]){
  const p=sourcePose(s),yaw=g.get("probe_yaw");g.get("stage_xz").position.z=p.stageZ;g.get("chuck_rotor").rotation.y=p.chuckY;yaw.rotation.y=p.yawY;g.get("probe_lift").position.y=p.liftY;g.root.updateMatrixWorld(true);
  const target=yaw.localToWorld(new T.Vector3(0,.2107,.005)),pos=yaw.localToWorld(new T.Vector3(0,.2143,.065)),cam=new T.OrthographicCamera(-.008,.008,.016*1340/1600/2,-.016*1340/1600/2,.00008,15);cam.position.copy(pos);cam.lookAt(target);cam.updateMatrixWorld(true);
  let coords=[];for(let i=1;i<=4;i++){
   const tip=g.get("P"+i),p0=tip.localToWorld(new T.Vector3()).project(cam);coords.push([800*(1+p0.x),670*(1-p0.y)]);
   const q=tip.localToWorld(new T.Vector3(0,.0005,.00018)).project(cam),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(q.x,q.y),cam);
   const hit=ray.intersectObject(g.root,true).find(h=>{for(let o=h.object;o;o=o.parent)if(o.name==="shield")return false;return true});
   let o=hit.object;while(!o.name)o=o.parent;assert.equal(o.name,tip.name)
  }
  for(let i=1;i<4;i++)near(Math.hypot(coords[i][0]-coords[i-1][0],coords[i][1]-coords[i-1][1]),100,1e-8);
 }
});

test("concealed unknown canvas can reveal only after actual neutral/canonical draw and healthy context",()=>{
 assert.equal(canRevealHeldCanvas(true,true),true);
 for(const a of [false,undefined,null])assert.equal(canRevealHeldCanvas(a,true),false);
 for(const b of [false,undefined,null])assert.equal(canRevealHeldCanvas(true,b),false);
 assert.equal(canRevealHeldCanvas(false,false),false);
});
