import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {createHash} from "node:crypto";
import * as T from "three";
import * as solver from "../public/equipment/03-05/solver.mjs";
import {SOURCE,STATION,SCHEMA,FLAGS,BODY_ID,FIXTURE_ID,SURFACE_ID,JOURNAL_MAX,makeStation,defaults,idealDefaults,idealThickness,validConfig,validIdeal,active,terminal,recoveryCost} from "../public/equipment-prototypes/03-05/current/state.mjs";
import {KEY,storeSession,forensicBytes,installContextGate,acquireLease} from "../public/equipment-prototypes/03-05/current/session.mjs";
import {decodeGLB,embeddedImages,buildRig,GAUGE_CENTER,PARK_CENTER,PLANAR_Y,LIFT_Y,VIEWS,handlingNeeded,handlingPose,specimenPose} from "../public/equipment-prototypes/03-05/current/rig.mjs";
const b=n=>readFileSync(new URL("../public/equipment/03-05/"+n,import.meta.url)),sha=x=>createHash("sha256").update(x).digest("hex"),raw=JSON.stringify,pretty=x=>JSON.stringify(x,null,2)+"\n";
const installed=readFileSync(new URL("../public/simulations/crystal-palace/working-models/03-05.glb.gz",import.meta.url)),original=b("savannah-s100.glb"),decoded=gunzipSync(installed),fixture=JSON.parse(b("example-fit.json")),m=makeStation(solver,fixture);
const initial=()=>m.make(),add=(e,...steps)=>steps.reduce((x,k)=>m.append(x,...(Array.isArray(k)?k:[k])),e),example=()=>add(initial(),"example"),parked=()=>add(example(),"place"),running=()=>add(example(),"ideal-run"),held=()=>add(running(),"ideal-hold");
const rig=()=>buildRig(T,original,decoded),eq=(x,y)=>assert.deepEqual(x,y),near=(a,b,e=1e-10)=>assert.ok(Math.abs(a-b)<e,a+" vs "+b);
function store(seed=null){let value=seed;const q={writes:[],denyRead:false,denyWrite:false,badReadback:false,getItem(){if(q.denyRead)throw Error("denied read");return value},setItem(k,v){if(q.denyWrite)throw new DOMException("targeted quota","QuotaExceededError");q.writes.push(v);value=q.badReadback?"unverified":v},setRaw(v){value=v},get raw(){return value}};return q}
function camera(n){const v=VIEWS[n],c=new T.OrthographicCamera(-v.w/2,v.w/2,v.w*3/8,-v.w*3/8,.0001,30);c.position.fromArray(v.p);c.lookAt(new T.Vector3(...v.t));c.updateMatrixWorld();return c}
function ray(r,n,v){const c=camera(v),p=r.target(n);assert.ok(p);const q=p.clone().project(c),rr=new T.Raycaster();rr.setFromCamera(new T.Vector2(q.x,q.y),c);return r.firstHit(rr)}
const app=readFileSync(new URL("../public/equipment-prototypes/03-05/current/app.mjs",import.meta.url),"utf8");
test("all exact source pins and original archived default bytes",()=>{
 for(const [n,k] of [["savannah-s100.glb","model"],["solver.mjs","solver"],["interactions.json","contract"],["example-fit.json","fixture"],["reference-plan.json","reference"],["verification.json","verification"]])assert.equal(sha(b(n)),SOURCE[k]);
 assert.equal(sha(installed),SOURCE.installed);assert.equal(sha(decoded),SOURCE.installedDecoded);
 assert.equal(sha(readFileSync(new URL("../src/lib/equipment/03-05/solver.mjs",import.meta.url))),SOURCE.solver);
 assert.equal(pretty(solver.fit(defaults(),0)),b("example-fit.json").toString());assert.equal(b("example-fit.json").length,576);
});
test("exact original and distinct historical same native frame topology and embedded labels",()=>{
 const a=decodeGLB(original).j,z=decodeGLB(decoded).j;eq([a.nodes.length,a.meshes.length,a.meshes.reduce((n,x)=>n+x.primitives.length,0)],[12,12,24]);eq([z.nodes.length,z.meshes.length,z.scenes[0].nodes.length],[165,30,165]);
 eq(embeddedImages(original),[]);eq(embeddedImages(decoded).map(x=>sha(x)),["e3ed27b8e54d7c766d158bf6178f7e2202e6501d359217c24a211fd033058d72","3e50c1c272818d45d04ebbebaa346234c2ebac907396ac5f92746915e6500d9f"]);
 const r=rig();eq(r.source.root.position.toArray(),[0,0,0]);eq(r.prior.root.position.toArray(),[0,0,0]);eq(r.live.root.position.toArray(),[0,0,0]);
 eq(r.prior.by.Cabinet_main_shell.matrix.toArray(),z.nodes[0].matrix);assert.equal(r.prior.by.Cabinet_main_shell.matrixAutoUpdate,false);
 assert.equal(r.prior.by.dry_gauge,undefined);assert.equal(r.prior.by.dummy,undefined);
});
test("historical refinement selects only exact passive exterior guard and hinge matrices",()=>{
 const r=rig();r.apply(initial().state);assert.equal(r.exterior.length,91);assert.equal(r.exterior.filter(x=>x.name.includes("Closed_door_hinge_knuckle")).length,13);
 assert.equal(r.exterior.filter(x=>x.name.includes("Guard_")||x.name.includes("Side_hook_base")).length,78);
 assert.ok(r.exterior.every(x=>x.userData.origin==="historical-exterior"&&x.userData.passive&&!/recess|lid|port|valve|heater|precursor|pump/i.test(x.name)));
 for(const x of r.exterior){const old=r.prior.by[x.userData.sourceNode];eq(x.matrix.toArray(),old.matrix.toArray());assert.equal(x.children[0].geometry,old.children[0].geometry);assert.notEqual(x.children[0].material,old.children[0].material)}
 assert.equal(r.by.fixed_guard.visible,false);assert.equal(r.source.by.fixed_guard.visible,true);assert.ok(r.by.cabinet.visible&&r.by.chamber_witness.visible);
});
test("one same original source dummy and detached gauge, static comparators never duplicate active witness",()=>{
 const r=rig(),s=initial().state;r.apply(s);const a=r.metrics();eq(a.dummyLocal,PARK_CENTER);assert.ok(a.dummyVisible);assert.equal(a.bodyId,BODY_ID);assert.equal(a.meshes.length,1);
 const originalBytes=Array.from(r.dummy.children[0].geometry.attributes.position.array);
 const q=example().state;r.apply(q);const z=r.metrics();eq(z.dummyLocal,[.424,.788,.138]);assert.equal(z.dummyUUID,a.dummyUUID);eq(z.meshes,a.meshes);eq(Array.from(r.dummy.children[0].geometry.attributes.position.array),originalBytes);
 r.setMode("source");assert.equal(r.metrics().dummyVisible,false);assert.ok(r.source.root.visible&&!r.live.root.visible&&!r.prior.root.visible);assert.equal(r.firstHit(new T.Raycaster()),null);
 r.setMode("prior");assert.ok(r.prior.root.visible&&!r.live.root.visible&&!r.source.root.visible);assert.equal(r.target("dummy"),null);
 r.setMode("refined");assert.equal(r.metrics().dummyUUID,a.dummyUUID);r.apply(null);assert.ok(!r.source.root.visible&&!r.prior.root.visible&&!r.live.root.visible);assert.equal(r.metrics(),null);
});
test("actual nearest source gauge, dummy and inspect button plus passive handle and chamber",()=>{
 const r=rig();r.apply(initial().state);for(const [n,v,a] of [["dry_gauge","gauge","place"],["dry_gauge","gauge-top","place"],["dummy","park","check"],["inspect_button","button","check"],["fixed_handle","door",null],["chamber_witness","guard",null]]){const h=ray(r,n,v);assert.ok(h);assert.equal(h.name,n);assert.equal(h.source,true);assert.equal(h.action,a)}
 r.apply(example().state);for(const [n,v,a] of [["dry_gauge","gauge","place"],["dummy","gauge","check"],["inspect_button","button","check"]]){const h=ray(r,n,v);assert.equal(h.name,n);assert.equal(h.action,a);assert.equal(h.source,true)}
});
test("nearest passive cabinet obstruction cannot reach through to check the external gauge",()=>{
 const r=rig();r.apply(example().state);const origin=new T.Vector3(-2,.7775,.031),target=r.target("inspect_button"),dir=target.clone().sub(origin).normalize(),h=r.firstHit(new T.Raycaster(origin,dir));
 assert.ok(h&&h.action===null);assert.notEqual(h.name,"inspect_button");
});
test("same body parked and raised dry witness exact ordered lift/translate/lower path",()=>{
 const a=initial().state,z=example().state;assert.ok(handlingNeeded(a,z));const r=rig();r.apply(a);const uid=r.metrics().dummyUUID;
 const poses=[0,.125,.25,.5,.75,.875,1].map(f=>handlingPose(a,z,f));
 eq(poses.map(x=>x.phase),["lift","lift","translate","translate","lower","lower","settled"]);
 eq(poses[0].p,PARK_CENTER);assert.equal(poses[2].p[1],LIFT_Y);assert.equal(poses[3].p[1],LIFT_Y);assert.equal(poses[4].p[1],LIFT_Y);eq(poses[6].p,[.424,PLANAR_Y,.138]);
 near(poses[3].p[0],(.365+.424)/2);near(poses[3].p[2],(-.032+.138)/2);
 for(const p of poses){r.apply(z,p);assert.equal(r.metrics().dummyUUID,uid);eq(r.metrics().dummyLocal,p.p);eq(r.metrics().dummyScale,p.scale)}
 eq(handlingPose(z,a,1).p,PARK_CENTER);
});
test("all dry disc sizes stay in bounded authored park, raised overlay never claims contact",()=>{
 const e=add(initial(),["set",{...defaults(),diameterMm:140,offsetXmm:25,offsetZmm:25}]),r=rig();r.apply(e.state);const a=r.metrics();near(a.dummyBox.size[0],.140,1e-7);near(a.dummyBox.size[1],.005,1e-7);assert.ok(a.dummyBox.min[0]>.2735&&a.dummyBox.max[0]<.5685&&a.dummyBox.min[2]>-.118&&a.dummyBox.max[2]<.218);
 const z=add(e,"place").state;r.apply(z);assert.ok(r.metrics().dummyBox.min[1]>r.metrics().gaugeBox.max[1]);assert.ok(r.metrics().dummyBox.min[1]>r.metrics().buttonBox.max[1]);assert.equal(r.metrics().dummyUUID,a.dummyUUID);
 eq(specimenPose(z).p,[.446,.788,.159]);assert.equal(FLAGS.physicalClearanceQualified,false);
});
test("offset motion uses same raised source and diameter change only while parked",()=>{
 const a=example(),z=add(a,"offset");assert.ok(handlingNeeded(a.state,z.state));eq(handlingPose(a.state,z.state,1).p,[.427,.788,.14200000000000002]);assert.throws(()=>add(a,["set",{...defaults(),diameterMm:120}]),/Remove/);assert.throws(()=>add(a,["set",{...defaults(),dummyId:"other"}]),/Remove/);
 const q=add(a,"place",["set",{...defaults(),diameterMm:120}]);eq(specimenPose(q.state).scale,[1.2,1,1.2]);eq(specimenPose(q.state).p,PARK_CENTER);
});
test("original dry +1/−4/zero/null source cases and exact distinct report bytes",()=>{
 const a=example(),b1=add(initial(),["set",{...defaults(),offsetXmm:6,offsetZmm:8}],"place","check"),c=add(initial(),["set",{...defaults(),diameterMm:112,offsetXmm:0,offsetZmm:0}],"place","check");
 for(const [x,margin,fit,hash] of [[a,1,true,SOURCE.fixture],[b1,-4,false,"6c64d846a2a9cbc7d7e2a9b7394c622d509576641c423aa706ecebfd4c757e29"],[c,0,true,"0483dc3729b9d15b2dc08e1b2a2525432f1e239758c3a0f85ce991ef286b389d"]]){
  const q=m.diagnostic(x.state).fit;assert.equal(q.result.marginMm,margin);assert.equal(q.result.fits,fit);assert.equal(sha(pretty(q.result)),hash);assert.equal(q.authoritative,false);assert.equal(q.originalArchiveMatches,x===a)}
 assert.equal(m.diagnostic(initial().state).fit,null);assert.throws(()=>add(initial(),"check"),/Position/);
});
test("exact original archive only at exact default revision, repeat is a new diagnostic",()=>{
 const a=example(),z=add(a,"check");assert.ok(m.fitDiagnostic(a.state).originalArchiveMatches);assert.equal(z.state.revision,2);assert.equal(m.fitDiagnostic(z.state).originalArchiveMatches,false);assert.equal(m.fitDiagnostic(z.state).result.parentRevision,1);
 assert.equal(m.fitDiagnostic(add(z,"offset").state),null);assert.equal(m.fitDiagnostic(add(z,"place").state),null);
});
test("dry check and arithmetic receipts contain source inputs only, no runtime fitted numbers",()=>{
 const a=add(initial(),["set",{...defaults(),diameterMm:109.2387928,offsetXmm:1.223,offsetZmm:1.331}],"place","check","ideal-run","ideal-complete");
 const s=raw(a);for(const k of ['"marginMm"','"offsetMm"','"fits"','"addedPm"','"totalPm"'])assert.ok(!s.includes(k));
 assert.ok(m.fitDiagnostic(a.state).result&&m.cycleDiagnostic(a.state));assert.equal(m.fitDiagnostic(a.state).result.kind,"simulated geometry");
 assert.equal(m.fitDiagnostic(a.state).request.sourceSHA,SOURCE.solver);assert.equal(m.fitDiagnostic(a.state).request.bodyId,BODY_ID);assert.equal(m.cycleDiagnostic(a.state).request.surfaceId,SURFACE_ID);
});
test("abstract integer ruler zero unchanged, doubling added exactly, no science claim",()=>{
 const c={...idealDefaults(),initialPm:2400,growthPmPerCycle:100,cycles:0},zero=idealThickness(c);eq([zero.addedPm,zero.totalPm],[0,2400]);
 const a=idealThickness({...c,cycles:137}),b=idealThickness({...c,cycles:274});assert.equal(b.addedPm,2*a.addedPm);assert.equal(b.totalPm,c.initialPm+2*a.addedPm);assert.notEqual(b.totalPm,2*a.totalPm);assert.equal(zero.actualFilmCreated,false);assert.equal(zero.physicalMeasurement,false);assert.equal(zero.qualifiedProcess,false);
 const cap=idealThickness({surfaceId:SURFACE_ID,initialPm:10000000,growthPmPerCycle:10000,cycles:10000});eq([cap.addedPm,cap.totalPm],[100000000,110000000]);
});
test("abstract start/complete/ack leaves exact dry-source inputs, identity, revision and diagnostic unchanged",()=>{
 const a=example(),z=add(a,"ideal-run","ideal-complete","ideal-ack");
 for(const k of ["bodyId","configuration","positioned","revision","receipt"])eq(z.state[k],a.state[k]);
 eq(m.fitDiagnostic(z.state),m.fitDiagnostic(a.state));assert.equal(m.cycleDiagnostic(z.state).totalPm,10000);assert.ok(!handlingNeeded(a.state,z.state));
});
test("abstract hold/stop and recovery produce no fabricated cycle receipt",()=>{
 for(const [stop,next] of [["ideal-stop","ideal-ack"],["ideal-hold","ideal-recover"]]){const a=add(running(),stop);assert.equal(m.cycleDiagnostic(a.state),null);assert.equal(a.state.ideal.pending,null);assert.throws(()=>add(a,"ideal-complete"));const z=add(a,next);assert.equal(z.state.ideal.phase,"idle");assert.equal(m.cycleDiagnostic(z.state),null);eq(z.state.configuration,defaults())}
});
test("ideal configured input never mutates dry specimen, distinct surface only",()=>{
 const a=example(),z=add(a,["ideal-set",{...idealDefaults(),initialPm:555,cycles:0}],"ideal-run","ideal-complete");eq(z.state.configuration,a.state.configuration);assert.equal(z.state.positioned,true);eq(z.state.receipt,a.state.receipt);assert.equal(m.cycleDiagnostic(z.state).totalPm,555);assert.notEqual(SURFACE_ID,BODY_ID);
});
test("all dry geometry and hypothetical inputs reject malformed/out-of-bounds before journal mutation",()=>{
 const a=initial(),s=raw(a);for(const k of [{...defaults(),diameterMm:49.9},{...defaults(),diameterMm:140.01},{...defaults(),offsetXmm:25.1},{...defaults(),offsetZmm:-26},{...defaults(),dummyId:" "},{...defaults(),dummyId:"a".repeat(97)},{...defaults(),diameterMm:"100"},{...defaults(),offsetXmm:NaN},{...defaults(),extra:1}]){assert.equal(validConfig(k),false);assert.throws(()=>add(a,["set",k]));assert.equal(raw(a),s)}
 for(const k of [{...idealDefaults(),surfaceId:"dry-disc-01"},{...idealDefaults(),cycles:-1},{...idealDefaults(),cycles:10001},{...idealDefaults(),cycles:1.1},{...idealDefaults(),growthPmPerCycle:NaN},{...idealDefaults(),initialPm:10000001},{...idealDefaults(),initialPm:"0"},{...idealDefaults(),extra:1}]){assert.equal(validIdeal(k),false);assert.throws(()=>add(a,["ideal-set",k]));assert.equal(raw(a),s)}
});
test("typed configuration canonical key order and exact no silent normalization",()=>{
 const z=add(initial(),["set",{offsetZmm:-0,offsetXmm:2,diameterMm:100,dummyId:"label"}]);eq(Object.keys(z.journal[0].payload),["dummyId","diameterMm","offsetXmm","offsetZmm"]);assert.equal(Object.is(z.journal[0].payload.offsetZmm,-0),false);eq(m.parse(raw(z)),z);
 const q=JSON.parse(raw(z));q.journal[0].payload={offsetZmm:0,offsetXmm:2,diameterMm:100,dummyId:"label"};assert.throws(()=>m.parse(raw(q)),/Canonical/);
});
test("canonical replay rejects malformed identities, chronology, shadow schema, whitespace and old result import",()=>{
 const a=add(example(),"ideal-run","ideal-complete"),s=raw(a);for(const mut of [x=>x.schema="old",x=>x.deviceId="other",x=>x.source.solver="bad",x=>x.journal[0].seq=0,x=>x.state.bodyId="other",x=>x.state.ideal.receipt.flags.actualFilmCreated=true,x=>x.state.receipt.configuration.diameterMm=110]){const q=JSON.parse(s);mut(q);assert.throws(()=>m.parse(raw(q)))}
 for(const q of [" "+s,s+"\r\n",'{"schema":"shadow",'+s.slice(1),"{",raw(fixture),raw(m.diagnostic(a.state))])assert.throws(()=>m.parse(q));
 eq(m.parse(s),a);
});
test("journal recovery reserve protects mounted dry body and abstract running hold/recover/removal at cap",()=>{
 let e=add(initial(),"place");
 for(let k=0;k<JOURNAL_MAX-5;k++)e=add(e,["set",{...defaults(),offsetXmm:k%2?3:4}]);
 assert.equal(e.journal.length,JOURNAL_MAX-4);e=add(e,"ideal-run");assert.equal(e.journal.length,JOURNAL_MAX-3);assert.equal(recoveryCost(e.state),3);
 assert.throws(()=>add(e,"place"));e=add(e,"ideal-hold","ideal-recover","place");assert.equal(e.journal.length,JOURNAL_MAX);assert.ok(terminal(e.state));assert.throws(()=>add(e,"place"));
});
test("repeated interrupted ideal checkpoints cannot exhaust same-body remove reserve",()=>{
 let e=add(initial(),"place");for(let i=0;i<63;i++)e=add(e,"ideal-run","ideal-hold","ideal-recover");assert.equal(e.journal.length,190);assert.throws(()=>add(e,"ideal-run"),/reserve/);e=add(e,"place");assert.ok(terminal(e.state));eq(m.parse(raw(e)),e);
});
test("all source dry and abstract events are strictly typed; idle and mounted guards",()=>{
 const a=example();assert.throws(()=>add(a,"reset-fit"),/Remove/);assert.throws(()=>add(a,"check",1));assert.throws(()=>add(initial(),"example",{}));assert.throws(()=>add(running(),"place"));assert.throws(()=>add(running(),["ideal-set",idealDefaults()]));assert.throws(()=>add(initial(),"ideal-complete"));assert.throws(()=>add(initial(),"unknown"));
});
test("one exclusive session writer, invalid source action does not write",()=>{
 const s=store(),a=storeSession(m,s);assert.ok(a.acquire());a.act("example");assert.equal(s.writes.length,1);assert.equal(a.exportCurrent(),s.raw);assert.throws(()=>a.act("reset-fit"));assert.equal(s.writes.length,1);a.act("place");assert.equal(s.writes.length,2);assert.ok(a.canImport);
});
test("exact initial peer drift before first acquire refuses silent adoption",()=>{
 const s=store(raw(initial())),a=storeSession(m,s);s.setRaw(raw(example()));assert.equal(a.acquire(),false);assert.ok(a.unknown&&a.storageBlocked&&!a.writable&&!a.leaseHeld);assert.equal(s.writes.length,0);assert.throws(()=>a.exportCurrent());
});
test("unreadable startup and denied live export preserve exact raw without default assertion",()=>{
 const s=store(raw(example()));s.denyRead=true;let a=storeSession(m,s);assert.ok(a.unknown&&a.storageDenied&&!a.acquire()&&!a.canExport&&!a.canRepair);assert.equal(s.writes.length,0);
 s.denyRead=false;a=storeSession(m,s);assert.ok(a.acquire());s.denyRead=true;assert.throws(()=>a.exportCurrent());assert.ok(a.unknown&&!a.writable&&!a.canExport&&!a.leaseHeld);assert.equal(s.raw,raw(example()));assert.equal(s.writes.length,0);
});
test("native restoration verifies live raw before queued storage event",()=>{
 const s=store(raw(example())),a=storeSession(m,s);a.acquire();a.lose();s.setRaw(raw(parked()));assert.equal(a.restore(),false);assert.ok(a.unknown&&!a.leaseHeld&&!a.canExport);assert.equal(s.raw,raw(parked()));assert.equal(s.writes.length,0);
});
test("quota failed write proves prior raw and refuses writer; uncertain readback unknown",()=>{
 const s=store(raw(initial())),a=storeSession(m,s);a.acquire();s.denyWrite=true;assert.throws(()=>a.act("place"));assert.equal(a.exportCurrent(),raw(initial()));assert.ok(!a.writable&&!a.unknown);assert.equal(s.writes.length,0);
 s.denyWrite=false;const q=storeSession(m,s);q.acquire();s.badReadback=true;assert.throws(()=>q.act("place"));assert.ok(q.unknown&&!q.canExport&&!q.leaseHeld);
});
test("explicit repair preserves UTF16LE raw code units incl NUL/surrogates/CRLF and refuses implicit replacement",()=>{
 const corrupt=String.fromCharCode(65,0,0xd800,66,0xdc00,13,10),s=store(corrupt),a=storeSession(m,s);assert.ok(a.acquire()&&a.canRepair&&a.unknown&&!a.writable);eq([...forensicBytes(a.exportCurrent())],[65,0,0,0,0,216,66,0,0,220,13,0,10,0]);
 const t=a.beginImport(true),p=a.prepareImport(t,raw(parked()),{contextReady:()=>true});assert.throws(()=>a.commitImport(p,{confirmed:false,contextReady:()=>true}));assert.equal(s.raw,corrupt);a.commitImport(p,{confirmed:true,contextReady:()=>true});assert.equal(s.raw,raw(parked()));assert.ok(a.writable&&!a.unknown);
});
test("unsupported/noncanonical legacy and malformed files forensic only, no consent or mutation",()=>{
 const a=raw(parked());for(const q of [" "+a,a+"\n",'{"schema":"shadow",'+a.slice(1),raw(fixture)]){
  const s=store(q),x=storeSession(m,s);x.acquire();assert.ok(x.unknown&&x.canRepair&&!x.writable);assert.equal(x.exportCurrent(),q);assert.throws(()=>x.prepareImport(x.beginImport(true),q,{contextReady:()=>true}));assert.equal(s.writes.length,0);
  const v=store(raw(parked())),y=storeSession(m,v);y.acquire();assert.throws(()=>y.prepareImport(y.beginImport(),q,{contextReady:()=>true}));assert.equal(v.writes.length,0);
 }
});
test("whole import only from terminal dry parked and abstract acknowledged state",()=>{
 for(const e of [example(),running(),held(),add(running(),"ideal-complete")]){const s=store(raw(e)),a=storeSession(m,s);a.acquire();assert.throws(()=>a.beginImport());assert.equal(s.writes.length,0)}
 const s=store(raw(parked())),a=storeSession(m,s);a.acquire();const token=a.beginImport(),p=a.prepareImport(token,raw(example()),{contextReady:()=>true});a.commitImport(p,{confirmed:true,contextReady:()=>true});assert.equal(s.raw,raw(example()));assert.equal(s.writes.length,1);assert.ok(!a.canImport);
});
test("stale async import after same owner event, peer direct write or changed context refuses",()=>{
 for(const mode of ["owner","peer","cleared","denied","context","lease"]){const s=store(raw(parked())),a=storeSession(m,s);a.acquire();const t=a.beginImport(),ctx={live:true};
  if(mode==="owner")a.act("place");if(mode==="peer")s.setRaw(raw(example()));if(mode==="cleared")s.setRaw(null);if(mode==="denied")s.denyRead=true;if(mode==="context")ctx.live=false;if(mode==="lease")a.release();
  const before=s.raw,n=s.writes.length;assert.throws(()=>a.prepareImport(t,raw(example()),{contextReady:()=>ctx.live}));assert.equal(s.raw,before);assert.equal(s.writes.length,n);
 }
});
test("pending trusted consent cannot overwrite newer peer raw for valid or corrupt repair",()=>{
 for(const repair of [false,true]){const s=store(repair?"damaged raw":raw(parked())),a=storeSession(m,s);a.acquire();const token=a.beginImport(repair),p=a.prepareImport(token,raw(example()),{contextReady:()=>true});s.setRaw(raw(held()));assert.throws(()=>a.commitImport(p,{confirmed:true,contextReady:()=>true}));assert.ok(a.unknown&&!a.writable&&!a.leaseHeld);assert.equal(s.raw,raw(held()));assert.equal(s.writes.length,0)}
});
test("lease callback validates direct peer drift and releases unsuccessful grant",async()=>{
 const s=store(raw(parked())),a=storeSession(m,s),notes=[];let finished=false;
 const locks={request(key,opts,cb){assert.equal(key,KEY);eq(opts,{ifAvailable:true,mode:"exclusive"});s.setRaw(raw(example()));return Promise.resolve(cb({name:key})).then(()=>{finished=true})}};
 const release=await acquireLease(a,x=>notes.push(x),locks);release();await Promise.resolve();assert.ok(finished&&a.unknown&&!a.leaseHeld&&!a.writable&&notes.length);assert.equal(s.writes.length,0);
});
test("genuine native GL capture gate rejects synthetic/inconsistent or duplicate event before renderer",()=>{
 const handlers={},c={addEventListener(n,f,o){assert.equal(o.capture,true);handlers[n]=f}},state={lost:false},gate=installContextGate(c,()=>({isContextLost:()=>state.lost}));
 function event(name,trusted,lost){state.lost=lost;let stopped=false;const x={isTrusted:trusted,stopImmediatePropagation(){stopped=true}};handlers[name](x);return {accepted:gate.accepted(x),stopped}}
 eq(event("webglcontextlost",false,false),{accepted:false,stopped:true});eq(event("webglcontextrestored",true,false),{accepted:false,stopped:true});eq(event("webglcontextlost",true,false),{accepted:false,stopped:true});eq(event("webglcontextlost",true,true),{accepted:true,stopped:false});eq(event("webglcontextlost",true,true),{accepted:false,stopped:true});eq(event("webglcontextrestored",false,true),{accepted:false,stopped:true});eq(event("webglcontextrestored",true,true),{accepted:false,stopped:true});eq(event("webglcontextrestored",true,false),{accepted:true,stopped:false});
});

