import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createGesture,pickFrontmost} from './gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
import {directParts,installedParts,viewPlan,resolveNodes,documentaryOwners,previewPose,directViews,historyViews} from './documentary.mjs';
import {createEnhancedModel,enhancedParts,enhancedViews,enhancedViewPlan,previewEnhanced,visibleEnhancedAnchor} from './enhanced-model.mjs';
const $=id=>document.getElementById('flr-doc-'+id),can=$('model');let departed=false,revision=0;
window.addEventListener('pagehide',e=>{if(e.isTrusted&&(e.target===window||e.target===document))departed=true},true);
async function setup(){
 const status=$('asset'),label=$('part-label'),root=$('viewport');
 let r=null,disposed=false,lost=false,generation=0,lastFrame=null,frameHeld=false,configured=null,framedView=null,asset='enhanced',view='whole',chosen='1000',guardOpen=false,headApproach=false,carrierMoved=false,serial=0,active=null,record=null,gesture=null,ro=null,mo=null,controls=null,historyPromise=null,directPromise=null,cameraInput=null,removeInputGuard=null;
 const sources=new Map(),ownerSet=new Map(),scene=new T.Scene(),world=new T.Group(),camera=new T.PerspectiveCamera(35,1,.006,15),ray=new T.Raycaster(),center=new T.Vector3();
 scene.add(world);scene.add(new T.HemisphereLight(0xfff7e5,0xa6b5c2,2.45));
 for(const [p,co,k]of [[[1,2,2],0xfffbef,2.4],[[-2,1,-2],0xa7d2ee,1.3]]){const z=new T.DirectionalLight(co,k);z.position.set(...p);scene.add(z)}
 const nativeLost=()=>!r||r.getContext().isContextLost();
 const ready=()=>!departed&&!disposed&&!lost&&!nativeLost()&&!!active;
 const clearFrame=()=>{lastFrame=null;gesture?.clear();label.hidden=true};
 const invalidateFrame=reason=>{clearFrame();if(active&&!departed&&!disposed){frameHeld=true;status.textContent=reason+' Part text remains documentary.'}};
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
 const partsFor=a=>a==='enhanced'?enhancedParts:a==='direct'?directParts:installedParts;
 const planFor=(a,v,aspect,open)=>a==='enhanced'?enhancedViewPlan(v,aspect):viewPlan(a,v,aspect,open);
 function sourceStatus(){return asset==='enhanced'?'Photo-informed open-deck reconstruction · Nominal proportions and inferred component details; dry inspection only.':asset==='direct'?'3D asset loaded · Original metric GLB loaded. Original nominal direct model; only the legacy visual poses can be previewed.':'Installed Palace geometry loaded in its original metric coordinates. Part selection only.'}
 function viewport(){
  if(!ready()){invalidateFrame('Graphics or source unavailable; no current documentary frame.');return null}
  if(document.hidden){invalidateFrame('Document hidden; no current documentary frame.');return null}
  if(!can.isConnected||can.ownerDocument!==document||document.defaultView!==window){invalidateFrame('Document canvas unavailable; no current documentary frame.');return null}
  const b=can.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,1.6),v={x:b.x,y:b.y,width:b.width,height:b.height,ratio,w:Math.floor(b.width*ratio),h:Math.floor(b.height*ratio)};
  if(!Object.values(v).every(Number.isFinite)||v.width<=0||v.height<=0||v.ratio<=0||v.w<=0||v.h<=0){invalidateFrame('Viewport unavailable; no current documentary frame.');return null}return v
 }
 const frameKey=()=>asset+':'+view+':'+guardOpen+':'+headApproach+':'+carrierMoved;
 const fixed=(v)=>configured?.width===v.width&&configured?.height===v.height&&configured?.ratio===v.ratio&&can.width===v.w&&can.height===v.h&&r.getPixelRatio()===v.ratio&&camera.aspect===v.width/v.height&&framedView===frameKey();
 function showLabel(v){
  label.hidden=true;if(!$('label-toggle').checked||!record||!v)return;
  const node=record.nodes.get(Number(chosen));
  if(!node)return;
  if(asset==='enhanced'){
   const anchor=visibleEnhancedAnchor(record,chosen,camera);
   if(!anchor)return;center.copy(anchor);
  }else{const box=new T.Box3().setFromObject(node);if(box.isEmpty())return;box.getCenter(center)}
  const local=center.clone().project(camera);if(!Number.isFinite(local.x)||!Number.isFinite(local.y)||!Number.isFinite(local.z)||Math.abs(local.x)>.95||Math.abs(local.y)>.90||Math.abs(local.z)>1)return;
  const w=root.getBoundingClientRect(),ax=v.x-w.x+(local.x+1)*v.width/2,ay=v.y-w.y+(1-local.y)*v.height/2;
  label.style.left=ax+'px';label.style.top=ay+'px';label.hidden=false;
  if(asset==='enhanced'){
   // Anchor is independently visible geometry; fit only the displayed label
   // into the actual canvas. The anchor itself is never replaced by a clamp.
   const b=label.getBoundingClientRect(),half=b.width/2,l=v.x-w.x,r0=l+v.width,t=v.y-w.y;
   if(b.width>v.width-8||b.height>v.height-8){label.hidden=true;return}
   const x=Math.max(l+half+4,Math.min(r0-half-4,ax)),y=Math.max(t+1.10*b.height+4,Math.min(t+v.height+.10*b.height-4,ay));
   label.style.left=x+'px';label.style.top=y+'px';label.dataset.anchorX=String(ax);label.dataset.anchorY=String(ay);label.dataset.sourcePart=chosen;label.dataset.sourceAsset=asset;
  }else{for(const k of ['anchorX','anchorY','sourcePart','sourceAsset'])delete label.dataset[k]}
 }
 function render(){
  const v=viewport();if(!v)return false;if(!same(lastFrame,v)||!fixed(v))clearFrame();
  if(r.getPixelRatio()!==v.ratio)r.setPixelRatio(v.ratio);
  if(!configured||configured.width!==v.width||configured.height!==v.height||configured.ratio!==v.ratio||can.width!==v.w||can.height!==v.h){r.setSize(v.width,v.height,false);configured=v}
  if(camera.aspect!==v.width/v.height||framedView!==frameKey()){const plan=planFor(asset,view,v.width/v.height,guardOpen);if(!plan){invalidateFrame('View unavailable; no current documentary frame.');return false}camera.aspect=v.width/v.height;camera.fov=plan.fov;camera.updateProjectionMatrix();framedView=frameKey()}
  const stillCurrent=()=>{const next=viewport();if(!next)return false;if(!same(v,next)||!fixed(v)){invalidateFrame('Viewport or projection changed; no current documentary frame.');return false}return true};
  if(!stillCurrent())return false;
  scene.background=new T.Color(matte());if(!stillCurrent())return false;
  r.render(scene,camera);if(!stillCurrent())return false;lastFrame=v;showLabel(v);if(frameHeld){frameHeld=false;status.textContent=sourceStatus()}return true;
 }
 function currentFrame(){const v=viewport();if(!v)return null;if(!same(lastFrame,v)||!fixed(v)){if(!render())return null;const q=viewport();if(same(lastFrame,q)&&fixed(q))return q;invalidateFrame('Viewport or projection changed; no current documentary frame.');return null}return v}
 function goView(name){const v=viewport();if(!v)return;const p=planFor(asset,name,v.width/v.height,guardOpen);if(!p)return;view=name;cameraInput?.retire();clearFrame();camera.position.set(...p.position);controls.target.set(...p.target);controls.update();render()}
 function selectPart(id,move=true){const part=partsFor(asset).find(p=>p.id===id);if(!part)return;revision++;clearFrame();chosen=id;$('part').value=id;label.textContent=part.label;$('part-info').textContent=part.label+' · '+part.note;if(move)goView(part.view);else render()}
 function previewControls(){
  const direct=asset==='direct',enhanced=asset==='enhanced',poses=enhanced?enhancedViews:direct?directViews:historyViews;
  $('guard-preview').disabled=!direct&&!enhanced;$('head-preview').disabled=!direct&&!enhanced;
  $('guard-preview').textContent=enhanced?(carrierMoved?'Return inert carrier':'Shift inert carrier for inspection'):(guardOpen?'Close virtual guard preview':'Open virtual guard preview');
  $('head-preview').textContent=enhanced?(headApproach?'Park inert pickup carriage':'Move inert pickup carriage for inspection'):(headApproach?'Park virtual pickup preview':'Approach virtual witness preview');
  $('guard-preview').setAttribute('aria-pressed',String(enhanced?carrierMoved:guardOpen));$('head-preview').setAttribute('aria-pressed',String(headApproach));
  for(const b of $('views').querySelectorAll('button[data-view]'))b.hidden=!Object.hasOwn(poses,b.dataset.view)
 }
 function showPreview(id){
  if(!viewport()||!['direct','enhanced'].includes(asset)||$('asset-mode').disabled)return;
  if(asset==='enhanced'){
   const c=id==='guard'?!carrierMoved:carrierMoved,h=id==='head'?!headApproach:headApproach;
   if(!previewEnhanced(record,h,c))return;
   carrierMoved=c;headApproach=h;revision++;cameraInput?.retire();clearFrame();framedView=null;previewControls();
   // Expose the actual moved instrument component at an inspection scale.
   if(id==='guard')selectPart('1013',true);else selectPart('1009',true);return;
  }
  const nextGuard=id==='guard'?!guardOpen:guardOpen,nextHead=id==='head'?!headApproach:headApproach;
  if(!previewPose(record.nodes,asset,nextGuard,nextHead))return;
  guardOpen=nextGuard;headApproach=nextHead;revision++;cameraInput?.retire();clearFrame();framedView=null;previewControls();render()
 }
 function populateParts(){const parts=partsFor(asset);$('part').replaceChildren(...parts.map(p=>{const n=document.createElement('option');n.value=p.id;n.textContent=p.label;return n}));selectPart(parts[0].id,false)}
 const disposeGroup=g=>{const geometry=new Set(),material=new Set(),texture=new Set();g.traverse(o=>{if(o.isMesh){geometry.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material])){material.add(m);for(const v of Object.values(m))if(v?.isTexture)texture.add(v)}}});for(const v of geometry)v.dispose();for(const v of material)v.dispose();for(const v of texture)v.dispose()};
 async function loadDirect(){
  if(sources.has('direct'))return sources.get('direct');
  if(!directPromise)directPromise=(async()=>{const gltf=await new GLTFLoader().loadAsync('/equipment/08-05/fl300.glb');if(departed||disposed){disposeGroup(gltf.scene);throw Error('Document retired')}
   try{const nodes=resolveNodes(gltf,'direct'),owners=documentaryOwners(nodes,'direct'),rec={gltf,nodes,owners};sources.set('direct',rec);return rec}
   catch(e){disposeGroup(gltf.scene);throw e}
  })().catch(e=>{directPromise=null;throw e});
  return directPromise;
 }
 async function loadHistory(){
  if(sources.has('history'))return sources.get('history');
  if(!historyPromise)historyPromise=(async()=>{const response=await fetch('/simulations/crystal-palace/working-models/08-05.glb.gz');if(!response.ok||!response.body||typeof DecompressionStream!=='function')throw Error('Installed archive unavailable');const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();const gltf=await new GLTFLoader().parseAsync(bytes,'');const nodes=resolveNodes(gltf,'history');if(departed||disposed){disposeGroup(gltf.scene);throw Error('Document retired')}const rec={gltf,nodes,owners:documentaryOwners(nodes,'history')};sources.set('history',rec);return rec})().catch(e=>{historyPromise=null;throw e});
  return historyPromise;
 }
 async function setAsset(name){
  if(departed||disposed||!['enhanced','direct','history'].includes(name))return;
  const token=++serial;cameraInput?.retire();clearFrame();$('asset-mode').value=asset;$('asset-mode').disabled=true;
  if(active)status.textContent='Loading selected model; previous view remains until available.';
  try{const rec=name==='enhanced'?sources.get(name):name==='direct'?await loadDirect():await loadHistory();if(!rec||token!==serial||departed||disposed)return;
   if(active){if(asset==='direct')previewPose(record.nodes,asset,false,false);else if(asset==='enhanced')previewEnhanced(record,false,false);world.remove(active)}guardOpen=false;headApproach=false;carrierMoved=false;asset=name;record=rec;active=rec.gltf.scene;world.add(active);ownerSet.clear();for(const [o,a]of rec.owners)ownerSet.set(o,a);$('asset-mode').value=asset;view='whole';framedView=null;
   const plan=planFor(asset,view,1,guardOpen);camera.position.set(...plan.position);controls.target.set(...plan.target);controls.update();populateParts();previewControls();if(render())status.textContent=sourceStatus();
  }catch(e){if(token===serial&&!departed&&!disposed){$('asset-mode').value=asset;status.textContent='Selected archive unavailable; previous model remains available.';render()}}
  finally{if(token===serial&&!departed&&!disposed)$('asset-mode').disabled=false}
 }
 try{
  r=new T.WebGLRenderer({canvas:can,antialias:true});removeInputGuard=guardCanvasPointers(can);controls=new OrbitControls(camera,can);controls.minDistance=.16;controls.maxDistance=7;
  const witness=()=>{if($('asset-mode').disabled)return null;const v=currentFrame();if(!v)return null;camera.updateMatrixWorld(true);return {box:{x:v.x,y:v.y,width:v.width,height:v.height},matrix:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),asset,view,revision,backing:[can.width,can.height]}};
  const hit=()=>{if(!viewport())return;const a=pickFrontmost(ray.intersectObject(active,true),ownerSet);if(a)selectPart(a,false)};
  gesture=createGesture(can,witness,(e,w)=>{const b=w.box;ray.setFromCamera({x:2*(e.clientX-b.x)/b.width-1,y:1-2*(e.clientY-b.y)/b.height},camera);hit()},()=>!!currentFrame());cameraInput=bindNativeOrbitPointers(controls,can,gesture.clear,()=>!!viewport());gesture.install();
  controls.addEventListener('change',render);ro=new ResizeObserver(()=>{cameraInput?.retire();clearFrame();render()});ro.observe(can);mo=new MutationObserver(render);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  const enhanced=createEnhancedModel();if(departed||disposed){disposeGroup(enhanced.scene);return}
  sources.set('enhanced',{...enhanced,gltf:{scene:enhanced.scene}});
  $('asset-mode').addEventListener('change',e=>{if(e.isTrusted&&e.target===$('asset-mode'))setAsset(e.target.value)});
  $('views').addEventListener('click',e=>{if(e.isTrusted&&e.target.matches('button[data-view]'))goView(e.target.dataset.view)});$('camera-reset').addEventListener('click',e=>{if(e.isTrusted)goView('whole')});
  $('part').addEventListener('change',e=>{if(e.isTrusted&&e.target===$('part'))selectPart(e.target.value)});
  $('label-toggle').addEventListener('change',e=>{if(e.isTrusted)render()});
  $('guard-preview').addEventListener('click',e=>{if(e.isTrusted&&e.target===$('guard-preview'))showPreview('guard')});
  $('head-preview').addEventListener('click',e=>{if(e.isTrusted&&e.target===$('head-preview'))showPreview('head')});
  await setAsset('enhanced');
 }catch(e){if(!departed&&!disposed)status.textContent='3D unavailable. Source reference table remains available.'}
 function finish(e){if(!e.isTrusted||e.target!==window&&e.target!==document||disposed)return;disposed=true;generation++;serial++;clearFrame();gesture?.dispose();ro?.disconnect();mo?.disconnect();try{if(cameraInput)cameraInput.dispose();else controls?.dispose()}finally{removeInputGuard?.()}for(const a of sources.values()){disposeGroup(a.gltf.scene)}r?.dispose();can.removeEventListener('webglcontextlost',onLost,true);can.removeEventListener('webglcontextrestored',onRestored,true);document.removeEventListener('visibilitychange',onVisibility,true)}
}
setup();

