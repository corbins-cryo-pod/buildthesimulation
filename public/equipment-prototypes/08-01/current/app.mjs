import * as T from "/vendor/three/three.module.js";
import {OrbitControls} from "/vendor/three/OrbitControls.js";
import {DEVICE,SOURCE,KEY_BODY,JOURNAL_MAX,makeStation,PADS,terminal} from "./state.mjs";
import {KEY,digest,verified,forensicBytes,canonicalUTF8,storeSession,acquireLease,installContextGate} from "./session.mjs";
import {buildRig,VIEWS} from "./rig.mjs";
const $=id=>document.getElementById(id),canvas=$("instrument"),byAct=[...document.querySelectorAll("[data-act]")],readonlyIds=["selected","pending","link-count","cross-net","graph-state","revision","journal-count"],pretty=x=>JSON.stringify(x,null,2)+"\n";
let localArea=null,sessionArea=null,storage=null,bootInvalidated=false,session=null,machine=null,panel=null,example=null,exampleText="",rig=null,renderer=null,scene=null,camera=null,controls=null,contextGate=null,contextReady=false,departed=false,mode="refined",view="whole",operatorEpoch=0,lastInput=null,raf=0,pointerDown=null,diagnostic=null,releaseLease=()=>{},pendingPick=null,consentPending=null,xrSession=null,ground=null,grid=null,sourceReady=false,withdrawing=false;
const base="/equipment/08-01/",known=()=>!!session&&!session.unknown&&!session.storageBlocked,liveContext=()=>sourceReady&&contextReady&&!departed&&!!renderer&&!renderer.getContext().isContextLost(),state=()=>known()?session.envelope.state:null;
function report(s){$("event").textContent=s}
function releaseOwned(){const old=releaseLease;releaseLease=()=>{};old()}
function closeConsent(){if(consentPending)consentPending.done(false);pendingPick=null}
function clearOutput(){for(const id of readonlyIds)$(id).textContent="Unavailable";for(const id of ["panel-plot","network-plot"]){const o=$(id);o.replaceChildren();for(const k of Object.keys(o.dataset))delete o.dataset[k]}$("branch-rows").replaceChildren();$("journal").replaceChildren();$("result-scope").textContent="No saved state available."}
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
const svgNS="http://www.w3.org/2000/svg",nullText="Unavailable";
function chart(id){const svg=$(id),w=svg.getBoundingClientRect().width,compact=w<=540,W=compact?360:720,H=id==="panel-plot"?246:310;svg.replaceChildren();svg.setAttribute("viewBox","0 0 "+W+" "+H);svg.dataset.presentation=compact?"compact":w<=720?"intermediate":"wide";const font=compact?15:w<=720?17:13;const add=(tag,a,txt)=>{const n=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(a))n.setAttribute(k,v);if(tag==="text")n.style.fontSize=font+"px";if(txt!==undefined)n.textContent=txt;svg.append(n);return n};return {svg,W,H,add}}
function drawCharts(s,d=machine.diagnostic(s)){if(!s)return;
 {const {svg,W,add}=chart("panel-plot"),p={D_A:[75,91],D_B:[75,160],C_A:[W-75,91],C_B:[W-75,160]};
  add("text",{x:W/2,y:22,"text-anchor":"middle"},"Inert two-net graph*");add("text",{x:75,y:48,"text-anchor":"middle"},"Die");add("text",{x:W-75,y:48,"text-anchor":"middle"},"Carrier");
  for(const w of s.links){const a=p[w.start],b=p[w.end],cross=PADS[w.start].net!==PADS[w.end].net;add("line",{x1:a[0],y1:a[1],x2:b[0],y2:b[1],class:cross?"cross":"lineA","data-link":w.id,"data-start":w.start,"data-end":w.end})}
  for(const [id,[x,y]] of Object.entries(p)){add("circle",{cx:x,cy:y,r:24,class:s.selected===id?"chosen":"graphNode","data-pad":id,"data-selected":String(s.selected===id),"data-pending":String(s.pending===id)});add("text",{x,y:y+5,"text-anchor":"middle",class:s.selected===id?"selectedText":""},id)}
  add("text",{x:W/2,y:218,"text-anchor":"middle",class:"caption"},s.pending?"Pending abstract endpoint*":d.graph.crossNetLinks.length?"Cross-net graph · not measured":"Connectivity graph · not measured");
  Object.assign(svg.dataset,{edges:JSON.stringify(d.graph.edges),components:JSON.stringify(d.graph.components),crossNet:JSON.stringify(d.graph.crossNetLinks),selected:s.selected,pending:String(s.pending)})}
 {const {svg,W,add}=chart("network-plot"),left=50,right=W-20,top=63,bottom=242,px=z=>left+(right-left)*(z+.15)/2.70,py=y=>bottom-(bottom-top)*y/1.4;
  add("text",{x:W/2,y:22,"text-anchor":"middle"},"Original idealized link paths*");
  add("line",{x1:left,y1:43,x2:left+20,y2:43,class:"lineA"});add("text",{x:left+25,y:47},"Same net");add("line",{x1:W/2+7,y1:43,x2:W/2+27,y2:43,class:"cross"});add("text",{x:W/2+32,y:47},"Cross net");
  for(const y of [0,.35,.70,1.05,1.40]){add("line",{x1:left,y1:py(y),x2:right,y2:py(y),class:"guide"});add("text",{x:left-7,y:py(y)+5,"text-anchor":"end"},y.toFixed(2))}
  for(const z of [0,.6,1.2,1.8,2.4]){add("line",{x1:px(z),y1:bottom,x2:px(z),y2:bottom+5,class:"axis"});add("text",{x:px(z),y:bottom+23,"text-anchor":"middle"},z.toFixed(1))}
  add("line",{x1:left,y1:top,x2:left,y2:bottom,class:"axis"});add("line",{x1:left,y1:bottom,x2:right,y2:bottom,class:"axis"});
  for(const w of d.originalNumerical.wires){add("polyline",{points:w.centerlineMm.map(v=>px(v[2])+","+py(v[1])).join(" "),class:w.crossNet?"cross":"lineA","data-wire":w.id});for(const [a,v] of [["start",w.ball],["end",w.stitch]])add("circle",{cx:px(v.xyzMm[2]),cy:py(v.xyzMm[1]),r:3.5,class:"dot","data-endpoint":a,"data-pad":v.padId})}
  add("text",{x:W/2,y:292,"text-anchor":"middle",class:"caption"},"Z / Y nominal geometry (mm)*");
  Object.assign(svg.dataset,{wireCount:String(s.links.length),scope:"ideal mathematical geometry; not measured"})}
 const tbody=$("branch-rows");tbody.replaceChildren();for(const id of Object.keys(PADS)){const tr=document.createElement("tr");if(id===s.selected)tr.setAttribute("aria-current","true");for(const v of [id,PADS[id].net,d.graph.components[id].join(", "),s.pending===id?"Pending":s.links.some(w=>w.start===id||w.end===id)?"Linked":"Unlinked"]){const td=document.createElement("td");td.textContent=v;tr.append(td)}tbody.append(tr)}
}
function archiveExact(d){return !!d&&d.pending===null&&d.originalNumerical.wires.length===1&&pretty(d.originalNumerical)===exampleText}
function updateDisabled(){const s=state(),w=known()&&!!session?.writable&&liveContext()&&mode==="refined"&&!consentPending;for(const b of byAct){b.disabled=!(w&&machine?.eligible(s,b.dataset.act,b.dataset.value??null,session.envelope.journal.length));if(b.dataset.act==="select")b.setAttribute("aria-pressed",String(!!s&&b.dataset.value===s.selected))}
 $("record-action").textContent=!s?"Abstract endpoint unavailable":s.pending?"Finish abstract link*":"Mark abstract start*";
 const derived=known()&&session?.canExport&&liveContext();$("export-session").disabled=!(known()&&session?.canExport);$("export-report").disabled=!(derived&&s?.links.length&&terminal(s));$("export-archive").disabled=!(derived&&machine&&archiveExact(diagnostic??machine.diagnostic(s)));$("export-forensic").disabled=!(session?.readableCorrupt&&session?.canExport);$("import-session").disabled=!(w&&session?.canImport);$("repair-session").disabled=!(session?.canRepair&&liveContext()&&!consentPending&&mode==="refined");for(const b of document.querySelectorAll("[data-mode],[data-view]")){b.disabled=!known()||!liveContext()||!!consentPending||!!xrSession;if(b.dataset.mode)b.setAttribute("aria-pressed",String(b.dataset.mode===mode));if(b.dataset.view)b.setAttribute("aria-pressed",String(b.dataset.view===view))}$("xr").disabled=!known()||!liveContext()||!!consentPending||!navigator.xr}