// Extract the actual app closures rather than implementing a second authority
// model. These are deterministic local CPU regressions, not browser claims.
function observer(session,{busy=true,refreshLog=[]}={}){
 const a=app.indexOf("const known=()=>"),b=app.indexOf("function report(",a),c=app.indexOf("function rayAt("),d=app.indexOf("function doHit(",c),e=app.indexOf("function sceneAudit()"),f=app.indexOf("async function startXR",e),g=app.indexOf(' Object.defineProperty(window,"savannahInspection"'),h=app.indexOf("\n}",g);
 assert.ok(a>=0&&b>a&&c>=0&&d>c&&e>=0&&f>e&&g>=0&&h>g);
 const win={},code=`const renderer={getContext:()=>({isContextLost:()=>false})},contextReady=true,departed=false,mode="refined",consentPending=null,motion=busy?{kind:"handling"}:null,copy=x=>JSON.parse(JSON.stringify(x)),diagnostic={cached:true},knownFit=true,lastFrame={cached:true},lastInput={cached:true},xrSession=null,rig={metrics:()=>({cached:true}),target:()=>({cached:true})},projectPoint=x=>x;const refresh=(...x)=>refreshLog.push(x);${app.slice(a,b)}${app.slice(c,d)}${app.slice(e,f)}${app.slice(g,h)};return window.savannahInspection;`;
 return {api:new Function("session","busy","refreshLog","window",code)(session,busy,refreshLog,win),refreshLog};
}
test("every actual public first authority getter observes peer change/clear/denial before storage notification",()=>{
 const getters={writable:false,leaseHeld:false,unknownSaved:true,corrupt:false,canRepair:false,busy:false,snapshot:null,checkpoint:null,diagnostic:null,knownArchive:null,scene:null,metrics:null,lastFrame:null,lastInput:null};
 for(const start of ["valid","corrupt"])for(const alter of ["changed","cleared","denied"])for(const [key,expected] of Object.entries(getters)){
  const original=start==="valid"?raw(example()):String.fromCharCode(65,0,0xd800,66,0xdc00),s=store(original),session=storeSession(m,s);assert.ok(session.acquire());const {api,refreshLog}=observer(session);
  if(alter==="changed")s.setRaw(raw(held()));if(alter==="cleared")s.setRaw(null);if(alter==="denied")s.denyRead=true;
  assert.equal(api[key](),expected,start+"/"+alter+"/"+key);assert.equal(refreshLog.length,1);eq(refreshLog[0],[false,false]);assert.ok(session.unknown&&!session.leaseHeld&&!session.writable&&!session.canExport);assert.equal(s.writes.length,0);
  for(const [k,v] of Object.entries(getters))assert.equal(api[k](),v);
  assert.equal(api.project("dry_gauge"),null);assert.equal(api.firstHit(100,100),null);
 }
});
test("actual public authority getters valid current and exact damaged repair only",()=>{
 const s=store(raw(example())),a=storeSession(m,s);a.acquire();const q=observer(a).api;assert.ok(q.writable()&&q.leaseHeld()&&!q.unknownSaved()&&q.busy());assert.equal(q.snapshot().state.bodyId,BODY_ID);
 const c=store("damaged bytes"),b=storeSession(m,c);b.acquire();const r=observer(b).api;assert.ok(!r.writable()&&r.leaseHeld()&&r.unknownSaved()&&r.corrupt()&&r.canRepair()&&!r.busy());assert.equal(r.snapshot(),null);
});
test("actual unavailable renderer clears every model/custody/diagram field and stale data attributes",()=>{
 const a=app.indexOf("function clearOutput()"),b=app.indexOf("const fmt=",a),inputs=JSON.parse(app.match(/const inputs=(\[[^;]+\]);/)[1]),ids=JSON.parse(app.match(/const readonlyIds=(\[[^;]+\]);/)[1]);const nodes=new Map();
 const $=id=>{if(!nodes.has(id))nodes.set(id,{textContent:"cached",value:"cached",hidden:true,style:{visibility:"visible"},dataset:{config:"raw",checked:"true",totalPm:"10",addedPm:"5"},children:["cached"],replaceChildren(...x){this.children=x}});return nodes.get(id)};
 const canvas=$("instrument"),document={createElement:()=>({})};const f=new Function("$","canvas","inputs","readonlyIds","document",`let lastSyncedEnvelope={};${app.slice(a,b)};unavailable("Denied exact live read");return lastSyncedEnvelope;`);
 assert.equal(f($,canvas,inputs,ids,document),null);assert.equal(canvas.style.visibility,"hidden");assert.equal($("scene-unavailable").hidden,false);assert.equal($("unknown-fit").hidden,false);assert.equal($("unknown-ideal").hidden,false);
 for(const id of ids)assert.equal($(id).textContent,"Unavailable");for(const id of inputs)assert.equal($(id).value,"");
 for(const id of ["fit-plot","ideal-plot"]){eq($(id).children,[]);for(const k of ["config","checked","totalPm","addedPm"])assert.ok(!Object.hasOwn($(id).dataset,k))}
 assert.equal($("journal").children[0].textContent,"Unavailable");assert.equal($("handling-progress").value,0);assert.equal($("ideal-progress").value,0);
});
test("actual refresh after live denied raw hides original/refined/history and clears authority,motion,diagnostics",()=>{
 const a=app.indexOf("function refresh("),b=app.indexOf("function readFit(",a),s=store(raw(example())),session=storeSession(m,s);session.acquire();s.denyRead=true;
 const calls=[],rig={apply:p=>calls.push(["apply",p])},$=()=>({textContent:""}),state=()=>session.unknown?null:session.envelope.state;
 const f=new Function("session","rig","state","$","calls",`let operationEpoch=3,operatorEpoch=2,motion={kind:"handling"},lastFrame={cached:true},lastInput={cached:true},pointerDown={},diagnostic={cached:true},knownFit=true;const releaseLease=()=>calls.push(["release"]),liveContext=()=>true,unavailable=x=>calls.push(["unavailable",x]),updateDisabled=()=>calls.push(["disabled"]),updateDiagnostic=()=>{throw Error("cached view asserted")},canvas={style:{}},setReadout=()=>{throw Error("cached readout asserted")},requestDraw=()=>{throw Error("cached drawing asserted")};${app.slice(a,b)};refresh(false,true);return {motion,lastFrame,lastInput,pointerDown,diagnostic,knownFit,operationEpoch,operatorEpoch};`);
 const q=f(session,rig,state,$,calls);eq(q,{motion:null,lastFrame:null,lastInput:null,pointerDown:null,diagnostic:null,knownFit:false,operationEpoch:4,operatorEpoch:3});assert.ok(calls.some(x=>x[0]==="release"));assert.ok(calls.some(x=>x[0]==="apply"&&x[1]===null));assert.ok(calls.some(x=>x[0]==="unavailable"));assert.equal(s.writes.length,0);
});
function advanceFixture(kind){
 const a=app.indexOf("function advance(ts)"),b=app.indexOf("function frame(ts)",a);assert.ok(a>=0&&b>a);const storage=store(raw(initial())),session=storeSession(m,storage);session.acquire();const from=session.envelope.state,e=session.act(kind==="handling"?"place":"ideal-run"),r=rig();r.apply(from);
 const f=new Function("session","rig","handlingPose","from","e","kind","copy",`let operationEpoch=1,motion={kind,epoch:1,envelope:e,from,to:e.state,start:null,last:null,fraction:0},lastFrame=null;const state=()=>session.envelope.state,canOperate=()=>session.verifyCurrent()&&session.writable,activeDocuments=new Map(),$=id=>{if(!activeDocuments.has(id))activeDocuments.set(id,{});return activeDocuments.get(id)},report=()=>{},refresh=()=>{rig.apply(state())},cancelMotion=()=>{motion=null;operationEpoch++;lastFrame=null;rig.apply(session.unknown?null:state())};${app.slice(a,b)};return {step(ts){advance(ts);return {frame:lastFrame?copy(lastFrame):null,motion:!!motion,epoch:operationEpoch}},invalidate(){operationEpoch++}};`);
 return {api:f(session,r,handlingPose,from,e,kind,x=>JSON.parse(JSON.stringify(x))),storage,session,rig:r};
}
test("actual handling advance uses each real-timestamp interior phase on large frame gap, exactly one durable place event",()=>{
 const q=advanceFixture("handling"),uid=q.rig.metrics().dummyUUID,first=q.api.step(100);assert.equal(first.frame.fraction,0);
 const times=[2500,2600,2700,2800,2900,3000],frames=times.map(t=>q.api.step(t).frame);
 eq(frames.map(x=>x.fraction),[.125,.25,.5,.75,.875,1]);eq(frames.map(x=>x.timestamp),times);assert.ok(frames.every(x=>x.dummyUUID===uid&&x.sequence===1));
 eq(frames.map(x=>x.phase),["lift","translate","translate","lower","lower","settled"]);assert.equal(frames.at(-1).settledSequence,1);assert.equal(q.storage.writes.length,1);eq(q.rig.metrics().dummyLocal,[.424,.788,.138]);assert.equal(q.api.step(3100).motion,false);
});
test("actual abstract advance never changes dry body, exact completion only at current final epoch",()=>{
 const q=advanceFixture("ideal"),a=q.rig.metrics(),first=q.api.step(100);assert.equal(first.frame.fraction,0);assert.equal(q.api.step(100).frame.timestamp,100);
 const frames=[2200,2300,2400,2500].map(t=>q.api.step(t).frame);eq(frames.map(x=>x.fraction),[.25,.5,.75,1]);assert.ok(frames.every(x=>x.dummyUUID===a.dummyUUID&&x.bodyId===BODY_ID&&raw(x.dummyLocal)===raw(a.dummyLocal)));
 assert.equal(frames.at(-1).settledSequence,2);assert.equal(q.storage.writes.length,2);assert.equal(q.session.envelope.state.ideal.phase,"complete");assert.equal(m.cycleDiagnostic(q.session.envelope.state).addedPm,10000);q.api.step(2600);assert.equal(q.storage.writes.length,2);
});
test("actual stale epoch or changed live raw cancels pending animation without fabricated completion",()=>{
 for(const k of ["epoch","peer"]){const q=advanceFixture("ideal");q.api.step(100);if(k==="epoch")q.api.invalidate();else q.storage.setRaw(raw(parked()));const z=q.api.step(10000);assert.equal(z.motion,false);assert.equal(z.frame,null);assert.equal(q.storage.writes.length,1);if(k==="peer")assert.ok(q.session.unknown&&!q.session.writable);else assert.equal(q.session.envelope.state.ideal.phase,"running")}
});
function actualGLFixture(seed,{denyWrite=false}={}){
 const s=store(raw(seed)),session=storeSession(m,s);session.acquire();s.denyWrite=denyWrite;
 const callbacks=new Map(),canvas={addEventListener(n,fn,o){if(!callbacks.has(n))callbacks.set(n,[]);callbacks.get(n).push({fn,capture:!!o?.capture})}},gl={lost:false,isContextLost(){return this.lost}},renderer={getContext:()=>gl},gate=installContextGate(canvas,()=>gl),calls=[],r=rig();r.apply(seed.state);
 const a=app.indexOf(' canvas.addEventListener("webglcontextlost"'),b=app.indexOf(' addEventListener("storage"',a);assert.ok(a>=0&&b>a);
 const f=new Function("canvas","renderer","contextGate","session","rig","active","calls",`let raf=11,motion={kind:"ideal"},lastFrame={},lastInput={},pointerDown={},operationEpoch=1,operatorEpoch=1,contextReady=true,view="whole";const cancelAnimationFrame=()=>calls.push("cancel"),known=()=>!session.unknown,state=()=>session.envelope.state,status=x=>{calls.push(x);if(session.storageBlocked)releaseLease()},releaseLease=()=>{session.release();calls.push("release")},resize=()=>{},setView=()=>{},refresh=()=>{};${app.slice(a,b)};return ()=>({contextReady,motion,lastFrame,lastInput,operationEpoch,operatorEpoch});`);
 const inspect=f(canvas,renderer,gate,session,r,active,calls);
 const send=(type,trust,lost)=>{gl.lost=lost;let stopped=false,prevented=false;const e={isTrusted:trust,stopImmediatePropagation(){stopped=true},preventDefault(){prevented=true}};for(const c of (callbacks.get(type)??[]).sort((a,b)=>Number(b.capture)-Number(a.capture))){if(stopped)break;c.fn(e)}return {stopped,prevented,app:inspect()}}
 return {s,session,calls,rig:r,send,inspect};
}
test("actual app genuine native GL loss holds ideal request exactly once, restores same source and raw",()=>{
 const q=actualGLFixture(running()),before=q.rig.metrics();eq(q.send("webglcontextlost",false,false).stopped,true);assert.equal(q.s.writes.length,0);
 const lost=q.send("webglcontextlost",true,true);assert.ok(lost.prevented&&!lost.app.contextReady&&!q.session.writable);assert.equal(q.session.envelope.state.ideal.phase,"held");assert.equal(q.s.writes.length,1);assert.equal(q.rig.metrics(),null);assert.equal(lost.app.motion,null);
 const rawHold=q.s.raw;assert.ok(q.send("webglcontextrestored",false,true).stopped);assert.equal(q.s.raw,rawHold);
 const restored=q.send("webglcontextrestored",true,false);assert.ok(restored.app.contextReady&&q.session.writable);assert.equal(q.s.raw,rawHold);assert.equal(q.rig.metrics().dummyUUID,before.dummyUUID);eq(q.rig.metrics().dummyLocal,before.dummyLocal);assert.equal(q.s.writes.length,1);
});
test("actual app genuine GL failed hold write retains exact prior pending raw and remains read-only",()=>{
 const src=running(),q=actualGLFixture(src,{denyWrite:true});q.send("webglcontextlost",true,true);assert.equal(q.s.raw,raw(src));assert.equal(q.s.writes.length,0);assert.ok(!q.session.writable);
 q.send("webglcontextrestored",true,false);assert.equal(q.s.raw,raw(src));assert.equal(q.session.envelope.state.ideal.phase,"running");assert.equal(m.cycleDiagnostic(q.session.envelope.state),null);assert.ok(!q.session.writable);
});
test("actual app context restore after direct peer write fails closed before storage notification",()=>{
 const q=actualGLFixture(example());q.send("webglcontextlost",true,true);assert.equal(q.s.writes.length,0);q.s.setRaw(raw(parked()));q.send("webglcontextrestored",true,false);
 assert.ok(q.session.unknown&&!q.session.writable&&!q.session.leaseHeld&&!q.session.canExport);assert.equal(q.rig.metrics(),null);assert.equal(q.s.raw,raw(parked()));assert.equal(q.s.writes.length,0);
});
test("actual app genuine loss while dry endpoint committed preserves raw, settles same original dummy",()=>{
 const q=actualGLFixture(example()),a=q.rig.metrics();q.send("webglcontextlost",true,true);assert.equal(q.s.writes.length,0);const old=q.s.raw;
 q.send("webglcontextrestored",true,false);assert.equal(q.s.raw,old);assert.ok(q.session.writable);assert.equal(q.rig.metrics().dummyUUID,a.dummyUUID);eq(q.rig.metrics().dummyLocal,[.424,.788,.138]);assert.equal(q.s.writes.length,0);
});
function chartFixture(diagnostic,width=330){
 const a=app.indexOf("function chartPresentation("),b=app.indexOf("const chartResize",a),nodes=new Map();
 const make=(tag)=>({tag,attrs:{},children:[],dataset:{},textContent:"",setAttribute(k,v){this.attrs[k]=String(v)},replaceChildren(...x){this.children=x},append(x){this.children.push(x)},getBoundingClientRect(){return {width}}});
 const $=id=>{if(!nodes.has(id))nodes.set(id,make("svg"));return nodes.get(id)},document={createElementNS:(ns,n)=>make(n)};
 return new Function("$","document","diagnostic",`let motion=null;${app.slice(a,b)};return {plotFit,plotIdeal,chartPresentation,chartLayout,tickFmt,get:id=>$(id),setMotion:v=>motion=v};`)($,document,diagnostic);
}
test("actual diagram uses exact nominal 112 mm ring and same configured offsets, responsive native chart metadata",()=>{
 const e=example(),q=chartFixture(m.diagnostic(e.state));q.plotFit(e.state);const s=q.get("fit-plot");assert.equal(s.dataset.chartPresentation,"compact");assert.equal(s.dataset.checked,"true");const rings=s.children.filter(x=>x.tag==="circle"),ref=rings.find(x=>x.attrs.class==="ref-circle"),dummy=rings.find(x=>x.attrs.class==="dummy-circle");
 assert.equal(ref.attrs["data-radius-mm"],"56");assert.equal(dummy.attrs["data-diameter-mm"],"100");eq([dummy.attrs["data-offset-x-mm"],dummy.attrs["data-offset-z-mm"]],["3","4"]);assert.equal(q.chartPresentation(540),"compact");assert.equal(q.chartPresentation(541),"intermediate");assert.equal(q.chartPresentation(721),"wide");
 q.setMotion({});q.plotFit(e.state);eq(s.children,[]);assert.equal(s.dataset.config,undefined);
});
test("actual separate ideal SVG exact integer-derived endpoints, zero cycles draws no fictional added line",()=>{
 const z=add(initial(),["ideal-set",{...idealDefaults(),initialPm:2400,cycles:0}],"ideal-run","ideal-complete"),a=m.cycleDiagnostic(z.state),q=chartFixture(null);q.plotIdeal(a);const svg=q.get("ideal-plot");assert.equal(svg.dataset.totalPm,"2400");assert.equal(svg.dataset.addedPm,"0");assert.equal(svg.children.filter(x=>x.tag==="path").length,0);assert.equal(svg.children.filter(x=>x.attrs.class==="point").length,1);
 const b=idealThickness({...idealDefaults(),initialPm:2400,cycles:200});q.plotIdeal(b);const path=svg.children.find(x=>x.tag==="path");assert.ok(path);eq([path.attrs["data-start-pm"],path.attrs["data-final-pm"]],["2400","22400"]);assert.equal(svg.dataset.addedPm,"20000");
 q.plotIdeal(null);eq(svg.children,[]);assert.equal(svg.dataset.totalPm,undefined);
});
test("actual app pins verified bytes simultaneously and executes only verified Blob solver; explicit trust/consent/GL gates",()=>{
 assert.ok(app.includes('await Promise.all([verified(base+"savannah-s100.glb",SOURCE.model),verified(base+"solver.mjs",SOURCE.solver)'));
 assert.ok(app.includes('URL.createObjectURL(new Blob([s],{type:"text/javascript"}))')&&app.includes("solver=await import(u)")&&!app.includes('import("/equipment/03-05/solver.mjs")'));
 assert.ok(app.includes("if(await digest(installed)!==SOURCE.installedDecoded)")&&app.includes("await prepareHistoricalTextures(T,installed)"));
 assert.ok(app.includes("contextGate=installContextGate(canvas,()=>renderer?.getContext())")&&app.indexOf("contextGate=installContextGate")<app.indexOf("renderer=new T.WebGLRenderer"));
 assert.ok(app.includes('if(e.isTrusted)consentPending?.done(true)')&&app.includes('operatorEpoch===p.epoch')&&app.includes('session.commitImport(prepared,{confirmed:true,contextReady:context})'));
 assert.ok(app.includes('e.key!==KEY&&e.key!==null')&&app.includes('e.storageArea!==localStorage')&&app.includes('session.exportCurrent()')&&app.includes('forensicBytes(raw)'));
 assert.ok(app.includes('contextReady=false;motion=null;lastFrame=null;lastInput=null;pointerDown=null;diagnostic=null;knownFit=false'));
});
test("standalone DOM ids complete, no instrument-process actuator and original archive links intact",()=>{
 const html=readFileSync(new URL("../public/equipment-prototypes/03-05/current/index.html",import.meta.url),"utf8"),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length);
 for(const x of app.matchAll(/\$\("([^"]+)"\)/g))assert.ok(ids.includes(x[1]),x[1]);
 assert.ok(html.includes('/simulations/equipment/03-05/simulator/')&&html.includes('/equipment/03-05/original-front.svg')&&html.includes('not measured growth per cycle'));
 assert.ok(!/data-act="(?:heat|pump|vent|precursor|deposit|recipe|open-lid)"/.test(html));assert.ok(html.includes("does not deposit material"));
});

