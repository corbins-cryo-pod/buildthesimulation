import * as T from "/vendor/three/three.module.js";
import {OrbitControls} from "/vendor/three/OrbitControls.js";
import {DEVICE,SOURCE,KEY_BODY,JOURNAL_MAX,makeStation,GRID,MARKERS,BRIGHTNESS,projection,raster,terminal} from "./state.mjs";
import {KEY,digest,verified,forensicBytes,canonicalUTF8,storeSession,acquireLease,installContextGate} from "./session.mjs";
import {buildRig,VIEWS,SOURCE_ACTIONS} from "./rig.mjs";
const $=id=>document.getElementById(id),canvas=$("instrument"),byAct=[...document.querySelectorAll("[data-act]")],readonlyIds=["focus-value","x-value","y-value","selected-value","pixel-value","revision","journal-count","inspection-name"],pretty=x=>JSON.stringify(x,null,2)+"\n";
let localArea=null,sessionArea=null,storage=null,bootInvalidated=false,bootRawKnown=false,bootRaw=null,bootComplete=false,bootFailure="",session=null,machine=null,rig=null,renderer=null,scene=null,camera=null,controls=null,contextGate=null,contextReady=false,departed=false,mode="refined",view="whole",operatorEpoch=0,lastInput=null,raf=0,pointerDown=null,diagnostic=null,releaseLease=()=>{},pendingPick=null,consentPending=null,xrSession=null,ground=null,grid=null,sourceReady=false,withdrawing=false,labelsEnabled=true;
const base="/equipment/10-05/",known=()=>bootComplete&&!!session&&!session.unknown&&!session.storageBlocked,liveContext=()=>bootComplete&&sourceReady&&contextReady&&!departed&&!bootInvalidated&&!!renderer&&!renderer.getContext().isContextLost(),state=()=>known()?session.envelope.state:null;
function report(s){$("event").textContent=s}
function releaseOwned(){const old=releaseLease;releaseLease=()=>{};old()}
function closeConsent(){if(consentPending)consentPending.done(false);pendingPick=null}
function clearOutput(){for(const id of readonlyIds)$(id).textContent="Unavailable";for(const id of ["panel-plot","network-plot"]){const o=$(id);o.replaceChildren();for(const k of Object.keys(o.dataset))delete o.dataset[k]}$("branch-rows").replaceChildren();$("part-tag").hidden=true;$("source-labels").replaceChildren();$("journal").replaceChildren();$("result-scope").textContent="No saved state available.";$("event").textContent="Inspection unavailable."}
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
function chart(id){const svg=$(id),w=svg.getBoundingClientRect().width,compact=w<=540,W=compact?360:720,H=id==="panel-plot"?322:310;svg.replaceChildren();svg.setAttribute("viewBox","0 0 "+W+" "+H);svg.dataset.presentation=compact?"compact":w<=720?"intermediate":"wide";const font=compact?15:w<=720?17:13;const add=(tag,a,txt)=>{const n=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(a))n.setAttribute(k,v);if(tag==="text")n.style.fontSize=font+"px";if(txt!==undefined)n.textContent=txt;svg.append(n);return n};return {svg,W,H,add}}
function rasterImage(s){const image=document.createElement("canvas");image.width=GRID.width;image.height=GRID.height;const ctx=image.getContext("2d"),pixels=raster(s),rgba=ctx.createImageData(GRID.width,GRID.height);for(let i=0;i<pixels.length;i++){rgba.data[i*4]=rgba.data[i*4+1]=rgba.data[i*4+2]=pixels[i];rgba.data[i*4+3]=255}ctx.putImageData(rgba,0,0);return image.toDataURL("image/png")}
function drawCharts(s,d=machine.diagnostic(s)){if(!s)return;
 {const {svg,W,add}=chart("panel-plot"),h=215,w=h*81/61,x=(W-w)/2,y=49;
  add("text",{x:W/2,y:25,"text-anchor":"middle"},"Synthetic etched chart*");
  add("image",{x,y,width:w,height:h,href:rasterImage(s),"image-rendering":"pixelated","data-raster":"original finite nominal integer formula"});
  add("rect",{x,y,width:w,height:h,fill:"none",stroke:"var(--rule)"});
  for(const m of d.markers){if(!m.inside)continue;const px=x+(m.u+.5)*w/81,py=y+(m.v+.5)*h/61;if(m.selectable)add("circle",{cx:px,cy:py,r:13,class:"marker-ring",stroke:m.id==="ETCH-A"?"var(--a)":"var(--b)","data-marker":m.id,"data-selected":String(m.id===s.selected)})}
  add("text",{x:W/2,y:287,"text-anchor":"middle",class:"caption"},"81 × 61 synthetic pixels · no camera");
  add("text",{x:W/2,y:308,"text-anchor":"middle",class:"caption"},d.selected?"Selected "+d.selected.id:"No marker selected");
  Object.assign(svg.dataset,{rasterWidth:"81",rasterHeight:"61",focus:String(s.focus),x:String(s.x),y:String(s.y),markers:JSON.stringify(d.markers),selected:String(s.selected)})}
 {const {svg,W,add}=chart("network-plot"),left=45,right=W-22,top=56,bottom=228,span=right-left,point=(f,b)=>[left+(f+20)*span/120,bottom-b*(bottom-top)/175];
  add("text",{x:W/2,y:25,"text-anchor":"middle"},"Authored marker brightness*");
  for(const v of [0,50,100,175]){const yy=point(0,v)[1];add("line",{x1:left,y1:yy,x2:right,y2:yy,class:"axis"});add("text",{x:left-6,y:yy+5,"text-anchor":"end"},String(v))}
  for(const f of [-20,0,40,80,100]){const xx=point(f,0)[0];add("line",{x1:xx,y1:bottom,x2:xx,y2:bottom+6,class:"axis"});add("text",{x:xx,y:bottom+24,"text-anchor":"middle"},String(f))}
  for(const m of MARKERS){const pts=[];for(let f=-20;f<=100;f+=10)pts.push(point(f,BRIGHTNESS[Math.abs(f-m.z)/10]));add("polyline",{points:pts.map(x=>x.join(",")).join(" "),class:m.id==="ETCH-A"?"trackA":"trackB","data-marker":m.id});const b=d.markers.find(v=>v.id===m.id).brightness,[x,y]=point(s.focus,b);add("circle",{cx:x,cy:y,r:4.5,fill:m.id==="ETCH-A"?"var(--a)":"var(--b)","data-current":m.id})}
  const sx=point(s.focus,0)[0];add("line",{x1:sx,y1:top,x2:sx,y2:bottom,class:"selectedTime"});
  add("text",{x:W/2,y:275,"text-anchor":"middle",class:"caption"},"Nominal plane · contrast is synthetic");
  add("text",{x:left,y:41,fill:"var(--a)"},"A");add("text",{x:left+30,y:41,fill:"var(--b)"},"B");
  add("text",{x:W/2,y:297,"text-anchor":"middle",class:"caption"},"No optical response or physical scale");
  Object.assign(svg.dataset,{focus:String(s.focus),brightness:JSON.stringify(d.markers.map(x=>[x.id,x.brightness])),selected:String(s.selected),scope:"authored integer brightness only"})}
 const tbody=$("branch-rows");tbody.replaceChildren();for(const v of d.markers){const tr=document.createElement("tr");tr.setAttribute("aria-current",String(v.id===s.selected));for(const x of [v.id,v.inside?v.u+", "+v.v:"Outside",v.brightness,v.selectable?"Eligible":"Not eligible"]){const td=document.createElement("td");td.textContent=x;tr.append(td)}tbody.append(tr)}
}
function updateDisabled(){const s=state(),w=known()&&!!session?.writable&&liveContext()&&mode==="refined"&&!consentPending;
 for(const b of byAct){b.disabled=!(w&&machine?.eligible(s,b.dataset.act,b.dataset.value??null,session.envelope.journal.length));b.setAttribute("aria-pressed",String(!!s&&((b.dataset.act==="focus"&&String(s.focus)===b.dataset.value)||(b.dataset.act==="pick"&&s.selected===b.dataset.value))))}
 const derived=known()&&session?.canExport&&liveContext();$("export-session").disabled=!(known()&&session?.canExport);$("export-report").disabled=!derived;$("export-forensic").disabled=!(session?.readableCorrupt&&session?.canExport);$("import-session").disabled=!(w&&session?.canImport);$("repair-session").disabled=!(session?.canRepair&&liveContext()&&!consentPending&&mode==="refined");for(const b of document.querySelectorAll("[data-mode],[data-view]")){b.disabled=!known()||!liveContext()||!!consentPending||!!xrSession;if(b.dataset.mode)b.setAttribute("aria-pressed",String(b.dataset.mode===mode));if(b.dataset.view)b.setAttribute("aria-pressed",String(b.dataset.view===view))}$("toggle-labels").disabled=!known()||!liveContext()||mode!=="refined"||!!consentPending||!!xrSession;$("toggle-labels").setAttribute("aria-pressed",String(labelsEnabled));$("xr").disabled=!known()||!liveContext()||!!consentPending||!navigator.xr}
