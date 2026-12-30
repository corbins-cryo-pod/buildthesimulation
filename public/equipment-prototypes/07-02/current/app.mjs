import {SOURCE,IDS,JOURNAL_MAX,RAW_MAX,makeStation,terminal,recoveryCost} from "./state.mjs";
import {verified,verifiedModule,digest,storeSession,createLeaseSlot,createContextLifecycle,installContextGate,KEY,forensicBytes,canRevealHeldCanvas} from "./session.mjs";
import {createRig,POSES} from "./rig.mjs";
import {archiveChart,readable} from "./charts.mjs";
import {createReplacementConsent} from "./consent.mjs";
const $=id=>document.getElementById(id),decoder=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true});
const consent=createReplacementConsent({dialog:$("replacement-consent"),title:$("replacement-consent-title"),message:$("replacement-consent-message"),cancel:$("replacement-cancel"),accept:$("replacement-confirm")});
let session,machine,rig,lease,archiveAsset,departed=false,startupInvalidated=false,bootComplete=false,pending=false,unknownShown=false,unknownKind="",lastHit=null;
const show=msg=>$("event").textContent=msg;
function captureArea(get){try{const area=get();if(!area)throw Error("Storage area unavailable");return {area,error:null}}catch(error){return {area:null,error}}}
// Capture native area identities once; a later denied accessor must not
// reinterpret a known unrelated storage event as a local record mutation.
const localCapture=captureArea(()=>globalThis.localStorage),sessionCapture=captureArea(()=>globalThis.sessionStorage);
const localArea=localCapture.area,sessionArea=sessionCapture.area;
const storage={getItem(k){if(!localArea)throw localCapture.error;return localArea.getItem(k)},setItem(k,v){if(!localArea)throw localCapture.error;return localArea.setItem(k,v)}};
const lifecycleOpen=()=>!departed&&!startupInvalidated;
function requireBootLife(){if(!lifecycleOpen())throw Error("Startup interrupted by page departure or relevant storage change; reload required.")}
function relevantStorage(e){
 if(!e||e.isTrusted!==true||(e.key!==KEY&&e.key!==null))return false;
 let area;try{area=e.storageArea}catch{return true}
 if(sessionArea&&area===sessionArea)return false;
 if(localArea&&area===localArea)return true;
 // Known captured local identity makes a different non-null area foreign.
 // If the event area or the local identity is unknown, fail closed.
 if(localArea&&area!==null&&typeof area==="object")return false;
 return true;
}
function installLifecycle(){
 window.addEventListener("storage",e=>{
  if(departed||!relevantStorage(e))return;
  if(!bootComplete)startupInvalidated=true;
  if(session)session.external();
  withdrawUnknown();
  if(bootComplete&&lifecycleOpen())authority(session.error);
 });
 const leave=e=>{
  if(e.isTrusted!==true||(e.target!==window&&e.target!==document)||departed)return;
  departed=true;holdCanvas(true);session?.lose();release();consent.abort();rig?.withdraw();presentUnknown();disable();
  $("authority").textContent="Page departed; local authority released. Reload required.";
 };
 window.addEventListener("pagehide",leave);
 document.addEventListener("pagehide",leave);
}

