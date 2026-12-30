import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createAuthority,KEY,LOCK,blankRaw,rods,scaffold,validateDesign,parseRaw,simulate,compile,encodeRawUTF16LE,decodeRawUTF16LE} from '../../../../public/equipment/06-01/voxel.mjs';
import {buildRig,firstAction} from './voxel-rig.mjs';
import {trustedAt,observeStorageEvent,nativeLossEvidence,installRendererBoundary,createRenderAdmission,createGuardedFrameLoop} from './voxel-boundary.mjs';
const root=document.getElementById('gt2-voxel'),$=s=>root.querySelector(s),canvas=$('#gt2-voxel-canvas');
let held=false,terminal=false,graphics=false,play=null,release=null,rig=null,paint=()=>{},retireFrame=()=>{},sourceOK=false,storage,context=null,renderer=null,orbit=null;
let lostQuarantine=false,nativeLossObserved=false,dialogPending=false,cancelConsent=null,chooserToken=null,forensicExport=null;
let themeRetired=false,stopTheme=()=>{};
// Mutation checkpoints can occur between native Window storage listeners
// even when this station registers capture:true. Observer work must not
// inspect custody or paint in that microtask: let the full native task finish.
function createDeferredTheme({schedule,cancel,apply}){
 let retired=false,pending=null;
 function request(){
  if(retired||pending!==null)return;
  const token={id:null};pending=token;
  token.id=schedule(()=>{if(retired||pending!==token)return;pending=null;apply();});
 }
 function retire(){
  if(retired)return;retired=true;const token=pending;pending=null;
  if(token!==null)cancel(token.id);
 }
 return {request,retire};
}
function retireTheme(){if(themeRetired)return;themeRetired=true;stopTheme();}
try{storage=window.localStorage}catch{storage={getItem(){throw Error('storage unavailable')},setItem(){throw Error('storage unavailable')}};}
function stopPlay(){if(play!==null)clearTimeout(play);play=null;}
function releaseWriter(){held=false;const r=release;release=null;r?.();}
function neutral(text='Geometry state unavailable',status='unknown'){
 canvas.hidden=true;canvas.setAttribute('aria-hidden','true');delete canvas.dataset.ready;
 if(rig)rig.root.visible=false;if(orbit)orbit.enabled=false;
 root.dataset.phase=status;root.dataset.authority='false';root.dataset.graphics='false';
 $('#gt2-voxel-phase').textContent='Unavailable';$('#gt2-voxel-design-id').textContent='—';$('#gt2-voxel-layer').textContent='—';
 $('#gt2-voxel-status').textContent=text;$('#gt2-voxel-metrics').textContent='No current geometry result available.';
 for(const e of root.querySelectorAll('[data-gt2-act],[data-gt2-edit],[data-gt2-view],#gt2-voxel-play,#gt2-voxel-import,#gt2-voxel-export,#gt2-voxel-repair,#gt2-voxel-design-export'))e.disabled=true;
 for(const e of root.querySelectorAll('[data-gt2-edit]')){if(e.tagName==='SELECT')e.selectedIndex=-1;else if(e.tagName==='TEXTAREA')e.value='';}
}
function withdraw(message){
 retireTheme();stopPlay();retireFrame();chooserToken=null;forensicExport=null;releaseWriter();
 neutral(message);cancelConsent?.();
}
const auth=createAuthority({storage,owns:()=>held&&!terminal,onWithdraw:withdraw});
function quarantineGraphics(){
 if(lostQuarantine)return;lostQuarantine=true;retireTheme();graphics=false;const a=auth.quarantine();stopPlay();retireFrame();chooserToken=null;
 neutral(a.rawKnown?'Graphics lost; no current render. Waiting for trusted native loss or reopen.':a.message,a.rawKnown?'graphics-unavailable':'unknown');cancelConsent?.();
}
function checkContext(){
 if(terminal||lostQuarantine||!sourceOK||!renderer)return false;
 if(!canvas.isConnected||renderer.domElement!==canvas||renderer.getContext()!==context){auth.fail(Error('Attached renderer identity unavailable; reopen.'));return false;}
 try{if(context.isContextLost()){quarantineGraphics();return false;}}catch(e){auth.fail(e);return false;}
 return true;
}
function state(){return auth.current();}
function active(){return graphics&&checkContext();}
function currentGate(mode='view'){
 const a=state();if(!a.rawKnown||!active())return null;
 if(mode==='view'&&!a.valid)return null;
 if(mode==='write'&&!a.authority)return null;
 if(mode==='repair'&&!a.repairable)return null;
 if(mode==='raw'&&typeof a.raw!=='string')return null;
 return a;
}
function userGate(e,target,mode='view'){return trustedAt(e,target)?currentGate(mode):null;}
function format(n){return n===null?'—':Number(n.toFixed(4)).toString();}
function refresh(){
 const a=state();if(!a.rawKnown){neutral(a.message);return;}
 if(!active()){neutral(lostQuarantine?'Graphics unavailable; reopen for explicit recovery.':a.message,'graphics-unavailable');return;}
 if(!a.valid){
  neutral(a.message,'corrupt');root.dataset.graphics='true';
  $('#gt2-voxel-export').disabled=typeof a.raw!=='string'||dialogPending;
  $('#gt2-voxel-repair').disabled=!a.repairable||dialogPending||forensicExport!==a.raw;
  $('#gt2-voxel-metrics').textContent='Readable corrupt traveler. Download exact code units before explicitly repairing.';
  return;
 }
 const s=a.state;
 try{
  // All potentially lengthy calculations are followed by another exact live read
  // before projection; the actual renderer also checks at its outer method.
  const r=simulate(s.design,s.kernel,s.result&&s.phase==='empty'?Infinity:s.layer),planned=simulate(s.design,s.kernel),c=compile(s.design,s.kernel);
  if(!auth.same(a)||!active())return;
  rig.setState(s);
  if(!auth.same(a)||!active())return;
  rig.root.visible=true;canvas.hidden=false;canvas.removeAttribute('aria-hidden');canvas.dataset.ready='true';orbit.enabled=true;
  const settled=rig.isSettled(),can=a.authority&&!dialogPending;
  $('#gt2-voxel-status').textContent=(can?'Exclusive writer. ':'Read only. ')+a.message;
  $('#gt2-voxel-phase').textContent=s.phase+' · revision '+s.revision;
  root.dataset.phase=s.phase;root.dataset.authority=String(can);root.dataset.graphics='true';
  for(const b of root.querySelectorAll('[data-gt2-act]')){
   const k=b.dataset.gt2Act,allowed={mount:s.phase==='empty',begin:s.phase==='mounted',step:s.phase==='writing',hold:s.phase==='writing',eject:['mounted','complete'].includes(s.phase),recover:s.phase!=='empty'}[k];
   b.disabled=!can||!allowed||(!settled&&['begin','step','eject'].includes(k))||a.recoveryOnly&&k!=='recover';
  }
  const empty=can&&s.phase==='empty';
  for(const b of root.querySelectorAll('[data-gt2-edit]'))b.disabled=!empty;
  for(const b of root.querySelectorAll('[data-gt2-view]'))b.disabled=dialogPending;
  $('#gt2-voxel-play').disabled=!can||a.recoveryOnly||s.phase!=='writing'||play!==null||!settled;
  $('#gt2-voxel-import').disabled=!empty;$('#gt2-voxel-repair').disabled=true;
  $('#gt2-voxel-export').disabled=typeof a.raw!=='string'||dialogPending;$('#gt2-voxel-design-export').disabled=dialogPending;
  const eqDesign=(a,b)=>a.id===b.id&&a.boxes.length===b.boxes.length&&a.boxes.every((v,i)=>['minUm','maxUm'].every(k=>v[k].every((x,j)=>x===b.boxes[i][k][j])))&&a.transform.quarterTurns===b.transform.quarterTurns&&a.transform.offsetCells.every((x,j)=>x===b.transform.offsetCells[j]);
  const preset=[['scaffold',scaffold()],...[1,2,3,4,5].map(i=>[String(i),rods(i)])].find(([k,d])=>eqDesign(s.design,d));$('#gt2-voxel-preset').value=preset?.[0]??'custom';
  $('#gt2-voxel-design-id').textContent=s.design.id;$('#gt2-voxel-layer').textContent=String(s.layer)+' / '+c.layers.length;
  $('#gt2-voxel-metrics').textContent='Occupied cells '+r.metrics.cells+' · geometric solid '+format(r.metrics.volumeUm3)+' µm³ · '+r.metrics.componentCount+' component(s) · center spacing '+(r.metrics.separationUm===null?'unresolved':format(r.metrics.separationUm)+' µm')+'. Predicted full volume: '+format(planned.metrics.volumeUm3)+' µm³; '+planned.metrics.componentCount+' component(s); '+(planned.metrics.unresolved?'feature mismatch / unresolved':'target topology recovered')+'. No calibrated process result.';
  $('#gt2-voxel-kxy').value=s.kernel.xyRadiusCells;$('#gt2-voxel-kz').value=s.kernel.zRadiusCells;$('#gt2-voxel-hatch').value=s.kernel.hatchStride;$('#gt2-voxel-slice').value=s.kernel.sliceStride;
  paint();
 }catch(e){auth.fail(e);}
}
function act(k,p=null){
 if(!currentGate('write')||dialogPending)return;
 if(['begin','step','eject'].includes(k)&&!rig?.isSettled()){ $('#gt2-voxel-status').textContent='Wait for the conceptual carrier to settle.';return;}
 auth.act(k,p);if(k==='hold'||k==='recover'||k==='eject')stopPlay();refresh();
}
function auto(){
 const a=currentGate('write');if(!a||a.state.phase!=='writing'||a.recoveryOnly||dialogPending){stopPlay();refresh();return;}
 act('step');const b=currentGate('write');if(b&&b.state.phase==='writing')play=setTimeout(auto,500);else stopPlay();refresh();
}
for(const b of root.querySelectorAll('[data-gt2-act]'))b.onclick=e=>{if(userGate(e,b,'write'))act(b.dataset.gt2Act);};
$('#gt2-voxel-play').onclick=e=>{if(!userGate(e,$('#gt2-voxel-play'),'write')||dialogPending||play!==null)return;play=setTimeout(auto,150);refresh();};
$('#gt2-voxel-preset').onchange=e=>{if(userGate(e,$('#gt2-voxel-preset'),'write')&&e.target.value!=='custom')act('design',e.target.value==='scaffold'?scaffold():rods(+e.target.value));};
for(const id of ['kxy','kz','hatch','slice']){const b=$('#gt2-voxel-'+id);b.onchange=e=>{if(userGate(e,b,'write'))act('kernel',{xyRadiusCells:+$('#gt2-voxel-kxy').value,zRadiusCells:+$('#gt2-voxel-kz').value,hatchStride:+$('#gt2-voxel-hatch').value,sliceStride:+$('#gt2-voxel-slice').value});};}
$('#gt2-voxel-design-import').onclick=e=>{if(!userGate(e,$('#gt2-voxel-design-import'),'write')||dialogPending)return;try{act('design',validateDesign(JSON.parse($('#gt2-voxel-design-text').value)));}catch(e){$('#gt2-voxel-status').textContent='Design refused: '+e.message;}};
function downloadBytes(bytes,name,type){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([bytes],{type}));a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
$('#gt2-voxel-export').onclick=e=>{
 const a=userGate(e,$('#gt2-voxel-export'),'raw');if(!a||dialogPending)return;
 const bytes=encodeRawUTF16LE(a.raw);
 if(!auth.same(a)||!active())return;
 downloadBytes(bytes,'gt2-exact-traveler.utf16le','application/octet-stream');
 if(!a.valid){forensicExport=a.raw;refresh();}
};
$('#gt2-voxel-design-export').onclick=e=>{const a=userGate(e,$('#gt2-voxel-design-export'));if(!a||dialogPending)return;
 const bytes=new TextEncoder().encode(JSON.stringify(a.state.design,null,2)+'\n');if(auth.same(a)&&active())downloadBytes(bytes,'gt2-design-box-volume.json','application/json');};