function tag(){const p=$("part-tag");p.hidden=!known()||!liveContext()||!lastInput?.name;if(!p.hidden)p.textContent=lastInput.name}
function refresh(apply=true,verify=true){if(verify&&!observeRaw())return;const s=state();if(!s||!liveContext()){withdraw(session?.error||"Saved record or rendering unavailable",!!session?.storageBlocked,!!session?.readableCorrupt&&liveContext());return}canvas.style.visibility="visible";$("scene-unavailable").hidden=true;diagnostic=machine.diagnostic(s);
 $("focus-value").textContent=String(s.focus);$("x-value").textContent=String(s.x);$("y-value").textContent=String(s.y);$("selected-value").textContent=diagnostic.selected?.id??"None";$("pixel-value").textContent=diagnostic.selected?diagnostic.selected.pixel.join(", "):"None";$("revision").textContent=String(s.revision);$("inspection-name").textContent=lastInput?.name??"Select a visible surface";$("result-scope").textContent=diagnostic.reason==="no-visible-selectable-marker"?"No selectable marker in this nominal chart.":diagnostic.selected?"Inert marker "+diagnostic.selected.id+" · nominal coordinate "+[diagnostic.selected.nominalX,diagnostic.selected.nominalY,diagnostic.selected.nominalPlane].join(", ")+" · not measured.":"An eligible inert marker may be selected; no physical image.";$("journal-count").textContent=session.envelope.journal.length+" / "+JOURNAL_MAX+" events";
 const j=$("journal");j.replaceChildren();for(const row of session.envelope.journal){const li=document.createElement("li");li.textContent=row.seq+" · "+row.type+" · "+(row.payload??"—");j.append(li)}drawCharts(s,diagnostic);if(apply)rig.apply(s);tag();syncSourceLabels();updateDisabled();requestDraw()}
