import {SOURCE,makeStation,JOURNAL_MAX,recoveryCost,terminal,pairStep} from "./state.mjs";
import {digest,verified,verifiedModule,storeSession,createLeaseSlot,createContextLifecycle,blockSyntheticContextEvent,KEY,forensicBytes,isLocalStorageMutation,canRevealHeldCanvas} from "./session.mjs";
import {makeGeometry,createRig,drawRecoveredState} from "./rig.mjs";
import {createReplacementConsent} from "./consent.mjs";
const $=id=>document.getElementById(id),decoder=new TextDecoder(),encoder=new TextEncoder();
let machine,session,rig,lease,departed=false,lastInput="none",pending=false,pairIntent=null,sourceOutputBytes=null;
const consent=createReplacementConsent({dialog:$("replacement-consent"),title:$("replacement-consent-title"),message:$("replacement-consent-message"),cancel:$("replacement-cancel"),accept:$("replacement-confirm")});
const show=msg=>$("event").textContent=msg;
function clearPair(){pairIntent=null}
function relinquish(){clearPair();lease?.release()}
function storageHold(){if(session?.storageFault)relinquish()}
function authority(msg){clearPair();$("authority").textContent=session?.error||msg;refresh(false)}
function disable(){for(const e of document.querySelectorAll("[data-act],#export,#import-btn,#repair-btn,#new-btn,#export-result,#export-receipt"))e.disabled=true}
function holdCanvas(held){const c=$("instrument");c.dataset.unrecoveredGraphics=held?"held":"clear";c.inert=held;if(held)c.setAttribute("aria-hidden","true");else c.removeAttribute("aria-hidden");$("graphics-held").hidden=!held}
function fillDL(el,rows){el.replaceChildren(...rows.flatMap(([a,b])=>{const d=document.createElement("dt"),v=document.createElement("dd");d.textContent=a;v.textContent=b;return[d,v]}))}
const NS="http://www.w3.org/2000/svg",fmt=(v,d=1)=>Number(v).toFixed(d);
function put(g,t,a={},text){const e=document.createElementNS(NS,t);for(const [k,v] of Object.entries(a))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;g.append(e);return e}
function graph(result){
 const g=$("section");g.replaceChildren();put(g,"rect",{width:800,height:390,class:"section-bg"});put(g,"text",{x:25,y:34,class:"label"},"Local strip · center row");put(g,"text",{x:752,y:34,"text-anchor":"end"},"Depth (nm)");
 if(!result){put(g,"text",{x:25,y:88},"No pinned analytical receipt");return}
 const {nx,ny,dxUm,originUm}=result.grid,depth=result.depthNm.slice((ny>>1)*nx,((ny>>1)+1)*nx),max=Math.max(1,...depth),x=i=>92+((i+.5)*dxUm)/100*650,y=v=>69+v/max*230;
 for(const v of [0,max]){put(g,"line",{x1:92,x2:742,y1:y(v),y2:y(v),class:"axis"});put(g,"text",{x:83,y:y(v)+6,"text-anchor":"end"},fmt(v,0))}
 put(g,"line",{x1:92,x2:92,y1:69,y2:299,class:"axis"});put(g,"polyline",{points:depth.map((v,i)=>x(i)+","+y(v)).join(" "),class:"trace"});
 for(const [v,px] of [[originUm[0],92],[0,417],[originUm[0]+100,742]])put(g,"text",{x:px,y:334,"text-anchor":"middle"},v<0?"−"+Math.abs(v):v>0?"+"+v:String(v));
 put(g,"text",{x:417,y:370,"text-anchor":"middle"},"Local x (µm) · not wafer-scale");
}
function report(s){const ready=!!s?.receipt,r=ready?machine.diagnostic:null;const c=$("local-map"),ctx=c.getContext("2d");ctx.clearRect(0,0,c.width,c.height);
 if(r){const im=ctx.createImageData(r.grid.nx,r.grid.ny),max=Math.max(1,r.summary.maxDepthNm);for(let i=0;i<r.depthNm.length;i++){const u=r.depthNm[i]/max,lo=[52,61,64],hi=[220,189,124];for(let k=0;k<3;k++)im.data[i*4+k]=Math.round(lo[k]+(hi[k]-lo[k])*u);im.data[i*4+3]=255}ctx.putImageData(im,0,0)}
 $("map-wrap").hidden=!ready;$("outcome").textContent=!s?"No durable state recovered; no receipt.":ready?"Pinned simulated local strip · physical r0 unchanged":"No analytical receipt yet";
 fillDL($("report"),r?[["Witness",r.sampleId+" / physical r0"],["Numerical revision only",r.revision],["Domain","100 × 50 µm local strip; 101 × 51 cells"],["Center depth",fmt(r.summary.centerDepthNm)+" nm"],["Protected edge depth",fmt(r.summary.edgeDepthNm)+" nm"],["Protected mask",fmt(r.summary.protectedMaskNm)+" nm"],["Center remaining layers",r.summary.centerRemainingNm.map(v=>fmt(v)+" nm").join(" / ")],["Breakthrough",r.summary.breakthrough?"Yes":"No"],["Provenance","Pinned source calculation; not metrology"]]:[]);
 graph(r);
}
function refresh(updateModel=true,animateModel=true){
 if(!session)return;const e=session.recoveredEnvelope,s=e?.state;$("reference-only").hidden=!!s;
 if(!s){clearPair();holdCanvas(true);disable();$("sample").textContent="Unknown saved wafer";$("custody").textContent=$("hoist").textContent=$("revision").textContent="Unknown saved state";$("pair-status").textContent="No recovered state or writer";$("journal").replaceChildren();$("journal-count").textContent="Unreadable record";$("record-status").textContent=session.corrupt?"Original damaged text retained. Export before explicit repair.":"No durable state recovered; reload after storage is available.";$("export").disabled=!session.canExport;$("export").textContent=session.corrupt?"Export damaged raw (exact UTF-16LE)":"Export unavailable";$("repair-btn").hidden=!session.corrupt;$("repair-btn").disabled=!session.canRepair;report(null);const ok=rig?.setState(null,false);if(canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);return true}
 $("sample").textContent=s.specimen.sampleId+" / physical r0";$("custody").textContent=s.custody==="stage"?"Source platen datum":"Staging support";$("hoist").textContent=s.hoistOpen?"Open dry access":"Closed dry access";$("revision").textContent=s.receipt?"Physical r0 / numerical r0-rie1":"Physical r0 / no receipt";
 const w=session.writable&&!s.held,buttons={"pair-a":w,"pair-b":w,"pair-abort":!!pairIntent,load:w&&s.hoistOpen&&s.custody==="tray",return:w&&s.hoistOpen&&s.custody==="stage",checkpoint:w&&!s.hoistOpen&&s.custody==="stage"&&!s.receipt,hold:session.writable&&!s.held,release:session.writable&&s.held};
 for(const b of document.querySelectorAll("[data-act]"))b.disabled=!buttons[b.dataset.act];
 $("pair-status").textContent=s.held?"Dry display held":!session.writable?"Inspection only":pairIntent?"Dry "+pairIntent.side.toUpperCase()+" selected; choose the other teaching control. No record yet.":"Choose both distinct dry controls for one access motion; not an OEM control map.";
 $("export").disabled=!session.canExport;$("export").textContent="Export session";$("repair-btn").hidden=true;$("repair-btn").disabled=true;$("import-btn").disabled=!session.canImport;$("new-btn").disabled=!session.canImport;
 $("export-result").disabled=$("export-receipt").disabled=!s.receipt||!terminal(s)||!session.canExport;
 $("journal-count").textContent=e.journal.length+" / "+JOURNAL_MAX+" events";$("record-status").textContent=session.canImport?"Parked record; replacement only after explicit consent.":"Ordered terminal recovery reserve: "+recoveryCost(s)+" events. Return and close before replacement.";
 $("journal").replaceChildren(...e.journal.map(v=>{const li=document.createElement("li");li.textContent=String(v.seq).padStart(3,"0")+" / "+v.type;return li}));$("journal").scrollTop=$("journal").scrollHeight;
 const held=$("instrument").dataset.unrecoveredGraphics==="held",ok=drawRecoveredState(rig,s,{updateModel,held,animateModel});if(held&&canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);report(s);return ok!==false;
}
function motionFault(info){clearPair();if(!session)return;if(!info.recovered){session.lose();relinquish();authority("Canonical graphics unavailable; writer released. Reload required.")}else refresh(false);show(info.recovered?"Dry motion interrupted; saved canonical pose restored, motion not verified.":"Saved journal retained; renderer unavailable and writer released.")}
function safeReady(){if(session&&rig&&!rig.contextReady){session.lose();relinquish();authority("Renderer unavailable; writer released.");return false}if(!session?.writable){show("Read-only: no current writer.");return false}return true}
function act(type,from="operator",payload=null){
 clearPair();if(!safeReady())return;if(rig.busy&&type!=="hold"){show("Wait for dry display motion to settle.");refresh(false);return}
 try{session.act(type,payload);lastInput=from;if(!refresh())return;show(type==="checkpoint"?"Pinned local-strip calculation identified; physical wafer remains r0.":"Recorded "+type+" · "+from)}
 catch(err){storageHold();show(err.message);refresh(false);if(!session.writable)$("authority").textContent=session.error||"Read-only"}
}
function pair(side,from){if(!safeReady())return;if(rig.busy||session.recoveredEnvelope?.state.held){clearPair();show("Wait for dry display or release hold.");refresh(false);return}
 try{const prior=pairIntent,next=pairStep(prior,side,from,session.recoveredEnvelope,session.export());pairIntent=next.pending;
 if(!next.complete){show(prior?"Select the distinct other dry control.":"First dry control selected; no durable action.");refresh(false);return}
 act("hoist",next.complete.from,next.complete.payload)}
 catch(err){clearPair();storageHold();show(err.message);refresh(false)}
}
function control(action,source="operator"){if(action==="pair-a"||action==="pair-b")pair(action.slice(-1),source==="operator"?action:source);else if(action==="pair-abort"){clearPair();show("Dry pairing canceled; no durable action.");refresh(false)}else if(action==="wafer")act(session?.recoveredEnvelope?.state.custody==="stage"?"return":"load",source);else if(action.startsWith("inspect")){clearPair();show("Source part "+source+" · inspection only; no physical control mapping.");refresh(false)}else act(action,source)}
async function startup(){
 const dir="/equipment-assets/04-01/",files={model:[dir+"instrument.gltf",SOURCE.model],modelSource:[dir+"model-source.json",SOURCE.modelSource],solver:["./solver.mjs",SOURCE.solver],result:[dir+"example-result.json",SOURCE.result],verification:[dir+"verification.json",SOURCE.verification],photo:["/equipment-reference/crystal-palace/04-01-oxford-plasmapro-80-rie-nist.webp",SOURCE.photo]};
 const assets=Object.fromEntries(await Promise.all(Object.entries(files).map(async([n,[url,sha]])=>[n,await verified(url,sha)])));
 const M=await verifiedModule(assets.solver,SOURCE.solver),j=name=>JSON.parse(decoder.decode(assets[name]));sourceOutputBytes=assets.result;machine=makeStation(M,j("result"));
 if(j("modelSource").hoist?.liftM!==.16||j("modelSource").hoist?.rotationDeg!==-90||!j("verification").rows.every(r=>r.pass===true))throw Error("Original source description changed");
 await document.fonts.ready;for(const type of ["webglcontextlost","webglcontextrestored"])$("instrument").addEventListener(type,blockSyntheticContextEvent,true);rig=createRig($("instrument"),makeGeometry(assets.model),control,motionFault);theme(document.documentElement.dataset.theme);if(!rig.contextReady)throw Error("WebGL context unavailable before writer lease");
 session=storeSession(machine,{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});if(!rig.setState(session.recoveredEnvelope?.state??null,false))throw Error("Initial canonical display refused");
 lease=createLeaseSlot(session,()=>!departed&&!session.storageFault&&rig.contextReady,authority);
 const contexts=createContextLifecycle({
  isLost:()=>$("instrument").getContext("webgl2").isContextLost(),
  onLost:()=>{clearPair();session.lose();rig.lose();relinquish();authority("WebGL context lost; writer released.")},
  onRestored:async()=>{try{
   // Validate storage BEFORE any recovered redraw or reacquisition. A peer
   // mutation while the writer was absent must not be adopted silently.
   const exact=session.restore();if(!exact)refresh(false);
   rig.restore();if(!rig.contextReady)throw Error("Canonical graphics unavailable");
   if(!exact||session.storageFault){authority(session.error);return}
   await lease.acquire();authority(session.error||"Context restored; "+(session.writable?"writer ready":"inspection only"))
  }catch(e){session.lose();relinquish();authority("Context recovery refused: "+e.message)}}
 });
 $("instrument").addEventListener("webglcontextlost",contexts.lost);
 $("instrument").addEventListener("webglcontextrestored",contexts.restored);
 addEventListener("storage",e=>{if(e.isTrusted!==true)return;let relevant=false;try{relevant=isLocalStorageMutation(e,localStorage)}catch{relevant=e.isTrusted===true&&(e.key===KEY||e.key===null)}if(relevant){session.external();relinquish();authority(session.error)}});
 addEventListener("pagehide",()=>{departed=true;session.lose();relinquish();consent.abort()});
 await lease.acquire();refresh(false);$("supplied").textContent="Exact original source input, solver and 101 × 51 result replay verified, no process qualification.";
 show(session.writable?"Verified fixed dry source and original numerical fixture. Ready.":session.error||"Inspection only.");
 Object.defineProperty(window,"rieInspection",{value:Object.freeze({snapshot:()=>JSON.parse(JSON.stringify(session.recoveredEnvelope)),metrics:()=>rig.metrics(),project:(n,l)=>rig.project(n,l),lastInput:()=>lastInput,writable:()=>session.writable,busy:()=>rig.busy,corrupt:()=>session.corrupt,canExport:()=>session.canExport,canImport:()=>session.canImport,canRepair:()=>session.canRepair,paired:()=>pairIntent?.side??null}),writable:false,configurable:false});
}
for(const b of document.querySelectorAll("[data-act]"))b.addEventListener("click",e=>{if(e.isTrusted)control(b.dataset.act)});
for(const b of document.querySelectorAll("[data-pose]"))b.addEventListener("click",e=>{if(e.isTrusted)rig?.pose(b.dataset.pose)});
function theme(v){document.documentElement.dataset.theme=v;$("theme").textContent=v==="dark"?"Light theme":"Dark theme";rig?.theme(v)}
theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="dark"?"light":"dark")});
function download(data,name,type="application/json"){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
$("export").addEventListener("click",e=>{if(!e.isTrusted||!session)return;try{const raw=session.export();download(session.corrupt?forensicBytes(raw):raw,session.corrupt?"rie-damaged.utf16le.bin":"rie-session.json",session.corrupt?"application/octet-stream":"application/json")}catch(err){storageHold();authority(err.message);show(err.message)}});
$("export-result").addEventListener("click",e=>{if(!e.isTrusted||!session?.recoveredEnvelope)return;try{session.export();const s=session.recoveredEnvelope.state;if(!terminal(s)||!s.receipt)throw Error("Return and close before source result export");download(sourceOutputBytes,"rie-original-local-strip.json")}catch(err){storageHold();authority(err.message);show(err.message)}});
$("export-receipt").addEventListener("click",e=>{if(!e.isTrusted||!session?.recoveredEnvelope)return;try{session.export();const s=session.recoveredEnvelope.state;if(!terminal(s)||!s.receipt)throw Error("Park witness before receipt export");download(JSON.stringify({schema:"bts.dry-rie-receipt.v1",sourceStation:"04-01",...s.receipt,sourceFingerprints:SOURCE,flags:s.flags}),"rie-dry-receipt.json")}catch(err){storageHold();authority(err.message);show(err.message)}});
async function replaceRecord(file,repair=false,newWitness=false){
 if(!session||pending){show("Another import is pending; original record retained.");return}if(!rig.contextReady||rig.busy){show("Replacement refused while graphics unavailable or moving.");return}
 clearPair();refresh(false);pending=true;const focus=document.activeElement;
 try{const token=session.beginImport(repair);show("Reading and validating exact record…");const raw=newWitness?JSON.stringify(machine.make()):await file.text();
 const ready=()=>rig.contextReady&&!rig.busy&&!departed;const prepared=session.prepareImport(token,raw,{contextReady:ready});const confirmed=await consent.ask(repair,newWitness);
 if(!confirmed){show("Replacement canceled; original retained.");focus?.focus();return}
 session.commitImport(prepared,{confirmed:true,contextReady:ready});if(!refresh(true,false))throw Error("Canonical view unavailable after saved replacement");show(repair?"Damaged record repaired after explicit validation.":newWitness?"New dry witness started.":"Session restored after explicit consent and exact replay.");$("event").focus();}
 catch(err){storageHold();authority(session.error||"Replacement refused.");show((repair?"Repair refused: ":"Import refused: ")+err.message);focus?.focus()}
 finally{pending=false;$("import-file").value="";$("repair-file").value=""}
}
$("import-btn").addEventListener("click",e=>{if(e.isTrusted)$("import-file").click()});$("repair-btn").addEventListener("click",e=>{if(e.isTrusted)$("repair-file").click()});
$("import-file").addEventListener("change",e=>{if(e.target.files.length)replaceRecord(e.target.files[0])});$("repair-file").addEventListener("change",e=>{if(e.target.files.length)replaceRecord(e.target.files[0],true)});
$("new-btn").addEventListener("click",e=>{if(e.isTrusted)replaceRecord(null,false,true)});
disable();startup().catch(err=>{relinquish();disable();holdCanvas(true);$("authority").textContent="Inspection unavailable: "+err.message;show("Exact source or runtime verification failed.")});
