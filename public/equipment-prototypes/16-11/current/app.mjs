import {SOURCE,makeStation,terminal,recovery,recoveryCost,JOURNAL_MAX} from "./state.mjs";
import {verified,verifiedModule,storeSession,createLeaseSlot,createContextLifecycle,installContextGate,KEY,forensicBytes,isLocalStorageMutation,canRevealHeldCanvas} from "./session.mjs";
import {createRig} from "./rig.mjs";
import {createReplacementConsent} from "./consent.mjs";
const $=id=>document.getElementById(id),decoder=new TextDecoder();
let M,machine,session,rig,lease,archiveText,departed=false,lastInput=null,lastHit=null,pending=false,unknownPresentation=false,unknownStatusKind=null;
const consent=createReplacementConsent({dialog:$("replacement-consent"),title:$("replacement-consent-title"),message:$("replacement-consent-message"),cancel:$("replacement-cancel"),accept:$("replacement-confirm")});
const show=msg=>$("event").textContent=msg;
function relinquish(){lease?.release()}
function storageHold(){if(session?.storageFault)relinquish()}
function authority(msg){$("authority").textContent=session?.error||msg;refresh(false)}
const controlsSelector="[data-select],[data-dest],#from-site,#to-site,#transfer-from,#park,#export,#import-btn,#repair-btn,#new-btn,#export-custody,#export-archive";
function disable(){for(const e of document.querySelectorAll(controlsSelector))e.disabled=true}
function holdCanvas(held){const c=$("instrument");c.dataset.unrecoveredGraphics=held?"held":"clear";c.inert=held;if(held)c.setAttribute("aria-hidden","true");else c.removeAttribute("aria-hidden");$("graphics-held").hidden=!held}
const row=values=>{const tr=document.createElement("tr");for(const v of values){const td=document.createElement("td");td.textContent=String(v);tr.append(td)}return tr};
function label(site){return M?.slots[site]?.label??site}
function report(s){
 $("outcome").textContent=s?"Revision "+s.ledgerRevision+" · "+s.transfers.length+" accepted synthetic transfer"+(s.transfers.length===1?"":"s"):"No durable state recovered; no specimen or transfer report";
 $("wafer-rows").replaceChildren(...(s?s.wafers.map(w=>row([w.id,w.diameterMm+" × "+w.thicknessMm,w.orientationDeg,label(w.siteId)])):[]));
 $("site-rows").replaceChildren(...(s?Object.entries(M.slots).map(([k,v])=>row([v.label,v.diameters.join(" / "),s.wafers.find(w=>w.siteId===k)?.id??"Empty"])):[]));
 $("transfers").replaceChildren(...(s?s.transfers.map(t=>row([t.revision+" / "+t.waferId,label(t.source),label(t.destination),t.orientationDeg])):[]))
}
function checkVisibleRecord(){if(!session||!session.canExport)return true;if(session.verifyCurrent())return true;holdCanvas(true);relinquish();return false}
function observeLive(){const exact=checkVisibleRecord();if(!exact||(!session.recoveredEnvelope&&!unknownPresentation))authority(session.error||"No durable state recovered");return session.canExport}
function observedKnown(){return observeLive()&&session.recoveredEnvelope!==null}
function beforeDraw(shown){if(!checkVisibleRecord()){queueMicrotask(()=>{if(!unknownPresentation)authority(session.error)});return false}return !session||!shown||session.recoveredEnvelope!==null}
function currentUnknownStatus(corrupt){return corrupt?"Current saved record damaged; no recovered custody. Export original text before explicit repair.":"Current saved state unavailable; no recovered custody. Reload required."}
function markUnknownPresentation(){const kind=session.corrupt?"damaged":"unavailable";if(!unknownPresentation||unknownStatusKind!==kind)show(currentUnknownStatus(session.corrupt));unknownPresentation=true;unknownStatusKind=kind;lastHit=null;lastInput=null}
function refresh(updateModel=true,animateModel=true){
 if(!session)return;if(!checkVisibleRecord())$("authority").textContent=session.error;const e=session.recoveredEnvelope,s=e?.state;$("reference-only").hidden=!!s;
 if(!s){markUnknownPresentation();holdCanvas(true);disable();
  for(const id of ["selection","held","revision","record-state"])$(id).textContent="Unknown saved state";
  $("source-hit").textContent="No recovered source selection";$("journal").replaceChildren();$("journal-count").textContent="Unreadable record";$("record-status").textContent=session.corrupt?"Original damaged text retained. Export before explicit repair.":"No durable state recovered; reload required.";
  for(const b of document.querySelectorAll("[data-select]"))b.setAttribute("aria-pressed","false");for(const b of document.querySelectorAll("[data-dest]"))b.dataset.selected="false";
  $("export").disabled=!session.canExport;$("export").textContent=session.corrupt?"Export damaged raw (exact UTF-16LE)":"Export unavailable";$("repair-btn").hidden=!session.corrupt;$("repair-btn").disabled=!session.canRepair;report(null);
  const ok=rig?.setState(null,false);if(canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);return true}
 unknownPresentation=false;unknownStatusKind=null;const w=session.writable,held=s.wafers.find(x=>x.siteId==="wand");
 $("selection").textContent=s.selectedId;$("held").textContent=held?.id??"Empty";$("revision").textContent=String(s.ledgerRevision);$("record-state").textContent=terminal(s)?"Parked":"Held";
 for(const b of document.querySelectorAll("[data-select]")){b.disabled=!w||b.dataset.select===s.selectedId;b.setAttribute("aria-pressed",String(b.dataset.select===s.selectedId))}
 for(const b of document.querySelectorAll("[data-dest]")){b.disabled=!w;b.dataset.selected=String(s.wafers.find(x=>x.id===s.selectedId).siteId===b.dataset.dest)}
 $("from-site").disabled=$("to-site").disabled=$("transfer-from").disabled=!w;$("park").disabled=!w||!held;
 $("export").disabled=!session.canExport;$("export").textContent="Export session";$("repair-btn").hidden=true;$("repair-btn").disabled=true;$("import-btn").disabled=$("new-btn").disabled=!session.canImport;
 $("journal-count").textContent=e.journal.length+" / "+JOURNAL_MAX+" accepted events";$("record-status").textContent=session.canImport?"Parked record; replacement only after explicit consent.":"Terminal recovery reserve: "+recoveryCost(s)+" event(s). Park the held wafer before replacing.";
 $("journal").replaceChildren(...e.journal.map(v=>{const li=document.createElement("li");li.textContent=String(v.seq).padStart(3,"0")+" / "+v.type+" / "+(typeof v.p==="string"?v.p:v.p.source+" → "+v.p.target);return li}));$("journal").scrollTop=$("journal").scrollHeight;
 const graphicsHeld=$("instrument").dataset.unrecoveredGraphics==="held",ok=updateModel||graphicsHeld?rig?.setState(s,updateModel&&animateModel&&!graphicsHeld):true;
 if(graphicsHeld&&canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);report(s);$("export-custody").disabled=!session.canExport;$("export-archive").disabled=!archiveText;return ok!==false
}
function safeReady(){if(session&&!checkVisibleRecord()){authority(session.error);return false}if(session&&rig&&!rig.contextReady){session.lose();relinquish();authority("Renderer unavailable; writer released.");return false}if(!session?.writable){show("Read-only: no current writer.");return false}return true}
function motionFault(info){if(!session)return;if(!info.recovered){session.lose();relinquish();authority("Canonical graphics unavailable; writer released. Reload required.")}else refresh(false);if(session.recoveredEnvelope)show(info.recovered?"Authored dry movement interrupted; exact canonical pose restored, motion not verified.":"Saved journal retained; renderer unavailable and writer released.")}
function act(type,p=null,from="operator"){
 if(!safeReady())return;if(rig.busy){show("Wait for the authored virtual move to settle.");refresh(false);return}
 try{session.act(type,p);lastInput=from;if(!refresh(true,true))return;const s=session.recoveredEnvelope?.state;if(s)show((s.attempt?.message??"Selected "+s.selectedId+".")+" · "+from)}
 catch(err){storageHold();refresh(false);if(session.recoveredEnvelope)show(err.message);if(!session.writable)$("authority").textContent=session.error||"Read-only"}
}
function sourceInput(hit){
 if(!safeReady())return;lastHit=JSON.parse(JSON.stringify(hit));$("source-hit").textContent="Actual first source hit: "+hit.node+(hit.blocked?" · inspection only":"");
 if(!hit.action){show("Visible source fixture inspection only; no dry custody change.");return}
 act(...hit.action,"source "+hit.node)
}
function setupControls(){const entries=Object.entries(M.slots),d=$("destinations");for(const [id,s] of entries){const b=document.createElement("button");b.type="button";b.dataset.dest=id;b.textContent=id==="staging-100"?"Staging 100":id==="small-carrier"?"75 carrier":id==="wand"?"Virtual wand":id.slice(-3)+" · "+s.diameters[0];b.title=s.label;b.disabled=true;b.addEventListener("click",e=>{if(e.isTrusted)act("transfer",id)});d.append(b)}
 for(const el of [$("from-site"),$("to-site")])el.replaceChildren(...entries.map(([id,s])=>new Option(s.label,id)));$("to-site").value="cassette-100-A02"
}
async function startup(){
 const d="/equipment/16-11/",files={model:[d+"handling-station.glb",SOURCE.model],solver:["./handling.mjs",SOURCE.solver],archive:[d+"example-custody.json",SOURCE.archive],verify:[d+"verification.json",SOURCE.verification],binding:[d+"vr-station.json",SOURCE.binding],plan:[d+"reference-plan.json",SOURCE.plan],layout:[d+"reference-layout.svg",SOURCE.layout],references:[d+"references.json",SOURCE.references]};
 const assets=Object.fromEntries(await Promise.all(Object.entries(files).map(async([n,[url,sha]])=>[n,await verified(url,sha)])));
 $("source-layout").src=URL.createObjectURL(new Blob([assets.layout],{type:"image/svg+xml"}));M=await verifiedModule(assets.solver,SOURCE.solver);const j=n=>JSON.parse(decoder.decode(assets[n]));archiveText=decoder.decode(assets.archive);machine=makeStation(M,j("archive"));
 const v=j("verify"),b=j("binding"),p=j("plan"),r=j("references");
 if(v.checks.length!==11||!v.checks.every(x=>x.pass===true)||b.equipment!=="16-11"||b.nodes!==67||b.triangles!==5176||b.hitTargets.length!==12||p.expected.diameterDeficitMm!==25||r.materialReferences.length!==3)throw Error("Original fixture verification or source changed");
 for(const x of v.checks)$("verification").append(row([x.id,x.expected,x.actual,x.unit]));
 for(const x of r.materialReferences){const li=document.createElement("li"),a=document.createElement("a");a.href=x.url;a.textContent=x.title;a.rel="noopener noreferrer";li.append(a,document.createTextNode(" — "+(x.scope??x.view)));$("references").append(li)}
 setupControls();await document.fonts.ready;const contextGate=installContextGate($("instrument"),()=>rig?$("instrument").getContext("webgl2"):null);rig=createRig($("instrument"),assets.model,sourceInput,motionFault,beforeDraw);theme(document.documentElement.dataset.theme);if(!rig.contextReady)throw Error("WebGL unavailable before authority");
 session=storeSession(machine,{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});if(!refresh(true,false))throw Error("Initial canonical display refused");
 lease=createLeaseSlot(session,()=>!departed&&!session.storageFault&&rig.contextReady,authority);
 const contexts=createContextLifecycle({isLost:()=>$("instrument").getContext("webgl2").isContextLost(),onLost:()=>{holdCanvas(true);session.lose();rig.lose();relinquish();authority("WebGL context lost; writer released.")},onRestored:async()=>{try{const exact=session.restore();if(!exact)refresh(false);rig.restore();if(!rig.contextReady)throw Error("Canonical graphics unavailable");if(!exact||session.storageFault){authority(session.error);return}await lease.acquire();authority(session.error||"Context restored; "+(session.writable?"writer ready":"inspection only"))}catch(e){session.lose();relinquish();authority("Context recovery refused: "+e.message)}}});
 $("instrument").addEventListener("webglcontextlost",e=>{if(contextGate.accepted(e))contexts.lost(e)});$("instrument").addEventListener("webglcontextrestored",e=>{if(contextGate.accepted(e))contexts.restored(e)});
 addEventListener("storage",e=>{if(e.isTrusted!==true)return;let relevant=false;try{relevant=isLocalStorageMutation(e,localStorage)}catch{relevant=e.isTrusted===true&&(e.key===KEY||e.key===null)}if(relevant){session.external();relinquish();authority(session.error)}});
 addEventListener("pagehide",e=>{if(e.isTrusted!==true)return;departed=true;session.lose();relinquish();consent.abort()});await lease.acquire();refresh(false);
 show(session.writable?"Exact original fixture, custody archive and eleven checks verified.":session.recoveredEnvelope?"Inspection only.":currentUnknownStatus(session.corrupt));
 Object.defineProperty(window,"handlingInspection",{value:Object.freeze({snapshot:()=>observedKnown()?JSON.parse(JSON.stringify(session.recoveredEnvelope)):null,metrics:()=>{observeLive();return rig.metrics()},project:(n,l)=>observedKnown()?rig.project(n,l):null,lastHit:()=>observedKnown()?lastHit:null,lastInput:()=>observedKnown()?lastInput:null,writable:()=>observedKnown()&&session.writable,busy:()=>observedKnown()&&rig.busy,corrupt:()=>observeLive()&&session.corrupt,canExport:()=>observeLive(),canImport:()=>observedKnown()&&session.canImport,canRepair:()=>observeLive()&&session.canRepair,receipt:()=>observedKnown()?JSON.parse(JSON.stringify(rig.receipt)):null,frames:()=>observedKnown()?JSON.parse(JSON.stringify(rig.frames)):null,report:()=>observedKnown()?machine.report(session.recoveredEnvelope.state):null}),writable:false,configurable:false})
}
for(const b of document.querySelectorAll("[data-select]"))b.addEventListener("click",e=>{if(e.isTrusted)act("select",b.dataset.select)});
$("transfer-from").addEventListener("click",e=>{if(e.isTrusted)act("transferFrom",{source:$("from-site").value,target:$("to-site").value})});
$("park").addEventListener("click",e=>{if(!e.isTrusted||!observedKnown())return;const p=recovery(session.recoveredEnvelope.state);if(p)act("transferFrom",p)});
for(const b of document.querySelectorAll("[data-pose]"))b.addEventListener("click",e=>{if(e.isTrusted)rig?.pose(b.dataset.pose)});
function theme(v){document.documentElement.dataset.theme=v;$("theme").textContent=v==="dark"?"Light theme":"Dark theme";rig?.theme(v)}
theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="dark"?"light":"dark")});
function download(data,name,type="application/json"){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
$("export").addEventListener("click",e=>{if(!e.isTrusted||!session)return;try{const raw=session.export();download(session.corrupt?forensicBytes(raw):raw,session.corrupt?"handling-damaged.utf16le.bin":"handling-session.json",session.corrupt?"application/octet-stream":"application/json")}catch(err){storageHold();authority(err.message)}});
$("export-custody").addEventListener("click",e=>{if(!e.isTrusted||!observedKnown())return;try{session.export();const s=session.recoveredEnvelope.state;download(JSON.stringify(machine.report(s),null,2)+"\n","handling-synthetic-custody.json")}catch(err){storageHold();authority(err.message)}});
$("export-archive").addEventListener("click",e=>{if(e.isTrusted&&archiveText&&observedKnown())download(archiveText,"handling-immutable-example-custody.json")});
async function replaceRecord(file,repair=false,newWitness=false){
 if(!session||pending){show("Another import is pending; original record retained.");return}if(!rig.contextReady||rig.busy){show("Replacement refused while graphics unavailable or moving.");return}
 refresh(false);pending=true;const focus=document.activeElement;
 try{const token=session.beginImport(repair);show("Reading and validating exact record…");const raw=newWitness?JSON.stringify(machine.make()):await file.text(),ready=()=>rig.contextReady&&!rig.busy&&!departed;const p=session.prepareImport(token,raw,{contextReady:ready});const confirmed=await consent.ask(repair,newWitness);
 if(!confirmed){if(session.recoveredEnvelope||session.corrupt)show("Replacement canceled; original retained.");focus?.focus();return}session.commitImport(p,{confirmed:true,contextReady:ready});lastHit=null;lastInput=null;$("source-hit").textContent="No source hit since record replacement";if(!refresh(true,false))throw Error("Canonical view unavailable after saved replacement");show(repair?"Damaged record repaired after explicit validation.":newWitness?"New dry handling record started.":"Session restored after explicit consent and exact replay.");$("event").focus()}
 catch(err){storageHold();authority(session.error||"Replacement refused.");if(session.recoveredEnvelope||session.corrupt)show((repair?"Repair refused: ":"Import refused: ")+err.message);focus?.focus()}
 finally{pending=false;$("import-file").value="";$("repair-file").value=""}
}
$("import-btn").addEventListener("click",e=>{if(e.isTrusted)$("import-file").click()});$("repair-btn").addEventListener("click",e=>{if(e.isTrusted)$("repair-file").click()});$("import-file").addEventListener("change",e=>{if(e.target.files.length)replaceRecord(e.target.files[0])});$("repair-file").addEventListener("change",e=>{if(e.target.files.length)replaceRecord(e.target.files[0],true)});$("new-btn").addEventListener("click",e=>{if(e.isTrusted)replaceRecord(null,false,true)});
disable();startup().catch(err=>{relinquish();disable();holdCanvas(true);$("authority").textContent="Inspection unavailable: "+err.message;show("Exact source or runtime verification failed.")});
