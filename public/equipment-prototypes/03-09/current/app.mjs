import {SOURCE,FIELDS,CARRIERS,FILM,JOURNAL_MAX,makeStation,terminal} from "./state.mjs";
import {verified,verifiedModule,storeSession,createLeaseSlot,createContextLifecycle,installContextGate,KEY,forensicBytes,isLocalStorageMutation,canRevealHeldCanvas} from "./session.mjs";
import {createRig} from "./rig.mjs";
import {gaugePlot,thermalPlot} from "./charts.mjs";
import {createReplacementConsent} from "./consent.mjs";
const $=id=>document.getElementById(id),decoder=new TextDecoder();
let M,machine,session,rig,lease,archiveAsset,departed=false,lastHit=null,lastInput=null,pending=false,unknownPresentation=false,unknownStatusKind=null;
const consent=createReplacementConsent({dialog:$("replacement-consent"),title:$("replacement-consent-title"),message:$("replacement-consent-message"),cancel:$("replacement-cancel"),accept:$("replacement-confirm")});
const show=msg=>$("event").textContent=msg;
function relinquish(){lease?.release()}
function storageHold(){if(session?.storageFault)relinquish()}
function authority(msg){$("authority").textContent=session?.error||msg;refresh(false,false,null,true)}
const selectors=[...FIELDS.map(x=>"#"+x),"[data-carrier]","#cutaway","#check","#return","#apply","#restore-edit","#replay-film","#export-fit","#export-film","#archive-fit","#export","#import-btn","#repair-btn","#new-btn"].join(",");
function disable(){for(const e of document.querySelectorAll(selectors))e.disabled=true}
function holdCanvas(held){const c=$("instrument");c.dataset.unrecoveredGraphics=held?"held":"clear";c.inert=held;if(held)c.setAttribute("aria-hidden","true");else c.removeAttribute("aria-hidden");$("graphics-held").hidden=!held}
function fillDL(el,rows){el.replaceChildren(...rows.flatMap(([a,b])=>{const d=document.createElement("dt"),v=document.createElement("dd");d.textContent=a;v.textContent=String(b);return[d,v]}))}
function report(s){
 const fit=s?machine.fit(s):null,film=s?machine.film(s):null;
 if(!s){$("fit-status").textContent="No durable state recovered; no clearance report.";$("film-status").textContent="No durable state recovered; no hypothetical film report.";fillDL($("fit-report"),[]);fillDL($("film-report"),[]);gaugePlot($("gauge-chart"),null,null);thermalPlot($("thermal-chart"),null,null);return {fit,film}}
 const c=M.carriers[s.selected],r=fit?.result;
 $("fit-status").textContent=r?"Original mathematical result: "+r.outcome+" · inspection R"+fit.inspectionRevision+" · "+s.custody:"Selected "+c.id+" · no current clearance check";
 fillDL($("fit-report"),[["Selected original carrier",c.id],["Nominal cross-section",c.widthMm+" × "+c.heightMm+" mm"],["Original non-OEM visual bore",M.gauge.diameterMm+" mm"],...(r?[["Original diagonal",r.diagonalMm.toFixed(6)+" mm"],["Signed radial gap",r.radialGapMm.toFixed(6)+" mm"],["Current dry marker",s.custody==="parked"?"Returned / rack":r.outcome==="clear"?"Authored inner marker":"Authored outside marker"]]:[])]);
 $("film-status").textContent=film?"Hypothetical arithmetic R"+film.replayRevision+" · input R"+film.configRevision:"Applied hypothetical input R"+s.filmRevision+" · not replayed";
 const f=s.filmConfig;fillDL($("film-report"),[["Independent authored specimen",FILM],["Applied initial film",f.initialNm+" nm"],["Initial dimensionless proxy",f.initialProxyPpm+" ppm"],["Assumed full shrinkage",f.assumedFullShrinkPpm+" ppm"],...(film?[["Hypothetical duration",film.durationMs/1000+" s"],["Integrated hypothetical ΔT",film.doseCSeconds+" °C·s"],["Added proxy",film.proxyAddedPpm+" ppm"],["Final proxy",film.finalProxyPpm+" ppm"],["Assumed thickness loss",film.assumedLossNm+" nm"],["Hypothetical final thickness",film.hypotheticalFinalNm+" nm"]]:[]),["Independent measured thickness","Unavailable"],["Calibration comparison","Unavailable"]]);
 gaugePlot($("gauge-chart"),fit,c);thermalPlot($("thermal-chart"),f,film);return{fit,film}
}
function formValues(){return Object.fromEntries(FIELDS.map(id=>[id,$(id).valueAsNumber]))}
function dirty(s){return !!s&&FIELDS.some(id=>!Object.is(formValues()[id],s.filmConfig[id]))}
function editor(s,w,keep=false){if(!s){for(const f of FIELDS){$(f).value="";$(f).disabled=true}$("apply").disabled=$("restore-edit").disabled=$("replay-film").disabled=true;$("draft-note").textContent="No recovered values.";return}
 if(!keep)for(const f of FIELDS)$(f).value=String(s.filmConfig[f]);const d=dirty(s),park=terminal(s);for(const f of FIELDS)$(f).disabled=!w||!park;
 $("apply").disabled=$("restore-edit").disabled=!w||!park||!d;$("replay-film").disabled=!w||!park||d;
 $("draft-note").textContent=d?"Uncommitted entries; diagram and film remain applied input R"+s.filmRevision+". Apply or discard first.":park?"Form matches applied input R"+s.filmRevision+".":"Return the active dry carrier before independent teaching edits."
}
function checkVisibleRecord(){if(!session||!session.canExport)return true;if(session.verifyCurrent())return true;holdCanvas(true);consent.abort();relinquish();return false}
function observeLive(){if(!session)return false;const exact=checkVisibleRecord();if(!exact||(!session.recoveredEnvelope&&!unknownPresentation))authority(session.error||"No durable state recovered");return session.canExport}
function observedKnown(){return observeLive()&&session.recoveredEnvelope!==null}
// Called both by the normal view path and by the final attached renderer boundary.
function beforeDraw(shown){
 const exact=checkVisibleRecord();
 if(!exact||(session&&shown&&!session.recoveredEnvelope)){
  if(exact){holdCanvas(true);consent.abort();relinquish()}
  rig?.withdraw();presentUnknown();$("authority").textContent=session.error||"No durable state recovered";
  return false
 }
 return true
}
function currentUnknownStatus(damaged){return damaged?"Current saved record damaged; no recovered carrier or film. Export original bytes before repair.":"Current saved state unavailable; no recovered carrier or film. Reload required."}
function markUnknownPresentation(){const kind=session.corrupt?"damaged":"unavailable";if(!unknownPresentation||unknownStatusKind!==kind)show(currentUnknownStatus(session.corrupt));unknownPresentation=true;unknownStatusKind=kind;lastHit=null;lastInput=null}
// No draw, no state adoption. Shared deferred redraw must be able to
// synchronously neutralize all state-dependent presentation without reentry.
function presentUnknown(){
 $("reference-only").hidden=false;markUnknownPresentation();holdCanvas(true);disable();editor(null,false);
  for(const id of ["carrier-id","custody","fit-revision","film-revision"])$(id).textContent="Unknown saved state";$("source-hit").textContent="No recovered source selection";$("journal").replaceChildren();$("journal-count").textContent="Unreadable record";$("record-status").textContent=session.corrupt?"Original damaged text retained. Export before explicit repair.":"No durable state recovered; reload required.";
  $("export").disabled=!session.canExport;$("export").textContent=session.corrupt?"Export damaged raw (exact UTF-16LE)":"Export unavailable";$("repair-btn").hidden=!session.corrupt;$("repair-btn").disabled=!session.canRepair;report(null);
 }
