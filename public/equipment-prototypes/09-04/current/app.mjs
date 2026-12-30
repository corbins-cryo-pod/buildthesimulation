import {SOURCE,KNOBS,JOURNAL_MAX,RAW_MAX,makeStation} from "./state.mjs";
import {verified,verifiedModule,digest,storeSession,createLeaseSlot,createContextLifecycle,installContextGate,KEY,forensicBytes,canRevealHeldCanvas} from "./session.mjs";
import {createRig,POSES,loadHistoricalTexture} from "./rig.mjs";
import {renderScopeCanvas} from "./plot.mjs";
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
  if(k===KEY&&bootRawCaptured&&!bootComplete&&value!==bootRaw)throw retireStartup("Exact saved scope input changed before startup; reload required.");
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

const selectors="[data-setting],[data-dial],#cursor-a,#cursor-b,#connect-btn,#run-btn,#single-btn,#export-diagnostic,#export,#import-btn,#new-btn,#repair-btn";
function holdCanvas(held){const c=$("instrument");c.dataset.unrecoveredGraphics=held?"held":"clear";c.inert=held;if(held)c.setAttribute("aria-hidden","true");else c.removeAttribute("aria-hidden");$("graphics-held").hidden=!held}
function disable(){for(const e of document.querySelectorAll(selectors))e.disabled=true;for(const b of document.querySelectorAll("[data-pose]"))b.disabled=true}
function fillDL(el,rows){el.replaceChildren(...rows.flatMap(([a,b])=>{const d=document.createElement("dt"),q=document.createElement("dd");d.textContent=a;q.textContent=String(b);return[d,q]}))}
function clearScope(){const c=$("waveform");c.getContext("2d").clearRect(0,0,c.width,c.height);c.hidden=true;$("waveform-empty").hidden=false}
function paintScope(s,d){const c=$("waveform");c.hidden=false;$("waveform-empty").hidden=true;const r=$("waveform-frame").getBoundingClientRect();const w=Math.max(1,Math.floor(r.width-2)),h=Math.max(250,Math.round(w*.55));if(c.width!==w)c.width=w;if(c.height!==h)c.height=h;renderScopeCanvas(c,s,d,"chart",document.documentElement.dataset.theme)}
function presentUnknown(){const kind=session?.corrupt?"damaged":"unavailable";if(!unknownShown||kind!==unknownKind)show(kind==="damaged"?"Current saved scope input damaged; exact forensic export available before explicit repair.":"Current saved state unavailable. No recovered source, settings, capture or cursors.");unknownShown=true;unknownKind=kind;lastHit=null;holdCanvas(true);disable();$("reference-only").hidden=false;
 $("fixture").textContent=$("position").textContent=$("mark").textContent="Unknown saved state";$("source-hit").textContent="No recovered source selection";
 for(const el of document.querySelectorAll("[data-setting],#cursor-a,#cursor-b")){if(el.tagName==="SELECT")el.selectedIndex=-1;else el.value=""}
 fillDL($("capture-report"),[]);$("capture-status").textContent="No recovered synthetic capture.";clearScope();$("sample-table").replaceChildren();$("journal").replaceChildren();$("journal-count").textContent="Unreadable record";$("record-status").textContent=kind==="damaged"?"Original damaged text retained; export before explicit repair.":"No durable state recovered; reload required.";$("export").disabled=!bootComplete||!lifecycleOpen()||!session?.canExport;$("export").textContent=kind==="damaged"?"Export exact damaged UTF-16LE":"Export unavailable";$("repair-btn").hidden=kind!=="damaged";$("repair-btn").disabled=!bootComplete||!lifecycleOpen()||!session?.canRepair}
