import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {createHash} from "node:crypto";
import * as T from "../public/vendor/three/three.module.js";
import * as ruler from "../public/equipment/06-02/ruler.mjs";
import {SOURCE,FLAGS,DEVICE,SCHEMA,KEY_BODY,JOURNAL_MAX,LINE,geometric,makeStation,terminal,recoveryCost} from "../public/equipment-prototypes/06-02/current/state.mjs";
import {KEY,storeSession,forensicBytes,canonicalUTF8,installContextGate,acquireLease} from "../public/equipment-prototypes/06-02/current/session.mjs";
import {decodeGLB,embeddedImages,buildRig,SOURCE_HANDLES,VIEWS,TRAY_CENTER} from "../public/equipment-prototypes/06-02/current/rig.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url)),sha=x=>createHash("sha256").update(x).digest("hex"),raw=JSON.stringify,eq=(a,b)=>assert.deepEqual(a,b),near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<=e,`${a} vs ${b}`),app=read("public/equipment-prototypes/06-02/current/app.mjs").toString();
const model=read("public/equipment/06-02/bio-x6-gen3.glb"),gz=read("public/simulations/crystal-palace/working-models/06-02.glb.gz"),prior=gunzipSync(gz),fixture=read("public/equipment/06-02/example-ruler.json"),m=makeStation(ruler,JSON.parse(fixture));
const initial=m.make(),add=(e,...actions)=>actions.reduce((r,x)=>m.append(r,...(Array.isArray(x)?x:[x])),e),running=add(initial,"start"),held=add(running,"hold"),done=add(running,"complete"),idleDone=add(done,"ack"),reverse=add(initial,["order","BA"],"start","complete","ack");
function storage(seed=null){let value=seed;const q={reads:0,writes:[],denyRead:false,denyWrite:false,badReadback:false,getItem(){q.reads++;if(q.denyRead)throw Error("denied native storage read");return value},setItem(k,v){if(q.denyWrite)throw new DOMException("targeted storage fault","QuotaExceededError");q.writes.push(v);value=q.badReadback?"bad readback":v},setRaw(v){value=v},get raw(){return value}};return q}
const rig=()=>buildRig(T,model,prior);
function cam(v){const q=VIEWS[v],c=new T.OrthographicCamera(-q.w/2,q.w/2,q.w*3/8,-q.w*3/8,.001,25);c.position.fromArray(q.p);c.lookAt(new T.Vector3(...q.t));c.updateMatrixWorld(true);return c}
function hit(r,n,v){const p=r.target(n);assert.ok(p);const c=cam(v),q=p.clone().project(c),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(q.x,q.y),c);return r.firstHit(ray)}
test("exact inherited original model, archive, module and historical gzip/decoded source pins",()=>{
 for(const [p,k] of [["bio-x6-gen3.glb","model"],["ruler.mjs","ruler"],["example-ruler.json","example"],["xr.json","xr"]])assert.equal(sha(read("public/equipment/06-02/"+p)),SOURCE[k]);
 assert.equal(sha(gz),SOURCE.installed);assert.equal(sha(prior),SOURCE.installedDecoded);eq([model.length,gz.length,prior.length],[198552,30753,104300]);assert.equal(JSON.stringify(ruler.read(ruler.station()),null,2)+"\n",fixture.toString());
});
test("original and historical exact topology including embedded label textures and missing-normal source",()=>{
 const a=decodeGLB(model).j,b=decodeGLB(prior).j;eq([a.nodes.length,a.meshes.length,a.meshes.flatMap(x=>x.primitives).length],[30,28,28]);eq([b.nodes.length,b.meshes.length,b.meshes.flatMap(x=>x.primitives).length],[34,22,22]);assert.equal(embeddedImages(model).length,0);eq(embeddedImages(prior).map(x=>x.length),[6560,5004]);
 const tris=j=>j.nodes.reduce((n,o)=>n+(o.mesh===undefined?0:j.meshes[o.mesh].primitives.reduce((a,p)=>a+(p.indices===undefined?j.accessors[p.attributes.POSITION].count:j.accessors[p.indices].count)/3,0)),0);eq([tris(a),tris(b)],[2778,8716]);
 const r=rig();let missing=0;for(const [i,o] of r.prior.nodes.entries()){const n=b.nodes[i];for(const [k,p] of (n.mesh===undefined?[]:b.meshes[n.mesh].primitives).entries()){const x=o.children.filter(y=>y.isMesh)[k];assert.equal(x.userData.origin,"historical-closed-exterior");if(p.attributes.NORMAL===undefined){missing++;assert.equal(x.geometry.attributes.normal,undefined);if(x.material.isMeshStandardMaterial)assert.equal(x.material.flatShading,true)}else if(x.material.isMeshStandardMaterial)assert.equal(x.material.flatShading,false)}}
 assert.equal(missing,18);
});
test("single exact cabinet per comparison, one shared original source ruler, rigid historical datum",()=>{
 const r=rig();r.apply(initial.state);const a=r.metrics();eq(r.prior.root.position.toArray(),[0,-.760,0]);eq(r.prior.root.scale.toArray(),[1,1,1]);eq(r.source.root.scale.toArray(),[1,1,1]);
 for(let k=0;k<3;k++){near(a.sourceBox.min[k],a.priorBox.min[k]);near(a.sourceBox.max[k],a.priorBox.max[k])}
 eq([a.sourceCabinetVisible,a.priorCabinetVisible,a.rulerVisible,a.trayVisible],[false,true,true,true]);
 r.setMode("source");let b=r.metrics();eq([b.sourceCabinetVisible,b.priorCabinetVisible,b.rulerVisible,b.trayVisible],[true,false,true,false]);assert.equal(a.rulerUUID,b.rulerUUID);
 r.setMode("prior");b=r.metrics();eq([b.sourceCabinetVisible,b.priorCabinetVisible,b.rulerVisible,b.trayVisible],[false,true,false,false]);
 r.setMode("refined");b=r.metrics();eq([a.rulerUUID,a.trayUUID,a.bodyUUID,a.sourceKeyUUIDs],[b.rulerUUID,b.trayUUID,b.bodyUUID,b.sourceKeyUUIDs]);assert.ok(a.trayBox.min[2]>a.priorBox.max[2]);near(a.trayBox.min[1],0,2e-7);
 r.apply(null);assert.equal(r.metrics(),null);assert.equal(r.target("CARD_LEFT"),null);
});
for(const [name,value] of [["CARD_LEFT","L"],["CARD_RIGHT","R"]])test("exact original nearest source ruler control "+name,()=>{
 const r=rig();r.apply(initial.state);const h=hit(r,name,"ruler");assert.equal(h.name,name);assert.equal(h.source,true);assert.equal(h.authored,false);assert.equal(h.action,"read");assert.equal(h.value,value);assert.ok(h.faceIndex>=0);
 // Slight offsets from the actual visible interior remain on the original key.
 const c=cam("ruler"),w=r.target(name).clone().project(c);for(const dx of [-.004,0,.004])for(const dy of [-.004,0,.004]){const a=new T.Raycaster();a.setFromCamera(new T.Vector2(w.x+dx,w.y+dy),c);assert.equal(r.firstHit(a).value,value)}
 r.setMode("source");assert.equal(r.target(name),null);
});
for(const [name,act] of [["ORDER","order"],["PREVIEW","start"],["ACK","ack"],["HOLD","hold"]])test("separate authored actual nearest teaching key "+name,()=>{
 const r=rig();r.apply(initial.state);const h=hit(r,name,"tray-top");assert.equal(h.action,act);assert.equal(h.authored,true);assert.equal(h.source,false);assert.equal(h.origin,"authored-inert-control");
});
test("passive cabinet and ruler display cannot become physical controls by through-hit",()=>{
 const r=rig();r.apply(initial.state);
 for(const [v,p] of [["front",[0,.25,.195]],["rear",[0,.25,-.199]],["ruler",[.632,.235,.188]]]){
  const c=cam(v),w=new T.Vector3(...p).project(c),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(w.x,w.y),c);const h=r.firstHit(ray);assert.ok(h);assert.equal(h.action,null);assert.equal(h.source,false);assert.equal(h.authored,false)
 }
 const c=cam("front"),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(.99,.99),c);assert.equal(r.firstHit(ray),null);
});
test("finite exact signed source mark, original known bytes and identity separate from line order",()=>{
 const a=m.diagnostic(initial.state),b=m.diagnostic(add(initial,["read","R"]).state);
 eq([a.sourceRuler.result.coordinateMm,b.sourceRuler.result.coordinateMm,b.sourceRuler.result.intermarkDistanceMm],[-8,10,18]);assert.equal(a.sourceRuler.originalExampleMatches,true);assert.equal(b.sourceRuler.originalExampleMatches,false);
 eq(a.sourceRuler.result,ruler.read(ruler.station()));assert.equal(a.sourceRuler.result.sampleId,b.sourceRuler.result.sampleId);assert.equal(a.sourceRuler.result.revision,1);eq(b.preview,a.preview);assert.equal(a.completed,null);
});
for(const order of ["AB","BA"])test("authored exact integer prism area × length, ordered crossing "+order,()=>{
 const r=geometric(order),a=r.rows.find(x=>x.id==="A"),b=r.rows.find(x=>x.id==="B");eq([a.lengthUm,a.areaUm2,a.volumeUm3],[30000,2000000,60000000000]);eq([b.lengthUm,b.areaUm2,b.volumeUm3],[24000,1200000,28800000000]);
 eq([a.toolToken,b.toolToken],["T1","T2"]);assert.equal(r.crossing.bottom,order[0]);assert.equal(r.crossing.top,order[1]);assert.equal(r.rows[0].baseUm,0);assert.equal(r.rows[1].baseUm,r.rows[0].topUm);assert.equal(r.rows[1].topUm,1800);assert.equal(r.authoritative,false);eq(r.flags,FLAGS);
 for(const k of ["actualFabrication","actualMachineControl","actualMaterial","biologicalCells","bioink","processParameters","deviceToolpath","physicalMeasurement","calibrated","qualifiedProcess"])assert.equal(r.flags[k],false);
});
test("same visible line meshes and actual geometry crossing position order, no generated material or duplicate fixture",()=>{
 const r=rig();r.apply(initial.state);const a=r.metrics();assert.equal(a.lineVisible.A,false);assert.equal(a.lineVisible.B,false);
 r.apply(running.state,{progress:.5,segment:0,epoch:1});let h=r.metrics();assert.equal(h.lineVisible.A,true);assert.equal(h.lineVisible.B,false);near(h.lineBox.A.size[0],.015);
 r.apply(running.state,{progress:1.5,segment:1,epoch:1});h=r.metrics();near(h.lineBox.A.size[0],.030);near(h.lineBox.B.size[2],.012);eq(h.lineUUIDs,a.lineUUIDs);
 r.apply(done.state);h=r.metrics();const d=r.metrics();near(d.lineBox.A.size[0],.030);near(d.lineBox.A.size[1],.001);near(d.lineBox.A.size[2],.002);near(d.lineBox.B.size[0],.0015);near(d.lineBox.B.size[1],.0008);near(d.lineBox.B.size[2],.024);near(d.lineBox.A.max[1],d.lineBox.B.min[1]);
 r.apply(reverse.state);h=r.metrics();near(h.lineBox.B.max[1],h.lineBox.A.min[1]);eq([h.trayUUID,h.bodyUUID,h.markerUUID,h.lineUUIDs],[a.trayUUID,a.bodyUUID,a.markerUUID,a.lineUUIDs]);
 r.apply(held.state);h=r.metrics();eq(h.lineVisible,{A:false,B:false});
});
test("every actual visible vertex fits common fixed broad projections across all three views; no auto fit",()=>{
 const r=rig();r.apply(idleDone.state);for(const mode of ["source","prior","refined"]){r.setMode(mode);for(const n of ["whole","front","rear","side","top"]){const c=cam(n);let count=0;for(const o of r.root.children){o.traverse(x=>{if(!x.isMesh)return;for(let p=x;p;p=p.parent)if(!p.visible)return;const a=x.geometry.attributes.position;for(let i=0;i<a.count;i++){const q=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(x.matrixWorld).project(c);assert.ok(Math.abs(q.x)<=1+1e-7&&Math.abs(q.y)<=1+1e-7&&Math.abs(q.z)<=1+1e-7,`${mode}/${n}/${x.name}/${q.toArray()}`);count++}})}assert.ok(count>1000)}}});