// CPU source-synthetic fixture: exact pinned unmodified shared theme adapter,
// actual station guard/record/refresh/unavailable code, and real session reducer.
// Native GPU draws and the DOM are only counted mocks here, not browser evidence.
function attachedFrameFixture({guarded=true,owner=true,seed=raw(example())}={}){
 const shared=readFileSync(new URL("../public/scripts/viewer-theme.js",import.meta.url),"utf8");
 const a=app.indexOf("const known=()=>"),b=app.indexOf("function report(",a),c=app.indexOf("function clearOutput()"),d=app.indexOf("const fmt=",c),e=app.indexOf("function refresh("),f=app.indexOf("function readFit(",e),g=app.indexOf("function guardAttachedRenderer("),h=app.indexOf("function setupScene(",g);
 assert.ok(a>=0&&b>a&&c>=0&&d>c&&e>=0&&f>e&&g>=0&&h>g);
 const s=store(seed),log={reads:0,draws:0,releases:0,applied:[],disabled:0},oldGet=s.getItem.bind(s);s.getItem=(...x)=>{log.reads++;return oldGet(...x)};
 const session=storeSession(m,s);if(owner)assert.ok(session.acquire());const nodes=new Map();
 const $=id=>{if(!nodes.has(id))nodes.set(id,{textContent:"cached",value:"cached",hidden:true,style:{visibility:"visible"},dataset:{config:"cached",checked:"true",totalPm:"100",addedPm:"50"},children:["cached"],replaceChildren(...x){this.children=x}});return nodes.get(id)};
 const canvas=Object.assign($("instrument"),{isConnected:true,setAttribute(){},hasAttribute:()=>false}),root={dataset:{theme:"light"}},document={documentElement:root,createElement:()=>({})};
 const win=new EventTarget(),sharedGlobal={},queue=new Map();let next=0,loss=false,reenter=false,throwDraw=false;
 const requestAnimationFrame=fn=>{queue.set(++next,fn);return next},cancelAnimationFrame=id=>queue.delete(id),flush=()=>{const q=[...queue.values()];queue.clear();for(const cb of q)cb(12345)};
 class MO{constructor(fn){this.fn=fn}observe(){}};const css=()=>({getPropertyValue:()=>root.dataset.theme==="light"?"#e8dfce":"#302f2d"});
 const adapter=new Function("globalThis","document","window","MutationObserver","getComputedStyle","requestAnimationFrame","cancelAnimationFrame","Event",`${shared};return globalThis.BTSViewer;`)(sharedGlobal,document,win,MO,css,requestAnimationFrame,cancelAnimationFrame,Event);
 const scene=new T.Scene(),camera=new T.OrthographicCamera();scene.background=new T.Color(0xe7e0d4);
 class Renderer{constructor(){this.domElement=canvas;this.xr={isPresenting:false}}getContext(){return {isContextLost:()=>loss}}getScissorTest(){return false}getRenderTarget(){return null}getClearAlpha(){return 1}dispose(){}render(sc,ca){assert.equal(sc,scene);assert.equal(ca,camera);log.draws++;if(reenter)this.render(sc,ca);if(throwDraw)throw Error("mock attached native failure");return log.draws}}
 // Published vendor's constructor-end hook calls exact adapter.attach(this).
 // Attach the mock at the same boundary before station captures the method.
 const renderer=adapter.attach(new Renderer());
 const inputs=JSON.parse(app.match(/const inputs=(\[[^;]+\]);/)[1]),readonlyIds=JSON.parse(app.match(/const readonlyIds=(\[[^;]+\]);/)[1]);
 const code=`let contextReady=true,departed=false,mode="refined",consentPending=null,motion={kind:"handling"},lastFrame={cached:true},lastInput={cached:true},pointerDown={},diagnostic={cached:true},knownFit=true,operatorEpoch=1,operationEpoch=1,lastSyncedEnvelope={}; const releaseLease=()=>log.releases++,rig={apply:v=>log.applied.push(v)},updateDisabled=()=>log.disabled++,updateDiagnostic=()=>{throw Error("stale diagnostic rebuilt")},setReadout=()=>{throw Error("stale readout rebuilt")},requestDraw=()=>{throw Error("stale request queued")};${app.slice(a,b)}${app.slice(c,d)}${app.slice(e,f)}${app.slice(g,h)}; if(guarded)guardAttachedRenderer(renderer);return {flags:()=>({motion,lastFrame,lastInput,pointerDown,diagnostic,knownFit}),setContext:v=>contextReady=v,depart:()=>departed=true};`;
 const x=new Function("renderer","scene","camera","session","log","$","canvas","inputs","readonlyIds","document","guarded",code)(renderer,scene,camera,session,log,$,canvas,inputs,readonlyIds,document,guarded);
 const draw=()=>renderer.render(scene,camera),queuedTheme=()=>{root.dataset.theme=root.dataset.theme==="light"?"dark":"light";win.dispatchEvent(new Event("bts:themechange"));assert.equal(queue.size,1)};
 return {s,session,renderer,scene,camera,log,$,canvas,draw,queuedTheme,flush,queue,flags:x.flags,setContext:x.setContext,depart:x.depart,setLoss:v=>loss=v,setReenter:v=>reenter=v,setThrow:v=>throwDraw=v};
}
test("source-synthetic prior unguarded adapter callback reaches stale native draw before any live read",()=>{
 const q=attachedFrameFixture({guarded:false});q.draw();q.flush();const before=q.log.draws,reads=q.log.reads;q.queuedTheme();q.s.setRaw(raw(held()));q.flush();assert.equal(q.log.draws,before+1);assert.equal(q.log.reads,reads);assert.ok(q.session.writable);assert.equal(q.s.writes.length,0);
});
test("final attached method delegates once for current writer and current read-only, including actual shared deferred callback and XR path",()=>{
 for(const owner of [true,false]){const q=attachedFrameFixture({owner});let before=q.log.reads;q.draw();assert.equal(q.log.draws,1);assert.equal(q.log.reads,before+1);q.flush();q.queuedTheme();before=q.log.reads;const n=q.log.draws;q.flush();assert.equal(q.log.draws,n+1);assert.equal(q.log.reads,before+1);q.renderer.xr.isPresenting=true;q.draw();assert.equal(q.log.draws,n+2);assert.equal(q.log.reads,before+2);assert.equal(q.session.writable,owner);assert.equal(q.s.writes.length,0);assert.equal(q.canvas.style.visibility,"visible")}
});
test("actual shared deferred callback is first live observer of peer change, clear, denial; no native draw, stale scene or writer",()=>{
 for(const owner of [true,false])for(const drift of ["changed","cleared","denied"]){const q=attachedFrameFixture({owner});q.draw();q.flush();q.queuedTheme();const before=q.log.draws,reads=q.log.reads;if(drift==="changed")q.s.setRaw(raw(held()));if(drift==="cleared")q.s.setRaw(null);if(drift==="denied")q.s.denyRead=true;
  q.flush();assert.equal(q.log.draws,before,drift);assert.equal(q.log.reads,reads+1,drift);assert.ok(q.session.unknown&&!q.session.leaseHeld&&!q.session.writable&&!q.session.canExport);assert.equal(q.log.releases,1);eq(q.log.applied,[null]);eq(q.flags(),{motion:null,lastFrame:null,lastInput:null,pointerDown:null,diagnostic:null,knownFit:false});assert.equal(q.canvas.style.visibility,"hidden");assert.equal(q.$("scene-unavailable").hidden,false);assert.equal(q.$("body-state").textContent,"Unavailable");assert.equal(q.$("place").textContent,"Dry placement unavailable");for(const id of ["fit-plot","ideal-plot"]){eq(q.$(id).children,[]);assert.equal(q.$(id).dataset.config,undefined)}assert.equal(q.s.writes.length,0);q.draw();assert.equal(q.log.draws,before);assert.equal(q.log.reads,reads+1);
 }
});
test("final attached method refuses foreign scene/camera, missing actual context, departed and recursive draw without extra native entries",()=>{
 for(const kind of ["foreignScene","foreignCamera","detached","contextPending","lost","departed"]){const q=attachedFrameFixture(),before=q.log.reads;if(kind==="foreignScene")q.renderer.render(new T.Scene(),q.camera);if(kind==="foreignCamera")q.renderer.render(q.scene,new T.OrthographicCamera());if(kind==="detached")(0,q.renderer.render)(q.scene,q.camera);if(kind==="contextPending"){q.setContext(false);q.draw()}if(kind==="lost"){q.setLoss(true);q.draw()}if(kind==="departed"){q.depart();q.draw()}assert.equal(q.log.draws,0,kind);assert.equal(q.log.reads,before,kind);assert.equal(q.s.writes.length,0)}
 const q=attachedFrameFixture();q.setReenter(true);const before=q.log.reads;q.draw();assert.equal(q.log.draws,1);assert.equal(q.log.reads,before+1);q.setReenter(false);q.setThrow(true);assert.throws(q.draw,/mock attached native failure/);q.setThrow(false);q.draw();assert.equal(q.log.draws,3);assert.equal(q.log.reads,before+3);
});
test("final attached method refuses deferred native draw after genuine-context mock loss and exact readable corrupt record",()=>{
 const q=attachedFrameFixture();q.draw();q.flush();q.queuedTheme();const n=q.log.draws,reads=q.log.reads;q.setLoss(true);q.flush();assert.equal(q.log.draws,n);assert.equal(q.log.reads,reads);q.setLoss(false);q.draw();assert.equal(q.log.draws,n+1);assert.equal(q.log.reads,reads+1);
 const bad=attachedFrameFixture({seed:"damaged"});const before=bad.log.reads;bad.draw();assert.equal(bad.log.draws,0);assert.equal(bad.log.reads,before+1);assert.ok(bad.session.unknown&&bad.session.canRepair&&!bad.session.writable);assert.equal(bad.s.writes.length,0);
 const ctor=app.indexOf("renderer=new T.WebGLRenderer"),call=app.indexOf("guardAttachedRenderer(renderer);",ctor),config=app.indexOf("renderer.setPixelRatio",ctor);assert.ok(ctor<call&&call<config);
});