function release(){lease?.release()}
function withdrawUnknown(){holdCanvas(true);consent.abort();if(!session?.corrupt)release();rig?.withdraw();presentUnknown();$("authority").textContent=session?.error||"No durable state recovered"}
function exactRaw(){if(!lifecycleOpen()||!session)return false;if(!session.canExport)return false;if(!session.verifyCurrent()){withdrawUnknown();return false}return true}
function beforeDraw(shown){if(!lifecycleOpen())return false;if(!bootComplete){try{requireBootLife()}catch{withdrawUnknown();return false}}if(!session)return true;if(session.canExport&&!exactRaw())return false;if(shown&&shown!==session.recoveredEnvelope?.state){if(session.recoveredEnvelope)session.external();withdrawUnknown();return false}return true}
function knownLive(){if(!exactRaw())return false;if(!session.recoveredEnvelope){if(!unknownShown)withdrawUnknown();return false}return true}
function observed(){if(!session||!exactRaw())return false;if(!session.recoveredEnvelope&&!unknownShown)withdrawUnknown();return session.canExport}
function authority(msg){if(!lifecycleOpen())return;$("authority").textContent=session?.error||msg;refresh(false,false)}
function graphicsHold(msg){lastHit=null;$("source-hit").textContent="No current source selection; graphics held.";holdCanvas(true);session?.lose();release();consent.abort();$("authority").textContent=msg;refresh(false,false)}
function viewButtons(s){const active=bootComplete&&lifecycleOpen()&&rig?.contextReady?rig.metrics().camera.pose:null;for(const b of document.querySelectorAll("[data-pose]")){b.disabled=!bootComplete||!lifecycleOpen()||!rig?.contextReady||!s||!!rig?.busy;b.setAttribute("aria-pressed",String(active===b.dataset.pose))}}
function report(e){const s=e.state,d=machine.derive(e),r=d.record,q=r?.measurements,c=s.settings;
 $("fixture").textContent="MSO64B · ideal CH1 / R"+s.revision;$("position").textContent=c.connected?"Original dry reference pose":"Authored dry parked pose";$("mark").textContent="CH1 · "+c.source+" · modeled";
 $("capture-status").textContent=r?"Current ideal solver capture · request R"+s.captureRevision:d.error?"Current capture refused: "+d.error:"No current capture; input changes clear the previous display.";
 const f=v=>v===null||v===undefined?"Not found":Number(v).toPrecision(7);
 fillDL($("capture-report"),r?[["Capture source",r.source],["Source identity",r.sampleId+" / "+r.contactId],["Sample count",r.sampling.n],["Rate (Hz)",f(r.sampling.rateHz)],["Interval (s)",f(r.sampling.intervalS)],["Trigger record index",r.sampling.triggerIndex],["Trigger source time (s)",f(r.sampling.triggerSourceTimeS)],["Predicted peak-to-peak (V)",f(q.peakToPeakV)],["Predicted RMS (V)",f(q.rmsV)],["Predicted period (s)",f(q.periodS)],["Ideal LSB (V)",f(q.lsbV)],["Clipped sample count",q.clipCount],["Cursor difference (s)",f(d.deltaS)],["Hardware measurement","None"]]:[["Capture","Absent"],["Hardware measurement","None"]]);
 $("sample-table").replaceChildren(...(r?d.cursors.map((i,k)=>{const tr=document.createElement("tr");for(const v of [k?"B":"A",i,f(r.timeRelativeS[i]*1000),f(r.voltageV[i])]){const td=document.createElement("td");td.textContent=v;tr.append(td)}return tr}):[]));
 paintScope(s,d);$("journal").replaceChildren(...e.journal.map(j=>{const li=document.createElement("li");li.textContent=String(j.seq).padStart(3,"0")+" / "+j.type+(j.p!==null?" · "+JSON.stringify(j.p):"");return li}));$("journal").scrollTop=$("journal").scrollHeight;$("journal-count").textContent=e.journal.length+" / "+JOURNAL_MAX+" accepted · input-only, no intermediate durable motion state";return d}
function controls(e){const s=e.state,c=s.settings,w=bootComplete&&lifecycleOpen()&&session.writable&&rig?.contextReady===true&&!rig?.busy&&!pending,room=e.journal.length<JOURNAL_MAX,d=machine.derive(e);
 for(const el of document.querySelectorAll("[data-setting]")){el.value=String(c[el.dataset.setting]);el.disabled=!w||!room}
 for(const el of document.querySelectorAll("[data-dial]"))el.disabled=!w||!room||!machine.canAct(e,el.dataset.dial,Number(el.dataset.direction));
 $("connect-btn").disabled=!w||!room;$("connect-btn").textContent=c.connected?"Park original probe visual":"Return original probe visual";
 for(const k of ["run","single"])$(k+"-btn").disabled=!w||!room||!c.connected;
 for(const [j,k] of ["cursor-a","cursor-b"].entries()){const el=$(k);el.value=d.cursors?String(d.cursors[j]):"";el.max=d.record?String(d.record.sampling.n-1):"0";el.disabled=!w||!room||!d.record}
 $("record-status").textContent=rig?.busy?"Canonical endpoint saved; authored dry motion underway. Display follows saved synthetic input.":session.writable?"Terminal input checkpoint; explicit replacement eligible.":"Inspection only; no active writer.";
 $("export").disabled=!bootComplete||!session.canExport;$("export").textContent="Export input-only session";$("export-diagnostic").disabled=!bootComplete||!session.canExport;$("repair-btn").hidden=true;$("repair-btn").disabled=true;$("import-btn").disabled=$("new-btn").disabled=!w||!session.canImport;viewButtons(s)}