const inputIds=["kind","cursor","a-shelf","a-enter","a-leave","b-shelf","b-enter","b-leave"],selectors=inputIds.map(id=>"#"+id).join(",")+",#apply-schedule,#discard,#set-cursor,#outer,#glass,#export-diagnostic,#export,#import-btn,#new-btn,#repair-btn";
function holdCanvas(held){const c=$("instrument");c.dataset.unrecoveredGraphics=held?"held":"clear";c.inert=held;if(held)c.setAttribute("aria-hidden","true");else c.removeAttribute("aria-hidden");$("graphics-held").hidden=!held}
function disable(){for(const e of document.querySelectorAll(selectors))e.disabled=true}
function fillDL(el,rows){el.replaceChildren(...rows.flatMap(([a,b])=>{const d=document.createElement("dt"),q=document.createElement("dd");d.textContent=a;q.textContent=String(b);return[d,q]}))}
function presentUnknown(){
 const kind=session?.corrupt?"damaged":"unavailable";if(!unknownShown||kind!==unknownKind)show(kind==="damaged"?"Current saved record damaged; exact forensic export available before explicit repair.":"Current saved state unavailable. No recovered archive, sample occupancy or dry door state.");
 unknownShown=true;unknownKind=kind;lastHit=null;holdCanvas(true);disable();$("reference-only").hidden=false;
 $("fixture").textContent=$("position").textContent=$("mark").textContent="Unknown saved state";$("source-hit").textContent="No recovered source selection";
 for(const id of inputIds)if($(id).tagName==="INPUT")$(id).value="";
 $("kind").selectedIndex=-1;$("draft-note").textContent="No recovered schedule.";fillDL($("geometry-report"),[]);$("geometry-status").textContent="No recovered archival reading.";archiveChart($("geometry-chart"),null);
 $("journal").replaceChildren();$("journal-count").textContent="Unreadable record";$("record-status").textContent=kind==="damaged"?"Original damaged text retained; export before explicit repair.":"No durable state recovered; reload required.";
 $("export").disabled=!lifecycleOpen()||!session?.canExport;$("export").textContent=kind==="damaged"?"Export exact damaged UTF-16LE":"Export unavailable";$("repair-btn").hidden=kind!=="damaged";$("repair-btn").disabled=!lifecycleOpen()||!session?.canRepair;viewButtons(null)
}
function release(){lease?.release()}
function withdrawUnknown(){holdCanvas(true);consent.abort();if(!session?.corrupt)release();rig?.withdraw();presentUnknown();$("authority").textContent=session?.error||"No durable state recovered"}
function exactRaw(){if(!lifecycleOpen()||!session)return false;if(!session.canExport)return false;if(!session.verifyCurrent()){withdrawUnknown();return false}return true}
function beforeDraw(shown){
 if(!lifecycleOpen())return false;
 if(!session)return true;
 if(session.canExport&&!exactRaw())return false;
 if(shown&&shown!==session.recoveredEnvelope?.state){if(session.recoveredEnvelope)session.external();withdrawUnknown();return false}
 return true;
}
function knownLive(){if(!exactRaw())return false;if(!session.recoveredEnvelope){if(!unknownShown)withdrawUnknown();return false}return true}
function observed(){if(!session)return false;if(!exactRaw())return false;if(!session.recoveredEnvelope&&!unknownShown)withdrawUnknown();return session.canExport}
function authority(msg){if(!lifecycleOpen())return;$("authority").textContent=session?.error||msg;refresh(false,false,null,true)}
function graphicsHold(msg){lastHit=null;$("source-hit").textContent="No current source selection; graphics held.";holdCanvas(true);session?.lose();release();consent.abort();$("authority").textContent=msg;refresh(false,false,null,true)}

