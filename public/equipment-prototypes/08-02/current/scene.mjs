import * as T from 'three';
import {detailedModel} from './model-asset.mjs';
import {createNativeRig} from './native-rig.mjs';
import {isManualPhase,isManualApproach,grossOffsetOf,opticsOf} from './device.mjs';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {GLTFLoader} from '/simulations/foundry/cleanroom-gltf.js';
const mk=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.57,...opts});
const base=mk(0x9a9184),steel=mk(0x595a56);
const box=(w,h,d,c)=>new T.Mesh(new T.BoxGeometry(w,h,d),c);
export async function buildScene(host,get,act,profile){
 const scene=new T.Scene(),dark=()=>document.documentElement.dataset.theme==='dark';
 const floorFinish=mk(dark()?0x302f2d:0xe8dfce);
 const theme=()=>{const c=dark()?0x302f2d:0xe8dfce;scene.background=new T.Color(c);floorFinish.color.set(c);};
 theme();window.addEventListener('bts:themechange',theme);
 const camera=new T.PerspectiveCamera(42,1,.00016,24),scopeCamera=new T.OrthographicCamera();
 let scopeActive=false,scopeReadout='',scopeWitnessAt=-Infinity,scopeWitness=null;
 const renderer=new T.WebGLRenderer({antialias:true});
 renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.toneMapping=T.ACESFilmicToneMapping;
 host.append(renderer.domElement);renderer.domElement.setAttribute('aria-label','Interactive 3D wedge bonder. Hold the right-hand Semi Auto control.');
 const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.target.set(0,1.14,0);
 scene.add(new T.HemisphereLight(0xfffbed,0x829990,2.4));
 for(const [p,n] of [[[2,3,2],3.2],[[-1,2,-2],1.7]]){const l=new T.DirectionalLight(0xfaf6e7,n);l.position.set(...p);scene.add(l);}
 const bench=box(1.45,.06,.97,base);bench.position.y=.87;scene.add(bench);
 for(const x of [-.65,.65])for(const z of [-.36,.36]){const leg=box(.05,.86,.05,steel);leg.position.set(x,.43,z);scene.add(leg);}
 const floor=box(12,.04,12,floorFinish);floor.position.y=-.022;scene.add(floor);
 const bts=await detailedModel(new GLTFLoader());
 bts.position.set(0,.90,0);scene.add(bts);
 const machine=createNativeRig(T,bts),{mechanism,hitArea}=machine;
 const {stage,tip,semi,mouse,jaw,power}=machine.parts;
 const panelHandles=[];
 const plan=new T.CanvasTexture(profile);plan.colorSpace=T.SRGBColorSpace;
 const plateWriters=[];
 function plate(text,w,h,parent,x,y,z){
  const a=document.createElement('canvas');a.width=480;a.height=112;const g=a.getContext('2d');
  const t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;
  const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,side:T.DoubleSide,toneMapped:false}));o.position.set(x,y,z);parent.add(o);
  let last=text;
  const write=value=>{last=value;const mode=dark();g.fillStyle=mode?'#262523':'#f5f1e6';g.fillRect(0,0,480,112);g.strokeStyle=mode?'#d5c4a5':'#292720';g.lineWidth=4;g.strokeRect(3,3,474,106);g.fillStyle=mode?'#eee5d5':'#111111';g.font='700 34px Twentieth Century, TeX Gyre Schola, Arial';g.textBaseline='middle';g.textAlign='center';g.fillText(last,240,56,452);t.needsUpdate=true;};
  plateWriters.push(()=>write(last));write(text);return [o,write];
 }
 const board=new T.Group();board.position.set(-.55,1.38,.12);board.rotation.y=.20;scene.add(board);
 plate('PRACTICE CONTROLS · ALTERNATES',.39,.042,board,0,.19,0);
 const [statusPlate,updateStatus]=plate('',.39,.074,board,0,.12,0);
 const p3=new T.Mesh(new T.PlaneGeometry(.38,.132),new T.MeshBasicMaterial({map:plan,side:T.DoubleSide,toneMapped:false}));p3.position.set(0,-.26,0);board.add(p3);
 const controls=[
  ['Virtual power',{type:'power'}],['Seat coupon',{type:'mount'}],
  ['First pad',{type:'aim',index:0}],['Second pad',{type:'aim',index:1}],
  ['Hold / release',{type:'gesture'}],['Cancel',{type:'cancel'}],
  ['Check clearance',{type:'trial'}],['120 / 160 µm',{type:'toggleHeight'}],['Rotate coupon +90°',{type:'rotate90'}]
 ];
 controls.forEach(([label,a],i)=>{const [o]=plate(label,.187,.046,board, i%2?.097:-.097,.04-.05*Math.floor(i/2),0);machine.registerAction(o,a);panelHandles.push(o);});
 window.addEventListener('bts:themechange',()=>plateWriters.forEach(write=>write()));document.fonts?.ready.then(()=>plateWriters.forEach(write=>write()));
 const ray=new T.Raycaster(),p2=new T.Vector2();
 panelHandles.push(hitArea,power,mouse);
 const resetPose={front:[[.87,1.56,1.03],[0,1.14,0]],rear:[[0,1.18,-1.15],[0,1.12,0]],rearOblique:[[-.55,1.58,-1.15],[0,1.12,0]],side:[[1.20,1.43,0],[0,1.14,0]],controls:[[-.44,1.40,.55],[-.19,1.03,.111]],display:[[-.18,1.14,.31],[-.184,1.043,.044]],rightPanel:[[.40,1.26,.40],[.21,1.045,.045]],fixture:[[.10,1.32,.48],[0,1.015,.164]],opticsLeft:[[-.35,1.42,.43],[-.04,1.26,.16]],opticsRight:[[.35,1.42,.43],[.04,1.26,.16]],lifter:[[-.35,1.21,.28],[-.05,1.11,.06]],work:[[.035,1.156,.29],[0,1.055,.164]],micro:[[.0033,1.0576,.1679],[0,1.055,.164]]};
 function view(name){
  if(renderer.xr.isPresenting)return false;
  if(name==='scope'){scopeActive=true;scopeWitnessAt=-Infinity;orbit.enabled=false;return true;}
  const pose=resetPose[name];if(!pose)return false;
  scopeActive=false;orbit.enabled=true;const [a,b]=pose;camera.position.set(...a);orbit.target.set(...b);orbit.update();camera.updateMatrixWorld(true);
  const note=document.getElementById('scope-view-note');if(note){note.hidden=true;note.textContent='';}scopeReadout='';
  return true;
 }
 const resize=()=>{
  if(renderer.xr.isPresenting)return;
  const b=host.getBoundingClientRect();renderer.setSize(b.width,b.height,false);camera.aspect=b.width/b.height;camera.updateProjectionMatrix();
 };
 new ResizeObserver(resize).observe(host);resize();view('front');
 const pick=()=>machine.pick(ray,[board,bench]);
 let seen=null,drag=null,manualInput=null;
 function startManual(input){
  if(manualInput||seen!==null)return false;
  if(!act({type:'manualStart'}))return false;
  manualInput={...input,requested:0,contactAttempted:false};return true;
 }
 function changeManual(value){
  if(!manualInput||!isManualPhase(get().phase)||!Number.isFinite(value))return false;
  value=Math.round(Math.max(0,Math.min(1,value))*20)/20;
  if(value===manualInput.requested)return false;
  manualInput.requested=value;manualInput.contactAttempted=false;
  return value!==get().manualDemand&&act({type:'manualMove',value});
 }
 function endManual(cancel=false){
  if(!manualInput)return false;
  const input=manualInput;manualInput=null;
  if(input.kind==='pointer')orbit.enabled=!renderer.xr.isPresenting&&!scopeActive;
  if(!isManualPhase(get().phase))return false;
  return act({type:cancel?'cancel':'manualRelease'});
 }
 function worldPoint(o){
  camera.updateMatrixWorld(true);const p=o.getWorldPosition(new T.Vector3()).project(camera),b=renderer.domElement.getBoundingClientRect();
  return {x:b.left+b.width*(1+p.x)/2,y:b.top+b.height*(1-p.y)/2};
 }
 // Browser integration-test locator: discover a genuinely visible point
 // on the named physical control using the same occlusion-aware hit test.
 // Does not execute an action or move the model.
 function controlPoint(type){
  const physical=machine.physicalControl(type);
  if(!physical)return null;
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  const bb=new T.Box3().setFromObject(physical),rect=pointer.getBoundingClientRect();
  if(bb.isEmpty())return null;
  const corners=[];
  for(const x of [bb.min.x,bb.max.x])for(const y of [bb.min.y,bb.max.y])for(const z of [bb.min.z,bb.max.z]){
   const p=new T.Vector3(x,y,z).project(camera);corners.push([rect.left+rect.width*(1+p.x)/2,rect.top+rect.height*(1-p.y)/2]);
  }
  const minX=Math.max(rect.left,Math.min(...corners.map(p=>p[0]))),maxX=Math.min(rect.right,Math.max(...corners.map(p=>p[0])));
  const minY=Math.max(rect.top,Math.min(...corners.map(p=>p[1]))),maxY=Math.min(rect.bottom,Math.max(...corners.map(p=>p[1])));
  if(![minX,maxX,minY,maxY].every(Number.isFinite)||minX>maxX||minY>maxY)return null;
  // The result must actually be the intended action after all occlusion.
  for(let j=0;j<=12;j++)for(let i=0;i<=12;i++){
   const x=minX+(maxX-minX)*i/12,y=minY+(maxY-minY)*j/12;
   const action=getDesktopAction({clientX:x,clientY:y});
   if(action?.surface===physical.name&&(action.type!=='opticsTurn'||machine.optics.beginTurn(action.control,ray,get())))return {x,y};
  }
  return null;
 }
 function getDesktopAction(e){
  if(scopeActive||renderer.xr.isPresenting)return null;
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const a=renderer.domElement.getBoundingClientRect();
  p2.set((e.clientX-a.left)/a.width*2-1,-((e.clientY-a.top)/a.height*2-1));ray.setFromCamera(p2,camera);return pick();
 }
 function manualPressurePoint(pt,demand){
  if(getDesktopAction({clientX:pt.x,clientY:pt.y})?.surface!=='Manual_Z_Trigger')return null;
  const target=machine.manualDragTarget(ray,demand);if(!target)return null;
  const p=target.project(camera),b=renderer.domElement.getBoundingClientRect();
  return {x:b.left+b.width*(1+p.x)/2,y:b.top+b.height*(1-p.y)/2};
 }
 function fixturePoint(pt,kind,value){
  const picked=getDesktopAction({clientX:pt.x,clientY:pt.y});if(picked?.type!==kind)return null;
  const target=kind==='grossDrag'?machine.grossDragTarget(ray,grossOffsetOf(get()),value):kind==='rotateDrag'?machine.rotateDragTarget(ray,get().turnDeg,value):null;
  if(!target)return null;const p=target.project(camera),b=renderer.domElement.getBoundingClientRect();
  return {x:b.left+b.width*(1+p.x)/2,y:b.top+b.height*(1-p.y)/2};
 }
 function opticalPoint(pt,control,value){
  const picked=getDesktopAction({clientX:pt.x,clientY:pt.y});if(picked?.type!=='opticsTurn'||picked.control!==control)return null;
  const start=machine.optics.beginTurn(control,ray,get()),target=machine.optics.turnTarget(start,value);
  if(!target)return null;const p=target.project(camera),b=renderer.domElement.getBoundingClientRect();
  return {x:b.left+b.width*(1+p.x)/2,y:b.top+b.height*(1-p.y)/2};
 }
 const pointer=renderer.domElement;
 pointer.addEventListener('pointerdown',e=>{
  const a=getDesktopAction(e);if(!a)return; e.stopImmediatePropagation();pointer.setPointerCapture(e.pointerId);
  if(a.type==='gesture'){if(!manualInput&&act({type:'press'}))seen=e.pointerId;}
  else if(a.type==='manualZ'){
   const start=machine.beginManualDrag(ray);
   if(start&&startManual({kind:'pointer',id:e.pointerId,start}))orbit.enabled=false;
  }else if(a.type==='mouseDrag'){
   // Translate the real Multi Mouse along its plane; 6:1 physical ratio.
   const start=machine.beginMouseDrag(ray,get().offset);
   if(start){drag={id:e.pointerId,start,kind:'fine'};orbit.enabled=false;}
  }else if(a.type==='opticsTurn'){
   const start=machine.optics.beginTurn(a.control,ray,get());
   if(start){drag={id:e.pointerId,start,kind:'opticsTurn'};orbit.enabled=false;}
  }else if(a.type==='scopeView'){view('scope');}
  else if(a.type==='grossDrag'||a.type==='rotateDrag'){
   const start=a.type==='grossDrag'?machine.beginGrossDrag(ray,grossOffsetOf(get())):machine.beginRotateDrag(ray,get().turnDeg);
   if(start){drag={id:e.pointerId,start,kind:a.type};orbit.enabled=false;}
  }else{machine.pulseSurface(a,performance.now());act(a);}
 },true);
 pointer.addEventListener('pointermove',e=>{
  const hand=manualInput?.kind==='pointer'&&manualInput.id===e.pointerId;
  if(!hand&&drag?.id!==e.pointerId)return;
  const a=pointer.getBoundingClientRect();p2.set((e.clientX-a.left)/a.width*2-1,-((e.clientY-a.top)/a.height*2-1));
  ray.setFromCamera(p2,camera);
  if(hand){const demand=machine.manualDragDemand(ray,manualInput.start);if(demand!==null)changeManual(demand);return;}
  if(drag.kind==='grossDrag'){
   const step=machine.grossDragStep(ray,drag.start,grossOffsetOf(get()),get().offset);if(step?.some(v=>Math.abs(v)>1e-8))act({type:'grossJog',step});
  }else if(drag.kind==='opticsTurn'){
   const value=machine.optics.turnValue(ray,drag.start);if(value!==null&&value!==opticsOf(get())[drag.start.key])act({type:'scopeSet',field:drag.start.key,value});
  }else if(drag.kind==='rotateDrag'){
   const value=machine.rotateDragValue(ray,drag.start);if(value!==null&&value!==get().turnDeg)act({type:'rotate',value});
  }else{
   const step=machine.mouseDragStep(ray,drag.start,get().offset);if(step?.some(v=>Math.abs(v)>1e-10))act({type:'jog',step});
  }
 });
 function releaseDrag(e){if(drag?.id===e.pointerId){drag=null;orbit.enabled=!renderer.xr.isPresenting&&!scopeActive;}}
 const manualPointer=e=>manualInput?.kind==='pointer'&&manualInput.id===e.pointerId;
 pointer.addEventListener('pointerup',e=>{releaseDrag(e);if(manualPointer(e))endManual();if(seen===e.pointerId){seen=null;act({type:'release'});}});
 pointer.addEventListener('pointercancel',e=>{releaseDrag(e);if(manualPointer(e))endManual(true);if(seen===e.pointerId){seen=null;act({type:'cancel'});}});
 pointer.addEventListener('lostpointercapture',e=>{releaseDrag(e);if(manualPointer(e))endManual(true);if(seen===e.pointerId){seen=null;act({type:'cancel'});}});
 function abortDesktop(){
  if(renderer.xr.isPresenting)return;
  drag=null;orbit.enabled=!scopeActive;
  if(manualInput)endManual(true);
  if(seen!==null||get().phase!=='reset'){seen=null;act({type:'cancel'});}
 }
 window.addEventListener('blur',abortDesktop);document.addEventListener('visibilitychange',()=>{if(document.hidden)abortDesktop();});
 const rig=new T.Group();rig.position.set(0,0,1.02);scene.add(rig);
 let activeSession=null,lastRef=null,xrHeld=null,xrOptics=null;const controller=new T.Vector3(),rotation=new T.Matrix4();
 const trackedRay=(frame,source,ref)=>{
  try{const p=frame.getPose(source.targetRaySpace,ref);if(!p)return false;
   rig.updateWorldMatrix(true,false);scene.updateMatrixWorld(true);rotation.fromArray(p.transform.matrix).premultiply(rig.matrixWorld);controller.setFromMatrixPosition(rotation);
   ray.set(controller,new T.Vector3(0,0,-1).transformDirection(rotation));return true;
  }catch{return false;}
 };
 const xrPick=(e,ref)=>trackedRay(e.frame,e.inputSource,ref)?pick():null;
 function abortXR(){xrOptics=null;if(manualInput?.kind==='xr')endManual(true);if(xrHeld||get().phase!=='reset'){xrHeld=null;act({type:'cancel'});}}
 async function enter(){
  scopeActive=false;const note=document.getElementById('scope-view-note');if(note)note.hidden=true;
  const session=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor'],optionalFeatures:['hand-tracking']});
  scene.updateMatrixWorld(true);rig.add(camera);camera.position.set(0,0,0);camera.quaternion.identity();orbit.enabled=false;
  try{await renderer.xr.setSession(session);}catch(e){scene.attach(camera);orbit.enabled=true;view('front');await session.end().catch(()=>{});throw e;}
  const ref=renderer.xr.getReferenceSpace();activeSession=session;lastRef=ref;
  const live=e=>session.visibilityState==='visible'&&Array.from(session.inputSources).includes(e.inputSource);
  ref?.addEventListener('reset',abortXR);
  session.addEventListener('selectstart',e=>{
   if(!live(e)||xrHeld||manualInput||xrOptics)return;
   const a=xrPick(e,ref);
   if(a?.type==='gesture'&&act({type:'press'}))xrHeld=e.inputSource;
   if(a?.type==='opticsTurn'){
    const start=machine.optics.beginTurn(a.control,ray,get());if(start)xrOptics={source:e.inputSource,start};return;
   }
   if(a?.type==='manualZ'){
    const analog=e.inputSource.gamepad?.buttons?.[0]?.value;
    if(e.inputSource.hand||!Number.isFinite(analog)){act({type:'unsupported',notice:'Manual Z analog input uses a tracked XR controller trigger or desktop pressure control. Tracked-hand pressure is not yet implemented.'});return;}
    startManual({kind:'xr',source:e.inputSource});
   }
  });
  session.addEventListener('select',e=>{
   if(xrOptics?.source===e.inputSource||manualInput?.kind==='xr'&&manualInput.source===e.inputSource)return;
   if(xrHeld===e.inputSource){if(live(e)){xrHeld=null;act({type:'release'});}else abortXR();return;}
   if(!live(e))return;const a=xrPick(e,ref);
   if(a?.type==='scopeView'){act({type:'unsupported',notice:'The geometric objective view currently uses the desktop viewport; an in-room XR inspection surface remains to be integrated.'});return;}
   if(a?.type==='opticsTurn')return;
   if(a&&['grossDrag','rotateDrag'].includes(a.type)){act({type:'unsupported',notice:'Direct gross/rotary grab is currently desktop modeled; tracked XR drag is not yet verified.'});return;}
   if(a&&a.type!=='gesture'&&a.type!=='mouseDrag'&&a.type!=='manualZ'){machine.pulseSurface(a,performance.now());act(a);}
  });
  session.addEventListener('selectend',e=>{
   if(xrOptics?.source===e.inputSource){xrOptics=null;return;}
   if(manualInput?.kind==='xr'&&manualInput.source===e.inputSource){
    let tracked=false;try{tracked=live(e)&&!!e.frame.getPose(e.inputSource.targetRaySpace,ref);}catch{}
    endManual(!tracked);return;
   }
   if(xrHeld===e.inputSource)abortXR();
  });
  session.addEventListener('visibilitychange',()=>{if(session.visibilityState!=='visible')abortXR();});
  session.addEventListener('inputsourceschange',()=>{const inputs=Array.from(session.inputSources);if(xrHeld&&!inputs.includes(xrHeld)||xrOptics&&!inputs.includes(xrOptics.source)||manualInput?.kind==='xr'&&!inputs.includes(manualInput.source))abortXR();});
  session.addEventListener('end',()=>{ref?.removeEventListener('reset',abortXR);abortXR();activeSession=null;lastRef=null;scene.attach(camera);orbit.enabled=true;resize();view('front');},{once:true});
 }
 renderer.setAnimationLoop((t,frame)=>{
  if(frame&&xrHeld&&activeSession&&lastRef){try{if(!frame.getPose(xrHeld.targetRaySpace,lastRef))abortXR();}catch{abortXR();}}
  if(manualInput?.kind==='xr'){
   const source=manualInput.source;let tracked=false;
   try{tracked=!!frame&&activeSession?.visibilityState==='visible'&&Array.from(activeSession.inputSources).includes(source)&&!!frame.getPose(source.targetRaySpace,lastRef);}catch{}
   const value=source.gamepad?.buttons?.[0]?.value;
   if(!tracked||!Number.isFinite(value))abortXR();else changeManual(value);
  }
  if(xrOptics){
   const active=xrOptics;
   if(!frame||activeSession?.visibilityState!=='visible'||!Array.from(activeSession.inputSources).includes(active.source)||!trackedRay(frame,active.source,lastRef))xrOptics=null;
   else{const value=machine.optics.turnValue(ray,active.start);if(value!==null&&value!==opticsOf(get())[active.start.key])act({type:'scopeSet',field:active.start.key,value});}
  }
  if(manualInput&&manualInput.kind!=='xr'&&document.hidden)abortDesktop();
  let s=get();
  if(manualInput&&!isManualPhase(s.phase)){manualInput=null;if(!renderer.xr.isPresenting)orbit.enabled=!scopeActive;}
  machine.advance(s,t);
  // Commit only while the same deliberate input is still held at full
  // pressure and the actual rendered tip is at the selected target. A
  // release or lost input clears this condition before any later frame.
  if(manualInput&&!manualInput.contactAttempted&&isManualApproach(s.phase)&&s.manualDemand===1&&
     performance.now()>=Math.max(s.manualReadyAt,s.stageReadyAt)&&machine.manualContactReady(s)){
   manualInput.contactAttempted=true;act({type:'manualContact'});s=get();
  }
  if(scopeActive&&!renderer.xr.isPresenting){
   const rect=host.getBoundingClientRect(),witness=t-scopeWitnessAt>170;
   const r=machine.optics.geometry(s,tip,scopeCamera,rect.width/Math.max(rect.height,1),{visibility:witness});
   if(witness){scopeWitness=r;scopeWitnessAt=t;}
   const note=document.getElementById('scope-view-note');
   const obstruction=scopeWitness?.viewObstructed?' · SOURCE SIGHTLINE BLOCKED by '+scopeWitness.firstOpaqueSurface:'';
   const words='GEOMETRIC OBJECTIVE VIEW · '+r.fieldDiameterMm.toFixed(2)+' mm reference field width · modeled focus-plane error '+r.focusErrorMm.toFixed(2)+' mm · tip axis offset '+r.lateralTargetErrorMm.toFixed(2)+' mm'+obstruction+'. Actual geometry occlusion retained; no measured optical resolution or calibrated stereo image.';
   if(note&&words!==scopeReadout){note.textContent=words;note.hidden=false;scopeReadout=words;}
   renderer.render(scene,scopeCamera);
  }else{if(!renderer.xr.isPresenting)orbit.update();renderer.render(scene,camera);}
 });
 const sync=(state,readout)=>{updateStatus(readout);plan.needsUpdate=true;};
 function restoreParkedPose(state){
  // Retire any old transient input lease. Imported/new sample state is a
  // historical parked pose, not a command to move through the old machine.
  const captured=[drag?.id,seen,manualInput?.kind==='pointer'?manualInput.id:null].filter(Number.isFinite);
  drag=null;seen=null;manualInput=null;xrHeld=null;xrOptics=null;
  for(const id of captured)if(pointer.hasPointerCapture(id))pointer.releasePointerCapture(id);
  orbit.enabled=!renderer.xr.isPresenting&&!scopeActive;
  machine.restoreParkedPose(state,performance.now());
 }
 const audit=()=>({profileAction:worldPoint(panelHandles[4]),semi:worldPoint(hitArea),semiWorld:hitArea.getWorldPosition(new T.Vector3()).toArray(),buttons:panelHandles.slice(0,8).map(o=>o.getWorldPosition(new T.Vector3()).toArray()),rig:rig.position.toArray(),stage:stage.position.toArray(),gross:machine.parts.gross.position.toArray(),holderQuaternion:machine.parts.holder.quaternion.toArray(),jawX:jaw.position.x,mouse:mouse.position.toArray(),tip:tip.getWorldPosition(new T.Vector3()).toArray(),tipLiftM:mechanism.actualH,lifterQuaternion:machine.parts.lifter.quaternion.toArray(),optics:machine.optics.geometry(get(),tip,null,1,{visibility:scopeActive}),focusKnobQuaternion:machine.optics.controls.focusLeft.quaternion.toArray(),zoomKnobQuaternion:machine.optics.controls.zoomLeft.quaternion.toArray(),scopeActive,cyclePoseReady:machine.cyclePoseReady(get()),stagePoseReady:machine.stagePoseReady(get()),headMotionReady:machine.headMotionReady(get()),manualContactReady:machine.manualContactReady(get()),manualInput:manualInput?.kind??null,lcdRows:machine.lcd.rows(),areaLight:machine.lamp.visible,power:worldPoint(power),mouseScreen:worldPoint(mouse),handSources:activeSession?Array.from(activeSession.inputSources).filter(x=>x.hand).length:0,immersive:renderer.xr.isPresenting});
 return {view,sync,enter,audit,controlPoint,manualPressurePoint,fixturePoint,opticalPoint,restoreParkedPose,motionReady:machine.motionReady,stagePoseReady:machine.stagePoseReady,grossPoseReady:machine.grossPoseReady,headMotionReady:machine.headMotionReady,cyclePoseReady:machine.cyclePoseReady,manualContactReady:machine.manualContactReady,
  accessibleManualStart:()=>startManual({kind:'accessible'}),accessibleManualMove:value=>manualInput?.kind==='accessible'&&changeManual(value),
  accessibleManualRelease:()=>manualInput?.kind==='accessible'&&endManual()};
}