function refresh(update=true,animate=false,operation=null){
 if(!lifecycleOpen()||!session)return false;if(session.canExport&&!exactRaw())return false;const e=session.recoveredEnvelope;
 if(!e){presentUnknown();rig?.withdraw();if(rig?.contextReady===true){const ok=rig.setState(null,false);if(canRevealHeldCanvas(ok,rig.contextReady))holdCanvas(false)}return false}
 unknownShown=false;unknownKind="";$("reference-only").hidden=true;const d=report(e);
 const held=$("instrument").dataset.unrecoveredGraphics==="held",blocked=held&&rig?.contextReady!==true,ok=blocked?false:update||held?rig?.setState(e.state,update&&animate&&!held,d,operation):true;
 if(!session.recoveredEnvelope)return false;if(held&&canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);
 if(ok===false&&rig?.contextReady!==true&&$("instrument").dataset.unrecoveredGraphics!=="held"){lastHit=null;$("source-hit").textContent="No current source selection; graphics held.";holdCanvas(true);session.lose();release();consent.abort();$("authority").textContent="Canonical graphics unavailable; writer released."}
 controls(session.recoveredEnvelope);return ok!==false;
}
function motionFault(info){if(!session)return;if(!info.recovered){lastHit=null;$("source-hit").textContent="No current source selection; graphics held.";holdCanvas(true);session.lose();release();consent.abort();$("authority").textContent="Canonical graphics unavailable; writer released."}refresh(false,false);if(session.recoveredEnvelope)show(info.recovered?"Authored dry visual motion interrupted; saved input checkpoint shown, motion not verified.":"Saved original-input journal retained; graphics unavailable.")}
function action(type,p=null){if(!bootComplete||!knownLive()||pending||rig?.busy)return false;if(rig?.contextReady!==true){graphicsHold("Graphics unavailable; writer released.");return false}if(!session.writable){authority("Inspection only; no active writer.");return false}
 try{session.act(type,p);refresh(true,true,{type,p});if(session.recoveredEnvelope&&rig.contextReady)show("Current synthetic input checkpoint saved; no actual instrument operation.");return true}catch(err){if(session.storageFault)withdrawUnknown();else{refresh(false,false);show(err.message)}return false}}
