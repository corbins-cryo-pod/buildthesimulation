import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {gunzipSync} from "node:zlib";import {createHash} from "node:crypto";import * as T from "../public/vendor/three/three.module.js";import * as original from "../public/equipment/08-01/interconnect.mjs";
import {SOURCE,FLAGS,DEVICE,SCHEMA,KEY_BODY,JOURNAL_MAX,PADS,PAIRS,graph,makeStation,terminal} from "../public/equipment-prototypes/08-01/current/state.mjs";
import {KEY,storeSession,forensicBytes,canonicalUTF8,installContextGate,acquireLease} from "../public/equipment-prototypes/08-01/current/session.mjs";
import {decodeGLB,buildRig,SOURCE_HANDLES,VIEWS,HISTORY_TRANSLATION} from "../public/equipment-prototypes/08-01/current/rig.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url)),sha=x=>createHash("sha256").update(x).digest("hex"),raw=JSON.stringify,eq=(a,b)=>assert.deepEqual(a,b),near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<=e,a+" vs "+b),app=read("public/equipment-prototypes/08-01/current/app.mjs").toString();
const model=read("public/equipment/08-01/west-bond-7700e.glb"),gz=read("public/simulations/crystal-palace/working-models/08-01.glb.gz"),prior=gunzipSync(gz),fixture=read("public/equipment/08-01/example-assembly.json"),m=makeStation(original,JSON.parse(fixture));
const initial=m.make(),add=(e,...actions)=>actions.reduce((r,x)=>m.append(r,...(Array.isArray(x)?x:[x])),e),pending=add(initial,"record"),done=add(pending,"record"),unequal=add(done,"record","record"),reverse=add(pending,["select","C_B"],"record"),idleDone=add(pending,"cancel");
function storage(seed=null){let value=seed;const q={reads:0,writes:[],denyRead:false,denyWrite:false,badReadback:false,getItem(){q.reads++;if(q.denyRead)throw Error("denied native storage read");return value},setItem(k,v){if(q.denyWrite)throw new DOMException("targeted storage fault","QuotaExceededError");q.writes.push(v);value=q.badReadback?"bad readback":v},setRaw(v){value=v},get raw(){return value}};return q}
const rig=()=>buildRig(T,model,prior,m),visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};
function cam(v){const q=VIEWS[v],c=new T.OrthographicCamera(-q.w/2,q.w/2,q.w*3/8,-q.w*3/8,.00004,25);c.position.fromArray(q.p);c.lookAt(new T.Vector3(...q.t));c.updateMatrixWorld(true);return c}
function cast(r,c,p){const n=p.clone().project(c),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(n.x,n.y),c);return r.firstHit(ray)}
function extract(name,next){const a=app.indexOf(name),b=app.indexOf(next,a+name.length);assert.ok(a>=0&&b>a,name+" / "+next);return app.slice(a,b)}
test("exact cached/raw first acquisition and restore refuse peer change without silent adoption",()=>{
 for(const peer of [raw(reverse),null]){const s=storage(raw(initial)),q=storeSession(m,s);s.setRaw(peer);assert.equal(q.acquire(),false);assert.equal(q.unknown,true);assert.equal(q.leaseHeld,false);assert.equal(s.writes.length,0);assert.throws(()=>q.exportCurrent())}
 const s=storage(raw(initial)),q=storeSession(m,s);assert.ok(q.acquire());q.lose();s.setRaw(raw(reverse));assert.equal(q.restore(),false);assert.equal(q.unknown,true);assert.equal(s.writes.length,0);
});
test("native quota and uncertain write readback fail closed, preserve exact prior on refusal",()=>{
 const s=storage(raw(initial)),q=storeSession(m,s);assert.ok(q.acquire());s.denyWrite=true;assert.throws(()=>q.act("record"));assert.equal(s.raw,raw(initial));assert.equal(q.writable,false);assert.equal(q.unknown,false);assert.equal(q.exportCurrent(),raw(initial));
 const t=storage(raw(initial)),z=storeSession(m,t);assert.ok(z.acquire());t.badReadback=true;assert.throws(()=>z.act("record"));assert.equal(z.unknown,true);assert.equal(z.canExport,false);assert.equal(z.leaseHeld,false);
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
function gettersFixture(seed=raw(initial),owner=true){
 const s=storage(seed),q=storeSession(m,s);if(owner)assert.ok(q.acquire());
 const counter={withdraw:0,release:0,hidden:false,draws:0};
 const known=()=>!q.unknown&&!q.storageBlocked;
 const src=extract("function observeRaw(","function requestDraw(")+extract("function archiveExact(","function updateDisabled(")+extract("const gate=fn=>","for(const b of byAct)b.addEventListener");
 const w={};
 const f=new Function("session","known","window","counter","diag","KEY_BODY",`let departed=false,consentPending={},lastInput={cached:true};const liveContext=()=>true,state=()=>session.envelope.state;const withdraw=(s,release)=>{counter.withdraw++;counter.hidden=true;if(release)counter.release++;consentPending=null;lastInput=null};const pretty=x=>JSON.stringify(x,null,2)+"\\n",exampleText=JSON.stringify(diag.diagnostic(diag.append(diag.append(diag.make(),"record"),"record").state).originalNumerical,null,2)+"\\n",machine=diag,rig={metrics:()=>({bodyId:KEY_BODY}),target:()=>({})},sceneAudit=()=>({cached:true}),project=()=>({cached:true}),rayAt=()=>({cached:true});${src};return window.inertGraphInspection;`)(q,known,w,counter,m,KEY_BODY);
 return {s,q,counter,f};
}
for(const getter of ["writable","leaseHeld","unknownSaved","corrupt","canRepair","busy","snapshot","diagnostic","knownArchive","checkpoint","metrics","scene","lastInput","target","hit"])test("first public getter live raw guard before notification: "+getter,()=>{
 for(const kind of ["change","clear","denial"]){const q=gettersFixture();if(kind==="change")q.s.setRaw(raw(reverse));else if(kind==="clear")q.s.setRaw(null);else q.s.denyRead=true;
  const a=q.f[getter],value=typeof a==="function"?a("D_A",0):a;if(getter==="unknownSaved")assert.equal(value,true);else if(["writable","leaseHeld","corrupt","canRepair","busy"].includes(getter))assert.equal(value,false);else assert.equal(value,null);assert.ok(q.counter.hidden&&q.counter.release>=1);assert.ok(q.q.unknown&&!q.q.leaseHeld&&!q.q.canExport);assert.equal(q.s.writes.length,0)}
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
 assert.ok(app.includes("await Promise.all([verified(base+"));assert.ok(app.includes('URL.createObjectURL(new Blob([source],{type:"text/javascript"}))'));assert.ok(app.includes("panel=await import(u)"));assert.ok(app.includes("await digest(installed)!==SOURCE.installedDecoded"));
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
 const capture=extract("function captureStorageAreas(","function onStorage("),handler=extract("function onStorage(","captureStorageAreas();\nwindow.addEventListener("),withdraw=extract("function clearOutput(","function observedKnown(");
 const f=new Function("scope","$","log","storeSession","m","KEY",`with(scope){let localArea=null,sessionArea=null,storage=null,bootInvalidated=false,session=null,departed=false,withdrawing=false,lastInput={},pointerDown={},diagnostic={},operatorEpoch=1;const canvas=$("instrument"),readonlyIds=["phase","mark"],rig={apply:x=>log.applied.push(x)},closeConsent=()=>log.close++,releaseOwned=()=>{log.release++;session.release()},updateDisabled=()=>log.disabled++;${capture};captureStorageAreas();session=storeSession(m,storage);session.acquire();${withdraw};${handler};return {onStorage,observeRaw,session,values:()=>({lastInput,pointerDown,diagnostic,operatorEpoch})};}`)(scope,$,log,storeSession,m,KEY);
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
 const x=storageEventFixture({captureDenied:true}),q=x.f.session;assert.ok(q.storageDenied&&!q.leaseHeld);x.f.onStorage({isTrusted:true,key:null,storageArea:x.foreign});assert.equal(x.log.release,0);x.f.onStorage({isTrusted:true,key:KEY,storageArea:x.s});assert.ok(q.storageDenied&&q.unknown&&!q.leaseHeld&&!q.canExport);assert.equal(x.log.release,1);assert.equal(x.log.globalReads,1);assert.equal(x.s.writes.length,0);
});
test("storage event after native-style callback acquisition but before bind continuation releases offered lock",async()=>{
 const f=pagehideFixture(),pending=f.x.bindLease(),finished=f.deliver();assert.ok(f.q.leaseHeld);f.q.external();assert.equal(f.q.leaseHeld,false);assert.equal(await pending,false);await finished;assert.ok(f.q.storageBlocked&&!f.q.leaseEligible&&!f.q.canExport);assert.equal(f.s.raw,raw(initial));assert.equal(f.s.writes.length,0);
});
test("actual chosen handler rejects peer raw drift after nonblocking consent and before any write",async()=>{for(const repair of [false,true]){const old=repair?"damaged":raw(initial),s=storage(old),q=storeSession(m,s);assert.ok(q.acquire());const token=q.beginImport(repair),log={ask:0,report:[]};let release;const gate=new Promise(r=>release=r);const fn=new Function("session","token","repair","gate","log","canonicalUTF8",`let pendingPick={token,repair,epoch:8},operatorEpoch=8,mode="refined",lastInput=null,pointerDown=null;const observeRaw=()=>session.verifyCurrent(),liveContext=()=>true,askConsent=()=>{log.ask++;return gate},report=x=>log.report.push(x),refresh=()=>{};${extract("async function chosen(","function project(")};return chosen;`)(q,token,repair,gate,log,canonicalUTF8);const pending=fn({isTrusted:true,target:{files:[new File([raw(unequal)],"valid.json")],value:"picked"}});for(let i=0;i<20&&log.ask===0;i++)await new Promise(r=>setImmediate(r));assert.equal(log.ask,1);s.setRaw(raw(reverse));release(true);await pending;assert.equal(s.raw,raw(reverse));assert.equal(s.writes.length,0);assert.ok(q.unknown&&!q.leaseHeld&&!q.canExport);assert.ok(log.report.at(-1).includes("refused"))}});
test("actual attached renderer guard rejects synthetic context or foreign/recursive draws, accepts current read-only once",()=>{const q=gettersFixture(raw(initial),false),scene={},camera={};let calls=0,lost=false,inside=false;const instance={render(sc,ca){calls++;if(!inside){inside=true;assert.equal(instance.render(sc,ca),false)}}};new Function("instance","scene","camera","liveContext","observedKnown",extract("function guardAttachedRenderer(","function setupScene(")+";guardAttachedRenderer(instance);")(instance,scene,camera,()=>!lost,()=>!q.f.unknownSaved);instance.render(scene,camera);assert.equal(calls,1);assert.equal(q.q.writable,false);assert.equal(instance.render({},camera),false);lost=true;assert.equal(instance.render(scene,camera),false);lost=false;q.s.denyRead=true;assert.equal(instance.render(scene,camera),false);assert.equal(calls,1);assert.ok(q.counter.hidden);assert.equal(q.s.writes.length,0)});
test("actual inert graph context loss/restoration handlers keep exact saved math and never issue a false process or hold event",()=>{
 for(const peer of [false,true]){const s=storage(raw(done)),q=storeSession(m,s);assert.ok(q.acquire());let nativeLost=false,accepted=null;const log={clear:0,withdraw:[],refresh:0,resize:0,report:[]},renderer={getContext:()=>({isContextLost:()=>nativeLost})},contextGate={accepted:e=>e===accepted};const source=extract("function onLoss(","async function startXR(");
  const f=new Function("session","contextGate","renderer","log",`let contextReady=true,operatorEpoch=1,lastInput={},pointerDown={},diagnostic={};const observeRaw=()=>session.verifyCurrent(),closeConsent=()=>log.clear++,withdraw=(msg,release)=>{log.withdraw.push({msg,release});if(release)session.release()},resize=()=>log.resize++,refresh=()=>log.refresh++,report=s=>log.report.push(s);${source};return {onLoss,onRestore,context:()=>contextReady};`)(q,contextGate,renderer,log);const e={preventDefault(){this.prevented=true}};f.onLoss(e);assert.equal(f.context(),true);assert.equal(s.writes.length,0);nativeLost=true;accepted=e;f.onLoss(e);assert.equal(e.prevented,true);assert.equal(f.context(),false);assert.equal(q.writable,false);assert.equal(q.leaseHeld,true);assert.equal(s.raw,raw(done));assert.equal(s.writes.length,0);assert.equal(q.envelope.state.links[0].start,"D_A");if(peer)s.setRaw(raw(reverse));nativeLost=false;accepted={};f.onRestore(accepted);if(peer){assert.ok(q.unknown&&!q.leaseHeld&&!q.writable);assert.equal(log.refresh,0);assert.equal(s.raw,raw(reverse))}else{assert.ok(q.writable&&q.leaseHeld);assert.equal(log.refresh,1);assert.equal(s.raw,raw(done))}assert.equal(s.writes.length,0)}
});
function earlyBootFixture(waitAt){
 const s=storage(raw(initial)),foreign=storage("foreign"),log={global:0,foreign:0,denied:false,verified:0,fontLoad:0,fontReady:0,sourceBlob:0,revoke:0,session:0,setup:0,lease:0,observations:0,reveal:0,withdraw:[],report:[]},window={};
 let unblock,ready;const pause=new Promise(r=>unblock=r),reached=new Promise(r=>ready=r);
 const stop=stage=>{if(waitAt!==stage)return Promise.resolve();ready();return pause};
 const document={fonts:{async load(){log.fontLoad++;await stop("font-load")},get ready(){log.fontReady++;return stop("font-ready")}},documentElement:{dataset:{theme:"light"}}};
 const scope={get localStorage(){log.global++;if(log.denied)throw Error("controlled global accessor denial");return s},get sessionStorage(){log.foreign++;return foreign}};
 const originals={"west-bond-7700e.glb":model,"interconnect.mjs":read("public/equipment/08-01/interconnect.mjs"),"example-assembly.json":fixture,"vr.json":read("public/equipment/08-01/vr.json"),"08-01.glb.gz":gz};
 const verified=async (url,expected)=>{log.verified++;const b=originals[url.split("/").at(-1)];assert.equal(sha(b),expected);await stop("source");return b};
 const sourceURL={createObjectURL(){log.sourceBlob++;return "data:text/javascript;base64,"+originals["interconnect.mjs"].toString("base64")},revokeObjectURL(){log.revoke++}};
 const capture=extract("function captureStorageAreas(","captureStorageAreas();\nwindow.addEventListener("),pagehide=extract("function onPageHide(","window.addEventListener(\"pagehide\""),init=extract("async function init(){","\nupdateDisabled();withdraw(");
 const actual=new Function("scope","window","document","log","verified","digest","URL","SOURCE","KEY","makeStation","storeActual","PADS",`with(scope){let localArea=null,sessionArea=null,storage=null,bootInvalidated=false,session=null,machine=null,panel=null,example=null,exampleText="",departed=false,raf=0,renderer=null,sourceReady=false,contextReady=false;const base="/equipment/08-01/",storeSession=(...a)=>{log.session++;return storeActual(...a)},setupScene=()=>log.setup++,bindLease=async()=>{log.lease++;return session.acquire()},observeRaw=()=>{log.observations++;return session.verifyCurrent()},known=()=>!!session&&!session.unknown,liveContext=()=>true,setView=()=>log.reveal++,theme=()=>log.reveal++,refresh=()=>log.reveal++,report=x=>log.report.push(x),withdraw=(...x)=>log.withdraw.push(x); ${capture};${pagehide};${init};captureStorageAreas();return {init,onStorage,onPageHide,inspect:()=>({bootInvalidated,departed,session})};}`)(scope,window,document,log,verified,async b=>sha(Buffer.from(b)),sourceURL,SOURCE,KEY,makeStation,storeSession,PADS);
 return {s,foreign,log,window,document,actual,unblock,reached};
}
for(const waitAt of ["source","font-load","font-ready"])for(const kind of ["B-to-A","clear-to-A"])test("actual pending boot rejects captured transition without reading/revealing/acquiring: "+waitAt+"/"+kind,async()=>{
 const f=earlyBootFixture(waitAt),pending=f.actual.init();await f.reached;assert.equal(f.actual.inspect().session,null);eq([f.log.global,f.log.foreign,f.s.reads,f.s.writes.length],[1,1,0,0]);f.log.denied=true;
 const changed=kind==="B-to-A"?raw(reverse):null;f.s.setRaw(changed);f.s.setRaw(raw(initial));
 f.actual.onStorage({isTrusted:true,key:kind==="B-to-A"?KEY:null,storageArea:f.s,oldValue:raw(initial),newValue:changed});
 assert.equal(f.actual.inspect().bootInvalidated,true);assert.ok(f.log.withdraw.at(-1)[0].includes("during initialization"));f.unblock();await pending;
 eq([f.log.global,f.log.foreign,f.s.reads,f.s.writes.length,f.log.session,f.log.setup,f.log.lease,f.log.observations,f.log.reveal],[1,1,0,0,0,0,0,0,0]);assert.equal(f.actual.inspect().session,null);assert.equal(f.s.raw,raw(initial));
 if(waitAt==="source")eq([f.log.sourceBlob,f.log.fontLoad,f.log.fontReady],[0,0,0]);else eq([f.log.sourceBlob,f.log.revoke],[1,1]);
});
test("actual early boot leaves known foreign/session/synthetic/unrelated events inert, valid reload reads and owns current exact record once initialized",async()=>{
 const f=earlyBootFixture("font-ready"),pending=f.actual.init();await f.reached;
 for(const e of [{isTrusted:false,key:KEY,storageArea:f.s},{isTrusted:true,key:"other",storageArea:f.s},{isTrusted:true,key:KEY,storageArea:f.foreign},{isTrusted:true,key:null,storageArea:storage()}])f.actual.onStorage(e);
 assert.ok(!f.actual.inspect().bootInvalidated);assert.equal(f.log.withdraw.length,0);f.unblock();await pending;
 const q=f.actual.inspect().session;assert.ok(q.writable&&q.leaseHeld);eq(q.envelope,initial);eq([f.log.global,f.log.foreign,f.log.session,f.log.setup,f.log.lease,f.log.observations,f.log.reveal,f.s.writes.length],[1,1,1,1,1,1,3,0]);assert.equal(f.s.raw,raw(initial));q.release();
});
test("actual early ambiguous event area fails closed; genuine same-page departure wins over pending boot and synthetic departure stays inert",async()=>{
 for(const kind of ["missing-area","throwing-area","departed"]){const f=earlyBootFixture("font-load"),pending=f.actual.init();await f.reached;
  f.actual.onPageHide({isTrusted:false,target:f.document,currentTarget:f.window});assert.equal(f.actual.inspect().departed,false);
  if(kind==="departed")f.actual.onPageHide({isTrusted:true,target:f.document,currentTarget:f.window});
  else f.actual.onStorage({isTrusted:true,key:null,get storageArea(){if(kind==="throwing-area")throw Error("area denied");return null}});
  assert.ok(f.actual.inspect().bootInvalidated||f.actual.inspect().departed);f.unblock();await pending;eq([f.s.reads,f.s.writes.length,f.log.session,f.log.setup,f.log.lease,f.log.reveal],[0,0,0,0,0,0]);assert.equal(f.s.raw,raw(initial));assert.equal(f.log.withdraw.length,1);
 }
});

function fontAdvance(){
 const b=read("public/fonts/urw-base35/URWGothic-Demi.otf");assert.equal(sha(b),"5b009410cf5231dcb1e45b155c1afedcfc63d82042fd8c414d0dd7705c9fbbae");
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength),u=i=>v.getUint16(i),i=o=>v.getInt16(o),l=o=>v.getUint32(o),tabs={};for(let k=0;k<u(4);k++){const p=12+16*k;tabs[b.subarray(p,p+4).toString()]=l(p+8)}
 const em=u(tabs.head+18),hhea=tabs.hhea,n=u(hhea+34),asc=i(hhea+4)/em,desc=i(hhea+6)/em,c=tabs.cmap;let f;for(let k=0;k<u(c+2);k++){const p=c+4+8*k,q=c+l(p+4);if(u(q)===4){f=q;break}}assert.ok(f);
 const seg=u(f+6)/2,end=f+14,start=end+2*seg+2,delta=start+2*seg,range=delta+2*seg;
 function glyph(cp){for(let k=0;k<seg;k++)if(cp>=u(start+2*k)&&cp<=u(end+2*k)){const d=i(delta+2*k),r=u(range+2*k);if(r===0)return(cp+d)&65535;const g=u(range+2*k+r+2*(cp-u(start+2*k)));return g===0?0:(g+d)&65535}throw Error("Missing source font glyph "+cp)}
 return {asc,desc,width:s=>[...s].reduce((a,ch)=>a+u(tabs.hmtx+4*Math.min(glyph(ch.codePointAt(0)),n-1)),0)/em}
}
test("exact original and historical source pins and true source control contract",()=>{
 const base="public/equipment/08-01/";for(const [p,h] of [[base+"west-bond-7700e.glb",SOURCE.model],[base+"interconnect.mjs",SOURCE.solver],[base+"example-assembly.json",SOURCE.archive],[base+"vr.json",SOURCE.interactions],["public/simulations/crystal-palace/working-models/08-01.glb.gz",SOURCE.installed]])assert.equal(sha(read(p)),h);
 assert.equal(sha(prior),SOURCE.installedDecoded);const x=JSON.parse(read(base+"vr.json"));eq(Object.keys(x.interaction).sort(),Object.keys(SOURCE_HANDLES).sort());eq([x.meshes,x.triangles,x.capillary.node],[55,7408,"Capillary_Z_pivot"]);
});
test("source default exact archived model bytes, ordered graph, unused neighboring net and cross-net diagnostic",()=>{
 const a=m.diagnostic(done.state);eq(a.graph.edges,[["D_A","C_A"]]);eq(a.graph.components,{D_A:["C_A","D_A"],D_B:["D_B"],C_A:["C_A","D_A"],C_B:["C_B"]});eq(a.graph.crossNetLinks,[]);
 const expected=JSON.parse(fixture);eq(a.originalNumerical,expected);assert.equal(JSON.stringify(a.originalNumerical,null,2)+"\n",fixture.toString());assert.equal(sha(raw(a.originalNumerical)),"03b9ea2344d5e1726c238447329a3c869bc722d96c4bf60b818c6c2b61c89d6b");
 eq(m.diagnostic(reverse.state).graph.crossNetLinks,["WIRE-1"]);eq(m.diagnostic(reverse.state).graph.edges,[["D_A","C_B"]]);eq(m.diagnostic(unequal.state).graph.components,{D_A:["C_A","D_A"],D_B:["C_B","D_B"],C_A:["C_A","D_A"],C_B:["C_B","D_B"]});
 assert.ok(!a.authoritative&&!FLAGS.actualElectricalContinuity&&!FLAGS.actualBond&&!FLAGS.physicalContact);
});
test("canonical journal contains only exact discrete inputs/identities; no derived floating path or output becomes authority",()=>{
 for(const e of [initial,pending,done,unequal,reverse,idleDone]){eq(m.parse(raw(e)),e);assert.equal(e.state.bodyId,KEY_BODY);assert.ok(!raw(e).includes('"centerlineMm"')&&!raw(e).includes('"lengthMm"')&&!raw(e).includes('"controlMm"')&&!raw(e).includes('"apexMm"')&&!raw(e).includes('"shiftUm"'));assert.ok(Object.isFrozen(e.state)&&Object.isFrozen(e.journal))}
 for(const r of [" "+raw(initial),raw(initial)+"\n",raw(initial).replace('"schema":','"schema":"shadow","schema":'),raw({...done,state:{...done.state,revision:9}}),raw({...done,state:{...done.state,links:[{id:"WIRE-1",start:"D_B",end:"C_A"}]}}),raw({...initial,flags:{...FLAGS,actualBond:true}})])assert.throws(()=>m.parse(r));
 for(const t of ["bond","heat","power","force","ultrasound","discharge","calibrate","fabricate","settings","touchdown"])assert.throws(()=>add(initial,[t,0]));
 for(const p of [null,1,"D_A ","__proto__","constructor",{}])assert.throws(()=>add(initial,["select",p]));
 const changed={...original,assembly(s){const v=original.assembly(s);return {...v,wires:v.wires.map(w=>({...w,lengthMm:w.lengthMm+1e-8}))}}};const other=makeStation(changed,JSON.parse(fixture));assert.equal(raw(other.parse(raw(done))),raw(done));assert.notEqual(raw(other.diagnostic(done.state).originalNumerical),raw(m.diagnostic(done.state).originalNumerical));assert.notEqual(JSON.stringify(other.diagnostic(done.state).originalNumerical,null,2)+"\n",fixture.toString());
});
test("exact pending order, same coupon no duplicate endpoints and recovery reserve before durable capacity",()=>{
 assert.throws(()=>add(initial,["select","C_A"],"record"),/die endpoint/);assert.throws(()=>add(pending,["select","D_B"],"record"),/carrier endpoint/);assert.throws(()=>add(done,["select","D_A"],"record"),/already/);assert.throws(()=>add(unequal,"record"),/already/);assert.throws(()=>add(initial,"cancel"),/No pending/);
 let e=initial;for(let i=0;i<JOURNAL_MAX-2;i++)e=add(e,["select",e.state.selected==="D_A"?"D_B":"D_A"]);assert.equal(e.state.selected,"D_A");const q=add(e,"record");assert.equal(q.journal.length,191);assert.ok(!terminal(q.state));assert.throws(()=>add(q,["select","C_B"]),/Reserve/);assert.ok(terminal(add(q,"cancel").state));assert.ok(terminal(add(q,"record").state));assert.equal(add(q,"cancel").journal.length,JOURNAL_MAX);
 e=add(e,["select","D_B"]);assert.throws(()=>add(e,"record"),/Reserve/);const s=storage(raw(q)),session=storeSession(m,s);assert.ok(session.acquire());assert.throws(()=>session.beginImport(),/recover/);session.act("cancel");assert.equal(s.writes.length,1);assert.ok(session.canImport);
});
test("actual exact original and historical vertex/index/normal/material/matrix arrays preserved",()=>{
 const r=rig(),stats=j=>j.nodes.reduce((s,n)=>{if(n.mesh===undefined)return s;for(const p of j.meshes[n.mesh].primitives){s[0]++;s[1]+=j.accessors[p.indices??p.attributes.POSITION].count/3;s[2]+=p.attributes.NORMAL===undefined?1:0}return s},[0,0,0]);
 const a=decodeGLB(model).j,b=decodeGLB(prior).j;eq([a.nodes.length,a.meshes.length,b.nodes.length,b.meshes.length],[56,55,164,164]);eq(stats(a),[55,7408,0]);eq(stats(b),[164,24117,0]);assert.ok(!a.images?.length&&!b.images?.length);
 const kernel=(buf,i)=>{const {j,b,bin}=decodeGLB(buf),a=j.accessors[i],v=j.bufferViews[a.bufferView],C={5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array}[a.componentType],c={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],d=new DataView(b),start=bin+(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??C.BYTES_PER_ELEMENT*c,o=new C(a.count*c);for(let k=0;k<a.count;k++)for(let z=0;z<c;z++){let p=start+k*stride+z*C.BYTES_PER_ELEMENT;o[k*c+z]=C===Float32Array?d.getFloat32(p,true):C===Uint16Array?d.getUint16(p,true):C===Uint32Array?d.getUint32(p,true):d.getUint8(p)}return o};
 for(const [q,buf] of [[r.source,model],[r.prior,prior]])for(const [i,o] of q.nodes.entries()){const n=q.j.nodes[i];if(n.matrix)eq(o.matrix.toArray(),n.matrix);else{if(n.translation)eq(o.position.toArray(),n.translation);if(n.rotation)eq(o.quaternion.toArray(),n.rotation);if(n.scale)eq(o.scale.toArray(),n.scale)}if(n.mesh===undefined)continue;for(const [k,p] of q.j.meshes[n.mesh].primitives.entries()){const x=o.children.filter(v=>v.isMesh)[k],mat=q.j.materials[p.material],pm=mat.pbrMetallicRoughness??{},rgba=pm.baseColorFactor;for(const [a,b] of [["POSITION","position"],["NORMAL","normal"],["TEXCOORD_0","uv"]])if(p.attributes[a]!==undefined)eq(x.geometry.attributes[b].array,kernel(buf,p.attributes[a]));else assert.equal(x.geometry.attributes[b],undefined);if(p.indices!==undefined)eq(x.geometry.index.array,kernel(buf,p.indices));else assert.equal(x.geometry.index,null);eq(x.material.color.toArray(),rgba.slice(0,3));assert.equal(x.material.opacity,rgba[3]);assert.equal(x.material.metalness,pm.metallicFactor??1);assert.equal(x.material.roughness,pm.roughnessFactor??1);assert.ok(!x.material.flatShading)}}
});
test("same original coupon/head/paths identity, source head y fixed and noncontact dry horizontal selection, historical comparison only",()=>{
 const r=rig();r.apply(initial.state);const a=r.metrics();eq(r.prior.root.position.toArray(),HISTORY_TRANSLATION);eq(r.prior.root.scale.toArray(),[1,1,1]);for(const [i,v] of [.6097000166773796,.3810021358672694,.5399600163213065].entries())near(a.historyBox.size[i],v);for(const [i,v] of [.465,.3585,.454].entries())near(a.sourceBox.size[i],v);assert.ok(a.dryVerticalGapM>.0051);
 for(const e of [initial,pending,done,unequal,reverse,idleDone]){r.apply(e.state);const b=r.metrics();eq([b.sourceBodyUUID,b.historyBodyUUID,b.couponUUID,b.headUUID,b.sourcePadUUIDs],[a.sourceBodyUUID,a.historyBodyUUID,a.couponUUID,a.headUUID,a.sourcePadUUIDs]);eq(b.headLocal[1],a.headRest[1]);near(b.dryVerticalGapM,a.dryVerticalGapM,1e-12);const p=new T.Box3().setFromObject(r.source.by[e.state.selected],true).getCenter(new T.Vector3());near(b.headLocal[0],p.x,1e-12);near(b.headLocal[2],p.z,1e-12);for(const [k,v] of Object.entries(b.pathVisibility)){assert.equal(v.uuid,a.pathVisibility[k].uuid);assert.equal(v.visible,e.state.links.some(x=>k===x.start+"-"+x.end))}for(const [k,v] of Object.entries(b.pendingVisibility))assert.equal(v,e.state.pending===k)}
 r.setMode("source");let b=r.metrics();eq(b.headLocal,b.headRest);assert.ok(b.sourceBodyVisible&&!b.historyBodyVisible&&!b.refinedVisible&&Object.values(b.pathVisibility).every(x=>!x.visible));r.setMode("prior");b=r.metrics();assert.ok(!b.sourceBodyVisible&&b.historyBodyVisible&&!b.refinedVisible&&b.headLocal===null&&b.dryVerticalGapM===null);r.setMode("refined");r.apply(null);assert.equal(r.metrics(),null);assert.equal(r.target("D_A"),null)
});
test("exact true original nearest native-shaped source controls, no through-hit on completed graph and passive labels",()=>{
 const r=rig();for(const e of [initial,pending,done,reverse]){r.apply(e.state);for(const k of Object.keys(SOURCE_HANDLES)){const c=cam(k==="Manipulator_ball"?"exterior":"coupon"),p=r.target(k).project(c),px=(p.x+1)*800,py=(1-p.y)*600,used=e.state.links.some(x=>x.start===k||x.end===k);
 for(const dx of [-.35,0,.35])for(const dy of [-.35,0,.35]){const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((Math.round(px)+dx)/800-1,1-(Math.round(py)+dy)/600),c);const h=r.firstHit(ray);assert.ok(h);if(used){assert.ok(h.source&&h.name===k||!h.source&&h.action===null)}else assert.ok(h.source&&!h.authored&&h.name===k&&h.action===SOURCE_HANDLES[k].action&&h.value===SOURCE_HANDLES[k].value,k+" "+JSON.stringify(h))}}}
 r.apply(initial.state);for(const o of r.labels){const c=cam(o.name.startsWith("pad")?"coupon":"console"),p=o.getWorldPosition(new T.Vector3()),h=cast(r,c,p);assert.ok(h&&!h.source&&!h.authored&&h.action===null&&h.name===o.name,JSON.stringify(h))}
 r.setMode("source");assert.equal(r.firstHit(new T.Raycaster()),null);r.setMode("prior");assert.equal(r.target("Manipulator_ball"),null)
});
test("five common fixed scale broad cameras contain every visible source/historical/refined vertex; authored labels fit exact macros",()=>{
 const r=rig();for(const e of [initial,done,unequal,reverse]){r.apply(e.state);for(const mode of ["source","prior","refined"]){r.setMode(mode);for(const v of ["whole","front","rear","side","top"]){const c=cam(v);r.root.traverse(o=>{if(!o.isMesh||!visible(o))return;const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){const p=o.localToWorld(new T.Vector3().fromBufferAttribute(a,i)).project(c);assert.ok(p.toArray().every(x=>Math.abs(x)<1),mode+"/"+v+"/"+o.name+"/"+p.toArray())}})}}}
 r.setMode("refined");r.apply(initial.state);for(const o of r.labels){const c=cam(o.name.startsWith("pad")?"coupon":"console"),{width:w,height:h}=o.geometry.parameters,a=o.localToWorld(new T.Vector3(0,-h/2,0)).project(c),b=o.localToWorld(new T.Vector3(0,h/2,0)).project(c);assert.ok(Math.hypot((a.x-b.x)*800,(a.y-b.y)*600)*.375>=12);for(const x of [-w/2,w/2])for(const y of [-h/2,h/2])assert.ok(o.localToWorld(new T.Vector3(x,y,0)).project(c).toArray().every(v=>Math.abs(v)<1),o.name);
 for(const x of [-w*.3,0,w*.3])for(const y of [-h*.3,0,h*.3]){const p=o.localToWorld(new T.Vector3(x,y,0)),h=cast(r,c,p);assert.ok(h?.name===o.name&&h.action===null&&!h.source,o.name+" "+JSON.stringify(h))}}
});
function chartFixture(width){
 const nodes=new Map(),make=tag=>({tag,attrs:{},style:{},dataset:{},children:[],textContent:"",setAttribute(k,v){this.attrs[k]=String(v)},append(x){this.children.push(x)},replaceChildren(...x){this.children=x},getBoundingClientRect(){return{width}}}),$=id=>{if(!nodes.has(id))nodes.set(id,make("svg"));return nodes.get(id)},document={createElementNS:(ns,tag)=>make(tag),createElement:tag=>make(tag)};
 const x=extract("const svgNS=","function archiveExact(");return new Function("$","document","machine","PADS",x+";return {drawCharts,get:$};")($,document,m,PADS)
}
test("current extracted chart uses exact discrete graph and original nominal path geometry and readable nominal typography",()=>{
 const font=fontAdvance();for(const width of [323,385,540,541,620,720,721,1200])for(const e of [initial,pending,done,unequal,reverse,idleDone]){const f=chartFixture(width);f.drawCharts(e.state);const a=f.get("panel-plot"),b=f.get("network-plot"),d=m.diagnostic(e.state);eq(JSON.parse(a.dataset.edges),d.graph.edges);eq(JSON.parse(a.dataset.components),d.graph.components);eq(a.children.filter(x=>x.attrs["data-link"]).map(x=>[x.attrs["data-start"],x.attrs["data-end"]]),d.graph.edges);eq(b.children.filter(x=>x.attrs["data-wire"]).map(x=>x.attrs["data-wire"]),d.originalNumerical.wires.map(w=>w.id));assert.equal(b.children.filter(x=>x.attrs["data-endpoint"]).length,2*e.state.links.length);
 for(const svg of [a,b]){const [,,W,H]=svg.attrs.viewBox.split(" ").map(Number),scale=(width-2)/W,boxes=[];for(const t of svg.children.filter(x=>x.tag==="text")){const fs=parseInt(t.style.fontSize,10),x=Number(t.attrs.x),y=Number(t.attrs.y),w=font.width(t.textContent)*fs,a=t.attrs["text-anchor"],left=x-(a==="middle"?w/2:a==="end"?w:0),b=[left,y-font.asc*fs,left+w,y-font.desc*fs];assert.ok(b[0]>=0&&b[1]>=0&&b[2]<=W&&b[3]<=H,width+"/"+t.textContent+"/"+b);assert.ok((font.asc-font.desc)*fs*scale>=9);boxes.push(b)}for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];assert.ok(Math.min(a[2],b[2])-Math.max(a[0],b[0])<=0||Math.min(a[3],b[3])-Math.max(a[1],b[1])<=0,width+"/"+i+"/"+j)}}}
});
test("exact original archive export only full byte match, separate non-authoritative report, live raw guard",()=>{
 const s=storage(raw(done)),q=storeSession(m,s);assert.ok(q.acquire());const files=[],reports=[],script=extract("function exportFile(","function askConsent("),archive=extract("function archiveExact(","function updateDisabled(");
 const f=new Function("session","machine","files","reports","forensicBytes","exampleText","terminal",`const observeRaw=()=>session.verifyCurrent(),known=()=>!session.unknown,liveContext=()=>true,state=()=>session.envelope.state,pretty=x=>JSON.stringify(x,null,2)+"\\n",report=x=>reports.push(x),refresh=()=>{},download=(bytes,name,type)=>files.push({bytes,name,type});${archive};${script};return exportFile;`)(q,m,files,reports,forensicBytes,fixture.toString(),terminal);
 f("report");f("archive");f("session");assert.equal(files.length,3);eq(JSON.parse(files[0].bytes),m.diagnostic(done.state));assert.equal(files[1].bytes,fixture.toString());assert.equal(files[2].bytes,raw(done));
 s.setRaw(raw(reverse));f("session");assert.equal(files.length,3);assert.equal(s.writes.length,0);assert.ok(q.unknown&&!q.leaseHeld);
 const t=storage(raw(reverse)),z=storeSession(m,t);assert.ok(z.acquire());const out=[];const g=new Function("session","machine","files","reports","forensicBytes","exampleText","terminal",`const observeRaw=()=>session.verifyCurrent(),known=()=>!session.unknown,liveContext=()=>true,state=()=>session.envelope.state,pretty=x=>JSON.stringify(x,null,2)+"\\n",report=x=>reports.push(x),refresh=()=>{},download=(bytes,name,type)=>files.push({bytes,name,type});${archive};${script};return exportFile;`)(z,m,out,reports,forensicBytes,fixture.toString(),terminal);g("archive");assert.equal(out.length,0);g("report");assert.equal(out.length,1);assert.equal(t.writes.length,0)
});
test("actual native source hit routing only exact source typed action, passive refused, IDs and source links bounded",()=>{
 const s=storage(raw(initial)),q=storeSession(m,s);assert.ok(q.acquire());const input=[],code='let mode="refined",consentPending=null,lastInput=null;const observedKnown=()=>session.verifyCurrent()&&!session.unknown,liveContext=()=>true,state=()=>session.envelope.state,report=()=>{},refresh=()=>input.push(lastInput);'+extract("function act(","function frame(")+extract("function doHit(","function onLoss(")+";return doHit;";const f=new Function("session","KEY_BODY","input",code)(q,KEY_BODY,input);
 assert.equal(f({name:"passive facade",action:null,source:false,authored:false},"Trusted native pointer"),false);assert.equal(s.writes.length,0);assert.equal(f({name:"Manipulator_ball",action:"record",value:null,source:true,authored:false},"Trusted native pointer"),true);assert.equal(q.envelope.state.pending,"D_A");assert.equal(f({name:"C_B",action:"select",value:"C_B",source:true,authored:false},"Trusted native pointer"),true);assert.equal(f({name:"Manipulator_ball",action:"record",value:null,source:true,authored:false},"Trusted native pointer"),true);eq(q.envelope.state,reverse.state);eq(input.map(x=>x.seq),[1,2,3]);
 const html=read("public/equipment-prototypes/08-01/current/index.html").toString(),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length);for(const x of app.matchAll(/\$\("([^"]+)"\)/g))assert.ok(ids.includes(x[1]),x[1]);for(const x of html.matchAll(/data-act="([^"]+)"/g))assert.ok(["select","record","cancel"].includes(x[1]));
 const z=gettersFixture(raw(done));assert.equal(z.f.knownArchive(),true);z.s.setRaw(raw(reverse));assert.equal(z.f.knownArchive(),null);assert.ok(z.counter.hidden&&!z.q.leaseHeld)
});
test("common whole-coupon view contains every original coupon and pad vertex; pad macro is explicit detail",()=>{
 const r=rig();for(const e of [initial,pending,done,unequal,reverse]){r.apply(e.state);const c=cam("coupon-front");for(const n of ["Carrier_coupon","Die","D_A","D_B","C_A","C_B"])r.source.by[n].traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++)assert.ok(o.localToWorld(new T.Vector3().fromBufferAttribute(a,i)).project(c).toArray().every(v=>Math.abs(v)<1),n)});const d=cam("coupon");for(const n of Object.keys(PADS))r.source.by[n].traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++)assert.ok(o.localToWorld(new T.Vector3().fromBufferAttribute(a,i)).project(d).toArray().every(v=>Math.abs(v)<1),n)})}
});
