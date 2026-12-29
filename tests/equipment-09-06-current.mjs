import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";import crypto from "node:crypto";import zlib from "node:zlib";
import * as M from "../public/equipment-prototypes/09-06/current/solver.mjs";
import * as Scope from "../public/equipment/09-05/solver.mjs";
import {SOURCE,FLAGS,ID,CHANNELS,PORTS,makeStation,settingsFor,toSolver,terminal,recoveryPlan,recoveryCost,JOURNAL_MAX,excerpt} from "../public/equipment-prototypes/09-06/current/state.mjs";
import {T,ROOT,LCD,makeGeometry,revealSourceRegions,triangleCount,STATIC_REGIONS,SOURCE_CONTROLS,PORT_ANCHORS,sourceHit,controlPose,POSES,createFrameMotion,motionProgress} from "../public/equipment-prototypes/09-06/current/rig.mjs";
import {storeSession,KEY,forensicBytes,acquireLease,createLeaseSlot,createContextLifecycle,installContextGate,verifiedModule,isLocalStorageMutation,canRevealHeldCanvas} from "../public/equipment-prototypes/09-06/current/session.mjs";
import {createReplacementConsent} from "../public/equipment-prototypes/09-06/current/consent.mjs";
import {REFERENCE_FILES,OUTPUT_PROFILES,verifyReferenceSet,selectRuntimeProfile,runtimeDiagnostic} from "../public/equipment-prototypes/09-06/current/runtime-profile.mjs";
const read=p=>fs.readFileSync(new URL(p,import.meta.url)),j=p=>JSON.parse(read(p)),sha=b=>crypto.createHash("sha256").update(b).digest("hex"),ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<=e,String([a,b,e]));
const dir="../public/equipment/09-06/",cur="../public/equipment-prototypes/09-06/current/",original=j(dir+"example-waveform.json"),refBytes={archiveCH1:read(dir+"example-waveform.json"),archiveCH2:read(cur+"reference-ch2.json"),observedChrome:read(cur+"observed-runtime-chrome158.json")},refs=await verifyReferenceSet(refBytes),machine=makeStation(M,refs),model=read(dir+"33622a.glb"),make=()=>machine.make();
const go=(e,...a)=>a.reduce((x,y)=>Array.isArray(y)?machine.append(x,...y):machine.append(x,y),e),set=(channelId,field,value)=>["set",{channelId,field,value}],known=()=>go(make(),"power","reference",["toggle","CH1"],"capture"),ch2=()=>go(make(),"power",["focus","CH2"],set("CH2","amplitudeVpp",1),["toggle","CH2"],"capture"),dual=()=>go(known(),["focus","CH2"],set("CH2","function","triangle"),set("CH2","frequencyHz",500),set("CH2","amplitudeVpp",.6),["toggle","CH2"],"capture");
const recover=e=>recoveryPlan(e.state).reduce((q,a)=>go(q,a),e),done=()=>recover(ch2()),geometry=()=>makeGeometry(ab(model));
function mem(initial=null){let raw=initial,denied=false,quota=false,writes=0;return {getItem(){if(denied)throw Error("read denied");return raw},setItem(k,v){writes++;if(quota)throw Error("quota");raw=v},raw:()=>raw,external:v=>{raw=v},deny:()=>denied=true,allow:()=>denied=false,quota:()=>quota=true,writes:()=>writes}}
const consent={confirmed:true,contextReady:()=>true};
test("exact direct source model, original solver, reference, ten historical analytic rows and installed comparator",()=>{
 const p={model:dir+"33622a.glb",solver:dir+"solver.mjs",example:dir+"example-waveform.json",verification:dir+"verification.json",bindings:dir+"interaction.json",contract:dir+"waveform-schema.json",sourceFront:dir+"front-view.webp",sourceDetail:dir+"front-detail.webp",sourceRear:dir+"rear-view.webp",installed:"../public/simulations/crystal-palace/working-models/09-06.glb.gz"};
 for(const [k,v] of Object.entries(p))assert.equal(sha(read(v)),SOURCE[k],k);assert.deepEqual(read(dir+"solver.mjs"),read(cur+"solver.mjs"));assert.equal(sha(zlib.gunzipSync(read(p.installed))),SOURCE.installedDecoded);
 const v=j(dir+"verification.json");assert.equal(v.rows.length,10);assert(v.rows.every(x=>x.pass));assert.equal(JSON.stringify(machine.reference)+"\n",read(dir+"example-waveform.json").toString())
});
test("original exact named CH1 example and independently generated CH2-only packet preserves byte portability",()=>{
 const a=known(),b=ch2(),r=machine.report(a.state),t=machine.report(b.state);
 assert.equal(JSON.stringify(r)+"\n",read(dir+"example-waveform.json").toString());assert.deepEqual(r.channels.map(c=>c.id),["CH1"]);
 assert.deepEqual(t.channels.map(c=>c.id),["CH2"]);assert.equal(sha(Buffer.from(JSON.stringify(t)+"\n")),"19507d4000ded94bfe11b0b084bfa4989b08d45cb373ed38bd782842d32ba680");
 assert.equal(t.sampleId,ID);assert.deepEqual(b.state.receipt.ports,[{id:"CH2",port:"out-2"}]);assert.equal(t.channels[0].parameterSnapshot.index,1);
 // Prior scope receiver's positional hazard is observed, not reproduced as a
 // connection. The generator does not insert a fake CH1 or route any packet.
 assert(Scope.inspectInput(t));assert.equal(Scope.sweep({...Scope.initial(),input:"file",source:t,channel:"CH2",mode:"AUTO"}).code,"channel");
 assert(!b.state.receipt.physicalOutput&&!b.state.flags.physicalWiring);assert(!Object.hasOwn(b.state,"route"))
});
test("original dual output, independently named settings, common sample clock and typed CSV",()=>{
 const q=dual(),r=machine.report(q.state);assert.deepEqual(r.channels.map(c=>c.id),CHANNELS);assert.deepEqual(q.state.receipt.ports,[{id:"CH1",port:"out-1"},{id:"CH2",port:"out-2"}]);
 assert.equal(r.channels[0].parameterSnapshot.function,"sine");assert.equal(r.channels[1].parameterSnapshot.function,"triangle");assert.equal(r.channels[1].metrics.nominalFrequencyHz,500);assert.equal(r.channels[0].samples.length,r.channels[1].samples.length);assert.equal(r.dtS,1/256000);assert(M.toCsv(r).startsWith("time_s,CH1_V,CH2_V\n"));assert(M.toCsv(machine.report(ch2().state)).startsWith("time_s,CH2_V\n"))
});
test("exact source original ideal reference versus load, frequency and bounded record",()=>{
 let e=known(),r=machine.report(e.state);near(r.channels[0].metrics.theoreticalVpp,1);near(r.channels[0].metrics.powerW,.0025,1e-12);near(r.channels[0].events[1].timeS-r.channels[0].events[0].timeS,.001);
 e=go(e,set("CH1","loadOhms",null),"capture");r=machine.report(e.state);near(r.channels[0].metrics.theoreticalVpp,2);near(r.channels[0].metrics.nominalFrequencyHz,1000);
 e=go(e,set("CH1","referenceOhms",null),"capture");r=machine.report(e.state);near(r.channels[0].parameterSnapshot.amplitudeVpp,2);near(r.channels[0].metrics.theoreticalVpp,2);
 assert(!r.channels[0].metrics.mismatch&&r.channels[0].metrics.powerW===0)
});
test("named settings only alter the explicit channel, original dispatch and guard before write",()=>{
 let e=go(make(),"power",["focus","CH2"]);const before=e.state.channels.CH2;
 e=go(e,set("CH1","amplitudeVpp",1));assert.equal(e.state.focus,"CH2");assert.deepEqual(e.state.channels.CH2,before);assert.equal(e.state.channels.CH1.amplitudeOC,2);
 for(const p of [{channelId:"CH3",field:"frequencyHz",value:1000},{channelId:"CH1",field:"route",value:0},{channelId:"CH1",field:"frequencyHz",value:"1000"},{channelId:"CH1",field:"amplitudeVpp",value:999},{channelId:"CH1",field:"loadOhms",value:5}])assert.throws(()=>go(e,["set",p]));
 assert.throws(()=>go(e,["clock",{clockHz:2000000,durationS:2}]));assert.throws(()=>go(e,["step",{channelId:"CH1",direction:1}]));assert.throws(()=>go(e,"capture"));assert.throws(()=>go(e,["toggle","CH3"]));
 const q=go(e,["toggle","CH2"],["clock",{clockHz:10000,durationS:.032}]);assert(!machine.preview(q.state).ok);assert.throws(()=>go(q,"capture"));assert.equal(q.state.revision,0);
 assert.deepEqual(Object.keys(e.state.channels),CHANNELS);assert.equal(toSolver(e.state).focus,1);assert.throws(()=>toSolver({...e.state,channels:{CH1:e.state.channels.CH1}}))
});
test("canonical input-only persistence and explicit terminal recovery reserve with two enabled channels",()=>{
 let e=dual();assert(!JSON.stringify(e).includes('"samples":'));assert.equal(e.state.receipt.revision,e.state.revision);assert(Object.isFrozen(e.state.channels.CH1));assert.deepEqual(machine.parse(JSON.stringify(e)),e);
 assert.deepEqual(recoveryPlan(e.state),[["toggle","CH1"],["toggle","CH2"],["power",null]]);assert.equal(recoveryCost(e.state),3);
 while(e.journal.length+recoveryCost(e.state)<JOURNAL_MAX)e=go(e,["focus",e.state.focus==="CH1"?"CH2":"CH1"]);
 assert.throws(()=>go(e,"capture"),/reserve/);const d=recover(e);assert(terminal(d.state));assert.equal(d.journal.length,JOURNAL_MAX);assert(!d.state.channels.CH1.enabled&&!d.state.channels.CH2.enabled);
 const x=JSON.parse(JSON.stringify(ch2()));x.state.receipt.channelIds=["CH1"];assert.throws(()=>machine.parse(JSON.stringify(x)));assert.throws(()=>machine.parse(JSON.stringify(done())+"\n"))
});
test("honest excerpt scale and explicit clock boundary from full original source result",()=>{
 const r=machine.report(dual().state),x=excerpt(r);assert(x.end<r.channels[0].samples.length);assert.equal(x.windowS,x.end*r.dtS);assert(x.indices[0]===0&&x.indices.at(-1)===x.end&&x.indices.length<=1602);
 for(const c of r.channels)for(const i of x.indices)assert(Math.abs(c.samples[i])<=x.bound+1e-10)
});
test("unaltered original hierarchy, material count, metric LCD and complete source triangles",()=>{
 const g=geometry(),j=g.json;assert.equal(j.nodes.length,20);assert.equal(j.meshes.length,19);assert.equal(j.materials.length,12);assert.equal(triangleCount(g.root),26221);
 for(const n of j.nodes){const o=g.get(n.name);assert.deepEqual(o.position.toArray(),n.translation??[0,0,0]);assert.deepEqual(o.quaternion.toArray(),n.rotation??[0,0,0,1]);for(const i of n.children??[])assert.equal(g.get(j.nodes[i].name).parent.name,n.name)}
 const b=new T.Box3().setFromObject(g.root,true),d=b.getSize(new T.Vector3());near(d.x,.2611,1e-7);near(d.y,.1038,1e-7);near(d.z,.3032,1e-7);
 const l=new T.Box3().setFromObject(g.get("front_lcd"),true).getSize(new T.Vector3());near(l.x,LCD.width,1e-8);near(l.y,LCD.height,1e-8);near(l.z,.001,1e-8)
});
test("all 27 joined source key regions retain exact original 5,076 triangles, positions and material",()=>{
 const g=geometry(),original=geometry(),parts=revealSourceRegions(g);assert.equal(parts.length,27);assert.equal(parts.reduce((n,x)=>n+x.triangles,0),5076);assert.equal(triangleCount(g.root),26221);
 const src=original.get("Static front switches");for(const s of STATIC_REGIONS){const o=g.get(s.name);assert.equal(o.userData.sourceNode,s.node);assert.equal(o.geometry.attributes.position.count/3,s.expect);assert.deepEqual(o.position.toArray(),s.center);assert.equal(o.material.name,src.material.name);
  const points=[];for(let i=0;i<src.geometry.index.count;i+=3){const tri=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(src.geometry.attributes.position,src.geometry.index.array[i+k]).applyMatrix4(src.matrixWorld));if(tri.every(p=>Math.abs(p.x-s.center[0])<=s.rx&&Math.abs(p.y-s.center[1])<=s.ry&&Math.abs(p.z-s.center[2])<=s.rz))points.push(...tri)}
  assert.equal(points.length,s.expect*3);for(let i=0;i<points.length;i++)assert(new T.Vector3().fromBufferAttribute(o.geometry.attributes.position,i).applyMatrix4(o.matrixWorld).distanceTo(points[i])<4e-8,s.name)
 }
});
function camera(name,ratio=1600/1340){const p=POSES[name],c=new T.OrthographicCamera(-p.width/2,p.width/2,p.width/(ratio*2),-p.width/(ratio*2),.0002,10);c.position.fromArray(p.position);c.lookAt(new T.Vector3(...p.target));c.updateMatrixWorld();return c}
function first(g,point,pose){const c=camera(pose),q=point.clone().project(c);assert(Math.abs(q.x)<1&&Math.abs(q.y)<1,JSON.stringify(q));const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(q.x,q.y),c);return sourceHit(ray,g)}
test("actual source first visible ray for each direct/derived key and source BNC anchor; no transparent proxy",()=>{
 const g=geometry();revealSourceRegions(g);
 for(const [name,a] of Object.entries(SOURCE_CONTROLS)){const pose=["front_power","front_lcd"].includes(name)||name.startsWith("Derived_soft")?"lcd":"controls",o=g.get(name),p=o.getWorldPosition(new T.Vector3()),hit=first(g,p,pose);assert.equal(hit?.node,name,JSON.stringify({name,hit}));assert.deepEqual(hit.action,a)}
 for(const [name,a] of Object.entries(PORT_ANCHORS)){const hit=first(g,new T.Vector3(...a.center),name.startsWith("rear")?"rearPorts":"ports");assert.equal(hit?.node,name,JSON.stringify({name,hit}));const {center,...k}=a;assert.deepEqual(hit.action,k)}
 const hit=first(g,new T.Vector3(-.11,.07,.15),"front");assert(!hit||hit.blocked)
});
test("fixed scale source cameras encompass original geometry without fit; exact source LCD metric and dial motion",()=>{
 const g=geometry();for(const n of ["overall","front","rear","side","installation"]){const c=camera(n);for(const o of g.nodes.filter(x=>x.isMesh)){const b=o.geometry.boundingBox;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const p=o.localToWorld(new T.Vector3(x,y,z)).project(c);assert(Math.abs(p.x)<1&&Math.abs(p.y)<1,n)}}}
 const l=camera("lcd");const a=new T.Vector3(LCD.center[0]-.0495,LCD.center[1],LCD.faceZ).project(l),b=new T.Vector3(LCD.center[0]+.0495,LCD.center[1],LCD.faceZ).project(l);near((b.x-a.x)/2*POSES.lcd.width,LCD.width,1e-9);
 const s=make().state,p=go(make(),"power",["step",{channelId:"CH1",direction:1}],["toggle","CH1"]).state;near(controlPose(p,"front_dial").rotation-controlPose(s,"front_dial").rotation,.12);assert(controlPose(p,"front_ch1").dz<0);assert.equal(controlPose(p,"front_ch2").dz,0)
});
test("low-frame-rate ordered two-phase momentary press displays both endpoints and refuses stale RAF",()=>{
 let next,available=true;const draws=[];let done=0,failed=0;const m=createFrameMotion({request:f=>(next=f,1),cancel:()=>{},now:()=>100,available:()=>available});
 m.startOrdered(2,160,(i,f)=>draws.push([i,f]),()=>done++,()=>failed++);const stale=next;next(-1);next(500);next(800);next(1100);next(1400);next(1700);assert.deepEqual(draws,[[0,0],[0,.5],[0,1],[1,.5],[1,1]]);assert.equal(done,1);assert(!m.busy);stale(999999);assert.equal(done,1);m.startOrdered(1,160,()=>{},()=>{},()=>failed++);available=false;next(800);assert(!m.busy);assert.equal(failed,1);assert.equal(motionProgress(-1,100,160),0)
});
test("sticky exact unknown at denied startup, active read mismatch, first acquisition, context restore and external clear",()=>{
 const a=JSON.stringify(ch2()),b=JSON.stringify(done());for(const owned of [false,true]){const m=mem(a),s=storeSession(machine,m);if(owned)assert(s.acquire());assert(s.verifyCurrent());m.external(b);assert(!s.verifyCurrent());assert.equal(s.recoveredEnvelope,null);assert(!s.canExport&&!s.writable&&!s.acquire());assert.equal(m.raw(),b);assert.equal(m.writes(),0)}
 const m=mem(a);m.deny();const z=storeSession(machine,m);assert(!z.acquire()&&!z.canExport);m.allow();assert(!z.acquire()&&!z.canExport);const x=storeSession(machine,m);assert(x.acquire());x.lose();m.external(b);assert(!x.restore()&&!x.acquire()&&!x.canExport);assert.equal(x.recoveredEnvelope,null);
 const q=storeSession(machine,m);assert(q.acquire());m.external(null);q.external();assert(!q.canExport&&q.recoveredEnvelope===null);assert.equal(m.writes(),0)
});
test("exact same raw context restore and quota attempt leaves original bytes unaltered",()=>{
 const a=JSON.stringify(ch2()),m=mem(a),s=storeSession(machine,m);assert(s.acquire());const old=s.recoveredEnvelope;s.lose();s.release();assert(s.restore());assert(s.acquire());assert.equal(s.recoveredEnvelope,old);assert.equal(s.export(),a);m.quota();assert.throws(()=>s.act("toggle","CH2"));assert.equal(m.raw(),a);assert.equal(m.writes(),1);assert(!s.canExport&&!s.writable)
});
test("nonterminal replacement refusal, asynchronous stale consent, exact UTF16 forensic and deliberate repair",()=>{
 const a=JSON.stringify(done()),b=JSON.stringify(ch2()),m=mem(a),s=storeSession(machine,m);assert(s.acquire());const p=s.prepareImport(s.beginImport(),b,consent);assert.throws(()=>s.commitImport(p,{confirmed:false,contextReady:()=>true}));assert.equal(m.writes(),0);s.act("power");assert.throws(()=>s.commitImport(p,consent));assert.throws(()=>s.beginImport());assert.equal(m.writes(),1);
 const f="not JSON "+String.fromCharCode(0xd800,0,0xdc00,13,10),x=mem(f),z=storeSession(machine,x);assert(z.acquire());assert(z.corrupt&&z.canRepair&&z.canExport&&!z.writable);assert.deepEqual(Buffer.from(forensicBytes(z.export())),Buffer.from(f,"utf16le"));z.commitImport(z.prepareImport(z.beginImport(true),b,consent),consent);assert.equal(z.export(),b);assert.equal(x.writes(),1)
});
test("trusted native context capture precedes renderer, no synthetic/inconsistent/duplicate events reach downstream",()=>{
 const listeners=new Map(),canvas={addEventListener(type,cb,opts={}){const l=listeners.get(type)??[];l.push({cb,capture:!!opts.capture});listeners.set(type,l)}};
 let lost=false,downstream=[],seen=[];const gate=installContextGate(canvas,()=>({isContextLost:()=>lost}));const life=createContextLifecycle({isLost:()=>lost,onLost:()=>seen.push("lost"),onRestored:()=>seen.push("restored")});
 for(const type of ["webglcontextlost","webglcontextrestored"]){canvas.addEventListener(type,()=>downstream.push(type));canvas.addEventListener(type,e=>{if(gate.accepted(e))type.endsWith("lost")?life.lost(e):life.restored(e)})}
 function event(type,isTrusted){let stop=false;const e={isTrusted,stopImmediatePropagation(){stop=true},preventDefault(){}};for(const l of [...listeners.get(type)].sort((a,b)=>Number(b.capture)-Number(a.capture))){if(stop)break;l.cb(e)}}
 event("webglcontextlost",false);event("webglcontextlost",true);event("webglcontextrestored",true);lost=true;event("webglcontextrestored",true);event("webglcontextlost",true);event("webglcontextlost",true);lost=false;event("webglcontextrestored",false);event("webglcontextrestored",true);event("webglcontextrestored",true);
 assert.deepEqual(downstream,["webglcontextlost","webglcontextrestored"]);assert.deepEqual(seen,["lost","restored"]);
 const a={},b={};assert(isLocalStorageMutation({isTrusted:true,key:KEY,storageArea:a},a));assert(isLocalStorageMutation({isTrusted:true,key:null,storageArea:a},a));assert(!isLocalStorageMutation({isTrusted:false,key:null,storageArea:a},a));assert(!isLocalStorageMutation({isTrusted:true,key:null,storageArea:b},a));assert(!canRevealHeldCanvas(false,true));assert(canRevealHeldCanvas(true,true));
 const app=read(cur+"app.mjs").toString();assert(app.indexOf("const contextGate=installContextGate")<app.indexOf("rig=createRig"))
});
test("lease slot retains old release, rejects stale acquisition and no WebLocks means read only",async()=>{
 const s=storeSession(machine,mem());let eligible=true,cbs=[],ends=0;const slot=createLeaseSlot(s,()=>eligible,()=>{},(session,msg,locks,allowed)=>new Promise(resolve=>cbs.push(()=>{const active=allowed()&&session.acquire();let live=active;resolve(()=>{ends++;if(live){live=false;session.release()}})})));
 const first=slot.acquire();cbs.shift()();assert(s.writable);eligible=false;s.lose();slot.release();eligible=true;assert(s.restore());const second=slot.acquire();await first;await Promise.resolve();assert.equal(ends,1);cbs.shift()();await second;assert(s.writable);await slot.acquire();assert.equal(ends,1);slot.release();assert(!s.writable);assert.equal(ends,2);
 const z=storeSession(machine,mem());const no=await acquireLease(z,()=>{},null);assert(!z.writable);no()
});
test("exact verified self-contained original solver module bytes execute without second URL fetch",async()=>{
 const b=read(cur+"solver.mjs"),seen=[],revoked=[];let calls=0;const urls={createObjectURL(blob){const u=URL.createObjectURL(blob);seen.push(u);return u},revokeObjectURL(u){revoked.push(u);URL.revokeObjectURL(u)}};
 const importModule=async u=>{calls++;const x=Buffer.from(await (await fetch(u)).arrayBuffer());assert.deepEqual(x,b);return import("data:text/javascript;base64,"+x.toString("base64"))};
 const mod=await verifiedModule(b,SOURCE.solver,{urls,importModule});assert.deepEqual(mod.capture(mod.dispatch(mod.initial(),"load-example").state).result,original);assert.deepEqual(seen,revoked);await assert.rejects(verifiedModule(new Uint8Array([0]),SOURCE.solver,{urls,importModule}),/digest mismatch/);assert.equal(calls,1);
 assert.match(read(cur+"app.mjs").toString(),/verifiedModule\(assets.solver,SOURCE.solver\)/)
});
test("nonblocking replacement consent rejects synthetic confirmation and defaults false",async()=>{
 class D extends EventTarget{open=false;showModal(){this.open=true}close(){this.open=false;this.dispatchEvent(new Event("close"))}}class B extends EventTarget{focus(){this.focused=true}}const d=new D(),a=new B(),b=new B(),c=createReplacementConsent({dialog:d,title:{},message:{},cancel:a,accept:b});
 let p=c.ask();b.dispatchEvent(new Event("click"));assert(c.pending&&a.focused);assert.throws(()=>c.ask());const e=new Event("click");Object.defineProperty(e,"isTrusted",{value:true});b.dispatchEvent(e);assert.equal(await p,true);p=c.ask();assert(c.abort());assert.equal(await p,false)
});
test("actual extracted live public getters refuse changed raw before native restore, neutralize once and do not mutate",()=>{
 const app=read(cur+"app.mjs").toString(),functions=["checkVisibleRecord","observeLive","observedKnown"].map(n=>app.split("\n").find(l=>l.startsWith("function "+n+"("))).join("\n"),line=app.split("\n").find(l=>l.includes('Object.defineProperty(window,"generatorInspection"'));
 const extract=new Function("session","machine","rig","counts","currentUnknownStatus",`let unknownPresentation=!session.recoveredEnvelope,lastHit={node:"port_ch2"},lastInput="source port_ch2";function holdCanvas(v){if(v)counts.holds++}function relinquish(){counts.releases++;session.release()}function authority(){counts.refreshes++;unknownPresentation=true;lastHit=null;lastInput=null;rig.neutral()} ${functions} const window={};${line}return window.generatorInspection;`);
 const a=JSON.stringify(ch2()),b=JSON.stringify(done());
 for(const first of ["snapshot","metrics","project","lastHit","lastInput","writable","busy","corrupt","canExport","canImport","canRepair","preview","receipt","report","profile"]){
  const m=mem(a),session=storeSession(machine,m);assert(session.acquire());session.lose();let current=session.recoveredEnvelope.state,counts={holds:0,releases:0,refreshes:0};
  const rig={metrics:()=>({sourceBodyUUID:current?"same-body":null,enabled:current?["CH2"]:null}),project:()=>[12,20],get busy(){return !!current},neutral(){current=null}},q=extract(session,machine,rig,counts,()=>"unknown");
  assert.equal(q.snapshot().state.focus,"CH2");assert(q.canExport());m.external(b);q[first]();
  for(const k of ["snapshot","project","preview","receipt","report","lastHit","lastInput","profile"])assert.equal(q[k](),null,first+"/"+k);
  for(const k of ["writable","busy","corrupt","canExport","canImport","canRepair"])assert.equal(q[k](),false,first+"/"+k);
  assert.equal(q.metrics().sourceBodyUUID,null);assert.deepEqual(counts,{holds:1,releases:1,refreshes:1});assert.equal(m.raw(),b);assert.equal(m.writes(),0)
 }
 assert.match(app,/if\(!s\)\{markUnknownPresentation\(\);holdCanvas\(true\);disable\(\)/);
 assert.match(app,/function beforeDraw\(shown\)/);assert.match(read(cur+"rig.mjs").toString(),/beforeDraw\(current\)!==true/);assert.match(app,/download\(JSON.stringify\(wrapper\)\+"\\n","generator-runtime-diagnostic.json"\)/)
});

test("exact full startup profile whitelist accepts observed archive and actual Chrome artifact only, malformed reference or unknown one-bit output refuses",async()=>{
 for(const [k,f] of Object.entries(REFERENCE_FILES)){assert.equal(sha(refBytes[k]),f.sha256);assert.equal(refBytes[k].length,f.bytes)}
 assert.equal(refs.archiveCH1.text,refBytes.archiveCH1.toString());assert.equal(refs.archiveCH2.text,refBytes.archiveCH2.toString());assert.equal(refs.observedChrome.text,refBytes.observedChrome.toString());assert(Object.isFrozen(refs.observedChrome.packet.channels[0].samples));
 const s=M.dispatch(M.initial(),"load-example").state,r=M.capture(s);assert.equal(machine.profile,OUTPUT_PROFILES.archiveExact);assert.equal(selectRuntimeProfile(refs,s,r),OUTPUT_PROFILES.archiveExact);
 // Exact actual diagnostic-produced Chrome bytes, not a synthetic claim
 // of another engine's numerical result. The policy admits only those
 // complete previously observed bytes, never epsilon or partial comparison.
 const measured={ok:true,result:refs.observedChrome.packet};assert.equal(selectRuntimeProfile(refs,s,measured),OUTPUT_PROFILES.chromeObserved);
 let count=0;const simulatedPolicyOnly=makeStation({...M,capture:x=>count++===0?measured:M.capture(x)},refs);assert.equal(simulatedPolicyOnly.profile,OUTPUT_PROFILES.chromeObserved);assert.deepEqual(simulatedPolicyOnly.make(),machine.make());
 const bad=JSON.parse(refs.observedChrome.text);bad.channels[0].samples[35]=.3786044232532422;assert.throws(()=>selectRuntimeProfile(refs,s,{ok:true,result:bad}),/Unrecognized exact/);
 assert.throws(()=>selectRuntimeProfile(refs,{...s,focus:1},r),/input identity/);assert.throws(()=>selectRuntimeProfile({...refs},s,r),/Unverified/);
 for(const k of Object.keys(refBytes)){const altered=Buffer.from(refBytes[k]);altered[947]^=1;await assert.rejects(verifyReferenceSet({...refBytes,[k]:altered}),/digest mismatch/)}
 await assert.rejects(verifyReferenceSet({...refBytes,archiveCH2:refBytes.archiveCH1}),/digest mismatch/);
 await assert.rejects(verifyReferenceSet({archiveCH1:refBytes.archiveCH1,archiveCH2:refBytes.archiveCH2}),/three fixed/);
 const archive=refs.archiveCH1.packet.channels[0].samples,chrome=refs.observedChrome.packet.channels[0].samples;assert.equal(archive.filter((v,i)=>!Object.is(v,chrome[i])).length,228)
});
test("exact immutable CH1 and historical CH2 reference remain distinct typed ordinary packets with original revisions, no positional alias",()=>{
 const a=refs.archiveCH1.packet,b=refs.archiveCH2.packet;assert.equal(JSON.stringify(a)+"\n",refBytes.archiveCH1.toString());assert.equal(JSON.stringify(b)+"\n",refBytes.archiveCH2.toString());
 assert.equal(a.revision,1);assert.equal(b.revision,1);assert.deepEqual(b.channels.map(c=>[c.id,c.parameterSnapshot.index]),[["CH2",1]]);
 assert.equal(sha(Buffer.from(JSON.stringify(b)+"\n")),REFERENCE_FILES.archiveCH2.sha256);assert.equal(sha(Buffer.from(JSON.stringify(machine.report(ch2().state))+"\n")),REFERENCE_FILES.archiveCH2.sha256); // actual Node result only
 assert(Scope.inspectInput(b));assert.equal(Scope.sweep({...Scope.initial(),input:"file",source:b,channel:"CH2",mode:"AUTO"}).code,"channel");
 assert(!Object.hasOwn(machine.make().state,"profile"))
});
test("runtime recomputation wrapper preserves exact source JSON CSV digests, names current profile and cannot masquerade as ordinary downstream waveform",async()=>{
 for(const e of [known(),ch2(),dual()]){
  const s=recover(e).state,result=machine.report(s),wrapper=await runtimeDiagnostic({M,result,receipt:s.receipt,profile:machine.profile,sourceFingerprints:SOURCE,flags:s.flags,runtimeIdentity:{userAgent:"Actual local Node test "+process.version,platform:process.platform}});
  assert.equal(wrapper.schema,"bts.generator.runtime-diagnostic.v1");assert(!Scope.inspectInput(wrapper));assert.equal(wrapper.pastCaptureRuntimeKnown,false);assert.equal(wrapper.downstreamCompatible,false);assert.equal(wrapper.handoffValidated,false);assert.equal(wrapper.physicalOutput,false);assert.equal(wrapper.recomputedFromCanonicalInputs,true);
  assert.equal(wrapper.producer.profile,OUTPUT_PROFILES.archiveExact);assert.equal(wrapper.producer.sourceSolverSha256,SOURCE.solver);assert.match(wrapper.producer.profileScope,/startup witness only/);assert.deepEqual(wrapper.inputReceipt,s.receipt);
  const q=wrapper.output;assert.equal(q.rawJson,JSON.stringify(result)+"\n");assert.equal(q.rawCsv,M.toCsv(result));assert.equal(q.jsonSha256,sha(Buffer.from(q.rawJson)));assert.equal(q.csvSha256,sha(Buffer.from(q.rawCsv)));assert.equal(q.jsonBytes,Buffer.byteLength(q.rawJson));assert.equal(q.csvBytes,Buffer.byteLength(q.rawCsv));assert(Object.isFrozen(wrapper.output));
  assert.deepEqual(JSON.parse(q.rawJson).channels.map(c=>c.id),s.receipt.channelIds);assert(!Object.hasOwn(wrapper,"channels"));
  assert.deepEqual(machine.parse(JSON.stringify(recover(e))),recover(e)); // exact input-only canonical unchanged
 }
 const s=ch2().state,result=machine.report(s),args={M,result,receipt:s.receipt,profile:machine.profile,sourceFingerprints:SOURCE,flags:s.flags,runtimeIdentity:{userAgent:"Node test",platform:process.platform}};
 await assert.rejects(runtimeDiagnostic({...args,profile:{...machine.profile}}),/Unverified/);
 await assert.rejects(runtimeDiagnostic({...args,receipt:{...s.receipt,ports:[{id:"CH2",port:"out-1"}]}}),/named channel/);
 await assert.rejects(runtimeDiagnostic({...args,receipt:{...s.receipt,physicalOutput:true}}),/identity/);
});
test("actual app runtime diagnostic asynchronous export refuses stale exact raw and has no ordinary runtime packet or CSV download",async()=>{
 const app=read(cur+"app.mjs").toString(),start=app.indexOf('$("export-waveform").addEventListener'),end=app.indexOf("async function replaceRecord",start);
 assert(start>=0&&end>start);const handler=app.slice(start,end);
 const rec=recover(ch2()),raw=JSON.stringify(rec),old=JSON.stringify(recover(known()));let now=raw,envelope=rec,release,watched,downloads=[],status=[],refreshes=0;
 const session={get recoveredEnvelope(){return envelope},export(){return now}};
 function makeHandler(){let click;const $=()=>({disabled:false,addEventListener(type,fn){assert.equal(type,"click");click=fn}}),runtimeDiagnostic=()=>new Promise(r=>{release=r});
  const setup=new Function("$","session","machine","M","SOURCE","runtimeDiagnostic","download","show","storageHold","authority","refresh","navigator","terminal",`let diagnosticExportPending=false,departed=false;${handler}`);
  setup($,session,machine,M,SOURCE,runtimeDiagnostic,(...v)=>downloads.push(v),x=>status.push(x),()=>{},()=>{},()=>refreshes++,{userAgent:"Node policy test",platform:"test"},terminal);return click
 }
 const click=makeHandler();await click({isTrusted:false});assert.equal(downloads.length,0);let pending=click({isTrusted:true});assert.equal(typeof release,"function");
 now=old;envelope=recover(known());release({schema:"bts.generator.runtime-diagnostic.v1"});await pending;assert.equal(downloads.length,0);assert(status.at(-1).includes("saved record changed"));
 now=raw;envelope=rec;pending=click({isTrusted:true});release({schema:"bts.generator.runtime-diagnostic.v1"});await pending;assert.equal(downloads.length,1);assert.equal(downloads[0][1],"generator-runtime-diagnostic.json");assert.equal(refreshes,2);
 assert.match(app,/references\[k\]\.text/);assert.doesNotMatch(app,/generator-modeled-waveform\.json|generator-modeled-waveform\.csv|generator-dry-receipt\.json/);
});
