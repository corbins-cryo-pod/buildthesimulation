import {SOURCE,FIXTURES,makeStation,terminal,recoveryCost,JOURNAL_MAX} from "./state.mjs";
import {digest,verified,verifiedModule,storeSession,createLeaseSlot,createContextLifecycle,installContextGate,KEY,forensicBytes,isLocalStorageMutation,canRevealHeldCanvas} from "./session.mjs";
import {makeGeometry,createRig} from "./rig.mjs";
import {createReplacementConsent} from "./consent.mjs";
const $=id=>document.getElementById(id),decoder=new TextDecoder(),encoder=new TextEncoder(),NS="http://www.w3.org/2000/svg";
let M,machine,session,rig,lease,departed=false,lastInput="none",lastHit=null,pending=false,pendingWave=false,waveEpoch=0,sourceCalBytes=null,sourcePackets=null,diagnosticReport=null,unknownPresentation=false,unknownStatusKind=null,verifiedFileFixture=null;
const consent=createReplacementConsent({dialog:$("replacement-consent"),title:$("replacement-consent-title"),message:$("replacement-consent-message"),cancel:$("replacement-cancel"),accept:$("replacement-confirm")});
const show=msg=>$("event").textContent=msg;
const named=(v)=>FIXTURES[v]?.title??v;
function relinquish(){waveEpoch++;lease?.release()}
function storageHold(){if(session?.storageFault)relinquish()}
function authority(msg){$("authority").textContent=session?.error||msg;refresh(false)}
function disable(){for(const e of document.querySelectorAll("[data-act],[data-field],#fixture,#source-channel,#target,#assign,#load-waveform,#export,#import-btn,#repair-btn,#new-btn,#export-trace,#export-receipt,#export-reference"))e.disabled=true}
function holdCanvas(held){const c=$("instrument");c.dataset.unrecoveredGraphics=held?"held":"clear";c.inert=held;if(held)c.setAttribute("aria-hidden","true");else c.removeAttribute("aria-hidden");$("graphics-held").hidden=!held}
function fillDL(el,rows){el.replaceChildren(...rows.flatMap(([a,b])=>{const d=document.createElement("dt"),v=document.createElement("dd");d.textContent=a;v.textContent=String(b);return[d,v]}))}
function fmt(x,d=4){return Number.isFinite(x)?String(Number(x.toFixed(d))):"Unknown"}
function put(g,t,a={},text){const e=document.createElementNS(NS,t);for(const [k,v] of Object.entries(a))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;g.append(e);return e}
function graph(r){
 const g=$("trace");g.replaceChildren();put(g,"rect",{width:800,height:430,class:"section-bg"});put(g,"text",{x:23,y:32,class:"label"},"Captured A sweep");put(g,"text",{x:763,y:32,"text-anchor":"end"},"Deflection (div)");
 if(!r?.screen?.length){put(g,"text",{x:23,y:80},r?"No visible trace for this captured outcome":"No captured trace");return}
 const x=d=>82+66*d,y=d=>78+(4-d)*33.75,defs=put(g,"defs"),cp=put(defs,"clipPath",{id:"captured-clip"});put(cp,"rect",{x:82,y:78,width:660,height:270});
 for(let i=0;i<=10;i++)put(g,"line",{x1:x(i),x2:x(i),y1:78,y2:348,class:"axis"});
 for(let d=-4;d<=4;d++)put(g,"line",{x1:82,x2:742,y1:y(d),y2:y(d),class:"axis"});
 for(const d of [-4,0,4])put(g,"text",{x:72,y:y(d)+6,"text-anchor":"end"},d<0?"−"+Math.abs(d):d>0?"+"+d:"0");
 for(const d of [0,5,10])put(g,"text",{x:x(d),y:379,"text-anchor":"middle"},fmt(r.windowS*1000*d/10,5));
 put(g,"text",{x:412,y:414,"text-anchor":"middle"},"Time since sweep (ms)");
 put(g,"polyline",{points:r.screen.map(p=>x(p.spotXDiv)+","+y(p.spotYDiv)).join(" "),class:"trace","clip-path":"url(#captured-clip)"});
}
function sourceMeta(route){const f=FIXTURES[route.fixture];return f.title+" · "+route.sourceChannel+" → "+route.target}
function report(s){
 diagnosticReport=null;const r=s?.receipt;
 if(!r){$("outcome").textContent=s?"No captured A sweep":"No durable state recovered; no trace";fillDL($("report"),[]);graph(null);return true}
 try{const d=machine.report(s);diagnosticReport=d;$("outcome").textContent="Captured "+d.outcome+" · mathematical result, not measurement";
 const v=d.summary,rows=[["Virtual source",sourceMeta(r.route)],["Source ID / revision",r.source.sampleId+" / "+r.source.sourceRevision],["Source channel → port",r.source.sourceChannel+" → "+r.source.target],["Screen outcome",d.outcome],["BNC sensitivity",fmt(d.settings.voltsPerDivision)+" V/div"],["Tip equivalent",fmt(d.settings.tipVoltsPerDivision)+" V/div"],["Sweep scale",fmt(d.settings.msPerDivision)+" ms/div"],["Vertical coupling",d.settings.coupling],["Trigger level",fmt(d.settings.triggerLevelBncV)+" V"],["Trigger slope / mode",d.settings.slope+" / "+d.settings.mode],["Position",fmt(d.settings.positionDiv)+" div"],["Window",fmt(d.windowS*1000)+" ms"]];
 if(v)rows.push(["Predicted BNC span",fmt(v.inputBncVpp)+" Vpp"],["Predicted tip span",fmt(v.tipEquivalentVpp)+" Vpp"],["Predicted divisions",fmt(v.visibleDivisions)+" div"],["Predicted period",v.estimatedPeriodS===null?"Unknown":fmt(v.estimatedPeriodS*1000)+" ms"],["Screen clipped",v.clipped?"Yes":"No"]);
 fillDL($("report"),rows);graph(d);return true
 }catch(e){$("outcome").textContent="Captured source no longer replays; writer released";fillDL($("report"),[]);graph(null);session.lose();relinquish();disable();$("authority").textContent="Diagnostic replay failure; writer released.";show(e.message);return false}
}
function checkVisibleRecord(){if(!session||!session.canExport)return true;if(session.verifyCurrent())return true;holdCanvas(true);relinquish();return false}
function observeLive(){const exact=checkVisibleRecord();if(!exact||(!session.recoveredEnvelope&&!unknownPresentation))authority(session.error||"No durable state recovered");return session.canExport}
function observedKnown(){return observeLive()&&session.recoveredEnvelope!==null}
function beforeDraw(shown){if(!checkVisibleRecord()){queueMicrotask(()=>{if(!unknownPresentation)authority(session.error)});return false}return !session||!shown||session.recoveredEnvelope!==null}
function currentUnknownStatus(corrupt){return corrupt?"Current saved record damaged; no recovered scope settings or trace. Export original text before explicit repair.":"Current saved state unavailable; no recovered scope settings or trace. Reload required."}
function markUnknownPresentation(){const kind=session.corrupt?"damaged":"unavailable";if(!unknownPresentation||unknownStatusKind!==kind)show(currentUnknownStatus(session.corrupt));unknownPresentation=true;unknownStatusKind=kind;verifiedFileFixture=null}
function fixtureFileStatus(k){const f=FIXTURES[k];if(!f)return "Choose a fixed source fixture. Known fixture bytes only; unsupported or ambiguous packets refused.";return verifiedFileFixture===k?"Exact known "+f.id+" source file verified for selected "+f.title+". Choose explicit named source and destination.":"Selected fixture: "+f.title+". No new waveform file verified for this selection. Choose explicit named source and destination."}
function refresh(updateModel=true,animateModel=true){
 if(!session)return;if(!checkVisibleRecord())$("authority").textContent=session.error;const e=session.recoveredEnvelope,s=e?.state;$("reference-only").hidden=!!s;
 if(!s){markUnknownPresentation();lastHit=null;lastInput=null;holdCanvas(true);disable();for(const el of document.querySelectorAll("[data-field],#fixture,#source-channel,#target"))el.value="";$("source-file-status").textContent="No recovered source selection.";
 $("power-state").textContent=$("channel-state").textContent=$("route-state").textContent=$("trace-state").textContent=$("armed-state").textContent="Unknown saved state";$("source-hit").textContent="No recovered control or port selection";$("journal").replaceChildren();$("journal-count").textContent="Unreadable record";$("record-status").textContent=session.corrupt?"Original damaged text retained. Export before explicit repair.":"No durable state recovered; reload required.";$("export").disabled=!session.canExport;$("export").textContent=session.corrupt?"Export damaged raw (exact UTF-16LE)":"Export unavailable";$("repair-btn").hidden=!session.corrupt;$("repair-btn").disabled=!session.canRepair;report(null);const ok=rig?.setState(null,null,false);if(canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);return true}
 unknownPresentation=false;unknownStatusKind=null;const preview=machine.preview(s),result=preview.ok?preview.result:null,w=session.writable;
 $("power-state").textContent=s.power?"Virtual on":"Virtual off";$("channel-state").textContent=s.selected;$("route-state").textContent=s.route?sourceMeta(s.route):"No assigned source";$("trace-state").textContent=s.power?(result?.outcome??preview.message):"Standby";$("armed-state").textContent=s.armed?"SINGLE armed · virtual":"No single sweep armed";
 for(const el of document.querySelectorAll("[data-field]")){const q=el.dataset.target==="GLOBAL"?s.global:s.channels[el.dataset.target];el.value=String(q[el.dataset.field]);el.disabled=!w||!s.power}
 for(const b of document.querySelectorAll("[data-act]")){const a=b.dataset.act;b.disabled=!w||(a==="power"?false:a==="select-ch1"?s.selected==="CH1":a==="select-ch2"?s.selected==="CH2":a==="disconnect"?!s.route:!s.power)}
 $("fixture").disabled=$("source-channel").disabled=$("target").disabled=$("load-waveform").disabled=!w||pendingWave;$("assign").disabled=!w||pendingWave||!!s.route||!FIXTURES[$("fixture").value]||$("source-channel").value!==FIXTURES[$("fixture").value]?.id||!["CH1","CH2"].includes($("target").value);
 $("export").disabled=!session.canExport;$("export").textContent="Export session";$("repair-btn").hidden=true;$("repair-btn").disabled=true;$("import-btn").disabled=$("new-btn").disabled=!session.canImport;
 $("journal-count").textContent=e.journal.length+" / "+JOURNAL_MAX+" events";$("record-status").textContent=session.canImport?"Parked record; replacement only after explicit consent.":"Terminal recovery reserve: "+recoveryCost(s)+" events. Disconnect and switch off before replacement.";
 $("journal").replaceChildren(...e.journal.map(v=>{const li=document.createElement("li");li.textContent=String(v.seq).padStart(3,"0")+" / "+v.type;return li}));$("journal").scrollTop=$("journal").scrollHeight;
 const held=$("instrument").dataset.unrecoveredGraphics==="held",ok=updateModel||held?rig?.setState(s,result,updateModel&&animateModel&&!held):true;
 if(held&&canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);const reportOk=report(s);
 $("export-reference").disabled=!sourceCalBytes;$("export-trace").disabled=!reportOk||!session.canExport||!terminal(s)||!diagnosticReport?.screen?.length;$("export-receipt").disabled=!reportOk||!session.canExport||!terminal(s)||!s.receipt;return ok!==false&&reportOk
}
function safeReady(){if(session&&!checkVisibleRecord()){authority(session.error);return false}if(session&&rig&&!rig.contextReady){session.lose();relinquish();authority("Renderer unavailable; writer released.");return false}if(!session?.writable){show("Read-only: no current writer.");return false}return true}
function motionFault(info){if(!session)return;if(!info.recovered){session.lose();relinquish();authority("Canonical graphics unavailable; writer released. Reload required.")}else refresh(false);show(info.recovered?"Dry control animation interrupted; exact canonical pose restored, motion not verified.":"Saved journal retained; renderer unavailable and writer released.")}
function act(type,p=null,from="operator"){
 if(!safeReady())return;if(rig.busy){show("Wait for dry control movement to settle.");refresh(false);return}
 try{session.act(type,p);lastInput=from;waveEpoch++;if(!refresh())return;show(type==="route"?"Named virtual source assigned explicitly. No hardware connection.":type==="sweep"?"Modeled A sweep captured, not measured.":"Recorded "+type+" · "+from)}
 catch(err){storageHold();show(err.message);refresh(false);if(!session.writable)$("authority").textContent=session.error||"Read-only"}
}
function setFixture(k){if(verifiedFileFixture!==k)verifiedFileFixture=null;$("fixture").value=k;$("source-channel").replaceChildren(new Option("Choose a source channel",""));if(FIXTURES[k])$("source-channel").append(new Option(FIXTURES[k].id,FIXTURES[k].id));$("source-channel").value="";$("source-file-status").textContent=fixtureFileStatus(k);waveEpoch++;refresh(false)}
function sourceInput(hit){
 if(!safeReady())return;lastHit=JSON.parse(JSON.stringify(hit));const a=hit.action;$("source-hit").textContent="Actual source hit: "+hit.node+" ("+hit.source+")";
 if(a.action==="port"){$("target").value=a.value;waveEpoch++;show("Destination "+a.value+" chosen; explicitly select fixture, named channel and assign.");refresh(false);return}
 if(a.action==="source"){setFixture(a.value);show("Fixed nominal source chosen; select named channel and destination.");return}
 if(a.action==="inspect"){show(a.value+" · source inspection only; not modeled.");return}
 const from="source "+hit.node;
 if(a.action==="select")act("select",a.value,from);else if(a.action==="mode")act("set",{target:"GLOBAL",field:"mode",value:a.value},from);else if(a.action==="power"||a.action==="arm")act(a.action,null,from);else act("step",{action:a.action,target:a.target},from)
}
function choices(field){
 if(field==="vDiv")return M.YS;if(field==="msDiv")return M.XS;if(field==="probe")return[1,10];if(field==="coupling")return["DC","AC","GND"];if(field==="posDiv")return Array.from({length:17},(_,i)=>-4+i*.5);if(field==="slope")return["rising","falling"];if(field==="mode")return["AUTO","NORM","SINGLE"];return[]
}
function setupControls(){
 for(const el of document.querySelectorAll("select[data-field]"))el.replaceChildren(...choices(el.dataset.field).map(v=>new Option(String(v),String(v))));
 $("fixture").append(...Object.entries(FIXTURES).map(([k,v])=>new Option(v.title,k)))
}
async function startup(){
 const d="/equipment/09-05/",g="/equipment/09-06/",files={model:[d+"465b.glb",SOURCE.model],solver:["./solver.mjs",SOURCE.solver],cal:[d+"example-beam-sweep.json",SOURCE.originalCal],verify:[d+"verification.json",SOURCE.verification],bindings:[d+"interaction.json",SOURCE.bindings],photo:["/equipment-reference/crystal-palace/09-05-tek465b-kok.webp",SOURCE.photo],register:["./register-fixture.json",SOURCE.register],generator:[g+"example-waveform.json",SOURCE.generator],generatorCH2:["./generator-ch2-fixture.json",SOURCE.generatorCH2]};
 const assets=Object.fromEntries(await Promise.all(Object.entries(files).map(async([n,[url,sha]])=>[n,await verified(url,sha)])));
 M=await verifiedModule(assets.solver,SOURCE.solver);const j=n=>JSON.parse(decoder.decode(assets[n]));sourceCalBytes=assets.cal;sourcePackets={register:assets.register,generator:assets.generator,generatorCH2:assets.generatorCH2};machine=makeStation(M,Object.fromEntries(Object.keys(sourcePackets).map(n=>[n,j(n)])),j("cal"));
 const v=j("verify"),b=j("bindings");if(v.rows.length!==12||!v.rows.every(r=>r.pass===true)||b.controls.length!==12||b.deviceId!=="09-05")throw Error("Original source verification or binding changed");
 for(const row of v.rows){const tr=document.createElement("tr");for(const a of [row.id,row.expected,row.actual,row.unit]){const td=document.createElement("td");td.textContent=typeof a==="number"?fmt(a,9):String(a);tr.append(td)}$("verification").append(tr)}
 setupControls();await document.fonts.ready;const contextGate=installContextGate($("instrument"),()=>rig?$("instrument").getContext("webgl2"):null);rig=createRig($("instrument"),assets.model,sourceInput,motionFault,beforeDraw);theme(document.documentElement.dataset.theme);if(!rig.contextReady)throw Error("WebGL unavailable before authority");
 session=storeSession(machine,{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});if(!refresh(true,false))throw Error("Initial canonical display refused");
 lease=createLeaseSlot(session,()=>!departed&&!session.storageFault&&rig.contextReady,authority);
 const contexts=createContextLifecycle({isLost:()=>$("instrument").getContext("webgl2").isContextLost(),onLost:()=>{session.lose();rig.lose();relinquish();authority("WebGL context lost; writer released.")},onRestored:async()=>{try{const exact=session.restore();if(!exact)refresh(false);rig.restore();if(!rig.contextReady)throw Error("Canonical graphics unavailable");if(!exact||session.storageFault){authority(session.error);return}await lease.acquire();authority(session.error||"Context restored; "+(session.writable?"writer ready":"inspection only"))}catch(e){session.lose();relinquish();authority("Context recovery refused: "+e.message)}}});
 $("instrument").addEventListener("webglcontextlost",e=>{if(contextGate.accepted(e))contexts.lost(e)});$("instrument").addEventListener("webglcontextrestored",e=>{if(contextGate.accepted(e))contexts.restored(e)});
 addEventListener("storage",e=>{if(e.isTrusted!==true)return;let relevant=false;try{relevant=isLocalStorageMutation(e,localStorage)}catch{relevant=e.isTrusted===true&&(e.key===KEY||e.key===null)}if(relevant){session.external();relinquish();authority(session.error)}});
 addEventListener("pagehide",()=>{departed=true;session.lose();relinquish();consent.abort()});await lease.acquire();refresh(false);
 show(session.writable?"Exact original source, 12 fixed cases and named waveform assets verified.":session.recoveredEnvelope?"Inspection only.":currentUnknownStatus(session.corrupt));
 Object.defineProperty(window,"scopeInspection",{value:Object.freeze({snapshot:()=>observedKnown()?JSON.parse(JSON.stringify(session.recoveredEnvelope)):null,metrics:()=>{observeLive();return rig.metrics()},project:(n,l)=>observedKnown()?rig.project(n,l):null,lastHit:()=>observedKnown()?lastHit:null,lastInput:()=>observedKnown()?lastInput:null,writable:()=>observedKnown()&&session.writable,busy:()=>observedKnown()&&rig.busy,corrupt:()=>observeLive()&&session.corrupt,canExport:()=>observeLive(),canImport:()=>observedKnown()&&session.canImport,canRepair:()=>observeLive()&&session.canRepair,preview:()=>observedKnown()?machine.preview(session.recoveredEnvelope.state):null,receipt:()=>observedKnown()?session.recoveredEnvelope.state.receipt:null}),writable:false,configurable:false});
}
for(const b of document.querySelectorAll("[data-act]"))b.addEventListener("click",e=>{if(!e.isTrusted)return;const a=b.dataset.act;if(a==="select-ch1"||a==="select-ch2")act("select",a==="select-ch1"?"CH1":"CH2");else if(a==="mode-auto"||a==="mode-norm")act("set",{target:"GLOBAL",field:"mode",value:a==="mode-auto"?"AUTO":"NORM"});else act(a)});
for(const el of document.querySelectorAll("[data-field]"))el.addEventListener("change",e=>{if(!e.isTrusted)return;const f=el.dataset.field;if(el.value===""){show("Enter a modeled control value.");refresh(false);return}const value=["coupling","slope","mode"].includes(f)?el.value:Number(el.value);act("set",{target:el.dataset.target,field:f,value})});
for(const b of document.querySelectorAll("[data-pose]"))b.addEventListener("click",e=>{if(e.isTrusted)rig?.pose(b.dataset.pose)});
$("fixture").addEventListener("change",e=>{if(e.isTrusted)setFixture(e.target.value)});for(const id of ["source-channel","target"])$(id).addEventListener("change",e=>{if(e.isTrusted){waveEpoch++;refresh(false)}});
$("assign").addEventListener("click",e=>{if(e.isTrusted)act("route",{fixture:$("fixture").value,sourceChannel:$("source-channel").value,target:$("target").value})});
$("load-waveform").addEventListener("click",e=>{if(e.isTrusted&&session?.writable)$("waveform-file").click()});
$("waveform-file").addEventListener("change",async e=>{
 const f=e.target.files[0];if(!f||pendingWave||!safeReady()||rig.busy)return;pendingWave=true;const epoch=++waveEpoch,prior=session.recoveredEnvelope;let raw;
 try{raw=session.export();if(f.size>500000)throw Error("Unsupported waveform file size");const bytes=await f.arrayBuffer(),sha=await digest(bytes);if(epoch!==waveEpoch||!session.writable||!rig.contextReady||rig.busy||prior!==session.recoveredEnvelope||raw!==session.export())throw Error("Waveform selection canceled: station changed");
 const k=Object.keys(sourcePackets).find(n=>sha===FIXTURES[n].sourceHash);if(!k)throw Error("Unsupported or ambiguous waveform. Use one of the exact known named fixtures.");setFixture(k);verifiedFileFixture=k;$("source-file-status").textContent=fixtureFileStatus(k);show("Known packet selected, not routed.")
 }catch(err){storageHold();$("source-file-status").textContent=err.message;show(err.message)}finally{pendingWave=false;e.target.value="";refresh(false)}
});
function theme(v){document.documentElement.dataset.theme=v;$("theme").textContent=v==="dark"?"Light theme":"Dark theme";rig?.theme(v)}
theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="dark"?"light":"dark")});
function download(data,name,type="application/json"){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
$("export").addEventListener("click",e=>{if(!e.isTrusted||!session)return;try{const raw=session.export();download(session.corrupt?forensicBytes(raw):raw,session.corrupt?"scope-damaged.utf16le.bin":"scope-session.json",session.corrupt?"application/octet-stream":"application/json")}catch(err){storageHold();authority(err.message);show(err.message)}});
$("export-reference").addEventListener("click",e=>{if(e.isTrusted&&sourceCalBytes)download(sourceCalBytes,"scope-original-cal-reference.json")});
for(const id of ["export-trace","export-receipt"])$(id).addEventListener("click",e=>{if(!e.isTrusted||!session?.recoveredEnvelope)return;try{session.export();const s=session.recoveredEnvelope.state;if(!terminal(s)||!s.receipt)throw Error("Park virtual scope before exporting capture");const result=machine.report(s);if(id==="export-trace"){if(!result?.screen?.length)throw Error("No captured visible simulated trace");download(JSON.stringify(result),"scope-modeled-trace.json")}else download(JSON.stringify({schema:"bts.scope.dry-receipt.v1",sourceStation:"09-05",...s.receipt,sourceFingerprints:SOURCE,flags:s.flags}),"scope-dry-receipt.json")}catch(err){storageHold();authority(err.message);show(err.message)}});
async function replaceRecord(file,repair=false,newWitness=false){
 if(!session||pending){show("Another import is pending; original record retained.");return}if(!rig.contextReady||rig.busy){show("Replacement refused while graphics unavailable or moving.");return}
 refresh(false);pending=true;const focus=document.activeElement;
 try{const token=session.beginImport(repair);show("Reading and validating exact record…");const raw=newWitness?JSON.stringify(machine.make()):await file.text(),ready=()=>rig.contextReady&&!rig.busy&&!departed;const p=session.prepareImport(token,raw,{contextReady:ready});const confirmed=await consent.ask(repair,newWitness);
 if(!confirmed){show("Replacement canceled; original retained.");focus?.focus();return}session.commitImport(p,{confirmed:true,contextReady:ready});waveEpoch++;if(!refresh(true,false))throw Error("Canonical view unavailable after saved replacement");show(repair?"Damaged record repaired after explicit validation.":newWitness?"New dry scope record started.":"Session restored after explicit consent and exact replay.");$("event").focus()}
 catch(err){storageHold();authority(session.error||"Replacement refused.");show((repair?"Repair refused: ":"Import refused: ")+err.message);focus?.focus()}
 finally{pending=false;$("import-file").value="";$("repair-file").value=""}
}
$("import-btn").addEventListener("click",e=>{if(e.isTrusted)$("import-file").click()});$("repair-btn").addEventListener("click",e=>{if(e.isTrusted)$("repair-file").click()});$("import-file").addEventListener("change",e=>{if(e.target.files.length)replaceRecord(e.target.files[0])});$("repair-file").addEventListener("change",e=>{if(e.target.files.length)replaceRecord(e.target.files[0],true)});$("new-btn").addEventListener("click",e=>{if(e.isTrusted)replaceRecord(null,false,true)});
disable();startup().catch(err=>{relinquish();disable();holdCanvas(true);$("authority").textContent="Inspection unavailable: "+err.message;show("Exact source or runtime verification failed.")});
