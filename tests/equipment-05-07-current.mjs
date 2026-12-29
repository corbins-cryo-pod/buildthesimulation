import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";import crypto from "node:crypto";import zlib from "node:zlib";
import * as M from "../public/equipment/05-07/station.mjs";
import {SOURCE,FLAGS,makeStation,JOURNAL_MAX,terminal,parked,blank,recoveryPlan,recoveryCost} from "../public/equipment-prototypes/05-07/current/state.mjs";
import {storeSession,acquireLease,KEY,forensicBytes,isLocalStorageMutation,canRevealHeldCanvas} from "../public/equipment-prototypes/05-07/current/session.mjs";
import {makeGeometry,sourceImageBytes,makeCoupon,T,POSES,sourcePose,DATUM,couponTransferPath,createFrameMotion,motionProgress,transferSegment,firstVisibleHit,applyKnown,projectWhenRecovered,labelScale} from "../public/equipment-prototypes/05-07/current/rig.mjs";
import {createReplacementConsent} from "../public/equipment-prototypes/05-07/current/consent.mjs";
const read=p=>fs.readFileSync(new URL(p,import.meta.url)),j=p=>JSON.parse(read(p)),sha=b=>crypto.createHash("sha256").update(b).digest("hex"),near=(a,b,e=1e-10)=>assert.ok(Math.abs(a-b)<=e,String([a,b,e]));
const d="../public/equipment/05-07/",model=read(d+"summit-11000b.glb"),native=read("../public/simulations/crystal-palace/working-models/05-07.glb.gz"),fixture=j(d+"coupon-example.json"),setup=j(d+"keithley-setup.json"),contact=j(d+"contact-example.json"),open=j(d+"open-example.json"),sourceWave=j(d+"settled-volts.json"),csv=read(d+"contact-example.csv").toString(),machine=makeStation(M,fixture,setup,contact,open,sourceWave),arr=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),json=b=>JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
const make=()=>machine.make(),go=(e,...actions)=>actions.reduce((s,a)=>Array.isArray(a)?machine.append(s,...a):machine.append(s,a),e),loaded=(e=make())=>go(e,"shield","drawer","load","drawer","shield"),ready=(e=make())=>go(loaded(e),"connect"),landed=(e=make())=>go(ready(e),["land",0],["land",1]),normal=()=>go(landed(),"run");
const recover=e=>recoveryPlan(e.state).reduce((s,a)=>go(s,a),e),terminalNormal=()=>recover(normal()),geometry=()=>makeGeometry(arr(model),[new T.Texture(),new T.Texture()]);
const consent={confirmed:true,contextReady:()=>true};
function memory(initial=null){let raw=initial,denied=false,writes=0,quota=false;return {getItem(){if(denied)throw Error("read denied");return raw},setItem(k,v){if(quota)throw Error("quota");raw=v;writes++},raw:()=>raw,clearExternal:()=>{raw=null},deny:()=>denied=true,allow:()=>denied=false,quota:()=>quota=true,writes:()=>writes}}
test("source donor geometry/texture hashes, old installed separate and original solver/fixtures exact",()=>{
 const files={model:"summit-11000b.glb",solver:"station.mjs",manifest:"xr-manifest.json",coupon:"coupon-example.json",acceptance:"acceptance.json",contract:"contract.schema.json",contact:"contact-example.json",csv:"contact-example.csv",open:"open-example.json",setup:"keithley-setup.json",waveform:"settled-volts.json",verification:"verification.json"};
 for(const [k,p] of Object.entries(files))assert.equal(sha(read(d+p)),SOURCE[k],k);
 assert.deepEqual(read("../public/equipment-prototypes/05-07/current/solver.mjs"),read(d+"station.mjs"));
 assert.equal(sha(native),SOURCE.installed);const decoded=zlib.gunzipSync(native);assert.equal(sha(decoded),SOURCE.decoded);assert.equal(json(decoded).nodes.length,84);
 const textures=sourceImageBytes(arr(model));assert.deepEqual(textures.map(x=>[x.byteLength,sha(new Uint8Array(x))]),[[5443,"cc3225d7386e06f39d46000b40d4cb798c5ce7f7f135c462ecde0f90341e0556"],[7008,"5182d6f4952e309129a627a2e6fd9807ea399d596716eaca65e1822ba81b6952"]]);
});
test("eighteen exact named source nodes, 64 indexed draw primitives, 10080 triangles and all material texture anchors",()=>{
 const textures=[new T.Texture(),new T.Texture()],g=makeGeometry(arr(model),textures),j=json(model);let n=0,m=0,t=0,map=[];
 for(const v of j.nodes){const o=g.get(v.name);assert.deepEqual(o.position.toArray(),v.translation);if(v.children)for(const c of v.children)assert.equal(g.get(j.nodes[c].name).parent.name,v.name)}
 g.root.traverse(o=>{if(o.name)n++;if(o.isMesh){m++;t+=o.geometry.index.count/3;if(o.material.map)map.push(o.material.map)}});
 assert.deepEqual([n,m,t],[18,64,10080]);assert.deepEqual(map,textures);assert.equal(j.materials.length,16);assert.equal(j.meshes.length,16);
 assert.equal(g.get("coupon").children.length,0);assert.equal(g.get("coupon").parent.name,"rotor");assert.equal(g.get("rotor").parent.name,"stage_xy");assert.equal(g.get("stage_xy").parent.name,"drawer");
 const platen=new T.Box3().setFromObject(g.get("platen")).getSize(new T.Vector3());near(platen.x,.745,1e-7);near(platen.z,.595,1e-7);
 const envelope=new T.Box3();for(const name of ["platform","optics","bridge","rear","console","platen"])envelope.union(new T.Box3().setFromObject(g.get(name)));const size=envelope.getSize(new T.Vector3());for(const [i,v] of [.862,.811,.831].entries())near(size.toArray()[i],v,1e-6);
});
function placeGeometry(g,e,body,staging){
 const s=e.state,p=sourcePose(s);g.get("door_pivot").rotation.y=p.door;g.get("drawer").position.set(.054,p.drawerY,p.drawerZ);g.get("stage_xy").position.set(p.stageX,0,p.stageZ);g.get("rotor").rotation.y=p.theta;g.get("tip_HI").position.set(p.hiX,p.hiY,p.hiZ);g.get("tip_LO").position.set(p.loX,p.loY,p.loZ);
 g.get("smu_lead").visible=s.mechanical.connected;const mount=s.custody==="chuck"?g.get("coupon"):staging;mount.add(body);body.position.set(0,s.custody==="chuck"?.3054:0,0);g.root.updateMatrixWorld(true)
}
function makeBody(g){const body=makeCoupon(fixture),staging=new T.Group();staging.name="Authored_coupon_tray_mount";staging.position.set(-.62,.1416,.29);g.root.add(staging);return {body,staging}}
test("single 8×6 mm coupon body and exact 100 µm pads persist across tray, rollout and source chuck",()=>{
 const g=geometry(),{body,staging}=makeBody(g),id=body.uuid;let e=make();placeGeometry(g,e,body,staging);
 assert.equal(body.parent.name,"Authored_coupon_tray_mount");const sub=body.getObjectByName("Authored_coupon_substrate");assert.deepEqual([sub.geometry.parameters.width,sub.geometry.parameters.depth],[.008,.006]);
 for(const p of fixture.pads){const a=body.getObjectByName("Authored_pad_"+p.id);assert.deepEqual([a.geometry.parameters.width,a.geometry.parameters.depth],[.0001,.0001]);near(a.position.x,p.xM);near(a.position.z,-p.yM);near(a.position.y+a.geometry.parameters.height/2,0)}
 e=go(e,"shield","drawer","load");placeGeometry(g,e,body,staging);assert.equal(body.uuid,id);assert.equal(body.parent.name,"coupon");
 let c=body.getWorldPosition(new T.Vector3());near(c.x,.054);near(c.y,.3054-.018);near(c.z,.0215+.235);
 e=go(e,"drawer","shield");placeGeometry(g,e,body,staging);c=body.getWorldPosition(new T.Vector3());c.toArray().forEach((v,i)=>near(v,DATUM[i]));
 e=recover(e);placeGeometry(g,e,body,staging);assert.equal(body.uuid,id);assert.equal(body.parent,staging);assert(terminal(e.state));assert.equal(e.state.specimen.revision,0)
});
test("source kinematic transform aligns ideal point to original rotated pad with exact gap, not visual envelope",()=>{
 const g=geometry(),{body,staging}=makeBody(g),stage={xM:.001,yM:-.002,thetaRad:5*Math.PI/180};let e=go(ready(),["stage",stage],["aim",0],["aim",1],["land",0],["land",1]);placeGeometry(g,e,body,staging);
 for(let i=0;i<2;i++){const tip=g.get("tip_"+(i?"LO":"HI")),a=tip.getWorldPosition(new T.Vector3()),p=fixture.pads[i],b=body.localToWorld(new T.Vector3(p.xM,0,-p.yM));near(a.distanceTo(b),0);const geomBounds=new T.Box3().setFromObject(tip);assert(geomBounds.min.y<a.y-.000059);assert.equal(M.pick(e.state.mechanical.tips[i],e.state.mechanical).padId,p.id)}
 e=go(e,["land",0]);placeGeometry(g,e,body,staging);near(g.get("tip_HI").position.y-.3054,.0003);
});
function ray(g,name,local,pose){
 const p=POSES[pose],cam=new T.OrthographicCamera(-p.width/2,p.width/2,p.width/2.5,-p.width/2.5,.00008,15);cam.position.fromArray(p.position);cam.lookAt(new T.Vector3(...p.target));cam.updateMatrixWorld();
 const v=g.get(name).localToWorld(new T.Vector3(...local)).project(cam),r=new T.Raycaster();r.setFromCamera(new T.Vector2(v.x,v.y),cam);return firstVisibleHit(r,g.root)
}
test("physical source first rays reach shield, drawer, coupon, source terminal, teaching console and both independent tips",()=>{
 const g=geometry(),{body,staging}=makeBody(g);let e=make();placeGeometry(g,e,body,staging);
 for(const [name,pt,pose,act] of [["door",[.348,.003,.021],"shield","shield"],["drawer",[0,.112,.402],"drawer","drawer"],["Authored_coupon_body",[0,-.00003,0],"tray","coupon"],["smu",[.062,.133,.155],"smu","connect"],["console",[.022,.043,.043],"console","run"]])assert.equal(ray(g,name,pt,pose).action,act,name);
 e=go(e,"shield","drawer","load");placeGeometry(g,e,body,staging);assert(ray(g,"Authored_coupon_body",[0,-.00003,0],"chuck").blocked);assert.equal(ray(g,"Authored_coupon_body",[0,-.00003,0],"load-coupon").action,"coupon");
 e=go(e,"drawer","shield");placeGeometry(g,e,body,staging);
 assert.equal(ray(g,"tip_HI",[-.002,.004,.0006],"hi").action,"land-hi");assert.equal(ray(g,"tip_LO",[.002,.004,.0006],"lo").action,"land-lo");
 assert.equal(ray(g,"positioner_HI",[0,.427,0],"hi").index,0);assert.equal(ray(g,"positioner_LO",[0,.427,0],"lo").index,1);
 const blocker=new T.Mesh(new T.BoxGeometry(1,1,.02),new T.MeshBasicMaterial());blocker.name="Static_blocker";blocker.position.set(.054,.22,.5);g.root.add(blocker);g.root.updateMatrixWorld(true);
 assert(ray(g,"door",[.348,.003,.021],"shield").blocked);blocker.visible=false;assert.equal(ray(g,"console",[.022,.043,.043],"console").action,"run")
});
test("exact original conducting report and CSV with one passive physical R0 coupon",()=>{
 const e=normal(),s=e.state;assert.deepEqual(s.report,contact);assert.equal(M.csv(s.report),csv);assert.equal(s.physicalMaterialRevision,0);assert.deepEqual(s.specimen,fixture);assert.deepEqual(s.flags,FLAGS);
 assert.equal(s.report.rows[0].currentA,-.001);assert.equal(s.report.rows.at(-1).currentA,.001);assert.equal(s.report.terminalOhm,1000);
 const out=recover(e);assert(terminal(out.state));assert.deepEqual(out.state.report,s.report);assert.equal(out.state.mechanical.coupon,null);
});
test("exact original raised-tip open report and 55 µm miss are distinct modeled opens",()=>{
 let e=go(ready(),["tip",{index:0,xM:-.0005,yM:0,gapM:.000001}],["land",1],"run");assert.deepEqual(e.state.report,open);
 e=go(ready(),["miss",0],["land",0],["land",1],"run");assert.equal(e.state.report.topology,"open-contact");assert.equal(e.state.report.contacts[0].status,"missed-pad");assert.equal(e.state.report.terminalOhm,null);assert(e.state.report.rows.every(x=>x.currentA===0))
});
test("original compliance clamp and per-tip contact resistance are modeled inputs, not calibrated data",()=>{
 let e=go(landed(),["source",1],"run");let a=e.state.report.rows.at(-1);assert.equal(a.terminalV,.5);assert.equal(a.currentA,.0005);assert(a.compliance);assert.equal(e.state.report.terminalOhm,1000);
 e=go(landed(),["contactOhm",5],"run");assert.equal(e.state.report.terminalOhm,1010);near(e.state.report.rows.at(-1).currentA,1/1010,1e-12)
});
test("typed 09-03 voltage fixture uses requests only; exact original settled-voltage handoff",()=>{
 const e=go(landed(),["source",2],"run"),r=e.state.report;assert.equal(r.provenance.upstream.deviceId,"09-03");assert.equal(r.provenance.upstream.revision,1);assert.deepEqual(r.rows.map(x=>x.requestedV),setup.points.map(x=>x.request));assert.deepEqual(M.waveform(r),sourceWave);
 assert.deepEqual(setup.points.map(x=>x.currentA),r.rows.map(x=>x.currentA));assert.equal(e.state.physicalMaterialRevision,0)
});
test("source guard refuses unparked rollout, lateral seated probe motion, no coupon, no source, duplicate report and malformed payload",()=>{
 const e=make();assert.throws(()=>go(e,"drawer"),/Open the shield/);assert.throws(()=>go(e,"load"),/Open shield/);assert.throws(()=>go(e,"run"),/No source coupon/);
 const l=loaded();assert.throws(()=>go(l,"run"),/disconnected/);const a=go(l,["stage",{xM:.001,yM:-.002,thetaRad:.03}]);assert.throws(()=>go(a,"shield"),/park/);
 const t=go(l,["land",0]);assert.throws(()=>go(t,["stage",{xM:.001,yM:0,thetaRad:0}]),/Raise/);assert.throws(()=>go(t,["tip",{index:0,xM:.001,yM:0,gapM:0}]),/Raise this probe/);
 assert.throws(()=>go(l,["tip",{index:1,xM:NaN,yM:0,gapM:0}]),/Invalid probe pose/);assert.throws(()=>go(l,["contactOhm",Infinity]),/finite/);
 const v=normal();assert.throws(()=>go(v,"run"),/One analytical/);assert.deepEqual(v.state.report,contact)
});
test("journal is immutable exact replay; fabricated geometry, state, result, source, custody and event IDs rejected",()=>{
 const e=terminalNormal();assert(Object.isFrozen(e.state.report.rows));const raw=JSON.stringify(e);assert.deepEqual(machine.parse(raw),e);
 for(const change of [x=>x.state.specimen.pads[0].widthM=.0002,x=>x.state.physicalMaterialRevision=1,x=>x.state.report.rows[0].currentA=99,x=>x.state.flags.measuredCurrent=true,x=>x.source.solver="other",x=>x.state.custody="chuck",x=>x.journal[0].seq=3]){let q=JSON.parse(raw);change(q);assert.throws(()=>machine.parse(JSON.stringify(q)))}
});
test("ordered cap reserves exact safe recovery from shifted held seated source-linked witness",()=>{
 let e=go(ready(),["stage",{xM:.001,yM:-.002,thetaRad:.03}],["aim",0],["aim",1],["land",0],["land",1]);
 assert.equal(recoveryCost(e.state),9);while(e.journal.length+recoveryCost(e.state)<JOURNAL_MAX-2)e=go(e,["contactOhm",0]);
 e=go(e,"hold");assert.equal(recoveryCost(e.state),10);assert.equal(e.journal.length+recoveryCost(e.state),JOURNAL_MAX);
 e=go(e,"release");assert.throws(()=>go(e,"hold"),/recovery reserve/);const last=recover(e);assert(terminal(last.state));assert.equal(last.journal.length,JOURNAL_MAX);assert.throws(()=>go(last,"shield"),/limit/)
});
test("low-frame-rate ordered transfer retains every waypoint and exact endpoint, stale time and cancel cannot skip",()=>{
 let next,clock=1000,calls=[],done=0,enabled=true,f=createFrameMotion({request:fn=>{next=fn;return 1},cancel:()=>{},now:()=>clock,available:()=>enabled});
 f.startOrdered(5,160,(i,v)=>calls.push([i,v]),()=>done++,e=>assert.fail(e));for(let i=0;f.busy&&i<50;i++){clock+=240;next(clock)}
 assert(!f.busy);assert.equal(done,1);assert.deepEqual(calls.filter(x=>x[1]===1),[[0,1],[1,1],[2,1],[3,1],[4,1]]);assert(calls.every(x=>x[1]===.5||x[1]===1));
 f.startOrdered(2,160,(i,v)=>calls.push([i,v]),()=>done++,e=>assert.fail(e));const old=next;f.cancel();old(clock+2000);assert(!f.busy);assert.equal(done,1);assert.equal(motionProgress(999,1000,650),0);assert.deepEqual(transferSegment(2,6),{index:4,fraction:1})
});
test("unknown state suppresses custody scene and all projected coordinates; concealed framebuffer reveal only healthy actual draw",()=>{
 const g=geometry(),{body}=makeBody(g),parts=[g.get("door_pivot"),g.get("drawer"),g.get("stage_xy"),g.get("rotor"),g.get("tip_HI"),g.get("tip_LO"),body];
 applyKnown(null,parts);assert(parts.every(o=>!o.visible));assert.equal(projectWhenRecovered(null,()=>assert.fail("unknown projection")),null);const s=normal().state;applyKnown(s,parts);assert(parts.every(o=>o.visible));assert.equal(projectWhenRecovered(s,()=>123),123);
 for(const [draw,context,ok] of [[false,true,false],[true,false,false],[null,true,false],[true,true,true]])assert.equal(canRevealHeldCanvas(draw,context),ok)
});
test("true 100 µm 3D reference has exact metric endpoints independently from point geometry",()=>{
 const old=globalThis.document;globalThis.document={createElement(){return {getContext(){return {fillRect(){},fillText(){}}}}}};
 try{const g=labelScale(),bar=g.getObjectByName("Authored_100um_bar"),a=g.getObjectByName("Authored_100um_tick_0"),b=g.getObjectByName("Authored_100um_tick_1");assert.equal(bar.geometry.parameters.width,.0001);near(b.position.x-a.position.x,.0001);near(a.position.y,b.position.y)}finally{globalThis.document=old}
});
test("denied read at startup and active CAS refusal suppress custody/export/repair and restore exact prior raw",()=>{
 const raw=JSON.stringify(normal()),m=memory(raw);m.deny();let s=storeSession(machine,m);s.acquire();assert.equal(s.recoveredEnvelope,null);assert(!s.writable&&!s.canExport&&!s.canRepair);assert.throws(()=>s.export(),/unavailable/);assert.equal(m.raw(),raw);m.allow();s.acquire();assert.equal(s.export(),raw);m.deny();assert.throws(()=>s.act("connect"),/Storage hold/);assert.equal(s.recoveredEnvelope,null);assert.equal(m.raw(),raw);assert.equal(m.writes(),0)
});
test("live export checks exact prior raw; quota failure and external drift never fake state",()=>{
 const raw=JSON.stringify(normal()),m=memory(raw),s=storeSession(machine,m);s.acquire();m.quota();assert.throws(()=>s.act("connect"),/Storage hold/);assert.equal(s.recoveredEnvelope,null);assert.equal(m.raw(),raw);assert(!s.canExport);
 const b=memory(raw),ss=storeSession(machine,b);ss.acquire();b.setItem(KEY,"external");assert.throws(()=>ss.export(),/Storage hold/);assert.equal(ss.recoveredEnvelope,null);assert.equal(b.raw(),"external");
});
test("genuine relevant local StorageEvent including clear invalidates state; synthetic and unrelated storage ignored",()=>{
 const area={},other={},raw=JSON.stringify(normal()),m=memory(raw),s=storeSession(machine,m);s.acquire();
 assert(isLocalStorageMutation({isTrusted:true,key:null,storageArea:area},area));assert(isLocalStorageMutation({isTrusted:true,key:KEY,storageArea:area},area));assert(!isLocalStorageMutation({isTrusted:false,key:KEY,storageArea:area},area));assert(!isLocalStorageMutation({isTrusted:true,key:KEY,storageArea:other},area));
 m.clearExternal();s.external();assert.equal(s.recoveredEnvelope,null);assert(!s.writable&&!s.canExport);assert.equal(m.writes(),0)
});
test("UTF16 exact surrogate corruption export, explicit validated repair only",()=>{
 const bad="broken "+String.fromCharCode(0xd800,0,0xdc00,13,10),m=memory(bad),s=storeSession(machine,m);s.acquire();assert(s.corrupt&&s.canRepair&&s.canExport&&!s.writable);assert.equal(s.recoveredEnvelope,null);assert.deepEqual(Buffer.from(forensicBytes(s.export())),Buffer.from(bad,"utf16le"));
 const t=s.beginImport(true);assert.throws(()=>s.completeImport(t,"{}",consent));assert.equal(m.raw(),bad);assert.throws(()=>s.completeImport(t,JSON.stringify(normal()),{confirmed:false,contextReady:()=>true}),/confirmation/);
 s.completeImport(t,JSON.stringify(normal()),consent);assert.equal(s.export(),JSON.stringify(normal()));assert(s.writable)
});
test("terminal replacement token, duplicate/stale/read context/lease refusal and exact explicit transport",()=>{
 const old=JSON.stringify(terminalNormal()),incoming=JSON.stringify(normal()),m=memory(old),s=storeSession(machine,m);s.acquire();
 let t=s.beginImport();assert.throws(()=>s.prepareImport(t,old,{contextReady:()=>true}),/Duplicate/);s.act("shield");assert.throws(()=>s.completeImport(t,incoming,consent),/changed/);s.act("shield");
 t=s.beginImport();const prepared=s.prepareImport(t,incoming,{contextReady:()=>true});assert.throws(()=>s.commitImport(prepared,{confirmed:true,contextReady:()=>false}),/context/);s.release();assert.throws(()=>s.commitImport(prepared,consent),/changed/);s.acquire();
 t=s.beginImport();s.completeImport(t,incoming,consent);assert.equal(s.export(),incoming);assert.throws(()=>s.beginImport(),/Return the coupon/)
});
test("external peer raw write while consent pending invalidates token without hidden writes",()=>{
 const before=JSON.stringify(terminalNormal()),incoming=JSON.stringify(normal()),external=JSON.stringify(go(terminalNormal(),"shield")),m=memory(before),s=storeSession(machine,m);s.acquire();
 const p=s.prepareImport(s.beginImport(),incoming,{contextReady:()=>true});m.setItem(KEY,external);s.external();assert(!s.writable&&!s.canExport);assert.throws(()=>s.commitImport(p,consent),/changed/);assert.equal(m.raw(),external);assert.equal(m.writes(),1)
});
test("no Web Locks, competing writer, denied-read lock release",async()=>{
 const s=storeSession(machine,memory());let msg;await acquireLease(s,v=>msg=v,null);assert.match(msg,/unavailable/);assert(!s.writable);
 await acquireLease(s,v=>msg=v,{request:async(k,o,cb)=>cb(null)});assert.match(msg,/Another/);assert(!s.writable);
 const m=memory();m.deny();const x=storeSession(machine,m);let released=false;await acquireLease(x,()=>{},{request:async(k,o,cb)=>{await cb({});released=true}});await Promise.resolve();assert(released&&!x.writable)
});
class Button extends EventTarget{textContent="";focused=false;focus(){this.focused=true}}
class Dialog extends EventTarget{open=false;shows=0;closes=0;showModal(){this.open=true;this.shows++}close(){this.open=false;this.closes++;this.dispatchEvent(new Event("close"))}}
function consentFixture(){const dialog=new Dialog(),title=new Button(),message=new Button(),cancel=new Button(),accept=new Button();return {dialog,title,message,cancel,accept,consent:createReplacementConsent({dialog,title,message,cancel,accept})}}
function trigger(target,trusted=false,type="click"){const e=new Event(type,{cancelable:true});if(trusted)Object.defineProperty(e,"isTrusted",{value:true});target.dispatchEvent(e);return e}
test("one nonblocking consent with negative focus; synthetic affirmative ignored; trusted confirm once",async()=>{
 const f=consentFixture(),p=f.consent.ask();assert(f.dialog.open&&f.cancel.focused&&f.consent.pending);trigger(f.accept);assert(f.consent.pending);assert.throws(()=>f.consent.ask(),/Another replacement/);trigger(f.accept,true);assert.equal(await p,true);assert(!f.dialog.open&&!f.consent.pending);trigger(f.accept,true);assert.equal(f.dialog.closes,1)
});
test("trusted cancel, Escape and pagehide never synthesize affirmation; missing dialog refuses",async()=>{
 const f=consentFixture();let p=f.consent.ask(true);assert.match(f.title.textContent,/Repair/);trigger(f.cancel,true);assert.equal(await p,false);p=f.consent.ask();assert(trigger(f.dialog,true,"cancel").defaultPrevented);assert.equal(await p,false);p=f.consent.ask();assert(f.consent.abort());assert.equal(await p,false);f.dialog.showModal=undefined;assert.throws(()=>f.consent.ask(),/unavailable/)
});

