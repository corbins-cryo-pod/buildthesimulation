import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {gunzipSync} from "node:zlib";import {createHash} from "node:crypto";import * as T from "../public/vendor/three/three.module.js";
import {SOURCE,FLAGS,DEVICE,SCHEMA,KEY_BODY,JOURNAL_MAX,GRID,MARKERS,BRIGHTNESS,makeStation,terminal,evaluate,projection,raster} from "../public/equipment-prototypes/10-05/current/state.mjs";
import {KEY,storeSession,forensicBytes,canonicalUTF8,installContextGate,acquireLease,verified,digest} from "../public/equipment-prototypes/10-05/current/session.mjs";
import {decodeGLB,buildRig,VIEWS,HISTORY_TRANSLATION,PART_LABELS,SOURCE_ACTIONS} from "../public/equipment-prototypes/10-05/current/rig.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url)),sha=x=>createHash("sha256").update(x).digest("hex"),raw=JSON.stringify,eq=(a,b)=>assert.deepEqual(a,b),near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<=e,a+" vs "+b),app=read("public/equipment-prototypes/10-05/current/app.mjs").toString();
const model=read("public/equipment/10-05/slicescope-optical.glb"),gz=read("public/simulations/crystal-palace/working-models/10-05.glb.gz"),prior=gunzipSync(gz),fixture=read("public/equipment/10-05/example-capture.json"),m=makeStation();
const initial=m.make(),add=(e,...actions)=>actions.reduce((r,x)=>m.append(r,...x),e),done=add(initial,["focus","80"]),unequal=add(initial,["focus","40"],["pan-x","5"]),reverse=add(initial,["focus","-20"]),idleDone=add(initial,["pan-y","-5"]);
function storage(seed=null){let value=seed;const q={reads:0,writes:[],denyRead:false,denyWrite:false,badReadback:false,getItem(){q.reads++;if(q.denyRead)throw Error("denied native storage read");return value},setItem(k,v){if(q.denyWrite)throw new DOMException("targeted storage fault","QuotaExceededError");q.writes.push(v);value=q.badReadback?"bad readback":v},setRaw(v){value=v},get raw(){return value}};return q}
const rig=()=>buildRig(T,model,prior),visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};
function cam(v){const q=VIEWS[v],c=new T.OrthographicCamera(-q.w/2,q.w/2,q.w*3/8,-q.w*3/8,.00004,25);c.position.fromArray(q.p);c.lookAt(new T.Vector3(...q.t));c.updateMatrixWorld(true);return c}
function extract(name,next){const a=app.indexOf(name),b=app.indexOf(next,a+name.length);assert.ok(a>=0&&b>a,name+" / "+next);return app.slice(a,b)}
test("exact cached/raw first acquisition and restore refuse peer change without silent adoption",()=>{
 for(const peer of [raw(reverse),null]){const s=storage(raw(initial)),q=storeSession(m,s);s.setRaw(peer);assert.equal(q.acquire(),false);assert.equal(q.unknown,true);assert.equal(q.leaseHeld,false);assert.equal(s.writes.length,0);assert.throws(()=>q.exportCurrent())}
 const s=storage(raw(initial)),q=storeSession(m,s);assert.ok(q.acquire());q.lose();s.setRaw(raw(reverse));assert.equal(q.restore(),false);assert.equal(q.unknown,true);assert.equal(s.writes.length,0);
});
test("native quota and uncertain write readback fail closed, preserve exact prior on refusal",()=>{
 const s=storage(raw(initial)),q=storeSession(m,s);assert.ok(q.acquire());s.denyWrite=true;assert.throws(()=>q.act("cycle",null));assert.equal(s.raw,raw(initial));assert.equal(q.writable,false);assert.equal(q.unknown,false);assert.equal(q.exportCurrent(),raw(initial));
 const t=storage(raw(initial)),z=storeSession(m,t);assert.ok(z.acquire());t.badReadback=true;assert.throws(()=>z.act("cycle",null));assert.equal(z.unknown,true);assert.equal(z.canExport,false);assert.equal(z.leaseHeld,false);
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
 const f=new Function("session","known","window","counter","diag","KEY_BODY","bootReady",`let departed=false,bootComplete=bootReady,bootInvalidated=false,consentPending={},lastInput={cached:true};const liveContext=()=>true,state=()=>session.envelope.state;const withdraw=(s,release)=>{counter.withdraw++;counter.hidden=true;if(release)counter.release++;consentPending=null;lastInput=null};const machine=diag,rig={metrics:()=>({bodyId:KEY_BODY}),target:()=>({})},sceneAudit=()=>({cached:true}),project=()=>({cached:true}),rayAt=()=>({cached:true});${src};return window.inertOpticalInspection;`)(q,known,w,counter,m,KEY_BODY,bootReady);
 return {s,q,counter,f};
}
for(const getter of ["writable","leaseHeld","unknownSaved","corrupt","canRepair","busy","snapshot","diagnostic","sourceArchiveVerified","checkpoint","metrics","scene","lastInput","target","hit"])test("first public getter live raw guard before notification: "+getter,()=>{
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
test("documentary source page verifies original bytes without executing or bridging original solver, exact native capture before renderer",()=>{
 assert.ok(app.includes("await Promise.all([verified(base+"));assert.ok(!app.includes("await import(")&&!app.includes("source.createStation")&&!app.includes("export-archive"));assert.ok(app.includes('source.byteLength!==3474'));assert.ok(app.includes("installedHash!==SOURCE.installedDecoded")&&app.includes("requireStartup()"));
 assert.ok(app.indexOf("contextGate=installContextGate")<app.indexOf("renderer=new T.WebGLRenderer"));assert.ok(app.indexOf("guardAttachedRenderer(renderer)")>app.indexOf("renderer=new T.WebGLRenderer"));assert.ok(app.includes("session.exportCurrent()")&&app.includes("forensicBytes(raw)")&&app.includes("e.key!==KEY&&e.key!==null"));assert.ok(app.includes("if(!e.isTrusted||!p||p.epoch!==operatorEpoch")&&app.includes("session.commitImport(prepared,{confirmed:true"));assert.ok(app.includes("consentPending?.done(true)")&&app.includes("if(e.isTrusted)"));
});
// Native File bytes, not a forgiving string transport. Extract the actual
// chosen handler so malformed bytes are refused before even prepare/consent.
function chosenFixture(seed=raw(initial),repair=false){
 const s=storage(seed),q=storeSession(m,s);assert.ok(q.acquire());const token=q.beginImport(repair),log={prepare:0,consent:0,commit:0,report:[]};
 const session={prepareImport(...args){log.prepare++;return q.prepareImport(...args)},commitImport(...args){log.commit++;return q.commitImport(...args)},get writable(){return q.writable},act:q.act};
 const code=extract("async function chosen(","function project(");
 const chosen=new Function("session","q","token","log","canonicalUTF8","repair",`let pendingPick={token,repair,epoch:4},operatorEpoch=4,lastInput={},pointerDown={},mode="refined";const observeRaw=()=>q.verifyCurrent(),liveContext=()=>true,cancelMotion=()=>{},refresh=()=>{},report=x=>log.report.push(x),state=()=>q.envelope.state,askConsent=async()=>{log.consent++;return true};${code};return chosen;`)(session,q,token,log,canonicalUTF8,repair);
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
test("actual chosen handler rejects peer raw drift after nonblocking consent and before any write",async()=>{for(const repair of [false,true]){const old=repair?"damaged":raw(initial),s=storage(old),q=storeSession(m,s);assert.ok(q.acquire());const token=q.beginImport(repair),log={ask:0,report:[]};let release;const gate=new Promise(r=>release=r);const fn=new Function("session","token","repair","gate","log","canonicalUTF8",`let pendingPick={token,repair,epoch:8},operatorEpoch=8,mode="refined",lastInput=null,pointerDown=null;const observeRaw=()=>session.verifyCurrent(),liveContext=()=>true,askConsent=()=>{log.ask++;return gate},report=x=>log.report.push(x),refresh=()=>{};${extract("async function chosen(","function project(")};return chosen;`)(q,token,repair,gate,log,canonicalUTF8);const pending=fn({isTrusted:true,target:{files:[new File([raw(unequal)],"valid.json")],value:"picked"}});for(let i=0;i<20&&log.ask===0;i++)await new Promise(r=>setImmediate(r));assert.equal(log.ask,1);s.setRaw(raw(reverse));release(true);await pending;assert.equal(s.raw,raw(reverse));assert.equal(s.writes.length,0);assert.ok(q.unknown&&!q.leaseHeld&&!q.canExport);assert.ok(log.report.at(-1).includes("refused"))}});
test("actual attached renderer guard rejects synthetic context or foreign/recursive draws, accepts current read-only once",()=>{const q=gettersFixture(raw(initial),false),scene={},camera={};let calls=0,lost=false,inside=false;const instance={render(sc,ca){calls++;if(!inside){inside=true;assert.equal(instance.render(sc,ca),false)}}};new Function("instance","scene","camera","liveContext","observedKnown",extract("function guardAttachedRenderer(","function setupScene(")+";guardAttachedRenderer(instance);")(instance,scene,camera,()=>!lost,()=>!q.f.unknownSaved);instance.render(scene,camera);assert.equal(calls,1);assert.equal(q.q.writable,false);assert.equal(instance.render({},camera),false);lost=true;assert.equal(instance.render(scene,camera),false);lost=false;q.s.denyRead=true;assert.equal(instance.render(scene,camera),false);assert.equal(calls,1);assert.ok(q.counter.hidden);assert.equal(q.s.writes.length,0)});
test("actual inert chart context loss/restoration handlers keep exact saved inputs and never issue a false process or hold event",()=>{
 for(const peer of [false,true]){const s=storage(raw(done)),q=storeSession(m,s);assert.ok(q.acquire());let nativeLost=false,accepted=null;const log={clear:0,withdraw:[],refresh:0,resize:0,report:[]},renderer={getContext:()=>({isContextLost:()=>nativeLost})},contextGate={accepted:e=>e===accepted};const source=extract("function onLoss(","async function startXR(");
  const f=new Function("session","contextGate","renderer","log",`let contextReady=true,operatorEpoch=1,lastInput={},pointerDown={},diagnostic={};const observeRaw=()=>session.verifyCurrent(),closeConsent=()=>log.clear++,withdraw=(msg,release)=>{log.withdraw.push({msg,release});if(release)session.release()},resize=()=>log.resize++,refresh=()=>log.refresh++,report=s=>log.report.push(s);${source};return {onLoss,onRestore,context:()=>contextReady};`)(q,contextGate,renderer,log);const e={preventDefault(){this.prevented=true}};f.onLoss(e);assert.equal(f.context(),true);assert.equal(s.writes.length,0);nativeLost=true;accepted=e;f.onLoss(e);assert.equal(e.prevented,true);assert.equal(f.context(),false);assert.equal(q.writable,false);assert.equal(q.leaseHeld,true);assert.equal(s.raw,raw(done));assert.equal(s.writes.length,0);assert.equal(q.envelope.state.focus,80);if(peer)s.setRaw(raw(reverse));nativeLost=false;accepted={};f.onRestore(accepted);if(peer){assert.ok(q.unknown&&!q.leaseHeld&&!q.writable);assert.equal(log.refresh,0);assert.equal(s.raw,raw(reverse))}else{assert.ok(q.writable&&q.leaseHeld);assert.equal(log.refresh,1);assert.equal(s.raw,raw(done))}assert.equal(s.writes.length,0)}
});
function earlyBootFixture(waitAt,{seed=raw(initial),accessorDenied=false,readDenied=false,bindDrift=false}={}){
 const s=storage(seed),foreign=storage("foreign"),log={global:0,foreign:0,denied:accessorDenied,verified:0,fontLoad:0,fontReady:0,sourceBlob:0,revoke:0,session:0,setup:0,lease:0,observations:0,reveal:0,withdraw:[],report:[],release:0},window={};s.denyRead=readDenied;
 let unblock,ready;const pause=new Promise(r=>unblock=r),reached=new Promise(r=>ready=r);
 const stop=stage=>{if(waitAt!==stage)return Promise.resolve();ready();return pause};
 const document={fonts:{async load(){log.fontLoad++;await stop("font-load")},get ready(){log.fontReady++;return stop("font-ready")}},documentElement:{dataset:{theme:"light"}}};
 const scope={get localStorage(){log.global++;if(log.denied)throw Error("controlled global accessor denial");return s},get sessionStorage(){log.foreign++;return foreign}};
 const originals={"slicescope-optical.glb":model,"optics.mjs":read("public/equipment/10-05/optics.mjs"),"example-capture.json":fixture,"vr-station.json":read("public/equipment/10-05/vr-station.json"),"reference-plan.json":read("public/equipment/10-05/reference-plan.json"),"10-05.glb.gz":gz};
 const verified=async (url,expected,admit)=>{admit();log.verified++;const b=originals[url.split("/").at(-1)];await stop("source");admit();assert.equal(sha(b),expected);admit();return b};
 const sourceURL={createObjectURL(){log.sourceBlob++;throw Error("Unexpected source module execution")},revokeObjectURL(){log.revoke++}};
 const capture=extract("function retireStartup(","captureStorageAreas();\nwindow.addEventListener("),pagehide=extract("function onPageHide(","window.addEventListener(\"pagehide\""),init=extract("async function init(){","\nupdateDisabled();");
 const actual=new Function("scope","window","document","log","verified","digest","URL","SOURCE","KEY","makeStation","storeActual","bindDrift","s","stop","rawB", `with(scope){let localArea=null,sessionArea=null,storage=null,bootInvalidated=false,bootRawKnown=false,bootRaw=null,bootComplete=false,bootFailure="",session=null,machine=null,departed=false,raf=0,renderer=null,sourceReady=false,contextReady=false;const base="/equipment/10-05/",storeSession=(...a)=>{log.session++;if(bindDrift)s.setRaw(rawB);return storeActual(...a)},setupScene=()=>log.setup++,bindLease=async()=>{log.lease++;const ok=session.acquire();await stop("lease");return ok},observeRaw=()=>{log.observations++;return session.verifyCurrent()},known=()=>bootComplete&&!!session&&!session.unknown,liveContext=()=>bootComplete,setView=()=>log.reveal++,theme=()=>log.reveal++,refresh=()=>log.reveal++,report=x=>log.report.push(x),withdraw=(...x)=>{log.withdraw.push(x);if(x[1]){log.release++;session?.release()}}; ${capture};${pagehide};${init};captureStorageAreas();return {init,onStorage,onPageHide,inspect:()=>({bootInvalidated,bootComplete,bootRawKnown,bootRaw,departed,session,storage})};}`)(scope,window,document,log,verified,async b=>{await stop("historical-digest");return sha(Buffer.from(b))},sourceURL,SOURCE,KEY,makeStation,storeSession,bindDrift,s,stop,raw(reverse));
 return {s,foreign,log,window,document,actual,unblock,reached};
}
for(const waitAt of ["source","font-load","font-ready"])for(const kind of ["B-to-A","clear-to-A"])test("actual pending boot rejects captured transition without further reading/revealing/acquiring: "+waitAt+"/"+kind,async()=>{
 const f=earlyBootFixture(waitAt),pending=f.actual.init();await f.reached;assert.equal(f.actual.inspect().session,null);eq([f.log.global,f.log.foreign,f.s.writes.length],[1,1,0]);assert.ok(f.s.reads>0&&f.actual.inspect().bootRawKnown);assert.equal(f.actual.inspect().bootRaw,raw(initial));const reads=f.s.reads;f.log.denied=true;
 const changed=kind==="B-to-A"?raw(reverse):null;f.s.setRaw(changed);f.s.setRaw(raw(initial));
 f.actual.onStorage({isTrusted:true,key:kind==="B-to-A"?KEY:null,storageArea:f.s,oldValue:raw(initial),newValue:changed});
 assert.equal(f.actual.inspect().bootInvalidated,true);assert.ok(f.log.withdraw.at(-1)[0].includes("during initialization"));f.unblock();await pending;
 eq([f.log.global,f.log.foreign,f.s.reads,f.s.writes.length,f.log.session,f.log.setup,f.log.lease,f.log.observations,f.log.reveal],[1,1,reads,0,0,0,0,0,0]);assert.equal(f.actual.inspect().session,null);assert.equal(f.s.raw,raw(initial));
 if(waitAt==="source")eq([f.log.sourceBlob,f.log.fontLoad,f.log.fontReady],[0,0,0]);else eq([f.log.sourceBlob,f.log.revoke],[0,0]);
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
for(const stage of ["source","historical-digest","font-load","font-ready"])test("undelivered canonical peer drift during actual startup await is refused before controller/renderer/lease/reveal: "+stage,async()=>{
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
 const text=read("public/equipment-prototypes/10-05/current/session.mjs").toString(),a=text.indexOf("export async function verified("),b=text.indexOf("// localStorage",a),code=text.slice(a,b).replace("export async","async");const bytes=new Uint8Array([1,2,3,4]),expected=sha(bytes);
 for(const cut of [0,1,2,3,4]){const log={admit:0,fetch:0,body:0,digest:0},r=new Response(bytes),native=r.arrayBuffer;let open=cut!==0;
 Object.defineProperty(r,"arrayBuffer",{value:async function(){assert.equal(this,r);log.body++;const b=await native.call(this);if(cut===2)open=false;return b}});
 const get=new Function("fetch","digest",code+";return verified")(async(u,opt)=>{log.fetch++;eq(opt,{cache:"no-store"});if(cut===1)open=false;return r},async b=>{log.digest++;const d=sha(Buffer.from(b));if(cut===3)open=false;return d});const admit=()=>{log.admit++;if(!open)throw Error("retired")};
 if(cut<4)await assert.rejects(()=>get("/pinned",expected,admit),/retired/);else eq([...new Uint8Array(await get("/pinned",expected,admit))],[1,2,3,4]);
 eq([log.admit,log.fetch,log.body,log.digest],[[1,0,0,0],[2,1,0,0],[3,1,1,0],[4,1,1,1],[4,1,1,1]][cut]);assert.equal(r.bodyUsed,cut>=2)
 }
});
function pointerFixture(){
 const s=storage(raw(initial)),q=storeSession(m,s);assert.ok(q.acquire());const log={listeners:new Map(),hits:[],rays:[],owners:[],checks:0,live:true,over:false,epoch:3,mode:"refined",view:"whole",consent:false,xr:false,rect:{left:10,top:20,right:210,bottom:140,width:200,height:120}},canvas={width:200,height:120,get clientWidth(){return log.rect.width},get clientHeight(){return log.rect.height},getBoundingClientRect:()=>({...log.rect}),addEventListener:(n,f)=>log.listeners.set(n,f)},camera=new T.OrthographicCamera(-1,1,.6,-.6,.00004,25),document={elementFromPoint:(x,y)=>{log.owners.push([x,y]);return log.over?{}:canvas}};
 const src=extract("function pointerRect(","function rayAt("),f=new Function("canvas","document","log","session","camera",`let pointerDown=null;const observedKnown=()=>{log.checks++;return session.verifyCurrent()&&!session.unknown},liveContext=()=>log.live;const rayAt=(x,y)=>{log.rays.push([x,y]);return{x,y,action:null,sourceNode:"Etched_reference_coupon",nodeIndex:49,primitive:0,origin:"original-documentary-source",...log.hit}},doHit=(h,origin)=>log.hits.push({h,origin});let operatorEpoch=log.epoch,mode=log.mode,view=log.view,consentPending=log.consent,xrSession=log.xr;${src};installPointerControls();return {press:()=>pointerDown,change:()=>{operatorEpoch=log.epoch;mode=log.mode;view=log.view;consentPending=log.consent;xrSession=log.xr}};`)(canvas,document,log,q,camera);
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
 for(const [name,down,up] of variants){const x=pointerFixture();down(x);up(x);assert.equal(x.log.hits.length,0,name);assert.ok(x.log.rays.length<=1,name);assert.equal(x.s.writes.length,0,name);assert.equal(x.f.press(),null,name);assert.equal(x.s.raw,name==="peer-raw"?raw(reverse):raw(initial),name)}
});
test("synthetic move/up/lost capture cannot forge or replace a genuine native pair",()=>{
 const x=pointerFixture();x.e("pointerdown");x.e("pointermove",{isTrusted:false,clientX:100});x.e("pointerup",{isTrusted:false,button:2});x.e("lostpointercapture",{isTrusted:false});assert.equal(x.log.hits.length,0);assert.ok(x.f.press());x.e("pointerup");assert.equal(x.log.hits.length,1);assert.equal(x.s.writes.length,0)
});
test("public getters and final attached renderer cannot reveal internally owned pre-completion session; boot wrapper cannot write",async()=>{
 const x=gettersFixture(raw(initial),true,false);assert.ok(x.q.leaseHeld&&x.q.writable);const reads=x.s.reads;
 for(const k of ["writable","leaseHeld","corrupt","canRepair","busy"])assert.equal(x.f[k],false);
 assert.equal(x.f.unknownSaved,true);for(const k of ["snapshot","diagnostic","sourceArchiveVerified","checkpoint","metrics","scene","lastInput","target","hit"])assert.equal(x.f[k]("Bench_base",0),null);assert.equal(x.s.reads,reads);assert.equal(x.s.writes.length,0);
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

import {OrbitControls} from "../public/vendor/three/OrbitControls.js";
// Model native event routing and active pointer identity while invoking the
// exact pinned, real OrbitControls implementation and extracted source gate.
// This is a Node listener/camera reproduction, not a native browser claim.
function orbitPointerGateFixture(gate,instanceGate=gate){
 const listeners=()=>{const m=new Map();return {addEventListener(n,f,o){const a=m.get(n)||[];a.push({f,c:o===true||o?.capture===true});m.set(n,a)},removeEventListener(n,f){m.set(n,(m.get(n)||[]).filter(x=>x.f!==f))},list(n){return [...(m.get(n)||[])]}}};
 const doc=listeners(),events=[],active=new Set(),held=new Set(),captureCalls=[],releases=[];
 const canvas={...listeners(),ownerDocument:doc,getRootNode:()=>doc,style:{},clientWidth:600,clientHeight:450,setPointerCapture(id){captureCalls.push(id);if(!active.has(id))throw new DOMException("No active pointer with the given id is found.","NotFoundError");held.add(id)},releasePointerCapture(id){releases.push(id);if(!active.has(id))throw new DOMException("No active pointer with the given id is found.","NotFoundError");held.delete(id)}};
 for(const n of ["pointerdown","pointermove","pointerup","pointercancel"])canvas.addEventListener(n,e=>events.push({type:n,id:e.pointerId,trusted:e.isTrusted}),{capture:true});
 if(gate)new Function("canvas",extract("function installTrustedOrbitPointerGate(","// The pinned OrbitControls attaches")+ ";installTrustedOrbitPointerGate(canvas);")(canvas);
 const camera=new T.OrthographicCamera(-.45,.45,.3375,-.3375,.00004,25);camera.position.set(.24,.19,.32);const controls=new OrbitControls(camera,canvas);if(instanceGate)new Function("instance","target",extract("function installOrbitNativeCallbackGate(","// An inspection is a genuine primary pointer pair")+";installOrbitNativeCallbackGate(instance,target);")(controls,canvas);controls.enableDamping=false;controls.target.set(0,.052,0);controls.update();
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
 assert.ok(app.indexOf("installTrustedOrbitPointerGate(canvas);controls=new OrbitControls(camera,canvas)")>0);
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
 assert.ok(app.includes("controls=new OrbitControls(camera,canvas);installOrbitNativeCallbackGate(controls,canvas);"));
 const x=orbitPointerGateFixture(true,true);x.emit("pointerdown");const held=x.snapshot();for(const type of ["pointermove","pointerup"])x.emitDocument(type);eq(x.snapshot(),held);assert.ok(x.held.has(1));eq(x.captureCalls,[1]);eq(x.releases,[]);
 x.emit("pointermove",{button:-1,clientX:62,clientY:65,pageX:62,pageY:65});assert.notDeepEqual(x.snapshot().position,held.position);x.emit("pointerup");assert.equal(x.held.size,0);eq(x.releases,[1]);eq(x.snapshot().pointers,[]);
});
test("station-instance vendor pointer callback wrapper preserves trusted receiver/arguments and rebinds only its existing canvas cancel listener",()=>{
 const receiver={},calls=[],bindings=[],returns={},target={removeEventListener:(n,f)=>bindings.push(["remove",n,f]),addEventListener:(n,f)=>bindings.push(["add",n,f])};
 const move=function(...args){calls.push(["move",this,args]);return returns},up=function(...args){calls.push(["up",this,args]);return returns},instance={domElement:target,_onPointerMove:move,_onPointerUp:up};
 new Function("instance","target",extract("function installOrbitNativeCallbackGate(","// An inspection is a genuine primary pointer pair")+";installOrbitNativeCallbackGate(instance,target);")(instance,target);
 eq(bindings,[["remove","pointercancel",up],["add","pointercancel",instance._onPointerUp]]);
 for(const f of [instance._onPointerMove,instance._onPointerUp]){assert.equal(f.call(receiver,{isTrusted:false},"extra"),undefined);assert.equal(f.call(receiver,{}),undefined)}
 eq(calls,[]);const e={isTrusted:true};assert.equal(instance._onPointerMove.call(receiver,e,123),returns);assert.equal(instance._onPointerUp.call(receiver,e,456),returns);eq(calls,[["move",receiver,[e,123]],["up",receiver,[e,456]]]);
});
// Exercise actual report/clearOutput/withdraw/observeRaw/refresh/chooseFile/
// chosen together, not an isolated mocked refresh that hides message order.
function actualImportMessageFixture(damaged){
 const original=damaged?String.fromCharCode(65,0,55296,66,56320,13,10):raw(initial),s=storage(original),session=storeSession(m,s);assert.ok(session.acquire());
 const statuses=[],nodes=new Map(),log={draws:0,clicks:0,consent:0,applied:[],releases:0};
 const $=id=>{if(!nodes.has(id)){let t="";nodes.set(id,{dataset:{},hidden:false,value:"",children:[],replaceChildren(){this.children=[]},append(x){this.children.push(x)},click(){log.clicks++},get textContent(){return t},set textContent(v){t=v;if(id==="event")statuses.push(v)}})}return nodes.get(id)};
 const canvas={style:{}},rig={apply:s=>log.applied.push(s)},document={createElement:()=>({textContent:""})},readonlyIds=["focus-value","x-value","y-value","selected-value","pixel-value","revision","journal-count","inspection-name"];
 const all=extract("function report(","function observedKnown(")+extract("function tag(","function act(")+extract("function chooseFile(","function project(");
 const f=new Function("session","$","canvas","rig","canonicalUTF8","log","document","machine","readonlyIds","JOURNAL_MAX",`let pendingPick={token:session.beginImport(${damaged}),repair:${damaged},epoch:1},operatorEpoch=1,lastInput=null,pointerDown=null,mode="refined",consentPending=null,diagnostic=null,releaseLease=()=>{log.releases++},withdrawing=false,bootComplete=true,departed=false,bootInvalidated=false;const liveContext=()=>true,known=()=>!session.unknown&&!session.storageBlocked,state=()=>known()?session.envelope.state:null,updateDisabled=()=>{},drawCharts=()=>{},syncSourceLabels=()=>{},requestDraw=()=>{log.draws++},askConsent=()=>{log.consent++;throw Error("unexpected consent")};${all};return {chosen,chooseFile,pending:()=>pendingPick};`)(session,$,canvas,rig,canonicalUTF8,log,document,m,readonlyIds,JOURNAL_MAX);
 return {original,s,session,statuses,$,canvas,log,f};
}
for(const [damaged,kind] of [[true,"untrusted-buffer"],[true,"BOM"],[true,"malformed"],[true,"noncanonical"],[false,"untrusted-buffer"],[false,"malformed"]])test("actual import refusal remains explicit after exact refresh: "+(damaged?"damaged ":"valid ")+kind,async()=>{
 const x=actualImportMessageFixture(damaged),whole=new TextEncoder().encode(raw(reverse));let data=whole;if(kind==="BOM")data=new Uint8Array([239,187,191,...whole]);if(kind==="malformed")data=new Uint8Array([...whole,255]);if(kind==="noncanonical")data=new Uint8Array([32,...whole]);
 const target={files:[new File([data],"selected.json")],value:"selected"};await x.f.chosen({isTrusted:kind!=="untrusted-buffer",target});
 assert.ok(x.$("event").textContent.startsWith("Import refused:"),x.statuses);assert.equal(x.statuses.at(-1),x.$("event").textContent);assert.equal(target.value,"");assert.equal(x.f.pending(),null);assert.equal(x.s.raw,x.original);eq(x.s.writes,[]);assert.equal(x.log.consent,0);assert.equal(x.log.releases,0);assert.deepEqual(Array.from({length:x.s.raw.length},(_,i)=>x.s.raw.charCodeAt(i)),Array.from({length:x.original.length},(_,i)=>x.original.charCodeAt(i)));assert.ok(x.session.leaseHeld);assert.equal(x.session.canRepair,damaged);assert.equal(x.session.writable,!damaged);assert.equal(x.canvas.style.visibility,damaged?"hidden":"visible");
 if(damaged){assert.equal(x.statuses.at(-2),"Inspection unavailable.");assert.equal(x.$("result-scope").textContent,"No saved state available.");assert.ok(x.$("authority").textContent.includes("Stored record refused"));assert.equal(x.$("scene-unavailable").hidden,false);assert.equal(x.log.applied.at(-1),null)}
});
test("actual chooser refusal on damaged journal remains explicit after refresh, without opening file/consent or changing forensic authority",()=>{
 const x=actualImportMessageFixture(true);x.f.chooseFile(false);assert.ok(x.$("event").textContent.startsWith("Import refused:"),x.statuses);assert.equal(x.statuses.at(-2),"Inspection unavailable.");assert.equal(x.log.clicks,0);assert.equal(x.log.consent,0);assert.equal(x.s.raw,x.original);eq(x.s.writes,[]);assert.ok(x.session.leaseHeld&&x.session.canRepair&&!x.session.writable);assert.equal(x.canvas.style.visibility,"hidden");assert.equal(x.log.applied.at(-1),null);
});

test("exact station-instance wrapped OrbitControls connect/disconnect and trusted native cancel preserve native ownership; unrelated document listeners remain untouched",()=>{
 const x=orbitPointerGateFixture(true,true);let unrelated=0;x.doc.addEventListener("pointermove",()=>unrelated++);const wrapped=x.controls._onPointerUp;
 const ownCancel=()=>x.canvas.list("pointercancel").filter(v=>!v.c).map(v=>v.f);
 eq(ownCancel(),[wrapped]);x.emit("pointerdown");assert.ok(x.held.has(1));assert.ok(x.doc.list("pointermove").some(v=>v.f===x.controls._onPointerMove));assert.ok(x.doc.list("pointerup").some(v=>v.f===wrapped));
 const before=x.snapshot();x.emitDocument("pointermove");assert.equal(unrelated,1);eq(x.snapshot(),before);assert.ok(x.held.has(1));
 assert.equal(x.emit("pointercancel",{buttons:0}).stopped,false);assert.equal(x.held.size,0);eq(x.releases,[1]);assert.equal(x.doc.list("pointerup").length,0);assert.equal(x.doc.list("pointermove").length,1);
 x.controls.disconnect();eq(ownCancel(),[]);assert.equal(x.canvas.list("pointerdown").filter(v=>!v.c).length,0);assert.equal(x.doc.list("pointermove").length,1);
 x.controls.connect(x.canvas);eq(ownCancel(),[wrapped]);x.emit("pointerdown");assert.ok(x.held.has(1));x.emit("pointercancel",{buttons:0});assert.equal(x.held.size,0);eq(x.releases,[1,1]);x.controls.disconnect();eq(ownCancel(),[]);assert.equal(x.doc.list("pointermove").length,1);
});

import * as originalOptics from "../public/equipment/10-05/optics.mjs";
test("exact original model, solver, archive, references, interaction and complete historic bytes pinned independently",()=>{
 const files={model:"slicescope-optical.glb",solver:"optics.mjs",archive:"example-capture.json",interactions:"vr-station.json",plan:"reference-plan.json"};
 for(const [k,p] of Object.entries(files))assert.equal(sha(read("public/equipment/10-05/"+p)),SOURCE[k]);
 assert.equal(sha(gz),SOURCE.installed);assert.equal(sha(prior),SOURCE.installedDecoded);assert.equal(JSON.parse(read("public/equipment/10-05/verification.json")).checks.length,12);
 assert.ok(JSON.parse(read("public/equipment/10-05/verification.json")).checks.every(x=>x.pass));assert.equal(sha(JSON.stringify(originalOptics.file(originalOptics.createStation().dispatch("pick")),null,2)+"\n"),SOURCE.archive);
 assert.ok(!app.includes("await import(")&&!app.includes("Math.exp")&&app.includes('verified(base+"reference-plan.json",SOURCE.plan,requireStartup)'));
});
test("all 21,853 original finite synthetic chart inputs match exact deterministic classification and full raster bytes",()=>{
 let count=0;for(let f=-20;f<=100;f+=10)for(let x=-100;x<=100;x+=5)for(let y=-100;y<=100;y+=5){const s={focus:f,x,y},old={focusUm:f,stageXUm:x,stageYUm:y},a=projection(s),b=originalOptics.projection(old);
 eq(a.map(p=>[p.id,p.kind,p.u,p.v,p.inside,p.selectable,p.brightness]),b.map(p=>[p.id,p.kind,p.u,p.v,p.inside,p.selectable,Math.round(175*p.visibility)]));assert.equal(Buffer.compare(Buffer.from(raster(s)),Buffer.from(originalOptics.raster(old))),0);count++}
 assert.equal(count,21853)
});
test("exact four original full raster witnesses, no physical measurement or calibration",()=>{
 for(const [focus,x,y,want] of [[0,0,0,"6c56cd3649d2980305c366006ba4273962b6cca795f5c2f51dcd03c0c3730115"],[40,0,0,"910eb97312f39d9dd6263650809663bb0d5ee23d3250e72495384a5c1332f427"],[80,0,0,"36acfc24093b4bb7762791e8a5e49fa7f4ace7c021e36ecf1583000b2175b4c6"],[80,25,0,"372deb10f07d01bf7d2256e806d11eb0ef1895d41c0994e060a05d50aabaa8ee"]])assert.equal(sha(raster({focus,x,y})),want);
 const selected=add(initial,["pick",null]);eq(m.diagnostic(selected.state).selected,{id:"ETCH-A",pixel:[32,33],nominalX:-40,nominalY:15,nominalPlane:0});
 const h=add(initial,["cycle",null],...Array.from({length:5},()=>["pan-x","5"]),["pick",null]);eq(m.diagnostic(h.state).selected,{id:"ETCH-B",pixel:[44,26],nominalX:45,nominalY:-20,nominalPlane:80});assert.equal(m.diagnostic(h.state).authoritative,false);eq(m.diagnostic(h.state).flags,FLAGS);
 const middle=add(initial,["focus","40"]);assert.equal(m.diagnostic(middle.state).reason,"no-visible-selectable-marker");assert.throws(()=>m.append(middle,"pick",null),/No selectable inert marker/);
});
test("canonical exact journal has only finite input/selected identity, no floating raster/derived coordinates, and refuses altered or foreign schemas",()=>{
 const e=add(initial,["cycle",null],["pan-y","5"],["pick","ETCH-B"]);eq(Object.keys(e.state),["bodyId","phase","revision","focus","x","y","selected"]);assert.equal(e.state.selected,"ETCH-B");assert.deepEqual(m.parse(raw(e)),e);
 for(const bad of [raw(e)+" ", " "+raw(e),raw(e).replace('{"schema":','{"schema":"shadow","schema":'),raw({...e,state:{...e.state,relativeContrast:1}}),raw({...e,state:{...e.state,selected:"ETCH-A"}}),raw({...e,deviceId:"other"})])assert.throws(()=>m.parse(bad));
 for(const [k,v] of [["focus","80.0"],["focus",80],["focus","90.5"],["focus","110"],["pan-x","10"],["cycle","0"],["pick","ETCH-B"],["pick","biological-target"],["unknown",null]])assert.throws(()=>m.append(initial,k,v));
});
test("all journal states terminal and exact capacity leaves original valid export and explicit replacement",()=>{
 let e=initial;for(let n=0;n<JOURNAL_MAX;n++)e=m.append(e,"cycle",null);assert.equal(e.journal.length,JOURNAL_MAX);assert.ok(terminal(e.state));assert.throws(()=>m.append(e,"cycle",null),/capacity/);
 const s=storage(raw(e)),q=storeSession(m,s);assert.ok(q.acquire());assert.throws(()=>q.act("cycle",null));assert.equal(q.exportCurrent(),raw(e));eq(s.writes,[]);
 q.commitImport(q.prepareImport(q.beginImport(),raw(initial),{contextReady:()=>true}),{confirmed:true,contextReady:()=>true});assert.equal(s.raw,raw(initial));assert.equal(s.writes.length,1);
});
function sourceEntries(r){return r.nodes.flatMap(n=>n.children.filter(o=>o.isMesh))}
test("actual historical GPU instance transforms and source original material semantics preserve all exact instances",()=>{
 const q=rig(),src=decodeGLB(model),hist=decodeGLB(prior),sm=sourceEntries(q.source),hm=sourceEntries(q.prior),inst=hm.find(o=>o.isInstancedMesh);
 assert.equal(q.source.nodes.length,83);assert.equal(sm.length,80);assert.equal(q.prior.nodes.length,63);assert.equal(hm.length,63);assert.equal(inst.count,900);assert.equal(hm.reduce((s,o)=>s+(o.isInstancedMesh?o.count:1),0),962);
 assert.ok(sm.every(o=>!o.geometry.attributes.normal&&o.material.isMeshStandardMaterial&&o.material.flatShading));assert.ok(hm.every(o=>o.geometry.attributes.normal));assert.equal(hm.filter(o=>o.material.isMeshBasicMaterial).length,5);
 const readFloat=(i)=>{const a=hist.j.accessors[i],v=hist.j.bufferViews[a.bufferView],c={VEC3:3,VEC4:4}[a.type],view=new DataView(hist.b),start=hist.bin+(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??c*4,out=[];for(let k=0;k<a.count;k++)out.push(Array.from({length:c},(_,t)=>view.getFloat32(start+k*stride+t*4,true)));return out};
 const a=hist.j.nodes[62].extensions.EXT_mesh_gpu_instancing.attributes,trs=readFloat(a.TRANSLATION),ros=readFloat(a.ROTATION),scs=readFloat(a.SCALE),got=new T.Matrix4();for(let i=0;i<900;i++){const want=new T.Matrix4().compose(new T.Vector3(...trs[i]),new T.Quaternion(...ros[i]),new T.Vector3(...scs[i]));inst.getMatrixAt(i,got);want.elements.forEach((x,k)=>assert.equal(got.elements[k],Math.fround(x)))}
 const count=x=>sourceEntries(x).reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1),0);assert.equal(count(q.source),13780);assert.equal(count(q.prior),54020);
 // Source local vertex/index and material arrays are the exact original accessor bytes.
 const gl=src.j,view=new DataView(src.b);
 for(const o of sm){const n=gl.nodes[o.userData.nodeIndex],p=gl.meshes[n.mesh].primitives[o.userData.primitive],mat=gl.materials[p.material],c=mat.pbrMetallicRoughness?.baseColorFactor??[1,1,1,1];eq(o.material.color.toArray(),c.slice(0,3));assert.equal(o.material.opacity,c[3]);for(const [key,attr] of [[p.attributes.POSITION,o.geometry.attributes.position],[p.indices,o.geometry.index]]){if(key===undefined)continue;const a=gl.accessors[key],v=gl.bufferViews[a.bufferView],cs=a.type==="VEC3"?3:1,step=a.componentType===5126?4:2,start=src.bin+(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??cs*step;for(let i=0;i<a.count;i++)for(let j=0;j<cs;j++){const x=start+i*stride+j*step;assert.equal(attr.array[i*cs+j],step===4?view.getFloat32(x,true):view.getUint16(x,true))}}}
});
test("same original inert coupon and authored groups change only exact virtual nominal transforms; source/historical comparison remains stationary",()=>{
 const q=rig(),e=add(initial,["focus","80"],...Array.from({length:5},()=>["pan-x","5"]),["pan-y","-5"]);assert.equal(q.metrics(),null);q.apply(initial.state);const before=q.metrics();
 q.apply(e.state);const after=q.metrics();for(const k of ["sourceBodyUUID","historyBodyUUID","couponUUID","sourceNodes","couponLocal","historyBox"])eq(before[k],after[k]);
 eq(after.focusLocal,[0,.285+80e-6,.061]);eq(after.chartLocal,[-25*1e-6,.174,.061+5*1e-6]);eq(after.couponWorld,[-25*1e-6,.174+.011,.061+5*1e-6]);assert.ok(after.sourceStationaryExceptAuthoredGroups&&after.historyTransformStable&&!after.physicalAction);
 q.setMode("source");let a=q.metrics();eq(a.focusLocal,before.focusLocal);eq(a.chartLocal,before.chartLocal);assert.ok(a.sourceBodyVisible&&!a.historyBodyVisible);
 q.setMode("prior");a=q.metrics();assert.ok(!a.sourceBodyVisible&&a.historyBodyVisible);eq(a.historyBox,before.historyBox);eq(a.focusLocal,before.focusLocal);q.setMode("refined");eq(q.metrics().chartLocal,after.chartLocal);
 q.apply(null);assert.equal(q.metrics(),null);assert.equal(q.target("Focus_dial"),null);assert.equal(q.firstHit(new T.Raycaster()),null);assert.equal(q.root.visible,false);q.apply(initial.state);eq(q.metrics().focusLocal,before.focusLocal);eq(q.metrics().chartLocal,before.chartLocal);assert.equal(q.metrics().couponUUID,before.couponUUID);
});
function worldVertexClip(q,c){let lo=[Infinity,Infinity],hi=[-Infinity,-Infinity],clipped=0,bodyClipped=0,count=0;const v=new T.Vector3(),m=new T.Matrix4();for(const o of sourceEntries(q)){const p=o.geometry.attributes.position;for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){if(o.isInstancedMesh)o.getMatrixAt(k,m);else m.identity();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m).applyMatrix4(o.matrixWorld).project(c);lo=[Math.min(lo[0],v.x),Math.min(lo[1],v.y)];hi=[Math.max(hi[0],v.x),Math.max(hi[1],v.y)];if(Math.abs(v.x)>1||Math.abs(v.y)>1){clipped++;if(!o.isInstancedMesh)bodyClipped++}count++}}}return{lo,hi,clipped,bodyClipped,count}}
test("common whole and top views contain all true source and 900 historical instance geometry; explicit fixed body crop",()=>{
 const q=rig();q.apply(initial.state);for(const view of ["whole","body","front","rear","side","top"]){const c=cam(view),a=worldVertexClip(q.source,c),b=worldVertexClip(q.prior,c);assert.equal(a.count,6968);assert.equal(b.count,126716);assert.equal(a.clipped,0);assert.equal(b.bodyClipped,0);
  if(["whole","side","top"].includes(view))assert.equal(b.clipped,0);else assert.ok(b.clipped>0)}
});
test("actual original named three true nearest source rays have robust visible pixels, exact source-only control mapping; passive/history no action",()=>{
 const q=rig();q.apply(initial.state);
 for(const [name,view,act] of [["Focus_dial","console","cycle"],["Stage_home_key","console","home"],["Etched_reference_coupon","chart","pick"],["Objective_outer","objective",null]]){const c=cam(view),t=q.target(name).project(c);for(const dy of [-.35,0,.35])for(const dx of [-.35,0,.35]){const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(t.x+dx/800,t.y+dy/600),c);const h=q.firstHit(ray);assert.equal(h?.sourceNode,name);assert.equal(h?.action,act);assert.equal(h?.passive,act===null);assert.ok(h.source&&!h.authored)}
  q.setMode("source");const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(t.x,t.y),c);const h=q.firstHit(ray);assert.equal(h.sourceNode,name);assert.equal(h.action,null);assert.equal(h.passive,true);q.setMode("refined")}
 q.setMode("prior");const c=cam("whole");const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(.04,.12),c);const h=q.firstHit(ray);if(h){assert.equal(h.action,null);assert.equal(h.source,false);assert.equal(h.passive,true)}
 eq(SOURCE_ACTIONS,{Focus_dial:"cycle",Etched_reference_coupon:"pick",Stage_home_key:"home"});
});

