import {SOURCE,CHANNELS,PORTS,ID,FIELDS,makeStation,terminal,recoveryCost,JOURNAL_MAX,excerpt} from "./state.mjs";
import {verified,verifiedModule,storeSession,createLeaseSlot,createContextLifecycle,installContextGate,KEY,forensicBytes,isLocalStorageMutation,canRevealHeldCanvas} from "./session.mjs";
import {createRig} from "./rig.mjs";
import {createReplacementConsent} from "./consent.mjs";
import {REFERENCE_FILES,verifyReferenceSet,runtimeDiagnostic} from "./runtime-profile.mjs";
const $=id=>document.getElementById(id),decoder=new TextDecoder(),NS="http://www.w3.org/2000/svg";
let M,machine,session,rig,lease,departed=false,lastInput=null,lastHit=null,pending=false,references=null,diagnosticExportPending=false,diagnosticReport=null,unknownPresentation=false,unknownStatusKind=null;
const consent=createReplacementConsent({dialog:$("replacement-consent"),title:$("replacement-consent-title"),message:$("replacement-consent-message"),cancel:$("replacement-cancel"),accept:$("replacement-confirm")});
const show=msg=>$("event").textContent=msg;
function relinquish(){lease?.release()}
function storageHold(){if(session?.storageFault)relinquish()}
function authority(msg){$("authority").textContent=session?.error||msg;refresh(false)}
const controlsSelector="[data-act],[data-field],#clock,#duration,#apply-clock,#export,#import-btn,#repair-btn,#new-btn,#export-waveform,#export-reference,#export-reference-ch2";
function disable(){for(const e of document.querySelectorAll(controlsSelector))e.disabled=true}
function holdCanvas(held){const c=$("instrument");c.dataset.unrecoveredGraphics=held?"held":"clear";c.inert=held;if(held)c.setAttribute("aria-hidden","true");else c.removeAttribute("aria-hidden");$("graphics-held").hidden=!held}
function fillDL(el,rows){el.replaceChildren(...rows.flatMap(([a,b])=>{const d=document.createElement("dt"),v=document.createElement("dd");d.textContent=a;v.textContent=String(b);return[d,v]}))}
function fmt(x,d=5){return Number.isFinite(x)?String(Number(x.toFixed(d))):"Unknown"}
function ohm(v){return v===null?"High Z":fmt(v)+" Ω"}
function put(g,t,a={},text){const e=document.createElementNS(NS,t);for(const [k,v] of Object.entries(a))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;g.append(e);return e}
function graph(r){
 const g=$("trace");g.replaceChildren();$("trace-legend").replaceChildren();put(g,"rect",{width:800,height:430,class:"section-bg"});put(g,"text",{x:23,y:32,class:"label"},"Recomputed source excerpt");put(g,"text",{x:763,y:32,"text-anchor":"end"},"Modeled load (V)");
 const data=r?.channels?.length?excerpt(r):null;if(!data){put(g,"text",{x:23,y:80},"No captured waveform");return}
 const x=i=>100+642*i/data.end,y=v=>78+270*(data.bound-v)/(2*data.bound),defs=put(g,"defs"),cp=put(defs,"clipPath",{id:"captured-clip"});put(cp,"rect",{x:100,y:78,width:642,height:270});
 for(let i=0;i<=8;i++)put(g,"line",{x1:100+642*i/8,x2:100+642*i/8,y1:78,y2:348,class:"axis"});
 for(let i=0;i<=4;i++)put(g,"line",{x1:100,x2:742,y1:78+270*i/4,y2:78+270*i/4,class:"axis"});
 for(const v of [data.bound,0,-data.bound])put(g,"text",{x:88,y:y(v)+6,"text-anchor":"end"},v<0?"−"+fmt(-v):v>0?"+"+fmt(v):"0");
 for(const v of [0,.5,1])put(g,"text",{x:100+642*v,y:379,"text-anchor":"middle"},fmt(data.windowS*1000*v));
 put(g,"text",{x:421,y:414,"text-anchor":"middle"},"Time from start (ms)");
 for(const c of r.channels){put(g,"polyline",{points:data.indices.map(i=>x(i)+","+y(c.samples[i])).join(" "),class:"trace "+c.id.toLowerCase(),"clip-path":"url(#captured-clip)"});const row=document.createElement("span"),sw=document.createElement("i");sw.className=c.id.toLowerCase();row.append(sw,document.createTextNode(c.id+" · "+PORTS[c.id]));$("trace-legend").append(row)}
}
function report(s){
 diagnosticReport=null;
 $("runtime-profile").textContent=machine?"Verified current startup witness: "+machine.profile.label+(s?.receipt?". Recomputed captured inputs in this profile; original capture engine is not stored.":". No runtime capture recomputed."):"No verified runtime witness profile.";
 if(!s?.receipt){$("outcome").textContent=s?"No captured source record":"No durable state recovered; no waveform";fillDL($("report"),[]);graph(null);return true}
 try{
  const r=machine.report(s);diagnosticReport=r;const data=excerpt(r);$("outcome").textContent="Recomputed "+r.channels.map(c=>c.id).join(" + ")+" · non-authoritative mathematical output";
  const rows=[["Source ID / revision",r.sampleId+" / "+r.revision],["Sample count per channel",r.channels[0].samples.length],["Sample interval",fmt(r.dtS*1e6,6)+" µs"],["Full record",fmt(r.channels[0].samples.length*r.dtS*1000)+" ms"],["Visible excerpt",fmt(data.windowS*1000)+" ms"],["Modeled source series impedance",r.sourceOhms+" Ω"]];
  for(const c of r.channels){const p=c.parameterSnapshot,v=c.metrics,k=c.id;rows.push([k+" / typed source port",PORTS[k]],[k+" function / nominal frequency",p.function+" / "+(v.nominalFrequencyHz===null?"DC":fmt(v.nominalFrequencyHz)+" Hz")],[k+" reference / modeled load",ohm(p.referenceOhms)+" / "+ohm(p.loadOhms)],[k+" display convention",fmt(p.amplitudeVpp)+" Vpp"],[k+" predicted load span",fmt(v.theoreticalVpp)+" Vpp"],[k+" sampled span",fmt(v.sampledVpp)+" Vpp"],[k+" mean / RMS",fmt(v.meanV)+" / "+fmt(v.rmsV)+" V"],[k+" ideal average load power",fmt(v.powerW*1000,6)+" mW"],[k+" ideal rising midpoint events",c.events.length])}
  fillDL($("report"),rows);graph(r);return true
 }catch(e){$("outcome").textContent="Captured source no longer replays; writer released";fillDL($("report"),[]);graph(null);session.lose();relinquish();disable();$("authority").textContent="Diagnostic replay failure; writer released.";show(e.message);return false}
}
function checkVisibleRecord(){if(!session||!session.canExport)return true;if(session.verifyCurrent())return true;holdCanvas(true);relinquish();return false}
function observeLive(){const exact=checkVisibleRecord();if(!exact||(!session.recoveredEnvelope&&!unknownPresentation))authority(session.error||"No durable state recovered");return session.canExport}
function observedKnown(){return observeLive()&&session.recoveredEnvelope!==null}
function beforeDraw(shown){if(!checkVisibleRecord()){queueMicrotask(()=>{if(!unknownPresentation)authority(session.error)});return false}return !session||!shown||session.recoveredEnvelope!==null}
function currentUnknownStatus(corrupt){return corrupt?"Current saved record damaged; no recovered outputs or waveform. Export original text before explicit repair.":"Current saved state unavailable; no recovered outputs or waveform. Reload required."}
function markUnknownPresentation(){const kind=session.corrupt?"damaged":"unavailable";if(!unknownPresentation||unknownStatusKind!==kind)show(currentUnknownStatus(session.corrupt));unknownPresentation=true;unknownStatusKind=kind;lastHit=null;lastInput=null}
function refresh(updateModel=true,animateModel=true,pressedName=null){
 if(!session)return;if(!checkVisibleRecord())$("authority").textContent=session.error;const e=session.recoveredEnvelope,s=e?.state;$("reference-only").hidden=!!s;
 if(!s){markUnknownPresentation();holdCanvas(true);disable();for(const el of document.querySelectorAll("[data-field],#clock,#duration"))el.value="";
  for(const id of ["power-state","focus-state","enabled-state","preview-state","channel-CH1","channel-CH2","grid-status"])$(id).textContent="Unknown saved state";
  $("source-hit").textContent="No recovered control or named port selection";$("journal").replaceChildren();$("journal-count").textContent="Unreadable record";$("record-status").textContent=session.corrupt?"Original damaged text retained. Export before explicit repair.":"No durable state recovered; reload required.";
  $("export").disabled=!session.canExport;$("export").textContent=session.corrupt?"Export damaged raw (exact UTF-16LE)":"Export unavailable";$("repair-btn").hidden=!session.corrupt;$("repair-btn").disabled=!session.canRepair;report(null);
  const ok=rig?.setState(null,null,null,false);if(canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);return true}
 unknownPresentation=false;unknownStatusKind=null;const p=machine.preview(s),r=p.ok?p.result:null,views=machine.views(s),w=session.writable,enabled=CHANNELS.filter(k=>s.channels[k].enabled);
 $("power-state").textContent=s.powered?"Virtual on":"Standby";$("focus-state").textContent=s.focus+" / "+PORTS[s.focus];$("enabled-state").textContent=enabled.join(" + ")||"None";$("preview-state").textContent=s.powered?(p.ok?r.channels.map(c=>c.id).join(" + ")+" · modeled":p.message):"Standby";
 for(const el of document.querySelectorAll("[data-field]")){const k=el.dataset.channel,f=el.dataset.field,v=Object.hasOwn(views[k],f)?views[k][f]:s.channels[k][f];el.value=String(v);el.disabled=!w||!s.powered}
 for(const k of CHANNELS)$("channel-"+k).textContent=s.channels[k].enabled?"Virtual ON · "+fmt(views[k].actualVpp)+" Vpp modeled"+(s.channels[k].function==="dc"?" (DC)":""):"Virtual OFF · no output samples";
 for(const b of document.querySelectorAll("[data-act]")){const a=b.dataset.act;b.disabled=!w||(a==="power"?false:a==="reference"?enabled.length>0:a.startsWith("focus-")?!s.powered||a.endsWith(s.focus):!s.powered)}
 $("clock").value=String(s.clockHz);$("duration").value=String(s.durationS);$("clock").disabled=$("duration").disabled=$("apply-clock").disabled=!w||!s.powered;
 $("grid-status").textContent=String(Math.round(s.clockHz*s.durationS))+" modeled samples/channel · "+fmt(s.durationS*1000)+" ms · "+fmt(1e6/s.clockHz)+" µs/sample";
 $("export").disabled=!session.canExport;$("export").textContent="Export session";$("repair-btn").hidden=true;$("repair-btn").disabled=true;$("import-btn").disabled=$("new-btn").disabled=!session.canImport;
 $("journal-count").textContent=e.journal.length+" / "+JOURNAL_MAX+" events";$("record-status").textContent=session.canImport?"Parked record; replacement only after explicit consent.":"Terminal recovery reserve: "+recoveryCost(s)+" events. Disable virtual outputs and switch off before replacement.";
 $("journal").replaceChildren(...e.journal.map(v=>{const li=document.createElement("li");li.textContent=String(v.seq).padStart(3,"0")+" / "+v.type;return li}));$("journal").scrollTop=$("journal").scrollHeight;
 const held=$("instrument").dataset.unrecoveredGraphics==="held",ok=updateModel||held?rig?.setState(s,r,views,updateModel&&animateModel&&!held,pressedName):true;
 if(held&&canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);const reportOk=report(s);
 $("export-reference").disabled=$("export-reference-ch2").disabled=!references;$("export-waveform").disabled=!reportOk||!session.canExport||!terminal(s)||!diagnosticReport||diagnosticExportPending;
 return ok!==false&&reportOk
}
function safeReady(){if(session&&!checkVisibleRecord()){authority(session.error);return false}if(session&&rig&&!rig.contextReady){session.lose();relinquish();authority("Renderer unavailable; writer released.");return false}if(!session?.writable){show("Read-only: no current writer.");return false}return true}
function motionFault(info){if(!session)return;if(!info.recovered){session.lose();relinquish();authority("Canonical graphics unavailable; writer released. Reload required.")}else refresh(false);show(info.recovered?"Dry control motion interrupted; exact canonical pose restored, motion not verified.":"Saved journal retained; renderer unavailable and writer released.")}
function act(type,p=null,from="operator",pressedName=null){
 if(!safeReady())return;if(rig.busy){show("Wait for dry source control movement to settle.");refresh(false);return}
 try{session.act(type,p);lastInput=from;if(!refresh(true,true,pressedName))return;show(type==="capture"?"Modeled waveform captured; no physical output.":type==="reference"?"Exact original reference settings loaded; virtual outputs remain disabled.":"Recorded "+type+" · "+from)}
 catch(err){storageHold();show(err.message);refresh(false);if(!session.writable)$("authority").textContent=session.error||"Read-only"}
}
function sourceInput(hit){
 if(!safeReady())return;lastHit=JSON.parse(JSON.stringify(hit));const a=hit.action,s=session.recoveredEnvelope.state,from="source "+hit.node;$("source-hit").textContent="Actual source hit: "+hit.node+" ("+hit.source+")";
 if(a.action==="inspect"){show(a.label);return}
 if(a.action==="port"){show(a.label);if(s.powered&&s.focus!==a.channel)act("focus",a.channel,from);return}
 if(a.action==="focus"){if(s.focus===a.channel){show("Named "+a.channel+" already focused");return}act("focus",a.channel,from,hit.node);return}
 if(a.action==="waveform"||a.action==="cycle-waveform"){const wave=["sine","square","triangle","dc"],value=a.action==="waveform"?a.value:wave[(wave.indexOf(s.channels[s.focus].function)+1)%wave.length];act("set",{channelId:s.focus,field:"function",value},from,hit.node);return}
 if(a.action==="toggle"){act("toggle",a.channel,from,hit.node);return}
 if(a.action==="step"){act("step",{channelId:s.focus,direction:a.direction},from,hit.node);return}
 act(a.action,null,from,hit.node)
}
function setupControls(){
 for(const el of document.querySelectorAll("select[data-field]")){
  const f=el.dataset.field,opts=f==="function"?["sine","square","triangle","dc"]:f==="referenceOhms"?[50,75,100,1000,10000,null]:[50,75,100,1000,10000,1000000,null];
  el.replaceChildren(...opts.map(v=>new Option(f==="function"?v:ohm(v),String(v))))
 }
}
async function startup(){
 const d="/equipment/09-06/",files={model:[d+"33622a.glb",SOURCE.model],solver:["./solver.mjs",SOURCE.solver],example:[REFERENCE_FILES.archiveCH1.file,REFERENCE_FILES.archiveCH1.sha256],archiveCH2:[REFERENCE_FILES.archiveCH2.file,REFERENCE_FILES.archiveCH2.sha256],observedChrome:[REFERENCE_FILES.observedChrome.file,REFERENCE_FILES.observedChrome.sha256],verify:[d+"verification.json",SOURCE.verification],bindings:[d+"interaction.json",SOURCE.bindings],contract:[d+"waveform-schema.json",SOURCE.contract],sourceFront:[d+"front-view.webp",SOURCE.sourceFront],sourceDetail:[d+"front-detail.webp",SOURCE.sourceDetail],sourceRear:[d+"rear-view.webp",SOURCE.sourceRear]};
 const assets=Object.fromEntries(await Promise.all(Object.entries(files).map(async([n,[url,sha]])=>[n,await verified(url,sha)])));
 M=await verifiedModule(assets.solver,SOURCE.solver);const j=n=>JSON.parse(decoder.decode(assets[n]));
 const fixed=await verifyReferenceSet({archiveCH1:assets.example,archiveCH2:assets.archiveCH2,observedChrome:assets.observedChrome});machine=makeStation(M,fixed);references=fixed;
 const v=j("verify"),b=j("bindings"),c=j("contract");if(v.rows.length!==10||!v.rows.every(r=>r.pass===true)||b.controls.length!==5||b.deviceId!=="09-06"||c.properties.schema.const!=="bts.analog-waveform.v1")throw Error("Original source verification/contract changed");
 for(const row of v.rows){const tr=document.createElement("tr");for(const a of [row.id,row.expected,row.actual,row.unit]){const td=document.createElement("td");td.textContent=typeof a==="number"?fmt(a,12):String(a);tr.append(td)}$("verification").append(tr)}
 setupControls();await document.fonts.ready;const contextGate=installContextGate($("instrument"),()=>rig?$("instrument").getContext("webgl2"):null);rig=createRig($("instrument"),assets.model,sourceInput,motionFault,beforeDraw);theme(document.documentElement.dataset.theme);if(!rig.contextReady)throw Error("WebGL unavailable before authority");
 session=storeSession(machine,{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});if(!refresh(true,false))throw Error("Initial canonical display refused");
 lease=createLeaseSlot(session,()=>!departed&&!session.storageFault&&rig.contextReady,authority);
 const contexts=createContextLifecycle({isLost:()=>$("instrument").getContext("webgl2").isContextLost(),onLost:()=>{session.lose();rig.lose();relinquish();authority("WebGL context lost; writer released.")},onRestored:async()=>{try{const exact=session.restore();if(!exact)refresh(false);rig.restore();if(!rig.contextReady)throw Error("Canonical graphics unavailable");if(!exact||session.storageFault){authority(session.error);return}await lease.acquire();authority(session.error||"Context restored; "+(session.writable?"writer ready":"inspection only"))}catch(e){session.lose();relinquish();authority("Context recovery refused: "+e.message)}}});
 $("instrument").addEventListener("webglcontextlost",e=>{if(contextGate.accepted(e))contexts.lost(e)});$("instrument").addEventListener("webglcontextrestored",e=>{if(contextGate.accepted(e))contexts.restored(e)});
 addEventListener("storage",e=>{if(e.isTrusted!==true)return;let relevant=false;try{relevant=isLocalStorageMutation(e,localStorage)}catch{relevant=e.isTrusted===true&&(e.key===KEY||e.key===null)}if(relevant){session.external();relinquish();authority(session.error)}});
 addEventListener("pagehide",e=>{if(e.isTrusted!==true)return;departed=true;session.lose();relinquish();consent.abort()});await lease.acquire();refresh(false);
 show(session.writable?"Exact source, fixed waveform and ten original cases verified.":session.recoveredEnvelope?"Inspection only.":currentUnknownStatus(session.corrupt));
 Object.defineProperty(window,"generatorInspection",{value:Object.freeze({snapshot:()=>observedKnown()?JSON.parse(JSON.stringify(session.recoveredEnvelope)):null,metrics:()=>{observeLive();return rig.metrics()},project:(n,l)=>observedKnown()?rig.project(n,l):null,lastHit:()=>observedKnown()?lastHit:null,lastInput:()=>observedKnown()?lastInput:null,writable:()=>observedKnown()&&session.writable,busy:()=>observedKnown()&&rig.busy,corrupt:()=>observeLive()&&session.corrupt,canExport:()=>observeLive(),canImport:()=>observedKnown()&&session.canImport,canRepair:()=>observeLive()&&session.canRepair,preview:()=>observedKnown()?machine.preview(session.recoveredEnvelope.state):null,receipt:()=>observedKnown()?session.recoveredEnvelope.state.receipt:null,report:()=>observedKnown()?machine.report(session.recoveredEnvelope.state):null,profile:()=>observedKnown()?machine.profile:null}),writable:false,configurable:false});
}
for(const b of document.querySelectorAll("[data-act]"))b.addEventListener("click",e=>{if(!e.isTrusted)return;const a=b.dataset.act;if(a.startsWith("focus-"))act("focus",a.slice(6));else if(a.startsWith("toggle-"))act("toggle",a.slice(7));else if(a==="step-plus"||a==="step-minus"){if(!session?.recoveredEnvelope)return;act("step",{channelId:session.recoveredEnvelope.state.focus,direction:a==="step-plus"?1:-1})}else act(a)});
for(const el of document.querySelectorAll("[data-field]"))el.addEventListener("change",e=>{if(!e.isTrusted)return;const f=el.dataset.field;if(el.value===""){show("Enter a modeled control value.");refresh(false);return}
 const value=f==="function"?el.value:el.value==="null"?null:Number(el.value);act("set",{channelId:el.dataset.channel,field:f,value})});