function act(type,p=null,origin="Trusted operator button",hit=null){if(!observedKnown()||!liveContext()||!session.writable||mode!=="refined"||consentPending){report("Refused: current inert chart authority unavailable");return false}try{const next=session.act(type,p);operatorEpoch++;pointerDown=null;lastInput={type,p,origin,seq:next.journal.length,bodyId:KEY_BODY,...(hit?{name:hit.name,sourceNode:hit.sourceNode,nodeIndex:hit.nodeIndex,primitive:hit.primitive,source:hit.source,action:hit.action,point:hit.point}:{})};refresh();report(origin+" · inert chart "+type+" · no instrument command");return true}catch(e){refresh();report("Refused: "+e.message);return false}}
// Passive, genuine projected source annotations only. The nearest visible
// original source must equal the named anchor; no ray proxy or extra draw.
const LABEL_VIEWS=Object.freeze({console:[["Focus_dial","* Plane dial",-36],["Stage_home_key","* Reset offsets",17]],chart:[["Etched_reference_coupon","* Etched coupon",-36]],objective:[["Objective_outer","* Schematic upper form",-36]],camera:[["Camera_shallow_fin_13","* Inert camera fins",-36]]});
function syncSourceLabels(){
 const layer=$("source-labels");layer.replaceChildren();if(!labelsEnabled||mode!=="refined"||!known()||!liveContext()||xrSession)return;
 const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;camera.updateMatrixWorld(true);
 for(const [name,label,dy] of LABEL_VIEWS[view]??[]){const target=rig.target(name);if(!target)continue;const ndc=target.clone().project(camera),x=(ndc.x+1)*r.width/2,y=(1-ndc.y)*r.height/2;if(Math.abs(ndc.x)>1||Math.abs(ndc.y)>1||ndc.z< -1||ndc.z>1)continue;
  if(document.elementFromPoint(r.left+x,r.top+y)!==canvas)continue;const h=rayAt(r.left+x,r.top+y);if(!h?.source||h.sourceNode!==name||h.origin!=="original-documentary-source")continue;
  const marker=document.createElement("i"),badge=document.createElement("span");marker.className="source-anchor";marker.style.left=x+"px";marker.style.top=y+"px";badge.className="source-badge";badge.textContent=label;badge.dataset.sourceNode=name;badge.dataset.anchorX=String(x);badge.dataset.anchorY=String(y);layer.append(marker,badge);
  const b=badge.getBoundingClientRect(),left=Math.max(3,Math.min(r.width-b.width-3,x+b.width*.08)),top=Math.max(3,Math.min(r.height-b.height-3,y+dy));badge.style.left=left+"px";badge.style.top=top+"px";
 }
}
function frame(){raf=0;if(!liveContext()||!observedKnown())return;controls.update();syncSourceLabels();renderer.render(scene,camera)}
function resize(){if(!liveContext()||xrSession)return;retireChangedPointerViewport();const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const p=renderer.getPixelRatio();if(canvas.width!==Math.floor(w*p)||canvas.height!==Math.floor(h*p))renderer.setSize(w,h,false);const span=camera.userData.width??VIEWS.whole.w,a=w/h;camera.left=-span/2;camera.right=span/2;camera.top=span/(2*a);camera.bottom=-span/(2*a);camera.updateProjectionMatrix();retireChangedPointerViewport();requestDraw()}
function setView(n){if(!observedKnown()||!liveContext()||consentPending||xrSession||!VIEWS[n])return;pointerDown=null;const q=VIEWS[n];view=n;camera.position.fromArray(q.p);controls.target.fromArray(q.t);camera.userData.width=q.w;camera.zoom=1;resize();controls.update();syncSourceLabels();updateDisabled();requestDraw()}
function setMode(n){if(!observedKnown()||!liveContext()||consentPending||xrSession||!["source","prior","refined"].includes(n))return;if(n!==mode){operatorEpoch++;lastInput=null}mode=n;rig.setMode(n);$("model-caption").textContent=n==="source"?"Exact stationary original documentary source; schematic chart read-only.":n==="prior"?"Distinct stationary historical model; rigid translation only, all 900 native floor marker instances retained. Dimensions differ; no installed equivalence.":"Exact original body; only the two authored dummy groups follow the schematic chart in this view.";refresh()}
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
 scene=new T.Scene();scene.background=new T.Color(0xe8dfce);camera=new T.OrthographicCamera(-.70,.70,.525,-.525,.00004,25);installTrustedOrbitPointerGate(canvas);controls=new OrbitControls(camera,canvas);installOrbitNativeCallbackGate(controls,canvas);controls.enableDamping=false;controls.minZoom=.35;controls.maxZoom=6;controls.addEventListener("change",requestDraw);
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
// Bind the pending click to the actual CSS rect, client/backing sizes and
// orthographic projection. An observed effective change retires the click
// immediately, even if the previous values subsequently return. Camera
// orientation is intentionally not bound: a tiny genuine same-surface
// gesture may move OrbitControls without changing the selected source.
function pointerViewport(){return [...pointerRect(),canvas.clientWidth,canvas.clientHeight,canvas.width,canvas.height,...camera.projectionMatrix.toArray()]}
function retireChangedPointerViewport(){if(pointerDown&&!samePointerRect(pointerDown.viewport,pointerViewport()))pointerDown=null}
function pointerSemantic(h){return h?{sourceNode:h.sourceNode,nodeIndex:h.nodeIndex,primitive:h.primitive,origin:h.origin,source:h.source===true,passive:h.passive===true,action:h.action,value:h.value??null,instance:h.instance??null}:null}
function samePointerSemantic(a,b){return a===null||b===null?a===b:Object.keys(a).every(k=>a[k]===b[k])}
function ownedPrimaryPointer(e,buttons){
 if(e?.isTrusted!==true||e.isPrimary!==true||e.button!==0||e.buttons!==buttons||!["mouse","touch","pen"].includes(e.pointerType)||!Number.isSafeInteger(e.pointerId)||e.target!==canvas||e.currentTarget!==canvas)return false;
 const [left,top,right,bottom,width,height]=pointerRect(),x=e.clientX,y=e.clientY;
 return Number.isFinite(x)&&Number.isFinite(y)&&width>0&&height>0&&x>=left&&x<right&&y>=top&&y<bottom&&document.elementFromPoint(x,y)===canvas;
}
function armPointer(e){
 if(e?.isTrusted!==true)return;pointerDown=null;
 if(ownedPrimaryPointer(e,1)&&observedKnown()&&liveContext()&&!consentPending&&!xrSession){try{const h=rayAt(e.clientX,e.clientY);pointerDown={x:e.clientX,y:e.clientY,id:e.pointerId,type:e.pointerType,epoch:operatorEpoch,mode,view,rect:pointerRect(),viewport:pointerViewport(),raw:session.exportCurrent(),hit:pointerSemantic(h)}}catch{pointerDown=null}}
}
function movePointer(e){
 const p=pointerDown;if(!p||e?.isTrusted!==true)return;
 if(e.isPrimary!==true||e.buttons!==1||e.pointerId!==p.id||e.pointerType!==p.type||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY)||Math.hypot(e.clientX-p.x,e.clientY-p.y)>4||e.target!==canvas||e.currentTarget!==canvas||document.elementFromPoint(e.clientX,e.clientY)!==canvas||!samePointerRect(p.rect,pointerRect())||!samePointerRect(p.viewport,pointerViewport()))pointerDown=null;
}
function cancelPointer(e){if(e?.isTrusted===true&&pointerDown&&e.pointerId===pointerDown.id)pointerDown=null}
function releasePointer(e){
 if(e?.isTrusted!==true)return;const p=pointerDown;pointerDown=null;
 if(!p||!ownedPrimaryPointer(e,0)||p.id!==e.pointerId||p.type!==e.pointerType||p.epoch!==operatorEpoch||p.mode!==mode||p.view!==view||!samePointerRect(p.rect,pointerRect())||!samePointerRect(p.viewport,pointerViewport())||Math.hypot(p.x-e.clientX,p.y-e.clientY)>4||!observedKnown()||!liveContext()||consentPending||xrSession)return;
 try{if(session.exportCurrent()!==p.raw)return;const h=rayAt(e.clientX,e.clientY);if(!samePointerSemantic(p.hit,pointerSemantic(h)))return;doHit(h,"Trusted native pointer")}catch{pointerDown=null}
}
function installPointerControls(){
 canvas.addEventListener("pointerdown",armPointer);canvas.addEventListener("pointermove",movePointer);canvas.addEventListener("pointerup",releasePointer);
 for(const name of ["pointercancel","lostpointercapture","pointerleave"])canvas.addEventListener(name,cancelPointer);
}
function rayAt(x,y){const r=canvas.getBoundingClientRect();if(!r.width||!r.height||x<r.left||x>r.right||y<r.top||y>r.bottom)return null;camera.updateMatrixWorld(true);const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height),camera);return rig.firstHit(ray)}
function doHit(h,origin){if(!observedKnown()||!liveContext())return false;if(!h){report("No visible documentary surface");return false}if(h.action!==null&&!h.passive&&h.source&&h.origin==="original-documentary-source"&&mode==="refined"&&Object.hasOwn(SOURCE_ACTIONS,h.sourceNode)&&SOURCE_ACTIONS[h.sourceNode]===h.action&&h.value===null)return act(h.action,h.value,origin,h);
 if(h.action!==null||!h.passive){report("No eligible original source surface");return false}lastInput={type:"inspect",origin,name:h.name,sourceNode:h.sourceNode,nodeIndex:h.nodeIndex,primitive:h.primitive,source:h.source,point:h.point,action:null};$("inspection-name").textContent=h.name;tag();report(origin+" · passive surface: "+h.name);return false}
