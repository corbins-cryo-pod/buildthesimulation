import {SOURCE,makeStation,JOURNAL_MAX,recoveryCost,terminal,parked,SITES,ANGLES,RECIPES,CURRENTS,OFFSETS,REVERSALS,BOUNDARIES} from "./state.mjs";
import {digest,verified,storeSession,acquireLease,KEY,forensicBytes,isLocalStorageMutation,canRevealHeldCanvas} from "./session.mjs";
import {makeGeometry,decodeSourceTextures,createRig} from "./rig.mjs";
import {createReplacementConsent} from "./consent.mjs";
const $=id=>document.getElementById(id),decode=new TextDecoder(),encode=new TextEncoder();
let session,rig,machine,M,release=()=>{},departed=false,lastInput="none",importPending=false,viewRow=0,lastReport=null;
const replacementConsent=createReplacementConsent({dialog:$("replacement-consent"),title:$("replacement-consent-title"),message:$("replacement-consent-message"),cancel:$("replacement-cancel"),accept:$("replacement-confirm")});
const selectors=["move","angle","recipe","current","offset","reverse","boundary"],exportsIds=["export-result","export-csv","export-receipt"];
const show=msg=>$("event").textContent=msg;
function authority(msg){$("authority").textContent=session?.error||msg;refresh(false)}
function relinquish(){release();release=()=>{}}
function storageHold(){if(session?.storageFault)relinquish()}
function disableControls(){for(const k of document.querySelectorAll("[data-act],"+[...selectors,"row","import-btn","repair-btn","export",...exportsIds].map(s=>"#"+s).join(",")))k.disabled=true}
function fillDL(el,rows){el.replaceChildren(...rows.flatMap(([a,b])=>{const d=document.createElement("dt"),v=document.createElement("dd");d.textContent=a;v.textContent=b;return [d,v]}))}
const fmt=(n,d=6)=>Number(n).toFixed(d);
function reportText(s){
 const result=s?.result,r=result?.rows[viewRow];$("outcome").textContent=result?"Analytical report R1 · "+result.sampleId+" · "+result.rows.length+" site(s)":"No analytical result yet.";
 fillDL($("report"),r?[["Selected",r.siteId+" / "+fmt(r.site.xM*1000,3)+", "+fmt(r.site.yM*1000,3)+" mm"],["Corrected estimate",fmt(r.sheetOhmSq)+" Ω/sq"],["Infinite-plane estimate",fmt(r.apparentInfiniteOhmSq)+" Ω/sq"],["Geometry factor",fmt(r.fOhmsPerOhm,8)],["Forward voltage",fmt(r.voltageV*1000)+" mV"],["Reversed voltage",r.reversedVoltageV===null?"OFF":fmt(r.reversedVoltageV*1000)+" mV"],["Odd voltage",fmt(r.oddV*1000)+" mV"],["DC offset",r.estimatedOffsetV===null?"Not cancelled":fmt(r.estimatedOffsetV*1e6,3)+" µV"],["Signed model current",fmt(r.currentA*1000,3)+" mA"],["Contact clearance",fmt(r.clearanceM*1000,3)+" mm"],["Physical film","R0 unchanged"],["Provenance","Simulated, not measured"]]:[]);
 $("faces").replaceChildren(...(result?.rows??[]).map((v,i)=>{const tr=document.createElement("tr");if(i===viewRow)tr.className="selected-row";for(const a of [v.siteId,fmt(v.site.xM*1000,1)+" / "+fmt(v.site.yM*1000,1),fmt(v.voltageV*1000,4),fmt(v.sheetOhmSq,4)])tr.insertCell().textContent=a;return tr}));
 $("mapstatus").textContent=result?"Report R1 · "+result.rows.length+" sites · "+result.provenance.kind+"; review marker is not stage motion. Physical R0 unchanged.":"Source uniform film R0 · no report. Contact locations are the current authored stage selection.";
}
function holdUnknownCanvas(held){
 const c=$("instrument");c.dataset.unrecoveredGraphics=held?"held":"clear";c.inert=held;
 if(held)c.setAttribute("aria-hidden","true");else c.removeAttribute("aria-hidden");
 $("graphics-held").hidden=!held;
}
function refresh(updateModel=true){
 if(!session)return;const env=session.recoveredEnvelope;$("reference-only").hidden=!!env;
 if(!env){
  // Conceal synchronously before attempting the neutral canonical draw.
  holdUnknownCanvas(true);disableControls();$("sample").textContent="Unknown saved film";$("stage-coordinate").textContent="No recovered stage coordinates.";for(const id of ["lid","custody","head","revision"])$(id).textContent="Unknown saved state";
  for(const k of selectors)$(k).value="";document.querySelector('[data-act="lid"]').textContent="Dry shield";document.querySelector('[data-act="head"]').textContent="Dry probe";
  $("export").disabled=!session.canExport;$("export").textContent=session.corrupt?"Export damaged record (exact UTF-16LE)":"Export unavailable";$("repair-btn").hidden=!session.corrupt;$("repair-btn").disabled=!session.canRepair;
  $("journal-count").textContent="Unreadable record";for(const id of ["journal","report","faces","row"])$(id).replaceChildren();
  $("record-status").textContent=session.corrupt?"No durable state recovered. Original damaged text preserved; export before deliberate repair.":"No durable state recovered. Reload after storage is available. No current raw export, repair, import or mutation.";
  $("outcome").textContent="No durable state recovered; no analytical report available.";$("mapstatus").textContent="No saved film, contact coordinates or report recovered.";viewRow=0;lastReport=null;
  const neutralDrawn=rig?.setState(null,false);draw(null);if(canRevealHeldCanvas(neutralDrawn,rig?.contextReady))holdUnknownCanvas(false);return true;
 }
 const s=env.state,r=s.result,n=parked(s),loaded=s.custody==="chuck",adjustable=!s.headDown&&!r;
 $("sample").textContent=s.specimen.sampleId+" / physical R0";$("lid").textContent=s.lidOpen?"Open (dry)":"Closed (dry)";$("custody").textContent=loaded?"Source chuck":"Staging tray";$("head").textContent=s.headDown?"Seated (dry)":"Raised (dry)";$("revision").textContent="Physical R0 / "+(r?"report R1":"no report");
 const enabled={lid:!s.headDown&&n,load:!loaded&&s.lidOpen&&!s.headDown&&n,remove:loaded&&s.lidOpen&&!s.headDown&&n,park:loaded&&!s.headDown&&!s.lidOpen&&!n,head:loaded&&!s.lidOpen&&(s.headDown||(!r&&s.recipe==="spot")),run:loaded&&!s.lidOpen&&s.headDown&&!r&&s.recipe==="spot",scan:loaded&&!s.lidOpen&&!s.headDown&&!r&&s.recipe!=="spot",hold:!s.held,release:s.held};
 document.querySelector('[data-act="lid"]').textContent=s.lidOpen?"Close dry shield":"Open dry shield";document.querySelector('[data-act="head"]').textContent=s.headDown?"Raise dry probe":"Seat dry probe";
 for(const b of document.querySelectorAll("[data-act]"))b.disabled=!session.writable||!enabled[b.dataset.act]||(s.held&&b.dataset.act!=="release");
 $("stage-coordinate").textContent="Saved dry target: "+fmt(s.site.xM*1000,3)+", "+fmt(s.site.yM*1000,3)+" mm / "+fmt(s.angleRad*180/Math.PI,1)+"° (canonical endpoint).";
 const vals={move:SITES.findIndex(v=>Math.abs(v.xM-s.site.xM)<1e-12&&Math.abs(v.yM-s.site.yM)<1e-12),angle:ANGLES.indexOf(s.angleRad),recipe:RECIPES.indexOf(s.recipe),current:CURRENTS.indexOf(s.currentA),offset:OFFSETS.indexOf(s.offsetV),reverse:REVERSALS.indexOf(s.reversePair),boundary:BOUNDARIES.indexOf(s.boundary)};
 for(const k of selectors){$(k).value=vals[k]===-1?"":String(vals[k]);$(k).disabled=!session.writable||s.held||!adjustable||(["move","angle"].includes(k)&&(!loaded||s.lidOpen))}
 $("export").disabled=!session.canExport;$("export").textContent="Export session";$("repair-btn").hidden=true;$("repair-btn").disabled=true;$("import-btn").disabled=!session.canImport;
 for(const k of exportsIds)$(k).disabled=!r||!terminal(s);
 $("journal-count").textContent=env.journal.length+" / "+JOURNAL_MAX+" events";$("record-status").textContent=session.storageFault?"Storage held. Reload to recover writer.":session.canImport?"Terminal replacement allowed only after explicit confirmation.":"Return film, close shield, raise probe and park stage. Recovery reserve: "+recoveryCost(s)+" events.";
 $("journal").replaceChildren(...env.journal.map(e=>{const l=document.createElement("li");l.textContent=String(e.seq).padStart(3,"0")+" / "+e.type+(e.payload===null?"":" / "+e.payload);return l}));$("journal").scrollTop=$("journal").scrollHeight;
 const key=r?JSON.stringify(r):null;if(key!==lastReport){viewRow=0;lastReport=key}
 $("row").replaceChildren(...(r?.rows??[]).map((v,i)=>new Option(v.siteId+" · "+fmt(v.sheetOhmSq,4)+" Ω/sq",String(i))));$("row").value=r?String(viewRow):"";$("row").disabled=!r;
 reportText(s);const heldCanvas=$("instrument").dataset.unrecoveredGraphics==="held";
 // Known-state context loss behaves as before. If a previous unknown-state
 // fault concealed the canvas, do not reveal until this canonical draw succeeds.
 const applied=updateModel||heldCanvas?rig?.setState(s,updateModel&&!heldCanvas&&!s.held):true;
 if(heldCanvas&&canRevealHeldCanvas(applied,rig?.contextReady))holdUnknownCanvas(false);
 rig?.inspectRow(viewRow);draw(s);return applied!==false;
}
function blank(g,w,h,light,label){g.fillStyle=light?"#e7decf":"#26231f";g.fillRect(0,0,w,h);g.fillStyle=light?"#41392e":"#e6d7bf";g.font="18px 'BTS Gothic',sans-serif";g.fillText(label,15,30)}
function draw(s){
 const light=document.documentElement.dataset.theme==="light",ink=light?"#41392e":"#e6d7bf",line=light?"#ad9d86":"#786b5b",accent=light?"#75522c":"#e1bd85",sense=light?"#74664c":"#b8c2c9",result=s?.result,selected=result?.rows[viewRow];
 for(const id of ["map","detail","trend","voltages"]){const c=$(id),g=c.getContext("2d");blank(g,c.width,c.height,light,!s?"No durable state recovered":({map:"Uniform circular source film",detail:"Positive-drive convention",trend:"Corrected / apparent infinite plane",voltages:"Signed modeled sense readings (mV)"})[id])}
 if(!s)return;
 const site=selected?.site??s.site,angle=selected?.angleRad??s.angleRad,tips=selected?.tips??M.tips(site,angle);
 {
  const c=$("map"),g=c.getContext("2d"),radius=210,scale=radius/(s.specimen.diameterM/2),X=v=>c.width/2+v*scale,Y=v=>267-v*scale;
  g.fillStyle=light?"#c2b39a":"#4d493c";g.beginPath();g.arc(c.width/2,267,radius,0,Math.PI*2);g.fill();g.strokeStyle=ink;g.lineWidth=1.5;g.stroke();
  g.strokeStyle=line;g.beginPath();g.moveTo(X(-.05),Y(0));g.lineTo(X(.05),Y(0));g.moveTo(X(0),Y(-.05));g.lineTo(X(0),Y(.05));g.stroke();
  g.font="17px 'BTS Century',serif";g.fillStyle=ink;g.fillText("+y / away",X(0)+8,55);g.fillText("+x",X(.05)+10,Y(0));g.fillText("Ø 100 mm",X(-.05),493);g.fillText("0",X(0)+5,Y(0)+19);
  for(const [i,v] of (result?.rows??[]).entries()){g.fillStyle=i===viewRow?accent:ink;g.beginPath();g.arc(X(v.site.xM),Y(v.site.yM),i===viewRow?8:4,0,2*Math.PI);g.fill()}
  g.strokeStyle=accent;g.lineWidth=2;g.beginPath();g.arc(X(site.xM),Y(site.yM),13,0,Math.PI*2);g.stroke();
  for(const [i,p] of tips.entries()){g.fillStyle=i===0||i===3?accent:sense;g.beginPath();g.arc(X(p.xM),Y(p.yM),3.4,0,Math.PI*2);g.fill()}
  g.fillStyle=ink;g.fillText(selected?"Review marker: "+selected.siteId:"Current dry stage site",15,c.height-16);
 }
 {
  const c=$("detail"),g=c.getContext("2d"),cx=c.width/2,cy=151,sc=70/.001,X=v=>cx+v*sc,Y=v=>cy-v*sc;
  g.strokeStyle=line;g.lineWidth=1;g.beginPath();g.moveTo(cx-170,cy);g.lineTo(cx+170,cy);g.moveTo(cx,cy-105);g.lineTo(cx,cy+105);g.stroke();
  g.font="18px 'BTS Century',serif";g.fillStyle=ink;g.fillText("+x →",cx+173,cy+7);g.fillText("+y ↑",cx+9,cy-99);
  for(const [i,p] of tips.entries()){
   const x=X(p.xM-site.xM),y=Y(p.yM-site.yM);g.fillStyle=i===0||i===3?accent:sense;g.beginPath();g.arc(x,y,10,0,2*Math.PI);g.fill();g.fillStyle=ink;g.font="bold 19px 'BTS Gothic',sans-serif";g.fillText(p.id,x+13,y-12);
  }
  g.strokeStyle=accent;g.lineWidth=3;g.beginPath();g.moveTo(25,253);g.lineTo(95,253);g.moveTo(25,247);g.lineTo(25,259);g.moveTo(95,247);g.lineTo(95,259);g.stroke();g.font="17px 'BTS Century',serif";g.fillStyle=ink;g.fillText("1 mm",27,280);g.fillText("P1/P4 drive · P2/P3 sense",220,280);
 }
 if(!result)return;
 {
  const c=$("trend"),g=c.getContext("2d"),rr=result.rows,values=rr.flatMap(v=>[v.sheetOhmSq,v.apparentInfiniteOhmSq]),lo=Math.min(...values,100)-2,hi=Math.max(...values,100)+2,X=i=>65+480*i/Math.max(1,rr.length-1),Y=v=>244-(v-lo)/(hi-lo)*185;
  g.font="16px 'BTS Century',serif";g.fillStyle=ink;g.strokeStyle=line;g.lineWidth=1;
  for(let i=0;i<=4;i++){let v=lo+(hi-lo)*i/4,y=Y(v);g.beginPath();g.moveTo(65,y);g.lineTo(545,y);g.stroke();g.fillText(v.toFixed(1),10,y+4)}
  for(const [k,color] of [["sheetOhmSq",accent],["apparentInfiniteOhmSq",sense]]){g.strokeStyle=color;g.fillStyle=color;g.lineWidth=3;g.beginPath();rr.forEach((r,i)=>i?g.lineTo(X(i),Y(r[k])):g.moveTo(X(i),Y(r[k])));g.stroke();for(const [i,r] of rr.entries()){g.beginPath();g.arc(X(i),Y(r[k]),i===viewRow?6:4,0,Math.PI*2);g.fill()}}
  g.fillStyle=ink;g.fillText(rr[0].siteId,65,269);g.textAlign="right";g.fillText(rr.at(-1).siteId,545,269);g.textAlign="left";g.fillStyle=accent;g.fillText("Corrected Ω/sq",66,293);g.fillStyle=sense;g.fillText("Infinite estimate",327,293)
 }
 {
  const c=$("voltages"),g=c.getContext("2d"),v=selected,values=[v.voltageV*1e3,v.reversedVoltageV===null?null:v.reversedVoltageV*1e3,v.oddV*1e3],max=Math.max(1,...values.filter(x=>x!==null).map(Math.abs))*1.18,zero=133;
  g.strokeStyle=line;g.lineWidth=1;g.beginPath();g.moveTo(65,zero);g.lineTo(560,zero);g.stroke();g.fillStyle=ink;g.font="16px 'BTS Century',serif";g.fillText("0",37,zero+5);
  values.forEach((v,i)=>{const x=145+150*i;if(v===null){g.fillText("off",x-10,zero-15);return}let dy=v/max*77;g.fillStyle=i===1?sense:accent;g.fillRect(x-31,Math.min(zero,zero-dy),62,Math.abs(dy));g.fillStyle=ink;g.textAlign="center";g.fillText(v.toFixed(3),x,Math.max(48,Math.min(223,zero-dy+(v<0?16:-8))));g.textAlign="left"});
  g.textAlign="center";g.fillStyle=ink;["Forward","Reversed","Odd / used"].forEach((t,i)=>g.fillText(t,145+150*i,251));g.textAlign="left"
 }
}
function motionFailure(info){
 if(!session)return;
 if(!info.recovered){session.lose();relinquish();authority("Canonical graphics unavailable; writer released. Reload to recover.")}
 else refresh(false);
 show(info.recovered?"Dry motion interrupted; saved canonical pose restored. Motion not verified.":"Dry motion interrupted; saved journal retained. Renderer unavailable, writer released.");
}
function act(type,payload=null,source="operator"){
 if(session&&rig&&!rig.contextReady){session.lose();relinquish();authority("Rendering context unavailable; writer released.");return}
 if(!session?.writable){show("Read-only: no current writer.");return}
 if(rig.busy&&type!=="hold"){show("Wait for dry display motion to settle.");refresh(false);return}
 try{
  session.act(type,payload);lastInput=source;if(!refresh())return;show(["run","scan"].includes(type)?"Computed exact synthetic sheet report. Physical film remains R0.":"Recorded "+type+" · "+source);
 }catch(e){storageHold();show(e.message);refresh(false);if(!session.writable)$("authority").textContent=session.error||"Read-only"}
}
function download(name,value,type="application/json"){const b=new Blob([value],{type}),url=URL.createObjectURL(b),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function theme(value){document.documentElement.dataset.theme=value;$("theme").textContent=value==="dark"?"Light theme":"Dark theme";rig?.theme(value);if(session)draw(session.recoveredEnvelope?.state??null)}
async function moduleFrom(bytes){const url=URL.createObjectURL(new Blob([bytes],{type:"text/javascript"}));try{return await import(url)}finally{URL.revokeObjectURL(url)}}
async function acquire(){const unlock=await acquireLease(session,authority);if(departed||!rig.contextReady||session.storageFault){unlock();return}release=unlock;if(!rig.setState(session.recoveredEnvelope?.state??null,false)){relinquish();session.lose();throw Error("Leased canonical dry scene refused")};refresh(false)}
async function init(){
 theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");disableControls();
 const urls={model:"/equipment/05-06/resmap-178.glb",solver:"./solver.mjs",references:"/equipment/05-06/reference-cases.json",manifest:"/equipment/05-06/xr-manifest.json",film:"/equipment/05-06/film-example.json",voltage:"/equipment/05-06/voltage-map-example.json",example:"/equipment/05-06/example-map.json",csv:"/equipment/05-06/example-map.csv",schema:"/equipment/05-06/contract.schema.json",verification:"/equipment/05-06/verification.json",installed:"/simulations/crystal-palace/working-models/05-06.glb.gz"};
 const assets=Object.fromEntries(await Promise.all(Object.entries(urls).map(async ([k,url])=>[k,await verified(url,SOURCE[k])])));
 const native=await new Response(new Blob([assets.installed]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
 if(await digest(native)!==SOURCE.decoded)throw Error("Decoded historical model digest mismatch");
 M=await moduleFrom(assets.solver);const j=k=>JSON.parse(decode.decode(assets[k]));
 machine=makeStation(M,j("film"),j("example"),j("voltage"),decode.decode(assets.csv));
 const textures=await decodeSourceTextures(assets.model);
 $("supplied").textContent="Original supplied voltage-map fixture: "+machine.supplied.rows.length+" independently replayed synthetic reference sites, each approximately 100 Ω/sq. Offline source estimate, separate from current film/report; not measured.";

 await document.fonts.ready;rig=createRig($("instrument"),makeGeometry(assets.model,textures),act,motionFailure);theme(document.documentElement.dataset.theme);
 if(!rig.contextReady)throw Error("WebGL context unavailable before lease");
 session=storeSession(machine,{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});
 if(!rig.setState(session.recoveredEnvelope?.state??null,false))throw Error("Initial canonical dry scene refused");
 $("instrument").addEventListener("webglcontextlost",e=>{e.preventDefault();session.lose();rig.lose();relinquish();authority("WebGL context lost; writer released.")});
 $("instrument").addEventListener("webglcontextrestored",async()=>{try{rig.restore();if(!rig.contextReady)throw Error("Canonical renderer unavailable");if(session.storageFault){rig.setState(null,false);authority(session.error);return}session.restore();await acquire();authority(session.error||"Context restored; "+(session.writable?"writer ready":"read-only"))}catch(e){session.lose();relinquish();authority("Context recovery refused: "+e.message)}});
 addEventListener("storage",e=>{
  if(e.isTrusted!==true)return;
  let relevant=false;
  try{relevant=isLocalStorageMutation(e,localStorage)}
  catch{relevant=e.isTrusted===true&&(e.key===KEY||e.key===null)}
  if(relevant){session.external();relinquish();authority(session.error)}
 });
 addEventListener("pagehide",()=>{departed=true;session.lose();relinquish();replacementConsent.abort()});
 await acquire();refresh(false);show(session.writable?"Verified exact source model and maintained analytical calculation. Ready.":session.error||"Inspection only.");
 Object.defineProperty(window,"resmapInspection",{value:Object.freeze({snapshot:()=>JSON.parse(JSON.stringify(session.recoveredEnvelope)),canExport:()=>session.canExport,metrics:()=>rig.metrics(),project:(name,local)=>rig.project(name,local),lastInput:()=>lastInput,writable:()=>session.writable,busy:()=>rig.busy,corrupt:()=>session.corrupt,canImport:()=>session.canImport,canRepair:()=>session.canRepair}),writable:false,configurable:false});
}
for(const b of document.querySelectorAll("[data-act]"))b.addEventListener("click",e=>{if(e.isTrusted)act(b.dataset.act)});
for(const id of selectors)$(id).addEventListener("change",e=>{if(e.isTrusted)act(id,Number(e.target.value))});
$("row").addEventListener("change",e=>{if(!e.isTrusted||!session?.recoveredEnvelope?.state.result)return;viewRow=Number(e.target.value);reportText(session.recoveredEnvelope.state);rig.inspectRow(viewRow);draw(session.recoveredEnvelope.state)});
for(const b of document.querySelectorAll("[data-pose]"))b.addEventListener("click",()=>rig?.setPose(b.dataset.pose));
$("cutaway").addEventListener("click",()=>rig?.toggleCutaway());
$("theme").addEventListener("click",()=>theme(document.documentElement.dataset.theme==="light"?"dark":"light"));
$("export").addEventListener("click",()=>{if(!session?.canExport)return;try{const raw=session.export();if(session.corrupt)download("ResMap-damaged-storage.utf16le.bin",forensicBytes(raw),"application/octet-stream");else download("ResMap-dry-session.json",raw)}catch(e){storageHold();authority(e.message);show(e.message)}});
async function exportProduct(kind){
 const original=session?.recoveredEnvelope,s=original?.state;if(!s?.result||!terminal(s))return;
 const saved=session.export(),raw=JSON.stringify(s.result),csv=M.sheetCSV(s.result);
 if(kind==="result"){download(s.specimen.sampleId+"-sheet-R1.json",raw);return}
 if(kind==="csv"){download(s.specimen.sampleId+"-sheet-R1.csv",csv,"text/csv");return}
 const [reportHash,csvHash]=await Promise.all([digest(encode.encode(raw)),digest(encode.encode(csv))]);
 if(session.recoveredEnvelope!==original||!terminal(session.recoveredEnvelope.state)||session.export()!==saved){show("Receipt export canceled: current record changed.");return}
 const receipt={schema:"bts.dry-sheet-map-receipt.v1",sourceStation:"05-06",sampleId:s.specimen.sampleId,reportRevision:1,parentRevision:0,physicalMaterialRevision:0,sourceFingerprints:SOURCE,exactReportSHA256:reportHash,exactCSVSHA256:csvHash,originalResult:s.result,flags:s.flags};
 download(s.specimen.sampleId+"-sheet-receipt-R1.json",JSON.stringify(receipt));
}
function safeExport(kind){exportProduct(kind).catch(e=>{storageHold();authority(e.message);show("Report export refused: "+e.message)})}
$("export-result").addEventListener("click",()=>safeExport("result"));$("export-csv").addEventListener("click",()=>safeExport("csv"));$("export-receipt").addEventListener("click",()=>safeExport("receipt"));
$("import-btn").addEventListener("click",()=>{if(session?.canImport)$("import-file").click()});$("repair-btn").addEventListener("click",()=>{if(session?.canRepair)$("repair-file").click()});
async function upload(e,repair){
 const input=e.target,f=input.files[0];if(!f)return;
 if(importPending){input.value="";show("Import refused: Another import is pending.");return}
 importPending=true;let prompted=false;
 try{
  if(f.size>12000000)throw Error("File too large");
  if(rig.busy)throw Error("Wait for dry display motion to settle");
  if(!rig.contextReady){session.lose();relinquish();throw Error("Rendering context unavailable")}
  const token=session.beginImport(repair);show("Reading selected file and checking saved record…");
  const raw=await f.text();if(rig.busy)throw Error("Wait for dry display motion to settle");
  if(!rig.contextReady){session.lose();relinquish();throw Error("Rendering context unavailable")}
  const contextReady=()=>rig.contextReady&&!rig.busy,prepared=session.prepareImport(token,raw,{contextReady});
  // Prepared token remains immutable during a nonblocking, station-owned
  // dialog. Affirmative trusted input is followed by the existing CAS
  // and current context/authority checks, not a new permission shortcut.
  prompted=true;const confirmed=await replacementConsent.ask(repair);
  if(!confirmed){show("Replacement canceled; existing record unchanged.");return}
  session.commitImport(prepared,{confirmed,contextReady});if(!rig.setState(session.recoveredEnvelope.state,false)){refresh(false);return}refresh(false);
  $("authority").textContent="Exclusive writer lease; validated session restored.";
  show(repair?"Damaged record repaired after explicit confirmation and complete journal replay.":"Session restored after explicit confirmation and complete journal replay.");
 }catch(err){storageHold();show((repair?"Repair refused: ":"Import refused: ")+err.message);refresh(false)}
 finally{importPending=false;input.value="";if(prompted&&!departed){const button=$(repair?"repair-btn":"import-btn");(button.hidden||button.disabled?$("event"):button).focus({preventScroll:true})}}
}
$("import-file").addEventListener("change",e=>upload(e,false));$("repair-file").addEventListener("change",e=>upload(e,true));
init().catch(e=>{$("authority").textContent="Station held: "+e.message;show("Source or rendering verification failed. No writer acquired.");relinquish();console.error(e)});
