import {SOURCE,JOURNAL_MAX,RAW_MAX,makeStation} from "./state.mjs";
import {verified,verifiedModule,digest,storeSession,createLeaseSlot,createContextLifecycle,installContextGate,KEY,forensicBytes,canRevealHeldCanvas} from "./session.mjs";
import {createRig,POSES,historicalTextureBytes,createHistoricalTexture} from "./rig.mjs";
import {renderCounterDiagram} from "./diagram.mjs";
import {createReplacementConsent} from "./consent.mjs";
const $=id=>document.getElementById(id),decoder=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true});
const consent=createReplacementConsent({dialog:$("replacement-consent"),title:$("replacement-consent-title"),message:$("replacement-consent-message"),cancel:$("replacement-cancel"),accept:$("replacement-confirm")});
let session,machine,rig,lease,archiveAsset,departed=false,startupInvalidated=false,bootComplete=false,pending=false,unknownShown=false,unknownKind="",lastHit=null,bootRawCaptured=false,bootRaw=null,startupFailure="";
const show=msg=>$("event").textContent=msg;
function captureArea(get){try{const area=get();if(!area)throw Error("Storage area unavailable");return {area,error:null}}catch(error){return {area:null,error}}}
// Capture native area identities once; a later denied accessor must not
// reinterpret a known unrelated storage event as a local record mutation.
const localCapture=captureArea(()=>globalThis.localStorage),sessionCapture=captureArea(()=>globalThis.sessionStorage);
const localArea=localCapture.area,sessionArea=sessionCapture.area;
const lifecycleOpen=()=>!departed&&!startupInvalidated;
function retireStartup(message){startupInvalidated=true;startupFailure ||= message;return Error(startupFailure)}
const storage={getItem(k){
 try{if(!localArea)throw localCapture.error;const value=localArea.getItem(k);
  if(k===KEY&&bootRawCaptured&&!bootComplete&&value!==bootRaw)throw retireStartup("Exact saved synthetic counter input changed before startup; reload required.");
  return value;
 }catch(error){if(!bootComplete)throw retireStartup("Storage read refused before startup: "+error.message);throw error}
},setItem(k,v){if(!bootComplete)throw Error("Startup has no write authority");if(!localArea)throw localCapture.error;return localArea.setItem(k,v)}};
function requireBootLife(){
 if(!lifecycleOpen())throw Error(startupFailure||"Startup interrupted by page departure or relevant storage change; reload required.");
 if(bootRawCaptured&&!bootComplete)storage.getItem(KEY);
 if(!lifecycleOpen())throw Error(startupFailure||"Startup retired; reload required.");
}
function beginBootRaw(){requireBootLife();if(bootRawCaptured)throw Error("Startup raw already captured");bootRaw=storage.getItem(KEY);bootRawCaptured=true;requireBootLife()}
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
  if(departed||e.currentTarget!==window||e.target!==window||!relevantStorage(e))return;
  if(!bootComplete)retireStartup("Startup interrupted by relevant native storage change; reload required.");
  if(session)session.external();
  withdrawUnknown();
  if(bootComplete&&lifecycleOpen())authority(session.error);
 });
 const leave=e=>{
  if(e.isTrusted!==true||e.currentTarget!==window||(e.target!==window&&e.target!==document)||departed)return;
  departed=true;startupFailure="Page departed; local authority released. Reload required.";holdCanvas(true);session?.lose();release();consent.abort();rig?.withdraw();presentUnknown();disable();
  $("authority").textContent="Page departed; local authority released. Reload required.";
 };
 window.addEventListener("pagehide",leave,true);
}

