import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import zlib from "node:zlib";
import * as M from "../public/equipment/07-02/solver.mjs";
import * as S from "../public/equipment-prototypes/07-02/current/state.mjs";
import * as R from "../public/equipment-prototypes/07-02/current/rig.mjs";
import * as A from "../public/equipment-prototypes/07-02/current/session.mjs";
const base=new URL("../public/equipment/07-02/",import.meta.url),read=n=>fs.readFileSync(new URL(n,base),"utf8"),json=n=>JSON.parse(read(n)),refs={tc:read("records/tc180-co2.csv"),temperature:read("records/center-temperature.csv"),archive:json("example-result.json"),sampleArchive:json("example-samples.json"),verification:json("verification.json")},machine=S.makeStation(M,refs);
const put=(e,t,p=null)=>machine.append(e,t,p),raw=e=>JSON.stringify(e),round=(a,b,t=1e-6)=>Math.abs(a-b)<=t;
const asArray=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),direct=asArray(fs.readFileSync(new URL("geometry/heracell-vios-160i.glb",base))),hist=asArray(zlib.gunzipSync(fs.readFileSync(new URL("../public/simulations/crystal-palace/working-models/07-02.glb.gz",import.meta.url))));
const geometry=()=>{const g=R.makeGeometry(direct),h=R.makeGeometry(hist,true),p=R.sourceCheck(g,h);return {g,h,p}};
const mem=(initial=null)=>{let r=initial,writes=0,reads=0,denied=false;return{getItem(){reads++;if(denied)throw Error("read denied");return r},setItem(_k,v){r=v;writes++},peer(v){r=v},get raw(){return r},get writes(){return writes},get reads(){return reads},deny(){denied=true}}};
test("exact pinned original archive and separate absent channels",()=>{
 const e=machine.make(),d=machine.derive(e);assert.equal(raw(d.traceAnalysis),raw(refs.archive));assert.equal(d.reading.temp_C,null);assert.equal(d.traceAnalysis.samples[0].statistics.co2_pct.min,.71);assert.equal(d.traceAnalysis.samples[1].statistics.co2_pct.min,5);
 const t=machine.derive(put(e,"trace","temperature"));assert.equal(t.reading.co2_pct,null);assert.equal(t.traceAnalysis.provenance.page,2);assert.equal(Math.min(...t.traceAnalysis.chamber.map(r=>r.temp_C)),28.21);assert.equal(t.traceAnalysis.samples[0].statistics.co2_pct,null);assert.equal(t.traceAnalysis.samples[1].statistics.co2_pct,null);
 assert.equal(d.traceAnalysis.provenance.page,5);assert.equal(d.traceAnalysis.events[0].start_s,255);assert.equal(t.traceAnalysis.events[0].start_s,326);assert.equal(d.flags.specimenTemperature,false);assert.equal(t.flags.actualEquipmentOperation,false);assert.equal(d.schema,"bts.vios.archived-review-diagnostic.v1");
});
test("startup ordered exact20 verification names and literal true",()=>{
 for(const v of [refs.verification.slice(1),[...refs.verification,refs.verification[0]],[refs.verification[1],refs.verification[0],...refs.verification.slice(2)],refs.verification.map((x,i)=>i===0?{...x,test:"wrong"}:x),refs.verification.map((x,i)=>i===0?{...x,pass:1}:x),refs.verification.map((x,i)=>i===0?null:x),null])assert.throws(()=>S.makeStation(M,{...refs,verification:v}));
});
test("archival half-open cursor edges, independent traces, no phantom occupancy",()=>{
 let e=machine.make();for(const [t,a,b] of [[599,true,false],[600,false,false],[899,false,false],[900,false,true],[1199,false,true],[1200,false,false],[1800,false,false]]){e=put(e,"cursor",t);assert.deepEqual(machine.derive(e).occupancy.map(x=>x.present),[a,b])}
 assert.throws(()=>put(e,"cursor",-1));assert.throws(()=>put(e,"cursor",1.2));assert.throws(()=>put(e,"cursor",1801));
});
test("same shelf shared boundary and true overlap refusal; no invented ID",()=>{
 const e=machine.make(),s=structuredClone(e.state.samples);s[1].shelf=1;s[1].enter_s=600;const r=put(e,"schedule",s),q=put(r,"cursor",600);assert.deepEqual(machine.derive(q).occupancy.map(x=>x.present),[false,true]);s[1].enter_s=599;assert.throws(()=>put(e,"schedule",s));s[1].sampleId="NEW";assert.throws(()=>put(e,"schedule",s));
 for(const bad of [{...e.state.samples[0],enter_s:NaN},{...e.state.samples[0],enter_s:-0},{...e.state.samples[0],leave_s:0},{...e.state.samples[0],shelf:4},{...e.state.samples[0],extra:"x"}])assert.throws(()=>put(e,"schedule",[bad,e.state.samples[1]]));
});
test("inferred archival switch is independent of documentary dry door state",()=>{
 let e=put(machine.make(),"cursor",255),a=machine.derive(e);assert.equal(a.inferredGlassInterval,true);e=put(e,"outer");e=put(e,"glass");const b=machine.derive(e);assert.deepEqual(a.traceAnalysis,b.traceAnalysis);assert.deepEqual(a.reading,b.reading);assert.equal(e.state.outer,true);assert.equal(e.state.glass,true);assert.throws(()=>put(e,"trace","temperature"));assert.throws(()=>put(e,"outer"));e=put(e,"glass");e=put(e,"outer");assert.equal(S.terminal(e.state),true);assert.equal(machine.derive(put(e,"cursor",285)).inferredGlassInterval,false);
});
test("terminal two-door recovery reserve through journal cap",()=>{
 let e=put(put(machine.make(),"outer"),"glass");for(let i=0;i<124;i++)e=put(e,"cursor",i%2?0:1);assert.equal(e.journal.length,126);assert.equal(S.recoveryCost(e.state),2);assert.throws(()=>put(e,"cursor",2));assert.throws(()=>put(e,"outer"));e=put(e,"glass");assert.equal(S.recoveryCost(e.state),1);e=put(e,"outer");assert.equal(e.journal.length,128);assert.equal(S.terminal(e.state),true);assert.equal(machine.parse(raw(e)).journal.length,128);assert.throws(()=>put(e,"outer"));
});
test("canonical record input-only, malformed extra/state/source/refused, immutable boundaries",()=>{
 const e=put(machine.make(),"cursor",40),x=structuredClone(e);assert.equal(raw(machine.parse(raw(e))),raw(e));assert.throws(()=>machine.parse(" "+raw(e)));x.state.cursorS=41;assert.throws(()=>machine.parse(raw(x)));assert.throws(()=>machine.parse(raw({...e,result:machine.derive(e)})));assert.throws(()=>machine.parse(raw({...e,source:{...e.source,tc:"other"}})));assert.throws(()=>{e.state.samples[0].shelf=3});assert.throws(()=>{machine.derive(e).traceAnalysis.samples[0].sampleId="fake"});
});
test("storage writer exact peer raw drift unknown and zero own writes; no silent adoption",()=>{
 const storage=mem(raw(machine.make())),session=A.storeSession(machine,storage);assert.equal(session.acquire(),true);session.act("cursor",40);assert.equal(storage.writes,1);const peer=raw(put(machine.make(),"cursor",54));storage.peer(peer);assert.equal(session.verifyCurrent(),false);assert.equal(session.recoveredEnvelope,null);assert.equal(session.canExport,false);assert.equal(session.writable,false);assert.equal(storage.raw,peer);assert.equal(storage.writes,1);
});
test("denied read has no fabricated recovery and malformed UTF16 exact",()=>{
 const storage=mem("x\u0000\ud800\r");storage.deny();const s=A.storeSession(machine,storage);assert.equal(s.recoveredEnvelope,null);assert.equal(s.canExport,false);assert.equal(s.acquire(),false);assert.equal(storage.writes,0);
 const m=mem("x\u0000\ud800\r"),v=A.storeSession(machine,m);assert.equal(v.acquire(),true);assert.equal(v.canRepair,true);assert.equal(v.recoveredEnvelope,null);assert.deepEqual([...A.forensicBytes(v.export())],[120,0,0,0,0,216,13,0]);
});
test("consent prepare exact current authority and terminal gate, no stale replacement",()=>{
 const storage=mem(raw(machine.make())),s=A.storeSession(machine,storage);s.acquire();const imported=raw(put(machine.make(),"cursor",99)),token=s.beginImport(),p=s.prepareImport(token,imported,{contextReady:()=>true});assert.throws(()=>s.commitImport(p,{confirmed:false,contextReady:()=>true}));s.act("outer");assert.throws(()=>s.commitImport(p,{confirmed:true,contextReady:()=>true}));assert.throws(()=>s.beginImport());s.act("outer");const t=s.beginImport(),q=s.prepareImport(t,imported,{contextReady:()=>true});storage.peer(raw(put(machine.make(),"cursor",21)));assert.throws(()=>s.commitImport(q,{confirmed:true,contextReady:()=>true}));assert.equal(s.recoveredEnvelope,null);assert.equal(storage.writes,2);
});
test("restore compares exact raw, lease generation prevents late adoption",async()=>{
 const storage=mem(raw(machine.make())),s=A.storeSession(machine,storage);s.acquire();s.lose();storage.peer(raw(put(machine.make(),"cursor",81)));assert.equal(s.restore(),false);assert.equal(s.canExport,false);assert.equal(s.acquire(),false);
 const k=A.storeSession(machine,mem(raw(machine.make())));let eligible=true,release=0,finish;const slot=A.createLeaseSlot(k,()=>eligible,()=>{},(_s,_cb,_locks,allow)=>new Promise(r=>finish=()=>{if(allow())k.acquire();r(()=>{release++})}));const trial=slot.acquire();eligible=false;slot.release();finish();await trial;assert.equal(release,1);assert.equal(k.writable,false);
});
test("captured native storage and context gate reject synthetic, foreign and inconsistent native events",()=>{
 const area={},other={};assert.equal(A.isLocalStorageMutation({isTrusted:true,key:null,storageArea:area},area),true);assert.equal(A.isLocalStorageMutation({isTrusted:false,key:A.KEY,storageArea:area},area),false);assert.equal(A.isLocalStorageMutation({isTrusted:true,key:A.KEY,storageArea:other},area),false);
 const handlers={};let lost=false;const gate=A.installContextGate({addEventListener(n,f){handlers[n]=f}},()=>({isContextLost:()=>lost}));function evoke(n,trusted){let blocked=false,e={isTrusted:trusted,stopImmediatePropagation(){blocked=true}};handlers[n](e);return [blocked,gate.accepted(e)]}
 assert.deepEqual(evoke("webglcontextlost",false),[true,false]);assert.deepEqual(evoke("webglcontextlost",true),[true,false]);assert.deepEqual(evoke("webglcontextrestored",true),[true,false]);lost=true;assert.deepEqual(evoke("webglcontextlost",true),[false,true]);assert.deepEqual(evoke("webglcontextlost",true),[true,false]);lost=false;assert.deepEqual(evoke("webglcontextrestored",true),[false,true]);
});
test("final attached render guard prevents stale and reentrant drawing",()=>{
 let draws=0,valid=true,read=0,callNested;const renderer={render(){draws++;if(callNested)assert.equal(renderer.render(),false)}};R.installFinalRenderGuard(renderer,()=>{read++;return valid});callNested=true;assert.equal(renderer.render(),true);assert.equal(draws,1);assert.equal(read,1);valid=false;assert.equal(renderer.render(),false);assert.equal(draws,1);assert.equal(read,2);
});
test("direct source actual instanced triangles, exact original source hierarchy and history separation",()=>{
 const {g,h,p}=geometry();assert.equal(g.json.nodes.length,104);assert.equal(g.json.meshes.length,101);assert.equal(R.triangleCount(g.root),43768);assert.equal(R.triangleCount(h.root),11918);assert.equal(h.json.nodes.length,110);assert.ok(R.dims(p.closed).every((v,i)=>round(v,[.637,.905,.7902][i],.0005)));assert.ok(p.chamber.every((v,i)=>round(v,[.47,.607,.576][i],.0001)));assert.equal(p.grip.parent,p.outer);assert.equal(p.latch.parent,p.glass);assert.equal(p.display.parent,p.outer);assert.ok(p.shelves.every(x=>round(R.dims(R.bounds(x))[0],.423,.0001)));assert.deepEqual(R.dims(R.bounds(h.root)).map(v=>+v.toFixed(6)),R.dims(p.origArchive).map(v=>+v.toFixed(6)));
});
test("same original source body and exact reversible authored rotation",()=>{
 const {g,p}=geometry(),id=p.outer.uuid,inner=p.glass.uuid,closed=R.bounds(g.root),rest=p.grip.getWorldPosition(new R.T.Vector3()).toArray();R.poseDoors(p,{outer:true,glass:true});assert.equal(p.outer.uuid,id);assert.equal(p.glass.uuid,inner);assert.ok(p.outer.quaternion.angleTo(p.outerRest)>2);assert.ok(p.glass.quaternion.angleTo(p.glassRest)>1.9);assert.notDeepEqual(p.grip.getWorldPosition(new R.T.Vector3()).toArray(),rest);assert.throws(()=>R.poseDoors(p,{outer:false,glass:true}));assert.throws(()=>R.poseDoors(p,{outer:true,glass:true},{outer:.5,glass:.5}));R.poseDoors(p,{});assert.deepEqual(R.bounds(g.root),closed);assert.deepEqual(p.grip.getWorldPosition(new R.T.Vector3()).toArray(),rest);
});
const camera=(n)=>{const v=R.POSES[n],ratio=1600/1340,c=new R.T.OrthographicCamera(-v.width/2,v.width/2,v.width/(2*ratio),-v.width/(2*ratio),.0002,14);c.position.fromArray(v.eye);c.lookAt(new R.T.Vector3(...v.target));c.updateMatrixWorld(true);return c};
function rays(g,o,n){const T=R.T,c=camera(n),p=new T.Box3().setFromObject(o,true).getCenter(new T.Vector3()).project(c),hits=[];for(const dx of [-.008,0,.008])for(const dy of [-.008,0,.008]){const q=new T.Raycaster();q.setFromCamera(new T.Vector2(p.x+dx,p.y+dy),c);hits.push(R.firstHit(q,g,new T.Group())?.sourceNode)}return hits}
test("genuine source nearest rays closed outer grip, blocked inner, visible original open handles",()=>{
 const {g,p}=geometry();assert.ok(rays(g,p.grip,"grip").every(n=>n==="OuterDoorGrip"));assert.ok(rays(g,p.latch,"chamber").every(n=>n==="OuterDoorPanel"));R.poseDoors(p,{outer:true,glass:false});assert.ok(rays(g,p.latch,"chamber").every(n=>n==="GlassLatchHandle"));R.poseDoors(p,{outer:true,glass:true});assert.ok(rays(g,p.grip,"openGrip").every(n=>n==="OuterDoorGrip"));assert.ok(rays(g,p.latch,"openLatch").every(n=>n==="GlassLatchHandle"));
});
test("all actual source vertices fit fixed noncrop views across dry open interpolation",()=>{
 const {g,h,p}=geometry(),T=R.T;for(const n of ["overview","front","rear","side","three","archivedFront","archivedThree"]){const c=camera(n),root=n.startsWith("archived")?h.root:g.root;const steps=n.startsWith("archived")?1:41;for(let j=0;j<steps;j++){const o=Math.min(j/20,1),z=Math.max((j-20)/20,0);R.poseDoors(p,{outer:!!o,glass:!!z},{outer:o,glass:z});root.updateMatrixWorld(true);let count=0;root.traverse(x=>{if(!x.isMesh)return;const a=x.geometry.attributes.position;for(let i=0;i<a.count;i++){const q=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(x.matrixWorld).project(c);assert.ok(Math.abs(q.x)<.90&&Math.abs(q.y)<.88,n+" "+j+" "+x.name);count++}});assert.equal(count,n.startsWith("archived")?22872:55729)}}
 assert.equal(R.POSES.front.width,R.POSES.archivedFront.width);assert.equal(R.POSES.three.width,R.POSES.archivedThree.width);
});
test("same inert IDs and authored dry source shelf indicator geometry, separate exterior staging",()=>{
 const {p}=geometry(),T=R.T,w=R.buildOccupancy((n,_t,a,b)=>{const x=new T.Mesh(new T.PlaneGeometry(a,b),new T.MeshBasicMaterial());x.name=n;return x}),ids=Object.values(w.bodies).map(x=>x.uuid);
 let e=machine.make();w.apply(e.state);assert.deepEqual(w.bodies["VIOS-A"].position.toArray(),[-.075,.225,.155]);assert.ok(w.bodies["VIOS-B"].position.x<-.6);e=put(e,"cursor",900);w.apply(e.state);assert.deepEqual(w.bodies["VIOS-B"].position.toArray(),[-.075,.603,.155]);assert.ok(w.bodies["VIOS-A"].position.x<-.6);assert.deepEqual(Object.values(w.bodies).map(x=>x.uuid),ids);assert.equal(p.shelves.length,3);w.apply(null);assert.equal(w.root.visible,false);
});
test("low frame and overrun order cannot skip required authored endpoint",()=>{
 const todo=[],events=[],m=R.createFrameMotion({request:f=>(todo.push(f),todo.length),cancel:()=>{},now:()=>100,available:()=>true});m.startOrdered(2,100,(i,f)=>events.push([i,f]),()=>events.push("done"),e=>{throw e});for(const t of [95,500,800,1100,1400,1700,2000])todo.shift()?.(t);assert.deepEqual(events,[[0,0],[0,.5],[0,1],[1,.5],[1,1],"done"]);assert.equal(m.busy,false);
});
test("all actual metric ruler positions preserve horizontal true scale and clear view depth",()=>{
 const T=R.T;for(const [n,v] of Object.entries(R.POSES)){const c=camera(n),r=new T.Group();R.placeRuler(r,c,new T.Vector3(...v.target),n,v.width,1600/1340);r.updateMatrixWorld(true);const a=r.localToWorld(new T.Vector3(-v.ruler/2000,0,0)).project(c),b=r.localToWorld(new T.Vector3(v.ruler/2000,0,0)).project(c),dir=new T.Vector3();c.getWorldDirection(dir);assert.ok(round(r.position.clone().sub(c.position).dot(dir),.05,1e-8));assert.ok(round((b.x-a.x)*800,1600*(v.ruler/1000)/v.width,1e-8));assert.ok(Math.abs(a.x)<1&&Math.abs(b.x)<1&&Math.abs(a.y)<1)}});

