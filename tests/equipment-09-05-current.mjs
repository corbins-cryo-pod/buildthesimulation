import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";import crypto from "node:crypto";import zlib from "node:zlib";
import * as M from "../public/equipment-prototypes/09-05/current/solver.mjs";
import * as G from "../public/equipment/09-06/solver.mjs";
import {SOURCE,FLAGS,FIXTURES,makeStation,terminal,recoveryCost,recoveryPlan,JOURNAL_MAX,validRoute,positionalSource,validateFixture,settingsFor} from "../public/equipment-prototypes/09-05/current/state.mjs";
import {T,makeGeometry,revealSourceRegions,triangleCount,STATIC_REGIONS,SOURCE_CONTROLS,portNames,sourceHit,controlPose,POSES,CRT,createFrameMotion,motionProgress} from "../public/equipment-prototypes/09-05/current/rig.mjs";
import {storeSession,KEY,forensicBytes,acquireLease,createLeaseSlot,createContextLifecycle,blockSyntheticContextEvent,installContextGate,verifiedModule,isLocalStorageMutation,canRevealHeldCanvas} from "../public/equipment-prototypes/09-05/current/session.mjs";
import {createReplacementConsent} from "../public/equipment-prototypes/09-05/current/consent.mjs";
const read=p=>fs.readFileSync(new URL(p,import.meta.url)),j=p=>JSON.parse(read(p)),sha=b=>crypto.createHash("sha256").update(b).digest("hex"),ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<=e,String([a,b,e]));
const dir="../public/equipment/09-05/",cur="../public/equipment-prototypes/09-05/current/",packets={register:j(cur+"register-fixture.json"),generator:j("../public/equipment/09-06/example-waveform.json"),generatorCH2:j(cur+"generator-ch2-fixture.json")},original=j(dir+"example-beam-sweep.json"),machine=makeStation(M,packets,original),model=read(dir+"465b.glb"),make=()=>machine.make();
const go=(e,...a)=>a.reduce((x,y)=>Array.isArray(y)?machine.append(x,...y):machine.append(x,y),e),route=(fixture,target)=>["route",{fixture,sourceChannel:FIXTURES[fixture].id,target}],setting=(target,field,value)=>["set",{target,field,value}],loaded=()=>go(make(),"power",["select","CH2"],route("generatorCH2","CH2"),setting("CH2","vDiv",1),setting("GLOBAL","levelV",0),"sweep"),recover=e=>recoveryPlan(e.state).reduce((q,a)=>go(q,a),e),done=()=>recover(loaded()),geometry=()=>makeGeometry(ab(model));
function mem(initial=null){let raw=initial,denied=false,quota=false,writes=0;return {getItem(){if(denied)throw Error("read denied");return raw},setItem(k,v){writes++;if(quota)throw Error("quota");raw=v},raw:()=>raw,external:v=>{raw=v},deny:()=>denied=true,allow:()=>denied=false,quota:()=>quota=true,writes:()=>writes}}
const consent={confirmed:true,contextReady:()=>true};
test("source exact original GLB/solver/12 analytic cases and independent historical model pins",()=>{
 const p={model:dir+"465b.glb",solver:dir+"solver.mjs",originalCal:dir+"example-beam-sweep.json",verification:dir+"verification.json",bindings:dir+"interaction.json",photo:"../public/equipment-reference/crystal-palace/09-05-tek465b-kok.webp",installed:"../public/simulations/crystal-palace/working-models/09-05.glb.gz",register:cur+"register-fixture.json",generator:"../public/equipment/09-06/example-waveform.json",generatorCH2:cur+"generator-ch2-fixture.json",generatorSolver:"../public/equipment/09-06/solver.mjs"};
 for(const [k,v] of Object.entries(p))assert.equal(sha(read(v)),SOURCE[k],k);assert.deepEqual(read(dir+"solver.mjs"),read(cur+"solver.mjs"));assert.equal(sha(zlib.gunzipSync(read(p.installed))),SOURCE.installedDecoded);
 const v=j(dir+"verification.json");assert.equal(v.rows.length,12);assert(v.rows.every(x=>x.pass));assert.equal(JSON.stringify(machine.reference)+"\n",read(dir+"example-beam-sweep.json").toString())
});
test("known register and CH2-only packets are exact reproducible original acceptance/generator fixtures on current runtime",()=>{
 const f={schema:"bts.analog-waveform.v1",dtS:1/256000,sampleId:"REGISTER-465B-2VPP-1KHZ",revision:1,channels:[{id:"A",unit:"V",samples:Array.from({length:8192},(_,i)=>Math.sin(2*Math.PI*i/256))}]};
 let s=G.initial();s=G.dispatch(s,"focus",1).state;s=G.dispatch(s,"configure",{amplitudeVpp:1}).state;s=G.dispatch(s,"toggle-output",1).state;const g=G.capture(s);assert(g.ok);assert.deepEqual(g.result.channels.map(c=>c.id),["CH2"]);
 assert.equal(JSON.stringify(f)+"\n",read(cur+"register-fixture.json").toString());assert.equal(JSON.stringify(g.result)+"\n",read(cur+"generator-ch2-fixture.json").toString())
});
test("unaltered direct source hierarchy, materials, exact 31,128 triangles and metric CRT 100×80mm",()=>{
 const g=geometry(),src=g.json;assert.equal(src.nodes.length,37);assert.equal(src.meshes.length,28);assert.equal(src.materials.length,14);let draws=0;g.root.traverse(o=>{if(o.isMesh)draws++});assert.equal(draws,29);assert.equal(triangleCount(g.root),31128);
 for(const n of src.nodes){const o=g.get(n.name);assert.deepEqual(o.position.toArray(),n.translation??[0,0,0]);assert.deepEqual(o.scale.toArray(),n.scale??[1,1,1]);assert.deepEqual(o.quaternion.toArray(),n.rotation??[0,0,0,1]);for(const i of n.children??[])assert.equal(g.get(src.nodes[i].name).parent.name,n.name)}
 const b=new T.Box3().setFromObject(g.root,true),d=b.getSize(new T.Vector3());near(d.x,.328,.002);near(d.y,.157,.002);near(d.z,.43745,.006);near(b.min.y,0,.0002);
 const c=new T.Box3().setFromObject(g.get("crt_graticule"),true).getSize(new T.Vector3());near(c.x,CRT.width,1e-8);near(c.y,CRT.height,1e-8);near(c.z,.001,1e-8);assert.equal(CRT.width/CRT.division,10);assert.equal(CRT.height/CRT.division,8)
});
test("five source-derived joined control regions preserve original source triangle/material geometry, no invented solids",()=>{
 const g=geometry(),original=geometry(),records=revealSourceRegions(g);assert.equal(records.length,5);assert.equal(triangleCount(g.root),31128);
 for(const s of STATIC_REGIONS){const o=g.get(s.name);assert.equal(o.userData.sourceNode,s.node);assert.equal(o.geometry.attributes.position.count/3,s.expect);assert.deepEqual(o.position.toArray(),s.center);assert.equal(o.material.name,original.get(s.node).material.name);
  const src=original.get(s.node),v=new T.Vector3(),points=[];for(let i=0;i<src.geometry.index.count;i+=3){const tri=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(src.geometry.attributes.position,src.geometry.index.array[i+k]).applyMatrix4(src.matrixWorld));
   if(tri.every(p=>Math.abs(p.x-s.center[0])<=s.rx&&Math.abs(p.y-s.center[1])<=s.ry&&Math.abs(p.z-s.center[2])<=s.rz))points.push(...tri)}
  assert.equal(points.length,s.expect*3);for(let i=0;i<points.length;i++){v.fromBufferAttribute(o.geometry.attributes.position,i).applyMatrix4(o.matrixWorld);assert(v.distanceTo(points[i])<3e-8,s.name)}
 }
});
function camera(name,ratio=1600/1340){const p=POSES[name],c=new T.OrthographicCamera(-p.width/2,p.width/2,p.width/(ratio*2),-p.width/(ratio*2),.0002,10);c.position.fromArray(p.position);c.lookAt(new T.Vector3(...p.target));c.updateMatrixWorld();return c}
function first(g,name,pose,local=[0,0,0]){const c=camera(pose),o=g.get(name),p=o.localToWorld(new T.Vector3(...local)).project(c);assert(Math.abs(p.x)<1&&Math.abs(p.y)<1,name+" offscreen");const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(p.x,p.y),c);return sourceHit(ray,g)}
function poseControls(g,s){for(const n of Object.keys(SOURCE_CONTROLS)){if(n==="front_calibrator")continue;const o=g.get(n),p=controlPose(s,n);o.position.y+=p.dy;o.position.z+=p.dz;o.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),p.rotation))}g.root.updateMatrixWorld(true)}
test("actual first visible source controls and BNCs, no through-click; source coupling slider sightline truthful",()=>{
 for(const mode of ["AC","GND","DC"]){const g=geometry();revealSourceRegions(g);let e=go(make(),"power",setting("CH1","coupling",mode),setting("CH2","coupling",mode));poseControls(g,e.state);
 for(const [name,a] of Object.entries(SOURCE_CONTROLS)){const local=name.endsWith("coupling")?[0,-.001,0]:[0,0,0],hit=first(g,name,"controls",local);assert.equal(hit?.node,name,JSON.stringify({name,mode,hit}));assert.deepEqual(hit.action,a)}
 for(const name of portNames){const hit=first(g,name,name.startsWith("rear")?"rearPorts":name.startsWith("in_")?"left":"right");assert.equal(hit?.node,name);assert.equal(hit.action.action,name.startsWith("in_")?"port":"inspect");assert(hit.source.startsWith("Static"))}
 const b=new T.Mesh(new T.BoxGeometry(.02,.02,.001),new T.MeshBasicMaterial());b.name="foreground blocker";b.position.set(-.126,.085,.23);g.root.add(b);g.root.updateMatrixWorld(true);assert(first(g,"in_ch1","left").blocked);b.visible=false;assert.equal(first(g,"in_ch1","left").action.value,"CH1")
 }
});
test("fixed common cameras contain direct original source bounds without per-view fit; CRT and 10mm metric true scale",()=>{
 const g=geometry();for(const name of ["overall","front","rear","side","installation"]){const c=camera(name);assert.equal(POSES[name].width,.72);let count=0;g.root.traverse(o=>{if(o.isMesh){const b=o.geometry.boundingBox;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const q=o.localToWorld(new T.Vector3(x,y,z)).project(c);assert(Math.abs(q.x)<.99&&Math.abs(q.y)<.99,name);count++}}});assert.equal(count,232)}
 const c=camera("crt");const a=new T.Vector3(-.05,.09,.213).project(c),b=new T.Vector3(.05,.09,.213).project(c);near((b.x-a.x)*800,1000,1e-8);const lo=new T.Vector3(0,.05,.213).project(c),hi=new T.Vector3(0,.13,.213).project(c);near((hi.y-lo.y)*670,800,1e-8)
});
test("independent per-channel source control pose and physical source transformations",()=>{
 const s=go(make(),"power",setting("CH1","vDiv",1),setting("CH2","vDiv",.005),setting("CH2","posDiv",2)).state;assert.notEqual(controlPose(s,"front_vdiv").rotation,controlPose(s,"Derived_CH2_vdiv").rotation);assert.notEqual(controlPose(s,"front_position").rotation,controlPose(s,"Derived_CH2_position").rotation);assert.equal(controlPose(null,"front_vdiv").rotation,0)
});
test("CH2-only legacy positional trap reproduced; explicit target-index adapter never silently aliases or fabricates inactive channel",()=>{
 const p=packets.generatorCH2;assert.equal(p.channels.length,1);assert.equal(p.channels[0].id,"CH2");assert(M.inspectInput(p));
 const raw={...M.initial(),input:"file",source:p,mode:"AUTO",levelV:0};assert(M.sweep({...raw,channel:"CH1"}).ok);assert.equal(M.sweep({...raw,channel:"CH2"}).code,"channel");
 const rt={fixture:"generatorCH2",sourceChannel:"CH2",target:"CH2"},normalized=positionalSource(M,p,rt);assert.equal(normalized.channels[0],null);assert.equal(normalized.channels[1],p.channels[0]);assert.equal(p.channels.length,1);
 let e=go(make(),"power",["route",rt]);assert.equal(machine.preview(e.state).code,"virtual-route");assert.throws(()=>go(e,"sweep"));
 e=go(e,["select","CH2"],setting("CH2","vDiv",1),setting("GLOBAL","levelV",0),"sweep");const d=machine.report(e.state);assert.equal(d.settings.channel,"CH2");near(d.summary.inputBncVpp,1);assert.equal(e.state.receipt.source.sourceChannel,"CH2");assert.equal(e.state.receipt.source.target,"CH2");assert.equal(e.state.receipt.source.sourceHash,SOURCE.generatorCH2);assert.equal(JSON.stringify(e).includes('"screen"'),false);
 const intentional=go(make(),"power",route("generatorCH2","CH1"),setting("CH1","vDiv",1),setting("GLOBAL","levelV",0),"sweep");assert.equal(machine.report(intentional.state).settings.channel,"CH1");assert.equal(intentional.state.receipt.source.sourceChannel,"CH2");assert.equal(intentional.state.receipt.source.target,"CH1")
});
test("unsupported, ambiguous, mismapped and stale source routes refused; known typed fixture identity and source bytes pinned",()=>{
 assert(!validRoute({fixture:"generatorCH2",sourceChannel:"CH1",target:"CH1"}));assert(!validRoute({fixture:"generatorCH2",sourceChannel:"CH2",target:0}));assert.throws(()=>validateFixture(M,"generatorCH2",packets.generator));assert.throws(()=>positionalSource(M,packets.generatorCH2,{fixture:"generatorCH2",sourceChannel:"CH1",target:"CH1"}));
 assert.throws(()=>go(make(),["route",{fixture:"mystery",sourceChannel:"CH2",target:"CH2"}]));let e=go(make(),route("cal","CH1"));assert.throws(()=>go(e,route("sine","CH2")));assert(!machine.preview(e.state).ok)
});
test("register exact 2Vpp/1kHz at 1V/div and .2ms/div, original CAL and SINGLE/normal/auto outcomes",()=>{
 let e=go(make(),"power",route("register","CH1"),setting("CH1","vDiv",1),setting("GLOBAL","levelV",0),"sweep");const d=machine.report(e.state);near(d.summary.visibleDivisions,2,1e-9);near(d.summary.estimatedPeriodS*1000/d.settings.msPerDivision,5,1e-8);near(d.windowS,.002,1e-10);assert.equal(e.state.receipt.physicalOutput,false);
 e=go(make(),"power",route("cal","CH1"),"sweep");assert.deepEqual(machine.report(e.state),original);e=go(e,"arm","sweep");assert(!e.state.armed);assert.equal(machine.report(e.state).outcome,"triggered");e=go(e,"sweep");assert.equal(machine.report(e.state).outcome,"not-armed");e=go(e,setting("GLOBAL","mode","NORM"),setting("GLOBAL","levelV",.4),"sweep");assert.equal(machine.report(e.state).outcome,"blank");e=go(e,setting("GLOBAL","mode","AUTO"),"sweep");assert.equal(machine.report(e.state).outcome,"free-run")
});
test("per-channel independent selected settings, bounded original dispatch and exact immutable canonical replay",()=>{
 let e=go(make(),"power",setting("CH1","vDiv",1),["step",{action:"step-y",target:"CH2"}],["step",{action:"cycle-coupling",target:"CH1"}]);assert.equal(e.state.channels.CH1.vDiv,1);assert.equal(e.state.channels.CH2.vDiv,.2);assert.equal(e.state.channels.CH1.coupling,"AC");assert.equal(e.state.channels.CH2.coupling,"DC");assert.throws(()=>go(e,setting("CH1","vDiv",NaN)));assert.throws(()=>go(e,setting("GLOBAL","power",true)));assert.throws(()=>go(e,["step",{action:"step-y",target:"GLOBAL"}]));
 const raw=JSON.stringify(e);assert.equal(JSON.stringify(machine.parse(raw)),raw);const o=JSON.parse(raw);o.state.channels.CH1.vDiv=.01;assert.throws(()=>machine.parse(JSON.stringify(o)));assert.throws(()=>machine.parse(raw+"\n"))
});
test("terminal cap always permits explicit disconnect and power off, no synthetic operation during replacement",()=>{
 let e=go(make(),"power",route("cal","CH1"));while(e.journal.length+recoveryCost(e.state)<JOURNAL_MAX)e=go(e,["step",{action:"step-position",target:"CH1"}]);
 assert.equal(e.journal.length,126);assert.throws(()=>go(e,["step",{action:"step-position",target:"CH1"}]));const q=recover(e);assert.equal(q.journal.length,JOURNAL_MAX);assert(terminal(q.state));
 const app=read(cur+"app.mjs").toString();assert.match(app,/session\.commitImport\(p,\{confirmed:true,contextReady:ready\}\);waveEpoch\+\+;if\(!refresh\(true,false\)\)/);assert.match(app,/session\.act\(type,p\);lastInput=from;waveEpoch\+\+;if\(!refresh\(\)\)/)
});
test("low-rate ordered source movement keeps exact midpoint, endpoint, final settle and refuses stale frame",()=>{
 let next=null,draws=[],settled=0,available=true,failed=0;const m=createFrameMotion({request:f=>{next=f;return 1},cancel:()=>{},now:()=>100,available:()=>available});
 m.startOrdered(1,180,(i,f)=>draws.push(f),()=>settled++,()=>failed++);const stale=next;next(-1);next(500);next(700);next(900);assert.deepEqual(draws,[0,.5,1]);assert.equal(settled,1);assert(!m.busy);stale(999);assert.equal(settled,1);
 m.startOrdered(1,180,()=>{},()=>{},()=>failed++);available=false;next(800);assert(!m.busy);assert.equal(failed,1);assert.equal(motionProgress(-1,100,180),0)
});
test("sticky unknown on denied startup, active drift, context reacquire or external clear; no concealed adoption",()=>{
 const a=JSON.stringify(loaded()),b=JSON.stringify(done());const m=mem(a);m.deny();const s=storeSession(machine,m);assert(!s.acquire());assert.equal(s.recoveredEnvelope,null);m.allow();assert(!s.acquire());assert(!s.canExport&&!s.writable);assert.equal(m.writes(),0);
 const fresh=storeSession(machine,m);assert(fresh.acquire());fresh.lose();fresh.release();m.external(b);assert(!fresh.restore());assert(!fresh.acquire());assert.equal(fresh.recoveredEnvelope,null);assert(!fresh.canExport);assert.equal(m.raw(),b);assert.equal(m.writes(),0);
 const x=storeSession(machine,m);assert(x.acquire());m.external(null);x.external();assert.equal(x.recoveredEnvelope,null);assert(!x.canExport&&!x.writable);assert.equal(m.writes(),0);
 const q=mem(a),z=storeSession(machine,q);assert(z.acquire());q.external(b);assert.throws(()=>z.export());assert.equal(z.recoveredEnvelope,null);assert(!z.writable)
});
test("exact same raw context recovery and quota refusal preserve source/captured state",()=>{
 const raw=JSON.stringify(loaded()),m=mem(raw),s=storeSession(machine,m);assert(s.acquire());const old=s.recoveredEnvelope;s.lose();s.release();assert(s.restore());assert(s.acquire());assert.equal(s.recoveredEnvelope,old);assert.equal(s.export(),raw);
 m.quota();assert.throws(()=>s.act("disconnect"));assert.equal(m.raw(),raw);assert.equal(m.writes(),1);assert.equal(s.recoveredEnvelope,null);assert(!s.canExport&&!s.writable)
});
test("terminal import, repair exact UTF16 forensic and stale asynchronous consent refuse untrusted mutation",()=>{
 const raw=JSON.stringify(done()),next=JSON.stringify(loaded()),m=mem(raw),s=storeSession(machine,m);assert(s.acquire());const p=s.prepareImport(s.beginImport(),next,consent);assert.throws(()=>s.commitImport(p,{confirmed:false,contextReady:()=>true}));assert.equal(m.writes(),0);s.act("power");assert.throws(()=>s.commitImport(p,consent));assert.equal(m.writes(),1);
 const f="not JSON "+String.fromCharCode(0xd800,0,0xdc00,13,10),x=mem(f),z=storeSession(machine,x);assert(z.acquire());assert(z.corrupt&&z.canRepair&&z.canExport&&!z.writable);assert.deepEqual(Buffer.from(forensicBytes(z.export())),Buffer.from(f,"utf16le"));const token=z.prepareImport(z.beginImport(true),next,consent);z.commitImport(token,consent);assert.equal(z.export(),next);assert.equal(x.writes(),1)
});
test("trusted actual GL lifecycle and localStorage scope; no synthetic authority",async()=>{
 let lost=false,l=0,r=0,stopped=0,prevented=0;const c=createContextLifecycle({isLost:()=>lost,onLost:()=>l++,onRestored:()=>++r}),ev=isTrusted=>({isTrusted,stopImmediatePropagation(){stopped++},preventDefault(){prevented++}});
 assert.equal(c.lost(ev(false)),false);assert.equal(c.restored(ev(true)),false);blockSyntheticContextEvent(ev(false));lost=true;assert(c.lost(ev(true)));assert(!c.lost(ev(true)));assert.equal(c.restored(ev(true)),false);lost=false;assert(c.restored(ev(true)));assert(!c.restored(ev(true)));assert.deepEqual([l,r,stopped,prevented],[1,1,1,2]);
 const a={},b={};assert(isLocalStorageMutation({isTrusted:true,key:KEY,storageArea:a},a));assert(isLocalStorageMutation({isTrusted:true,key:null,storageArea:a},a));assert(!isLocalStorageMutation({isTrusted:false,key:null,storageArea:a},a));assert(!isLocalStorageMutation({isTrusted:true,key:null,storageArea:b},a));assert(!canRevealHeldCanvas(false,true));assert(canRevealHeldCanvas(true,true))
});
test("lease slot retains idempotent old closure and refuses late acquisition after lost context",async()=>{
 const s=storeSession(machine,mem());let eligible=true,cbs=[],ends=0;const slot=createLeaseSlot(s,()=>eligible,()=>{},(session,msg,locks,allowed)=>new Promise(resolve=>cbs.push(()=>{const active=allowed()&&session.acquire();let live=active;resolve(()=>{ends++;if(live){live=false;session.release()}})})));
 const first=slot.acquire();cbs.shift()();assert(s.writable);eligible=false;s.lose();slot.release();eligible=true;assert(s.restore());const second=slot.acquire();await first;await Promise.resolve();assert.equal(ends,1);cbs.shift()();await second;assert(s.writable);await slot.acquire();assert.equal(ends,1);slot.release();assert(!s.writable);assert.equal(ends,2);
 const m=mem(),z=storeSession(machine,m);const no=await acquireLease(z,()=>{},null);assert(!z.writable);no()
});
test("verified module executes immutable exact original bytes, wrong digest no execution",async()=>{
 const b=read(cur+"solver.mjs"),seen=[],revoked=[];let count=0;const urls={createObjectURL(blob){const u=URL.createObjectURL(blob);seen.push(u);return u},revokeObjectURL(u){revoked.push(u);URL.revokeObjectURL(u)}};
 const importModule=async u=>{count++;const x=Buffer.from(await (await fetch(u)).arrayBuffer());assert.deepEqual(x,b);return import("data:text/javascript;base64,"+x.toString("base64"))};
 const mod=await verifiedModule(b,SOURCE.solver,{urls,importModule});assert.deepEqual(mod.sweep(mod.initial()).result,original);assert.deepEqual(seen,revoked);await assert.rejects(verifiedModule(new Uint8Array([0]),SOURCE.solver,{urls,importModule}),/digest mismatch/);assert.equal(count,1);
 const a=read(cur+"app.mjs").toString();assert.match(a,/verifiedModule\(assets.solver,SOURCE.solver\)/);assert(!a.includes('import("./solver.mjs")'))
});
test("nonblocking replacement false by default, synthetic affirmation inert",async()=>{
 class D extends EventTarget{open=false;showModal(){this.open=true}close(){this.open=false;this.dispatchEvent(new Event("close"))}}class B extends EventTarget{focus(){this.focused=true}}const d=new D(),a=new B(),b=new B(),c=createReplacementConsent({dialog:d,title:{},message:{},cancel:a,accept:b});
 let p=c.ask();b.dispatchEvent(new Event("click"));assert(c.pending&&a.focused);assert.throws(()=>c.ask());const e=new Event("click");Object.defineProperty(e,"isTrusted",{value:true});b.dispatchEvent(e);assert.equal(await p,true);p=c.ask();assert(c.abort());assert.equal(await p,false)
});

