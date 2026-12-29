import {SOURCE,makeStation,JOURNAL_MAX,FIELDS,analytic} from "./state.mjs";
import {verified,verifiedModule,storeSession,createLeaseSlot,createContextLifecycle,installContextGate,KEY,forensicBytes,isLocalStorageMutation,canRevealHeldCanvas} from "./session.mjs";
import {createRig} from "./rig.mjs";
import {drawPotential,drawBoundary,plotGeometry,studyRows,fmt} from "./map.mjs";
import {createReplacementConsent} from "./consent.mjs";
const $=id=>document.getElementById(id),decoder=new TextDecoder();
let M,machine,session,rig,lease,archiveAsset,departed=false,lastHit=null,lastInput=null,pending=false,unknownPresentation=false,unknownStatusKind=null,currentResult=null;
const consent=createReplacementConsent({dialog:$("replacement-consent"),title:$("replacement-consent-title"),message:$("replacement-consent-message"),cancel:$("replacement-cancel"),accept:$("replacement-confirm")});
const show=msg=>$("event").textContent=msg;
function relinquish(){lease?.release()}
function storageHold(){if(session?.storageFault)relinquish()}
function authority(msg){$("authority").textContent=session?.error||msg;refresh(false,false,null,true)}
const controlsSelector=[...FIELDS.map(x=>"#"+x),"#apply","#run","#grid","#reverse","#restore-edit","#export-result","#export-csv","#export","#import-btn","#repair-btn","#new-btn","#archive-result"].join(",");
function disable(){for(const e of document.querySelectorAll(controlsSelector))e.disabled=true}
function holdCanvas(held){const c=$("instrument");c.dataset.unrecoveredGraphics=held?"held":"clear";c.inert=held;if(held)c.setAttribute("aria-hidden","true");else c.removeAttribute("aria-hidden");$("graphics-held").hidden=!held}
const row=values=>{const tr=document.createElement("tr");for(const v of values){const d=document.createElement("td");d.textContent=String(v);tr.append(d)}return tr};
function fillDL(el,rows){el.replaceChildren(...rows.flatMap(([a,b])=>{const d=document.createElement("dt"),v=document.createElement("dd");d.textContent=a;v.textContent=String(b);return[d,v]}))}
const exp=x=>Number.isFinite(x)?x.toExponential(3):"Unknown";
function paintMaps(s,r){const theme=document.documentElement.dataset.theme;drawPotential($("potential-map"),s,r,theme,$("potential-map").getBoundingClientRect().width<470);drawBoundary($("boundary-map"),s,r,theme,$("boundary-map").getBoundingClientRect().width<470)}
function report(s){
 currentResult=null;if(!s){$("outcome").textContent="No durable state recovered; no numerical report";fillDL($("report"),[]);$("study").replaceChildren();$("study-note").textContent="No recovered numerical study.";paintMaps(null,null);return}
 const c=s.config,r=machine.report(s),q=analytic(c);currentResult=r;
 $("outcome").textContent=r?"Current configuration R"+s.configRevision+" solved · synthetic result R"+r.revision:"Current configuration R"+s.configRevision+" has not been solved";
 const rows=[["Applied slab (X × Y × Z)",fmt(c.lengthMm)+" × "+fmt(c.heightMm)+" × "+fmt(c.depthMm)+" mm"],["Applied conductivity",fmt(c.sigmaSm)+" S/m"],["End potentials L / R",fmt(c.leftV)+" / "+fmt(c.rightV)+" V"],["Analytic cross-section",fmt(q.areaM2)+" m²"],["Analytic ΔV",fmt(q.deltaV)+" V"],["Analytic signed current",fmt(q.currentA*1000)+" mA"],["Analytic center",fmt(q.centerV)+" V"],["Analytic E (+X)",fmt(q.electricXVm)+" V/m"],["Analytic J (+X)",fmt(q.currentDensityAm2)+" A/m²"]];
 if(r){const t=r.total,p=r.points[Math.floor(r.mesh.ny/2)*(r.mesh.nx+1)+r.mesh.nx/2];rows.push(["Solver input / result revision",r.inputRevision+" / "+r.revision],["Computed signed current",fmt(t.currentA*1000)+" mA"],["Computed center",fmt(t.centerV)+" V"],["Computed center E (+X)",fmt(p.electricXVm)+" V/m"],["Computed center J (+X)",fmt(p.currentDensityAm2)+" A/m²"],["Left / right signed flux",fmt(t.leftFluxA*1000)+" / "+fmt(t.rightFluxA*1000)+" mA"],["Current error",exp(t.currentErrorA)+" A"],["Flux imbalance",exp(t.imbalanceA)+" A"],["Max potential error",exp(t.maxPotentialErrorV)+" V"],["Active grid X × Y",r.mesh.nx+" × "+r.mesh.ny],["Active Δx / Δy",fmt(r.mesh.dxM*1000)+" / "+fmt(r.mesh.dyM*1000)+" mm"],["CG iterations",r.solver.iterations],["Relative residual",exp(r.solver.relativeResidual)])}
 fillDL($("report"),rows);$("study").replaceChildren(...studyRows(r).map(row));$("study-note").textContent=r?"Actual original-source numerical study at X = 8, 16, 32, distinct from active X = "+r.mesh.nx+". Roundoff-size errors alone do not establish a convergence order.":"Solve the active configuration to produce the original numerical study.";paintMaps(s,r)
}
function formValues(){return Object.fromEntries(FIELDS.map(id=>[id,id==="nx"?Number($("nx").value):$(id).valueAsNumber]))}
function dirty(s){if(!s)return false;const p=formValues();return FIELDS.some(id=>!Object.is(p[id],s.config[id]))}
function editor(s,w,keep=false){
 if(!s){for(const id of FIELDS){$(id).value="";$(id).disabled=true}$("apply").disabled=$("restore-edit").disabled=true;$("draft-note").textContent="No recovered values.";return}
 if(!keep)for(const id of FIELDS)$(id).value=String(s.config[id]);for(const id of FIELDS)$(id).disabled=!w;const d=dirty(s);$("apply").disabled=!w||!d;$("restore-edit").disabled=!w||!d;$("draft-note").textContent=d?"Uncommitted form entries; displayed geometry and field still belong to applied configuration R"+s.configRevision+". Apply or discard before other operations.":"Form matches applied configuration R"+s.configRevision+".";
 for(const id of ["run","grid","reverse"])$(id).disabled=!w||d||(id==="reverse"&&s.config.leftV===s.config.rightV);
}
function checkVisibleRecord(){if(!session||!session.canExport)return true;if(session.verifyCurrent())return true;holdCanvas(true);consent.abort();relinquish();return false}
function observeLive(){if(!session)return false;const exact=checkVisibleRecord();if(!exact||(!session.recoveredEnvelope&&!unknownPresentation))authority(session.error||"No durable state recovered");return session.canExport}
function observedKnown(){return observeLive()&&session.recoveredEnvelope!==null}
function beforeDraw(shown){if(!checkVisibleRecord()){queueMicrotask(()=>{if(!unknownPresentation)authority(session.error)});return false}return !session||!shown||session.recoveredEnvelope!==null}
function currentUnknownStatus(damaged){return damaged?"Current saved record damaged; no recovered slab. Export original bytes before explicit repair.":"Current saved state unavailable; no recovered slab. Reload required."}
function markUnknownPresentation(){const kind=session.corrupt?"damaged":"unavailable";if(!unknownPresentation||unknownStatusKind!==kind)show(currentUnknownStatus(session.corrupt));unknownPresentation=true;unknownStatusKind=kind;lastHit=null;lastInput=null;currentResult=null}
function refresh(updateModel=true,animate=true,pressed=null,keepEditor=false){
 if(!session)return;if(!checkVisibleRecord())$("authority").textContent=session.error;const e=session.recoveredEnvelope,s=e?.state;$("reference-only").hidden=!!s;
 if(!s){markUnknownPresentation();holdCanvas(true);disable();editor(null,false);
  for(const id of ["sample-id","config-revision","solver-revision","field-state"])$(id).textContent="Unknown saved state";$("source-hit").textContent="No recovered source selection";
  $("journal").replaceChildren();$("journal-count").textContent="Unreadable record";$("record-status").textContent=session.corrupt?"Original damaged text retained. Export before explicit repair.":"No durable state recovered; reload required.";
  $("export").disabled=!session.canExport;$("export").textContent=session.corrupt?"Export damaged raw (exact UTF-16LE)":"Export unavailable";$("repair-btn").hidden=!session.corrupt;$("repair-btn").disabled=!session.canRepair;report(null);
  const ok=rig?.setState(null,null,false);if(canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);return true
 }
 unknownPresentation=false;unknownStatusKind=null;const w=session.writable,c=s.config;
 $("sample-id").textContent=c.sampleId;$("config-revision").textContent=String(s.configRevision);$("solver-revision").textContent=String(s.solverRevision);$("field-state").textContent=s.solvedConfigRevision===s.configRevision?"Solved":"Not solved";
 editor(s,w,keepEditor);
 $("export").disabled=!session.canExport;$("export").textContent="Export session";$("repair-btn").hidden=true;$("repair-btn").disabled=true;$("import-btn").disabled=$("new-btn").disabled=!session.canImport;
 $("journal-count").textContent=e.journal.length+" / "+JOURNAL_MAX+" accepted events";$("record-status").textContent=w?"Current typed input session; explicit validated replacement only.":"Inspection only; no active writer.";
 $("journal").replaceChildren(...e.journal.map(v=>{const li=document.createElement("li");li.textContent=String(v.seq).padStart(3,"0")+" / "+v.type;return li}));$("journal").scrollTop=$("journal").scrollHeight;
 try{report(s)}catch(err){session.lose();relinquish();holdCanvas(true);disable();$("authority").textContent="Original solver unavailable; writer released.";show(err.message);return false}
 const held=$("instrument").dataset.unrecoveredGraphics==="held",ok=updateModel||held?rig?.setState(s,currentResult,updateModel&&animate&&!held,pressed):true;if(held&&canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);
 $("export-result").disabled=$("export-csv").disabled=!session.canExport||!currentResult;$("archive-result").disabled=!archiveAsset;
 return ok!==false
}
function safeReady(){if(session&&!checkVisibleRecord()){authority(session.error);return false}if(session&&rig&&!rig.contextReady){holdCanvas(true);session.lose();relinquish();consent.abort();authority("Renderer unavailable; writer released.");return false}if(!session?.writable){if(session?.recoveredEnvelope)show("Read-only: no current writer.");return false}return true}
function motionFault(info){if(!session)return;if(!info.recovered){holdCanvas(true);session.lose();relinquish();consent.abort();authority("Canonical graphics unavailable; writer released. Reload required.")}else refresh(false);if(session.recoveredEnvelope)show(info.recovered?"Authored control motion interrupted; exact canonical view restored, motion not verified.":"Saved journal retained; renderer unavailable and writer released.")}
function act(type,p=null,from="operator",pressed=null){
 if(!safeReady())return false;if(rig.busy){show("Wait for the authored control motion to settle.");return false}
 const s=session.recoveredEnvelope.state;if(type!=="set"&&dirty(s)){show("Apply or discard uncommitted numeric entries before operating the source controls.");return false}
 try{session.act(type,p);lastInput=from;if(!refresh(true,true,pressed))return false;const v=session.recoveredEnvelope?.state;if(v)show(type==="run"?"Original synthetic solve recorded: configuration R"+v.configRevision+", result R"+v.solverRevision+".":"Applied config R"+v.configRevision+" · "+type+" · previous result cleared.");return true}
 catch(err){storageHold();refresh(false,false,null,true);if(session.recoveredEnvelope)show(err.message);if(!session.writable)$("authority").textContent=session.error||"Read-only";return false}
}
function sourceInput(hit){
 if(!observedKnown())return;lastHit=JSON.parse(JSON.stringify(hit));$("source-hit").textContent="Actual first source hit: "+hit.node+" / "+hit.material+(hit.blocked?" · inspection only":"");
 if(!hit.action){show("Visible reference geometry only; no numerical action.");return}act(hit.action,null,"source "+hit.node+"/"+hit.material,hit.action)
}
function theme(v){document.documentElement.dataset.theme=v;$("theme").textContent=v==="dark"?"Light theme":"Dark theme";rig?.theme(v);if(session){if(observedKnown())paintMaps(session.recoveredEnvelope.state,currentResult);else paintMaps(null,null)}}
async function startup(){
 const d="/equipment/01-02/",files={model:[d+"workstation.glb",SOURCE.model],solver:["./solver.mjs",SOURCE.solver],archive:[d+"example-result.json",SOURCE.archive],plan:[d+"reference-plan.json",SOURCE.plan],verification:[d+"verification.json",SOURCE.verification],interactions:[d+"interactions.json",SOURCE.interactions]};
 const assets=Object.fromEntries(await Promise.all(Object.entries(files).map(async([n,[u,h]])=>[n,await verified(u,h)])));
 M=await verifiedModule(assets.solver,SOURCE.solver);const j=n=>JSON.parse(decoder.decode(assets[n]));archiveAsset=new Uint8Array(assets.archive);
 machine=makeStation(M,j("archive"));const plan=j("plan"),v=j("verification"),bind=j("interactions");
 if(plan.declaredBeforeImplementation!==true||plan.cases.map(x=>x.id).join()!=="register,refinement,reverse,equal,invalid-domain"||v.length!==5||!v.every(x=>x.pass===true)||bind.nodes!==13||bind.triangles!==1588||bind.draws!==29||bind.unit!=="m"||Object.keys(bind.anchors).join()!=="main_screen,keypad_mesh,terminal_switch")throw Error("Original reference plan or model binding changed");
 $("archive-status").textContent="Verified exact original archive and reference plan. Default runtime report "+(machine.reference.archiveMatchesRuntime?"matches parsed archive fields in this runtime.":"differs in raw numerical representation; original arithmetic bounds still pass. Archive bytes retained separately.");
 await document.fonts.ready;const contextGate=installContextGate($("instrument"),()=>rig?$("instrument").getContext("webgl2"):null);rig=createRig($("instrument"),assets.model,sourceInput,motionFault,beforeDraw);theme(document.documentElement.dataset.theme);if(!rig.contextReady)throw Error("WebGL unavailable before authority");
 session=storeSession(machine,{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});if(!refresh(true,false))throw Error("Initial canonical display refused");
 lease=createLeaseSlot(session,()=>!departed&&!session.storageFault&&rig.contextReady,authority);
 const contexts=createContextLifecycle({isLost:()=>$("instrument").getContext("webgl2").isContextLost(),onLost:()=>{holdCanvas(true);session.lose();rig.lose();relinquish();consent.abort();authority("WebGL context lost; writer released.")},onRestored:async()=>{try{const exact=session.restore();if(!exact)refresh(false);rig.restore();if(!rig.contextReady)throw Error("Canonical graphics unavailable");if(!exact||session.storageFault){authority(session.error);return}await lease.acquire();authority(session.error||"Context restored; "+(session.writable?"writer ready":"inspection only"))}catch(e){session.lose();relinquish();authority("Context recovery refused: "+e.message)}}});
 $("instrument").addEventListener("webglcontextlost",e=>{if(contextGate.accepted(e))contexts.lost(e)});$("instrument").addEventListener("webglcontextrestored",e=>{if(contextGate.accepted(e))contexts.restored(e)});
 addEventListener("storage",e=>{if(e.isTrusted!==true)return;let relevant=false;try{relevant=isLocalStorageMutation(e,localStorage)}catch{relevant=e.isTrusted===true&&(e.key===KEY||e.key===null)}if(relevant){session.external();relinquish();consent.abort();authority(session.error)}});
 addEventListener("pagehide",e=>{if(e.isTrusted!==true)return;departed=true;session.lose();relinquish();consent.abort()});await lease.acquire();refresh(false);
 new ResizeObserver(()=>{if(observedKnown())paintMaps(session.recoveredEnvelope.state,currentResult);else paintMaps(null,null)}).observe($("potential-map"));
 show(session.writable?"Exact original source, slab witness and archived numerical references verified.":session.recoveredEnvelope?"Inspection only.":currentUnknownStatus(session.corrupt));
 Object.defineProperty(window,"fieldInspection",{value:Object.freeze({snapshot:()=>observedKnown()?JSON.parse(JSON.stringify(session.recoveredEnvelope)):null,metrics:()=>{observeLive();return rig.metrics()},project:(n,l)=>observedKnown()?rig.project(n,l):null,lastHit:()=>observedKnown()?lastHit:null,lastInput:()=>observedKnown()?lastInput:null,writable:()=>observedKnown()&&session.writable,busy:()=>observedKnown()&&rig.busy,corrupt:()=>observeLive()&&session.corrupt,canExport:()=>observeLive(),canImport:()=>observedKnown()&&session.canImport,canRepair:()=>observeLive()&&session.canRepair,receipt:()=>observedKnown()?JSON.parse(JSON.stringify(rig.receipt)):null,frames:()=>observedKnown()?JSON.parse(JSON.stringify(rig.frames)):null,report:()=>observedKnown()?machine.report(session.recoveredEnvelope.state):null,map:()=>observedKnown()?plotGeometry(session.recoveredEnvelope.state,machine.report(session.recoveredEnvelope.state)):null}),writable:false,configurable:false})
}
for(const id of FIELDS)$(id).addEventListener(id==="nx"?"change":"input",e=>{if(e.isTrusted&&observedKnown())editor(session.recoveredEnvelope.state,session.writable,true)});
$("apply").addEventListener("click",e=>{if(e.isTrusted&&observedKnown())act("set",formValues())});$("restore-edit").addEventListener("click",e=>{if(e.isTrusted&&observedKnown())editor(session.recoveredEnvelope.state,session.writable,false)});
for(const id of ["run","grid","reverse"])$(id).addEventListener("click",e=>{if(e.isTrusted)act(id,null,"operator",id)});
for(const b of document.querySelectorAll("[data-pose]"))b.addEventListener("click",e=>{if(e.isTrusted)rig?.pose(b.dataset.pose)});
theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="dark"?"light":"dark")});
function download(data,name,type="application/json"){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)}
$("export").addEventListener("click",e=>{if(!e.isTrusted||!session)return;try{const raw=session.export();download(session.corrupt?forensicBytes(raw):raw,session.corrupt?"slab-damaged.utf16le.bin":"slab-session.json",session.corrupt?"application/octet-stream":"application/json")}catch(err){storageHold();authority(err.message)}});
for(const id of ["export-result","export-csv"])$(id).addEventListener("click",e=>{if(!e.isTrusted||!observedKnown())return;try{session.export();const s=session.recoveredEnvelope.state,r=machine.report(s);if(!r)throw Error("Solve current configuration first");const stem=s.config.sampleId+"-configR"+s.configRevision+"-solverR"+r.revision+"-synthetic";
 if(id==="export-csv")download(machine.csv(s),stem+".csv","text/csv");else download(JSON.stringify({schema:"bts.uniform-slab.runtime-diagnostic.v1",sourceSolverSha256:SOURCE.solver,producer:{runtime:navigator.userAgent,recomputedFromCurrentInput:true,physical:false},configRevision:s.configRevision,result:r},null,2)+"\n",stem+".json")
 }catch(err){storageHold();authority(err.message)}});