function viewButtons(s){const active=lifecycleOpen()&&rig?.contextReady?rig.metrics().camera.pose:null;for(const b of document.querySelectorAll("[data-pose]")){b.disabled=!lifecycleOpen()||!rig?.contextReady||!s||!!rig?.busy||b.dataset.pose==="grip"&&s.outer||b.dataset.pose==="openGrip"&&!s.outer||b.dataset.pose==="openLatch"&&!s.glass;b.setAttribute("aria-pressed",String(active===b.dataset.pose))}}
function draft(){return IDS.map((sampleId,i)=>{const k=i?"b":"a";return {sampleId,shelf:Number($(k+"-shelf").value),enter_s:$(k+"-enter").valueAsNumber,leave_s:$(k+"-leave").valueAsNumber}})}
const dirty=s=>JSON.stringify(draft())!==JSON.stringify(s.samples);
function report(e){
 const s=e.state,d=machine.derive(e),k=s.kind==="tc"?"co2_pct":"temp_C",u=s.kind==="tc"?"vol % CO₂":"°C";
 $("fixture").textContent="VIOS-A / VIOS-B · review R"+s.revision;$("position").textContent=s.cursorS+" s · independent archive";$("mark").textContent=s.outer?(s.glass?"Dry inner + outer open":"Dry outer open"):"Dry doors closed";
 $("geometry-status").textContent=d.independentClock+" · "+readable(d.reading[k])+" "+u+" · reconstructed chamber signal (not specimen)";
 fillDL($("geometry-report"),[["Trace origin",d.traceAnalysis.provenance.sourceDocument+" · p. "+d.traceAnalysis.provenance.page],["Source file",d.traceAnalysis.provenance.sourceFile],["Other signal","Not recorded in this independent trace"],["Inferred switch interval at cursor",d.inferredGlassInterval?"Yes (not a logged switch)":"No"],...d.traceAnalysis.samples.flatMap((x,i)=>{const v=x.statistics[k];return [[x.sampleId+" · virtual occupancy",d.occupancy[i].present?"Shelf "+x.shelf:"Outside archived interval"],[x.sampleId+" · interval","["+x.enter_s+", "+x.leave_s+") s"],[x.sampleId+" · clipped chamber min / mean / max",readable(v.min)+" / "+readable(v.mean)+" / "+readable(v.max)+" "+u],[x.sampleId+" · inferred overlap",readable(x.glassOpen_s)+" s (not specimen exposure measurement)"]]}),["Actual biological condition","Not modeled"]]);
 archiveChart($("geometry-chart"),d);
 $("journal").replaceChildren(...e.journal.map(j=>{const li=document.createElement("li");li.textContent=String(j.seq).padStart(3,"0")+" / "+j.type+(j.p!==null?" · "+JSON.stringify(j.p):"");return li}));$("journal").scrollTop=$("journal").scrollHeight;
 $("journal-count").textContent=e.journal.length+" / "+JOURNAL_MAX+" accepted · "+recoveryCost(s)+" terminal dry recovery events reserved";return d;
}
function controls(e,keep=false){
 const s=e.state,w=lifecycleOpen()&&session.writable&&rig?.contextReady===true&&!rig?.busy&&!pending;
 $("kind").value=s.kind;$("kind").disabled=!w||!terminal(s);
 if(!keep){$("cursor").value=String(s.cursorS);for(const [i,x] of s.samples.entries()){const k=i?"b":"a";$(k+"-shelf").value=String(x.shelf);$(k+"-enter").value=String(x.enter_s);$(k+"-leave").value=String(x.leave_s)}}
 const dd=dirty(s);for(const id of inputIds.slice(2))$(id).disabled=!w||!terminal(s);
 $("apply-schedule").disabled=!w||!dd||!machine.canAct(e,"schedule",draft());$("discard").disabled=!w||!dd;
 $("draft-note").textContent=dd?"Uncommitted archival schedule; current view retains the exact applied intervals.":"Applied exclusive half-open archival occupancy windows.";
 $("cursor").disabled=!w;$("set-cursor").disabled=!w||!machine.canAct(e,"cursor",$("cursor").valueAsNumber);
 $("outer").disabled=!w||!machine.canAct(e,"outer");$("glass").disabled=!w||!machine.canAct(e,"glass");$("outer").textContent=s.outer?"Close dry outer":"Open dry outer";$("glass").textContent=s.glass?"Close dry inner":"Open dry inner";
 $("record-status").textContent=session.writable?(terminal(s)?"Terminal dry doors; explicit record replacement eligible.":"Dry doors open; close them before replacement."):"Inspection only; no active writer.";
 $("export").disabled=!session.canExport;$("export").textContent="Export input-only session";$("export-diagnostic").disabled=!session.canExport;
 $("repair-btn").hidden=true;$("repair-btn").disabled=true;$("import-btn").disabled=$("new-btn").disabled=!w||!session.canImport;viewButtons(s)
}
function refresh(update=true,animate=false,op=null,keep=false){
 if(!lifecycleOpen()||!session)return false;if(session.canExport&&!exactRaw())return false;const e=session.recoveredEnvelope;
 if(!e){presentUnknown();rig?.withdraw();if(rig?.contextReady===true){const ok=rig.setState(null,false);if(canRevealHeldCanvas(ok,rig.contextReady))holdCanvas(false)}return false}
 unknownShown=false;unknownKind="";$("reference-only").hidden=true;report(e);
 const held=$("instrument").dataset.unrecoveredGraphics==="held",blocked=held&&rig?.contextReady!==true;
 const ok=blocked?false:update||held?rig?.setState(e.state,update&&animate&&!held,op):true;
 if(!session.recoveredEnvelope)return false;if(held&&canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);
 if(ok===false&&rig?.contextReady!==true&&$("instrument").dataset.unrecoveredGraphics!=="held"){lastHit=null;$("source-hit").textContent="No current source selection; graphics held.";holdCanvas(true);session.lose();release();consent.abort();$("authority").textContent="Canonical graphics unavailable; writer released."}
 controls(e,keep);return ok!==false;
}
function motionFault(info){
 if(!session)return;
 if(!info.recovered){lastHit=null;$("source-hit").textContent="No current source selection; graphics held.";holdCanvas(true);session.lose();release();consent.abort();$("authority").textContent="Canonical graphics unavailable; writer released."}
 refresh(false,false,null,true);if(session.recoveredEnvelope)show(info.recovered?"Authored motion interrupted; saved dry documentary pose shown, motion not verified.":"Saved original-input journal retained; graphics unavailable.");
}
function action(type,p=null){
 if(!knownLive()||pending||rig?.busy)return false;
 if(rig?.contextReady!==true){graphicsHold("Graphics unavailable; writer released.");return false}
 if(!session.writable){authority("Inspection only; no active writer.");return false}
 try{const e=session.act(type,p);refresh(true,true,type,false);if(session.recoveredEnvelope&&rig.contextReady)show(type==="trace"?"Independent archive selected; no merged signals.":type==="cursor"?"Archived cursor updated; virtual occupancy indicator only.":type==="schedule"?"Archived occupancy intervals applied.":"Authored dry documentary door pose saved.");return true}
 catch(err){if(session.storageFault)withdrawUnknown();else{refresh(false,false,null,true);show(err.message)}return false}
}