const selectors="#cutaway-btn,#gap-btn,#run-btn,#export-diagnostic,#export-csv,#export,#import-btn,#new-btn,#repair-btn";
function holdCanvas(held){const c=$("instrument");c.dataset.unrecoveredGraphics=held?"held":"clear";c.inert=held;if(held)c.setAttribute("aria-hidden","true");else c.removeAttribute("aria-hidden");$("graphics-held").hidden=!held}
function disable(){for(const e of document.querySelectorAll(selectors))e.disabled=true;for(const b of document.querySelectorAll("[data-pose]"))b.disabled=true}
function fillDL(el,rows){el.replaceChildren(...rows.flatMap(([a,b])=>{const d=document.createElement("dt"),q=document.createElement("dd");d.textContent=a;q.textContent=String(b);return[d,q]}))}
function clearScope(){const c=$("counter-diagram");c.replaceChildren();c.setAttribute("hidden","");$("diagram-empty").textContent="No current synthetic replay.";$("diagram-empty").hidden=false;$("sample-rows").replaceChildren()}
function paintScope(s,d){const c=$("counter-diagram");if(!s||!d?.record){clearScope();return}const w=Math.max(1,Math.floor($("diagram-frame").getBoundingClientRect().width-2));if(renderCounterDiagram(c,d.record,w)){c.removeAttribute("hidden");$("diagram-empty").hidden=true}else{c.setAttribute("hidden","");$("diagram-empty").textContent="Chart needs 220 CSS pixels; exact current sample rows remain below.";$("diagram-empty").hidden=false}
 const rows=d.record.samples.map(v=>{const tr=document.createElement("tr");tr.dataset.counter=v.counter;tr.classList.toggle("missing",v.valuesMv===null);for(const x of [v.counter,v.timeS.toFixed(3),...(v.valuesMv??["—","—"])]){const td=document.createElement("td");td.textContent=String(x);tr.append(td)}return tr});$("sample-rows").replaceChildren(...rows)
}
function presentUnknown(){const kind=session?.corrupt?"damaged":"unavailable";if(!unknownShown||kind!==unknownKind)show(kind==="damaged"?"Current synthetic input damaged; exact forensic export available before explicit repair.":"Current saved state unavailable. No recovered source selection, fixture or replay.");unknownShown=true;unknownKind=kind;lastHit=null;holdCanvas(true);disable();$("reference-only").hidden=false;
 $("fixture").textContent=$("position").textContent=$("mark").textContent="Unknown saved state";$("source-hit").textContent="No recovered source selection";fillDL($("capture-report"),[]);$("capture-status").textContent="No recovered counter replay.";clearScope();$("journal").replaceChildren();$("journal-count").textContent="Unreadable record";$("record-status").textContent=kind==="damaged"?"Original damaged text retained; export before explicit repair.":"No durable state recovered; reload required.";$("export").disabled=!bootComplete||!lifecycleOpen()||!session?.canExport;$("export").textContent=kind==="damaged"?"Export exact damaged UTF-16LE":"Export unavailable";$("repair-btn").hidden=kind!=="damaged";$("repair-btn").disabled=!bootComplete||!lifecycleOpen()||!session?.canRepair}
