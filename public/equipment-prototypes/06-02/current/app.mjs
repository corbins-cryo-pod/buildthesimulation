import * as T from "/vendor/three/three.module.js";
import {OrbitControls} from "/vendor/three/OrbitControls.js";
import {DEVICE,SCHEMA,SOURCE,KEY_BODY,JOURNAL_MAX,makeStation,terminal,geometric,freeze} from "./state.mjs";
import {KEY,digest,verified,forensicBytes,canonicalUTF8,storeSession,acquireLease,installContextGate} from "./session.mjs";
import {buildRig,prepareHistoricalTextures,VIEWS} from "./rig.mjs";
const $=id=>document.getElementById(id),canvas=$("instrument"),byAct=[...document.querySelectorAll("[data-act]")],readonlyIds=["mark","coordinate","distance","intermark","phase","order-readout","crossing","revision","journal-count"],pretty=x=>JSON.stringify(x,null,2)+"\n";
let localArea=null,sessionArea=null,session=null,machine=null,ruler=null,example=null,exampleText="",rig=null,renderer=null,scene=null,camera=null,controls=null,contextGate=null,contextReady=false,departed=false,mode="refined",view="whole",motion=null,operationEpoch=0,operatorEpoch=0,lastFrame=null,lastInput=null,raf=0,pointerDown=null,diagnostic=null,releaseLease=()=>{},pendingPick=null,consentPending=null,xrSession=null,ground=null,grid=null,readerCanvas=null,readerTexture=null,sourceReady=false,withdrawing=false;
const base="/equipment/06-02/",known=()=>!!session&&!session.unknown&&!session.storageBlocked,liveContext=()=>sourceReady&&contextReady&&!departed&&!!renderer&&!renderer.getContext().isContextLost(),state=()=>known()?session.envelope.state:null;
const visibleMessage=s=>s?.phase==="running"?(motion?"Illustrative two-line preview running":"Saved active checkpoint; restart only after a durable hold"):s?.phase==="held"?"Held; restart geometric replay from the beginning or recover":s?.phase==="complete"?"Completed illustrative geometry; acknowledgement required":s?.phase==="stopped"?"Stopped without a geometry receipt":s?.receipt?"Completed inert geometry retained":"Idle · planned lines only";
function report(s){$("event").textContent=s}
function releaseOwned(){const old=releaseLease;releaseLease=()=>{};old()}
function cancelMotion(){operationEpoch++;motion=null;lastFrame=null;pointerDown=null;if(known()&&rig)rig.apply(state());requestDraw()}
function closeConsent(){if(consentPending)consentPending.done(false);pendingPick=null}
function clearOutput(){
 for(const id of readonlyIds)$(id).textContent="Unavailable";$("order").textContent="Order unavailable";$("progress").value=0;
 for(const id of ["ruler-plot","geometry-plot"]){const o=$(id);o.replaceChildren();for(const k of Object.keys(o.dataset))delete o.dataset[k]}
 $("token-rows").replaceChildren();$("journal").replaceChildren();$("result-scope").textContent="No saved state available.";
}
function withdraw(message,release=false,keepRepair=false){
 if(withdrawing)return;withdrawing=true;try{if(message)$("authority").textContent=message;motion=null;lastFrame=null;lastInput=null;pointerDown=null;diagnostic=null;if(!keepRepair||release){operationEpoch++;operatorEpoch++;closeConsent()}rig?.apply(null);canvas.style.visibility="hidden";$("scene-unavailable").hidden=false;clearOutput();if(release)releaseOwned();updateDisabled()}finally{withdrawing=false}
}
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
const signed=v=>v>0?"+"+v:String(v),mm=v=>String(v/1000),svgNS="http://www.w3.org/2000/svg";
function chart(id){
 const svg=$(id),w=svg.getBoundingClientRect().width,compact=w<=540,W=compact?360:720,H=id==="ruler-plot"?156:250;svg.replaceChildren();svg.setAttribute("viewBox","0 0 "+W+" "+H);svg.dataset.presentation=compact?"compact":w<=720?"intermediate":"wide";
 const font=compact?15:w<=720?17:13;
 const add=(tag,a,txt)=>{const x=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(a))x.setAttribute(k,v);if(tag==="text")x.style.fontSize=font+"px";if(txt!==undefined)x.textContent=txt;svg.append(x);return x};
 return {svg,W,H,add};
}
function paintReader(s){
 if(!readerCanvas||!s)return;const g=readerCanvas.getContext("2d"),light=document.documentElement.dataset.theme!=="dark",bg=light?"#e7ddc8":"#272824",ink=light?"#242521":"#e8dac0",a=light?"#9c5738":"#e4a16f";
 g.fillStyle=bg;g.fillRect(0,0,1000,530);g.fillStyle=ink;g.font='600 43px "BTS Gothic",sans-serif';g.textAlign="center";g.fillText("FIXED SIGNED RULER · NO MACHINE",500,66,940);g.font='600 37px "BTS Gothic",sans-serif';const x=i=>95+i*62;g.strokeStyle=ink;g.lineWidth=5;g.beginPath();g.moveTo(x(0),280);g.lineTo(x(13),280);g.stroke();
 for(let i=0;i<=13;i++){g.beginPath();g.moveTo(x(i),280);g.lineTo(x(i),i===6?330:309);g.stroke();if(i%2===0){g.fillStyle=ink;g.fillText(String((i-6)*2),x(i),363)}}
 for(const [k,i] of [["L",2],["R",11]]){g.fillStyle=s.mark===k?a:ink;g.fillText(k,x(i),198);g.beginPath();g.moveTo(x(i),255);g.lineTo(x(i)-12,232);g.lineTo(x(i)+12,232);g.fill()}
 g.fillStyle=ink;g.fillText("2 mm / tick   ·   +X right",500,444,950);readerTexture.needsUpdate=true;
}
function drawCharts(s){
 if(!s)return;const d=machine.diagnostic(s);
 {const {svg,W,add}=chart("ruler-plot"),left=29,right=W-27,X=i=>left+(right-left)*i/13;
  add("text",{x:W/2,y:23,"text-anchor":"middle"},"Signed coordinate (mm)");add("line",{x1:left,y1:84,x2:right,y2:84,class:"axis"});
  for(let i=0;i<=13;i++){add("line",{x1:X(i),x2:X(i),y1:84,y2:i===6?106:97,class:"axis"});if(i%2===0)add("text",{x:X(i),y:124,"text-anchor":"middle"},String((i-6)*2))}
  for(const [k,i] of [["L",2],["R",11]]){add("text",{x:X(i),y:54,"text-anchor":"middle",class:s.mark===k?"chosen":""},k);add("path",{d:`M${X(i)} 78 l-5 -10 h10 Z`,class:s.mark===k?"chosen":"dot"})}
  add("text",{x:W-18,y:147,"text-anchor":"end",class:"caption"},"+X right");svg.dataset.mark=s.mark;svg.dataset.coordinate=String(d.sourceRuler.result.coordinateMm);
 }
 {const {svg,W,add}=chart("geometry-plot"),cx=W/2,cy=119,K=5,X=v=>cx+v*K,Z=v=>cy+v*K;
  add("text",{x:W/2,y:23,"text-anchor":"middle"},"Nominal line order: "+d.preview.order[0]+" then "+d.preview.order[1]);
  add("rect",{x:X(-18),y:Z(-14),width:36*K,height:28*K,fill:"none",class:"axis"});
  add("line",{x1:X(-18),y1:Z(0),x2:X(18),y2:Z(0),class:"axis"});add("line",{x1:X(0),y1:Z(-14),x2:X(0),y2:Z(14),class:"axis"});
  for(const q of d.preview.rows)add("line",{x1:X(q.startUm[0]/1000),y1:Z(q.startUm[1]/1000),x2:X(q.endUm[0]/1000),y2:Z(q.endUm[1]/1000),class:"line"+q.id,"data-token":q.id,"data-geometry-width-um":q.widthUm});
  add("text",{x:X(-18)-9,y:Z(0)+5,"text-anchor":"end"},"A");add("text",{x:X(0)+10,y:Z(-14)-4,"text-anchor":"start"},"B");
  add("text",{x:W/2,y:211,"text-anchor":"middle"},"Top at crossing: "+d.preview.crossing.top);
  add("text",{x:W/2,y:237,"text-anchor":"middle",class:"caption"},"Plan geometry · mm · no fabrication");
  svg.dataset.order=s.order;svg.dataset.top=d.preview.crossing.top;svg.dataset.completed=String(!!s.receipt);
 }
 paintReader(s);
 const body=$("token-rows");body.replaceChildren();for(const row of d.preview.rows){const tr=document.createElement("tr");for(const v of [row.id+" / "+row.toolToken,mm(row.lengthUm),String(row.areaUm2/1e6),String(row.volumeUm3/1e9)]){const td=document.createElement("td");td.textContent=v;tr.append(td)}body.append(tr)}
}
function updateDisabled(){
 const s=state(),w=known()&&!!session?.writable&&liveContext()&&mode==="refined"&&!consentPending,phase=s?.phase;
 for(const b of byAct){const a=b.dataset.act;let ok=false;if(w){if(["read","reset-mark","order","start","clear"].includes(a))ok=phase==="idle"&&!motion;if(a==="hold")ok=phase==="running"&&!!motion;if(a==="resume"||a==="recover")ok=phase==="held"&&!motion;if(a==="stop")ok=["running","held"].includes(phase);if(a==="ack")ok=["complete","stopped"].includes(phase)&&!motion}b.disabled=!ok}
 $("order").textContent=s?"Order "+s.order+" · switch":"Order unavailable";
 $("export-session").disabled=!(known()&&session?.canExport);
 $("export-ruler").disabled=!(phase==="idle"&&known()&&session?.canExport&&!motion);
 $("export-geometry").disabled=!(known()&&session?.canExport&&!motion&&s?.receipt);
 $("export-forensic").disabled=!(session?.readableCorrupt&&session?.canExport);
 $("import-session").disabled=!(w&&session?.canImport&&!motion);
 $("repair-session").disabled=!(session?.canRepair&&liveContext()&&!consentPending&&mode==="refined");
 for(const b of document.querySelectorAll("[data-mode],[data-view]")){b.disabled=!known()||!liveContext()||!!motion||!!consentPending||!!xrSession;if(b.dataset.mode)b.setAttribute("aria-pressed",String(b.dataset.mode===mode));if(b.dataset.view)b.setAttribute("aria-pressed",String(b.dataset.view===view))}
 $("xr").disabled=!known()||!liveContext()||!!motion||!!consentPending||!navigator.xr;
}
function refresh(apply=true,verify=true){
 if(verify&&!observeRaw())return;
 const s=state();if(!s||!liveContext()){withdraw(session?.error||"Saved state or rendering unavailable",!!session?.storageBlocked,!!session?.readableCorrupt&&liveContext());return}
 canvas.style.visibility="visible";$("scene-unavailable").hidden=true;
 diagnostic=machine.diagnostic(s);
 const r=diagnostic.sourceRuler.result;$("mark").textContent=r.selected;$("coordinate").textContent=signed(r.coordinateMm)+" mm";$("distance").textContent=r.distanceFromOriginMm+" mm";$("intermark").textContent=r.intermarkDistanceMm+" mm";
 $("phase").textContent=visibleMessage(s);$("order-readout").textContent=s.order;$("crossing").textContent=diagnostic.preview.crossing.top;$("revision").textContent=String(s.revision);$("result-scope").textContent=s.receipt?"Completed virtual geometry receipt; no authoritative sample, actual material or process.":"Planned geometric values only; no completed receipt.";
 $("journal-count").textContent=session.envelope.journal.length+" / "+JOURNAL_MAX+" events";
 const j=$("journal");j.replaceChildren();for(const row of session.envelope.journal){const li=document.createElement("li");li.textContent=row.seq+" · "+row.type+(row.payload!==null?" · "+row.payload:"");j.append(li)}
 if(!motion){$("progress").value=s.receipt?2:0;drawCharts(s)}
 if(apply)rig.apply(s,motion?{progress:motion.progress,segment:motion.segment,epoch:motion.epoch}:null);
 updateDisabled();requestDraw();
}
function act(type,p=null,origin="operator"){
 if(!observedKnown()||!liveContext()||!session.writable||mode!=="refined"||consentPending){report("Refused: current virtual station authority unavailable");return false}
 const old=state();
 if(type==="order"&&p===null)p=old.order==="AB"?"BA":"AB";
 try{const next=session.act(type,p);lastInput={type,p,origin,seq:next.journal.length,bodyId:KEY_BODY};
  if(type==="start"||type==="resume"){operationEpoch++;motion={epoch:operationEpoch,segment:0,progress:0,startTs:null,terminalFrame:false,lastTs:null,bodyId:KEY_BODY};lastFrame=null}
  else if(["hold","stop","complete","ack","recover","clear"].includes(type)){motion=null;operationEpoch++;lastFrame=null}
  report(type==="complete"?"Illustrative geometry complete; no material was made.":origin+" · "+type);refresh();return true
 }catch(e){report("Refused: "+e.message);refresh();return false}
}
// Ordered two-part preview: each segment's end and next segment's beginning
// must occur on distinct actual RAF callbacks, even after a frame gap.
export function previewStep(m,ts){
 if(!Number.isFinite(ts)||!m||!Number.isInteger(m.segment)||m.segment<0||m.segment>1)throw Error("Invalid preview frame");
 let q={...m};
 if(q.lastTs!==null&&q.lastTs!==undefined){if(ts<q.lastTs)throw Error("Regressing preview clock");if(ts===q.lastTs)return {complete:false,motion:q}}
 q.lastTs=ts;if(q.startTs===null)q.startTs=ts;
 if(ts<q.startTs)throw Error("Regressing preview clock");
 if(q.terminalFrame){if(q.segment===1)return {complete:true,motion:q};q.segment++;q.startTs=ts;q.progress=q.segment;q.terminalFrame=false;return {complete:false,motion:q}}
 const f=Math.min(1,(ts-q.startTs)/850);q.progress=q.segment+f;if(f===1)q.terminalFrame=true;return {complete:false,motion:q};
}
function advance(ts){
 if(!motion||!state()||state().phase!=="running"||motion.epoch!==operationEpoch)return;
 let q;try{q=previewStep(motion,ts)}catch(e){act("hold",null,"Preview clock safety hold");report(e.message);return}
 if(q.complete){act("complete",null,"Geometric replay");return}
 motion=q.motion;rig.apply(state(),{progress:motion.progress,segment:motion.segment,epoch:motion.epoch});$("progress").value=motion.progress;
 lastFrame=freeze({timestamp:ts,epoch:motion.epoch,segment:motion.segment,progress:motion.progress,terminalFrame:motion.terminalFrame,seq:session.envelope.journal.length,bodyId:KEY_BODY,trayUUID:rig.tray.uuid});
}
function frame(ts){raf=0;if(!liveContext()||!observedKnown())return;advance(ts);if(!liveContext()||!observedKnown())return;controls.update();renderer.render(scene,camera);if(motion)requestDraw()}
function resize(){if(!liveContext()||xrSession)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const p=renderer.getPixelRatio();if(canvas.width!==Math.floor(w*p)||canvas.height!==Math.floor(h*p))renderer.setSize(w,h,false);const span=camera.userData.width??VIEWS.whole.w,a=w/h;camera.left=-span/2;camera.right=span/2;camera.top=span/(2*a);camera.bottom=-span/(2*a);camera.updateProjectionMatrix();requestDraw()}
function setView(n){if(!observedKnown()||!liveContext()||motion||consentPending||xrSession||!VIEWS[n])return;const q=VIEWS[n];view=n;camera.position.fromArray(q.p);controls.target.fromArray(q.t);camera.userData.width=q.w;camera.zoom=1;resize();controls.update();updateDisabled();requestDraw()}
function setMode(n){if(!observedKnown()||!liveContext()||motion||consentPending||xrSession||!["source","prior","refined"].includes(n))return;if(n!==mode)operatorEpoch++;mode=n;rig.setMode(n);$("model-caption").textContent=n==="source"?"Original exact closed cabinet and source detached ruler; static comparator.":n==="prior"?"Exact historical body only, rigid −760 mm datum correction; static comparator.":"Single historical-derived closed exterior, exact source detached ruler and independent authored inert line tray.";refresh()}
function guardAttachedRenderer(instance){
 const underlying=instance.render;let drawing=false;
 instance.render=function(requestScene,requestCamera){
  if(this!==instance||drawing||requestScene!==scene||requestCamera!==camera||!liveContext()||!observedKnown())return false;
  drawing=true;try{return underlying.call(instance,requestScene,requestCamera)}finally{drawing=false}
 }
}
function setupScene(original,installed,textures){
 contextGate=installContextGate(canvas,()=>renderer?.getContext());
 renderer=new T.WebGLRenderer({canvas,antialias:true});guardAttachedRenderer(renderer);renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.xr.enabled=true;
 scene=new T.Scene();scene.background=new T.Color(0xe8dfce);camera=new T.OrthographicCamera(-.9,.9,.675,-.675,.001,25);controls=new OrbitControls(camera,canvas);controls.enableDamping=false;controls.minZoom=.35;controls.maxZoom=6;controls.addEventListener("change",requestDraw);
 scene.add(new T.HemisphereLight(0xfff5e6,0x7f8078,2.0));const key=new T.DirectionalLight(0xfff1df,2.8);key.position.set(-2,3,3);scene.add(key);const fill=new T.DirectionalLight(0xe7eef4,1.2);fill.position.set(2,2,-2);scene.add(fill);
 ground=new T.Mesh(new T.PlaneGeometry(12,12),new T.MeshBasicMaterial({color:0xe8dfce}));ground.rotation.x=-Math.PI/2;ground.position.y=-.003;scene.add(ground);grid=new T.GridHelper(3,30,0xb9ad99,0xb9ad99);grid.position.y=-.001;scene.add(grid);
 readerCanvas=document.createElement("canvas");readerCanvas.width=1000;readerCanvas.height=530;readerTexture=new T.CanvasTexture(readerCanvas);readerTexture.colorSpace=T.SRGBColorSpace;
 rig=buildRig(T,original,installed,textures,readerTexture);scene.add(rig.root);contextReady=true;sourceReady=true;
 canvas.addEventListener("webglcontextlost",onLoss);canvas.addEventListener("webglcontextrestored",onRestore);
 new ResizeObserver(resize).observe(canvas);const cr=new ResizeObserver(()=>{if(liveContext()&&observedKnown()&&!motion)drawCharts(state())});for(const id of ["ruler-plot","geometry-plot"])cr.observe($(id));
 canvas.addEventListener("pointerdown",e=>{if(e.isTrusted&&e.button===0)pointerDown={x:e.clientX,y:e.clientY,id:e.pointerId}});
 canvas.addEventListener("pointerup",e=>{const p=pointerDown;pointerDown=null;if(!e.isTrusted||!p||p.id!==e.pointerId||Math.hypot(p.x-e.clientX,p.y-e.clientY)>4||!observedKnown()||!liveContext())return;doHit(rayAt(e.clientX,e.clientY),"Trusted native pointer")});
 canvas.addEventListener("pointercancel",()=>pointerDown=null);
}
function rayAt(x,y){const r=canvas.getBoundingClientRect();if(!r.width||!r.height||x<r.left||x>r.right||y<r.top||y>r.bottom)return null;camera.updateMatrixWorld(true);const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height),camera);return rig.firstHit(ray)}
function doHit(h,origin){if(!h?.action||!(h.source||h.authored)){report(h?"Passive inspection: "+h.name:"No visible control hit");return false}return act(h.action,h.value,origin+" · "+h.name)}
function onLoss(e){
 if(!contextGate.accepted(e)||!renderer.getContext().isContextLost())return;e.preventDefault();if(observeRaw()&&known()&&state().phase==="running"&&session.writable){try{session.act("hold");report("Actual rendering context lost; durable virtual hold")}catch(err){report("Hold could not be saved: "+err.message)}}
 session.lose();contextReady=false;operationEpoch++;operatorEpoch++;motion=null;lastFrame=null;lastInput=null;pointerDown=null;diagnostic=null;closeConsent();withdraw(session.error||"Actual WebGL context lost; no operation");
}
function onRestore(e){
 if(!contextGate.accepted(e)||renderer.getContext().isContextLost())return;contextReady=true;if(!observeRaw()||!session.restore()){withdraw(session.error||"Saved record unavailable",true);return}
 resize();refresh();report("Actual rendering context restored; saved virtual state inspected");
}
async function startXR(){
 if(!observedKnown()||!liveContext()||motion||consentPending||xrSession||!navigator.xr)return;
 let x=null;try{const token={epoch:operatorEpoch,raw:session.exportCurrent()};const current=()=>observedKnown()&&liveContext()&&!motion&&!consentPending&&token.epoch===operatorEpoch&&session.exportCurrent()===token.raw;
  x=await navigator.xr.requestSession("immersive-vr",{optionalFeatures:["local-floor"]});if(!current()){await x.end();return}xrSession=x;await renderer.xr.setSession(x);if(!current()){xrSession=null;await x.end();return}controls.enabled=false;const controllers=[];
  for(let i=0;i<2;i++){const c=renderer.xr.getController(i);scene.add(c);const listener=e=>{if(!e.isTrusted||!observedKnown()||!liveContext())return;c.updateMatrixWorld(true);const r=new T.Raycaster();r.ray.origin.setFromMatrixPosition(c.matrixWorld);r.ray.direction.set(0,0,-1).transformDirection(c.matrixWorld);doHit(rig.firstHit(r),"Trusted XR target ray")};c.addEventListener("selectend",listener);controllers.push([c,listener])}
  renderer.setAnimationLoop(ts=>{if(!liveContext()||!observedKnown())return;advance(ts);renderer.render(scene,camera)});
  x.addEventListener("end",()=>{for(const [c,l] of controllers){c.removeEventListener("selectend",l);scene.remove(c)}renderer.setAnimationLoop(null);xrSession=null;controls.enabled=true;resize();refresh()},{once:true});updateDisabled();
 }catch(e){if(x){try{await x.end()}catch{}if(xrSession===x)xrSession=null}controls.enabled=true;resize();updateDisabled();report("Immersive session unavailable: "+e.message)}
}
function download(bytes,name,type){const b=new Blob([bytes],{type}),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000)}
function exportFile(kind){
 try{if(!observeRaw())throw Error("Current saved record unavailable");const raw=session.exportCurrent();
  if(kind==="forensic"){if(!session.readableCorrupt)throw Error("No readable damaged record");download(forensicBytes(raw),"06-02-damaged-raw.utf16le","application/octet-stream");return}
  if(!known())throw Error("Saved state unavailable");
  if(kind==="session"){download(raw,"06-02-inert-journal.json","application/json");return}
  const s=state(),d=machine.diagnostic(s);if(motion)throw Error("Wait for the virtual checkpoint");
  if(kind==="ruler"){if(!terminal(s))throw Error("Idle ruler only");download(pretty(d.sourceRuler.result),"06-02-original-generic-ruler.json","application/json");return}
  if(kind==="geometry"){if(!d.completed)throw Error("No completed inert geometry receipt");download(pretty({schema:"bts.inert-line-completed-diagnostic.v1",authoritative:false,sourceRequest:d.completed.request,revision:d.completed.revision,geometry:d.completed.result,flags:d.flags}),"06-02-inert-geometry-diagnostic.json","application/json");return}
 }catch(e){report("Export refused: "+e.message);refresh()}
}
function askConsent(title,message){if(consentPending)throw Error("Confirmation already pending");const d=$("consent-dialog");$("consent-title").textContent=title;$("consent-text").textContent=message;return new Promise(resolve=>{const t={done(ok){if(consentPending!==t)return;consentPending=null;if(d.open)d.close();updateDisabled();resolve(ok)}};consentPending=t;d.showModal();updateDisabled()})}
function chooseFile(repair=false){try{if(!observeRaw()||!liveContext()||motion||consentPending||mode!=="refined")throw Error("Current station unavailable");const token=session.beginImport(repair);pendingPick={token,repair,epoch:operatorEpoch};const el=$("file-session");el.value="";el.click()}catch(e){report("Import refused: "+e.message);refresh()}}
async function chosen(e){
 const p=pendingPick;pendingPick=null;
 try{if(!e.isTrusted||!p||p.epoch!==operatorEpoch||!observeRaw()||!liveContext())throw Error("Untrusted or stale file selection");const file=e.target.files?.[0];if(!file)return;if(file.size>320000)throw Error("File exceeds canonical journal limit");
  const bytes=await file.arrayBuffer();if(p.epoch!==operatorEpoch||!observeRaw()||!liveContext())throw Error("Stale during file read");
  const raw=canonicalUTF8(bytes,file.size);
  const prepared=session.prepareImport(p.token,raw,{contextReady:()=>liveContext()&&p.epoch===operatorEpoch&&!motion&&mode==="refined"});
  const ok=await askConsent(p.repair?"Explicit damaged record repair":"Replace current virtual journal","Replace the exact current record with this validated canonical inert teaching journal? No hardware command or material output.");
  if(!ok){report("Replacement canceled; record unchanged");return}
  if(!observeRaw()||p.epoch!==operatorEpoch||!liveContext()||motion||mode!=="refined")throw Error("Stale after consent");
  session.commitImport(prepared,{confirmed:true,contextReady:()=>liveContext()&&p.epoch===operatorEpoch&&!motion&&mode==="refined"});operatorEpoch++;cancelMotion();refresh();report("Exact canonical replacement committed. Saved active checkpoint will hold before preview.");
  if(state()?.phase==="running"&&session.writable){session.act("hold");refresh()}
 }catch(err){report("Import refused: "+err.message);refresh()}finally{e.target.value=""}
}
function project(p){if(!p||!liveContext()||!observedKnown()||xrSession)return null;camera.updateMatrixWorld();const r=canvas.getBoundingClientRect(),q=p.clone().project(camera);return {ndc:q.toArray(),x:r.left+(q.x+1)*r.width/2,y:r.top+(1-q.y)*r.height/2}}
function sceneAudit(){if(!liveContext()||!observedKnown())return null;camera.updateMatrixWorld();const gl=renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info"),cw=canvas.clientWidth,ch=canvas.clientHeight;
 const labels=rig.labels.map(o=>{const p=o.getWorldPosition(new T.Vector3()),n=p.clone().project(camera),a=o.localToWorld(new T.Vector3(0,-o.userData.labelHeight/2,0)).project(camera),b=o.localToWorld(new T.Vector3(0,o.userData.labelHeight/2,0)).project(camera);let visible=true;for(let q=o;q;q=q.parent)if(!q.visible)visible=false;return{name:o.name,legend:o.userData.legend,visible,ndc:n.toArray(),inkHeightCSS:Math.hypot((a.x-b.x)*cw/2,(a.y-b.y)*ch/2)*o.userData.inkFraction}});
 return {mode,view,background:scene.background.getHexString(),zoom:camera.zoom,left:camera.left,right:camera.right,top:camera.top,bottom:camera.bottom,position:camera.position.toArray(),target:controls.target.toArray(),projection:camera.projectionMatrix.toArray(),worldInverse:camera.matrixWorldInverse.toArray(),drawingBuffer:[canvas.width,canvas.height],renderer:{version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gl.RENDERER),unmaskedRenderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null},labels,xr:!!xrSession}
}
const gate=fn=>{if(!observeRaw())return null;return fn()};
window.bioX6Inspection=Object.freeze({
 get writable(){return !!(observeRaw()&&session.writable&&liveContext())},
 get leaseHeld(){return !!(observeRaw()&&session.leaseHeld)},get unknownSaved(){return !observeRaw()||!known()},get corrupt(){return !!(observeRaw()&&session.readableCorrupt)},get canRepair(){return !!(observeRaw()&&session.canRepair&&liveContext())},get busy(){return !!(observeRaw()&&known()&&motion)},
 snapshot:()=>gate(()=>known()?session.envelope:null),diagnostic:()=>gate(()=>known()?machine.diagnostic(state()):null),
 knownArchive:()=>gate(()=>known()&&machine.diagnostic(state()).sourceRuler.originalExampleMatches),checkpoint:()=>gate(()=>known()?{phase:state().phase,receipt:state().receipt,pending:state().pending}:null),
 metrics:()=>gate(()=>known()&&liveContext()?rig.metrics():null),scene:()=>gate(()=>known()&&liveContext()?sceneAudit():null),
 lastFrame:()=>gate(()=>known()&&liveContext()?lastFrame:null),lastInput:()=>gate(()=>known()&&liveContext()?lastInput:null),
 target:n=>gate(()=>known()&&liveContext()?project(rig.target(n)):null),hit:(x,y)=>gate(()=>known()&&liveContext()?rayAt(x,y):null)
});
for(const b of byAct)b.addEventListener("click",e=>{if(e.isTrusted)act(b.dataset.act,b.dataset.value??null,"Trusted operator button")});
for(const b of document.querySelectorAll("[data-view]"))b.addEventListener("click",e=>{if(e.isTrusted)setView(b.dataset.view)});
for(const b of document.querySelectorAll("[data-mode]"))b.addEventListener("click",e=>{if(e.isTrusted)setMode(b.dataset.mode)});
$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="dark"?"light":"dark")});
$("xr").addEventListener("click",e=>{if(e.isTrusted)startXR()});
for(const [id,kind] of [["export-session","session"],["export-ruler","ruler"],["export-geometry","geometry"],["export-forensic","forensic"]])$(id).addEventListener("click",e=>{if(e.isTrusted)exportFile(kind)});
$("import-session").addEventListener("click",e=>{if(e.isTrusted)chooseFile(false)});$("repair-session").addEventListener("click",e=>{if(e.isTrusted)chooseFile(true)});
$("file-session").addEventListener("change",chosen);$("consent-accept").addEventListener("click",e=>{if(e.isTrusted)consentPending?.done(true)});$("consent-cancel").addEventListener("click",e=>{if(e.isTrusted)consentPending?.done(false)});$("consent-dialog").addEventListener("cancel",e=>{e.preventDefault();if(e.isTrusted)consentPending?.done(false)});
// Bind the Storage identity used by the session once. The global accessor
// may subsequently throw even while a genuine queued event still carries
// that exact native Storage object; never reacquire it to classify an event.
function onStorage(e){
 if(e.isTrusted!==true||!session||departed||(e.key!==KEY&&e.key!==null))return;
 let area=null;try{area=e.storageArea}catch{}
 if(area&&area===sessionArea)return;
 if(localArea&&area){if(area!==localArea)return;session.external()}
 else session.accessDenied("Relevant storage event area unavailable; reload required");
 withdraw(session.error,true);
}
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
async function init(){
 try{
  const [original,source,fixture,xr,gzip]=await Promise.all([verified(base+"bio-x6-gen3.glb",SOURCE.model),verified(base+"ruler.mjs",SOURCE.ruler),verified(base+"example-ruler.json",SOURCE.example),verified(base+"xr.json",SOURCE.xr),verified("/simulations/crystal-palace/working-models/06-02.glb.gz",SOURCE.installed)]);
  const x=JSON.parse(new TextDecoder().decode(xr));if(x.equipmentId!==DEVICE||x.actions.length!==2||x.actions[0].node!=="CARD_LEFT"||x.actions[1].node!=="CARD_RIGHT")throw Error("Pinned ruler target contract changed");
  const installed=await new Response(new Blob([gzip]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();if(await digest(installed)!==SOURCE.installedDecoded)throw Error("Historical decompressed model digest mismatch");
  const u=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));try{ruler=await import(u)}finally{URL.revokeObjectURL(u)}
  exampleText=new TextDecoder().decode(fixture);example=JSON.parse(exampleText);
  if(pretty(ruler.read(ruler.station()))!==exampleText)throw Error("Exact original ruler archive changed");
  machine=makeStation(ruler,example);const textures=await prepareHistoricalTextures(T,installed);await document.fonts.load('600 42px "BTS Gothic"');await document.fonts.ready;
  let storage;try{localArea=localStorage;storage=localArea}catch(err){storage={getItem(){throw err},setItem(){throw err}}}
  try{sessionArea=sessionStorage}catch{}
  if(departed)return;session=storeSession(machine,storage);setupScene(original,installed,textures);
  if(!await bindLease())return;
  if(observeRaw()&&known()&&state().phase==="running"&&session.writable)try{session.act("hold")}catch(e){report("Saved active checkpoint hold refused: "+e.message)}
  if(!observeRaw()||!known()){withdraw(session.error||"Saved record unavailable",session.storageBlocked,!!session.readableCorrupt&&liveContext());return}
  setView("whole");theme(document.documentElement.dataset.theme==="dark"?"dark":"light");refresh();report("Verified closed exterior and detached geometric witnesses; no machine control.");
 }catch(e){sourceReady=false;contextReady=false;report("Source refused: "+e.message);withdraw("Inspection unavailable: "+e.message,true)}
}
updateDisabled();withdraw("Loading verified source…");init();
