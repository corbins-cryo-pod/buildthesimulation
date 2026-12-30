import {SOURCE,IDS,COLORS,JOURNAL_MAX,RAW_MAX,makeStation} from "./state.mjs";
import {verified,verifiedModule,digest,storeSession,createLeaseSlot,createContextLifecycle,installContextGate,KEY,forensicBytes,canRevealHeldCanvas} from "./session.mjs";
import {createRig,POSES} from "./rig.mjs";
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

const selectors="#card,#next,#export-diagnostic,#export,#import-btn,#new-btn,#repair-btn";
function holdCanvas(held){const c=$("instrument");c.dataset.unrecoveredGraphics=held?"held":"clear";c.inert=held;if(held)c.setAttribute("aria-hidden","true");else c.removeAttribute("aria-hidden");$("graphics-held").hidden=!held}
function disable(){for(const e of document.querySelectorAll(selectors))e.disabled=true;for(const b of document.querySelectorAll("[data-pose]"))b.disabled=true}
function fillDL(el,rows){el.replaceChildren(...rows.flatMap(([a,b])=>{const d=document.createElement("dt"),q=document.createElement("dd");d.textContent=a;q.textContent=String(b);return[d,q]}))}
function clearPattern(){const c=$("pattern"),x=c.getContext("2d");x.clearRect(0,0,c.width,c.height);c.hidden=true;$("pattern-empty").hidden=false}
function presentUnknown(){
 const kind=session?.corrupt?"damaged":"unavailable";if(!unknownShown||kind!==unknownKind)show(kind==="damaged"?"Current saved badge record damaged; exact forensic export available before explicit repair.":"Current saved state unavailable. No recovered badge card, tile groups or diagram.");
 unknownShown=true;unknownKind=kind;lastHit=null;holdCanvas(true);disable();$("reference-only").hidden=false;
 $("fixture").textContent=$("position").textContent=$("mark").textContent="Unknown saved state";$("source-hit").textContent="No recovered source selection";$("card").selectedIndex=-1;
 fillDL($("geometry-report"),[]);$("geometry-status").textContent="No recovered geometric card.";clearPattern();$("group-table").replaceChildren();$("journal").replaceChildren();$("journal-count").textContent="Unreadable record";$("record-status").textContent=kind==="damaged"?"Original damaged text retained; export before explicit repair.":"No durable state recovered; reload required.";
 $("export").disabled=!lifecycleOpen()||!session?.canExport;$("export").textContent=kind==="damaged"?"Export exact damaged UTF-16LE":"Export unavailable";$("repair-btn").hidden=kind!=="damaged";$("repair-btn").disabled=!lifecycleOpen()||!session?.canRepair;
}
function release(){lease?.release()}
function withdrawUnknown(){holdCanvas(true);consent.abort();if(!session?.corrupt)release();rig?.withdraw();presentUnknown();$("authority").textContent=session?.error||"No durable state recovered"}
function exactRaw(){if(!lifecycleOpen()||!session)return false;if(!session.canExport)return false;if(!session.verifyCurrent()){withdrawUnknown();return false}return true}
function beforeDraw(shown){if(!lifecycleOpen())return false;if(!session)return true;if(session.canExport&&!exactRaw())return false;if(shown&&shown!==session.recoveredEnvelope?.state){if(session.recoveredEnvelope)session.external();withdrawUnknown();return false}return true}
function knownLive(){if(!exactRaw())return false;if(!session.recoveredEnvelope){if(!unknownShown)withdrawUnknown();return false}return true}
function observed(){if(!session||!exactRaw())return false;if(!session.recoveredEnvelope&&!unknownShown)withdrawUnknown();return session.canExport}
function authority(msg){if(!lifecycleOpen())return;$("authority").textContent=session?.error||msg;refresh(false,false)}
function graphicsHold(msg){lastHit=null;$("source-hit").textContent="No current source selection; graphics held.";holdCanvas(true);session?.lose();release();consent.abort();$("authority").textContent=msg;refresh(false,false)}
function viewButtons(s){const active=lifecycleOpen()&&rig?.contextReady?rig.metrics().camera.pose:null;for(const b of document.querySelectorAll("[data-pose]")){b.disabled=!lifecycleOpen()||!rig?.contextReady||!s||!!rig?.busy;b.setAttribute("aria-pressed",String(active===b.dataset.pose))}}
function report(e){const s=e.state,d=machine.derive(e),q=d.originalReport,p=machine.pattern(e),c=$("pattern"),x=c.getContext("2d"),im=x.createImageData(48,32);
 p.labels.forEach((g,i)=>im.data.set([...COLORS[g],255],i*4));x.putImageData(im,0,0);c.hidden=false;$("pattern-empty").hidden=true;
 $("fixture").textContent="Detached board · review R"+s.revision;$("position").textContent=s.card==="isolated"?"A · separated squares":"B · touching edges";$("mark").textContent="Four original tile identities";
 $("geometry-status").textContent=q.connectedGroups+" four-edge connected groups · "+q.foregroundPixels+" occupied raster pixels";
 fillDL($("geometry-report"),[["Authored badges","4 fixed geometric squares"],["Each square","25 raster px"],["Connected groups",q.connectedGroups],["Group areas",q.groupPixels.join(" / ")+" px"],["Foreground coverage","100 / 1536 raster pixels"],["Connectivity","Four adjacent raster edges"],["3D interpretation","Authored 3 mm scene / px center placement; not physical clearance"],["Actual instrument / biological result","Not modeled"]]);
 $("group-table").replaceChildren(...d.tiles.map(t=>{const tr=document.createElement("tr");for(const v of [t.id,"Group "+t.group,"25 px",t.sourceNode]){const td=document.createElement("td");td.textContent=v;tr.append(td)}return tr}));
 $("journal").replaceChildren(...e.journal.map(j=>{const li=document.createElement("li");li.textContent=String(j.seq).padStart(3,"0")+" / "+j.type+(j.p!==null?" · "+j.p:"");return li}));$("journal").scrollTop=$("journal").scrollHeight;$("journal-count").textContent=e.journal.length+" / "+JOURNAL_MAX+" accepted · no intermediate durable motion state";return d;
}
function controls(e){const s=e.state,w=lifecycleOpen()&&session.writable&&rig?.contextReady===true&&!rig?.busy&&!pending;$("card").value=s.card;$("card").disabled=!w||e.journal.length>=JOURNAL_MAX;$("next").disabled=!w||!machine.canAct(e,"next");
 $("record-status").textContent=rig?.busy?"Canonical endpoint saved; authored detached tile motion underway. Diagram shows saved endpoint.":session.writable?"Terminal geometric checkpoint; explicit replacement eligible.":"Inspection only; no active writer.";
 $("export").disabled=!session.canExport;$("export").textContent="Export input-only session";$("export-diagnostic").disabled=!session.canExport;$("repair-btn").hidden=true;$("repair-btn").disabled=true;$("import-btn").disabled=$("new-btn").disabled=!w||!session.canImport;viewButtons(s)}