function refresh(apply=true,verify=true){if(verify&&!observeRaw())return;const s=state();if(!s||!liveContext()){withdraw(session?.error||"Saved record or rendering unavailable",!!session?.storageBlocked,!!session?.readableCorrupt&&liveContext());return}canvas.style.visibility="visible";$("scene-unavailable").hidden=true;diagnostic=machine.diagnostic(s);
 $("selected").textContent=s.selected;$("pending").textContent=s.pending??"None";$("link-count").textContent=String(s.links.length);$("cross-net").textContent=diagnostic.graph.crossNetLinks.length?diagnostic.graph.crossNetLinks.join(", "):"None in graph";$("graph-state").textContent=s.phase==="pending"?"Pending abstract endpoint":"No pending endpoint";$("revision").textContent=String(s.revision);$("result-scope").textContent="Virtual graph and ideal mathematical paths only; no physical contact, continuity, fabrication, measurement or device command.";$("journal-count").textContent=session.envelope.journal.length+" / "+JOURNAL_MAX+" events";const j=$("journal");j.replaceChildren();for(const row of session.envelope.journal){const li=document.createElement("li");li.textContent=row.seq+" · "+row.type+(row.payload!==null?" · "+row.payload:"");j.append(li)}drawCharts(s,diagnostic);if(apply)rig.apply(s);updateDisabled();requestDraw()}
