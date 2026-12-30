import * as T from "/vendor/three/three.module.js";
import {OrbitControls} from "/vendor/three/OrbitControls.js";
import {DEVICE,SOURCE,KEY_BODY,JOURNAL_MAX,makeStation,NODES,SCALES,terminal} from "./state.mjs";
import {KEY,digest,verified,forensicBytes,canonicalUTF8,storeSession,acquireLease,installContextGate} from "./session.mjs";
import {buildRig,VIEWS} from "./rig.mjs";
const $=id=>document.getElementById(id),canvas=$("instrument"),byAct=[...document.querySelectorAll("[data-act]")],readonlyIds=["length-value","area-value","factor-value","ratio-value","graph-state","revision","journal-count","inspection-name"],pretty=x=>JSON.stringify(x,null,2)+"\n";
let localArea=null,sessionArea=null,storage=null,bootInvalidated=false,bootRawKnown=false,bootRaw=null,bootComplete=false,bootFailure="",session=null,machine=null,rig=null,renderer=null,scene=null,camera=null,controls=null,contextGate=null,contextReady=false,departed=false,mode="refined",view="whole",operatorEpoch=0,lastInput=null,raf=0,pointerDown=null,diagnostic=null,releaseLease=()=>{},pendingPick=null,consentPending=null,xrSession=null,ground=null,grid=null,sourceReady=false,withdrawing=false;
const base="/equipment/09-12/",known=()=>bootComplete&&!!session&&!session.unknown&&!session.storageBlocked,liveContext=()=>bootComplete&&sourceReady&&contextReady&&!departed&&!bootInvalidated&&!!renderer&&!renderer.getContext().isContextLost(),state=()=>known()?session.envelope.state:null;
function report(s){$("event").textContent=s}
function releaseOwned(){const old=releaseLease;releaseLease=()=>{};old()}
function closeConsent(){if(consentPending)consentPending.done(false);pendingPick=null}
function clearOutput(){for(const id of readonlyIds)$(id).textContent="Unavailable";for(const id of ["panel-plot","network-plot"]){const o=$(id);o.replaceChildren();for(const k of Object.keys(o.dataset))delete o.dataset[k]}$("branch-rows").replaceChildren();$("journal").replaceChildren();$("result-scope").textContent="No saved state available.";$("event").textContent="Inspection unavailable."}
function withdraw(message,release=false,keepRepair=false){if(withdrawing)return;withdrawing=true;try{if(message)$("authority").textContent=message;lastInput=null;pointerDown=null;diagnostic=null;if(!keepRepair||release){operatorEpoch++;closeConsent()}rig?.apply(null);canvas.style.visibility="hidden";$("scene-unavailable").hidden=false;clearOutput();if(release)releaseOwned();updateDisabled()}finally{withdrawing=false}}
function observeRaw(){
 if(!bootComplete||!session||departed||bootInvalidated)return false;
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
const svgNS="http://www.w3.org/2000/svg",nullText="Unavailable";
function chart(id){const svg=$(id),w=svg.getBoundingClientRect().width,compact=w<=540,W=compact?360:720,H=id==="panel-plot"?246:310;svg.replaceChildren();svg.setAttribute("viewBox","0 0 "+W+" "+H);svg.dataset.presentation=compact?"compact":w<=720?"intermediate":"wide";const font=compact?15:w<=720?17:13;const add=(tag,a,txt)=>{const n=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(a))n.setAttribute(k,v);if(tag==="text")n.style.fontSize=font+"px";if(txt!==undefined)n.textContent=txt;svg.append(n);return n};return {svg,W,H,add}}
function ratioText(d){return d.ratio===null?"Undefined":d.ratio.denominator===1?String(d.ratio.numerator):d.ratio.numerator+" / "+d.ratio.denominator}
function drawCharts(s,d=machine.diagnostic(s)){if(!s)return;
 {const {svg,W,add}=chart("panel-plot"),p={A:[65,109],B:[W/2,109],C:[W-65,109]};
  add("text",{x:W/2,y:25,"text-anchor":"middle"},"Abstract symbol graph*");
  for(const [a,b] of d.graph.edges)add("line",{x1:p[a][0],y1:p[a][1],x2:p[b][0],y2:p[b][1],class:"lineA","data-edge":a+"-"+b});
  for(const [id,[x,y]] of Object.entries(p)){const on=s.active[id];add("circle",{cx:x,cy:y,r:26,class:on?"chosen":"graphNode","data-symbol":id,"data-present":String(on)});add("text",{x,y:y+5,"text-anchor":"middle",class:on?"selectedText":""},id);add("text",{x,y:y+48,"text-anchor":"middle"},on?"Present":"Absent")}
  add("text",{x:W/2,y:212,"text-anchor":"middle",class:"caption"},d.graph.complete?"All symbols present":"Incomplete · no result");
  Object.assign(svg.dataset,{edges:JSON.stringify(d.graph.edges),components:JSON.stringify(d.graph.components),complete:String(d.graph.complete)})}
 {const {svg,W,add}=chart("network-plot"),left=48,span=W-96,top=77,bottom=213,width=span*s.length/4,height=24*s.area,cy=(top+bottom)/2;
  add("text",{x:W/2,y:25,"text-anchor":"middle"},"Dimensionless rectangle*");
  add("text",{x:W/2,y:51,"text-anchor":"middle"},"q = L / (a × s)");
  add("line",{x1:left,y1:bottom,x2:W-left,y2:bottom,class:"axis"});
  for(const k of [0,1,2,3,4]){const x=left+span*k/4;add("line",{x1:x,y1:bottom,x2:x,y2:bottom+7,class:"axis"});add("text",{x,y:bottom+27,"text-anchor":"middle"},String(k))}
  if(width===0)add("line",{x1:left,y1:cy-height/2,x2:left,y2:cy+height/2,class:"lineA","data-rect":"zero"});
  else add("rect",{x:left,y:cy-height/2,width,height,class:"abstract-rectangle","data-rect":"nonzero"});
  add("text",{x:left+span/2,y:74,"text-anchor":"middle"},"L "+s.length+" · a "+s.area+" · s "+s.factor);
  add("text",{x:W/2,y:274,"text-anchor":"middle",class:"caption"},"Exact ratio: "+ratioText(d));
  add("text",{x:W/2,y:297,"text-anchor":"middle",class:"caption"},"No physical units or mapping");
  Object.assign(svg.dataset,{length:String(s.length),area:String(s.area),factor:String(s.factor),ratio:JSON.stringify(d.ratio),reason:String(d.reason),scope:"abstract dimensionless mathematics only"})}
 const tbody=$("branch-rows");tbody.replaceChildren();for(const id of NODES){const tr=document.createElement("tr");for(const v of [id,s.active[id]?"Present":"Absent",d.graph.components[id]?.join(", ")??"None"]){const td=document.createElement("td");td.textContent=v;tr.append(td)}tbody.append(tr)}
}
function updateDisabled(){const s=state(),w=known()&&!!session?.writable&&liveContext()&&mode==="refined"&&!consentPending;
 for(const b of byAct){b.disabled=!(w&&machine?.eligible(s,b.dataset.act,b.dataset.value??null,session.envelope.journal.length));const active=!!s&&(b.dataset.act==="toggle-symbol"?s.active[b.dataset.value]:String(s[b.dataset.act])===b.dataset.value);b.setAttribute("aria-pressed",String(active))}
 const derived=known()&&session?.canExport&&liveContext();$("export-session").disabled=!(known()&&session?.canExport);$("export-report").disabled=!derived;$("export-forensic").disabled=!(session?.readableCorrupt&&session?.canExport);$("import-session").disabled=!(w&&session?.canImport);$("repair-session").disabled=!(session?.canRepair&&liveContext()&&!consentPending&&mode==="refined");for(const b of document.querySelectorAll("[data-mode],[data-view]")){b.disabled=!known()||!liveContext()||!!consentPending||!!xrSession;if(b.dataset.mode)b.setAttribute("aria-pressed",String(b.dataset.mode===mode));if(b.dataset.view)b.setAttribute("aria-pressed",String(b.dataset.view===view))}$("xr").disabled=!known()||!liveContext()||!!consentPending||!navigator.xr}
