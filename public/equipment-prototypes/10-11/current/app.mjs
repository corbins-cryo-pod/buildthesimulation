import * as T from "three";
import {OrbitControls} from "/vendor/three/OrbitControls.js";
import {SOURCE,GRID,REFERENCE,REF_INDEX,site,makeStation,terminal,active} from "./state.mjs";
import {KEY,verified,digest,storeSession,acquireLease,forensicBytes,installContextGate} from "./session.mjs";
import {buildRig,VIEWS,handlingPose} from "./rig.mjs";
import {exactKnown,diagnosticCsv} from "./diagnostic.mjs";
const $=id=>document.getElementById(id),canvas=$("instrument"),map=$("site-map");
const controlsSelector="[data-act],[data-mode],[data-view],#row,#col,#focus,#route-input,#apply-routes,#import-btn,#repair-btn,#export,#export-result,#export-csv,#export-receipt,#export-known,#vr";
const copy=x=>JSON.parse(JSON.stringify(x));
let machine,solver,session,rig,renderer,contextGate,scene,camera,controls,grid,ground,releaseLease=()=>{},contextReady=false,departed=false,view="whole",mode="refined",motion=null,operationEpoch=0,raf=0,xrSession=null,xrSupported=false,consentPending=null,pendingPick=null,lastFrame=null,diagnostic=null,diagnosticKey="",knownArtifact=null,knownChecked=true,knownGeneration=0,waveformBytes,lastInput=null,pointerDown=null;
const known=()=>!!session&&!session.unknown;
const liveContext=()=>!!renderer&&contextReady&&!renderer.getContext().isContextLost()&&!departed;
function currentRecord(){if(!session||session.storageBlocked)return false;if(session.verifyCurrent())return true;refresh(false,false);return false}
const observedKnown=()=>currentRecord()&&known();
const state=()=>known()?session.envelope.state:null;
const canOperate=()=>!!session?.writable&&liveContext()&&mode==="refined"&&!consentPending&&currentRecord();
function report(s){$("event").textContent=s}
function status(s){if(s)$("authority").textContent=s;refresh(false)}
function requestDraw(){if(!liveContext()||xrSession||raf||!known())return;raf=requestAnimationFrame(frame)}
function cancelMotion(){motion=null;operationEpoch++;lastFrame=null;pointerDown=null;if(known()&&liveContext())rig.apply(state(),null,diagnostic);requestDraw()}
function theme(next){document.documentElement.dataset.theme=next;$("theme").textContent=next==="light"?"Dark appearance":"Light appearance";if(scene){const light=next==="light";scene.background.set(light?0xe7e0d4:0x262725);ground.material.color.set(light?0xe7e0d4:0x262725);for(const m of Array.isArray(grid.material)?grid.material:[grid.material])m.color.set(light?0xb9ad99:0x756959)}requestDraw()}
function clearOutput(){$("curve").replaceChildren();$("chart-key").replaceChildren();$("result-table").replaceChildren()}
function paintMap(s,d){
 const c=map.getContext("2d");c.clearRect(0,0,220,120);if(!s)return;
 const routes=new Set(s.routes),values=d?.originalOutput?.mapV;
 for(let y=0;y<120;y++)for(let x=0;x<220;x++){const i=y*220+x,v=values?.[i];c.fillStyle=v===null||v===undefined?(routes.has(i)?"#77766c":"#b59c72"):v===0?"#303632":"#e5b45c";c.fillRect(x,119-y,1,1)}
 const q=site(s.focus);c.strokeStyle="#fff";c.lineWidth=.55;c.strokeRect(q.col-1,119-q.row-1,3,3)
}
function unavailable(s){if(s)$("authority").textContent=s;canvas.style.visibility="hidden";$("scene-unavailable").hidden=false;$("unknown-output").hidden=false;$("result-summary").textContent="No available local diagnostic.";for(const id of ["chip-state","sample-state","site-state","route-state","marker-state","checkpoint","sequence","known","focus-text","route-list"])$(id).textContent="Unavailable";$("journal").replaceChildren(Object.assign(document.createElement("li"),{textContent:"Unavailable"}));for(const id of ["row","col","route-input"])$(id).value="";$("progress").value=0;$("progress-label").textContent="Unavailable";map.setAttribute("aria-disabled","true");paintMap(null,null);clearOutput()}
// Use the chart column's actual CSS width, not the outer viewport. A split panel
// can be much narrower than a full-width phone or desktop presentation.
function chartPresentation(width){return width<=540?"compact":width<=720?"intermediate":"wide"}
function chartLayout(narrow){
 return narrow?{width:360,height:330,left:62,right:344,top:62,bottom:278,tickX:52,tickY:299,xTitle:203,yTitleX:17,yTitleY:170,headerY:34}:{width:720,height:330,left:74,right:678,top:62,bottom:278,tickX:64,tickY:299,xTitle:375,yTitleX:19,yTitleY:170,headerY:34};
}
function plot(d,s){
 clearOutput();const svg=$("curve"),presentation=chartPresentation(svg.getBoundingClientRect().width),L=chartLayout(presentation==="compact");svg.dataset.chartPresentation=presentation;svg.setAttribute("viewBox","0 0 "+L.width+" "+L.height);if(!d)return;const r=d.originalOutput,channels=[...r.channels.slice(0,4)];const extra=r.channels.find(c=>c.index===s.focus);if(extra&&!channels.some(c=>c.index===extra.index))channels.push(extra);
 const inks=["#bc8b52","#678e8b","#9a6949","#8078a0","#777f54"],ns="http://www.w3.org/2000/svg",add=(tag,a,txt)=>{const o=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(a))o.setAttribute(k,v);if(txt!==undefined)o.textContent=txt;svg.append(o);return o};
 const hi=Math.max(120,...channels.flatMap(c=>c.samplesV.map(v=>v*1e6))),X=t=>L.left+t/8*(L.right-L.left),Y=v=>L.bottom-v/hi*(L.bottom-L.top);
 for(let i=0;i<5;i++){let a=hi*i/4,t=2*i;add("line",{x1:L.left,y1:Y(a),x2:L.right,y2:Y(a),class:"axes",opacity:".45"});add("text",{x:L.tickX,y:Y(a)+4,"text-anchor":"end"},a.toFixed(0));add("line",{x1:X(t),x2:X(t),y1:L.top,y2:L.bottom,class:"axes",opacity:".45"});add("text",{x:X(t),y:L.tickY,"text-anchor":"middle"},t.toFixed(0))}
 add("text",{x:L.xTitle,y:322,"text-anchor":"middle"},"Time (ms)");add("text",{x:L.yTitleX,y:L.yTitleY,transform:"rotate(-90 "+L.yTitleX+" "+L.yTitleY+")","text-anchor":"middle"},"Synthetic voltage (µV)");add("text",{x:L.right,y:L.headerY,"text-anchor":"end"},"20 kS/s · exact source samples");
 channels.forEach((q,j)=>{const path=add("path",{class:"trace",d:q.samplesV.map((v,i)=>(i?"L":"M")+X(i*r.dtS*1000).toFixed(3)+" "+Y(v*1e6).toFixed(3)).join(" ")});path.style.setProperty("--trace",inks[j]);const span=document.createElement("span");span.textContent=q.siteId+" · "+q.routeId;span.style.setProperty("--trace",inks[j]);$("chart-key").append(span)});
 const table=document.createElement("table");table.className="output-table";const head=document.createElement("thead"),hr=document.createElement("tr");for(const h of ["Route","Site","X / Y (µm)","Peak (µV)"]){const t=document.createElement("th");t.textContent=h;hr.append(t)}head.append(hr);table.append(head);const body=document.createElement("tbody");
 for(const q of r.channels.slice(0,40)){const tr=document.createElement("tr");for(const v of [q.routeId,q.siteId,q.xUm+" / "+q.yUm,(q.maxAbsV*1e6).toPrecision(4)]){const t=document.createElement("td");t.textContent=v;tr.append(t)}body.append(tr)}table.append(body);$("result-table").append(table);if(r.channels.length>40){const p=document.createElement("p");p.textContent="Showing first 40 of "+r.channels.length+" routes; full diagnostic export preserves all.";p.className="micro";$("result-table").append(p)}
}
const chartResize=new ResizeObserver(()=>{const svg=$("curve"),next=chartPresentation(svg.getBoundingClientRect().width);if(svg.dataset.chartPresentation===next)return;if(liveContext()&&observedKnown())plot(diagnostic,state())});
chartResize.observe($("curve"));
function updateDiagnostic(s){
 const k=s?.receipt?JSON.stringify(s.receipt):"",changed=k!==diagnosticKey;
 if(changed){diagnosticKey=k;knownArtifact=null;knownChecked=false;const generation=++knownGeneration;diagnostic=s?.receipt?machine.diagnostic(s):null;
  if(diagnostic)exactKnown(diagnostic,digest).then(q=>{if(generation!==knownGeneration||!observedKnown()||!liveContext()||diagnosticKey!==k)return;knownArtifact=q;knownChecked=true;setReadout(state());updateDisabled()},()=>{if(generation===knownGeneration){knownArtifact=null;knownChecked=true;updateDisabled()}});else knownChecked=true;
 }
 $("result-summary").textContent=diagnostic?diagnostic.originalOutput.channels.length+" sampled sites · "+(diagnostic.originalOutput.mapV[REF_INDEX]===null?"marker not acquired":"marker acquired: 120 µV")+" · original mathematical source only":"No local numerical request completed.";
 plot(diagnostic,s);paintMap(s,diagnostic);
}
function setReadout(s){
 if(!s)return;const q=site(s.focus),v=diagnostic?.originalOutput?.mapV?.[s.focus];$("chip-state").textContent=motion?.kind==="handling"?"In authored transfer":s.mounted?"Seated · source body":"Parked · same body";$("sample-state").textContent=REFERENCE.id+" r0";$("site-state").textContent=q.siteId;$("route-state").textContent=s.routes.length.toLocaleString("en-US")+" / 1,020";$("checkpoint").textContent=s.phase;$("marker-state").textContent=diagnostic?diagnostic.originalOutput.mapV[REF_INDEX]===null?"Not acquired (null)":"120 µV synthetic":"No result";$("sequence").textContent=s.sequence;$("known").textContent=!diagnostic?"No diagnostic":knownChecked?(knownArtifact?.id??"No exact published match"):"Checking exact source bytes";
 $("focus-text").textContent=q.siteId+" · index "+q.index+" · X "+q.xUm+" µm · Y "+q.yUm+" µm · "+(v===null||v===undefined?"Not acquired":v===0?"Sampled zero":v*1e6+" µV synthetic");$("route-list").textContent=s.routes.length?s.routes.map(i=>site(i).siteId+" ["+i+"]").join(" · "):"No selected routes";
 if(document.activeElement!==$("row"))$("row").value=q.row;if(document.activeElement!==$("col"))$("col").value=q.col;
 $("progress").value=motion?.fraction??(s.phase==="complete"?1:0);$("progress-label").textContent=motion?(motion.kind==="handling"?"Same source chip transfer":"Synthetic replay")+" · "+Math.round((motion.fraction??0)*100)+"%":s.phase;
 $("journal").replaceChildren(...session.envelope.journal.slice(-48).map(e=>Object.assign(document.createElement("li"),{textContent:e.seq+" · "+e.type+(Array.isArray(e.payload)?" · "+e.payload.length+" routes":e.payload===null?"":" · "+e.payload)})));
}
function eligible(type,p,s){
 if(!s||!canOperate())return false;if(motion)return motion.kind==="run"&&(type==="hold"||type==="stop");const idle=s.phase==="idle";
 if(type==="mount")return idle;
 if(["focus","toggle","ref","routes","budget","pair","empty"].includes(type))return idle&&s.mounted;
 if(type==="run")return idle&&s.mounted&&s.routes.length>0;
 if(type==="hold"||type==="stop")return active(s);
 if(type==="recover")return s.phase==="held";
 if(type==="ack")return ["stopped","complete"].includes(s.phase);
 if(type==="clear")return idle&&!!s.receipt;
 return false;
}
function updateDisabled(){
 const s=state(),operate=canOperate(),visible=known()&&liveContext();
 for(const b of document.querySelectorAll("[data-act]"))b.disabled=!eligible(b.dataset.act,b.dataset.value===undefined?null:Number(b.dataset.value),s);
 for(const b of document.querySelectorAll("[data-view],[data-mode]")){b.disabled=!visible||!!motion||!!consentPending;if(b.dataset.mode)b.setAttribute("aria-pressed",String(b.dataset.mode===mode))}
 const select=operate&&s?.phase==="idle"&&s.mounted&&!motion;for(const id of ["row","col","focus","route-input","apply-routes"])$(id).disabled=!select;map.setAttribute("aria-disabled",String(!select));
 $("import-btn").disabled=!(operate&&session?.canImport&&!motion);$("repair-btn").hidden=!session?.readableCorrupt;$("repair-btn").disabled=!(session?.canRepair&&liveContext()&&!consentPending);
 $("export").disabled=!session?.canExport||!!consentPending;
 for(const id of ["export-result","export-csv","export-receipt"])$(id).disabled=!(known()&&liveContext()&&session?.canExport&&diagnostic&&!consentPending);
 $("export-known").disabled=!(known()&&liveContext()&&session?.canExport&&knownArtifact&&!consentPending);
 $("vr").disabled=!visible||!xrSupported||!!motion||!!consentPending;
}
function refresh(apply=true,verify=true){
 if(!session||!rig)return;if(verify&&!session.storageBlocked)session.verifyCurrent();if(session.storageBlocked){releaseLease();operationEpoch++;motion=null;pointerDown=null}
 const s=state();if(!s||!liveContext()){diagnosticKey="";diagnostic=null;knownArtifact=null;knownGeneration++;rig.apply(null);unavailable(session.error||$("authority").textContent||"Rendering unavailable");updateDisabled();return}
 updateDiagnostic(s);canvas.style.visibility="visible";$("scene-unavailable").hidden=true;$("unknown-output").hidden=true;
 if(apply)rig.apply(s,motion?.kind==="handling"?handlingPose(motion.from,motion.to,motion.fraction):null,diagnostic);setReadout(s);updateDisabled();requestDraw();
}
function act(type,p=null,origin="operator"){
 if(!canOperate()){report("Read-only: current writer, live rendering context and refined mode required.");return false}
 const s=state();if(!eligible(type,p,s)){report("Refused: current virtual checkpoint does not permit "+type+".");return false}
 if(type==="pair"){type="routes";p=[REF_INDEX,REF_INDEX+1]}else if(type==="empty"){type="routes";p=[]}
 try{
  const e=session.act(type,p);operationEpoch++;
  if(type==="mount"){if(["ring","sensor","array","tray"].includes(view))setView("parked");lastFrame=null;motion={kind:"handling",epoch:operationEpoch,envelope:e,from:s.mounted,to:e.state.mounted,start:null,last:null,fraction:0,stage:0};}
  else if(type==="run"){lastFrame=null;motion={kind:"run",epoch:operationEpoch,envelope:e,start:null,last:null,fraction:0,stage:0}}
  else if(type==="hold"||type==="stop"){motion=null;lastFrame=null}
  refresh();report("Recorded "+type+" · "+origin+".");return true
 }catch(e){report("Refused: "+e.message);if(!session.writable)cancelMotion();refresh();if(session.error)$("authority").textContent=session.error;return false}
}
function advance(ts){
 if(!motion)return;const m=motion;if(!canOperate()||m.epoch!==operationEpoch||m.envelope!==session.envelope){cancelMotion();return}
 if(m.last!==null&&ts<=m.last)return;m.last=ts;if(m.start===null)m.start=ts;
 let f=Math.min(1,Math.max(m.fraction,(ts-m.start)/(m.kind==="handling"?1650:1700)));
 // A low-frame interval cannot skip the lift/translation switch: each
 // milestone is drawn in a distinct real animation frame.
 if(m.kind==="handling"){const boundary=[1/3,2/3,1][m.stage];if(f>=boundary){f=boundary;m.stage++}}
 m.fraction=f;rig.apply(state(),m.kind==="handling"?handlingPose(m.from,m.to,f):null,diagnostic);const q=rig.metrics();lastFrame={timestamp:ts,kind:m.kind,fraction:f,stage:m.stage,chipUUID:q.chipUUID,sensorUUID:q.sensorUUID,chipLocal:q.chipLocal,chipDelta:q.chipDelta};$("progress").value=f;$("progress-label").textContent=(m.kind==="handling"?"Transfer":"Replay")+" · "+Math.round(f*100)+"%";
 if(f<1)return;
 try{if(m.kind==="run"){session.act("complete");report("Completed original ideal numerical request; no physical acquisition.")}else report("Same source chip reached the authored durable endpoint.");motion=null;operationEpoch++;refresh()}catch(e){cancelMotion();refresh();report("Virtual checkpoint refused: "+e.message)}
}
function frame(ts){raf=0;if(!liveContext()||!observedKnown())return;advance(ts);controls.update();renderer.render(scene,camera);if(motion)requestDraw()}
function resize(){if(!liveContext()||xrSession)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const p=renderer.getPixelRatio();if(canvas.width!==Math.floor(w*p)||canvas.height!==Math.floor(h*p))renderer.setSize(w,h,false);const span=camera.userData.width??VIEWS.whole.w,a=w/h;camera.left=-span/2;camera.right=span/2;camera.top=span/(2*a);camera.bottom=-span/(2*a);camera.updateProjectionMatrix();requestDraw()}
function setView(n){if(!observedKnown()||!liveContext()||motion||xrSession||!VIEWS[n])return;const q=VIEWS[n];view=n;camera.position.fromArray(q.p);controls.target.fromArray(q.t);camera.userData.width=q.w;camera.zoom=1;resize();controls.update();requestDraw()}
function setMode(m){if(!observedKnown()||!liveContext()||motion||consentPending||!["source","prior","refined"].includes(m))return;mode=m;rig.setMode(m);$("model-caption").textContent=m==="source"?"Original unchanged geometry, static comparator.":m==="prior"?"Historical installed static geometry, hub-datum translation only; real recorder/sensor alignment offsets retained.":"Refined: same source chip and recorder, authored exterior detail, dry tray and ideal coordinate overlay.";refresh()}
function setupScene(original,installed){
 rig=buildRig(T,original,installed);scene=new T.Scene();scene.background=new T.Color(0xe7e0d4);scene.add(rig.root);contextGate=installContextGate(canvas,()=>renderer?.getContext());
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"low-power",preserveDrawingBuffer:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.xr.enabled=true;
 camera=new T.OrthographicCamera(-.315,.315,.25,-.25,.0001,30);controls=new OrbitControls(camera,canvas);controls.enableDamping=false;controls.enablePan=true;controls.minZoom=.5;controls.maxZoom=8;controls.addEventListener("change",requestDraw);
 scene.add(new T.HemisphereLight(0xfff1dd,0x706d5c,2.25));const key=new T.DirectionalLight(0xfff4e6,2.4);key.position.set(.8,1.45,1.2);scene.add(key);const rim=new T.DirectionalLight(0xdbe5ef,1.5);rim.position.set(-1,.8,-.8);scene.add(rim);
 ground=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({color:0xe7e0d4}));ground.rotation.x=-Math.PI/2;ground.position.y=-.002;scene.add(ground);grid=new T.GridHelper(1,20,0x998d75,0xb9ad99);grid.position.y=-.001;grid.material.transparent=true;grid.material.opacity=.25;scene.add(grid);
 contextReady=true;new ResizeObserver(resize).observe(canvas);theme(document.documentElement.dataset.theme||"light");resize();
}
function rayAt(x,y){
 if(!observedKnown()||!liveContext()||mode!=="refined")return null;const r=canvas.getBoundingClientRect();if(x<r.left||x>r.right||y<r.top||y>r.bottom)return null;const ray=new T.Raycaster();camera.updateMatrixWorld();ray.setFromCamera(new T.Vector2((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height),camera);return rig.firstHit(ray)
}
function doHit(h,origin){if(!h?.action){report(h?"Inspection: "+h.name:"No physical hit.");return false}return act(h.action,h.value??null,origin)}
canvas.addEventListener("pointerdown",e=>{if(!e.isTrusted||!e.isPrimary||e.button!==0)return;pointerDown={id:e.pointerId,x:e.clientX,y:e.clientY}});
canvas.addEventListener("pointerup",e=>{if(!e.isTrusted||!e.isPrimary||!pointerDown||pointerDown.id!==e.pointerId)return;let a=pointerDown;pointerDown=null;if(Math.hypot(a.x-e.clientX,a.y-e.clientY)>5)return;const hit=rayAt(e.clientX,e.clientY);lastInput={trusted:true,origin:e.pointerType,hit};doHit(hit,"physical source ray")});
canvas.addEventListener("pointercancel",()=>{pointerDown=null});
map.addEventListener("click",e=>{if(!e.isTrusted||map.getAttribute("aria-disabled")==="true")return;const r=map.getBoundingClientRect();const x=Math.floor((e.clientX-r.left)*220/r.width),y=119-Math.floor((e.clientY-r.top)*120/r.height);if(x>=0&&x<220&&y>=0&&y<120)act("focus",y*220+x,"accessible ideal map")});
function projectPoint(p){if(!p||!observedKnown()||!liveContext())return null;camera.updateMatrixWorld();const r=canvas.getBoundingClientRect(),q=p.clone().project(camera);return {ndc:q.toArray(),x:r.left+(q.x+1)*r.width/2,y:r.top+(1-q.y)*r.height/2}}
function sceneAudit(){if(!observedKnown()||!liveContext())return null;camera.updateMatrixWorld();const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),w=canvas.width,h=canvas.height;const labels=rig.labels.map(o=>{const p=o.getWorldPosition(new T.Vector3()),n=p.clone().project(camera),a=o.localToWorld(new T.Vector3(0,-o.userData.labelHeight/2,0)).project(camera),b=o.localToWorld(new T.Vector3(0,o.userData.labelHeight/2,0)).project(camera);let visible=true;for(let q=o;q;q=q.parent)if(!q.visible)visible=false;return {name:o.name,legend:o.userData.legend,visible,inside:n.toArray().every(x=>x>=-1&&x<=1),ndc:n.toArray(),inkHeightPx:Math.hypot((a.x-b.x)*w/2,(a.y-b.y)*h/2)*o.userData.inkFraction}});return {mode,view,background:scene.background.getHexString(),zoom:camera.zoom,left:camera.left,right:camera.right,top:camera.top,bottom:camera.bottom,position:camera.position.toArray(),target:controls.target.toArray(),projection:camera.projectionMatrix.toArray(),worldInverse:camera.matrixWorldInverse.toArray(),drawingBuffer:[w,h],labels,renderer:{version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gl.RENDERER),unmaskedRenderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null},xr:!!xrSession}}
async function startXR(){
 if(!xrSupported||!liveContext()||motion||consentPending)return;if(xrSession){await xrSession.end();return}
 try{const x=await navigator.xr.requestSession("immersive-vr",{requiredFeatures:["local-floor"]});if(!liveContext()){await x.end();return}xrSession=x;rig.root.position.set(0,.85,-.85);grid.visible=false;ground.visible=false;rig.root.updateMatrixWorld(true);if(raf){cancelAnimationFrame(raf);raf=0}
  x.addEventListener("select",e=>{if(!e.isTrusted||!e.frame||!canOperate()||e.frame.session!==x)return;const ref=renderer.xr.getReferenceSpace(),pose=ref&&e.frame.getPose(e.inputSource.targetRaySpace,ref);if(!pose)return;const m=new T.Matrix4().fromArray(pose.transform.matrix),origin=new T.Vector3().setFromMatrixPosition(m),dir=new T.Vector3(0,0,-1).transformDirection(m),hit=rig.firstHit(new T.Raycaster(origin,dir));lastInput={trusted:true,origin:"XR target ray",hit};doHit(hit,"XR target ray")});
  x.addEventListener("end",()=>{xrSession=null;rig.root.position.set(0,0,0);grid.visible=true;ground.visible=true;renderer.setAnimationLoop(null);$("vr").textContent="Enter immersive VR";resize();requestDraw()},{once:true});await renderer.xr.setSession(x);renderer.setAnimationLoop(ts=>{if(liveContext()&&observedKnown()){advance(ts);renderer.render(scene,camera)}});$("vr").textContent="Exit immersive VR";
 }catch(e){if(xrSession)xrSession.end().catch(()=>{});xrSession=null;rig.root.position.set(0,0,0);grid.visible=true;ground.visible=true;renderer.setAnimationLoop(null);report("Immersive session unavailable: "+e.message);requestDraw()}
}
function download(bytes,name,type){const b=new Blob([bytes],{type}),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000)}
function exportFile(kind){
 try{if(!session?.canExport)throw Error("Saved record unavailable");const raw=session.exportCurrent();
  if(kind==="session"){if(session.readableCorrupt)download(forensicBytes(raw),"10-11-damaged-session.utf16le.bin","application/octet-stream");else download(raw,"10-11-session.json","application/json");return}
  if(!known()||!liveContext()||!diagnostic)throw Error("No current numerical request");
  if(kind==="receipt")download(JSON.stringify(diagnostic.request,null,2)+"\n","10-11-immutable-request.json","application/json");
  else if(kind==="diagnostic")download(JSON.stringify(diagnostic,null,2)+"\n","10-11-local-diagnostic.json","application/json");
  else if(kind==="csv")download(diagnosticCsv(diagnostic),"10-11-local-diagnostic.csv","text/csv");
  else if(kind==="known"){if(!knownArtifact)throw Error("No exact published waveform byte match");download(waveformBytes,"10-11-published-ideal-waveform.json","application/json")}
 }catch(e){report("Export refused: "+e.message);if(session?.storageBlocked){releaseLease();refresh()}}
}
function askConsent(title,message){if(consentPending)throw Error("Confirmation already pending");const d=$("consent-dialog");$("consent-title").textContent=title;$("consent-text").textContent=message;return new Promise(resolve=>{const t={done(ok){if(consentPending!==t)return;consentPending=null;if(d.open)d.close();updateDisabled();resolve(ok)}};consentPending=t;d.showModal();updateDisabled()})}
$("consent-accept").addEventListener("click",e=>{if(e.isTrusted)consentPending?.done(true)});$("consent-cancel").addEventListener("click",e=>{if(e.isTrusted)consentPending?.done(false)});$("consent-dialog").addEventListener("cancel",e=>{if(e.isTrusted){e.preventDefault();consentPending?.done(false)}});
function chooseFile(repair=false){try{if(!liveContext()||motion||consentPending||(!repair&&mode!=="refined"))throw Error("Current station unavailable");const token=session.beginImport(repair);pendingPick={token,repair};const el=$("file-session");el.value="";el.click()}catch(e){report("Import refused: "+e.message);refresh()}}
async function chosen(e){
 if(!e.isTrusted)return;const p=pendingPick;pendingPick=null;const file=e.target.files?.[0];if(!p||!file)return;
 try{if(file.size>6400000)throw Error("File exceeds bounded station input");const text=await file.text(),context=()=>liveContext()&&mode==="refined"&&!motion,prepared=session.prepareImport(p.token,text,{contextReady:context});
  const ok=await askConsent(p.repair?"Explicit damaged record repair":"Replace whole session",p.repair?"The exact damaged record will be replaced by the validated station file. Export its original forensic bytes first if needed.":"The validated whole journal and custody will replace the current record only if writer, context and previous exact raw remain unchanged.");
  if(!ok){report("Replacement canceled; current record unchanged.");return}session.commitImport(prepared,{confirmed:true,contextReady:context});report("Explicit validated replacement committed.");operationEpoch++;lastFrame=null;refresh();
 }catch(x){report("Import refused: "+x.message);refresh();if(session?.error)$("authority").textContent=session.error}
}
for(const b of document.querySelectorAll("[data-act]"))b.addEventListener("click",e=>{if(e.isTrusted)act(b.dataset.act,b.dataset.value===undefined?null:Number(b.dataset.value),"accessible operator")});
for(const b of document.querySelectorAll("[data-view]"))b.addEventListener("click",e=>{if(e.isTrusted)setView(b.dataset.view)});
for(const b of document.querySelectorAll("[data-mode]"))b.addEventListener("click",e=>{if(e.isTrusted)setMode(b.dataset.mode)});
$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="light"?"dark":"light")});$("vr").addEventListener("click",e=>{if(e.isTrusted)startXR()});
$("focus").addEventListener("click",e=>{if(!e.isTrusted)return;const row=$("row").valueAsNumber,col=$("col").valueAsNumber;if(!Number.isInteger(row)||!Number.isInteger(col)||row<0||row>=120||col<0||col>=220){report("Refused: invalid row or column.");return}act("focus",row*220+col,"accessible coordinate")});
$("apply-routes").addEventListener("click",e=>{if(!e.isTrusted)return;const raw=$("route-input").value.trim();if(raw.length>7000||raw&&!/^\d+(\s*,\s*\d+)*$/.test(raw)){report("Refused: use distinct integer site indices separated by commas.");return}act("routes",raw?raw.split(",").map(x=>Number(x.trim())):[],"accessible route list")});
for(const [id,kind] of [["export","session"],["export-result","diagnostic"],["export-csv","csv"],["export-receipt","receipt"],["export-known","known"]])$(id).addEventListener("click",e=>{if(e.isTrusted)exportFile(kind)});
$("import-btn").addEventListener("click",e=>{if(e.isTrusted)chooseFile()});$("repair-btn").addEventListener("click",e=>{if(e.isTrusted)chooseFile(true)});$("file-session").addEventListener("change",chosen);
async function init(){
 theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");for(const e of document.querySelectorAll(controlsSelector))e.disabled=true;unavailable("Verifying exact source and original solver…");
 const base="/equipment/10-11/",[a,s,i,w,c]=await Promise.all([verified(base+"maxone.glb",SOURCE.model),verified(base+"array.mjs",SOURCE.solver),verified("/simulations/crystal-palace/working-models/10-11.glb.gz",SOURCE.installed),verified(base+"example-waveform.json",SOURCE.waveform),verified(base+"xr.json",SOURCE.contract)]);
 const installed=await new Response(new Blob([i]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();if(await digest(installed)!==SOURCE.installedDecoded)throw Error("Installed decoded source digest mismatch");
 const u=URL.createObjectURL(new Blob([s],{type:"text/javascript"}));try{solver=await import(u)}finally{URL.revokeObjectURL(u)}
 const contract=JSON.parse(new TextDecoder().decode(c)),wave=JSON.parse(new TextDecoder().decode(w));if(contract.asset!==base+"maxone.glb"||contract.station!==base+"array.mjs"||wave.schema!=="bts.analog-waveform.v1"||wave.sampleId!==REFERENCE.id||wave.channels.map(x=>x.id).join(",")!=="E-074-146,E-074-147")throw Error("Original source contract mismatch");
 waveformBytes=w;machine=makeStation(solver);setupScene(a,installed);session=storeSession(machine,{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});
 canvas.addEventListener("webglcontextlost",e=>{if(!contextGate.accepted(e)||!renderer.getContext().isContextLost())return;e.preventDefault();if(raf){cancelAnimationFrame(raf);raf=0}motion=null;lastFrame=null;pointerDown=null;operationEpoch++;let held=false;try{if(session.writable&&known()&&active(state())){session.act("hold");held=true}}catch{}contextReady=false;session.lose();rig.apply(null);status("Rendering context lost. "+(held?"Durable virtual hold saved.":"No new hold asserted; exact prior stored record retained if readable."))});
 canvas.addEventListener("webglcontextrestored",e=>{if(!contextGate.accepted(e)||renderer.getContext().isContextLost())return;try{contextReady=true;if(!session.restore()){rig.apply(null);status(session.error||"Context restoration refused; saved state unknown.");return}rig.apply(state(),null,null);resize();setView(view);status(session.error||"Context restored. Explicit recovery required for interrupted replay.");refresh()}catch(x){contextReady=false;session.lose();status("Context restoration refused: "+x.message)}});
 addEventListener("storage",e=>{if(!e.isTrusted||(e.key!==KEY&&e.key!==null))return;try{if(e.storageArea!==localStorage)return}catch(x){session.accessDenied(x.message);status(session.error);return}motion=null;operationEpoch++;session.external();releaseLease();status(session.error)});
 addEventListener("pagehide",e=>{if(!e.isTrusted)return;departed=true;consentPending?.done(false);motion=null;operationEpoch++;session.lose();releaseLease();if(xrSession)xrSession.end().catch(()=>{})});
 if(navigator.xr)navigator.xr.isSessionSupported("immersive-vr").then(x=>{xrSupported=!!x;updateDisabled()},()=>{xrSupported=false;updateDisabled()});
 releaseLease=await acquireLease(session,status);if(departed||session.storageBlocked)releaseLease();if(observedKnown()&&liveContext()){setMode("refined");setView("whole")}refresh();report(session.writable?"Verified exact original sources; inert passive teaching station.":session.error||"Inspection only.");
 Object.defineProperty(window,"maxoneInspection",{value:Object.freeze({snapshot:()=>observedKnown()?copy(session.envelope):null,checkpoint:()=>observedKnown()?{phase:state().phase,mounted:state().mounted,sequence:state().sequence,receipt:!!state().receipt}:null,diagnostic:()=>observedKnown()&&liveContext()?diagnostic:null,knownArtifact:()=>observedKnown()&&liveContext()?knownArtifact:null,knownChecked:()=>observedKnown()&&liveContext()&&knownChecked,scene:sceneAudit,metrics:()=>observedKnown()&&liveContext()?rig.metrics():null,project:(n,i)=>observedKnown()&&liveContext()?projectPoint(rig.target(n,i)):null,firstHit:rayAt,writable:canOperate,leaseHeld:()=>session.leaseHeld,unknownSaved:()=>session.unknown,corrupt:()=>session.readableCorrupt,canRepair:()=>session.canRepair,busy:()=>!!motion,lastFrame:()=>observedKnown()&&liveContext()&&lastFrame?copy(lastFrame):null,lastInput:()=>observedKnown()&&liveContext()&&lastInput?copy(lastInput):null}),writable:false,configurable:false});
}
init().catch(e=>{console.error(e);unavailable("Source verification refused: "+e.message);report("No writer or substitute source initialized.")});
