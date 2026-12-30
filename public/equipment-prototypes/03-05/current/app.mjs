import * as T from "/vendor/three/three.module.js";
import {OrbitControls} from "/vendor/three/OrbitControls.js";
import {SOURCE,BODY_ID,FIXTURE_ID,SURFACE_ID,makeStation,active} from "./state.mjs";
import {KEY,verified,digest,storeSession,acquireLease,forensicBytes,installContextGate} from "./session.mjs";
import {buildRig,VIEWS,prepareHistoricalTextures,handlingNeeded,handlingPose} from "./rig.mjs";
const $=id=>document.getElementById(id),canvas=$("instrument");
const controlsSelector="[data-act],[data-mode],[data-view],#dummy-id,#diameter,#offset-x,#offset-z,#initial-pm,#growth-pm,#cycles,#ideal-zero,#ideal-double,#import-btn,#repair-btn,#export,#export-fit,#export-known,#export-ideal,#export-result,#vr";
const copy=x=>JSON.parse(JSON.stringify(x)),pretty=x=>JSON.stringify(x,null,2)+"\n";
const inputs=["dummy-id","diameter","offset-x","offset-z","initial-pm","growth-pm","cycles"];
const readonlyIds=["body-state","body-id","gauge-state","diameter-state","offset-state","revision-state","fit-summary","fit-offset","fit-margin","fit-result","fit-known","surface-id","ideal-summary","ideal-added","ideal-total","ideal-zero-result","ideal-coverage","ideal-phase","handling-label","ideal-progress-label"];
let machine,solver,session,rig,renderer,contextGate,scene,camera,controls,grid,ground,releaseLease=()=>{},contextReady=false,departed=false,view="whole",mode="refined",motion=null,operationEpoch=0,operatorEpoch=0,raf=0,xrSession=null,xrSupported=false,consentPending=null,pendingPick=null,lastFrame=null,diagnostic=null,fitArchive,fitText,knownFit=false,lastInput=null,pointerDown=null,lastSyncedEnvelope=null;
const known=()=>!!session&&!session.unknown;
const liveContext=()=>!!renderer&&contextReady&&!renderer.getContext().isContextLost()&&!departed;
function currentRecord(){if(!session||session.storageBlocked)return false;if(session.verifyCurrent())return true;refresh(false,false);return false}
const observedKnown=()=>currentRecord()&&known();
const state=()=>known()?session.envelope.state:null;
const canOperate=()=>currentRecord()&&!!session?.writable&&liveContext()&&mode==="refined"&&!consentPending;
function report(s){$("event").textContent=s}
function status(s){if(s)$("authority").textContent=s;refresh(false)}
function requestDraw(){if(!liveContext()||xrSession||raf||!known())return;raf=requestAnimationFrame(frame)}
function cancelMotion(){motion=null;operationEpoch++;lastFrame=null;pointerDown=null;if(known()&&liveContext())rig.apply(state(),null,diagnostic?.fit?.result??null);requestDraw()}
function theme(next){document.documentElement.dataset.theme=next;$("theme").textContent=next==="light"?"Dark appearance":"Light appearance";if(scene){const light=next==="light";scene.background.set(light?0xe7e0d4:0x262725);ground.material.color.set(light?0xe7e0d4:0x262725);for(const m of Array.isArray(grid.material)?grid.material:[grid.material])m.color.set(light?0xb9ad99:0x756959)}requestDraw()}
function clearOutput(){for(const svg of [$("fit-plot"),$("ideal-plot")]){svg.replaceChildren();delete svg.dataset.config;delete svg.dataset.checked;delete svg.dataset.totalPm;delete svg.dataset.addedPm}}
function unavailable(s,unknownCustody=true){if(s)$("authority").textContent=s;if(unknownCustody)$("place").textContent="Dry placement unavailable";canvas.style.visibility="hidden";$("scene-unavailable").hidden=false;$("unknown-fit").hidden=false;$("unknown-ideal").hidden=false;for(const id of readonlyIds)$(id).textContent="Unavailable";$("journal").replaceChildren(Object.assign(document.createElement("li"),{textContent:"Unavailable"}));for(const id of inputs)$(id).value="";lastSyncedEnvelope=null;$("handling-progress").value=0;$("ideal-progress").value=0;clearOutput()}
const fmt=v=>v===0?"0":Math.abs(v)<.0001?v.toExponential(2):Number(v.toFixed(4)).toString();
const signed=v=>(v>0?"+":"")+fmt(v);
function chartPresentation(width){return width<=540?"compact":width<=720?"intermediate":"wide"}
function chartLayout(compact,ideal=false){
 const layout=compact?{width:360,height:330,left:72,right:340,top:48,bottom:272,tickX:63,tickY:296,xTitle:206,yTitleX:15,yTitleY:160,headerY:24}:{width:720,height:330,left:81,right:677,top:48,bottom:272,tickX:71,tickY:296,xTitle:379,yTitleX:19,yTitleY:160,headerY:24};
 // The ideal ruler permits up to eight digits plus a dot, e.g. 9999.9998.
 // Pinned Gothic advance 4.76 em: reserve 71.4 px at 15 and 80.92 at
 // 17 logical px plus the independent rotated units title and a true gap.
 // Only the ideal plot's left/tick gutter changes; fit diagram is untouched.
 if(ideal){layout.left=compact?120:128;layout.tickX=compact?110:118;layout.xTitle=(layout.left+layout.right)/2}
 return layout;
}
function chartContext(id){
 const svg=$(id),presentation=chartPresentation(svg.getBoundingClientRect().width),L=chartLayout(presentation==="compact",id==="ideal-plot");svg.replaceChildren();delete svg.dataset.config;delete svg.dataset.checked;delete svg.dataset.totalPm;delete svg.dataset.addedPm;svg.dataset.chartPresentation=presentation;svg.setAttribute("viewBox","0 0 "+L.width+" "+L.height);const ns="http://www.w3.org/2000/svg";
 const add=(tag,a,txt)=>{const o=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(a))o.setAttribute(k,v);if(txt!==undefined)o.textContent=txt;svg.append(o);return o};return {svg,L,add};
}
function plotFit(s){
 const {svg,L,add}=chartContext("fit-plot");if(!s||!s.positioned||motion)return;
 const c=s.configuration,scale=1.12,cx=L.width/2,cy=155,X=v=>cx+v*scale,Z=v=>cy+v*scale;
 for(const tick of [-100,-50,0,50,100]){add("line",{x1:X(tick),x2:X(tick),y1:Z(-100),y2:Z(100),class:"axis"});add("line",{x1:X(-100),x2:X(100),y1:Z(tick),y2:Z(tick),class:"axis"});add("text",{x:X(tick),y:Z(100)+20,"text-anchor":"middle"},String(tick));add("text",{x:X(-100)-11,y:Z(tick)+4,"text-anchor":"end"},String(tick))}
 add("text",{x:cx,y:323,"text-anchor":"middle"},"X offset (mm)");add("text",{x:X(-100)-48,y:cy,transform:"rotate(-90 "+(X(-100)-48)+" "+cy+")","text-anchor":"middle"},"Z offset (mm)");
 add("text",{x:cx,y:24,"text-anchor":"middle"},"112 mm nominal external circle");
 add("circle",{cx,cy,r:56*scale,class:"ref-circle","data-radius-mm":"56"});
 const dx=X(c.offsetXmm),dz=Z(c.offsetZmm);add("circle",{cx:dx,cy:dz,r:c.diameterMm/2*scale,class:"dummy-circle","data-diameter-mm":c.diameterMm,"data-offset-x-mm":c.offsetXmm,"data-offset-z-mm":c.offsetZmm});
 add("line",{x1:cx,y1:cy,x2:dx,y2:dz,class:"offset-line"});for(const [x,y] of [[cx,cy],[dx,dz]])add("circle",{cx:x,cy:y,r:2.3,class:"point"});
 svg.dataset.config=JSON.stringify(c);svg.dataset.checked=String(!!diagnostic?.fit);
}
const tickFmt=v=>Math.abs(v)>=10000?v.toExponential(1):Number(v.toFixed(4)).toString();
function plotIdeal(d){
 const {svg,L,add}=chartContext("ideal-plot");if(!d||motion)return;
 const c=d.configuration,N=c.cycles,maxX=Math.max(1,N),v0=c.initialPm/1000,v1=d.totalPm/1000,maxY=Math.max(1,v1),X=v=>L.left+v/maxX*(L.right-L.left),Y=v=>L.bottom-v/maxY*(L.bottom-L.top);
 const ticks=N<=4?Array.from({length:N+1},(_,i)=>i):[0,Math.floor(N*.25),Math.floor(N*.5),Math.floor(N*.75),N];for(const t of ticks){add("line",{x1:X(t),x2:X(t),y1:L.top,y2:L.bottom,class:"axis"});add("text",{x:X(t),y:L.tickY,"text-anchor":"middle"},String(t))}
 for(let i=0;i<=4;i++){const y=maxY*i/4;add("line",{x1:L.left,x2:L.right,y1:Y(y),y2:Y(y),class:"axis"});add("text",{x:L.tickX,y:Y(y)+4,"text-anchor":"end"},tickFmt(y))}
 add("text",{x:L.xTitle,y:323,"text-anchor":"middle"},"Whole ideal cycles");add("text",{x:L.yTitleX,y:L.yTitleY,transform:"rotate(-90 "+L.yTitleX+" "+L.yTitleY+")","text-anchor":"middle"},"Nominal thickness (nm)");
 add("text",{x:L.right,y:L.headerY,"text-anchor":"end"},N===0?"Zero cycles · no added thickness":"Constant hypothetical growth");
 if(N>0)add("path",{class:"trace",d:"M"+X(0)+" "+Y(v0)+" L"+X(N)+" "+Y(v1),"data-start-pm":c.initialPm,"data-final-pm":d.totalPm});
 for(const [x,y] of N>0?[[0,v0],[N,v1]]:[[0,v0]])add("circle",{cx:X(x),cy:Y(y),r:3.6,class:"point"});
 svg.dataset.config=JSON.stringify(c);svg.dataset.totalPm=String(d.totalPm);svg.dataset.addedPm=String(d.addedPm);
}
const chartResize=new ResizeObserver(records=>{for(const row of records){const svg=row.target,next=chartPresentation(svg.getBoundingClientRect().width);if(svg.dataset.chartPresentation===next)continue;if(liveContext()&&observedKnown()){if(svg.id==="fit-plot")plotFit(state());else plotIdeal(diagnostic?.ideal??null)}}});
chartResize.observe($("fit-plot"));chartResize.observe($("ideal-plot"));
function updateDiagnostic(s){
 diagnostic=s&&!motion?machine.diagnostic(s):null;knownFit=!!diagnostic?.fit&&diagnostic.fit.originalArchiveMatches&&pretty(diagnostic.fit.result)===fitText;
 for(const svg of [$("fit-plot"),$("ideal-plot")]){delete svg.dataset.config;delete svg.dataset.checked;delete svg.dataset.totalPm;delete svg.dataset.addedPm}
 plotFit(s);plotIdeal(diagnostic?.ideal??null);
}
function syncForms(s){
 if(lastSyncedEnvelope===session.envelope)return;lastSyncedEnvelope=session.envelope;
 const c=s.configuration,i=s.ideal.configuration;$("dummy-id").value=c.dummyId;$("diameter").value=String(c.diameterMm);$("offset-x").value=String(c.offsetXmm);$("offset-z").value=String(c.offsetZmm);$("initial-pm").value=String(i.initialPm);$("growth-pm").value=String(i.growthPmPerCycle);$("cycles").value=String(i.cycles);
}
function setReadout(s){
 const c=s.configuration,i=s.ideal,transit=motion?.kind==="handling",r=diagnostic?.fit?.result,d=diagnostic?.ideal;
 $("body-state").textContent=transit?"Same dummy in authored transfer; durable endpoint saved":s.positioned?"Raised external fit witness":"Parked · same source dummy";
 $("body-id").textContent=BODY_ID+" · "+c.dummyId;$("gauge-state").textContent=FIXTURE_ID+" · 112 mm nominal ring";$("diameter-state").textContent=fmt(c.diameterMm)+" mm";$("offset-state").textContent="X "+fmt(c.offsetXmm)+" / Z "+fmt(c.offsetZmm)+" mm · configured";$("revision-state").textContent="r"+s.revision;
 $("fit-summary").textContent=transit?"Dry transfer in progress; fit readout withheld.":!s.positioned?"No positioned dry witness.":r?(r.fits?"Fits the nominal planar circle.":"Does not fit the nominal planar circle."):"Positioned above gauge. No current check result.";
 $("fit-offset").textContent=r?fmt(r.offsetMm)+" mm":"No checked value";$("fit-margin").textContent=r?signed(r.marginMm)+" mm":"No checked value";$("fit-result").textContent=r?(r.marginMm===0?"Nominal tangent · fits by original rule":r.fits?"Nominal fit":"Nominal refusal"):"No checked value";$("fit-known").textContent=r?(knownFit?"Exact original archived default bytes":"Current dry solver diagnostic; not the default archive"):"No archive match";
 $("surface-id").textContent=SURFACE_ID+" · separate from dry dummy";$("ideal-phase").textContent=i.phase;
 $("ideal-summary").textContent=motion?.kind==="ideal"?"Authored cycle ruler animation; no completed report.":active(s)?"Saved pending mathematical request; not executing. Explicitly Stop or Hold.":d?"Completed hypothetical integer calculation; no material or device operation.":"No completed mathematical report.";
 $("ideal-added").textContent=d?String(d.addedPm):"No completed value";$("ideal-total").textContent=d?String(d.totalPm):"No completed value";$("ideal-zero-result").textContent=d?(d.configuration.cycles===0?"Yes · "+d.configuration.initialPm+" pm unchanged":"Zero cycles would preserve initial "+d.configuration.initialPm+" pm"):"No completed value";$("ideal-coverage").textContent=d?"Assumed uniform by definition; actual coverage unknown":"No completed value";
 $("handling-progress").value=transit?motion.fraction:s.positioned?1:0;$("handling-label").textContent=transit?"Same-body dry handling · "+Math.round(motion.fraction*100)+"%":s.positioned?"Raised observation plane · no contact":"Parked at original detached stand";
 $("ideal-progress").value=motion?.kind==="ideal"?motion.fraction:i.phase==="complete"?1:0;$("ideal-progress-label").textContent=motion?.kind==="ideal"?"Illustrative completion · "+Math.floor(motion.fraction*i.configuration.cycles)+" / "+i.configuration.cycles:i.phase;
 $("place").textContent=s.positioned?"Remove same external dummy":"Position inert dummy";syncForms(s);
 $("journal").replaceChildren(...session.envelope.journal.slice(-48).map(e=>Object.assign(document.createElement("li"),{textContent:e.seq+" · "+e.type+(e.payload===null?"":" · "+JSON.stringify(e.payload))})));
}
function eligible(type,s){
 if(!s||!canOperate())return false;if(motion)return motion.kind==="ideal"&&(type==="ideal-hold"||type==="ideal-stop");
 const idle=s.ideal.phase==="idle";
 if(["set","offset","place","example","ideal-set","ideal-run"].includes(type))return idle;
 if(type==="check")return idle&&s.positioned;
 if(type==="reset-fit")return idle&&!s.positioned;
 if(type==="ideal-hold"||type==="ideal-stop")return active(s);
 if(type==="ideal-recover")return s.ideal.phase==="held";
 if(type==="ideal-ack")return ["stopped","complete"].includes(s.ideal.phase);
 if(type==="ideal-clear")return idle&&!!s.ideal.receipt;return false;
}
function updateDisabled(){
 const s=state(),operate=canOperate(),visible=known()&&liveContext();
 for(const b of document.querySelectorAll("[data-act]"))b.disabled=!eligible(b.dataset.act,s);
 for(const b of document.querySelectorAll("[data-view],[data-mode]")){b.disabled=!visible||!!motion||!!consentPending||!!xrSession;if(b.dataset.mode)b.setAttribute("aria-pressed",String(b.dataset.mode===mode))}
 for(const id of ["dummy-id","diameter"])$(id).disabled=!(eligible("set",s)&&!s.positioned);
 for(const id of ["offset-x","offset-z"])$(id).disabled=!eligible("set",s);
 for(const id of ["initial-pm","growth-pm","cycles","ideal-zero","ideal-double"])$(id).disabled=!eligible("ideal-set",s);
 $("import-btn").disabled=!(operate&&session?.canImport&&!motion);$("repair-btn").hidden=!session?.readableCorrupt;$("repair-btn").disabled=!(session?.canRepair&&liveContext()&&!consentPending);
 $("export").disabled=!session?.canExport||!!consentPending;
 const out=visible&&session?.canExport&&diagnostic&&!motion&&!consentPending;
 $("export-fit").disabled=!(out&&diagnostic.fit);$("export-known").disabled=!(out&&knownFit);$("export-ideal").disabled=!(out&&diagnostic.ideal);$("export-result").disabled=!(out&&(diagnostic.fit||diagnostic.ideal));$("vr").disabled=!visible||!xrSupported||!!motion||!!consentPending;
}
function refresh(apply=true,verify=true){
 if(!session||!rig)return;if(verify&&!session.storageBlocked)session.verifyCurrent();
 if(session.storageBlocked){releaseLease();operationEpoch++;operatorEpoch++;motion=null;lastFrame=null;lastInput=null;pointerDown=null}
 const s=state();if(!s||!liveContext()){diagnostic=null;knownFit=false;rig.apply(null);unavailable(session.error||$("authority").textContent||"Rendering unavailable",!s);updateDisabled();return}
 updateDiagnostic(s);canvas.style.visibility="visible";$("scene-unavailable").hidden=true;$("unknown-fit").hidden=true;$("unknown-ideal").hidden=true;
 if(apply)rig.apply(s,motion?.kind==="handling"?handlingPose(motion.from,motion.to,motion.fraction):null,diagnostic?.fit?.result??null);setReadout(s);updateDisabled();requestDraw();
}
function readFit(){return {dummyId:$("dummy-id").value,diameterMm:$("diameter").valueAsNumber,offsetXmm:$("offset-x").valueAsNumber,offsetZmm:$("offset-z").valueAsNumber}}
function readIdeal(){return {surfaceId:SURFACE_ID,initialPm:$("initial-pm").valueAsNumber,growthPmPerCycle:$("growth-pm").valueAsNumber,cycles:$("cycles").valueAsNumber}}
function act(type,p=null,origin="operator"){
 if(!canOperate()){report("Read-only: current writer, live rendering context and refined mode required.");return false}
 const s=state();if(!eligible(type,s)){report(type==="check"&&!s.positioned?"Refused: position the same external dummy first.":"Refused: current virtual checkpoint does not permit "+type+".");return false}
 try{const e=session.act(type,p);operationEpoch++;lastFrame=null;
  if(handlingNeeded(s,e.state)){motion={kind:"handling",epoch:operationEpoch,envelope:e,from:s,to:e.state,start:null,last:null,fraction:0}}
  else if(type==="ideal-run"){motion={kind:"ideal",epoch:operationEpoch,envelope:e,start:null,last:null,fraction:0}}
  else if(type==="ideal-hold"||type==="ideal-stop"){motion=null}
  refresh();report("Recorded "+type+" · "+origin+".");return true
 }catch(e){report("Refused: "+e.message);if(!session.writable)cancelMotion();refresh();if(session.error)$("authority").textContent=session.error;return false}
}
function advance(ts){
 if(!motion)return;const m=motion;if(!canOperate()||m.epoch!==operationEpoch||m.envelope!==session.envelope){cancelMotion();return}
 if(!Number.isFinite(ts)||(m.last!==null&&ts<=m.last))return;m.last=ts;if(m.start===null)m.start=ts;const raw=Math.min(1,Math.max(m.fraction,(ts-m.start)/(m.kind==="handling"?1700:1800)));
 // Even low native frame rates must render the ordered lift/interior/settle
 // poses before the endpoint. Never fabricate timestamps or intermediate events.
 const milestones=m.kind==="handling"?[.125,.25,.5,.75,.875,1]:[.25,.5,.75,1];
 const f=milestones.find(v=>m.fraction<v&&raw>=v)??raw;m.fraction=f;
 const p=m.kind==="handling"?handlingPose(m.from,m.to,f):null;rig.apply(state(),p,null);const q=rig.metrics();lastFrame={timestamp:ts,epoch:m.epoch,sequence:m.envelope.journal.length,kind:m.kind,fraction:f,phase:p?.phase??"illustrative-ideal",bodyId:q.bodyId,dummyUUID:q.dummyUUID,meshes:q.meshes,dummyLocal:q.dummyLocal,dummyScale:q.dummyScale,positioned:q.positioned,completedIdealCycles:m.kind==="ideal"?Math.floor(f*state().ideal.configuration.cycles):null};
 if(m.kind==="handling"){$("handling-progress").value=f;$("handling-label").textContent=p.phase+" · "+Math.round(f*100)+"%"}else{$("ideal-progress").value=f;$("ideal-progress-label").textContent="Illustrative cycle count · "+lastFrame.completedIdealCycles+" / "+state().ideal.configuration.cycles}
 if(f<1)return;
 try{if(m.kind==="ideal"){const e=session.act("ideal-complete");lastFrame.settledSequence=e.journal.length;report("Completed ideal mathematical ruler · no physical film.")}else{lastFrame.settledSequence=m.envelope.journal.length;report("Same external dummy reached the authored durable endpoint.")}motion=null;operationEpoch++;refresh()}catch(e){cancelMotion();refresh();report("Virtual checkpoint refused: "+e.message)}
}
function frame(ts){raf=0;if(!liveContext()||!observedKnown())return;advance(ts);if(!liveContext()||!observedKnown())return;controls.update();renderer.render(scene,camera);if(motion)requestDraw()}
function resize(){if(!liveContext()||xrSession)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const p=renderer.getPixelRatio();if(canvas.width!==Math.floor(w*p)||canvas.height!==Math.floor(h*p))renderer.setSize(w,h,false);const span=camera.userData.width??VIEWS.whole.w,a=w/h;camera.left=-span/2;camera.right=span/2;camera.top=span/(2*a);camera.bottom=-span/(2*a);camera.updateProjectionMatrix();requestDraw()}
function setView(n){if(!observedKnown()||!liveContext()||motion||consentPending||xrSession||!VIEWS[n])return;const q=VIEWS[n];view=n;camera.position.fromArray(q.p);controls.target.fromArray(q.t);camera.userData.width=q.w;camera.zoom=1;resize();controls.update();requestDraw()}
function setMode(m){if(!observedKnown()||!liveContext()||motion||consentPending||xrSession||!["source","prior","refined"].includes(m))return;if(m!==mode)operatorEpoch++;mode=m;rig.setMode(m);$("model-caption").textContent=m==="source"?"Original byte-pinned cabinet and external gauge; static reference. Readouts describe saved refined custody.":m==="prior"?"Exact historical detailed cabinet only at same original metric frame; no external gauge. Static reference, no access or process.": "Refined original dry station: passive historical exterior cage and hinge subset replaces only the simplified guard; all external gauge controls and one same source dummy remain.";refresh()}
// The standard publisher attaches a shared theme wrapper in the constructor.
// Its deferred callback calls this instance's render even outside frame()/XR.
// Gate the final attached method, never the shared script or the underlying GPU.
function guardAttachedRenderer(instance){
 const attached=instance.render.bind(instance);let drawing=false;
 instance.render=function(requestScene,requestCamera){
  if(drawing||this!==instance||instance!==renderer||requestScene!==scene||requestCamera!==camera||!liveContext())return;
  drawing=true;
  try{if(!observedKnown())return;return attached(requestScene,requestCamera)}finally{drawing=false}
 };
}
function setupScene(original,installed,textures){
 rig=buildRig(T,original,installed,textures);scene=new T.Scene();scene.background=new T.Color(0xe7e0d4);scene.add(rig.root);contextGate=installContextGate(canvas,()=>renderer?.getContext());
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"low-power",preserveDrawingBuffer:false});guardAttachedRenderer(renderer);renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.xr.enabled=true;
 camera=new T.OrthographicCamera(-.85,.85,.6375,-.6375,.0001,30);controls=new OrbitControls(camera,canvas);controls.enableDamping=false;controls.enablePan=true;controls.minZoom=.5;controls.maxZoom=8;controls.addEventListener("change",requestDraw);
 scene.add(new T.HemisphereLight(0xfff1dd,0x706d5c,2.35));const key=new T.DirectionalLight(0xfff4e6,2.6);key.position.set(1,2.4,2);scene.add(key);const rim=new T.DirectionalLight(0xdbe5ef,1.6);rim.position.set(-1,1.2,-1.5);scene.add(rim);
 ground=new T.Mesh(new T.PlaneGeometry(4,4),new T.MeshBasicMaterial({color:0xe7e0d4}));ground.rotation.x=-Math.PI/2;ground.position.y=-.004;scene.add(ground);grid=new T.GridHelper(3,30,0x998d75,0xb9ad99);grid.position.y=-.003;grid.material.transparent=true;grid.material.opacity=.22;scene.add(grid);
 contextReady=true;new ResizeObserver(resize).observe(canvas);theme(document.documentElement.dataset.theme||"light");resize();
}
function rayAt(x,y){
 if(!observedKnown()||!liveContext()||mode!=="refined"||xrSession)return null;const r=canvas.getBoundingClientRect();if(x<r.left||x>r.right||y<r.top||y>r.bottom||document.elementFromPoint(x,y)!==canvas)return null;const ray=new T.Raycaster();camera.updateMatrixWorld();ray.setFromCamera(new T.Vector2((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height),camera);return rig.firstHit(ray)
}
function doHit(h,origin){if(!h?.source||!h?.action){report(h?"Inspection only: "+h.name:"No physical source hit.");return false}return act(h.action,null,origin)}
canvas.addEventListener("pointerdown",e=>{if(!e.isTrusted||!e.isPrimary||e.button!==0)return;pointerDown={id:e.pointerId,x:e.clientX,y:e.clientY,op:operationEpoch,operator:operatorEpoch}});
canvas.addEventListener("pointerup",e=>{if(!e.isTrusted||!e.isPrimary||!pointerDown||pointerDown.id!==e.pointerId)return;const a=pointerDown;pointerDown=null;if(a.op!==operationEpoch||a.operator!==operatorEpoch||Math.hypot(a.x-e.clientX,a.y-e.clientY)>5)return;const hit=rayAt(e.clientX,e.clientY);lastInput={trusted:true,origin:e.pointerType,hit};doHit(hit,"physical source ray")});
canvas.addEventListener("pointercancel",()=>{pointerDown=null});
function projectPoint(p){if(!p||!observedKnown()||!liveContext()||xrSession)return null;camera.updateMatrixWorld();const r=canvas.getBoundingClientRect(),q=p.clone().project(camera);return {ndc:q.toArray(),x:r.left+(q.x+1)*r.width/2,y:r.top+(1-q.y)*r.height/2}}
function sceneAudit(){if(!observedKnown()||!liveContext())return null;camera.updateMatrixWorld();const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),w=canvas.width,h=canvas.height,cw=canvas.clientWidth,ch=canvas.clientHeight;const labels=rig.labels.map(o=>{const p=o.getWorldPosition(new T.Vector3()),n=p.clone().project(camera),a=o.localToWorld(new T.Vector3(0,-o.userData.labelHeight/2,0)).project(camera),b=o.localToWorld(new T.Vector3(0,o.userData.labelHeight/2,0)).project(camera);let visible=true;for(let q=o;q;q=q.parent)if(!q.visible)visible=false;return {name:o.name,legend:o.userData.legend,visible,inside:n.toArray().every(x=>x>=-1&&x<=1),ndc:n.toArray(),inkHeightPx:Math.hypot((a.x-b.x)*w/2,(a.y-b.y)*h/2)*o.userData.inkFraction,inkHeightCSS:Math.hypot((a.x-b.x)*cw/2,(a.y-b.y)*ch/2)*o.userData.inkFraction}});return {mode,view,background:scene.background.getHexString(),zoom:camera.zoom,left:camera.left,right:camera.right,top:camera.top,bottom:camera.bottom,position:camera.position.toArray(),target:controls.target.toArray(),projection:camera.projectionMatrix.toArray(),worldInverse:camera.matrixWorldInverse.toArray(),drawingBuffer:[w,h],labels,renderer:{version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gl.RENDERER),unmaskedRenderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null},xr:!!xrSession}}
async function startXR(){
 if(!xrSupported||!liveContext()||!observedKnown()||motion||consentPending)return;if(xrSession){await xrSession.end();return}
 try{const x=await navigator.xr.requestSession("immersive-vr",{requiredFeatures:["local-floor"],optionalFeatures:["hand-tracking"]});if(!liveContext()||!observedKnown()){await x.end();return}xrSession=x;operatorEpoch++;rig.root.position.set(0,0,-1.15);grid.visible=false;ground.visible=false;rig.root.updateMatrixWorld(true);if(raf){cancelAnimationFrame(raf);raf=0}
  x.addEventListener("select",e=>{if(!e.isTrusted||!e.frame||!canOperate()||e.frame.session!==x)return;const ref=renderer.xr.getReferenceSpace(),pose=ref&&e.frame.getPose(e.inputSource.targetRaySpace,ref);if(!pose)return;const m=new T.Matrix4().fromArray(pose.transform.matrix),origin=new T.Vector3().setFromMatrixPosition(m),dir=new T.Vector3(0,0,-1).transformDirection(m),hit=rig.firstHit(new T.Raycaster(origin,dir));lastInput={trusted:true,origin:"XR target ray",hit};doHit(hit,"XR target ray")});
  x.addEventListener("end",()=>{xrSession=null;operatorEpoch++;rig.root.position.set(0,0,0);grid.visible=true;ground.visible=true;renderer.setAnimationLoop(null);$("vr").textContent="Enter immersive VR";resize();refresh()},{once:true});await renderer.xr.setSession(x);renderer.setAnimationLoop(ts=>{if(liveContext()&&observedKnown()){advance(ts);if(liveContext()&&observedKnown())renderer.render(scene,camera)}});$("vr").textContent="Exit immersive VR";updateDisabled();
 }catch(e){if(xrSession)xrSession.end().catch(()=>{});xrSession=null;operatorEpoch++;rig.root.position.set(0,0,0);grid.visible=true;ground.visible=true;renderer.setAnimationLoop(null);report("Immersive session unavailable: "+e.message);refresh()}
}
function download(bytes,name,type){const b=new Blob([bytes],{type}),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000)}
function exportFile(kind){
 try{if(!session?.canExport||consentPending)throw Error("Saved record unavailable");const raw=session.exportCurrent();
  if(kind==="session"){if(session.readableCorrupt)download(forensicBytes(raw),"03-05-damaged-session.utf16le.bin","application/octet-stream");else download(raw,"03-05-session.json","application/json");return}
  if(!known()||!liveContext()||motion||!diagnostic)throw Error("No settled current dry or abstract output");
  if(kind==="fit"){if(!diagnostic.fit)throw Error("No checked dry witness");download(pretty(diagnostic.fit),"03-05-dry-fit-diagnostic-r"+diagnostic.fit.result.revision+".json","application/json")}
  else if(kind==="known"){if(!knownFit)throw Error("Current dry fit does not exactly match the archived default");download(fitArchive,"03-05-original-dry-fit-example.json","application/json")}
  else if(kind==="ideal"){if(!diagnostic.ideal)throw Error("No completed mathematical ruler");download(pretty(diagnostic.ideal),"03-05-ideal-cycle-math-r"+diagnostic.ideal.revision+".json","application/json")}
  else if(kind==="diagnostic"){if(!diagnostic.fit&&!diagnostic.ideal)throw Error("No completed current output");download(pretty(diagnostic),"03-05-local-diagnostics.json","application/json")}
 }catch(e){report("Export refused: "+e.message);if(session?.storageBlocked){releaseLease();refresh()}}
}
function askConsent(title,message){if(consentPending)throw Error("Confirmation already pending");const d=$("consent-dialog");$("consent-title").textContent=title;$("consent-text").textContent=message;return new Promise(resolve=>{const t={done(ok){if(consentPending!==t)return;consentPending=null;if(d.open)d.close();updateDisabled();resolve(ok)}};consentPending=t;d.showModal();updateDisabled()})}
$("consent-accept").addEventListener("click",e=>{if(e.isTrusted)consentPending?.done(true)});$("consent-cancel").addEventListener("click",e=>{if(e.isTrusted)consentPending?.done(false)});$("consent-dialog").addEventListener("cancel",e=>{if(e.isTrusted){e.preventDefault();consentPending?.done(false)}});
function chooseFile(repair=false){try{if(!liveContext()||motion||consentPending||mode!=="refined")throw Error("Current station unavailable");const token=session.beginImport(repair);pendingPick={token,repair,epoch:operatorEpoch};const el=$("file-session");el.value="";el.click()}catch(e){report("Import refused: "+e.message);refresh()}}
async function chosen(e){
 if(!e.isTrusted)return;const p=pendingPick;pendingPick=null;const file=e.target.files?.[0];if(!p||!file)return;
 try{if(file.size>576000)throw Error("File exceeds bounded station input");const text=await file.text(),context=()=>liveContext()&&mode==="refined"&&!motion&&operatorEpoch===p.epoch,prepared=session.prepareImport(p.token,text,{contextReady:context});
  const ok=await askConsent(p.repair?"Explicit damaged record repair":"Replace whole session",p.repair?"The exact damaged record will be replaced by a validated station file. Export its original forensic bytes first if needed.":"The validated whole journal and dry specimen checkpoint replace the current record only if exact raw, writer and context remain unchanged.");
  if(!ok){report("Replacement canceled; current record unchanged.");return}session.commitImport(prepared,{confirmed:true,contextReady:context});report("Explicit validated replacement committed.");operatorEpoch++;operationEpoch++;lastFrame=null;lastInput=null;refresh();
 }catch(x){report("Import refused: "+x.message);refresh();if(session?.error)$("authority").textContent=session.error}
}
for(const b of document.querySelectorAll("[data-act]"))b.addEventListener("click",e=>{if(e.isTrusted){const type=b.dataset.act;act(type,type==="set"?readFit():type==="ideal-set"?readIdeal():null,"accessible operator")}});
for(const b of document.querySelectorAll("[data-view]"))b.addEventListener("click",e=>{if(e.isTrusted)setView(b.dataset.view)});
for(const b of document.querySelectorAll("[data-mode]"))b.addEventListener("click",e=>{if(e.isTrusted)setMode(b.dataset.mode)});
$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="light"?"dark":"light")});$("vr").addEventListener("click",e=>{if(e.isTrusted)startXR()});
$("ideal-zero").addEventListener("click",e=>{if(e.isTrusted&&observedKnown())act("ideal-set",{...state().ideal.configuration,cycles:0},"zero hypothetical cycles")});
$("ideal-double").addEventListener("click",e=>{if(e.isTrusted&&observedKnown())act("ideal-set",{...state().ideal.configuration,cycles:2*state().ideal.configuration.cycles},"double hypothetical cycles")});
for(const [id,kind] of [["export","session"],["export-fit","fit"],["export-known","known"],["export-ideal","ideal"],["export-result","diagnostic"]])$(id).addEventListener("click",e=>{if(e.isTrusted)exportFile(kind)});
$("import-btn").addEventListener("click",e=>{if(e.isTrusted)chooseFile()});$("repair-btn").addEventListener("click",e=>{if(e.isTrusted)chooseFile(true)});$("file-session").addEventListener("change",chosen);
async function init(){
 theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");for(const e of document.querySelectorAll(controlsSelector))e.disabled=true;unavailable("Verifying exact original models, solver, dry reference and fixture…");
 const base="/equipment/03-05/",[a,s,i,f,c,p,v]=await Promise.all([verified(base+"savannah-s100.glb",SOURCE.model),verified(base+"solver.mjs",SOURCE.solver),verified("/simulations/crystal-palace/working-models/03-05.glb.gz",SOURCE.installed),verified(base+"example-fit.json",SOURCE.fixture),verified(base+"interactions.json",SOURCE.contract),verified(base+"reference-plan.json",SOURCE.reference),verified(base+"verification.json",SOURCE.verification)]);
 const installed=await new Response(new Blob([i]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();if(await digest(installed)!==SOURCE.installedDecoded)throw Error("Historical decoded source digest mismatch");
 const u=URL.createObjectURL(new Blob([s],{type:"text/javascript"}));try{solver=await import(u)}finally{URL.revokeObjectURL(u)}
 const parse=b=>JSON.parse(new TextDecoder().decode(b)),contract=parse(c),reference=parse(p),verification=parse(v);
 if(contract.nodes!==12||contract.triangles!==5320||contract.draws!==24||contract.anchors.dry_gauge.action!=="place"||contract.anchors.dummy.action!=="check"||contract.anchors.inspect_button.action!=="check"||contract.anchors.fixed_handle.action||reference.cases.length!==4||verification.length!==4||verification.some(x=>x.pass!==true))throw Error("Exact original dry source contract mismatch");
 fitArchive=f;fitText=new TextDecoder().decode(f);machine=makeStation(solver,JSON.parse(fitText));await document.fonts.load('15px "BTS Gothic"');await document.fonts.ready;
 const tex=await prepareHistoricalTextures(T,installed);setupScene(a,installed,tex);session=storeSession(machine,{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});
 canvas.addEventListener("webglcontextlost",e=>{if(!contextGate.accepted(e)||!renderer.getContext().isContextLost())return;e.preventDefault();if(raf){cancelAnimationFrame(raf);raf=0}motion=null;lastFrame=null;lastInput=null;pointerDown=null;operationEpoch++;operatorEpoch++;let held=false;try{if(session.writable&&known()&&active(state())){session.act("ideal-hold");held=true}}catch{}contextReady=false;session.lose();rig.apply(null);
  // Geometry is immutable; the same original mesh changes only transforms,
  // so no old-generation buffer/VAO disposal or replacement is needed.
  status("Rendering context lost. "+(held?"Durable mathematical hold saved.":"No new hold asserted; exact prior stored record retained if readable."))});
 canvas.addEventListener("webglcontextrestored",e=>{if(!contextGate.accepted(e)||renderer.getContext().isContextLost())return;try{contextReady=true;operatorEpoch++;if(!session.restore()){rig.apply(null);status(session.error||"Context restoration refused; saved custody unknown.");return}if(!known()){rig.apply(null);status(session.error||"Saved custody unknown.");return}rig.apply(state());resize();setView(view);status(session.error||"Context restored. Exact durable endpoint settled; recover interrupted ideal checkpoint explicitly.");refresh()}catch(x){contextReady=false;session.lose();rig.apply(null);releaseLease();status("Context restoration refused: "+x.message)}});
 addEventListener("storage",e=>{if(!e.isTrusted||(e.key!==KEY&&e.key!==null))return;try{if(e.storageArea!==localStorage)return}catch(x){session.accessDenied(x.message);status(session.error);return}motion=null;operationEpoch++;operatorEpoch++;session.external();releaseLease();status(session.error)});
 addEventListener("pagehide",e=>{if(!e.isTrusted)return;departed=true;consentPending?.done(false);motion=null;operationEpoch++;operatorEpoch++;session.lose();releaseLease();if(xrSession)xrSession.end().catch(()=>{})});
 if(navigator.xr)navigator.xr.isSessionSupported("immersive-vr").then(x=>{xrSupported=!!x;updateDisabled()},()=>{xrSupported=false;updateDisabled()});
 releaseLease=await acquireLease(session,status);if(departed||session.storageBlocked)releaseLease();if(observedKnown()&&liveContext()){setMode("refined");setView("whole")}refresh();report(session.writable?"Verified exact original dry source and separate authored mathematical ruler.":session.error||"Inspection only.");
 Object.defineProperty(window,"savannahInspection",{value:Object.freeze({snapshot:()=>observedKnown()?copy(session.envelope):null,checkpoint:()=>observedKnown()?{phase:state().ideal.phase,positioned:state().positioned,revision:state().revision,fitReceipt:!!state().receipt,idealRevision:state().ideal.revision,idealReceipt:!!state().ideal.receipt}:null,diagnostic:()=>observedKnown()&&liveContext()?diagnostic:null,knownArchive:()=>observedKnown()&&liveContext()?knownFit:null,scene:sceneAudit,metrics:()=>observedKnown()&&liveContext()?rig.metrics():null,project:n=>observedKnown()&&liveContext()?projectPoint(rig.target(n)):null,firstHit:rayAt,writable:canOperate,leaseHeld:()=>currentRecord()&&session.leaseHeld,unknownSaved:()=>!currentRecord()||session.unknown,corrupt:()=>currentRecord()&&session.readableCorrupt,canRepair:()=>currentRecord()&&session.canRepair,busy:()=>observedKnown()&&!!motion,lastFrame:()=>observedKnown()&&liveContext()&&lastFrame?copy(lastFrame):null,lastInput:()=>observedKnown()&&liveContext()&&lastInput?copy(lastInput):null}),writable:false,configurable:false});
}
init().catch(e=>{console.error(e);contextReady=false;motion=null;lastFrame=null;lastInput=null;pointerDown=null;diagnostic=null;knownFit=false;if(raf){cancelAnimationFrame(raf);raf=0}rig?.apply(null);session?.lose();releaseLease();for(const b of document.querySelectorAll(controlsSelector))b.disabled=true;unavailable("Source verification refused: "+e.message);report("No writer or substitute source initialized.")});
