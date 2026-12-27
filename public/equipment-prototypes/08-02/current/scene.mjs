import * as T from 'three';
import {SEARCH_UM} from './device.mjs';
import {detailedModel} from './model-asset.mjs';
import {bindMechanism} from './mechanism.mjs';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {GLTFLoader} from '/simulations/foundry/cleanroom-gltf.js';
const um=1e-6;
const mk=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.57,...opts});
const base=mk(0x9a9184),steel=mk(0x595a56),coupon=mk(0x494d47),gold=mk(0xd1a751,{metalness:.42}),guard=mk(0xa19b93),good=mk(0x73bc95,{metalness:.45}),bad=mk(0xf28252);
const box=(w,h,d,c)=>new T.Mesh(new T.BoxGeometry(w,h,d),c);
function dispose(g){g.traverse(n=>{if(n.geometry)n.geometry.dispose();});g.clear();}
function ribbon(q,s,c){
 const pos=[],inds=[],half=q.stock.widthUm/2;
 const first=q.points[0],last=q.points.at(-1),dx=last.xUm-first.xUm,dy=last.yUm-first.yUm,len=Math.hypot(dx,dy);
 const x0=-dy*half/len, y0=dx*half/len;
 for(const p of q.points){
  for(const [j,z] of [[-1,p.lowerZUm],[1,p.lowerZUm],[1,p.upperZUm],[-1,p.upperZUm]])pos.push((p.xUm+x0*j-s.ctr[0])*um,z*um,-(p.yUm+y0*j-s.ctr[1])*um);
 }
 for(let i=1;i<q.points.length;i++){const A=(i-1)*4,B=i*4;for(let j=0;j<4;j++){const k=(j+1)%4;inds.push(A+j,B+j,B+k,A+j,B+k,A+k);}}
 const end=(q.points.length-1)*4;inds.push(0,1,2,0,2,3,end,end+2,end+1,end,end+3,end+2);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(inds);geo.computeVertexNormals();
 return new T.Mesh(geo,c);
}
function feet(q,s,c){
 const first=q.points[0],last=q.points.at(-1),angle=Math.atan2(last.yUm-first.yUm,last.xUm-first.xUm);
 return [first,last].map(p=>{const m=box(q.stock.footLengthUm*um,q.stock.thicknessUm*um,q.stock.footWidthUm*um,c);
  m.position.set((p.xUm-s.ctr[0])*um,p.centerZUm*um,-(p.yUm-s.ctr[1])*um);m.rotation.y=angle;return m;});
}
export async function buildScene(host,get,act,profile){
 const scene=new T.Scene(),dark=()=>document.documentElement.dataset.theme==='dark';
 const floorFinish=mk(dark()?0x302f2d:0xe8dfce);
 const theme=()=>{const c=dark()?0x302f2d:0xe8dfce;scene.background=new T.Color(c);floorFinish.color.set(c);};
 theme();window.addEventListener('bts:themechange',theme);
 const camera=new T.PerspectiveCamera(42,1,.00016,24);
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
 const mechanism=bindMechanism(bts);
 const {stage,origin,tip,semi,mouse,jaw,power}=mechanism.parts;
 const payload=new T.Group();origin.add(payload);
 let gen='',lastInput=null,panelHandles=[];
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
 const [statusPlate,updateStatus]=plate('',.39,.074,board,0,.12,0);
 const p3=new T.Mesh(new T.PlaneGeometry(.38,.132),new T.MeshBasicMaterial({map:plan,side:T.DoubleSide,toneMapped:false}));p3.position.set(0,-.26,0);board.add(p3);
 const controls=[
  ['Virtual power',{type:'power'}],['Seat coupon',{type:'mount'}],
  ['First pad',{type:'aim',index:0}],['Second pad',{type:'aim',index:1}],
  ['Hold / release',{type:'gesture'}],['Cancel',{type:'cancel'}],
  ['Check clearance',{type:'trial'}],['120 / 160 µm',{type:'toggleHeight'}],['Rotate coupon +90°',{type:'rotate90'}]
 ];
 controls.forEach(([label,a],i)=>{const [o]=plate(label,.187,.046,board, i%2?.097:-.097,.04-.05*Math.floor(i/2),0);o.userData.action=a;panelHandles.push(o);});
 window.addEventListener('bts:themechange',()=>plateWriters.forEach(write=>write()));document.fonts?.ready.then(()=>plateWriters.forEach(write=>write()));
 const [back]=plate('SEMI AUTO',.085,.024,bts,.28,.144,.32);back.userData.action={type:'gesture'};panelHandles.push(back);
 const ray=new T.Raycaster(),p2=new T.Vector2(),hitArea=box(.023,.020,.025,new T.MeshBasicMaterial({visible:false}));semi.add(hitArea);hitArea.userData.action={type:'gesture',surface:'Semi_Auto_Trigger'};semi.userData.action={type:'gesture',surface:'Semi_Auto_Trigger'};
 // Operate the visual power rocker, not merely its mirrored control.
 power.userData.action={type:'power',surface:'Power_Rocker'};mouse.userData.action={type:'mouseDrag',surface:'Multi_Mouse'};
 panelHandles.push(hitArea,power,mouse);
 const resetPose={front:[[.87,1.56,1.03],[0,1.14,0]],rear:[[-.55,1.58,-1.15],[0,1.12,0]],side:[[1.20,1.43,0],[0,1.14,0]],work:[[.035,1.156,.29],[0,1.055,.164]],micro:[[.0033,1.0576,.1679],[0,1.055,.164]]};
 function view(name){
  const [a,b]=resetPose[name];camera.position.set(...a);orbit.target.set(...b);orbit.update();camera.updateMatrixWorld(true);
 }
 const resize=()=>{
  if(renderer.xr.isPresenting)return;
  const b=host.getBoundingClientRect();renderer.setSize(b.width,b.height,false);camera.aspect=b.width/b.height;camera.updateProjectionMatrix();
 };
 new ResizeObserver(resize).observe(host);resize();view('front');
 const pick=()=>{
  // Include the actual machine and workpiece in the ray so a cabinet or
  // panel cannot be seen through. Explicit gesture assistance meshes still
  // work, but never override a closer visible obstruction.
  for(const hit of ray.intersectObjects([bts,board,bench],true)){
   let o=hit.object,action=null,visible=true;
   while(o&&o!==scene){visible=visible&&o.visible!==false;if(!action&&o.userData.action)action=o.userData.action;o=o.parent;}
   if(!visible)continue;
   if(action)return action;
   const materials=Array.isArray(hit.object.material)?hit.object.material:[hit.object.material];
   if(materials.some(m=>m?.visible!==false&&(m?.opacity??1)>.1))return null;
  }
  return null;
 };
 let seen=null,drag=null;
 const dragPlane=new T.Plane(new T.Vector3(0,1,0)),dragPoint=new T.Vector3(),dragOrigin=new T.Vector3();
 function worldPoint(o){
  camera.updateMatrixWorld(true);const p=o.getWorldPosition(new T.Vector3()).project(camera),b=renderer.domElement.getBoundingClientRect();
  return {x:b.left+b.width*(1+p.x)/2,y:b.top+b.height*(1-p.y)/2};
 }
 // Browser integration-test locator: discover a genuinely visible point
 // on the named physical control using the same occlusion-aware hit test.
 // Does not execute an action or move the model.
 function controlPoint(type){
  const physical=type==='power'?power:type==='gesture'?semi:type==='mouseDrag'?mouse:null;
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
  // The result must actually be the intended action after all occlusion.
  for(let j=0;j<=12;j++)for(let i=0;i<=12;i++){
   const x=minX+(maxX-minX)*i/12,y=minY+(maxY-minY)*j/12;
   const action=getDesktopAction({clientX:x,clientY:y});
   if(action?.type===type&&action.surface===physical.name)return {x,y};
  }
  return null;
 }
 function getDesktopAction(e){
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const a=renderer.domElement.getBoundingClientRect();
  p2.set((e.clientX-a.left)/a.width*2-1,-((e.clientY-a.top)/a.height*2-1));ray.setFromCamera(p2,camera);return pick();
 }
 const pointer=renderer.domElement;
 pointer.addEventListener('pointerdown',e=>{
  const a=getDesktopAction(e);if(!a)return; e.stopImmediatePropagation();pointer.setPointerCapture(e.pointerId);
  if(a.type==='gesture'){if(act({type:'press'}))seen=e.pointerId;}
  else if(a.type==='mouseDrag'){
   // Translate the real Multi Mouse along its plane; 6:1 physical ratio.
   dragPlane.setFromNormalAndCoplanarPoint(new T.Vector3(0,1,0),mouse.getWorldPosition(new T.Vector3()));
   if(ray.ray.intersectPlane(dragPlane,dragOrigin)){drag={id:e.pointerId,offset:[...get().offset]};orbit.enabled=false;}
  }else act(a);
 },true);
 pointer.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  const a=pointer.getBoundingClientRect();p2.set((e.clientX-a.left)/a.width*2-1,-((e.clientY-a.top)/a.height*2-1));
  ray.setFromCamera(p2,camera);
  if(!ray.ray.intersectPlane(dragPlane,dragPoint))return;
  const desired=[drag.offset[0]+(dragPoint.x-dragOrigin.x)/(6*um),drag.offset[1]-(dragPoint.z-dragOrigin.z)/(6*um)];
  const step=desired.map((v,i)=>Math.round((Math.max(-7000,Math.min(7000,v))-get().offset[i])/10)*10);
  if(step.some(v=>v!==0))act({type:'jog',step});
 });
 function releaseDrag(e){if(drag?.id===e.pointerId){drag=null;orbit.enabled=!renderer.xr.isPresenting;}}
 pointer.addEventListener('pointerup',e=>{releaseDrag(e);if(seen===e.pointerId){seen=null;act({type:'release'});}});
 pointer.addEventListener('pointercancel',e=>{releaseDrag(e);if(seen===e.pointerId){seen=null;act({type:'cancel'});}});
 pointer.addEventListener('lostpointercapture',e=>{releaseDrag(e);if(seen===e.pointerId){seen=null;act({type:'cancel'});}});
 function abortDesktop(){drag=null;orbit.enabled=!renderer.xr.isPresenting;if(seen!==null||get().phase!=='reset'){seen=null;act({type:'cancel'});}}
 window.addEventListener('blur',abortDesktop);document.addEventListener('visibilitychange',()=>{if(document.hidden)abortDesktop();});
 const rig=new T.Group();rig.position.set(0,0,1.02);scene.add(rig);
 let activeSession=null,lastRef=null,xrHeld=null;const controller=new T.Vector3(),rotation=new T.Matrix4();
 const xrPick=(e,ref)=>{
  try{const p=e.frame.getPose(e.inputSource.targetRaySpace,ref);if(!p)return null;
   rig.updateWorldMatrix(true,false);scene.updateMatrixWorld(true);rotation.fromArray(p.transform.matrix).premultiply(rig.matrixWorld);controller.setFromMatrixPosition(rotation);
   ray.set(controller,new T.Vector3(0,0,-1).transformDirection(rotation));return pick();
  }catch{return null;}
 };
 function abortXR(){if(xrHeld||get().phase!=='reset'){xrHeld=null;act({type:'cancel'});}}
 async function enter(){
  const session=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor'],optionalFeatures:['hand-tracking']});
  scene.updateMatrixWorld(true);rig.add(camera);camera.position.set(0,0,0);camera.quaternion.identity();orbit.enabled=false;
  try{await renderer.xr.setSession(session);}catch(e){scene.attach(camera);orbit.enabled=true;view('front');await session.end().catch(()=>{});throw e;}
  const ref=renderer.xr.getReferenceSpace();activeSession=session;lastRef=ref;
  const live=e=>session.visibilityState==='visible'&&Array.from(session.inputSources).includes(e.inputSource);
  ref?.addEventListener('reset',abortXR);
  session.addEventListener('selectstart',e=>{if(live(e)&&!xrHeld&&xrPick(e,ref)?.type==='gesture'&&act({type:'press'}))xrHeld=e.inputSource;});
  session.addEventListener('select',e=>{
   if(xrHeld===e.inputSource){if(live(e)){xrHeld=null;act({type:'release'});}else abortXR();return;}
   if(!live(e))return;const a=xrPick(e,ref);if(a&&a.type!=='gesture'&&a.type!=='mouseDrag')act(a);
  });
  session.addEventListener('selectend',e=>{if(xrHeld===e.inputSource)abortXR();});
  session.addEventListener('visibilitychange',()=>{if(session.visibilityState!=='visible')abortXR();});
  session.addEventListener('inputsourceschange',()=>{if(xrHeld&&!Array.from(session.inputSources).includes(xrHeld))abortXR();});
  session.addEventListener('end',()=>{ref?.removeEventListener('reset',abortXR);abortXR();activeSession=null;lastRef=null;scene.attach(camera);orbit.enabled=true;resize();view('front');},{once:true});
 }
 function rebuild(s){
  payload.rotation.y=s.turnDeg*Math.PI/180;
  const key=JSON.stringify([s.assembly.input.sampleId,s.mounted,s.assembly.revision,s.assembly.pending,s.result?.fromPadId,s.result?.toPadId,s.result?.gapUm,s.result?.ok,s.apex]);
  if(gen===key&&lastInput===s.assembly.input)return;gen=key;lastInput=s.assembly.input;dispose(payload);
  if(!s.mounted)return;
  const sub=box(.004,.00022,.004,coupon);sub.position.y=-.00012;payload.add(sub);
  for(const pad of s.assembly.input.pads){
   const mark=box(pad.sizeUm[0]*um,.000005,pad.sizeUm[1]*um,gold);
   mark.position.set((pad.centerUm[0]-s.ctr[0])*um,-.000002,-(pad.centerUm[1]-s.ctr[1])*um);payload.add(mark);
  }
  for(const o of s.assembly.input.keepouts){const [x,y]=o.minUm,[X,Y]=o.maxUm;
   const b=box((X-x)*um,o.topUm*um,(Y-y)*um,guard);b.position.set(((X+x)/2-s.ctr[0])*um,o.topUm*.5*um,-((Y+y)/2-s.ctr[1])*um);payload.add(b);}
  for(const b of s.assembly.bonds)if(b.points?.length>1)payload.add(ribbon(b,s,gold),...feet(b,s,gold));
  if(s.assembly.pending){const a=s.assembly.input.pads.find(p=>p.id===s.assembly.pending.fromPadId);
   const lead=box(150*um,25*um,127*um,gold);
   const b=s.assembly.input.pads.find(p=>p.id===s.assembly.pending.toPadId);
   lead.rotation.y=Math.atan2(b.centerUm[1]-a.centerUm[1],b.centerUm[0]-a.centerUm[0]);
   lead.position.set((a.centerUm[0]-s.ctr[0])*um,12.5*um,-(a.centerUm[1]-s.ctr[1])*um);
   payload.add(lead);
  }
  const q=s.result;
  const same=q?.ok&&s.receipt&&q.fromPadId===s.receipt.fromPadId&&q.toPadId===s.receipt.toPadId;
  if(q?.points?.length>1&&!same)payload.add(ribbon(q,s,q.ok?good:bad),...feet(q,s,q.ok?good:bad));
 }
 renderer.setAnimationLoop((t,frame)=>{
  const s=get();if(frame&&xrHeld&&activeSession&&lastRef){try{if(!frame.getPose(xrHeld.targetRaySpace,lastRef))abortXR();}catch{abortXR();}}
  mechanism.advance(s,t);
  rebuild(s);if(!renderer.xr.isPresenting)orbit.update();
  renderer.render(scene,camera);
 });
 const sync=(state,readout)=>{updateStatus(readout);plan.needsUpdate=true;};
 const audit=()=>({profileAction:worldPoint(panelHandles[4]),semi:worldPoint(hitArea),semiWorld:hitArea.getWorldPosition(new T.Vector3()).toArray(),buttons:panelHandles.slice(0,8).map(o=>o.getWorldPosition(new T.Vector3()).toArray()),rig:rig.position.toArray(),stage:stage.position.toArray(),jawX:jaw.position.x,mouse:mouse.position.toArray(),tip:tip.getWorldPosition(new T.Vector3()).toArray(),tipLiftM:mechanism.actualH,power:worldPoint(power),mouseScreen:worldPoint(mouse),handSources:activeSession?Array.from(activeSession.inputSources).filter(x=>x.hand).length:0,immersive:renderer.xr.isPresenting});
 return {view,sync,enter,audit,controlPoint,motionReady:mechanism.motionReady};
}