function refresh(apply=true,verify=true){if(verify&&!observeRaw())return;const s=state();if(!s||!liveContext()){withdraw(session?.error||"Saved record or rendering unavailable",!!session?.storageBlocked,!!session?.readableCorrupt&&liveContext());return}canvas.style.visibility="visible";$("scene-unavailable").hidden=true;diagnostic=machine.diagnostic(s);
 $("length-value").textContent=String(s.length);$("area-value").textContent=String(s.area);$("factor-value").textContent=String(s.factor);$("ratio-value").textContent=ratioText(diagnostic);$("graph-state").textContent=diagnostic.graph.complete?"Complete":"Incomplete";$("revision").textContent=String(s.revision);$("inspection-name").textContent=lastInput?.type==="inspect"?lastInput.name:"Select a visible surface";$("result-scope").textContent=diagnostic.reason==="missing-symbol"?"Missing symbol: the ratio is withheld.":diagnostic.reason==="undefined-denominator"?"Zero denominator: undefined, not zero.":"Exact authored dimensionless ratio only; no device mapping.";$("journal-count").textContent=session.envelope.journal.length+" / "+JOURNAL_MAX+" events";
 const j=$("journal");j.replaceChildren();for(const row of session.envelope.journal){const li=document.createElement("li");li.textContent=row.seq+" · "+row.type+" · "+row.payload;j.append(li)}drawCharts(s,diagnostic);if(apply)rig.apply(s);updateDisabled();requestDraw()}