function onLoss(e){if(!contextGate.accepted(e)||!renderer.getContext().isContextLost())return;e.preventDefault();observeRaw();session.lose();contextReady=false;operatorEpoch++;lastInput=null;pointerDown=null;diagnostic=null;closeConsent();withdraw(session.error||"Actual WebGL context lost; no operation")}
function onRestore(e){
 if(!contextGate.accepted(e)||renderer.getContext().isContextLost())return;contextReady=true;if(!observeRaw()||!session.restore()){withdraw(session.error||"Saved record unavailable",true);return}
 resize();refresh();report("Actual rendering context restored; saved virtual state inspected");
}
async function startXR(){
 if(!observedKnown()||!liveContext()||consentPending||xrSession||!navigator.xr)return;
 let x=null;try{const token={epoch:operatorEpoch,raw:session.exportCurrent()};const current=()=>observedKnown()&&liveContext()&&!consentPending&&token.epoch===operatorEpoch&&session.exportCurrent()===token.raw;
  x=await navigator.xr.requestSession("immersive-vr",{optionalFeatures:["local-floor"]});if(!current()){await x.end();return}xrSession=x;$("source-labels").replaceChildren();await renderer.xr.setSession(x);if(!current()){xrSession=null;await x.end();return}controls.enabled=false;const controllers=[];
  for(let i=0;i<2;i++){const c=renderer.xr.getController(i);scene.add(c);const listener=e=>{if(!e.isTrusted||!observedKnown()||!liveContext())return;c.updateMatrixWorld(true);const r=new T.Raycaster();r.ray.origin.setFromMatrixPosition(c.matrixWorld);r.ray.direction.set(0,0,-1).transformDirection(c.matrixWorld);doHit(rig.firstHit(r),"Trusted XR target ray")};c.addEventListener("selectend",listener);controllers.push([c,listener])}
  renderer.setAnimationLoop(ts=>{if(!liveContext()||!observedKnown())return;renderer.render(scene,camera)});
  x.addEventListener("end",()=>{for(const [c,l] of controllers){c.removeEventListener("selectend",l);scene.remove(c)}renderer.setAnimationLoop(null);xrSession=null;controls.enabled=true;resize();refresh()},{once:true});updateDisabled();
 }catch(e){if(x){try{await x.end()}catch{}if(xrSession===x)xrSession=null}controls.enabled=true;resize();updateDisabled();report("Immersive session unavailable: "+e.message)}
}
function download(bytes,name,type){const b=new Blob([bytes],{type}),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000)}
function exportFile(kind){try{if(!observeRaw())throw Error("Current saved record unavailable");const raw=session.exportCurrent();const send=(bytes,name,type,derived=false)=>{if(!observeRaw()||session.exportCurrent()!==raw||(derived&&!liveContext()))throw Error("Export authority changed");download(bytes,name,type)};
 if(kind==="forensic"){if(!session.readableCorrupt)throw Error("No readable damaged record");send(forensicBytes(raw),"10-05-damaged-raw.utf16le","application/octet-stream");return}
 if(!known())throw Error("Saved state unavailable");if(kind==="session"){send(raw,"10-05-inert-chart-journal.json","application/json");return}
 if(kind==="report"){if(!liveContext())throw Error("Rendering context unavailable");send(pretty(machine.diagnostic(state())),"10-05-inert-chart-report.json","application/json",true);return}
 throw Error("Unsupported inert chart export");
 }catch(e){refresh();report("Export refused: "+e.message)}}
