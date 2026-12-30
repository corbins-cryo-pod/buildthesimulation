import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {gunzipSync} from "node:zlib";import {createHash} from "node:crypto";import * as T from "../public/vendor/three/three.module.js";
import {SOURCE,FLAGS,DEVICE,SCHEMA,KEY_BODY,JOURNAL_MAX,GRID,MOUNTS,PRESETS,center,cellToken,parseCell,makeStation,terminal} from "../public/equipment-prototypes/11-06/current/state.mjs";
import {KEY,storeSession,forensicBytes,canonicalUTF8,installContextGate,acquireLease,verified,digest} from "../public/equipment-prototypes/11-06/current/session.mjs";
import {decodeGLB,buildRig,VIEWS,HISTORY_TRANSLATION,PART_LABELS,SOURCE_ACTIONS} from "../public/equipment-prototypes/11-06/current/rig.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url)),sha=x=>createHash("sha256").update(x).digest("hex"),raw=JSON.stringify,eq=(a,b)=>assert.deepEqual(a,b),near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<=e,a+" vs "+b),app=read("public/equipment-prototypes/11-06/current/app.mjs").toString();
import * as solver from "../public/equipment/11-06/solver.mjs";
import {guardOrbitCanvas,bindOrbitPointerOwnership} from "../public/equipment-prototypes/11-06/current/pointer.mjs";
const model=read("public/equipment/11-06/sciencedesk-sdpm7590.glb"),gz=read("public/simulations/crystal-palace/working-models/11-06.glb.gz"),prior=gunzipSync(gz),fixture=read("public/equipment/11-06/example-layout.json"),m=makeStation(solver);
const initial=m.make(),add=(e,...actions)=>actions.reduce((r,x)=>m.append(r,...x),e),done=add(initial,["place","20,15"]),unequal=add(initial,["select","A"],["place","4,4"]),reverse=add(initial,["preset","collision"]),idleDone=add(initial,["preset","edge"]);
function storage(seed=null){let value=seed;const q={reads:0,writes:[],denyRead:false,denyWrite:false,badReadback:false,getItem(){q.reads++;if(q.denyRead)throw Error("denied native storage read");return value},setItem(k,v){if(q.denyWrite)throw new DOMException("targeted storage fault","QuotaExceededError");q.writes.push(v);value=q.badReadback?"bad readback":v},setRaw(v){value=v},get raw(){return value}};return q}
const rig=()=>buildRig(T,model,prior,m.snapPoint),visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};
function cam(v){const q=VIEWS[v],c=new T.OrthographicCamera(-q.w/2,q.w/2,q.w*3/8,-q.w*3/8,.00004,25);c.position.fromArray(q.p);c.lookAt(new T.Vector3(...q.t));c.updateMatrixWorld(true);return c}
function extract(name,next){const a=app.indexOf(name),b=app.indexOf(next,a+name.length);assert.ok(a>=0&&b>a,name+" / "+next);return app.slice(a,b)}
test("exact cached/raw first acquisition and restore refuse peer change without silent adoption",()=>{
 for(const peer of [raw(reverse),null]){const s=storage(raw(initial)),q=storeSession(m,s);s.setRaw(peer);assert.equal(q.acquire(),false);assert.equal(q.unknown,true);assert.equal(q.leaseHeld,false);assert.equal(s.writes.length,0);assert.throws(()=>q.exportCurrent())}
 const s=storage(raw(initial)),q=storeSession(m,s);assert.ok(q.acquire());q.lose();s.setRaw(raw(reverse));assert.equal(q.restore(),false);assert.equal(q.unknown,true);assert.equal(s.writes.length,0);
});
test("native quota and uncertain write readback fail closed, preserve exact prior on refusal",()=>{
 const s=storage(raw(initial)),q=storeSession(m,s);assert.ok(q.acquire());s.denyWrite=true;assert.throws(()=>q.act("place","20,15"));assert.equal(s.raw,raw(initial));assert.equal(q.writable,false);assert.equal(q.unknown,false);assert.equal(q.exportCurrent(),raw(initial));
 const t=storage(raw(initial)),z=storeSession(m,t);assert.ok(z.acquire());t.badReadback=true;assert.throws(()=>z.act("place","20,15"));assert.equal(z.unknown,true);assert.equal(z.canExport,false);assert.equal(z.leaseHeld,false);
});
test("denied startup never exports fake initial record or gets lease; corrupt exact UTF16 forensic separate",()=>{
 const s=storage(raw(reverse));s.denyRead=true;const q=storeSession(m,s);assert.equal(q.unknown,true);assert.equal(q.canExport,false);assert.equal(q.canRepair,false);assert.equal(q.acquire(),false);assert.equal(s.writes.length,0);
 const rawBad="a\0\ud800\r\n\udc00",t=storage(rawBad),z=storeSession(m,t);assert.ok(z.acquire());assert.ok(z.unknown&&z.canRepair&&z.readableCorrupt&&!z.writable);assert.equal(z.exportCurrent(),rawBad);eq([...forensicBytes(rawBad)],[97,0,0,0,0,216,13,0,10,0,0,220]);
 t.setRaw(raw(reverse));assert.throws(()=>z.exportCurrent());assert.ok(z.unknown&&!z.canRepair&&!z.canExport);assert.equal(t.writes.length,0);
});
for(const variant of ["valid","corrupt"])test("nonblocking modal transaction raw/lease/epoch/context drift refuses after prepared consent "+variant,()=>{
 const priorRaw=variant==="valid"?raw(initial):"damaged",s=storage(priorRaw),q=storeSession(m,s);assert.ok(q.acquire());const repair=variant==="corrupt",tk=q.beginImport(repair),p=q.prepareImport(tk,raw(reverse),{contextReady:()=>true});s.setRaw(raw(idleDone));assert.throws(()=>q.commitImport(p,{confirmed:true,contextReady:()=>true}));assert.equal(s.raw,raw(idleDone));assert.equal(s.writes.length,0);assert.equal(q.unknown,true);
});
test("malformed file refuses before consent, explicit repair/replace one write with exact raw",()=>{
 const s=storage(raw(initial)),q=storeSession(m,s);assert.ok(q.acquire());let tk=q.beginImport();assert.throws(()=>q.prepareImport(tk,raw(reverse)+" ",{contextReady:()=>true}));assert.equal(s.writes.length,0);tk=q.beginImport();let p=q.prepareImport(tk,raw(reverse),{contextReady:()=>true});assert.throws(()=>q.commitImport(p,{confirmed:false,contextReady:()=>true}));assert.equal(s.writes.length,0);assert.throws(()=>q.commitImport(p,{confirmed:true,contextReady:()=>false}));assert.equal(s.writes.length,0);q.commitImport(p,{confirmed:true,contextReady:()=>true});assert.equal(s.raw,raw(reverse));assert.equal(s.writes.length,1);
 const d=storage("bad"),z=storeSession(m,d);assert.ok(z.acquire());p=z.prepareImport(z.beginImport(true),raw(initial),{contextReady:()=>true});z.commitImport(p,{confirmed:true,contextReady:()=>true});assert.equal(d.raw,raw(initial));assert.equal(d.writes.length,1);
});
test("exact native context capture rejects synthetic, wrong native state, duplicate loss/restore before renderer",()=>{
 const captures=new Map(),canvas={addEventListener:(n,f)=>captures.set(n,f)};let lost=false;const g=installContextGate(canvas,()=>({isContextLost:()=>lost}));
 const call=(name,trusted)=>{const e={isTrusted:trusted,stopped:false,stopImmediatePropagation(){this.stopped=true}};captures.get(name)(e);return e};
 let e=call("webglcontextlost",false);assert.ok(e.stopped&&!g.accepted(e));e=call("webglcontextlost",true);assert.ok(e.stopped&&!g.accepted(e));lost=true;e=call("webglcontextlost",true);assert.ok(!e.stopped&&g.accepted(e));e=call("webglcontextlost",true);assert.ok(e.stopped&&!g.accepted(e));lost=false;e=call("webglcontextrestored",false);assert.ok(e.stopped&&!g.accepted(e));e=call("webglcontextrestored",true);assert.ok(!e.stopped&&g.accepted(e));
});
function gettersFixture(seed=raw(initial),owner=true,bootReady=true){
 const s=storage(seed),q=storeSession(m,s);if(owner)assert.ok(q.acquire());
 const counter={withdraw:0,release:0,hidden:false,draws:0};
 const known=()=>bootReady&&!q.unknown&&!q.storageBlocked;
 const src=extract("function observeRaw(","function requestDraw(")+extract("const gate=fn=>","for(const b of byAct)b.addEventListener");
 const w={};
 const f=new Function("session","known","window","counter","diag","KEY_BODY","bootReady",`let departed=false,bootComplete=bootReady,bootInvalidated=false,consentPending={},lastInput={cached:true};const liveContext=()=>true,state=()=>session.envelope.state;const withdraw=(s,release)=>{counter.withdraw++;counter.hidden=true;if(release)counter.release++;consentPending=null;lastInput=null};const machine=diag,rig={metrics:()=>({bodyId:KEY_BODY}),target:()=>({}),targetCell:()=>({})},sceneAudit=()=>({cached:true}),project=()=>({cached:true}),rayAt=()=>({cached:true});${src};return window.dryDeskInspection;`)(q,known,w,counter,m,KEY_BODY,bootReady);
 return {s,q,counter,f};
}
for(const getter of ["writable","leaseHeld","unknownSaved","corrupt","canRepair","busy","snapshot","diagnostic","sourceArchiveVerified","checkpoint","metrics","scene","lastInput","target","targetCell","hit"])test("first public getter live raw guard before notification: "+getter,()=>{
 for(const kind of ["change","clear","denial"]){const q=gettersFixture();if(kind==="change")q.s.setRaw(raw(reverse));else if(kind==="clear")q.s.setRaw(null);else q.s.denyRead=true;
  const a=q.f[getter],value=typeof a==="function"?a("Bench_base",0):a;if(getter==="unknownSaved")assert.equal(value,true);else if(["writable","leaseHeld","corrupt","canRepair","busy"].includes(getter))assert.equal(value,false);else assert.equal(value,null);assert.ok(q.counter.hidden&&q.counter.release>=1);assert.ok(q.q.unknown&&!q.q.leaseHeld&&!q.q.canExport);assert.equal(q.s.writes.length,0)}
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
test("documentary source page verifies exact original bytes before original Blob execution, exact native capture before renderer",()=>{
 assert.ok(app.includes("await Promise.all([verified(base+"));assert.ok(app.includes("solver=await import(url)")&&app.includes("URL.revokeObjectURL(url)")&&!app.includes("export-archive"));assert.ok(app.includes('source.byteLength!==3559'));assert.ok(app.includes("installedHash!==SOURCE.installedDecoded")&&app.includes("requireStartup()"));
 assert.ok(app.indexOf("contextGate=installContextGate")<app.indexOf("renderer=new T.WebGLRenderer"));assert.ok(app.indexOf("guardAttachedRenderer(renderer)")>app.indexOf("renderer=new T.WebGLRenderer"));assert.ok(app.includes("session.exportCurrent()")&&app.includes("forensicBytes(raw)")&&app.includes("e.key!==KEY&&e.key!==null"));assert.ok(app.includes("if(e?.isTrusted!==true||e.target!==input||e.currentTarget!==input)return;")&&app.includes("if(!p||p.epoch!==operatorEpoch")&&app.includes("session.commitImport(prepared,{confirmed:true"));assert.ok(app.includes("consentPending?.done(true)")&&app.includes("if(e.isTrusted)"));
});
// Native File bytes, not a forgiving string transport. Extract the actual
// chosen handler so malformed bytes are refused before even prepare/consent.
function chosenFixture(seed=raw(initial),repair=false){
 const s=storage(seed),q=storeSession(m,s);assert.ok(q.acquire());const token=q.beginImport(repair),log={prepare:0,consent:0,commit:0,report:[]};
 const session={prepareImport(...args){log.prepare++;return q.prepareImport(...args)},commitImport(...args){log.commit++;return q.commitImport(...args)},get writable(){return q.writable},act:q.act};
 const code=extract("async function chosen(","function project("),el={files:[],value:"picked"};
 const chosen=new Function("session","q","token","log","canonicalUTF8","repair","$",`let pendingPick={token,repair,epoch:4},operatorEpoch=4,lastInput={},pointerDown={},mode="refined";const observeRaw=()=>q.verifyCurrent(),liveContext=()=>true,cancelMotion=()=>{},refresh=()=>{},report=x=>log.report.push(x),state=()=>q.envelope.state,askConsent=async()=>{log.consent++;return true};${code};return chosen;`)(session,q,token,log,canonicalUTF8,repair,id=>{assert.equal(id,"file-session");return el});
 return {s,q,log,chosen,el};
}
for(const repair of [false,true])test("actual native File byte handler rejects UTF-8 BOM/malformed bytes before consent, exact valid accepts "+repair,async()=>{
 const data=new TextEncoder().encode(raw(reverse)),seed=repair?"damaged":raw(initial);
 const bom=new Uint8Array(data.length+3);bom.set([239,187,191]);bom.set(data,3);
 const malformed=new Uint8Array(data.length+1);malformed.set(data);malformed[data.length]=0xff;
 // File.text() previously normalizes BOM and replaces malformed UTF-8.
 assert.equal(await new File([bom],"bom.json").text(),raw(reverse));
 assert.ok((await new File([malformed],"bad.json").text()).endsWith("\ufffd"));
 for(const bytes of [bom,malformed]){const f=chosenFixture(seed,repair),el=f.el;el.files=[new File([bytes],"bad.json")];await f.chosen({isTrusted:true,target:el,currentTarget:el});eq([f.log.prepare,f.log.consent,f.log.commit,f.s.writes.length],[0,0,0,0]);assert.equal(f.s.raw,seed);assert.equal(el.value,"");assert.ok(f.log.report[0].startsWith("Import refused:"))}
 const f=chosenFixture(seed,repair),el=f.el;el.files=[new File([data],"valid.json")];await f.chosen({isTrusted:true,target:el,currentTarget:el});eq([f.log.prepare,f.log.consent,f.log.commit,f.s.writes.length],[1,1,1,1]);assert.equal(f.s.raw,raw(reverse));assert.equal(el.value,"");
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
 const x=new Function("session","window","document","log","acquireLease",`let departed=false,bootInvalidated=false,bootComplete=true,releaseLease=()=>{},raf=3,sourceReady=true,withdrawing=false;const renderer={setAnimationLoop(v){if(v===null)log.loop++}},cancelAnimationFrame=()=>log.raf++,withdraw=(text,release)=>{log.withdraw++;if(release){log.release++;releaseLease();releaseLease=()=>{}}},$=()=>({set textContent(s){log.onChange.push(s)}}),refresh=()=>log.refresh++;${src};return {onPageHide,bindLease,departed:()=>departed};`)(q,window,document,log,acquire);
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
 const capture=extract("function retireStartup(","function onStorage("),handler=extract("function onStorage(","captureStorageAreas();\nwindow.addEventListener("),withdraw=extract("function clearOutput(","function observedKnown(");
 const f=new Function("scope","$","log","storeSession","m","KEY",`with(scope){let localArea=null,sessionArea=null,storage=null,bootInvalidated=false,bootRawKnown=false,bootRaw=null,bootComplete=!log.denied,bootFailure="",session=null,departed=false,withdrawing=false,lastInput={},pointerDown={},diagnostic={},operatorEpoch=1;const canvas=$("instrument"),readonlyIds=["phase","mark"],rig={apply:x=>log.applied.push(x)},closeConsent=()=>log.close++,releaseOwned=()=>{log.release++;session?.release()},updateDisabled=()=>log.disabled++;${capture};captureStorageAreas();if(storage&&!bootInvalidated){session=storeSession(m,storage);session.acquire()}${withdraw};${handler};return {onStorage,observeRaw,session,boot:()=>({bootInvalidated,bootComplete,bootFailure}),values:()=>({lastInput,pointerDown,diagnostic,operatorEpoch})};}`)(scope,$,log,storeSession,m,KEY);
 return {s,foreign,log,$,f};
}
for(const kind of ["B-to-A","clear","clear-then-A"])test("actual captured local Storage event withdraws before getter despite later global accessor denial: "+kind,()=>{
 const x=storageEventFixture(),q=x.f.session;assert.ok(q.writable&&q.leaseHeld);eq([x.log.globalReads,x.log.sessionReads],[1,1]);x.log.denied=true;
 // Model a sibling's storage history, not an app write. Deliver the exact
 // queued area identity; no public inspection getter has run yet.
 x.s.setRaw(kind==="B-to-A"?raw(reverse):null);if(kind!=="clear")x.s.setRaw(raw(initial));const reads=x.s.reads,finalRaw=x.s.raw;
 x.f.onStorage({isTrusted:true,key:kind==="B-to-A"?KEY:null,storageArea:x.s,oldValue:kind==="B-to-A"?raw(initial):null,newValue:kind==="B-to-A"?raw(reverse):null});
 assert.equal(q.unknown,true);assert.equal(q.storageBlocked,true);assert.equal(q.storageDenied,false);assert.ok(!q.writable&&!q.leaseHeld&&!q.canExport&&!q.canRepair);eq([x.log.globalReads,x.log.sessionReads,x.s.reads,x.s.writes.length],[1,1,reads,0]);assert.equal(x.s.raw,finalRaw);
 eq(x.f.values(),{lastInput:null,pointerDown:null,diagnostic:null,operatorEpoch:2});eq(x.log.applied,[null]);eq([x.log.release,x.log.close],[1,1]);assert.equal(x.$("instrument").style.visibility,"hidden");assert.equal(x.$("scene-unavailable").hidden,false);assert.equal(x.$("mark").textContent,"Unavailable");for(const k of ["panel-plot","network-plot"]){eq(x.$(k).children,[]);eq(x.$(k).dataset,{})}
 assert.equal(x.f.observeRaw(),false);assert.equal(x.s.reads,reads);assert.equal(x.s.raw,finalRaw);assert.equal(x.s.writes.length,0);
});
test("actual captured area handler leaves synthetic, unrelated, known session and foreign Storage events inert",()=>{
 const x=storageEventFixture(),q=x.f.session;x.log.denied=true;const reads=x.s.reads;
 for(const e of [{isTrusted:false,key:KEY,storageArea:x.s},{isTrusted:true,key:"another-key",storageArea:x.s},{isTrusted:true,key:KEY,storageArea:x.foreign},{isTrusted:true,key:null,storageArea:x.foreign},{isTrusted:true,key:KEY,storageArea:storage()}])x.f.onStorage(e);
 assert.ok(q.writable&&q.leaseHeld);eq([x.log.globalReads,x.log.sessionReads,x.s.reads,x.log.release,x.log.close,x.s.writes.length],[1,1,reads,0,0,0]);assert.equal(x.$("instrument").style.visibility,"visible");assert.equal(x.s.raw,raw(initial));
});
test("actual event classification unavailable or throwing Storage identity is sticky denied, while known session area stays inert",()=>{
 for(const event of [{isTrusted:true,key:KEY,storageArea:null},{isTrusted:true,key:null,get storageArea(){throw Error("controlled event area fault")}}]){const x=storageEventFixture(),q=x.f.session;assert.ok(q.writable);const reads=x.s.reads;x.f.onStorage(event);assert.ok(q.unknown&&q.storageBlocked&&q.storageDenied&&!q.leaseHeld&&!q.canExport&&!q.canRepair);eq([x.log.globalReads,x.s.reads,x.log.release,x.s.writes.length],[1,reads,1,0]);assert.equal(x.$("instrument").style.visibility,"hidden");assert.equal(x.s.raw,raw(initial));}
 const x=storageEventFixture({captureDenied:true});assert.equal(x.f.session,null);assert.ok(x.f.boot().bootInvalidated&&!x.f.boot().bootComplete);assert.equal(x.log.release,1);x.f.onStorage({isTrusted:true,key:null,storageArea:x.foreign});x.f.onStorage({isTrusted:true,key:KEY,storageArea:x.s});assert.equal(x.log.release,1);assert.equal(x.log.globalReads,1);assert.equal(x.s.reads,0);assert.equal(x.s.writes.length,0);
});
test("storage event after native-style callback acquisition but before bind continuation releases offered lock",async()=>{
 const f=pagehideFixture(),pending=f.x.bindLease(),finished=f.deliver();assert.ok(f.q.leaseHeld);f.q.external();assert.equal(f.q.leaseHeld,false);assert.equal(await pending,false);await finished;assert.ok(f.q.storageBlocked&&!f.q.leaseEligible&&!f.q.canExport);assert.equal(f.s.raw,raw(initial));assert.equal(f.s.writes.length,0);
});
test("actual chosen handler rejects peer raw drift after nonblocking consent and before any write",async()=>{for(const repair of [false,true]){const old=repair?"damaged":raw(initial),s=storage(old),q=storeSession(m,s);assert.ok(q.acquire());const token=q.beginImport(repair),log={ask:0,report:[]};let release;const gate=new Promise(r=>release=r);const el={files:[new File([raw(unequal)],"valid.json")],value:"picked"};const fn=new Function("session","token","repair","gate","log","canonicalUTF8","$",`let pendingPick={token,repair,epoch:8},operatorEpoch=8,mode="refined",lastInput=null,pointerDown=null;const observeRaw=()=>session.verifyCurrent(),liveContext=()=>true,askConsent=()=>{log.ask++;return gate},report=x=>log.report.push(x),refresh=()=>{};${extract("async function chosen(","function project(")};return chosen;`)(q,token,repair,gate,log,canonicalUTF8,id=>el);const pending=fn({isTrusted:true,target:el,currentTarget:el});for(let i=0;i<20&&log.ask===0;i++)await new Promise(r=>setImmediate(r));assert.equal(log.ask,1);s.setRaw(raw(reverse));release(true);await pending;assert.equal(s.raw,raw(reverse));assert.equal(s.writes.length,0);assert.ok(q.unknown&&!q.leaseHeld&&!q.canExport);assert.ok(log.report.at(-1).includes("refused"))}});
test("actual attached renderer guard rejects synthetic context or foreign/recursive draws, accepts current read-only once",()=>{const q=gettersFixture(raw(initial),false),scene={},camera={};let calls=0,lost=false,inside=false;const instance={render(sc,ca){calls++;if(!inside){inside=true;assert.equal(instance.render(sc,ca),false)}}};new Function("instance","scene","camera","liveContext","observedKnown",extract("function guardAttachedRenderer(","function setupScene(")+";guardAttachedRenderer(instance);")(instance,scene,camera,()=>!lost,()=>!q.f.unknownSaved);instance.render(scene,camera);assert.equal(calls,1);assert.equal(q.q.writable,false);assert.equal(instance.render({},camera),false);lost=true;assert.equal(instance.render(scene,camera),false);lost=false;q.s.denyRead=true;assert.equal(instance.render(scene,camera),false);assert.equal(calls,1);assert.ok(q.counter.hidden);assert.equal(q.s.writes.length,0)});
test("actual inert chart context loss/restoration handlers keep exact saved inputs and never issue a false process or hold event",()=>{
 for(const peer of [false,true]){const s=storage(raw(done)),q=storeSession(m,s);assert.ok(q.acquire());let nativeLost=false,accepted=null;const log={clear:0,withdraw:[],refresh:0,resize:0,report:[]},renderer={getContext:()=>({isContextLost:()=>nativeLost})},contextGate={accepted:e=>e===accepted};const source=extract("function onLoss(","function download(");
  const f=new Function("session","contextGate","renderer","log",`let contextReady=true,operatorEpoch=1,lastInput={},pointerDown={},diagnostic={};const observeRaw=()=>session.verifyCurrent(),closeConsent=()=>log.clear++,withdraw=(msg,release)=>{log.withdraw.push({msg,release});if(release)session.release()},resize=()=>log.resize++,refresh=()=>log.refresh++,report=s=>log.report.push(s);${source};return {onLoss,onRestore,context:()=>contextReady};`)(q,contextGate,renderer,log);const e={preventDefault(){this.prevented=true}};f.onLoss(e);assert.equal(f.context(),true);assert.equal(s.writes.length,0);nativeLost=true;accepted=e;f.onLoss(e);assert.equal(e.prevented,true);assert.equal(f.context(),false);assert.equal(q.writable,false);assert.equal(q.leaseHeld,true);assert.equal(s.raw,raw(done));assert.equal(s.writes.length,0);eq(q.envelope.state.pos.B,{col:20,row:15});if(peer)s.setRaw(raw(reverse));nativeLost=false;accepted={};f.onRestore(accepted);if(peer){assert.ok(q.unknown&&!q.leaseHeld&&!q.writable);assert.equal(log.refresh,0);assert.equal(s.raw,raw(reverse))}else{assert.ok(q.writable&&q.leaseHeld);assert.equal(log.refresh,1);assert.equal(s.raw,raw(done))}assert.equal(s.writes.length,0)}
});
function earlyBootFixture(waitAt,{seed=raw(initial),accessorDenied=false,readDenied=false,bindDrift=false}={}){
 const s=storage(seed),foreign=storage("foreign"),log={global:0,foreign:0,denied:accessorDenied,verified:0,fontLoad:0,fontReady:0,sourceBlob:0,revoke:0,session:0,setup:0,lease:0,observations:0,reveal:0,withdraw:[],report:[],release:0},window={};s.denyRead=readDenied;
 let unblock,ready;const pause=new Promise(r=>unblock=r),reached=new Promise(r=>ready=r);
 const stop=stage=>{if(waitAt!==stage)return Promise.resolve();ready();return pause};
 const document={fonts:{async load(){log.fontLoad++;await stop("font-load")},get ready(){log.fontReady++;return stop("font-ready")}},documentElement:{dataset:{theme:"light"}}};
 const scope={get localStorage(){log.global++;if(log.denied)throw Error("controlled global accessor denial");return s},get sessionStorage(){log.foreign++;return foreign}};
 const originals={"sciencedesk-sdpm7590.glb":model,"solver.mjs":read("public/equipment/11-06/solver.mjs"),"example-layout.json":fixture,"interactions.json":read("public/equipment/11-06/interactions.json"),"reference-plan.json":read("public/equipment/11-06/reference-plan.json"),"11-06.glb.gz":gz};
 const verified=async (url,expected,admit)=>{admit();log.verified++;const b=originals[url.split("/").at(-1)];await stop("source");admit();assert.equal(sha(b),expected);admit();return b};
 const sourceURL={createObjectURL(b){assert.ok(b instanceof Blob);log.sourceBlob++;return "modeled-exact-original-solver-blob"},revokeObjectURL(u){assert.equal(u,"modeled-exact-original-solver-blob");log.revoke++}};const importPinned=async u=>{assert.equal(u,"modeled-exact-original-solver-blob");await stop("solver-import");return solver};
 const capture=extract("function retireStartup(","captureStorageAreas();\nwindow.addEventListener("),pagehide=extract("function onPageHide(","window.addEventListener(\"pagehide\""),init=extract("async function init(){","\nupdateDisabled();").replace("await import(url)","await importPinned(url)");
 const actual=new Function("scope","window","document","log","verified","digest","URL","SOURCE","KEY","makeStation","storeActual","bindDrift","s","stop","rawB","importPinned","PRESETS", `with(scope){let localArea=null,sessionArea=null,storage=null,bootInvalidated=false,bootRawKnown=false,bootRaw=null,bootComplete=false,bootFailure="",session=null,machine=null,departed=false,raf=0,renderer=null,sourceReady=false,contextReady=false;const base="/equipment/11-06/",storeSession=(...a)=>{log.session++;if(bindDrift)s.setRaw(rawB);return storeActual(...a)},setupScene=()=>log.setup++,bindLease=async()=>{log.lease++;const ok=session.acquire();await stop("lease");return ok},observeRaw=()=>{log.observations++;return session.verifyCurrent()},known=()=>bootComplete&&!!session&&!session.unknown,liveContext=()=>bootComplete,setView=()=>log.reveal++,theme=()=>log.reveal++,refresh=()=>log.reveal++,report=x=>log.report.push(x),withdraw=(...x)=>{log.withdraw.push(x);if(x[1]){log.release++;session?.release()}}; ${capture};${pagehide};${init};captureStorageAreas();return {init,onStorage,onPageHide,inspect:()=>({bootInvalidated,bootComplete,bootRawKnown,bootRaw,departed,session,storage})};}`)(scope,window,document,log,verified,async b=>{await stop("historical-digest");return sha(Buffer.from(b))},sourceURL,SOURCE,KEY,makeStation,storeSession,bindDrift,s,stop,raw(reverse),importPinned,PRESETS);
 return {s,foreign,log,window,document,actual,unblock,reached};
}
for(const waitAt of ["source","font-load","font-ready"])for(const kind of ["B-to-A","clear-to-A"])test("actual pending boot rejects captured transition without further reading/revealing/acquiring: "+waitAt+"/"+kind,async()=>{
 const f=earlyBootFixture(waitAt),pending=f.actual.init();await f.reached;assert.equal(f.actual.inspect().session,null);eq([f.log.global,f.log.foreign,f.s.writes.length],[1,1,0]);assert.ok(f.s.reads>0&&f.actual.inspect().bootRawKnown);assert.equal(f.actual.inspect().bootRaw,raw(initial));const reads=f.s.reads;f.log.denied=true;
 const changed=kind==="B-to-A"?raw(reverse):null;f.s.setRaw(changed);f.s.setRaw(raw(initial));
 f.actual.onStorage({isTrusted:true,key:kind==="B-to-A"?KEY:null,storageArea:f.s,oldValue:raw(initial),newValue:changed});
 assert.equal(f.actual.inspect().bootInvalidated,true);assert.ok(f.log.withdraw.at(-1)[0].includes("during initialization"));f.unblock();await pending;
 eq([f.log.global,f.log.foreign,f.s.reads,f.s.writes.length,f.log.session,f.log.setup,f.log.lease,f.log.observations,f.log.reveal],[1,1,reads,0,0,0,0,0,0]);assert.equal(f.actual.inspect().session,null);assert.equal(f.s.raw,raw(initial));
 if(waitAt==="source")eq([f.log.sourceBlob,f.log.fontLoad,f.log.fontReady],[0,0,0]);else eq([f.log.sourceBlob,f.log.revoke],[1,1]);
});
test("actual early boot leaves known foreign/session/synthetic/unrelated events inert, valid reload reads and owns current exact record once initialized",async()=>{
 const f=earlyBootFixture("font-ready"),pending=f.actual.init();await f.reached;
 for(const e of [{isTrusted:false,key:KEY,storageArea:f.s},{isTrusted:true,key:"other",storageArea:f.s},{isTrusted:true,key:KEY,storageArea:f.foreign},{isTrusted:true,key:null,storageArea:storage()}])f.actual.onStorage(e);
 assert.ok(!f.actual.inspect().bootInvalidated);assert.equal(f.log.withdraw.length,0);f.unblock();await pending;
 const q=f.actual.inspect().session;assert.ok(f.actual.inspect().bootComplete&&q.writable&&q.leaseHeld);eq(q.envelope,initial);eq([f.log.global,f.log.foreign,f.log.session,f.log.setup,f.log.lease,f.log.observations,f.log.reveal,f.s.writes.length],[1,1,1,1,1,1,3,0]);assert.equal(f.s.raw,raw(initial));q.release();
});
test("actual early ambiguous event area fails closed; genuine same-page departure wins over pending boot and synthetic departure stays inert",async()=>{
 for(const kind of ["missing-area","throwing-area","departed"]){const f=earlyBootFixture("font-load"),pending=f.actual.init();await f.reached;const reads=f.s.reads;
  f.actual.onPageHide({isTrusted:false,target:f.document,currentTarget:f.window});assert.equal(f.actual.inspect().departed,false);
  if(kind==="departed")f.actual.onPageHide({isTrusted:true,target:f.document,currentTarget:f.window});
  else f.actual.onStorage({isTrusted:true,key:null,get storageArea(){if(kind==="throwing-area")throw Error("area denied");return null}});
  assert.ok(f.actual.inspect().bootInvalidated||f.actual.inspect().departed);f.unblock();await pending;eq([f.s.reads,f.s.writes.length,f.log.session,f.log.setup,f.log.lease,f.log.reveal],[reads,0,0,0,0,0]);assert.equal(f.s.raw,raw(initial));assert.equal(f.log.withdraw.length,1);
 }
});

test("startup denied native accessor or initial raw read retires before every original verified fetch",async()=>{
 for(const kind of ["accessorDenied","readDenied"]){const f=earlyBootFixture("none",{[kind]:true});await f.actual.init();const x=f.actual.inspect();assert.ok(x.bootInvalidated&&!x.bootComplete&&!x.bootRawKnown&&!x.session);eq([f.log.verified,f.log.fontLoad,f.log.fontReady,f.log.session,f.log.setup,f.log.lease,f.log.reveal,f.s.writes.length],[0,0,0,0,0,0,0,0]);assert.equal(f.s.reads,kind==="readDenied"?1:0);assert.equal(f.s.raw,raw(initial));assert.equal(f.log.withdraw.length,1)}
});
for(const stage of ["source","historical-digest","solver-import","font-load","font-ready"])test("undelivered canonical peer drift during actual startup await is refused before controller/renderer/lease/reveal: "+stage,async()=>{
 const f=earlyBootFixture(stage),pending=f.actual.init();await f.reached;assert.equal(f.actual.inspect().bootRaw,raw(initial));assert.equal(f.actual.inspect().session,null);const reads=f.s.reads;f.s.setRaw(raw(reverse));f.unblock();await pending;const x=f.actual.inspect();assert.ok(x.bootInvalidated&&!x.bootComplete&&!x.session);assert.equal(f.s.reads,reads+1);eq([f.log.session,f.log.setup,f.log.lease,f.log.reveal,f.s.writes.length],[0,0,0,0,0]);assert.equal(f.s.raw,raw(reverse));assert.equal(f.log.withdraw.length,1);assert.ok(f.log.withdraw[0][0].includes("Exact stored raw changed"));
});
test("native read denied during held source is sticky unavailable, no later stage reads or reveal",async()=>{
 const f=earlyBootFixture("source"),pending=f.actual.init();await f.reached;const reads=f.s.reads;f.s.denyRead=true;f.unblock();await pending;assert.ok(f.actual.inspect().bootInvalidated&&!f.actual.inspect().bootComplete);eq([f.s.reads,f.log.session,f.log.setup,f.log.lease,f.log.reveal,f.s.writes.length],[reads+1,0,0,0,0,0]);assert.equal(f.s.raw,raw(initial));assert.ok(f.log.withdraw[0][0].includes("Storage read unavailable"));
});
test("controller actual first storage read is bound to initial exact raw; adjacent peer change cannot be adopted",async()=>{
 const f=earlyBootFixture("none",{bindDrift:true});await f.actual.init();const x=f.actual.inspect();assert.ok(x.bootInvalidated&&!x.bootComplete&&x.session.unknown&&!x.session.writable&&!x.session.leaseHeld);eq([f.log.session,f.log.setup,f.log.lease,f.log.reveal,f.s.writes.length],[1,0,0,0,0]);assert.equal(f.s.raw,raw(reverse));assert.equal(x.bootRaw,raw(initial));assert.throws(()=>x.session.exportCurrent());
});
for(const kind of ["silent-change","roundtrip","clear"])test("boot raw authority survives deferred lease only if exact current and no captured transition: "+kind,async()=>{
 const f=earlyBootFixture("lease"),pending=f.actual.init();await f.reached;const x=f.actual.inspect();assert.ok(x.session.leaseHeld&&x.session.writable&&!x.bootComplete);assert.equal(f.log.reveal,0);const pre=f.s.reads;
 if(kind==="silent-change")f.s.setRaw(raw(reverse));else{const rawNew=kind==="clear"?null:raw(reverse);f.s.setRaw(rawNew);f.s.setRaw(raw(initial));f.actual.onStorage({isTrusted:true,key:kind==="clear"?null:KEY,storageArea:f.s,oldValue:raw(initial),newValue:rawNew})}
 f.unblock();await pending;const aft=f.actual.inspect();assert.ok(aft.bootInvalidated&&!aft.bootComplete&&aft.session.unknown&&!aft.session.writable&&!aft.session.leaseHeld);assert.equal(f.log.reveal,0);assert.equal(f.log.release,1);assert.equal(f.s.reads,pre+(kind==="silent-change"?1:0));assert.equal(f.s.raw,kind==="silent-change"?raw(reverse):raw(initial));assert.equal(f.s.writes.length,0)
});
test("healthy absent initial raw stays null/no write; readable malformed raw remains exact separate repair-only",async()=>{
 for(const seed of [null,"A\0\ud800B\udc00\r\n"]){const f=earlyBootFixture("none",{seed});await f.actual.init();const x=f.actual.inspect(),q=x.session;assert.ok(x.bootComplete&&x.bootRawKnown);assert.equal(x.bootRaw,seed);assert.equal(f.s.raw,seed);assert.equal(f.s.writes.length,0);if(seed===null){assert.ok(q.writable&&q.leaseHeld&&!q.unknown);assert.equal(q.exportCurrent(),raw(initial));assert.equal(f.log.reveal,3)}else{assert.ok(q.unknown&&q.leaseHeld&&!q.writable&&q.canRepair&&q.readableCorrupt);assert.equal(q.exportCurrent(),seed);eq([...forensicBytes(seed)],[65,0,0,0,0,216,66,0,0,220,13,0,10,0]);assert.equal(f.log.reveal,0)}q.release()}
});
test("each native response, body and digest boundary in exact verified helper retires before subsequent task",async()=>{
 const text=read("public/equipment-prototypes/11-06/current/session.mjs").toString(),a=text.indexOf("export async function verified("),b=text.indexOf("// localStorage",a),code=text.slice(a,b).replace("export async","async");const bytes=new Uint8Array([1,2,3,4]),expected=sha(bytes);
 for(const cut of [0,1,2,3,4]){const log={admit:0,fetch:0,body:0,digest:0},r=new Response(bytes),native=r.arrayBuffer;let open=cut!==0;
 Object.defineProperty(r,"arrayBuffer",{value:async function(){assert.equal(this,r);log.body++;const b=await native.call(this);if(cut===2)open=false;return b}});
 const get=new Function("fetch","digest",code+";return verified")(async(u,opt)=>{log.fetch++;eq(opt,{cache:"no-store"});if(cut===1)open=false;return r},async b=>{log.digest++;const d=sha(Buffer.from(b));if(cut===3)open=false;return d});const admit=()=>{log.admit++;if(!open)throw Error("retired")};
 if(cut<4)await assert.rejects(()=>get("/pinned",expected,admit),/retired/);else eq([...new Uint8Array(await get("/pinned",expected,admit))],[1,2,3,4]);
 eq([log.admit,log.fetch,log.body,log.digest],[[1,0,0,0],[2,1,0,0],[3,1,1,0],[4,1,1,1],[4,1,1,1]][cut]);assert.equal(r.bodyUsed,cut>=2)
 }
});
function pointerFixture(){
 const s=storage(raw(initial)),q=storeSession(m,s);assert.ok(q.acquire());const log={listeners:new Map(),hits:[],rays:[],owners:[],checks:0,live:true,over:false,epoch:3,mode:"refined",view:"whole",consent:false,xr:false,rect:{left:10,top:20,right:210,bottom:140,width:200,height:120}},canvas={width:200,height:120,get clientWidth(){return log.rect.width},get clientHeight(){return log.rect.height},getBoundingClientRect:()=>({...log.rect}),addEventListener:(n,f)=>log.listeners.set(n,f)},camera=new T.OrthographicCamera(-1,1,.6,-.6,.00004,25),document={elementFromPoint:(x,y)=>{log.owners.push([x,y]);return log.over?{}:canvas}};
 const src=extract("function pointerRect(","function rayAt("),f=new Function("canvas","document","log","session","camera",`let pointerDown=null;const observedKnown=()=>{log.checks++;return session.verifyCurrent()&&!session.unknown},liveContext=()=>log.live;const rayAt=(x,y)=>{log.rays.push([x,y]);return{x,y,action:null,sourceNode:"breadboard",nodeIndex:5,primitive:0,origin:"original-documentary-source",...log.hit}},doHit=(h,origin)=>log.hits.push({h,origin});let operatorEpoch=log.epoch,mode=log.mode,view=log.view,consentPending=log.consent,xrSession=log.xr;${src};installPointerControls();return {press:()=>pointerDown,change:()=>{operatorEpoch=log.epoch;mode=log.mode;view=log.view;consentPending=log.consent;xrSession=log.xr}};`)(canvas,document,log,q,camera);
 function e(n,extra={}){const base={isTrusted:true,isPrimary:true,button:n==="pointermove"?-1:0,buttons:n==="pointerup"?0:1,pointerType:"mouse",pointerId:19,clientX:50,clientY:60,target:canvas,currentTarget:canvas};log.listeners.get(n)({...base,...extra})}
 return {s,q,log,f,e,canvas};
}
for(const type of ["mouse","touch","pen"])test("genuine primary "+type+" same actual canvas-owned native pointer pair yields one passive ray and no durable mutation",()=>{
 const x=pointerFixture();x.e("pointerdown",{pointerType:type});assert.ok(x.f.press());x.e("pointerup",{pointerType:type,clientX:52,clientY:61});assert.equal(x.f.press(),null);eq(x.log.rays,[[50,60],[52,61]]);assert.equal(x.log.hits.length,1);eq(x.log.owners,[[50,60],[52,61]]);assert.equal(x.log.checks,2);assert.equal(x.s.raw,raw(initial));assert.equal(x.s.writes.length,0)
});
test("actual source pointer pairing refuses wrong primary/button/mixed buttons/ownership/type/id/bounds and stale context",()=>{
 const variants=[
  ["down-not-primary",x=>x.e("pointerdown",{isPrimary:false}),x=>x.e("pointerup")],
  ["up-not-primary",x=>x.e("pointerdown"),x=>x.e("pointerup",{isPrimary:false})],
  ["down-mixed-buttons",x=>x.e("pointerdown",{buttons:3}),x=>x.e("pointerup")],
  ["up-mixed-buttons",x=>x.e("pointerdown"),x=>x.e("pointerup",{buttons:1})],
  ["right-release",x=>x.e("pointerdown"),x=>x.e("pointerup",{button:2})],
  ["wrong-target",x=>x.e("pointerdown",{target:{}}),x=>x.e("pointerup")],
  ["wrong-currentTarget",x=>x.e("pointerdown"),x=>x.e("pointerup",{currentTarget:{}})],
  ["down-covered",x=>{x.log.over=true;x.e("pointerdown");x.log.over=false},x=>x.e("pointerup")],
  ["up-covered",x=>x.e("pointerdown"),x=>{x.log.over=true;x.e("pointerup")}],
  ["outside-half-open",x=>x.e("pointerdown",{clientX:210}),x=>x.e("pointerup")],
  ["non-finite",x=>x.e("pointerdown",{clientX:Infinity}),x=>x.e("pointerup")],
  ["id-type",x=>x.e("pointerdown",{pointerId:1.5}),x=>x.e("pointerup")],
  ["type-unsupported",x=>x.e("pointerdown",{pointerType:"other"}),x=>x.e("pointerup")],
  ["different-id",x=>x.e("pointerdown"),x=>x.e("pointerup",{pointerId:20})],
  ["different-type",x=>x.e("pointerdown"),x=>x.e("pointerup",{pointerType:"pen"})],
  ["rect-drift",x=>x.e("pointerdown"),x=>{x.log.rect.left=11;x.log.rect.right=211;x.e("pointerup")}],
  ["mode-drift",x=>x.e("pointerdown"),x=>{x.log.mode="prior";x.f.change();x.e("pointerup")}],
  ["view-drift",x=>x.e("pointerdown"),x=>{x.log.view="rear";x.f.change();x.e("pointerup")}],
  ["epoch-drift",x=>x.e("pointerdown"),x=>{x.log.epoch++;x.f.change();x.e("pointerup")}],
  ["consent",x=>x.e("pointerdown"),x=>{x.log.consent=true;x.f.change();x.e("pointerup")}],
  ["GL",x=>x.e("pointerdown"),x=>{x.log.live=false;x.e("pointerup")}],
  ["peer-raw",x=>x.e("pointerdown"),x=>{x.s.setRaw(raw(reverse));x.e("pointerup")}],
  ["drag-out-back",x=>{x.e("pointerdown");x.e("pointermove",{clientX:55});x.e("pointermove",{clientX:50})},x=>x.e("pointerup")],
  ["release-drag",x=>x.e("pointerdown"),x=>x.e("pointerup",{clientX:55})],
  ["cancel",x=>{x.e("pointerdown");x.e("pointercancel")},x=>x.e("pointerup")],
  ["lost-capture",x=>{x.e("pointerdown");x.e("lostpointercapture")},x=>x.e("pointerup")],
  ["leave",x=>{x.e("pointerdown");x.e("pointerleave")},x=>x.e("pointerup")],
  ["synthetic-down",x=>x.e("pointerdown",{isTrusted:false}),x=>x.e("pointerup")]];
 for(const [name,down,up] of variants){const x=pointerFixture();down(x);up(x);assert.equal(x.log.hits.length,0,name);assert.ok(x.log.rays.length<=1,name);assert.equal(x.s.writes.length,0,name);if(["different-id","different-type"].includes(name))assert.ok(x.f.press(),name);else assert.equal(x.f.press(),null,name);assert.equal(x.s.raw,name==="peer-raw"?raw(reverse):raw(initial),name)}
});
test("synthetic move/up/lost capture cannot forge or replace a genuine native pair",()=>{
 const x=pointerFixture();x.e("pointerdown");x.e("pointermove",{isTrusted:false,clientX:100});x.e("pointerup",{isTrusted:false,button:2});x.e("lostpointercapture",{isTrusted:false});assert.equal(x.log.hits.length,0);assert.ok(x.f.press());x.e("pointerup");assert.equal(x.log.hits.length,1);assert.equal(x.s.writes.length,0)
});
test("public getters and final attached renderer cannot reveal internally owned pre-completion session; boot wrapper cannot write",async()=>{
 const x=gettersFixture(raw(initial),true,false);assert.ok(x.q.leaseHeld&&x.q.writable);const reads=x.s.reads;
 for(const k of ["writable","leaseHeld","corrupt","canRepair","busy"])assert.equal(x.f[k],false);
 assert.equal(x.f.unknownSaved,true);for(const k of ["snapshot","diagnostic","sourceArchiveVerified","checkpoint","metrics","scene","lastInput","target","targetCell","hit"])assert.equal(x.f[k]("Bench_base",0),null);assert.equal(x.s.reads,reads);assert.equal(x.s.writes.length,0);
 let draws=0;const scene={},camera={},instance={render(){draws++}};new Function("instance","scene","camera","liveContext","observedKnown",extract("function guardAttachedRenderer(","function setupScene(")+";guardAttachedRenderer(instance);")(instance,scene,camera,()=>false,()=>!x.f.unknownSaved);assert.equal(instance.render(scene,camera),false);assert.equal(draws,0);x.q.release();
 const f=earlyBootFixture("lease"),pending=f.actual.init();await f.reached;const b=f.actual.inspect();assert.ok(!b.bootComplete&&b.session.leaseHeld);assert.throws(()=>b.storage.setItem(KEY,raw(reverse)),/no write authority/);assert.equal(f.s.raw,raw(initial));assert.equal(f.s.writes.length,0);f.unblock();await pending;assert.ok(f.actual.inspect().bootComplete);f.actual.inspect().session.release()
});
test("startup capture failure status not overwritten by loading or late native acquisition notification",()=>{
 const bottom=app.slice(app.lastIndexOf("updateDisabled();if(!bootInvalidated"));const log={status:["Storage unavailable"],init:0,disabled:0};
 new Function("log","bootInvalidated","departed","updateDisabled","withdraw","init",bottom)(log,true,false,()=>log.disabled++,x=>log.status.push(x),()=>log.init++);
 eq(log,{status:["Storage unavailable"],init:0,disabled:1});
 const healthy={status:[],init:0,disabled:0};new Function("bootInvalidated","departed","updateDisabled","withdraw","init",bottom)(false,false,()=>healthy.disabled++,x=>healthy.status.push(x),()=>healthy.init++);eq(healthy,{status:["Loading verified source…"],init:1,disabled:1});
 assert.ok(extract("async function bindLease(","async function init(").includes("if(departed||bootInvalidated)return;if(msg)"));
});

// Model native event routing and active pointer identity while invoking the
// exact pinned, real OrbitControls implementation and extracted source gate.
// This is a Node listener/camera reproduction, not a native browser claim.

import {OrbitControls} from "../public/vendor/three/OrbitControls.js";
function orbitPointerGateFixture(gate,instanceGate=gate){
 const listeners=()=>{const m=new Map();return {addEventListener(n,f,o){const a=m.get(n)||[];a.push({f,c:o===true||o?.capture===true});m.set(n,a)},removeEventListener(n,f){m.set(n,(m.get(n)||[]).filter(x=>x.f!==f))},list(n){return [...(m.get(n)||[])]}}};
 const doc=listeners(),events=[],active=new Set(),held=new Set(),captureCalls=[],releases=[];
 const canvas={...listeners(),ownerDocument:doc,getRootNode:()=>doc,style:{},clientWidth:600,clientHeight:450,setPointerCapture(id){captureCalls.push(id);if(!active.has(id))throw new DOMException("No active pointer with the given id is found.","NotFoundError");held.add(id)},releasePointerCapture(id){releases.push(id);if(!active.has(id))throw new DOMException("No active pointer with the given id is found.","NotFoundError");held.delete(id)}};
 for(const n of ["pointerdown","pointermove","pointerup","pointercancel"])canvas.addEventListener(n,e=>events.push({type:n,id:e.pointerId,trusted:e.isTrusted}),{capture:true});
 if(gate)guardOrbitCanvas(canvas);
 const camera=new T.OrthographicCamera(-.45,.45,.3375,-.3375,.00004,25);camera.position.set(.24,.19,.32);const controls=new OrbitControls(camera,canvas);if(instanceGate)bindOrbitPointerOwnership(controls,canvas,doc);controls.enableDamping=false;controls.target.set(0,.052,0);controls.update();
 const snapshot=()=>({position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),target:controls.target.toArray(),zoom:camera.zoom,state:controls.state,pointers:[...controls._pointers]});
 function emit(type,over={}){
  const e={type,isTrusted:true,isPrimary:true,pointerId:1,pointerType:"mouse",button:0,buttons:type==="pointerup"||type==="pointercancel"?0:1,clientX:50,clientY:60,pageX:50,pageY:60,ctrlKey:false,metaKey:false,shiftKey:false,target:canvas,currentTarget:canvas,stopped:false,stopImmediatePropagation(){this.stopped=true},preventDefault(){},...over};
  if(e.isTrusted&&type==="pointerdown")active.add(e.pointerId);
  for(const f of canvas.list(type).filter(x=>x.c)){f.f(e);if(e.stopped)return e}
  for(const f of canvas.list(type).filter(x=>!x.c)){f.f(e);if(e.stopped)return e}
  e.currentTarget=doc;for(const f of doc.list(type)){f.f(e);if(e.stopped)return e}
  if(e.isTrusted&&(type==="pointerup"||type==="pointercancel"))active.delete(e.pointerId);
  return e;
 }
 function emitDocument(type,over={}){
  const e={type,isTrusted:false,isPrimary:true,pointerId:1,pointerType:"mouse",button:0,buttons:type==="pointerup"?0:1,clientX:200,clientY:220,pageX:200,pageY:220,ctrlKey:false,metaKey:false,shiftKey:false,target:doc,currentTarget:doc,stopped:false,stopImmediatePropagation(){this.stopped=true},preventDefault(){},...over};
  for(const f of doc.list(type)){f.f(e);if(e.stopped)break}
  return e;
 }
 return {emit,emitDocument,snapshot,events,active,held,captureCalls,releases,controls,camera,canvas,doc};
}
test("actual pinned OrbitControls synthetic id123 reaches native capture without station guard; source guard precedes constructor and prevents vendor exception/camera mutation",()=>{
 const old=orbitPointerGateFixture(false),oldStart=old.snapshot();assert.throws(()=>old.emit("pointerdown",{isTrusted:false,pointerId:123}),{name:"NotFoundError"});eq(old.captureCalls,[123]);eq(old.snapshot(),oldStart);
 assert.ok(app.indexOf("guardOrbitCanvas(canvas);controls=new OrbitControls(camera,canvas)")>0);
 const x=orbitPointerGateFixture(true),start=x.snapshot();for(const type of ["pointerdown","pointermove","pointerup","pointercancel"]){const e=x.emit(type,{isTrusted:false,pointerId:123,clientX:200,clientY:220,pageX:200,pageY:220});assert.equal(e.stopped,true)}
 eq(x.events.map(e=>[e.type,e.id,e.trusted]),[["pointerdown",123,false],["pointermove",123,false],["pointerup",123,false],["pointercancel",123,false]]);eq(x.captureCalls,[]);eq(x.releases,[]);eq(x.snapshot(),start);
});
for(const pointerType of ["mouse","touch","pen"])test("actual pinned OrbitControls preserves trusted "+pointerType+" capture, camera motion and release; synthetic canvas events cannot disrupt it",()=>{
 const x=orbitPointerGateFixture(true),start=x.snapshot();assert.equal(x.emit("pointerdown",{pointerType}).stopped,false);assert.ok(x.held.has(1));eq(x.captureCalls,[1]);assert.equal(x.snapshot().pointers.length,1);
 const held=x.snapshot();for(const type of ["pointerdown","pointermove","pointerup","pointercancel"]){assert.equal(x.emit(type,{isTrusted:false,pointerType,pointerId:1,clientX:200,clientY:220,pageX:200,pageY:220}).stopped,true)}
 eq(x.snapshot(),held);assert.ok(x.held.has(1));eq(x.captureCalls,[1]);eq(x.releases,[]);
 assert.equal(x.emit("pointermove",{pointerType,button:-1,clientX:62,clientY:65,pageX:62,pageY:65}).stopped,false);assert.notDeepEqual(x.snapshot().position,start.position);
 assert.equal(x.emit("pointerup",{pointerType}).stopped,false);assert.equal(x.held.size,0);assert.equal(x.active.size,0);eq(x.releases,[1]);eq(x.snapshot().pointers,[]);
});

test("exact pinned ownerDocument synthetic active-id move/up bypassed canvas-only gate; station-instance gate blocks both while genuine native motion/release continues",()=>{
 const prior=orbitPointerGateFixture(true,false);prior.emit("pointerdown");const before=prior.snapshot();prior.emitDocument("pointermove");assert.notDeepEqual(prior.snapshot().position,before.position);prior.emitDocument("pointerup");assert.equal(prior.held.size,0);eq(prior.releases,[1]);
 assert.ok(app.includes("controls=new OrbitControls(camera,canvas);bindOrbitPointerOwnership(controls,canvas,document);"));
 const x=orbitPointerGateFixture(true,true);x.emit("pointerdown");const held=x.snapshot();for(const type of ["pointermove","pointerup"])x.emitDocument(type);eq(x.snapshot(),held);assert.ok(x.held.has(1));eq(x.captureCalls,[1]);eq(x.releases,[]);
 x.emit("pointermove",{button:-1,clientX:62,clientY:65,pageX:62,pageY:65});assert.notDeepEqual(x.snapshot().position,held.position);x.emit("pointerup");assert.equal(x.held.size,0);eq(x.releases,[1]);eq(x.snapshot().pointers,[]);
});

test("all exact original source and historical model bytes, identical mirrored solver and archived default pinned",()=>{
 for(const [b,h] of [[model,SOURCE.model],[gz,SOURCE.installed],[prior,SOURCE.installedDecoded],[read("public/equipment/11-06/solver.mjs"),SOURCE.solver],[fixture,SOURCE.archive],[read("public/equipment/11-06/interactions.json"),SOURCE.interactions],[read("public/equipment/11-06/reference-plan.json"),SOURCE.plan]])assert.equal(sha(b),h);
 eq(read("src/lib/equipment/11-06/solver.mjs"),read("public/equipment/11-06/solver.mjs"));
 eq(m.diagnostic(initial.state).report,JSON.parse(fixture));assert.equal(m.diagnostic(initial.state).authoritative,false);eq(m.diagnostic(initial.state).flags,FLAGS);
});
test("five finite original dry cases and exact no-float canonical identity; original math only",()=>{
 const cases=[[initial.state,100,25,0,"clear"],[reverse.state,0,null,105000,"collision"],[add(initial,["place","15,14"]).state,75,0,0,"touching"],[idleDone.state,null,null,0,"overhang"]];
 for(const [s,d,g,mm,status] of cases){const a=m.diagnostic(s),b=solver.compare(s.pos,s.layoutRevision);eq(a.report,b);if(d!==null)assert.equal(b.centerDistanceMm,d);if(g!==null||status==="collision")assert.equal(b.edgeGapMm,g);assert.equal(b.overlapMm3,mm);assert.equal(b.status,status);assert.equal(a.authoritative,false)}
 eq(m.diagnostic(idleDone.state).report.overhangB,{left:0,right:22.5,rear:0,front:12.5});
 assert.throws(()=>m.append(initial,"place","36,0"));assert.throws(()=>m.snapPoint(451,0));assert.equal(m.snapPoint(-450,-375),"0,0");assert.equal(m.snapPoint(450,375),"35,29");
 for(let row=0;row<30;row++)for(let col=0;col<36;col++){const c=center({col,row});eq(c,solver.center({col,row}));assert.equal(m.snapPoint(c.x,c.z),col+","+row)}
 for(const e of [initial,done,unequal,reverse,idleDone]){eq(m.parse(raw(e)),e);assert.ok(Object.isFrozen(e.state.pos));assert.ok(!/centerDistanceMm|edgeGapMm|overlapMm3|result|Math\.hypot/.test(raw(e)));assert.ok(terminal(e.state))}
});
test("canonical exact integer tokens and source/replay identity reject malformation before mutation",()=>{
 const q=storeSession(m,storage(raw(initial)));assert.ok(q.acquire());const invalid=[["place","01,0"],["place","-0,0"],["place","0,30"],["place",["0,0"]],["preset",["clear"]],["select",1],["reset",false],["position",{col:0,row:0}]];
 for(const x of invalid){assert.throws(()=>q.act(...x));eq(q.envelope,initial)}
 for(const x of [raw(initial)+" ",raw(initial).replace('"schema":','"schema":"foreign","schema":'),raw(done).replace('"layoutRevision":2','"layoutRevision":3'),raw(done).replace('"col":20','"col":-0'),raw(done).replace('"col":20','"col":20.0')])assert.throws(()=>m.parse(x));
 assert.equal(q.exportCurrent(),raw(initial));q.release()
});
test("selection alone retains math revision, no-op forbidden, full terminal cap remains replaceable",()=>{
 let x=initial;for(let i=0;i<JOURNAL_MAX;i++)x=m.append(x,"select",i%2===0?"A":"B");assert.equal(x.state.layoutRevision,1);assert.equal(x.state.revision,JOURNAL_MAX);assert.ok(terminal(x.state));eq(m.parse(raw(x)),x);assert.throws(()=>m.append(x,"place","0,0"));assert.throws(()=>m.append(initial,"select","B"));assert.throws(()=>m.append(initial,"reset"));
 const s=storage(raw(x)),q=storeSession(m,s);assert.ok(q.acquire());assert.equal(q.exportCurrent(),raw(x));const p=q.prepareImport(q.beginImport(),raw(initial),{contextReady:()=>true});q.commitImport(p,{confirmed:true,contextReady:()=>true});assert.equal(s.raw,raw(initial));assert.equal(s.writes.length,1);
});
function entries(q){return q.nodes.flatMap(n=>n.children.filter(x=>x.isMesh))}
function projectedBounds(q,c){let lo=[Infinity,Infinity],hi=[-Infinity,-Infinity],count=0,clipped=0;const v=new T.Vector3();for(const o of entries(q)){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c);lo=[Math.min(lo[0],v.x),Math.min(lo[1],v.y)];hi=[Math.max(hi[0],v.x),Math.max(hi[1],v.y)];count++;if(Math.abs(v.x)>1||Math.abs(v.y)>1)clipped++}}return{lo,hi,count,clipped}}
test("exact original geometrical topology and historical raw matrices rigid translation only",()=>{
 const r=rig();r.apply(initial.state);const q=r.metrics(),a=decodeGLB(model).j,b=decodeGLB(prior).j;
 eq(Object.keys(PART_LABELS).sort(),a.nodes.map(n=>n.name).sort());assert.equal(r.source.nodes.length,8);assert.equal(entries(r.source).length,25);assert.equal(r.prior.nodes.length,29);assert.equal(entries(r.prior).length,29);
 assert.equal(entries(r.source).reduce((n,o)=>n+o.geometry.attributes.position.count,0),19807);assert.equal(entries(r.prior).reduce((n,o)=>n+o.geometry.attributes.position.count,0),133431);
 for(const o of [...entries(r.source),...entries(r.prior)])assert.ok(o.geometry.attributes.normal);
 for(const o of entries(r.prior)){const n=b.nodes[o.userData.nodeIndex],p=b.meshes[n.mesh].primitives[o.userData.primitive],mat=b.materials[p.material];assert.equal(o.material.isMeshBasicMaterial===true,Object.hasOwn(mat.extensions??{},"KHR_materials_unlit"));if(!o.material.isMeshBasicMaterial)assert.ok(o.material.isMeshStandardMaterial)}eq(r.prior.root.position.toArray(),HISTORY_TRANSLATION);eq(r.prior.root.scale.toArray(),[1,1,1]);eq(r.prior.root.quaternion.toArray(),[0,0,0,1]);
 b.nodes.forEach((n,i)=>{if(n.matrix)assert.ok(n.matrix.every((v,j)=>Object.is(v,r.prior.nodes[i].matrix.elements[j])))});
 eq(q.sourceBox.min,[-.5557500123977661,0,-.4807499945163727]);eq(q.sourceBox.max,[.5557500123977661,.8170000001490116,.4869999885559082]);eq(q.historyBox.min,q.sourceBox.min);eq(q.historyBox.max,[.5557500123977661,.8170199937820435,.48749999970235025]);
 assert.ok(q.sourceAtRest&&q.historyTransformStable&&q.sourceStationaryExceptAuthoredGroups&&q.sourceBodyVisible&&!q.historyBodyVisible);assert.equal(q.modeledHoleCount,1080);
});
test("true CPU nearest original recess centers, 1062 floor actions and exactly 18 original prop occluders",()=>{
 const r=rig();r.apply(initial.state);let floor=0,occluded=0;for(let row=0;row<30;row++)for(let col=0;col<36;col++){const p=center({col,row}),h=r.firstHit(new T.Raycaster(new T.Vector3(p.x/1000,1.5,p.z/1000),new T.Vector3(0,-1,0)));assert.ok(h&&h.source&&h.origin==="original-documentary-source");if(h.sourceNode==="breadboard"){floor++;assert.equal(h.action,"place");assert.equal(h.value,col+","+row);assert.equal(h.primitive,0);near(h.point[1],.778599999954924,1e-10)}else{occluded++;assert.match(h.sourceNode,/^mount_[AB]$/);assert.equal(h.action,"select");assert.equal(h.value,h.sourceNode.at(-1));assert.ok(h.point[1]>.782)}}eq([floor,occluded],[1062,18]);
 r.setMode("source");let h=r.firstHit(new T.Raycaster(new T.Vector3(.4375,1.5,.3625),new T.Vector3(0,-1,0)));assert.ok(h.source&&h.passive&&h.action===null);
 r.setMode("prior");h=r.firstHit(new T.Raycaster(new T.Vector3(.4375,1.5,.3625),new T.Vector3(0,-1,0)));assert.ok(h&&!h.source&&h.passive&&h.action===null);
 r.apply(null);assert.equal(r.firstHit(new T.Raycaster(new T.Vector3(0,1.5,0),new T.Vector3(0,-1,0))),null);
});
test("same exact original prop groups, only virtual translations, exact restored stationary comparisons and passive surfaces",()=>{
 const r=rig();r.apply(initial.state);const q=r.metrics();r.apply(unequal.state);const a=r.metrics();eq(a.mountALocal,[center(unequal.state.pos.A).x/1000,.782,center(unequal.state.pos.A).z/1000]);eq(a.mountBLocal,q.mountBLocal);eq([a.sourceBodyUUID,a.historyBodyUUID,a.mountAUUID,a.mountBUUID],[q.sourceBodyUUID,q.historyBodyUUID,q.mountAUUID,q.mountBUUID]);assert.ok(a.historyTransformStable&&a.sourceStationaryExceptAuthoredGroups&&!a.sourceAtRest);
 r.setMode("source");assert.ok(r.metrics().sourceAtRest);eq(r.metrics().mountALocal,q.mountALocal);r.setMode("prior");assert.ok(r.metrics().sourceAtRest&&r.metrics().historyBodyVisible&&!r.metrics().sourceBodyVisible);r.setMode("refined");eq(r.metrics().mountALocal,a.mountALocal);
 const h=r.firstHit(new T.Raycaster(new T.Vector3(.35,.75,1),new T.Vector3(0,0,-1)));assert.ok(h&&h.passive&&h.action===null);
 r.apply(null);assert.equal(r.metrics(),null);assert.equal(r.target("mount_A"),null);assert.equal(r.targetCell(0,0),null);assert.ok(!r.root.visible);
});
test("common fixed authored full-desk cameras contain all actual source and historical vertices without adaptive fit",()=>{
 const r=rig();r.apply(initial.state);for(const v of ["whole","front","rear","side","top"]){const c=cam(v),a=projectedBounds(r.source,c),b=projectedBounds(r.prior,c);eq([a.count,b.count],[19807,133431]);assert.equal(a.clipped,0,v+" direct "+raw(a));assert.equal(b.clipped,0,v+" historical "+raw(b))}
});
test("actual source projections identify named original props, far recess, passive faceplate and caster macro without through-hit",()=>{
 const r=rig();r.apply(initial.state);for(const [v,name,p] of [["anchors","mount_A",r.target("mount_A")],["anchors","mount_B",r.target("mount_B")],["recess","breadboard",r.targetCell(33,27)],["panel","inactive_panel",r.target("inactive_panel")],["casters","casters",new T.Vector3(.4990769520578709,.0360554763642148,.44276388208986256)]]){const c=cam(v),q=p.clone().project(c);assert.ok(Math.abs(q.x)<1&&Math.abs(q.y)<1,v+" actual projected "+q.toArray());const a=new T.Raycaster();a.setFromCamera(new T.Vector2(q.x,q.y),c);const h=r.firstHit(a);assert.equal(h?.sourceNode,name,v+" "+raw(h));assert.ok(h.source);if(["inactive_panel","casters"].includes(name))assert.ok(h.passive&&h.action===null);else assert.equal(h.action,SOURCE_ACTIONS[name])}
});
test("native-shaped own press survives competing ID/modality, but never same primitive with changed snapped cell or passive identity",()=>{
 const f=pointerFixture();f.log.hit={source:true,passive:false,action:"place",value:"0,0"};f.e("pointerdown");const p=f.f.press();f.e("pointerdown",{pointerId:20,pointerType:"touch"});f.e("pointermove",{pointerId:20,pointerType:"touch",clientX:100});f.e("pointerup",{pointerId:20,pointerType:"touch"});assert.equal(f.f.press(),p);
 f.e("pointerup",{clientX:51});assert.equal(f.log.hits.length,1);assert.equal(f.s.writes.length,0);
 for(const v of [{value:"1,0"},{action:null,passive:true,value:null},{sourceNode:"mount_A"},{primitive:1},{instance:0}]){const g=pointerFixture();g.log.hit={source:true,passive:false,action:"place",value:"0,0"};g.e("pointerdown");g.log.hit={...g.log.hit,...v};g.e("pointerup",{clientX:51});assert.equal(g.log.hits.length,0);assert.equal(g.s.writes.length,0)}
});
test("observed viewport ABA and exact accepted fixed view reset retire source press; unchanged frame and tiny native camera movement do not",()=>{
 const src=extract("function pointerRect(","function rayAt(")+extract("function resize(","function setMode(");
 const f=new Function("T","VIEWS","src",`let pointerDown=null,operatorEpoch=1,mode="refined",view="top",consentPending=null,xrSession=null;let rect={left:0,top:0,right:800,bottom:600,width:800,height:600};const log={hits:0,draws:0};const canvas={width:800,height:600,get clientWidth(){return rect.width},get clientHeight(){return rect.height},getBoundingClientRect:()=>({...rect})},camera=new T.OrthographicCamera(-.75,.75,.5625,-.5625,.00004,25);camera.userData.width=1.5;const document={elementFromPoint:()=>canvas},session={exportCurrent:()=>"exact raw"},renderer={getPixelRatio:()=>1,setSize(w,h){canvas.width=w;canvas.height=h}},controls={target:new T.Vector3(),update(){}},rayAt=()=>({sourceNode:"breadboard",nodeIndex:5,primitive:0,origin:"original-documentary-source",source:true,passive:false,action:"place",value:"0,0"}),doHit=()=>log.hits++,observedKnown=()=>true,liveContext=()=>true,requestDraw=()=>log.draws++,syncSourceLabels=()=>{},updateDisabled=()=>{};${src};const emit=n=>{const e={isTrusted:true,isPrimary:true,button:0,buttons:n==="down"?1:0,pointerType:"mouse",pointerId:1,clientX:400,clientY:300,target:canvas,currentTarget:canvas};(n==="down"?armPointer:releasePointer)(e)};return {log,camera,emit,setView,resize,rect(w){rect.width=w;rect.right=w},pending:()=>pointerDown};`)(T,VIEWS,src);
 f.emit("down");assert.ok(f.pending());f.resize();assert.ok(f.pending());f.camera.rotation.y+=.001;f.emit("up");assert.equal(f.log.hits,1);
 f.emit("down");f.setView("top");assert.equal(f.pending(),null);f.emit("up");assert.equal(f.log.hits,1);
 f.emit("down");f.setView("whole");f.setView("top");assert.equal(f.pending(),null);f.emit("up");assert.equal(f.log.hits,1);
 f.emit("down");f.rect(840);f.resize();assert.equal(f.pending(),null);f.rect(800);f.resize();f.emit("up");assert.equal(f.log.hits,1);
});
test("exact pinned original vendor allows compatible genuine touch pair only, rejects mixed modality and foreign doc events",()=>{
 const x=orbitPointerGateFixture(true);x.emit("pointerdown",{pointerType:"mouse"});const a=x.snapshot();x.emit("pointerdown",{pointerId:2,pointerType:"touch",isPrimary:false});eq(x.snapshot(),a);x.emit("pointerup",{pointerId:2,pointerType:"touch",isPrimary:false});eq(x.snapshot(),a);x.emit("pointerup",{pointerType:"mouse"});eq(x.snapshot().pointers,[]);
 const y=orbitPointerGateFixture(true);y.emit("pointerdown",{pointerType:"touch"});y.emit("pointerdown",{pointerId:2,pointerType:"touch",isPrimary:false});eq(y.snapshot().pointers,[1,2]);const b=y.snapshot();y.emit("pointerdown",{pointerId:3,pointerType:"pen",isPrimary:false});eq(y.snapshot(),b);y.emit("pointerup",{pointerId:2,pointerType:"touch",isPrimary:false});eq(y.snapshot().pointers,[1]);y.emit("pointerup",{pointerType:"touch"});eq(y.snapshot().pointers,[]);
});
test("extracted exact original dry report diagrams retain 1080 indexed cells and separate length/volume scales in all presentations",()=>{
 const src=extract("const svgNS=","function updateDisabled()");
 for(const w of [300,540,562,720,1000])for(const e of [initial,reverse,idleDone,add(initial,["place","15,14"]),unequal]){
  const elements=new Map(),make=tag=>({tag,attrs:{},style:{},dataset:{},children:[],textContent:"",setAttribute(k,v){this.attrs[k]=String(v)},append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},getBoundingClientRect(){return{width:w}}}),$=id=>{if(!elements.has(id))elements.set(id,make(id));return elements.get(id)},document={createElement:make,createElementNS:(_,n)=>make(n)};
  const f=new Function("$","document","machine","GRID","MOUNTS","center","cellToken","parseCell",src+";return drawCharts;")($,document,m,GRID,MOUNTS,center,cellToken,parseCell);f(e.state);const plan=$("panel-plot"),report=$("network-plot"),r=m.diagnostic(e.state).report;
  const circles=plan.children.filter(o=>o.tag==="circle");assert.equal(circles.length,1080);assert.equal(new Set(circles.map(o=>o.attrs["data-cell"])).size,1080);eq([plan.dataset.cellA,plan.dataset.cellB],[cellToken(e.state.pos.A),cellToken(e.state.pos.B)]);eq([report.dataset.centerDistanceMm,report.dataset.edgeGapMm,report.dataset.overlapMm3],[String(r.centerDistanceMm),String(r.edgeGapMm),String(r.overlapMm3)]);eq([report.dataset.lengthScale,report.dataset.volumeScale],["0,1200","0,105000"]);assert.equal(plan.children.filter(x=>x.attrs["data-ideal-overlap"]==="true").length,r.overlapMm3>0?1:0);
  const expected=w<=540?["compact",360,15]:w<=720?["intermediate",720,17]:["wide",720,14];for(const d of [plan,report]){assert.equal(d.dataset.presentation,expected[0]);assert.match(d.attrs.viewBox,new RegExp("^0 0 "+expected[1]+" "));for(const t of d.children.filter(x=>x.tag==="text"))assert.equal(t.style.fontSize,expected[2]+"px")}
  assert.equal($("branch-rows").children.length,2);assert.match(report.children.at(-1).textContent,/Not a physical clearance/);
 }
});
test("exact extracted source hit handler accepts only original same named discrete source action and honest passive inspection",()=>{
 const r=rig();r.apply(initial.state);const q=storage(raw(initial)),session=storeSession(m,q);assert.ok(session.acquire());const actions=[],reports=[],dom={};
 const f=new Function("session","SOURCE_ACTIONS","cellToken","parseCell","actions","reports","dom",`let mode="refined",lastInput=null;const observedKnown=()=>session.verifyCurrent(),liveContext=()=>true,report=x=>reports.push(x),tag=()=>{},$=()=>dom,act=(t,p,o,h)=>{actions.push({t,p,o,h});return !!session.act(t,p)};${extract("function doHit(","function onLoss(")};return {doHit,last:()=>lastInput,change:n=>mode=n};`)(session,SOURCE_ACTIONS,cellToken,parseCell,actions,reports,dom);
 const p=center({col:0,row:0}),hit=r.firstHit(new T.Raycaster(new T.Vector3(p.x/1000,1.5,p.z/1000),new T.Vector3(0,-1,0)));assert.equal(hit.action,"place");
 for(const h of [{...hit,value:"00,0"},{...hit,sourceNode:"legs"},{...hit,source:false},{...hit,origin:"historical-documentary-source"},{...hit,passive:true}]){assert.equal(f.doHit(h,"modeled source pair"),false);assert.equal(q.writes.length,0)}
 assert.ok(f.doHit(hit,"modeled source pair"));assert.equal(q.writes.length,1);eq(session.envelope.state.pos.B,{col:0,row:0});eq(session.envelope.journal,[{seq:1,type:"place",payload:"0,0"}]);assert.equal(actions.length,1);
 const passive={...hit,action:null,passive:true,value:null};f.change("prior");assert.equal(f.doHit(hit,"modeled source pair"),false);assert.equal(f.doHit(passive,"modeled source pair"),false);assert.equal(f.last().type,"inspect");assert.equal(q.writes.length,1);
});
test("exact actual chooser synthetic event stays inert; genuine malformed input retains explicit refusal before consent",async()=>{
 for(const repair of [false,true]){const seed=repair?"damaged":raw(initial);for(const [isTrusted,bytes] of [[false,new TextEncoder().encode(raw(reverse))],[true,new TextEncoder().encode(raw(reverse)+" ")]]){
  const f=chosenFixture(seed,repair),el=f.el;el.files=[new File([bytes],"bad.json")];await f.chosen({isTrusted,target:el,currentTarget:el});assert.equal(f.s.raw,seed);assert.equal(f.s.writes.length,0);assert.equal(f.log.consent,0);assert.equal(f.log.commit,0);if(isTrusted){assert.match(f.log.report.at(-1),/^Import refused:/);assert.equal(el.value,"")}else{eq(f.log.report,[]);assert.equal(el.value,"picked")}
 }}
});
test("footer/source markup and chart treatment keep physical limitations explicit and passive",()=>{
 const html=read("public/equipment-prototypes/11-06/current/index.html").toString(),css=read("public/equipment-prototypes/11-06/current/station.css").toString();for(const s of ["No physical mounting","No physical operation","No manufacturer images","separate historical","1,080","No cached model","not canonical or physical authority"])assert.ok((html+app).toLowerCase().includes(s.toLowerCase()),s);
 assert.match(html,/id="scope-footer"/);assert.match(html,/id="rights-footer"/);assert.match(css,/pointer-events:none/);assert.ok(!html.includes("<img")&&!html.includes("data-act=\"operate\"")&&!html.includes("id=\"xr\""));
});