test("exact frozen standard publisher and shared viewer source pins explain constructor-end attachment for this standalone page",()=>{
 const publisher=readFileSync(new URL("../scripts/viewer-publication.mjs",import.meta.url),"utf8"),shared=readFileSync(new URL("../public/scripts/viewer-theme.js",import.meta.url),"utf8");
 assert.equal(sha(publisher),"390ef71db009f067d78d48935f5c2dbbf4b027dc3dacd00c16db50d463d22a29");assert.equal(sha(shared),"abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6");
 assert.ok(publisher.includes(";globalThis.BTSViewer?.attach(this);")&&publisher.includes("vendor\\/three\\/three\\.module")&&publisher.includes("phase4|revised|prototypes"));
 assert.ok(shared.includes("renderer.render(...last)")&&shared.includes("requestAnimationFrame(() =>"));
});

// Verify exact glTF vertex/index source arrays and presentation material selection.
// The renderer derives per-face normals by flatShading; never synthesize source
// POSITION/normal arrays, change matrices or recolor historical material factors.
function sourceAccessor(decoded,index){const {j,b,bin}=decoded,a=j.accessors[index],v=j.bufferViews[a.bufferView],dv=new DataView(b),C={5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array}[a.componentType],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],start=bin+(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??n*C.BYTES_PER_ELEMENT,out=new C(a.count*n);for(let k=0;k<a.count;k++)for(let l=0;l<n;l++){const off=start+k*stride+l*C.BYTES_PER_ELEMENT;out[k*n+l]=C===Float32Array?dv.getFloat32(off,true):C===Uint16Array?dv.getUint16(off,true):C===Uint32Array?dv.getUint32(off,true):dv.getUint8(off)}return out}
test("historical missing NORMAL uses exact flat-shading presentation clone, all source geometry/material factors preserved",()=>{
 const r=rig(),seen=new Map(),sharedFlat=new Map();let noNormal=0,hasNormal=0;const check=(model,buffer,historical)=>{const d=decodeGLB(buffer),j=d.j;for(const [i,node] of model.nodes.entries()){
  const n=j.nodes[i];if(n.matrix){eq(node.matrix.toArray(),n.matrix);assert.equal(node.matrixAutoUpdate,false)}if(n.mesh===undefined)continue;
  for(const [k,o] of node.children.filter(x=>x.isMesh).entries()){const p=j.meshes[n.mesh].primitives[k],m=j.materials[p.material],q=m.pbrMetallicRoughness??{},rgba=q.baseColorFactor??[1,1,1,1];if(!historical)assert.notEqual(p.attributes.NORMAL,undefined);
   for(const [src,dst] of [["POSITION","position"],["NORMAL","normal"],["TEXCOORD_0","uv"]])if(p.attributes[src]!==undefined)eq(o.geometry.attributes[dst].array,sourceAccessor(d,p.attributes[src]));else assert.equal(o.geometry.attributes[dst],undefined);
   if(p.indices!==undefined)eq(o.geometry.index.array,sourceAccessor(d,p.indices));
   eq(o.material.color.toArray(),rgba.slice(0,3));assert.equal(o.material.opacity,rgba[3]);assert.equal(o.material.transparent,m.alphaMode==="BLEND");
   if(o.material.isMeshStandardMaterial){assert.equal(o.material.metalness,q.metallicFactor??1);assert.equal(o.material.roughness,q.roughnessFactor??1);eq(o.material.emissive.toArray(),m.emissiveFactor??[0,0,0]);
    if(p.attributes.NORMAL===undefined){assert.ok(historical);assert.equal(o.material.flatShading,true);const cached=sharedFlat.get(p.material);if(cached)assert.equal(o.material,cached);else sharedFlat.set(p.material,o.material)}else assert.equal(o.material.flatShading,false);
   }else assert.equal(o.material.isMeshBasicMaterial,true);
   if(historical){const key=n.mesh+":"+k;if(!seen.has(key)){seen.set(key,true);if(p.attributes.NORMAL===undefined)noNormal++;else hasNormal++}}
  }
 }};check(r.source,original,false);check(r.prior,decoded,true);eq([noNormal,hasNormal],[28,2]);
 for(const o of r.exterior){const old=r.prior.by[o.userData.sourceNode];for(const [i,x] of o.children.filter(x=>x.isMesh).entries()){const prior=old.children.filter(x=>x.isMesh)[i];assert.equal(x.geometry,prior.geometry);assert.equal(x.material.flatShading,prior.material.flatShading);assert.notEqual(x.material,prior.material);assert.equal(x.geometry.attributes.normal,undefined);assert.equal(x.material.flatShading,true);assert.equal(x.material.metalness,.34);assert.equal(x.material.roughness,.35)}}
 assert.equal(sha(original),SOURCE.model);assert.equal(sha(decoded),SOURCE.installedDecoded);
});
// Independent pinned SFNT advance lookup from actual OTF tables. This is a CPU
// width bound, not native raster measurement. The existing actual browser
// rendered 14 CSS px glyphs at the 323 px chart width; native review still due.
function gothicAdvances(){const b=readFileSync(new URL("../public/fonts/urw-base35/URWGothic-Demi.otf",import.meta.url));assert.equal(sha(b),"5b009410cf5231dcb1e45b155c1afedcfc63d82042fd8c414d0dd7705c9fbbae");const v=new DataView(b.buffer,b.byteOffset,b.byteLength),u=(i)=>v.getUint16(i),i=(o)=>v.getInt16(o),l=(o)=>v.getUint32(o),tabs={};for(let k=0;k<u(4);k++){const p=12+16*k;tabs[b.subarray(p,p+4).toString()]=l(p+8)}
 const em=u(tabs.head+18),hhea=tabs.hhea,asc=i(hhea+4),desc=i(hhea+6),n=u(hhea+34),c=tabs.cmap;let f;for(let k=0;k<u(c+2);k++){const p=c+4+8*k,q=c+l(p+4);if(u(q)===4){f=q;break}}assert.ok(f);const seg=u(f+6)/2,end=f+14,start=end+2*seg+2,delta=start+2*seg,range=delta+2*seg;
 const glyph=cp=>{for(let k=0;k<seg;k++)if(cp>=u(start+2*k)&&cp<=u(end+2*k)){const d=i(delta+2*k),r=u(range+2*k);if(r===0)return (cp+d)&65535;const g=u(range+2*k+r+2*(cp-u(start+2*k)));return g===0?0:(g+d)&65535}throw Error("Pinned ASCII glyph missing")};
 const advance=s=>[...s].reduce((total,ch)=>total+u(tabs.hmtx+4*Math.min(glyph(ch.codePointAt(0)),n-1)),0)/em;return {em,asc:asc/em,desc:desc/em,advance};}
