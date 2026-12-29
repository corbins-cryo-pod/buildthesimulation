import {SOURCE,makeStation,JOURNAL_MAX,recoveryCost} from "./state.mjs";
import {digest,verified,storeSession,acquireLease,KEY,forensicBytes} from "./session.mjs";
import {makeGeometry,createRig} from "./rig.mjs";
const $=id=>document.getElementById(id);
let session,rig,readWitness,release=()=>{},departed=false,lastInput="none";
function show(msg){$("event").textContent=msg}
function authority(msg){$("authority").textContent=msg;refresh(false)}
function formatPoint(v){return "["+v.map(x=>Number(x).toFixed(3)).join(", ")+"]"}
function refresh(updateModel=true){
 if(!session)return;
 const env=session.recoveredEnvelope;
 if(!env){
  $("sample").textContent="Unknown saved witness";
  for(const id of ["sleeve","custody","revision","inspection"])$(id).textContent="Unknown saved state";
  for(const id of ["which","face"]){$(id).value="";$(id).disabled=true}
  document.querySelector('[data-act="cutaway"]').textContent="Visual sleeve";
  for(const b of document.querySelectorAll("[data-act]"))b.disabled=true;
  $("export").disabled=!session.canExport;
  $("export").textContent=session.corrupt?"Export damaged record (exact UTF-16LE)":"Export unavailable";
  $("import-btn").disabled=true;$("repair-btn").hidden=!session.corrupt;$("repair-btn").disabled=!session.canRepair;$("export-report").disabled=true;
  $("journal-count").textContent="Unreadable record";$("journal").replaceChildren();$("faces").replaceChildren();
  $("record-status").textContent=session.corrupt?"Saved record unreadable. No durable state recovered. Export exact damaged text before deliberate repair.":"Saved record cannot be read. No durable state recovered. No import, repair or export until storage is available; reload to recover.";
  $("outcome").textContent="No durable state recovered; no report available.";$("outcome").dataset.flag="false";
  $("p1").textContent="P1 contact status unknown.";$("report-revision").textContent="No recovered witness or report revision.";
  if(rig?.contextReady)rig.setState(null,false);
  draw(null);return true;
 }
 const s=env.state;
 $("sample").textContent=s.specimen.id+" / R"+s.specimen.materialRevision;
 $("sleeve").textContent=s.cutaway?"Visual cutaway":"Reference closed";
 $("custody").textContent=s.custody==="tray"?"Transfer tray":"Dry holder";
 $("revision").textContent="R"+s.specimen.materialRevision+" · unchanged";
 $("inspection").textContent=s.report?(s.report.result.passed?"Matched":"P1 offset flag"):"Not read";
 $("which").value=s.which;$("which").disabled=!session.canImport;
 $("face").value=s.face;$("face").disabled=!session.writable||s.held;
 const enabled={cutaway:!s.held,mount:s.cutaway&&s.custody==="tray",retrieve:s.cutaway&&s.custody==="holder",inspect:s.cutaway&&s.custody==="holder",hold:!s.held,release:s.held};
 document.querySelector('[data-act="cutaway"]').textContent=s.cutaway?"Show reference sleeve":"Hide visual sleeve";
 for(const b of document.querySelectorAll("[data-act]"))b.disabled=!session.writable||!enabled[b.dataset.act]||(s.held&&b.dataset.act!=="release");
 $("export").disabled=!session.canExport;$("export").textContent=session.corrupt?"Export damaged record (exact UTF-16LE)":"Export session";
 $("import-btn").disabled=!session.canImport;$("repair-btn").hidden=!session.corrupt;$("repair-btn").disabled=!session.canRepair;$("export-report").disabled=!s.report||session.corrupt;
 $("journal-count").textContent=session.corrupt?"Unreadable record":env.journal.length+" / "+JOURNAL_MAX+" events";
 $("record-status").textContent=session.corrupt?"Saved record unreadable. Inspection model only: saved custody unknown. Export exact damaged text before deliberate repair.":session.canImport?"Replacement allowed only after explicit confirmation.":"Return dry witness to tray, close visual sleeve and release hold before replacement. Recovery reserve: "+recoveryCost(s)+" events.";
 $("journal").replaceChildren(...env.journal.map(e=>{const li=document.createElement("li");li.textContent=String(e.seq).padStart(3,"0")+" / "+e.type+(e.payload!==null?" / "+e.payload:"");return li}));$("journal").scrollTop=$("journal").scrollHeight;
 const rows=s.report?.result.faces??[];
 $("faces").replaceChildren(...rows.map(f=>{const tr=document.createElement("tr");for(const v of [f.id,f.expectedUm.toFixed(3),f.offsetUm.toFixed(3),f.tangentUm.toFixed(3),f.pass?"MATCH":"FLAG"]){const td=tr.insertCell();td.textContent=v}return tr}));
 const result=s.report?.result,p1=result?.faces.find(f=>f.id==="P1");
 $("outcome").textContent=result?(result.passed?"MATCH · ":"FLAG · ")+result.witnessId:"No read-only report yet.";
 $("outcome").dataset.flag=result&&!result.passed?"true":"false";
 $("p1").textContent=p1?(p1.contactOpen?"P1 remains open in the authored geometry.":"P1 has a "+p1.offsetUm.toFixed(3)+" µm pre-authored offset mismatch. Not a measured coating defect."):"P1 contact status not inspected.";
 $("report-revision").textContent=result?"Reporting revision "+result.revision+", witness material R"+s.specimen.materialRevision+" unchanged. Mathematical tolerance 1×10⁻⁶ µm, not instrument accuracy.":"Reporting revision is not a material revision. Mathematical comparison tolerance is not instrument accuracy.";
 const applied=updateModel?rig?.setState(s,!s.held):true;
 draw(s);return applied!==false;
}
function draw(s){
 if(!readWitness)return;
 const light=document.documentElement.dataset.theme==="light",ctx=$("diagram").getContext("2d");
 const bg=light?"#e7decf":"#26231f",ink=light?"#41392e":"#e6d7bf",muted=light?"#806c51":"#b5a58a",sample=light?"#b8a88f":"#605748",accent=light?"#745335":"#d8b480";
 ctx.fillStyle=bg;ctx.fillRect(0,0,620,250);
 if(!s){
  ctx.fillStyle=ink;ctx.font="bold 18px 'BTS Gothic',sans-serif";ctx.fillText("NO DURABLE STATE RECOVERED",22,34);
  ctx.font="14px 'BTS Century',serif";ctx.fillText("No saved witness coordinates are available.",22,64);
  $("tag-readout").textContent="Saved witness unknown; no coordinates recovered.";return;
 }
 const face=(s.report?.result.faces||readWitness(s.which).faces).find(f=>f.id===s.face);
 ctx.fillStyle=ink;ctx.font="bold 18px 'BTS Gothic',sans-serif";ctx.fillText(face.id+" / "+face.label,22,30);
 ctx.font="14px 'BTS Century',serif";ctx.fillText("Local normal section · vertical graphic offset exaggerated",22,52);
 const baseline=150;ctx.fillStyle=sample;ctx.fillRect(80,baseline,460,44);
 ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(80,baseline);ctx.lineTo(540,baseline);ctx.stroke();
 ctx.strokeStyle=muted;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(75,baseline+24);ctx.lineTo(75,75);ctx.lineTo(70,85);ctx.moveTo(75,75);ctx.lineTo(80,85);ctx.stroke();
 ctx.fillStyle=ink;ctx.font="13px 'BTS Gothic',sans-serif";ctx.fillText("NORMAL",24,70);ctx.fillText("BEFORE TAG",82,180);
 if(face.mask){ctx.fillStyle="#a38550";ctx.fillRect(263,baseline,94,9);ctx.fillStyle=ink;ctx.fillText("P1 PROTECTED",234,217)}
 if(s.report){
  const y=baseline-face.offsetUm*23;
  ctx.strokeStyle=accent;ctx.lineWidth=2.5;ctx.setLineDash([9,5]);ctx.beginPath();ctx.moveTo(205,y);ctx.lineTo(435,y);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle=ink;ctx.font="bold 17px 'BTS Gothic',sans-serif";ctx.fillText("Δ normal = "+face.offsetUm.toFixed(3)+" µm",210,Math.max(74,y-9));
  ctx.font="14px 'BTS Century',serif";ctx.fillText("Tangent = "+face.tangentUm.toFixed(3)+" µm · "+(face.pass?"MATCH":"FLAG"),245,239);
 }else{ctx.fillStyle=ink;ctx.fillText("Read authored tags to calculate their geometric offset.",125,91)}
 $("tag-readout").textContent="Declared unit normal "+formatPoint(face.normal)+"\nBefore "+formatPoint(face.before)+" µm   After "+formatPoint(face.after)+" µm\nFrame: "+readWitness(s.which).frame+".";
}
function motionFailure(info){
 if(!session)return;
 if(!info.recovered){session.lose();authority("Dry scene recovery unavailable; input held. Reload or restore rendering context.")}
 else refresh(false);
 show(info.recovered?"Dry scene update interrupted; saved canonical witness pose rendered. Motion not verified.":"Dry scene update interrupted; saved journal retained, renderer unavailable. Input held.");
}
function act(type,payload=null,source="operator"){
 if(session&&rig&&!rig.contextReady){session.lose();authority("Rendering context unavailable; input held.");return}
 if(!session?.writable){show("Read-only: no active writer.");return}
 if(rig.busy&&type!=="hold"){show("Wait for the dry display transfer to settle.");refresh(false);return}
 try{
  session.act(type,payload);lastInput=source;if(!refresh())return;
  show(type==="inspect"?"Read authored coordinates. No material changed.":"Recorded "+type+" · "+source);
 }catch(e){show(e.message);refresh(false);if(!session.writable)$("authority").textContent=session.error||"Read-only";}
}
function download(name,value,type="application/json"){const b=new Blob([value],{type}),url=URL.createObjectURL(b),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function theme(value){document.documentElement.dataset.theme=value;$("theme").textContent=value==="dark"?"Light theme":"Dark theme";rig?.theme(value);if(session)draw(session.recoveredEnvelope?.state??null)}
async function init(){
 const initial=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";theme(initial);
 for(const k of document.querySelectorAll("[data-act], #which, #face, #import-btn, #repair-btn, #export, #export-report"))k.disabled=true;
 const [witnessBytes,modelBytes,nativeGz]=await Promise.all([verified("/equipment/03-08/witness.mjs",SOURCE.witness),verified("/equipment/03-08/labcoter2.glb",SOURCE.model),verified("/simulations/crystal-palace/working-models/03-08.glb.gz",SOURCE.installed)]);
 const native=await new Response(new Blob([nativeGz]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
 if(await digest(native)!==SOURCE.decoded)throw Error("Decoded prior model digest mismatch");
 const url=URL.createObjectURL(new Blob([witnessBytes],{type:"text/javascript"}));let comparator;
 try{comparator=await import(url)}finally{URL.revokeObjectURL(url)}
 const nominal=comparator.inspect(comparator.witness("masked")),fault=comparator.inspect(comparator.witness("contact-mark"));
 if(!nominal.passed||fault.passed||nominal.faces.map(f=>f.offsetUm).join()!=="2.5,2.5,0"||fault.faces.map(f=>f.offsetUm).join()!=="2.5,2.5,0.5")throw Error("Original dry comparator verification refused");
 readWitness=comparator.witness;const machine=makeStation(comparator.witness,comparator.inspect);
 rig=createRig($("instrument"),makeGeometry(modelBytes,native),readWitness,act,motionFailure);
 theme(initial);await document.fonts.ready;session=storeSession(machine,{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});
 if(!rig.setState(session.recoveredEnvelope?.state??null,false))throw Error("Initial canonical dry scene refused");
 $("instrument").addEventListener("webglcontextlost",e=>{e.preventDefault();session.lose();rig.lose();authority("WebGL context lost; input held.")});
 $("instrument").addEventListener("webglcontextrestored",()=>{try{rig.restore();if(!rig.contextReady)throw Error("Canonical renderer unavailable");session.restore();authority(session.error||"Context restored; "+(session.writable?"writer ready":"read-only"))}catch(e){session.lose();authority("Context recovery refused: "+e.message)}});
 addEventListener("storage",e=>{if(e.key===KEY){session.external();authority(session.error)}});
 addEventListener("pagehide",()=>{departed=true;session.lose();release()});
 release=await acquireLease(session,authority);if(departed)release();
 if(!rig.setState(session.recoveredEnvelope?.state??null,false)){release();throw Error("Leased canonical dry scene refused")};refresh(false);
 show(session.writable?"Verified source model and original dry comparator. Ready.":session.error||"Inspection only.");
 Object.defineProperty(window,"labcoterInspection",{value:Object.freeze({snapshot:()=>JSON.parse(JSON.stringify(session.recoveredEnvelope)),canExport:()=>session.canExport,metrics:()=>rig.metrics(),project:(name,local)=>rig.project(name,local),firstHit:(name,local)=>rig.firstHit(name,local),lastInput:()=>lastInput,writable:()=>session.writable,busy:()=>rig.busy,corrupt:()=>session.corrupt,canImport:()=>session.canImport,canRepair:()=>session.canRepair}),writable:false,configurable:false});
}
for(const b of document.querySelectorAll("[data-act]"))b.addEventListener("click",e=>{if(e.isTrusted)act(b.dataset.act)});
$("which").addEventListener("change",e=>{if(e.isTrusted)act("select",e.target.value)});
$("face").addEventListener("change",e=>{if(e.isTrusted)act("face",e.target.value)});
for(const b of document.querySelectorAll("[data-pose]"))b.addEventListener("click",()=>rig?.setPose(b.dataset.pose));
for(const b of document.querySelectorAll("[data-exterior]"))b.addEventListener("click",e=>{
 if(!e.isTrusted||!rig)return;
 const mode=rig.setVariant(b.dataset.exterior);
 for(const x of document.querySelectorAll("[data-exterior]"))x.setAttribute("aria-pressed",String(x===b));
 $("exterior-status").textContent={source:"Original donor geometry and materials · same authored dry fixtures",prior:"Prior green donor + 32 compatible historical side vents · original materials",refined:"Refined exterior · source-informed static interpretation; dimensions of added details inferred"}[mode];
});
$("labels").addEventListener("click",e=>{if(e.isTrusted&&rig){const on=rig.setLabels($("labels").getAttribute("aria-pressed")!=="true");$("labels").setAttribute("aria-pressed",String(on));}});
$("theme").addEventListener("click",()=>theme(document.documentElement.dataset.theme==="light"?"dark":"light"));
$("export").addEventListener("click",()=>{if(!session?.canExport)return;const raw=session.export();if(session.corrupt)download("Labcoter2-damaged-storage.utf16le.bin",forensicBytes(raw),"application/octet-stream");else download("Labcoter2-dry-session.json",raw)});
$("export-report").addEventListener("click",()=>{const r=session?.recoveredEnvelope?.state.report?.result;if(r)download(r.witnessId+"-inspection.json",JSON.stringify(r))});
$("import-btn").addEventListener("click",()=>{if(session?.canImport)$("import-file").click()});
$("repair-btn").addEventListener("click",()=>{if(session?.canRepair)$("repair-file").click()});
async function upload(e,repair){
 const input=e.target;
 try{
  const f=input.files[0];if(!f)return;if(f.size>12000000)throw Error("File too large");
  if(rig.busy)throw Error("Wait for dry display transfer to settle");
  if(!rig.contextReady){session.lose();throw Error("Rendering context unavailable")}
  const token=session.beginImport(repair);show("Reading selected file and checking the saved record…");
  const raw=await f.text();
  if(rig.busy)throw Error("Wait for dry display transfer to settle");
  if(!rig.contextReady){session.lose();throw Error("Rendering context unavailable")}
  const contextReady=()=>rig.contextReady&&!rig.busy,prepared=session.prepareImport(token,raw,{contextReady});
  const confirmed=window.confirm(repair?"Replace the damaged saved record with this validated dry session? The original record will no longer be stored here. Export it first if needed.":"Replace this recovered terminal dry session with the selected validated journal? The current journal will be replaced.");
  if(!confirmed){show("Replacement canceled; existing record unchanged.");return}
  session.commitImport(prepared,{confirmed,contextReady});
  if(!rig.setState(session.recoveredEnvelope?.state??null,false)){refresh(false);return}refresh(false);
  $("authority").textContent="Exclusive writer lease; validated dry session restored.";
  show(repair?"Damaged record repaired after explicit confirmation and complete journal replay.":"Session restored after explicit confirmation and complete journal replay.");
 }catch(err){show((repair?"Repair refused: ":"Import refused: ")+err.message);refresh(false)}
 finally{input.value=""}
}
$("import-file").addEventListener("change",e=>upload(e,false));$("repair-file").addEventListener("change",e=>upload(e,true));
init().catch(e=>{$("authority").textContent="Station held: "+e.message;show("Source or rendering verification failed. No writer acquired.");console.error(e)});