// Integrate the actual chosen/chooseFile/refresh/authority/report bodies,
// real storeSession, and exact native-shaped current input identity. Browser
// DOM/render scaffolding is modeled; no extra raw read before the adversary.
function integratedChooserFixture(seed=raw(initial),repair=false,accept=true){
 const s=storage(seed),q=storeSession(m,s);assert.ok(q.acquire());const log={fileReads:0,inputWrites:0,chooserClicks:0,paint:0,apply:0,draw:0,disabled:0,labels:0,reported:0,consent:0,foreignReads:0,foreignWrites:0};let inputValue="",files=[];
 const el={get files(){log.fileReads++;return files},get value(){return inputValue},set value(v){log.inputWrites++;inputValue=v},click(){log.chooserClicks++}},foreign={get files(){log.foreignReads++;throw Error("foreign file access")},set value(v){log.foreignWrites++}};
 const nodes=new Map(),make=id=>({style:{visibility:"visible"},hidden:true,value:"",dataset:{},children:[],get textContent(){return this.txt??""},set textContent(v){this.txt=v;log.reported++},replaceChildren(){this.children=[]},append(...c){this.children.push(...c)}}),$=id=>{if(id==="file-session")return el;if(!nodes.has(id))nodes.set(id,make(id));return nodes.get(id)},document={createElement:make};
 const code=extract("function report(","function requestDraw(")+extract("const rounded=","function chart(")+extract("function refresh(","function act(")+extract("function chooseFile(","function project(");
 const applet=new Function("session","machine","$","document","log","canonicalUTF8","accept","cellToken","JOURNAL_MAX",`let bootComplete=true,bootInvalidated=false,departed=false,withdrawing=false,consentPending=null,pendingPick=null,operatorEpoch=2,pointerDown={},lastInput={},diagnostic=null,mode="refined",releaseLease=()=>session.release();const canvas=$("instrument"),readonlyIds=["active-value","cell-value","distance-value","gap-value","overlap-value","revision","journal-count","inspection-name"],known=()=>!session.unknown&&!session.storageBlocked,liveContext=()=>true,state=()=>known()?session.envelope.state:null;const rig={apply(){log.apply++}},drawCharts=()=>log.paint++,requestDraw=()=>log.draw++,updateDisabled=()=>log.disabled++,syncSourceLabels=()=>log.labels++,tag=()=>{},askConsent=async()=>{log.consent++;return accept};${code};return {chooseFile,chosen,pending:()=>pendingPick,epoch:()=>operatorEpoch};`)(q,m,$,document,log,canonicalUTF8,accept,cellToken,JOURNAL_MAX);
 applet.chooseFile(repair);assert.ok(applet.pending());assert.equal(log.chooserClicks,1);return {s,q,log,el,foreign,applet,$,select(f){files=f;el.value="native selection"}};
}
for(const repair of [false,true])test("actual integrated chooser trust/ownership gate preserves pending native custody before any raw read, UI refresh, File access or input mutation "+repair,async()=>{
 const seed=repair?"A\0\ud800B\udc00\r\n":raw(initial),f=integratedChooserFixture(seed,repair);f.select([new File([raw(reverse)],"canonical.json")]);const p=f.applet.pending(),log={...f.log},reads=f.s.reads,e0=f.applet.epoch(),w=f.q.writable,lease=f.q.leaseHeld,u=f.q.unknown;
 for(const e of [{isTrusted:false,target:f.el,currentTarget:f.el},{isTrusted:1,target:f.el,currentTarget:f.el},{target:f.el,currentTarget:f.el},{isTrusted:true,target:f.foreign,currentTarget:f.el},{isTrusted:true,target:f.el,currentTarget:f.foreign},{isTrusted:true,target:f.foreign,currentTarget:f.foreign},{isTrusted:true,target:f.el,currentTarget:null},null]){
  await f.applet.chosen(e);assert.equal(f.applet.pending(),p);eq(f.log,log);assert.equal(f.s.reads,reads);assert.equal(f.s.writes.length,0);assert.equal(f.s.raw,seed);assert.equal(f.el.value,"native selection");eq([f.q.writable,f.q.leaseHeld,f.q.unknown,f.applet.epoch()],[w,lease,u,e0]);
 }
 await f.applet.chosen({isTrusted:true,target:f.el,currentTarget:f.el});assert.equal(f.applet.pending(),null);assert.equal(f.el.value,"");assert.equal(f.s.raw,raw(reverse));assert.equal(f.s.writes.length,1);assert.equal(f.log.consent,1);assert.equal(f.log.fileReads,log.fileReads+1);assert.equal(f.log.apply,log.apply+1);assert.equal(f.log.paint,log.paint+1);assert.equal(f.log.draw,log.draw+1);assert.ok(f.q.writable&&f.q.leaseHeld&&!f.q.unknown);assert.equal(f.applet.epoch(),e0+1);assert.match(f.$("event").textContent,/replacement committed/);
});
for(const repair of [false,true])test("actual integrated same-input trusted cancellation, malformed bytes and refused consent remain exact no-write, explicit refusal preserved "+repair,async()=>{
 const seed=repair?"A\0\ud800B\udc00\r\n":raw(initial),data=new TextEncoder().encode(raw(reverse)),bom=new Uint8Array(data.length+3);bom.set([239,187,191]);bom.set(data,3);
 for(const [kind,files,accept] of [["cancel",[],true],["BOM",[new File([bom],"bom.json")],true],["malformed",[new File([new Uint8Array([255])],"malformed.json")],true],["noncanonical",[new File([raw(reverse)+" "],"noncanonical.json")],true],["consent refusal",[new File([data],"valid.json")],false]]){
  const f=integratedChooserFixture(seed,repair,accept);f.select(files);const pre=f.s.reads;await f.applet.chosen({isTrusted:true,target:f.el,currentTarget:f.el});assert.equal(f.applet.pending(),null,kind);assert.equal(f.el.value,"",kind);assert.ok(f.s.reads>pre,kind);assert.equal(f.s.raw,seed,kind);assert.equal(f.s.writes.length,0,kind);assert.equal(f.log.consent,kind==="consent refusal"?1:0,kind);assert.equal(f.q.leaseHeld,true,kind);assert.equal(f.q.unknown,repair,kind);assert.equal(f.q.canRepair,repair,kind);assert.equal(f.q.writable,!repair,kind);
  if(kind==="consent refusal")assert.match(f.$("event").textContent,/Replacement canceled/);else if(kind!=="cancel")assert.match(f.$("event").textContent,/Import refused:/);
 }
});