test("separate ideal-only gutter preserves exact valid longest tick, nonoverlap bound and usable range across chart widths",()=>{
 const f=gothicAdvances();eq([f.em,f.asc,f.desc],[1000,.739,-.261]);for(const x of "0123456789")assert.equal(f.advance(x),.56);assert.equal(f.advance("."),.28);assert.equal(f.advance("9999.9998"),4.76);
 const worst=idealThickness({surfaceId:SURFACE_ID,initialPm:3999,growthPmPerCycle:9999,cycles:4000});assert.equal(worst.totalPm,39999999);
 const max=idealThickness({surfaceId:SURFACE_ID,initialPm:10000000,growthPmPerCycle:10000,cycles:10000});assert.equal(max.totalPm,110000000);
 for(const [width,font,compact] of [[323,15,true],[540,15,true],[541,17,false],[720,17,false],[721,13,false],[1200,13,false]]){
  const q=chartFixture(null,width),L=q.chartLayout(compact,true),fit=q.chartLayout(compact,false),scale=width/L.width;assert.equal(fit.left,compact?72:81);assert.equal(fit.tickX,compact?63:71);assert.equal(fit.xTitle,compact?206:379);
  q.plotIdeal(worst);const s=q.get("ideal-plot"),texts=s.children.filter(x=>x.tag==="text"),yt=texts.filter(x=>x.attrs.x===String(L.tickX)),xt=texts.filter(x=>x.attrs.y===String(L.tickY));assert.equal(yt.length,5);assert.equal(xt.length,5);assert.ok(yt.some(x=>x.textContent==="9999.9998"));assert.equal(q.tickFmt(worst.totalPm/1000*.25),"9999.9998");
  assert.ok(yt.every(x=>f.advance(x.textContent)<=4.76));const maxTickAdvance=f.advance("9999.9998")*font,titleRight=L.yTitleX-Math.min(0,f.desc)*font,titleLeft=L.yTitleX-f.asc*font;assert.ok(titleLeft>=0);assert.ok((L.tickX-maxTickAdvance-titleRight)*scale>=7.5);assert.ok((L.right-L.left)*scale>=190);assert.ok((f.asc-f.desc)*font*scale>=9);assert.equal(s.dataset.totalPm,"39999999");assert.equal(s.dataset.addedPm,"39996000");
  q.plotIdeal(max);const xs=q.get("ideal-plot").children.filter(x=>x.tag==="text"&&x.attrs.y===String(L.tickY));eq(xs.map(x=>x.textContent),["0","2500","5000","7500","10000"]);assert.ok((L.right-L.left)/4-f.advance("10000")*font>0);assert.equal(s.dataset.totalPm,"110000000");const d=s.children.find(x=>x.tag==="path");assert.ok(d.attrs.d.startsWith("M"+L.left+" "));assert.ok(d.attrs.d.endsWith("L"+L.right+" "+L.top));assert.equal(d.attrs["data-start-pm"],"10000000");assert.equal(d.attrs["data-final-pm"],"110000000");
 }
});
test("neutral placement wording only when custody unknown; current saved parked/positioned retains truthful direction",()=>{
 const a=app.indexOf("function clearOutput()"),b=app.indexOf("const fmt=",a),nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,{textContent:"cached",value:"cached",hidden:true,style:{visibility:"visible"},dataset:{},replaceChildren(){}});return nodes.get(id)},canvas=$("instrument"),document={createElement:()=>({})};const run=new Function("$","canvas","document",`let lastSyncedEnvelope={};const inputs=[],readonlyIds=[];${app.slice(a,b)};return (unknown)=>unavailable("unavailable",unknown);`)($,canvas,document);const direction=app.match(/\$\("place"\)\.textContent=s\.positioned\?[^;]+;/)[0],known=new Function("$","s",direction);
 for(const positioned of [false,true]){known($,{positioned});const expected=positioned?"Remove same external dummy":"Position inert dummy";assert.equal($("place").textContent,expected);run(false);assert.equal($("place").textContent,expected);run(true);assert.equal($("place").textContent,"Dry placement unavailable");known($,{positioned});assert.equal($("place").textContent,expected)}
 assert.ok(app.includes('unavailable(session.error||$("authority").textContent||"Rendering unavailable",!s)'));
});