test("actual native paired source action requires exact same original nearest node/primitive/origin/action and current raw",()=>{
 for(const mutation of [{sourceNode:"Focus_dial",nodeIndex:80,action:"cycle"},{primitive:1},{origin:"historical-documentary-source"},{action:"home"}]){
  const x=pointerFixture();x.log.hit={action:"pick",sourceNode:"Etched_reference_coupon",nodeIndex:49,primitive:0,origin:"original-documentary-source"};x.e("pointerdown");assert.ok(x.f.press());Object.assign(x.log.hit,mutation);x.e("pointerup");eq(x.log.hits,[]);eq(x.s.writes,[])
 }
 const y=pointerFixture();y.log.hit={action:"pick",sourceNode:"Etched_reference_coupon",nodeIndex:49,primitive:0,origin:"original-documentary-source"};y.e("pointerdown");y.q.act("cycle",null);const changed=y.s.raw;y.e("pointerup");eq(y.log.hits,[]);assert.equal(y.s.raw,changed);assert.equal(y.s.writes.length,1);
 const x=pointerFixture();x.log.hit={action:"pick",sourceNode:"Etched_reference_coupon",nodeIndex:49,primitive:0,origin:"original-documentary-source"};x.e("pointerdown");x.e("pointerup");assert.equal(x.log.hits.length,1);assert.equal(x.log.hits[0].h.action,"pick");eq(x.s.writes,[]);
});
test("actual source hit handler invokes only exact known original named schematic action, otherwise truthful passive or refused",()=>{
 const code=extract("function doHit(","function onLoss("),log={actions:[],status:[],inspect:[],tag:0},mode="refined",sourceHit={name:"Original dry coupon",sourceNode:"Etched_reference_coupon",nodeIndex:49,primitive:0,origin:"original-documentary-source",source:true,authored:false,passive:false,action:"pick",value:null,point:[0,.186,.065]};
 const f=new Function("log","SOURCE_ACTIONS",`let mode="refined",lastInput=null;const observedKnown=()=>true,liveContext=()=>true,act=(...x)=>{log.actions.push(x);return true},report=x=>log.status.push(x),tag=()=>log.tag++,$=()=>({set textContent(x){log.inspect.push(x)}}); ${code};return{doHit,mode:x=>mode=x,last:()=>lastInput};`)(log,SOURCE_ACTIONS);
 assert.equal(f.doHit(sourceHit,"Trusted native pointer"),true);assert.equal(log.actions.length,1);eq(log.actions[0],["pick",null,"Trusted native pointer",sourceHit]);
 for(const h of [{...sourceHit,source:false},{...sourceHit,origin:"historical-documentary-source"},{...sourceHit,sourceNode:"Objective_outer"},{...sourceHit,action:"home"},{...sourceHit,value:"ETCH-A"}])assert.equal(f.doHit(h,"test"),false);
 assert.equal(log.actions.length,1);f.mode("source");assert.equal(f.doHit(sourceHit,"test"),false);assert.equal(log.actions.length,1);
 f.doHit({...sourceHit,action:null,passive:true},"Trusted native pointer");assert.equal(f.last().type,"inspect");assert.equal(f.last().sourceNode,"Etched_reference_coupon");assert.equal(log.tag,1);
});
test("actual extracted chart renderer is precisely the original finite synthetic raster, visible exact marker report and compact/intermediate/wide geometry",()=>{
 const s=add(initial,["cycle",null],["pan-x","5"],["pick","ETCH-B"]).state,d=m.diagnostic(s),nodes=new Map(),pixels=[],widths=new Map();
 const elem=(tag="div")=>({tag,attrs:{},dataset:{},style:{},children:[],textContent:"",append(x){this.children.push(x)},replaceChildren(){this.children=[]},setAttribute(k,v){this.attrs[k]=String(v)},getBoundingClientRect(){return{width:widths.get(this.id)??355}}});
 const $=id=>{if(!nodes.has(id)){const q=elem();q.id=id;nodes.set(id,q)}return nodes.get(id)};
 const document={createElementNS:(ns,tag)=>elem(tag),createElement:tag=>{if(tag!=="canvas")return elem(tag);const o={width:0,height:0,getContext:k=>{assert.equal(k,"2d");return{createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(image,x,y){eq([x,y],[0,0]);pixels.push(image.data)} }},toDataURL:()=> "data:image/png;base64,EXACT_TEST_PLACEHOLDER"};return o}};
 const draw=new Function("$","document","GRID","MARKERS","BRIGHTNESS","raster","machine",`const svgNS="http://www.w3.org/2000/svg";${extract("function chart(","function updateDisabled(")};return drawCharts;`)($,document,GRID,MARKERS,BRIGHTNESS,raster,m);
 for(const width of [355,541,900]){widths.set("panel-plot",width);widths.set("network-plot",width);draw(s,d);const a=$("panel-plot"),b=$("network-plot");assert.equal(a.dataset.rasterWidth,"81");assert.equal(a.dataset.rasterHeight,"61");eq(JSON.parse(a.dataset.markers),d.markers);eq(JSON.parse(b.dataset.brightness),d.markers.map(x=>[x.id,x.brightness]));assert.equal(a.dataset.selected,"ETCH-B");assert.equal(b.dataset.selected,"ETCH-B");
  const expected=raster(s),rgb=pixels.at(-1);for(let i=0;i<expected.length;i++)eq(Array.from(rgb.subarray(i*4,i*4+4)),[expected[i],expected[i],expected[i],255]);
  const W=width<=540?360:720,font=width<=540?15:width<=720?17:13;for(const [plot,h] of [[a,322],[b,310]]){eq(plot.attrs.viewBox,`0 0 ${W} ${h}`);for(const t of plot.children.filter(x=>x.tag==="text")){assert.equal(t.style.fontSize,font+"px");assert.ok(+t.attrs.x>=0&&+t.attrs.x<=W&&+t.attrs.y>=0&&+t.attrs.y<=h);assert.ok(!/physical control|cell target|tissue/i.test(t.textContent))}}
  const im=a.children.find(x=>x.tag==="image");eq([+im.attrs.width,+im.attrs.height],[215*81/61,215]);assert.equal(im.attrs.href,"data:image/png;base64,EXACT_TEST_PLACEHOLDER");assert.equal($("branch-rows").children.length,2);
 }
});

