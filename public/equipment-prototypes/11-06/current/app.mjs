import * as T from "/vendor/three/three.module.js";
import {OrbitControls} from "/vendor/three/OrbitControls.js";
import {DEVICE,SOURCE,KEY_BODY,JOURNAL_MAX,makeStation,GRID,MOUNTS,PRESETS,center,cellToken,parseCell} from "./state.mjs";
import {KEY,digest,verified,forensicBytes,canonicalUTF8,storeSession,acquireLease,installContextGate} from "./session.mjs";
import {buildRig,VIEWS,SOURCE_ACTIONS} from "./rig.mjs";
import {guardOrbitCanvas,bindOrbitPointerOwnership} from "./pointer.mjs";
const $=id=>document.getElementById(id),canvas=$("instrument"),byAct=[...document.querySelectorAll("[data-act]")],readonlyIds=["active-value","cell-value","distance-value","gap-value","overlap-value","revision","journal-count","inspection-name"],pretty=x=>JSON.stringify(x,null,2)+"\n";
let localArea=null,sessionArea=null,storage=null,bootInvalidated=false,bootRawKnown=false,bootRaw=null,bootComplete=false,bootFailure="",session=null,machine=null,rig=null,renderer=null,scene=null,camera=null,controls=null,contextGate=null,contextReady=false,departed=false,mode="refined",view="whole",operatorEpoch=0,lastInput=null,raf=0,pointerDown=null,diagnostic=null,releaseLease=()=>{},pendingPick=null,consentPending=null,xrSession=null,ground=null,grid=null,sourceReady=false,withdrawing=false,labelsEnabled=true;
const base="/equipment/11-06/",known=()=>bootComplete&&!!session&&!session.unknown&&!session.storageBlocked,liveContext=()=>bootComplete&&sourceReady&&contextReady&&!departed&&!bootInvalidated&&!!renderer&&!renderer.getContext().isContextLost(),state=()=>known()?session.envelope.state:null;
function report(s){$("event").textContent=s}
function releaseOwned(){const old=releaseLease;releaseLease=()=>{};old()}
function closeConsent(){if(consentPending)consentPending.done(false);pendingPick=null}
function clearOutput(){for(const id of readonlyIds)$(id).textContent="Unavailable";$("field-col").value="";$("field-row").value="";for(const id of ["panel-plot","network-plot"]){const o=$(id);o.replaceChildren();for(const k of Object.keys(o.dataset))delete o.dataset[k]}$("branch-rows").replaceChildren();$("part-tag").hidden=true;$("source-labels").replaceChildren();$("journal").replaceChildren();$("result-scope").textContent="No saved state available.";$("event").textContent="Inspection unavailable."}
function withdraw(message,release=false,keepRepair=false){if(withdrawing)return;withdrawing=true;try{if(message)$("authority").textContent=message;lastInput=null;pointerDown=null;diagnostic=null;if(!keepRepair||release){operatorEpoch++;closeConsent()}rig?.apply(null);canvas.style.visibility="hidden";$("scene-unavailable").hidden=false;clearOutput();if(release)releaseOwned();updateDisabled()}finally{withdrawing=false}}
function observeRaw(){
 if(!bootComplete||!session||departed||bootInvalidated)return false;
 if(session.storageBlocked){withdraw(session.error,true);return false}
 if(!session.verifyCurrent()){withdraw(session.error||"Saved record unavailable",true);return false}
 return true;
}
function observedKnown(){if(!observeRaw())return false;if(!known()){withdraw(session.error||"Saved record unavailable",false,!!session.readableCorrupt&&liveContext());return false}return true}
function requestDraw(){if(!liveContext())return false;if(xrSession||raf)return true;if(!known())return false;raf=requestAnimationFrame(frame);return true}
function theme(next){
 if(!["light","dark"].includes(next))return;pointerDown=null;operatorEpoch++;document.documentElement.dataset.theme=next;$("theme").textContent=next==="light"?"Dark appearance":"Light appearance";
 if(scene){const light=next==="light";scene.background.set(light?0xe8dfce:0x302f2d);ground.material.color.set(light?0xe8dfce:0x302f2d);for(const m of Array.isArray(grid.material)?grid.material:[grid.material])m.color.set(light?0xb9ad99:0x756959)}
 if(known()&&observedKnown()&&liveContext())drawCharts(state());requestDraw();window.dispatchEvent(new Event("bts:themechange"));
}
const svgNS="http://www.w3.org/2000/svg";
const rounded=v=>v===null?"Unavailable":String(Math.round(v*1000)/1000);
const distanceText=v=>v===null?"Not defined":rounded(v)+" mm";
function chart(id){const svg=$(id),w=svg.getBoundingClientRect().width,compact=w<=540,W=compact?360:720,H=id==="panel-plot"?388:344;svg.replaceChildren();svg.setAttribute("viewBox","0 0 "+W+" "+H);svg.dataset.presentation=compact?"compact":w<=720?"intermediate":"wide";const font=compact?15:w<=720?17:14;const add=(tag,a,txt)=>{const n=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(a))n.setAttribute(k,v);if(tag==="text")n.style.fontSize=font+"px";if(txt!==undefined)n.textContent=txt;svg.append(n);return n};return {svg,W,H,add}}
function formToken(){try{return cellToken({col:$("field-col").valueAsNumber,row:$("field-row").valueAsNumber})}catch{return null}}
function drawCharts(s,d=machine.diagnostic(s)){if(!s)return;const r=d.report;
 // A passive symbolic diagram of the exact original nominal mathematical
 // lattice, not an optical train or a physical clearance estimate.
 {const {svg,W,add}=chart("panel-plot"),scale=Math.min((W-72)/960,266/810),cx=W/2,cy=181,X=x=>cx+x*scale,Y=z=>cy+z*scale;
  add("text",{x:W/2,y:24,"text-anchor":"middle"},"Nominal lattice · dry footprints*");
  add("rect",{x:X(-450),y:Y(-375),width:900*scale,height:750*scale,class:"board"});
  for(let row=0;row<GRID.rows;row++)for(let col=0;col<GRID.columns;col++){const p=center({col,row});add("circle",{cx:X(p.x),cy:Y(p.z),r:.72,class:"lattice-dot","data-cell":col+","+row})}
  const bounds={};for(const id of ["A","B"]){const p=center(s.pos[id]),m=MOUNTS[id],x=p.x-m.width/2,z=p.z-m.depth/2;bounds[id]={x,z,right:x+m.width,bottom:z+m.depth};add("rect",{x:X(x),y:Y(z),width:m.width*scale,height:m.depth*scale,class:"prop"+id,"data-mount":id,"data-active":String(s.active===id)})}
  const a=bounds.A,b=bounds.B,x=Math.max(a.x,b.x),z=Math.max(a.z,b.z),w=Math.min(a.right,b.right)-x,h=Math.min(a.bottom,b.bottom)-z;if(w>0&&h>0)add("rect",{x:X(x),y:Y(z),width:w*scale,height:h*scale,class:"intersection","data-ideal-overlap":"true"});
  add("text",{x:W/2,y:329,"text-anchor":"middle",class:"caption"},"36 × 30 nominal cells · 25 mm pitch*");
  add("text",{x:W/2-63,y:354,"text-anchor":"middle",class:"legend-a"},"A · brass");add("text",{x:W/2+63,y:354,"text-anchor":"middle",class:"legend-b"},"B · teal");
  add("text",{x:W/2,y:377,"text-anchor":"middle",class:"caption"},"Read-only symbolic plan");
  Object.assign(svg.dataset,{columns:"36",rows:"30",pitch:"25",scale:String(scale),active:s.active,cellA:cellToken(s.pos.A),cellB:cellToken(s.pos.B),scope:"authored dry geometric envelope only"})}
 {const {svg,W,add}=chart("network-plot"),l=29,right=W-29,span=right-l;
  add("text",{x:W/2,y:24,"text-anchor":"middle"},"Ideal envelope comparison*");
  function bar(label,txt,v,limit,y,cls){add("text",{x:l,y},label);add("text",{x:right,y,"text-anchor":"end"},txt);add("rect",{x:l,y:y+8,width:span,height:14,fill:"none",stroke:"var(--rule)"});if(v!==null)add("rect",{x:l,y:y+8,width:span*v/limit,height:14,class:cls})}
  bar("Center distance",distanceText(r.centerDistanceMm),r.centerDistanceMm,1200,58,"lengthbar");
  bar("Edge gap",distanceText(r.edgeGapMm),r.edgeGapMm,1200,106,"gapbar");
  for(const k of [0,400,800,1200]){const x=l+k/1200*span;add("line",{x1:x,y1:135,x2:x,y2:141,class:"axis"});add("text",{x,y:157,"text-anchor":k===0?"start":k===1200?"end":"middle"},String(k))}
  add("text",{x:W/2,y:180,"text-anchor":"middle",class:"caption"},"Nominal length (mm)*");
  add("line",{x1:l,y1:194,x2:right,y2:194,class:"axis"});
  bar("Volume intersection",rounded(r.overlapMm3)+" mm³",r.overlapMm3,105000,224,"volumebar");
  for(const k of [0,35000,70000,105000]){const x=l+k/105000*span;add("line",{x1:x,y1:254,x2:x,y2:260,class:"axis"});add("text",{x,y:280,"text-anchor":k===0?"start":k===105000?"end":"middle"},String(k/1000)+"k")}
  add("text",{x:W/2,y:306,"text-anchor":"middle",class:"caption"},"Ideal intersection (mm³)*");
  add("text",{x:W/2,y:330,"text-anchor":"middle",class:"caption"},"Not a physical clearance result");
  Object.assign(svg.dataset,{centerDistanceMm:String(r.centerDistanceMm),edgeGapMm:String(r.edgeGapMm),overlapMm3:String(r.overlapMm3),lengthScale:"0,1200",volumeScale:"0,105000",scope:"exact original runtime report; nonauthoritative"})}
 const tbody=$("branch-rows");tbody.replaceChildren();for(const id of ["A","B"]){const v=r.mounts[id],ov=r["overhang"+id],over=Object.entries(ov).filter(([,k])=>k>0).map(([k,v])=>k+" "+rounded(v)).join(" · ")||"None",tr=document.createElement("tr");tr.setAttribute("aria-current",String(id===s.active));for(const x of [id,cellToken(s.pos[id]),rounded(v.center.x)+", "+rounded(v.center.z),v.size.width+" × "+v.size.depth+" × "+v.size.height,over]){const td=document.createElement("td");td.textContent=x;tr.append(td)}tbody.append(tr)}
}
function updateDisabled(){const s=state(),w=known()&&!!session?.writable&&liveContext()&&mode==="refined"&&!consentPending;
 for(const b of byAct){b.disabled=!(w&&machine?.eligible(s,b.dataset.act,b.dataset.value??null,session.envelope.journal.length));b.setAttribute("aria-pressed",String(!!s&&b.dataset.act==="select"&&s.active===b.dataset.value))}
 const draft=formToken();for(const id of ["field-col","field-row"])$(id).disabled=!w;$("place-cell").disabled=!(w&&draft!==null&&machine?.eligible(s,"place",draft,session.envelope.journal.length));
 const derived=known()&&session?.canExport&&liveContext();$("export-session").disabled=!(known()&&session?.canExport);$("export-report").disabled=!derived;$("export-forensic").disabled=!(session?.readableCorrupt&&session?.canExport);$("import-session").disabled=!(w&&session?.canImport);$("repair-session").disabled=!(session?.canRepair&&liveContext()&&!consentPending&&mode==="refined");for(const b of document.querySelectorAll("[data-mode],[data-view]")){b.disabled=!known()||!liveContext()||!!consentPending;if(b.dataset.mode)b.setAttribute("aria-pressed",String(b.dataset.mode===mode));if(b.dataset.view)b.setAttribute("aria-pressed",String(b.dataset.view===view))}$("toggle-labels").disabled=!known()||!liveContext()||mode!=="refined"||!!consentPending;$("toggle-labels").setAttribute("aria-pressed",String(labelsEnabled))}