function act(type,p=null,origin="operator"){if(!observedKnown()||!liveContext()||!session.writable||mode!=="refined"||consentPending){report("Refused: current abstract board authority unavailable");return false}try{const next=session.act(type,p);lastInput={type,p,origin,seq:next.journal.length,bodyId:KEY_BODY};report(origin+" · abstract "+type+" · no device action");refresh();return true}catch(e){report("Refused: "+e.message);refresh();return false}}
function frame(){raf=0;if(!liveContext()||!observedKnown())return;controls.update();renderer.render(scene,camera)}
function resize(){if(!liveContext()||xrSession)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const p=renderer.getPixelRatio();if(canvas.width!==Math.floor(w*p)||canvas.height!==Math.floor(h*p))renderer.setSize(w,h,false);const span=camera.userData.width??VIEWS.whole.w,a=w/h;camera.left=-span/2;camera.right=span/2;camera.top=span/(2*a);camera.bottom=-span/(2*a);camera.updateProjectionMatrix();requestDraw()}
function setView(n){if(!observedKnown()||!liveContext()||consentPending||xrSession||!VIEWS[n])return;const q=VIEWS[n];view=n;camera.position.fromArray(q.p);controls.target.fromArray(q.t);camera.userData.width=q.w;camera.zoom=1;resize();controls.update();updateDisabled();requestDraw()}
function setMode(n){if(!observedKnown()||!liveContext()||consentPending||xrSession||!["source","prior","refined"].includes(n))return;if(n!==mode){operatorEpoch++;lastInput=null}mode=n;rig.setMode(n);$("model-caption").textContent=n==="source"?"Exact stationary original documentary source; abstract board read-only.":n==="prior"?"Distinct stationary historical model; rigid translation only. Dimensions differ; no installed equivalence.":"Exact original stationary body with named passive inspection and a separate abstract mathematics board. No device mapping.";refresh()}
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
 scene=new T.Scene();scene.background=new T.Color(0xe8dfce);camera=new T.OrthographicCamera(-.45,.45,.3375,-.3375,.00004,25);installTrustedOrbitPointerGate(canvas);controls=new OrbitControls(camera,canvas);installOrbitNativeCallbackGate(controls,canvas);controls.enableDamping=false;controls.minZoom=.35;controls.maxZoom=6;controls.addEventListener("change",requestDraw);
 scene.add(new T.HemisphereLight(0xfff5e6,0x7f8078,2.0));const key=new T.DirectionalLight(0xfff1df,2.8);key.position.set(-2,3,3);scene.add(key);const fill=new T.DirectionalLight(0xe7eef4,1.2);fill.position.set(2,2,-2);scene.add(fill);
 ground=new T.Mesh(new T.PlaneGeometry(12,12),new T.MeshBasicMaterial({color:0xe8dfce}));ground.rotation.x=-Math.PI/2;ground.position.y=-.0042;scene.add(ground);grid=new T.GridHelper(1.20,48,0xb9ad99,0xb9ad99);grid.position.y=-.00415;scene.add(grid);
 rig=buildRig(T,original,installed);scene.add(rig.root);contextReady=true;sourceReady=true;
 canvas.addEventListener("webglcontextlost",onLoss);canvas.addEventListener("webglcontextrestored",onRestore);
 new ResizeObserver(resize).observe(canvas);const cr=new ResizeObserver(()=>{if(liveContext()&&observedKnown())drawCharts(state())});for(const id of ["panel-plot","network-plot"])cr.observe($(id));
 installPointerControls();
}
// OrbitControls registers its canvas pointer listeners during construction.
// Reject synthetic canvas pointer events before any vendor listener reaches
// native pointer capture or modifies an active genuine gesture. Trusted
// mouse/touch/pen events and normal capture/loss handling are untouched.
function installTrustedOrbitPointerGate(target){
 const reject=e=>{if(e.isTrusted!==true)e.stopImmediatePropagation()};
 for(const name of ["pointerdown","pointermove","pointerup","pointercancel"])target.addEventListener(name,reject,{capture:true});
}
// The pinned OrbitControls attaches instance-bound move/up listeners to
// ownerDocument during a genuine pointerdown. A synthetic event dispatched
// directly there does not traverse the canvas capture gate. Guard this
// station instance only; leave all genuine vendor callbacks unchanged.
function installOrbitNativeCallbackGate(instance,target){
 const move=instance._onPointerMove,up=instance._onPointerUp;
 if(typeof move!=="function"||typeof up!=="function"||instance.domElement!==target)throw Error("Pinned pointer callback binding unavailable");
 const trusted=fn=>function(...args){if(args[0]?.isTrusted!==true)return;return Reflect.apply(fn,this,args)};
 instance._onPointerMove=trusted(move);instance._onPointerUp=trusted(up);
 // The constructor already attached the old pointercancel handler. Keep
 // the same native listener ownership and the instance's disconnect symmetry.
 target.removeEventListener("pointercancel",up);target.addEventListener("pointercancel",instance._onPointerUp);
}
// An inspection is a genuine primary pointer pair on the currently owned
// canvas pixels, never a device action. Orbit drags cannot become a click.
function pointerRect(){const r=canvas.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom,r.width,r.height]}
function samePointerRect(a,b){return a.length===b.length&&a.every((x,i)=>x===b[i])}
function ownedPrimaryPointer(e,buttons){
 if(e?.isTrusted!==true||e.isPrimary!==true||e.button!==0||e.buttons!==buttons||!["mouse","touch","pen"].includes(e.pointerType)||!Number.isSafeInteger(e.pointerId)||e.target!==canvas||e.currentTarget!==canvas)return false;
 const [left,top,right,bottom,width,height]=pointerRect(),x=e.clientX,y=e.clientY;
 return Number.isFinite(x)&&Number.isFinite(y)&&width>0&&height>0&&x>=left&&x<right&&y>=top&&y<bottom&&document.elementFromPoint(x,y)===canvas;
}
function armPointer(e){
 if(e?.isTrusted!==true)return;pointerDown=null;
 if(ownedPrimaryPointer(e,1)&&observedKnown()&&liveContext()&&!consentPending&&!xrSession)pointerDown={x:e.clientX,y:e.clientY,id:e.pointerId,type:e.pointerType,epoch:operatorEpoch,mode,view,rect:pointerRect()};
}
function movePointer(e){
 const p=pointerDown;if(!p||e?.isTrusted!==true)return;
 if(e.isPrimary!==true||e.buttons!==1||e.pointerId!==p.id||e.pointerType!==p.type||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY)||Math.hypot(e.clientX-p.x,e.clientY-p.y)>4||e.target!==canvas||e.currentTarget!==canvas||document.elementFromPoint(e.clientX,e.clientY)!==canvas||!samePointerRect(p.rect,pointerRect()))pointerDown=null;
}
function cancelPointer(e){if(e?.isTrusted===true&&pointerDown&&e.pointerId===pointerDown.id)pointerDown=null}
function releasePointer(e){
 if(e?.isTrusted!==true)return;const p=pointerDown;pointerDown=null;
 if(!p||!ownedPrimaryPointer(e,0)||p.id!==e.pointerId||p.type!==e.pointerType||p.epoch!==operatorEpoch||p.mode!==mode||p.view!==view||!samePointerRect(p.rect,pointerRect())||Math.hypot(p.x-e.clientX,p.y-e.clientY)>4||!observedKnown()||!liveContext()||consentPending||xrSession)return;
 doHit(rayAt(e.clientX,e.clientY),"Trusted native pointer");
}
function installPointerControls(){
 canvas.addEventListener("pointerdown",armPointer);canvas.addEventListener("pointermove",movePointer);canvas.addEventListener("pointerup",releasePointer);
 for(const name of ["pointercancel","lostpointercapture","pointerleave"])canvas.addEventListener(name,cancelPointer);
}
function rayAt(x,y){const r=canvas.getBoundingClientRect();if(!r.width||!r.height||x<r.left||x>r.right||y<r.top||y>r.bottom)return null;camera.updateMatrixWorld(true);const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height),camera);return rig.firstHit(ray)}
function doHit(h,origin){if(!observedKnown()||!liveContext())return false;if(!h||h.action!==null||!h.passive){report("No visible documentary surface");return false}lastInput={type:"inspect",origin,name:h.name,sourceNode:h.sourceNode,primitive:h.primitive,source:h.source,point:h.point,action:null};$("inspection-name").textContent=h.name;report(origin+" · passive surface: "+h.name);return false}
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
function exportFile(kind){try{if(!observeRaw())throw Error("Current saved record unavailable");const raw=session.exportCurrent();const send=(bytes,name,type,derived=false)=>{if(!observeRaw()||session.exportCurrent()!==raw||(derived&&!liveContext()))throw Error("Export authority changed");download(bytes,name,type)};
 if(kind==="forensic"){if(!session.readableCorrupt)throw Error("No readable damaged record");send(forensicBytes(raw),"09-12-damaged-raw.utf16le","application/octet-stream");return}
 if(!known())throw Error("Saved state unavailable");if(kind==="session"){send(raw,"09-12-abstract-journal.json","application/json");return}
 if(kind==="report"){if(!liveContext())throw Error("Rendering context unavailable");send(pretty(machine.diagnostic(state())),"09-12-abstract-dimensionless-report.json","application/json",true);return}
 throw Error("Unsupported abstract export");
 }catch(e){report("Export refused: "+e.message);refresh()}}
