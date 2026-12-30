import * as T from "/vendor/three/three.module.js";
import {OrbitControls} from "/vendor/three/OrbitControls.js";
import {DEVICE,SOURCE,KEY_BODY,JOURNAL_MAX,makeStation,CASES,SHAPE} from "./state.mjs";
import {KEY,digest,verified,forensicBytes,canonicalUTF8,storeSession,acquireLease,installContextGate} from "./session.mjs";
import {buildRig,VIEWS} from "./rig.mjs";
const $=id=>document.getElementById(id),canvas=$("instrument"),byAct=[...document.querySelectorAll("[data-act]")],readonlyIds=["pair-readout","mirror-readout","distance","delta","midpoint","case-readout","drop-readout","total-flow","revision","journal-count"],pretty=x=>JSON.stringify(x,null,2)+"\n";
let localArea=null,sessionArea=null,storage=null,bootInvalidated=false,session=null,machine=null,panel=null,example=null,exampleText="",rig=null,renderer=null,scene=null,camera=null,controls=null,contextGate=null,contextReady=false,departed=false,mode="refined",view="whole",operatorEpoch=0,lastInput=null,raf=0,pointerDown=null,diagnostic=null,releaseLease=()=>{},pendingPick=null,consentPending=null,xrSession=null,ground=null,grid=null,sourceReady=false,withdrawing=false;
const base="/equipment/06-10/",known=()=>!!session&&!session.unknown&&!session.storageBlocked,liveContext=()=>sourceReady&&contextReady&&!departed&&!!renderer&&!renderer.getContext().isContextLost(),state=()=>known()?session.envelope.state:null;
function report(s){$("event").textContent=s}
function releaseOwned(){const old=releaseLease;releaseLease=()=>{};old()}
function closeConsent(){if(consentPending)consentPending.done(false);pendingPick=null}
function clearOutput(){for(const id of readonlyIds)$(id).textContent="Unavailable";$("case").textContent="Case unavailable";for(const id of ["panel-plot","network-plot"]){const o=$(id);o.replaceChildren();for(const k of Object.keys(o.dataset))delete o.dataset[k]}$("branch-rows").replaceChildren();$("journal").replaceChildren();$("result-scope").textContent="No saved state available."}
function withdraw(message,release=false,keepRepair=false){if(withdrawing)return;withdrawing=true;try{if(message)$("authority").textContent=message;lastInput=null;pointerDown=null;diagnostic=null;if(!keepRepair||release){operatorEpoch++;closeConsent()}rig?.apply(null);canvas.style.visibility="hidden";$("scene-unavailable").hidden=false;clearOutput();if(release)releaseOwned();updateDisabled()}finally{withdrawing=false}}
function observeRaw(){
 if(!session||departed)return false;
 if(session.storageBlocked){withdraw(session.error,true);return false}
 if(!session.verifyCurrent()){withdraw(session.error||"Saved record unavailable",true);return false}
 return true;
}
function observedKnown(){if(!observeRaw())return false;if(!known()){withdraw(session.error||"Saved record unavailable",false,!!session.readableCorrupt&&liveContext());return false}return true}
function requestDraw(){if(!liveContext()||xrSession||raf||!known())return;raf=requestAnimationFrame(frame)}
function theme(next){
 if(!["light","dark"].includes(next))return;document.documentElement.dataset.theme=next;$("theme").textContent=next==="light"?"Dark appearance":"Light appearance";
 if(scene){const light=next==="light";scene.background.set(light?0xe8dfce:0x302f2d);ground.material.color.set(light?0xe8dfce:0x302f2d);for(const m of Array.isArray(grid.material)?grid.material:[grid.material])m.color.set(light?0xb9ad99:0x756959)}
 if(known()&&observedKnown()&&liveContext())drawCharts(state());requestDraw();window.dispatchEvent(new Event("bts:themechange"));
}
const signed=v=>v>0?"+"+v:String(v),svgNS="http://www.w3.org/2000/svg";
function chart(id){const svg=$(id),w=svg.getBoundingClientRect().width,compact=w<=540,W=compact?360:720,H=id==="panel-plot"?282:250;svg.replaceChildren();svg.setAttribute("viewBox","0 0 "+W+" "+H);svg.dataset.presentation=compact?"compact":w<=720?"intermediate":"wide";const font=compact?15:w<=720?17:13;const add=(tag,a,txt)=>{const n=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(a))n.setAttribute(k,v);if(tag==="text")n.style.fontSize=font+"px";if(txt!==undefined)n.textContent=txt;svg.append(n);return n};return {svg,W,H,add}}
function drawCharts(s){if(!s)return;const d=machine.diagnostic(s),a=d.sourcePanel.result,n=d.selected;
 {const {svg,W,add}=chart("panel-plot"),scale=1.5,cx=W/2,cy=135;add("text",{x:cx,y:24,"text-anchor":"middle"},"Detached footprint · "+a.pose);
  add("rect",{x:cx-a.frame[0]*scale/2,y:cy-a.frame[1]*scale/2,width:a.frame[0]*scale,height:a.frame[1]*scale,class:"footprintFrame"});
  add("rect",{x:cx-a.tile[0]*scale/2,y:cy-a.tile[1]*scale/2,width:a.tile[0]*scale,height:a.tile[1]*scale,class:"footprintToken",transform:"rotate("+a.degrees+" "+cx+" "+cy+")"});
  add("rect",{x:cx-a.bounds[0]*scale/2,y:cy-a.bounds[1]*scale/2,width:a.bounds[0]*scale,height:a.bounds[1]*scale,class:"footprintBounds"});
  add("text",{x:cx,y:238,"text-anchor":"middle"},"Bounds "+a.bounds.join(" × ")+" units · "+(a.fits?"fits":"overhang"));
  add("text",{x:cx,y:263,"text-anchor":"middle",class:"caption"},"Total margin X "+signed(a.totalMargin[0])+" / Y "+signed(a.totalMargin[1])+" units");
  Object.assign(svg.dataset,{pose:a.pose,bounds:a.bounds.join(","),margin:a.totalMargin.join(","),fits:String(a.fits)})}
 {const {svg,W,add}=chart("network-plot"),l=44,r=W-44;add("text",{x:W/2,y:23,"text-anchor":"middle"},n.title+" · geometry*");for(const [i,q] of n.ports.entries()){const y=88+i*70,f=q.overlapArea/(SHAPE.portSide**2);add("text",{x:W/2,y:y-18,"text-anchor":"middle"},q.id+" · overlap "+q.overlapArea+" u²");add("rect",{x:l,y:y-5,width:r-l,height:11,class:"guide"});if(f>0)add("rect",{x:l,y:y-5,width:(r-l)*f,height:11,class:"branch"+q.id,"data-port":q.id,"data-area":String(q.overlapArea)});else add("circle",{cx:l,cy:y,r:4,class:"branch"+q.id,"data-port":q.id,"data-area":"0"})}
  add("text",{x:W/2,y:206,"text-anchor":"middle"},n.graph.edges.length+" positive-area "+(n.graph.edges.length===1?"edge":"edges"));add("text",{x:W/2,y:233,"text-anchor":"middle",class:"caption"},s.receipt?"Evaluated illustration · no process":"Selected geometry · no receipt");Object.assign(svg.dataset,{case:s.caseId,evaluated:String(!!s.receipt),edges:String(n.graph.edges.length)})}
 const body=$("branch-rows");body.replaceChildren();for(const q of n.ports){const tr=document.createElement("tr");for(const v of [q.id,String(q.overlapWidth),String(q.overlapArea),q.connected?"Positive overlap":"No edge"]){const td=document.createElement("td");td.textContent=v;tr.append(td)}body.append(tr)}
}
function updateDisabled(){const s=state(),w=known()&&!!session?.writable&&liveContext()&&mode==="refined"&&!consentPending;for(const b of byAct)b.disabled=!w;$("case").textContent=s?CASES[s.caseId].title+" · cycle":"Case unavailable";$("export-session").disabled=!(known()&&session?.canExport);$("export-panel").disabled=!(known()&&session?.canExport);$("export-archive").disabled=!(known()&&session?.canExport&&machine&&pretty(machine.diagnostic(s).sourcePanel.result)===exampleText);$("export-network").disabled=!(known()&&session?.canExport&&s?.receipt);$("export-forensic").disabled=!(session?.readableCorrupt&&session?.canExport);$("import-session").disabled=!(w&&session?.canImport);$("repair-session").disabled=!(session?.canRepair&&liveContext()&&!consentPending&&mode==="refined");for(const b of document.querySelectorAll("[data-mode],[data-view]")){b.disabled=!known()||!liveContext()||!!consentPending||!!xrSession;if(b.dataset.mode)b.setAttribute("aria-pressed",String(b.dataset.mode===mode));if(b.dataset.view)b.setAttribute("aria-pressed",String(b.dataset.view===view))}$("xr").disabled=!known()||!liveContext()||!!consentPending||!navigator.xr}
function refresh(apply=true,verify=true){if(verify&&!observeRaw())return;const s=state();if(!s||!liveContext()){withdraw(session?.error||"Saved record or rendering unavailable",!!session?.storageBlocked,!!session?.readableCorrupt&&liveContext());return}canvas.style.visibility="visible";$("scene-unavailable").hidden=true;diagnostic=machine.diagnostic(s);const a=diagnostic.sourcePanel.result,n=diagnostic.selected;$("pair-readout").textContent=a.pose;$("mirror-readout").textContent=a.degrees.toFixed(a.pose==="diagonal"?2:0)+"°";$("distance").textContent=a.bounds.join(" × ")+" u";$("delta").textContent=a.totalMargin.map(signed).join(" / ")+" u";$("midpoint").textContent=a.fits?"Fits frame":"Overhang";$("case-readout").textContent=n.title;$("drop-readout").textContent=String(n.offsetX)+" u*";$("total-flow").textContent=String(n.graph.edges.length)+" geometry edges*";$("revision").textContent=String(s.revision);$("result-scope").textContent=s.receipt?"Evaluated complementary geometry only; no real material, process or fluid.":"Selected mathematical geometry only; no evaluated receipt.";$("journal-count").textContent=session.envelope.journal.length+" / "+JOURNAL_MAX+" events";const j=$("journal");j.replaceChildren();for(const row of session.envelope.journal){const li=document.createElement("li");li.textContent=row.seq+" · "+row.type+(row.payload!==null?" · "+row.payload:"");j.append(li)}drawCharts(s);if(apply)rig.apply(s);updateDisabled();requestDraw()}
function act(type,p=null,origin="operator"){if(!observedKnown()||!liveContext()||!session.writable||mode!=="refined"||consentPending){report("Refused: current virtual station authority unavailable");return false}if(type==="next-case"&&p===null){const a=Object.keys(CASES);p=a[(a.indexOf(state().caseId)+1)%a.length];type="case"}try{const next=session.act(type,p);lastInput={type,p,origin,seq:next.journal.length,bodyId:KEY_BODY};report(origin+" · "+type+" · no actual device command");refresh();return true}catch(e){report("Refused: "+e.message);refresh();return false}}
function frame(){raf=0;if(!liveContext()||!observedKnown())return;controls.update();renderer.render(scene,camera)}
function resize(){if(!liveContext()||xrSession)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const p=renderer.getPixelRatio();if(canvas.width!==Math.floor(w*p)||canvas.height!==Math.floor(h*p))renderer.setSize(w,h,false);const span=camera.userData.width??VIEWS.whole.w,a=w/h;camera.left=-span/2;camera.right=span/2;camera.top=span/(2*a);camera.bottom=-span/(2*a);camera.updateProjectionMatrix();requestDraw()}
function setView(n){if(!observedKnown()||!liveContext()||consentPending||xrSession||!VIEWS[n])return;const q=VIEWS[n];view=n;camera.position.fromArray(q.p);controls.target.fromArray(q.t);camera.userData.width=q.w;camera.zoom=1;resize();controls.update();updateDisabled();requestDraw()}
function setMode(n){if(!observedKnown()||!liveContext()||consentPending||xrSession||!["source","prior","refined"].includes(n))return;if(n!==mode)operatorEpoch++;mode=n;rig.setMode(n);$("model-caption").textContent=n==="source"?"Original exact empty dry furniture and detached footprint stand; comparator.":n==="prior"?"Exact historical empty furniture only; rigid +1.58 m Z datum, no source stand.":"One exact historical empty dry furniture, one original detached footprint stand and a separate authored abstract geometry tray.";refresh()}
function guardAttachedRenderer(instance){
 const underlying=instance.render;let drawing=false;
 instance.render=function(requestScene,requestCamera){
  if(this!==instance||drawing||requestScene!==scene||requestCamera!==camera||!liveContext()||!observedKnown())return false;
  drawing=true;try{return underlying.call(instance,requestScene,requestCamera)}finally{drawing=false}
 }
}
function setupScene(original,installed){
 contextGate=installContextGate(canvas,()=>renderer?.getContext());
 renderer=new T.WebGLRenderer({canvas,antialias:true});guardAttachedRenderer(renderer);renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.xr.enabled=true;
 scene=new T.Scene();scene.background=new T.Color(0xe8dfce);camera=new T.OrthographicCamera(-.45,.45,.3375,-.3375,.001,25);controls=new OrbitControls(camera,canvas);controls.enableDamping=false;controls.minZoom=.35;controls.maxZoom=6;controls.addEventListener("change",requestDraw);
 scene.add(new T.HemisphereLight(0xfff5e6,0x7f8078,2.0));const key=new T.DirectionalLight(0xfff1df,2.8);key.position.set(-2,3,3);scene.add(key);const fill=new T.DirectionalLight(0xe7eef4,1.2);fill.position.set(2,2,-2);scene.add(fill);
 ground=new T.Mesh(new T.PlaneGeometry(12,12),new T.MeshBasicMaterial({color:0xe8dfce}));ground.rotation.x=-Math.PI/2;ground.position.y=-.003;scene.add(ground);grid=new T.GridHelper(5,50,0xb9ad99,0xb9ad99);grid.position.y=-.001;scene.add(grid);
 rig=buildRig(T,original,installed);scene.add(rig.root);contextReady=true;sourceReady=true;
 canvas.addEventListener("webglcontextlost",onLoss);canvas.addEventListener("webglcontextrestored",onRestore);
 new ResizeObserver(resize).observe(canvas);const cr=new ResizeObserver(()=>{if(liveContext()&&observedKnown())drawCharts(state())});for(const id of ["panel-plot","network-plot"])cr.observe($(id));
 canvas.addEventListener("pointerdown",e=>{if(e.isTrusted&&e.button===0)pointerDown={x:e.clientX,y:e.clientY,id:e.pointerId}});
 canvas.addEventListener("pointerup",e=>{const p=pointerDown;pointerDown=null;if(!e.isTrusted||!p||p.id!==e.pointerId||Math.hypot(p.x-e.clientX,p.y-e.clientY)>4||!observedKnown()||!liveContext())return;doHit(rayAt(e.clientX,e.clientY),"Trusted native pointer")});
 canvas.addEventListener("pointercancel",()=>pointerDown=null);
}
function rayAt(x,y){const r=canvas.getBoundingClientRect();if(!r.width||!r.height||x<r.left||x>r.right||y<r.top||y>r.bottom)return null;camera.updateMatrixWorld(true);const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height),camera);return rig.firstHit(ray)}
function doHit(h,origin){if(!h?.action||!(h.source||h.authored)){report(h?"Passive inspection: "+h.name:"No visible control hit");return false}return act(h.action,h.value,origin+" · "+h.name)}
function onLoss(e){if(!contextGate.accepted(e)||!renderer.getContext().isContextLost())return;e.preventDefault();observeRaw();session.lose();contextReady=false;operatorEpoch++;lastInput=null;pointerDown=null;diagnostic=null;closeConsent();withdraw(session.error||"Actual WebGL context lost; no operation")}
function onRestore(e){
 if(!contextGate.accepted(e)||renderer.getContext().isContextLost())return;contextReady=true;if(!observeRaw()||!session.restore()){withdraw(session.error||"Saved record unavailable",true);return}
 resize();refresh();report("Actual rendering context restored; saved virtual state inspected");
}
async function startXR(){
 if(!observedKnown()||!liveContext()||consentPending||xrSession||!navigator.xr)return;
 let x=null;try{const token={epoch:operatorEpoch,raw:session.exportCurrent()};const current=()=>observedKnown()&&liveContext()&&!consentPending&&token.epoch===operatorEpoch&&session.exportCurrent()===token.raw;
  x=await navigator.xr.requestSession("immersive-vr",{optionalFeatures:["local-floor"]});if(!current()){await x.end();return}xrSession=x;await renderer.xr.setSession(x);if(!current()){xrSession=null;await x.end();return}controls.enabled=false;const controllers=[];
  for(let i=0;i<2;i++){const c=renderer.xr.getController(i);scene.add(c);const listener=e=>{if(!e.isTrusted||!observedKnown()||!liveContext())return;c.updateMatrixWorld(true);const r=new T.Raycaster();r.ray.origin.setFromMatrixPosition(c.matrixWorld);r.ray.direction.set(0,0,-1).transformDirection(c.matrixWorld);doHit(rig.firstHit(r),"Trusted XR target ray")};c.addEventListener("selectend",listener);controllers.push([c,listener])}
  renderer.setAnimationLoop(ts=>{if(!liveContext()||!observedKnown())return;renderer.render(scene,camera)});
  x.addEventListener("end",()=>{for(const [c,l] of controllers){c.removeEventListener("selectend",l);scene.remove(c)}renderer.setAnimationLoop(null);xrSession=null;controls.enabled=true;resize();refresh()},{once:true});updateDisabled();
 }catch(e){if(x){try{await x.end()}catch{}if(xrSession===x)xrSession=null}controls.enabled=true;resize();updateDisabled();report("Immersive session unavailable: "+e.message)}
}
function download(bytes,name,type){const b=new Blob([bytes],{type}),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000)}
function exportFile(kind){try{if(!observeRaw())throw Error("Current saved record unavailable");const raw=session.exportCurrent();if(kind==="forensic"){if(!session.readableCorrupt)throw Error("No readable damaged record");download(forensicBytes(raw),"06-10-damaged-raw.utf16le","application/octet-stream");return}if(!known())throw Error("Saved state unavailable");if(kind==="session"){download(raw,"06-10-teaching-journal.json","application/json");return}const d=machine.diagnostic(state());if(kind==="panel"){download(JSON.stringify(d.sourcePanel.result,null,2),"06-10-original-live-footprint.json","application/json");return}if(kind==="archive"){if(pretty(d.sourcePanel.result)!==exampleText)throw Error("Current runtime result does not match exact original archived fixture");download(exampleText,"06-10-exact-archived-footprint.json","application/json");return}if(kind==="network"){if(!d.evaluated)throw Error("No evaluated geometry receipt");download(pretty({schema:"bts.06-10.abstract-geometry-evaluated-diagnostic.v1",authoritative:false,sourceRequest:d.evaluated.request,revision:d.evaluated.revision,geometry:d.evaluated.result,flags:d.flags}),"06-10-abstract-geometry-diagnostic.json","application/json");return}}catch(e){report("Export refused: "+e.message);refresh()}}
function askConsent(title,message){if(consentPending)throw Error("Confirmation already pending");const d=$("consent-dialog");$("consent-title").textContent=title;$("consent-text").textContent=message;return new Promise(resolve=>{const t={done(ok){if(consentPending!==t)return;consentPending=null;if(d.open)d.close();updateDisabled();resolve(ok)}};consentPending=t;d.showModal();updateDisabled()})}
function chooseFile(repair=false){try{if(!observeRaw()||!liveContext()||consentPending||mode!=="refined")throw Error("Current station unavailable");const token=session.beginImport(repair);pendingPick={token,repair,epoch:operatorEpoch};const el=$("file-session");el.value="";el.click()}catch(e){report("Import refused: "+e.message);refresh()}}
async function chosen(e){
 const p=pendingPick;pendingPick=null;
 try{if(!e.isTrusted||!p||p.epoch!==operatorEpoch||!observeRaw()||!liveContext())throw Error("Untrusted or stale file selection");const file=e.target.files?.[0];if(!file)return;if(file.size>320000)throw Error("File exceeds canonical journal limit");
  const bytes=await file.arrayBuffer();if(p.epoch!==operatorEpoch||!observeRaw()||!liveContext())throw Error("Stale during file read");
  const raw=canonicalUTF8(bytes,file.size);
  const prepared=session.prepareImport(p.token,raw,{contextReady:()=>liveContext()&&p.epoch===operatorEpoch&&mode==="refined"});
  const ok=await askConsent(p.repair?"Explicit damaged record repair":"Replace current virtual journal","Replace the exact current record with this validated canonical abstract teaching journal? No hardware command, material, process or fluid.");
  if(!ok){report("Replacement canceled; record unchanged");return}
  if(!observeRaw()||p.epoch!==operatorEpoch||!liveContext()||mode!=="refined")throw Error("Stale after consent");
  session.commitImport(prepared,{confirmed:true,contextReady:()=>liveContext()&&p.epoch===operatorEpoch&&mode==="refined"});operatorEpoch++;lastInput=null;pointerDown=null;refresh();report("Exact canonical replacement committed; no device command.");
 }catch(err){report("Import refused: "+err.message);refresh()}finally{e.target.value=""}
}
function project(p){if(!p||!liveContext()||!observedKnown()||xrSession)return null;camera.updateMatrixWorld();const r=canvas.getBoundingClientRect(),q=p.clone().project(camera);return {ndc:q.toArray(),x:r.left+(q.x+1)*r.width/2,y:r.top+(1-q.y)*r.height/2}}
function sceneAudit(){if(!liveContext()||!observedKnown())return null;camera.updateMatrixWorld();const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),cw=canvas.clientWidth,ch=canvas.clientHeight;
 const labels=rig.labels.map(o=>{const p=o.getWorldPosition(new T.Vector3()),n=p.clone().project(camera),a=o.localToWorld(new T.Vector3(0,-o.userData.labelHeight/2,0)).project(camera),b=o.localToWorld(new T.Vector3(0,o.userData.labelHeight/2,0)).project(camera);let visible=true;for(let q=o;q;q=q.parent)if(!q.visible)visible=false;return{name:o.name,legend:o.userData.legend,visible,ndc:n.toArray(),inkHeightCSS:Math.hypot((a.x-b.x)*cw/2,(a.y-b.y)*ch/2)*o.userData.inkFraction}});
 return {mode,view,background:scene.background.getHexString(),zoom:camera.zoom,left:camera.left,right:camera.right,top:camera.top,bottom:camera.bottom,position:camera.position.toArray(),target:controls.target.toArray(),projection:camera.projectionMatrix.toArray(),worldInverse:camera.matrixWorldInverse.toArray(),drawingBuffer:[canvas.width,canvas.height],renderer:{version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gl.RENDERER),unmaskedRenderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null},labels,xr:!!xrSession}
}
const gate=fn=>{if(!observeRaw())return null;return fn()};
window.dryGeometryInspection=Object.freeze({get writable(){return !!(observeRaw()&&session.writable&&liveContext())},get leaseHeld(){return !!(observeRaw()&&session.leaseHeld)},get unknownSaved(){return !observeRaw()||!known()},get corrupt(){return !!(observeRaw()&&session.readableCorrupt)},get canRepair(){return !!(observeRaw()&&session.canRepair&&liveContext())},get busy(){return !!(observeRaw()&&known()&&consentPending)},snapshot:()=>gate(()=>known()?session.envelope:null),diagnostic:()=>gate(()=>known()?machine.diagnostic(state()):null),knownArchive:()=>gate(()=>known()&&pretty(machine.diagnostic(state()).sourcePanel.result)===exampleText),checkpoint:()=>gate(()=>known()?{phase:state().phase,receipt:state().receipt}:null),metrics:()=>gate(()=>known()&&liveContext()?rig.metrics():null),scene:()=>gate(()=>known()&&liveContext()?sceneAudit():null),lastInput:()=>gate(()=>known()&&liveContext()?lastInput:null),target:n=>gate(()=>known()&&liveContext()?project(rig.target(n)):null),hit:(x,y)=>gate(()=>known()&&liveContext()?rayAt(x,y):null)});
for(const b of byAct)b.addEventListener("click",e=>{if(e.isTrusted)act(b.dataset.act,b.dataset.value??null,"Trusted operator button")});
for(const b of document.querySelectorAll("[data-view]"))b.addEventListener("click",e=>{if(e.isTrusted)setView(b.dataset.view)});
for(const b of document.querySelectorAll("[data-mode]"))b.addEventListener("click",e=>{if(e.isTrusted)setMode(b.dataset.mode)});
$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="dark"?"light":"dark")});
$("xr").addEventListener("click",e=>{if(e.isTrusted)startXR()});
for(const [id,kind] of [["export-session","session"],["export-panel","panel"],["export-archive","archive"],["export-network","network"],["export-forensic","forensic"]])$(id).addEventListener("click",e=>{if(e.isTrusted)exportFile(kind)});
$("import-session").addEventListener("click",e=>{if(e.isTrusted)chooseFile(false)});$("repair-session").addEventListener("click",e=>{if(e.isTrusted)chooseFile(true)});
$("file-session").addEventListener("change",chosen);$("consent-accept").addEventListener("click",e=>{if(e.isTrusted)consentPending?.done(true)});$("consent-cancel").addEventListener("click",e=>{if(e.isTrusted)consentPending?.done(false)});$("consent-dialog").addEventListener("cancel",e=>{e.preventDefault();if(e.isTrusted)consentPending?.done(false)});
// Bind the Storage identity used by the session once. The global accessor
// may subsequently throw even while a genuine queued event still carries
// that exact native Storage object; never reacquire it to classify an event.
function captureStorageAreas(){
 try{localArea=localStorage;storage=localArea}catch(err){storage={getItem(){throw err},setItem(){throw err}}}
 try{sessionArea=sessionStorage}catch{}
}
function onStorage(e){
 if(e.isTrusted!==true||departed||(e.key!==KEY&&e.key!==null))return;
 let area=null;try{area=e.storageArea}catch{}
 if(area&&area===sessionArea)return;
 const captured=!!(localArea&&area);
 if(captured&&area!==localArea)return;
 if(!session){
  bootInvalidated=true;
  withdraw(captured?"Storage changed during initialization; reload required":"Relevant storage event area unavailable during initialization; reload required",true);
  return;
 }
 if(captured)session.external();
 else session.accessDenied("Relevant storage event area unavailable; reload required");
 withdraw(session.error,true);
}
captureStorageAreas();
window.addEventListener("storage",onStorage);
function onPageHide(e){
 if(e.isTrusted!==true||e.currentTarget!==window||(e.target!==window&&e.target!==document)||departed)return;
 departed=true;session?.depart();if(raf){cancelAnimationFrame(raf);raf=0}if(renderer)renderer.setAnimationLoop(null);
 withdraw("Page departed; reload required",true);
}
window.addEventListener("pagehide",onPageHide);
async function bindLease(){
 if(departed)return false;
 const release=await acquireLease(session,msg=>{if(departed)return;if(msg)$("authority").textContent=msg;if(!withdrawing&&sourceReady)refresh()});
 if(departed||!session.leaseEligible){release();return false}
 releaseLease=release;return true;
}
async function init(){try{if(departed||bootInvalidated)return;const [original,source,fixture,vr,gzip]=await Promise.all([verified(base+"dry-table.glb",SOURCE.model),verified(base+"plan-view.mjs",SOURCE.panel),verified(base+"example-footprint.json",SOURCE.example),verified(base+"vr.json",SOURCE.vr),verified("/simulations/crystal-palace/working-models/06-10.glb.gz",SOURCE.installed)]);if(departed||bootInvalidated)return;const x=JSON.parse(new TextDecoder().decode(vr));if(x.instrumentActions!==0||x.fixtureCoordinatesSeparate!==true||x.interaction?.Offline_footprint_token?.action!=="next"||Object.keys(x.interaction).length!==1)throw Error("Pinned original detached footprint target contract changed");const installed=await new Response(new Blob([gzip]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();if(departed||bootInvalidated)return;if(await digest(installed)!==SOURCE.installedDecoded)throw Error("Historical decompressed furniture digest mismatch");if(departed||bootInvalidated)return;const u=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));try{panel=await import(u)}finally{URL.revokeObjectURL(u)}if(departed||bootInvalidated)return;exampleText=new TextDecoder().decode(fixture);example=JSON.parse(exampleText);machine=makeStation(panel,example);await document.fonts.load('600 42px "BTS Gothic"');if(departed||bootInvalidated)return;await document.fonts.ready;if(departed||bootInvalidated)return;session=storeSession(machine,storage);setupScene(original,installed);if(!await bindLease())return;if(!observeRaw()||!known()){withdraw(session.error||"Saved record unavailable",session.storageBlocked,!!session.readableCorrupt&&liveContext());return}setView("whole");theme(document.documentElement.dataset.theme==="dark"?"dark":"light");refresh();report("Verified empty dry furniture and separate geometry witnesses; no machine control or process.")}catch(e){if(departed||bootInvalidated)return;sourceReady=false;contextReady=false;report("Source refused: "+e.message);withdraw("Inspection unavailable: "+e.message,true)}}
updateDisabled();withdraw("Loading verified source…");init();