function tag(){const p=$("part-tag");p.hidden=!known()||!liveContext()||!lastInput?.name;if(!p.hidden)p.textContent=lastInput.name}
function refresh(apply=true,verify=true){if(verify&&!observeRaw())return;const s=state();if(!s||!liveContext()){withdraw(session?.error||"Saved record or rendering unavailable",!!session?.storageBlocked,!!session?.readableCorrupt&&liveContext());return}canvas.style.visibility="visible";$("scene-unavailable").hidden=true;diagnostic=machine.diagnostic(s);const r=diagnostic.report;
 $("active-value").textContent=s.active;$("cell-value").textContent=cellToken(s.pos[s.active]);$("distance-value").textContent=distanceText(r.centerDistanceMm);$("gap-value").textContent=distanceText(r.edgeGapMm);$("overlap-value").textContent=rounded(r.overlapMm3)+" mm³";$("revision").textContent=String(s.revision);$("field-col").value=String(s.pos[s.active].col);$("field-row").value=String(s.pos[s.active].row);$("inspection-name").textContent=lastInput?.name??"Select a visible surface";$("result-scope").textContent=({clear:"Separate ideal rectangles; no mathematical intersection.",touching:"Ideal rectangles touch without positive volume intersection.",overhang:"Authored ideal footprint exceeds the nominal board outline.",collision:"Hypothetical ideal rectangular envelopes intersect; not a physical placement."})[r.status]+" Report reflects the saved virtual input, even while viewing a stationary comparator.";$("journal-count").textContent=session.envelope.journal.length+" / "+JOURNAL_MAX+" events";
 const j=$("journal");j.replaceChildren();for(const row of session.envelope.journal){const li=document.createElement("li");li.textContent=row.seq+" · "+row.type+" · "+(row.payload??"—");j.append(li)}drawCharts(s,diagnostic);if(apply)rig.apply(s);tag();syncSourceLabels();updateDisabled();return requestDraw()}
