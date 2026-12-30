import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {createHash} from "node:crypto";
import * as T from "../public/vendor/three/three.module.js";
import * as panel from "../public/equipment/07-04/solver.mjs";
import {SOURCE,FLAGS,DEVICE,SCHEMA,KEY_BODY,JOURNAL_MAX,STATIC,TRACK,ratio,observation,trajectory,makeStation,terminal} from "../public/equipment-prototypes/07-04/current/state.mjs";
import {KEY,storeSession,forensicBytes,canonicalUTF8,installContextGate,acquireLease} from "../public/equipment-prototypes/07-04/current/session.mjs";
import {decodeGLB,buildRig,SOURCE_HANDLES,VIEWS,BOARD_CENTER,HISTORY_TRANSLATION,DIAGRAM} from "../public/equipment-prototypes/07-04/current/rig.mjs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url)),sha=x=>createHash("sha256").update(x).digest("hex"),raw=JSON.stringify,eq=(a,b)=>assert.deepEqual(a,b),near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<=e,a+" vs "+b),app=read("public/equipment-prototypes/07-04/current/app.mjs").toString();
const model=read("public/equipment/07-04/echo-cellcyte-gen2.glb"),gz=read("public/simulations/crystal-palace/working-models/07-04.glb.gz"),prior=gunzipSync(gz),fixture=read("public/equipment/07-04/example-metadata.json"),m=makeStation(panel,JSON.parse(fixture));
const initial=m.make(),add=(e,...actions)=>actions.reduce((r,x)=>m.append(r,...(Array.isArray(x)?x:[x])),e),diagonal=add(initial,"source-view"),done=add(initial,"track-evaluate"),unequal=add(initial,["track-frame","F1"],"track-evaluate"),zero=add(initial,["track-frame","F2"],"track-evaluate"),touch=add(initial,["track-frame","F5"],"track-evaluate"),reverse=add(initial,"source-view",["track-frame","F4"],"track-evaluate"),idleDone=add(done,"track-clear");
function storage(seed=null){let value=seed;const q={reads:0,writes:[],denyRead:false,denyWrite:false,badReadback:false,getItem(){q.reads++;if(q.denyRead)throw Error("denied native storage read");return value},setItem(k,v){if(q.denyWrite)throw new DOMException("targeted storage fault","QuotaExceededError");q.writes.push(v);value=q.badReadback?"bad readback":v},setRaw(v){value=v},get raw(){return value}};return q}
const rig=()=>buildRig(T,model,prior),visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};
function cam(v){const q=VIEWS[v],c=new T.OrthographicCamera(-q.w/2,q.w/2,q.w*3/8,-q.w*3/8,.001,25);c.position.fromArray(q.p);c.lookAt(new T.Vector3(...q.t));c.updateMatrixWorld(true);return c}
function cast(r,c,p){const n=p.clone().project(c),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(n.x,n.y),c);return r.firstHit(ray)}
function extract(name,next){const a=app.indexOf(name),b=app.indexOf(next,a+name.length);assert.ok(a>=0&&b>a,name+" / "+next);return app.slice(a,b)}
test("exact cached/raw first acquisition and restore refuse peer change without silent adoption",()=>{
 for(const peer of [raw(reverse),null]){const s=storage(raw(initial)),q=storeSession(m,s);s.setRaw(peer);assert.equal(q.acquire(),false);assert.equal(q.unknown,true);assert.equal(q.leaseHeld,false);assert.equal(s.writes.length,0);assert.throws(()=>q.exportCurrent())}
 const s=storage(raw(initial)),q=storeSession(m,s);assert.ok(q.acquire());q.lose();s.setRaw(raw(reverse));assert.equal(q.restore(),false);assert.equal(q.unknown,true);assert.equal(s.writes.length,0);
});
test("native quota and uncertain write readback fail closed, preserve exact prior on refusal",()=>{
 const s=storage(raw(initial)),q=storeSession(m,s);assert.ok(q.acquire());s.denyWrite=true;assert.throws(()=>q.act("track-evaluate"));assert.equal(s.raw,raw(initial));assert.equal(q.writable,false);assert.equal(q.unknown,false);assert.equal(q.exportCurrent(),raw(initial));
 const t=storage(raw(initial)),z=storeSession(m,t);assert.ok(z.acquire());t.badReadback=true;assert.throws(()=>z.act("track-evaluate"));assert.equal(z.unknown,true);assert.equal(z.canExport,false);assert.equal(z.leaseHeld,false);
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
 const f=new Function("session","known","window","counter","diag","KEY_BODY",`let departed=false,consentPending={},lastInput={cached:true};const liveContext=()=>true,state=()=>session.envelope.state;const withdraw=(s,release)=>{counter.withdraw++;counter.hidden=true;if(release)counter.release++;consentPending=null;lastInput=null};const pretty=x=>JSON.stringify(x,null,2)+"\\n",exampleText=JSON.stringify(diag.diagnostic(diag.append(diag.make(),"source-view").state).sourcePanel.metadata,null,2)+"\\n",machine=diag,rig={metrics:()=>({bodyId:KEY_BODY}),target:()=>({})},sceneAudit=()=>({cached:true}),project=()=>({cached:true}),rayAt=()=>({cached:true});${src};return window.rasterTrackInspection;`)(q,known,w,counter,m,KEY_BODY);
 return {s,q,counter,f};
}
for(const getter of ["writable","leaseHeld","unknownSaved","corrupt","canRepair","busy","snapshot","diagnostic","knownArchive","checkpoint","metrics","scene","lastInput","target","hit"])test("first public getter live raw guard before notification: "+getter,()=>{
 for(const kind of ["change","clear","denial"]){const q=gettersFixture();if(kind==="change")q.s.setRaw(raw(reverse));else if(kind==="clear")q.s.setRaw(null);else q.s.denyRead=true;
  const a=q.f[getter],value=typeof a==="function"?a("select_complete",0):a;if(getter==="unknownSaved")assert.equal(value,true);else if(["writable","leaseHeld","corrupt","canRepair","busy"].includes(getter))assert.equal(value,false);else assert.equal(value,null);assert.ok(q.counter.hidden&&q.counter.release>=1);assert.ok(q.q.unknown&&!q.q.leaseHeld&&!q.q.canExport);assert.equal(q.s.writes.length,0)}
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
test("actual raster track context loss/restoration handlers keep exact saved math and never issue a false process or hold event",()=>{
 for(const peer of [false,true]){const s=storage(raw(done)),q=storeSession(m,s);assert.ok(q.acquire());let nativeLost=false,accepted=null;const log={clear:0,withdraw:[],refresh:0,resize:0,report:[]},renderer={getContext:()=>({isContextLost:()=>nativeLost})},contextGate={accepted:e=>e===accepted};const source=extract("function onLoss(","async function startXR(");
  const f=new Function("session","contextGate","renderer","log",`let contextReady=true,operatorEpoch=1,lastInput={},pointerDown={},diagnostic={};const observeRaw=()=>session.verifyCurrent(),closeConsent=()=>log.clear++,withdraw=(msg,release)=>{log.withdraw.push({msg,release});if(release)session.release()},resize=()=>log.resize++,refresh=()=>log.refresh++,report=s=>log.report.push(s);${source};return {onLoss,onRestore,context:()=>contextReady};`)(q,contextGate,renderer,log);const e={preventDefault(){this.prevented=true}};f.onLoss(e);assert.equal(f.context(),true);assert.equal(s.writes.length,0);nativeLost=true;accepted=e;f.onLoss(e);assert.equal(e.prevented,true);assert.equal(f.context(),false);assert.equal(q.writable,false);assert.equal(q.leaseHeld,true);assert.equal(s.raw,raw(done));assert.equal(s.writes.length,0);assert.equal(q.envelope.state.receipt.frameId,"F0");if(peer)s.setRaw(raw(reverse));nativeLost=false;accepted={};f.onRestore(accepted);if(peer){assert.ok(q.unknown&&!q.leaseHeld&&!q.writable);assert.equal(log.refresh,0);assert.equal(s.raw,raw(reverse))}else{assert.ok(q.writable&&q.leaseHeld);assert.equal(log.refresh,1);assert.equal(s.raw,raw(done))}assert.equal(s.writes.length,0)}
});
function earlyBootFixture(waitAt){
 const s=storage(raw(initial)),foreign=storage("foreign"),log={global:0,foreign:0,denied:false,verified:0,fontLoad:0,fontReady:0,sourceBlob:0,revoke:0,session:0,setup:0,lease:0,observations:0,reveal:0,withdraw:[],report:[]},window={};
 let unblock,ready;const pause=new Promise(r=>unblock=r),reached=new Promise(r=>ready=r);
 const stop=stage=>{if(waitAt!==stage)return Promise.resolve();ready();return pause};
 const document={fonts:{async load(){log.fontLoad++;await stop("font-load")},get ready(){log.fontReady++;return stop("font-ready")}},documentElement:{dataset:{theme:"light"}}};
 const scope={get localStorage(){log.global++;if(log.denied)throw Error("controlled global accessor denial");return s},get sessionStorage(){log.foreign++;return foreign}};
 const originals={"echo-cellcyte-gen2.glb":model,"solver.mjs":read("public/equipment/07-04/solver.mjs"),"example-metadata.json":fixture,"interactions.json":read("public/equipment/07-04/interactions.json"),"07-04.glb.gz":gz};
 const verified=async (url,expected)=>{log.verified++;const b=originals[url.split("/").at(-1)];assert.equal(sha(b),expected);await stop("source");return b};
 const sourceURL={createObjectURL(){log.sourceBlob++;return "data:text/javascript;base64,"+originals["solver.mjs"].toString("base64")},revokeObjectURL(){log.revoke++}};
 const capture=extract("function captureStorageAreas(","captureStorageAreas();\nwindow.addEventListener("),pagehide=extract("function onPageHide(","window.addEventListener(\"pagehide\""),init=extract("async function init(){","\nupdateDisabled();withdraw(");
 const actual=new Function("scope","window","document","log","verified","digest","URL","SOURCE","KEY","makeStation","storeActual","STATIC",`with(scope){let localArea=null,sessionArea=null,storage=null,bootInvalidated=false,session=null,machine=null,panel=null,example=null,exampleText="",departed=false,raf=0,renderer=null,sourceReady=false,contextReady=false;const base="/equipment/07-04/",storeSession=(...a)=>{log.session++;return storeActual(...a)},setupScene=()=>log.setup++,bindLease=async()=>{log.lease++;return session.acquire()},observeRaw=()=>{log.observations++;return session.verifyCurrent()},known=()=>!!session&&!session.unknown,liveContext=()=>true,setView=()=>log.reveal++,theme=()=>log.reveal++,refresh=()=>log.reveal++,report=x=>log.report.push(x),withdraw=(...x)=>log.withdraw.push(x); ${capture};${pagehide};${init};captureStorageAreas();return {init,onStorage,onPageHide,inspect:()=>({bootInvalidated,departed,session})};}`)(scope,window,document,log,verified,async b=>sha(Buffer.from(b)),sourceURL,SOURCE,KEY,makeStation,storeSession,STATIC);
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
function apply(r,e){r.apply(e.state,m.diagnostic(e.state))}
test("exact original source model, solver mirror, metadata, interaction and historical pins",()=>{
 for(const [p,k] of [["echo-cellcyte-gen2.glb","model"],["solver.mjs","panel"],["example-metadata.json","example"],["interactions.json","interactions"]])assert.equal(sha(read("public/equipment/07-04/"+p)),SOURCE[k]);
 assert.equal(sha(read("src/lib/equipment/07-04/solver.mjs")),SOURCE.panel);assert.equal(sha(gz),SOURCE.installed);assert.equal(sha(prior),SOURCE.installedDecoded);eq([model.length,gz.length,prior.length],[48644,47705,453368]);const x=JSON.parse(read("public/equipment/07-04/interactions.json"));eq([x.nodes,x.draws,x.triangles],[9,24,592]);eq(Object.keys(x.anchors),["drawing_display","select_complete","select_cropped","select_blank","fixed_deck"]);assert.equal(x.anchors.fixed_deck.action,undefined);
});
test("original exact full raster byte digests/metadata archive separate from authored track",()=>{
 const hashes={complete:"70c85a0fb2e0e0348249d16ba345d9fea27a1bcfa92e16d37920ab8d072cd2e7",cropped:"2d4f998c210b14f8b94dae3150e7f6230bdfaec108b3c0a58220afd9dcb2f905",blank:"e10a833d04f730eab1be496580fd40b8b90aaffc48a56dc4dbb301e7966217a1"};
 for(const name of STATIC){const d=m.diagnostic(add(initial,["source-select",name]).state);assert.equal(sha(raw(d.sourcePanel.result)),hashes[name]);eq(d.sourcePanel.result,panel.read(name));assert.equal(d.sourcePanel.read,true);assert.equal(d.sourcePanel.originalExampleMatches,name==="complete");assert.equal(d.evaluated,null)}
 const d=m.diagnostic(diagonal.state);assert.equal(JSON.stringify(d.sourcePanel.metadata,null,2)+"\n",fixture.toString());assert.equal(d.sourcePanel.metadata.raster.grayscale,undefined);assert.equal(m.diagnostic(initial.state).sourcePanel.read,false);assert.equal(m.diagnostic(initial.state).sourcePanel.originalExampleMatches,false);assert.equal(m.diagnostic(add(diagonal,"source-view").state).sourcePanel.originalExampleMatches,false);
});
test("exact independently scanned authored raster and nominal centroids, missing null and clipped/blank distinct",()=>{
 const rows=trajectory().rows;eq(rows.map(x=>x.tMs),[0,2000,5000,9000,11000,14000,17000]);eq(rows.map(x=>x.visiblePixels),[1120,1120,null,1120,1120,784,0]);eq(rows.map(x=>x.status),["complete","complete","missing","complete","complete","edge-clipped","blank"]);
 for(const q of rows){assert.equal(q.trackId,KEY_BODY);const o=observation(q.frameId);if(o.raster===null){assert.equal(o.visiblePixels,null);assert.equal(o.centerNominalUm,null);continue}const bright=o.raster.grayscale.map((v,i)=>v>=128?i:null).filter(v=>v!==null);assert.equal(bright.length,o.visiblePixels);if(o.status==="complete"){assert.equal(bright.length,40*28);const x=bright.reduce((s,i)=>s+i%128,0)/bright.length,y=bright.reduce((s,i)=>s+Math.floor(i/128),0)/bright.length;eq([x,y],o.centerPx);eq([x*250,y*200],o.centerNominalUm)}else assert.equal(o.centerNominalUm,null)}
 eq(rows.map(x=>x.centerNominalUm),[[15625,9300],[16625,9700],null,[18625,10300],[19625,9900],null,null]);
});
test("exact rational authored velocity only adjacent complete frames, no bridge across missing or incomplete",()=>{
 const rows=trajectory().rows;eq(rows.map(r=>r.elapsedMs),[null,2000,3000,4000,2000,3000,3000]);eq(rows.map(r=>r.deltaNominalUm),[null,[1000,400],null,null,[1000,-400],null,null]);eq(rows.map(r=>r.velocityNominalMmPerS),[null,[{num:1,den:2},{num:1,den:5}],null,null,[{num:1,den:2},{num:-1,den:5}],null,null]);eq(rows.map(r=>r.speedSquaredNominalMm2PerS2),[null,{num:29,den:100},null,null,{num:29,den:100},null,null]);eq(rows.map(r=>r.gap),[false,false,true,true,false,true,true]);eq(ratio(0,2),{num:0,den:1});assert.throws(()=>ratio(1,0));assert.throws(()=>ratio(NaN,1));for(const k of Object.keys(FLAGS).filter(x=>!["virtualOnly","documentaryPassiveFrame","authoredInertRectangleTrack"].includes(x)))assert.equal(FLAGS[k],false);
});
test("canonical replay contains discrete source inputs and authored requested frame only, no generated raster or derived positions",()=>{
 const e=add(reverse,"track-clear",["track-frame","F2"],"track-evaluate");for(const q of [initial,diagonal,done,unequal,zero,touch,reverse,idleDone,e]){eq(m.parse(raw(q)),q);assert.ok(!raw(q).includes('"grayscale"')&&!raw(q).includes('"centerNominalUm"')&&!raw(q).includes('"velocityNominalMmPerS"'))}
 assert.equal(m.diagnostic(e.state).evaluated.result.velocityNominalMmPerS,null);assert.equal(m.diagnostic(e.state).selected.raster,null);assert.equal(m.diagnostic(add(e,"track-next").state).evaluated,null);assert.equal(m.diagnostic(add(e,"source-view").state).evaluated.request.frameId,"F2");assert.throws(()=>add(initial,"track-prev"),/boundary/);assert.throws(()=>add(initial,"track-first"),/boundary/);assert.throws(()=>add(add(initial,["track-frame","F6"]),"track-next"),/boundary/);
 for(const r of [" "+raw(initial),raw(initial)+"\n",raw(initial).replace('"schema":','"schema":"shadow","schema":'),raw({...initial,state:{...initial.state,trackFrame:"F4"}}),raw({...done,state:{...done.state,receipt:{...done.state.receipt,output:1}}})])assert.throws(()=>m.parse(r));
 for(const x of ["culture","acquire","image","stimulate","calibrate","exposure","temperature","assay","camera","plate"])assert.throws(()=>add(initial,[x,{}]));for(const p of [null,{},"F0 ","__proto__",1])assert.throws(()=>add(initial,["track-frame",p]));
 let q=initial;for(let i=0;i<JOURNAL_MAX;i++)q=add(q,"source-view");assert.ok(terminal(q.state));eq(m.parse(raw(q)),q);assert.throws(()=>add(q,"track-clear"),/capacity/);assert.equal(q.journal.length,192);
});
test("both source and historical exact native vertex/index/normal/material/matrix arrays preserved",()=>{
 const r=rig(),stats=j=>j.nodes.reduce((s,n)=>{for(const p of j.meshes[n.mesh].primitives){s[0]++;s[1]+=j.accessors[p.indices??p.attributes.POSITION].count/3;s[2]+=p.attributes.NORMAL===undefined?1:0}return s},[0,0,0]);
 const a=decodeGLB(model).j,b=decodeGLB(prior).j;eq([a.nodes.length,a.meshes.length,b.nodes.length,b.meshes.length],[9,9,7,7]);eq(stats(a),[24,592,0]);eq(stats(b),[7,6208,0]);assert.ok(!a.images?.length&&!b.images?.length);
 const kernel=(buf,i)=>{const {j,b,bin}=decodeGLB(buf),a=j.accessors[i],v=j.bufferViews[a.bufferView],C={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType],c={SCALAR:1,VEC2:2,VEC3:3}[a.type],d=new DataView(b),start=bin+(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??C.BYTES_PER_ELEMENT*c,o=new C(a.count*c);for(let k=0;k<a.count;k++)for(let z=0;z<c;z++){let p=start+k*stride+z*C.BYTES_PER_ELEMENT;o[k*c+z]=C===Float32Array?d.getFloat32(p,true):C===Uint16Array?d.getUint16(p,true):d.getUint32(p,true)}return o};
 for(const [q,buf] of [[r.source,model],[r.prior,prior]])for(const [i,o] of q.nodes.entries()){const n=q.j.nodes[i];if(n.matrix)eq(o.matrix.toArray(),n.matrix);if(n.translation)eq(o.position.toArray(),n.translation);for(const [k,p] of q.j.meshes[n.mesh].primitives.entries()){const x=o.children.filter(v=>v.isMesh)[k],mat=q.j.materials[p.material],pm=mat.pbrMetallicRoughness??{},rgba=pm.baseColorFactor;for(const [a,b] of [["POSITION","position"],["NORMAL","normal"],["TEXCOORD_0","uv"]])if(p.attributes[a]!==undefined)eq(x.geometry.attributes[b].array,kernel(buf,p.attributes[a]));else assert.equal(x.geometry.attributes[b],undefined);if(p.indices!==undefined)eq(x.geometry.index.array,kernel(buf,p.indices));else assert.equal(x.geometry.index,null);eq(x.material.color.toArray(),rgba.slice(0,3));assert.equal(x.material.opacity,rgba[3]);assert.equal(x.material.metalness,pm.metallicFactor);assert.equal(x.material.roughness,pm.roughnessFactor);assert.ok(!x.material.flatShading)}}
});
test("single passive historical body rigid datum, exact source desk separate and authored diagram disjoint",()=>{
 const r=rig();apply(r,initial);const a=r.metrics();eq(r.prior.root.position.toArray(),HISTORY_TRANSLATION);eq(r.prior.root.scale.toArray(),[1,1,1]);for(let i=0;i<3;i++){near(a.sourceBox.min[i],a.historyBox.min[i]);near(a.sourceBox.max[i],a.historyBox.max[i]);near(a.sourceBox.size[i],[.4953,.32004,.4064][i])}
 assert.ok(a.historyBox.max[0]<a.deskBox.min[0]&&a.deskBox.max[0]<a.teachingBox.min[0]);near(a.deskBox.max[2],.19);eq([a.sourceBodyVisible,a.historyBodyVisible,a.deskVisible,a.teachingVisible,a.insetVisible],[false,true,true,true,true]);
 r.setMode("source");let b=r.metrics();eq([b.sourceBodyVisible,b.historyBodyVisible,b.deskVisible,b.teachingVisible,b.insetVisible],[true,false,true,false,false]);r.setMode("prior");b=r.metrics();eq([b.sourceBodyVisible,b.historyBodyVisible,b.deskVisible,b.teachingVisible,b.insetVisible],[false,true,false,false,false]);r.setMode("refined");assert.equal(r.metrics().deskUUID,a.deskUUID);r.apply(null);assert.equal(r.metrics(),null);assert.equal(r.target("select_complete"),null)
});
test("same authored complete diagram marker identity and exact position/size; missing/blank hide, clipped fragment separate",()=>{
 const r=rig();apply(r,initial);const a=r.metrics();for(const v of TRACK.frames){const e=add(initial,["track-frame",v.id]);apply(r,e);const b=r.metrics(),o=observation(v.id);eq([b.markerUUID,b.fragmentUUID,b.trackBodyUUID,b.sourceDisplayUUID],[a.markerUUID,a.fragmentUUID,a.trackBodyUUID,a.sourceDisplayUUID]);assert.equal(b.markerVisible,o.status==="complete");assert.equal(b.fragmentVisible,o.status==="edge-clipped");if(o.centerPx){eq(b.markerLocal,[(o.centerPx[0]-63.5)*DIAGRAM.pixelXM,.092,-.04+(o.centerPx[1]-47.5)*DIAGRAM.pixelYM]);b.markerBox.size.forEach((x,i)=>near(x,[.1,.003,.056][i]))}else assert.equal(b.markerLocal,null);if(o.status==="edge-clipped"){eq(b.fragmentScale,[28/40,1,1]);near(b.fragmentBox.size[0],.070)}else assert.equal(b.fragmentBox,null)}
});
test("actual fixed nearest visible original source controls, separate authored keys, passive original display inset and body",()=>{
 const r=rig();apply(r,initial);for(const n of Object.keys(SOURCE_HANDLES)){const view=n==="drawing_display"?"display":"desk-top";const h=cast(r,cam(view),r.target(n));assert.ok(h?.source&&!h.authored&&h.name===n&&h.action===SOURCE_HANDLES[n].action&&h.value===SOURCE_HANDLES[n].value,JSON.stringify(h))}
 for(const [n,a] of [["FIRST","track-first"],["PREV","track-prev"],["NEXT","track-next"],["READ","track-evaluate"]]){const h=cast(r,cam("track-top"),r.target(n));assert.ok(h?.authored&&!h.source&&h.name.startsWith(n)&&h.action===a,JSON.stringify(h))}
 const h=cast(r,cam("display"),new T.Vector3(.255,.261,-.0059));assert.equal(h.name,"authored inset exact original raster pixels");assert.equal(h.action,null);assert.ok(!h.source&&!h.authored);
 const z=cast(r,cam("front-exterior"),new T.Vector3(-.218,.294,-.1662));assert.ok(z&&!z.action&&!z.source&&!z.authored,JSON.stringify(z));r.setMode("source");assert.equal(r.firstHit(new T.Raycaster()),null)
});
test("five common broad cameras cover exact all visible comparator and teaching vertices, macro label ink bounds",()=>{
 const r=rig();for(const e of [done,touch,zero,reverse]){apply(r,e);for(const mode of ["source","prior","refined"]){r.setMode(mode);for(const v of ["whole","front","rear","side","top"]){const c=cam(v);r.root.traverse(o=>{if(!o.isMesh||!visible(o))return;const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){const p=o.localToWorld(new T.Vector3().fromBufferAttribute(a,i)).project(c);assert.ok(p.toArray().every(x=>Math.abs(x)<=1),mode+"/"+v+"/"+o.name+"/"+p.toArray())}})}}}r.setMode("refined");
 for(const [v,name] of [["desk","source desk legend"],["track","track face legend"],["track-top","track top legend"],["track-top","track axes legend"]]){const c=cam(v),o=r.labels.find(x=>x.name===name),p=o.getWorldPosition(new T.Vector3()).project(c),a=o.localToWorld(new T.Vector3(0,-o.userData.labelHeight/2,0)).project(c),b=o.localToWorld(new T.Vector3(0,o.userData.labelHeight/2,0)).project(c);assert.ok(p.toArray().every(x=>Math.abs(x)<1)&&Math.hypot((a.x-b.x)*800,(a.y-b.y)*600)*.375>=12,v+"/"+name)}
});
function chartFixture(width){
 const nodes=new Map(),make=tag=>({tag,attrs:{},style:{},dataset:{},children:[],textContent:"",setAttribute(k,v){this.attrs[k]=String(v)},append(x){this.children.push(x)},replaceChildren(...x){this.children=x},getBoundingClientRect(){return{width}}}),$=id=>{if(!nodes.has(id))nodes.set(id,make("svg"));return nodes.get(id)},document={createElementNS:(ns,tag)=>make(tag),createElement:tag=>make(tag)};
 const x=extract("const svgNS=","function archiveExact(");return new Function("$","document","machine",x+";return {drawCharts,get:$};")($,document,m)
}
test("actual chart extraction exact original pixel bounds, irregular timeline and only adjacent valid line segments",()=>{
 for(const width of [323,385,540,541,620,720,721,1200])for(const frame of TRACK.frames){const e=add(add(initial,["source-select",STATIC[TRACK.frames.indexOf(frame)%3]]),["track-frame",frame.id]),f=chartFixture(width);f.drawCharts(e.state);const a=f.get("panel-plot"),b=f.get("network-plot"),d=m.diagnostic(e.state);eq([a.dataset.frame,a.dataset.status,a.dataset.pixels,a.dataset.bounds],[d.sourcePanel.result.frameId,d.sourcePanel.result.measurement.status,String(d.sourcePanel.result.measurement.visiblePixels),String(d.sourcePanel.result.measurement.visibleBoundsPx)]);eq(b.children.filter(x=>x.attrs["data-interval"]).map(x=>x.attrs["data-interval"]),["F0-F1","F0-F1","F3-F4","F3-F4"]);eq(b.children.filter(x=>x.attrs["data-gap"]).map(x=>x.attrs["data-gap"]),["F2","F5","F6"]);assert.equal(b.dataset.frame,frame.id);assert.equal(b.dataset.velocity,d.row.velocityNominalMmPerS?.map(v=>v.num+"/"+v.den).join(",")??"null")}
});
test("actual chart nominal pinned Gothic text bounds >=9px and no overlap across all widths and states",()=>{
 const font=fontAdvance();for(const width of [323,385,540,541,620,720,721,1200])for(const frame of TRACK.frames){const f=chartFixture(width);f.drawCharts(add(initial,["track-frame",frame.id]).state);for(const id of ["panel-plot","network-plot"]){const svg=f.get(id),[,,W,H]=svg.attrs.viewBox.split(" ").map(Number),scale=(width-2)/W,boxes=[];for(const t of svg.children.filter(x=>x.tag==="text")){const fs=parseInt(t.style.fontSize,10),x=Number(t.attrs.x),y=Number(t.attrs.y),w=font.width(t.textContent)*fs,a=t.attrs["text-anchor"],left=x-(a==="middle"?w/2:a==="end"?w:0),b=[left,y-font.asc*fs,left+w,y-font.desc*fs];assert.ok(b[0]>=0&&b[1]>=0&&b[2]<=W&&b[3]<=H,id+"/"+width+"/"+t.textContent+"/"+b);assert.ok((font.asc-font.desc)*fs*scale>=9);boxes.push(b)}for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];assert.ok(Math.min(a[2],b[2])-Math.max(a[0],b[0])<=0||Math.min(a[3],b[3])-Math.max(a[1],b[1])<=0,id+"/"+width+"/"+i+"/"+j)}}}
});
test("actual source export dispatch exact archive and separate live raster/track, immediate raw recheck before download",()=>{
 const e=add(diagonal,["track-frame","F1"],"track-evaluate"),s=storage(raw(e)),q=storeSession(m,s);assert.ok(q.acquire());const files=[],reports=[],script=extract("function exportFile(","function askConsent("),archive=extract("function archiveExact(","function updateDisabled(");
 const f=new Function("session","m","files","reports","forensicBytes","exampleText",`const observeRaw=()=>session.verifyCurrent(),known=()=>!session.unknown,liveContext=()=>true,state=()=>session.envelope.state,pretty=x=>JSON.stringify(x,null,2)+"\\n",machine=m,report=x=>reports.push(x),refresh=()=>{},download=(bytes,name,type)=>files.push({bytes,name,type});${archive};${script};return exportFile;`)(q,m,files,reports,forensicBytes,fixture.toString());
 f("panel");f("archive");f("network");f("session");assert.equal(files.length,4);eq(JSON.parse(files[0].bytes),m.diagnostic(e.state).sourcePanel.result);assert.equal(files[1].bytes,fixture.toString());assert.equal(JSON.parse(files[2].bytes).schema,"bts.07-04.authored-inert-track-report.v1");assert.equal(files[3].bytes,raw(e));
 s.setRaw(raw(reverse));f("panel");assert.equal(files.length,4);assert.equal(s.writes.length,0);assert.ok(q.unknown&&!q.leaseHeld);
 const t=storage(raw(e)),z=storeSession(m,t);assert.ok(z.acquire());const out=[],bad={diagnostic(st){const d=m.diagnostic(st);t.setRaw(raw(reverse));return d}};const g=new Function("session","m","files","reports","forensicBytes","exampleText",`const observeRaw=()=>session.verifyCurrent(),known=()=>!session.unknown,liveContext=()=>true,state=()=>session.envelope.state,pretty=x=>JSON.stringify(x,null,2)+"\\n",machine=m,report=x=>reports.push(x),refresh=()=>{},download=(bytes,name,type)=>files.push({bytes,name,type});${archive};${script};return exportFile;`)(z,bad,out,reports,forensicBytes,fixture.toString());g("panel");assert.equal(out.length,0);assert.equal(t.writes.length,0);assert.ok(z.unknown)
});
test("actual source hit routing only exact source and authored typed actions, passive refuses without write",()=>{
 const s=storage(raw(initial)),q=storeSession(m,s);assert.ok(q.acquire());const input=[],code='let mode="refined",consentPending=null,lastInput=null;const observedKnown=()=>session.verifyCurrent()&&!session.unknown,liveContext=()=>true,state=()=>session.envelope.state,report=()=>{},refresh=()=>input.push(lastInput);'+extract("function act(","function frame(")+extract("function doHit(","function onLoss(")+";return doHit;";const f=new Function("session","KEY_BODY","input",code)(q,KEY_BODY,input);
 assert.equal(f({name:"passive frame",action:null,source:false,authored:false},"Trusted native pointer"),false);assert.equal(s.writes.length,0);assert.equal(f({name:"select_cropped",action:"source-select",value:"cropped",source:true,authored:false},"Trusted native pointer"),true);assert.equal(q.envelope.state.sourceFrame,"cropped");assert.equal(f({name:"NEXT key",action:"track-next",value:null,source:false,authored:true},"Trusted native pointer"),true);assert.equal(q.envelope.state.trackFrame,"F1");eq(input.map(x=>x.seq),[1,2]);assert.equal(s.writes.length,2)
});
test("all actual UI IDs/actions and source links bounded; exact archive getter live guard",()=>{
 const html=read("public/equipment-prototypes/07-04/current/index.html").toString(),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length);for(const x of app.matchAll(/\$\("([^"]+)"\)/g))assert.ok(ids.includes(x[1]),x[1]);for(const x of html.matchAll(/data-act="([^"]+)"/g))assert.ok(["source-select","source-view","track-first","track-prev","track-next","track-frame","track-evaluate","track-clear"].includes(x[1]));
 const q=gettersFixture(raw(diagonal));assert.equal(q.f.knownArchive(),true);q.s.setRaw(raw(reverse));assert.equal(q.f.knownArchive(),null);assert.ok(q.counter.hidden&&!q.q.leaseHeld);assert.equal(q.s.writes.length,0)
});

test("real source handle centers have robust nearest same-name native-shaped pixels, never through an overlay",()=>{
 const r=rig();apply(r,initial);
 for(const n of [...Object.keys(SOURCE_HANDLES),"FIRST","PREV","NEXT","READ"]){const source=Object.hasOwn(SOURCE_HANDLES,n),c=cam(n==="drawing_display"?"display":source?"desk-top":"track-top"),v=r.target(n).project(c),px=(1+v.x)*800,py=(1-v.y)*600;
  for(const dx of [-.35,0,.35])for(const dy of [-.35,0,.35]){const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((Math.round(px)+dx)/800-1,1-(Math.round(py)+dy)/600),c);const h=r.firstHit(ray);assert.ok(h&&h.source===source&&h.authored===!source&&(source?h.name===n:h.name.startsWith(n)),n+" "+px+","+py+" "+JSON.stringify(h))}
 }
});
test("authored inset exact original raster orientation and byte values, no changes to source pixels or model",()=>{
 const r=rig(),identity=r.texture.image.data;for(const frame of STATIC){const e=add(initial,["source-select",frame]);apply(r,e);const p=panel.read(frame).raster.grayscale;assert.equal(r.texture.image.data,identity);for(let y=0;y<96;y++)for(let x=0;x<128;x++){const i=((95-y)*128+x)*4;eq(Array.from(identity.subarray(i,i+4)),[p[y*128+x],p[y*128+x],p[y*128+x],255])}}
});

test("fixed common desk view contains every exact source/refined desk vertex and the passive plaque at native-shaped pixels",()=>{
 // Actual V3 authored desk macro cropped at both vertical ends. Keep the
 // same center, orientation and 4:3 frame; the sole fixed span is .62 m.
 eq(VIEWS,{whole:{p:[1.35,.98,2.2],t:[.25,.17,0],w:1.86},front:{p:[.25,.17,2],t:[.25,.17,0],w:1.64},rear:{p:[.25,.17,-2],t:[.25,.17,0],w:1.64},side:{p:[2,.17,0],t:[.25,.17,0],w:1.64},top:{p:[.25,2,.000001],t:[.25,.17,0],w:1.64},exterior:{p:[.45,.70,1.18],t:[-.218,.16,-.013],w:.77},"front-exterior":{p:[-.218,.16,1],t:[-.218,.16,-.013],w:.65},"rear-exterior":{p:[-.218,.16,-1],t:[-.218,.16,-.013],w:.65},desk:{p:[.45,.55,.9],t:[.255,.17,.04],w:.62},"desk-top":{p:[.255,1,.145001],t:[.255,.091,.145],w:.34},display:{p:[.255,.261,1],t:[.255,.261,-.009],w:.35},track:{p:[1.06,.63,.92],t:[.735,.15,.015],w:.61},"track-top":{p:[.735,1.3,.015001],t:[.735,.089,.015],w:.50}});
 const r=rig();apply(r,initial);const c=cam("desk"),old=new T.OrthographicCamera(-.52/2,.52/2,.52*3/8,-.52*3/8,.001,25);old.position.fromArray(VIEWS.desk.p);old.lookAt(new T.Vector3(...VIEWS.desk.t));old.updateMatrixWorld(true);
 eq(c.matrixWorld.toArray(),old.matrixWorld.toArray());eq(c.matrixWorldInverse.toArray(),old.matrixWorldInverse.toArray());
 for(const [mode,expectedCount] of [["source",408],["refined",416]]){r.setMode(mode);const before=new T.Box3(),after=new T.Box3();let count=0;
  r.desk.traverse(o=>{if(!o.isMesh||!visible(o))return;const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){count++;const p=o.localToWorld(new T.Vector3().fromBufferAttribute(a,i));before.expandByPoint(p.clone().project(old));const n=p.clone().project(c);after.expandByPoint(n);assert.ok(n.toArray().every(x=>Math.abs(x)<1),mode+"/"+o.name+"/"+n.toArray())}});
  assert.equal(count,expectedCount);near(before.min.y,-1.1282797952091768);near(before.max.y,1.0819605888476134);near(after.min.y,-.9462991830786646);near(after.max.y,.9074508164528372);near(after.min.x,-.5952244904673761);near(after.max.x,.6000897414395124)
 }
 const o=r.labels.find(x=>x.name==="source desk legend"),{width:w,height:h}=o.geometry.parameters;eq([w,h],[.296,.025]);eq(o.position.toArray(),[.255,.037,.1908]);
 // Actual V3 reference viewport [193,100,1793,1300]. Apply the same
 // Float32 client-coordinate quantization as the genuine native hit audit.
 const projected=(x,y,camera)=>o.localToWorld(new T.Vector3(x,y,0)).project(camera);const bad=projected(w/2,-h/2,old);assert.ok(bad.y< -1);near(bad.y,-1.0501218,1e-6);
 for(const x of [-w/2,w/2])for(const y of [-h/2,h/2]){const n=projected(x,y,c);assert.ok(n.toArray().every(v=>Math.abs(v)<1));const px=(n.x+1)*800,py=(1-n.y)*600;assert.ok(Math.floor(px)-2>=0&&Math.ceil(px)+2<=1600&&Math.floor(py)-2>=0&&Math.ceil(py)+2<=1200)}
 for(const x of [-w*.3,0,w*.3])for(const y of [-h*.3,0,h*.3]){const n=projected(x,y,c),px=Math.fround(193+(n.x+1)*800),py=Math.fround(100+(1-n.y)*600),ray=new T.Raycaster();assert.ok(px>=193&&px<1793&&py>=100&&py<1300);ray.setFromCamera(new T.Vector2((px-193)/800-1,1-(py-100)/600),c);const hit=r.firstHit(ray);assert.ok(hit&&hit.name===o.name&&hit.origin==="authored-passive-label"&&hit.action===null&&!hit.source&&!hit.authored,JSON.stringify(hit))}
 // Prior actual V3 ink measurement, scaled only by the fixed camera span.
 // This is a projection prediction, not a fresh browser/raster measurement.
 assert.ok(25.3874*.52/.62>12)
});