import {archiveChart} from "../public/equipment-prototypes/07-02/current/charts.mjs";
const src=n=>fs.readFileSync(new URL("../public/equipment-prototypes/07-02/current/"+n,import.meta.url),"utf8");
function element(){return {dataset:{},textContent:"",hidden:false,disabled:false,value:"",children:[],attrs:{},replaceChildren(...x){this.children=x;this.textContent=""},append(...x){this.children.push(...x)},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]}}}
function memory(initial=null){let val=initial,writes=0;return{getItem(){return val},setItem(_k,v){val=v;writes++},drift(v){val=v},get raw(){return val},get writes(){return writes}}}
// Exact extracted application code under controlled CPU browser-boundary mocks,
// not actual Chrome, native event timing, or visual proof.
function lifecycleFixture({sourceDeferred=false,fontDeferred=true,lockDeferred=false,denyCapture=false}={}){
 const as=src("app.mjs"),cut=(from,to)=>{const i=as.indexOf(from),j=as.indexOf(to,i);assert.ok(i>=0&&j>i,from);return as.slice(i,j)};
 const pending=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve}};
 const fonts=pending(),sourceWait=pending(),lockWait=pending(),fileWait=pending(),localMemory=memory(raw(put(machine.make(),"cursor",100))),sessionMemory=memory(),foreign={};
 let capturedScene=null,drawReceipts=[],reads=0,localCaptureReads=0,sessionCaptureReads=0,denyAccess=denyCapture,rigCreates=0,draws=0,lockRequests=0,lockOwners=0,releases=0,aborts=0,restores=0,glLost=false,consentRequests=0;
 const capturedLocal={getItem(k){reads++;return localMemory.getItem(k)},setItem(k,v){return localMemory.setItem(k,v)}},capturedSession={getItem:k=>sessionMemory.getItem(k),setItem:(k,v)=>sessionMemory.setItem(k,v)};
 const fakeGlobal={};Object.defineProperties(fakeGlobal,{localStorage:{get(){localCaptureReads++;if(denyAccess)throw Error("native local accessor denied");return capturedLocal}},sessionStorage:{get(){sessionCaptureReads++;return capturedSession}}});
 const listeners=new Map(),elListeners=new Map(),elements=new Map(),add=(target,n,f)=>{const k=target+"-"+n;if(!listeners.has(k))listeners.set(k,[]);listeners.get(k).push(f)};
 const win={addEventListener(n,f){add("window",n,f)}};
 const doc={documentElement:{dataset:{theme:"dark"}},fonts:{ready:fontDeferred?fonts.promise:Promise.resolve()},createElement:()=>element(),createElementNS:()=>element(),querySelectorAll:()=>[],addEventListener(n,f){add("document",n,f)}};
 const $=id=>{if(!elements.has(id)){const e=element();e.decode=()=>Promise.resolve();e.focus=()=>{};e.getContext=()=>({isContextLost:()=>glLost});e.addEventListener=(n,f)=>{const k=id+"-"+n;if(!elListeners.has(k))elListeners.set(k,[]);elListeners.get(k).push(f)};Object.defineProperty(e,"valueAsNumber",{get(){return e.value===""?NaN:Number(e.value)}});if(id==="instrument")e.dataset.unrecoveredGraphics="held";e.tagName=["kind","a-shelf","b-shelf"].includes(id)?"SELECT":"INPUT";elements.set(id,e)}return elements.get(id)};
 const orig=n=>fs.readFileSync(new URL(n,base));
 const bytes={model:direct,solver:asArray(orig("solver.mjs")),tc:asArray(orig("records/tc180-co2.csv")),temperature:asArray(orig("records/center-temperature.csv")),archive:asArray(orig("example-result.json")),sampleArchive:asArray(orig("example-samples.json")),verification:asArray(orig("verification.json")),notes:asArray(orig("geometry/model-notes.md")),traceEvidence:asArray(orig("records/evidence.md")),history:asArray(fs.readFileSync(new URL("../public/simulations/crystal-palace/working-models/07-02.glb.gz",import.meta.url)))};

 const verifiedMock=async(u,h)=>{if(sourceDeferred)await sourceWait.promise;const k=Object.keys(bytes).find(n=>S.SOURCE[n]===h);assert.ok(k,u);return bytes[k]};
 const leaseMock=(s,eligible,cb)=>A.createLeaseSlot(s,eligible,cb,async(session,onChange,_locks,can)=>{lockRequests++;if(lockDeferred)await lockWait.promise;let active=false;if(can()){active=session.acquire();if(active)lockOwners++;onChange("controlled writer")}return ()=>{if(active){releases++;active=false;session.release()}}});
 const rigMock=(c,model,hist,onInput,onFault,beforeDraw,onSettled)=>{
  rigCreates++;let shown=null,ready=true;
  const draw=()=>{if(!ready||glLost||beforeDraw(shown)!==true)return false;draws++;drawReceipts.push({sequence:draws,shown,canvas:$("instrument").dataset.unrecoveredGraphics,writes:localMemory.writes,raw:localMemory.raw});return true};
  const out={get contextReady(){return ready&&!glLost},busy:false,metrics:()=>({camera:{pose:"overall"}}),theme:draw,setState(s){shown=s;capturedScene=s;return draw()},withdraw(){shown=null;capturedScene=null},lose(){ready=false},restore(){ready=true;restores++;return draw()},pose:draw,project:()=>[0,0,0],receipt:null,frames:[]};
  draw();return out;
 };
 const consentMock={abort(){aborts++},ask(){consentRequests++;return Promise.resolve(true)}};
 const urlMock={createObjectURL:()=> "blob:mock-preview",revokeObjectURL(){}};
 const factory=new Function("globalThis","window","document","$","SOURCE","IDS","JOURNAL_MAX","RAW_MAX","KEY","decoder","consent","verified","verifiedModule","decompress","digest","makeStation","storeSession","createRig","createLeaseSlot","createContextLifecycle","installContextGate","canRevealHeldCanvas","archiveChart","readable","recoveryCost","terminal","URL",[
  cut("let session,machine,rig,lease,archiveAsset","function download(").replace(/async function decompress\(bytes\)\{.*?\}\n/,""),
  cut("async function replaceRecord(","boot().catch"),
  "installLifecycle();",
  "const launch=()=>"+as.slice(as.indexOf("boot().catch"),as.length).trim().replace(/;$/,"")+";",
  'return {launch,replaceRecord,relevantStorage,beforeDraw,inspect:()=>({session,rig,departed,startupInvalidated,bootComplete,eligible:lifecycleOpen(),capturedLocal:localArea,capturedSession:sessionArea})};'
 ].join("\n"));
 const saved=globalThis.document;globalThis.document=doc;
 const app=factory(fakeGlobal,win,doc,$,S.SOURCE,S.IDS,S.JOURNAL_MAX,S.RAW_MAX,A.KEY,new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}),consentMock,verifiedMock,async()=>M,async()=>hist,async()=>S.SOURCE.historyDecoded,S.makeStation,A.storeSession,rigMock,leaseMock,A.createContextLifecycle,A.installContextGate,A.canRevealHeldCanvas,archiveChart,v=>String(v),S.recoveryCost,S.terminal,urlMock);
 const fire=(target,n,e)=>{for(const f of listeners.get(target+"-"+n)||[])f(e)};
 const event=(area,key=A.KEY,trusted=true)=>fire("window","storage",{isTrusted:trusted,key,storageArea:area});
 const native=(n,loss)=>{glLost=loss;const e={isTrusted:true,preventDefault(){},stopImmediatePropagation(){}};for(const f of elListeners.get("instrument-"+n)||[])f(e)};
 const tick=async()=>{for(let i=0;i<8;i++)await Promise.resolve()};
 return {app,win,doc,$,localMemory,capturedLocal,capturedSession,foreign,fonts,sourceWait,lockWait,fileWait,event,fire,native,tick,denyFresh(){denyAccess=true},close(){globalThis.document=saved},get reads(){return reads},get localCaptureReads(){return localCaptureReads},get sessionCaptureReads(){return sessionCaptureReads},get rigCreates(){return rigCreates},get draws(){return draws},get lockRequests(){return lockRequests},get lockOwners(){return lockOwners},get releases(){return releases},get aborts(){return aborts},get restores(){return restores},get consentRequests(){return consentRequests},get capturedScene(){return capturedScene},get drawReceipts(){return drawReceipts.slice()}};
}
async function waitFor(f,predicate){for(let i=0;i<30&&!predicate();i++)await f.tick();assert.ok(predicate(),"Controlled async boundary not reached")}
test("actual boot early captured local B→A or clear→A while fonts pending invalidates exact old session, no renderer/controller/lease/write",async()=>{
 for(const mode of ["B","clear"]){const f=lifecycleFixture();try{const initial=f.localMemory.raw,p=f.app.launch();await waitFor(f,()=>!!f.app.inspect().session);assert.equal(f.reads,1);assert.equal(f.rigCreates,0);f.localMemory.drift(mode==="B"?raw(put(machine.make(),"cursor",200)):null);f.event(f.capturedLocal,mode==="B"?A.KEY:null);f.localMemory.drift(initial);f.event(f.capturedLocal,A.KEY);assert.equal(f.app.inspect().startupInvalidated,true);assert.equal(f.app.inspect().session.recoveredEnvelope,null);assert.equal(f.app.inspect().session.canExport,false);f.fonts.resolve();await p;assert.equal(f.rigCreates,0);assert.equal(f.draws,0);assert.equal(f.lockRequests,0);assert.equal(f.localMemory.writes,0);assert.equal(f.localMemory.raw,initial);assert.equal(f.reads,1);assert.equal(f.win.viosInspection,undefined);assert.equal(f.$("instrument").dataset.unrecoveredGraphics,"held");assert.equal(f.$("export").disabled,true)}finally{f.close()}}
});
test("actual boot before first session read: trusted local event or actual pagehide aborts at source await, zero reads/draws/lease/bind",async()=>{
 for(const mode of ["storage","window-hide","document-hide"]){const f=lifecycleFixture({sourceDeferred:true});try{const p=f.app.launch();await f.tick();assert.equal(f.app.inspect().session,undefined);assert.equal(f.reads,0);if(mode==="storage")f.event(f.capturedLocal);else f.fire(mode.startsWith("window")?"window":"document","pagehide",{isTrusted:true,target:mode.startsWith("window")?f.win:f.doc});f.sourceWait.resolve();await p;assert.equal(f.reads,0);assert.equal(f.rigCreates,0);assert.equal(f.draws,0);assert.equal(f.lockRequests,0);assert.equal(f.localMemory.writes,0);assert.equal(f.win.viosInspection,undefined);assert.equal(f.$("export").disabled,true)}finally{f.close()}}
});
test("actual boot pagehide during font wait prevents stale controller bind and future renderer",async()=>{
 const f=lifecycleFixture();try{const p=f.app.launch();await waitFor(f,()=>!!f.app.inspect().session);const raw0=f.localMemory.raw;f.fire("window","pagehide",{isTrusted:true,target:f.win});f.fonts.resolve();await p;assert.equal(f.app.inspect().departed,true);assert.equal(f.app.inspect().session.writable,false);assert.equal(f.localMemory.raw,raw0);assert.equal(f.localMemory.writes,0);assert.equal(f.rigCreates,0);assert.equal(f.draws,0);assert.equal(f.lockRequests,0);assert.equal(f.win.viosInspection,undefined);assert.equal(f.$("instrument").dataset.unrecoveredGraphics,"held")}finally{f.close()}
});
test("captured native areas stay authoritative when fresh accessor denies: foreign/session/synthetic/irrelevant and wrong pagehide inert, genuine captured local still sticky",async()=>{
 const f=lifecycleFixture();try{const p=f.app.launch();await waitFor(f,()=>!!f.app.inspect().session);const initial=f.localMemory.raw;f.denyFresh();
 for(const [area,key,trusted] of [[f.capturedSession,A.KEY,true],[f.capturedSession,null,true],[f.foreign,A.KEY,true],[f.foreign,null,true],[f.capturedLocal,A.KEY,false],[f.capturedLocal,"irrelevant",true]])f.event(area,key,trusted);
 f.fire("window","pagehide",{isTrusted:false,target:f.win});f.fire("window","pagehide",{isTrusted:true,target:{}});assert.equal(f.app.inspect().startupInvalidated,false);assert.equal(f.app.inspect().departed,false);
 f.fonts.resolve();await p;assert.ok(f.win.viosInspection);assert.equal(f.win.viosInspection.writable(),true);assert.equal(f.localCaptureReads,1);assert.equal(f.sessionCaptureReads,1);assert.equal(f.localMemory.writes,0);
 f.localMemory.drift(raw(put(machine.make(),"cursor",200)));f.event(f.capturedLocal,A.KEY);f.localMemory.drift(initial);f.event(f.capturedLocal,A.KEY);
 assert.equal(f.win.viosInspection.snapshot(),null);assert.equal(f.win.viosInspection.canExport(),false);assert.equal(f.win.viosInspection.writable(),false);assert.equal(f.localMemory.raw,initial);assert.equal(f.localMemory.writes,0);assert.equal(f.localCaptureReads,1);
 }finally{f.close()}
});
test("ambiguous native event area or denied initial local capture: known session inert, ambiguity fail-closed before first read",async()=>{
 for(const mode of ["null","throw","invalid-area","denied-capture"]){const f=lifecycleFixture({sourceDeferred:true,denyCapture:mode==="denied-capture"});try{const p=f.app.launch();await f.tick();f.event(f.capturedSession,A.KEY);assert.equal(f.app.inspect().startupInvalidated,false);if(mode==="throw"){const e={isTrusted:true,key:A.KEY,get storageArea(){throw Error("unavailable area")}};f.fire("window","storage",e)}else f.event(mode==="denied-capture"?f.foreign:mode==="invalid-area"?"not-a-native-storage-area":null,A.KEY);assert.equal(f.app.inspect().startupInvalidated,true);f.sourceWait.resolve();await p;assert.equal(f.reads,0);assert.equal(f.draws,0);assert.equal(f.lockRequests,0);assert.equal(f.localMemory.writes,0);assert.equal(f.win.viosInspection,undefined);assert.equal(f.localCaptureReads,1)}finally{f.close()}}
});
test("actual boot late lock waiting then pagehide: no later owner, draw or controller; post-departure native restore cannot restart",async()=>{
 const f=lifecycleFixture({fontDeferred:false,lockDeferred:true});try{const p=f.app.launch();await waitFor(f,()=>f.lockRequests===1);const draws=f.draws;const before=f.localMemory.raw;f.fire("window","pagehide",{isTrusted:true,target:f.win});f.lockWait.resolve();await p;assert.equal(f.lockOwners,0);assert.equal(f.draws,draws);assert.equal(f.win.viosInspection,undefined);assert.equal(f.localMemory.writes,0);assert.equal(f.localMemory.raw,before);f.native("webglcontextlost",true);f.native("webglcontextrestored",false);await f.tick();assert.equal(f.restores,0);assert.equal(f.lockRequests,1);assert.equal(f.draws,draws)}finally{f.close()}
});
test("actual boot complete then pending file read pagehide: no replacement/consent/owner resurrection through native restore",async()=>{
 const f=lifecycleFixture({fontDeferred:false});try{await f.app.launch();assert.equal(f.win.viosInspection.writable(),true);
 // Terminal record for a valid replacement token; establish it in fresh fixture, rather than mutate existing application through a fake operation.
 f.close();
 }catch(err){f.close();throw err}
 const q=lifecycleFixture({fontDeferred:false});try{const terminalRaw=raw(machine.make());q.localMemory.drift(terminalRaw);await q.app.launch();assert.equal(q.win.viosInspection.writable(),true);const before=q.localMemory.raw,draws=q.draws;
 const pending=q.app.replaceRecord({file:{size:1000,arrayBuffer:()=>q.fileWait.promise}});await q.tick();q.fire("window","pagehide",{isTrusted:true,target:q.win});q.fileWait.resolve(new TextEncoder().encode(raw(put(machine.make(),"cursor",200))).buffer);await pending;
 assert.equal(q.consentRequests,0);assert.equal(q.localMemory.writes,0);assert.equal(q.localMemory.raw,before);assert.equal(q.win.viosInspection.writable(),false);assert.equal(q.win.viosInspection.snapshot(),null);assert.equal(q.win.viosInspection.canExport(),false);
 q.native("webglcontextlost",true);q.native("webglcontextrestored",false);await q.tick();assert.equal(q.restores,0);assert.equal(q.lockRequests,1);assert.equal(q.draws,draws);assert.equal(q.$("instrument").dataset.unrecoveredGraphics,"held");
 }finally{q.close()}
});