// Exact source GL handlers and refresh/requestDraw with real session and
// original edge canonical input retained by the hosted native V7 restoration.
// Native capture/DOM/renderer scaffolding is a controlled model, not a browser.
function restoredAuthorityFixture(kind="writer"){
 const seed=raw(idleDone),s=storage(seed),q=storeSession(m,s);assert.equal(sha(Buffer.from(seed)),"7bcf7f6b7f15d364a8e7f53c97ef99c2c8cda3392c536cc0f36b093fef9a6a2c");
 if(kind!=="reader")assert.ok(q.acquire());if(kind==="quota"){s.denyWrite=true;assert.throws(()=>q.act("preset","clear"));assert.ok(q.leaseHeld&&!q.writable&&!q.unknown&&q.error)}
 const log={nativeQueries:0,queuedDraws:0,actualDraws:0,projection:0,resize:0,paint:0,apply:0,labels:0,disabled:0,releases:0},control={nativeLost:false,resizeHook:null,chartHook:null},nodes=new Map(),capture=new Map();
 const make=()=>({style:{visibility:"visible"},hidden:true,value:"",dataset:{},children:[],textContent:"",replaceChildren(){this.children=[]},append(...c){this.children.push(...c)}});
 const $=id=>{if(!nodes.has(id))nodes.set(id,make());return nodes.get(id)},canvas=$("instrument");
 Object.assign(canvas,{width:800,height:600,clientWidth:800,clientHeight:600,addEventListener:(n,f)=>capture.set(n,f)});
 $("authority").textContent=kind==="reader"?"Web Locks unavailable; inspection only":q.error||"Exclusive writer lease";
 const document={createElement:make},renderer={getContext:()=>({isContextLost(){log.nativeQueries++;return control.nativeLost}}),getPixelRatio:()=>1,setSize(){log.resize++}},camera={userData:{width:1.95},updateProjectionMatrix(){log.projection++;control.resizeHook?.()}};
 const lifecycle=extract("function report(","function theme(")+extract("const rounded=","function chart(")+extract("function refresh(","function act(")+extract("function resize(","function setView(")+extract("function onLoss(","function download(");
 const exact=new Function("session","machine","$","document","canvas","renderer","camera","control","log","cellToken","JOURNAL_MAX","installContextGate","VIEWS",`let bootComplete=true,sourceReady=true,contextReady=true,departed=false,bootInvalidated=false,withdrawing=false,consentPending=null,pendingPick=null,operatorEpoch=3,pointerDown={},lastInput=null,diagnostic=null,xrSession=null,raf=0;
 const readonlyIds=["active-value","cell-value","distance-value","gap-value","overlap-value","revision","journal-count","inspection-name"],known=()=>bootComplete&&!!session&&!session.unknown&&!session.storageBlocked,liveContext=()=>bootComplete&&sourceReady&&contextReady&&!departed&&!bootInvalidated&&!!renderer&&!renderer.getContext().isContextLost(),state=()=>known()?session.envelope.state:null;
 let releaseLease=()=>{log.releases++;session.release()};const frame=()=>log.actualDraws++,requestAnimationFrame=()=>++log.queuedDraws;
 const rig={apply(){log.apply++}},drawCharts=()=>{log.paint++;control.chartHook?.()},updateDisabled=()=>log.disabled++,syncSourceLabels=()=>log.labels++,tag=()=>{},retireChangedPointerViewport=()=>{},contextGate=installContextGate(canvas,()=>renderer.getContext());
 ${lifecycle}
 return {onLoss,onRestore,context:()=>contextReady,retire:()=>{departed=true;session.depart();withdraw("Page departed; reload required",true)},external:()=>{session.external();withdraw(session.error,true)},snapshot:()=>({raf,operatorEpoch,departed,bootInvalidated,contextReady}),authority:()=>$("authority").textContent};`)(q,m,$,document,canvas,renderer,camera,control,log,cellToken,JOURNAL_MAX,installContextGate,VIEWS);
 const emit=(n,trusted)=>{const e={isTrusted:trusted,stopped:false,prevented:false,stopImmediatePropagation(){this.stopped=true},preventDefault(){this.prevented=true}};capture.get(n)(e);exact[n==="webglcontextlost"?"onLoss":"onRestore"](e);return e};
 return {seed,s,q,log,control,$,exact,emit,lose(){control.nativeLost=true;const e=emit("webglcontextlost",true);assert.ok(e.prevented);assert.equal(exact.context(),false);assert.equal($("instrument").style.visibility,"hidden")},restore(){control.nativeLost=false;return emit("webglcontextrestored",true)}};
}
for(const kind of ["writer","reader","quota","released"])test("actual extracted genuine restored caption reflects retained current dry authority without more reads or draws "+kind,()=>{
 const x=restoredAuthorityFixture(kind),q=x.q;const priorError=q.error;x.lose();assert.equal(x.$("authority").textContent,priorError||"Actual WebGL context lost; no operation");
 if(kind==="released"){q.release();x.$("authority").textContent="Writer released"}
 const before={reads:x.s.reads,...x.log};x.restore();assert.equal(x.s.raw,x.seed);assert.equal(x.s.writes.length,0);
 eq([x.s.reads-before.reads,x.log.nativeQueries-before.nativeQueries,x.log.queuedDraws-before.queuedDraws,x.log.actualDraws-before.actualDraws,x.log.projection-before.projection,x.log.paint-before.paint],[3,6,1,0,1,1]);
 assert.equal(x.log.releases,before.releases);assert.equal(x.$("instrument").style.visibility,"visible");assert.equal(x.$("event").textContent,"Actual rendering context restored; saved virtual state inspected");assert.equal(q.unknown,false);
 const want={writer:"Exclusive writer lease",reader:"Inspection only; no writer lease",quota:priorError,released:"Writer released"}[kind];
 assert.equal(x.$("authority").textContent,want);assert.equal(q.writable,kind==="writer");assert.equal(q.leaseHeld,kind==="writer"||kind==="quota");
});
for(const kind of ["peer","denied","late-peer","late-denied","late-departure","late-external","late-native-loss"])test("actual source restored caption never overwrites exact failure or late authority retirement "+kind,()=>{
 const x=restoredAuthorityFixture(),q=x.q;x.lose();
 if(kind==="peer")x.s.setRaw(raw(reverse));
 if(kind==="denied")x.s.denyRead=true;
 if(kind==="late-peer")x.control.resizeHook=()=>x.s.setRaw(raw(reverse));
 if(kind==="late-denied")x.control.resizeHook=()=>x.s.denyRead=true;
 if(kind==="late-departure")x.control.resizeHook=()=>x.exact.retire();
 if(kind==="late-external")x.control.chartHook=()=>x.exact.external();
 if(kind==="late-native-loss")x.control.chartHook=()=>{x.control.nativeLost=true};
 x.restore();assert.equal(x.s.writes.length,0);assert.equal(x.log.actualDraws,0);assert.notEqual(x.$("authority").textContent,"Exclusive writer lease");assert.notEqual(x.$("event").textContent,"Actual rendering context restored; saved virtual state inspected");
 if(kind==="late-native-loss"){assert.equal(x.$("authority").textContent,"Actual WebGL context lost; no operation");assert.equal(x.s.raw,x.seed);return}
 assert.equal(x.$("instrument").style.visibility,"hidden");assert.ok(!q.writable&&!q.leaseHeld);assert.equal(x.$("authority").textContent,kind==="late-departure"?"Page departed; reload required":q.error);assert.equal(x.$("event").textContent,"Inspection unavailable.");assert.equal(x.s.raw,kind.includes("peer")?raw(reverse):x.seed)
});
test("actual native-shaped synthetic and duplicate restoration leaves current status, raw, ownership and render schedule inert",()=>{
 const x=restoredAuthorityFixture();const before={reads:x.s.reads,log:{...x.log},status:x.$("authority").textContent,raw:x.s.raw};const synthetic=x.emit("webglcontextrestored",false);assert.ok(synthetic.stopped);assert.equal(x.s.reads,before.reads);eq(x.log,{...before.log,nativeQueries:before.log.nativeQueries+1});assert.equal(x.$("authority").textContent,before.status);assert.equal(x.s.raw,before.raw);assert.ok(x.q.writable&&x.q.leaseHeld);
 x.lose();x.restore();const after={reads:x.s.reads,log:{...x.log},status:x.$("authority").textContent,raw:x.s.raw};const duplicate=x.emit("webglcontextrestored",true);assert.ok(duplicate.stopped);assert.equal(x.s.reads,after.reads);assert.equal(x.log.queuedDraws,after.log.queuedDraws);assert.equal(x.log.actualDraws,after.log.actualDraws);assert.equal(x.$("authority").textContent,after.status);assert.equal(x.s.raw,after.raw);assert.equal(x.s.writes.length,0);
});
