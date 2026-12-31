import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createRig} from './rig.mjs';
import {createSession} from './session.mjs';
import {clearance} from './engine.mjs';
const $=id=>document.getElementById(id),set=(id,v)=>{$(id).textContent=v};
const canvas=$('model'),scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.015,32),rigSpace=new T.Group();scene.add(rigSpace);
let renderer,orbit,rig,session,contextLost=false,loadFailed=false,viewName='whole';
const palette=matchMedia('(prefers-color-scheme: dark)'),backdrop=()=>scene.background=new T.Color(palette.matches?'#292724':'#d4c6b2');backdrop();palette.addEventListener('change',backdrop);
scene.add(new T.HemisphereLight(0xfff3de,0x756f63,2.4));for(const [x,y,z,intensity] of [[3,5,4,3],[-3,4,-2,1.6],[-.1,1.6,1.4,.8]]){const l=new T.DirectionalLight(0xfff2dd,intensity);l.position.set(x,y,z);scene.add(l);}
const poses={whole:[[1.75,1.55,2.65],[0,.8,.1]],chamber:[[.5,1.25,1.06],[-.015,1.09,.22]],panel:[[.54,1.20,.83],[.37,1.116,.41]],coupon:[[.28,1.24,.95],[-.015,1.01,.63]],rear:[[-1.75,1.55,-2.65],[0,.8,.05]]};
function cameraPose(name){if(!orbit)return;viewName=name;rig?.setInspection(['chamber','coupon'].includes(name));const [p,t]=poses[name];camera.position.set(...p);orbit.target.set(...t);orbit.update();}
function available(){return !!rig&&!contextLost&&!loadFailed&&session?.view().writer&&!rig.busy()}
function updateButtons(){const v=available();document.querySelectorAll('[data-command]').forEach(b=>b.disabled=!v);$('tilt').disabled=!v;$('dose').disabled=!v;$('import').disabled=!v;}
function renderUI(v){
  const {state:s,writer,fault,pending}=v;if(rig&&!contextLost)rig.render(s,performance.now());
  set('lease',writer?'Exclusive local custody / writable':pending?'Acquiring local custody…':fault||'Inspection only');
  set('mode',s.mode);set('door',s.door);set('seal',s.sealChecked?'Checked*':'Unchecked');set('coupon',s.workpiece.id+' / '+(s.location==='rack'?'rack':'plate '+s.plate));
  set('pressure',s.p.toFixed(4));set('total',s.totalDose);set('coverage',(s.surface.coverage*100).toFixed(2)+'%');set('revision',s.revision);$('surface-progress').value=s.surface.coverage;
  $('tilt').value=s.tilt;set('tilt-value',s.tilt+'°');$('dose').value=s.requestDose;set('dose-value',s.requestDose);
  if(s.plate){const c=clearance(s.plate,s.tilt);set('clearance',(c.pass?'Swept clearance: +':'Swept clearance: ')+c.marginMm.toFixed(3)+' mm · height only*');}else set('clearance','Select plate to evaluate sweep');
  updateButtons();
}
function issue(action){if(!available()){set('notice','3D model or exclusive custody unavailable / motion in progress');return;}const r=session.apply(action);set('notice',r.ok?'Accepted virtual '+action.type:r.reason);}
function command(c){if(c==='plate2'||c==='plate4')return issue({type:'plate',plate:Number(c.at(-1))});if(c==='dose')return issue({type:'dose',steps:session.view().state.requestDose===24?12:24});if(c==='tilt')return issue({type:'tilt',degrees:session.view().state.tilt===30?0:30});issue({type:c});}
session=createSession({storage:localStorage,locks:navigator.locks,onChange:renderUI});renderUI(session.view());
document.querySelectorAll('[data-command]').forEach(x=>x.addEventListener('click',()=>command(x.dataset.command)));
document.querySelectorAll('[data-camera]').forEach(x=>x.addEventListener('click',()=>cameraPose(x.dataset.camera)));
$('tilt').addEventListener('change',e=>issue({type:'tilt',degrees:+e.target.value}));$('dose').addEventListener('change',e=>issue({type:'dose',steps:+e.target.value}));
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([session.exportText()],{type:'application/json'}));Object.assign(document.createElement('a'),{href:url,download:'04-05-journal.json'}).click();setTimeout(()=>URL.revokeObjectURL(url),5000);};
$('import').onchange=async e=>{const f=e.target.files[0];if(f&&available()){if(f.size>2e6){set('notice','Export exceeds size limit');return;}const r=session.importText(await f.text());set('notice',r.ok?(r.legacy?'Legacy archive retained read-only; no migration':'Imported and replayed'):r.reason);}e.target.value='';};
window.addEventListener('pagehide',()=>session.close(),{once:true});
let tickTimer=0;function stopClock(){clearInterval(tickTimer);tickTimer=0;}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;stopClock();const s=session.view().state,active=['pumping','exposure','venting'].includes(s.mode),r=active?session.interrupt():null;set('modelstate',active?(r.ok?'Render context lost; virtual process held':'Render context lost; recovery not persisted / inspection only'):'Render context lost; no active exposure');updateButtons();});
canvas.addEventListener('webglcontextrestored',()=>{contextLost=false;set('modelstate',session.view().fault?'Graphics restored; custody fault / inspection only':'Graphics restored; verify coupon before operating');if(!session.view().fault)startClock();updateButtons();});
function startClock(){stopClock();tickTimer=setInterval(()=>{if(available()&&['pumping','exposure','venting'].includes(session.view().state.mode)){const r=session.apply({type:'tick'});if(!r.ok){const recovery=session.interrupt();set('notice',recovery.ok?'Virtual progression refused; held safely':recovery.reason);}}},200);}
try{
 renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
 orbit=new OrbitControls(camera,canvas);orbit.enableDamping=true;orbit.minDistance=.12;orbit.maxDistance=7;cameraPose('whole');rigSpace.add(camera);
 const resize=()=>{if(renderer.xr.isPresenting)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};new ResizeObserver(resize).observe(canvas);resize();
 const glb=await new GLTFLoader().loadAsync('./diener-nano-donor.glb');scene.add(glb.scene);rig=createRig(T,glb.scene);rig.setInspection(['chamber','coupon'].includes(viewName));rig.render(session.view().state,performance.now(),true);set('modelstate','3D donor · 138 nodes · 24,512 triangles');updateButtons();startClock();
 const ray=new T.Raycaster(),ndc=new T.Vector2(),tmp=new T.Matrix4();let down=null;
 function rayCommand(){for(const hit of ray.intersectObject(glb.scene,true)){const c=rig.commandFromObject(hit.object);if(c){command(c);break;}if(!hit.object.material?.transparent)break;}}
 canvas.addEventListener('pointerdown',e=>{if(e.button===0)down=[e.clientX,e.clientY]});canvas.addEventListener('pointercancel',()=>down=null);canvas.addEventListener('pointerup',e=>{if(!down)return;const p=down;down=null;if(Math.hypot(e.clientX-p[0],e.clientY-p[1])>6||renderer.xr.isPresenting)return;const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);rayCommand();});
 for(let i=0;i<2;i++){const controller=renderer.xr.getController(i);rigSpace.add(controller);controller.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(0,0,-2)]),new T.LineBasicMaterial({color:0xe0d0b5})));controller.addEventListener('selectstart',()=>{controller.updateWorldMatrix(true,false);tmp.identity().extractRotation(controller.matrixWorld);ray.ray.origin.setFromMatrixPosition(controller.matrixWorld);ray.ray.direction.set(0,0,-1).applyMatrix4(tmp);rayCommand();});}
 if(navigator.xr&&await navigator.xr.isSessionSupported('immersive-vr')){$('xr').style.display='inline-block';$('xr').onclick=async()=>{try{const xr=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']});await renderer.xr.setSession(xr);}catch(e){set('notice',e.message);}};}
 renderer.xr.addEventListener('sessionstart',()=>{rigSpace.position.z=1.08;orbit.enabled=false;});renderer.xr.addEventListener('sessionend',()=>{rigSpace.position.z=0;orbit.enabled=true;cameraPose('whole');resize();});
 renderer.setAnimationLoop(now=>{if(!contextLost){const busy=rig.busy();rig.render(session.view().state,now);if(busy!==rig.busy())updateButtons();orbit.update();renderer.render(scene,camera);}});
}catch(e){loadFailed=true;set('modelstate','3D unavailable: '+e.message);updateButtons();stopClock();}