$("archive-result").addEventListener("click",e=>{if(e.isTrusted&&archiveAsset&&observedKnown())download(archiveAsset,"original-uniform-slab-result.json")});
async function replaceRecord(file,repair=false,newWitness=false){
 if(!session||pending){show("Another import is pending; original record retained.");return}if(!rig.contextReady||rig.busy){show("Replacement refused while graphics unavailable or moving.");return}
 refresh(false,false,null,true);pending=true;const focus=document.activeElement;
 try{const token=session.beginImport(repair);show("Reading and validating exact input record…");let raw;if(newWitness)raw=JSON.stringify(machine.make());else{if(file.size>300000)throw Error("Portable record too large");raw=await file.text()}
 const ready=()=>rig.contextReady&&!rig.busy&&!departed,p=session.prepareImport(token,raw,{contextReady:ready}),confirmed=await consent.ask(repair,newWitness);
 if(!confirmed){if(session.recoveredEnvelope||session.corrupt)show("Replacement canceled; original retained.");focus?.focus();return}session.commitImport(p,{confirmed:true,contextReady:ready});lastHit=null;lastInput=null;$("source-hit").textContent="No source hit since record replacement";if(!refresh(true,false))throw Error("Canonical view unavailable after saved replacement");show(repair?"Damaged record repaired after explicit validation.":newWitness?"New original witness started.":"Session restored after explicit consent and exact input replay.");$("event").focus()
 }catch(err){storageHold();authority(session.error||"Replacement refused.");if(session.recoveredEnvelope||session.corrupt)show((repair?"Repair refused: ":"Import refused: ")+err.message);focus?.focus()}
 finally{pending=false;for(const id of ["import-file","repair-file"])$(id).value=""}
}
$("import-btn").addEventListener("click",e=>{if(e.isTrusted)$("import-file").click()});$("repair-btn").addEventListener("click",e=>{if(e.isTrusted)$("repair-file").click()});
$("import-file").addEventListener("change",e=>{if(e.isTrusted&&e.target.files.length)replaceRecord(e.target.files[0])});$("repair-file").addEventListener("change",e=>{if(e.isTrusted&&e.target.files.length)replaceRecord(e.target.files[0],true)});$("new-btn").addEventListener("click",e=>{if(e.isTrusted)replaceRecord(null,false,true)});
disable();paintMaps(null,null);startup().catch(err=>{relinquish();disable();holdCanvas(true);$("authority").textContent="Inspection unavailable: "+err.message;show("Exact source or runtime verification failed.");paintMaps(null,null)});
