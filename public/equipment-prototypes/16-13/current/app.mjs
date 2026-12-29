import * as T from "/vendor/three/three.module.js";
import {OrbitControls} from "/vendor/three/OrbitControls.js";
import {SOURCE,FAMILIES,ENDPOINTS,compatible,refusal,makeStation,active} from "./state.mjs";
import {KEY,verified,digest,storeSession,acquireLease,forensicBytes,installContextGate} from "./session.mjs";
import {buildRig,VIEWS,receiveOffset} from "./rig.mjs";
const $=id=>document.getElementById(id),canvas=$("instrument");
const controlsSelector="[data-act],[data-mode],[data-view],#radius,#radius-apply,#import-btn,#repair-btn,#export,#export-edge,#export-wave,#export-result,#export-known-edge,#export-known-wave,#vr";
const copy=x=>JSON.parse(JSON.stringify(x)),pretty=x=>JSON.stringify(x,null,2)+"\n";
let machine,solver,session,rig,renderer,contextGate,scene,camera,controls,grid,ground,releaseLease=()=>{},contextReady=false,contextResourceHold=null,departed=false,view="whole",mode="refined",motion=null,operationEpoch=0,operatorEpoch=0,raf=0,xrSession=null,xrSupported=false,consentPending=null,pendingPick=null,lastFrame=null,diagnostic=null,edgeArchive,waveArchive,edgeText,waveText,knownEdge=false,knownWave=false,lastInput=null,pointerDown=null;
const known=()=>!!session&&!session.unknown;
const liveContext=()=>!!renderer&&contextReady&&!renderer.getContext().isContextLost()&&!departed;
function currentRecord(){if(!session||session.storageBlocked)return false;if(session.verifyCurrent())return true;refresh(false,false);return false}
const observedKnown=()=>currentRecord()&&known();
const state=()=>known()?session.envelope.state:null;
const canOperate=()=>!!session?.writable&&liveContext()&&mode==="refined"&&!consentPending&&currentRecord();
function report(s){$("event").textContent=s}
function status(s){if(s)$("authority").textContent=s;refresh(false)}
function requestDraw(){if(!liveContext()||xrSession||raf||!known())return;raf=requestAnimationFrame(frame)}
function cancelMotion(){motion=null;operationEpoch++;lastFrame=null;pointerDown=null;if(known()&&liveContext())rig.apply(state());requestDraw()}
function theme(next){document.documentElement.dataset.theme=next;$("theme").textContent=next==="light"?"Dark appearance":"Light appearance";if(scene){const light=next==="light";scene.background.set(light?0xe7e0d4:0x262725);ground.material.color.set(light?0xe7e0d4:0x262725);for(const m of Array.isArray(grid.material)?grid.material:[grid.material])m.color.set(light?0xb9ad99:0x756959)}requestDraw()}
function clearOutput(){$("curve").replaceChildren();$("chart-key").replaceChildren();$("route-table").replaceChildren()}
function unavailable(s){if(contextResourceHold&&!String(s??"").includes(contextResourceHold))s=contextResourceHold+"; reload required."+(s?" "+s:"");if(s)$("authority").textContent=s;canvas.style.visibility="hidden";$("scene-unavailable").hidden=false;$("unknown-output").hidden=false;for(const id of ["lead-state","source-state","receiver-state","configuration-state","radius-state","revision-state","checkpoint","result-summary","known-edge","known-wave","bend-note"])$(id).textContent="Unavailable";$("journal").replaceChildren(Object.assign(document.createElement("li"),{textContent:"Unavailable"}));$("radius").value="";$("progress").value=0;$("progress-label").textContent="Unavailable";clearOutput()}
function chartPresentation(width){return width<=540?"compact":width<=720?"intermediate":"wide"}
function chartLayout(compact){return compact?{width:360,height:330,left:59,right:340,top:60,bottom:278,tickX:50,tickY:299,xTitle:200,yTitleX:16,yTitleY:168,headerY:33}:{width:720,height:330,left:74,right:678,top:60,bottom:278,tickX:64,tickY:299,xTitle:375,yTitleX:19,yTitleY:168,headerY:33}}
function plot(d){
 clearOutput();const svg=$("curve"),presentation=chartPresentation(svg.getBoundingClientRect().width),L=chartLayout(presentation==="compact");svg.dataset.chartPresentation=presentation;svg.setAttribute("viewBox","0 0 "+L.width+" "+L.height);
 if(!d)return;const ns="http://www.w3.org/2000/svg",add=(tag,a,txt)=>{const o=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(a))o.setAttribute(k,v);if(txt!==undefined)o.textContent=txt;svg.append(o);return o};
 const edge=d.connection,table=document.createElement("table"),head=document.createElement("thead"),hr=document.createElement("tr");table.className="output-table";for(const h of ["Typed virtual source","Typed virtual receiver"]){const t=document.createElement("th");t.textContent=h;hr.append(t)}head.append(hr);table.append(head);const body=document.createElement("tbody");for(const q of edge.pinMap){const tr=document.createElement("tr");for(const v of [q.from,q.to]){const td=document.createElement("td");td.textContent=v;tr.append(td)}body.append(tr)}table.append(body);$("route-table").append(table);
 if(!d.waveform)return;const w=d.waveform,samples=w.channels[0].samples,X=t=>L.left+t/5*(L.right-L.left),Y=v=>L.bottom-v/1.5*(L.bottom-L.top);
 for(const v of [0,.5,1,1.5]){add("line",{x1:L.left,x2:L.right,y1:Y(v),y2:Y(v),class:"axes",opacity:".45"});add("text",{x:L.tickX,y:Y(v)+4,"text-anchor":"end"},String(v))}
 for(let t=0;t<=5;t++){add("line",{x1:X(t),x2:X(t),y1:L.top,y2:L.bottom,class:"axes",opacity:".45"});add("text",{x:X(t),y:L.tickY,"text-anchor":"middle"},String(t))}
 add("text",{x:L.xTitle,y:322,"text-anchor":"middle"},"Time (ms)");add("text",{x:L.yTitleX,y:L.yTitleY,transform:"rotate(-90 "+L.yTitleX+" "+L.yTitleY+")","text-anchor":"middle"},"Ideal voltage (V)");add("text",{x:L.right,y:L.headerY,"text-anchor":"end"},"51 source samples · 0.1 ms");
 const pts=samples.flatMap((v,i)=>i?[[X(i*w.dtS*1000),Y(samples[i-1])],[X(i*w.dtS*1000),Y(v)]]:[[X(0),Y(v)]]);const path=add("path",{class:"trace",d:pts.map(([x,y],i)=>(i?"L":"M")+x.toFixed(3)+" "+y.toFixed(3)).join(" ")});path.style.setProperty("--trace","#bc8b52");const label=document.createElement("span");label.textContent=w.channels[0].id+" · simulated identity transfer";label.style.setProperty("--trace","#bc8b52");$("chart-key").append(label);
}
const chartResize=new ResizeObserver(()=>{const svg=$("curve"),next=chartPresentation(svg.getBoundingClientRect().width);if(svg.dataset.chartPresentation===next)return;if(liveContext()&&observedKnown())plot(diagnostic)});chartResize.observe($("curve"));
function updateDiagnostic(s){
 diagnostic=s&&!motion?machine.diagnostic(s):null;knownEdge=!!diagnostic&&pretty(diagnostic.connection)===edgeText;knownWave=!!diagnostic?.waveform&&pretty(diagnostic.waveform)===waveText;plot(diagnostic);
}
function setReadout(s){
 const c=s.configuration,transit=motion?.kind==="handling";$("lead-state").textContent=transit?"In authored transfer; durable endpoint saved":s.linked?"Mated · same virtual BNC lead":"Parked · same virtual BNC lead";
 $("source-state").textContent=ENDPOINTS.source+" · fixed virtual source";$("receiver-state").textContent=ENDPOINTS.receiver+" · "+(transit?"transfer pending":s.linked?"virtual edge":"no edge");
 $("configuration-state").textContent=FAMILIES[c.plug]+" → "+FAMILIES[c.sink];$("radius-state").textContent=c.radiusMm+" mm · authored guide";$("bend-note").textContent=c.radiusMm<20?"Below 20 mm teaching limit; actual cable rating and clearance unknown.":"20 mm teaching limit satisfied; actual cable rating and clearance unknown.";
 $("revision-state").textContent="r"+s.revision;$("checkpoint").textContent=s.phase;
 $("radius").value=String(c.radiusMm);for(const b of document.querySelectorAll('[data-act="plug"],[data-act="sink"]'))b.setAttribute("aria-pressed",String(c[b.dataset.act]===b.dataset.value));
 $("result-summary").textContent=diagnostic?.waveform?"1.25 V ideal example · ten high samples · "+ENDPOINTS.receiver:active(s)&&!motion?"Saved pending pulse is not executing; explicitly Stop or Hold before recovery.":diagnostic?"Virtual BNC edge only; no received pulse.":transit?"No edge or waveform export during transfer.":motion?.kind==="pulse"?"Authored pulse marker in progress; no received waveform yet.":"No received waveform.";
 $("known-edge").textContent=diagnostic?(knownEdge?"Exact archived default connection":"Current modeled connection; not default archive"):"No connection output";
 $("known-wave").textContent=diagnostic?.waveform?(knownWave?"Exact archived waveform bytes; guide is in the edge record.":"Current modeled waveform; no exact archive bytes"):"No waveform output";
 $("progress").value=motion?.fraction??(s.phase==="complete"?1:0);$("progress-label").textContent=motion?(motion.kind==="handling"?"Same BNC plug travel":"Authored pulse replay")+" · "+Math.round((motion.fraction??0)*100)+"%":s.phase;
 $("journal").replaceChildren(...session.envelope.journal.slice(-48).map(e=>Object.assign(document.createElement("li"),{textContent:e.seq+" · "+e.type+(e.payload===null?"":" · "+e.payload)})));
}
function eligible(type,s){
 if(!s||!canOperate())return false;if(motion)return motion.kind==="pulse"&&(type==="hold"||type==="stop");
 const idle=s.phase==="idle";
 if(type==="toggle")return idle;
 if(type==="mate")return idle&&!s.linked;
 if(type==="unmate")return idle&&s.linked;
 if(["plug","sink","radius"].includes(type))return idle&&!s.linked;
 if(type==="pulse")return idle&&s.linked;
 if(type==="hold"||type==="stop")return active(s);
 if(type==="recover")return s.phase==="held";
 if(type==="ack")return ["stopped","complete"].includes(s.phase);
 if(type==="clear")return idle&&!!s.receipt;
 return false;
}
function updateDisabled(){
 const s=state(),operate=canOperate(),visible=known()&&liveContext();
 for(const b of document.querySelectorAll("[data-act]"))b.disabled=!eligible(b.dataset.act,s);
 for(const b of document.querySelectorAll("[data-view],[data-mode]")){b.disabled=!visible||!!motion||!!consentPending;if(b.dataset.mode)b.setAttribute("aria-pressed",String(b.dataset.mode===mode))}
 $("radius").disabled=$("radius-apply").disabled=!eligible("radius",s);$("mate").textContent=s?.linked?"Unmate the same BNC lead":"Mate selected BNC edge";
 $("import-btn").disabled=!(operate&&session?.canImport&&!motion);$("repair-btn").hidden=!session?.readableCorrupt;$("repair-btn").disabled=!(session?.canRepair&&liveContext()&&!consentPending);
 $("export").disabled=!session?.canExport||!!consentPending;
 const out=visible&&session?.canExport&&diagnostic&&!motion&&!consentPending;
 $("export-edge").disabled=$("export-result").disabled=!out;$("export-wave").disabled=!(out&&diagnostic.waveform);$("export-known-edge").disabled=!(out&&knownEdge);$("export-known-wave").disabled=!(out&&knownWave);$("vr").disabled=!visible||!xrSupported||!!motion||!!consentPending;
}
function refresh(apply=true,verify=true){
 if(!session||!rig)return;if(verify&&!session.storageBlocked)session.verifyCurrent();if(session.storageBlocked){releaseLease();operationEpoch++;operatorEpoch++;motion=null;pointerDown=null}
 const s=state();if(!s||!liveContext()){diagnostic=null;knownEdge=knownWave=false;rig.apply(null);unavailable(session.error||$("authority").textContent||"Rendering unavailable");updateDisabled();return}
 updateDiagnostic(s);canvas.style.visibility="visible";$("scene-unavailable").hidden=true;$("unknown-output").hidden=true;
 if(apply)rig.apply(s,motion?.kind==="handling"?receiveOffset(motion.from,motion.to,motion.fraction):null,motion?.kind==="pulse"?motion.fraction:null);setReadout(s);updateDisabled();requestDraw();
}
function act(type,p=null,origin="operator"){
 if(!canOperate()){report("Read-only: current writer, live rendering context and refined mode required.");return false}
 const s=state();if(type==="toggle")type=s.linked?"unmate":"mate";
 if(!eligible(type,s)){report(["plug","sink","radius"].includes(type)&&s.linked?"Refused: explicitly unmate the same lead first.":"Refused: current virtual checkpoint does not permit "+type+".");return false}
 if(type==="mate"&&!compatible(s.configuration)){report("Refused: "+refusal(s.configuration));return false}
 try{const e=session.act(type,p);operationEpoch++;
  if(["mate","unmate"].includes(type)){lastFrame=null;motion={kind:"handling",epoch:operationEpoch,envelope:e,from:s.linked,to:e.state.linked,start:null,last:null,fraction:0}}
  else if(type==="pulse"){lastFrame=null;motion={kind:"pulse",epoch:operationEpoch,envelope:e,start:null,last:null,fraction:0}}
  else if(type==="hold"||type==="stop"){motion=null;lastFrame=null}
  refresh();report("Recorded "+type+" · "+origin+".");return true
 }catch(e){report("Refused: "+e.message);if(!session.writable)cancelMotion();refresh();if(session.error)$("authority").textContent=session.error;return false}
}
function advance(ts){
 if(!motion)return;const m=motion;if(!canOperate()||m.epoch!==operationEpoch||m.envelope!==session.envelope){cancelMotion();return}
 if(m.last!==null&&ts<=m.last)return;m.last=ts;if(m.start===null)m.start=ts;const raw=Math.min(1,Math.max(m.fraction,(ts-m.start)/(m.kind==="handling"?1400:1700)));
 // Do not skip the interior source plug pose at a low frame rate. Same source
 // part, no invented bayonet-lock rotation or physical motion qualification.
 const f=m.kind==="handling"&&m.fraction<.5&&raw>=.5?.5:raw;
 m.fraction=f;rig.apply(state(),m.kind==="handling"?receiveOffset(m.from,m.to,f):null,m.kind==="pulse"?f:null);const q=rig.metrics();lastFrame={timestamp:ts,kind:m.kind,fraction:f,plugUUID:q.plugUUID,leadUUID:q.leadUUID,sourcePlugUUID:q.sourcePlugUUID,plugLocal:q.plugLocal,offsetM:q.offsetM,receiverCableExit:q.receiverCableExit,pulseMarkerWorld:q.pulseMarkerWorld};$("progress").value=f;$("progress-label").textContent=(m.kind==="handling"?"Transfer":"Ideal replay")+" · "+Math.round(f*100)+"%";
 if(f<1)return;
 try{if(m.kind==="pulse"){session.act("complete");report("Completed original ideal pulse · simulated receiver only.")}else report("Same BNC lead reached authored durable endpoint.");motion=null;operationEpoch++;refresh()}catch(e){cancelMotion();refresh();report("Virtual checkpoint refused: "+e.message)}
}
function frame(ts){raf=0;if(!liveContext()||!observedKnown())return;advance(ts);controls.update();renderer.render(scene,camera);if(motion)requestDraw()}
function resize(){if(!liveContext()||xrSession)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const p=renderer.getPixelRatio();if(canvas.width!==Math.floor(w*p)||canvas.height!==Math.floor(h*p))renderer.setSize(w,h,false);const span=camera.userData.width??VIEWS.whole.w,a=w/h;camera.left=-span/2;camera.right=span/2;camera.top=span/(2*a);camera.bottom=-span/(2*a);camera.updateProjectionMatrix();requestDraw()}
function setView(n){if(!observedKnown()||!liveContext()||motion||xrSession||!VIEWS[n])return;const q=VIEWS[n];view=n;camera.position.fromArray(q.p);controls.target.fromArray(q.t);camera.userData.width=q.w;camera.zoom=1;resize();controls.update();requestDraw()}
function setMode(m){if(!observedKnown()||!liveContext()||motion||consentPending||!["source","prior","refined"].includes(m))return;if(m!==mode)operatorEpoch++;mode=m;rig.setMode(m);$("model-caption").textContent=m==="source"?"Original byte-pinned standing panel, static comparator. Custody readouts describe the saved current standing station.":m==="prior"?"Historical authored flat bench, same metric scale and footprint-center translation only; distinct port axes/locations, no graft. Custody readouts describe the saved current standing station.":"Refined standing source: same BNC plug and cable, original connectors and authored labels; other families reference-only.";refresh()}
function setupScene(original,installed){
 rig=buildRig(T,original,installed,solver);scene=new T.Scene();scene.background=new T.Color(0xe7e0d4);scene.add(rig.root);contextGate=installContextGate(canvas,()=>renderer?.getContext());
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"low-power",preserveDrawingBuffer:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.xr.enabled=true;
 camera=new T.OrthographicCamera(-.215,.215,.17,-.17,.0001,30);controls=new OrbitControls(camera,canvas);controls.enableDamping=false;controls.enablePan=true;controls.minZoom=.5;controls.maxZoom=8;controls.addEventListener("change",requestDraw);
 scene.add(new T.HemisphereLight(0xfff1dd,0x706d5c,2.25));const key=new T.DirectionalLight(0xfff4e6,2.4);key.position.set(.8,1.45,1.2);scene.add(key);const rim=new T.DirectionalLight(0xdbe5ef,1.5);rim.position.set(-1,.8,-.8);scene.add(rim);
 ground=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({color:0xe7e0d4}));ground.rotation.x=-Math.PI/2;ground.position.y=-.002;scene.add(ground);grid=new T.GridHelper(1,20,0x998d75,0xb9ad99);grid.position.y=-.001;grid.material.transparent=true;grid.material.opacity=.25;scene.add(grid);
 contextReady=true;new ResizeObserver(resize).observe(canvas);theme(document.documentElement.dataset.theme||"light");resize();
}
function rayAt(x,y){
 if(!observedKnown()||!liveContext()||mode!=="refined")return null;const r=canvas.getBoundingClientRect();if(x<r.left||x>r.right||y<r.top||y>r.bottom||document.elementFromPoint(x,y)!==canvas)return null;const ray=new T.Raycaster();camera.updateMatrixWorld();ray.setFromCamera(new T.Vector2((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height),camera);return rig.firstHit(ray)
}
function doHit(h,origin){if(!h?.action){report(h?"Inspection: "+h.name:"No physical hit.");return false}return act(h.action,h.value??null,origin)}
canvas.addEventListener("pointerdown",e=>{if(!e.isTrusted||!e.isPrimary||e.button!==0)return;pointerDown={id:e.pointerId,x:e.clientX,y:e.clientY}});
canvas.addEventListener("pointerup",e=>{if(!e.isTrusted||!e.isPrimary||!pointerDown||pointerDown.id!==e.pointerId)return;let a=pointerDown;pointerDown=null;if(Math.hypot(a.x-e.clientX,a.y-e.clientY)>5)return;const hit=rayAt(e.clientX,e.clientY);lastInput={trusted:true,origin:e.pointerType,hit};doHit(hit,"physical source ray")});
canvas.addEventListener("pointercancel",()=>{pointerDown=null});
function projectPoint(p){if(!p||!observedKnown()||!liveContext())return null;camera.updateMatrixWorld();const r=canvas.getBoundingClientRect(),q=p.clone().project(camera);return {ndc:q.toArray(),x:r.left+(q.x+1)*r.width/2,y:r.top+(1-q.y)*r.height/2}}
function sceneAudit(){if(!observedKnown()||!liveContext())return null;camera.updateMatrixWorld();const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),w=canvas.width,h=canvas.height;const labels=rig.labels.map(o=>{const p=o.getWorldPosition(new T.Vector3()),n=p.clone().project(camera),a=o.localToWorld(new T.Vector3(0,-o.userData.labelHeight/2,0)).project(camera),b=o.localToWorld(new T.Vector3(0,o.userData.labelHeight/2,0)).project(camera);let visible=true;for(let q=o;q;q=q.parent)if(!q.visible)visible=false;return {name:o.name,legend:o.userData.legend,visible,inside:n.toArray().every(x=>x>=-1&&x<=1),ndc:n.toArray(),inkHeightPx:Math.hypot((a.x-b.x)*w/2,(a.y-b.y)*h/2)*o.userData.inkFraction}});return {mode,view,background:scene.background.getHexString(),zoom:camera.zoom,left:camera.left,right:camera.right,top:camera.top,bottom:camera.bottom,position:camera.position.toArray(),target:controls.target.toArray(),projection:camera.projectionMatrix.toArray(),worldInverse:camera.matrixWorldInverse.toArray(),drawingBuffer:[w,h],labels,renderer:{version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gl.RENDERER),unmaskedRenderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null},xr:!!xrSession}}
async function startXR(){
 if(!xrSupported||!liveContext()||motion||consentPending)return;if(xrSession){await xrSession.end();return}
 try{const x=await navigator.xr.requestSession("immersive-vr",{requiredFeatures:["local-floor"]});if(!liveContext()){await x.end();return}xrSession=x;operatorEpoch++;rig.root.position.set(0,.85,-.65);grid.visible=false;ground.visible=false;rig.root.updateMatrixWorld(true);if(raf){cancelAnimationFrame(raf);raf=0}
  x.addEventListener("select",e=>{if(!e.isTrusted||!e.frame||!canOperate()||e.frame.session!==x)return;const ref=renderer.xr.getReferenceSpace(),pose=ref&&e.frame.getPose(e.inputSource.targetRaySpace,ref);if(!pose)return;const m=new T.Matrix4().fromArray(pose.transform.matrix),origin=new T.Vector3().setFromMatrixPosition(m),dir=new T.Vector3(0,0,-1).transformDirection(m),hit=rig.firstHit(new T.Raycaster(origin,dir));lastInput={trusted:true,origin:"XR target ray",hit};doHit(hit,"XR target ray")});
  x.addEventListener("end",()=>{xrSession=null;operatorEpoch++;rig.root.position.set(0,0,0);grid.visible=true;ground.visible=true;renderer.setAnimationLoop(null);$("vr").textContent="Enter immersive VR";resize();requestDraw()},{once:true});await renderer.xr.setSession(x);renderer.setAnimationLoop(ts=>{if(liveContext()&&observedKnown()){advance(ts);renderer.render(scene,camera)}});$("vr").textContent="Exit immersive VR";
 }catch(e){if(xrSession)xrSession.end().catch(()=>{});xrSession=null;operatorEpoch++;rig.root.position.set(0,0,0);grid.visible=true;ground.visible=true;renderer.setAnimationLoop(null);report("Immersive session unavailable: "+e.message);requestDraw()}
}
function download(bytes,name,type){const b=new Blob([bytes],{type}),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000)}
function exportFile(kind){
 try{if(!session?.canExport||consentPending)throw Error("Saved record unavailable");const raw=session.exportCurrent();
  if(kind==="session"){if(session.readableCorrupt)download(forensicBytes(raw),"16-13-damaged-session.utf16le.bin","application/octet-stream");else download(raw,"16-13-session.json","application/json");return}
  if(!known()||!liveContext()||motion||!diagnostic)throw Error("No settled current modeled edge");
  if(kind==="edge")download(pretty(diagnostic.connection),"16-13-r"+diagnostic.connection.revision+"-simulated-connection.json","application/json");
  else if(kind==="wave"){if(!diagnostic.waveform||!diagnostic.modeledScopeHandoffAllowed)throw Error("No exact completed ideal pulse");download(pretty(diagnostic.waveform),"16-13-r"+diagnostic.waveform.revision+"-simulated-waveform.json","application/json")}
  else if(kind==="diagnostic")download(pretty(diagnostic),"16-13-local-diagnostic.json","application/json");
  else if(kind==="known-edge"){if(!knownEdge)throw Error("Current modeled edge differs from archived default");download(edgeArchive,"16-13-published-ideal-connection.json","application/json")}
  else if(kind==="known-wave"){if(!knownWave)throw Error("Current modeled pulse differs from archived default");download(waveArchive,"16-13-published-ideal-waveform.json","application/json")}
 }catch(e){report("Export refused: "+e.message);if(session?.storageBlocked){releaseLease();refresh()}}
}
function askConsent(title,message){if(consentPending)throw Error("Confirmation already pending");const d=$("consent-dialog");$("consent-title").textContent=title;$("consent-text").textContent=message;return new Promise(resolve=>{const t={done(ok){if(consentPending!==t)return;consentPending=null;if(d.open)d.close();updateDisabled();resolve(ok)}};consentPending=t;d.showModal();updateDisabled()})}
$("consent-accept").addEventListener("click",e=>{if(e.isTrusted)consentPending?.done(true)});$("consent-cancel").addEventListener("click",e=>{if(e.isTrusted)consentPending?.done(false)});$("consent-dialog").addEventListener("cancel",e=>{if(e.isTrusted){e.preventDefault();consentPending?.done(false)}});
function chooseFile(repair=false){try{if(!liveContext()||motion||consentPending||mode!=="refined")throw Error("Current station unavailable");const token=session.beginImport(repair);pendingPick={token,repair,epoch:operatorEpoch};const el=$("file-session");el.value="";el.click()}catch(e){report("Import refused: "+e.message);refresh()}}
async function chosen(e){
 if(!e.isTrusted)return;const p=pendingPick;pendingPick=null;const file=e.target.files?.[0];if(!p||!file)return;
 try{if(file.size>480000)throw Error("File exceeds bounded station input");const text=await file.text(),context=()=>liveContext()&&mode==="refined"&&!motion&&operatorEpoch===p.epoch,prepared=session.prepareImport(p.token,text,{contextReady:context});
  const ok=await askConsent(p.repair?"Explicit damaged record repair":"Replace whole session",p.repair?"The exact damaged record will be replaced by the validated station file. Export its original forensic bytes first if needed.":"The validated whole journal and lead custody replace the current record only if writer, context and previous exact raw remain unchanged.");
  if(!ok){report("Replacement canceled; current record unchanged.");return}session.commitImport(prepared,{confirmed:true,contextReady:context});report("Explicit validated replacement committed.");operatorEpoch++;operationEpoch++;lastFrame=null;refresh();
 }catch(x){report("Import refused: "+x.message);refresh();if(session?.error)$("authority").textContent=session.error}
}
for(const b of document.querySelectorAll("[data-act]"))b.addEventListener("click",e=>{if(e.isTrusted)act(b.dataset.act,b.dataset.value??null,"accessible operator")});
for(const b of document.querySelectorAll("[data-view]"))b.addEventListener("click",e=>{if(e.isTrusted)setView(b.dataset.view)});
for(const b of document.querySelectorAll("[data-mode]"))b.addEventListener("click",e=>{if(e.isTrusted)setMode(b.dataset.mode)});
$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="light"?"dark":"light")});$("vr").addEventListener("click",e=>{if(e.isTrusted)startXR()});
$("radius-apply").addEventListener("click",e=>{if(e.isTrusted)act("radius",$("radius").valueAsNumber,"accessible guide setting")});
for(const [id,kind] of [["export","session"],["export-edge","edge"],["export-wave","wave"],["export-result","diagnostic"],["export-known-edge","known-edge"],["export-known-wave","known-wave"]])$(id).addEventListener("click",e=>{if(e.isTrusted)exportFile(kind)});
$("import-btn").addEventListener("click",e=>{if(e.isTrusted)chooseFile()});$("repair-btn").addEventListener("click",e=>{if(e.isTrusted)chooseFile(true)});$("file-session").addEventListener("change",chosen);
async function init(){
 theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");for(const e of document.querySelectorAll(controlsSelector))e.disabled=true;unavailable("Verifying exact original models, solver and archived ideal examples…");
 const base="/equipment/16-13/",[a,s,i,e,w,c]=await Promise.all([verified(base+"connector-bench.glb",SOURCE.model),verified(base+"solver.mjs",SOURCE.solver),verified("/simulations/crystal-palace/working-models/16-13.glb.gz",SOURCE.installed),verified(base+"example-connection.json",SOURCE.connection),verified(base+"example-waveform.json",SOURCE.waveform),verified(base+"interactions.json",SOURCE.contract)]);
 const installed=await new Response(new Blob([i]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();if(await digest(installed)!==SOURCE.installedDecoded)throw Error("Historical decoded source digest mismatch");
 const u=URL.createObjectURL(new Blob([s],{type:"text/javascript"}));try{solver=await import(u)}finally{URL.revokeObjectURL(u)}
 const contract=JSON.parse(new TextDecoder().decode(c));if(contract.nodes!==16||contract.triangles!==6508||contract.anchors.receive_plug_bnc.portId!==ENDPOINTS.receiver||contract.anchors.sink_sma.portId!==ENDPOINTS.SMA||contract.anchors.sink_usb.portId!==ENDPOINTS.USB||contract.anchors.sink_ffc.portId!==ENDPOINTS.FFC)throw Error("Original source interaction contract mismatch");
 edgeArchive=e;waveArchive=w;edgeText=new TextDecoder().decode(e);waveText=new TextDecoder().decode(w);machine=makeStation(solver,{connection:JSON.parse(edgeText),waveform:JSON.parse(waveText)});await document.fonts.load('15px "BTS Gothic"');await document.fonts.ready;
 setupScene(a,installed);session=storeSession(machine,{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});
 canvas.addEventListener("webglcontextlost",e=>{if(!contextGate.accepted(e)||!renderer.getContext().isContextLost())return;e.preventDefault();if(raf){cancelAnimationFrame(raf);raf=0}motion=null;lastFrame=null;pointerDown=null;operationEpoch++;operatorEpoch++;let held=false;try{if(session.writable&&known()&&active(state())){session.act("hold");held=true}}catch{}contextReady=false;session.lose();rig.apply(null);
  try{if(!rig.retireDynamicLeadOnLoss(renderer.getContext()))throw Error("Native context loss unavailable for dynamic lead retirement")}catch(x){contextResourceHold="Dynamic lead resource retirement failed: "+x.message;releaseLease();console.error(x)}
  status("Rendering context lost. "+(held?"Durable dry pulse hold saved.":"No new hold asserted; exact prior stored record retained if readable.")+(contextResourceHold?" "+contextResourceHold+"; reload required.":""))});
 canvas.addEventListener("webglcontextrestored",e=>{if(!contextGate.accepted(e)||renderer.getContext().isContextLost())return;if(contextResourceHold){contextReady=false;operatorEpoch++;session.lose();releaseLease();rig.apply(null);status(contextResourceHold+"; reload required.");return}try{contextReady=true;operatorEpoch++;if(!session.restore()){rig.apply(null);status(session.error||"Context restoration refused; saved custody unknown.");return}rig.apply(state());resize();setView(view);status(session.error||"Context restored. Exact durable endpoint settled; recover interrupted pulse explicitly.");refresh()}catch(x){contextReady=false;session.lose();status("Context restoration refused: "+x.message)}});
 addEventListener("storage",e=>{if(!e.isTrusted||(e.key!==KEY&&e.key!==null))return;try{if(e.storageArea!==localStorage)return}catch(x){session.accessDenied(x.message);status(session.error);return}motion=null;operationEpoch++;operatorEpoch++;session.external();releaseLease();status(session.error)});
 addEventListener("pagehide",e=>{if(!e.isTrusted)return;departed=true;consentPending?.done(false);motion=null;operationEpoch++;operatorEpoch++;session.lose();releaseLease();if(xrSession)xrSession.end().catch(()=>{})});
 if(navigator.xr)navigator.xr.isSessionSupported("immersive-vr").then(x=>{xrSupported=!!x;updateDisabled()},()=>{xrSupported=false;updateDisabled()});
 releaseLease=await acquireLease(session,status);if(departed||session.storageBlocked)releaseLease();if(observedKnown()&&liveContext()){setMode("refined");setView("whole")}refresh();report(session.writable?"Verified exact original sources; virtual passive connector bench.":session.error||"Inspection only.");
 Object.defineProperty(window,"connectorInspection",{value:Object.freeze({snapshot:()=>observedKnown()?copy(session.envelope):null,checkpoint:()=>observedKnown()?{phase:state().phase,linked:state().linked,revision:state().revision,receipt:!!state().receipt}:null,diagnostic:()=>observedKnown()&&liveContext()?diagnostic:null,knownArchive:()=>observedKnown()&&liveContext()?{edge:knownEdge,waveform:knownWave}:null,scene:sceneAudit,metrics:()=>observedKnown()&&liveContext()?rig.metrics():null,project:n=>observedKnown()&&liveContext()?projectPoint(rig.target(n)):null,firstHit:rayAt,writable:canOperate,leaseHeld:()=>currentRecord()&&session.leaseHeld,unknownSaved:()=>!currentRecord()||session.unknown,corrupt:()=>currentRecord()&&session.readableCorrupt,canRepair:()=>currentRecord()&&session.canRepair,busy:()=>observedKnown()&&!!motion,lastFrame:()=>observedKnown()&&liveContext()&&lastFrame?copy(lastFrame):null,lastInput:()=>observedKnown()&&liveContext()&&lastInput?copy(lastInput):null}),writable:false,configurable:false});
}
init().catch(e=>{console.error(e);unavailable("Source verification refused: "+e.message);report("No writer or substitute source initialized.")});