test("actual extracted passive source labels use exact genuine canvas-owned nearest original geometry and no historical/unknown display",()=>{
 const q=rig();q.apply(initial.state);const layer={children:[],replaceChildren(){this.children=[]},append(...x){this.children.push(...x)}},dims={width:1600,height:1200},canvas={getBoundingClientRect:()=>({left:11,top:7,width:dims.width,height:dims.height})},mock={known:true,live:true,labels:true,mode:"refined",view:"console",covered:false,xr:false};
 const elem=()=>({className:"",style:{},dataset:{},textContent:"",getBoundingClientRect(){return{width:this.textContent.length*7+10,height:22}}});
 const document={createElement:elem,elementFromPoint:()=>mock.covered?{}:canvas},$=()=>layer;let camera=cam("console");const c=()=>{const p=VIEWS[mock.view];camera=new T.OrthographicCamera(-p.w/2,p.w/2,p.w*dims.height/(2*dims.width),-p.w*dims.height/(2*dims.width),.00004,25);camera.position.fromArray(p.p);camera.lookAt(new T.Vector3(...p.t));camera.updateMatrixWorld(true);return camera};
 const f=new Function("$","document","canvas","rig","mock","getCamera","T","let labelsEnabled,mode,view,xrSession,camera;const known=()=>mock.known,liveContext=()=>mock.live,rayAt=(x,y)=>{const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height),camera);return rig.firstHit(ray)};"+extract("const LABEL_VIEWS=","function frame(")+";return()=>{labelsEnabled=mock.labels;mode=mock.mode;view=mock.view;xrSession=mock.xr;camera=getCamera();syncSourceLabels()};")($,document,canvas,q,mock,c,T);
 for(const [width,height] of [[1600,1200],[355,320]]){dims.width=width;dims.height=height;
  for(const [view,names] of [["console",["Focus_dial","Stage_home_key"]],["chart",["Etched_reference_coupon"]],["objective",["Objective_outer"]],["camera",["Camera_shallow_fin_13"]],["whole",[]]]){mock.view=view;f();const badges=layer.children.filter(o=>o.className==="source-badge");eq(badges.map(o=>o.dataset.sourceNode),names);
   const r=badges.map(o=>{const x=parseFloat(o.style.left),y=parseFloat(o.style.top),b=o.getBoundingClientRect();assert.ok(x>=3&&y>=3&&x+b.width<=width-3&&y+b.height<=height-3);return{x,y,w:b.width,h:b.height}});
   if(r.length===2)assert.ok(r[0].x+r[0].w<=r[1].x||r[1].x+r[1].w<=r[0].x||r[0].y+r[0].h<=r[1].y||r[1].y+r[1].h<=r[0].y)
  }
 }
 mock.view="console";for(const [k,v] of [["covered",true],["known",false],["live",false],["labels",false],["mode","prior"],["mode","source"],["xr",true]]){const old=mock[k];mock[k]=v;f();eq(layer.children,[]);mock[k]=old}
 assert.ok(app.includes('pointerEvents:getComputedStyle(o).pointerEvents'));assert.ok(read("public/equipment-prototypes/10-05/current/station.css").toString().includes("#source-labels{position:absolute;inset:0;pointer-events:none"));
});

