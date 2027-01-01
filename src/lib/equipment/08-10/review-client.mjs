import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createGesture} from './gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
import {directParts,installedParts,viewPlan,resolveNodes,documentaryOwners,previewPose,directViews,historyViews,assets,addCoverDetails,partBounds,pickDocumentary,visiblePartPoint,pressable} from './documentary.mjs';
const $=id=>document.getElementById('ult-doc-'+id),can=$('model');let departed=false,revision=0;
window.addEventListener('pagehide',e=>{if(e.isTrusted&&(e.target===window||e.target===document))departed=true},true);
async function setup(){
 const status=$('asset'),label=$('part-label'),root=$('viewport');
 let r=null,disposed=false,lost=false,generation=0,lastFrame=null,frameHeld=false,configured=null,framedView=null,asset='direct',view='whole',chosen='0',enhanced=true,pressed=null,serial=0,active=null,record=null,gesture=null,ro=null,mo=null,controls=null,historyPromise=null,cameraInput=null,removeInputGuard=null;
 const sources=new Map(),ownerSet=new Map(),glazingSet=new Set(),scene=new T.Scene(),world=new T.Group(),camera=new T.PerspectiveCamera(35,1,.003,8),ray=new T.Raycaster(),center=new T.Vector3();
 scene.add(world);scene.add(new T.HemisphereLight(0xfff7e5,0xa6b5c2,2.45));
 for(const [p,co,k]of [[[1,2,2],0xfffbef,2.4],[[-2,1,-2],0xa7d2ee,1.3]]){const z=new T.DirectionalLight(co,k);z.position.set(...p);scene.add(z)}
 const nativeLost=()=>!r||r.getContext().isContextLost();
 const ready=()=>!departed&&!disposed&&!lost&&!nativeLost()&&!!active;
 const hideLabel=()=>{label.hidden=true;label.style.visibility='hidden';for(const k of ['anchorX','anchorY','sourcePart','sourceAsset','shifted'])delete label.dataset[k]};
 const clearFrame=()=>{lastFrame=null;gesture?.clear();hideLabel()};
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
 function sourceStatus(){return asset==='direct'?'3D asset loaded · Original metric GLB loaded. '+(enhanced?'OEM photograph-informed nominal exterior; blind connectors, inactive display and visual-only key/pedal relief.':'Unmodified original direct model; all legacy lines are illustrative.'):'Installed Palace geometry loaded in original metric coordinates. Passive documentary part selection only.'}
 function viewport(){
  if(!ready()){invalidateFrame('Graphics or source unavailable; no current documentary frame.');return null}
  if(document.hidden){invalidateFrame('Document hidden; no current documentary frame.');return null}
  if(!can.isConnected||can.ownerDocument!==document||document.defaultView!==window){invalidateFrame('Document canvas unavailable; no current documentary frame.');return null}
  const b=can.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,1.6),v={x:b.x,y:b.y,width:b.width,height:b.height,ratio,w:Math.floor(b.width*ratio),h:Math.floor(b.height*ratio)};
  if(!Object.values(v).every(Number.isFinite)||v.width<=0||v.height<=0||v.ratio<=0||v.w<=0||v.h<=0){invalidateFrame('Viewport unavailable; no current documentary frame.');return null}return v
 }
 const frameKey=()=>asset+':'+view+':'+enhanced+':'+pressed;
 const fixed=(v)=>configured?.width===v.width&&configured?.height===v.height&&configured?.ratio===v.ratio&&can.width===v.w&&can.height===v.h&&r.getPixelRatio()===v.ratio&&camera.aspect===v.width/v.height&&framedView===frameKey();
 function showLabel(v){
  hideLabel();if(!$('label-toggle').checked||!record||!v)return;
  const part=(asset==='direct'?directParts:installedParts).find(p=>p.id===chosen);if(!part)return;const box=partBounds(ownerSet,part.id);if(box.isEmpty())return;
  const point=visiblePartPoint(active,camera,ownerSet,glazingSet,chosen);if(!point)return;const local=point.project(camera);if(!Number.isFinite(local.x)||!Number.isFinite(local.y)||!Number.isFinite(local.z)||Math.abs(local.x)>.95||Math.abs(local.y)>.90||Math.abs(local.z)>1)return;
  // Keep the genuine reciprocal source-surface anchor independent of the
  // box placement. Measure the native border box with its text wrapped to
  // the current canvas, then move the box rather than moving the anchor.
  const owned=()=>root.isConnected&&root.ownerDocument===document&&can.parentElement===root&&label.isConnected&&label.ownerDocument===document&&label.parentElement===root;
  const fresh=()=>owned()&&same(lastFrame,v)&&same(viewport(),v)&&fixed(v);
  if(!fresh())return;
  const anchorX=(local.x+1)*v.width/2,anchorY=(1-local.y)*v.height/2;
  const x=v.x+anchorX,y=v.y+anchorY,positive=b=>[b.x,b.y,b.width,b.height].every(Number.isFinite)&&b.width>0&&b.height>0;
  label.style.left='0px';label.style.top='0px';label.style.maxWidth=(.8*v.width)+'px';label.hidden=false;
  const b=label.getBoundingClientRect();
  if(label.offsetParent!==root||!positive(b)||b.width>v.width||b.height>v.height||label.scrollWidth>label.clientWidth||label.scrollHeight>label.clientHeight||!fresh()){hideLabel();return}
  // A subpixel inset, only when spare space exists, avoids rounding the
  // fitted box outside the canvas. No overflow clipping or hidden text.
  const ix=Math.min(.5,(v.width-b.width)/2),iy=Math.min(.5,(v.height-b.height)/2),clamp=(n,a,z)=>Math.min(Math.max(n,a),z);
  const wantX=x-b.width/2,wantY=y-1.1*b.height;
  const left=clamp(wantX,v.x+ix,v.x+v.width-b.width-ix),top=clamp(wantY,v.y+iy,v.y+v.height-b.height-iy);
  label.style.left=(left-b.x)+'px';label.style.top=(top-b.y)+'px';
  const fitted=label.getBoundingClientRect();
  if(!positive(fitted)||fitted.x<v.x||fitted.y<v.y||fitted.x+fitted.width>v.x+v.width||fitted.y+fitted.height>v.y+v.height||label.scrollWidth>label.clientWidth||label.scrollHeight>label.clientHeight||!fresh()){hideLabel();return}
  label.dataset.anchorX=String(anchorX);label.dataset.anchorY=String(anchorY);label.dataset.sourcePart=chosen;label.dataset.sourceAsset=asset;label.dataset.shifted=String(left!==wantX||top!==wantY);label.style.visibility='visible';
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
 function goView(name){const v=viewport();if(!v)return;const p=viewPlan(asset,name,v.width/v.height);if(!p)return;view=name;cameraInput?.retire();clearFrame();camera.position.set(...p.position);controls.target.set(...p.target);controls.update();if(render())status.textContent=sourceStatus()}
 function selectPart(id,move=true){const part=(asset==='direct'?directParts:installedParts).find(p=>p.id===id);if(!part)return;if(asset==='direct'&&pressed!==null){pressed=null;previewPose(record.nodes,record.detail,enhanced,null)}revision++;clearFrame();chosen=id;$('part').value=id;label.textContent=part.label;$('part-info').textContent=part.label+' · '+part.note;if(move)goView(part.view);else render()}
 function previewControls(frame=false){
  const direct=asset==='direct',poses=direct?directViews:historyViews,admitted=frame&&direct&&!$('asset-mode').disabled;
  const canPress=admitted&&enhanced&&(pressable.includes(chosen)||chosen==='0');
  $('exterior-preview').disabled=!admitted;$('key-preview').disabled=!canPress;
  $('exterior-preview').textContent=enhanced?'Show unmodified original exterior':'Show OEM-informed exterior';
  $('key-preview').textContent=pressed!==null&&pressed===chosen?'Release selected visual control':'Press selected visual control';
  $('exterior-preview').setAttribute('aria-pressed',String(enhanced));$('key-preview').setAttribute('aria-pressed',String(pressed!==null&&pressed===chosen));
  for(const b of $('views').querySelectorAll('button[data-view]'))b.hidden=!Object.hasOwn(poses,b.dataset.view);
 }
 function showPreview(id){
  if(!currentFrame()||asset!=='direct'||$('asset-mode').disabled||!['exterior','key'].includes(id))return;
  if(id==='key'&&(!enhanced||!pressable.includes(chosen)&&chosen!=='0'))return;
  const next=id==='exterior'?!enhanced:enhanced,nextPressed=id==='exterior'?null:pressed===chosen?null:chosen;
  if(!previewPose(record.nodes,record.detail,next,nextPressed))return;
  enhanced=next;pressed=nextPressed;revision++;cameraInput?.retire();clearFrame();framedView=null;previewControls(false);render();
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
  try{if(departed||disposed)throw Error('Document retired');const nodes=resolveNodes(gltf,name),owned=documentaryOwners(nodes,name),detail=name==='direct'?addCoverDetails(gltf,owned.owners):null;return {gltf,nodes,...owned,detail}}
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
   if(active){if(asset==='direct')previewPose(record.nodes,record.detail,false,null);world.remove(active)}enhanced=name==='direct';pressed=null;asset=name;record=rec;active=rec.gltf.scene;if(name==='direct'&&!previewPose(record.nodes,record.detail,true,null))throw Error('Source exterior unavailable');world.add(active);ownerSet.clear();glazingSet.clear();for(const [o,a]of rec.owners)ownerSet.set(o,a);for(const o of rec.glazing)glazingSet.add(o);$('asset-mode').value=asset;view='whole';framedView=null;
   const plan=viewPlan(asset,view,1);camera.position.set(...plan.position);controls.target.set(...plan.target);controls.update();populateParts();previewControls(false);if(render())status.textContent=sourceStatus();
  }catch(e){if(token===serial&&!departed&&!disposed){$('asset-mode').value=asset;status.textContent='Installed archive unavailable; original model remains available.';render()}}
  finally{if(token===serial&&!departed&&!disposed){$('asset-mode').disabled=false;previewControls(!!lastFrame&&!frameHeld)}}
 }
 try{
  r=new T.WebGLRenderer({canvas:can,antialias:true});removeInputGuard=guardCanvasPointers(can);controls=new OrbitControls(camera,can);controls.minDistance=.025;controls.maxDistance=3;
  const witness=()=>{const v=currentFrame();if(!v)return null;camera.updateMatrixWorld(true);return {box:{x:v.x,y:v.y,width:v.width,height:v.height},matrix:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),asset,view,revision,backing:[can.width,can.height]}};
  const hit=()=>{if(!viewport())return;const a=pickDocumentary(ray.intersectObject(active,true),ownerSet,glazingSet);if(a)selectPart(a,false)};
  gesture=createGesture(can,witness,(e,w)=>{const b=w.box;ray.setFromCamera({x:2*(e.clientX-b.x)/b.width-1,y:1-2*(e.clientY-b.y)/b.height},camera);hit()},()=>!!currentFrame());cameraInput=bindNativeOrbitPointers(controls,can,gesture.clear,()=>!!viewport());gesture.install();
  controls.addEventListener('change',render);ro=new ResizeObserver(()=>{cameraInput?.retire();clearFrame();render()});ro.observe(can);mo=new MutationObserver(render);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  const rec=await checkedAsset('direct');if(departed||disposed){disposeGroup(rec.gltf.scene);return}
  sources.set('direct',rec);document.fonts?.load('bold 32px "Twentieth Century"').then(()=>{if(departed||disposed)return;for(const paint of rec.detail.paint)paint();render()}).catch(()=>{});
  $('asset-mode').addEventListener('change',e=>{if(e.isTrusted&&e.target===$('asset-mode'))setAsset(e.target.value)});
  $('views').addEventListener('click',e=>{if(e.isTrusted&&e.target.matches('button[data-view]'))goView(e.target.dataset.view)});$('camera-reset').addEventListener('click',e=>{if(e.isTrusted)goView('whole')});
  $('part').addEventListener('change',e=>{if(e.isTrusted&&e.target===$('part'))selectPart(e.target.value)});
  $('label-toggle').addEventListener('change',e=>{if(e.isTrusted)render()});
  for(const id of ['exterior','key'])$(id+'-preview').addEventListener('click',e=>{if(e.isTrusted&&e.target===$(id+'-preview'))showPreview(id)});
  await setAsset('direct');
 }catch(e){if(!departed&&!disposed)status.textContent='3D unavailable. Source reference table remains available.'}
 function finish(e){if(!e.isTrusted||e.target!==window&&e.target!==document||disposed)return;disposed=true;generation++;serial++;clearFrame();gesture?.dispose();ro?.disconnect();mo?.disconnect();try{if(cameraInput)cameraInput.dispose();else controls?.dispose()}finally{removeInputGuard?.()}for(const a of sources.values()){disposeGroup(a.gltf.scene)}r?.dispose();can.removeEventListener('webglcontextlost',onLost,true);can.removeEventListener('webglcontextrestored',onRestored,true);document.removeEventListener('visibilitychange',onVisibility,true)}
}
setup();

