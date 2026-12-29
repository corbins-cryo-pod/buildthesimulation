import {SOURCE,makeStation,JOURNAL_MAX,recoveryCost,terminal,POSE_VALUES} from "./state.mjs";
import {digest,verified,storeSession,acquireLease,KEY,forensicBytes,isLocalStorageMutation} from "./session.mjs";
import {makeGeometry,createRig,mapColor} from "./rig.mjs";
import {createReplacementConsent} from "./consent.mjs";
const $=id=>document.getElementById(id),decode=new TextDecoder(),encode=new TextEncoder();
let session,rig,release=()=>{},departed=false,lastInput="none",importPending=false;
const replacementConsent=createReplacementConsent({dialog:$("replacement-consent"),title:$("replacement-consent-title"),message:$("replacement-consent-message"),cancel:$("replacement-cancel"),accept:$("replacement-confirm")});
const show=msg=>$("event").textContent=msg;
function authority(msg){$("authority").textContent=session?.error||msg;refresh(false)}
function relinquish(){release();release=()=>{}}
function storageHold(){if(session?.storageFault)relinquish()}
function disableControls(){for(const k of document.querySelectorAll("[data-act],#pose,#import-btn,#repair-btn,#export,#export-result,#export-scan,#export-handoff"))k.disabled=true}
function fillDL(el,rows){el.replaceChildren(...rows.flatMap(([a,b])=>{const d=document.createElement("dt"),v=document.createElement("dd");d.textContent=a;v.textContent=b;return [d,v]}))}
function refresh(updateModel=true){
 if(!session)return;
 const env=session.recoveredEnvelope;
 if(!env){
  disableControls();$("sample").textContent="Unknown saved coupon";
  for(const id of ["door","custody","shutter","revision"])$(id).textContent="Unknown saved state";
  $("pose").value="";document.querySelector('[data-act="door"]').textContent="Dry door";document.querySelector('[data-act="shutter"]').textContent="Display shutter";
  $("export").disabled=!session.canExport;$("export").textContent=session.corrupt?"Export damaged record (exact UTF-16LE)":"Export unavailable";
  $("repair-btn").hidden=!session.corrupt;$("repair-btn").disabled=!session.canRepair;
  $("journal-count").textContent="Unreadable record";$("journal").replaceChildren();$("faces").replaceChildren();$("handoff").replaceChildren();
  $("record-status").textContent=session.corrupt?"No durable state recovered. Original damaged text preserved; export before deliberate repair.":"No durable state recovered. Reload after storage is available. No current raw export, repair, import or mutation.";
  $("outcome").textContent="No durable state recovered; no map or handoff available.";$("mapstatus").textContent="No saved map coordinates or identity recovered.";
  if(rig)rig.setState(null,false);draw(null);return true;
 }
 const s=env.state,n=s.angle===0&&s.azimuth===0;
 $("sample").textContent=s.sample.sampleId+" / map R"+s.sample.revision;
 $("door").textContent=s.door?"Open (dry)":"Closed (dry)";$("custody").textContent=s.custody==="tray"?"Transfer cradle":"Door-mounted stage";
 $("shutter").textContent=s.shutter?"Retracted (dry)":"Closed (dry)";$("revision").textContent="Physical R"+s.physicalMaterialRevision+" / map R"+s.sample.revision;
 const enabled={door:!s.shutter&&n,load:s.door&&s.custody==="tray"&&!s.shutter&&n,retrieve:s.door&&s.custody==="stage"&&!s.shutter&&n,shutter:!s.door&&s.custody==="stage",park:!s.shutter&&!n,calculate:!s.door&&s.shutter&&s.custody==="stage"&&!s.result,hold:!s.held,release:s.held};
 document.querySelector('[data-act="door"]').textContent=s.door?"Close dry door":"Open dry door";document.querySelector('[data-act="shutter"]').textContent=s.shutter?"Close display shutter":"Retract display shutter";
 for(const b of document.querySelectorAll("[data-act]"))b.disabled=!session.writable||!enabled[b.dataset.act]||(s.held&&b.dataset.act!=="release");
 $("pose").value=String(POSE_VALUES.findIndex(p=>s.angle===p.angle&&s.azimuth===p.azimuth));$("pose").disabled=!session.writable||s.held||s.door||s.shutter||s.custody!=="stage"||!!s.result;
 $("export").disabled=!session.canExport;$("export").textContent="Export session";$("repair-btn").hidden=true;$("repair-btn").disabled=true;$("import-btn").disabled=!session.canImport;
 for(const id of ["export-result","export-scan","export-handoff"])$(id).disabled=!s.result||!terminal(s);
 $("journal-count").textContent=env.journal.length+" / "+JOURNAL_MAX+" events";
 $("record-status").textContent=session.storageFault?"Storage held; last verified record retained. Reload to recover writer.":session.canImport?"Terminal replacement allowed only after explicit confirmation.":"Return coupon, close both display motions, park stage and release hold. Recovery reserve: "+recoveryCost(s)+" events.";
 $("journal").replaceChildren(...env.journal.map(e=>{const l=document.createElement("li");l.textContent=String(e.seq).padStart(3,"0")+" / "+e.type+(e.payload===null?"":" / "+e.payload);return l}));$("journal").scrollTop=$("journal").scrollHeight;
 const map=s.result,h=s.handoff;
 $("outcome").textContent=h?"Computed from exact outgoing map · "+h.sampleId+" / map R"+h.sampleRevision:"No synthetic result yet.";
 fillDL($("handoff"),h?[["Target","05–01 Bruker DektakXT"],["Source row",String(h.row)+" (zero-based)"],["Row y from lower edge",h.result.sourceProfile.map.yFromLowerEdgeUm.toFixed(3)+" µm"],["Mean step",h.result.meanStepUm.toFixed(6)+" µm"],["Physical material", "R0 unchanged"],["Source classification","Simulated · not measured"]]:[]);
 $("faces").replaceChildren(...(h?.result.runs??[]).map(q=>{const tr=document.createElement("tr");for(const a of [q.direction,q.signedStepUm.toFixed(6),"Simulated"]){const td=tr.insertCell();td.textContent=a}return tr}));
 $("mapstatus").textContent=map?"Map R"+s.sample.revision+" · "+s.sample.nx+" × "+s.sample.ny+" cells\nRange "+Math.min(...s.sample.thicknessNm).toFixed(3)+" to "+Math.max(...s.sample.thicknessNm).toFixed(3)+" nm · mean removal "+map.meanRemovedNm.toFixed(3)+" nm\nNo measured material calibration, no physical removal.":"Source map R0 · 64 × 64 · 200 nm uniform. Shadow not calculated.";
 const applied=updateModel?rig?.setState(s,!s.held):true;draw(s);return applied!==false;
}
function blank(ctx,w,h,theme,label){ctx.fillStyle=theme?"#e7decf":"#26231f";ctx.fillRect(0,0,w,h);ctx.fillStyle=theme?"#41392e":"#e6d7bf";ctx.font="15px 'BTS Gothic',sans-serif";ctx.fillText(label,12,27)}
function draw(s){
 const light=document.documentElement.dataset.theme==="light";
 for(const [id,data,isShadow] of [["thickness",s?.sample?.thicknessNm,false],["shadow",s?.result?.shadowFraction,true]]){
  const c=$(id),ctx=c.getContext("2d");
  if(!data){blank(ctx,c.width,c.height,light,s?"Not calculated":"No recovered map");continue}
  const off=document.createElement("canvas");off.width=s.sample.nx;off.height=s.sample.ny;const oc=off.getContext("2d"),im=oc.createImageData(off.width,off.height);
  for(let j=0;j<off.height;j++)for(let i=0;i<off.width;i++){
   const k=j*off.width+i,v=data[k],rgb=isShadow?Array(3).fill(Math.round(35+205*v)):mapColor(v);
   im.data.set([...rgb,255],4*((off.height-1-j)*off.width+i));
  }
  oc.putImageData(im,0,0);ctx.imageSmoothingEnabled=false;ctx.drawImage(off,0,0,c.width,c.height);
 }
 const c=$("profile"),ctx=c.getContext("2d"),ink=light?"#41392e":"#e6d7bf",line=light?"#ad9d86":"#786b5b",accent=light?"#72563a":"#d9ba86";
 blank(ctx,c.width,c.height,light,s?"Central row · "+Math.floor(s.sample.ny/2):"No durable state recovered");
 if(!s)return;
 const row=Math.floor(s.sample.ny/2),data=s.sample.thicknessNm,nx=s.sample.nx,y0=200,top=54,bottom=195,x0=55,x1=613;
 ctx.strokeStyle=line;ctx.lineWidth=1;ctx.font="13px 'BTS Century',serif";ctx.fillStyle=ink;
 for(const v of [0,100,200]){const y=bottom-v/y0*(bottom-top);ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(x1,y);ctx.stroke();ctx.fillText(v+" nm",8,y+4)}
 ctx.fillText("0 mm",x0,220);ctx.fillText(s.sample.widthMm+" mm",x1-51,220);
 ctx.strokeStyle=line;ctx.setLineDash([7,4]);ctx.beginPath();ctx.moveTo(x0,top);ctx.lineTo(x1,top);ctx.stroke();ctx.setLineDash([]);
 ctx.strokeStyle=accent;ctx.lineWidth=3;ctx.beginPath();
 for(let i=0;i<nx;i++){const x=x0+(x1-x0)*i/nx,y=bottom-data[row*nx+i]/y0*(bottom-top);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);ctx.lineTo(x0+(x1-x0)*(i+1)/nx,y)}
 ctx.stroke();ctx.fillStyle=ink;ctx.fillText("Original 200 nm dashed · synthetic map solid",300,27);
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
  session.act(type,payload);lastInput=source;if(!refresh())return;show(type==="calculate"?"Computed exact synthetic map and receiving line/scan. No physical material changed.":"Recorded "+type+" · "+source);
 }catch(e){storageHold();show(e.message);refresh(false);if(!session.writable)$("authority").textContent=session.error||"Read-only"}
}
function download(name,value,type="application/json"){const b=new Blob([value],{type}),url=URL.createObjectURL(b),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function theme(value){document.documentElement.dataset.theme=value;$("theme").textContent=value==="dark"?"Light theme":"Dark theme";rig?.theme(value);if(session)draw(session.recoveredEnvelope?.state??null)}
async function moduleFrom(bytes){const url=URL.createObjectURL(new Blob([bytes],{type:"text/javascript"}));try{return await import(url)}finally{URL.revokeObjectURL(url)}}
async function acquire(){const unlock=await acquireLease(session,authority);if(departed||!rig.contextReady||session.storageFault){unlock();return}release=unlock;if(!rig.setState(session.recoveredEnvelope?.state??null,false)){relinquish();session.lose();throw Error("Leased canonical dry scene refused")};refresh(false)}
async function init(){
 theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");disableControls();
 const urls={model:"/equipment/04-04/nanoquest.glb",solver:"./solver.mjs",input:"/equipment/04-04/example.json",example:"/equipment/04-04/example-result.json",downstream:"/equipment/05-01/solver.mjs",downstreamExample:"/equipment/05-01/ionmill-input-example.json",downstreamVerification:"/equipment/05-01/handoff-verification.json",installed:"/simulations/crystal-palace/working-models/04-04.glb.gz"};
 const assets=Object.fromEntries(await Promise.all(Object.entries(urls).map(async ([k,url])=>[k,await verified(url,SOURCE[k])])));
 const native=await new Response(new Blob([assets.installed]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
 if(await digest(native)!==SOURCE.decoded)throw Error("Decoded historical model digest mismatch");
 const [M,D]=await Promise.all([moduleFrom(assets.solver),moduleFrom(assets.downstream)]),j=k=>JSON.parse(decode.decode(assets[k]));
 const machine=makeStation(M,D,j("input"),j("example"),j("downstreamExample"),j("downstreamVerification"));
 rig=createRig($("instrument"),makeGeometry(assets.model),act,motionFailure);theme(document.documentElement.dataset.theme);await document.fonts.ready;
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
 await acquire();refresh(false);show(session.writable?"Verified exact source model and both maintained calculations. Ready.":session.error||"Inspection only.");
 Object.defineProperty(window,"nanoquestInspection",{value:Object.freeze({snapshot:()=>JSON.parse(JSON.stringify(session.recoveredEnvelope)),canExport:()=>session.canExport,metrics:()=>rig.metrics(),project:(name,local)=>rig.project(name,local),lastInput:()=>lastInput,writable:()=>session.writable,busy:()=>rig.busy,corrupt:()=>session.corrupt,canImport:()=>session.canImport,canRepair:()=>session.canRepair}),writable:false,configurable:false});
}
for(const b of document.querySelectorAll("[data-act]"))b.addEventListener("click",e=>{if(e.isTrusted)act(b.dataset.act)});
$("pose").addEventListener("change",e=>{if(e.isTrusted)act("pose",Number(e.target.value))});
for(const b of document.querySelectorAll("[data-pose]"))b.addEventListener("click",()=>rig?.setPose(b.dataset.pose));
$("cutaway").addEventListener("click",()=>rig?.toggleCutaway());
$("theme").addEventListener("click",()=>theme(document.documentElement.dataset.theme==="light"?"dark":"light"));
$("export").addEventListener("click",()=>{if(!session?.canExport)return;try{const raw=session.export();if(session.corrupt)download("Nanoquest-damaged-storage.utf16le.bin",forensicBytes(raw),"application/octet-stream");else download("Nanoquest-dry-session.json",raw)}catch(e){storageHold();authority(e.message);show(e.message)}});
async function exportProduct(kind){
 const original=session?.recoveredEnvelope,s=original?.state;if(!s?.result||!terminal(s))return;
 const saved=session.export(),raw=JSON.stringify(s.result),report=JSON.stringify(s.handoff.result);
 if(kind==="result"){download(s.sample.sampleId+"-map-R"+s.sample.revision+".json",raw);return}
 if(kind==="scan"){download(s.sample.sampleId+"-dektak-simulated.json",report);return}
 const [mapHash,scanHash]=await Promise.all([digest(encode.encode(raw)),digest(encode.encode(report))]);
 if(session.recoveredEnvelope!==original||!terminal(session.recoveredEnvelope.state)||session.export()!==saved){show("Handoff export canceled: current record changed.");return}
 const receipt={schema:"bts.dry-map-handoff.v1",sourceStation:"04-04",targetStation:"05-01",sampleId:s.sample.sampleId,modelRevision:s.sample.revision,parentModelRevision:s.result.parentRevision,physicalMaterialRevision:s.physicalMaterialRevision,sourceFingerprints:SOURCE,exactOutgoingMapSHA256:mapHash,exactDownstreamScanSHA256:scanHash,sourceResult:s.result,downstream:s.handoff,flags:s.flags};
 download(s.sample.sampleId+"-handoff-R"+s.sample.revision+".json",JSON.stringify(receipt));
}
function safeExport(kind){exportProduct(kind).catch(e=>{storageHold();authority(e.message);show("Handoff export refused: "+e.message)})}
$("export-result").addEventListener("click",()=>safeExport("result"));$("export-scan").addEventListener("click",()=>safeExport("scan"));$("export-handoff").addEventListener("click",()=>safeExport("receipt"));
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
