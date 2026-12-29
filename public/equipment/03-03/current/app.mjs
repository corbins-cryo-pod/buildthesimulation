import {SOURCE,makeStation,terminal,JOURNAL_MAX} from "./state.mjs";
import {KEY,verified,forensicBytes,storeSession,acquireLease} from "./session.mjs";
import {makeRig} from "./rig.mjs";
import {createReplacementConsent} from "./consent.mjs";
const $=id=>document.getElementById(id),buttons=[...document.querySelectorAll("[data-action]")];
let rig,session,machine,release=null,contextGeneration=0,disposed=false,leaseRequest=false,leaseStatus="Checking source…",displayed=null,grid=null,selectedPart=null,importPending=false;
const replacementConsent=createReplacementConsent({dialog:$("replacement-consent"),title:$("replacement-consent-title"),message:$("replacement-consent-message"),cancel:$("replacement-cancel"),accept:$("replacement-confirm")});
const say=msg=>{$("event").textContent=msg};
const ready=()=>!disposed&&rig?.ready()===true;
function live(){if(!ready()){if(session){session.lose();release?.();release=null;}throw Error("Rendering context unavailable; no mutation");}return true;}
function save(name,data,type){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");a.download=name;a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
const f=(n,p=2)=>Number(n).toFixed(p);
function repaintMap(canvas,r,max){
 const c=canvas.getContext("2d"),w=canvas.width;const dark=document.documentElement.dataset.theme==="dark";
 c.clearRect(0,0,w,w);c.fillStyle=dark?"#242420":"#e7dfcf";c.fillRect(0,0,w,w);c.fillStyle=dark?"#f0e2c9":"#332d24";c.font="14px Georgia";
 if(!r){c.fillText("No predicted grid",15,24);return;}
 const radius=r.recipe.diameter_mm/2,k=(w-45)/(radius*2),dot=k*radius/20;
 for(const q of r.points){const t=Math.min(1,Math.max(0,q.thickness_nm/max));const color=[47,43,35].map((base,i)=>Math.round(base+([219,193,152][i]-base)*t));c.fillStyle="rgb("+color.join(",")+")";c.fillRect(w/2+k*q.x_mm-dot/2,w/2-k*q.y_mm-dot/2,dot+.9,dot+.9);}
 c.strokeStyle=dark?"#e2cdb0":"#4b3b2b";c.beginPath();c.arc(w/2,w/2,k*radius,0,2*Math.PI);c.stroke();c.fillStyle=dark?"#f0e2c9":"#332d24";c.fillText("+y",w/2+5,17);c.fillText("+x",w-23,w/2-6);
}
function results(state,force=false){
 if(state.result!==displayed){displayed=state.result;grid=displayed?machine.predict(displayed.angle):null;}
 if(!force&&state.result&&$("result-note").dataset.result===String(state.result.sequence))return;
 const rows=state.result?[
  ["Centre A",f(state.result.short.center_nm)+" nm"],["Centre 2A",f(state.result.long.center_nm)+" nm"],["Centre ratio",f(state.result.centerRatio,4)],["Mean A / 2A",f(state.result.short.mean_nm)+" / "+f(state.result.long.mean_nm)+" nm"],["Nonuniformity A",f(state.result.short.nonuniformity_pct)+" %"],["Grid threshold coverage A",f(state.result.short.planarCoverage*100)+" %"],["Stress","Not estimated"]
 ]:[["Centre A","—"],["Centre 2A","—"],["Ratio","—"],["Stress","Not estimated"]];
 $("results").replaceChildren(...rows.flatMap(([a,b])=>{const t=document.createElement("dt"),d=document.createElement("dd");t.textContent=a;d.textContent=b;return[t,d]}));
 $("result-note").dataset.result=state.result?String(state.result.sequence):"";
 $("result-note").textContent=state.result?"Synthetic source "+state.result.map+" · authored prediction; material revision remains 0.":"No calculation yet. Missing map is refused by the original solver.";
 const max=grid?grid.b.max_nm:1;repaintMap($("map-a"),grid?.a,max);repaintMap($("map-b"),grid?.b,max);$("legend-max").textContent=grid?f(max)+" nm":"—";$("export-result").disabled=!grid;
}
function refresh(){
 if(!session) return;
 const {state,journal}=session.envelope;const active=session.writable&&ready(),cap=journal.length>=JOURNAL_MAX;
 $("authority").textContent=session.error||leaseStatus;$("sequence").textContent=journal.length+" / "+JOURNAL_MAX+" events";
 for(const [id,v] of Object.entries({body:state.bodyId,revision:state.materialRevision,custody:state.custody,door:state.door?"OPEN":"CLOSED",angle:state.angle+"°",shutter:state.shutter?"INSPECT":"PARK",held:state.held?"HELD":"Clear",map:state.map}))$(id).textContent=String(v);
 const possible={door:!state.shutter,transfer:state.door&&!state.shutter,rotate:state.custody==="stage"&&state.door&&!state.shutter,shutter:state.door&&state.custody==="rack",map:terminal(state),compare:state.custody==="stage"&&!state.door&&!state.shutter,stop:!state.held,recover:!terminal(state)};
 for(const b of buttons){const a=b.dataset.action;b.disabled=!active||cap||!possible[a]||(state.held&&a!=="recover");if(a==="transfer")b.textContent=state.custody==="rack"?"Move witness to stage":"Return witness to tray";}
 $("export").disabled=!session.canExport||session.corrupt;$("forensic").disabled=!session.hasStoredRaw;
 $("import").disabled=importPending||!active||!session.canImport;$("repair").disabled=importPending||!ready()||!session.canRepair;
 $("journal").replaceChildren(...journal.slice(-24).map(e=>{let l=document.createElement("li");l.value=e.seq;l.textContent=e.type+(e.payload===null?"":" · "+e.payload);return l}));
 if(ready())rig.pose(state);results(state,true);
}
async function ensureLease(){
 if(leaseRequest||!ready()||release)return;
 leaseRequest=true;const previous=contextGeneration;
 try{
  const candidate=await acquireLease(session,s=>{leaseStatus=s;refresh()});
  if(previous!==contextGeneration||!ready()){candidate?.();session.lose();}
  else release=candidate;
 }catch(e){leaseStatus="Writer lease unavailable: "+e.message;}
 finally{leaseRequest=false;refresh();if(previous!==contextGeneration&&ready()) {session.restore();void ensureLease();}}
}
function action(type){
 try{
  live();if(!session?.writable)throw Error("Exclusive writer lease unavailable");
  const s=session.envelope.state,p=type==="rotate"?(s.angle+90)%360:type==="map"?(s.map==="synthetic"?"missing":"synthetic"):null;
  session.act(type,p);say("Committed · "+type+" · "+session.envelope.journal.length);
 }catch(e){say("Refused · "+e.message);}refresh();
}
function choose(type,name){
 selectedPart=name;
 $("selected").textContent=(type?"Selected control: ":name.startsWith("refined_")?"Selected exterior detail (inferred, static): ":"Selected source part: ")+name;
 $("float-label").textContent=name.replaceAll("_"," ");
 if(type)action(type);
}
function updateAnnotation(){
 if(!rig||!selectedPart)return;
 const obj=rig.object(selectedPart),label=$("float-label"),canvas=$("instrument");
 if(!obj){label.hidden=true;return;}
 const p=obj.getWorldPosition(obj.position.clone()).project(rig.camera),w=canvas.clientWidth,h=canvas.clientHeight;
 label.hidden=p.z< -1||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1||rig.firstHit(selectedPart)!==selectedPart;
 if(!label.hidden){label.style.left=Math.max(3,Math.min(w-label.offsetWidth-3,(p.x+1)*w/2+10))+"px";label.style.top=Math.max(3,Math.min(h-label.offsetHeight-3,(1-p.y)*h/2-24))+"px";}
}
function theme(dark){
 document.documentElement.dataset.theme=dark?"dark":"light";$("theme").textContent=dark?"Light theme":"Dark theme";$("theme").setAttribute("aria-pressed",String(!dark));
 rig?.theme(dark);if(session)results(session.envelope.state,true);
}
$("theme").addEventListener("click",()=>theme(document.documentElement.dataset.theme!=="dark"));
for(const b of buttons){b.disabled=true;b.addEventListener("click",()=>action(b.dataset.action));}
for(const b of document.querySelectorAll("[data-view]"))b.addEventListener("click",()=>rig?.view(b.dataset.view));
for(const b of document.querySelectorAll("[data-metric-view]"))b.addEventListener("click",()=>rig?.metricView(b.dataset.metricView));
const variantDescriptions={source:"Original named model surface · live dry pose and shared witness tray",prior:"Previously verified dry station exterior · shared pose and witness",refined:"Source-informed legacy exterior · authored dimensions and passive details"};
function changeExterior(name){
 if(!rig)return;
 rig.setVariant(name);for(const b of document.querySelectorAll("[data-exterior]"))b.setAttribute("aria-pressed",String(b.dataset.exterior===name));
 $("exterior-description").textContent=variantDescriptions[name];selectedPart=null;$("float-label").hidden=true;$("selected").textContent="Select an exposed named part, or use the controls.";
}
for(const b of document.querySelectorAll("[data-exterior]"))b.addEventListener("click",()=>changeExterior(b.dataset.exterior));
$("exterior-label-toggle").addEventListener("click",()=>{if(!rig)return;const on=rig.setLabels($("exterior-label-toggle").getAttribute("aria-pressed")!=="true");$("exterior-label-toggle").setAttribute("aria-pressed",String(on));});

for(const id of ["export","forensic","import","repair","export-result"])$(id).disabled=true;
$("export").addEventListener("click",()=>{try{save("pvd75-session.json",session.export(),"application/json");}catch(e){say(e.message)}});
$("forensic").addEventListener("click",()=>{try{save("pvd75-exact-utf16le.bin",forensicBytes(session.exportRaw()),"application/octet-stream");}catch(e){say(e.message)}});
$("export-result").addEventListener("click",()=>{if(grid){save("pvd75-predicted-grid.json",JSON.stringify({nonphysical:true,materialRevisionChanged:false,body:session.envelope.state.bodyId,source:SOURCE,map:{caseA:grid.a,case2A:grid.b}}),"application/json")}});
async function importer(e,repair){
 const input=e.currentTarget,file=input.files?.[0];if(!file)return;
 if(importPending){input.value="";say("Replacement refused · Another import is pending.");return;}
 importPending=true;let prompted=false;
 try{
  live();
  // Acquire immutable epoch/raw/envelope/lease token before entering File.text().
  const token=session.beginImport(repair);refresh();
  if(file.size>2_000_000)throw Error("Session file too large");
  const raw=await file.text();
  const prepared=session.prepareImport(token,raw,{contextReady:ready});
  // The prepared token remains immutable while the nonblocking page dialog is open.
  // Actual affirmative input resumes here and commitImport revalidates authority, epoch and stored bytes.
  prompted=true;const confirmed=await replacementConsent.ask(repair);
  if(!confirmed){say("Replacement canceled; session unchanged.");return;}
  session.commitImport(prepared,{confirmed,contextReady:ready});say(repair?"Damaged record explicitly repaired.":"Validated replay restored.");
 }catch(err){say("Replacement refused · "+err.message);}finally{importPending=false;input.value="";refresh();if(prompted&&!disposed)(input.disabled?$("event"):input).focus({preventScroll:true});}
}
$("import").addEventListener("change",e=>void importer(e,false));$("repair").addEventListener("change",e=>void importer(e,true));
window.addEventListener("storage",e=>{if(e.key===KEY||e.key===null){session?.external();refresh();}});
window.addEventListener("pagehide",()=>{disposed=true;contextGeneration++;session?.lose();release?.();release=null;replacementConsent.abort();});
window.addEventListener("pageshow",e=>{if(e.persisted){disposed=false;contextGeneration++;session?.restore();void ensureLease();}});
(async()=>{
 try{
  const [geometry,gltf,mapBytes,solverBytes]=await Promise.all([verified("../model-source.json",SOURCE.geometry),verified("../pvd75.gltf",SOURCE.gltf),verified("../demo-rate-map.json",SOURCE.map),verified("./solver.mjs",SOURCE.solver)]);
  const decode=b=>JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(b));
  const url=URL.createObjectURL(new Blob([solverBytes],{type:"text/javascript"}));let solver;try{solver=await import(url)}finally{URL.revokeObjectURL(url);}
  machine=makeStation(solver,decode(mapBytes));
  rig=makeRig($("instrument"),decode(gltf),decode(geometry),choose,()=>{contextGeneration++;session?.lose();release?.();release=null;leaseStatus="Graphics lost · writer released";refresh();},()=>{contextGeneration++;session?.restore();leaseStatus="Graphics restored · acquiring lease";void ensureLease();},updateAnnotation);
  session=storeSession(machine,localStorage);
  for(const n of rig.parts){const l=document.createElement("li");l.textContent=n.replaceAll("_"," ");const span=document.createElement("span");span.textContent="Original named part · inferred geometry";l.append(span);$("parts").append(l);}
  theme(matchMedia("(prefers-color-scheme: dark)").matches);refresh();document.fonts.ready.then(()=>{if(ready())rig.pose(session.envelope.state)});await ensureLease();
  // Read-only diagnostics used by prospective browser QA; no mutation interfaces.
  Object.defineProperty(window,"bts0303Diagnostics",{value:Object.freeze({get source(){return SOURCE},get state(){return session.envelope},get authority(){return session.writable&&ready()},get ready(){return ready()},get partNames(){return [...rig.parts]},point(name){
   const o=rig.object(name);if(!o)return null;const p=o.getWorldPosition(o.position.clone()).project(rig.camera);const b=$("instrument").getBoundingClientRect();return {x:b.left+(p.x+1)*b.width/2,y:b.top+(1-p.y)*b.height/2,z:p.z};
  },get couponParent(){return rig.object("sample_wafer").parent.name;},get exterior(){return rig.metrics();},firstHit(name,local){return rig.firstHit(name,local);}})});
 }catch(e){leaseStatus="Source or graphics refused: "+e.message;$("authority").textContent=leaseStatus;say("Inspection unavailable; no writes authorized.");}
})();
