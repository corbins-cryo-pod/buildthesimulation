import {SOURCE,makeStation,terminal,JOURNAL_MAX,LAYERS} from "./state.mjs";
import {verified,verifiedModule,storeSession,createLeaseSlot,createContextLifecycle,installContextGate,KEY,forensicBytes,isLocalStorageMutation,canRevealHeldCanvas} from "./session.mjs";
import {createRig,KEYS} from "./rig.mjs";
import {drawMap,mapGeometry} from "./map.mjs";
import {createReplacementConsent} from "./consent.mjs";
const $=id=>document.getElementById(id),decoder=new TextDecoder();
let M,machine,session,rig,lease,archiveAssets,departed=false,lastHit=null,lastInput=null,pending=false,unknownPresentation=false,unknownStatusKind=null,editorSelection="P1",currentResult=null;
const consent=createReplacementConsent({dialog:$("replacement-consent"),title:$("replacement-consent-title"),message:$("replacement-consent-message"),cancel:$("replacement-cancel"),accept:$("replacement-confirm")});
const show=msg=>$("event").textContent=msg;
function relinquish(){lease?.release()}
function storageHold(){if(session?.storageFault)relinquish()}
function authority(msg){$("authority").textContent=session?.error||msg;refresh(false,false,null,true)}
const controlsSelector="[data-layer],#check,#bridge,#shape,#net,#x0,#y0,#x1,#y1,#apply-shape,#remove-trace,#export-gds,#import-gds,#export-report,#export,#import-btn,#repair-btn,#new-btn,#archive-intact,#archive-open,#archive-report";
function disable(){for(const e of document.querySelectorAll(controlsSelector))e.disabled=true}
function holdCanvas(held){const c=$("instrument");c.dataset.unrecoveredGraphics=held?"held":"clear";c.inert=held;if(held)c.setAttribute("aria-hidden","true");else c.removeAttribute("aria-hidden");$("graphics-held").hidden=!held}
const row=values=>{const tr=document.createElement("tr");for(const v of values){const d=document.createElement("td");d.textContent=String(v);tr.append(d)}return tr};
const fmt=x=>Number.isFinite(x)?String(Number(x.toPrecision(7))):"Unknown",shapeFields=["x0","y0","x1","y1"];
function fillDL(el,rows){el.replaceChildren(...rows.flatMap(([a,b])=>{const d=document.createElement("dt"),v=document.createElement("dd");d.textContent=a;v.textContent=String(b);return[d,v]}))}
function paintMap(s,r){drawMap($("layout-map"),s,r,document.documentElement.dataset.theme,$("layout-map").getBoundingClientRect().width<470)}
function report(s){
 currentResult=null;if(!s){$("outcome").textContent="No durable state recovered; no layout analysis";fillDL($("report"),[]);$("rectangles").replaceChildren();paintMap(null,null);return true}
 const p=s.layout,r=machine.report(s);currentResult=r;
 $("outcome").textContent=!r?"Current design R"+p.revision+" has not been checked":(r.connected?"Connected":"Separated")+(r.findings.length?" · Findings: "+r.findings.map(x=>x.split(":")[0]).join(" / "):" · no findings in the restricted original evaluator");
 const centers=p.pads.map(w=>[(w.bounds[0]+w.bounds[2])/2,(w.bounds[1]+w.bounds[3])/2]),rows=[["Contact IDs",p.pads.map(w=>w.id).join(" / ")],["P1 centre (DBU)",centers[0].join(", ")],["P2 centre (DBU)",centers[1].join(", ")],["Coordinate unit",fmt(p.dbuUm)+" µm per DBU"],["Design revision",p.revision]];
 if(r){rows.push(["Check revision / parent",r.revision+" / "+r.parentRevision],["Geometric connectivity",r.connected?"Connected":"Separated"],["Centre spacing",fmt(r.spacingDbu)+" DBU / "+fmt(r.spacingUm)+" µm"],["Findings",r.findings.length?r.findings.join(" "):"None in this restricted evaluator"])}
 fillDL($("report"),rows);
 $("rectangles").replaceChildren(...[...p.pads,...p.traces].map(w=>row([w.id+" / "+w.net,w.bounds.join(", "),fmt((w.bounds[2]-w.bounds[0])*p.dbuUm)+" × "+fmt((w.bounds[3]-w.bounds[1])*p.dbuUm)])));paintMap(s,r);return true
}
function editor(s,w,keep=false){
 if(!s){$("shape").replaceChildren();for(const id of ["net","shape-id",...shapeFields])$(id).value="";$("editor-note").textContent="No recovered design.";return}
 const a=[...s.layout.pads,...s.layout.traces],newId=machine.nextTrace(s),previous=$("shape").value,oldOptions=[...$("shape").options].map(o=>o.value),ids=[...a.map(q=>q.id),...(newId?["new"]:[])];
 if(!ids.includes(editorSelection))editorSelection=a[0].id;
 if(JSON.stringify(ids)!==JSON.stringify(oldOptions))$("shape").replaceChildren(...a.map(q=>new Option(q.id+" · "+q.net,q.id)),...(newId?[new Option("Add trace "+newId,"new")]:[]));
 else for(const q of a){const o=[...$("shape").options].find(v=>v.value===q.id);o.textContent=q.id+" · "+q.net}
 $("shape").value=editorSelection;$("shape").disabled=!w;
 const q=a.find(v=>v.id===editorSelection),newShape=editorSelection==="new";
 if(!keep||previous!==editorSelection){$("shape-id").value=newShape?newId:q.id;$("net").value=q?.net??"N1";shapeFields.forEach((id,i)=>$(id).value=q?String(q.bounds[i]):"")}
 for(const id of ["net",...shapeFields])$(id).disabled=!w;
 $("apply-shape").disabled=!w||!q&&!newShape;$("remove-trace").disabled=!w||!q||!s.layout.traces.some(x=>x.id===q.id);
 $("editor-note").textContent=newShape?"New trace "+newId+" requires explicit ordered integer bounds inside the outline.":"Editing "+q.id+"; outline ["+s.layout.outline.join(", ")+"] DBU. A net or coordinate edit clears the previous check."
}
function checkVisibleRecord(){if(!session||!session.canExport)return true;if(session.verifyCurrent())return true;holdCanvas(true);relinquish();return false}
function observeLive(){const exact=checkVisibleRecord();if(!exact||(!session.recoveredEnvelope&&!unknownPresentation))authority(session.error||"No durable state recovered");return session.canExport}
function observedKnown(){return observeLive()&&session.recoveredEnvelope!==null}
function beforeDraw(shown){if(!checkVisibleRecord()){queueMicrotask(()=>{if(!unknownPresentation)authority(session.error)});return false}return !session||!shown||session.recoveredEnvelope!==null}
function currentUnknownStatus(damaged){return damaged?"Current saved record damaged; no recovered layout. Export original bytes before explicit repair.":"Current saved state unavailable; no recovered layout. Reload required."}
function markUnknownPresentation(){const kind=session.corrupt?"damaged":"unavailable";if(!unknownPresentation||unknownStatusKind!==kind)show(currentUnknownStatus(session.corrupt));unknownPresentation=true;unknownStatusKind=kind;lastHit=null;lastInput=null;currentResult=null}
function refresh(updateModel=true,animate=true,pressed=null,keepEditor=false){
 if(!session)return;if(!checkVisibleRecord())$("authority").textContent=session.error;const e=session.recoveredEnvelope,s=e?.state;$("reference-only").hidden=!!s;
 if(!s){markUnknownPresentation();holdCanvas(true);disable();editor(null,false);
  for(const id of ["layout-id","revision","dbu","check-state"])$(id).textContent="Unknown saved state";$("source-hit").textContent="No recovered source selection";$("origin").textContent="No recovered design origin";
  $("journal").replaceChildren();$("journal-count").textContent="Unreadable record";$("record-status").textContent=session.corrupt?"Original damaged text retained. Export before explicit repair.":"No durable state recovered; reload required.";
  for(const b of document.querySelectorAll("[data-layer]")){b.setAttribute("aria-pressed","false");b.textContent="Layer "+b.dataset.layer+" unknown"}
  $("export").disabled=!session.canExport;$("export").textContent=session.corrupt?"Export damaged raw (exact UTF-16LE)":"Export unavailable";$("repair-btn").hidden=!session.corrupt;$("repair-btn").disabled=!session.canRepair;report(null);
  const ok=rig?.setState(null,null,false);if(canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);return true
 }
 unknownPresentation=false;unknownStatusKind=null;const w=session.writable,p=s.layout;
 $("layout-id").textContent=p.sampleId;$("revision").textContent=String(p.revision);$("dbu").textContent=fmt(p.dbuUm);$("check-state").textContent=s.checkedRevision===p.revision?"Checked R"+p.revision:"Not checked";
 $("origin").textContent=s.origin.kind==="bare-gds"?"Independent bare-GDS record, exact imported file retained ("+s.origin.fileHex.length/2+" bytes); original imported revision zero.":"Original authored two-contact witness; local design history only.";
 for(const b of document.querySelectorAll("[data-layer]")){const l=b.dataset.layer;b.disabled=!w;b.setAttribute("aria-pressed",String(s.layer[l]));b.textContent=(s.layer[l]?"Hide ":"Show ")+(l==="traces"?"routing":l)}
 $("check").disabled=!w||s.checkedRevision===p.revision;const variant=machine.variant(s);$("bridge").disabled=!w||!variant;$("bridge").textContent=variant==="open"?"Restore original bridge":variant==="intact"?"Open original bridge":"Example bridge unavailable for custom design";
 editor(s,w,keepEditor);
 $("export").disabled=!session.canExport;$("export").textContent="Export session";$("repair-btn").hidden=true;$("repair-btn").disabled=true;$("import-btn").disabled=$("import-gds").disabled=$("new-btn").disabled=!session.canImport;
 $("journal-count").textContent=e.journal.length+" / "+JOURNAL_MAX+" accepted events";$("record-status").textContent=w?"Current design session; explicit validated replacement only.":"Inspection only; no active writer.";
 $("journal").replaceChildren(...e.journal.map(v=>{const li=document.createElement("li");li.textContent=String(v.seq).padStart(3,"0")+" / "+v.type+(typeof v.p==="string"?" / "+v.p:v.p?.id?" / "+v.p.id:v.type==="gds-import"?" / exact "+v.p.hex.length/2+" B":"");return li}));$("journal").scrollTop=$("journal").scrollHeight;
 try{report(s)}catch(err){session.lose();relinquish();holdCanvas(true);disable();$("authority").textContent="Original evaluator unavailable; writer released.";show(err.message);return false}
 const held=$("instrument").dataset.unrecoveredGraphics==="held",ok=updateModel||held?rig?.setState(s,currentResult,updateModel&&animate&&!held,pressed):true;if(held&&canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);
 $("export-gds").disabled=!session.canExport;$("export-report").disabled=!session.canExport||!currentResult;for(const id of ["archive-intact","archive-open","archive-report"])$(id).disabled=!archiveAssets;
 return ok!==false
}
function safeReady(){if(session&&!checkVisibleRecord()){authority(session.error);return false}if(session&&rig&&!rig.contextReady){session.lose();relinquish();authority("Renderer unavailable; writer released.");return false}if(!session?.writable){if(session?.recoveredEnvelope)show("Read-only: no current writer.");return false}return true}
function motionFault(info){if(!session)return;if(!info.recovered){session.lose();relinquish();authority("Canonical graphics unavailable; writer released. Reload required.")}else refresh(false);if(session.recoveredEnvelope)show(info.recovered?"Authored key motion interrupted; exact canonical view restored, motion not verified.":"Saved journal retained; renderer unavailable and writer released.")}
function act(type,p=null,from="operator",pressed=null){
 if(!safeReady())return false;if(rig.busy){show("Wait for the authored key motion to settle.");return false}
 try{session.act(type,p);lastInput=from;if(type==="edit"||type==="add")editorSelection=p.id;if(type==="remove")editorSelection="P1";if(!refresh(true,true,pressed))return false;const s=session.recoveredEnvelope?.state;if(s)show(type==="check"?"Original geometric check recorded for design R"+s.layout.revision+".":type==="layer"?"Source layer view updated; geometry and check unchanged.": "Design R"+s.layout.revision+" · "+type+" · "+from);return true}
 catch(err){storageHold();refresh(false,false,null,true);if(session.recoveredEnvelope)show(err.message);if(!session.writable)$("authority").textContent=session.error||"Read-only";return false}
}
function sourceInput(hit){
 if(!observedKnown())return;lastHit=JSON.parse(JSON.stringify(hit));$("source-hit").textContent="Actual first source hit: "+hit.node+(hit.blocked?" · inspection only":"");
 if(!hit.action){show("Visible reference geometry only; no design action.");return}
 if(hit.action[0]==="inspect"){show(hit.action[1]);return}
 act(hit.action[0],hit.action[1],"source "+hit.node,hit.key)
}
function theme(v){document.documentElement.dataset.theme=v;$("theme").textContent=v==="dark"?"Light theme":"Dark theme";rig?.theme(v);if(session){if(observedKnown())paintMap(session.recoveredEnvelope.state,currentResult);else paintMap(null,null)}}
async function startup(){
 const d="/equipment/01-01/",files={model:[d+"mask-console.glb",SOURCE.model],solver:["./layout.mjs",SOURCE.solver],intact:[d+"example-intact.gds",SOURCE.intact],open:[d+"example-open.gds",SOURCE.open],archive:[d+"example-report.json",SOURCE.archive],external:[d+"external-gds-check.json",SOURCE.external],binding:[d+"xr.json",SOURCE.binding]};
 const assets=Object.fromEntries(await Promise.all(Object.entries(files).map(async([n,[u,h]])=>[n,await verified(u,h)])));
 M=await verifiedModule(assets.solver,SOURCE.solver);const j=n=>JSON.parse(decoder.decode(assets[n]));archiveAssets=Object.freeze({intact:new Uint8Array(assets.intact),open:new Uint8Array(assets.open),archive:new Uint8Array(assets.archive)});
 machine=makeStation(M,{intact:archiveAssets.intact,open:archiveAssets.open,archive:j("archive")});
 const v=j("external"),b=j("binding");if(v.parser!=="gdstk 0.9.61"||v.rows.length!==2||!v.rows.every((r,i)=>r.pass&&r.ids.join()==="P1:N1,P2:N1"&&r.spacingUm===40&&r.databaseUnitM===1e-9&&r.traceRectangles===i+1)||b.geometry.nodes!==134||b.geometry.triangles!==13662||b.geometry.rows.length!==4||!b.geometry.rows.every(r=>r.pass)||b.controls.length!==3)throw Error("Original archived reference changed");
 for(const r of v.rows)$("archived-checks").append(row([r.file,r.ids.join(" / "),r.spacingUm,r.traceRectangles]));
 await document.fonts.ready;const contextGate=installContextGate($("instrument"),()=>rig?$("instrument").getContext("webgl2"):null);rig=createRig($("instrument"),assets.model,sourceInput,motionFault,beforeDraw);theme(document.documentElement.dataset.theme);if(!rig.contextReady)throw Error("WebGL unavailable before authority");
 session=storeSession(machine,{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});if(!refresh(true,false))throw Error("Initial canonical display refused");
 lease=createLeaseSlot(session,()=>!departed&&!session.storageFault&&rig.contextReady,authority);
 const contexts=createContextLifecycle({isLost:()=>$("instrument").getContext("webgl2").isContextLost(),onLost:()=>{holdCanvas(true);session.lose();rig.lose();relinquish();authority("WebGL context lost; writer released.")},onRestored:async()=>{try{const exact=session.restore();if(!exact)refresh(false);rig.restore();if(!rig.contextReady)throw Error("Canonical graphics unavailable");if(!exact||session.storageFault){authority(session.error);return}await lease.acquire();authority(session.error||"Context restored; "+(session.writable?"writer ready":"inspection only"))}catch(e){session.lose();relinquish();authority("Context recovery refused: "+e.message)}}});
 $("instrument").addEventListener("webglcontextlost",e=>{if(contextGate.accepted(e))contexts.lost(e)});$("instrument").addEventListener("webglcontextrestored",e=>{if(contextGate.accepted(e))contexts.restored(e)});
 addEventListener("storage",e=>{if(e.isTrusted!==true)return;let relevant=false;try{relevant=isLocalStorageMutation(e,localStorage)}catch{relevant=e.isTrusted===true&&(e.key===KEY||e.key===null)}if(relevant){session.external();relinquish();authority(session.error)}});
 addEventListener("pagehide",e=>{if(e.isTrusted!==true)return;departed=true;session.lose();relinquish();consent.abort()});await lease.acquire();refresh(false);
 new ResizeObserver(()=>{if(observedKnown())paintMap(session.recoveredEnvelope.state,currentResult);else paintMap(null,null)}).observe($("layout-map"));
 show(session.writable?"Exact original GDS witnesses, original report and archived independent fixture verified.":session.recoveredEnvelope?"Inspection only.":currentUnknownStatus(session.corrupt));
 Object.defineProperty(window,"maskInspection",{value:Object.freeze({snapshot:()=>observedKnown()?JSON.parse(JSON.stringify(session.recoveredEnvelope)):null,metrics:()=>{observeLive();return rig.metrics()},project:(n,l)=>observedKnown()?rig.project(n,l):null,lastHit:()=>observedKnown()?lastHit:null,lastInput:()=>observedKnown()?lastInput:null,writable:()=>observedKnown()&&session.writable,busy:()=>observedKnown()&&rig.busy,corrupt:()=>observeLive()&&session.corrupt,canExport:()=>observeLive(),canImport:()=>observedKnown()&&session.canImport,canRepair:()=>observeLive()&&session.canRepair,receipt:()=>observedKnown()?JSON.parse(JSON.stringify(rig.receipt)):null,frames:()=>observedKnown()?JSON.parse(JSON.stringify(rig.frames)):null,report:()=>observedKnown()?machine.report(session.recoveredEnvelope.state):null,map:()=>observedKnown()?mapGeometry(session.recoveredEnvelope.state.layout):null}),writable:false,configurable:false})
}
for(const b of document.querySelectorAll("[data-layer]"))b.addEventListener("click",e=>{if(e.isTrusted)act("layer",b.dataset.layer,"operator",b.dataset.layer==="pads"?"LAYER_PADS":b.dataset.layer==="traces"?"LAYER_TRACES":null)});
$("check").addEventListener("click",e=>{if(e.isTrusted)act("check",null,"operator","RUN_CHECK")});$("bridge").addEventListener("click",e=>{if(e.isTrusted)act("bridge")});
$("shape").addEventListener("change",e=>{if(e.isTrusted&&observedKnown()){editorSelection=e.target.value;editor(session.recoveredEnvelope.state,session.writable,false)}});
$("apply-shape").addEventListener("click",e=>{if(!e.isTrusted||!observedKnown())return;const p={id:$("shape-id").value,net:$("net").value,bounds:shapeFields.map(id=>$(id).valueAsNumber)};act(editorSelection==="new"?"add":"edit",p)});
$("remove-trace").addEventListener("click",e=>{if(e.isTrusted)act("remove",editorSelection)});
for(const b of document.querySelectorAll("[data-pose]"))b.addEventListener("click",e=>{if(e.isTrusted)rig?.pose(b.dataset.pose)});
theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="dark"?"light":"dark")});
function download(data,name,type="application/json"){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)}
$("export").addEventListener("click",e=>{if(!e.isTrusted||!session)return;try{const raw=session.export();download(session.corrupt?forensicBytes(raw):raw,session.corrupt?"mask-damaged.utf16le.bin":"mask-session.json",session.corrupt?"application/octet-stream":"application/json")}catch(err){storageHold();authority(err.message)}});
$("export-gds").addEventListener("click",e=>{if(!e.isTrusted||!observedKnown())return;try{session.export();const s=session.recoveredEnvelope.state;download(machine.exportGDS(s),s.layout.sampleId+"-R"+s.layout.revision+".gds","application/octet-stream")}catch(err){storageHold();authority(err.message)}});
$("export-report").addEventListener("click",e=>{if(!e.isTrusted||!observedKnown())return;try{session.export();const s=session.recoveredEnvelope.state,r=machine.report(s);if(!r)throw Error("Check the current design first");download(JSON.stringify({layout:s.layout,check:r,sourceSolverSha256:SOURCE.solver,producer:{runtime:navigator.userAgent,recomputedFromCurrentDesign:true,physical:false}},null,2)+"\n",s.layout.sampleId+"-R"+s.layout.revision+"-check.json")}catch(err){storageHold();authority(err.message)}});
for(const [id,k,name] of [["archive-intact","intact","original-example-intact.gds"],["archive-open","open","original-example-open.gds"],["archive-report","archive","original-example-report.json"]])$(id).addEventListener("click",e=>{if(e.isTrusted&&archiveAssets&&observedKnown())download(archiveAssets[k],name,k==="archive"?"application/json":"application/octet-stream")});
async function replaceRecord(file,repair=false,newWitness=false,bareGDS=false){
 if(!session||pending){show("Another import is pending; original record retained.");return}if(!rig.contextReady||rig.busy){show("Replacement refused while graphics unavailable or moving.");return}
 refresh(false,false,null,true);pending=true;const focus=document.activeElement;
 try{const token=session.beginImport(repair);show("Reading and validating exact "+(bareGDS?"GDSII file":"record")+"…");let raw;if(newWitness)raw=JSON.stringify(machine.make());else if(bareGDS){if(file.size>4096||file.size<90)throw Error("Restricted GDSII file length 90–4096 bytes");raw=JSON.stringify(machine.fromGDS(new Uint8Array(await file.arrayBuffer())))}else{if(file.size>900000)throw Error("Portable record too large");raw=await file.text()}
 const ready=()=>rig.contextReady&&!rig.busy&&!departed;const p=session.prepareImport(token,raw,{contextReady:ready}),confirmed=await consent.ask(repair,newWitness);
 if(!confirmed){if(session.recoveredEnvelope||session.corrupt)show("Replacement canceled; original retained.");focus?.focus();return}session.commitImport(p,{confirmed:true,contextReady:ready});editorSelection="P1";lastHit=null;lastInput=null;$("source-hit").textContent="No source hit since record replacement";if(!refresh(true,false))throw Error("Canonical view unavailable after saved replacement");show(repair?"Damaged record repaired after explicit validation.":newWitness?"New original witness started.":bareGDS?"Bare GDSII restored as independent design revision zero.":"Session restored after explicit consent and exact replay.");$("event").focus()
 }catch(err){storageHold();authority(session.error||"Replacement refused.");if(session.recoveredEnvelope||session.corrupt)show((repair?"Repair refused: ":"Import refused: ")+err.message);focus?.focus()}
 finally{pending=false;for(const id of ["import-file","repair-file","gds-file"])$(id).value=""}
}
$("import-btn").addEventListener("click",e=>{if(e.isTrusted)$("import-file").click()});$("repair-btn").addEventListener("click",e=>{if(e.isTrusted)$("repair-file").click()});$("import-gds").addEventListener("click",e=>{if(e.isTrusted)$("gds-file").click()});
$("import-file").addEventListener("change",e=>{if(e.isTrusted&&e.target.files.length)replaceRecord(e.target.files[0])});$("repair-file").addEventListener("change",e=>{if(e.isTrusted&&e.target.files.length)replaceRecord(e.target.files[0],true)});$("gds-file").addEventListener("change",e=>{if(e.isTrusted&&e.target.files.length)replaceRecord(e.target.files[0],false,false,true)});$("new-btn").addEventListener("click",e=>{if(e.isTrusted)replaceRecord(null,false,true)});
disable();paintMap(null,null);startup().catch(err=>{relinquish();disable();holdCanvas(true);$("authority").textContent="Inspection unavailable: "+err.message;show("Exact source or runtime verification failed.");paintMap(null,null)});