test("radial fit SVG exact frozen V2 except eight logical pixels for five X tick baselines",()=>{
 const old={323:"9009c6ec738e7844aedbe99c01f8ef7bb56cd9454bf85ebd0de93e9c7cae9a26",540:"9009c6ec738e7844aedbe99c01f8ef7bb56cd9454bf85ebd0de93e9c7cae9a26",541:"b9baca684c93a8ae34c92ab530c2d67b5e0619869a6ab3c864474b549a013ef4",720:"b9baca684c93a8ae34c92ab530c2d67b5e0619869a6ab3c864474b549a013ef4",721:"16047e07322cffeca8e752ec73505a088b26fc688fc3864b009b443f6e8d14a3",1200:"16047e07322cffeca8e752ec73505a088b26fc688fc3864b009b443f6e8d14a3"},e=example();
 for(const [w,expected] of Object.entries(old)){const q=chartFixture(m.diagnostic(e.state),Number(w));q.plotFit(e.state);const svg=q.get("fit-plot"),xt=svg.children.filter(x=>x.tag==="text").filter((_,i)=>i<10&&i%2===0);assert.equal(xt.length,5);eq(xt.map(x=>x.textContent),["-100","-50","0","50","100"]);for(const x of xt){assert.equal(Number(x.attrs.y),155+112+28);x.attrs.y=String(Number(x.attrs.y)-8)}assert.equal(sha(JSON.stringify(svg)),expected)}
});

