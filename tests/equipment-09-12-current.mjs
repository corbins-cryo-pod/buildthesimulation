import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {gunzipSync} from "node:zlib";import {createHash} from "node:crypto";import * as T from "../public/vendor/three/three.module.js";
import {SOURCE,FLAGS,DEVICE,SCHEMA,KEY_BODY,JOURNAL_MAX,NODES,SCALES,makeStation,terminal,evaluate} from "../public/equipment-prototypes/09-12/current/state.mjs";
import {KEY,storeSession,forensicBytes,canonicalUTF8,installContextGate,acquireLease,verified,digest} from "../public/equipment-prototypes/09-12/current/session.mjs";
import {decodeGLB,buildRig,VIEWS,HISTORY_TRANSLATION,PART_LABELS} from "../public/equipment-prototypes/09-12/current/rig.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url)),sha=x=>createHash("sha256").update(x).digest("hex"),raw=JSON.stringify,eq=(a,b)=>assert.deepEqual(a,b),near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<=e,a+" vs "+b),app=read("public/equipment-prototypes/09-12/current/app.mjs").toString();
const model=read("public/equipment/09-12/cell-fixture.glb"),gz=read("public/simulations/crystal-palace/working-models/09-12.glb.gz"),prior=gunzipSync(gz),fixture=read("public/equipment/09-12/example-boundary.json"),m=makeStation();
const initial=m.make(),add=(e,...actions)=>actions.reduce((r,x)=>m.append(r,...x),e),done=add(initial,["factor","2"]),unequal=add(initial,["length","4"],["area","2"]),reverse=add(initial,["toggle-symbol","B"]),idleDone=add(initial,["length","0"]);
function storage(seed=null){let value=seed;const q={reads:0,writes:[],denyRead:false,denyWrite:false,badReadback:false,getItem(){q.reads++;if(q.denyRead)throw Error("denied native storage read");return value},setItem(k,v){if(q.denyWrite)throw new DOMException("targeted storage fault","QuotaExceededError");q.writes.push(v);value=q.badReadback?"bad readback":v},setRaw(v){value=v},get raw(){return value}};return q}
const rig=()=>buildRig(T,model,prior),visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};
function cam(v){const q=VIEWS[v],c=new T.OrthographicCamera(-q.w/2,q.w/2,q.w*3/8,-q.w*3/8,.00004,25);c.position.fromArray(q.p);c.lookAt(new T.Vector3(...q.t));c.updateMatrixWorld(true);return c}
function extract(name,next){const a=app.indexOf(name),b=app.indexOf(next,a+name.length);assert.ok(a>=0&&b>a,name+" / "+next);return app.slice(a,b)}
test("exact cached/raw first acquisition and restore refuse peer change without silent adoption",()=>{
 for(const peer of [raw(reverse),null]){const s=storage(raw(initial)),q=storeSession(m,s);s.setRaw(peer);assert.equal(q.acquire(),false);assert.equal(q.unknown,true);assert.equal(q.leaseHeld,false);assert.equal(s.writes.length,0);assert.throws(()=>q.exportCurrent())}
 const s=storage(raw(initial)),q=storeSession(m,s);assert.ok(q.acquire());q.lose();s.setRaw(raw(reverse));assert.equal(q.restore(),false);assert.equal(q.unknown,true);assert.equal(s.writes.length,0);
});
test("native quota and uncertain write readback fail closed, preserve exact prior on refusal",()=>{
 const s=storage(raw(initial)),q=storeSession(m,s);assert.ok(q.acquire());s.denyWrite=true;assert.throws(()=>q.act("toggle-symbol","A"));assert.equal(s.raw,raw(initial));assert.equal(q.writable,false);assert.equal(q.unknown,false);assert.equal(q.exportCurrent(),raw(initial));
 const t=storage(raw(initial)),z=storeSession(m,t);assert.ok(z.acquire());t.badReadback=true;assert.throws(()=>z.act("toggle-symbol","A"));assert.equal(z.unknown,true);assert.equal(z.canExport,false);assert.equal(z.leaseHeld,false);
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
 const f=new Function("session","known","window","counter","diag","KEY_BODY","bootReady",`let departed=false,bootComplete=bootReady,bootInvalidated=false,consentPending={},lastInput={cached:true};const liveContext=()=>true,state=()=>session.envelope.state;const withdraw=(s,release)=>{counter.withdraw++;counter.hidden=true;if(release)counter.release++;consentPending=null;lastInput=null};const machine=diag,rig={metrics:()=>({bodyId:KEY_BODY}),target:()=>({})},sceneAudit=()=>({cached:true}),project=()=>({cached:true}),rayAt=()=>({cached:true});${src};return window.abstractCellInspection;`)(q,known,w,counter,m,KEY_BODY,bootReady);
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
 assert.ok(app.includes("await Promise.all([verified(base+"));assert.ok(!app.includes("await import(")&&!app.includes("source.createStation")&&!app.includes("export-archive"));assert.ok(app.includes('source.byteLength!==7095'));assert.ok(app.includes("installedHash!==SOURCE.installedDecoded")&&app.includes("requireStartup()"));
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
test("actual abstract-board context loss/restoration handlers keep exact saved math and never issue a false process or hold event",()=>{
 for(const peer of [false,true]){const s=storage(raw(done)),q=storeSession(m,s);assert.ok(q.acquire());let nativeLost=false,accepted=null;const log={clear:0,withdraw:[],refresh:0,resize:0,report:[]},renderer={getContext:()=>({isContextLost:()=>nativeLost})},contextGate={accepted:e=>e===accepted};const source=extract("function onLoss(","async function startXR(");
  const f=new Function("session","contextGate","renderer","log",`let contextReady=true,operatorEpoch=1,lastInput={},pointerDown={},diagnostic={};const observeRaw=()=>session.verifyCurrent(),closeConsent=()=>log.clear++,withdraw=(msg,release)=>{log.withdraw.push({msg,release});if(release)session.release()},resize=()=>log.resize++,refresh=()=>log.refresh++,report=s=>log.report.push(s);${source};return {onLoss,onRestore,context:()=>contextReady};`)(q,contextGate,renderer,log);const e={preventDefault(){this.prevented=true}};f.onLoss(e);assert.equal(f.context(),true);assert.equal(s.writes.length,0);nativeLost=true;accepted=e;f.onLoss(e);assert.equal(e.prevented,true);assert.equal(f.context(),false);assert.equal(q.writable,false);assert.equal(q.leaseHeld,true);assert.equal(s.raw,raw(done));assert.equal(s.writes.length,0);assert.equal(q.envelope.state.factor,2);if(peer)s.setRaw(raw(reverse));nativeLost=false;accepted={};f.onRestore(accepted);if(peer){assert.ok(q.unknown&&!q.leaseHeld&&!q.writable);assert.equal(log.refresh,0);assert.equal(s.raw,raw(reverse))}else{assert.ok(q.writable&&q.leaseHeld);assert.equal(log.refresh,1);assert.equal(s.raw,raw(done))}assert.equal(s.writes.length,0)}
});
function earlyBootFixture(waitAt,{seed=raw(initial),accessorDenied=false,readDenied=false,bindDrift=false}={}){
 const s=storage(seed),foreign=storage("foreign"),log={global:0,foreign:0,denied:accessorDenied,verified:0,fontLoad:0,fontReady:0,sourceBlob:0,revoke:0,session:0,setup:0,lease:0,observations:0,reveal:0,withdraw:[],report:[],release:0},window={};s.denyRead=readDenied;
 let unblock,ready;const pause=new Promise(r=>unblock=r),reached=new Promise(r=>ready=r);
 const stop=stage=>{if(waitAt!==stage)return Promise.resolve();ready();return pause};
 const document={fonts:{async load(){log.fontLoad++;await stop("font-load")},get ready(){log.fontReady++;return stop("font-ready")}},documentElement:{dataset:{theme:"light"}}};
 const scope={get localStorage(){log.global++;if(log.denied)throw Error("controlled global accessor denial");return s},get sessionStorage(){log.foreign++;return foreign}};
 const originals={"cell-fixture.glb":model,"station.mjs":read("public/equipment/09-12/station.mjs"),"example-boundary.json":fixture,"vr-station.json":read("public/equipment/09-12/vr-station.json"),"09-12.glb.gz":gz};
 const verified=async (url,expected,admit)=>{admit();log.verified++;const b=originals[url.split("/").at(-1)];await stop("source");admit();assert.equal(sha(b),expected);admit();return b};
 const sourceURL={createObjectURL(){log.sourceBlob++;throw Error("Unexpected source module execution")},revokeObjectURL(){log.revoke++}};
 const capture=extract("function retireStartup(","captureStorageAreas();\nwindow.addEventListener("),pagehide=extract("function onPageHide(","window.addEventListener(\"pagehide\""),init=extract("async function init(){","\nupdateDisabled();");
 const actual=new Function("scope","window","document","log","verified","digest","URL","SOURCE","KEY","makeStation","storeActual","bindDrift","s","stop","rawB", `with(scope){let localArea=null,sessionArea=null,storage=null,bootInvalidated=false,bootRawKnown=false,bootRaw=null,bootComplete=false,bootFailure="",session=null,machine=null,departed=false,raf=0,renderer=null,sourceReady=false,contextReady=false;const base="/equipment/09-12/",storeSession=(...a)=>{log.session++;if(bindDrift)s.setRaw(rawB);return storeActual(...a)},setupScene=()=>log.setup++,bindLease=async()=>{log.lease++;const ok=session.acquire();await stop("lease");return ok},observeRaw=()=>{log.observations++;return session.verifyCurrent()},known=()=>bootComplete&&!!session&&!session.unknown,liveContext=()=>bootComplete,setView=()=>log.reveal++,theme=()=>log.reveal++,refresh=()=>log.reveal++,report=x=>log.report.push(x),withdraw=(...x)=>{log.withdraw.push(x);if(x[1]){log.release++;session?.release()}}; ${capture};${pagehide};${init};captureStorageAreas();return {init,onStorage,onPageHide,inspect:()=>({bootInvalidated,bootComplete,bootRawKnown,bootRaw,departed,session,storage})};}`)(scope,window,document,log,verified,async b=>{await stop("historical-digest");return sha(Buffer.from(b))},sourceURL,SOURCE,KEY,makeStation,storeSession,bindDrift,s,stop,raw(reverse));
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

test("exact original documentary source/reference bytes pinned; original model never executed by new board",()=>{
 assert.equal(sha(model),SOURCE.model);assert.equal(sha(gz),SOURCE.installed);assert.equal(sha(prior),SOURCE.installedDecoded);assert.equal(sha(fixture),SOURCE.archive);assert.equal(sha(read("public/equipment/09-12/station.mjs")),SOURCE.solver);assert.equal(sha(read("public/equipment/09-12/vr-station.json")),SOURCE.interactions);
 assert.ok(!app.includes("await import(")&&!app.includes("toGamryEisConfig")&&!app.includes("gamry-adapter")&&!app.includes("projectPose("));assert.ok(app.includes('source.byteLength!==7095'));
 const html=read("public/equipment-prototypes/09-12/current/index.html").toString();assert.ok(!html.includes("data-act=\"toggleWE")&&!html.includes("data-act=\"toggleLift")&&!html.includes("example-boundary.json")&&!html.includes("gamry-adapter"));assert.ok(!html.includes("id=\"export-archive\""));
});
test("exhaustive 384 abstract discrete combinations with independent exact rational and component graph",()=>{
 let count=0;
 for(const l of SCALES.length)for(const a of SCALES.area)for(const f of SCALES.factor)for(let mask=0;mask<8;mask++){
  let e=m.make();for(const [k,v] of [["length",l],["area",a],["factor",f]])if(v!==1)e=m.append(e,k,String(v));for(const [i,k] of NODES.entries())if(!(mask&(1<<i)))e=m.append(e,"toggle-symbol",k);
  const d=evaluate(e.state);assert.equal(d.authoritative,false);assert.equal(d.flags.linkedToDevice,false);eq(d.inputs,{length:l,area:a,factor:f});const absent=NODES.filter(k=>!e.state.active[k]);eq(d.graph.missing,absent);assert.equal(d.graph.complete,absent.length===0);
  for(const [i,k] of NODES.entries()){const on=e.state.active[k];if(!on){assert.equal(d.graph.components[k],null);continue}const linked=NODES.filter((n,j)=>e.state.active[n]&&Array.from({length:Math.abs(i-j)+1},(_,v)=>NODES[Math.min(i,j)+v]).every(v=>e.state.active[v]));eq(d.graph.components[k],linked)}
  if(absent.length||f===0){assert.equal(d.ratio,null);assert.equal(d.reason,absent.length?"missing-symbol":"undefined-denominator")}
  else{assert.equal(d.reason,null);const r=d.ratio;assert.equal(BigInt(r.numerator)*BigInt(a)*BigInt(f),BigInt(l)*BigInt(r.denominator));assert.ok(r.denominator>0);assert.ok(!Array.from({length:Math.min(r.numerator,r.denominator)-1},(_,i)=>i+2).some(k=>r.numerator%k===0&&r.denominator%k===0));if(l===0)eq(r,{numerator:0,denominator:1})}
  eq(m.parse(raw(e)),e);assert.ok(terminal(e.state));count++;
 }assert.equal(count,384)
});
test("canonical integer input record rejects duplicate schema, whitespace, foreign mapping, unsupported values and inferred output",()=>{
 const e=add(initial,["length","4"],["area","2"],["factor","4"],["toggle-symbol","B"]);assert.equal(e.journal.length,4);assert.equal(e.state.revision,4);assert.equal(e.state.bodyId,KEY_BODY);
 for(const x of [" "+raw(e),raw(e)+" ",raw(e).replace('"schema":','"schema":"wrong","schema":'),raw({...e,report:m.diagnostic(e.state)}),raw({...e,deviceId:"09-01"}),raw({...e,flags:{...FLAGS,linkedToDevice:true}}),raw({...e,state:{...e.state,ratio:0}})])assert.throws(()=>m.parse(x));
 for(const [type,value] of [["length",1],["area","0"],["factor","1.0"],["factor","01"],["length","3"],["toggle-symbol","WE"],["toggle-symbol",""],["measure",null],["toggleLift",null]])assert.throws(()=>m.append(initial,type,value));
 assert.throws(()=>m.append(initial,"length","1"),/Already/);assert.ok(Object.isFrozen(e.journal)&&Object.isFrozen(e.state.active)&&Object.isFrozen(m.diagnostic(e.state).graph.components));
});
test("all abstract events terminal and capacity exhaustion keeps exact valid export and replacement",()=>{
 let e=m.make();for(let i=0;i<JOURNAL_MAX;i++)e=m.append(e,"toggle-symbol","A");assert.equal(e.journal.length,192);assert.ok(terminal(e.state));assert.throws(()=>m.append(e,"toggle-symbol","A"),/capacity/);const s=storage(raw(e)),q=storeSession(m,s);assert.ok(q.acquire()&&q.canImport);assert.equal(q.exportCurrent(),raw(e));const p=q.prepareImport(q.beginImport(),raw(initial),{contextReady:()=>true});q.commitImport(p,{confirmed:true,contextReady:()=>true});assert.equal(s.raw,raw(initial));assert.equal(s.writes.length,1)
});
test("missing symbol and undefined denominator are distinct from exact zero; no two-symbol fallback",()=>{
 const zero=add(initial,["length","0"]);eq(evaluate(zero.state).ratio,{numerator:0,denominator:1});const undefinedFactor=add(zero,["factor","0"]);assert.equal(evaluate(undefinedFactor.state).ratio,null);assert.equal(evaluate(undefinedFactor.state).reason,"undefined-denominator");
 const missing=add(undefinedFactor,["toggle-symbol","B"]);const d=evaluate(missing.state);assert.equal(d.ratio,null);assert.equal(d.reason,"missing-symbol");eq(d.graph.components,{A:["A"],B:null,C:["C"]});eq(d.graph.edges,[]);assert.equal(evaluate(add(missing,["toggle-symbol","B"]).state).reason,"undefined-denominator");
});
function exactAccessor(buf,i){const {j,b,bin}=decodeGLB(buf),a=j.accessors[i],v=j.bufferViews[a.bufferView],C={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType],c={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],d=new DataView(b),start=bin+(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??C.BYTES_PER_ELEMENT*c,o=new C(a.count*c);for(let k=0;k<a.count;k++)for(let z=0;z<c;z++){const p=start+k*stride+z*C.BYTES_PER_ELEMENT;o[k*c+z]=C===Float32Array?d.getFloat32(p,true):C===Uint16Array?d.getUint16(p,true):C===Uint32Array?d.getUint32(p,true):C===Int16Array?d.getInt16(p,true):C===Int8Array?d.getInt8(p):d.getUint8(p)}return {o,normalized:a.normalized===true}}
test("actual exact original and quantized historical geometry/material arrays and source flat-shading clones",()=>{
 const r=rig(),stats=(q)=>q.j.nodes.reduce((s,n)=>{if(n.mesh===undefined)return s;for(const p of q.j.meshes[n.mesh].primitives){s[0]++;s[1]+=q.j.accessors[p.indices??p.attributes.POSITION].count/3;s[2]+=p.attributes.NORMAL===undefined?1:0}s[3]+=q.j.meshes[n.mesh].primitives.reduce((a,p)=>a+q.j.accessors[p.attributes.POSITION].count,0);return s},[0,0,0,0]);
 eq(stats(r.source),[89,16756,89,8456]);eq(stats(r.prior),[103,24762,0,40020]);
 const missing=new Set;for(const [q,buf] of [[r.source,model],[r.prior,prior]])for(const [i,o] of q.nodes.entries()){const n=q.j.nodes[i];if(n.matrix)eq(o.matrix.toArray(),n.matrix);else{if(n.translation)eq(o.position.toArray(),n.translation);if(n.rotation)eq(o.quaternion.toArray(),n.rotation);if(n.scale)eq(o.scale.toArray(),n.scale)}if(n.mesh===undefined)continue;for(const [k,p] of q.j.meshes[n.mesh].primitives.entries()){const x=o.children.filter(v=>v.isMesh)[k],mat=q.j.materials[p.material],pm=mat.pbrMetallicRoughness??{},rgba=pm.baseColorFactor??[1,1,1,1];for(const [a,b] of [["POSITION","position"],["NORMAL","normal"],["TEXCOORD_0","uv"]])if(p.attributes[a]!==undefined){const v=exactAccessor(buf,p.attributes[a]);eq(x.geometry.attributes[b].array,v.o);assert.equal(x.geometry.attributes[b].normalized,v.normalized)}else assert.equal(x.geometry.attributes[b],undefined);if(p.indices!==undefined)eq(x.geometry.index.array,exactAccessor(buf,p.indices).o);else assert.equal(x.geometry.index,null);eq(x.material.color.toArray(),rgba.slice(0,3));assert.equal(x.material.opacity,rgba[3]);assert.equal(x.material.metalness,pm.metallicFactor??1);assert.equal(x.material.roughness,pm.roughnessFactor??1);assert.equal(x.material.transparent,mat.alphaMode==="BLEND");assert.equal(x.material.depthWrite,mat.alphaMode!=="BLEND");assert.equal(x.material.side,mat.doubleSided?T.DoubleSide:T.FrontSide);assert.equal(x.material.flatShading,p.attributes.NORMAL===undefined);if(x.material.flatShading)missing.add(x.material.uuid)}}
 assert.equal(missing.size,r.source.j.meshes.reduce((n,m)=>n+m.primitives.filter(p=>p.attributes.NORMAL===undefined).length,0));assert.equal(missing.size,27)
});
test("same exact documentary geometry stationary across all abstract state changes; historical distinct rigid-only",()=>{
 const r=rig();r.apply(initial.state);const a=r.metrics(),local=r.source.nodes.map(o=>o.matrixWorld.toArray());eq(r.prior.root.position.toArray(),HISTORY_TRANSLATION);eq(r.prior.root.scale.toArray(),[1,1,1]);for(const [i,v] of [.14,.102,.12061043292748125].entries())near(a.sourceBox.size[i],v);for(const [i,v] of [.1400189214758751,.12726218451490828,.1258534044786336].entries())near(a.historyBox.size[i],v);
 for(const e of [done,unequal,reverse,idleDone])for(const mode of ["source","prior","refined"]){r.apply(e.state);r.setMode(mode);const b=r.metrics();assert.equal(b.sourceBodyUUID,a.sourceBodyUUID);assert.equal(b.historyBodyUUID,a.historyBodyUUID);eq(b.sourceNodes,a.sourceNodes);eq(b.sourceBox,a.sourceBox);eq(b.historyBox,a.historyBox);assert.equal(b.sourceTransformStable,true);assert.equal(b.sourceBodyVisible,mode!=="prior");assert.equal(b.historyBodyVisible,mode==="prior");eq(r.source.nodes.map(o=>o.matrixWorld.toArray()),local)}
 r.apply(null);assert.equal(r.metrics(),null);assert.equal(r.target("Bench_base"),null);assert.equal(r.firstHit(new T.Raycaster()),null);assert.ok(!visible(r.source.root)&&!visible(r.prior.root))
});
test("five fixed common metric broad poses contain all actual source and historical vertices unchanged",()=>{
 const r=rig();r.apply(initial.state);for(const mode of ["source","prior","refined"]){r.setMode(mode);for(const v of ["whole","front","rear","side","top"]){const c=cam(v);r.root.traverse(o=>{if(!o.isMesh||!visible(o))return;const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){const p=o.localToWorld(new T.Vector3().fromBufferAttribute(a,i)).project(c);assert.ok(p.toArray().every(x=>Math.abs(x)<1),mode+"/"+v+"/"+o.name+"/"+p.toArray())}})}}
});
test("eight robust visible original documentary names and passive nearest rays, no concealed ray bypass or action",()=>{
 const r=rig();r.apply(initial.state);for(const [name,view] of Object.entries({Bench_base:"front",Vessel_seat:"side",Glass_vessel_shell:"whole",Glass_lip_1:"front",Handle_lift:"whole",Socket_WE:"front",Socket_RE:"front",Socket_CE:"front"})){const c=cam(view),n=r.target(name).project(c);for(const dx of [-.35,0,.35])for(const dy of [-.35,0,.35]){const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(n.x+dx*2/1600,n.y+dy*2/1200),c);const h=r.firstHit(ray);assert.equal(h.sourceNode,name);assert.ok(h.source&&h.passive&&!h.authored&&h.action===null&&h.value===null)}}
 const c=cam("whole"),n=r.target("Glass_vessel_floor").project(c),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(n.x,n.y),c);const h=r.firstHit(ray);assert.ok(h&&h.sourceNode!=="Glass_vessel_floor");r.setMode("prior");const p=r.firstHit(new T.Raycaster(new T.Vector3(0,.06,.5),new T.Vector3(0,0,-1)));assert.ok(p&&!p.source&&p.passive&&p.action===null)
});
test("actual documentary hit handler only reports passive name, no board event, never device command",()=>{
 const r=rig();r.apply(initial.state);const q={reads:0,status:[],dom:{textContent:""},last:null};const src=extract("function doHit(","function onLoss("),f=new Function("q",`let lastInput=null;const observedKnown=()=>{q.reads++;return true},liveContext=()=>true,$=()=>q.dom,report=s=>q.status.push(s); ${src};return {doHit,last:()=>lastInput};`)(q);const c=cam("front"),n=r.target("Bench_base").project(c),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(n.x,n.y),c);const h=r.firstHit(ray);assert.equal(f.doHit(h,"Trusted native pointer"),false);assert.equal(f.last().sourceNode,"Bench_base");assert.equal(f.last().action,null);assert.equal(q.dom.textContent,"Base");assert.equal(f.doHit({...h,action:"toggle-symbol",value:"A"},"forged"),false);assert.equal(f.last().sourceNode,"Bench_base");assert.ok(!src.includes("act(")&&!src.includes("session.act"));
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
 const x=extract("const svgNS=","function updateDisabled(");return new Function("$","document","machine","NODES",x+";return {drawCharts,get:$};")($,document,m,NODES)
}
test("actual extracted graph and dimensionless rectangle projections exact, no chart data derived from device; nominal pinned-font containment",()=>{
 const font=fontAdvance();for(const width of [323,385,540,541,620,720,721,1200])for(const e of [initial,done,unequal,reverse,idleDone,add(initial,["factor","0"]),add(initial,["length","4"],["area","4"],["factor","4"])]){const f=chartFixture(width);f.drawCharts(e.state);const a=f.get("panel-plot"),b=f.get("network-plot"),d=evaluate(e.state);eq(JSON.parse(a.dataset.edges),d.graph.edges);eq(JSON.parse(a.dataset.components),d.graph.components);eq(a.children.filter(x=>x.attrs["data-edge"]).map(x=>x.attrs["data-edge"]),d.graph.edges.map(v=>v.join("-")));eq(JSON.parse(b.dataset.ratio),d.ratio);assert.equal(b.dataset.reason,String(d.reason));const rect=b.children.find(x=>x.attrs["data-rect"]);assert.equal(rect.attrs["data-rect"],e.state.length?"nonzero":"zero");if(e.state.length){const W=Number(b.attrs.viewBox.split(" ")[2]);assert.equal(Number(rect.attrs.width),(W-96)*e.state.length/4);assert.equal(Number(rect.attrs.height),24*e.state.area)}
 for(const svg of [a,b]){const [,,W,H]=svg.attrs.viewBox.split(" ").map(Number),scale=(width-2)/W,boxes=[];for(const t of svg.children.filter(x=>x.tag==="text")){const fs=parseInt(t.style.fontSize,10),x=Number(t.attrs.x),y=Number(t.attrs.y),w=font.width(t.textContent)*fs,a=t.attrs["text-anchor"],left=x-(a==="middle"?w/2:a==="end"?w:0),bb=[left,y-font.asc*fs,left+w,y-font.desc*fs];assert.ok(bb[0]>=0&&bb[1]>=0&&bb[2]<=W&&bb[3]<=H,width+"/"+t.textContent+"/"+bb);assert.ok((font.asc-font.desc)*fs*scale>=9);boxes.push(bb)}for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];assert.ok(Math.min(a[2],b[2])-Math.max(a[0],b[0])<=0||Math.min(a[3],b[3])-Math.max(a[1],b[1])<=0,width+"/"+i+"/"+j)}}}
});
test("actual abstract export handler canonical and rational report separate, original archive and unsupported export unavailable, live drift refuses and forensic exact",()=>{
 const f=(seed)=>{const s=storage(seed),q=storeSession(m,s);assert.ok(q.acquire());const log={files:[],status:[]},src=extract("function exportFile(","function askConsent(");
 const run=new Function("session","machine","forensicBytes","log",'const observeRaw=()=>session.verifyCurrent(),known=()=>!session.unknown,liveContext=()=>true,state=()=>session.envelope.state,pretty=x=>JSON.stringify(x,null,2)+String.fromCharCode(10),download=(bytes,name,type)=>log.files.push({bytes,name,type}),report=x=>log.status.push(x),refresh=()=>{};'+src+';return exportFile')(q,m,forensicBytes,log);return{s,q,log,run}};
 const e=add(initial,["length","4"],["area","2"],["factor","4"]),x=f(raw(e));x.run("session");x.run("report");assert.equal(x.log.files.length,2);assert.equal(x.log.files[0].bytes,raw(e));eq(JSON.parse(x.log.files[1].bytes),evaluate(e.state));assert.equal(x.log.files[1].name,"09-12-abstract-dimensionless-report.json");x.run("archive");assert.equal(x.log.files.length,2);x.s.setRaw(raw(reverse));x.run("session");assert.equal(x.log.files.length,2);assert.ok(x.q.unknown&&!x.q.leaseHeld);assert.equal(x.s.writes.length,0);
 const damaged="A\0\ud800B\udc00\r\n",bad=f(damaged);bad.run("forensic");eq([...bad.log.files[0].bytes],[65,0,0,0,0,216,66,0,0,220,13,0,10,0]);bad.run("report");assert.equal(bad.log.files.length,1);assert.equal(bad.s.raw,damaged);assert.equal(bad.s.writes.length,0)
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
 const text=read("public/equipment-prototypes/09-12/current/session.mjs").toString(),a=text.indexOf("export async function verified("),b=text.indexOf("// localStorage",a),code=text.slice(a,b).replace("export async","async");const bytes=new Uint8Array([1,2,3,4]),expected=sha(bytes);
 for(const cut of [0,1,2,3,4]){const log={admit:0,fetch:0,body:0,digest:0},r=new Response(bytes),native=r.arrayBuffer;let open=cut!==0;
 Object.defineProperty(r,"arrayBuffer",{value:async function(){assert.equal(this,r);log.body++;const b=await native.call(this);if(cut===2)open=false;return b}});
 const get=new Function("fetch","digest",code+";return verified")(async(u,opt)=>{log.fetch++;eq(opt,{cache:"no-store"});if(cut===1)open=false;return r},async b=>{log.digest++;const d=sha(Buffer.from(b));if(cut===3)open=false;return d});const admit=()=>{log.admit++;if(!open)throw Error("retired")};
 if(cut<4)await assert.rejects(()=>get("/pinned",expected,admit),/retired/);else eq([...new Uint8Array(await get("/pinned",expected,admit))],[1,2,3,4]);
 eq([log.admit,log.fetch,log.body,log.digest],[[1,0,0,0],[2,1,0,0],[3,1,1,0],[4,1,1,1],[4,1,1,1]][cut]);assert.equal(r.bodyUsed,cut>=2)
 }
});
function pointerFixture(){
 const s=storage(raw(initial)),q=storeSession(m,s);assert.ok(q.acquire());const log={listeners:new Map(),hits:[],rays:[],owners:[],checks:0,live:true,over:false,epoch:3,mode:"refined",view:"whole",consent:false,xr:false,rect:{left:10,top:20,right:210,bottom:140,width:200,height:120}},canvas={getBoundingClientRect:()=>({...log.rect}),addEventListener:(n,f)=>log.listeners.set(n,f)},document={elementFromPoint:(x,y)=>{log.owners.push([x,y]);return log.over?{}:canvas}};
 const src=extract("function pointerRect(","function rayAt("),f=new Function("canvas","document","log","session",`let pointerDown=null;const observedKnown=()=>{log.checks++;return session.verifyCurrent()&&!session.unknown},liveContext=()=>log.live;const rayAt=(x,y)=>{log.rays.push([x,y]);return{x,y}},doHit=(h,origin)=>log.hits.push({h,origin});let operatorEpoch=log.epoch,mode=log.mode,view=log.view,consentPending=log.consent,xrSession=log.xr;${src};installPointerControls();return {press:()=>pointerDown,change:()=>{operatorEpoch=log.epoch;mode=log.mode;view=log.view;consentPending=log.consent;xrSession=log.xr}};`)(canvas,document,log,q);
 function e(n,extra={}){const base={isTrusted:true,isPrimary:true,button:n==="pointermove"?-1:0,buttons:n==="pointerup"?0:1,pointerType:"mouse",pointerId:19,clientX:50,clientY:60,target:canvas,currentTarget:canvas};log.listeners.get(n)({...base,...extra})}
 return {s,q,log,f,e,canvas};
}
for(const type of ["mouse","touch","pen"])test("genuine primary "+type+" same actual canvas-owned native pointer pair yields one passive ray and no durable mutation",()=>{
 const x=pointerFixture();x.e("pointerdown",{pointerType:type});assert.ok(x.f.press());x.e("pointerup",{pointerType:type,clientX:52,clientY:61});assert.equal(x.f.press(),null);eq(x.log.rays,[[52,61]]);assert.equal(x.log.hits.length,1);eq(x.log.owners,[[50,60],[52,61]]);assert.equal(x.log.checks,2);assert.equal(x.s.raw,raw(initial));assert.equal(x.s.writes.length,0)
});
test("actual passive-pointer pairing refuses wrong primary/button/mixed buttons/ownership/type/id/bounds and stale context",()=>{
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
 for(const [name,down,up] of variants){const x=pointerFixture();down(x);up(x);assert.equal(x.log.hits.length,0,name);assert.equal(x.log.rays.length,0,name);assert.equal(x.s.writes.length,0,name);assert.equal(x.f.press(),null,name);assert.equal(x.s.raw,name==="peer-raw"?raw(reverse):raw(initial),name)}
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
 const canvas={style:{}},rig={apply:s=>log.applied.push(s)},document={createElement:()=>({textContent:""})},readonlyIds=["length-value","area-value","factor-value","ratio-value","graph-state","revision","journal-count","inspection-name"];
 const all=extract("function report(","function observedKnown(")+extract("function ratioText(","function drawCharts(")+extract("function refresh(","function act(")+extract("function chooseFile(","function project(");
 const f=new Function("session","$","canvas","rig","canonicalUTF8","log","document","machine","readonlyIds","JOURNAL_MAX",`let pendingPick={token:session.beginImport(${damaged}),repair:${damaged},epoch:1},operatorEpoch=1,lastInput=null,pointerDown=null,mode="refined",consentPending=null,diagnostic=null,releaseLease=()=>{log.releases++},withdrawing=false,bootComplete=true,departed=false,bootInvalidated=false;const liveContext=()=>true,known=()=>!session.unknown&&!session.storageBlocked,state=()=>known()?session.envelope.state:null,updateDisabled=()=>{},drawCharts=()=>{},requestDraw=()=>{log.draws++},askConsent=()=>{log.consent++;throw Error("unexpected consent")};${all};return {chosen,chooseFile,pending:()=>pendingPick};`)(session,$,canvas,rig,canonicalUTF8,log,document,m,readonlyIds,JOURNAL_MAX);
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