function askConsent(title,message){if(consentPending)throw Error("Confirmation already pending");const d=$("consent-dialog");$("consent-title").textContent=title;$("consent-text").textContent=message;return new Promise(resolve=>{const t={done(ok){if(consentPending!==t)return;consentPending=null;if(d.open)d.close();updateDisabled();resolve(ok)}};consentPending=t;d.showModal();updateDisabled()})}
function chooseFile(repair=false){try{if(!observeRaw()||!liveContext()||consentPending||mode!=="refined")throw Error("Current station unavailable");const token=session.beginImport(repair);pendingPick={token,repair,epoch:operatorEpoch};const el=$("file-session");el.value="";el.click()}catch(e){refresh();report("Import refused: "+e.message)}}
async function chosen(e){
 const p=pendingPick;pendingPick=null;
 try{if(!e.isTrusted||!p||p.epoch!==operatorEpoch||!observeRaw()||!liveContext())throw Error("Untrusted or stale file selection");const file=e.target.files?.[0];if(!file)return;if(file.size>320000)throw Error("File exceeds canonical journal limit");
  const bytes=await file.arrayBuffer();if(p.epoch!==operatorEpoch||!observeRaw()||!liveContext())throw Error("Stale during file read");
  const raw=canonicalUTF8(bytes,file.size);
  const prepared=session.prepareImport(p.token,raw,{contextReady:()=>liveContext()&&p.epoch===operatorEpoch&&mode==="refined"});
  const ok=await askConsent(p.repair?"Explicit damaged record repair":"Replace current virtual journal","Replace the exact current record with this validated canonical abstract mathematical journal? No device command or physical procedure.");
  if(!ok){report("Replacement canceled; record unchanged");return}
  if(!observeRaw()||p.epoch!==operatorEpoch||!liveContext()||mode!=="refined")throw Error("Stale after consent");
  session.commitImport(prepared,{confirmed:true,contextReady:()=>liveContext()&&p.epoch===operatorEpoch&&mode==="refined"});operatorEpoch++;lastInput=null;pointerDown=null;refresh();report("Exact canonical replacement committed; no device command.");
 }catch(err){refresh();report("Import refused: "+err.message)}finally{e.target.value=""}
}
function project(p){if(!p||!liveContext()||!observedKnown()||xrSession)return null;camera.updateMatrixWorld();const r=canvas.getBoundingClientRect(),q=p.clone().project(camera);return {ndc:q.toArray(),x:r.left+(q.x+1)*r.width/2,y:r.top+(1-q.y)*r.height/2}}
function sceneAudit(){if(!liveContext()||!observedKnown())return null;camera.updateMatrixWorld();const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),cw=canvas.clientWidth,ch=canvas.clientHeight;
 const labels=rig.labels.map(o=>{const p=o.getWorldPosition(new T.Vector3()),n=p.clone().project(camera),a=o.localToWorld(new T.Vector3(0,-o.userData.labelHeight/2,0)).project(camera),b=o.localToWorld(new T.Vector3(0,o.userData.labelHeight/2,0)).project(camera);let visible=true;for(let q=o;q;q=q.parent)if(!q.visible)visible=false;return{name:o.name,legend:o.userData.legend,visible,ndc:n.toArray(),inkHeightCSS:Math.hypot((a.x-b.x)*cw/2,(a.y-b.y)*ch/2)*o.userData.inkFraction}});
 return {mode,view,background:scene.background.getHexString(),zoom:camera.zoom,left:camera.left,right:camera.right,top:camera.top,bottom:camera.bottom,position:camera.position.toArray(),target:controls.target.toArray(),projection:camera.projectionMatrix.toArray(),worldInverse:camera.matrixWorldInverse.toArray(),drawingBuffer:[canvas.width,canvas.height],renderer:{version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gl.RENDERER),unmaskedRenderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null},labels,xr:!!xrSession}
}
const gate=fn=>{if(!observeRaw())return null;return fn()};
window.abstractCellInspection=Object.freeze({get writable(){return !!(observeRaw()&&session.writable&&liveContext())},get leaseHeld(){return !!(observeRaw()&&session.leaseHeld)},get unknownSaved(){return !observeRaw()||!known()},get corrupt(){return !!(observeRaw()&&session.readableCorrupt)},get canRepair(){return !!(observeRaw()&&session.canRepair&&liveContext())},get busy(){return !!(observeRaw()&&known()&&consentPending)},snapshot:()=>gate(()=>known()?session.envelope:null),diagnostic:()=>gate(()=>known()&&liveContext()?machine.diagnostic(state()):null),sourceArchiveVerified:()=>gate(()=>known()&&liveContext()?true:null),checkpoint:()=>gate(()=>known()?{phase:state().phase,revision:state().revision}:null),metrics:()=>gate(()=>known()&&liveContext()?rig.metrics():null),scene:()=>gate(()=>known()&&liveContext()?sceneAudit():null),lastInput:()=>gate(()=>known()&&liveContext()?lastInput:null),target:n=>gate(()=>known()&&liveContext()?project(rig.target(n)):null),hit:(x,y)=>gate(()=>known()&&liveContext()?rayAt(x,y):null)});
for(const b of byAct)b.addEventListener("click",e=>{if(e.isTrusted)act(b.dataset.act,b.dataset.value??null,"Trusted operator button")});
for(const b of document.querySelectorAll("[data-view]"))b.addEventListener("click",e=>{if(e.isTrusted)setView(b.dataset.view)});
for(const b of document.querySelectorAll("[data-mode]"))b.addEventListener("click",e=>{if(e.isTrusted)setMode(b.dataset.mode)});
$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="dark"?"light":"dark")});
$("xr").addEventListener("click",e=>{if(e.isTrusted)startXR()});
for(const [id,kind] of [["export-session","session"],["export-report","report"],["export-forensic","forensic"]])$(id).addEventListener("click",e=>{if(e.isTrusted)exportFile(kind)});
$("import-session").addEventListener("click",e=>{if(e.isTrusted)chooseFile(false)});$("repair-session").addEventListener("click",e=>{if(e.isTrusted)chooseFile(true)});
$("file-session").addEventListener("change",chosen);$("consent-accept").addEventListener("click",e=>{if(e.isTrusted)consentPending?.done(true)});$("consent-cancel").addEventListener("click",e=>{if(e.isTrusted)consentPending?.done(false)});$("consent-dialog").addEventListener("cancel",e=>{e.preventDefault();if(e.isTrusted)consentPending?.done(false)});
// Bind the Storage identity used by the session once. The global accessor
// may subsequently throw even while a genuine queued event still carries
// that exact native Storage object; never reacquire it to classify an event.
function retireStartup(message,denied=false){
 if(bootComplete||bootInvalidated)return false;
 bootInvalidated=true;bootFailure=String(message);
 if(session){if(denied)session.accessDenied(bootFailure);else session.external()}
 withdraw(bootFailure,true);return false;
}
function captureStorageAreas(){
 let error=null;
 try{localArea=localStorage;if(!localArea||typeof localArea.getItem!=="function"||typeof localArea.setItem!=="function")throw Error("Storage area unavailable")}
 catch(err){localArea=null;error=err}
 try{sessionArea=sessionStorage}catch{}
 if(error){retireStartup("Local storage unavailable before initialization; reload required: "+error.message,true);return}
 // Bind the native area, and bind the controller's actual first read to
 // the same raw witness. There is never a boot-time write authority.
 storage={getItem(k){
  if(!bootComplete&&bootInvalidated)throw Error(bootFailure);
  try{
   const raw=localArea.getItem(k);
   if(!bootComplete&&k===KEY){
    if(raw!==null&&typeof raw!=="string")throw Error("Invalid startup storage value");
    if(bootRawKnown&&raw!==bootRaw){retireStartup("Exact stored raw changed during initialization; reload required");throw Error(bootFailure)}
   }
   return raw;
  }catch(err){if(!bootComplete&&!bootInvalidated)retireStartup("Storage read unavailable during initialization; reload required: "+err.message,true);throw err}
 },setItem(k,v){if(!bootComplete||bootInvalidated||departed)throw Error("Startup has no write authority");return localArea.setItem(k,v)}};
}
function startupCurrent(){
 if(departed||bootInvalidated||bootComplete||!storage)return false;
 try{const raw=storage.getItem(KEY);if(!bootRawKnown){bootRaw=raw;bootRawKnown=true}return !departed&&!bootInvalidated}catch{return false}
}
function requireStartup(){if(!startupCurrent())throw Error(bootFailure||"Initialization retired; reload required")}
function onStorage(e){
 if(e.isTrusted!==true||departed||(e.key!==KEY&&e.key!==null))return;
 let area=null;try{area=e.storageArea}catch{}
 if(area&&area===sessionArea)return;
 const captured=!!(localArea&&area);
 if(captured&&area!==localArea)return;
 if(!bootComplete){
  retireStartup(captured?"Storage changed during initialization; reload required":"Relevant storage event area unavailable during initialization; reload required",!captured);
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
 if(departed||bootInvalidated)return false;
 const release=await acquireLease(session,msg=>{if(departed||bootInvalidated)return;if(msg)$("authority").textContent=msg;if(!withdrawing&&sourceReady&&bootComplete&&!bootInvalidated)refresh()});
 if(departed||bootInvalidated||!session.leaseEligible){release();return false}
 releaseLease=release;return true;
}
async function init(){try{
 if(!startupCurrent())return;
 const [original,source,fixture,interaction,gzip]=await Promise.all([verified(base+"cell-fixture.glb",SOURCE.model,requireStartup),verified(base+"station.mjs",SOURCE.solver,requireStartup),verified(base+"example-boundary.json",SOURCE.archive,requireStartup),verified(base+"vr-station.json",SOURCE.interactions,requireStartup),verified("/simulations/crystal-palace/working-models/09-12.glb.gz",SOURCE.installed,requireStartup)]);requireStartup();
 // Original solver, archived data and old interaction contract are pinned
 // as independent documentary bytes only. Never execute, call, bridge or expose them.
 if(source.byteLength!==7095||fixture.byteLength!==7527||interaction.byteLength!==2926)throw Error("Pinned documentary source lengths changed");
 const installed=await new Response(new Blob([gzip]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();requireStartup();const installedHash=await digest(installed);requireStartup();if(installedHash!==SOURCE.installedDecoded)throw Error("Historical decompressed body digest mismatch");
 machine=makeStation();requireStartup();await document.fonts.load('600 42px "BTS Gothic"');requireStartup();await document.fonts.ready;requireStartup();
 session=storeSession(machine,storage);requireStartup();if(session.storageBlocked){retireStartup(session.error,session.storageDenied);return}
 setupScene(original,installed);requireStartup();
 if(!await bindLease())return;requireStartup();
 bootComplete=true;
 if(!observeRaw()||!known()){withdraw(session.error||"Saved record unavailable",session.storageBlocked,!!session.readableCorrupt&&liveContext());return}
 setView("whole");theme(document.documentElement.dataset.theme==="dark"?"dark":"light");refresh();report("Verified stationary documentary bodies and separate abstract mathematical board. No physical device operation.")
 }catch(e){if(departed||bootInvalidated)return;sourceReady=false;contextReady=false;report("Source refused: "+e.message);withdraw("Inspection unavailable: "+e.message,true)}}
updateDisabled();if(!bootInvalidated&&!departed){withdraw("Loading verified source…");init()}
