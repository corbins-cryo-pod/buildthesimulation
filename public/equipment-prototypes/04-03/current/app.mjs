import {SOURCE,makeStation,JOURNAL_MAX,recoveryCost,terminal,LABELS} from "./state.mjs";
import {digest,verified,storeSession,acquireLease,KEY,forensicBytes,isLocalStorageMutation} from "./session.mjs";
import {makeGeometry,createRig} from "./rig.mjs";
import {createReplacementConsent} from "./consent.mjs";
const $=id=>document.getElementById(id),decode=new TextDecoder(),encode=new TextEncoder();
let session,rig,machine,release=()=>{},departed=false,lastInput="none",importPending=false;
const replacementConsent=createReplacementConsent({dialog:$("replacement-consent"),title:$("replacement-consent-title"),message:$("replacement-consent-message"),cancel:$("replacement-cancel"),accept:$("replacement-confirm")});
const show=msg=>$("event").textContent=msg;
function authority(msg){$("authority").textContent=session?.error||msg;refresh(false)}
function relinquish(){release();release=()=>{}}
function storageHold(){if(session?.storageFault)relinquish()}
function disableControls(){for(const k of document.querySelectorAll("[data-act],#case,#import-btn,#repair-btn,#export,#export-result,#export-csv,#export-receipt"))k.disabled=true}
function fillDL(el,rows){el.replaceChildren(...rows.flatMap(([a,b])=>{const d=document.createElement("dt"),v=document.createElement("dd");d.textContent=a;v.textContent=b;return [d,v]}))}
function refresh(updateModel=true){
 if(!session)return;
 const env=session.recoveredEnvelope;
 $("reference-only").hidden=!!env;
 if(!env){
  disableControls();$("sample").textContent="Unknown saved wafer";
  for(const id of ["lid","custody","gate","revision"])$(id).textContent="Unknown saved state";
  $("case").value="";document.querySelector('[data-act="lid"]').textContent="Dry lid";document.querySelector('[data-act="gate"]').textContent="Display gate";
  $("export").disabled=!session.canExport;$("export").textContent=session.corrupt?"Export damaged record (exact UTF-16LE)":"Export unavailable";
  $("repair-btn").hidden=!session.corrupt;$("repair-btn").disabled=!session.canRepair;
  $("journal-count").textContent="Unreadable record";for(const id of ["journal","faces","report","inputs"])$(id).replaceChildren();
  $("record-status").textContent=session.corrupt?"No durable state recovered. Original damaged text preserved; export before deliberate repair.":"No durable state recovered. Reload after storage is available. No current raw export, repair, import or mutation.";
  $("outcome").textContent="No durable state recovered; no analytical report available.";$("mapstatus").textContent="No saved wafer or report coordinates recovered.";
  if(rig)rig.setState(null,false);draw(null);return true;
 }
 const s=env.state,r=s.result,p=machine.cases[s.which];
 $("sample").textContent=s.specimen.id+" / physical R0";
 $("lid").textContent=s.lid?"Open (dry)":"Closed (dry)";$("custody").textContent=({tray:"Staging tray",loadlock:"Source loadlock carrier",chamber:"Carrier at lower electrode"})[s.custody];
 $("gate").textContent=s.gate?"Retracted (dry)":"Closed (dry)";$("revision").textContent="Physical R0 / "+(r?"report R1":"no report");
 const enabled={lid:!s.gate&&s.custody!=="chamber",load:s.lid&&s.custody==="tray"&&!s.gate,remove:s.lid&&s.custody==="loadlock"&&!s.gate,gate:!s.lid&&s.custody!=="tray",transfer:!s.lid&&s.gate&&s.custody==="loadlock",return:!s.lid&&s.gate&&s.custody==="chamber",calculate:!s.lid&&!s.gate&&s.custody==="chamber"&&!r,hold:!s.held,release:s.held};
 document.querySelector('[data-act="lid"]').textContent=s.lid?"Close dry lid":"Open dry lid";document.querySelector('[data-act="gate"]').textContent=s.gate?"Close display gate":"Retract display gate";
 for(const b of document.querySelectorAll("[data-act]"))b.disabled=!session.writable||!enabled[b.dataset.act]||(s.held&&b.dataset.act!=="release");
 $("case").value=String(s.which);$("case").disabled=!session.writable||!terminal(s)||!!r;
 $("export").disabled=!session.canExport;$("export").textContent="Export session";$("repair-btn").hidden=true;$("repair-btn").disabled=true;$("import-btn").disabled=!session.canImport;
 for(const id of ["export-result","export-csv","export-receipt"])$(id).disabled=!r||!terminal(s);
 $("journal-count").textContent=env.journal.length+" / "+JOURNAL_MAX+" events";
 $("record-status").textContent=session.storageFault?"Storage held. Reload to recover writer.":session.canImport?"Terminal replacement allowed only after explicit confirmation.":"Return wafer to staging, close both display motions and release hold. Recovery reserve: "+recoveryCost(s)+" events.";
 $("journal").replaceChildren(...env.journal.map(e=>{const l=document.createElement("li");l.textContent=String(e.seq).padStart(3,"0")+" / "+e.type+(e.payload===null?"":" / "+e.payload);return l}));$("journal").scrollTop=$("journal").scrollHeight;
 fillDL($("inputs"),[["Mask opening",p.openingUm+" µm"],["Initial mask",p.maskUm+" µm · "+p.maskMaterial],["Cycle count",String(p.cycles)],["Effective depth step",p.stepUm+" µm (model)"],["Scallop coefficient",p.scallopUm+" µm"],["Wall taper",p.taperDeg+"°"],["Selectivity proxy",String(p.selectivity)],["Lag coefficient",String(p.lag)]]);
 $("outcome").textContent=r?LABELS[s.which]+" · "+r.sampleId+" / report R1":"No analytical result yet.";
 fillDL($("report"),r?[["Depth",r.depthUm.toFixed(6)+" µm"],["Remaining mask",r.remainingMaskUm.toFixed(6)+" µm"],["Nominal bottom width",r.nominalBottomWidthUm.toFixed(6)+" µm"],["Scallops",String(r.scallopCount)],["Wall vertices",String(r.wall.length)],["Physical material","R0 unchanged"],["Provenance","Simulated, not measured"]]:[]);
 $("faces").replaceChildren(...(r?.cycleData.slice(-5)??[]).map(q=>{const tr=document.createElement("tr");for(const a of [q.cycle,q.depthUm.toFixed(4),q.stepUm.toFixed(4),q.remainingMaskUm.toFixed(4)])tr.insertCell().textContent=a;return tr}));
 $("mapstatus").textContent=r?"Analytical report R1 · "+r.wall.length+" wall vertices · "+r.scallopCount+" scallops\nDepth "+r.depthUm.toFixed(6)+" µm; mask "+r.remainingMaskUm.toFixed(6)+" µm. Physical R0 unchanged.":"Source virtual wafer R0. No analytical section generated.";
 const applied=updateModel?rig?.setState(s,!s.held):true;draw(s);return applied!==false;
}
function blank(ctx,w,h,light,label){ctx.fillStyle=light?"#e7decf":"#26231f";ctx.fillRect(0,0,w,h);ctx.fillStyle=light?"#41392e":"#e6d7bf";ctx.font="18px 'BTS Gothic',sans-serif";ctx.fillText(label,15,29)}
function draw(s){
 const light=document.documentElement.dataset.theme==="light",ink=light?"#41392e":"#e6d7bf",line=light?"#ad9d86":"#786b5b",accent=light?"#72563a":"#d9ba86",silicon=light?"#8c8880":"#868780",mask=light?"#997443":"#b69a63",r=s?.result;
 for(const id of ["trench","scallop","cycles"]){const c=$(id),g=c.getContext("2d");blank(g,c.width,c.height,light,r?({trench:"Equal x / z scale · analytical geometry",scallop:"Independent axes · lateral residual (µm)",cycles:"Depth (µm) · analytical cycles"})[id]:s?"Not calculated":"No durable state recovered")}
 if(!r)return;
 {
  const c=$("trench"),g=c.getContext("2d"),xMax=Math.max(...r.wall.map(a=>a.rightXUm))+6,bottom=r.depthUm+3,m=r.remainingMaskUm,sc=Math.min((c.width-160)/(2*xMax),(c.height-114)/(bottom+m)),x=v=>c.width/2+v*sc,y=v=>54+m*sc+v*sc;
  const poly=(points,color)=>{g.fillStyle=color;g.beginPath();points.forEach(([a,b],i)=>i?g.lineTo(x(a),y(b)):g.moveTo(x(a),y(b)));g.closePath();g.fill();g.strokeStyle=ink;g.lineWidth=.65;g.stroke()};
  const last=r.wall.at(-1),opening=r.inputs.openingUm/2;
  poly([[-xMax,0],...r.wall.map(a=>[a.leftXUm,a.zUm]),[last.leftXUm,bottom],[-xMax,bottom]],silicon);
  poly([[xMax,0],...r.wall.map(a=>[a.rightXUm,a.zUm]),[last.rightXUm,bottom],[xMax,bottom]],silicon);
  poly([[last.leftXUm,r.depthUm],[last.rightXUm,r.depthUm],[last.rightXUm,bottom],[last.leftXUm,bottom]],silicon);
  poly([[-xMax,-m],[-opening,-m],[-opening,0],[-xMax,0]],mask);poly([[opening,-m],[xMax,-m],[xMax,0],[opening,0]],mask);
  g.strokeStyle=accent;g.lineWidth=1;g.setLineDash([6,4]);g.beginPath();g.moveTo(x(-xMax)-8,y(0));g.lineTo(x(xMax)+8,y(0));g.stroke();g.setLineDash([]);
  g.font="16px 'BTS Century',serif";g.fillStyle=ink;g.fillText("z = 0",x(-xMax)-64,y(0)+5);g.fillText("+z ↓",x(-xMax)-60,y(0)+26);g.fillText("+x →",x(0)+10,c.height-19);g.fillText("0",x(0)-4,y(bottom)+23);
  const L=10,barX=x(xMax)-L*sc,barY=y(bottom)+18;g.strokeStyle=accent;g.lineWidth=3;g.beginPath();g.moveTo(barX,barY);g.lineTo(barX+L*sc,barY);g.stroke();g.fillText("10 µm",barX,barY+20);
  g.fillText("Mask "+m.toFixed(3)+" µm",15,c.height-19);
 }
 function chart(id,points,xLabel,yMax,format){
  const c=$(id),g=c.getContext("2d"),left=67,right=c.width-24,top=48,bottom=c.height-49,first=points[0][0],last=points.at(-1)[0],xx=v=>left+(right-left)*(v-first)/Math.max(last-first,1e-8),yy=v=>bottom-(bottom-top)*v/yMax;g.font="17px 'BTS Century',serif";g.fillStyle=ink;g.lineWidth=1;g.strokeStyle=line;
  for(let j=0;j<=4;j++){const v=j*yMax/4,y=yy(v);g.beginPath();g.moveTo(left,y);g.lineTo(right,y);g.stroke();g.fillText(format(v),8,y+5)}
  g.fillText(first.toFixed(2).replace(/\.00$/,""),left,bottom+23);g.textAlign="right";g.fillText(last.toFixed(2).replace(/\.00$/,""),right,bottom+23);g.textAlign="center";g.fillText(xLabel,(left+right)/2,c.height-7);g.textAlign="left";
  g.strokeStyle=accent;g.lineWidth=2.3;g.beginPath();points.forEach(([a,b],i)=>i?g.lineTo(xx(a),yy(b)):g.moveTo(xx(a),yy(b)));g.stroke();
 }
 const step=r.cycleData[Math.max(0,r.cycleData.length-9)]?.depthUm??0,taper=Math.tan(r.inputs.taperDeg*Math.PI/180),start=r.cycleData.length<=8?0:step;
 chart("scallop",r.wall.filter(a=>a.zUm>=start-1e-10).map(a=>[a.zUm,a.rightXUm+taper*a.zUm-r.inputs.openingUm/2]),"Depth z (µm)",r.inputs.scallopUm*1.25||.1,v=>v.toFixed(3));
 chart("cycles",[[0,0],...r.cycleData.map(a=>[a.cycle,a.depthUm])],"Cycle",r.depthUm*1.05,v=>v.toFixed(1));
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
  session.act(type,payload);lastInput=source;if(!refresh())return;show(type==="calculate"?"Computed exact analytical trench report. Physical wafer remains R0.":"Recorded "+type+" · "+source);
 }catch(e){storageHold();show(e.message);refresh(false);if(!session.writable)$("authority").textContent=session.error||"Read-only"}
}
function download(name,value,type="application/json"){const b=new Blob([value],{type}),url=URL.createObjectURL(b),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function theme(value){document.documentElement.dataset.theme=value;$("theme").textContent=value==="dark"?"Light theme":"Dark theme";rig?.theme(value);if(session)draw(session.recoveredEnvelope?.state??null)}
async function moduleFrom(bytes){const url=URL.createObjectURL(new Blob([bytes],{type:"text/javascript"}));try{return await import(url)}finally{URL.revokeObjectURL(url)}}
async function acquire(){const unlock=await acquireLease(session,authority);if(departed||!rig.contextReady||session.storageFault){unlock();return}release=unlock;if(!rig.setState(session.recoveredEnvelope?.state??null,false)){relinquish();session.lose();throw Error("Leased canonical dry scene refused")};refresh(false)}
async function init(){
 theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");disableControls();
 const urls={model:"/equipment/04-03/cobra.glb",gltf:"/equipment/04-03/cobra.gltf",source:"/equipment/04-03/model-source.json",solver:"./solver.mjs",example:"/equipment/04-03/example.json",outputSchema:"/equipment/04-03/output-schema.json",installed:"/simulations/crystal-palace/working-models/04-03.glb.gz"};
 const assets=Object.fromEntries(await Promise.all(Object.entries(urls).map(async ([k,url])=>[k,await verified(url,SOURCE[k])])));
 const native=await new Response(new Blob([assets.installed]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
 if(await digest(native)!==SOURCE.decoded)throw Error("Decoded historical model digest mismatch");
 const M=await moduleFrom(assets.solver),j=k=>JSON.parse(decode.decode(assets[k]));
 machine=makeStation(M,j("example"));
 await document.fonts.ready;rig=createRig($("instrument"),makeGeometry(assets.model),act,motionFailure);theme(document.documentElement.dataset.theme);
 if(!rig.contextReady)throw Error("WebGL context unavailable before lease");
 session=storeSession(machine,{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});
 if(!rig.setState(session.recoveredEnvelope?.state??null,false))throw Error("Initial canonical dry scene refused");
 $("instrument").addEventListener("webglcontextlost",e=>{e.preventDefault();session.lose();rig.lose();relinquish();authority("WebGL context lost; writer released.")});
 $("instrument").addEventListener("webglcontextrestored",async()=>{try{rig.restore();if(!rig.contextReady)throw Error("Canonical renderer unavailable");if(session.storageFault){rig.setState(null,false);authority(session.error);return}session.restore();await acquire();authority(session.error||"Context restored; "+(session.writable?"writer ready":"read-only"))}catch(e){session.lose();relinquish();authority("Context recovery refused: "+e.message)}});
 addEventListener("storage",e=>{
  let relevant=false;
  try{relevant=isLocalStorageMutation(e,localStorage)}
  catch{relevant=e.key===KEY||e.key===null}
  if(relevant){session.external();relinquish();authority(session.error)}
 });
 addEventListener("pagehide",()=>{departed=true;session.lose();relinquish();replacementConsent.abort()});
 await acquire();refresh(false);show(session.writable?"Verified exact source model and maintained analytical calculation. Ready.":session.error||"Inspection only.");
 Object.defineProperty(window,"cobraInspection",{value:Object.freeze({snapshot:()=>JSON.parse(JSON.stringify(session.recoveredEnvelope)),canExport:()=>session.canExport,metrics:()=>rig.metrics(),project:(name,local)=>rig.project(name,local),lastInput:()=>lastInput,writable:()=>session.writable,busy:()=>rig.busy,corrupt:()=>session.corrupt,canImport:()=>session.canImport,canRepair:()=>session.canRepair}),writable:false,configurable:false});
}
for(const b of document.querySelectorAll("[data-act]"))b.addEventListener("click",e=>{if(e.isTrusted)act(b.dataset.act)});
$("case").addEventListener("change",e=>{if(e.isTrusted)act("select",Number(e.target.value))});
for(const b of document.querySelectorAll("[data-pose]"))b.addEventListener("click",()=>rig?.setPose(b.dataset.pose));
$("cutaway").addEventListener("click",()=>rig?.toggleCutaway());
$("theme").addEventListener("click",()=>theme(document.documentElement.dataset.theme==="light"?"dark":"light"));
$("export").addEventListener("click",()=>{if(!session?.canExport)return;try{const raw=session.export();if(session.corrupt)download("Cobra-damaged-storage.utf16le.bin",forensicBytes(raw),"application/octet-stream");else download("Cobra-dry-session.json",raw)}catch(e){storageHold();authority(e.message);show(e.message)}});
async function exportProduct(kind){
 const original=session?.recoveredEnvelope,s=original?.state;if(!s?.result||!terminal(s))return;
 const saved=session.export(),raw=JSON.stringify(s.result),csv=["z_um,left_x_um,right_x_um",...s.result.wall.map(v=>[v.zUm,v.leftXUm,v.rightXUm].join(","))].join("\n");
 if(kind==="result"){download(s.specimen.id+"-trench-R1.json",raw);return}
 if(kind==="csv"){download(s.specimen.id+"-wall-R1.csv",csv,"text/csv");return}
 const [reportHash,wallHash]=await Promise.all([digest(encode.encode(raw)),digest(encode.encode(csv))]);
 if(session.recoveredEnvelope!==original||!terminal(session.recoveredEnvelope.state)||session.export()!==saved){show("Receipt export canceled: current record changed.");return}
 const receipt={schema:"bts.dry-trench-report-receipt.v1",sourceStation:"04-03",sampleId:s.specimen.id,reportRevision:1,parentRevision:0,physicalMaterialRevision:0,sourceFingerprints:SOURCE,exactReportSHA256:reportHash,exactWallCSVSHA256:wallHash,originalResult:s.result,flags:s.flags};
 download(s.specimen.id+"-trench-receipt-R1.json",JSON.stringify(receipt));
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