test("live raw must match before any known-state redraw and before first acquisition",()=>{
 const a=JSON.stringify(loaded()),b=JSON.stringify(done());for(const owned of [false,true]){const m=mem(a),s=storeSession(machine,m);if(owned)assert(s.acquire());assert(s.verifyCurrent());m.external(b);assert(!s.verifyCurrent());assert.equal(s.recoveredEnvelope,null);assert(!s.writable&&!s.canExport);assert(!s.acquire());assert.equal(m.raw(),b);assert.equal(m.writes(),0)}
 const a2=mem(a),s2=storeSession(machine,a2);assert(s2.acquire());a2.deny();assert(!s2.verifyCurrent());assert(!s2.canExport);a2.allow();assert(!s2.verifyCurrent());assert.equal(a2.raw(),a);assert.equal(a2.writes(),0);
 const app=read(cur+"app.mjs").toString(),rig=read(cur+"rig.mjs").toString();assert.match(app,/if\(!checkVisibleRecord\(\)\).*const e=session.recoveredEnvelope/);assert.match(app,/assets.model,sourceInput,motionFault,beforeDraw/);assert.match(rig,/function render\(\)\{if\(!ready\(\)\|\|beforeDraw\(current\)!==true\)return false/);assert.match(app,/return !session\|\|!shown\|\|session.recoveredEnvelope!==null/);assert.match(app,/function sourceInput\(hit\)\{\s*if\(!safeReady\(\)\)return;lastHit/);
});

test("actual exported inspection getters refuse exact peer drift before native restoration, including read-only and corrupt forensic paths",()=>{
 const app=read(cur+"app.mjs").toString();
 const functions=["checkVisibleRecord","observeLive","observedKnown"].map(n=>app.split("\n").find(l=>l.startsWith("function "+n+"("))).join("\n");
 const line=app.split("\n").find(l=>l.includes('Object.defineProperty(window,"scopeInspection"'));assert(line&&functions.includes("verifyCurrent"));
 const extract=new Function("session","machine","rig","counts",`let unknownPresentation=!session.recoveredEnvelope;let lastHit={node:"in_ch2"},lastInput="source in_ch2";
 function holdCanvas(v){if(v)counts.holds++}function relinquish(){counts.releases++;session.release()}
 function authority(){counts.refreshes++;unknownPresentation=true;lastHit=null;lastInput=null;rig.neutral()}
 ${functions}
 const window={};${line}return window.scopeInspection;`);
 const a=JSON.stringify(loaded()),b=JSON.stringify(done()),keys=["snapshot","metrics","project","preview","receipt","lastHit","lastInput","writable","busy","canExport","canImport","canRepair","corrupt"];
 function harness(raw=a,owned=true){
  const m=mem(raw),session=storeSession(machine,m);if(owned)assert(session.acquire());
  let current=session.recoveredEnvelope?.state??null;const counts={holds:0,releases:0,refreshes:0},rig={metrics:()=>({route:current?.route??null,sourceBodyUUID:current?"actual-same-body":null,controls:current?{x:1}:null}),project:()=>[12,20],get busy(){return !!current},neutral(){current=null}};
  return {m,session,counts,rig,q:extract(session,machine,rig,counts)}
 }
 for(const first of keys)for(const mode of ["owner","lost","read-only"]){
  const {m,session,counts,q}=harness(a,mode!=="read-only");
  if(mode==="lost")session.lose();
  assert.equal(q.snapshot().state.route.target,"CH2");assert.equal(q.metrics().sourceBodyUUID,"actual-same-body");assert(q.canExport());assert.equal(q.writable(),mode==="owner");assert.equal(q.lastHit().node,"in_ch2");
  m.external(b);q[first]();
  for(const k of ["snapshot","project","preview","receipt","lastHit","lastInput"])assert.equal(q[k](),null,first+"/"+mode+"/"+k);
  for(const k of ["writable","busy","canExport","canImport","canRepair","corrupt"])assert.equal(q[k](),false,first+"/"+mode+"/"+k);
  assert.deepEqual(q.metrics(),{route:null,sourceBodyUUID:null,controls:null});assert.deepEqual(counts,{holds:1,releases:1,refreshes:1});assert.equal(m.raw(),b);assert.equal(m.writes(),0);assert(!session.restore());assert.throws(()=>session.export());
 }
 const damaged="not JSON "+String.fromCharCode(0xd800,0,0xdc00,13,10),forensic=harness(damaged);
 assert(forensic.q.canExport()&&forensic.q.corrupt()&&forensic.q.canRepair());assert.equal(forensic.q.snapshot(),null);assert.deepEqual(Buffer.from(forensicBytes(forensic.session.export())),Buffer.from(damaged,"utf16le"));
 forensic.m.external(b);assert(!forensic.q.canExport()&&!forensic.q.corrupt()&&!forensic.q.canRepair());assert.throws(()=>forensic.session.export());assert.equal(forensic.m.writes(),0);assert.equal(forensic.m.raw(),b);
 const denied=harness();denied.m.deny();assert.equal(denied.q.receipt(),null);assert(!denied.q.canExport());denied.m.allow();assert.equal(denied.q.snapshot(),null);assert.equal(denied.m.raw(),a);assert.equal(denied.m.writes(),0)
});
test("capture before renderer rejects synthetic, trusted inconsistent and duplicate native GL events; authentic pair only reaches downstream",()=>{
 const listeners=new Map(),canvas={addEventListener(type,cb,opts={}){const l=listeners.get(type)??[];l.push({cb,capture:!!opts.capture});listeners.set(type,l)}};
 let nativeLost=false,noContext=false,downstream=[],app=[];
 const gate=installContextGate(canvas,()=>noContext?null:{isContextLost:()=>nativeLost});
 for(const type of ["webglcontextlost","webglcontextrestored"]){
  canvas.addEventListener(type,e=>downstream.push(e),{capture:false});
  canvas.addEventListener(type,e=>{if(gate.accepted(e))app.push(e)});
 }
 function dispatch(type,isTrusted){let stopped=false;const event={type,isTrusted,stopImmediatePropagation(){stopped=true}};for(const l of [...listeners.get(type)].sort((a,b)=>Number(b.capture)-Number(a.capture))){if(stopped)break;l.cb(event)}return event}
 const loss="webglcontextlost",restore="webglcontextrestored";
 for(const type of [loss,restore]){assert(!gate.accepted(dispatch(type,false)));assert(!gate.accepted(dispatch(type,true)))}
 noContext=true;assert(!gate.accepted(dispatch(loss,true)));noContext=false;nativeLost=true;
 assert(!gate.accepted(dispatch(loss,false)));assert(!gate.accepted(dispatch(restore,true)));const realLoss=dispatch(loss,true);assert(gate.accepted(realLoss));assert(!gate.accepted(dispatch(loss,true)));assert(!gate.accepted(dispatch(restore,true)));
 nativeLost=false;assert(!gate.accepted(dispatch(restore,false)));const realRestore=dispatch(restore,true);assert(gate.accepted(realRestore));assert(!gate.accepted(dispatch(restore,true)));assert(!gate.accepted(dispatch(loss,true)));
 assert.deepEqual(downstream,[realLoss,realRestore]);assert.deepEqual(app,[realLoss,realRestore]);
 const source=read(cur+"app.mjs").toString();assert(source.indexOf("const contextGate=installContextGate")<source.indexOf("rig=createRig"));assert.match(source,/webglcontextlost",e=>\{if\(contextGate.accepted\(e\)\)contexts.lost\(e\)/);assert.match(source,/webglcontextrestored",e=>\{if\(contextGate.accepted\(e\)\)contexts.restored\(e\)/)
});

test("exact presentation-only transitions clear stale verified-file and restore messages without raw mutation",()=>{
 const app=read(cur+"app.mjs").toString(),lines=["currentUnknownStatus","markUnknownPresentation","fixtureFileStatus","setFixture"].map(n=>app.split("\n").find(l=>l.startsWith("function "+n+"(")));assert(lines.every(Boolean));
 const exact=new Function("session","FIXTURES",`const nodes=Object.fromEntries(["fixture","source-channel","source-file-status","event"].map(k=>[k,{value:"",textContent:"",options:[],replaceChildren(...a){this.options=a},append(a){this.options.push(a)}}]));let unknownPresentation=false,unknownStatusKind=null,verifiedFileFixture=null,waveEpoch=0,draws=[];
 const $=k=>nodes[k],show=s=>nodes.event.textContent=s,refresh=x=>draws.push(x);class Option{constructor(text,value){this.text=text;this.value=value}}
 ${lines.join("\n")}
 return {nodes,draws,setFixture,unknown:markUnknownPresentation,verified(k){verifiedFileFixture=k;nodes["source-file-status"].textContent=fixtureFileStatus(k)},known(){unknownPresentation=false;unknownStatusKind=null},proof(){return {verifiedFileFixture,waveEpoch,unknownPresentation}}};`);
 const a=JSON.stringify(loaded()),b=JSON.stringify(done()),m=mem(a),session=storeSession(machine,m);assert(session.acquire());const q=exact(session,FIXTURES),status=()=>q.nodes["source-file-status"].textContent;
 q.setFixture("generatorCH2");assert.equal(status(),"Selected fixture: Pinned 33622A CH2-only witness. No new waveform file verified for this selection. Choose explicit named source and destination.");
 q.verified("generatorCH2");assert.equal(status(),"Exact known CH2 source file verified for selected Pinned 33622A CH2-only witness. Choose explicit named source and destination.");
 q.setFixture("generatorCH2");assert(status().startsWith("Exact known CH2 source file verified"));
 q.setFixture("register");assert.equal(status(),"Selected fixture: Register 2 Vpp nominal 1 kHz witness. No new waveform file verified for this selection. Choose explicit named source and destination.");assert.equal(q.proof().verifiedFileFixture,null);assert(q.draws.every(v=>v===false));
 q.setFixture("generatorCH2");assert(status().startsWith("Selected fixture: Pinned 33622A"));assert(!status().includes("Exact known CH2"));assert.equal(m.raw(),a);assert.equal(m.writes(),0);assert.deepEqual(session.recoveredEnvelope.state.route,{fixture:"generatorCH2",sourceChannel:"CH2",target:"CH2"});
 q.verified("generatorCH2");q.nodes.event.textContent="Session restored after explicit consent and exact replay.";m.external(b);session.external();q.unknown();assert.equal(q.nodes.event.textContent,"Current saved state unavailable; no recovered scope settings or trace. Reload required.");assert.equal(q.proof().verifiedFileFixture,null);assert.equal(session.recoveredEnvelope,null);assert(!session.writable&&!session.canExport);assert.equal(m.raw(),b);assert.equal(m.writes(),0);
 q.nodes.event.textContent="Explicit later refusal";q.unknown();assert.equal(q.nodes.event.textContent,"Explicit later refusal");
 q.known();q.unknown();assert(q.nodes.event.textContent.startsWith("Current saved state unavailable"));
 const damaged="not JSON "+String.fromCharCode(0xd800),f=mem(damaged),bad=storeSession(machine,f),v=exact(bad,FIXTURES);assert(bad.acquire());v.unknown();assert(v.nodes.event.textContent.startsWith("Current saved record damaged"));assert.equal(bad.export(),damaged);f.external(b);bad.external();v.unknown();assert(v.nodes.event.textContent.startsWith("Current saved state unavailable"));assert.equal(f.raw(),b);assert.equal(f.writes(),0);
 assert.match(app,/if\(!s\)\{markUnknownPresentation\(\);lastHit=null/);assert.match(app,/unknownPresentation=false;unknownStatusKind=null;const preview/);assert.match(app,/setFixture\(k\);verifiedFileFixture=k;\$\("source-file-status"\).textContent=fixtureFileStatus\(k\)/);
});
