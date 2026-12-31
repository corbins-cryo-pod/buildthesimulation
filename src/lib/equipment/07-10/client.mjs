import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {initial,act,vertices,sides} from './solver.mjs';
import {createGesture,pickFrontmost} from './point-gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
import {directParts,installedParts,viewPlan,resolveNodes,documentaryOwners,historicalBounds} from './documentary.mjs';
const $=x=>document.getElementById('aria-'+x),can=$('model');
let s=initial(),draw3D=()=>{},departed=false;
function go(id,p){if(departed)return;s=act(s,id,p);$('side').value=s.side;draw()}
function draw(){const r=s.result;
 $('status').textContent=s.error||(r?'Fixed diagram '+r.sourceId+' · side '+r.side:'No diagram read.');
 $('result').textContent=r?r.side+' = '+r.length+' drawing units. Signed components: X '+r.dx+', Y '+r.dy+'.':'No length read.';
 $('json').disabled=!r||departed;for(const e of $('diagram').querySelectorAll('[data-side]'))e.classList.toggle('selected',s.side===e.dataset.side);draw3D();
}
$('side').addEventListener('change',e=>{if(e.isTrusted&&e.target===$('side'))go('select',e.target.value)});
$('diagram').addEventListener('click',e=>{if(!e.isTrusted)return;const k=e.target.closest('[data-side]')?.dataset.side;if(k)go('select',k)});
$('reset').addEventListener('click',e=>{if(e.isTrusted){go('reset');go('view')}});
$('json').addEventListener('click',e=>{if(!e.isTrusted||!s.result||departed)return;const u=URL.createObjectURL(new Blob([JSON.stringify(s.result,null,2)+'\n'],{type:'application/json'})),n=document.createElement('a');n.href=u;n.download=s.result.sourceId+'-'+s.result.side+'-length.json';if(!departed)n.click();setTimeout(()=>URL.revokeObjectURL(u),1500)});
function parkEarly(e){if(e.isTrusted&&(e.target===window||e.target===document)){departed=true;$('json').disabled=true}}
window.addEventListener('pagehide',parkEarly,true);
go('view');
async function setup(){
 const status=$('asset'),label=$('part-label'),root=$('viewport'),xr=$('xr');
 let r=null,disposed=false,lost=false,generation=0,lastFrame=null,configured=null,framedView=null,asset='direct',view='bench',chosen='stand',serial=0,active=null,record=null,gesture=null,ro=null,mo=null,controls=null,historyPromise=null,availableXR=false,cameraInput=null,removeInputGuard=null;
 const sources=new Map(),ownerSet=new Map(),scene=new T.Scene(),world=new T.Group(),camera=new T.PerspectiveCamera(35,1,.006,15),ray=new T.Raycaster(),center=new T.Vector3();
 scene.add(world);scene.add(new T.HemisphereLight(0xfff7e5,0xa6b5c2,2.45));
 for(const [p,co,k]of [[[1,2,2],0xfffbef,2.4],[[-2,1,-2],0xa7d2ee,1.3]]){const z=new T.DirectionalLight(co,k);z.position.set(...p);scene.add(z)}
 const nativeLost=()=>!r||r.getContext().isContextLost();
 const ready=()=>!departed&&!disposed&&!lost&&!nativeLost()&&!!active;
 const clearFrame=()=>{lastFrame=null;gesture?.clear();label.hidden=true};
 const same=(a,b)=>!!a&&!!b&&Object.keys(a).every(k=>a[k]===b[k]);
 const matte=()=>document.documentElement.dataset.theme==='dark'?'#302f2d':'#e8dfce';
 function rejectGraphics(e){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}
 function onLost(e){if(!e.isTrusted||e.target!==can||!r||!nativeLost()){rejectGraphics(e);return}e.preventDefault();if(departed||disposed)return;generation++;lost=true;cameraInput?.retire();clearFrame();status.textContent='Graphics held. Detached triangle controls remain available.';xr.disabled=true}
 function onRestored(e){if(!e.isTrusted||e.target!==can||!lost||!r||nativeLost()){rejectGraphics(e);return}const token=++generation;setTimeout(()=>{if(token!==generation||departed||disposed||nativeLost())return;lost=false;configured=null;framedView=null;clearFrame();status.textContent=active?sourceStatus():'Graphics restored; waiting for model.';xr.disabled=!availableXR;render()},0)}
 can.addEventListener('webglcontextlost',onLost,true);can.addEventListener('webglcontextrestored',onRestored,true);window.addEventListener('pagehide',finish,true);
 function sourceStatus(){return asset==='direct'?'3D asset loaded · Original metric GLB loaded. Closed exterior and detached triangle desk.':'Installed Palace geometry loaded in its original metric coordinates. All surfaces passive.'}
 function viewport(){if(!ready()||r.xr.isPresenting||document.hidden){clearFrame();return null}const b=can.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,1.6),v={x:b.x,y:b.y,width:b.width,height:b.height,ratio,w:Math.floor(b.width*ratio),h:Math.floor(b.height*ratio)};if(!Object.values(v).every(Number.isFinite)||v.width<=0||v.height<=0||v.ratio<=0||v.w<=0||v.h<=0){clearFrame();return null}return v}
 const frameKey=()=>asset+':'+view;
 const fixed=(v)=>configured?.width===v.width&&configured?.height===v.height&&configured?.ratio===v.ratio&&can.width===v.w&&can.height===v.h&&r.getPixelRatio()===v.ratio&&camera.aspect===v.width/v.height&&framedView===frameKey();
 function showLabel(v){
  label.hidden=true;if(!$('label-toggle').checked||!record||!v)return;
  const node=record.nodes.get(asset==='direct'?directParts.findIndex(p=>p.id===chosen):Number(chosen.slice(8)));
  if(!node)return;const box=new T.Box3().setFromObject(node);if(box.isEmpty())return;
  box.getCenter(center);const local=center.clone().project(camera);if(!Number.isFinite(local.x)||!Number.isFinite(local.y)||!Number.isFinite(local.z)||Math.abs(local.x)>.95||Math.abs(local.y)>.90||Math.abs(local.z)>1)return;
  const w=root.getBoundingClientRect();label.style.left=(v.x-w.x+(local.x+1)*v.width/2)+'px';label.style.top=(v.y-w.y+(1-local.y)*v.height/2)+'px';label.hidden=false;
 }
 function render(){
  if(!ready())return false;
  if(r.xr.isPresenting){label.hidden=true;scene.background=new T.Color(matte());r.render(scene,camera);return true}
  const v=viewport();if(!v)return false;if(!same(lastFrame,v)||!fixed(v))clearFrame();
  if(r.getPixelRatio()!==v.ratio)r.setPixelRatio(v.ratio);
  if(!configured||configured.width!==v.width||configured.height!==v.height||configured.ratio!==v.ratio||can.width!==v.w||can.height!==v.h){r.setSize(v.width,v.height,false);configured=v}
  if(camera.aspect!==v.width/v.height||framedView!==frameKey()){const plan=viewPlan(asset,view,v.width/v.height);if(!plan)return false;camera.aspect=v.width/v.height;camera.fov=plan.fov;camera.updateProjectionMatrix();framedView=frameKey()}
  if(!same(v,viewport())||!fixed(v)){clearFrame();return false}
  scene.background=new T.Color(matte());if(!same(v,viewport())||!fixed(v)){clearFrame();return false}
  r.render(scene,camera);if(!same(v,viewport())||!fixed(v)){clearFrame();return false}lastFrame=v;showLabel(v);return true;
 }
 function currentFrame(){const v=viewport();if(!v)return null;if(!same(lastFrame,v)||!fixed(v)){if(!render())return null;const q=viewport();if(same(lastFrame,q)&&fixed(q))return q;clearFrame();return null}return v}
 function goView(name){if(!ready()||r.xr.isPresenting)return;const v=viewport();const p=viewPlan(asset,name,v?v.width/v.height:1);if(!p)return;view=name;cameraInput?.retire();clearFrame();camera.position.set(...p.position);controls.target.set(...p.target);controls.update();render()}
 function selectPart(id,move=true){const part=(asset==='direct'?directParts:installedParts).find(p=>p.id===id);if(!part)return;chosen=id;$('part').value=id;label.textContent=part.label;$('part-info').textContent=part.label+' · '+part.note;if(move)goView(part.view);else render()}
 function populateParts(){const parts=asset==='direct'?directParts:installedParts;$('part').replaceChildren(...parts.map(p=>{const n=document.createElement('option');n.value=p.id;n.textContent=p.label;return n}));selectPart(parts[0].id,false);$('views').querySelector('[data-view=desk]').disabled=asset==='history'}
 const disposeGroup=g=>g.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of (Array.isArray(o.material)?o.material:[o.material]))m.dispose()}});
 async function loadHistory(){
  if(sources.has('history'))return sources.get('history');
  if(!historyPromise)historyPromise=(async()=>{const response=await fetch('/simulations/crystal-palace/working-models/07-10.glb.gz');if(!response.ok||!response.body||typeof DecompressionStream!=='function')throw Error('Installed archive unavailable');const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();const gltf=await new GLTFLoader().parseAsync(bytes,'');const nodes=resolveNodes(gltf,'history');if(departed||disposed){disposeGroup(gltf.scene);throw Error('Document retired')}const rec={gltf,nodes,owners:new Map()};sources.set('history',rec);return rec})().catch(e=>{historyPromise=null;throw e});
  return historyPromise;
 }
 async function setAsset(name){
  if(departed||disposed||!['direct','history'].includes(name)||r.xr.isPresenting)return;
  const token=++serial;cameraInput?.retire();clearFrame();$('asset-mode').disabled=true;
  try{const rec=name==='direct'?sources.get(name):await loadHistory();if(!rec||token!==serial||departed||disposed)return;
   if(active)world.remove(active);asset=name;record=rec;active=rec.gltf.scene;world.add(active);ownerSet.clear();for(const [o,a]of rec.owners)ownerSet.set(o,a);$('asset-mode').value=asset;view='bench';framedView=null;
   const plan=viewPlan(asset,view,1);camera.position.set(...plan.position);controls.target.set(...plan.target);controls.update();populateParts();status.textContent=lost?'Graphics held; source asset available.':sourceStatus();render();
  }catch(e){if(token===serial&&!departed&&!disposed){$('asset-mode').value=asset;status.textContent='Installed archive unavailable; original model remains available.';render()}}
  finally{if(token===serial&&!departed&&!disposed)$('asset-mode').disabled=false}
 }
 try{
  r=new T.WebGLRenderer({canvas:can,antialias:true});r.xr.enabled=true;removeInputGuard=guardCanvasPointers(can);controls=new OrbitControls(camera,can);controls.minDistance=.16;controls.maxDistance=7;
  const witness=()=>{const v=currentFrame();if(!v)return null;camera.updateMatrixWorld(true);return {box:{x:v.x,y:v.y,width:v.width,height:v.height},matrix:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),asset,view,revision:s.result?.readRevision??-1,backing:[can.width,can.height]}};
  const hit=()=>{if(!ready()||asset!=='direct')return;const a=pickFrontmost(ray.intersectObject(active,true),ownerSet);if(a){const [id,p]=a.split(':');go(id,p)}};
  gesture=createGesture(can,witness,(e,w)=>{const b=w.box;ray.setFromCamera({x:2*(e.clientX-b.x)/b.width-1,y:1-2*(e.clientY-b.y)/b.height},camera);hit()},()=>ready()&&asset==='direct'&&!!currentFrame());cameraInput=bindNativeOrbitPointers(controls,can,gesture.clear,()=>ready()&&!r.xr.isPresenting&&!!viewport());gesture.install();
  controls.addEventListener('change',render);ro=new ResizeObserver(()=>{cameraInput?.retire();clearFrame();render()});ro.observe(can);mo=new MutationObserver(()=>{draw3D();render()});mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  const gltf=await new GLTFLoader().loadAsync('/equipment/07-10/bd-facsaria-ii.glb');if(departed||disposed){disposeGroup(gltf.scene);return}
  const nodes=resolveNodes(gltf,'direct'),owners=documentaryOwners(nodes);
  const cv=document.createElement('canvas');cv.width=440;cv.height=278;const g=cv.getContext('2d'),tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
  const screen=new T.Mesh(new T.PlaneGeometry(.359,.200),new T.MeshBasicMaterial({map:tex,toneMapped:false}));screen.name='Original detached abstract drawing overlay';screen.position.set(.615,1.109,.024);gltf.scene.add(screen);owners.set(screen,'view');
  sources.set('direct',{gltf,nodes,owners,texture:tex});
  draw3D=()=>{if(departed||disposed)return;const d=s.result,dark=document.documentElement.dataset.theme==='dark';g.fillStyle=dark?'#302f2d':'#e8dfce';g.fillRect(0,0,440,278);g.fillStyle=dark?'#f0e7d5':'#302d28';g.font='bold 24px Twentieth Century, Arial, sans-serif';g.fillText('IMMUTABLE TRIANGLE',24,33);
   const x=n=>209+n*21,y=n=>174-n*21;for(const [k,[a,b]]of Object.entries(sides)){const u=vertices[a],v=vertices[b];g.lineWidth=k===s.side?5:2;g.strokeStyle=k===s.side?(dark?'#e7b878':'#925a25'):(dark?'#a7b6b3':'#647c83');g.beginPath();g.moveTo(x(u[0]),y(u[1]));g.lineTo(x(v[0]),y(v[1]));g.stroke()}
   for(const [k,[px,py]]of Object.entries(vertices)){g.beginPath();g.arc(x(px),y(py),4,0,2*Math.PI);g.fillStyle=dark?'#f0e7d5':'#302d28';g.fill();g.font='20px Twentieth Century, Arial, sans-serif';g.fillText(k,x(px)+8,y(py)-7)}
   if(d){g.fillStyle=dark?'#f0e7d5':'#302d28';g.font='20px Twentieth Century, Arial, sans-serif';g.fillText(d.side+'  |  '+d.length+' drawing units',24,261)}tex.needsUpdate=true;render()};
  $('asset-mode').addEventListener('change',e=>{if(e.isTrusted&&e.target===$('asset-mode'))setAsset(e.target.value)});
  $('views').addEventListener('click',e=>{if(e.isTrusted&&e.target.matches('button[data-view]'))goView(e.target.dataset.view)});
  $('part').addEventListener('change',e=>{if(e.isTrusted&&e.target===$('part'))selectPart(e.target.value)});
  $('label-toggle').addEventListener('change',e=>{if(e.isTrusted)render()});
  await setAsset('direct');draw3D();
  if(navigator.xr&&await navigator.xr.isSessionSupported('immersive-vr')&&!departed&&!disposed){availableXR=true;xr.disabled=lost;xr.textContent='Enter VR (experimental)';
   xr.addEventListener('click',async e=>{if(!e.isTrusted||!ready())return;if(r.xr.isPresenting){await r.xr.getSession().end();return}try{const session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','bounded-floor']});if(departed||disposed||lost||nativeLost()){await session.end();return}cameraInput?.retire();clearFrame();r.xr.setReferenceSpaceType('local-floor');
    if(asset==='direct')world.position.set(-.30,0,-.92);else world.position.set(-(historicalBounds[0][0]+historicalBounds[1][0])/2,0,-.92-(historicalBounds[0][2]+historicalBounds[1][2])/2);
    controls.enabled=false;camera.position.set(0,0,0);camera.quaternion.identity();await r.xr.setSession(session);r.setAnimationLoop(render);xr.textContent='Exit VR';$('asset-mode').disabled=true;session.addEventListener('end',()=>{r.setAnimationLoop(null);world.position.set(0,0,0);controls.enabled=true;xr.textContent='Enter VR (experimental)';$('asset-mode').disabled=false;goView(view)},{once:true});
   }catch(e){world.position.set(0,0,0);controls.enabled=true;goView(view);status.textContent='Optional VR unavailable; desktop source viewer retained.'}});
   for(let i=0;i<2;i++){const p=r.xr.getController(i);scene.add(p);p.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(0,0,-1.4)]),new T.LineBasicMaterial({color:0xe7bb86})));p.addEventListener('select',()=>{if(!r.xr.isPresenting||!ready()||asset!=='direct')return;ray.ray.origin.setFromMatrixPosition(p.matrixWorld);ray.ray.direction.set(0,0,-1).transformDirection(p.matrixWorld);hit()})}
  }
 }catch(e){if(!departed&&!disposed)status.textContent='3D unavailable. Detached triangle controls remain available.'}
 function finish(e){if(!e.isTrusted||e.target!==window&&e.target!==document||disposed)return;disposed=true;generation++;serial++;clearFrame();gesture?.dispose();ro?.disconnect();mo?.disconnect();try{if(cameraInput)cameraInput.dispose();else controls?.dispose()}finally{removeInputGuard?.()}r?.setAnimationLoop(null);for(const a of sources.values()){disposeGroup(a.gltf.scene);a.texture?.dispose()}r?.dispose();can.removeEventListener('webglcontextlost',onLost,true);can.removeEventListener('webglcontextrestored',onRestored,true)}
}
setup();