test("new empty witness consent explicitly identifies replacement without file, default negative focus",async()=>{
 const f=consentFixture(),p=f.consent.ask(false,true);assert.match(f.title.textContent,/new dry witness/);assert.match(f.message.textContent,/empty validated witness/);assert.equal(f.accept.textContent,"Start new witness");assert(f.cancel.focused);trigger(f.cancel,true);assert.equal(await p,false)
});

test("failed/canceled source motion never advances durable record or revokes the wrong generation",()=>{
 const m=memory(),s=storeSession(machine,m);s.acquire();s.act("shield");s.act("drawer");s.act("load");const saved=s.export();
 let next,available=true,failed=0,settled=0,draws=0;const f=createFrameMotion({request:x=>{next=x;return 1},cancel:()=>{},now:()=>1000,available:()=>available});
 f.startOrdered(5,160,()=>draws++,()=>settled++,()=>{failed++;s.lose()});const stale=next;next(1001);available=false;next(1020);stale(1200);
 assert.equal(failed,1);assert.equal(settled,0);assert.equal(draws,1);assert(!f.busy&&!s.writable);assert.equal(m.raw(),saved);assert.equal(s.recoveredEnvelope.state.custody,"chuck");assert.equal(s.recoveredEnvelope.state.physicalMaterialRevision,0)
});