// Actual immutable V3 narrow artifact 18200050617: retained DOM boxes,
// not a fresh native measurement. Independently transform only the five
// changed baselines by exact retained CSS/viewBox scale and assess all pairs.
const radialV3Actual=[{"width":390,"chart":[26,3057.796875,349,3353.875],"viewBox":"0 0 360 330","presentation":"compact","texts":[{"text":"-100","rect":[72.89569091796875,3305.295166015625,101.5894546508789,3319.295166015625],"font":"15px","transform":null},{"text":"-100","rect":[48.909236907958984,3089.965576171875,77.60301208496094,3103.965576171875],"font":"15px","transform":null},{"text":"-50","rect":[126.90486907958984,3305.295166015625,148.07362365722656,3319.295166015625],"font":"15px","transform":null},{"text":"-50","rect":[56.440486907958984,3140.209228515625,77.6092529296875,3154.209228515625],"font":"15px","transform":null},{"text":"0","rect":[183.734375,3305.295166015625,191.734375,3319.295166015625],"font":"15px","transform":null},{"text":"0","rect":[69.61236572265625,3190.45263671875,77.61235809326172,3204.45263671875],"font":"15px","transform":null},{"text":"50","rect":[230.21231079101562,3305.295166015625,245.73733520507812,3319.295166015625],"font":"15px","transform":null},{"text":"50","rect":[62.081111907958984,3240.6962890625,77.60612487792969,3254.6962890625],"font":"15px","transform":null},{"text":"100","rect":[276.6980895996094,3305.295166015625,299.74810791015625,3319.295166015625],"font":"15px","transform":null},{"text":"100","rect":[54.565486907958984,3290.93994140625,77.61550903320312,3304.93994140625],"font":"15px","transform":null},{"text":"X offset (mm)","rect":[144.27345275878906,3337.594482421875,230.72657775878906,3351.594482421875],"font":"15px","transform":null},{"text":"Z offset (mm)","rect":[33.946983337402344,3154.84814453125,47.946983337402344,3238.87939453125],"font":"15px","transform":"rotate(-90 19.999999999999986 155)"},{"text":"112 mm nominal external circle","rect":[85.296875,3069.329833984375,290.0939636230469,3083.329833984375],"font":"15px","transform":null}],"actualJSONSHA":"085f49d8d7498a4b57b0b8264192a48cb7ad4f932ce0cf2ebee4f12fcf80d13f"},{"width":430,"chart":[26,-1184.953125,389,-852.203125],"viewBox":"0 0 360 330","presentation":"compact","texts":[{"text":"-100","rect":[78.69947814941406,-907.5615234375,110.43385314941406,-891.5615234375],"font":"15px","transform":null},{"text":"-100","rect":[51.740623474121094,-1149.5614013671875,83.4749984741211,-1133.5614013671875],"font":"15px","transform":null},{"text":"-50","rect":[139.3927001953125,-907.5615234375,162.6739501953125,-891.5615234375],"font":"15px","transform":null},{"text":"-50","rect":[60.193748474121094,-1093.0948486328125,83.4749984741211,-1077.0948486328125],"font":"15px","transform":null},{"text":"0","rect":[203.265625,-907.5615234375,211.73435974121094,-891.5615234375],"font":"15px","transform":null},{"text":"0","rect":[75.0062484741211,-1036.628173828125,83.4749984741211,-1020.6281127929688],"font":"15px","transform":null},{"text":"50","rect":[255.49790954589844,-907.5615234375,272.4353942871094,-891.5615234375],"font":"15px","transform":null},{"text":"50","rect":[66.5374984741211,-980.1614379882812,83.47499084472656,-964.1614379882812],"font":"15px","transform":null},{"text":"100","rect":[307.73797607421875,-907.5615234375,333.12860107421875,-891.5615234375],"font":"15px","transform":null},{"text":"100","rect":[58.084373474121094,-923.69482421875,83.47499084472656,-907.69482421875],"font":"15px","transform":null},{"text":"X offset (mm)","rect":[158.89842224121094,-871.261474609375,256.1015625,-855.261474609375],"font":"15px","transform":null},{"text":"Z offset (mm)","rect":[34.16667556762695,-1075.9036865234375,50.16667175292969,-981.4192504882812],"font":"15px","transform":"rotate(-90 19.999999999999986 155)"},{"text":"112 mm nominal external circle","rect":[92.5859375,-1172.753173828125,322.74285888671875,-1156.753173828125],"font":"15px","transform":null}],"actualJSONSHA":"1436dff57f32d7c213a44e4e78a200b6c5a18650c765ecef413180c9130c913c"},{"width":1000,"chart":[46,-1531.546875,468.5,-1144.265625],"viewBox":"0 0 360 330","presentation":"compact","texts":[{"text":"-100","rect":[107.33252716064453,-1207.7294921875,144.42709350585938,-1189.7294921875],"font":"15px","transform":null},{"text":"-100","rect":[75.94659423828125,-1489.388671875,113.04114532470703,-1471.388671875],"font":"15px","transform":null},{"text":"-50","rect":[177.974853515625,-1207.7294921875,205.2168426513672,-1189.7294921875],"font":"15px","transform":null},{"text":"-50","rect":[85.79034423828125,-1423.668212890625,113.0323257446289,-1405.668212890625],"font":"15px","transform":null},{"text":"0","rect":[252.3203125,-1207.7294921875,262.3203125,-1189.7294921875],"font":"15px","transform":null},{"text":"0","rect":[103.04034423828125,-1357.94775390625,113.04033660888672,-1339.94775390625],"font":"15px","transform":null},{"text":"50","rect":[313.1110534667969,-1207.7294921875,332.9636535644531,-1189.7294921875],"font":"15px","transform":null},{"text":"50","rect":[93.18096923828125,-1292.227294921875,113.03353118896484,-1274.227294921875],"font":"15px","transform":null},{"text":"100","rect":[373.9096374511719,-1207.7294921875,403.61474609375,-1189.7294921875],"font":"15px","transform":null},{"text":"100","rect":[83.33721923828125,-1226.5068359375,113.04235076904297,-1208.5068359375],"font":"15px","transform":null},{"text":"X offset (mm)","rect":[200.65625,-1165.480712890625,313.8437194824219,-1147.480712890625],"font":"15px","transform":null},{"text":"Z offset (mm)","rect":[56.47726821899414,-1404.64990234375,74.4772720336914,-1294.63427734375],"font":"15px","transform":"rotate(-90 19.999999999999986 155)"},{"text":"112 mm nominal external circle","rect":[123.4375,-1516.3809814453125,391.0625,-1498.3809814453125],"font":"15px","transform":null}],"actualJSONSHA":"8dcfe1161c251e5a27b3c3b7495c8572495dcd9d7ed18c4a2f46bb9064476cd0"},{"width":1440,"chart":[59.1875,-17.125,688.5,271.296875],"viewBox":"0 0 720 330","presentation":"intermediate","texts":[{"text":"-100","rect":[260.3691711425781,222.71463012695312,291.5410461425781,237.71463012695312],"font":"17px","transform":null},{"text":"-100","rect":[235.16915893554688,12.953266143798828,266.3410339355469,27.953266143798828],"font":"17px","transform":null},{"text":"-50","rect":[313.4697265625,222.71463012695312,336.3291320800781,237.71463012695312],"font":"17px","transform":null},{"text":"-50","rect":[243.48167419433594,61.89757537841797,266.341064453125,76.89757537841797],"font":"17px","transform":null},{"text":"0","rect":[369.6874694824219,222.71463012695312,377.9999694824219,237.71463012695312],"font":"17px","transform":null},{"text":"0","rect":[258.028564453125,110.8418960571289,266.3410339355469,125.84188842773438],"font":"17px","transform":null},{"text":"50","rect":[414.4755859375,222.71463012695312,431.1005554199219,237.71463012695312],"font":"17px","transform":null},{"text":"50","rect":[249.71604919433594,159.7862091064453,266.341064453125,174.7862091064453],"font":"17px","transform":null},{"text":"100","rect":[459.26361083984375,222.71463012695312,484.20111083984375,237.71463012695312],"font":"17px","transform":null},{"text":"100","rect":[241.40353393554688,208.7305450439453,266.3410339355469,223.7305450439453],"font":"17px","transform":null},{"text":"X offset (mm)","rect":[326.0937194824219,254.17880249023438,421.5937194824219,269.1788024902344],"font":"17px","transform":null},{"text":"Z offset (mm)","rect":[223.0028533935547,71.93183898925781,238.00283813476562,164.7599639892578],"font":"17px","transform":"rotate(-90 200 155)"},{"text":"112 mm nominal external circle","rect":[260.9453125,-7.148865699768066,487.2323913574219,7.851133346557617],"font":"17px","transform":null}],"actualJSONSHA":"1c6e9a1ce436bc88d5737b80f2fcd8da6294fb4965ddf8e3c4ddd2fcdd19312d"}];