function act(type,p=null,origin="Trusted operator button",hit=null){if(!observedKnown()||!liveContext()||!session.writable||mode!=="refined"||consentPending){report("Refused: current dry placement authority unavailable");return false}try{const next=session.act(type,p);operatorEpoch++;pointerDown=null;lastInput={type,p,origin,seq:next.journal.length,bodyId:KEY_BODY,...(hit?{name:hit.name,sourceNode:hit.sourceNode,nodeIndex:hit.nodeIndex,primitive:hit.primitive,source:hit.source,action:hit.action,point:hit.point}:{})};refresh();report(origin+" · virtual dry input "+type+" · no physical action");return true}catch(e){refresh();report("Refused: "+e.message);return false}}

// Passive, genuine projected source annotations only. The nearest visible
// original source must equal the named anchor; no ray proxy or extra draw.
const LABEL_VIEWS=Object.freeze({anchors:[["mount_A","* Dry prop A",-36],["mount_B","* Dry prop B",17]],top:[["breadboard","* Nominal lattice",-36]],recess:[["breadboard","* Recess floor",-36,[33,27]]],panel:[["inactive_panel","* Inactive faceplate",-36]],casters:[["casters","* Fixed caster silhouette",-36,null,[.4990769520578709,.0360554763642148,.44276388208986256]]]});
function syncSourceLabels(){
 const layer=$("source-labels");layer.replaceChildren();if(!labelsEnabled||mode!=="refined"||!known()||!liveContext())return;
 const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;camera.updateMatrixWorld(true);
 for(const [name,label,dy,cell,anchor] of LABEL_VIEWS[view]??[]){const target=cell?rig.targetCell(...cell):anchor?new T.Vector3(...anchor):rig.target(name);if(!target)continue;const ndc=target.clone().project(camera),x=(ndc.x+1)*r.width/2,y=(1-ndc.y)*r.height/2;if(Math.abs(ndc.x)>1||Math.abs(ndc.y)>1||ndc.z< -1||ndc.z>1)continue;
  if(document.elementFromPoint(r.left+x,r.top+y)!==canvas)continue;const h=rayAt(r.left+x,r.top+y);if(!h?.source||h.sourceNode!==name||h.origin!=="original-documentary-source")continue;
  const marker=document.createElement("i"),badge=document.createElement("span");marker.className="source-anchor";marker.style.left=x+"px";marker.style.top=y+"px";badge.className="source-badge";badge.textContent=label;badge.dataset.sourceNode=name;badge.dataset.anchorX=String(x);badge.dataset.anchorY=String(y);layer.append(marker,badge);
  const b=badge.getBoundingClientRect(),left=Math.max(3,Math.min(r.width-b.width-3,x+b.width*.08)),top=Math.max(3,Math.min(r.height-b.height-3,y+dy));badge.style.left=left+"px";badge.style.top=top+"px";
 }
}