test("authored transfer route approaches below known platen bottom without vertical travel through the front strip",()=>{
 const tray=new T.Vector3(-.62,.1416,.29),chuck=new T.Vector3(.054,.2874,.2565),path=couponTransferPath(tray,chuck),returned=couponTransferPath(tray,chuck,true);
 assert.deepEqual(path.map(v=>v.toArray()).reverse(),returned.map(v=>v.toArray()));assert.equal(path.length,6);near(path[3].y,.293);near(path[4].y,.293);near(path[4].z,chuck.z);
 // Central front strip spans scene Z .244–.319 and X −.3185–.4265 at y .300–.320.
 // Expand the strip footprint by the exact parked coupon half-spans and
 // analytically intersect every linear route segment, not a sampled point.
 const interval=(a,b,lo,hi)=>a===b?(a>=lo&&a<=hi?[0,1]:null):[Math.min((lo-a)/(b-a),(hi-a)/(b-a)),Math.max((lo-a)/(b-a),(hi-a)/(b-a))];
 let overlaps=0;
 for(let i=0;i<path.length-1;i++){
  const a=path[i],b=path[i+1],ix=interval(a.x,b.x,-.3185-.004,.4265+.004),iz=interval(a.z,b.z,.244-.003,.319+.003);if(!ix||!iz)continue;
  const lo=Math.max(0,ix[0],iz[0]),hi=Math.min(1,ix[1],iz[1]);if(lo>hi)continue;overlaps++;
  assert(Math.max(a.y+(b.y-a.y)*lo,a.y+(b.y-a.y)*hi)<.300)
 }
 assert(overlaps>0);

});