test("fixed macro views cover source keys, authored fixture and actual completed token geometry",()=>{
 const r=rig();r.apply(idleDone.state);for(const [n,v] of [["CARD_LEFT","ruler"],["CARD_RIGHT","ruler"],["ORDER","tray-top"],["PREVIEW","tray-top"],["ACK","tray-top"],["HOLD","tray-top"]]){const q=r.target(n).project(cam(v));assert.ok(q.toArray().every(x=>Math.abs(x)<.98),n)}
 for(const o of Object.values(r.bar)){const a=o.geometry.attributes.position,c=cam("crossing");for(let i=0;i<a.count;i++){const q=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c);assert.ok(q.toArray().every(x=>Math.abs(x)<.99),o.name)}}
});
test("canonical geometry request never embeds numerical diagnostic/output, exact revision and order",()=>{
 const a=done.state.receipt,b=reverse.state.receipt;assert.equal(a.parentRevision,0);assert.equal(done.state.revision,1);assert.equal(b.order,"BA");assert.equal(b.parentRevision,0);assert.equal(a.bodyId,KEY_BODY);eq(a.source,SOURCE);eq(a.flags,FLAGS);for(const n of ["rows","volumeUm3","actualMaterial","geometry","result"])assert.equal(Object.hasOwn(a,n),false,n);
 assert.equal(m.diagnostic(done.state).completed.result.rows[0].id,"A");assert.equal(m.diagnostic(reverse.state).completed.result.rows[0].id,"B");
 const e=add(idleDone,["order","BA"],"start","complete","ack");assert.equal(e.state.revision,2);assert.equal(e.state.receipt.parentRevision,1);
});
test("complete, hold, stop, recovery strictly gate canonical phases and no phantom receipt",()=>{
 for(const t of ["complete","hold","resume","recover","ack","stop"])assert.throws(()=>add(initial,t),RangeError);
 for(const t of [["order","BA"],["read","R"],"start","clear","reset-mark"])assert.throws(()=>add(running,t),RangeError);
 assert.equal(add(held,"recover").state.receipt,null);assert.equal(add(running,"stop","ack").state.receipt,null);
 eq(add(held,"resume","complete","ack").state.receipt,done.state.receipt);assert.equal(terminal(idleDone.state),true);assert.equal(terminal(held.state),false);
});
test("recovery reserve for running/held/complete states and repeated hold-resume cannot strand",()=>{
 let e=initial;for(let i=0;i<JOURNAL_MAX-3;i++)e=add(e,["read",i%2?"R":"L"]);e=add(e,"start");assert.equal(e.journal.length,JOURNAL_MAX-2);assert.equal(recoveryCost(e.state),2);
 const h=add(e,"hold");assert.throws(()=>add(h,"resume"),/Reserved/);const f=add(h,"recover");assert.equal(f.journal.length,JOURNAL_MAX);assert.ok(terminal(f.state));assert.throws(()=>add(f,["read","R"]),RangeError);
 const d=add(e,"complete","ack");assert.equal(d.journal.length,JOURNAL_MAX);assert.ok(terminal(d.state));assert.equal(d.state.revision,1);
});
test("strict canonical replay refuses wrong schema, extra or shadow keys, whitespace and changed state without adoption",()=>{
 for(const e of [initial,running,held,done,idleDone,reverse,add(held,"recover"),add(initial,["read","R"])])eq(m.parse(raw(e)),e);
 for(const x of [" "+raw(initial),raw(initial)+"\n",raw(initial).replace('"schema":','"schema":"shadow","schema":'),raw({...initial,schema:"process"}),raw({...initial,state:{...initial.state,mark:"R"}}),raw({...done,state:{...done.state,receipt:{...done.state.receipt,numericalOutput:1}}})])assert.throws(()=>m.parse(x),RangeError);
});
test("unknown or unsupported actions are not manufacturing/procedure commands",()=>{
 for(const a of ["heat","extrude","dispense","pressure","gcode","print","open","tool","material","cells"])assert.throws(()=>add(initial,[a,{x:1}]),RangeError);
 for(const p of [null,{},["A","B"],"aa","AB ",1])assert.throws(()=>add(initial,["order",p]),RangeError);
 assert.throws(()=>geometric("AAB"),RangeError);assert.ok(Object.isFrozen(LINE.A));
});
test("exact cached/raw first acquisition and restore refuse peer change without silent adoption",()=>{
 for(const peer of [raw(reverse),null]){const s=storage(raw(initial)),q=storeSession(m,s);s.setRaw(peer);assert.equal(q.acquire(),false);assert.equal(q.unknown,true);assert.equal(q.leaseHeld,false);assert.equal(s.writes.length,0);assert.throws(()=>q.exportCurrent())}
 const s=storage(raw(initial)),q=storeSession(m,s);assert.ok(q.acquire());q.lose();s.setRaw(raw(reverse));assert.equal(q.restore(),false);assert.equal(q.unknown,true);assert.equal(s.writes.length,0);
});
test("native quota and uncertain write readback fail closed, preserve exact prior on refusal",()=>{
 const s=storage(raw(initial)),q=storeSession(m,s);assert.ok(q.acquire());s.denyWrite=true;assert.throws(()=>q.act("start"));assert.equal(s.raw,raw(initial));assert.equal(q.writable,false);assert.equal(q.unknown,false);assert.equal(q.exportCurrent(),raw(initial));
 const t=storage(raw(initial)),z=storeSession(m,t);assert.ok(z.acquire());t.badReadback=true;assert.throws(()=>z.act("start"));assert.equal(z.unknown,true);assert.equal(z.canExport,false);assert.equal(z.leaseHeld,false);
});
test("denied startup never exports fake initial record or gets lease; corrupt exact UTF16 forensic separate",()=>{
 const s=storage(raw(reverse));s.denyRead=true;const q=storeSession(m,s);assert.equal(q.unknown,true);assert.equal(q.canExport,false);assert.equal(q.canRepair,false);assert.equal(q.acquire(),false);assert.equal(s.writes.length,0);
 const rawBad="a\0\ud800\r\n\udc00",t=storage(rawBad),z=storeSession(m,t);assert.ok(z.acquire());assert.ok(z.unknown&&z.canRepair&&z.readableCorrupt&&!z.writable);assert.equal(z.exportCurrent(),rawBad);eq([...forensicBytes(rawBad)],[97,0,0,0,0,216,13,0,10,0,0,220]);
 t.setRaw(raw(reverse));assert.throws(()=>z.exportCurrent());assert.ok(z.unknown&&!z.canRepair&&!z.canExport);assert.equal(t.writes.length,0);
});
for(const variant of ["valid","corrupt"])test("nonblocking modal transaction raw/lease/epoch/context drift refuses after prepared consent "+variant,()=>{
 const priorRaw=variant==="valid"?raw(initial):"damaged",s=storage(priorRaw),q=storeSession(m,s);assert.ok(q.acquire());const repair=variant==="corrupt",tk=q.beginImport(repair),p=q.prepareImport(tk,raw(reverse),{contextReady:()=>true});s.setRaw(raw(idleDone));assert.throws(()=>q.commitImport(p,{confirmed:true,contextReady:()=>true}));assert.equal(s.raw,raw(idleDone));assert.equal(s.writes.length,0);assert.equal(q.unknown,true);
});
test("malformed file refuses before consent, explicit repair/replace one write with exact raw and active session refusal",()=>{
 const s=storage(raw(initial)),q=storeSession(m,s);assert.ok(q.acquire());let tk=q.beginImport();assert.throws(()=>q.prepareImport(tk,raw(reverse)+" ",{contextReady:()=>true}));assert.equal(s.writes.length,0);tk=q.beginImport();let p=q.prepareImport(tk,raw(reverse),{contextReady:()=>true});assert.throws(()=>q.commitImport(p,{confirmed:false,contextReady:()=>true}));assert.equal(s.writes.length,0);assert.throws(()=>q.commitImport(p,{confirmed:true,contextReady:()=>false}));assert.equal(s.writes.length,0);q.commitImport(p,{confirmed:true,contextReady:()=>true});assert.equal(s.raw,raw(reverse));assert.equal(s.writes.length,1);
 const d=storage("bad"),z=storeSession(m,d);assert.ok(z.acquire());p=z.prepareImport(z.beginImport(true),raw(initial),{contextReady:()=>true});z.commitImport(p,{confirmed:true,contextReady:()=>true});assert.equal(d.raw,raw(initial));assert.equal(d.writes.length,1);
 const a=storeSession(m,storage(raw(running)));assert.ok(a.acquire());assert.throws(()=>a.beginImport());
});
test("exact native context capture rejects synthetic, wrong native state, duplicate loss/restore before renderer",()=>{
 const captures=new Map(),canvas={addEventListener:(n,f)=>captures.set(n,f)};let lost=false;const g=installContextGate(canvas,()=>({isContextLost:()=>lost}));
 const call=(name,trusted)=>{const e={isTrusted:trusted,stopped:false,stopImmediatePropagation(){this.stopped=true}};captures.get(name)(e);return e};
 let e=call("webglcontextlost",false);assert.ok(e.stopped&&!g.accepted(e));e=call("webglcontextlost",true);assert.ok(e.stopped&&!g.accepted(e));lost=true;e=call("webglcontextlost",true);assert.ok(!e.stopped&&g.accepted(e));e=call("webglcontextlost",true);assert.ok(e.stopped&&!g.accepted(e));lost=false;e=call("webglcontextrestored",false);assert.ok(e.stopped&&!g.accepted(e));e=call("webglcontextrestored",true);assert.ok(!e.stopped&&g.accepted(e));
});
function extract(name,next){const a=app.indexOf(name),b=app.indexOf(next,a+name.length);assert.ok(a>=0&&b>a);return app.slice(a,b)}
const step=new Function(extract("export function previewStep(","function advance(").replace("export function","function")+";return previewStep;")();
test("actual extracted ordered preview RAF logic cannot skip any segment on large low-frame gaps",()=>{
 let q={epoch:8,segment:0,progress:0,startTs:null,lastTs:null,terminalFrame:false,bodyId:KEY_BODY};const rows=[];for(const ts of [100,100,1300,1300,2600,5000,6000]){const a=step(q,ts);q=a.motion;rows.push([ts,q.segment,q.progress,q.terminalFrame,a.complete])}
 eq(rows,[[100,0,0,false,false],[100,0,0,false,false],[1300,0,1,true,false],[1300,0,1,true,false],[2600,1,1,false,false],[5000,1,2,true,false],[6000,1,2,true,true]]);assert.throws(()=>step(q,5900),/Regressing/);
});
function gettersFixture(seed=raw(initial),owner=true){
 const s=storage(seed),q=storeSession(m,s);if(owner)assert.ok(q.acquire());
 const counter={withdraw:0,release:0,hidden:false,draws:0};
 const known=()=>!q.unknown&&!q.storageBlocked;
 const src=extract("function observeRaw(","function requestDraw(")+extract("const gate=fn=>","for(const b of byAct)b.addEventListener");
 const w={};
 const f=new Function("session","known","window","counter","diag","KEY_BODY",`let departed=false,motion={progress:.2},lastFrame={cached:true},lastInput={cached:true};const liveContext=()=>true,state=()=>session.envelope.state;const withdraw=(s,release)=>{counter.withdraw++;counter.hidden=true;if(release)counter.release++;motion=null;lastFrame=null;lastInput=null};const machine=diag,rig={metrics:()=>({bodyId:KEY_BODY}),target:()=>({})},sceneAudit=()=>({cached:true}),project=()=>({cached:true}),rayAt=()=>({cached:true});${src};return window.bioX6Inspection;`)(q,known,w,counter,m,KEY_BODY);
 return {s,q,counter,f};
}
for(const getter of ["writable","leaseHeld","unknownSaved","corrupt","canRepair","busy","snapshot","diagnostic","knownArchive","checkpoint","metrics","scene","lastFrame","lastInput","target","hit"])test("first public getter live raw guard before notification: "+getter,()=>{
 for(const kind of ["change","clear","denial"]){const q=gettersFixture();if(kind==="change")q.s.setRaw(raw(reverse));else if(kind==="clear")q.s.setRaw(null);else q.s.denyRead=true;
  const a=q.f[getter],value=typeof a==="function"?a("CARD_LEFT",0):a;if(getter==="unknownSaved")assert.equal(value,true);else if(["writable","leaseHeld","corrupt","canRepair","busy"].includes(getter))assert.equal(value,false);else assert.equal(value,null);assert.ok(q.counter.hidden&&q.counter.release>=1);assert.ok(q.q.unknown&&!q.q.leaseHeld&&!q.q.canExport);assert.equal(q.s.writes.length,0)}
});
test("readable corrupt first observation exposes only exact repair/forensic authority; peer drift neutralizes",()=>{
 const q=gettersFixture("damaged");assert.equal(q.f.unknownSaved,true);assert.equal(q.f.corrupt,true);assert.equal(q.f.canRepair,true);assert.equal(q.f.snapshot(),null);q.s.setRaw(raw(reverse));assert.equal(q.f.canRepair,false);assert.equal(q.f.corrupt,false);assert.ok(q.counter.hidden&&q.counter.release>=1);assert.equal(q.s.writes.length,0);
});
test("final renderer instance wrapper extracted from actual app after shared attachment refuses stale and foreign input",()=>{
 const actualShared=read("public/scripts/viewer-theme.js").toString(),q=gettersFixture(),win=new EventTarget(),root={dataset:{theme:"light"}},global={},pending=new Map();let id=0,loss=false,departed=false,draws=0;
 const document={documentElement:root},requestAnimationFrame=f=>{pending.set(++id,f);return id},cancelAnimationFrame=i=>pending.delete(i),flush=()=>{const cb=[...pending.values()];pending.clear();for(const f of cb)f(1000)},M=class{observe(){}};
 const adapter=new Function("globalThis","document","window","MutationObserver","getComputedStyle","requestAnimationFrame","cancelAnimationFrame","Event",actualShared+";return globalThis.BTSViewer;")(global,document,win,M,()=>({getPropertyValue:()=>"#e8dfce"}),requestAnimationFrame,cancelAnimationFrame,Event);
 const scene=new T.Scene(),camera=new T.OrthographicCamera();scene.background=new T.Color("#e7e0d4");
 const canvas={dataset:{},isConnected:true,setAttribute(){},hasAttribute:()=>false},renderer=adapter.attach({domElement:canvas,xr:{isPresenting:false},getContext:()=>({isContextLost:()=>loss}),getScissorTest:()=>false,getRenderTarget:()=>null,getClearAlpha:()=>1,dispose(){},render(sc,ca){assert.equal(sc,scene);assert.equal(ca,camera);draws++}});
 new Function("instance","scene","camera","liveContext","observedKnown",extract("function guardAttachedRenderer(","function setupScene(")+";guardAttachedRenderer(instance);")(renderer,scene,camera,()=>!loss&&!departed,()=>!q.f.unknownSaved);
 renderer.render(scene,camera);flush();const n=draws;root.dataset.theme="dark";win.dispatchEvent(new Event("bts:themechange"));assert.equal(pending.size,1);flush();assert.equal(draws,n+1);
 root.dataset.theme="light";win.dispatchEvent(new Event("bts:themechange"));q.s.setRaw(raw(reverse));const before=draws;flush();assert.equal(draws,before);assert.equal(q.s.writes.length,0);assert.ok(q.counter.hidden);
 renderer.render(new T.Scene(),camera);renderer.render(scene,new T.OrthographicCamera());assert.equal(draws,before);
});
test("authoritative source page uses exact source digest before Blob module execution, actual capture before renderer, and current raw live export/chooser",()=>{
 assert.ok(app.includes("await Promise.all([verified(base+"));assert.ok(app.includes('URL.createObjectURL(new Blob([source],{type:"text/javascript"}))'));assert.ok(app.includes("ruler=await import(u)"));assert.ok(app.includes("await digest(installed)!==SOURCE.installedDecoded"));
 assert.ok(app.indexOf("contextGate=installContextGate")<app.indexOf("renderer=new T.WebGLRenderer"));assert.ok(app.indexOf("guardAttachedRenderer(renderer)")>app.indexOf("renderer=new T.WebGLRenderer"));assert.ok(app.includes("session.exportCurrent()")&&app.includes("forensicBytes(raw)")&&app.includes("e.key!==KEY&&e.key!==null"));assert.ok(app.includes("if(!e.isTrusted||!p||p.epoch!==operatorEpoch")&&app.includes("session.commitImport(prepared,{confirmed:true"));assert.ok(app.includes("consentPending?.done(true)")&&app.includes("if(e.isTrusted)"));
});
test("every DOM id in actual app exists, no actual process parameters, user source/history links",()=>{
 const html=read("public/equipment-prototypes/06-02/current/index.html").toString(),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length);for(const x of app.matchAll(/\$\("([^"]+)"\)/g))assert.ok(ids.includes(x[1]),x[1]);assert.ok(html.includes("/simulations/equipment/06-02/simulator/")&&html.includes("/equipment/06-02/example-ruler.json"));assert.ok(!/data-act="(?:print|extrude|heat|pressure|open|material|gcode)"/.test(html));
});
function fontAdvance(){
 const b=read("public/fonts/urw-base35/URWGothic-Demi.otf");assert.equal(sha(b),"5b009410cf5231dcb1e45b155c1afedcfc63d82042fd8c414d0dd7705c9fbbae");
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength),u=i=>v.getUint16(i),i=o=>v.getInt16(o),l=o=>v.getUint32(o),tabs={};for(let k=0;k<u(4);k++){const p=12+16*k;tabs[b.subarray(p,p+4).toString()]=l(p+8)}
 const em=u(tabs.head+18),hhea=tabs.hhea,n=u(hhea+34),asc=i(hhea+4)/em,desc=i(hhea+6)/em,c=tabs.cmap;let f;for(let k=0;k<u(c+2);k++){const p=c+4+8*k,q=c+l(p+4);if(u(q)===4){f=q;break}}assert.ok(f);
 const seg=u(f+6)/2,end=f+14,start=end+2*seg+2,delta=start+2*seg,range=delta+2*seg;
 function glyph(cp){for(let k=0;k<seg;k++)if(cp>=u(start+2*k)&&cp<=u(end+2*k)){const d=i(delta+2*k),r=u(range+2*k);if(r===0)return(cp+d)&65535;const g=u(range+2*k+r+2*(cp-u(start+2*k)));return g===0?0:(g+d)&65535}throw Error("Missing source font glyph "+cp)}
 return {asc,desc,width:s=>[...s].reduce((a,ch)=>a+u(tabs.hmtx+4*Math.min(glyph(ch.codePointAt(0)),n-1)),0)/em}
}
function chartFixture(width){
 const nodes=new Map(),make=tag=>({tag,attrs:{},style:{},dataset:{},children:[],textContent:"",setAttribute(k,v){this.attrs[k]=String(v)},append(x){this.children.push(x)},replaceChildren(...x){this.children=x},getBoundingClientRect(){return{width}}}),$=id=>{if(!nodes.has(id))nodes.set(id,make("svg"));return nodes.get(id)},document={createElementNS:(ns,tag)=>make(tag),createElement:tag=>make(tag)};
 const x=extract("const signed=v=>","function paintReader(")+extract("function drawCharts(","function updateDisabled(");
 return new Function("$","document","machine",`const paintReader=()=>{};${x};return {drawCharts,get:$};`)($,document,m)
}
test("actual extracted native chart preserves original signed ticks, exact chosen mark/crossing order and fixed data",()=>{
 for(const width of [323,540,541,720,721,1200]){
  const f=chartFixture(width),s=add(reverse,["read","R"]).state;f.drawCharts(s);
  const a=f.get("ruler-plot"),b=f.get("geometry-plot");assert.equal(a.dataset.mark,"R");assert.equal(a.dataset.coordinate,"10");eq(a.children.filter(o=>o.tag==="text").map(x=>x.textContent),["Signed coordinate (mm)","-12","-8","-4","0","4","8","12","L","R","+X right"]);
  assert.equal(b.dataset.order,"BA");assert.equal(b.dataset.top,"A");eq(b.children.filter(x=>x.attrs["data-token"]).map(x=>x.attrs["data-token"]),["B","A"]);assert.equal(b.dataset.completed,"true");const rows=f.get("token-rows").children;eq(rows.map(r=>r.children.map(x=>x.textContent)),[["B / T2","24","1.2","28.8"],["A / T1","30","2","60"]]);
 }
});
test("CPU nominal source font rendered-layout text bounds across chart widths; exact native raster validation remains downstream",()=>{
 const font=fontAdvance();
 for(const width of [323,385,540,541,620,720,721,1200]){
  const f=chartFixture(width);f.drawCharts(idleDone.state);for(const id of ["ruler-plot","geometry-plot"]){const svg=f.get(id),[,,W,H]=svg.attrs.viewBox.split(" ").map(Number),scale=(width-2)/W;const boxes=[];
   for(const t of svg.children.filter(x=>x.tag==="text")){const fs=parseInt(t.style.fontSize,10),x=Number(t.attrs.x),y=Number(t.attrs.y),w=font.width(t.textContent)*fs,a=t.attrs["text-anchor"],left=x-(a==="middle"?w/2:a==="end"?w:0),b=[left,y-font.asc*fs,left+w,y-font.desc*fs];assert.ok(b[0]>=0&&b[1]>=0&&b[2]<=W&&b[3]<=H,`${id}/${width}/${t.textContent}/${b}`);assert.ok((font.asc-font.desc)*fs*scale>=9);boxes.push(b)}
   for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];assert.ok(Math.min(a[2],b[2])-Math.max(a[0],b[0])<=0||Math.min(a[3],b[3])-Math.max(a[1],b[1])<=0,`${id}/${width}/${i}/${j}`)}
  }
 }
});
test("exact current source original/prior vertex, normal, UV, indices and material factors preserved",()=>{
 const r=rig(),kernel=(buf,i)=>{const {j,b,bin}=decodeGLB(buf),a=j.accessors[i],v=j.bufferViews[a.bufferView],C={5126:Float32Array,5123:Uint16Array}[a.componentType],c={SCALAR:1,VEC2:2,VEC3:3}[a.type],d=new DataView(b),s=bin+(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??C.BYTES_PER_ELEMENT*c,o=new C(a.count*c);for(let k=0;k<a.count;k++)for(let z=0;z<c;z++)o[k*c+z]=C===Float32Array?d.getFloat32(s+k*stride+z*4,true):d.getUint16(s+k*stride+z*2,true);return o}
 for(const [q,buf] of [[r.source,model],[r.prior,prior]]){const j=q.j;for(const [i,o] of q.nodes.entries()){const n=j.nodes[i];if(n.matrix)eq(o.matrix.toArray(),n.matrix);if(n.translation)eq(o.position.toArray(),n.translation);for(const [k,p] of (n.mesh===undefined?[]:j.meshes[n.mesh].primitives).entries()){
  const x=o.children.filter(v=>v.isMesh)[k],mat=j.materials[p.material],pm=mat.pbrMetallicRoughness??{},rgba=pm.baseColorFactor??[1,1,1,1];
  for(const [a,b] of [["POSITION","position"],["NORMAL","normal"],["TEXCOORD_0","uv"]])if(p.attributes[a]!==undefined)eq(x.geometry.attributes[b].array,kernel(buf,p.attributes[a]));else assert.equal(x.geometry.attributes[b],undefined);
  if(p.indices!==undefined)eq(x.geometry.index.array,kernel(buf,p.indices));eq(x.material.color.toArray(),rgba.slice(0,3));assert.equal(x.material.opacity,rgba[3]);
  if(x.material.isMeshStandardMaterial){assert.equal(x.material.metalness,pm.metallicFactor??1);assert.equal(x.material.roughness,pm.roughnessFactor??1)}
 }}}
});
test("exact live source session GL hold quota failure retains prior raw and refuses writes without fabricated receipt",()=>{
 const store=storage(raw(running)),q=storeSession(m,store);assert.ok(q.acquire());store.denyWrite=true;assert.throws(()=>q.act("hold"));q.lose();assert.equal(store.raw,raw(running));assert.equal(store.writes.length,0);assert.equal(q.writable,false);assert.equal(q.envelope.state.receipt,null);assert.equal(q.restore(),true);assert.equal(q.writable,false);assert.equal(q.envelope.state.phase,"running");
 const other=storage(raw(running)),z=storeSession(m,other);assert.ok(z.acquire());z.act("hold");z.lose();assert.equal(other.raw,raw(held));assert.equal(z.restore(),true);assert.ok(z.writable);assert.equal(z.envelope.state.phase,"held");
});
test("actual app withdrawal neutralizes unknown outputs but retains a still-current readable-corrupt repair choice until authority changes",()=>{
 const counter={release:0,close:0,clear:0,applied:[],disabled:0},nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,{textContent:"cached",style:{visibility:"visible"},hidden:true});return nodes.get(id)};
 const x=extract("function withdraw(","function observeRaw("),f=new Function("$","counter",`let withdrawing=false,motion={},lastFrame={},lastInput={},pointerDown={},diagnostic={},operationEpoch=1,operatorEpoch=1;const canvas=$("instrument"),rig={apply:x=>counter.applied.push(x)},closeConsent=()=>counter.close++,releaseOwned=()=>counter.release++,clearOutput=()=>counter.clear++,updateDisabled=()=>counter.disabled++;${x};return {withdraw,values:()=>({motion,lastFrame,lastInput,pointerDown,diagnostic,operatorEpoch,operationEpoch})}`)($,counter);
 f.withdraw("readable damaged",false,true);eq(f.values(),{motion:null,lastFrame:null,lastInput:null,pointerDown:null,diagnostic:null,operatorEpoch:1,operationEpoch:1});assert.equal(counter.close,0);assert.equal(counter.release,0);assert.equal($("instrument").style.visibility,"hidden");assert.equal($("scene-unavailable").hidden,false);
 f.withdraw("peer raw changed",true,false);assert.equal(counter.close,1);assert.equal(counter.release,1);eq([f.values().operatorEpoch,f.values().operationEpoch],[2,2]);eq(counter.applied,[null,null]);
});