function frame(){raf=0;if(!liveContext()||!observedKnown())return;controls.update();syncSourceLabels();renderer.render(scene,camera)}
function resize(){if(!liveContext()||xrSession)return;retireChangedPointerViewport();const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const p=renderer.getPixelRatio();if(canvas.width!==Math.floor(w*p)||canvas.height!==Math.floor(h*p))renderer.setSize(w,h,false);const span=camera.userData.width??VIEWS.whole.w,a=w/h;camera.left=-span/2;camera.right=span/2;camera.top=span/(2*a);camera.bottom=-span/(2*a);camera.updateProjectionMatrix();retireChangedPointerViewport();requestDraw()}
function setView(n){if(!observedKnown()||!liveContext()||consentPending||xrSession||!VIEWS[n])return;pointerDown=null;operatorEpoch++;const q=VIEWS[n];view=n;camera.position.fromArray(q.p);controls.target.fromArray(q.t);camera.userData.width=q.w;camera.zoom=1;resize();controls.update();syncSourceLabels();updateDisabled();requestDraw()}
function setMode(n){if(!observedKnown()||!liveContext()||consentPending||!["source","prior","refined"].includes(n))return;pointerDown=null;operatorEpoch++;if(n!==mode)lastInput=null;mode=n;rig.setMode(n);$("model-caption").textContent=n==="source"?"Exact stationary original documentary source; saved mathematical placement read-only.":n==="prior"?"Distinct stationary historical documentary source; rigid z translation only, raw matrices intact, no installed equivalence.":"Exact original documentary desk; only the two authored dry props follow discrete virtual placement. No physical motion or placement path.";refresh()}
function guardAttachedRenderer(instance){
 const underlying=instance.render;let drawing=false;
 instance.render=function(requestScene,requestCamera){
  if(this!==instance||drawing||requestScene!==scene||requestCamera!==camera||!liveContext()||!observedKnown())return false;
  drawing=true;try{return underlying.call(instance,requestScene,requestCamera)}finally{drawing=false}
 }
}
function setupScene(original,installed){
 contextGate=installContextGate(canvas,()=>renderer?.getContext());
 renderer=new T.WebGLRenderer({canvas,antialias:true});guardAttachedRenderer(renderer);renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
 scene=new T.Scene();scene.background=new T.Color(0xe8dfce);camera=new T.OrthographicCamera(-.975,.975,.73125,-.73125,.00004,25);guardOrbitCanvas(canvas);controls=new OrbitControls(camera,canvas);bindOrbitPointerOwnership(controls,canvas,document);controls.enableDamping=false;controls.minZoom=.35;controls.maxZoom=6;controls.addEventListener("change",requestDraw);
 scene.add(new T.HemisphereLight(0xfff5e6,0x7f8078,2.0));const key=new T.DirectionalLight(0xfff1df,2.8);key.position.set(-2,3,3);scene.add(key);const fill=new T.DirectionalLight(0xe7eef4,1.2);fill.position.set(2,2,-2);scene.add(fill);
 ground=new T.Mesh(new T.PlaneGeometry(12,12),new T.MeshBasicMaterial({color:0xe8dfce}));ground.rotation.x=-Math.PI/2;ground.position.y=-.0042;scene.add(ground);grid=new T.GridHelper(1.60,64,0xb9ad99,0xb9ad99);grid.position.y=-.00415;scene.add(grid);
 rig=buildRig(T,original,installed,machine.snapPoint);scene.add(rig.root);contextReady=true;sourceReady=true;
 canvas.addEventListener("webglcontextlost",onLoss);canvas.addEventListener("webglcontextrestored",onRestore);
 new ResizeObserver(resize).observe(canvas);window.addEventListener("scroll",retireChangedPointerViewport,{capture:true,passive:true});window.addEventListener("resize",retireChangedPointerViewport,{passive:true});const cr=new ResizeObserver(()=>{if(liveContext()&&observedKnown())drawCharts(state())});for(const id of ["panel-plot","network-plot"])cr.observe($(id));
 installPointerControls();
}
// Exact per-instance original vendor gate and compatible modality admission
// are installed above before any source press. No global vendor suppressor.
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
 if(e?.isTrusted!==true||e.target!==canvas||e.currentTarget!==canvas||!Number.isSafeInteger(e.pointerId)||!["mouse","touch","pen"].includes(e.pointerType)||pointerDown&&(e.pointerId!==pointerDown.id||e.pointerType!==pointerDown.type))return;pointerDown=null;
 if(ownedPrimaryPointer(e,1)&&observedKnown()&&liveContext()&&!consentPending&&!xrSession){try{const h=rayAt(e.clientX,e.clientY);pointerDown={x:e.clientX,y:e.clientY,id:e.pointerId,type:e.pointerType,epoch:operatorEpoch,mode,view,rect:pointerRect(),viewport:pointerViewport(),raw:session.exportCurrent(),hit:pointerSemantic(h)}}catch{pointerDown=null}}
}
function movePointer(e){
 const p=pointerDown;if(!p||e?.isTrusted!==true||e.pointerId!==p.id||e.pointerType!==p.type)return;
 if(e.isPrimary!==true||e.buttons!==1||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY)||Math.hypot(e.clientX-p.x,e.clientY-p.y)>4||e.target!==canvas||e.currentTarget!==canvas||document.elementFromPoint(e.clientX,e.clientY)!==canvas||!samePointerRect(p.rect,pointerRect())||!samePointerRect(p.viewport,pointerViewport()))pointerDown=null;
}
function cancelPointer(e){if(e?.isTrusted===true&&e.target===canvas&&e.currentTarget===canvas&&pointerDown&&e.pointerId===pointerDown.id&&e.pointerType===pointerDown.type)pointerDown=null}
function releasePointer(e){
 if(e?.isTrusted!==true)return;const p=pointerDown;if(!p||e.pointerId!==p.id||e.pointerType!==p.type)return;pointerDown=null;
 if(!p||!ownedPrimaryPointer(e,0)||p.id!==e.pointerId||p.type!==e.pointerType||p.epoch!==operatorEpoch||p.mode!==mode||p.view!==view||!samePointerRect(p.rect,pointerRect())||!samePointerRect(p.viewport,pointerViewport())||Math.hypot(p.x-e.clientX,p.y-e.clientY)>4||!observedKnown()||!liveContext()||consentPending||xrSession)return;
 try{if(session.exportCurrent()!==p.raw)return;const h=rayAt(e.clientX,e.clientY);if(!samePointerSemantic(p.hit,pointerSemantic(h)))return;doHit(h,"Trusted native pointer")}catch{pointerDown=null}
}
function installPointerControls(){
 canvas.addEventListener("pointerdown",armPointer);canvas.addEventListener("pointermove",movePointer);canvas.addEventListener("pointerup",releasePointer);
 for(const name of ["pointercancel","lostpointercapture","pointerleave"])canvas.addEventListener(name,cancelPointer);
}
function rayAt(x,y){const r=canvas.getBoundingClientRect();if(!r.width||!r.height||x<r.left||x>=r.right||y<r.top||y>=r.bottom)return null;camera.updateMatrixWorld(true);const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height),camera);return rig.firstHit(ray)}
function doHit(h,origin){if(!observedKnown()||!liveContext())return false;if(!h){report("No visible documentary surface");return false}if(h.action!==null&&!h.passive&&h.source&&h.origin==="original-documentary-source"&&mode==="refined"&&Object.hasOwn(SOURCE_ACTIONS,h.sourceNode)&&SOURCE_ACTIONS[h.sourceNode]===h.action){try{if(h.action==="select"&&h.value!==h.sourceNode.at(-1))throw Error("Wrong original prop");if(h.action==="place"&&cellToken(parseCell(h.value))!==h.value)throw Error("Wrong nominal cell");return act(h.action,h.value,origin,h)}catch(e){report("Refused: "+e.message);return false}}
 if(h.action!==null||!h.passive){report("No eligible original source surface");return false}lastInput={type:"inspect",origin,name:h.name,sourceNode:h.sourceNode,nodeIndex:h.nodeIndex,primitive:h.primitive,source:h.source,point:h.point,action:null};$("inspection-name").textContent=h.name;tag();report(origin+" · passive surface: "+h.name);return false}