test("terminal I–V presentation separates unit and signed endpoint labels without changing analytical axes or points",()=>{
 const source=read("../public/equipment-prototypes/05-07/current/app.mjs").toString();
 const start=source.indexOf("function graph(s){"),end=source.indexOf("function report(s){",start);assert(start>=0&&end>start);
 // Exercise exactly the authored SVG graph function with a minimal text/point
 // recorder. This is source-level layout semantics, not browser text ink.
 const nodes=[],g={replaceChildren(){nodes.length=0}},put=(root,tag,attrs={},text)=>{assert.equal(root,g);nodes.push({tag,attrs,text})},
  axesLine=(root,x1,y1,x2,y2)=>{assert.equal(root,g);nodes.push({tag:"axis",attrs:{x1,y1,x2,y2}})},fmt=(v,d=3)=>v===null?"—":Number(v).toFixed(d);
 const render=new Function("$","put","axesLine","fmt",source.slice(start,end)+";return graph")(id=>{assert.equal(id,"iv");return g},put,axesLine,fmt);
 for(const r of [contact,open,go(landed(),["source",1],"run").state.report,go(landed(),["source",2],"run").state.report]){
  render({report:r});
  const find=role=>nodes.find(v=>v.attrs["data-role"]===role),title=find("iv-title"),unit=find("iv-unit"),hi=find("iv-y-positive"),zero=find("iv-y-zero"),lo=find("iv-y-negative");
  assert.equal(title.text,"Modeled terminal I–V");assert.equal(unit.text,"I (mA)");assert.deepEqual([title.attrs.x,title.attrs.y,unit.attrs.x,unit.attrs.y,unit.attrs["text-anchor"]],[22,35,730,35,"end"]);
  const vm=Math.max(.001,...r.rows.map(x=>Math.abs(x.requestedV)),...r.rows.map(x=>Math.abs(x.terminalV))),im=Math.max(.000001,...r.rows.map(x=>Math.abs(x.currentA)));
  assert.deepEqual([hi.text,zero.text,lo.text],["+"+fmt(im*1000,3),"0","−"+fmt(im*1000,3)]);
  assert.deepEqual([hi.attrs.x,zero.attrs.x,lo.attrs.x,hi.attrs.y,zero.attrs.y,lo.attrs.y],[105,105,105,77,233,389]);
  assert([hi,zero,lo].every(n=>n.attrs["text-anchor"]==="end"));assert(hi.attrs.y-title.attrs.y>=40&&unit.attrs.x-hi.attrs.x>=600);
  assert.deepEqual(nodes.filter(n=>n.tag==="axis").map(n=>Object.values(n.attrs)),[[110,226,730,226],[420,70,420,382],[110,70,730,70],[110,382,730,382]]);
  assert.equal(nodes.find(n=>n.tag==="polyline").attrs.points,r.rows.map(v=>(420+v.terminalV/vm*310)+","+(226-v.currentA/im*155)).join(" "));
  assert.deepEqual(nodes.filter(n=>n.tag==="circle").map(n=>n.attrs),r.rows.map(v=>({cx:420+v.terminalV/vm*310,cy:226-v.currentA/im*155,r:5,class:v.compliance?"limit-point":"trace-point"})));
 }
 render({report:contact});assert.deepEqual(nodes.filter(n=>["iv-y-positive","iv-y-negative"].includes(n.attrs["data-role"])).map(n=>n.text),["+1.000","−1.000"]);
 render({report:null});assert.equal(nodes.length,2);assert.equal(nodes[1].text,"No analytical sweep");
 render(null);assert.equal(nodes.length,2);assert.equal(nodes[1].text,"No durable state recovered");
});