test("actual canonical export and separate nonauthoritative inert report, no old archive export or stale physical handoff",()=>{
 const f=seed=>{const s=storage(seed),q=storeSession(m,s);assert.ok(q.acquire());const log={files:[],status:[]},src=extract("function exportFile(","function askConsent(");
 const run=new Function("session","machine","forensicBytes","log",'const observeRaw=()=>session.verifyCurrent(),known=()=>!session.unknown,liveContext=()=>true,state=()=>session.envelope.state,pretty=x=>JSON.stringify(x,null,2)+String.fromCharCode(10),download=(bytes,name,type)=>log.files.push({bytes,name,type}),report=x=>log.status.push(x),refresh=()=>{};'+src+';return exportFile')(q,m,forensicBytes,log);return{s,q,log,run}};
 const e=add(initial,["cycle",null],["pan-x","5"],["pick","ETCH-B"]),x=f(raw(e));x.run("session");x.run("report");assert.equal(x.log.files.length,2);assert.equal(x.log.files[0].bytes,raw(e));eq(JSON.parse(x.log.files[1].bytes),evaluate(e.state));assert.equal(x.log.files[1].name,"10-05-inert-chart-report.json");assert.equal(JSON.parse(x.log.files[1].bytes).authoritative,false);assert.notEqual(x.log.files[1].bytes,fixture.toString());x.run("archive");assert.equal(x.log.files.length,2);x.s.setRaw(raw(reverse));x.run("session");assert.equal(x.log.files.length,2);assert.ok(x.q.unknown&&!x.q.leaseHeld);assert.equal(x.s.writes.length,0);
 const damaged="A\0\ud800B\udc00\r\n",bad=f(damaged);bad.run("forensic");eq([...bad.log.files[0].bytes],[65,0,0,0,0,216,66,0,0,220,13,0,10,0]);bad.run("report");assert.equal(bad.log.files.length,1);assert.equal(bad.s.raw,damaged);assert.equal(bad.s.writes.length,0)
});
test("actual source hit plus action with genuine source ray, exact persisted one event and original same dummy body",()=>{
 const s=storage(raw(initial)),session=storeSession(m,s);assert.ok(session.acquire());const q=rig();q.apply(initial.state);const before=q.metrics(),log={status:[],redraw:0,inspect:[]},code=extract("function act(","// Passive, genuine projected source annotations")+extract("function doHit(","function onLoss(");
 const f=new Function("session","rig","log","KEY_BODY","SOURCE_ACTIONS",'let operatorEpoch=0,pointerDown=null,lastInput=null,mode="refined",consentPending=null;const observedKnown=()=>session.verifyCurrent()&&!session.unknown,liveContext=()=>true,report=x=>log.status.push(x),refresh=()=>{rig.apply(session.envelope.state);log.redraw++},tag=()=>{},$=()=>({set textContent(x){log.inspect.push(x)}});'+code+';return{doHit,act,last:()=>lastInput,mode:n=>{mode=n;rig.setMode(n)}};')(session,q,log,KEY_BODY,SOURCE_ACTIONS);
 function hit(name,view){const c=cam(view),p=q.target(name).project(c),r=new T.Raycaster();r.setFromCamera(new T.Vector2(p.x,p.y),c);return q.firstHit(r)}
 assert.equal(f.doHit(hit("Focus_dial","console"),"Trusted native pointer"),true);assert.equal(session.envelope.state.focus,80);eq(session.envelope.journal,[{seq:1,type:"cycle",payload:null}]);assert.equal(s.writes.length,1);assert.equal(f.last().sourceNode,"Focus_dial");
 assert.equal(f.doHit(hit("Etched_reference_coupon","chart"),"Trusted native pointer"),true);assert.equal(session.envelope.state.selected,"ETCH-B");assert.equal(s.writes.length,2);assert.equal(f.last().sourceNode,"Etched_reference_coupon");
 assert.ok(f.act("pan-x","5"));assert.equal(s.writes.length,3);assert.equal(session.envelope.state.selected,null);assert.ok(f.doHit(hit("Stage_home_key","console"),"Trusted native pointer"));assert.equal(s.writes.length,4);assert.equal(session.envelope.state.x,0);
 eq(q.metrics().couponUUID,before.couponUUID);eq(q.metrics().sourceBodyUUID,before.sourceBodyUUID);assert.ok(q.metrics().sourceStationaryExceptAuthoredGroups&&q.metrics().historyTransformStable);
 f.mode("source");assert.equal(f.doHit(hit("Focus_dial","console"),"Trusted native pointer"),false);assert.equal(s.writes.length,4);assert.equal(f.last().type,"inspect");
 f.mode("refined");session.release();assert.equal(f.doHit(hit("Focus_dial","console"),"Trusted native pointer"),false);assert.equal(s.writes.length,4);
});