function sourceInput(h){if(!knownLive()||rig?.busy||!rig.contextReady)return;lastHit=h;$("source-hit").textContent=h.sourceNode+" · "+(h.action==="outer"?"Original outer grip (dry display)":h.action==="glass"?"Original glass latch (dry display)":"Passive documentary surface");if(h.action)action(h.action)}
function theme(v){if(!lifecycleOpen())return;document.documentElement.dataset.theme=v;$("theme").textContent=v==="dark"?"Light theme":"Dark theme";rig?.theme(v)}
function view(n){if(!lifecycleOpen()||!rig?.contextReady||rig.busy||!knownLive())return;if(rig.pose(n)){$("view-status").textContent=n.startsWith("archived")?"Separate original dormant Palace source, rigid origin alignment only; same fixed metric camera.":["chamber","grip","openGrip","openLatch"].includes(n)?"Fixed documentary inspection crop; not an instrument clearance measurement.":"Original direct metric cabinet, dry source door illustration and separate virtual occupancy indicators.";viewButtons(session.recoveredEnvelope.state)}}
async function decompress(bytes){return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()}
async function boot(){
 requireBootLife();const d="/equipment/07-02/",files={model:[d+"geometry/heracell-vios-160i.glb",SOURCE.model],solver:[d+"solver.mjs",SOURCE.solver],tc:[d+"records/tc180-co2.csv",SOURCE.tc],temperature:[d+"records/center-temperature.csv",SOURCE.temperature],archive:[d+"example-result.json",SOURCE.archive],sampleArchive:[d+"example-samples.json",SOURCE.sampleArchive],verification:[d+"verification.json",SOURCE.verification],notes:[d+"geometry/model-notes.md",SOURCE.notes],traceEvidence:[d+"records/evidence.md",SOURCE.traceEvidence],history:["/simulations/crystal-palace/working-models/07-02.glb.gz",SOURCE.history]};
 const assets=Object.fromEntries(await Promise.all(Object.entries(files).map(async([n,[u,h]])=>[n,await verified(u,h)])));requireBootLife();
 const M=await verifiedModule(assets.solver,SOURCE.solver);requireBootLife();const historic=await decompress(assets.history);requireBootLife();if(await digest(historic)!==SOURCE.historyDecoded)throw Error("Historical source digest differs");requireBootLife();
 archiveAsset=new Uint8Array(assets.archive);$("archive-original").disabled=false;
 machine=makeStation(M,{archive:JSON.parse(decoder.decode(assets.archive)),sampleArchive:JSON.parse(decoder.decode(assets.sampleArchive)),verification:JSON.parse(decoder.decode(assets.verification)),tc:decoder.decode(assets.tc),temperature:decoder.decode(assets.temperature)});requireBootLife();session=storeSession(machine,storage);requireBootLife();
 await document.fonts.ready;requireBootLife();const c=$("instrument"),gate=installContextGate(c,()=>rig?c.getContext("webgl2"):null);
 rig=createRig(c,assets.model,historic,sourceInput,motionFault,beforeDraw,()=>refresh(false,false,null,true));requireBootLife();theme(document.documentElement.dataset.theme);
 if(!rig.contextReady)throw Error("WebGL unavailable before authority");
 lease=createLeaseSlot(session,()=>lifecycleOpen()&&!session.storageFault&&rig.contextReady,authority);
 const contexts=createContextLifecycle({isLost:()=>c.getContext("webgl2").isContextLost(),onLost:()=>{if(!lifecycleOpen())return;lastHit=null;$("source-hit").textContent="No current source selection; graphics held.";holdCanvas(true);session.lose();rig.lose();release();consent.abort();authority("Actual WebGL context lost; writer released.")},onRestored:async()=>{if(!lifecycleOpen())return;try{const exact=session.restore();if(!exact)refresh(false);rig.restore();if(!rig.contextReady)throw Error("Canonical graphics unavailable");if(!exact||session.storageFault){authority(session.error);return}await lease.acquire();if(!lifecycleOpen())return;authority(session.error||"Context restored; "+(session.writable?"writer ready":"inspection only"))}catch(err){session.lose();release();holdCanvas(true);if(lifecycleOpen())authority("Context recovery refused: "+err.message)}}});
 c.addEventListener("webglcontextlost",e=>{if(gate.accepted(e))contexts.lost(e)});c.addEventListener("webglcontextrestored",e=>{if(gate.accepted(e))contexts.restored(e)});
 await lease.acquire();requireBootLife();refresh(true,false);requireBootLife();
 window.viosInspection=Object.freeze({snapshot:()=>knownLive()?session.recoveredEnvelope:null,archive:()=>knownLive()?machine.derive(session.recoveredEnvelope):null,metrics:()=>knownLive()?rig.metrics():null,project:(n,l)=>knownLive()&&rig.contextReady?rig.project(n,l):null,receipt:()=>knownLive()?rig.receipt:null,frames:()=>knownLive()?rig.frames:[],busy:()=>knownLive()&&rig.busy,writable:()=>observed()&&session.writable&&rig.contextReady,canExport:()=>observed()&&session.canExport,canRepair:()=>observed()&&session.canRepair,hit:()=>knownLive()&&rig.contextReady?lastHit:null});
 bootComplete=true;if(session.recoveredEnvelope)show("Verified original metric source, independent archived traces and virtual occupancy review ready.");
}
function download(data,name,type="application/json"){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)}
installLifecycle();theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");disable();$("archive-original").disabled=true;
$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="dark"?"light":"dark")});
for(const b of document.querySelectorAll("[data-pose]")){b.disabled=true;b.addEventListener("click",e=>{if(e.isTrusted)view(b.dataset.pose)})}