$("apply-clock").addEventListener("click",e=>{if(e.isTrusted)act("clock",{clockHz:$("clock").valueAsNumber,durationS:$("duration").valueAsNumber})});
for(const b of document.querySelectorAll("[data-pose]"))b.addEventListener("click",e=>{if(e.isTrusted)rig?.pose(b.dataset.pose)});
function theme(v){document.documentElement.dataset.theme=v;$("theme").textContent=v==="dark"?"Light theme":"Dark theme";rig?.theme(v)}
theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="dark"?"light":"dark")});
function download(data,name,type="application/json"){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
$("export").addEventListener("click",e=>{if(!e.isTrusted||!session)return;try{const raw=session.export();download(session.corrupt?forensicBytes(raw):raw,session.corrupt?"generator-damaged.utf16le.bin":"generator-session.json",session.corrupt?"application/octet-stream":"application/json")}catch(err){storageHold();authority(err.message);show(err.message)}});
for(const [id,k] of [["export-reference","archiveCH1"],["export-reference-ch2","archiveCH2"]])$(id).addEventListener("click",e=>{if(!e.isTrusted||!references||!observedKnown())return;download(references[k].text,k==="archiveCH1"?"generator-archived-CH1-reference.json":"generator-archived-CH2-reference.json")});
$("export-waveform").addEventListener("click",async e=>{
 if(!e.isTrusted||diagnosticExportPending||!session?.recoveredEnvelope)return;
 diagnosticExportPending=true;$("export-waveform").disabled=true;
 try{
  const raw=session.export(),envelope=session.recoveredEnvelope,s=envelope.state;
  if(!terminal(s)||!s.receipt)throw Error("Park the virtual generator before exporting a runtime diagnostic");
  const result=machine.report(s),wrapper=await runtimeDiagnostic({M,result,receipt:s.receipt,profile:machine.profile,sourceFingerprints:SOURCE,flags:s.flags,runtimeIdentity:{userAgent:navigator.userAgent,platform:navigator.platform||"Unreported platform"}});
  // Digests are asynchronous. Never download a previous record after live
  // authority/custody changed; exact known raw and envelope identity are required.
  if(departed||session.export()!==raw||session.recoveredEnvelope!==envelope)throw Error("Runtime diagnostic export canceled: saved record changed");
  download(JSON.stringify(wrapper)+"\n","generator-runtime-diagnostic.json");show("Runtime diagnostic downloaded; not an authoritative downstream waveform.");
 }catch(err){storageHold();authority(err.message);show(err.message)}finally{diagnosticExportPending=false;refresh(false)}
});
async function replaceRecord(file,repair=false,newWitness=false){
 if(!session||pending){show("Another import is pending; original record retained.");return}if(!rig.contextReady||rig.busy){show("Replacement refused while graphics unavailable or moving.");return}
 refresh(false);pending=true;const focus=document.activeElement;
 try{const token=session.beginImport(repair);show("Reading and validating exact record…");const raw=newWitness?JSON.stringify(machine.make()):await file.text(),ready=()=>rig.contextReady&&!rig.busy&&!departed;const p=session.prepareImport(token,raw,{contextReady:ready});const confirmed=await consent.ask(repair,newWitness);
 if(!confirmed){show("Replacement canceled; original retained.");focus?.focus();return}session.commitImport(p,{confirmed:true,contextReady:ready});if(!refresh(true,false))throw Error("Canonical view unavailable after saved replacement");show(repair?"Damaged record repaired after explicit validation.":newWitness?"New dry generator record started.":"Session restored after explicit consent and exact replay.");$("event").focus()}
 catch(err){storageHold();authority(session.error||"Replacement refused.");show((repair?"Repair refused: ":"Import refused: ")+err.message);focus?.focus()}
 finally{pending=false;$("import-file").value="";$("repair-file").value=""}
}
$("import-btn").addEventListener("click",e=>{if(e.isTrusted)$("import-file").click()});$("repair-btn").addEventListener("click",e=>{if(e.isTrusted)$("repair-file").click()});$("import-file").addEventListener("change",e=>{if(e.target.files.length)replaceRecord(e.target.files[0])});$("repair-file").addEventListener("change",e=>{if(e.target.files.length)replaceRecord(e.target.files[0],true)});$("new-btn").addEventListener("click",e=>{if(e.isTrusted)replaceRecord(null,false,true)});
disable();startup().catch(err=>{relinquish();disable();holdCanvas(true);$("authority").textContent="Inspection unavailable: "+err.message;show("Exact source or runtime verification failed.")});