function release(){lease?.release()}
function withdrawUnknown(){holdCanvas(true);consent.abort();if(!session?.corrupt)release();rig?.withdraw();presentUnknown();$("authority").textContent=session?.error||"No durable state recovered"}
function exactRaw(){if(!lifecycleOpen()||!session)return false;if(!session.canExport)return false;if(!session.verifyCurrent()){withdrawUnknown();return false}return true}
function beforeDraw(shown){if(!lifecycleOpen())return false;if(!bootComplete){try{requireBootLife()}catch{withdrawUnknown();return false}}if(!session)return true;if(session.canExport&&!exactRaw())return false;if(shown&&shown!==session.recoveredEnvelope?.state){if(session.recoveredEnvelope)session.external();withdrawUnknown();return false}return true}
function knownLive(){if(!exactRaw())return false;if(!session.recoveredEnvelope){if(!unknownShown)withdrawUnknown();return false}return true}
function observed(){if(!session||!exactRaw())return false;if(!session.recoveredEnvelope&&!unknownShown)withdrawUnknown();return session.canExport}
function authority(msg){if(!lifecycleOpen())return;$("authority").textContent=session?.error||msg;refresh(false)}
function graphicsHold(msg){lastHit=null;$("source-hit").textContent="No current selection; graphics held.";holdCanvas(true);session?.lose();release();consent.abort();$("authority").textContent=msg;refresh(false)}
function viewButtons(s){const active=bootComplete&&lifecycleOpen()&&rig?.contextReady?rig.metrics().camera.pose:null;for(const b of document.querySelectorAll("[data-pose]")){b.disabled=!bootComplete||!lifecycleOpen()||!rig?.contextReady||!s||b.dataset.pose==="board"&&!s?.settings.cutaway;b.setAttribute("aria-pressed",String(active===b.dataset.pose))}}
function report(e){const s=e.state,d=machine.derive(e),r=d.record,c=s.settings;$("fixture").textContent="OEPS-9029 · synthetic review R"+s.revision;$("position").textContent=c.cutaway?"Documentary cutaway shown":"Original cover visible";$("mark").textContent=c.missing?"Fixed example · missing block 1":"Fixed example · all four blocks";$("capture-status").textContent=r?"Current synthetic replay · input R"+s.replayRevision:d.error?"Original replay refused: "+d.error:"No current replay; run the selected fixed example.";
 fillDL($("capture-report"),r?[["Received block order",r.receivedBlocks.join(" → ")],["Original channel order",r.channelIds.join(" / ")],["Missing sample counters",r.gapSampleCount?r.gaps.map(g=>g.counterStart+"–"+g.counterEnd).join(", "):"None"],["Missing count",r.gapSampleCount],["Marker original counter",r.markers[0].counter],["Marker relative time (s)",r.markers[0].timeS.toFixed(3)],["Marker A / B (mV · fictional)",r.samples[10].valuesMv.join(" / ")],["Real acquisition or calibration","None"]]:[["Current replay","Absent"],["Actual hardware/data","None"]]);
 paintScope(s,d);$("journal").replaceChildren(...e.journal.map(j=>{const li=document.createElement("li");li.textContent=String(j.seq).padStart(3,"0")+" / "+j.type;return li}));$("journal-count").textContent=e.journal.length+" / "+JOURNAL_MAX+" accepted · input journal"+(c.cutaway?" · one slot reserved to show cover":"");return d
}
function controls(e){const s=e.state,c=s.settings,w=bootComplete&&lifecycleOpen()&&session.writable&&rig?.contextReady===true&&!pending;
 $("cutaway-btn").disabled=!w||!machine.canAct(e,"cutaway");$("cutaway-btn").textContent=c.cutaway?"Show original cover":"Hide cover for documentary cutaway";
 $("gap-btn").disabled=!w||!machine.canAct(e,"toggleGap");$("gap-btn").textContent=c.missing?"Restore omitted example block":"Omit example block 1";$("run-btn").disabled=!w||!machine.canAct(e,"run");$("record-status").textContent=session.writable?(c.cutaway?"Show original cover before replacing the review record.":"Closed documentary checkpoint; explicit replacement eligible."):"Inspection only; no active writer.";
 $("export").disabled=!bootComplete||!session.canExport;$("export").textContent="Export input-only session";$("export-diagnostic").disabled=$("export-csv").disabled=!bootComplete||!session.canExport||!machine.derive(e).record;$("repair-btn").hidden=true;$("repair-btn").disabled=true;$("import-btn").disabled=$("new-btn").disabled=!w||!session.canImport;viewButtons(s)
}
function refresh(update=true){
 if(!lifecycleOpen()||!session)return false;if(session.canExport&&!exactRaw())return false;const e=session.recoveredEnvelope;
 if(!e){presentUnknown();rig?.withdraw();if(rig?.contextReady===true){const ok=rig.setState(null);if(canRevealHeldCanvas(ok,rig.contextReady))holdCanvas(false)}return false}
 unknownShown=false;unknownKind="";$("reference-only").hidden=true;report(e);
 const held=$("instrument").dataset.unrecoveredGraphics==="held",blocked=held&&rig?.contextReady!==true,ok=blocked?false:update||held?rig?.setState(e.state):true;
 if(!session.recoveredEnvelope)return false;if(held&&canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);
 if(ok===false&&rig?.contextReady!==true&&$("instrument").dataset.unrecoveredGraphics!=="held"){lastHit=null;$("source-hit").textContent="No current selection; graphics held.";holdCanvas(true);session.lose();release();consent.abort();$("authority").textContent="Canonical graphics unavailable; writer released."}
 controls(session.recoveredEnvelope);return ok!==false;
}
function visualFault(info){if(!session)return;lastHit=null;holdCanvas(true);session.lose();release();consent.abort();$("authority").textContent="Canonical graphics unavailable; writer released.";refresh(false);show("Saved input retained; graphics unavailable.")}
function action(type,p=null){if(!bootComplete||!knownLive()||pending)return false;if(rig?.contextReady!==true){graphicsHold("Graphics unavailable; writer released.");return false}if(!session.writable){authority("Inspection only; no active writer.");return false}
 try{session.act(type,p);refresh(true);if(session.recoveredEnvelope&&rig.contextReady)show("Current synthetic input checkpoint saved. No actual equipment operation.");return true}catch(err){if(session.storageFault)withdrawUnknown();else{refresh(false);show(err.message)}return false}}