$("kind").addEventListener("change",e=>{if(e.isTrusted)action("trace",e.target.value)});
for(const id of inputIds.filter(x=>x!=="kind")){$(id).addEventListener("input",e=>{if(e.isTrusted&&knownLive())controls(session.recoveredEnvelope,true)});$(id).addEventListener("change",e=>{if(e.isTrusted&&knownLive())controls(session.recoveredEnvelope,true)})}
$("apply-schedule").addEventListener("click",e=>{if(e.isTrusted&&knownLive())action("schedule",draft())});$("discard").addEventListener("click",e=>{if(e.isTrusted&&knownLive())controls(session.recoveredEnvelope,false)});
$("set-cursor").addEventListener("click",e=>{if(e.isTrusted&&knownLive())action("cursor",$("cursor").valueAsNumber)});
for(const k of ["outer","glass"])$(k).addEventListener("click",e=>{if(e.isTrusted)action(k)});
$("archive-original").addEventListener("click",e=>{if(e.isTrusted&&lifecycleOpen()&&archiveAsset)download(archiveAsset,"original-vios-archival-reference.json")});
$("export").addEventListener("click",e=>{if(!e.isTrusted||!observed())return;try{const raw=session.export();download(session.corrupt?forensicBytes(raw):raw,session.corrupt?"vios-damaged.utf16le.bin":"vios-input-session.json",session.corrupt?"application/octet-stream":"application/json")}catch(err){withdrawUnknown()}});
$("export-diagnostic").addEventListener("click",e=>{if(!e.isTrusted||!knownLive())return;try{const raw=session.export(),data=machine.derive(session.recoveredEnvelope);if(session.export()!==raw)throw Error("Exact source changed");download(JSON.stringify(data),"vios-archived-review-diagnostic.json")}catch(err){withdrawUnknown()}});
let fileMode=false;
for(const id of ["import-btn","repair-btn"])$(id).addEventListener("click",e=>{if(!e.isTrusted||pending||!observed()||!rig?.contextReady||rig.busy)return;fileMode=id==="repair-btn";if(fileMode?session.canRepair:session.canImport){$("session-file").value="";$("session-file").click()}});
$("session-file").addEventListener("change",e=>{if(!e.isTrusted)return;const f=e.target.files?.[0];if(f)replaceRecord({repair:fileMode,file:f,focus:fileMode?$("repair-btn"):$("import-btn")})});
$("new-btn").addEventListener("click",e=>{if(e.isTrusted&&knownLive())replaceRecord({newWitness:true,focus:$("new-btn")})});
async function replaceRecord({repair=false,newWitness=false,file=null,focus}){
 if(pending||!observed()||!rig?.contextReady||rig.busy)return;
 let token;try{token=session.beginImport(repair)}catch(err){authority(err.message);return}
 pending=true;if(session.recoveredEnvelope)controls(session.recoveredEnvelope,true);else $("repair-btn").disabled=true;
 try{
  if(file&&file.size>RAW_MAX)throw Error("Bounded canonical file too large");
  const text=newWitness?JSON.stringify(machine.make()):decoder.decode(await file.arrayBuffer());
  const contextReady=()=>lifecycleOpen()&&rig.contextReady&&!rig.busy,prepared=session.prepareImport(token,text,{contextReady});
  if(!await consent.ask(repair,newWitness)){if(lifecycleOpen())show("Replacement canceled; existing record retained.");return}
  session.commitImport(prepared,{confirmed:true,contextReady});refresh(true,false);if(session.recoveredEnvelope)show(repair?"Damaged record repaired after explicit validation.":newWitness?"New original archived review started.":"Exact original-input session restored after consent.");
 }catch(err){if(lifecycleOpen()){if(session.storageFault)withdrawUnknown();else show("Input refused: "+err.message)}}
 finally{pending=false;if(lifecycleOpen()){refresh(false,false,null,true);if(!focus?.disabled&&!focus?.hidden)focus?.focus()}}
}
boot().catch(err=>{disable();holdCanvas(true);release();consent.abort();if(session)session.lose();rig?.withdraw();if(!lifecycleOpen()){presentUnknown();disable();$("archive-original").disabled=true;$("authority").textContent="Startup interrupted by page departure or relevant storage change; reload required.";return}$("authority").textContent="Source or graphics verification refused: "+err.message;show("No current station operation.");});