function refresh(update=true,animate=false){
 if(!lifecycleOpen()||!session)return false;if(session.canExport&&!exactRaw())return false;const e=session.recoveredEnvelope;
 if(!e){presentUnknown();rig?.withdraw();if(rig?.contextReady===true){const ok=rig.setState(null,false);if(canRevealHeldCanvas(ok,rig.contextReady))holdCanvas(false)}return false}
 unknownShown=false;unknownKind="";$("reference-only").hidden=true;report(e);
 const held=$("instrument").dataset.unrecoveredGraphics==="held",blocked=held&&rig?.contextReady!==true,ok=blocked?false:update||held?rig?.setState(e.state,update&&animate&&!held):true;
 if(!session.recoveredEnvelope)return false;if(held&&canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);
 if(ok===false&&rig?.contextReady!==true&&$("instrument").dataset.unrecoveredGraphics!=="held"){lastHit=null;$("source-hit").textContent="No current source selection; graphics held.";holdCanvas(true);session.lose();release();consent.abort();$("authority").textContent="Canonical graphics unavailable; writer released."}
 controls(session.recoveredEnvelope);return ok!==false;
}
function motionFault(info){if(!session)return;if(!info.recovered){lastHit=null;$("source-hit").textContent="No current source selection; graphics held.";holdCanvas(true);session.lose();release();consent.abort();$("authority").textContent="Canonical graphics unavailable; writer released."}refresh(false,false);if(session.recoveredEnvelope)show(info.recovered?"Authored tile motion interrupted; saved geometric checkpoint shown, motion not verified.":"Saved original-input journal retained; graphics unavailable.")}
function action(type,p=null){if(!knownLive()||pending||rig?.busy)return false;if(rig?.contextReady!==true){graphicsHold("Graphics unavailable; writer released.");return false}if(!session.writable){authority("Inspection only; no active writer.");return false}
 try{session.act(type,p);refresh(true,true);if(session.recoveredEnvelope&&rig.contextReady)show("Original geometric card selected; authored detached tile movement only.");return true}catch(err){if(session.storageFault)withdrawUnknown();else{refresh(false,false);show(err.message)}return false}}