function exactNativeViewportFixture(){
 const q=rig(),s=storage(raw(initial)),session=storeSession(m,s);assert.ok(session.acquire());q.apply(session.envelope.state);
 const rect={left:13,top:7,width:1600,height:1200},log={status:[],inspect:[],draws:0},canvas={width:1600,height:1200,get clientWidth(){return rect.width},get clientHeight(){return rect.height},getBoundingClientRect(){return {...rect,right:rect.left+rect.width,bottom:rect.top+rect.height}}};
 const document={elementFromPoint:()=>canvas},camera=new T.OrthographicCamera(),controls={target:new T.Vector3(),update(){camera.lookAt(this.target);camera.updateMatrixWorld(true)}},renderer={getPixelRatio:()=>1,setSize(w,h){canvas.width=w;canvas.height=h}};
 const code=extract("function act(","// Passive, genuine projected source annotations")+extract("function resize(","function setMode(")+extract("function pointerRect(","function onLoss(");
 const f=new Function("T","VIEWS","KEY_BODY","SOURCE_ACTIONS","rig","session","canvas","camera","controls","renderer","document","log",'let pointerDown=null,operatorEpoch=0,mode="refined",view="whole",consentPending=null,xrSession=null,lastInput=null;const observedKnown=()=>session.verifyCurrent()&&!session.unknown,liveContext=()=>true,report=x=>log.status.push(x),refresh=()=>rig.apply(session.envelope.state),tag=()=>{},syncSourceLabels=()=>{},updateDisabled=()=>{},requestDraw=()=>log.draws++,$=()=>({set textContent(v){log.inspect.push(v)}});'+code+';return{setView,resize,armPointer,movePointer,releasePointer,rayAt,peek:()=>({view,epoch:operatorEpoch,press:pointerDown,last:lastInput}),samePointerSemantic,pointerSemantic};')(T,VIEWS,KEY_BODY,SOURCE_ACTIONS,q,session,canvas,camera,controls,renderer,document,log);
 f.setView("console");const r=canvas.getBoundingClientRect(),p=q.target("Focus_dial").project(camera),xy=[r.left+(p.x+1)*r.width/2,r.top+(1-p.y)*r.height/2];
 const event=(buttons,pt=xy,extra={})=>({isTrusted:true,isPrimary:true,button:0,buttons,pointerType:"mouse",pointerId:1,clientX:pt[0],clientY:pt[1],target:canvas,currentTarget:canvas,...extra});
 return{q,s,session,rect,canvas,camera,controls,log,f,event,xy};
}
test("actual original Focus_dial native-shaped click binds real viewport; accepted view ABA, same accepted pose reset, observed CSS/backing/projection ABA permanently retire it",()=>{
 for(const k of ["explicit-view-ABA","same-view-reset","CSS-resize-ABA","zero-viewport-ABA","CSS-position-ABA","backing-repair","projection-repair","unchanged-resize","tiny-same-target-motion"]){
  const x=exactNativeViewportFixture(),h=x.f.rayAt(...x.xy),body=x.q.metrics();assert.equal(h.sourceNode,"Focus_dial");assert.equal(h.action,"cycle");x.f.armPointer(x.event(1));assert.equal(x.f.peek().press.hit.nodeIndex,80);
  if(k==="explicit-view-ABA"){x.f.setView("chart");assert.equal(x.f.peek().press,null);x.f.setView("console")}
  if(k==="same-view-reset")x.f.setView("console");
  if(k==="CSS-resize-ABA"){x.rect.width=1200;x.rect.height=900;x.f.resize();assert.equal(x.f.peek().press,null);x.rect.width=1600;x.rect.height=1200;x.f.resize()}
  if(k==="zero-viewport-ABA"){x.rect.width=0;x.f.resize();assert.equal(x.f.peek().press,null);x.rect.width=1600;x.f.resize()}
  if(k==="CSS-position-ABA"){x.rect.left+=20;x.f.resize();assert.equal(x.f.peek().press,null);x.rect.left-=20;x.f.resize()}
  if(k==="backing-repair"){x.canvas.width=1599;x.f.resize();assert.equal(x.canvas.width,1600)}
  if(k==="projection-repair"){x.camera.right+=.01;x.camera.updateProjectionMatrix();x.f.resize()}
  if(k==="unchanged-resize"){x.f.resize();assert.ok(x.f.peek().press)}
  if(k==="tiny-same-target-motion"){
   // Camera orientation is not part of the viewport witness. A genuine tiny
   // movement on the same original mesh is allowed with the same projection.
   x.camera.position.x+=.00001;x.controls.update();x.f.movePointer(x.event(1,[x.xy[0]+1,x.xy[1]],{button:-1}));assert.ok(x.f.peek().press);
  }
  const p=k==="tiny-same-target-motion"?[x.xy[0]+1,x.xy[1]]:x.xy;assert.equal(x.f.rayAt(...p)?.sourceNode,"Focus_dial");x.f.releasePointer(x.event(0,p));assert.equal(x.f.peek().press,null);
  const positive=["unchanged-resize","tiny-same-target-motion"].includes(k);assert.equal(x.s.writes.length,positive?1:0,k);assert.equal(x.session.envelope.state.focus,positive?80:0,k);assert.equal(x.session.envelope.journal.length,positive?1:0,k);assert.equal(x.q.metrics().couponUUID,body.couponUUID);assert.ok(x.q.metrics().sourceStationaryExceptAuthoredGroups&&x.q.metrics().historyTransformStable);
 }
});
test("actual original adjacent dial-action to passive token boundary, passive-to-action and same passive tiny source click preserve exact semantics",()=>{
 const x=exactNativeViewportFixture(),p=[x.xy[0]-31,x.xy[1]-95],q=[p[0],p[1]+2],h=x.f.rayAt(...p),v=x.f.rayAt(...q);
 assert.equal(h.sourceNode,"Focus_dial");assert.equal(h.nodeIndex,80);assert.equal(h.action,"cycle");assert.equal(v.sourceNode,"Focus_dial_token");assert.equal(v.nodeIndex,81);assert.equal(v.action,null);
 for(const [down,up] of [[p,q],[q,p]]){x.f.armPointer(x.event(1,down));assert.ok(x.f.peek().press);x.f.releasePointer(x.event(0,up));assert.equal(x.f.peek().last,null);eq(x.s.writes,[]);eq(x.log.inspect,[]);assert.equal(x.s.raw,raw(initial))}
 x.f.armPointer(x.event(1,q));x.f.releasePointer(x.event(0,q));assert.equal(x.f.peek().last.type,"inspect");assert.equal(x.f.peek().last.sourceNode,"Focus_dial_token");eq(x.s.writes,[]);
 x.f.armPointer(x.event(1,p));x.f.releasePointer(x.event(0,p));assert.equal(x.session.envelope.state.focus,80);assert.equal(x.s.writes.length,1);
});
test("semantic equality includes passive source, source node/primitive and exact historical instance identity, honest null-to-null only",()=>{
 const x=exactNativeViewportFixture(),f=x.f,h={sourceNode:"historical.node.62",nodeIndex:62,primitive:0,origin:"historical-documentary-source",source:false,passive:true,action:null,value:null,instance:123};const a=f.pointerSemantic(h);
 assert.ok(f.samePointerSemantic(a,f.pointerSemantic({...h,point:[2,3,4]})));for(const p of [{instance:124},{nodeIndex:61},{primitive:1},{sourceNode:"other"},{origin:"original-documentary-source"},{source:true},{passive:false},{action:"pick"},{value:"ETCH-A"}])assert.equal(f.samePointerSemantic(a,f.pointerSemantic({...h,...p})),false);
 assert.equal(f.samePointerSemantic(null,a),false);assert.equal(f.samePointerSemantic(a,null),false);assert.equal(f.samePointerSemantic(null,null),true);
 f.setView("whole");const p=[x.rect.left+2,x.rect.top+2];assert.equal(f.rayAt(...p),null);f.armPointer(x.event(1,p));f.releasePointer(x.event(0,p));assert.equal(x.log.status.at(-1),"No visible documentary surface");eq(x.s.writes,[]);assert.equal(f.peek().last,null);
});