function sourceInput(h){if(!bootComplete||!knownLive()||rig?.busy||!rig.contextReady)return;lastHit=h;$("source-hit").textContent=h.sourceNode+" · "+(h.action?"Authored virtual "+h.action.type:"Passive documentary source");if(h.action)action(h.action.type,h.action.p)}
function theme(v){if(!lifecycleOpen())return;document.documentElement.dataset.theme=v;$("theme").textContent=v==="dark"?"Light theme":"Dark theme";rig?.theme(v);if(session&&knownLive())paintScope(session.recoveredEnvelope.state,machine.derive(session.recoveredEnvelope))}
function view(n){if(!bootComplete||!lifecycleOpen()||!rig?.contextReady||rig.busy||!knownLive())return;if(rig.pose(n)){lastHit=null;$("source-hit").textContent="No current source selection in this view.";$("view-status").textContent=n.startsWith("archived")?"Separate original dormant Palace source; rigid origin alignment only.":n==="donor"?"Original direct donor with original passive probe position, linked display off.":n==="rear"?"Passive documented rear exterior; no real connections.":"Original source geometry with explicitly authored dry visual controls. No real scope operation.";viewButtons(session.recoveredEnvelope.state)}}
async function decompress(bytes){return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()}
async function boot(){
 beginBootRaw();const d="/equipment/09-04/",files={model:[d+"mso64b.glb",SOURCE.model],solver:[d+"solver.mjs",SOURCE.solver],archive:[d+"example-capture.csv",SOURCE.archive],descriptor:[d+"vr-manifest.json",SOURCE.descriptor],verification:[d+"verification.json",SOURCE.verification],history:["/simulations/crystal-palace/working-models/09-04.glb.gz",SOURCE.history]};
 const assets=Object.fromEntries(await Promise.all(Object.entries(files).map(async([n,[u,h]])=>[n,await verified(u,h,requireBootLife)])));requireBootLife();
 const M=await verifiedModule(assets.solver,SOURCE.solver,{admit:requireBootLife});requireBootLife();const historic=await decompress(assets.history);requireBootLife();if(await digest(historic)!==SOURCE.historyDecoded)throw Error("Historical source digest differs");requireBootLife();
 const historicalTexture=await loadHistoricalTexture(historic);requireBootLife();machine=makeStation(M,decoder.decode(assets.archive),JSON.parse(decoder.decode(assets.descriptor)),JSON.parse(decoder.decode(assets.verification)));archiveAsset=new Uint8Array(assets.archive);requireBootLife();session=storeSession(machine,storage);requireBootLife();
 await document.fonts.ready;requireBootLife();const c=$("instrument"),gate=installContextGate(c,()=>rig?c.getContext("webgl2"):null);
 rig=createRig(c,assets.model,historic,historicalTexture,sourceInput,motionFault,beforeDraw,()=>refresh(false,false));requireBootLife();theme(document.documentElement.dataset.theme);if(!rig.contextReady)throw Error("WebGL unavailable before authority");
 lease=createLeaseSlot(session,()=>{if(!lifecycleOpen()||session.storageFault||!rig.contextReady)return false;try{requireBootLife();return true}catch{withdrawUnknown();return false}},authority);
 const contexts=createContextLifecycle({isLost:()=>c.getContext("webgl2").isContextLost(),onLost:()=>{if(!lifecycleOpen())return;lastHit=null;$("source-hit").textContent="No current source selection; graphics held.";holdCanvas(true);session.lose();rig.lose();release();consent.abort();authority("Actual WebGL context lost; writer released.")},onRestored:async()=>{if(!lifecycleOpen())return;try{const exact=session.restore();if(!exact)refresh(false);rig.restore();if(!rig.contextReady)throw Error("Canonical graphics unavailable");if(!exact||session.storageFault){authority(session.error);return}await lease.acquire();if(!lifecycleOpen())return;authority(session.error||"Context restored; "+(session.writable?"writer ready":"inspection only"))}catch(err){session.lose();release();holdCanvas(true);if(lifecycleOpen())authority("Context recovery refused: "+err.message)}}});
 c.addEventListener("webglcontextlost",e=>{if(gate.accepted(e))contexts.lost(e)});c.addEventListener("webglcontextrestored",e=>{if(gate.accepted(e))contexts.restored(e)});
 await lease.acquire();requireBootLife();refresh(true,false);requireBootLife();
 window.msoInspection=Object.freeze({snapshot:()=>knownLive()?session.recoveredEnvelope:null,diagnostic:()=>knownLive()?machine.derive(session.recoveredEnvelope):null,metrics:()=>knownLive()?rig.metrics():null,project:(n,l)=>knownLive()&&rig.contextReady?rig.project(n,l):null,receipt:()=>knownLive()?rig.receipt:null,frames:()=>knownLive()?rig.frames:[],busy:()=>knownLive()&&rig.busy,writable:()=>observed()&&session.writable&&rig.contextReady,canExport:()=>observed()&&session.canExport,canRepair:()=>observed()&&session.canRepair,hit:()=>knownLive()&&rig.contextReady?lastHit:null});
 bootComplete=true;$("archive-original").disabled=!archiveAsset;refresh(false,false);if(session.recoveredEnvelope)show("Verified original MSO64B source and ideal single-channel synthetic display ready. No hardware trace.");
}
function download(data,name,type="application/json"){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)}
installLifecycle();theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");disable();$("archive-original").disabled=true;clearScope();
$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="dark"?"light":"dark")});
for(const b of document.querySelectorAll("[data-pose]"))b.addEventListener("click",e=>{if(e.isTrusted)view(b.dataset.pose)});
for(const el of document.querySelectorAll("[data-setting]"))el.addEventListener("change",e=>{if(!e.isTrusted)return;const k=el.dataset.setting,v=el.dataset.numeric!==undefined?(el.value.trim()===""?NaN:Number(el.value)):el.value;if(!action("set",[k,v])&&knownLive())controls(session.recoveredEnvelope)});
for(const el of document.querySelectorAll("[data-dial]"))el.addEventListener("click",e=>{if(e.isTrusted)action(el.dataset.dial,Number(el.dataset.direction))});
$("connect-btn").addEventListener("click",e=>{if(e.isTrusted)action("connect")});for(const k of ["run","single"])$(k+"-btn").addEventListener("click",e=>{if(e.isTrusted)action("single",k)});
for(const el of [$("cursor-a"),$("cursor-b")])el.addEventListener("change",e=>{if(!e.isTrusted)return;const a=$("cursor-a").value,b=$("cursor-b").value;if(!action("cursor",[a.trim()===""?NaN:Number(a),b.trim()===""?NaN:Number(b)])&&knownLive())controls(session.recoveredEnvelope)});
new ResizeObserver(()=>{if(session&&knownLive())paintScope(session.recoveredEnvelope.state,machine.derive(session.recoveredEnvelope))}).observe($("waveform-frame"));
$("archive-original").addEventListener("click",e=>{if(e.isTrusted&&bootComplete&&lifecycleOpen()&&archiveAsset)download(archiveAsset,"original-mso64b-nominal-capture.csv","text/csv")});
$("export").addEventListener("click",e=>{if(!e.isTrusted||!bootComplete||!observed())return;try{const raw=session.export();download(session.corrupt?forensicBytes(raw):raw,session.corrupt?"mso64b-damaged.utf16le.bin":"mso64b-input-session.json",session.corrupt?"application/octet-stream":"application/json")}catch(err){withdrawUnknown()}});
$("export-diagnostic").addEventListener("click",e=>{if(!e.isTrusted||!bootComplete||!knownLive())return;try{const raw=session.export(),d=machine.derive(session.recoveredEnvelope),data={...d,producer:{userAgent:navigator.userAgent,platform:navigator.platform},canonicalInput:raw};if(session.export()!==raw)throw Error("Exact source changed");download(JSON.stringify(data),"mso64b-runtime-synthetic-diagnostic.json")}catch(err){withdrawUnknown()}});
let fileMode=false;
for(const id of ["import-btn","repair-btn"])$(id).addEventListener("click",e=>{if(!e.isTrusted||!bootComplete||pending||!observed()||!rig?.contextReady||rig.busy)return;fileMode=id==="repair-btn";if(fileMode?session.canRepair:session.canImport){$("session-file").value="";$("session-file").click()}});
$("session-file").addEventListener("change",e=>{if(!e.isTrusted)return;const f=e.target.files?.[0];if(f)replaceRecord({repair:fileMode,file:f,focus:fileMode?$("repair-btn"):$("import-btn")})});
$("new-btn").addEventListener("click",e=>{if(e.isTrusted&&bootComplete&&knownLive())replaceRecord({newWitness:true,focus:$("new-btn")})});
async function replaceRecord({repair=false,newWitness=false,file=null,focus}){
 if(!bootComplete||pending||!observed()||!rig?.contextReady||rig.busy)return;let token;try{token=session.beginImport(repair)}catch(err){authority(err.message);return}
 pending=true;if(session.recoveredEnvelope)controls(session.recoveredEnvelope);else $("repair-btn").disabled=true;
 try{if(file&&file.size>RAW_MAX)throw Error("Bounded canonical file too large");const text=newWitness?JSON.stringify(machine.make()):decoder.decode(await file.arrayBuffer());const contextReady=()=>lifecycleOpen()&&rig.contextReady&&!rig.busy,prepared=session.prepareImport(token,text,{contextReady});if(!await consent.ask(repair,newWitness)){if(lifecycleOpen())show("Replacement canceled; existing record retained.");return}
 session.commitImport(prepared,{confirmed:true,contextReady});lastHit=null;$("source-hit").textContent="No current source selection since replacement.";refresh(true,false);if(session.recoveredEnvelope)show(repair?"Damaged record repaired after explicit validation.":newWitness?"New original synthetic scope review started.":"Exact original-input session restored after consent; runtime result derived anew.")
 }catch(err){if(lifecycleOpen()){if(session.storageFault)withdrawUnknown();else show("Input refused: "+err.message)}}finally{pending=false;if(lifecycleOpen()){refresh(false,false);if(!focus?.disabled&&!focus?.hidden)focus?.focus()}}
}
boot().catch(err=>{disable();holdCanvas(true);release();consent.abort();if(session)session.lose();rig?.withdraw();if(!lifecycleOpen()){presentUnknown();disable();$("archive-original").disabled=true;$("authority").textContent=startupFailure||"Startup interrupted by page departure or relevant storage change; reload required.";return}$("authority").textContent="Source or graphics verification refused: "+err.message;show("No current station operation.")});