function onLoss(e){if(!contextGate.accepted(e)||!renderer.getContext().isContextLost())return;e.preventDefault();observeRaw();session.lose();contextReady=false;operatorEpoch++;lastInput=null;pointerDown=null;diagnostic=null;closeConsent();withdraw(session.error||"Actual WebGL context lost; no operation")}
function onRestore(e){
 if(!contextGate.accepted(e)||renderer.getContext().isContextLost())return;contextReady=true;if(!observeRaw()||!session.restore()){withdraw(session.error||"Saved record unavailable",true);return}
 resize();
 // Reuse the existing refresh/raw/live-render admission. A failed or late
 // retired refresh must not overwrite its exact withdrawal/fault status.
 if(!refresh()||!bootComplete||!sourceReady||!contextReady||departed||bootInvalidated||!known()||!session.leaseEligible)return;
 const authority=$("authority");authority.textContent=session.error||(session.writable&&session.leaseHeld?"Exclusive writer lease":session.leaseHeld?"Inspection only; writer authority unavailable":authority.textContent==="Writer released"?"Writer released":"Inspection only; no writer lease");
 report("Actual rendering context restored; saved virtual state inspected");
}
// No new XR execution admitted in this standalone documentary candidate;
 // the existing original route keeps its separately labeled optional XR.