// Native File bytes, not a forgiving string transport. Extract the actual
// chosen handler so malformed bytes are refused before even prepare/consent.
function chosenFixture(seed=raw(initial),repair=false){
 const s=storage(seed),q=storeSession(m,s);assert.ok(q.acquire());const token=q.beginImport(repair),log={prepare:0,consent:0,commit:0,report:[]};
 const session={prepareImport(...args){log.prepare++;return q.prepareImport(...args)},commitImport(...args){log.commit++;return q.commitImport(...args)},get writable(){return q.writable},act:q.act};
 const code=extract("async function chosen(","function project(");
 const chosen=new Function("session","q","token","log","canonicalUTF8","repair",`let pendingPick={token,repair,epoch:4},operatorEpoch=4,motion=null,mode="refined";const observeRaw=()=>q.verifyCurrent(),liveContext=()=>true,cancelMotion=()=>{},refresh=()=>{},report=x=>log.report.push(x),state=()=>q.envelope.state,askConsent=async()=>{log.consent++;return true};${code};return chosen;`)(session,q,token,log,canonicalUTF8,repair);
 return {s,q,log,chosen};
}
for(const repair of [false,true])test("actual native File byte handler rejects UTF-8 BOM/malformed bytes before consent, exact valid accepts "+repair,async()=>{
 const data=new TextEncoder().encode(raw(reverse)),seed=repair?"damaged":raw(initial);
 const bom=new Uint8Array(data.length+3);bom.set([239,187,191]);bom.set(data,3);
 const malformed=new Uint8Array(data.length+1);malformed.set(data);malformed[data.length]=0xff;
 // File.text() previously normalizes BOM and replaces malformed UTF-8.
 assert.equal(await new File([bom],"bom.json").text(),raw(reverse));
 assert.ok((await new File([malformed],"bad.json").text()).endsWith("\ufffd"));
 for(const bytes of [bom,malformed]){const f=chosenFixture(seed,repair),el={files:[new File([bytes],"bad.json")],value:"picked"};await f.chosen({isTrusted:true,target:el});eq([f.log.prepare,f.log.consent,f.log.commit,f.s.writes.length],[0,0,0,0]);assert.equal(f.s.raw,seed);assert.equal(el.value,"");assert.ok(f.log.report[0].startsWith("Import refused:"))}
 const f=chosenFixture(seed,repair),el={files:[new File([data],"valid.json")],value:"picked"};await f.chosen({isTrusted:true,target:el});eq([f.log.prepare,f.log.consent,f.log.commit,f.s.writes.length],[1,1,1,1]);assert.equal(f.s.raw,raw(reverse));assert.equal(el.value,"");
});
test("exact canonical UTF-8 validation preserves all valid bytes and refuses length mismatch",async()=>{
 const file=new File([new TextEncoder().encode(raw(initial))],"valid.json"),bytes=await file.arrayBuffer();assert.equal(canonicalUTF8(bytes,file.size),raw(initial));assert.throws(()=>canonicalUTF8(bytes,file.size+1),/length mismatch/);
 const b=new TextEncoder().encode('{"meaning":"\u00e9\ud83d\ude00"}');assert.equal(canonicalUTF8(b.buffer,b.length),'{"meaning":"\u00e9\ud83d\ude00"}');
});
function pagehideFixture(seed=raw(initial)){
 const s=storage(seed),q=storeSession(m,s),window={},document={},log={withdraw:0,release:0,raf:0,loop:0,onChange:[],refresh:0};let callback,lockPromise;
 const locks={request(key,opts,cb){assert.equal(key,KEY);eq(opts,{ifAvailable:true,mode:"exclusive"});callback=cb;return new Promise((res,rej)=>{lockPromise={res,rej}})}};
 const acquire=(session,onChange)=>acquireLease(session,onChange,locks);
 const src=extract("function onPageHide(","window.addEventListener(\"pagehide\"")+extract("async function bindLease(","async function init(");
 const x=new Function("session","window","document","log","acquireLease",`let departed=false,releaseLease=()=>{},raf=3,sourceReady=true,withdrawing=false;const renderer={setAnimationLoop(v){if(v===null)log.loop++}},cancelAnimationFrame=()=>log.raf++,withdraw=(text,release)=>{log.withdraw++;if(release){log.release++;releaseLease();releaseLease=()=>{}}},$=()=>({set textContent(s){log.onChange.push(s)}}),refresh=()=>log.refresh++;${src};return {onPageHide,bindLease,departed:()=>departed};`)(q,window,document,log,acquire);
 const deliver=()=>{assert.ok(callback);return Promise.resolve(callback({name:KEY})).then(v=>lockPromise.res(v),e=>lockPromise.rej(e))};
 return {s,q,window,document,log,x,deliver};
}
test("synthetic or wrong-target pagehide stays inert, genuine same-window/document departure releases established authority",async()=>{
 const f=pagehideFixture(),pending=f.x.bindLease();
 const lockFinish=f.deliver();assert.equal(await pending,true);assert.ok(f.q.leaseHeld&&f.q.writable);
 for(const e of [{isTrusted:false,target:f.document,currentTarget:f.window},{isTrusted:true,target:{},currentTarget:f.window},{isTrusted:true,target:f.document,currentTarget:{}}])f.x.onPageHide(e);
 assert.equal(f.x.departed(),false);eq([f.log.withdraw,f.log.release,f.log.raf,f.log.loop],[0,0,0,0]);assert.ok(f.q.leaseHeld);
 f.x.onPageHide({isTrusted:true,target:f.document,currentTarget:f.window});await lockFinish;
 assert.equal(f.x.departed(),true);eq([f.log.withdraw,f.log.release,f.log.raf,f.log.loop],[1,1,1,1]);assert.ok(!f.q.leaseHeld&&!f.q.writable&&!f.q.leaseEligible&&!f.q.canExport);assert.equal(f.q.acquire(),false);assert.equal(f.q.restore(),false);assert.throws(()=>f.q.exportCurrent());assert.equal(f.s.writes.length,0);assert.equal(f.s.raw,raw(initial));
 f.x.onPageHide({isTrusted:true,target:f.window,currentTarget:f.window});assert.equal(f.log.withdraw,1);
});
test("genuine departure before delayed native-style lock callback prevents ownership/adoption and returns the offered lock",async()=>{
 const f=pagehideFixture(),pending=f.x.bindLease(),reads=f.s.reads;
 f.x.onPageHide({isTrusted:true,target:f.window,currentTarget:f.window});assert.ok(!f.q.leaseEligible&&!f.q.writable);
 const finish=f.deliver();assert.equal(await pending,false);await finish;
 assert.ok(!f.q.leaseHeld&&!f.q.writable&&!f.q.leaseEligible);assert.equal(f.s.reads,reads);assert.equal(f.s.writes.length,0);assert.equal(f.s.raw,raw(initial));eq([f.log.onChange.length,f.log.refresh],[0,0]);
});
test("genuine departure after callback acquisition but before bindLease continuation releases the actual offered lock",async()=>{
 const f=pagehideFixture(),pending=f.x.bindLease(),finish=f.deliver();
 assert.ok(f.q.leaseHeld);f.x.onPageHide({isTrusted:true,target:f.document,currentTarget:f.window});
 assert.equal(await pending,false);await finish;assert.ok(!f.q.leaseHeld&&!f.q.writable&&!f.q.leaseEligible);
 assert.equal(f.q.restore(),false);assert.equal(f.s.writes.length,0);assert.equal(f.s.raw,raw(initial));
});