function act(type,p=null,origin="operator"){if(!observedKnown()||!liveContext()||!session.writable||mode!=="refined"||consentPending){report("Refused: current virtual station authority unavailable");return false}try{const next=session.act(type,p);lastInput={type,p,origin,seq:next.journal.length,bodyId:KEY_BODY};report(origin+" · "+type+" · no actual device command");refresh();return true}catch(e){report("Refused: "+e.message);refresh();return false}}
function frame(){raf=0;if(!liveContext()||!observedKnown())return;controls.update();renderer.render(scene,camera)}
function resize(){if(!liveContext()||xrSession)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const p=renderer.getPixelRatio();if(canvas.width!==Math.floor(w*p)||canvas.height!==Math.floor(h*p))renderer.setSize(w,h,false);const span=camera.userData.width??VIEWS.whole.w,a=w/h;camera.left=-span/2;camera.right=span/2;camera.top=span/(2*a);camera.bottom=-span/(2*a);camera.updateProjectionMatrix();requestDraw()}
function setView(n){if(!observedKnown()||!liveContext()||consentPending||xrSession||!VIEWS[n])return;const q=VIEWS[n];view=n;camera.position.fromArray(q.p);controls.target.fromArray(q.t);camera.userData.width=q.w;camera.zoom=1;resize();controls.update();updateDisabled();requestDraw()}
function setMode(n){if(!observedKnown()||!liveContext()||consentPending||xrSession||!["source","prior","refined"].includes(n))return;if(n!==mode)operatorEpoch++;mode=n;rig.setMode(n);$("model-caption").textContent=n==="source"?"Exact original documentary source and original coupon, unmodified rest position.":n==="prior"?"Distinct exact historical body; rigid floor and horizontal-axis translation only. Different dimensions and tool rest; no coupon or physical equivalence.":"Exact same original inert coupon and source controls with authored labels and abstract graph paths. Horizontal dry indication at original rest height; no physical contact.";refresh()}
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
 scene=new T.Scene();scene.background=new T.Color(0xe8dfce);camera=new T.OrthographicCamera(-.45,.45,.3375,-.3375,.00004,25);controls=new OrbitControls(camera,canvas);controls.enableDamping=false;controls.minZoom=.35;controls.maxZoom=6;controls.addEventListener("change",requestDraw);
 scene.add(new T.HemisphereLight(0xfff5e6,0x7f8078,2.0));const key=new T.DirectionalLight(0xfff1df,2.8);key.position.set(-2,3,3);scene.add(key);const fill=new T.DirectionalLight(0xe7eef4,1.2);fill.position.set(2,2,-2);scene.add(fill);
 ground=new T.Mesh(new T.PlaneGeometry(12,12),new T.MeshBasicMaterial({color:0xe8dfce}));ground.rotation.x=-Math.PI/2;ground.position.y=-.003;scene.add(ground);grid=new T.GridHelper(5,50,0xb9ad99,0xb9ad99);grid.position.y=-.001;scene.add(grid);
 rig=buildRig(T,original,installed,machine);scene.add(rig.root);contextReady=true;sourceReady=true;
 canvas.addEventListener("webglcontextlost",onLoss);canvas.addEventListener("webglcontextrestored",onRestore);
 new ResizeObserver(resize).observe(canvas);const cr=new ResizeObserver(()=>{if(liveContext()&&observedKnown())drawCharts(state())});for(const id of ["panel-plot","network-plot"])cr.observe($(id));
 canvas.addEventListener("pointerdown",e=>{if(e.isTrusted&&e.button===0)pointerDown={x:e.clientX,y:e.clientY,id:e.pointerId}});
 canvas.addEventListener("pointerup",e=>{const p=pointerDown;pointerDown=null;if(!e.isTrusted||!p||p.id!==e.pointerId||Math.hypot(p.x-e.clientX,p.y-e.clientY)>4||!observedKnown()||!liveContext())return;doHit(rayAt(e.clientX,e.clientY),"Trusted native pointer")});
 canvas.addEventListener("pointercancel",()=>pointerDown=null);
}
function rayAt(x,y){const r=canvas.getBoundingClientRect();if(!r.width||!r.height||x<r.left||x>r.right||y<r.top||y>r.bottom)return null;camera.updateMatrixWorld(true);const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height),camera);return rig.firstHit(ray)}
function doHit(h,origin){if(!h?.action||!h.source){report(h?"Passive inspection: "+h.name:"No visible control hit");return false}return act(h.action,h.value,origin+" · "+h.name)}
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
 if(kind==="forensic"){if(!session.readableCorrupt)throw Error("No readable damaged record");send(forensicBytes(raw),"08-01-damaged-raw.utf16le","application/octet-stream");return}
 if(!known())throw Error("Saved state unavailable");if(kind==="session"){send(raw,"08-01-teaching-journal.json","application/json");return}
 if(!liveContext())throw Error("Rendering context unavailable");const d=machine.diagnostic(state());
 if(kind==="archive"){if(!archiveExact(d))throw Error("Current original model diagnostic does not exactly match the immutable archive");send(exampleText,"08-01-exact-original-teaching-archive.json","application/json",true);return}
 if(kind==="report"){if(!terminal(state())||!state().links.length)throw Error("No terminal modeled link report");send(pretty(d),"08-01-inert-graph-diagnostic.json","application/json",true);return}
 }catch(e){report("Export refused: "+e.message);refresh()}}
