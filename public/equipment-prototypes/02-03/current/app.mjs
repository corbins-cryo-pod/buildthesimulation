import {SOURCE,makeStation,JOURNAL_MAX,recoveryCost} from "./state.mjs";
import {digest,verified,storeSession,acquireLease,KEY,forensicBytes} from "./session.mjs";
import {makeGeometry,createRig} from "./rig.mjs";
const $=id=>document.getElementById(id);
const decoder=new TextDecoder();
let session,rig,release=()=>{}, departed=false,lastInput="none",sceneReady=false;
function show(msg){$("event").textContent=msg}
function releaseLease(){const done=release;release=()=>{};done()}
function authority(msg){$("authority").textContent=msg;refresh(false)}
function showUnknown(){
 sceneReady=false;$("instrument").style.visibility="hidden";$("scene-unavailable").hidden=false;
 if(session.storageBlocked){$("authority").textContent=session.error+" · Inspection only; saved custody unknown.";releaseLease();}
 // CSS is suppressed before attempting any renderer cleanup.
 try{rig?.setUnknown()}catch{/* The unavailable scene remains hidden even when renderer cleanup fails. */}
 $("scene-unavailable").textContent="Saved custody unknown. No source, prior or refined instrument pose is displayed.";
 $("model-caption").textContent="Saved state unavailable; all model variants are held.";
 $("sample").textContent="Unknown saved sample";
 for(const id of ["window","custody","vacuum","registration"])$(id).textContent="Unknown saved state";
 for(const b of document.querySelectorAll("[data-act], [data-param], [data-pose], [data-exterior], #import-btn, #export-dose"))b.disabled=true;
 for(const b of document.querySelectorAll("[data-exterior]"))b.setAttribute("aria-pressed","false");
 for(const x of document.querySelectorAll("[data-param]"))x.value="";
 document.querySelector('[data-act="window"]').textContent="Loading window";
 document.querySelector('[data-act="vacuum"]').textContent="Vacuum";
 document.querySelector('[data-act="light"]').textContent="Inspection light";
 const damaged=session.readableCorrupt;
 $("export").disabled=!damaged||!session.canExport;$("export").textContent=damaged?"Export damaged record (exact UTF-16LE)":"Export unavailable";
 $("repair-btn").hidden=!damaged;$("repair-btn").disabled=!session.canRepair;
 $("journal-count").textContent=damaged?"Unreadable record":"Saved record unknown";$("journal").replaceChildren();
 $("record-status").textContent=damaged?"Saved record unreadable; custody unknown. Export exact damaged text before deliberate repair.":"Saved record inaccessible or changed. No cached state or export is available; reload to inspect.";
 $("maps").hidden=true;$("legend").hidden=true;$("unknown-output").hidden=false;
 $("unknown-output").textContent="Saved pattern and result unavailable; no graph is displayed.";
 $("result-note").textContent="Saved sample and prediction unknown. No result is displayed.";
 draw(null);
 return true;
}
function refresh(updateModel=true){
 if(!session)return;
 if(session.unknown)return showUnknown();
 const env=session.envelope,s=env.state;
 for(const b of document.querySelectorAll("[data-pose], [data-exterior]"))b.disabled=false;
 $("maps").hidden=false;$("legend").hidden=false;$("unknown-output").hidden=true;
 $("result-note").textContent="The source solver's result contains an authored predicted child revision, not an actually changed coupon revision. Material revision remains R0.";
 $("sample").textContent=s.job.sampleId+" / R"+s.job.parentRevision;
 $("window").textContent=s.window?"Open":"Closed";
 $("custody").textContent=s.custody==="rack"?"Transfer tray":"Chuck";
 $("vacuum").textContent=s.vacuum?"Held":"Released";
 $("registration").textContent=s.registered?"Authored frame":"Not registered";
 const modelInspection=rig?.mode==="source";
 const limits={window:!s.stopped,mount:s.window&&s.custody==="rack",vacuum:s.window&&s.custody==="chuck",aid:s.window&&s.aid&&s.vacuum,retrieve:s.window&&s.custody==="chuck"&&!s.vacuum&&!s.aid,light:true,register:!s.window&&s.custody==="chuck"&&s.vacuum&&!s.aid,calculate:!!s.registered,stop:!s.stopped,reset:s.stopped};
 document.querySelector('[data-act="window"]').textContent=s.window?"Close window":"Open window";
 document.querySelector('[data-act="vacuum"]').textContent=s.vacuum?"Release vacuum":"Apply vacuum";
 document.querySelector('[data-act="light"]').textContent=s.light?"Inspection light off":"Inspection light on";
 for(const b of document.querySelectorAll("[data-act]"))b.disabled=modelInspection||!session.writable||!limits[b.dataset.act]||(s.stopped&&b.dataset.act!=="reset");
 for(const x of document.querySelectorAll("[data-param]")){x.value=s.job[x.dataset.param];x.disabled=modelInspection||!session.writable||s.stopped}
 $("export").disabled=!session.canExport;$("export").textContent="Export session";
 $("import-btn").disabled=modelInspection||!session.canImport;$("repair-btn").hidden=true;$("repair-btn").disabled=true;$("export-dose").disabled=!s.result||!session.canExport;
 $("journal-count").textContent=env.journal.length+" / "+JOURNAL_MAX+" events";
 $("record-status").textContent=session.canImport?"Replacement allowed only after explicit confirmation.":"Recover coupon to tray, close window and release virtual hold before replacing. Recovery reserve: "+recoveryCost(s)+" events.";
 const items=env.journal.map(e=>{const li=document.createElement("li");li.textContent=String(e.seq).padStart(3,"0")+" / "+e.type+(e.payload?" / "+e.payload.name+" = "+e.payload.value:"");return li});
 $("journal").replaceChildren(...items);$("journal").scrollTop=$("journal").scrollHeight;
 const applied=updateModel?rig?.setState(s,!s.stopped):true;
 if(updateModel&&applied!==false)sceneReady=true;
 $("instrument").style.visibility=sceneReady?"visible":"hidden";$("scene-unavailable").hidden=sceneReady;
 draw(s.result?.prediction);
 return applied!==false;
}
function draw(p){
 const max=p?.job.dose_mJ_cm2??0;
 for(const [name,key] of [["nominal","nominal"],["prediction","dose"]]){
  const c=$(name),ctx=c.getContext("2d");
  c.width=p?.grid.nx??200;c.height=p?.grid.ny??100;
  const image=ctx.createImageData(c.width,c.height),data=image.data;
  for(let i=0;i<c.width*c.height;i++){const k=4*i,t=max>0?p.grid[key][i]/max:0;data[k]=37+182*t;data[k+1]=35+158*t;data[k+2]=31+121*t;data[k+3]=255}
  ctx.putImageData(image,0,0);
  // This is a displayed grid boundary, not a modification of the exported dose array.
  ctx.strokeStyle="#aea292";ctx.setLineDash([2,3]);ctx.beginPath();ctx.moveTo(c.width/2+.5,0);ctx.lineTo(c.width/2+.5,c.height);ctx.stroke();
 }
 $("legend-max").textContent=p?max+" mJ/cm²":"— mJ/cm²";
 const m=p?.metrics;
 const values=m?[m.peakDose_mJ_cm2.toFixed(3)+" mJ/cm²",m.exposedArea_um2+" µm²",m.integratedEnergy_mJ.toExponential(5)+" mJ",m.seamLeftCentroid_um?.toFixed(3)+" µm",m.seamRightCentroid_um?.toFixed(3)+" µm",m.seamDelta_um?.toFixed(3)+" µm"]:Array(6).fill("—");
 [...$("quantities").querySelectorAll("dd")].forEach((el,i)=>el.textContent=values[i]?.startsWith("undefined")?"—":values[i]);
}
function motionFailure(info){
 if(!session)return;
 if(!info.recovered){session.lose();authority("Scene recovery unavailable; input held. Reload or restore the rendering context.");}
 else refresh(false);
 show(info.recovered?"Virtual scene update interrupted; saved canonical coupon pose rendered. Motion not verified.":"Virtual scene update interrupted; saved journal retained, renderer unavailable. Input held.");
}
function act(type,payload=null,source="operator"){
 if(session?.unknown){show("Saved custody unknown; no operation is available.");refresh(false);return}
 if(rig?.mode==="source"){show("Exact source geometry is inspection only. Select prior or refined to operate the virtual station.");return}
 if(session&&rig&&!rig.contextReady){session.lose();authority("Rendering context unavailable; input held.");return}
 if(!session||!session.writable){show("Read-only: no active writer.");return}
 if(rig.busy&&type!=="stop"){show("Wait for the virtual movement to settle.");refresh(false);return}
 try{session.act(type,payload);lastInput=source;if(!refresh())return;show(type==="calculate"?"Prediction calculated. Coupon material remains R0.":type==="stop"?"Virtual station held; registration invalidated.":"Recorded "+type+" · "+source);}
 catch(e){show(e.message);refresh(false);if(!session.writable)$("authority").textContent=session.error||"Read-only";}
}
function download(name,value,type="application/json"){const b=new Blob([value],{type}),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function theme(value){document.documentElement.dataset.theme=value;$("theme").textContent=value==="dark"?"Light theme":"Dark theme";rig?.theme(value)}
function exterior(mode){
 if(!rig||session?.unknown||!rig.contextReady||rig.busy)return;
 rig.setExterior(mode);
 for(const b of document.querySelectorAll("[data-exterior]"))b.setAttribute("aria-pressed",String(b.dataset.exterior===mode));
 $("model-caption").textContent={source:"Exact source donor exterior; common teaching specimen and tray maintain saved pose. Inspection only.",prior:"Prior verified functional geometry, with the twenty existing historical details and teaching controls.",refined:"Authored manual-load family exterior, with passive trim and legends; exact prior source controls, fixture and specimen remain."}[mode];
 refresh(false);
}
async function init(){
 const initial=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";theme(initial);
 for(const b of document.querySelectorAll("[data-act], [data-param], #import-btn, #repair-btn, #export, #export-dose"))b.disabled=true;
 const [sourceBytes,modelBytes,installedGz]=await Promise.all([
  verified("/equipment/02-03/solver.mjs",SOURCE.solver),verified("/equipment/02-03/mla150.gltf",SOURCE.model),verified("/simulations/crystal-palace/working-models/02-03.glb.gz",SOURCE.installed)]);
 const installed=await new Response(new Blob([installedGz]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
 if(await digest(installed)!==SOURCE.decoded)throw Error("Decoded GLB digest mismatch");
 // Import the exact bytes that were verified, not a second unchecked HTTP fetch.
 const url=URL.createObjectURL(new Blob([sourceBytes],{type:"text/javascript"}));let solver;
 try{solver=await import(url)}finally{URL.revokeObjectURL(url)}
 if(!solver.verify().every(row=>row.pass))throw Error("Maintained solver verification refused");
 const machine=makeStation(solver.expose,solver.EXAMPLE);
 rig=createRig($("instrument"),makeGeometry(modelBytes,installed),act,motionFailure);
 theme(initial);await document.fonts.ready;
 // Access the Storage object within the guarded read/write methods, so even
 // a denied localStorage getter becomes a saved-state hold rather than a fake
 // empty session or a thrown unhandled startup state.
 const storage={getItem:k=>window.localStorage.getItem(k),setItem:(k,v)=>window.localStorage.setItem(k,v)};
 session=storeSession(machine,storage);
 if(session.unknown)refresh(false);
 else if(!rig.setState(session.envelope.state,false))throw Error("Initial canonical scene refused");
 // Install the synchronous loss barrier before acquiring the writer.
 $("instrument").addEventListener("webglcontextlost",e=>{e.preventDefault();session.lose();rig.lose();authority("WebGL context lost; input held.")});
 $("instrument").addEventListener("webglcontextrestored",()=>{try{rig.restore();if(!rig.contextReady)throw Error("Canonical renderer unavailable");session.restore();authority(session.error||"Context restored; "+(session.writable?"writer ready":"read-only"))}catch(e){session.lose();authority("Context recovery refused: "+e.message)}});
 addEventListener("storage",e=>{
  if(!e.isTrusted||(e.key!==KEY&&e.key!==null))return;
  try{if(e.storageArea!==window.localStorage)return;}
  catch(err){session.accessDenied(err.message);authority(session.error);return;}
  session.external();authority(session.error);
 });
 addEventListener("pagehide",()=>{departed=true;session.lose();releaseLease()});
 release=await acquireLease(session,authority);if(departed||session.storageBlocked)releaseLease();
 if(session.unknown)refresh(false);
 else{
  if(!rig.setState(session.envelope.state,false)){releaseLease();throw Error("Leased canonical scene refused")}
  sceneReady=true;refresh(false);exterior("refined");
 }
 show(session.writable?"Verified source model and solver. Ready.":session.error||"Inspection only.");
 // Read-only test/inspection surface; no direct state mutator or hidden camera action.
 Object.defineProperty(window,"mla150Inspection",{value:Object.freeze({snapshot:()=>session.unknown?null:JSON.parse(JSON.stringify(session.envelope)),metrics:()=>session.unknown?null:rig.metrics(),project:(name,local)=>session.unknown?null:rig.project(name,local),inspection:()=>session.unknown?null:rig.inspection(),rayTarget:(name,local)=>session.unknown?null:rig.rayTarget(name,local),details:()=>session.unknown?null:rig.details(),labels:()=>session.unknown?null:rig.labelInspection(),exterior:()=>session.unknown?null:rig.exterior(),lastInput:()=>session.unknown?null:lastInput,writable:()=>session.writable&&rig.mode!=="source",leaseWritable:()=>session.writable,leaseHeld:()=>session.leaseHeld,busy:()=>rig.busy,corrupt:()=>session.readableCorrupt,canImport:()=>session.canImport&&rig.mode!=="source",canRepair:()=>session.canRepair&&rig.mode!=="source",unknownSaved:()=>session.unknown,storageDenied:()=>session.storageDenied,canExport:()=>session.canExport,sceneVisible:()=>!session.unknown&&sceneReady&&rig.savedVisible}),writable:false,configurable:false});
}
for(const b of document.querySelectorAll("[data-act]"))b.addEventListener("click",e=>{if(e.isTrusted)act(b.dataset.act)});
for(const x of document.querySelectorAll("[data-param]"))x.addEventListener("change",e=>{if(e.isTrusted){if(x.value.trim()===""){refresh(false);show("Enter a finite value.");return}act("set",{name:x.dataset.param,value:x.valueAsNumber})}});
$("job").addEventListener("submit",e=>e.preventDefault());
for(const b of document.querySelectorAll("[data-exterior]"))b.addEventListener("click",e=>{if(e.isTrusted)exterior(b.dataset.exterior)});
for(const b of document.querySelectorAll("[data-pose]"))b.addEventListener("click",e=>{if(e.isTrusted&&!session?.unknown)rig?.setPose(b.dataset.pose)});
$("theme").addEventListener("click",()=>theme(document.documentElement.dataset.theme==="light"?"dark":"light"));
$("export").addEventListener("click",e=>{
 if(!e.isTrusted||!session?.canExport)return;
 try{const raw=session.exportCurrent();if(session.readableCorrupt)download("MLA150-damaged-storage.utf16le.bin",forensicBytes(raw),"application/octet-stream");else if(!session.unknown)download("MLA150-session.json",raw)}
 catch(err){show("Export unavailable: "+err.message);refresh(false)}
});
$("export-dose").addEventListener("click",e=>{
 if(!e.isTrusted||!session?.canExport||session.unknown)return;
 try{session.exportCurrent();if(!session.unknown&&session.envelope.state.result)download("MLA150-commanded-dose.json",JSON.stringify(session.envelope.state.result.prediction))}
 catch(err){show("Export unavailable: "+err.message);refresh(false)}
});
$("import-btn").addEventListener("click",()=>{if(rig?.mode!=="source"&&session?.canImport)$("import-file").click()});
$("repair-btn").addEventListener("click",()=>{if(rig?.mode!=="source"&&session?.canRepair)$("repair-file").click()});
async function upload(e,repair){
 const input=e.target;
 try{
  const f=input.files[0];if(!f)return;if(rig?.mode==="source")throw Error("Exact source geometry is inspection only.");if(f.size>12000000)throw Error("File too large");
  if(rig.busy)throw Error("Wait for motion to settle");
  if(!rig.contextReady){session.lose();throw Error("WebGL context lost")}
  const token=session.beginImport(repair);
  show("Reading selected file and checking the saved record…");
  const raw=await f.text();
  if(rig.busy)throw Error("Wait for motion to settle");
  if(!rig.contextReady){session.lose();throw Error("WebGL context lost")}
  const contextReady=()=>rig.contextReady&&!rig.busy&&rig.mode!=="source";
  const prepared=session.prepareImport(token,raw,{contextReady});
  const confirmed=window.confirm(repair?"Replace the damaged saved record with this validated session? The original record will no longer be stored here. Export it first if needed.":"Replace this recovered terminal session with the selected validated journal? The current journal will be replaced.");
  if(!confirmed){show("Replacement canceled; existing record unchanged.");return}
  session.commitImport(prepared,{confirmed,contextReady});
  if(!rig.setState(session.envelope.state,false)){refresh(false);return}sceneReady=true;refresh(false);exterior(rig.mode);
  $("authority").textContent="Exclusive writer lease; validated session restored.";
  show(repair?"Damaged record repaired after explicit confirmation and complete journal replay.":"Session restored after explicit confirmation and complete journal replay.");
 }catch(err){show((repair?"Repair refused: ":"Import refused: ")+err.message);refresh(false)}
 finally{input.value=""}
}
$("import-file").addEventListener("change",e=>upload(e,false));
$("repair-file").addEventListener("change",e=>upload(e,true));
init().catch(e=>{releaseLease();$("authority").textContent="Station held: "+e.message;$("instrument").style.visibility="hidden";$("scene-unavailable").hidden=false;$("scene-unavailable").textContent="Source or rendering verification failed; no instrument pose is displayed.";show("Source or rendering verification failed. No writer acquired.");console.error(e)});