// Exact application capture, native-event handler and withdrawal, with a
// controlled accessor fault. The stored raw can return to A before either
// queued event: a raw-only getter cannot distinguish that history.
function storageEventFixture({captureDenied=false}={}){
 const s=storage(raw(initial)),foreign=storage("foreign"),log={globalReads:0,sessionReads:0,denied:captureDenied,release:0,close:0,applied:[],disabled:0};
 const scope={get localStorage(){log.globalReads++;if(log.denied)throw Error("controlled accessor fault");return s},get sessionStorage(){log.sessionReads++;return foreign}};
 const dom=new Map(),$=id=>{if(!dom.has(id))dom.set(id,{textContent:"cached",style:{visibility:"visible"},hidden:true,value:1,dataset:{old:"cached"},children:[1],replaceChildren(){this.children=[]}});return dom.get(id)};
 const capture=extract("  let storage;try{localArea=localStorage","  if(departed)return;session=storeSession"),handler=extract("function onStorage(","window.addEventListener(\"storage\",onStorage)"),withdraw=extract("function clearOutput(","function observedKnown(");
 const f=new Function("scope","$","log","storeSession","m","KEY",`with(scope){let localArea=null,sessionArea=null,session=null,departed=false,withdrawing=false,motion={},lastFrame={},lastInput={},pointerDown={},diagnostic={},operationEpoch=1,operatorEpoch=1;const canvas=$("instrument"),readonlyIds=["phase","mark"],rig={apply:x=>log.applied.push(x)},closeConsent=()=>log.close++,releaseOwned=()=>{log.release++;session.release()},updateDisabled=()=>log.disabled++;${capture};session=storeSession(m,storage);session.acquire();${withdraw};${handler};return {onStorage,observeRaw,session,values:()=>({motion,lastFrame,lastInput,pointerDown,diagnostic,operatorEpoch,operationEpoch})};}`)(scope,$,log,storeSession,m,KEY);
 return {s,foreign,log,$,f};
}
for(const kind of ["B-to-A","clear","clear-then-A"])test("actual captured local Storage event withdraws before getter despite later global accessor denial: "+kind,()=>{
 const x=storageEventFixture(),q=x.f.session;assert.ok(q.writable&&q.leaseHeld);eq([x.log.globalReads,x.log.sessionReads],[1,1]);x.log.denied=true;
 // Model a sibling's storage history, not an app write. Deliver the exact
 // queued area identity; no public inspection getter has run yet.
 x.s.setRaw(kind==="B-to-A"?raw(reverse):null);if(kind!=="clear")x.s.setRaw(raw(initial));const reads=x.s.reads,finalRaw=x.s.raw;
 x.f.onStorage({isTrusted:true,key:kind==="B-to-A"?KEY:null,storageArea:x.s,oldValue:kind==="B-to-A"?raw(initial):null,newValue:kind==="B-to-A"?raw(reverse):null});
 assert.equal(q.unknown,true);assert.equal(q.storageBlocked,true);assert.equal(q.storageDenied,false);assert.ok(!q.writable&&!q.leaseHeld&&!q.canExport&&!q.canRepair);eq([x.log.globalReads,x.log.sessionReads,x.s.reads,x.s.writes.length],[1,1,reads,0]);assert.equal(x.s.raw,finalRaw);
 eq(x.f.values(),{motion:null,lastFrame:null,lastInput:null,pointerDown:null,diagnostic:null,operationEpoch:2,operatorEpoch:2});eq(x.log.applied,[null]);eq([x.log.release,x.log.close],[1,1]);assert.equal(x.$("instrument").style.visibility,"hidden");assert.equal(x.$("scene-unavailable").hidden,false);assert.equal(x.$("mark").textContent,"Unavailable");for(const k of ["ruler-plot","geometry-plot"]){eq(x.$(k).children,[]);eq(x.$(k).dataset,{})}
 assert.equal(x.f.observeRaw(),false);assert.equal(x.s.reads,reads);assert.equal(x.s.raw,finalRaw);assert.equal(x.s.writes.length,0);
});
test("actual captured area handler leaves synthetic, unrelated, known session and foreign Storage events inert",()=>{
 const x=storageEventFixture(),q=x.f.session;x.log.denied=true;const reads=x.s.reads;
 for(const e of [{isTrusted:false,key:KEY,storageArea:x.s},{isTrusted:true,key:"another-key",storageArea:x.s},{isTrusted:true,key:KEY,storageArea:x.foreign},{isTrusted:true,key:null,storageArea:x.foreign},{isTrusted:true,key:KEY,storageArea:storage()}])x.f.onStorage(e);
 assert.ok(q.writable&&q.leaseHeld);eq([x.log.globalReads,x.log.sessionReads,x.s.reads,x.log.release,x.log.close,x.s.writes.length],[1,1,reads,0,0,0]);assert.equal(x.$("instrument").style.visibility,"visible");assert.equal(x.s.raw,raw(initial));
});
test("actual event classification unavailable or throwing Storage identity is sticky denied, while known session area stays inert",()=>{
 for(const event of [{isTrusted:true,key:KEY,storageArea:null},{isTrusted:true,key:null,get storageArea(){throw Error("controlled event area fault")}}]){const x=storageEventFixture(),q=x.f.session;assert.ok(q.writable);const reads=x.s.reads;x.f.onStorage(event);assert.ok(q.unknown&&q.storageBlocked&&q.storageDenied&&!q.leaseHeld&&!q.canExport&&!q.canRepair);eq([x.log.globalReads,x.s.reads,x.log.release,x.s.writes.length],[1,reads,1,0]);assert.equal(x.$("instrument").style.visibility,"hidden");assert.equal(x.s.raw,raw(initial));}
 const x=storageEventFixture({captureDenied:true}),q=x.f.session;assert.ok(q.storageDenied&&!q.leaseHeld);x.f.onStorage({isTrusted:true,key:null,storageArea:x.foreign});assert.equal(x.log.release,0);x.f.onStorage({isTrusted:true,key:KEY,storageArea:x.s});assert.ok(q.storageDenied&&q.unknown&&!q.leaseHeld&&!q.canExport);assert.equal(x.log.release,1);assert.equal(x.log.globalReads,1);assert.equal(x.s.writes.length,0);
});
test("storage event after native-style callback acquisition but before bind continuation releases offered lock",async()=>{
 const f=pagehideFixture(),pending=f.x.bindLease(),finished=f.deliver();assert.ok(f.q.leaseHeld);f.q.external();assert.equal(f.q.leaseHeld,false);assert.equal(await pending,false);await finished;assert.ok(f.q.storageBlocked&&!f.q.leaseEligible&&!f.q.canExport);assert.equal(f.s.raw,raw(initial));assert.equal(f.s.writes.length,0);
});