test("retained actual V3 radial collision reproduced; extracted V4 chart all text boxes separate, source geometry unchanged",()=>{
 const e=example();let oldCollisions=0;
 for(const row of radialV3Actual){const width=row.chart[2]-row.chart[0],q=chartFixture(m.diagnostic(e.state),width),svg=q.get("fit-plot");q.plotFit(e.state);const texts=svg.children.filter(x=>x.tag==="text");eq(texts.map(x=>x.textContent),row.texts.map(x=>x.text));assert.equal(svg.attrs.viewBox,row.viewBox);assert.equal(svg.dataset.chartPresentation,row.presentation);const scale=width/Number(row.viewBox.split(" ")[2]);
  const boxes=row.texts.map((x,i)=>{const shift=i<10&&i%2===0?(Number(texts[i].attrs.y)-(155+112+20))*scale:0;if(i<10&&i%2===0)assert.equal(shift,8*scale);return [x.rect[0],x.rect[1]+shift,x.rect[2],x.rect[3]+shift]});
  for(const [i,a] of boxes.entries()){assert.ok(a[0]>=row.chart[0]-.01&&a[1]>=row.chart[1]-.01&&a[2]<=row.chart[2]+.01&&a[3]<=row.chart[3]+.01);for(const [k,b] of boxes.entries()){if(k<=i)continue;const x=Math.min(a[2],b[2])-Math.max(a[0],b[0]),y=Math.min(a[3],b[3])-Math.max(a[1],b[1]);assert.ok(x<=0||y<=0,`reprojected collision ${row.width}/${i}/${k}`);const av=row.texts[i].rect,bv=row.texts[k].rect,ox=Math.min(av[2],bv[2])-Math.max(av[0],bv[0]),oy=Math.min(av[3],bv[3])-Math.max(av[1],bv[1]);if(ox>.5&&oy>.5){oldCollisions++;assert.equal(row.width,1440);eq([i,k],[0,9]);assert.ok(ox>5.9&&oy>1)}}}
  const cornerGap=boxes[0][1]-boxes[9][3];assert.ok(cornerGap>=5.9);assert.ok(svg.children.some(x=>x.tag==="circle"&&x.attrs["data-radius-mm"]==="56"));assert.ok(svg.children.some(x=>x.tag==="circle"&&x.attrs["data-diameter-mm"]==="100"));
 }
 assert.equal(oldCollisions,1);
});