function download(bytes,name,type){const b=new Blob([bytes],{type}),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000)}
function exportFile(kind){try{if(!observeRaw())throw Error("Current saved record unavailable");const raw=session.exportCurrent();const send=(bytes,name,type,derived=false)=>{if(!observeRaw()||session.exportCurrent()!==raw||(derived&&!liveContext()))throw Error("Export authority changed");download(bytes,name,type)};
 if(kind==="forensic"){if(!session.readableCorrupt)throw Error("No readable damaged record");send(forensicBytes(raw),"11-06-damaged-raw.utf16le","application/octet-stream");return}
 if(!known())throw Error("Saved state unavailable");if(kind==="session"){send(raw,"11-06-dry-placement-journal.json","application/json");return}
 if(kind==="report"){if(!liveContext())throw Error("Rendering context unavailable");send(pretty(machine.diagnostic(state())),"11-06-dry-envelope-report.json","application/json",true);return}
 throw Error("Unsupported dry placement export");
 }catch(e){refresh();report("Export refused: "+e.message)}}
function askConsent(title,message){if(consentPending)throw Error("Confirmation already pending");const d=$("consent-dialog");$("consent-title").textContent=title;$("consent-text").textContent=message;return new Promise(resolve=>{const t={done(ok){if(consentPending!==t)return;consentPending=null;if(d.open)d.close();updateDisabled();resolve(ok)}};consentPending=t;d.showModal();updateDisabled()})}
function chooseFile(repair=false){try{if(!observeRaw()||!liveContext()||consentPending||mode!=="refined")throw Error("Current station unavailable");const token=session.beginImport(repair);pendingPick={token,repair,epoch:operatorEpoch};const el=$("file-session");el.value="";el.click()}catch(e){refresh();report("Import refused: "+e.message)}}
async function chosen(e){
 // A foreign or synthetic change must not consume the pending genuine
 // chooser, examine its File, observe storage, or reset its input.
 const input=$("file-session");if(e?.isTrusted!==true||e.target!==input||e.currentTarget!==input)return;
 const p=pendingPick;pendingPick=null;
 try{if(!p||p.epoch!==operatorEpoch||!observeRaw()||!liveContext())throw Error("Stale file selection");const file=input.files?.[0];if(!file)return;if(file.size>320000)throw Error("File exceeds canonical journal limit");
  const bytes=await file.arrayBuffer();if(p.epoch!==operatorEpoch||!observeRaw()||!liveContext())throw Error("Stale during file read");
  const raw=canonicalUTF8(bytes,file.size);
  const prepared=session.prepareImport(p.token,raw,{contextReady:()=>liveContext()&&p.epoch===operatorEpoch&&mode==="refined"});
  const ok=await askConsent(p.repair?"Explicit damaged record repair":"Replace current virtual journal","Replace the exact current record with this validated canonical dry placement journal? No physical operation or equipment command.");
  if(!ok){report("Replacement canceled; record unchanged");return}
  if(!observeRaw()||p.epoch!==operatorEpoch||!liveContext()||mode!=="refined")throw Error("Stale after consent");
  session.commitImport(prepared,{confirmed:true,contextReady:()=>liveContext()&&p.epoch===operatorEpoch&&mode==="refined"});operatorEpoch++;lastInput=null;pointerDown=null;refresh();report("Exact canonical dry input replacement committed; no physical action.");
 }catch(err){refresh();report("Import refused: "+err.message)}finally{input.value=""}
}
function project(p){if(!p||!liveContext()||!observedKnown()||xrSession)return null;camera.updateMatrixWorld();const r=canvas.getBoundingClientRect(),q=p.clone().project(camera);return {ndc:q.toArray(),x:r.left+(q.x+1)*r.width/2,y:r.top+(1-q.y)*r.height/2}}
function sceneAudit(){if(!liveContext()||!observedKnown())return null;camera.updateMatrixWorld();const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),cw=canvas.clientWidth,ch=canvas.clientHeight;
 const annotationLabels=[...$("source-labels").querySelectorAll(".source-badge")].map(o=>{const r=o.getBoundingClientRect();return{sourceNode:o.dataset.sourceNode,legend:o.textContent,anchor:[Number(o.dataset.anchorX),Number(o.dataset.anchorY)],cssRect:[r.left,r.top,r.width,r.height],pointerEvents:getComputedStyle(o).pointerEvents}});const labels=rig.labels.map(o=>{const p=o.getWorldPosition(new T.Vector3()),n=p.clone().project(camera),a=o.localToWorld(new T.Vector3(0,-o.userData.labelHeight/2,0)).project(camera),b=o.localToWorld(new T.Vector3(0,o.userData.labelHeight/2,0)).project(camera);let visible=true;for(let q=o;q;q=q.parent)if(!q.visible)visible=false;return{name:o.name,legend:o.userData.legend,visible,ndc:n.toArray(),inkHeightCSS:Math.hypot((a.x-b.x)*cw/2,(a.y-b.y)*ch/2)*o.userData.inkFraction}});
 return {mode,view,background:scene.background.getHexString(),zoom:camera.zoom,left:camera.left,right:camera.right,top:camera.top,bottom:camera.bottom,position:camera.position.toArray(),target:controls.target.toArray(),projection:camera.projectionMatrix.toArray(),worldInverse:camera.matrixWorldInverse.toArray(),drawingBuffer:[canvas.width,canvas.height],renderer:{version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gl.RENDERER),unmaskedRenderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null},labels,annotationLabels,labelsEnabled,xr:!!xrSession}
}
const gate=fn=>{if(!observeRaw())return null;return fn()};
window.dryDeskInspection=Object.freeze({get writable(){return !!(observeRaw()&&session.writable&&liveContext())},get leaseHeld(){return !!(observeRaw()&&session.leaseHeld)},get unknownSaved(){return !observeRaw()||!known()},get corrupt(){return !!(observeRaw()&&session.readableCorrupt)},get canRepair(){return !!(observeRaw()&&session.canRepair&&liveContext())},get busy(){return !!(observeRaw()&&known()&&consentPending)},snapshot:()=>gate(()=>known()?session.envelope:null),diagnostic:()=>gate(()=>known()&&liveContext()?machine.diagnostic(state()):null),sourceArchiveVerified:()=>gate(()=>known()&&liveContext()?true:null),checkpoint:()=>gate(()=>known()?{phase:state().phase,revision:state().revision}:null),metrics:()=>gate(()=>known()&&liveContext()?rig.metrics():null),scene:()=>gate(()=>known()&&liveContext()?sceneAudit():null),lastInput:()=>gate(()=>known()&&liveContext()?lastInput:null),target:n=>gate(()=>known()&&liveContext()?project(rig.target(n)):null),targetCell:(col,row)=>gate(()=>known()&&liveContext()?project(rig.targetCell(col,row)):null),hit:(x,y)=>gate(()=>known()&&liveContext()?rayAt(x,y):null)});
for(const b of byAct)b.addEventListener("click",e=>{if(e.isTrusted)act(b.dataset.act,b.dataset.value??null,"Trusted operator button")});
$("placement-form").addEventListener("submit",e=>{e.preventDefault();if(e.isTrusted){const p=formToken();if(p===null){report("Refused: choose a valid authored cell");return}act("place",p,"Trusted virtual index form")}});
for(const id of ["field-col","field-row"])$(id).addEventListener("input",e=>{if(e.isTrusted&&observedKnown())updateDisabled()});
for(const b of document.querySelectorAll("[data-view]"))b.addEventListener("click",e=>{if(e.isTrusted)setView(b.dataset.view)});
for(const b of document.querySelectorAll("[data-mode]"))b.addEventListener("click",e=>{if(e.isTrusted)setMode(b.dataset.mode)});
$("toggle-labels").addEventListener("click",e=>{if(e.isTrusted&&observedKnown()&&liveContext()&&mode==="refined"&&!consentPending&&!xrSession){pointerDown=null;operatorEpoch++;labelsEnabled=!labelsEnabled;syncSourceLabels();updateDisabled()}});
$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="dark"?"light":"dark")});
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
 const [original,source,fixture,interaction,plan,gzip]=await Promise.all([verified(base+"sciencedesk-sdpm7590.glb",SOURCE.model,requireStartup),verified(base+"solver.mjs",SOURCE.solver,requireStartup),verified(base+"example-layout.json",SOURCE.archive,requireStartup),verified(base+"interactions.json",SOURCE.interactions,requireStartup),verified(base+"reference-plan.json",SOURCE.plan,requireStartup),verified("/simulations/crystal-palace/working-models/11-06.glb.gz",SOURCE.installed,requireStartup)]);requireStartup();
 if(original.byteLength!==628332||source.byteLength!==3559||fixture.byteLength!==1418||interaction.byteLength!==1119||plan.byteLength!==1738||gzip.byteLength!==580293)throw Error("Pinned documentary source lengths changed");
 const installed=await new Response(new Blob([gzip]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();requireStartup();const installedHash=await digest(installed);requireStartup();if(installed.byteLength!==3620456||installedHash!==SOURCE.installedDecoded)throw Error("Historical decompressed source digest mismatch");
 // The existing original self-contained solver executes only its already
 // verified bytes. Arbitrary runtime diagonal math never enters canonical
 // storage; the exact default original archive is separately cross-checked.
 const url=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));let solver;try{requireStartup();solver=await import(url);requireStartup()}finally{URL.revokeObjectURL(url)}
 if(JSON.stringify(solver.compare(PRESETS.clear,1))!==JSON.stringify(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(fixture))))throw Error("Exact original archived default report mismatch");
 machine=makeStation(solver);requireStartup();await document.fonts.load('600 42px "BTS Gothic"');requireStartup();await document.fonts.ready;requireStartup();
 session=storeSession(machine,storage);requireStartup();if(session.storageBlocked){retireStartup(session.error,session.storageDenied);return}
 setupScene(original,installed);requireStartup();
 if(!await bindLease())return;requireStartup();
 bootComplete=true;
 if(!observeRaw()||!known()){withdraw(session.error||"Saved record unavailable",session.storageBlocked,!!session.readableCorrupt&&liveContext());return}
 setView("whole");theme(document.documentElement.dataset.theme==="dark"?"dark":"light");refresh();report("Verified original and distinct historical documentary desks; inert finite lattice ready. No physical action.")
 }catch(e){if(departed||bootInvalidated)return;sourceReady=false;contextReady=false;report("Source refused: "+e.message);withdraw("Inspection unavailable: "+e.message,true)}}
updateDisabled();if(!bootInvalidated&&!departed){withdraw("Loading verified source…");init()}