import vm from "node:vm";
import crypto from "node:crypto";
test("typed source input rejects negative zero without clone normalization",()=>{
 const e=machine.make(),s=structuredClone(e.state.samples);s[0].enter_s=-0;s[0].leave_s=500;assert.throws(()=>put(e,"schedule",s));assert.throws(()=>put(e,"cursor",-0));assert.deepEqual(e.state.samples,S.defaultSamples);
});
test("actual exported getter and exact pinned shared deferred native-render adapter refuses peer before own getter",async()=>{
 for(const mode of ["healthy","peer","clear","mismatched-shown"]){const f=lifecycleFixture({fontDeferred:false});try{
  await f.app.launch();assert.ok(f.win.viosInspection);const saved=f.localMemory.raw;let nativeDraws=0;const queue=[],listeners={},root={dataset:{theme:"dark"}},win={addEventListener(n,cb){(listeners[n]??=[]).push(cb)},removeEventListener(n,cb){listeners[n]=(listeners[n]??[]).filter(x=>x!==cb)},dispatchEvent(e){for(const cb of listeners[e.type]||[])cb(e)}},canvas={dataset:{},isConnected:true,setAttribute(){},hasAttribute(){return false}};
  class Color{constructor(v="#111111"){this.v=v;this.isColor=true}clone(){return new Color(this.v)}setStyle(v){this.v=v;return this}equals(v){return v?.v===this.v}}
  class Renderer{constructor(){this.domElement=canvas}render(){nativeDraws++}dispose(){}getRenderTarget(){return null}getScissorTest(){return false}getClearAlpha(){return 1}}
  const ctx={document:{documentElement:root},window:win,MutationObserver:class{observe(){}},Event:class{constructor(type){this.type=type}},getComputedStyle:()=>({getPropertyValue:()=>root.dataset.theme==="dark"?"#302f2d":"#e8dfce"}),requestAnimationFrame:cb=>(queue.push(cb),queue.length),cancelAnimationFrame(){}};
  const source=fs.readFileSync(new URL("../public/scripts/viewer-theme.js",import.meta.url));assert.equal(crypto.createHash("sha256").update(source).digest("hex"),"abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6");vm.runInNewContext(source.toString(),ctx,{filename:"pinned-viewer-theme.js"});
  const renderer=new(ctx.BTSViewer.constructorFor(Renderer))(),scene={background:new Color(),children:[]},camera={};let wrong=false;
  R.installFinalRenderGuard(renderer,()=>f.app.beforeDraw(wrong?machine.make().state:f.capturedScene));const flush=()=>{while(queue.length)queue.shift()()};
  assert.equal(renderer.render(scene,camera),true);flush();const prior=nativeDraws,reads=f.reads;root.dataset.theme="light";win.dispatchEvent({type:"bts:themechange"});assert.equal(queue.length,1);
  if(mode==="peer")f.localMemory.drift(raw(put(machine.make(),"cursor",222)));if(mode==="clear")f.localMemory.drift(null);if(mode==="mismatched-shown")wrong=true;const expected=f.localMemory.raw;flush();
  assert.equal(f.localMemory.writes,0);assert.equal(f.localMemory.raw,expected);assert.equal(f.reads,reads+1);
  if(mode==="healthy"){assert.equal(nativeDraws,prior+1);assert.equal(f.app.inspect().session.writable,true);assert.equal(f.localMemory.raw,saved)}
  else{assert.equal(nativeDraws,prior);assert.equal(f.app.inspect().session.recoveredEnvelope,null);assert.equal(f.app.inspect().session.canExport,false);assert.equal(f.app.inspect().session.writable,false);assert.equal(f.releases,1);assert.equal(f.capturedScene,null);assert.equal(f.$("instrument").dataset.unrecoveredGraphics,"held");assert.equal(f.$("fixture").textContent,"Unknown saved state");assert.equal(f.$("journal").children.length,0);assert.ok(f.$("geometry-chart").children.some(x=>x.textContent==="No recovered archive selection"))}
 }finally{f.close()}}
});
test("exact actual app held graphics guard avoids recursion and commits replacements without fabricated motion",()=>{
 const as=src("app.mjs"),piece=(a,b)=>as.slice(as.indexOf(a),as.indexOf(b,as.indexOf(a))),refresh=piece("function refresh(","function motionFault("),fault=piece("function motionFault(","function action(");let ready=false,lost=0,release=0,calls=0,controls=0,nested=false;const el=element(),$=id=>id==="instrument"?el:element();el.dataset.unrecoveredGraphics="held";const session={canExport:true,recoveredEnvelope:machine.make(),lose(){lost++}},rig={get contextReady(){return ready},setState(){calls++;ready=false;if(nested)api.motionFault({recovered:false,error:"unavailable"});return false}};
 const api=new Function("$","session","rig","onRelease","onControls",['let unknownShown=false,unknownKind="",lastHit={};const lifecycleOpen=()=>true,exactRaw=()=>true,report=()=>{},presentUnknown=()=>{},holdCanvas=v=>{$("instrument").dataset.unrecoveredGraphics=v?"held":"clear"},release=()=>onRelease(),consent={abort(){}},show=()=>{},canRevealHeldCanvas=(a,b)=>a&&b,controls=()=>onControls();',refresh,fault,'return {refresh,motionFault}'].join("\n"))($,session,rig,()=>release++,()=>controls++);
 assert.equal(api.refresh(true),false);assert.equal(calls,0);assert.equal(lost,0);el.dataset.unrecoveredGraphics="clear";ready=true;nested=true;assert.equal(api.refresh(true),false);assert.equal(calls,1);assert.equal(lost,1);assert.equal(release,1);assert.equal(el.dataset.unrecoveredGraphics,"held");assert.ok(controls>=2);assert.match(as,/session\.commitImport\(prepared,\{confirmed:true,contextReady\}\);refresh\(true,false\)/);assert.ok(as.indexOf("installContextGate(c")<as.indexOf("rig=createRig("));assert.match(as,/verifiedModule\(assets\.solver,SOURCE\.solver\)/);
});
test("actual native chart source function labels independent units, sample bands and inferred interval without merged data",()=>{
 const prior=globalThis.document;globalThis.document={createElementNS:()=>element()};try{
  const svg=element(),e=put(machine.make(),"cursor",317),d=machine.derive(e);archiveChart(svg,d);
  assert.ok(svg.children.some(x=>x.textContent==="vol % CO₂"&&x.attrs["text-anchor"]==="end"));assert.ok(svg.children.some(x=>x.textContent==="Independent archive clock (s)"));assert.deepEqual(svg.children.filter(x=>x.attrs["data-sample"]).map(x=>[x.attrs["data-sample"],x.attrs["data-interval"]]),[["VIOS-A","[0,600)"],["VIOS-B","[900,1200)"]]);assert.equal(svg.children.filter(x=>x.attrs.class==="trace").length,1);assert.equal(svg.children.find(x=>x.attrs.class==="trace").attrs["data-source"],"tc180-co2.csv");assert.equal(svg.children.filter(x=>x.attrs.class==="inferred").length,1);
  archiveChart(svg,machine.derive(put(e,"trace","temperature")));assert.ok(svg.children.some(x=>x.textContent==="°C"));assert.equal(svg.children.find(x=>x.attrs.class==="trace").attrs["data-source"],"center-temperature.csv");archiveChart(svg,null);assert.ok(svg.children.some(x=>x.textContent==="No recovered archive selection"));assert.equal(svg.children.filter(x=>x.attrs.class==="trace").length,0);
 }finally{globalThis.document=prior}
});

