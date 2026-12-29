import * as T from "/vendor/three/three.module.js";
import {OrbitControls} from "/vendor/three/OrbitControls.js";
import {STATION,SOURCE,makeStation,active,canHold,terminal,JOURNAL_MAX,recoveryCost,MAX_RAW_CHARS,MAX_SOURCE_CHARS} from "./state.mjs";
import {verified,storeSession,acquireLease,KEY,forensicBytes} from "./session.mjs";
import {buildRig} from "./rig.mjs";
import {deriveDiagnostic,verifiedKnownOutput} from "./diagnostic.mjs";
import {STAGE_DURATIONS,HANDLING_DURATIONS} from "./motion.mjs";
const $=id=>document.getElementById(id);
const selectors="[data-act],[data-param],[data-source],[data-mode],[data-view],#cut,#roi-view,#roi-toggle,#vr,#resume,#import-source,#import-btn,#export-result,#export-csv,#export-receipt,#export-known";
let session,machine,solver,rig,renderer,scene,camera,controls,grid,studioScene,contextReady=false,departed=false,release=()=>{},epoch=0,mode="refined",view="whole",cut=false,motion=null,lastInput="none",lastFrame=null,xrSession=null,xrStarting=false,xrSupported=false,diagnosticKey=null,diagnosticReceiptRef=null,diagnostic=null,diagnosticError="",knownOutput=null,knownChecked=false,diagnosticGeneration=0,consentPending=null;
const canvas=$("instrument"),ray=new T.Raycaster();
const report=m=>$("event").textContent=m;
function releaseLease(){const r=release;release=()=>{};r()}
function theme(value){
 document.documentElement.dataset.theme=value;$("theme").textContent=value==="dark"?"Light theme":"Dark theme";
 if(scene){scene.background=new T.Color(value==="dark"?0x262725:0xe7e0d4);if(grid){grid.material.color.setHex(value==="dark"?0x5e584d:0xa89d8b);grid.material.opacity=value==="dark"?.30:.35}}
}
function liveContext(){return !!renderer&&contextReady&&!renderer.getContext().isContextLost()&&!departed}
function canOperate(){return !!session?.writable&&liveContext()&&mode==="refined"&&!cut&&!consentPending}
function status(m){$("authority").textContent=m;if(consentPending&&!liveContext())$("consent-message").textContent="Rendering context became unavailable while this dialog was open. Confirmation cannot replace the record until a fresh eligible attempt.";refresh(false)}
function known(){return !!session&&!session.unknown}
function cancelMotion(){epoch++;motion=null;lastFrame=null}
function clearDiagnostic(){diagnosticKey=null;diagnosticReceiptRef=null;diagnostic=null;knownOutput=null;knownChecked=false;diagnosticError="";diagnosticGeneration++}
function updateKnownControl(){
 const available=known()&&session.canExport&&knownOutput!==null&&diagnosticKey===JSON.stringify(session.envelope.state.receipt);
 $("export-known").disabled=!available;
 $("known-status").textContent=available?"Exact pinned dry numerical artifact verified in this runtime: "+knownOutput.id+". No physical handoff or calibration.":diagnostic?!knownChecked?"Checking full-byte known-case pins; no export yet.":"This live diagnostic is not a validated handoff. Exact known-case export unavailable because all full-byte pins did not match.":"No live numerical diagnostic.";
}
function updateDiagnostic(s){
 const r=s?.receipt;if(r?.kind!=="local-resist-diagnostic-request"){if(diagnosticKey!==null)clearDiagnostic();return null}
 if(r===diagnosticReceiptRef)return diagnostic?.display??null;const key=JSON.stringify(r);if(key===diagnosticKey){diagnosticReceiptRef=r;return diagnostic?.display??null;}
 clearDiagnostic();diagnosticKey=key;diagnosticReceiptRef=r;const generation=diagnosticGeneration;
 try{diagnostic=deriveDiagnostic(solver,r)}catch(e){diagnosticError=e.message;knownChecked=true;return null}
 verifiedKnownOutput(r,diagnostic).then(v=>{if(generation!==diagnosticGeneration||!known()||diagnosticKey!==key)return;knownOutput=v;knownChecked=true;updateKnownControl()},()=>{if(generation===diagnosticGeneration){knownOutput=null;knownChecked=true;updateKnownControl()}});
 return diagnostic?.display??null;
}
function unknown(){
 if(motion)cancelMotion();clearDiagnostic();canvas.style.visibility="hidden";$("scene-unavailable").hidden=false;$("scene-unavailable").textContent="Saved custody unknown. No original, prior or refined instrument pose is displayed.";
 rig?.apply(null,0,false);
 $("scene-status").textContent="SAVED STATE UNKNOWN";$("model-caption").textContent="Saved state unavailable; all comparison views held.";
 for(const el of document.querySelectorAll(selectors))el.disabled=true;
 for(const el of document.querySelectorAll("[data-param]"))el.value="";
 for(const b of document.querySelectorAll("[data-mode]"))b.setAttribute("aria-pressed","false");
 for(const id of ["sample","door","custody","in-dock","out-dock","program","phase","input-desc","progress-label"])$(id).textContent="Unknown saved state";
 $("progress").value=0;$("journal").replaceChildren();$("journal-count").textContent=session.readableCorrupt?"Unreadable record":"Unknown saved record";
 $("record-status").textContent=session.readableCorrupt?"Unreadable record retained. Export the exact code units before deliberate repair.":"No cached state or export available. Reload to inspect a readable record.";
 $("maps").hidden=true;$("legend").hidden=true;$("curve-wrap").hidden=true;$("unknown-output").hidden=false;
 $("result-note").textContent="Saved state unknown; no result displayed.";$("known-status").textContent="Saved state unknown; no numerical artifact available.";$("pixel").textContent="No known local grid.";
 for(const id of ["dose","film","open"]){const c=$(id);c.width=1;c.height=1;c.getContext("2d").clearRect(0,0,1,1)}
 $("curve-line").setAttribute("d","");for(const dd of $("receipt").querySelectorAll("dd"))dd.textContent="Unknown";
 $("export").textContent=session.readableCorrupt?"Export damaged record (exact UTF-16LE)":"Export unavailable";
 $("export").disabled=!session.readableCorrupt||!session.canExport;$("repair-btn").hidden=!session.readableCorrupt;$("repair-btn").disabled=!session.canRepair||!contextReady;
 if(xrSession)$("vr").disabled=false;
 if(session.storageBlocked){$("authority").textContent=session.error+" · saved state unknown; inspection only.";if(consentPending)$("consent-message").textContent="Saved record changed or became inaccessible while this dialog was open. Confirmation cannot replace it; the station is read-only.";releaseLease()}
}
function allowed(s){
 const idle=s.phase==="idle",ready=["readyOutput","readyReturn"].includes(s.phase),motionActive=active(s);
 return {power:terminal(s),door:s.power&&!s.held&&!motionActive&&(idle||ready),
  dockInput:s.power&&s.door&&idle&&s.custody==="outside",dockOutput:s.power&&s.door&&idle&&s.custody==="outside",
  load:s.power&&s.door&&s.inDock&&idle&&s.custody==="outside",
  programDry:s.power&&!s.door&&idle,programPredict:s.power&&!s.door&&idle,
  start:s.power&&!s.door&&s.inDock&&s.outDock&&idle&&s.custody==="input"&&!!s.program,
  hold:s.power&&canHold(s),recover:s.power&&s.held,ack:["complete","aborted"].includes(s.phase),
  unload:s.power&&s.door&&(s.phase==="readyOutput"&&s.custody==="output"||s.phase==="readyReturn"&&s.custody==="input"||idle&&s.custody==="input"),reset:s.power&&terminal(s)};
}
function refresh(apply=true){
 if(!session)return;if(session.unknown){unknown();return}
 const e=session.envelope,s=e.state,author=canOperate(),l=allowed(s),ready=liveContext()&&known();
 $("model-caption").textContent={source:"Exact 199-node original source as neutral inspection comparator. No operative specimen shown here.",prior:"Exact 212-node prior dry-manipulator donor; common current witness body, no refined casing details. Inspection only.",refined:"Source-informed exterior, original dry fork/controls, one source wafer. Inferred lift and clearances separately labeled."}[mode];
 const d=updateDiagnostic(s);if(apply&&rig)rig.apply(s,motion?.fraction??0,true,motion?.kind==="handling"?motion:null,d);
 canvas.style.visibility=ready?"visible":"hidden";$("scene-unavailable").hidden=ready;$("scene-unavailable").textContent=ready?"":"Rendering context unavailable. Saved journal retained; no scene displayed.";
 $("scene-status").textContent=ready?"VERIFIED SOURCE · METRES":"RENDERING HELD";
 $("phase").textContent=s.held?"VIRTUAL HOLD":s.power?s.phase.toUpperCase():"CONSOLE OFF";
 $("sample").textContent=s.source.sampleId+" / R"+s.source.revision;
 $("door").textContent=s.door?"Open":"Sealed";$("custody").textContent=motion?(motion.kind==="handling"?"Handling":"In transfer")+" · durable "+s.custody:s.custody;
 $("in-dock").textContent=s.inDock?"Docked":"Absent";$("out-dock").textContent=s.outDock?"Docked":"Absent";$("program").textContent=s.program??"Not selected";
 $("input-desc").textContent=s.sourceLabel+" · "+s.source.grid.nx+" × "+s.source.grid.ny+" cells · "+s.source.sample.diameterMm+" mm · R"+s.source.revision;
 for(const b of document.querySelectorAll("[data-act]"))b.disabled=!author||!l[b.dataset.act]||!!motion&&b.dataset.act!=="hold";
 const labels={power:s.power?"Console off":"Enable console",door:s.door?"Seal bay":"Open bay",dockInput:s.inDock?"Undock input":"Dock input",dockOutput:s.outDock?"Undock output":"Dock output"};
 for(const [k,v] of Object.entries(labels))document.querySelector('[data-act="'+k+'"]').textContent=v;
 for(const name of ["Dry","Predict"])document.querySelector('[data-act="program'+name+'"]').setAttribute("aria-pressed",String(s.program===name.toLowerCase()));
 for(const b of document.querySelectorAll("[data-mode]")){b.disabled=!ready||!!motion||active(s)||!!xrSession||xrStarting;b.setAttribute("aria-pressed",String(b.dataset.mode===mode))}
 for(const b of document.querySelectorAll("[data-view]"))b.disabled=!ready;
 $("cut").disabled=!ready||!!motion||active(s)||!!xrSession||xrStarting;$("vr").disabled=!(xrSession||xrSupported&&author&&!motion&&!xrStarting);$("vr").textContent=xrSession?"Exit VR":"Enter VR (optional)";$("roi-toggle").disabled=!ready;$("roi-view").disabled=!ready||!rig?.roiTarget();
 const paramsEnabled=author&&s.power&&s.phase==="idle"&&!s.held&&!motion;
 for(const x of document.querySelectorAll("[data-param]")){x.value=s.params[x.dataset.param];x.disabled=!paramsEnabled||(x.dataset.param==="tone"&&s.params.model==="mack")}
 for(const x of document.querySelectorAll("[data-mack]"))x.hidden=s.params.model!=="mack";
 for(const x of document.querySelectorAll("[data-ideal]"))x.hidden=s.params.model!=="ideal";
 for(const b of document.querySelectorAll("[data-source],#import-source"))b.disabled=!author||!s.power||!terminal(s)||!!motion;
 $("resume").disabled=!author||!active(s)||!!motion;
 $("export").disabled=!session.canExport;$("export").textContent="Export session";
 $("import-btn").disabled=!author||!session.canImport||!!motion;
 $("repair-btn").hidden=true;$("repair-btn").disabled=true;
 $("export-result").disabled=!d||!session.canExport;$("export-csv").disabled=$("export-result").disabled;$("export-receipt").disabled=!(s.receipt||s.returned)||!session.canExport;updateKnownControl();
 $("journal-count").textContent=e.journal.length+" / "+JOURNAL_MAX+" events";
 $("record-status").textContent=session.canImport?"Explicit replacement only while the recovered station is empty and closed.":"Recovery reserve: "+recoveryCost(s)+" events. Finish or recover the same wafer before replacing.";
 $("journal").replaceChildren(...e.journal.map(x=>{const li=document.createElement("li");li.textContent=String(x.seq).padStart(3,"0")+" / "+x.type+(x.type==="advance"?" / "+x.payload.from:x.type==="source"?" / "+x.payload.kind:x.type==="parameter"?" / "+x.payload.name+" = "+x.payload.value:x.type==="program"?" / "+x.payload:"");return li}));
 $("journal").scrollTop=$("journal").scrollHeight;
 $("maps").hidden=false;$("legend").hidden=false;$("curve-wrap").hidden=false;$("unknown-output").hidden=true;
 draw(s,d);showProgress(s,motion?.fraction??0);
}
function showProgress(s,f){
 if(motion?.kind==="handling"){$("progress").value=f;$("progress-label").textContent=motion.phase+" · "+Math.round(f*100)+"%";return}
 const stages=s.program==="dry"?["transfer-in","dry-inspect","transfer-out"]:["transfer-in","predict","rinse","dry","transfer-out"];
 const i=stages.indexOf(s.phase),p=s.phase==="complete"||s.phase==="readyOutput"?1:i>=0?(i+f)/stages.length:s.phase==="recover"?f:0;
 $("progress").value=p;$("progress-label").textContent=motion?s.phase+" · "+Math.round(f*100)+"%":s.held?"Checkpoint held":s.phase;
}
const mix=(a,b,t)=>a.map((x,i)=>Math.round(x+(b[i]-x)*Math.max(0,Math.min(1,t))));
function paint(id,g,values,col){
 const c=$(id);c.width=g.nx;c.height=g.ny;
 const ratio=g.nx*g.spacingMm[0]/(g.ny*g.spacingMm[1]);c.style.aspectRatio=String(Math.max(.2,Math.min(5,ratio)));
 const ctx=c.getContext("2d");if(!values){ctx.clearRect(0,0,c.width,c.height);return}
 const a=ctx.createImageData(g.nx,g.ny);
 for(let y=0;y<g.ny;y++)for(let x=0;x<g.nx;x++){const i=y*g.nx+x,j=((g.ny-1-y)*g.nx+x)*4;const rgb=col(values[i]);a.data.set([...rgb,255],j)}
 ctx.putImageData(a,0,0);
}
function draw(s,p){
 const g=s.source.grid,m=p?.metrics,max=Math.max(1,...g.values);
 paint("dose",g,g.values,v=>mix([42,47,47],[232,180,112],v/max));
 paint("film",g,p?.grid.thicknessNm,v=>mix([42,47,47],[232,180,112],v/p.recipe.initialNm));
 paint("open",g,p?.grid.open,v=>v?[243,227,200]:[42,47,47]);
 $("result-note").textContent=p?"Live local diagnostic "+p.sampleId+" · material R"+p.materialRevision+" · candidate numerical R"+p.diagnosticCandidateRevision+" · "+m.openCells+" / "+g.values.length+" cells open in this runtime. Not an authoritative mask or material change.":s.receipt?.kind==="dry-transfer-only"?"Dry transfer receipt only. No predicted film or mask exists.":s.receipt?"Portable numerical request retained; live diagnostic unavailable"+(diagnosticError?": "+diagnosticError:"."):"No diagnostic request completed; remaining-film and open-region maps are blank.";
 $("pixel").textContent="Local cell center coordinates only. Select dose or computed-result map.";
 const vals=[s.source.revision,p?.diagnosticCandidateRevision??"—",m?.openCells??"—",m?.openAreaMm2?.toPrecision(5)??"—",m?.meanThicknessNm?.toFixed(3)??"—",m?.doseToClear_mJ_cm2===null?"No finite result":m?.doseToClear_mJ_cm2?.toFixed(4)??"—","None — virtual only"];
 [...$("receipt").querySelectorAll("dd")].forEach((d,i)=>d.textContent=vals[i]);
 const pp=s.params,dc=solver.doseToClear(pp),mx=Math.min(10000,Math.max(100,max,dc===null?0:dc*1.25));
 const points=Array.from({length:101},(_,i)=>[42+354*i/100,18+116*(1-solver.remaining(mx*i/100,pp)/pp.initialNm)]);
 $("curve-line").setAttribute("d",points.map((a,i)=>(i?"L":"M")+a.map(x=>x.toFixed(3)).join(" ")).join(" "));
 $("curve-max").textContent=mx.toPrecision(3);$("curve-note").textContent="Current uncalibrated model inputs · calculated clearing dose "+(dc===null?"not applicable / no finite value":dc.toFixed(3)+" mJ/cm²")+" · zero-dose film "+solver.remaining(0,pp).toFixed(3)+" nm. This curve is not a measured chemistry response.";
}
function act(type,p=null,origin="operator"){
 if(!canOperate()){report("Read-only: verified refined case, known custody and exclusive authority required.");return}
 if(motion&&(type!=="hold"||motion.kind==="handling")){report("Wait for current virtual movement; the saved handling checkpoint cannot be altered mid-display.");return}
 try{
  if(type==="programDry"||type==="programPredict"){p=type==="programDry"?"dry":"predict";type="program"}
  if(type==="wafer"){const s=session.envelope.state;type=s.door&&s.custody==="output"?"unload":s.door&&s.custody==="input"?"unload":"inspect";if(type==="inspect"){report("This is the same local wafer body; no direct action in its current custody.");return}}
  const before=session.envelope.state;session.act(type,p);lastInput=origin+":"+type;epoch++;
  if(type==="hold")cancelMotion();
  if(Object.hasOwn(HANDLING_DURATIONS,type)){lastFrame=null;motion={kind:"handling",phase:type,before,stamp:null,fraction:0,epoch,session:session.envelope};}
  refresh();report(type==="hold"?"Virtual hold saved. Intermediate animation discarded; last durable wafer checkpoint retained.":type==="recover"?"Recovering same wafer from last durable checkpoint.":"Recorded "+type+" · "+origin);
  if(type==="start"||type==="recover")beginMotion();
 }catch(e){report("Refused: "+e.message);if(!session.writable)cancelMotion();refresh();if(!session.writable)$("authority").textContent=session.error||"Read-only";}
}
function beginMotion(){
 if(!canOperate()||motion||!active(session.envelope.state))return;
 const phase=session.envelope.state.phase;lastFrame=null;motion={kind:"stage",phase,stamp:null,fraction:0,epoch,session:session.envelope};refresh(false);
}
function advance(ts){
 if(!motion)return;
 const m=motion;if(!canOperate()||m.epoch!==epoch||m.session!==session.envelope){cancelMotion();return}
 try{
  if(m.stamp===null)m.stamp=ts;
  const f=Math.min(1,(ts-m.stamp)/(m.kind==="handling"?HANDLING_DURATIONS[m.phase]:STAGE_DURATIONS[m.phase]));m.fraction=f;rig.apply(session.envelope.state,f,true,m.kind==="handling"?m:null,updateDiagnostic(session.envelope.state));showProgress(session.envelope.state,f);
  const metrics=rig.metrics();lastFrame={timestamp:ts,kind:m.kind,phase:m.phase,fraction:f,waferUUID:metrics.waferUUID,waferLocal:metrics.waferLocal,cassetteInputLocal:metrics.cassetteInputLocal,cassetteOutputLocal:metrics.cassetteOutputLocal};
  if(f<1)return;
  if(m.kind==="handling"){motion=null;epoch++;refresh();report("Displayed authored "+m.phase+" path. One durable handling event retained.");return;}
  // One durable boundary per real animation frame. A late timestamp cannot
  // skip the ordered stage witnesses or fabricate several handoffs.
  session.act("advance",{from:m.phase});epoch++;motion=null;refresh();report("Completed virtual "+m.phase+" checkpoint; "+session.envelope.state.custody+" custody.");
  if(active(session.envelope.state))beginMotion();
 }catch(e){cancelMotion();report("Virtual stage held: "+e.message);refresh();$("authority").textContent=session.error||"Resume or recover from last durable checkpoint."}
}
function setView(name){
 if(!rig||!known()||!contextReady||xrSession)return;
 if(name==="roi"){
  const r=rig.roiTarget();if(!r)return;const [x,y,z]=r.center;camera.position.set(x,y+.30,z+.00001);controls.target.set(x,y,z);view="roi";camera.userData.width=r.width;
 }else{const q=rig.views[name];if(!q)return;view=name;camera.position.fromArray(q.p);controls.target.fromArray(q.t);camera.userData.width=q.w;}
 camera.zoom=1;resize();controls.update();scene.updateMatrixWorld(true);
}
function resize(){
 if(!renderer||!camera||!contextReady||renderer.xr.isPresenting)return;
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);const a=w/h,width=camera.userData.width||2.2;camera.left=-width/2;camera.right=width/2;camera.top=width/2/a;camera.bottom=-width/2/a;camera.updateProjectionMatrix();
}
function exterior(next){
 if(!known()||!contextReady||motion||active(session.envelope.state)||xrSession||xrStarting)return;epoch++;mode=next;rig.setMode(next);
 $("model-caption").textContent={source:"Exact 199-node original source as neutral inspection comparator. No operative specimen shown here.",prior:"Exact 212-node prior dry-manipulator donor; common current witness body, no refined casing details. Inspection only.",refined:"Source-informed exterior, original dry fork/controls, one source wafer. Inferred lift and clearances separately labeled."}[mode];refresh();
}
function project(n,local=[0,0,0]){
 if(!known()||!liveContext())return null;const o=(mode==="source"?rig.source.by[n]:rig.by[n])||rig.root.getObjectByName(n);if(!o)return null;scene.updateMatrixWorld(true);const w=o.localToWorld(new T.Vector3(...local)),p=w.clone().project(camera),b=canvas.getBoundingClientRect();return {x:b.left+(p.x+1)*b.width/2,y:b.top+(1-p.y)*b.height/2,ndc:p.toArray(),world:w.toArray()};
}
function monitorPoint(action){
 if(!rig.screen)return null;const r=rig.screenRects().find(x=>x.action===action);if(!r)return null;const x=((r.x+r.w/2)/1040-.5)*.267,y=(.5-(r.y+r.h/2)/740)*.190;return project(rig.screen.name,[x,y,0]);
}
function rayAt(x,y){
 const b=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2(2*(x-b.left)/b.width-1,1-2*(y-b.top)/b.height),camera);return rig.firstHit(ray);
}
function labelAudit(){
 if(!known()||!liveContext()||mode!=="refined")return [];
 const b=canvas.getBoundingClientRect(),proj=o=>p=>{const v=o.localToWorld(new T.Vector3(...p)).project(camera);return [(v.x+1)*b.width/2,(1-v.y)*b.height/2]};
 return rig.labels.filter(o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true}).map(o=>{
  const g=o.geometry.parameters,w=g.width,h=g.height,f=o.userData.inkFraction??0,fn=proj(o),a=fn([0,-h*f/2,0]),z=fn([0,h*f/2,0]),pts=[fn([-w/2,-h/2,0]),fn([w/2,-h/2,0]),fn([w/2,h/2,0]),fn([-w/2,h/2,0])];
  return {name:o.name,legend:o.userData.label,inkHeightPx:Math.hypot(a[0]-z[0],a[1]-z[1]),inside:pts.every(([x,y])=>x>=0&&x<=b.width&&y>=0&&y<=b.height)};
 });
}
function sceneAudit(){
 if(!known()||!liveContext())return null;const b=canvas.getBoundingClientRect(),gl=renderer.getContext(),di=gl.getExtension("WEBGL_debug_renderer_info");
 return {view,mode,cut,position:camera.position.toArray(),target:controls.target.toArray(),zoom:camera.zoom,left:camera.left,right:camera.right,top:camera.top,bottom:camera.bottom,projection:camera.projectionMatrix.toArray(),worldInverse:camera.matrixWorldInverse.toArray(),canvas:{x:b.x,y:b.y,width:b.width,height:b.height},drawingBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],background:scene.background.getHexString(),xrPresenting:renderer.xr.isPresenting,renderer:{version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gl.RENDERER),unmaskedRenderer:di?gl.getParameter(di.UNMASKED_RENDERER_WEBGL):null},metrics:rig.metrics(),labels:labelAudit()};
}
function rebuildEnvironment(){if(!studioScene)return;const pmrem=new T.PMREMGenerator(renderer),previous=scene.environment;scene.environment=pmrem.fromScene(studioScene,.03).texture;pmrem.dispose();previous?.dispose();}
function setupScene(original,historic){
 scene=new T.Scene();camera=new T.OrthographicCamera(-1.1,1.1,.8,-.8,.01,20);
 renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;renderer.xr.enabled=true;
 // Authored neutral studio lighting, no external photo or unlicensed texture.
 const studio=studioScene=new T.Scene();studio.background=new T.Color(0x9d9b94);
 const lightPanel=(w,h,pos,rot,c)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:c,side:T.DoubleSide}));m.position.fromArray(pos);m.rotation.set(...rot);studio.add(m)};
 lightPanel(5,3,[0,4,0],[-Math.PI/2,0,0],0xffffff);lightPanel(4,5,[-3,1.4,0],[0,Math.PI/2,0],0xe8e4d9);lightPanel(4,5,[3,1.5,0],[0,-Math.PI/2,0],0xcad5d6);lightPanel(2,3,[0,1.2,4],[0,Math.PI,0],0x444744);
 rebuildEnvironment();
 scene.add(new T.HemisphereLight(0xffffff,0x80766a,2.15));const key=new T.DirectionalLight(0xfff6e7,2.1);key.position.set(-2,4,3);scene.add(key);const fill=new T.DirectionalLight(0xe1e4e5,1.1);fill.position.set(3,1,-2);scene.add(fill);
 grid=new T.GridHelper(6,24,0x8e8476,0x8e8476);grid.material.transparent=true;grid.position.y=-.001;scene.add(grid);
 rig=buildRig(T,original,historic);rig.setMode("refined");scene.add(rig.root);controls=new OrbitControls(camera,canvas);controls.enableDamping=false;controls.minZoom=.35;controls.maxZoom=30;contextReady=true;
 new ResizeObserver(resize).observe(canvas);theme(document.documentElement.dataset.theme);resize();
 let down=null;canvas.addEventListener("pointerdown",e=>{if(e.isTrusted&&e.isPrimary)down=[e.clientX,e.clientY,e.pointerId]});
 canvas.addEventListener("pointerup",e=>{if(!e.isTrusted||!down||down[2]!==e.pointerId||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5){down=null;return}down=null;if(!canOperate())return;const hit=rayAt(e.clientX,e.clientY);if(hit?.action)act(hit.action,null,"model:"+hit.name);else if(hit)report("Inspection surface: "+hit.name+" · no functional input.")});
 canvas.addEventListener("pointercancel",()=>down=null);
 renderer.setAnimationLoop(ts=>{if(!liveContext()){if(motion)cancelMotion();return}advance(ts);if(!renderer.xr.isPresenting)controls.update();renderer.render(scene,camera)});
}
async function enterVR(){
 if(xrSession){await xrSession.end();return}
 if(!canOperate()||motion||xrStarting||!xrSupported)throw Error("Settled verified refined station required before headset entry");
 xrStarting=true;const before=epoch;refresh(false);
 let xr;
 try{
  xr=await navigator.xr.requestSession("immersive-vr",{requiredFeatures:["local-floor"],optionalFeatures:["hand-tracking"]});
  if(before!==epoch||!canOperate()||motion||departed){await xr.end();throw Error("Station changed before headset entry")}
  // Desktop model and camera are restored identically when the session ends.
  // Native XR target-ray event is not a synthetic Three controller dispatch.
  const desktop={p:camera.position.clone(),target:controls.target.clone(),zoom:camera.zoom,width:camera.userData.width,root:rig.root.position.clone()};
  xrSession=xr;rig.root.position.set(0,0,-1.65);controls.enabled=false;camera.position.set(0,0,0);camera.quaternion.identity();scene.updateMatrixWorld(true);
  const select=e=>{
   if(!e.isTrusted||xrSession!==xr||!canOperate())return;
   try{const space=renderer.xr.getReferenceSpace(),pose=space&&e.frame.getPose(e.inputSource.targetRaySpace,space);if(!pose)return;
   const p=pose.transform.position,q=pose.transform.orientation;ray.ray.origin.set(p.x,p.y,p.z);ray.ray.direction.set(0,0,-1).applyQuaternion(new T.Quaternion(q.x,q.y,q.z,q.w)).normalize();
   scene.updateMatrixWorld(true);const hit=rig.firstHit(ray);if(hit?.action)act(hit.action,null,"nativeXR:"+hit.name)}catch(err){report("Native target ray unavailable: "+err.message)}
  };
  const end=()=>{xr.removeEventListener("select",select);xrSession=null;rig.root.position.copy(desktop.root);camera.position.copy(desktop.p);controls.target.copy(desktop.target);camera.zoom=desktop.zoom;camera.userData.width=desktop.width;controls.enabled=true;controls.update();scene.updateMatrixWorld(true);queueMicrotask(()=>{if(!departed){resize();refresh(false)}})};
  xr.addEventListener("select",select);xr.addEventListener("end",end,{once:true});
  renderer.xr.setReferenceSpaceType("local-floor");await renderer.xr.setSession(xr);report("Native immersive session active. No physical headset qualification claimed.");
 }catch(e){if(xr&&xrSession===xr)try{await xr.end()}catch{}throw e}
 finally{xrStarting=false;refresh(false)}
}
function download(name,data,mime="application/json"){const url=URL.createObjectURL(new Blob([data],{type:mime})),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function onExport(kind){
 if(!session?.canExport)return;
 try{
  const raw=session.exportCurrent();
  if(session.readableCorrupt){if(kind==="session")download("Delta12AQ-damaged-storage.utf16le.bin",forensicBytes(raw),"application/octet-stream");return}
  if(session.unknown)return;const s=session.envelope.state,r=s.receipt,p=updateDiagnostic(s);
  if(kind==="session")download("Delta12AQ-session.json",raw);
  else if(kind==="receipt"&&(r||s.returned))download("Delta12AQ-virtual-receipt.json",JSON.stringify(r??{...s.returned,schema:"bts.delta12aq.return.v2",kind:"returned-source-wafer",source:s.source,physicalHardware:false,materialProcessing:"none"}));
  else if(kind==="result"&&p)download("Delta12AQ-current-runtime-diagnostic.json",JSON.stringify(p));
  else if(kind==="known"&&knownOutput&&diagnosticKey===JSON.stringify(r))download("Delta12AQ-pinned-dry-numerical-"+knownOutput.id+".json",knownOutput.exact);
  else if(kind==="csv"&&p){const g=p.grid,[ox,oy]=g.originMm,[dx,dy]=g.spacingMm,rows=["diagnostic_only,x_mm,y_mm,dose_mJ_cm2,remaining_nm,open"];for(let i=0;i<g.dose.length;i++)rows.push([true,ox+(i%g.nx+.5)*dx,oy+(Math.floor(i/g.nx)+.5)*dy,g.dose[i],g.thicknessNm[i],g.open[i]].join(","));download("Delta12AQ-unvalidated-current-runtime-diagnostic-grid.csv",rows.join("\n"),"text/csv")}
 }catch(e){report("Export unavailable: "+e.message);refresh(false)}
}
function requestConsent(kind,message){
 if(consentPending)throw Error("One station replacement dialog is already pending");
 const d=$("consent-dialog");$("consent-title").textContent=kind==="source"?"Replace optical input":kind==="repair"?"Repair saved record":"Replace saved session";
 $("consent-message").textContent=message;d.dataset.kind=kind;
 return new Promise((resolve,reject)=>{
  const controller=new AbortController();let finished=false;
  function done(value){if(finished)return;finished=true;controller.abort();consentPending=null;if(d.open)d.close();resolve(value)}
  consentPending={kind,done};
  $("consent-accept").addEventListener("click",e=>{if(e.isTrusted)done(true)},{signal:controller.signal});
  $("consent-cancel").addEventListener("click",e=>{if(e.isTrusted)done(false)},{signal:controller.signal});
  d.addEventListener("cancel",e=>{e.preventDefault();if(e.isTrusted)done(false)},{signal:controller.signal});
  d.addEventListener("close",()=>done(false),{signal:controller.signal});
  try{d.showModal()}catch(e){controller.abort();consentPending=null;reject(e)}
 });
}
async function replace(e,repair){
 if(!e.isTrusted)return;const input=e.target;
 try{const f=input.files[0];if(!f)return;if(f.size>MAX_RAW_CHARS*3)throw Error("File too large");
  if(!liveContext()||motion||mode!=="refined"||cut)throw Error("Refined case and settled context required");
  const token=session.beginImport(repair),contextEpoch=epoch;
  const ready=()=>liveContext()&&!motion&&mode==="refined"&&!cut&&epoch===contextEpoch;
  const raw=await f.text(),prepared=session.prepareImport(token,raw,{contextReady:ready});
  const confirmed=await requestConsent(repair?"repair":"session",repair?"Replace this unreadable or unsupported saved record with the exact replayed V2 station session? Export the original code units first if needed.":"Replace this recovered terminal station with the selected validated V2 session?");
  if(!confirmed){report("Replacement canceled.");refresh(false);return}
  session.commitImport(prepared,{confirmed,contextReady:ready});epoch++;refresh();status("Exclusive writer · validated saved session restored.");report("Complete deterministic journal replay restored. Pending checkpoints require explicit resume or recovery.");
 }catch(x){report("Replacement refused: "+x.message);refresh(false)}finally{input.value=""}
}
async function importSource(e){
 if(!e.isTrusted)return;const input=e.target;
 try{
  const f=input.files[0];if(!f)return;
  if(f.size>MAX_SOURCE_CHARS*3)throw Error("Source too large");
  if(!canOperate()||!terminal(session.envelope.state)||motion)throw Error("Recover empty closed station before changing source");
  const token={epoch,env:session.envelope,raw:session.exportCurrent()};
  const valid=()=>canOperate()&&!motion&&epoch===token.epoch&&session.envelope===token.env&&terminal(session.envelope.state)&&session.exportCurrent()===token.raw;
  const s=JSON.parse(await f.text());if(!valid())throw Error("Station changed while reading source");
  machine.sourceCheck(s,session.envelope.state.params);
  if(!valid())throw Error("Station changed during validation");
  if(!await requestConsent("source","Replace the optical input with this imported local ROI? Provenance is self-reported; no physical measurement is established.")){report("Source replacement canceled.");refresh(false);return}
  if(!valid())throw Error("Station changed before replacement");
  act("source",{kind:"import",input:s},"trusted file import");
 }catch(x){report("Input refused: "+x.message);refresh(false)}finally{input.value=""}
}
for(const b of document.querySelectorAll("[data-act]"))b.addEventListener("click",e=>{if(e.isTrusted)act(b.dataset.act)});
for(const b of document.querySelectorAll("[data-source]"))b.addEventListener("click",e=>{if(e.isTrusted)act("source",{kind:b.dataset.source,input:null})});
for(const x of document.querySelectorAll("[data-param]"))x.addEventListener("change",e=>{if(e.isTrusted)act("parameter",{name:x.dataset.param,value:x.tagName==="SELECT"?x.value:x.valueAsNumber})});
for(const b of document.querySelectorAll("[data-mode]"))b.addEventListener("click",e=>{if(e.isTrusted)exterior(b.dataset.mode)});
for(const b of document.querySelectorAll("[data-view]"))b.addEventListener("click",e=>{if(e.isTrusted)setView(b.dataset.view)});
$("theme").addEventListener("click",e=>{if(e.isTrusted)theme(document.documentElement.dataset.theme==="dark"?"light":"dark")});
$("cut").addEventListener("click",e=>{if(e.isTrusted&&known()&&contextReady&&!motion&&!active(session.envelope.state)&&!xrSession&&!xrStarting){cut=!cut;epoch++;rig.setCut(cut);$("cut").setAttribute("aria-pressed",String(cut));refresh()}});
$("roi-toggle").addEventListener("click",e=>{if(e.isTrusted&&known()){const next=$("roi-toggle").getAttribute("aria-pressed")!=="true";$("roi-toggle").setAttribute("aria-pressed",String(next));rig.toggleROI(next);refresh(false)}});
$("vr").addEventListener("click",e=>{if(e.isTrusted)enterVR().catch(x=>report("VR unavailable: "+x.message))});
$("roi-view").addEventListener("click",e=>{if(e.isTrusted)setView("roi")});
$("resume").addEventListener("click",e=>{if(e.isTrusted&&canOperate()&&active(session.envelope.state)&&!motion){report("Explicit resume of last durable checkpoint.");beginMotion()}});
for(const [id,kind] of [["export","session"],["export-result","result"],["export-csv","csv"],["export-receipt","receipt"],["export-known","known"]])$(id).addEventListener("click",e=>{if(e.isTrusted)onExport(kind)});
$("import-btn").addEventListener("click",e=>{if(e.isTrusted&&session?.canImport)$("import-file").click()});
$("repair-btn").addEventListener("click",e=>{if(e.isTrusted&&session?.canRepair)$("repair-file").click()});
$("import-source").addEventListener("click",e=>{if(e.isTrusted&&canOperate())$("source-file").click()});
$("import-file").addEventListener("change",e=>replace(e,false));$("repair-file").addEventListener("change",e=>replace(e,true));$("source-file").addEventListener("change",importSource);
for(const id of ["dose","film","open"])$(id).addEventListener("click",e=>{
 if(!e.isTrusted||!known())return;const s=session.envelope.state,g=s.source.grid,b=e.target.getBoundingClientRect(),x=Math.min(g.nx-1,Math.max(0,Math.floor((e.clientX-b.left)/b.width*g.nx))),y=g.ny-1-Math.min(g.ny-1,Math.max(0,Math.floor((e.clientY-b.top)/b.height*g.ny))),i=y*g.nx+x,p=updateDiagnostic(s);
 $("pixel").textContent="Cell ("+x+", "+y+") · ("+(g.originMm[0]+(x+.5)*g.spacingMm[0]).toFixed(5)+", "+(g.originMm[1]+(y+.5)*g.spacingMm[1]).toFixed(5)+") mm · "+g.values[i]+" mJ/cm²"+(p?" · "+p.grid.thicknessNm[i].toFixed(3)+" nm predicted · "+(p.grid.open[i]?"open":"retained"):" · no predicted result");
});
async function init(){
 theme(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");
 for(const b of document.querySelectorAll(selectors+",#export,#repair-btn"))b.disabled=true;
 const [s,o,h,u]=await Promise.all([verified("/equipment/02-10/solver.mjs",SOURCE.solver),verified("/equipment/02-10/delta12aq.glb",SOURCE.model),verified("./historical-dry.glb",SOURCE.historicRig),verified("/equipment/02-01/example-result.json",SOURCE.upstream)]);
 const url=URL.createObjectURL(new Blob([s],{type:"text/javascript"}));try{solver=await import(url)}finally{URL.revokeObjectURL(url)}
 if(!solver.verification().every(x=>x.pass))throw Error("Original solver verification failed");
 machine=makeStation(solver,JSON.parse(new TextDecoder().decode(u)));setupScene(o,h);
 const storage={getItem:k=>window.localStorage.getItem(k),setItem:(k,v)=>window.localStorage.setItem(k,v)};session=storeSession(machine,storage);
 if(known()){rig.apply(session.envelope.state,0,true,null,updateDiagnostic(session.envelope.state));setView("whole")}
 canvas.addEventListener("webglcontextlost",e=>{
  if(!e.isTrusted||!renderer.getContext().isContextLost())return;e.preventDefault();cancelMotion();
  // Try one durable hold of an active checkpoint before discarding authority.
  // Failure retains exact prior storage, and must not fabricate a hold.
  let saved=false;try{if(session.writable&&canHold(session.envelope.state)){session.act("hold");saved=true}}catch{}
  contextReady=false;session.lose();rig.apply(null,0,false);
  status("Rendering context lost. "+(saved?"Durable virtual hold saved.":"No new hold receipt asserted; prior stored checkpoint retained if readable."));
 });
 canvas.addEventListener("webglcontextrestored",e=>{if(!e.isTrusted||renderer.getContext().isContextLost())return;try{contextReady=!renderer.getContext().isContextLost();if(!contextReady)throw Error("Context unavailable");session.restore();rebuildEnvironment();resize();if(known()){rig.apply(session.envelope.state,0,true,null,updateDiagnostic(session.envelope.state));setView(view==="roi"?"whole":view)}status(session.error||"Context restored. Pending motion requires explicit resume or recovery.")}catch(e){contextReady=false;session.lose();status("Context restoration refused: "+e.message)}});
 addEventListener("storage",e=>{if(!e.isTrusted||(e.key!==KEY&&e.key!==null))return;try{if(e.storageArea!==window.localStorage)return}catch(x){session.accessDenied(x.message);status(session.error);return}cancelMotion();session.external();status(session.error)});
 addEventListener("pagehide",e=>{if(!e.isTrusted)return;consentPending?.done(false);departed=true;cancelMotion();session.lose();releaseLease();if(xrSession)xrSession.end().catch(()=>{})});
 if(navigator.xr)navigator.xr.isSessionSupported("immersive-vr").then(x=>{xrSupported=!!x;refresh(false)},()=>{xrSupported=false;refresh(false)});
 release=await acquireLease(session,status);if(departed||session.storageBlocked)releaseLease();
 if(known()){rig.apply(session.envelope.state,0,true,null,updateDiagnostic(session.envelope.state));setView("whole");exterior("refined");refresh();}
 else refresh(false);
 report(session.writable?"Verified original solver and both geometry comparators. "+(active(session.envelope.state)?"Pending checkpoint requires explicit resume or hold.":"Ready for virtual operation."):session.error||"Inspection only.");
 Object.defineProperty(window,"delta12Inspection",{value:Object.freeze({
  snapshot:()=>known()?JSON.parse(JSON.stringify(session.envelope)):null,scene:sceneAudit,metrics:()=>known()&&liveContext()?rig.metrics():null,
  project,monitorPoint,firstHit:(x,y)=>known()&&liveContext()?rayAt(x,y):null,
  writable:()=>canOperate(),leaseHeld:()=>session.leaseHeld,unknownSaved:()=>session.unknown,storageDenied:()=>session.storageDenied,corrupt:()=>session.readableCorrupt,canRepair:()=>session.canRepair,
  diagnostic:()=>known()&&diagnostic?JSON.parse(JSON.stringify(diagnostic.display)):null,knownChecked:()=>known()&&knownChecked,knownArtifact:()=>known()&&knownOutput?{id:knownOutput.id,input:knownOutput.input,recipe:knownOutput.recipe,output:knownOutput.output,solver:knownOutput.solver}:null,busy:()=>!!motion,checkpoint:()=>known()?{phase:session.envelope.state.phase,custody:session.envelope.state.custody,sequence:session.envelope.journal.length,receipt:!!session.envelope.state.receipt}:null,lastFrame:()=>known()&&liveContext()?lastFrame:null,lastInput:()=>known()?lastInput:null
 }),configurable:false,writable:false});
}
init().catch(e=>{releaseLease();contextReady=false;canvas.style.visibility="hidden";$("scene-unavailable").hidden=false;$("scene-unavailable").textContent="Source or rendering verification failed. No instrument view or writer acquired.";$("authority").textContent="Station held: "+e.message;report("Source verification failed; no saved state was modified.");console.error(e)});