const dialog=$('#gt2-voxel-consent'),affirm=$('#gt2-voxel-affirm'),cancel=$('#gt2-voxel-cancel');
async function consent(t,next,kind){
 if(!auth.same(t)||!active()||terminal)return;dialogPending=true;refresh();if(!auth.same(t)||!active()){dialogPending=false;return;}
 $('#gt2-voxel-consent-text').textContent=kind;
 try{const yes=await new Promise(resolve=>{
  let done=false;
  const finish=v=>{if(done)return;done=true;cancelConsent=null;affirm.removeEventListener('click',yes);cancel.removeEventListener('click',no);dialog.removeEventListener('cancel',escape);if(dialog.open)dialog.close();resolve(v)};
  const yes=e=>{if(trustedAt(e,affirm)){if(auth.same(t)&&active())finish(true);else finish(false);}},no=e=>{if(trustedAt(e,cancel))finish(false);},escape=e=>{e.preventDefault();if(trustedAt(e,dialog))finish(false);};
  cancelConsent=()=>finish(false);affirm.addEventListener('click',yes);cancel.addEventListener('click',no);dialog.addEventListener('cancel',escape);try{dialog.showModal();cancel.focus();}catch{finish(false);}
 });if(yes&&auth.same(t)&&active()&&!terminal)auth.acceptImport(t,next);}
 catch(e){if(state().rawKnown)$('#gt2-voxel-status').textContent=e.message;}
 finally{dialogPending=false;refresh();}
}
const input=$('#gt2-voxel-import');
// Native chooser intent is captured before the OS file picker itself; an injected
// change event or a synthetic click cannot authorize a replacement.
input.addEventListener('click',e=>{
 chooserToken=null;if(!userGate(e,input,'write')||dialogPending){e.preventDefault();return;}
 try{chooserToken=auth.token();}catch{e.preventDefault();}
});
input.addEventListener('cancel',e=>{if(trustedAt(e,input))chooserToken=null;});
input.onchange=async e=>{
 const t=chooserToken;chooserToken=null;
 if(!trustedAt(e,input)||e.target!==input||!t||!auth.same(t)||!active()||dialogPending){input.value='';return;}
 const file=input.files?.[0];if(!file||input.files.length!==1)return;
 try{
  if(file.size>360000)throw Error('Traveler exceeds 360 kB');dialogPending=true;refresh();
  const raw=decodeRawUTF16LE(new Uint8Array(await file.arrayBuffer()));
  if(!auth.same(t)||!active()||terminal)return;
  const parsed=parseRaw(raw);if(parsed.state.phase!=='empty')throw Error('Only an exact empty parked journal may be imported.');
  if(!auth.same(t)||!active()||terminal)return;
  dialogPending=false;await consent(t,raw,'Replace the current empty traveler with this exact saved journal?');
 }catch(e){if(state().rawKnown)$('#gt2-voxel-status').textContent='Import refused: '+e.message;}
 finally{dialogPending=false;input.value='';refresh();}
};
$('#gt2-voxel-repair').onclick=async e=>{
 const a=userGate(e,$('#gt2-voxel-repair'),'repair');if(dialogPending||!a||forensicExport!==a.raw)return;
 try{const t=auth.token(true);await consent(t,blankRaw(),'Replace these exported corrupt code units with an empty journal? Save the download before confirming; replacement cannot be undone.');}
 catch(e){if(state().rawKnown)$('#gt2-voxel-status').textContent='Repair refused: '+e.message;}
};
// Invalidate synchronously at our captured trusted event. A previously
// registered Window listener may run first; deferred theme work cannot read
// or paint in its intervening mutation microtask.
window.addEventListener('storage',e=>{if(observeStorageEvent(e,window,storage,KEY,auth)==='relevant')refresh();},true);
window.addEventListener('pagehide',e=>{
 if(!trustedAt(e,window))return;terminal=true;retireTheme();stopPlay();retireFrame();chooserToken=null;auth.graphics(false);releaseWriter();neutral('Page ended; reopen for a fresh current view.');cancelConsent?.();
});
async function acquire(){
 const initial=auth.load();refresh();if(!initial.rawKnown||!navigator.locks)return;
 try{await navigator.locks.request(LOCK,{ifAvailable:true},async l=>{
  const current=state();if(!l||terminal||lostQuarantine||!current.rawKnown){held=false;refresh();return;}
  const lifetime=new Promise(r=>release=r);held=true;refresh();if(!held)releaseWriter();await lifetime;held=false;release=null;
 });}catch(e){releaseWriter();auth.fail(e);}
}
// Installed before Three registers its native canvas context handlers. A synthetic
// event must not toggle Three's internal context state or create a journal hold.
canvas.addEventListener('webglcontextlost',e=>{
 if(!trustedAt(e,canvas)||e.target!==canvas){e.stopImmediatePropagation();return;}
 let evidence;try{evidence=nativeLossEvidence(e,canvas,context);if(renderer?.domElement!==canvas||renderer?.getContext()!==context)throw Error('Native loss renderer identity unavailable');}catch(error){e.stopImmediatePropagation();auth.fail(error);return;}
 if(!evidence.trusted||!evidence.sameCanvas||!evidence.actualLost){e.stopImmediatePropagation();return;}
 e.preventDefault();nativeLossObserved=true;quarantineGraphics();const a=auth.lost(evidence);releaseWriter();
 neutral(a.rawKnown?'Native graphics loss; reopen and explicitly recover the carrier if needed.':a.message,a.rawKnown?'graphics-unavailable':'unknown');
 $('#gt2-voxel-render-status').textContent='Trusted native loss observed. A hold is durable only if the exact writer and storage allowed it; reopen for recovery.';
},true);
canvas.addEventListener('webglcontextrestored',e=>{
 if(!nativeLossObserved||!trustedAt(e,canvas)||e.target!==canvas){e.stopImmediatePropagation();return;}
 try{if(renderer?.domElement!==canvas||renderer?.getContext()!==context||context?.isContextLost()!==false){e.stopImmediatePropagation();return;}}catch(error){e.stopImmediatePropagation();auth.fail(error);return;}
 $('#gt2-voxel-render-status').textContent='Native context restored. This page remains withdrawn; reopen for a fresh current view.';
},true);
// The native canvas controls themselves also require actual trusted local events
// before OrbitControls receives them. A stale or forged down cannot arm a ray.
for(const type of ['pointerdown','pointermove','pointerup','pointercancel','wheel']){
 canvas.addEventListener(type,e=>{if(!userGate(e,canvas)||dialogPending)e.stopImmediatePropagation();},true);
}
async function setup(){
 renderer=new T.WebGLRenderer({canvas,antialias:true});context=renderer.getContext();if(!renderer.capabilities.isWebGL2)throw Error('WebGL2 required');
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.005,20);
 // Actual attached renderer outer boundary. Even a caller that skips draw() or
 // ordinary frame scheduling cannot execute the original renderer on stale data.
 installRendererBoundary(renderer,createRenderAdmission({current:state,checkContext,scene,camera,hideCorrupt:()=>{if(rig)rig.root.visible=false;canvas.hidden=true;}}),e=>{graphics=false;auth.fail(e);$('#gt2-voxel-render-status').textContent='Render failed; reopen for explicit recovery.';});
 orbit=new OrbitControls(camera,canvas);
 scene.add(new T.HemisphereLight('#fff5e3','#8b8170',2.4));
 for(const [pos,power]of [[[2,3,3],3.3],[[-2,2,-1],1.65]]){const l=new T.DirectionalLight('#fff4dc',power);l.position.set(...pos);scene.add(l);}
 const response=await fetch('/equipment/06-01/gt2-documentary.glb',{credentials:'same-origin'});if(!response.ok)throw Error('Source body HTTP '+response.status);
 const bytes=await response.arrayBuffer(),digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
 if(bytes.byteLength!==36676||digest!=='b3895f614a75e5544dc7c5c322dd922113d6497a84ad14b08e710302711e73e2')throw Error('Exact documentary body hash mismatch');
 const donor=(await new GLTFLoader().parseAsync(bytes,'/equipment/06-01/')).scene;
 const cabinet=donor.getObjectByName('Cabinet');if(!cabinet||!cabinet.getObjectByName('Closed_right_upper_hood'))throw Error('Original closed documentary cabinet missing');
 rig=buildRig();rig.root.add(cabinet);rig.root.visible=false;scene.add(rig.root);
 const floor=new T.GridHelper(5,20,'#ad9d85','#807461');floor.position.set(.5,-.001,0);scene.add(floor);
 orbit.minDistance=.13;orbit.maxDistance=8;
 const presets={whole:[[2.6,1.85,3.2],[.62,.72,0]],cabinet:[[.12,1.4,2.9],[0,.75,0]],fixture:[[1.12,1.32,1.59],[.97,1.02,0]],geometry:[[1.99,1.15,.66],[1.70,.925,.02]]};
 const frameLoop=createGuardedFrameLoop({current:()=>currentGate(),same:auth.same,schedule:cb=>requestAnimationFrame(cb),cancel:id=>cancelAnimationFrame(id),animate:dt=>rig.animate(dt),movingNow:()=>!rig.isSettled(),draw:()=>renderer.render(scene,camera),onSettled:refresh});
 paint=frameLoop.request;retireFrame=frameLoop.stop;
 function theme(){if(!state().rawKnown||sourceOK&&!checkContext())return;const c=getComputedStyle(document.documentElement),bg=c.getPropertyValue('--panel').trim()||'#302d28';renderer.setClearColor(bg);paint();}
 const themeQueue=createDeferredTheme({schedule:cb=>setTimeout(cb,0),cancel:id=>clearTimeout(id),apply:theme});
 const observer=new MutationObserver(themeQueue.request);
 stopTheme=()=>{themeQueue.retire();observer.disconnect();};
 // An earlier read/source/graphics/page terminal fault can occur while the
 // verified exterior loads. Never attach new observer work after retirement.
 if(themeRetired)stopTheme();else{observer.observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme','style']});theme();}
 const resize=()=>{if(!state().rawKnown||sourceOK&&!checkContext())return;const b=canvas.parentElement.getBoundingClientRect();if(b.width>0&&b.height>0){renderer.setSize(Math.floor(b.width),Math.floor(b.height),false);camera.aspect=b.width/b.height;camera.updateProjectionMatrix();paint();}};
 new ResizeObserver(resize).observe(canvas.parentElement);
 for(const b of root.querySelectorAll('[data-gt2-view]'))b.onclick=e=>{if(!userGate(e,b)||dialogPending)return;const[a,c]=presets[b.dataset.gt2View]||presets.whole;camera.position.set(...a);orbit.target.set(...c);orbit.update();paint();};
 orbit.addEventListener('change',paint);let down=null;
 canvas.addEventListener('pointerdown',e=>{down=null;const a=userGate(e,canvas,'write');if(a&&!dialogPending)down={pos:[e.clientX,e.clientY,e.pointerId],epoch:a.epoch,raw:a.raw};});
 canvas.addEventListener('pointerup',e=>{const d=down;down=null;if(!d||!userGate(e,canvas,'write')||!auth.same(d)||d.pos[2]!==e.pointerId||Math.hypot(e.clientX-d.pos[0],e.clientY-d.pos[1])>5||dialogPending)return;
  const b=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},camera);scene.updateMatrixWorld(true);const action=firstAction(rig.root,ray);if(action&&auth.same(d))act(action);
 });
 canvas.addEventListener('pointercancel',e=>{if(trustedAt(e,canvas))down=null;});
 const[a,c]=presets.whole;camera.position.set(...a);orbit.target.set(...c);orbit.update();
 sourceOK=true;resize();
 const observed=state();if(!observed.rawKnown)return;
 if(observed.valid){rig.setState(observed.state);if(!auth.same(observed))return;rig.animate(1);if(!auth.same(observed))return;rig.root.visible=true;}
 // Canvas stays hidden for the first paint; only current verified state may unhide it.
 if(!renderer.render(scene,camera)||context.isContextLost())throw Error('Initial exact source render unavailable');
 graphics=true;auth.graphics(true);refresh();$('#gt2-voxel-render-status').textContent='Original closed exterior and expressly inferred geometric teaching bench.';
}
neutral('Read only until source, current storage and graphics are checked.');acquire();setup().catch(e=>{sourceOK=false;graphics=false;auth.fail(e);$('#gt2-voxel-render-status').textContent='Geometry station unavailable: '+e.message;});