function askConsent(title,message){if(consentPending)throw Error("Confirmation already pending");const d=$("consent-dialog");$("consent-title").textContent=title;$("consent-text").textContent=message;return new Promise(resolve=>{const t={done(ok){if(consentPending!==t)return;consentPending=null;if(d.open)d.close();updateDisabled();resolve(ok)}};consentPending=t;d.showModal();updateDisabled()})}
function chooseFile(repair=false){try{if(!observeRaw()||!liveContext()||consentPending||mode!=="refined")throw Error("Current station unavailable");const token=session.beginImport(repair);pendingPick={token,repair,epoch:operatorEpoch};const el=$("file-session");el.value="";el.click()}catch(e){refresh();report("Import refused: "+e.message)}}
async function chosen(e){
 const p=pendingPick;pendingPick=null;
 try{if(!e.isTrusted||!p||p.epoch!==operatorEpoch||!observeRaw()||!liveContext())throw Error("Untrusted or stale file selection");const file=e.target.files?.[0];if(!file)return;if(file.size>320000)throw Error("File exceeds canonical journal limit");
  const bytes=await file.arrayBuffer();if(p.epoch!==operatorEpoch||!observeRaw()||!liveContext())throw Error("Stale during file read");
  const raw=canonicalUTF8(bytes,file.size);
  const prepared=session.prepareImport(p.token,raw,{contextReady:()=>liveContext()&&p.epoch===operatorEpoch&&mode==="refined"});
  const ok=await askConsent(p.repair?"Explicit damaged record repair":"Replace current virtual journal","Replace the exact current record with this validated canonical inert chart journal? No instrument command or physical procedure.");
  if(!ok){report("Replacement canceled; record unchanged");return}
  if(!observeRaw()||p.epoch!==operatorEpoch||!liveContext()||mode!=="refined")throw Error("Stale after consent");
  session.commitImport(prepared,{confirmed:true,contextReady:()=>liveContext()&&p.epoch===operatorEpoch&&mode==="refined"});operatorEpoch++;lastInput=null;pointerDown=null;refresh();report("Exact canonical replacement committed; no instrument command.");
 }catch(err){refresh();report("Import refused: "+err.message)}finally{e.target.value=""}
}
function project(p){if(!p||!liveContext()||!observedKnown()||xrSession)return null;camera.updateMatrixWorld();const r=canvas.getBoundingClientRect(),q=p.clone().project(camera);return {ndc:q.toArray(),x:r.left+(q.x+1)*r.width/2,y:r.top+(1-q.y)*r.height/2}}
function sceneAudit(){if(!liveContext()||!observedKnown())return null;camera.updateMatrixWorld();const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),cw=canvas.clientWidth,ch=canvas.clientHeight;
 const annotationLabels=[...$("source-labels").querySelectorAll(".source-badge")].map(o=>{const r=o.getBoundingClientRect();return{sourceNode:o.dataset.sourceNode,legend:o.textContent,anchor:[Number(o.dataset.anchorX),Number(o.dataset.anchorY)],cssRect:[r.left,r.top,r.width,r.height],pointerEvents:getComputedStyle(o).pointerEvents}});const labels=rig.labels.map(o=>{const p=o.getWorldPosition(new T.Vector3()),n=p.clone().project(camera),a=o.localToWorld(new T.Vector3(0,-o.userData.labelHeight/2,0)).project(camera),b=o.localToWorld(new T.Vector3(0,o.userData.labelHeight/2,0)).project(camera);let visible=true;for(let q=o;q;q=q.parent)if(!q.visible)visible=false;return{name:o.name,legend:o.userData.legend,visible,ndc:n.toArray(),inkHeightCSS:Math.hypot((a.x-b.x)*cw/2,(a.y-b.y)*ch/2)*o.userData.inkFraction}});
 return {mode,view,background:scene.background.getHexString(),zoom:camera.zoom,left:camera.left,right:camera.right,top:camera.top,bottom:camera.bottom,position:camera.position.toArray(),target:controls.target.toArray(),projection:camera.projectionMatrix.toArray(),worldInverse:camera.matrixWorldInverse.toArray(),drawingBuffer:[canvas.width,canvas.height],renderer:{version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gl.RENDERER),unmaskedRenderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null},labels,annotationLabels,labelsEnabled,xr:!!xrSession}
}
const gate=fn=>{if(!observeRaw())return null;return fn()};
window.inertOpticalInspection=Object.freeze({get writable(){return !!(observeRaw()&&session.writable&&liveContext())},get leaseHeld(){return !!(observeRaw()&&session.leaseHeld)},get unknownSaved(){return !observeRaw()||!known()},get corrupt(){return !!(observeRaw()&&session.readableCorrupt)},get canRepair(){return !!(observeRaw()&&session.canRepair&&liveContext())},get busy(){return !!(observeRaw()&&known()&&consentPending)},snapshot:()=>gate(()=>known()?session.envelope:null),diagnostic:()=>gate(()=>known()&&liveContext()?machine.diagnostic(state()):null),sourceArchiveVerified:()=>gate(()=>known()&&liveContext()?true:null),checkpoint:()=>gate(()=>known()?{phase:state().phase,revision:state().revision}:null),metrics:()=>gate(()=>known()&&liveContext()?rig.metrics():null),scene:()=>gate(()=>known()&&liveContext()?sceneAudit():null),lastInput:()=>gate(()=>known()&&liveContext()?lastInput:null),target:n=>gate(()=>known()&&liveContext()?project(rig.target(n)):null),hit:(x,y)=>gate(()=>known()&&liveContext()?rayAt(x,y):null)});
for(const b of byAct)b.addEventListener("click",e=>{if(e.isTrusted)act(b.dataset.act,b.dataset.value??null,"Trusted operator button")});
for(const b of document.querySelectorAll("[data-view]"))b.addEventListener("click",e=>{if(e.isTrusted)setView(b.dataset.view)});
for(const b of document.querySelectorAll("[data-mode]"))b.addEventListener("click",e=>{if(e.isTrusted)setMode(b.dataset.mode)});
$("toggle-labels").addEventListener("click",e=>{if(e.isTrusted&&observedKnown()&&liveContext()&&mode==="refined"&&!consentPending&&!xrSession){labelsEnabled=!labelsEnabled;syncSourceLabels();updateDisabled()}});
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
 const [original,source,fixture,interaction,plan,gzip]=await Promise.all([verified(base+"slicescope-optical.glb",SOURCE.model,requireStartup),verified(base+"optics.mjs",SOURCE.solver,requireStartup),verified(base+"example-capture.json",SOURCE.archive,requireStartup),verified(base+"vr-station.json",SOURCE.interactions,requireStartup),verified(base+"reference-plan.json",SOURCE.plan,requireStartup),verified("/simulations/crystal-palace/working-models/10-05.glb.gz",SOURCE.installed,requireStartup)]);requireStartup();
 // Original solver, archived data and old interaction contract are pinned
 // as independent pinned bytes only. The new fixed discrete teaching arithmetic was independently compared to the supplied module; no runtime original float is executed or treated as saved authority.
 if(original.byteLength!==36984||source.byteLength!==3474||fixture.byteLength!==720||interaction.byteLength!==1524||plan.byteLength!==759)throw Error("Pinned documentary source lengths changed");
 const installed=await new Response(new Blob([gzip]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();requireStartup();const installedHash=await digest(installed);requireStartup();if(installedHash!==SOURCE.installedDecoded)throw Error("Historical decompressed body digest mismatch");
 machine=makeStation();requireStartup();await document.fonts.load('600 42px "BTS Gothic"');requireStartup();await document.fonts.ready;requireStartup();
 session=storeSession(machine,storage);requireStartup();if(session.storageBlocked){retireStartup(session.error,session.storageDenied);return}
 setupScene(original,installed);requireStartup();
 if(!await bindLease())return;requireStartup();
 bootComplete=true;
 if(!observeRaw()||!known()){withdraw(session.error||"Saved record unavailable",session.storageBlocked,!!session.readableCorrupt&&liveContext());return}
 setView("whole");theme(document.documentElement.dataset.theme==="dark"?"dark":"light");refresh();report("Verified original and distinct historical documentary bodies; authored inert chart ready. No instrument operation.")
 }catch(e){if(departed||bootInvalidated)return;sourceReady=false;contextReady=false;report("Source refused: "+e.message);withdraw("Inspection unavailable: "+e.message,true)}}
updateDisabled();if(!bootInvalidated&&!departed){withdraw("Loading verified source…");init()}