function sourceInput(h){if(!bootComplete||!knownLive()||!rig.contextReady)return;lastHit=structuredClone(h);$("source-hit").textContent=h.sourceNode+" · "+(h.action?"Authored local "+h.action.type:"Passive documentary source");if(h.action)action(h.action.type,h.action.p)}
function theme(v){if(!lifecycleOpen())return;document.documentElement.dataset.theme=v;$("theme").textContent=v==="dark"?"Light theme":"Dark theme";rig?.theme(v);if(session&&knownLive())paintScope(session.recoveredEnvelope.state,machine.derive(session.recoveredEnvelope))}
function view(n){if(!bootComplete||!lifecycleOpen()||!rig?.contextReady||!knownLive())return;if(rig.pose(n)){lastHit=null;$("source-hit").textContent="No current selection in this view.";$("view-status").textContent=n.startsWith("history")?"Separate dormant original Palace source; rigid base datum alignment only. All parts passive.":n.startsWith("donor")?"Original direct source at the same declared comparison camera. All parts passive.":"Original source geometry; documentary cover and detached teaching tag only. Every connector, indicator and board detail passive.";viewButtons(session.recoveredEnvelope.state)}}
async function decompress(bytes){return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()}
async function boot(){
 beginBootRaw();const d="/equipment/10-10/",files={model:[d+"open-ephys-gen3-display.glb",SOURCE.model],solver:[d+"replay.mjs",SOURCE.solver],input:[d+"example-input.json",SOURCE.input],archive:[d+"example-replay.json",SOURCE.archive],csv:[d+"example-replay.csv",SOURCE.csv],descriptor:[d+"vr-station.json",SOURCE.descriptor],history:["/simulations/crystal-palace/working-models/10-10.glb.gz",SOURCE.history]};
 const assets=Object.fromEntries(await Promise.all(Object.entries(files).map(async([n,[u,h]])=>[n,await verified(u,h,requireBootLife)])));requireBootLife();
 const M=await verifiedModule(assets.solver,SOURCE.solver,{admit:requireBootLife});requireBootLife();const historic=await decompress(assets.history);requireBootLife();if(await digest(historic)!==SOURCE.historyDecoded)throw Error("Historical source digest differs");requireBootLife();
 const texBytes=historicalTextureBytes(historic);if(await digest(texBytes)!==SOURCE.historyTexture)throw Error("Original embedded texture digest differs");requireBootLife();const texture=await createHistoricalTexture(texBytes,{admit:requireBootLife});requireBootLife();
 machine=makeStation(M,JSON.parse(decoder.decode(assets.input)),JSON.parse(decoder.decode(assets.archive)),decoder.decode(assets.csv),JSON.parse(decoder.decode(assets.descriptor)));archiveAsset=new Uint8Array(assets.archive);requireBootLife();session=storeSession(machine,storage);requireBootLife();
 await document.fonts.ready;requireBootLife();const c=$("instrument"),gate=installContextGate(c,()=>rig?c.getContext("webgl2"):null);
 rig=createRig(c,assets.model,historic,texture,sourceInput,visualFault,beforeDraw);requireBootLife();theme(document.documentElement.dataset.theme);if(!rig.contextReady)throw Error("WebGL unavailable before authority");
 lease=createLeaseSlot(session,()=>{if(!lifecycleOpen()||session.storageFault||!rig.contextReady)return false;try{requireBootLife();return exactRaw()}catch{withdrawUnknown();return false}},authority);
 const contexts=createContextLifecycle({isLost:()=>c.getContext("webgl2").isContextLost(),onLost:()=>{if(!lifecycleOpen())return;lastHit=null;$("source-hit").textContent="No current selection; graphics held.";holdCanvas(true);session.lose();rig.lose();release();consent.abort();authority("Actual WebGL context lost; writer released.")},onRestored:async()=>{if(!lifecycleOpen())return;try{const exact=session.restore();if(!exact)refresh(false);rig.restore();if(!rig.contextReady)throw Error("Canonical graphics unavailable");if(!exact||session.storageFault){authority(session.error);return}await lease.acquire();if(!lifecycleOpen())return;authority(session.error||"Context restored; "+(session.writable?"writer ready":"inspection only"))}catch(err){session.lose();release();holdCanvas(true);if(lifecycleOpen())authority("Context recovery refused: "+err.message)}}});
 c.addEventListener("webglcontextlost",e=>{if(gate.accepted(e))contexts.lost(e)});c.addEventListener("webglcontextrestored",e=>{if(gate.accepted(e))contexts.restored(e)});
 await lease.acquire();requireBootLife();refresh(true);requireBootLife();
 window.openEphysInspection=Object.freeze({snapshot:()=>knownLive()?session.recoveredEnvelope:null,diagnostic:()=>knownLive()?machine.derive(session.recoveredEnvelope):null,metrics:()=>knownLive()?rig.metrics():null,project:(n,l)=>knownLive()&&rig.contextReady?rig.project(n,l):null,writable:()=>observed()&&session.writable&&rig.contextReady,canExport:()=>observed()&&session.canExport,canRepair:()=>observed()&&session.canRepair,hit:()=>knownLive()&&rig.contextReady&&lastHit?structuredClone(lastHit):null});
 bootComplete=true;$("archive-original").disabled=!archiveAsset;refresh(false);if(session.recoveredEnvelope)show("Verified original documentary source and fixed synthetic counter replay ready. No actual acquisition.");
}
function download(data,name,type="application/json"){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)}
installLifecycle();theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");disable();$("archive-original").disabled=true;clearScope();
$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="dark"?"light":"dark")});
for(const b of document.querySelectorAll("[data-pose]"))b.addEventListener("click",e=>{if(e.isTrusted)view(b.dataset.pose)});
for(const [id,type] of [["cutaway-btn","cutaway"],["gap-btn","toggleGap"],["run-btn","run"]])$(id).addEventListener("click",e=>{if(e.isTrusted)action(type)});
new ResizeObserver(()=>{if(session&&knownLive())paintScope(session.recoveredEnvelope.state,machine.derive(session.recoveredEnvelope))}).observe($("diagram-frame"));
$("archive-original").addEventListener("click",e=>{if(e.isTrusted&&bootComplete&&lifecycleOpen()&&archiveAsset)download(archiveAsset,"original-10-10-counter-replay.json","application/json")});
$("export").addEventListener("click",e=>{if(!e.isTrusted||!bootComplete||!observed())return;try{const raw=session.export();download(session.corrupt?forensicBytes(raw):raw,session.corrupt?"open-ephys-damaged.utf16le.bin":"open-ephys-input-session.json",session.corrupt?"application/octet-stream":"application/json")}catch(err){withdrawUnknown()}});
for(const [id,isCSV] of [["export-diagnostic",false],["export-csv",true]])$(id).addEventListener("click",e=>{if(!e.isTrusted||!bootComplete||!knownLive())return;try{const raw=session.export(),d=machine.derive(session.recoveredEnvelope);if(!d.record)return;const value=isCSV?d.csv:JSON.stringify({...d,producer:{userAgent:navigator.userAgent,platform:navigator.platform},canonicalInput:raw});if(session.export()!==raw)throw Error("Exact source changed");download(value,isCSV?"synthetic-counter-replay.csv":"synthetic-counter-runtime.json",isCSV?"text/csv":"application/json")}catch(err){withdrawUnknown()}});
let fileMode=false,fileArmed=false,fileInput=null;
for(const id of ["import-btn","repair-btn"])$(id).addEventListener("click",e=>{if(!e.isTrusted||!bootComplete||pending||!observed()||!rig?.contextReady)return;fileMode=id==="repair-btn";if(fileMode?session.canRepair:session.canImport){fileInput=null;fileArmed=true;$("session-file").value="";$("session-file").click()}});
$("session-file").addEventListener("input",e=>{if(e.isTrusted!==true||!fileArmed||e.target!==$("session-file")||e.currentTarget!==$("session-file"))return;fileInput=e.target.files?.length===1?e.target.files[0]:null});
$("session-file").addEventListener("change",e=>{if(e.isTrusted!==true||!fileArmed||e.target!==$("session-file")||e.currentTarget!==$("session-file"))return;const f=e.target.files?.length===1?e.target.files[0]:null,accepted=fileInput!==null&&f===fileInput;fileArmed=false;fileInput=null;if(accepted)replaceRecord({repair:fileMode,file:f,focus:fileMode?$("repair-btn"):$("import-btn")})});
$("session-file").addEventListener("cancel",e=>{if(e.isTrusted===true){fileArmed=false;fileInput=null}});
$("new-btn").addEventListener("click",e=>{if(e.isTrusted&&bootComplete&&knownLive())replaceRecord({newWitness:true,focus:$("new-btn")})});
async function replaceRecord({repair=false,newWitness=false,file=null,focus}){
 if(!bootComplete||pending||!observed()||!rig?.contextReady)return;let token;try{token=session.beginImport(repair)}catch(err){authority(err.message);return}
 pending=true;if(session.recoveredEnvelope)controls(session.recoveredEnvelope);else $("repair-btn").disabled=true;
 try{if(file&&file.size>RAW_MAX)throw Error("Bounded canonical file too large");const text=newWitness?JSON.stringify(machine.make()):decoder.decode(await file.arrayBuffer());const contextReady=()=>lifecycleOpen()&&rig.contextReady,prepared=session.prepareImport(token,text,{contextReady});if(!await consent.ask(repair,newWitness)){if(lifecycleOpen())show("Replacement canceled; existing record retained.");return}
 session.commitImport(prepared,{confirmed:true,contextReady});lastHit=null;$("source-hit").textContent="No current selection since replacement.";refresh(true);if(session.recoveredEnvelope)show(repair?"Damaged record repaired after explicit validation.":newWitness?"New original synthetic replay review started.":"Exact original-input synthetic session restored after consent; counter report derived anew.")
 }catch(err){if(lifecycleOpen()){if(session.storageFault)withdrawUnknown();else show("Input refused: "+err.message)}}finally{pending=false;if(lifecycleOpen()){refresh(false);if(!focus?.disabled&&!focus?.hidden)focus?.focus()}}
}
boot().catch(err=>{disable();holdCanvas(true);release();consent.abort();if(session)session.lose();rig?.withdraw();if(!lifecycleOpen()){presentUnknown();disable();$("archive-original").disabled=true;$("authority").textContent=startupFailure||"Startup interrupted by page departure or relevant storage change; reload required.";return}$("authority").textContent="Source or graphics verification refused: "+err.message;show("No current synthetic replay.")});