function askConsent(title,message){if(consentPending)throw Error("Confirmation already pending");const d=$("consent-dialog");$("consent-title").textContent=title;$("consent-text").textContent=message;return new Promise(resolve=>{const t={done(ok){if(consentPending!==t)return;consentPending=null;if(d.open)d.close();updateDisabled();resolve(ok)}};consentPending=t;d.showModal();updateDisabled()})}
function chooseFile(repair=false){try{if(!observeRaw()||!liveContext()||consentPending||mode!=="refined")throw Error("Current station unavailable");const token=session.beginImport(repair);pendingPick={token,repair,epoch:operatorEpoch};const el=$("file-session");el.value="";el.click()}catch(e){report("Import refused: "+e.message);refresh()}}
async function chosen(e){
 const p=pendingPick;pendingPick=null;
 try{if(!e.isTrusted||!p||p.epoch!==operatorEpoch||!observeRaw()||!liveContext())throw Error("Untrusted or stale file selection");const file=e.target.files?.[0];if(!file)return;if(file.size>320000)throw Error("File exceeds canonical journal limit");
  const bytes=await file.arrayBuffer();if(p.epoch!==operatorEpoch||!observeRaw()||!liveContext())throw Error("Stale during file read");
  const raw=canonicalUTF8(bytes,file.size);
  const prepared=session.prepareImport(p.token,raw,{contextReady:()=>liveContext()&&p.epoch===operatorEpoch&&mode==="refined"});
  const ok=await askConsent(p.repair?"Explicit damaged record repair":"Replace current virtual journal","Replace the exact current record with this validated canonical inert graph teaching journal? No hardware command, physical contact or fabrication.");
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
window.inertGraphInspection=Object.freeze({get writable(){return !!(observeRaw()&&session.writable&&liveContext())},get leaseHeld(){return !!(observeRaw()&&session.leaseHeld)},get unknownSaved(){return !observeRaw()||!known()},get corrupt(){return !!(observeRaw()&&session.readableCorrupt)},get canRepair(){return !!(observeRaw()&&session.canRepair&&liveContext())},get busy(){return !!(observeRaw()&&known()&&consentPending)},snapshot:()=>gate(()=>known()?session.envelope:null),diagnostic:()=>gate(()=>known()&&liveContext()?machine.diagnostic(state()):null),knownArchive:()=>gate(()=>known()&&liveContext()&&archiveExact(machine.diagnostic(state()))),checkpoint:()=>gate(()=>known()?{phase:state().phase,pending:state().pending}:null),metrics:()=>gate(()=>known()&&liveContext()?rig.metrics():null),scene:()=>gate(()=>known()&&liveContext()?sceneAudit():null),lastInput:()=>gate(()=>known()&&liveContext()?lastInput:null),target:n=>gate(()=>known()&&liveContext()?project(rig.target(n)):null),hit:(x,y)=>gate(()=>known()&&liveContext()?rayAt(x,y):null)});
for(const b of byAct)b.addEventListener("click",e=>{if(e.isTrusted)act(b.dataset.act,b.dataset.value??null,"Trusted operator button")});
for(const b of document.querySelectorAll("[data-view]"))b.addEventListener("click",e=>{if(e.isTrusted)setView(b.dataset.view)});
for(const b of document.querySelectorAll("[data-mode]"))b.addEventListener("click",e=>{if(e.isTrusted)setMode(b.dataset.mode)});
$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="dark"?"light":"dark")});
$("xr").addEventListener("click",e=>{if(e.isTrusted)startXR()});
for(const [id,kind] of [["export-session","session"],["export-report","report"],["export-archive","archive"],["export-forensic","forensic"]])$(id).addEventListener("click",e=>{if(e.isTrusted)exportFile(kind)});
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
async function init(){try{if(departed||bootInvalidated)return;const [original,source,fixture,interaction,gzip]=await Promise.all([verified(base+"west-bond-7700e.glb",SOURCE.model),verified(base+"interconnect.mjs",SOURCE.solver),verified(base+"example-assembly.json",SOURCE.archive),verified(base+"vr.json",SOURCE.interactions),verified("/simulations/crystal-palace/working-models/08-01.glb.gz",SOURCE.installed)]);if(departed||bootInvalidated)return;
 const x=JSON.parse(new TextDecoder().decode(interaction)),a=x.interaction;if(x.meshes!==55||x.triangles!==7408||Object.keys(a).length!==5||a.Manipulator_ball?.action!=="place"||x.capillary?.node!=="Capillary_Z_pivot"||!Object.keys(PADS).every(v=>a[v]?.action==="select"))throw Error("Pinned original inert graph control contract changed");
 const installed=await new Response(new Blob([gzip]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();if(departed||bootInvalidated)return;if(await digest(installed)!==SOURCE.installedDecoded)throw Error("Historical decompressed body digest mismatch");if(departed||bootInvalidated)return;
 const u=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));try{panel=await import(u)}finally{URL.revokeObjectURL(u)}if(departed||bootInvalidated)return;exampleText=new TextDecoder().decode(fixture);example=JSON.parse(exampleText);machine=makeStation(panel,example);await document.fonts.load('600 42px "BTS Gothic"');if(departed||bootInvalidated)return;await document.fonts.ready;if(departed||bootInvalidated)return;session=storeSession(machine,storage);setupScene(original,installed);if(!await bindLease())return;if(!observeRaw()||!known()){withdraw(session.error||"Saved record unavailable",session.storageBlocked,!!session.readableCorrupt&&liveContext());return}setView("whole");theme(document.documentElement.dataset.theme==="dark"?"dark":"light");refresh();report("Verified original documentary source, discrete inert graph and distinct historical body. No real device command.")}catch(e){if(departed||bootInvalidated)return;sourceReady=false;contextReady=false;report("Source refused: "+e.message);withdraw("Inspection unavailable: "+e.message,true)}}
updateDisabled();withdraw("Loading verified source…");init();
