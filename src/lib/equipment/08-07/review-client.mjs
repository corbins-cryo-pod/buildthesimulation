import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createGesture} from './gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
import {directParts,installedParts,viewPlan,resolveNodes,documentaryOwners,previewPose,directViews,historyViews,assets,partBounds,pickDocumentary} from './documentary.mjs';
const $=id=>document.getElementById('evga-doc-'+id),can=$('model');let departed=false,revision=0;
window.addEventListener('pagehide',e=>{if(e.isTrusted&&(e.target===window||e.target===document))departed=true},true);
async function setup(){
 const status=$('asset'),label=$('part-label'),root=$('viewport');
 let r=null,disposed=false,lost=false,generation=0,lastFrame=null,frameHeld=false,configured=null,framedView=null,asset='direct',view='whole',chosen='0',lidOpen=false,flipped=false,loaded=true,serial=0,active=null,record=null,gesture=null,ro=null,mo=null,controls=null,historyPromise=null,cameraInput=null,removeInputGuard=null;
 const sources=new Map(),ownerSet=new Map(),glazingSet=new Set(),scene=new T.Scene(),world=new T.Group(),camera=new T.PerspectiveCamera(35,1,.006,15),ray=new T.Raycaster(),center=new T.Vector3();
 scene.add(world);scene.add(new T.HemisphereLight(0xfff7e5,0xa6b5c2,2.45));
 for(const [p,co,k]of [[[1,2,2],0xfffbef,2.4],[[-2,1,-2],0xa7d2ee,1.3]]){const z=new T.DirectionalLight(co,k);z.position.set(...p);scene.add(z)}
 const nativeLost=()=>!r||r.getContext().isContextLost();
 const ready=()=>!departed&&!disposed&&!lost&&!nativeLost()&&!!active;
 const clearFrame=()=>{lastFrame=null;gesture?.clear();label.hidden=true};
 const invalidateFrame=reason=>{clearFrame();if(active&&!departed&&!disposed){frameHeld=true;status.textContent=reason+' Part text remains documentary.';previewControls(false)}};
 const same=(a,b)=>!!a&&!!b&&Object.keys(a).every(k=>a[k]===b[k]);
 const matte=()=>document.documentElement.dataset.theme==='dark'?'#302f2d':'#e8dfce';
 function rejectGraphics(e){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}
 function onLost(e){if(!e.isTrusted||e.target!==can||!r||!nativeLost()){rejectGraphics(e);return}e.preventDefault();if(departed||disposed)return;generation++;lost=true;cameraInput?.retire();invalidateFrame('Graphics held; no current documentary frame.');if(!active)status.textContent='Graphics held. Waiting for source asset.'}
 function onRestored(e){if(!e.isTrusted||e.target!==can||!lost||!r||nativeLost()){rejectGraphics(e);return}const token=++generation;setTimeout(()=>{if(token!==generation||departed||disposed||nativeLost())return;lost=false;configured=null;framedView=null;clearFrame();if(active)invalidateFrame('Graphics restored; waiting for a current documentary frame.');else status.textContent='Graphics restored; waiting for model.';render()},0)}
 function onVisibility(e){
  if(!e.isTrusted||e.target!==document||departed||disposed)return;
  if(document.hidden){cameraInput?.retire();invalidateFrame('Document hidden; no current documentary frame.');return}
  render();
 }
 can.addEventListener('webglcontextlost',onLost,true);can.addEventListener('webglcontextrestored',onRestored,true);window.addEventListener('pagehide',finish,true);
 document.addEventListener('visibilitychange',onVisibility,true);
 function sourceStatus(){return asset==='direct'?'3D asset loaded · Original metric GLB loaded. Original nominal direct model; only the legacy visual poses can be previewed.':'Installed Palace geometry loaded in its original metric coordinates. Part selection only.'}
 function viewport(){
  if(!ready()){invalidateFrame('Graphics or source unavailable; no current documentary frame.');return null}
  if(document.hidden){invalidateFrame('Document hidden; no current documentary frame.');return null}
  if(!can.isConnected||can.ownerDocument!==document||document.defaultView!==window){invalidateFrame('Document canvas unavailable; no current documentary frame.');return null}
  const b=can.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,1.6),v={x:b.x,y:b.y,width:b.width,height:b.height,ratio,w:Math.floor(b.width*ratio),h:Math.floor(b.height*ratio)};
  if(!Object.values(v).every(Number.isFinite)||v.width<=0||v.height<=0||v.ratio<=0||v.w<=0||v.h<=0){invalidateFrame('Viewport unavailable; no current documentary frame.');return null}return v
 }
 const frameKey=()=>asset+':'+view+':'+lidOpen+':'+flipped+':'+loaded;
 const fixed=(v)=>configured?.width===v.width&&configured?.height===v.height&&configured?.ratio===v.ratio&&can.width===v.w&&can.height===v.h&&r.getPixelRatio()===v.ratio&&camera.aspect===v.width/v.height&&framedView===frameKey();
 function showLabel(v){
  label.hidden=true;if(!$('label-toggle').checked||!record||!v)return;
  const part=(asset==='direct'?directParts:installedParts).find(p=>p.id===chosen);if(!part)return;const box=partBounds(record.nodes,part);if(box.isEmpty())return;
  box.getCenter(center);const local=center.clone().project(camera);if(!Number.isFinite(local.x)||!Number.isFinite(local.y)||!Number.isFinite(local.z)||Math.abs(local.x)>.95||Math.abs(local.y)>.90||Math.abs(local.z)>1)return;
  const w=root.getBoundingClientRect();label.style.left=(v.x-w.x+(local.x+1)*v.width/2)+'px';label.style.top=(v.y-w.y+(1-local.y)*v.height/2)+'px';label.hidden=false;
 }
 function render(){
  const v=viewport();if(!v)return false;if(!same(lastFrame,v)||!fixed(v))clearFrame();
  if(r.getPixelRatio()!==v.ratio)r.setPixelRatio(v.ratio);
  if(!configured||configured.width!==v.width||configured.height!==v.height||configured.ratio!==v.ratio||can.width!==v.w||can.height!==v.h){r.setSize(v.width,v.height,false);configured=v}
  if(camera.aspect!==v.width/v.height||framedView!==frameKey()){const plan=viewPlan(asset,view,v.width/v.height);if(!plan){invalidateFrame('View unavailable; no current documentary frame.');return false}camera.aspect=v.width/v.height;camera.fov=plan.fov;camera.updateProjectionMatrix();framedView=frameKey()}
  const stillCurrent=()=>{const next=viewport();if(!next)return false;if(!same(v,next)||!fixed(v)){invalidateFrame('Viewport or projection changed; no current documentary frame.');return false}return true};
  if(!stillCurrent())return false;
  scene.background=new T.Color(matte());if(!stillCurrent())return false;
  r.render(scene,camera);if(!stillCurrent())return false;lastFrame=v;showLabel(v);previewControls(true);if(frameHeld){frameHeld=false;status.textContent=sourceStatus()}return true;
 }
 function currentFrame(){const v=viewport();if(!v)return null;if(!same(lastFrame,v)||!fixed(v)){if(!render())return null;const q=viewport();if(same(lastFrame,q)&&fixed(q))return q;invalidateFrame('Viewport or projection changed; no current documentary frame.');return null}return v}
 function goView(name){const v=viewport();if(!v)return;const p=viewPlan(asset,name,v.width/v.height);if(!p)return;view=name;cameraInput?.retire();clearFrame();camera.position.set(...p.position);controls.target.set(...p.target);controls.update();render()}
 function selectPart(id,move=true){const part=(asset==='direct'?directParts:installedParts).find(p=>p.id===id);if(!part)return;revision++;clearFrame();chosen=id;$('part').value=id;label.textContent=part.label;$('part-info').textContent=part.label+' · '+part.note;if(move)goView(part.view);else render()}
 function previewControls(frame=false){
  const direct=asset==='direct',poses=direct?directViews:historyViews,admitted=frame&&direct&&!$('asset-mode').disabled;
  $('lid-preview').disabled=!admitted;$('flip-preview').disabled=!admitted||!lidOpen||!loaded;$('load-preview').disabled=!admitted||!lidOpen;
  $('lid-preview').textContent=lidOpen?'Close visual lid preview':'Open visual lid preview';
  $('flip-preview').textContent=flipped?'Show virtual face A':'Show virtual face B';
  $('load-preview').textContent=loaded?'Hide virtual coupon':'Show virtual coupon';
  $('lid-preview').setAttribute('aria-pressed',String(lidOpen));$('flip-preview').setAttribute('aria-pressed',String(flipped));$('load-preview').setAttribute('aria-pressed',String(loaded));
  for(const b of $('views').querySelectorAll('button[data-view]'))b.hidden=!Object.hasOwn(poses,b.dataset.view)
 }
 function showPreview(id){
  if(!currentFrame()||asset!=='direct'||$('asset-mode').disabled||!['lid','flip','load'].includes(id)||id==='flip'&&(!lidOpen||!loaded)||id==='load'&&!lidOpen)return;
  const nextOpen=id==='lid'?!lidOpen:lidOpen,nextFlip=id==='flip'?!flipped:flipped,nextLoad=id==='load'?!loaded:loaded;
  if(!previewPose(record.nodes,asset,nextOpen,nextFlip,nextLoad))return;
  lidOpen=nextOpen;flipped=nextFlip;loaded=nextLoad;revision++;cameraInput?.retire();clearFrame();framedView=null;previewControls(false);render()
 }
 function populateParts(){const parts=asset==='direct'?directParts:installedParts;$('part').replaceChildren(...parts.map(p=>{const n=document.createElement('option');n.value=p.id;n.textContent=p.label;return n}));selectPart(parts[0].id,false)}
 const disposeGroup=g=>{const geometry=new Set(),material=new Set(),texture=new Set();g.traverse(o=>{if(o.isMesh){geometry.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material])){material.add(m);for(const v of Object.values(m))if(v?.isTexture)texture.add(v)}}});for(const v of geometry)v.dispose();for(const v of material)v.dispose();for(const v of texture)v.dispose()};
 const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 async function checkedAsset(name){
  const pin=assets[name],response=await fetch(pin.url);if(!response.ok)throw Error('Original source response unavailable');
  let bytes=await response.arrayBuffer();
  if(bytes.byteLength!==pin.bytes||await hash(bytes)!==pin.sha256)throw Error('Original source bytes do not match the pinned model.');
  if(departed||disposed)throw Error('Document retired');
  if(name==='history'){
   if(typeof DecompressionStream!=='function')throw Error('Installed archive decompression unavailable');
   bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
   if(bytes.byteLength!==pin.rawBytes||await hash(bytes)!==pin.rawSHA)throw Error('Installed source geometry does not match the pinned archive.');
  }
  if(departed||disposed)throw Error('Document retired');
  const gltf=await new GLTFLoader().parseAsync(bytes,'');
  try{if(departed||disposed)throw Error('Document retired');const nodes=resolveNodes(gltf,name);return {gltf,nodes,...documentaryOwners(nodes,name)}}
  catch(e){disposeGroup(gltf.scene);throw e}
 }
 async function loadHistory(){
  if(sources.has('history'))return sources.get('history');
  if(!historyPromise)historyPromise=checkedAsset('history').then(rec=>{if(departed||disposed){disposeGroup(rec.gltf.scene);throw Error('Document retired')}sources.set('history',rec);return rec}).catch(e=>{historyPromise=null;throw e});
  return historyPromise;
 }
 async function setAsset(name){
  if(departed||disposed||!['direct','history'].includes(name))return;
  const token=++serial;cameraInput?.retire();clearFrame();$('asset-mode').value=asset;$('asset-mode').disabled=true;previewControls(false);if(active)status.textContent='Loading selected source asset; previous documentary view remains until validated.';
  try{const rec=name==='direct'?sources.get(name):await loadHistory();if(!rec||token!==serial||departed||disposed)return;
   if(active){if(asset==='direct')previewPose(record.nodes,asset,false,false,true);world.remove(active)}lidOpen=false;flipped=false;loaded=true;asset=name;record=rec;active=rec.gltf.scene;world.add(active);ownerSet.clear();glazingSet.clear();for(const [o,a]of rec.owners)ownerSet.set(o,a);for(const o of rec.glazing)glazingSet.add(o);$('asset-mode').value=asset;view='whole';framedView=null;
   const plan=viewPlan(asset,view,1);camera.position.set(...plan.position);controls.target.set(...plan.target);controls.update();populateParts();previewControls(false);if(render())status.textContent=sourceStatus();
  }catch(e){if(token===serial&&!departed&&!disposed){$('asset-mode').value=asset;status.textContent='Installed archive unavailable; original model remains available.';render()}}
  finally{if(token===serial&&!departed&&!disposed){$('asset-mode').disabled=false;previewControls(!!lastFrame&&!frameHeld)}}
 }
 try{
  r=new T.WebGLRenderer({canvas:can,antialias:true});removeInputGuard=guardCanvasPointers(can);controls=new OrbitControls(camera,can);controls.minDistance=.16;controls.maxDistance=7;
  const witness=()=>{const v=currentFrame();if(!v)return null;camera.updateMatrixWorld(true);return {box:{x:v.x,y:v.y,width:v.width,height:v.height},matrix:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),asset,view,revision,backing:[can.width,can.height]}};
  const hit=()=>{if(!viewport())return;const a=pickDocumentary(ray.intersectObject(active,true),ownerSet,glazingSet);if(a)selectPart(a,false)};
  gesture=createGesture(can,witness,(e,w)=>{const b=w.box;ray.setFromCamera({x:2*(e.clientX-b.x)/b.width-1,y:1-2*(e.clientY-b.y)/b.height},camera);hit()},()=>!!currentFrame());cameraInput=bindNativeOrbitPointers(controls,can,gesture.clear,()=>!!viewport());gesture.install();
  controls.addEventListener('change',render);ro=new ResizeObserver(()=>{cameraInput?.retire();clearFrame();render()});ro.observe(can);mo=new MutationObserver(render);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  const rec=await checkedAsset('direct');if(departed||disposed){disposeGroup(rec.gltf.scene);return}
  sources.set('direct',rec);
  $('asset-mode').addEventListener('change',e=>{if(e.isTrusted&&e.target===$('asset-mode'))setAsset(e.target.value)});
  $('views').addEventListener('click',e=>{if(e.isTrusted&&e.target.matches('button[data-view]'))goView(e.target.dataset.view)});$('camera-reset').addEventListener('click',e=>{if(e.isTrusted)goView('whole')});
  $('part').addEventListener('change',e=>{if(e.isTrusted&&e.target===$('part'))selectPart(e.target.value)});
  $('label-toggle').addEventListener('change',e=>{if(e.isTrusted)render()});
  for(const id of ['lid','flip','load'])$(id+'-preview').addEventListener('click',e=>{if(e.isTrusted&&e.target===$(id+'-preview'))showPreview(id)});
  await setAsset('direct');
 }catch(e){if(!departed&&!disposed)status.textContent='3D unavailable. Source reference table remains available.'}
 function finish(e){if(!e.isTrusted||e.target!==window&&e.target!==document||disposed)return;disposed=true;generation++;serial++;clearFrame();gesture?.dispose();ro?.disconnect();mo?.disconnect();try{if(cameraInput)cameraInput.dispose();else controls?.dispose()}finally{removeInputGuard?.()}for(const a of sources.values()){disposeGroup(a.gltf.scene)}r?.dispose();can.removeEventListener('webglcontextlost',onLost,true);can.removeEventListener('webglcontextrestored',onRestored,true);document.removeEventListener('visibilitychange',onVisibility,true)}
}
setup();

