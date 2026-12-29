import * as T from "three";
import {OrbitControls} from "/vendor/three/OrbitControls.js";
import {SOURCE,PORTS,makeStation,terminal,active,wired} from "./state.mjs";
import {KEY,verified,digest,storeSession,acquireLease,forensicBytes,installContextGate} from "./session.mjs";
import {buildRig,VIEWS} from "./rig.mjs";
import {exactKnown,diagnosticCsv} from "./diagnostic.mjs";
const $=id=>document.getElementById(id),canvas=$("instrument");
const selectors="[data-act],[data-mode],[data-view],[data-param],#apply-settings,#import-fixture,#import-btn,#repair-btn,#export,#export-result,#export-csv,#export-receipt,#export-known,#vr";
const copy=x=>JSON.parse(JSON.stringify(x));
let machine,solver,session,rig,renderer,contextGate,scene,camera,controls,grid,ground,releaseLease=()=>{},contextReady=false,departed=false,view="whole",mode="refined",motion=null,operationEpoch=0,raf=0,xrSession=null,xrSupported=false,consentPending=null,pendingPick=null,lastFrame=null,diagnostic=null,diagnosticKey="",knownArtifact=null,knownChecked=true,knownGeneration=0,knownFiles={};
const known=()=>!!session&&!session.unknown;
const liveContext=()=>!!renderer&&contextReady&&!renderer.getContext().isContextLost()&&!departed;
// Every live observation/redraw and operation verifies exact current raw before
// using cached custody. A drift or denied read is sticky, never fresh adoption.
function currentRecord(){
 if(!session||session.storageBlocked)return false;
 if(session.verifyCurrent())return true;
 refresh(false,false);return false;
}
const observedKnown=()=>currentRecord()&&known();
const canOperate=()=>!!session?.writable&&liveContext()&&mode==="refined"&&!consentPending&&currentRecord();
const state=()=>known()?session.envelope.state:null;
function report(text){$("event").textContent=text}
function status(text){if(text)$("authority").textContent=text;refresh(false)}
function requestDraw(){if(!liveContext()||xrSession||raf||!known())return;raf=requestAnimationFrame(frame)}
function cancelMotion(){motion=null;operationEpoch++;lastFrame=null;if(known()&&liveContext())rig.apply(state(),null,diagnostic);requestDraw()}
function theme(next){document.documentElement.dataset.theme=next;$("theme").textContent=next==="light"?"Dark appearance":"Light appearance";if(scene){const light=next==="light";scene.background.set(light?0xe7e0d4:0x262725);ground.material.color.set(light?0xe7e0d4:0x262725);for(const m of Array.isArray(grid.material)?grid.material:[grid.material])m.color.set(light?0xb9ad99:0x756959)}requestDraw()}
function setUnavailable(msg){if(msg)$("authority").textContent=msg;canvas.style.visibility="hidden";$("scene-unavailable").hidden=false;$("unknown-output").hidden=true;$("result-summary").textContent="No available local diagnostic.";clearOutput();for(const id of ["power-state","module-state","probe-state","coupon-state","lead-state","checkpoint","sequence","known"])$(id).textContent="Unavailable";$("journal").replaceChildren(Object.assign(document.createElement("li"),{textContent:"Unavailable"}));for(const el of document.querySelectorAll("[data-param]"))el.value="";$("progress").value=0;$("progress-label").textContent="Unavailable"}
function clearOutput(){$("curve").replaceChildren();$("result-table").replaceChildren()}
function plot(d){
 clearOutput();if(!d)return;const r=d.originalOutput,pts=r.points,field=r.mode==="IV"?"currentA":"capacitanceF",mul=r.mode==="IV"?1000:1e9,unit=r.mode==="IV"?"mA":"nF",xs=pts.map(p=>p.commandV),ys=pts.map(p=>p[field]*mul),lo=Math.min(...ys,0),hi=Math.max(...ys,0),xmin=Math.min(...xs),xmax=Math.max(...xs),dy=hi-lo||1,dx=xmax-xmin||1,X=x=>74+(x-xmin)/dx*604,Y=y=>278-(y-lo)/dy*226;const svg=$("curve"),ns="http://www.w3.org/2000/svg",add=(tag,attrs,txt)=>{const o=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))o.setAttribute(k,v);if(txt!==undefined)o.textContent=txt;svg.append(o);return o};
 for(let i=0;i<5;i++){const a=lo+dy*i/4,b=xmin+dx*i/4;add("line",{x1:74,y1:Y(a),x2:678,y2:Y(a),class:"axes",opacity:".42"});add("text",{x:64,y:Y(a)+4,"text-anchor":"end"},a.toPrecision(3));add("line",{x1:X(b),x2:X(b),y1:52,y2:278,class:"axes",opacity:".42"});add("text",{x:X(b),y:299,"text-anchor":"middle"},b.toFixed(2))}
 add("text",{x:375,y:322,"text-anchor":"middle"},"Commanded bias (V)");add("text",{x:19,y:165,transform:"rotate(-90 19 165)","text-anchor":"middle"},r.mode==="IV"?"Ideal signed current (mA)":"Ideal capacitance (nF)");
 add("path",{d:pts.map((p,i)=>(i?"L":"M")+X(p.commandV).toFixed(3)+" "+Y(p[field]*mul).toFixed(3)).join(" ")});
 pts.forEach(p=>add("circle",{cx:X(p.commandV),cy:Y(p[field]*mul),r:p.flag==="COMPLIANCE"?5:3,fill:p.flag==="COMPLIANCE"?"#9b5039":"#b38d61"}));
 const table=document.createElement("table");table.className="output-table";const thead=document.createElement("thead"),tr=document.createElement("tr");for(const k of ["Command (V)","Terminal (V)",r.mode==="IV"?"Current (mA)":"C (nF)","Flag"]){const th=document.createElement("th");th.textContent=k;tr.append(th)}thead.append(tr);table.append(thead);const tb=document.createElement("tbody");for(const p of pts){const row=document.createElement("tr");for(const v of [p.commandV.toFixed(4),p.terminalV.toFixed(4),(p[field]*mul).toPrecision(5),p.flag]){const td=document.createElement("td");td.textContent=v;if(p.flag==="COMPLIANCE"&&v===p.flag)td.className="limit";row.append(td)}tb.append(row)}table.append(tb);$("result-table").append(table);
}
function updateDiagnostic(s){
 const key=s?.receipt?JSON.stringify(s.receipt):"";
 if(key===diagnosticKey)return;
 diagnosticKey=key;knownArtifact=null;knownChecked=false;const generation=++knownGeneration;
 diagnostic=s?.receipt?machine.diagnostic(s):null;plot(diagnostic);
 $("result-summary").textContent=diagnostic?diagnostic.originalOutput.summary+" · simulated request "+diagnostic.request.sequence+" · no physical measurement":"No local numerical request completed.";
 if(!diagnostic){knownChecked=true;return}
 exactKnown(diagnostic,digest).then(k=>{if(generation!==knownGeneration||!known()||diagnosticKey!==key)return;knownArtifact=k;knownChecked=true;$("known").textContent=k?k.id+" · exact bytes":"No exact published byte match";updateDisabled();requestDraw()},()=>{if(generation===knownGeneration){knownArtifact=null;knownChecked=true;$("known").textContent="Known output check refused";updateDisabled()}})
}
function currentLift(s){if(!motion||motion.kind!=="handling")return null;const f=motion.fraction??0;return motion.from+(motion.to-motion.from)*f}
function setReadout(s){
 $("power-state").textContent=s.power?"Virtual enabled":"Standby";$("module-state").textContent=s.mode==="IV"?"B1517A HRSMU":"B1520A MFCMU";$("probe-state").textContent=motion?.kind==="handling"?"In authored movement":s.probeDown?"Seated (model)":"Raised";$("coupon-state").textContent=s.fixture.sampleId+" r"+s.fixture.revision;$("lead-state").textContent=s.connected.length+"/"+PORTS[s.mode].length+" selected leads";$("checkpoint").textContent=s.phase;$("sequence").textContent=s.sequence;$("known").textContent=!diagnostic?"No diagnostic":knownChecked?(knownArtifact?.id??"No exact match"):"Checking exact source bytes";
 $("progress").value=motion?.fraction??(s.phase==="complete"?1:0);$("progress-label").textContent=motion?(motion.kind==="handling"?"Paired probe motion":"Virtual numerical sweep")+" · "+Math.round((motion.fraction??0)*100)+"%":s.phase;
 const settingValues={...s.settings,value:s.fixture.value};for(const el of document.querySelectorAll("[data-param]"))if(document.activeElement!==el)el.value=String(settingValues[el.dataset.param]);
 $("journal").replaceChildren(...session.envelope.journal.slice(-48).map(e=>{const li=document.createElement("li");li.textContent=e.seq+" · "+e.type+(typeof e.payload==="string"?" · "+e.payload:"");return li}));
}
function eligible(type,p,s){
 if(!s||!canOperate())return false;
 if(motion){return motion.kind==="run"&&(type==="stop"||type==="hold")}
 const idle=s.phase==="idle";
 if(type==="power")return idle&&!s.probeDown;
 if(type==="port")return idle&&!s.power&&!s.probeDown&&PORTS[s.mode].includes(p);
 if(type==="mode")return terminal(s)&&p!==s.mode;
 if(type==="swap")return terminal(s)&&p===(s.mode==="IV"?"resistor":"capacitor");
 if(type==="seat")return idle&&(s.probeDown||s.power&&wired(s));
 if(type==="run")return idle&&s.power&&wired(s)&&s.probeDown&&s.fixture.kind===(s.mode==="IV"?"resistor":"capacitor");
 if(type==="stop"||type==="hold")return active(s);
 if(type==="recover")return s.phase==="held";
 if(type==="ack")return ["complete","stopped"].includes(s.phase);
 if(type==="clear")return terminal(s)&&!!s.receipt;
 return false;
}
function updateDisabled(){
 const s=state(),operate=canOperate(),visible=known()&&liveContext();
 for(const b of document.querySelectorAll("[data-act]")){b.disabled=!eligible(b.dataset.act,b.dataset.value??null,s);if(b.dataset.act==="port")b.setAttribute("aria-pressed",String(!!s?.connected.includes(b.dataset.value)));if(b.dataset.act==="mode")b.setAttribute("aria-pressed",String(s?.mode===b.dataset.value))}
 for(const b of document.querySelectorAll("[data-view],[data-mode]")){b.disabled=!visible||!!motion||!!consentPending;if(b.dataset.mode)b.setAttribute("aria-pressed",String(b.dataset.mode===mode))}
 for(const el of document.querySelectorAll("[data-param],#apply-settings"))el.disabled=!(operate&&s?.phase==="idle"&&!s.probeDown&&!motion);
 $("import-fixture").disabled=!(operate&&terminal(s)&&!motion);
 $("import-btn").disabled=!(operate&&session?.canImport&&!motion);
 $("repair-btn").hidden=!session?.readableCorrupt;$("repair-btn").disabled=!(session?.canRepair&&liveContext()&&!consentPending);
 $("export").disabled=!session?.canExport||!!consentPending;
 for(const id of ["export-result","export-csv","export-receipt"])$(id).disabled=!(known()&&session?.canExport&&diagnostic&&!consentPending);
 $("export-known").disabled=!(known()&&session?.canExport&&knownArtifact&&!consentPending);
 $("vr").disabled=!visible||!xrSupported||!!motion;
}
function refresh(apply=true,verify=true){
 if(!session||!rig)return;
 if(verify&&!session.storageBlocked)session.verifyCurrent();
 if(session.storageBlocked){releaseLease();operationEpoch++;motion=null}
 const s=state();if(!s){diagnosticKey="";diagnostic=null;knownArtifact=null;knownGeneration++;rig.apply(null);setUnavailable(session.error||"Saved state unavailable");$("unknown-output").hidden=false;updateDisabled();requestDraw();return}
 updateDiagnostic(s);
 if(!liveContext()){rig.apply(null);diagnosticKey="";setUnavailable($("authority").textContent||"Rendering context lost; saved checkpoint retained if readable.");$("unknown-output").hidden=false;updateDisabled();return}
 canvas.style.visibility="visible";$("scene-unavailable").hidden=true;$("unknown-output").hidden=true;
 if(apply)rig.apply(s,currentLift(s),diagnostic);setReadout(s);updateDisabled();requestDraw();
}
function act(type,p=null,origin="operator"){
 if(!canOperate()){report("Read-only: current writer, trusted rendering context and refined mode required.");return false}
 const s=state();if(type==="settings"&&!(s.phase==="idle"&&!s.probeDown&&!motion)){report("Refused: raise probes and finish the current action before settings.");return false}
 if(type!=="settings"&&!eligible(type,p,s)){report("Refused: current virtual checkpoint does not permit "+type+".");return false}
 try{
  const before=s,e=session.act(type,p);operationEpoch++;
  if(type==="seat"||type==="recover"){lastFrame=null;motion={kind:"handling",phase:type,epoch:operationEpoch,envelope:e,from:before.probeDown?0:1,to:e.state.probeDown?0:1,stamp:null,fraction:0};}
  else if(type==="run"){lastFrame=null;motion={kind:"run",phase:"run",epoch:operationEpoch,envelope:e,stamp:null,fraction:0};}
  else if(type==="hold"||type==="stop"){motion=null;lastFrame=null}
  refresh();report("Recorded "+type+" · "+origin+(type==="hold"?". Exact pending request discarded; explicit recovery required.":"."));return true;
 }catch(e){report("Refused: "+e.message);if(!session.writable)cancelMotion();refresh();if(session.error)$("authority").textContent=session.error;return false}
}
function advance(ts){
 if(!motion)return;
 const m=motion;if(!canOperate()||m.epoch!==operationEpoch||m.envelope!==session.envelope){cancelMotion();return}
 try{
  if(m.stamp===null)m.stamp=ts;
  const f=Math.min(1,(ts-m.stamp)/(m.kind==="handling"?1400:1700));m.fraction=f;rig.apply(state(),currentLift(state()),diagnostic);const q=rig.metrics();lastFrame={timestamp:ts,kind:m.kind,phase:m.phase,fraction:f,probeUUID:q.probeUUID,boardUUID:q.boardUUID,probeLocal:q.probeLocal,probeLiftM:q.probeLiftM};$("progress").value=f;$("progress-label").textContent=m.phase+" · "+Math.round(f*100)+"%";
  if(f<1)return;
  if(m.kind==="run"){session.act("complete");report("Completed ideal passive numerical request. No physical measurement or authority.")}
  else report("Paired source probe reached its authored durable endpoint.");
  motion=null;operationEpoch++;refresh();
 }catch(e){cancelMotion();refresh();report("Virtual checkpoint refused: "+e.message)}
}
function frame(ts){raf=0;if(!liveContext()||!observedKnown())return;advance(ts);controls.update();renderer.render(scene,camera);if(motion)requestDraw()}
function resize(){if(!liveContext()||xrSession)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const p=renderer.getPixelRatio();if(canvas.width!==Math.floor(w*p)||canvas.height!==Math.floor(h*p))renderer.setSize(w,h,false);const width=camera.userData.width??VIEWS.whole.w,a=w/h;camera.left=-width/2;camera.right=width/2;camera.top=width/(2*a);camera.bottom=-width/(2*a);camera.updateProjectionMatrix();requestDraw()}
function setView(n){if(!observedKnown()||!liveContext()||motion||xrSession||!VIEWS[n])return;const q=VIEWS[n];view=n;camera.position.fromArray(q.p);controls.target.fromArray(q.t);camera.userData.width=q.w;camera.zoom=1;resize();controls.update();requestDraw()}
function setMode(m){if(!observedKnown()||!liveContext()||motion||consentPending||!["source","prior","refined"].includes(m))return;mode=m;rig.setMode(m);$("model-caption").textContent=m==="source"?"Original unchanged source geometry; cable alternatives coexist as authored. Nonoperating comparator.":m==="prior"?"Exact installed static geometry, aligned by common source chassis/pad translation. Nonoperating comparator.":"Refined: same source paired probes, board, fixed pads and individual wires. Authored labels, virtual teaching UI and external detail.";refresh()}
function setupScene(original,installed){
 rig=buildRig(T,original,installed);scene=new T.Scene();scene.background=new T.Color(0xe7e0d4);scene.add(rig.root);
 contextGate=installContextGate(canvas,()=>renderer?.getContext());
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"low-power",preserveDrawingBuffer:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 renderer.xr.enabled=true;
 camera=new T.OrthographicCamera(-.6,.6,.5,-.5,.01,30);controls=new OrbitControls(camera,canvas);controls.enableDamping=false;controls.enablePan=true;controls.minZoom=.5;controls.maxZoom=4;controls.addEventListener("change",requestDraw);
 scene.add(new T.HemisphereLight(0xfff1dd,0x706d5c,2.25));const key=new T.DirectionalLight(0xfff4e6,2.4);key.position.set(.8,1.45,1.2);scene.add(key);const rim=new T.DirectionalLight(0xdbe5ef,1.5);rim.position.set(-1,.8,-.8);scene.add(rim);
 ground=new T.Mesh(new T.PlaneGeometry(5,5),new T.MeshBasicMaterial({color:0xe7e0d4}));ground.rotation.x=-Math.PI/2;ground.position.y=-.002;scene.add(ground);
 grid=new T.GridHelper(3,30,0x998d75,0xb9ad99);grid.position.y=-.001;grid.material.transparent=true;grid.material.opacity=.28;scene.add(grid);
 contextReady=true;new ResizeObserver(resize).observe(canvas);theme(document.documentElement.dataset.theme||"light");resize();
}
function rayAt(x,y){
 if(!observedKnown()||!liveContext()||mode!=="refined")return null;const r=canvas.getBoundingClientRect();if(x<r.left||x>r.right||y<r.top||y>r.bottom)return null;const ray=new T.Raycaster();camera.updateMatrixWorld();ray.setFromCamera(new T.Vector2((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height),camera);return rig.firstHit(ray)
}
let lastInput=null,down=null;
function doHit(h,origin){if(!h?.action){report(h?"Inspection: "+h.name:"No physical hit.");return false}const a=h.action;if(a.startsWith("port:"))return act("port",a.slice(5),origin);if(a.startsWith("mode-"))return act("mode",a.slice(5),origin);if(a==="dial"){const s=state();if(!s)return false;let stopV=s.settings.stopV>=.9?-1:Number((s.settings.stopV+.1).toFixed(3));if(stopV===s.settings.startV)stopV=stopV>=.9?-1:Number((stopV+.1).toFixed(3));return act("settings",{...s.settings,stopV,value:s.fixture.value},origin+" · virtual stop bias")}
 return act(a,null,origin)
}
canvas.addEventListener("pointerdown",e=>{if(!e.isTrusted||!e.isPrimary||e.button!==0)return;down={id:e.pointerId,x:e.clientX,y:e.clientY}});
canvas.addEventListener("pointerup",e=>{if(!e.isTrusted||!e.isPrimary||!down||down.id!==e.pointerId)return;let a=down;down=null;if(Math.hypot(a.x-e.clientX,a.y-e.clientY)>5)return;const hit=rayAt(e.clientX,e.clientY);lastInput={trusted:e.isTrusted,origin:e.pointerType,hit};doHit(hit,"physical source ray")});
canvas.addEventListener("pointercancel",()=>{down=null});
function projectPoint(p){if(!p||!observedKnown()||!liveContext())return null;camera.updateMatrixWorld();const r=canvas.getBoundingClientRect(),p2=p.clone().project(camera);return {ndc:p2.toArray(),x:r.left+(p2.x+1)*r.width/2,y:r.top+(1-p2.y)*r.height/2}}
function sceneAudit(){
 if(!observedKnown()||!liveContext())return null;
 camera.updateMatrixWorld();const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),w=canvas.width,h=canvas.height;
 const labels=rig.labels.map(o=>{const p=o.getWorldPosition(new T.Vector3()),n=p.clone().project(camera),a=o.localToWorld(new T.Vector3(0,-o.userData.labelHeight/2,0)).project(camera),b=o.localToWorld(new T.Vector3(0,o.userData.labelHeight/2,0)).project(camera),size=Math.hypot((a.x-b.x)*w/2,(a.y-b.y)*h/2);let visible=true;for(let q=o;q;q=q.parent)if(!q.visible)visible=false;return {name:o.name,legend:o.userData.legend,visible,inside:n.toArray().every(x=>x>=-1&&x<=1),ndc:n.toArray(),inkHeightPx:size*o.userData.inkFraction}});
 return {mode,view,background:scene.background.getHexString(),zoom:camera.zoom,left:camera.left,right:camera.right,top:camera.top,bottom:camera.bottom,position:camera.position.toArray(),target:controls.target.toArray(),projection:camera.projectionMatrix.toArray(),worldInverse:camera.matrixWorldInverse.toArray(),drawingBuffer:[w,h],labels,renderer:{version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gl.RENDERER),unmaskedRenderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null},xr:!!xrSession};
}
async function startXR(){
 if(!xrSupported||!liveContext()||motion)return;
 if(xrSession){await xrSession.end();return}
 try{const x=await navigator.xr.requestSession("immersive-vr",{requiredFeatures:["local-floor"]});if(!liveContext()){await x.end();return}xrSession=x;rig.root.position.set(-.10,.85,-1.1);grid.visible=false;ground.visible=false;rig.root.updateMatrixWorld(true);if(raf){cancelAnimationFrame(raf);raf=0}
  x.addEventListener("select",e=>{if(!e.isTrusted||!e.frame||!canOperate()||e.frame.session!==x)return;const ref=renderer.xr.getReferenceSpace(),pose=ref&&e.frame.getPose(e.inputSource.targetRaySpace,ref);if(!pose)return;const m=new T.Matrix4().fromArray(pose.transform.matrix),origin=new T.Vector3().setFromMatrixPosition(m),dir=new T.Vector3(0,0,-1).transformDirection(m),h=rig.firstHit(new T.Raycaster(origin,dir));lastInput={trusted:true,origin:"XR target ray",hit:h};doHit(h,"XR target ray")});
  x.addEventListener("end",()=>{xrSession=null;rig.root.position.set(0,0,0);grid.visible=true;ground.visible=true;renderer.setAnimationLoop(null);$("vr").textContent="Enter immersive VR";resize();requestDraw()},{once:true});await renderer.xr.setSession(x);renderer.setAnimationLoop(ts=>{if(liveContext()&&observedKnown()){advance(ts);renderer.render(scene,camera)}});$("vr").textContent="Exit immersive VR";
 }catch(e){if(xrSession)xrSession.end().catch(()=>{});xrSession=null;rig.root.position.set(0,0,0);grid.visible=true;ground.visible=true;renderer.setAnimationLoop(null);report("Immersive session unavailable: "+e.message);requestDraw()}
}
function download(bytes,name,type){const b=new Blob([bytes],{type}),url=URL.createObjectURL(b),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
function exportGuard(){if(!session?.canExport)throw Error("Saved record unavailable");return session.exportCurrent()}
function exportFile(kind){
 try{const raw=exportGuard();
  if(kind==="session"){if(session.readableCorrupt){download(forensicBytes(raw),"09-02-damaged-session.utf16le.bin","application/octet-stream")}else download(raw,"09-02-session.json","application/json");return}
  if(!known()||!diagnostic)throw Error("No current numerical request");if(kind==="receipt")download(JSON.stringify(diagnostic.request,null,2)+"\n","09-02-immutable-request.json","application/json");
  else if(kind==="diagnostic")download(JSON.stringify(diagnostic,null,2)+"\n","09-02-local-diagnostic.json","application/json");
  else if(kind==="csv")download(diagnosticCsv(diagnostic),"09-02-local-diagnostic.csv","text/csv");
  else if(kind==="known"){if(!knownArtifact)throw Error("No exact published numerical byte match");const m=diagnostic.request.mode;download(knownFiles[m],"09-02-published-ideal-"+m.toLowerCase()+".json","application/json")}
 }catch(e){report("Export refused: "+e.message);if(session?.storageBlocked){releaseLease();refresh()}}
}
function askConsent(title,message){
 if(consentPending)throw Error("A replacement confirmation is already open");
 const d=$("consent-dialog");$("consent-title").textContent=title;$("consent-text").textContent=message;
 return new Promise(resolve=>{const token={done(value){if(consentPending!==token)return;consentPending=null;if(d.open)d.close();updateDisabled();resolve(value)}};consentPending=token;d.showModal();updateDisabled()})
}
$("consent-accept").addEventListener("click",e=>{if(e.isTrusted)consentPending?.done(true)});
$("consent-cancel").addEventListener("click",e=>{if(e.isTrusted)consentPending?.done(false)});
$("consent-dialog").addEventListener("cancel",e=>{if(e.isTrusted){e.preventDefault();consentPending?.done(false)}});
function chooseFile(kind,repair=false){
 try{if(!liveContext()||motion||consentPending||(!repair&&mode!=="refined"))throw Error("Current station unavailable");const token=session.beginImport(repair);pendingPick={kind,repair,token};const el=$(kind==="fixture"?"file-fixture":"file-session");el.value="";el.click()}catch(e){report("Import refused: "+e.message);refresh()}
}
async function chosen(e,kind){
 if(!e.isTrusted)return;const p=pendingPick;pendingPick=null;const file=e.target.files?.[0];if(!p||p.kind!==kind||!file)return;
 try{if(file.size>(kind==="fixture"?12000:1200000))throw Error("File exceeds durable station bound");const text=await file.text(),context=()=>liveContext()&&mode==="refined"&&!motion,prepared=kind==="fixture"?session.prepareFixture(p.token,text,{contextReady:context}):session.prepareImport(p.token,text,{contextReady:context});
  const ok=await askConsent(p.repair?"Explicit damaged record repair":"Replace "+(kind==="fixture"?"coupon":"session"),p.repair?"The current exact damaged record will be replaced by the validated station session. Export the original forensic bytes first if needed.":"The exact validated "+(kind==="fixture"?"coupon and contact identity":"whole journal and custody")+" will replace the current record only if writer, context and previous raw are still unchanged.");
  if(!ok){report("Replacement canceled; current record unchanged.");return}
  if(kind==="fixture")session.commitFixture(prepared,{confirmed:true,contextReady:context});else session.commitImport(prepared,{confirmed:true,contextReady:context});
  report("Explicit validated replacement committed.");operationEpoch++;lastFrame=null;refresh();
 }catch(x){report("Import refused: "+x.message);refresh();if(session?.error)$("authority").textContent=session.error}
}
for(const b of document.querySelectorAll("[data-act]"))b.addEventListener("click",e=>{if(e.isTrusted)act(b.dataset.act,b.dataset.value??null,"accessible operator")});
for(const b of document.querySelectorAll("[data-view]"))b.addEventListener("click",e=>{if(e.isTrusted)setView(b.dataset.view)});
for(const b of document.querySelectorAll("[data-mode]"))b.addEventListener("click",e=>{if(e.isTrusted)setMode(b.dataset.mode)});
$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="light"?"dark":"light")});
$("vr").addEventListener("click",e=>{if(e.isTrusted)startXR()});
$("apply-settings").addEventListener("click",e=>{if(!e.isTrusted)return;const p=Object.fromEntries([...document.querySelectorAll("[data-param]")].map(el=>[el.dataset.param,el.valueAsNumber]));act("settings",p,"accessible operator")});
for(const [id,kind] of [["export","session"],["export-result","diagnostic"],["export-csv","csv"],["export-receipt","receipt"],["export-known","known"]])$(id).addEventListener("click",e=>{if(e.isTrusted)exportFile(kind)});
$("import-btn").addEventListener("click",e=>{if(e.isTrusted)chooseFile("session")});$("repair-btn").addEventListener("click",e=>{if(e.isTrusted)chooseFile("session",true)});$("import-fixture").addEventListener("click",e=>{if(e.isTrusted)chooseFile("fixture")});
$("file-session").addEventListener("change",e=>chosen(e,"session"));$("file-fixture").addEventListener("change",e=>chosen(e,"fixture"));
async function init(){
 theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");for(const e of document.querySelectorAll(selectors))e.disabled=true;setUnavailable("Verifying exact source geometry and numerical solver…");
 const base="/equipment/09-02/",[a,s,i,r,c,iv,cv,contract]=await Promise.all([verified(base+"b1500a.glb",SOURCE.model),verified(base+"solver.mjs",SOURCE.solver),verified("/simulations/crystal-palace/working-models/09-02.glb.gz",SOURCE.installed),verified(base+"resistor-coupon.json",SOURCE.resistor),verified(base+"capacitor-coupon.json",SOURCE.capacitor),verified(base+"example-iv.json",SOURCE.exampleIV),verified(base+"example-cv.json",SOURCE.exampleCV),verified(base+"contract.json",SOURCE.contract)]);
 const installed=await new Response(new Blob([i]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();if(await digest(installed)!==SOURCE.installedDecoded)throw Error("Installed decoded source digest mismatch");
 const u=URL.createObjectURL(new Blob([s],{type:"text/javascript"}));try{solver=await import(u)}finally{URL.revokeObjectURL(u)}
 knownFiles={IV:iv,CV:cv};const parse=b=>JSON.parse(new TextDecoder().decode(b));const declared=parse(contract);if(declared.input?.schema!=="bts.two-terminal-fixture.v1"||declared.output?.schema!=="bts.parametric-sweep.v1")throw Error("Original fixture contract mismatch");machine=makeStation(solver,parse(r),parse(c));
 setupScene(a,installed);const storage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)};session=storeSession(machine,storage);
 canvas.addEventListener("webglcontextlost",e=>{if(!contextGate.accepted(e)||!renderer.getContext().isContextLost())return;e.preventDefault();if(raf){cancelAnimationFrame(raf);raf=0}motion=null;lastFrame=null;down=null;operationEpoch++;let held=false;try{if(session.writable&&known()&&active(state())){session.act("hold");held=true}}catch{}contextReady=false;session.lose();rig.apply(null);status("Rendering context lost. "+(held?"Durable virtual hold saved.":"No new hold asserted; exact prior stored checkpoint retained if readable."))});
 canvas.addEventListener("webglcontextrestored",e=>{if(!contextGate.accepted(e)||renderer.getContext().isContextLost())return;try{contextReady=true;if(!session.restore()){rig.apply(null);status(session.error||"Context restoration refused; saved state unknown.");return}rig.apply(state(),null,diagnostic);resize();setView(view);status(session.error||"Context restored. Explicit recovery required for an interrupted numerical request.")}catch(x){contextReady=false;session.lose();status("Context restoration refused: "+x.message)}});
 addEventListener("storage",e=>{if(!e.isTrusted||(e.key!==KEY&&e.key!==null))return;try{if(e.storageArea!==localStorage)return}catch(x){session.accessDenied(x.message);status(session.error);return}motion=null;operationEpoch++;session.external();releaseLease();status(session.error)});
 addEventListener("pagehide",e=>{if(!e.isTrusted)return;departed=true;consentPending?.done(false);motion=null;operationEpoch++;session.lose();releaseLease();if(xrSession)xrSession.end().catch(()=>{})});
 if(navigator.xr)navigator.xr.isSessionSupported("immersive-vr").then(x=>{xrSupported=!!x;updateDisabled()},()=>{xrSupported=false;updateDisabled()});
 releaseLease=await acquireLease(session,status);if(departed||session.storageBlocked)releaseLease();if(observedKnown()&&liveContext()){setMode("refined");setView("whole")}refresh();report(session.writable?"Verified original source and installed comparator; safe passive teaching station.":session.error||"Inspection only.");
 Object.defineProperty(window,"b1500Inspection",{value:Object.freeze({snapshot:()=>observedKnown()?copy(session.envelope):null,checkpoint:()=>observedKnown()?{phase:state().phase,sequence:state().sequence,probeDown:state().probeDown,receipt:!!state().receipt}:null,diagnostic:()=>observedKnown()?diagnostic:null,knownArtifact:()=>observedKnown()?knownArtifact:null,knownChecked:()=>observedKnown()&&knownChecked,scene:sceneAudit,metrics:()=>observedKnown()&&liveContext()?rig.metrics():null,project:(n,l)=>observedKnown()&&liveContext()?projectPoint(rig.target(n,l)):null,screenPoint:n=>observedKnown()&&liveContext()?projectPoint(rig.screenPoint(n)):null,firstHit:rayAt,writable:canOperate,leaseHeld:()=>session.leaseHeld,unknownSaved:()=>session.unknown,corrupt:()=>session.readableCorrupt,canRepair:()=>session.canRepair,busy:()=>!!motion,lastFrame:()=>observedKnown()&&liveContext()&&lastFrame?copy(lastFrame):null,lastInput:()=>observedKnown()&&liveContext()&&lastInput?copy(lastInput):null}),writable:false,configurable:false});
}
init().catch(e=>{console.error(e);setUnavailable("Source verification refused: "+e.message);$("unknown-output").hidden=false;report("No writer or substitute source initialized.")});
