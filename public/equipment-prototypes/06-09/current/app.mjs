import {SOURCE,FIXTURE,DEFAULTS,JOURNAL_MAX,RAW_MAX,makeStation,terminal,recoveryCost} from "./state.mjs";
import {verified,verifiedModule,digest,storeSession,createLeaseSlot,createContextLifecycle,installContextGate,KEY,forensicBytes,canRevealHeldCanvas} from "./session.mjs";
import {createRig,POSES} from "./rig.mjs";
import {cardChart,geometryChart,readable} from "./charts.mjs";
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
const selectors="#boreUm,#lengthUm,#requestedUm,#shape,#discard,#advance,#finish,#read-A,#read-B,#read-C,#export-card,#export-geometry,#export,#import-btn,#new-btn,#repair-btn";
function holdCanvas(held){const c=$("instrument");c.dataset.unrecoveredGraphics=held?"held":"clear";c.inert=held;if(held)c.setAttribute("aria-hidden","true");else c.removeAttribute("aria-hidden");$("graphics-held").hidden=!held}
function disable(){for(const e of document.querySelectorAll(selectors))e.disabled=true}
function fillDL(el,rows){el.replaceChildren(...rows.flatMap(([a,b])=>{const d=document.createElement("dt"),q=document.createElement("dd");d.textContent=a;q.textContent=String(b);return[d,q]}))}
function presentUnknown(){
 const kind=session?.corrupt?"damaged":"unavailable";if(!unknownShown||kind!==unknownKind)show(kind==="damaged"?"Current saved record damaged; exact forensic export available before explicit repair.":"Current saved state unavailable; no recovered card or dry geometry. Reload required.");
 unknownShown=true;unknownKind=kind;lastHit=null;holdCanvas(true);disable();$("reference-only").hidden=false;$("fixture").textContent=$("position").textContent=$("mark").textContent="Unknown saved state";$("source-hit").textContent="No recovered source selection";$("boreUm").value=$("lengthUm").value="";$("draft-note").textContent="No recovered values.";$("geometry-status").textContent="No recovered geometric witness.";$("card-result").textContent="No recovered card selection.";$("equation").textContent="No current exact coefficient.";$("journal").replaceChildren();$("journal-count").textContent="Unreadable record";$("record-status").textContent=kind==="damaged"?"Original damaged text retained; export before explicit repair.":"No durable state recovered; reload required.";$("export").disabled=!lifecycleOpen()||!session?.canExport;$("export").textContent=kind==="damaged"?"Export exact damaged UTF-16LE":"Export unavailable";$("repair-btn").hidden=kind!=="damaged";$("repair-btn").disabled=!lifecycleOpen()||!session?.canRepair;fillDL($("geometry-report"),[]);cardChart($("card-chart"),null);geometryChart($("geometry-chart"),null);viewButtons(null)
}
function release(){lease?.release()}
function withdrawUnknown(){holdCanvas(true);consent.abort();if(!session?.corrupt)release();rig?.withdraw();presentUnknown();$("authority").textContent=session?.error||"No durable state recovered"}
function exactRaw(){if(!lifecycleOpen()||!session)return false;if(!session.canExport)return false;if(!session.verifyCurrent()){withdrawUnknown();return false}return true}
function beforeDraw(shown){
 if(!lifecycleOpen())return false;
 if(!session)return true;
 if(session.canExport&&!exactRaw())return false;
 if(shown&&!session.recoveredEnvelope){withdrawUnknown();return false}
 return true;
}
function knownLive(){if(!exactRaw())return false;if(!session.recoveredEnvelope){if(!unknownShown)withdrawUnknown();return false}return true}
function observed(){if(!session)return false;if(!exactRaw())return false;if(!session.recoveredEnvelope&&!unknownShown)withdrawUnknown();return session.canExport}
function authority(msg){if(!lifecycleOpen())return;$("authority").textContent=session?.error||msg;refresh(false,false,null,true)}
function graphicsHold(msg){lastHit=null;$("source-hit").textContent="No current source selection; graphics held.";holdCanvas(true);session?.lose();release();consent.abort();$("authority").textContent=msg;refresh(false,false,null,true)}
function viewButtons(s){let active=lifecycleOpen()&&rig?.contextReady?rig.metrics().camera.pose:null;for(const b of document.querySelectorAll("[data-pose]")){const n=b.dataset.pose;b.disabled=!lifecycleOpen()||!rig?.contextReady||(!s&&["card","witness"].includes(n))||!!rig?.busy;b.setAttribute("aria-pressed",String(active===n))}}
function draft(s){return {boreUm:$("boreUm").valueAsNumber,lengthUm:$("lengthUm").valueAsNumber}}
function dirty(s){const v=draft(s);return !Object.is(v.boreUm,s.boreUm)||!Object.is(v.lengthUm,s.lengthUm)}
function report(e){
 const s=e.state,c=machine.card(e),g=machine.geometry(e);
 $("fixture").textContent=FIXTURE+" · R"+s.revision;$("position").textContent=s.travelUm+" / "+s.lengthUm+" µm";$("mark").textContent=s.mark;
 $("geometry-status").textContent=g.exhausted?"Exact end of dry geometry · no remaining sweep":"Same dry datum · "+g.travelUm+" µm swept";
 fillDL($("geometry-report"),[["Virtual bore",g.boreUm+" µm"],["Virtual length",g.lengthUm+" µm"],["Cumulative travel",g.travelUm+" µm"],["Remaining length",g.remainingUm+" µm"],["Initial geometric volume",readable(g.initial.mm3)+" mm³"],["Swept geometric volume",readable(g.swept.mm3)+" mm³"],["Remaining geometric volume",readable(g.remaining.mm3)+" mm³"],...(g.last?[["Last requested",g.last.requestedUm+" µm"],["Last effective",g.last.appliedUm+" µm"],["Limited to remainder",g.last.limited?"Yes":"No"]]:[]),["Actual fluid / delivery","Not modeled"],["Physical validation","Unavailable"]]);
 $("card-result").textContent="Original "+c.tag+" · "+c.sectionMm.join(" × ")+" mm · "+c.clearancePerSideMm.join(" / ")+" mm per side · "+c.status;
 $("equation").textContent="Exact coefficient of π (mm³): "+g.swept.numerator+" / "+g.swept.denominator+" swept; "+g.remaining.numerator+" / "+g.remaining.denominator+" remaining. Both sum to the fixed initial numerator "+g.initial.numerator+".";
 cardChart($("card-chart"),c);geometryChart($("geometry-chart"),g);
 $("journal").replaceChildren(...e.journal.map(j=>{const li=document.createElement("li");li.textContent=String(j.seq).padStart(3,"0")+" / "+j.type+(j.p!==null?" · "+JSON.stringify(j.p):"");return li}));$("journal").scrollTop=$("journal").scrollHeight;
 $("journal-count").textContent=e.journal.length+" / "+JOURNAL_MAX+" accepted · "+recoveryCost(s)+" terminal recovery event reserved";
 return c;
}
function controls(e,keep=false){
 const s=e.state,w=lifecycleOpen()&&session.writable&&rig?.contextReady===true&&!rig?.busy&&!pending;
 if(!keep){$("boreUm").value=String(s.boreUm);$("lengthUm").value=String(s.lengthUm)}
 const d=dirty(s);for(const id of ["boreUm","lengthUm"])$(id).disabled=!w||s.travelUm!==0;
 $("shape").disabled=!w||!d||!machine.canAct(e,"shape",draft(s));$("discard").disabled=!w||!d;
 $("draft-note").textContent=d?"Uncommitted shape. The displayed dry witness still uses the exact applied geometry.":s.travelUm===0?"Applied shape; no sweep yet.":"Shape fixed after first sweep.";
 $("requestedUm").disabled=!w||s.travelUm===s.lengthUm||d;const v=$("requestedUm").valueAsNumber;$("advance").disabled=!w||d||!machine.canAct(e,"advance",{requestedUm:v});$("finish").disabled=!w||d||s.travelUm===s.lengthUm||!machine.canAct(e,"advance",{requestedUm:s.lengthUm-s.travelUm});
 for(const k of ["A","B","C"])$("read-"+k).disabled=!w||!machine.canAct(e,"read",k);
 $("record-status").textContent=session.writable?(terminal(s)?"Terminal dry geometry; explicit record replacement eligible.":"Partially swept; complete the dry witness before replacing the record."): "Inspection only; no active writer.";
 $("export").disabled=!session.canExport;$("export").textContent="Export input-only session";$("export-card").disabled=$("export-geometry").disabled=!session.canExport;
 $("repair-btn").hidden=true;$("repair-btn").disabled=true;$("import-btn").disabled=$("new-btn").disabled=!w||!session.canImport;viewButtons(s)
}
function refresh(update=true,animate=false,op=null,keep=false){
 if(!lifecycleOpen()||!session)return false;
 if(session.canExport&&!exactRaw())return false;
 const e=session.recoveredEnvelope;
 if(!e){presentUnknown();rig?.withdraw();if(rig?.contextReady===true){const ok=rig.setState(null,null,false);if(canRevealHeldCanvas(ok,rig.contextReady))holdCanvas(false)}return false}
 unknownShown=false;unknownKind="";$("reference-only").hidden=true;
 const c=report(e);
 const held=$("instrument").dataset.unrecoveredGraphics==="held",blocked=held&&rig?.contextReady!==true;
 const ok=blocked?false:update||held?rig?.setState(e.state,c,update&&animate&&!held,op):true;
 if(!session.recoveredEnvelope)return false;
 if(held&&canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);
 if(ok===false&&rig?.contextReady!==true&&$("instrument").dataset.unrecoveredGraphics!=="held"){lastHit=null;$("source-hit").textContent="No current source selection; graphics held.";holdCanvas(true);session.lose();release();consent.abort();$("authority").textContent="Canonical graphics unavailable; writer released."}
 controls(e,keep);return ok!==false;
}
function motionFault(info){
 if(!session)return;
 if(!info.recovered){lastHit=null;$("source-hit").textContent="No current source selection; graphics held.";holdCanvas(true);session.lose();release();consent.abort();$("authority").textContent="Canonical graphics unavailable; writer released."}
 refresh(false,false,null,true);if(session.recoveredEnvelope)show(info.recovered?"Authored motion interrupted; saved geometry shown, motion not verified.":"Saved original-input journal retained; graphics unavailable.");
}
function action(type,p=null){
 if(!knownLive()||pending||rig?.busy)return false;
 if(rig?.contextReady!==true){graphicsHold("Graphics unavailable; writer released.");return false}
 if(!session.writable){authority("Inspection only; no active writer.");return false}
 try{const e=session.act(type,p);refresh(true,true,type,type==="read");if(session.recoveredEnvelope&&rig.contextReady)show(type==="read"?"Original detached card "+e.state.mark+" selected.":type==="shape"?"New dry geometry dimensions applied at start.":"Committed mathematical travel "+e.state.last.appliedUm+" µm"+(e.state.last.limited?" (limited to exact remainder).":"."));return true}
 catch(err){if(session.storageFault)withdrawUnknown();else{refresh(false,false,null,true);show(err.message)}return false}
}
function sourceInput(h){if(!knownLive()||rig?.busy||!rig.contextReady)return;lastHit=h;$("source-hit").textContent=h.node+" · "+(h.action?h.action.type==="read"?"original detached card key":"authored dry geometry key":"passive documentary surface");if(!h.action)return;if(h.action.type==="read")action("read",h.action.mark);else{const s=session.recoveredEnvelope.state;if(dirty(s)){show("Apply or discard uncommitted shape first.");return}action("advance",{requestedUm:$("requestedUm").valueAsNumber})}}
function theme(v){if(!lifecycleOpen())return;document.documentElement.dataset.theme=v;$("theme").textContent=v==="dark"?"Light theme":"Dark theme";rig?.theme(v)}
function view(n){if(!lifecycleOpen()||!rig||!rig.contextReady||rig.busy)return;const known=knownLive();if(!known&&["card","witness"].includes(n))return;if(rig.pose(n)){if(!known&&canRevealHeldCanvas(true,rig.contextReady))holdCanvas(false);$("view-status").textContent=n.startsWith("historical")?"Separate original dormant Palace archive; translated to original origin only, same metric camera.":n==="witness"?"Separate mathematical cylinder, enlarged 4×. Scale label refers to ideal geometry.":n==="card"?"Original detached reader; original card source, no chassis controls.":"Original metric dormant geometry. Overall includes separate 4× dry display.";viewButtons(session?.recoveredEnvelope?.state??null)}}
async function decompress(bytes){return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()}
async function boot(){
 requireBootLife();const d="/equipment/06-09/",files={model:[d+"ne1000-chassis.glb",SOURCE.model],card:[d+"card.mjs",SOURCE.card],archive:[d+"example-card.json",SOURCE.archive],binding:[d+"xr.json",SOURCE.binding],authoring:[d+"build-model.py",SOURCE.authoring],render:[d+"front-reference.webp",SOURCE.render],historical:["/simulations/crystal-palace/working-models/06-09.glb.gz",SOURCE.historical]};
 const assets=Object.fromEntries(await Promise.all(Object.entries(files).map(async([n,[u,h]])=>[n,await verified(u,h)])));requireBootLife();const M=await verifiedModule(assets.card,SOURCE.card);requireBootLife();const historic=await decompress(assets.historical);requireBootLife();if(await digest(historic)!==SOURCE.historicalDecoded)throw Error("Historical dormant comparator digest differs");requireBootLife();archiveAsset=new Uint8Array(assets.archive);
 const imageURL=URL.createObjectURL(new Blob([assets.render],{type:"image/webp"}));$("original-preview").src=imageURL;try{await $("original-preview").decode()}finally{URL.revokeObjectURL(imageURL)}requireBootLife();$("archive-card").disabled=false;
 machine=makeStation(M,{archive:JSON.parse(decoder.decode(assets.archive)),binding:JSON.parse(decoder.decode(assets.binding))});requireBootLife();session=storeSession(machine,storage);requireBootLife();
 await document.fonts.ready;requireBootLife();const c=$("instrument"),gate=installContextGate(c,()=>rig?c.getContext("webgl2"):null);
 rig=createRig(c,assets.model,historic,sourceInput,motionFault,beforeDraw,()=>refresh(false,false,null,true));requireBootLife();theme(document.documentElement.dataset.theme);
 if(!rig.contextReady)throw Error("WebGL unavailable before authority");
 lease=createLeaseSlot(session,()=>lifecycleOpen()&&!session.storageFault&&rig.contextReady,authority);
 const contexts=createContextLifecycle({isLost:()=>c.getContext("webgl2").isContextLost(),onLost:()=>{if(!lifecycleOpen())return;lastHit=null;$("source-hit").textContent="No current source selection; graphics held.";holdCanvas(true);session.lose();rig.lose();release();consent.abort();authority("Actual WebGL context lost; writer released.")},onRestored:async()=>{if(!lifecycleOpen())return;try{const exact=session.restore();if(!exact)refresh(false);rig.restore();if(!rig.contextReady)throw Error("Canonical graphics unavailable");if(!exact||session.storageFault){authority(session.error);return}await lease.acquire();if(!lifecycleOpen())return;authority(session.error||"Context restored; "+(session.writable?"writer ready":"inspection only"))}catch(err){session.lose();release();holdCanvas(true);if(lifecycleOpen())authority("Context recovery refused: "+err.message)}}});
 c.addEventListener("webglcontextlost",e=>{if(gate.accepted(e))contexts.lost(e)});c.addEventListener("webglcontextrestored",e=>{if(gate.accepted(e))contexts.restored(e)});
 await lease.acquire();requireBootLife();refresh(true,false);requireBootLife();
 window.neInspection=Object.freeze({snapshot:()=>knownLive()?session.recoveredEnvelope:null,geometry:()=>knownLive()?machine.geometry(session.recoveredEnvelope):null,card:()=>knownLive()?machine.card(session.recoveredEnvelope):null,metrics:()=>knownLive()?rig.metrics():null,project:(n,l)=>knownLive()&&rig.contextReady?rig.project(n,l):null,receipt:()=>knownLive()?rig.receipt:null,frames:()=>knownLive()?rig.frames:[],busy:()=>knownLive()&&rig.busy,writable:()=>observed()&&session.writable&&rig.contextReady,canExport:()=>observed()&&session.canExport,canRepair:()=>observed()&&session.canRepair,hit:()=>knownLive()&&rig.contextReady?lastHit:null});
 bootComplete=true;if(session.recoveredEnvelope)show("Original dormant source and exact dry mathematical witness ready.");
}
function download(data,name,type="application/json"){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)}
installLifecycle();theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");disable();$("archive-card").disabled=true;
$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="dark"?"light":"dark")});
for(const b of document.querySelectorAll("[data-pose]")){b.disabled=true;b.addEventListener("click",e=>{if(e.isTrusted)view(b.dataset.pose)})}
for(const k of ["A","B","C"])$("read-"+k).addEventListener("click",e=>{if(e.isTrusted)action("read",k)});
for(const id of ["boreUm","lengthUm","requestedUm"])$(id).addEventListener("input",e=>{if(e.isTrusted&&knownLive())controls(session.recoveredEnvelope,true)});
$("shape").addEventListener("click",e=>{if(e.isTrusted&&knownLive())action("shape",draft(session.recoveredEnvelope.state))});
$("discard").addEventListener("click",e=>{if(e.isTrusted&&knownLive())controls(session.recoveredEnvelope,false)});
$("advance").addEventListener("click",e=>{if(e.isTrusted&&knownLive()){if(dirty(session.recoveredEnvelope.state)){show("Apply or discard shape first.");return}action("advance",{requestedUm:$("requestedUm").valueAsNumber})}});
$("finish").addEventListener("click",e=>{if(e.isTrusted&&knownLive()){const s=session.recoveredEnvelope.state;if(!dirty(s))action("advance",{requestedUm:s.lengthUm-s.travelUm})}});
$("archive-card").addEventListener("click",e=>{if(e.isTrusted&&lifecycleOpen()&&archiveAsset)download(archiveAsset,"original-card-A.json")});
$("export").addEventListener("click",e=>{if(!e.isTrusted||!observed())return;try{const raw=session.export();download(session.corrupt?forensicBytes(raw):raw,session.corrupt?"ne0609-damaged.utf16le.bin":"ne0609-input-session.json",session.corrupt?"application/octet-stream":"application/json")}catch(err){withdrawUnknown()}});
for(const id of ["export-card","export-geometry"])$(id).addEventListener("click",e=>{if(!e.isTrusted||!knownLive())return;try{const raw=session.export(),data=id==="export-card"?machine.card(session.recoveredEnvelope):machine.geometry(session.recoveredEnvelope);if(session.export()!==raw)throw Error("Exact source changed");download(JSON.stringify(data),id==="export-card"?"original-card-comparison.json":"dry-cylinder-geometry.json")}catch(err){withdrawUnknown()}});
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
  session.commitImport(prepared,{confirmed:true,contextReady});refresh(true,false);if(session.recoveredEnvelope)show(repair?"Damaged record repaired after explicit validation.":newWitness?"New detached dry geometry started.":"Exact original-input session restored after consent.");
 }catch(err){if(lifecycleOpen()){if(session.storageFault)withdrawUnknown();else show("Input refused: "+err.message)}}
 finally{pending=false;if(lifecycleOpen()){refresh(false,false,null,true);if(!focus?.disabled&&!focus?.hidden)focus?.focus()}}
}
boot().catch(err=>{disable();holdCanvas(true);release();consent.abort();if(session)session.lose();rig?.withdraw();if(!lifecycleOpen()){presentUnknown();disable();$("archive-card").disabled=true;$("authority").textContent="Startup interrupted by page departure or relevant storage change; reload required.";return}$("authority").textContent="Source or graphics verification refused: "+err.message;show("No current station operation.");});