function refresh(updateModel=true,animate=true,op=null,keepEditor=false){
 if(!session)return;if(!checkVisibleRecord())$("authority").textContent=session.error;const e=session.recoveredEnvelope,s=e?.state;$("reference-only").hidden=!!s;
 if(!s){presentUnknown();
  const ok=rig?.setState(null,null,false);if(canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);return true
 }
 unknownPresentation=false;unknownStatusKind=null;const w=session.writable,park=terminal(s),full=e.journal.length>=JOURNAL_MAX;
 $("carrier-id").textContent=M.carriers[s.selected].id;$("custody").textContent=s.custody;$("fit-revision").textContent=String(s.inspectionRevision);$("film-revision").textContent=String(s.filmRevision);
 editor(s,w&&!full,keepEditor);const d=dirty(s);
 for(const b of document.querySelectorAll("[data-carrier]"))b.disabled=!w||!park||full||d||b.dataset.carrier===s.selected;
 $("cutaway").disabled=!w||full||d||(!park&&e.journal.length>=JOURNAL_MAX-1);$("cutaway").textContent=s.cutaway?"Show documentary lid":"Documentary cutaway";
 $("check").disabled=!w||!park||d||e.journal.length>=JOURNAL_MAX-1;$("return").disabled=!w||park||full;
 $("export").disabled=!session.canExport;$("export").textContent="Export session";$("repair-btn").hidden=true;$("repair-btn").disabled=true;$("import-btn").disabled=$("new-btn").disabled=!session.canImport;
 $("journal-count").textContent=e.journal.length+" / "+JOURNAL_MAX+" accepted events";$("record-status").textContent=w?(park?"Current terminal record; explicit replacement only.":"Dry carrier at inspection marker; return before replacement."):"Inspection only; no active writer.";
 $("journal").replaceChildren(...e.journal.map(v=>{const li=document.createElement("li");li.textContent=String(v.seq).padStart(3,"0")+" / "+v.type;return li}));$("journal").scrollTop=$("journal").scrollHeight;
 let r;try{r=report(s)}catch(err){session.lose();relinquish();holdCanvas(true);disable();$("authority").textContent="Original arithmetic unavailable; writer released.";show(err.message);return false}
 const held=$("instrument").dataset.unrecoveredGraphics==="held",ok=updateModel||held?rig?.setState(s,r.film,updateModel&&animate&&!held,op):true;if(!session.recoveredEnvelope)return false;if(held&&canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);
 $("export-fit").disabled=!session.canExport||!r.fit;$("export-film").disabled=!session.canExport||!r.film;$("archive-fit").disabled=!archiveAsset;return ok!==false
}
function safeReady(){if(session&&!checkVisibleRecord()){authority(session.error);return false}if(session&&rig&&!rig.contextReady){holdCanvas(true);session.lose();relinquish();consent.abort();authority("Renderer unavailable; writer released.");return false}if(!session?.writable){if(session?.recoveredEnvelope)show("Read-only: no current writer.");return false}return true}
function motionFault(info){if(!session)return;if(!info.recovered){holdCanvas(true);session.lose();relinquish();consent.abort();authority("Canonical graphics unavailable; writer released. Reload required.")}else refresh(false);if(session.recoveredEnvelope)show(info.recovered?"Authored motion interrupted; exact canonical view restored, motion not verified.":"Saved journal retained; renderer unavailable and writer released.")}
function act(type,p=null,from="operator"){
 if(!safeReady())return false;if(rig.busy){show("Wait for authored dry carrier motion to settle.");return false}const s=session.recoveredEnvelope.state;
 if(type!=="edit-film"&&type!=="return"&&dirty(s)){show("Apply or discard uncommitted teaching entries first.");return false}
 try{session.act(type,p);lastInput=from;if(!refresh(true,true,type))return false;const v=session.recoveredEnvelope?.state;if(v)show(type==="check"||type==="return"?"Dry journal accepted; authored visualization uses the original marker, not a physical or time-qualified move.":type==="replay-film"?"Hypothetical arithmetic replay R"+v.replayRevision+" recorded. No measured material output.":"Current typed event: "+type+".");return true}
 catch(err){storageHold();refresh(false,false,null,true);if(session.recoveredEnvelope)show(err.message);if(!session.writable)$("authority").textContent=session.error||"Read-only";return false}
}
function sourceInput(hit){if(!observedKnown())return;lastHit=JSON.parse(JSON.stringify(hit));$("source-hit").textContent="Actual first source hit: "+hit.node+" / "+(hit.material??"authored")+(hit.blocked?" · inspection only":"");if(!hit.action){show("Visible inspection geometry only; no operation.");return}if(hit.action==="select"&&hit.p===session.recoveredEnvelope.state.selected){show("Selected carrier is already current; no record change.");return}act(hit.action,hit.p,"source "+hit.node)}
function theme(v){document.documentElement.dataset.theme=v;$("theme").textContent=v==="dark"?"Light theme":"Dark theme";rig?.theme(v)}
async function startup(){
 const d="/equipment/03-09/",files={model:[d+"mini-mite-display.glb",SOURCE.model],fit:["./fit.mjs",SOURCE.fit],archive:[d+"example-clearance.json",SOURCE.archive],plan:[d+"reference-plan.json",SOURCE.plan],verification:[d+"verification.json",SOURCE.verification],binding:[d+"vr-station.json",SOURCE.binding],references:[d+"references.json",SOURCE.references]};
 const assets=Object.fromEntries(await Promise.all(Object.entries(files).map(async([n,[u,h]])=>[n,await verified(u,h)])));M=await verifiedModule(assets.fit,SOURCE.fit);const j=n=>JSON.parse(decoder.decode(assets[n]));archiveAsset=new Uint8Array(assets.archive);
 machine=makeStation(M,j("archive"));const plan=j("plan"),v=j("verification"),bind=j("binding"),refs=j("references");
 const expectedVerificationIDs=Object.freeze(["16 × 10 mm clearance","Centered carrier fits","20 × 12 mm interference","Oversized carrier rejected","22 mm diagonal boundary","Envelope width","Envelope closed height","Envelope depth","Named ray targets"]);
 if(plan.geometryExpectedMm.join()!=="406.4,381,279.4"||!Array.isArray(v?.checks)||v.checks.length!==expectedVerificationIDs.length||!expectedVerificationIDs.every((id,i)=>v.checks[i]?.id===id&&v.checks[i].pass===true)||bind.nodes!==57||bind.triangles!==3524||bind.bytes!==40740||bind.hitTargets.map(x=>x.node).join()!==Object.keys(M.targets).join()||!refs.instrument.includes("TF55035A-1"))throw Error("Original documentary references or bindings differ");
 $("archive-status").textContent="Verified exact original dry-fit archive, original executable, nominal fixture and source model. Derived result arithmetic uses original tolerance; archive bytes remain separate.";
 await document.fonts.ready;const contextGate=installContextGate($("instrument"),()=>rig?$("instrument").getContext("webgl2"):null);rig=createRig($("instrument"),assets.model,machine,sourceInput,motionFault,beforeDraw);theme(document.documentElement.dataset.theme);if(!rig.contextReady)throw Error("WebGL unavailable before authority");
 session=storeSession(machine,{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});if(!refresh(true,false))throw Error("Initial canonical display refused");
 lease=createLeaseSlot(session,()=>!departed&&!session.storageFault&&rig.contextReady,authority);
 const contexts=createContextLifecycle({isLost:()=>$("instrument").getContext("webgl2").isContextLost(),onLost:()=>{holdCanvas(true);session.lose();rig.lose();relinquish();consent.abort();authority("WebGL context lost; writer released.")},onRestored:async()=>{try{const exact=session.restore();if(!exact)refresh(false);rig.restore();if(!rig.contextReady)throw Error("Canonical graphics unavailable");if(!exact||session.storageFault){authority(session.error);return}await lease.acquire();authority(session.error||"Context restored; "+(session.writable?"writer ready":"inspection only"))}catch(e){session.lose();relinquish();authority("Context recovery refused: "+e.message)}}});
 $("instrument").addEventListener("webglcontextlost",e=>{if(contextGate.accepted(e))contexts.lost(e)});$("instrument").addEventListener("webglcontextrestored",e=>{if(contextGate.accepted(e))contexts.restored(e)});
 addEventListener("storage",e=>{if(e.isTrusted!==true)return;let relevant=false;try{relevant=isLocalStorageMutation(e,localStorage)}catch{relevant=e.isTrusted===true&&(e.key===KEY||e.key===null)}if(relevant){session.external();relinquish();consent.abort();authority(session.error)}});
 addEventListener("pagehide",e=>{if(e.isTrusted!==true)return;departed=true;session.lose();relinquish();consent.abort()});await lease.acquire();refresh(false);
 show(session.writable?"Exact original documentary source and dry-fit witness verified; independent film arithmetic only.":session.recoveredEnvelope?"Inspection only.":currentUnknownStatus(session.corrupt));
 Object.defineProperty(window,"furnaceInspection",{value:Object.freeze({snapshot:()=>observedKnown()?JSON.parse(JSON.stringify(session.recoveredEnvelope)):null,metrics:()=>{observeLive();return rig.metrics()},project:(n,l)=>observedKnown()?rig.project(n,l):null,lastHit:()=>observedKnown()?lastHit:null,lastInput:()=>observedKnown()?lastInput:null,writable:()=>observedKnown()&&session.writable,busy:()=>observedKnown()&&rig.busy,corrupt:()=>observeLive()&&session.corrupt,canExport:()=>observeLive(),canImport:()=>observedKnown()&&session.canImport,canRepair:()=>observeLive()&&session.canRepair,receipt:()=>observedKnown()?JSON.parse(JSON.stringify(rig.receipt)):null,frames:()=>observedKnown()?JSON.parse(JSON.stringify(rig.frames)):null,fit:()=>observedKnown()?machine.fit(session.recoveredEnvelope.state):null,film:()=>observedKnown()?machine.film(session.recoveredEnvelope.state):null}),writable:false,configurable:false})
}
for(const id of FIELDS)$(id).addEventListener("input",e=>{if(e.isTrusted&&observedKnown())editor(session.recoveredEnvelope.state,session.writable,true)});
$("apply").addEventListener("click",e=>{if(e.isTrusted&&observedKnown())act("edit-film",formValues())});$("restore-edit").addEventListener("click",e=>{if(e.isTrusted&&observedKnown())refresh(false,false,null,false)});
for(const id of ["check","return","cutaway","replay-film"])$(id).addEventListener("click",e=>{if(e.isTrusted)act(id)});
for(const b of document.querySelectorAll("[data-carrier]"))b.addEventListener("click",e=>{if(e.isTrusted)act("select",b.dataset.carrier)});
for(const b of document.querySelectorAll("[data-pose]"))b.addEventListener("click",e=>{if(e.isTrusted)rig?.pose(b.dataset.pose)});
theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="dark"?"light":"dark")});
function download(data,name,type="application/json"){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)}
$("export").addEventListener("click",e=>{if(!e.isTrusted||!session)return;try{const raw=session.export();download(session.corrupt?forensicBytes(raw):raw,session.corrupt?"furnace-damaged.utf16le.bin":"furnace-session.json",session.corrupt?"application/octet-stream":"application/json")}catch(err){storageHold();authority(err.message)}});
for(const [id,fn] of [["export-fit","fit"],["export-film","film"]])$(id).addEventListener("click",e=>{if(!e.isTrusted||!observedKnown())return;try{session.export();const s=session.recoveredEnvelope.state,r=machine[fn](s);if(!r)throw Error("No current report");download(JSON.stringify(r,null,2)+"\n","current-"+fn+"-hypothetical.json")}catch(err){storageHold();authority(err.message)}});
$("archive-fit").addEventListener("click",e=>{if(e.isTrusted&&archiveAsset&&observedKnown())download(archiveAsset,"original-mini-mite-dry-fit.json")});
async function replaceRecord(file,repair=false,newWitness=false){
 if(!session||pending){show("Another replacement is pending; original record retained.");return}if(!rig.contextReady||rig.busy){show("Replacement refused while graphics unavailable or moving.");return}
 refresh(false,false,null,true);pending=true;const focus=document.activeElement;
 try{const token=session.beginImport(repair);show("Reading and validating exact input record…");let raw;if(newWitness)raw=JSON.stringify(machine.make());else{if(file.size>300000)throw Error("Portable record too large");raw=await file.text()}
 const ready=()=>rig.contextReady&&!rig.busy&&!departed,p=session.prepareImport(token,raw,{contextReady:ready}),confirmed=await consent.ask(repair,newWitness);
 if(!confirmed){if(session.recoveredEnvelope||session.corrupt)show("Replacement canceled; original retained.");focus?.focus();return}session.commitImport(p,{confirmed:true,contextReady:ready});lastHit=null;lastInput=null;$("source-hit").textContent="No source hit since record replacement";if(!refresh(true,false))throw Error("Canonical view unavailable after saved replacement");show(repair?"Damaged record repaired after explicit validation.":newWitness?"New original witness started.":"Session restored after explicit consent and exact input replay.");$("event").focus()
 }catch(err){storageHold();authority(session.error||"Replacement refused.");if(session.recoveredEnvelope||session.corrupt)show((repair?"Repair refused: ":"Import refused: ")+err.message);focus?.focus()}
 finally{pending=false;for(const id of ["import-file","repair-file"])$(id).value=""}
}
$("import-btn").addEventListener("click",e=>{if(e.isTrusted)$("import-file").click()});$("repair-btn").addEventListener("click",e=>{if(e.isTrusted)$("repair-file").click()});$("import-file").addEventListener("change",e=>{if(e.isTrusted&&e.target.files.length)replaceRecord(e.target.files[0])});$("repair-file").addEventListener("change",e=>{if(e.isTrusted&&e.target.files.length)replaceRecord(e.target.files[0],true)});$("new-btn").addEventListener("click",e=>{if(e.isTrusted)replaceRecord(null,false,true)});
disable();report(null);startup().catch(err=>{relinquish();disable();holdCanvas(true);$("authority").textContent="Inspection unavailable: "+err.message;show("Exact source or runtime verification failed.");report(null)});