// Actual source plaque texture calls under a CPU canvas receipt, not native glyph rendering.
test("source-authored plaque font roles preserve plane, position, texture, ruler and documentary identity",()=>{
 const source=src("rig.mjs"),literal=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0&&j>i);return source.slice(i,j)};
 const records=[],T=R.T,doc={createElement(tag){assert.equal(tag,"canvas");const m={width:0,height:0},x={fillRect(...v){this.fillRectArgs=v},strokeRect(...v){this.strokeRectArgs=v},fillText(...v){records.push({args:v,font:this.font,fillStyle:this.fillStyle,strokeStyle:this.strokeStyle,lineWidth:this.lineWidth,align:this.textAlign,baseline:this.textBaseline,background:this.fillRectArgs,border:this.strokeRectArgs,texture:[m.width,m.height]})}};m.getContext=(type)=>{assert.equal(type,"2d");return x};return m}};
 const plaque=new Function("T","document",literal("function plaque(","const material=")+"return plaque")(T,doc);
 const witness=R.buildOccupancy(plaque),scene=new T.Scene(),titleCode=literal(" const label=plaque("," const rulers=");
 new Function("plaque","scene",titleCode)(plaque,scene);
 const scale=plaque("Authored_scale_test_label","250 mm · scene",.31,.055);
 const rows=[
  ["Authored_staging_label","NOT IN ARCHIVED INTERVAL",128,[.32,.047],[-.73,.13,.302],witness.root],
  ["VIOS-A_identity","VIOS-A",128,[.087,.029],[0,.045,.046],witness.root],
  ["VIOS-B_identity","VIOS-B",128,[.087,.029],[0,.045,.046],witness.root],
  ["Authored_source_title","VIOS 160i · DOCUMENTARY SOURCE",96,[.65,.075],[0,1.03,.10],scene],
  ["Authored_history_title","ARCHIVED DORMANT EXTERIOR",96,[.65,.075],[0,1.03,.10],scene],
  ["Authored_unknown_reference_title","REFERENCE ONLY · STATE UNKNOWN",96,[.65,.075],[0,1.03,.10],scene],
 ];
 assert.equal(records.length,7);
 for(let i=0;i<rows.length;i++){
  const [n,text,size,dim,pos,root]=rows[i],r=records[i],o=root.getObjectByName(n);assert.ok(o);assert.deepEqual(o.position.toArray(),pos);assert.deepEqual([o.geometry.parameters.width,o.geometry.parameters.height],dim);
  assert.deepEqual(r,{args:[text,384,92,726],font:"bold "+size+"px Arial",fillStyle:"#f0dbb0",strokeStyle:"#cfb990",lineWidth:5,align:"center",baseline:"middle",background:[0,0,768,184],border:[4,4,760,176],texture:[768,184]});
  assert.equal(o.material.map.image.width,768);assert.equal(o.material.map.image.height,184);assert.equal(o.material.toneMapped,false);
 }
 assert.deepEqual(records[6],{...records[0],args:["250 mm · scene",384,92,726],font:"bold 68px Arial"});assert.equal(scale.geometry.parameters.width,.31);assert.match(source,/const text=plaque\(name\+"_label",amount\+" mm · scene",w\*\.96,h\*\.55\)/);
 // Fixed actual metric camera, unchanged source role planes. True geometry and
 // current learner identity remain separate from the prospective raster proof.
 witness.apply(machine.make().state);scene.add(witness.root);const {g,p}=geometry();R.poseDoors(p,{outer:true,glass:true});scene.add(g.root);scene.updateMatrixWorld(true);
 const perpendicular=(o,c)=>{const {width:w,height:h}=o.geometry.parameters;const f=(x,y)=>{const a=o.localToWorld(new T.Vector3(x,y,0)).project(c);return new T.Vector2(a.x*800,-a.y*670)},a=f(-w/2,-h/2),b=f(w/2,-h/2),d=f(-w/2,h/2),ab=b.clone().sub(a),ad=d.clone().sub(a);return Math.abs(ab.cross(ad))/ab.length()};
 const a=perpendicular(scene.getObjectByName("Authored_source_title"),camera("overview")),b=perpendicular(witness.root.getObjectByName("Authored_staging_label"),camera("overview")),c=perpendicular(witness.root.getObjectByName("VIOS-A_identity"),camera("chamber"));
 assert.ok(round(a,41.706708576,1e-4)&&round(b,26.136204041,1e-4)&&round(c,31.851200434,1e-4));
});