function sourceInput(h){if(!knownLive()||rig?.busy||!rig.contextReady)return;lastHit=h;$("source-hit").textContent=h.sourceNode+" · "+(h.action==="next"?"Original detached plate (switch geometric card)":"Passive documentary surface");if(h.action)action(h.action)}
function theme(v){if(!lifecycleOpen())return;document.documentElement.dataset.theme=v;$("theme").textContent=v==="dark"?"Light theme":"Dark theme";rig?.theme(v)}
function view(n){if(!lifecycleOpen()||!rig?.contextReady||rig.busy||!knownLive())return;if(rig.pose(n)){$("view-status").textContent=n.startsWith("archived")?"Separate original dormant Palace source, rigid origin alignment only.":n==="donor"?"Original direct donor decorative tile positions, disconnected from exact card diagram; passive reference.":n.startsWith("board")||n==="overview"?"Exact source board with authored card centers; the two board views isolate the detached original plate. Geometric model only.":"Sealed original cabinet documentary view; all exterior parts inactive.";viewButtons(session.recoveredEnvelope.state)}}
async function decompress(bytes){return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()}
async function boot(){
 requireBootLife();const d="/equipment/07-07/",files={model:[d+"countess-3-fl.glb",SOURCE.model],solver:[d+"count-board.mjs",SOURCE.solver],example:[d+"example-count.json",SOURCE.example],descriptor:[d+"vr.json",SOURCE.descriptor],history:["/simulations/crystal-palace/working-models/07-07.glb.gz",SOURCE.history]};
 const assets=Object.fromEntries(await Promise.all(Object.entries(files).map(async([n,[u,h]])=>[n,await verified(u,h)])));requireBootLife();
 const M=await verifiedModule(assets.solver,SOURCE.solver);requireBootLife();const historic=await decompress(assets.history);requireBootLife();if(await digest(historic)!==SOURCE.historyDecoded)throw Error("Historical source digest differs");requireBootLife();
 archiveAsset=new Uint8Array(assets.example);$("archive-original").disabled=false;machine=makeStation(M,JSON.parse(decoder.decode(assets.example)),JSON.parse(decoder.decode(assets.descriptor)));requireBootLife();session=storeSession(machine,storage);requireBootLife();
 await document.fonts.ready;requireBootLife();const c=$("instrument"),gate=installContextGate(c,()=>rig?c.getContext("webgl2"):null);
 rig=createRig(c,assets.model,historic,sourceInput,motionFault,beforeDraw,()=>refresh(false,false));requireBootLife();theme(document.documentElement.dataset.theme);if(!rig.contextReady)throw Error("WebGL unavailable before authority");
 lease=createLeaseSlot(session,()=>lifecycleOpen()&&!session.storageFault&&rig.contextReady,authority);
 const contexts=createContextLifecycle({isLost:()=>c.getContext("webgl2").isContextLost(),onLost:()=>{if(!lifecycleOpen())return;lastHit=null;$("source-hit").textContent="No current source selection; graphics held.";holdCanvas(true);session.lose();rig.lose();release();consent.abort();authority("Actual WebGL context lost; writer released.")},onRestored:async()=>{if(!lifecycleOpen())return;try{const exact=session.restore();if(!exact)refresh(false);rig.restore();if(!rig.contextReady)throw Error("Canonical graphics unavailable");if(!exact||session.storageFault){authority(session.error);return}await lease.acquire();if(!lifecycleOpen())return;authority(session.error||"Context restored; "+(session.writable?"writer ready":"inspection only"))}catch(err){session.lose();release();holdCanvas(true);if(lifecycleOpen())authority("Context recovery refused: "+err.message)}}});
 c.addEventListener("webglcontextlost",e=>{if(gate.accepted(e))contexts.lost(e)});c.addEventListener("webglcontextrestored",e=>{if(gate.accepted(e))contexts.restored(e)});
 await lease.acquire();requireBootLife();refresh(true,false);requireBootLife();
 window.countessInspection=Object.freeze({snapshot:()=>knownLive()?session.recoveredEnvelope:null,diagnostic:()=>knownLive()?machine.derive(session.recoveredEnvelope):null,metrics:()=>knownLive()?rig.metrics():null,project:(n,l)=>knownLive()&&rig.contextReady?rig.project(n,l):null,receipt:()=>knownLive()?rig.receipt:null,frames:()=>knownLive()?rig.frames:[],busy:()=>knownLive()&&rig.busy,writable:()=>observed()&&session.writable&&rig.contextReady,canExport:()=>observed()&&session.canExport,canRepair:()=>observed()&&session.canRepair,hit:()=>knownLive()&&rig.contextReady?lastHit:null});
 bootComplete=true;if(session.recoveredEnvelope)show("Verified original closed Countess source and exact disconnected geometric card review ready.");
}
function download(data,name,type="application/json"){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)}
installLifecycle();theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");disable();$("archive-original").disabled=true;clearPattern();
$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="dark"?"light":"dark")});
for(const b of document.querySelectorAll("[data-pose]"))b.addEventListener("click",e=>{if(e.isTrusted)view(b.dataset.pose)});
$("card").addEventListener("change",e=>{if(e.isTrusted)action("card",e.target.value)});$("next").addEventListener("click",e=>{if(e.isTrusted)action("next")});
$("archive-original").addEventListener("click",e=>{if(e.isTrusted&&lifecycleOpen()&&archiveAsset)download(archiveAsset,"original-countess-geometric-example.json")});
$("export").addEventListener("click",e=>{if(!e.isTrusted||!observed())return;try{const raw=session.export();download(session.corrupt?forensicBytes(raw):raw,session.corrupt?"countess-damaged.utf16le.bin":"countess-input-session.json",session.corrupt?"application/octet-stream":"application/json")}catch(err){withdrawUnknown()}});
$("export-diagnostic").addEventListener("click",e=>{if(!e.isTrusted||!knownLive())return;try{const raw=session.export(),data=machine.derive(session.recoveredEnvelope);if(session.export()!==raw)throw Error("Exact source changed");download(JSON.stringify(data),"countess-geometric-review-diagnostic.json")}catch(err){withdrawUnknown()}});
let fileMode=false;
for(const id of ["import-btn","repair-btn"])$(id).addEventListener("click",e=>{if(!e.isTrusted||pending||!observed()||!rig?.contextReady||rig.busy)return;fileMode=id==="repair-btn";if(fileMode?session.canRepair:session.canImport){$("session-file").value="";$("session-file").click()}});
$("session-file").addEventListener("change",e=>{if(!e.isTrusted)return;const f=e.target.files?.[0];if(f)replaceRecord({repair:fileMode,file:f,focus:fileMode?$("repair-btn"):$("import-btn")})});
$("new-btn").addEventListener("click",e=>{if(e.isTrusted&&knownLive())replaceRecord({newWitness:true,focus:$("new-btn")})});
async function replaceRecord({repair=false,newWitness=false,file=null,focus}){
 if(pending||!observed()||!rig?.contextReady||rig.busy)return;let token;try{token=session.beginImport(repair)}catch(err){authority(err.message);return}
 pending=true;if(session.recoveredEnvelope)controls(session.recoveredEnvelope);else $("repair-btn").disabled=true;
 try{if(file&&file.size>RAW_MAX)throw Error("Bounded canonical file too large");const text=newWitness?JSON.stringify(machine.make()):decoder.decode(await file.arrayBuffer());const contextReady=()=>lifecycleOpen()&&rig.contextReady&&!rig.busy,prepared=session.prepareImport(token,text,{contextReady});if(!await consent.ask(repair,newWitness)){if(lifecycleOpen())show("Replacement canceled; existing record retained.");return}
 session.commitImport(prepared,{confirmed:true,contextReady});refresh(true,false);if(session.recoveredEnvelope)show(repair?"Damaged record repaired after explicit validation.":newWitness?"New original geometric badge review started.":"Exact original-input session restored after consent.")
 }catch(err){if(lifecycleOpen()){if(session.storageFault)withdrawUnknown();else show("Input refused: "+err.message)}}finally{pending=false;if(lifecycleOpen()){refresh(false,false);if(!focus?.disabled&&!focus?.hidden)focus?.focus()}}
}
boot().catch(err=>{disable();holdCanvas(true);release();consent.abort();if(session)session.lose();rig?.withdraw();if(!lifecycleOpen()){presentUnknown();disable();$("archive-original").disabled=true;$("authority").textContent="Startup interrupted by page departure or relevant storage change; reload required.";return}$("authority").textContent="Source or graphics verification refused: "+err.message;show("No current station operation.")});
