import * as T from 'three';
import {detailedModel,createDetailedStockLoader} from './model-asset.mjs';
import {createDirectHandXRQA,createDirectHandEntryGuard,currentDirectHandSession} from './direct-manual-xr-qa.mjs';
import {createNativeRig} from './native-rig.mjs';
import {isManualPhase,isManualApproach,grossOffsetOf,opticsOf,pad,activeChannel} from './device.mjs';
import {fitPerspective,hasPhysicalCameraInput,cameraInputPolicy,viewportChangeRequiresCancel,capturePointerProjection,pointerProjectionValid,pointerNDC} from './metric-camera.mjs';
import {studioReflection} from './studio-light.mjs';
import {createRenderGate,liveSceneWitness} from './render-gate.mjs';
import {createStartupScope,disposeOwnedGraph} from './startup-resources.mjs';
import {createSourceInspection} from './pcb-inspection.mjs';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {GLTFLoader} from '/simulations/foundry/cleanroom-gltf.js';
const mk=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.57,...opts});
const box=(w,h,d,c)=>new T.Mesh(new T.BoxGeometry(w,h,d),c);
export async function buildScene(host,get,act,profile,onGraphicsLost=()=>{},onSourcePick=()=>{},onSourceView=()=>{},directQA=null){
 const life=createStartupScope(),materials=new Set(),textures=new Set();
 try{
 // Fail source retrieval, checksum or model validation before allocating
 // a renderer, listeners, scene input or any visible canvas.
 const bts=await detailedModel(directQA?await createDetailedStockLoader():new GLTFLoader());
 life.defer(61,'unattached detailed source',()=>{if(!bts.parent)disposeOwnedGraph(bts);});
 const scene=new T.Scene(),dark=()=>document.documentElement.dataset.theme==='dark',gate=createRenderGate();
 life.defer(60,'owned standalone graph',()=>disposeOwnedGraph(scene,{materials,textures}));
 let sceneReady=false,sourceInspection=null,xrRequestPending=false;
 const sourceActive=()=>sourceInspection?.isActive()===true;
 const invalidate=(tail=0)=>gate.invalidate(performance.now(),tail);
 const floorFinish=mk(dark()?0x302f2d:0xe8dfce);materials.add(floorFinish);
 const theme=()=>{const c=dark()?0x302f2d:0xe8dfce;scene.background=new T.Color(c);floorFinish.color.set(c);sourceInspection?.theme(dark());invalidate();};
 theme();life.listen(window,'bts:themechange',theme);
 const camera=new T.PerspectiveCamera(42,1,.00016,24),scopeCamera=new T.OrthographicCamera();
 let activePreset='threeQuarter',manualCamera=false,fitWitness=null,contactWitness=null,macroReadout='',boardRequested=false,lastViewport=null,resizeCancels=0,rayGeometryCancels=0;
 let seen=null,drag=null,manualInput=null,acquisition=null;
 let scopeActive=false,scopeReadout='',scopeWitnessAt=-Infinity,scopeWitness=null;
 const renderer=new T.WebGLRenderer({antialias:true});
 life.defer(100,'renderer animation',()=>renderer.setAnimationLoop(null));
 life.defer(43,'renderer',()=>renderer.dispose());
 life.defer(42,'graphics context',()=>renderer.forceContextLoss());
 life.defer(41,'renderer canvas',()=>renderer.domElement.remove());
 renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 host.append(renderer.domElement);renderer.domElement.setAttribute('aria-label','Interactive 3D wedge bonder. Hold the right-hand Semi Auto control.');
 function handleGraphicsLoss(){
  // Reject synthetic lookalike events. Once actual WebGL is lost, never
  // auto-rearm the instrument even if Three restores the graphics context.
  if(!renderer.getContext().isContextLost()||!gate.lose())return false;
  try{if(sceneReady){if(renderer.xr.isPresenting)abortXR();else abortDesktop();}}
  finally{try{onGraphicsLost();}finally{renderer.setAnimationLoop(null);if(sceneReady&&activeSession)activeSession.end().catch(()=>{});}}
  return true;
 }
 life.listen(renderer.domElement,'webglcontextlost',handleGraphicsLoss);
 function checkGraphicsAvailable(){if(life.closed||gate.lost)return false;if(renderer.getContext().isContextLost()){handleGraphicsLoss();return false;}return true;}
 const orbit=new OrbitControls(camera,renderer.domElement);life.defer(80,'orbit input',()=>orbit.dispose());orbit.enableDamping=true;orbit.target.set(0,1.14,0);
 orbit.addEventListener('start',()=>{manualCamera=true;invalidate();});
 orbit.addEventListener('change',()=>invalidate());
 const environment=studioReflection(T,renderer);life.defer(50,'studio reflection',()=>environment.dispose());scene.environment=environment.texture;scene.environmentIntensity=.72;
 scene.add(new T.HemisphereLight(0xfff8e9,0x918d84,.70));
 const key=new T.DirectionalLight(0xfff3dd,2.05);key.position.set(-1.4,2.6,1.7);key.target.position.set(0,1.13,0);scene.add(key,key.target);key.castShadow=true;
 key.shadow.camera.left=-1.2;key.shadow.camera.right=1.2;key.shadow.camera.top=1.2;key.shadow.camera.bottom=-1.2;key.shadow.camera.near=.25;key.shadow.camera.far=5.5;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.00008;key.shadow.normalBias=.0004;
 for(const [p,n,c] of [[[1.9,2.2,.9],.73,0xf1f6ff],[[.15,2.5,-1.7],.82,0xfffaf0]]){const l=new T.DirectionalLight(c,n);l.position.set(...p);l.target.position.set(0,1.13,0);scene.add(l,l.target);}
 const base=mk(0x9a9184),steel=mk(0x595a56);materials.add(base);materials.add(steel);
 const bench=box(1.45,.06,.97,base);bench.position.y=.87;bench.receiveShadow=true;bench.castShadow=true;scene.add(bench);
 for(const x of [-.65,.65])for(const z of [-.36,.36]){const leg=box(.05,.86,.05,steel);leg.position.set(x,.43,z);leg.castShadow=true;leg.receiveShadow=true;scene.add(leg);}
 const floor=box(12,.04,12,floorFinish);floor.position.y=-.022;floor.receiveShadow=true;scene.add(floor);
 bts.position.set(0,.90,0);scene.add(bts);
 let readProgramMemory=()=>null;
 const machine=createNativeRig(T,bts,{programMemory:s=>readProgramMemory(s)}),{mechanism,hitArea}=machine;life.defer(70,'native donor rig',()=>machine.dispose());
 bts.traverse(o=>{if(o.isMesh&&o.material?.visible!==false){o.castShadow=true;o.receiveShadow=true;}});
 
 const {stage,tip,semi,mouse,jaw,power}=machine.parts;
 const panelHandles=[];
 const plan=new T.CanvasTexture(profile);textures.add(plan);plan.colorSpace=T.SRGBColorSpace;
 const plateWriters=[];
 function plate(text,w,h,parent,x,y,z){
  const a=document.createElement('canvas');a.width=480;a.height=112;const g=a.getContext('2d');
  const t=new T.CanvasTexture(a);textures.add(t);t.colorSpace=T.SRGBColorSpace;
  const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,side:T.FrontSide,toneMapped:false}));o.position.set(x,y,z);parent.add(o);
  let last=text;
  const write=value=>{last=value;const mode=dark();g.fillStyle=mode?'#262523':'#f5f1e6';g.fillRect(0,0,480,112);g.strokeStyle=mode?'#d5c4a5':'#292720';g.lineWidth=4;g.strokeRect(3,3,474,106);g.fillStyle=mode?'#eee5d5':'#111111';g.font='700 34px Twentieth Century, TeX Gyre Schola, Arial';g.textBaseline='middle';g.textAlign='center';g.fillText(last,240,56,452);t.needsUpdate=true;invalidate();};
  plateWriters.push(()=>write(last));write(text);return [o,write];
 }
 const board=new T.Group();board.position.set(-.55,1.38,.12);board.rotation.y=.20;scene.add(board);board.visible=false;
 function updateBoard(){const visible=renderer.xr.isPresenting||boardRequested&&host.clientWidth>=600;if(board.visible!==visible)invalidate();board.visible=visible;const b=document.getElementById('practice-panel');if(b){b.disabled=!renderer.xr.isPresenting&&host.clientWidth<600;b.setAttribute('aria-pressed',String(board.visible));}}
 function togglePractice(){boardRequested=!boardRequested;updateBoard();return board.visible;}
 plate('PRACTICE CONTROLS · ALTERNATES',.39,.042,board,0,.19,0);
 const [statusPlate,updateStatus]=plate('',.39,.074,board,0,.12,0);
 const p3=new T.Mesh(new T.PlaneGeometry(.38,.132),new T.MeshBasicMaterial({map:plan,side:T.FrontSide,toneMapped:false}));p3.position.set(0,-.26,0);board.add(p3);
 const controls=[
  ['Virtual power',{type:'power'}],['Seat coupon',{type:'mount'}],
  ['First pad',{type:'aim',index:0}],['Second pad',{type:'aim',index:1}],
  ['Hold / release',{type:'gesture'}],['Cancel',{type:'cancel'}],
  ['Check clearance',{type:'trial'}],['120 / 160 µm',{type:'toggleHeight'}],['Rotate coupon +90°',{type:'rotate90'}]
 ];
 controls.forEach(([label,a],i)=>{const [o]=plate(label,.187,.046,board, i%2?.097:-.097,.04-.05*Math.floor(i/2),0);machine.registerAction(o,a);panelHandles.push(o);});
 life.listen(window,'bts:themechange',()=>plateWriters.forEach(write=>write()));document.fonts?.ready.then(()=>{if(!life.closed)plateWriters.forEach(write=>write());});
 const ray=new T.Raycaster(),p2=new T.Vector2();
 panelHandles.push(hitArea,power,mouse);
 const exteriorFit={front:[0,0,1],threeQuarter:[.87,.42,1.03],rear:[0,0,-1],side:[1,0,0]};
 const componentFit={controls:['Keypad',[-.03,.285,.097]],display:['Digital_Control',[.004,.097,.266]],rightPanel:['Temperature_Panel',[.025,.074,.16]]};
 const resetPose={rearOblique:[[-.55,1.58,-1.15],[0,1.12,0]],fixture:[[.10,1.32,.48],[0,1.015,.164]],opticsLeft:[[-.35,1.42,.43],[-.04,1.26,.16]],opticsRight:[[.35,1.42,.43],[.04,1.26,.16]],lifter:[[-.35,1.21,.28],[-.05,1.11,.06]],work:[[.035,1.156,.29],[0,1.055,.164]],micro:[[.0033,1.0576,.1679],[0,1.055,.164]]};
 function actualContactFrame(){
  const s=get(),p=pad(s,s.ids[activeChannel(s)]);bts.updateWorldMatrix(true,true);
  let point=machine.parts.origin.getWorldPosition(new T.Vector3());
  if(s.mounted&&p){const v=new T.Vector3((p.centerUm[0]-s.ctr[0])*1e-6,p.centerUm[2]*1e-6,-(p.centerUm[1]-s.ctr[1])*1e-6);point=machine.payload.localToWorld(v);}
  const actual=tip.getWorldPosition(new T.Vector3()),padWorld=point.clone();
  if(s.mounted&&actual.distanceTo(point)<.0015)point.lerp(actual,.35);
  const off=new T.Vector3(.0015,.0010,.0024);off.applyQuaternion(bts.getWorldQuaternion(new T.Quaternion()));
  camera.position.copy(point).add(off);camera.up.set(0,1,0);orbit.target.copy(point);camera.lookAt(point);camera.updateMatrixWorld(true);
  contactWitness={phase:s.phase,padId:s.mounted?p?.id??null:null,padWorld:padWorld.toArray(),tipWorld:actual.toArray(),padNDC:padWorld.clone().project(camera).toArray(),tipNDC:actual.clone().project(camera).toArray(),tipLiftUm:mechanism.actualH*1e6,cameraWorld:camera.position.toArray()};
  const note=document.getElementById('macro-view-note');
  if(note){const words='EXTERNAL GEOMETRIC CONTACT VIEW · '+(s.mounted?p?.id??'Selected pad':'No seated sample')+' · actual modeled tip '+Math.round(mechanism.actualH*1e6)+' µm above the neutral bond plane. Physical model at its original scale; not a calibrated optical image.';if(words!==macroReadout){macroReadout=words;note.textContent=words;}note.hidden=false;}
 }
 function measureFit(box){
  let max=0;
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
   const p=new T.Vector3(x,y,z).project(camera);max=Math.max(max,Math.abs(p.x),Math.abs(p.y));
  }
  return {maximumNDC:max,bounds:[box.min.toArray(),box.max.toArray()],aspect:camera.aspect};
 }
 const physicalInputState=()=>({semiHeld:seen!==null,dragHeld:drag!==null,manualPointer:manualInput?.kind==='pointer'});
 const physicalHeld=()=>hasPhysicalCameraInput(physicalInputState());
 const frozenManualContact=()=>manualInput?.kind==='pointer'&&manualInput.viewFrozen===true&&['manualContact1','manualContact2'].includes(get().phase);
 function checkAcquisition(){
  if(!physicalHeld()||frozenManualContact())return true;
  if(pointerProjectionValid(acquisition,camera,renderer.domElement.getBoundingClientRect()))return true;
  rayGeometryCancels++;abortDesktop();return false;
 }
 function openSource(channel,face){
  if(!checkGraphicsAvailable())return {ok:false,notice:'Graphics view unavailable. Reload before source inspection.'};
  if(renderer.xr.isPresenting||xrRequestPending||activeSession||physicalHeld()||manualInput||get().phase!=='reset'||!machine.cyclePoseReady(get()))
   return {ok:false,notice:'Return to the parked, visibly settled desktop instrument before opening the source demonstration.'};
  try{
   if(!sourceInspection){const view=createSourceInspection(T,scene,{onPick:onSourcePick,invalidate});sourceInspection=view;life.defer(75,'nominal source inspection',()=>view.dispose());}
   if(!sourceInspection.setSelection(channel,face))return {ok:false,notice:'Select a valid source channel and connector face.'};
   const rect=host.getBoundingClientRect();sourceInspection.viewport(rect.width,rect.height);sourceInspection.theme(dark());
   sourceInspection.setActive(true);orbit.enabled=false;renderer.domElement.setAttribute('aria-label','Read-only nominal 64D source design. Inspect independent PCB or die artwork by source rays.');
   for(const id of ['scope-view-note','macro-view-note']){const note=document.getElementById(id);if(note)note.hidden=true;}
   invalidate();return {ok:true,notice:'Source demonstration only. Machine input is inactive; no workpiece or program changes.'};
  }catch(error){sourceInspection?.setActive(false);orbit.enabled=!scopeActive;invalidate();return {ok:false,notice:'Source demonstration unavailable: '+error.message};}
 }
 function closeSource(){
  if(!checkGraphicsAvailable()||!sourceActive())return false;
  sourceInspection.setActive(false);renderer.domElement.setAttribute('aria-label','Interactive 3D wedge bonder. Hold the right-hand Semi Auto control.');
  orbit.enabled=!scopeActive;const b=host.getBoundingClientRect();
  if(b.width>0&&b.height>0){camera.aspect=b.width/b.height;camera.updateProjectionMatrix();if(!manualCamera&&!scopeActive&&(exteriorFit[activePreset]||componentFit[activePreset]))view(activePreset);}
  invalidate();return true;
 }
 function withSource(fn){return checkGraphicsAvailable()&&sourceActive()?fn(sourceInspection):false;}
 function sourcePoint(kind,id){
  return liveSceneWitness(checkGraphicsAvailable,()=>{
   if(!sourceActive()||!renderAudit().sourceFinalPainted)return null;const point=sourceInspection.witnessPoint(kind,id),rect=renderer.domElement.getBoundingClientRect();
   if(!point||!(rect.width>0&&rect.height>0))return null;
   return {x:rect.left+rect.width*(1+point.x)/2,y:rect.top+rect.height*(1-point.y)/2};
  })();
 }
 function renderAudit(){
  const a=gate.audit(get(),machine.cyclePoseReady(get())),source=sourceActive();
  return {...a,viewKind:source?'source-demonstration':'instrument',sourceFinalPainted:source&&a.finalPainted,finalPainted:!source&&a.finalPainted};
 }
 function view(name){
  if(sourceActive()||!checkGraphicsAvailable()||renderer.xr.isPresenting||!['scope','contact'].includes(name)&&!exteriorFit[name]&&!componentFit[name]&&!resetPose[name])return false;
  if(physicalHeld()&&!checkAcquisition())return false;
  const policy=cameraInputPolicy(name,get().phase,physicalInputState());
  if(!policy.allowed){act({type:'unsupported',notice:'Release the physical control before changing camera.'});return false;}
  if(policy.freezeManual)manualInput.viewFrozen=true;
  activePreset=name;manualCamera=false;fitWitness=null;contactWitness=null;invalidate();
  const scopeNote=document.getElementById('scope-view-note'),macroNote=document.getElementById('macro-view-note');
  if(macroNote){macroNote.hidden=true;macroNote.textContent='';}macroReadout='';
  if(name==='scope'){scopeActive=true;scopeWitnessAt=-Infinity;orbit.enabled=false;return true;}
  scopeActive=false;orbit.enabled=!manualInput&&!drag&&seen===null;
  if(scopeNote){scopeNote.hidden=true;scopeNote.textContent='';}scopeReadout='';
  if(name==='contact'){actualContactFrame();if(!physicalHeld())orbit.update();return true;}
  if(exteriorFit[name]||componentFit[name]){
   const info=componentFit[name],subject=info?bts.getObjectByName(info[0]):bts;
   if(!subject)throw Error('Missing exact source viewer component '+name);
   const bounds=new T.Box3().setFromObject(subject,true),dir=new T.Vector3(...(info?info[1]:exteriorFit[name]));
   const fitted=fitPerspective(T,camera,bounds,dir,{margin:.86});orbit.target.copy(fitted.center);orbit.update();camera.updateMatrixWorld(true);fitWitness=measureFit(bounds);return true;
  }
  const pose=resetPose[name];if(!pose)return false;
  const [a,b]=pose;camera.up.set(0,1,0);camera.position.set(...a);orbit.target.set(...b);orbit.update();camera.updateMatrixWorld(true);
  return true;
 }
 const resize=()=>{
  if(!checkGraphicsAvailable()||renderer.xr.isPresenting)return;
  invalidate();const b=host.getBoundingClientRect();
  if(!frozenManualContact()&&viewportChangeRequiresCancel(lastViewport,[b.width,b.height],physicalInputState())){resizeCancels++;abortDesktop();}
  lastViewport=[b.width,b.height];if(!(b.width>0&&b.height>0))return;renderer.setSize(b.width,b.height,false);camera.aspect=b.width/b.height;camera.updateProjectionMatrix();updateBoard();
  if(sourceActive()){sourceInspection.viewport(b.width,b.height);onSourceView();return;}
  if(!manualCamera&&!scopeActive&&(exteriorFit[activePreset]||componentFit[activePreset]))view(activePreset);
 };
 const viewportObserver=new ResizeObserver(resize);life.defer(85,'viewport observer',()=>viewportObserver.disconnect());viewportObserver.observe(host);resize();view('threeQuarter');
 const pick=()=>machine.pick(ray,[board,bench]);
 function startManual(input){
  if(manualInput||seen!==null)return false;
  if(!act({type:'manualStart'}))return false;
  manualInput={...input,requested:0,contactAttempted:false,viewFrozen:false};return true;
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
  if(!checkGraphicsAvailable()||sourceActive()||scopeActive||renderer.xr.isPresenting||handEntry?.hasPending())return null;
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
 life.listen(pointer,'pointerdown',e=>{
  if(!checkGraphicsAvailable()||physicalHeld()){e.stopImmediatePropagation();return;}
  if(sourceActive()){
   e.stopImmediatePropagation();
   const rect=renderer.domElement.getBoundingClientRect();
   if(e.button===0&&rect.width>0&&rect.height>0&&renderAudit().sourceFinalPainted)sourceInspection.pickNDC(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
   return;
  }
  const a=getDesktopAction(e);if(!a)return;
  const projection=capturePointerProjection(camera,pointer.getBoundingClientRect());
  e.stopImmediatePropagation();pointer.setPointerCapture(e.pointerId);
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
  }else{machine.pulseSurface(a,performance.now());invalidate(220);act(a);}
  if(physicalHeld()){acquisition=projection;orbit.enabled=false;checkAcquisition();}
 },{capture:true});
 life.listen(pointer,'pointermove',e=>{
  const hand=manualInput?.kind==='pointer'&&manualInput.id===e.pointerId;
  if(!hand&&drag?.id!==e.pointerId)return;
  if(!checkGraphicsAvailable())return;
  if(hand&&frozenManualContact())return;
  if(!checkAcquisition())return;
  pointerNDC(acquisition,e.clientX,e.clientY,p2);ray.setFromCamera(p2,acquisition.camera);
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
 const ownsPointer=e=>manualPointer(e)||drag?.id===e.pointerId||seen===e.pointerId;
 function finishPointer(e,cancel=false){
  if(!ownsPointer(e))return;
  if(!cancel&&(!checkGraphicsAvailable()||!checkAcquisition()))return;
  releaseDrag(e);
  if(manualPointer(e))endManual(cancel);
  if(seen===e.pointerId){seen=null;act({type:cancel?'cancel':'release'});}
  if(!physicalHeld()){acquisition=null;orbit.enabled=!renderer.xr.isPresenting&&!scopeActive;}
 }
 life.listen(pointer,'pointerup',e=>finishPointer(e));
 life.listen(pointer,'pointercancel',e=>finishPointer(e,true));
 life.listen(pointer,'lostpointercapture',e=>finishPointer(e,true));
 function abortDesktop(){
  if(renderer.xr.isPresenting)return;
  const captured=[drag?.id,seen,manualInput?.kind==='pointer'?manualInput.id:null].filter(Number.isFinite);
  drag=null;acquisition=null;orbit.enabled=!scopeActive&&!sourceActive();
  if(manualInput)endManual(true);
  if(seen!==null||get().phase!=='reset'){seen=null;act({type:'cancel'});}
  for(const id of captured)if(pointer.hasPointerCapture(id))pointer.releasePointerCapture(id);
 }
 life.listen(window,'blur',abortDesktop);life.listen(document,'visibilitychange',()=>{if(document.hidden)abortDesktop();});
 // The app parks custody before releasing an initialized scene after a
 // startup handoff error. Tear down local acquisition without dispatching
 // another release/contact; listeners are aborted first by the scope.
 life.defer(90,'physical acquisition',()=>{
  const titles=[drag?.id,seen,manualInput?.kind==='pointer'?manualInput.id:null].filter(Number.isFinite);
  drag=null;seen=null;manualInput=null;acquisition=null;
  for(const id of titles)if(pointer.hasPointerCapture(id))pointer.releasePointerCapture(id);
 });
 const rig=new T.Group();rig.position.set(0,0,1.02);scene.add(rig);
 let activeSession=null,lastRef=null,xrHeld=null,xrOptics=null;
 let handGuidance=null,phaseReadout='';
 const handQA=directQA?createDirectHandXRQA(T,{machine,scene,get,dispatch:directQA.dispatch,
  guide:text=>{handGuidance=text;updateStatus(text??phaseReadout);},
  admission:()=>{
   const a=directQA.admission();rig.updateWorldMatrix(true,false);
   return {...a,active:currentDirectHandSession(renderer.xr,activeSession,lastRef)&&!life.closed&&!sourceActive(),
    graphicsHealthy:!gate.lost&&!renderer.getContext().isContextLost()&&a.editable===true,
    xrSession:activeSession,reference:lastRef,rigWorld:rig.matrixWorld.clone()};
  }}):null;
 const handEntry=handQA?createDirectHandEntryGuard(()=>{
  const source=machine.manualHandSource();scene.updateMatrixWorld(true);
  return {admission:directQA.admission(),source:source?.root===bts&&bts.parent===scene?source:null,
   root:bts,rootWorld:bts.matrixWorld.toArray(),graphicsHealthy:checkGraphicsAvailable(),
   parked:machine.cyclePoseReady(get()),inputClear:!sourceActive()&&!manualInput&&seen===null&&!drag&&!acquisition&&!xrHeld&&!xrOptics};
 }):null;
 life.defer(89,'XR acquisition',()=>{xrHeld=null;xrOptics=null;lastRef?.removeEventListener('reset',abortXR);if(activeSession)activeSession.end().catch(()=>{});activeSession=null;lastRef=null;});
 const controller=new T.Vector3(),rotation=new T.Matrix4();
 const trackedRay=(frame,source,ref)=>{
  try{const p=frame.getPose(source.targetRaySpace,ref);if(!p)return false;
   rig.updateWorldMatrix(true,false);scene.updateMatrixWorld(true);rotation.fromArray(p.transform.matrix).premultiply(rig.matrixWorld);controller.setFromMatrixPosition(rotation);
   ray.set(controller,new T.Vector3(0,0,-1).transformDirection(rotation));return true;
  }catch{return false;}
 };
 const xrPick=(e,ref)=>trackedRay(e.frame,e.inputSource,ref)?pick():null;
 function abortXR(event){if(handQA){handQA.retire('actual-XR-lifecycle-'+(event?.type??'cancel'));return;}xrOptics=null;if(manualInput?.kind==='xr')endManual(true);if(xrHeld||get().phase!=='reset'){xrHeld=null;act({type:'cancel'});}}
 async function enter(){
  if(sourceActive())throw Error('Return to the normal instrument before entering VR.');
  if(xrRequestPending)throw Error('An XR request is already in progress.');
  xrRequestPending=true;try{return await enterXR();}finally{xrRequestPending=false;}
 }
 async function enterXR(){
  if(!checkGraphicsAvailable())throw Error('Graphics context was lost. Reload this station before entering VR.');
  const handReceipt=handEntry&&!activeSession&&!renderer.xr.isPresenting?handEntry.begin():null;
  if(handEntry&&!handReceipt)throw Error('Park the current source and release other inputs before entering this loopback XRHand evidence session.');
  try{
  if(physicalHeld())abortDesktop();
  scopeActive=false;const note=document.getElementById('scope-view-note');if(note)note.hidden=true;const macro=document.getElementById('macro-view-note');if(macro)macro.hidden=true;
  const session=await navigator.xr.requestSession('immersive-vr',directQA?
   {requiredFeatures:['local-floor','hand-tracking']}:{requiredFeatures:['local-floor'],optionalFeatures:['hand-tracking']});
  if(!checkGraphicsAvailable()){await session.end().catch(()=>{});throw Error('Graphics context was lost during XR request. Reload before entering VR.');}
  if(handEntry&&!handEntry.current(handReceipt)){await session.end().catch(()=>{});throw Error('The parked source, editor, or input changed during the XRHand request. No hand session admitted.');}
  scene.updateMatrixWorld(true);rig.add(camera);camera.position.set(0,0,0);camera.quaternion.identity();orbit.enabled=false;
  let admittedHandReference=null;
  try{
   await renderer.xr.setSession(session);if(!checkGraphicsAvailable())throw Error('Graphics context was lost while connecting XR. Reload before entering VR.');
   if(handEntry){
    admittedHandReference=renderer.xr.getReferenceSpace();
    if(!handEntry.current(handReceipt)||!currentDirectHandSession(renderer.xr,session,admittedHandReference))
     throw Error('The parked source, editor, XR session, or reference changed while connecting XRHand. No hand session admitted.');
   }
   updateBoard();
  }catch(e){
   if(handEntry){
    // No app XR source listeners/owner have been installed. End this
    // rejected QA session only, then restore the old desktop view. If
    // ending fails and the renderer is still presenting, the QA input
    // interlock remains closed, not repurposed into ordinary controls.
    await session.end().catch(()=>{});scene.attach(camera);orbit.enabled=!gate.lost&&!renderer.xr.isPresenting;
    if(!gate.lost&&!renderer.xr.isPresenting){resize();view('threeQuarter');}
   }else{scene.attach(camera);orbit.enabled=!gate.lost;if(!gate.lost)view('threeQuarter');await session.end().catch(()=>{});}
   throw e;
  }
  const ref=handEntry?admittedHandReference:renderer.xr.getReferenceSpace();activeSession=session;lastRef=ref;
  const live=e=>checkGraphicsAvailable()&&session.visibilityState==='visible'&&Array.from(session.inputSources).includes(e.inputSource);
  ref?.addEventListener('reset',abortXR);
  session.addEventListener('selectstart',e=>{
   if(handQA){handQA.raw('selectstart',e);return;}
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
   if(handQA){handQA.raw('select',e);return;}
   if(xrOptics?.source===e.inputSource||manualInput?.kind==='xr'&&manualInput.source===e.inputSource)return;
   if(xrHeld===e.inputSource){if(live(e)){xrHeld=null;act({type:'release'});}else abortXR();return;}
   if(!live(e))return;const a=xrPick(e,ref);
   if(a?.type==='scopeView'){act({type:'unsupported',notice:'The geometric objective view currently uses the desktop viewport; an in-room XR inspection surface remains to be integrated.'});return;}
   if(a?.type==='opticsTurn')return;
   if(a&&['grossDrag','rotateDrag'].includes(a.type)){act({type:'unsupported',notice:'Direct gross/rotary grab is currently desktop modeled; tracked XR drag is not yet verified.'});return;}
   if(a&&a.type!=='gesture'&&a.type!=='mouseDrag'&&a.type!=='manualZ'){machine.pulseSurface(a,performance.now());act(a);}
  });
  session.addEventListener('selectend',e=>{
   if(handQA){handQA.raw('selectend',e);return;}
   if(xrOptics?.source===e.inputSource){xrOptics=null;return;}
   if(manualInput?.kind==='xr'&&manualInput.source===e.inputSource){
    let tracked=false;try{tracked=live(e)&&!!e.frame.getPose(e.inputSource.targetRaySpace,ref);}catch{}
    endManual(!tracked);return;
   }
   if(xrHeld===e.inputSource)abortXR();
  });
  session.addEventListener('visibilitychange',event=>{if(session.visibilityState!=='visible')abortXR(event);});
  session.addEventListener('inputsourceschange',()=>{if(handQA){handQA.sourceChanged();return;}const inputs=Array.from(session.inputSources);if(xrHeld&&!inputs.includes(xrHeld)||xrOptics&&!inputs.includes(xrOptics.source)||manualInput?.kind==='xr'&&!inputs.includes(manualInput.source))abortXR();});
  session.addEventListener('end',event=>{ref?.removeEventListener('reset',abortXR);if(life.closed)return;abortXR(event);activeSession=null;lastRef=null;scene.attach(camera);orbit.enabled=true;resize();view('threeQuarter');},{once:true});
  }finally{if(handReceipt)handEntry.finish(handReceipt);}
 }
 if(!checkGraphicsAvailable())throw Error('Graphics context lost during detailed instrument startup.');
 sceneReady=true;
 function drawActual(advanced,time,poseReady,activeCamera){
  if(!checkGraphicsAvailable())return;
  renderer.render(scene,activeCamera);
  if(checkGraphicsAvailable()){gate.drawn(advanced,time,poseReady);return true;}
  return false;
 }
 if(!gate.lost)renderer.setAnimationLoop((t,frame)=>{
  if(!checkGraphicsAvailable())return;
  if(handQA&&activeSession)handQA.prepare(frame,t);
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
  // Check live full canvas rect/world/projection before any new contact.
  if(physicalHeld())checkAcquisition();
  let s=get();
  if(manualInput&&!isManualPhase(s.phase)){if(manualInput.kind==='pointer'){const id=manualInput.id;manualInput=null;acquisition=null;if(pointer.hasPointerCapture(id))pointer.releasePointerCapture(id);}else manualInput=null;if(!renderer.xr.isPresenting)orbit.enabled=!scopeActive;}
  const advanced=s;machine.advance(advanced,t);
  if(handQA&&activeSession){handQA.afterAdvance(frame);s=get();}
  const settled=machine.cyclePoseReady(advanced),changed=gate.observe(advanced,t,settled);
  if(changed||!settled||gate.motionTail(t)){renderer.shadowMap.needsUpdate=true;}
  // Commit only while the same deliberate input is still held at full
  // pressure and the actual rendered tip is at the selected target. A
  // release or lost input clears this condition before any later frame.
  if(manualInput&&!manualInput.contactAttempted&&isManualApproach(s.phase)&&s.manualDemand===1&&
     performance.now()>=Math.max(s.manualReadyAt,s.stageReadyAt)&&machine.manualContactReady(s)){
   if(!checkGraphicsAvailable())return;
   manualInput.contactAttempted=true;act({type:'manualContact'});s=get();
  }
  let cameraChanged=false;
  if(!renderer.xr.isPresenting&&!physicalHeld()&&!scopeActive&&!sourceActive())cameraChanged=orbit.update();
  const draw=gate.shouldDraw(t,{xr:renderer.xr.isPresenting,cameraChanged});
  if(!draw)return;
  if(sourceActive()&&!renderer.xr.isPresenting){drawActual(advanced,t,settled,sourceInspection.camera);return;}
  if(scopeActive&&!renderer.xr.isPresenting){
   const rect=host.getBoundingClientRect(),witness=changed||t-scopeWitnessAt>170;
   const r=machine.optics.geometry(s,tip,scopeCamera,rect.width/Math.max(rect.height,1),{visibility:witness});
   if(witness){scopeWitness=r;scopeWitnessAt=t;}
   const note=document.getElementById('scope-view-note');
   const obstruction=scopeWitness?.viewObstructed?' · SOURCE SIGHTLINE BLOCKED by '+scopeWitness.firstOpaqueSurface:'';
   const words='GEOMETRIC OBJECTIVE VIEW · '+r.fieldDiameterMm.toFixed(2)+' mm reference field width · modeled focus-plane error '+r.focusErrorMm.toFixed(2)+' mm · tip axis offset '+r.lateralTargetErrorMm.toFixed(2)+' mm'+obstruction+'. Actual geometry occlusion retained; no measured optical resolution or calibrated stereo image.';
   if(note){if(words!==scopeReadout){note.textContent=words;scopeReadout=words;}note.hidden=false;}
   drawActual(advanced,t,settled,scopeCamera);
  }else{if(!renderer.xr.isPresenting&&activePreset==='contact'&&!manualCamera&&(!physicalHeld()||frozenManualContact()))actualContactFrame();const drawn=drawActual(advanced,t,settled,camera);if(handQA&&activeSession)handQA.afterDraw(frame,drawn,advanced);}
 });
 const sync=(state,readout)=>{phaseReadout=readout;updateStatus(handGuidance??readout);plan.needsUpdate=true;invalidate(220);};
 function restoreParkedPose(state){
  if(handQA)handQA.retire('parked-replacement');
  // Retire any old transient input lease. Imported/new sample state is a
  // historical parked pose, not a command to move through the old machine.
  const captured=[drag?.id,seen,manualInput?.kind==='pointer'?manualInput.id:null].filter(Number.isFinite);
  drag=null;seen=null;manualInput=null;acquisition=null;xrHeld=null;xrOptics=null;
  for(const id of captured)if(pointer.hasPointerCapture(id))pointer.releasePointerCapture(id);
  orbit.enabled=!renderer.xr.isPresenting&&!scopeActive;
  machine.restoreParkedPose(state,performance.now());invalidate(1000);
 }
 const inventoryWitness=liveSceneWitness(checkGraphicsAvailable,()=>{
  if(sourceActive()||scopeActive||renderer.xr.isPresenting)return {available:false};
  const tag=machine.identity,rect=renderer.domElement.getBoundingClientRect();
  bts.updateWorldMatrix(true,true);camera.updateMatrixWorld(true);
  const [x0,y0,x1,y1]=tag.rect.print,z=tag.rect.face[4],points=[];
  const point=(x,y)=>tag.enclosure.localToWorld(new T.Vector3(x,y,z));
  for(const x of [x0,x1])for(const y of [y0,y1]){const p=point(x,y).project(camera);points.push([rect.width*p.x/2,rect.height*p.y/2]);}
  const visible=o=>{for(;o;o=o.parent)if(o.visible===false)return false;return true;};
  const opaque=o=>(Array.isArray(o.material)?o.material:[o.material]).some(m=>m?.visible!==false&&(m?.opacity??1)>.1);
  let visibleSamples=0;
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){
   const p=point(x0+(x1-x0)*i/2,y0+(y1-y0)*j/2),q=p.clone().project(camera);
   if(Math.abs(q.x)>1||Math.abs(q.y)>1)continue;
   const r=new T.Raycaster(camera.position,p.clone().sub(camera.position).normalize()),hit=r.intersectObjects([bts,bench],true).find(h=>visible(h.object)&&opaque(h.object));
   if(hit?.object===tag.mesh&&hit.face.materialIndex===1)visibleSamples++;
  }
  return {available:true,label:'08-02 / K&S 4523D',visibleSamples,samples:9,widthCSS:Math.max(...points.map(p=>p[0]))-Math.min(...points.map(p=>p[0])),heightCSS:Math.max(...points.map(p=>p[1]))-Math.min(...points.map(p=>p[1]))};
 },()=>({available:false}));
 const audit=()=>({profileAction:worldPoint(panelHandles[4]),semi:worldPoint(hitArea),semiWorld:hitArea.getWorldPosition(new T.Vector3()).toArray(),buttons:panelHandles.slice(0,8).map(o=>o.getWorldPosition(new T.Vector3()).toArray()),rig:rig.position.toArray(),stage:stage.position.toArray(),gross:machine.parts.gross.position.toArray(),holderQuaternion:machine.parts.holder.quaternion.toArray(),jawX:jaw.position.x,mouse:mouse.position.toArray(),tip:tip.getWorldPosition(new T.Vector3()).toArray(),tipLiftM:mechanism.actualH,lifterQuaternion:machine.parts.lifter.quaternion.toArray(),optics:machine.optics.geometry(get(),tip,null,1,{visibility:scopeActive}),focusKnobQuaternion:machine.optics.controls.focusLeft.quaternion.toArray(),zoomKnobQuaternion:machine.optics.controls.zoomLeft.quaternion.toArray(),scopeActive,scopeCameraPose:scopeActive&&!sourceActive()?{position:scopeCamera.position.toArray(),quaternion:scopeCamera.quaternion.toArray(),planes:[scopeCamera.left,scopeCamera.right,scopeCamera.top,scopeCamera.bottom,scopeCamera.near,scopeCamera.far]}:null,viewName:activePreset,viewFit:!manualCamera?fitWitness:null,contactFrame:activePreset==='contact'?contactWitness:null,boardVisible:board.visible,cyclePoseReady:machine.cyclePoseReady(get()),stagePoseReady:machine.stagePoseReady(get()),headMotionReady:machine.headMotionReady(get()),manualContactReady:machine.manualContactReady(get()),manualInput:manualInput?.kind??null,manualViewFrozen:manualInput?.viewFrozen===true,physicalInput:seen!==null?'semi':drag?.kind??(manualInput?.kind==='pointer'?'manual':null),resizeCancels,rayGeometryCancels,render:renderAudit(),sourceInspection:sourceActive()&&checkGraphicsAvailable()?sourceInspection.audit():null,lcdRows:machine.lcd.rows(),temperatureStatus:machine.rightControls.displayStatus,areaLight:machine.lamp.visible,power:worldPoint(power),mouseScreen:worldPoint(mouse),handSources:activeSession?Array.from(activeSession.inputSources).filter(x=>x.hand).length:0,immersive:renderer.xr.isPresenting});
 return {view,togglePractice:()=>sourceActive()?false:togglePractice(),sync,enter,audit,directHandActive:()=>!!handQA&&(handEntry.hasPending()||renderer.xr.isPresenting||handQA.active()),directHandSessionActive:()=>handQA?.active()??false,directHandAudit:full=>handQA?.audit(full)??null,inventoryWitness,checkGraphicsAvailable,
  sourceActive,openSource,closeSource,sourceSelect:(ch,face)=>withSource(v=>v.setSelection(ch,face)),
  sourceDesign:value=>{try{return {ok:withSource(v=>v.setDesign(value))};}catch(error){return {ok:false,notice:'Source die reference unavailable: '+error.message};}},
  sourceView:value=>withSource(v=>v.setView(value)),sourceMask:(face,value)=>withSource(v=>v.setMask(face,value)),sourceDieMask:value=>withSource(v=>v.setDieMask(value)),sourceDrill:value=>withSource(v=>v.setDrillOnly(value)),sourcePoint,
  lcdGlyph:liveSceneWitness(checkGraphicsAvailable,(...args)=>sourceActive()?null:machine.lcd.glyphAt(...args)),dispose:()=>life.dispose(),setProgramMemory:provider=>{if(typeof provider!=='function')throw Error('Supply the station memory inspection provider.');readProgramMemory=provider;invalidate();},controlPoint,manualPressurePoint,fixturePoint,opticalPoint,restoreParkedPose,motionReady:machine.motionReady,stagePoseReady:machine.stagePoseReady,grossPoseReady:machine.grossPoseReady,headMotionReady:machine.headMotionReady,cyclePoseReady:machine.cyclePoseReady,manualContactReady:machine.manualContactReady,
  accessibleManualStart:()=>!sourceActive()&&startManual({kind:'accessible'}),accessibleManualMove:value=>manualInput?.kind==='accessible'&&changeManual(value),
  accessibleManualRelease:()=>manualInput?.kind==='accessible'&&endManual()};
 }catch(error){
  const failures=life.dispose(),e=error instanceof Error?error:new Error(String(error));
  e.startupCleanup=failures;throw e;
 }
}
