import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {EXAMPLE,expose} from "../public/equipment/02-03/solver.mjs";
import {makeStation} from "../public/equipment-prototypes/02-03/current/state.mjs";
import {storeSession,acquireLease,KEY,forensicBytes} from "../public/equipment-prototypes/02-03/current/session.mjs";
const machine=makeStation(expose,EXAMPLE),mounted=["window","mount","vacuum","aid","window","register","calculate"].reduce((e,t)=>machine.append(e,t),machine.make()),mountedRaw=JSON.stringify(mounted),empty=JSON.stringify(machine.make()),consent={confirmed:true,contextReady:()=>true};
const damaged="broken MLA"+String.fromCharCode(0,0xd800,13,10,0xdc00);
function fixture(raw=mountedRaw){
 const q={raw,reads:0,writes:0,deny:false,failWrite:false,denyReadback:false,replaceReadback:false};
 q.storage={getItem(k){assert.equal(k,KEY);q.reads++;if(q.deny)throw Error("QA read denied");return q.raw},setItem(k,v){assert.equal(k,KEY);q.writes++;if(q.failWrite)throw Error("QA quota");q.raw=v;if(q.denyReadback)q.deny=true;if(q.replaceReadback)q.raw="other"}};
 return q;
}
function assertBlocked(s,{denied=false}={}){
 assert.equal(s.unknown,true);assert.equal(s.storageBlocked,true);assert.equal(s.storageDenied,denied);assert.equal(s.writable,false);assert.equal(s.leaseHeld,false);assert.equal(s.leaseEligible,false);assert.equal(s.canExport,false);assert.equal(s.canImport,false);assert.equal(s.canRepair,false);
 assert.throws(()=>s.exportCurrent(),/Storage|saved|record|External/i);
}
test("startup access denied is sticky, no lease request/writes/cache export, fresh instance restores exact mounted journal",async()=>{
 const q=fixture();q.deny=true;const s=storeSession(machine,q.storage);assertBlocked(s,{denied:true});assert.throws(()=>s.export(),/unavailable/);
 let requests=0;await acquireLease(s,()=>{}, {request(){requests++;throw Error("Must not request denied lease")}});
 assert.equal(requests,0);assert.equal(q.writes,0);q.deny=false;s.acquire();s.restore();assertBlocked(s,{denied:true});assert.equal(q.raw,mountedRaw);
 const fresh=storeSession(machine,q.storage);fresh.acquire();assert.equal(fresh.unknown,false);assert.ok(fresh.writable);assert.deepEqual(fresh.envelope,mounted);assert.equal(fresh.exportCurrent(),mountedRaw);
});
test("readable damaged record remains unknown with exact live forensic bytes and separately authorized explicit repair",()=>{
 const q=fixture(damaged),s=storeSession(machine,q.storage);assert.equal(s.unknown,true);assert.equal(s.readableCorrupt,true);assert.equal(s.canExport,true);assert.equal(s.canRepair,false);
 assert.deepEqual(Buffer.from(forensicBytes(s.exportCurrent())),Buffer.from(damaged,"utf16le"));
 s.acquire();assert.equal(s.leaseHeld,true);assert.equal(s.writable,false);assert.equal(s.canRepair,true);
 let r=s.beginImport(true);assert.throws(()=>s.completeImport(r,empty,{confirmed:false,contextReady:()=>true}),/confirmation/i);
 assert.equal(q.raw,damaged);assert.equal(q.writes,0);assert.equal(s.unknown,true);
 r=s.beginImport(true);s.completeImport(r,mountedRaw,consent);
 assert.equal(s.unknown,false);assert.equal(s.readableCorrupt,false);assert.equal(s.writable,true);assert.equal(s.exportCurrent(),mountedRaw);assert.deepEqual(s.envelope,mounted);
});
test("active CAS denial cannot publish cached prior mounted state or export; cached comparator remains internal",()=>{
 const q=fixture(),s=storeSession(machine,q.storage);s.acquire();q.deny=true;
 assert.throws(()=>s.act("window"),/Storage hold/);assertBlocked(s,{denied:true});assert.equal(s.export(),mountedRaw);assert.equal(q.writes,0);assert.equal(q.raw,mountedRaw);
 q.deny=false;s.acquire();assertBlocked(s,{denied:true});const fresh=storeSession(machine,q.storage);fresh.acquire();assert.equal(fresh.exportCurrent(),mountedRaw);
});
test("operator live export rechecks actual storage without writing even from read-only peer; denied export never returns cached raw",()=>{
 const q=fixture(),peer=storeSession(machine,q.storage);assert.equal(peer.leaseHeld,false);assert.equal(peer.exportCurrent(),mountedRaw);
 q.deny=true;assert.throws(()=>peer.exportCurrent(),/Storage hold/);assertBlocked(peer,{denied:true});assert.equal(peer.export(),mountedRaw);assert.equal(q.writes,0);
 const q2=fixture(),owner=storeSession(machine,q2.storage);owner.acquire();q2.raw=empty;
 assert.throws(()=>owner.exportCurrent(),/Storage changed/);assertBlocked(owner);assert.equal(owner.export(),mountedRaw);assert.equal(q2.raw,empty);assert.equal(q2.writes,0);
});
test("actual record changed or cleared invalidates cached state, repair token and writer; no external adoption",()=>{
 const q=fixture(damaged),s=storeSession(machine,q.storage);s.acquire();const token=s.beginImport(true);q.raw=null;s.external();assertBlocked(s);assert.equal(s.export(),damaged);
 assert.throws(()=>s.completeImport(token,empty,consent),/station changed|not eligible|Storage/i);assert.equal(q.raw,null);assert.equal(q.writes,0);
 const fresh=storeSession(machine,q.storage);fresh.acquire();assert.equal(fresh.unknown,false);assert.equal(fresh.writable,true);assert.equal(fresh.exportCurrent(),empty);
});
test("failed quota writes retain only exact re-read current bytes, while unknown damaged fallback stays suppressed",()=>{
 const q=fixture(),s=storeSession(machine,q.storage);s.acquire();q.failWrite=true;assert.throws(()=>s.act("window"),/Storage hold/);
 assert.equal(s.unknown,false);assert.equal(s.writable,false);assert.equal(s.canExport,true);assert.equal(s.exportCurrent(),mountedRaw);assert.equal(q.raw,mountedRaw);
 q.raw=null;s.external();assertBlocked(s);assert.equal(q.raw,null);
 const f=fixture(damaged),c=storeSession(machine,f.storage);c.acquire();f.failWrite=true;const token=c.beginImport(true);assert.throws(()=>c.completeImport(token,mountedRaw,consent),/Storage hold/);
 assert.equal(c.unknown,true);assert.equal(c.canRepair,false);assert.equal(c.canExport,true);assert.equal(c.exportCurrent(),damaged);assert.equal(f.raw,damaged);
});
test("write readback denial or mismatch never fabricates a committed state; fresh authority can read actual persisted bytes",()=>{
 for(const key of ["denyReadback","replaceReadback"]){
  const q=fixture(),s=storeSession(machine,q.storage);s.acquire();q[key]=true;assert.throws(()=>s.act("window"),/Storage hold/);
  assertBlocked(s,{denied:key==="denyReadback"});assert.equal(s.export(),mountedRaw);assert.equal(q.writes,1);
  q.deny=false;q[key]=false;const f=storeSession(machine,q.storage);f.acquire();
  if(key==="denyReadback"){assert.equal(f.unknown,false);assert.equal(f.envelope.state.window,true);assert.equal(f.exportCurrent(),q.raw)}
  else {assert.equal(f.unknown,true);assert.equal(f.readableCorrupt,true);assert.equal(f.exportCurrent(),"other")}
 }
});
const app=fs.readFileSync(new URL("../public/equipment-prototypes/02-03/current/app.mjs",import.meta.url),"utf8");
function fakeDOM(){
 const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,{id,style:{visibility:"visible"},value:"80",textContent:"old",disabled:false,hidden:false,children:["stale"],attrs:{},replaceChildren(...nodes){this.children=nodes},setAttribute(k,v){this.attrs[k]=v}});return elements.get(id)};
 const groups={act:["[data-act=window]","[data-act=vacuum]","[data-act=light]"],param:["dose","offset","overlay"],pose:["pose"],exterior:["source","prior","refined"]};
 const querySelector=s=>get(s.replaceAll('"',""));
 const querySelectorAll=s=>Object.keys(groups).filter(k=>s.includes("[data-"+k+"]")).flatMap(k=>groups[k]).concat(s.includes("#import-btn")?["import-btn"]:[],s.includes("#export-dose")?["export-dose"]:[]).map(get);
 return {get,document:{querySelector,querySelectorAll},groups};
}
test("exact production unknown refresh hides all variants, inputs, graph, journal, stale sample and releases denied lease even on cleanup fault",()=>{
 const source=app.slice(app.indexOf("function showUnknown(){"),app.indexOf("function draw(p){"));
 for(const corrupt of [false,true]){
  const q=fixture(corrupt?damaged:mountedRaw);if(!corrupt)q.deny=true;const s=storeSession(machine,q.storage);s.acquire();
  const {get,document,groups}=fakeDOM();let cleanup=0,released=0,drawn="old";
  const fn=new Function("session","rig","$","document","draw","releaseLease","let sceneReady=true;"+source+";return {refresh,scene:()=>sceneReady};")(s,{setUnknown(){cleanup++;throw Error("test cleanup failure")}},get,document,x=>drawn=x,()=>released++);
  assert.equal(fn.refresh(),true);assert.equal(fn.scene(),false);assert.equal(cleanup,1);assert.equal(released,corrupt?0:1);assert.equal(drawn,null);
  assert.equal(get("instrument").style.visibility,"hidden");assert.equal(get("scene-unavailable").hidden,false);assert.match(get("scene-unavailable").textContent,/No source, prior or refined/);
  assert.equal(get("sample").textContent,"Unknown saved sample");for(const id of ["window","custody","vacuum","registration"])assert.equal(get(id).textContent,"Unknown saved state");
  for(const id of groups.param){assert.equal(get(id).value,"");assert.equal(get(id).disabled,true)}
  for(const id of [...groups.pose,...groups.exterior,"import-btn","export-dose"])assert.equal(get(id).disabled,true);
  for(const id of groups.exterior)assert.equal(get(id).attrs["aria-pressed"],"false");
  assert.equal(get("maps").hidden,true);assert.equal(get("legend").hidden,true);assert.equal(get("unknown-output").hidden,false);assert.deepEqual(get("journal").children,[]);
  assert.equal(get("export").disabled,!corrupt);assert.equal(get("repair-btn").hidden,!corrupt);assert.equal(get("repair-btn").disabled,!corrupt);
 }
});
test("exact inspection API exposes no fallback state, geometry, projections, labels or stale input after denial",()=>{
 const line=app.split("\n").find(x=>x.includes('Object.defineProperty(window,"mla150Inspection"'));
 const q=fixture(),s=storeSession(machine,q.storage);s.acquire();q.deny=true;assert.throws(()=>s.exportCurrent());
 const window={},rig=new Proxy({}, {get(_,k){if(k==="busy")return false;throw Error("Unknown diagnostics must not call rig: "+String(k))}});
 new Function("window","session","rig","sceneReady","lastInput",line)(window,s,rig,true,"old");
 const x=window.mla150Inspection;for(const k of ["snapshot","metrics","inspection","details","labels","exterior","lastInput","project","rayTarget"])assert.equal(x[k]("coupon"),null,k);
 for(const k of ["writable","leaseWritable","leaseHeld","canExport","canImport","canRepair","sceneVisible"])assert.equal(x[k](),false,k);
 assert.equal(x.unknownSaved(),true);assert.equal(x.storageDenied(),true);
});
test("exact app storage handler accepts trusted localStorage key/null only, including prior fault",()=>{
 const start=app.indexOf(' addEventListener("storage",e=>{'),end=app.indexOf(' addEventListener("pagehide"',start),source=app.slice(start,end);
 const q=fixture(),s=storeSession(machine,q.storage);s.acquire();q.failWrite=true;assert.throws(()=>s.act("window"));assert.equal(s.unknown,false);
 let handler,updates=0;const localStorage={},sessionStorage={};
 new Function("addEventListener","window","session","authority","KEY",source)((n,f)=>{assert.equal(n,"storage");handler=f},{localStorage},s,()=>updates++,KEY);
 for(const e of [{isTrusted:false,key:null,storageArea:localStorage},{isTrusted:true,key:null,storageArea:sessionStorage},{isTrusted:true,key:"other",storageArea:localStorage}])handler(e);
 assert.equal(updates,0);assert.equal(s.unknown,false);q.raw=null;handler({isTrusted:true,key:null,storageArea:localStorage});assert.equal(updates,1);assertBlocked(s);
});
