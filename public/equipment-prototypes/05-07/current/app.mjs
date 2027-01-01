import {SOURCE,makeStation,JOURNAL_MAX,recoveryCost,terminal,parked,blank} from "./state.mjs";
import {digest,verified,storeSession,acquireLease,KEY,forensicBytes,isLocalStorageMutation,canRevealHeldCanvas} from "./session.mjs";
import {makeGeometry,decodeSourceTextures,createRig} from "./rig.mjs";
import {driveCommand,DETAIL_ACTIONS} from "./physical-detail.mjs";
import {createReplacementConsent} from "./consent.mjs";
const $=id=>document.getElementById(id),decode=new TextDecoder(),encode=new TextEncoder();
let machine,M,session,rig,release=()=>{},departed=false,lastInput="none",importPending=false,selected=0;
const consent=createReplacementConsent({dialog:$("replacement-consent"),title:$("replacement-consent-title"),message:$("replacement-consent-message"),cancel:$("replacement-cancel"),accept:$("replacement-confirm")});
const inputIds=["stage-x","stage-y","stage-angle","tip-x","tip-y","tip-gap","selected-tip","source-mode","contact-ohm"],exportIds=["export-result","export-csv","export-wave","export-receipt"];
const show=msg=>$("event").textContent=msg;
function authority(msg){$("authority").textContent=session?.error||msg;refresh(false)}
function relinquish(){release();release=()=>{}}
function storageHold(){if(session?.storageFault)relinquish()}
function disable(){for(const el of document.querySelectorAll("[data-act],"+[...inputIds,...exportIds,"export","import-btn","repair-btn","new-btn"].map(id=>"#"+id).join(",")))el.disabled=true}
const fmt=(v,d=3)=>v===null?"—":Number(v).toFixed(d);
function fillDL(el,rows){el.replaceChildren(...rows.flatMap(([a,b])=>{const d=document.createElement("dt"),v=document.createElement("dd");d.textContent=a;v.textContent=b;return[d,v]}))}
function tr(values){const n=document.createElement("tr");for(const v of values)n.insertCell().textContent=v;return n}
function selectTip(i){if(![0,1].includes(i))return;selected=i;refresh(false)}
const NS="http://www.w3.org/2000/svg";
function svg(tag,attrs={},text){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;return n}
function put(parent,tag,attrs,text){const n=svg(tag,attrs,text);parent.append(n);return n}
function axesLine(g,x1,y1,x2,y2,klass="axis"){put(g,"line",{x1,y1,x2,y2,class:klass})}
const SCALE=220000, CX=400,CY=255,X=x=>CX+x*SCALE,Y=y=>CY-y*SCALE;
function scope(s){
 const g=$("scope");g.replaceChildren();put(g,"rect",{width:800,height:500,class:"section-bg"});
 put(g,"text",{x:22,y:35,class:"label"},s?"Station frame · ideal point alignment":"No durable state recovered");
 if(!s)return;
 axesLine(g,55,CY,745,CY);axesLine(g,CX,62,CX,435);
 put(g,"text",{x:735,y:CY-10},"+x");put(g,"text",{x:CX+10,y:65},"+y");
 // Fixed 100 µm scale in the same frame and independent accessible label.
 const len=.0001*SCALE;axesLine(g,28,465,28+len,465,"scale");axesLine(g,28,459,28,471,"scale");axesLine(g,28+len,459,28+len,471,"scale");put(g,"text",{x:28+len+13,y:471},"100 µm");
 if(s.custody!=="chuck"||s.mechanical.drawerOpen){put(g,"text",{x:65,y:100},"Coupon not in inserted probing position");return}
 const q=s.mechanical,project=p=>[X(p.xM),Y(p.yM)],clip=put(g,"defs"),cp=put(clip,"clipPath",{id:"reticle-clip"});put(cp,"rect",{x:35,y:52,width:730,height:390});
 const group=put(g,"g",{"clip-path":"url(#reticle-clip)"});
 const [w,h]=s.specimen.sizeM,poly=(x,y,w,h)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>project(M.toWorld({xM:x+a*w/2,yM:y+b*h/2},q.stage)).join(",")).join(" ");
 put(group,"polygon",{points:poly(0,0,w,h),class:"outline"});
 for(const p of s.specimen.pads){
   const c=project(M.toWorld(p,q.stage));put(group,"polygon",{points:poly(p.xM,p.yM,p.widthM,p.heightM),class:"pad"});
   if(c[0]>75&&c[0]<725&&c[1]>80&&c[1]<400)put(group,"text",{x:c[0],y:c[1]-25,"text-anchor":"middle"},p.id)
 }
 for(let i=0;i<2;i++){
   const t=q.tips[i],x=X(t.xM),y=Y(t.yM),color=i?"lo":"hi";
   if(x<35||x>765||y<52||y>442)continue;
   const r=put(group,"circle",{cx:x,cy:y,r:i===selected?11:7,class:color+" tip-marker"});r.setAttribute("data-point",t.id);
   axesLine(group,x-17,y,x+17,y,color);axesLine(group,x,y-17,x,y+17,color);
   put(group,"text",{x:x+(i?20:-20),y:y+34,"text-anchor":i?"start":"end"},t.id)
 }
}
function graph(s){
 const g=$("iv");g.replaceChildren();put(g,"rect",{width:800,height:460,class:"section-bg"});
 const result=s?.report;put(g,"text",{x:22,y:35,class:"label"},!s?"No durable state recovered":result?"Modeled terminal I–V":"No analytical sweep");
 if(!result)return;
 const rows=result.rows,vm=Math.max(.001,...rows.map(x=>Math.abs(x.requestedV)),...rows.map(x=>Math.abs(x.terminalV))),im=Math.max(.000001,...rows.map(x=>Math.abs(x.currentA)));
 const xp=v=>420+v/vm*310,yp=i=>226-i/im*155;
 axesLine(g,110,226,730,226);axesLine(g,420,70,420,382);axesLine(g,110,70,730,70);axesLine(g,110,382,730,382);
 put(g,"text",{x:105,y:62,"text-anchor":"end"},fmt(im*1000,3));put(g,"text",{x:105,y:389,"text-anchor":"end"},"−"+fmt(im*1000,3));
 put(g,"text",{x:100,y:230,"text-anchor":"end"},"0");put(g,"text",{x:25,y:52},"I (mA)");put(g,"text",{x:110,y:418,"text-anchor":"middle"},"−"+fmt(vm,3));put(g,"text",{x:420,y:418,"text-anchor":"middle"},"Terminal V");put(g,"text",{x:730,y:418,"text-anchor":"middle"},"+"+fmt(vm,3));
 put(g,"polyline",{points:rows.map(v=>xp(v.terminalV)+","+yp(v.currentA)).join(" "),class:"trace"});
 for(const r of rows)put(g,"circle",{cx:xp(r.terminalV),cy:yp(r.currentA),r:5,class:r.compliance?"limit-point":"trace-point"});
 put(g,"text",{x:728,y:447,"text-anchor":"end"},rows.filter(v=>v.compliance).length+" compliance point(s)")
}
function report(s){
 const r=s?.report;$("outcome").textContent=!s?"No durable state recovered; no report.":r?"Report R1 · "+r.topology.replaceAll("-"," ").toUpperCase():"No analytical result yet.";
 fillDL($("report"),r?[["Sample",r.sampleId+" / parent R0"],["HI / LO",r.contacts.map(v=>v.padId??v.status).join(" / ")],["DUT resistance",r.dutOhm===null?"Unresolved (open)":fmt(r.dutOhm,3)+" Ω"],["Terminal resistance",r.terminalOhm===null?"Unresolved (open)":fmt(r.terminalOhm,3)+" Ω"],["Stage at calculation",fmt(r.stage.xM*1000)+", "+fmt(r.stage.yM*1000)+" mm · "+fmt(r.stage.thetaRad*180/Math.PI,2)+"°"],["Voltage request",r.provenance.source],["Compliance",String(r.rows.filter(v=>v.compliance).length)+" of "+r.rows.length],["Continuity proxy",r.continuity?"≤ 50 Ω": "No"],["Physical coupon","R0 unchanged"],["Provenance","Simulated, not measured"]]:[]);
 $("rows").replaceChildren(...(r?.rows??[]).map(v=>tr([fmt(v.timeS,3),fmt(v.requestedV,3),fmt(v.terminalV,3),fmt(v.currentA*1000,4),v.compliance?"YES":"—"])));
 graph(s);
}
function holdCanvas(held){const c=$("instrument");c.dataset.unrecoveredGraphics=held?"held":"clear";c.inert=held;if(held)c.setAttribute("aria-hidden","true");else c.removeAttribute("aria-hidden");$("graphics-held").hidden=!held}
function refresh(updateModel=true){
 if(!session)return;const e=session.recoveredEnvelope,s=e?.state;$("reference-only").hidden=!!s;
 if(!s){
  holdCanvas(true);disable();$("sample").textContent="Unknown saved coupon";
  for(const id of ["lid","drawer-state","custody","revision"])$(id).textContent="Unknown saved state";for(const id of inputIds)$(id).value="";
  $("stage-coordinate").textContent="No recovered stage coordinates.";$("contact-status").textContent="No recovered probes.";$("source-status").textContent="No recovered ideal source.";
  $("scope-status").textContent="No saved coupon or contact coordinates recovered.";$("contacts").replaceChildren();$("journal").replaceChildren();$("journal-count").textContent="Unreadable record";$("record-status").textContent=session.corrupt?"No durable state recovered. Original damaged text preserved. Export it before explicitly repairing.":"No durable state recovered; reload after storage is available. No current raw export, import or mutation.";
  $("export").disabled=!session.canExport;$("export").textContent=session.corrupt?"Export damaged raw (exact UTF-16LE)":"Export unavailable";$("repair-btn").hidden=!session.corrupt;$("repair-btn").disabled=!session.canRepair;
  report(null);scope(null);const ok=rig?.setState(null,false);if(canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);return true;
 }
 const q=s.mechanical,loaded=s.custody==="chuck",n=parked(s),up=blank(s),w=session.writable&&!s.held,ready=loaded&&!q.drawerOpen,t=q.tips[selected],r=s.report;
 $("sample").textContent=s.specimen.sampleId+" / physical R0";$("lid").textContent=q.shieldOpen?"Open (dry)":"Closed (dry)";$("drawer-state").textContent=q.drawerOpen?"Extended (dry)":"Inserted";$("custody").textContent=loaded?"Source chuck":"Staging tray";$("revision").textContent="Physical R0 / "+(r?"report R1":"no report");
 const buttons={shield:up&&n&&!q.drawerOpen,drawer:q.shieldOpen&&up&&n,load:!loaded&&q.shieldOpen&&q.drawerOpen&&up&&n,return:loaded&&q.shieldOpen&&q.drawerOpen&&up&&n,stage:ready&&up,park:ready&&up&&!n,tip:ready,aim:ready&&t.gapM>M.METRIC.contactGapM,miss:ready&&t.gapM>M.METRIC.contactGapM,"land-hi":ready,"land-lo":ready,connect:true,run:ready&&!q.shieldOpen&&q.connected&&!r,hold:!s.held,release:s.held};
 for(const b of document.querySelectorAll("[data-act]")){const k=b.dataset.act;b.disabled=!session.writable||!buttons[k]||(s.held&&k!=="release")}
 document.querySelector('[data-act="shield"]').textContent=q.shieldOpen?"Close dry shield":"Open dry shield";document.querySelector('[data-act="drawer"]').textContent=q.drawerOpen?"Insert rollout":"Extend rollout";
 for(let i=0;i<2;i++)document.querySelector('[data-act="land-'+(i?"lo":"hi")+'"]').textContent=(q.tips[i].gapM>M.METRIC.contactGapM?"Land ":"Raise ")+q.tips[i].id;
 document.querySelector('[data-act="connect"]').textContent=q.connected?"Disconnect logical HI / LO":"Connect logical HI / LO";
 const vals={"stage-x":fmt(q.stage.xM*1000,6),"stage-y":fmt(q.stage.yM*1000,6),"stage-angle":fmt(q.stage.thetaRad*180/Math.PI,6),"tip-x":fmt(t.xM*1e6,6),"tip-y":fmt(t.yM*1e6,6),"tip-gap":fmt(t.gapM*1e6,6),"selected-tip":String(selected),"source-mode":String(s.sourceMode),"contact-ohm":String(q.contactOhm)};
 for(const [id,value] of Object.entries(vals)){$(id).value=value;$(id).disabled=id==="selected-tip"?false:!w||(id.startsWith("stage-")&&!buttons.stage)||(id.startsWith("tip-")&&!ready)}
 $("stage-coordinate").textContent="Saved stage: "+fmt(q.stage.xM*1000)+", "+fmt(q.stage.yM*1000)+" mm / "+fmt(q.stage.thetaRad*180/Math.PI,2)+"°.";
 const current=q.tips.map(t=>M.pick(t,q));$("contact-status").textContent=current.map(v=>v.tipId+": "+(v.padId??v.status)).join(" · ");
 $("contacts").replaceChildren(...q.tips.map((t,i)=>tr([t.id,fmt(t.xM*1e6,1)+" / "+fmt(t.yM*1e6,1),fmt(t.gapM*1e6,1),current[i].padId??current[i].status])));
 $("source-status").textContent=q.connected?"Logical link enabled. "+q.sweep.voltagesV.length+" modeled points, "+fmt(q.sweep.currentLimitA*1000,3)+" mA limit; "+q.sweep.source:"Logical link disconnected; no source calculation.";
 const offscreen=ready?s.specimen.pads.map(p=>M.toWorld(p,q.stage)).filter(p=>X(p.xM)<35||X(p.xM)>765||Y(p.yM)<52||Y(p.yM)>442).length:0;
 $("scope-status").textContent=ready?("Fixed station-frame view · selected "+t.id+" · "+offscreen+" pad center(s) outside reticle."): "Coupon not in inserted probing position.";
 $("export").disabled=!session.canExport;$("export").textContent="Export session";$("repair-btn").hidden=true;$("repair-btn").disabled=true;$("import-btn").disabled=!session.canImport;$("new-btn").disabled=!session.canImport;
 for(const id of exportIds)$(id).disabled=!r||!terminal(s)||!session.canExport;
 $("journal-count").textContent=e.journal.length+" / "+JOURNAL_MAX+" events";$("record-status").textContent=session.canImport?"Terminal replacement only after explicit confirmation.":"Ordered terminal recovery reserve: "+recoveryCost(s)+" events. Return and park before replacement.";
 $("journal").replaceChildren(...e.journal.map(v=>{let li=document.createElement("li");li.textContent=String(v.seq).padStart(3,"0")+" / "+v.type+(v.payload===null?"":" / "+JSON.stringify(v.payload));return li}));$("journal").scrollTop=$("journal").scrollHeight;
 const held=$("instrument").dataset.unrecoveredGraphics==="held",ok=updateModel||held?rig?.setState(s,updateModel&&!held&&!s.held):true;if(held&&canRevealHeldCanvas(ok,rig?.contextReady))holdCanvas(false);
 scope(s);report(s);return ok!==false;
}
function motionFault(info){
 if(!session)return;
 if(!info.recovered){session.lose();relinquish();authority("Canonical graphics unavailable; writer released. Reload required.")}
 else refresh(false);
 show(info.recovered?"Dry motion interrupted; saved canonical pose restored, motion not verified.":"Saved journal retained; renderer unavailable and writer released.");
}
function act(type,payload=null,source="operator"){
 if(session&&rig&&!rig.contextReady){session.lose();relinquish();authority("Rendering context unavailable; writer released.");return}
 if(!session?.writable){show("Read-only: no current writer.");return}
 if(rig.busy&&type!=="hold"){show("Wait for dry display motion to settle.");return}
 try{session.act(type,payload);lastInput=source;if(!refresh())return;show(type==="run"?"Calculated exact synthetic DC report. Physical coupon remains R0.":"Recorded "+type+" · "+source)}
 catch(err){storageHold();show(err.message);refresh(false);if(!session.writable)$("authority").textContent=session.error||"Read-only"}
}
function sourceAction(action,name,direction=1){
 const s=session?.recoveredEnvelope?.state;
 if(action==="coupon"){if(s)act(s.custody==="tray"?"load":"return",null,name)}
 else if(action==="land-hi"||action==="land-lo")act("land",action==="land-hi"?0:1,name);
 else if(Object.values(DETAIL_ACTIONS).includes(action)){
  if(!s)return;try{const next=driveCommand(s,action,direction);if(!next){show("Dry drive is at the modeled endpoint.");return}act(next.type,next.payload,name)}catch(e){show(e.message)}
 }else act(action,null,name)
}
function control(action){
 if(action==="stage")act("stage",{xM:$("stage-x").valueAsNumber/1000,yM:$("stage-y").valueAsNumber/1000,thetaRad:$("stage-angle").valueAsNumber*Math.PI/180});
 else if(action==="tip")act("tip",{index:selected,xM:$("tip-x").valueAsNumber/1e6,yM:$("tip-y").valueAsNumber/1e6,gapM:$("tip-gap").valueAsNumber/1e6});
 else if(action==="aim"||action==="miss")act(action,selected);else if(action==="land-hi"||action==="land-lo")act("land",action==="land-hi"?0:1);else act(action);
}
function theme(value){document.documentElement.dataset.theme=value;$("theme").textContent=value==="dark"?"Light theme":"Dark theme";rig?.theme(value)}
function download(name,value,type="application/json"){const b=new Blob([value],{type}),url=URL.createObjectURL(b),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
async function moduleFrom(bytes){const url=URL.createObjectURL(new Blob([bytes],{type:"text/javascript"}));try{return await import(url)}finally{URL.revokeObjectURL(url)}}
async function acquire(){const unlock=await acquireLease(session,authority);if(departed||!rig.contextReady||session.storageFault){unlock();return}release=unlock;if(!rig.setState(session.recoveredEnvelope?.state??null,false)){relinquish();session.lose();throw Error("Leased canonical dry scene refused")}refresh(false)}
// Trusted actual top-level departure is effective even while pinned assets
// are asynchronously loading; no late writer can acquire after departure.
addEventListener("pagehide",e=>{if(e.isTrusted!==true||e.currentTarget!==window||(e.target!==window&&e.target!==document))return;departed=true;session?.lose();rig?.depart();relinquish();consent.abort()},true);
addEventListener("pageshow",e=>{if(e.isTrusted===true&&e.currentTarget===window&&e.persisted)location.reload()},true);
async function init(){
 if(departed)return;
 holdCanvas(true);theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");disable();
 const p="/equipment/05-07/",urls={model:p+"summit-11000b.glb",solver:"./solver.mjs",manifest:p+"xr-manifest.json",coupon:p+"coupon-example.json",acceptance:p+"acceptance.json",contract:p+"contract.schema.json",contact:p+"contact-example.json",csv:p+"contact-example.csv",open:p+"open-example.json",setup:p+"keithley-setup.json",waveform:p+"settled-volts.json",verification:p+"verification.json",installed:"/simulations/crystal-palace/working-models/05-07.glb.gz"};
 const assets=Object.fromEntries(await Promise.all(Object.entries(urls).map(async ([k,url])=>[k,await verified(url,SOURCE[k])])));
 if(departed)return;
 const native=await new Response(new Blob([assets.installed]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();if(await digest(native)!==SOURCE.decoded)throw Error("Decoded historical installed model mismatch");
 M=await moduleFrom(assets.solver);const j=k=>JSON.parse(decode.decode(assets[k]));machine=makeStation(M,j("coupon"),j("setup"),j("contact"),j("open"),j("waveform"));
 // Independently replay fixed published teaching source fixtures, not just
 // verify byte hashes. Distinct open and typed-voltage cases.
 const check=M.state();for(let i=0;i<2;i++)M.act(check,"tip",{index:i,...check.tips[i],gapM:0});const normal=M.act(check,"run");
 if(JSON.stringify(normal)!==JSON.stringify(j("contact"))||M.csv(normal)!==decode.decode(assets.csv))throw Error("Source conducting report replay mismatch");
 M.act(check,"tip",{index:0,...check.tips[0],gapM:1e-6});if(JSON.stringify(M.act(check,"run"))!==JSON.stringify(j("open")))throw Error("Source raised-tip report mismatch");
 M.act(check,"tip",{index:0,...check.tips[0],gapM:0});M.act(check,"smu",j("setup"));if(JSON.stringify(M.waveform(M.act(check,"run")))!==JSON.stringify(j("waveform")))throw Error("Source settled voltage replay mismatch");
 const textures=await decodeSourceTextures(assets.model);await document.fonts.ready;if(departed)return;
 rig=createRig($("instrument"),makeGeometry(assets.model,textures),machine.sourceFixture,sourceAction,selectTip,motionFault);theme(document.documentElement.dataset.theme);
 if(!rig.contextReady)throw Error("WebGL context unavailable before lease");
 session=storeSession(machine,{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});
 if(!rig.setState(session.recoveredEnvelope?.state??null,false))throw Error("Initial canonical dry scene refused");
 $("instrument").addEventListener("webglcontextlost",e=>{if(!rig.acceptGraphics(e))return;e.preventDefault();session.lose();rig.lose();relinquish();authority("WebGL context lost; writer released.")});
 $("instrument").addEventListener("webglcontextrestored",async e=>{if(!rig.acceptGraphics(e)||departed)return;try{rig.restore();if(!rig.contextReady)throw Error("Canonical renderer unavailable");if(session.storageFault){rig.setState(null,false);authority(session.error);return}session.restore();await acquire();authority(session.error||"Context restored; "+(session.writable?"writer ready":"read-only"))}catch(e){session.lose();relinquish();authority("Context recovery refused: "+e.message)}});
 addEventListener("storage",e=>{if(e.isTrusted!==true)return;let relevant=false;try{relevant=isLocalStorageMutation(e,localStorage)}catch{relevant=e.isTrusted===true&&(e.key===KEY||e.key===null)}if(relevant){session.external();relinquish();authority(session.error)}});
 await acquire();refresh(false);
 $("supplied").textContent="Original source conducting, lifted-tip and typed 09-03 settled-voltage fixtures independently replayed byte-exact. Enhanced physical depiction uses the same named source owners and modeled dry geometry. All values are teaching predictions, not measured values.";
 show(session.writable?"Verified exact source model and original electrical calculation. Ready.":session.error||"Inspection only.");
 Object.defineProperty(window,"summitInspection",{value:Object.freeze({snapshot:()=>JSON.parse(JSON.stringify(session.recoveredEnvelope)),canExport:()=>session.canExport,metrics:()=>rig.metrics(),project:(name,local)=>rig.project(name,local),lastInput:()=>lastInput,writable:()=>session.writable,busy:()=>rig.busy,corrupt:()=>session.corrupt,canImport:()=>session.canImport,canRepair:()=>session.canRepair}),writable:false,configurable:false});
}
for(const b of document.querySelectorAll("[data-act]"))b.addEventListener("click",e=>{if(e.isTrusted)control(b.dataset.act)});
for(const b of document.querySelectorAll("[data-pose]"))b.addEventListener("click",e=>{if(e.isTrusted)rig?.pose(b.dataset.pose)});
$("selected-tip").addEventListener("change",e=>{if(e.isTrusted)selectTip(Number(e.target.value))});
$("source-mode").addEventListener("change",e=>{if(e.isTrusted)act("source",Number(e.target.value))});
$("contact-ohm").addEventListener("change",e=>{if(e.isTrusted)act("contactOhm",e.target.valueAsNumber)});
$("scope").addEventListener("click",e=>{
 if(!e.isTrusted||!session?.recoveredEnvelope)return;const t=session.recoveredEnvelope.state.mechanical.tips[selected],s=$("scope"),p=s.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const at=p.matrixTransform(s.getScreenCTM().inverse());
 if(at.x<35||at.x>765||at.y<52||at.y>442)return;act("tip",{index:selected,xM:(at.x-CX)/SCALE,yM:(CY-at.y)/SCALE,gapM:t.gapM},"reticle")
});
$("theme").addEventListener("click",()=>theme(document.documentElement.dataset.theme==="dark"?"light":"dark"));
$("export").addEventListener("click",()=>{if(!session?.canExport)return;try{const raw=session.export();if(session.corrupt)download("Summit-damaged-storage.utf16le.bin",forensicBytes(raw),"application/octet-stream");else download("Summit-dry-session.json",raw)}catch(e){storageHold();authority(e.message);show(e.message)}});
async function product(kind){
 const original=session?.recoveredEnvelope,s=original?.state;if(!s?.report||!terminal(s))return;
 const saved=session.export(),raw=JSON.stringify(s.report),csv=M.csv(s.report),wave=JSON.stringify(M.waveform(s.report));
 if(kind==="result"){download(s.specimen.sampleId+"-contact-R1.json",raw);return}if(kind==="csv"){download(s.specimen.sampleId+"-contact-R1.csv",csv,"text/csv");return}if(kind==="wave"){download(s.specimen.sampleId+"-settled-volts.json",wave);return}
 const [a,b,c]=await Promise.all([digest(encode.encode(raw)),digest(encode.encode(csv)),digest(encode.encode(wave))]);
 if(session.recoveredEnvelope!==original||!terminal(session.recoveredEnvelope.state)||session.export()!==saved){show("Receipt export canceled: current record changed.");return}
 const receipt={schema:"bts.dry-probe-contact-receipt.v1",sourceStation:"05-07",sampleId:s.specimen.sampleId,reportRevision:1,parentRevision:0,physicalMaterialRevision:0,sourceFingerprints:SOURCE,exactReportSHA256:a,exactCSVSHA256:b,exactWaveformSHA256:c,originalResult:s.report,flags:s.flags};
 download(s.specimen.sampleId+"-contact-receipt-R1.json",JSON.stringify(receipt))
}
for(const kind of ["result","csv","wave","receipt"])$("export-"+kind).addEventListener("click",()=>product(kind).catch(e=>{storageHold();authority(e.message);show("Report export refused: "+e.message)}));
$("import-btn").addEventListener("click",()=>{if(session?.canImport)$("import-file").click()});$("repair-btn").addEventListener("click",()=>{if(session?.canRepair)$("repair-file").click()});
async function replacement(input,repair,newWitness=false){
 const f=input?.files?.[0];if(!f&&!newWitness)return;
 if(importPending){if(input)input.value="";show("Import refused: Another import is pending.");return}
 importPending=true;let prompted=false;
 try{
  if(f&&f.size>12000000)throw Error("File too large");
  if(rig.busy)throw Error("Wait for dry display motion to settle");
  if(!rig.contextReady){session.lose();relinquish();throw Error("Rendering context unavailable")}
  const token=session.beginImport(repair);show("Reading selected record and checking saved state…");
  const raw=newWitness?JSON.stringify(machine.make()):await f.text();if(rig.busy)throw Error("Wait for dry display motion to settle");
  if(!rig.contextReady){session.lose();relinquish();throw Error("Rendering context unavailable")}
  const contextReady=()=>rig.contextReady&&!rig.busy,prepared=session.prepareImport(token,raw,{contextReady});
  prompted=true;const confirmed=await consent.ask(repair,newWitness);if(!confirmed){show("Replacement canceled; existing record unchanged.");return}
  session.commitImport(prepared,{confirmed,contextReady});if(!rig.setState(session.recoveredEnvelope.state,false)){refresh(false);return}refresh(false);
  $("authority").textContent="Exclusive writer lease; validated session restored.";
  show(repair?"Damaged record repaired after explicit confirmation and complete journal replay.":newWitness?"New dry witness started after explicit confirmation.":"Session restored after explicit confirmation and complete journal replay.");
 }catch(err){storageHold();show((repair?"Repair refused: ":"Import refused: ")+err.message);refresh(false)}
 finally{importPending=false;if(input)input.value="";if(prompted&&!departed){const button=$(repair?"repair-btn":newWitness?"new-btn":"import-btn");(button.hidden||button.disabled?$("event"):button).focus({preventScroll:true})}}
}
$("import-file").addEventListener("change",e=>replacement(e.target,false));$("repair-file").addEventListener("change",e=>replacement(e.target,true));$("new-btn").addEventListener("click",e=>{if(e.isTrusted)replacement(null,false,true)});
init().catch(e=>{$("authority").textContent="Station held: "+e.message;show("Source or rendering verification failed. No writer acquired.");relinquish();console.error(e)});
