import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createStation,exportDrawing,targets} from '../../../../public/equipment/07-14/drawing.mjs';
import {createGesture,pickFrontmost} from './gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
import {directParts,installedParts,viewPlan,resolveNodes,documentaryOwners} from './documentary.mjs';
const $=id=>document.getElementById(id),station=createStation(),can=$('tsx-model');let sync3D=()=>{},departed=false,revision=0;
const names={strip:'Strip',rectangle:'Rectangle',square:'Square'},signed=(d,u)=>d===0?'same':(d>0?'+':'−')+Math.abs(d)+' '+u;
function chart(canvas,s){
 const g=canvas.getContext('2d'),{width:w,height:h}=canvas,k=Math.min((w-82)/100,(h-81)/100), cx=w/2,cy=h*.53;
 const rect=(a,b)=>[cx-a*k/2,cy-b*k/2,a*k,b*k],dark=document.documentElement.dataset.theme==='dark';
 g.fillStyle=dark?'#302f2d':'#e8dfce';g.fillRect(0,0,w,h);
 g.strokeStyle=dark?'#928674':'#887d6e';g.lineWidth=.8;
 for(let j=-5;j<=5;j++){g.beginPath();g.moveTo(cx+j*10*k,cy-43*k);g.lineTo(cx+j*10*k,cy+43*k);g.moveTo(cx-50*k,cy+j*8*k);g.lineTo(cx+50*k,cy+j*8*k);g.stroke();}
 const [a,b]=s.displayDimensionsMm,q=rect(a,b);
 g.strokeStyle=dark?'#e7b878':'#925a25';g.fillStyle=dark?'#d1a25d55':'#b57c3e44';g.lineWidth=2.4;g.fillRect(...q);g.strokeRect(...q);
 g.strokeStyle=dark?'#a7b6b3':'#647c83';g.lineWidth=2.1;g.setLineDash([6,5]);g.strokeRect(...rect(40,40));g.setLineDash([]);
 g.fillStyle=dark?'#f0e7d5':'#302d28';g.font='28px Twentieth Century, Arial, sans-serif';g.textAlign='center';g.fillText(names[s.shape]+' · '+a+' × '+b+' mm · '+s.degrees+'°',cx,30,440);
 g.fillText('Dashed: fixed 40 × 40 mm square',cx,h-14,440);g.textAlign='left';
}
function refresh(s){
 $('shape').value=s.shape;$('rotate').setAttribute('aria-pressed',String(s.degrees===90));
 $('status').textContent=s.error??`${s.displayDimensionsMm.join(' × ')} mm · area ${s.areaMm2} mm² (${signed(s.differenceAreaMm2,'mm²')}) · perimeter ${s.perimeterMm} mm (${signed(s.differencePerimeterMm,'mm')}).`;
 chart($('drawing'),s);sync3D(s);
}
function act(k,v){if(departed)return;revision++;refresh(station.dispatch(k,v));}
for(const k of ['rotate','reset'])$(k).addEventListener('click',e=>{if(e.isTrusted)act(k)});$('shape').addEventListener('change',e=>{if(e.isTrusted&&e.target===$('shape'))act('select',e.target.value)});
$('json').addEventListener('click',e=>{if(!e.isTrusted||departed)return;
 const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(exportDrawing(station.read()),null,2)+'\n'],{type:'application/json'}));
 a.href=u;a.download='tsx-detached-drawing.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
});
window.addEventListener('pagehide',e=>{if(e.isTrusted&&(e.target===window||e.target===document)){departed=true;$('json').disabled=true}},true);
refresh(station.read());
document.fonts?.load('28px "Twentieth Century"').then(()=>{if(!departed)refresh(station.read())}).catch(()=>{});
async function setup(){
 const status=$('asset'),label=$('part-label'),root=$('viewport');
 let r=null,disposed=false,lost=false,generation=0,lastFrame=null,configured=null,framedView=null,asset='direct',view='whole',chosen='2',serial=0,active=null,record=null,gesture=null,ro=null,mo=null,controls=null,historyPromise=null,cameraInput=null,removeInputGuard=null;
 const sources=new Map(),ownerSet=new Map(),scene=new T.Scene(),world=new T.Group(),camera=new T.PerspectiveCamera(35,1,.006,15),ray=new T.Raycaster(),center=new T.Vector3();
 scene.add(world);scene.add(new T.HemisphereLight(0xfff7e5,0xa6b5c2,2.45));
 for(const [p,co,k]of [[[1,2,2],0xfffbef,2.4],[[-2,1,-2],0xa7d2ee,1.3]]){const z=new T.DirectionalLight(co,k);z.position.set(...p);scene.add(z)}
 const nativeLost=()=>!r||r.getContext().isContextLost();
 const ready=()=>!departed&&!disposed&&!lost&&!nativeLost()&&!!active;
 const clearFrame=()=>{lastFrame=null;gesture?.clear();label.hidden=true};
 const same=(a,b)=>!!a&&!!b&&Object.keys(a).every(k=>a[k]===b[k]);
 const matte=()=>document.documentElement.dataset.theme==='dark'?'#302f2d':'#e8dfce';
 function rejectGraphics(e){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}
 function onLost(e){if(!e.isTrusted||e.target!==can||!r||!nativeLost()){rejectGraphics(e);return}e.preventDefault();if(departed||disposed)return;generation++;lost=true;cameraInput?.retire();clearFrame();status.textContent='Graphics held. Detached drawing controls remain available.'}
 function onRestored(e){if(!e.isTrusted||e.target!==can||!lost||!r||nativeLost()){rejectGraphics(e);return}const token=++generation;setTimeout(()=>{if(token!==generation||departed||disposed||nativeLost())return;lost=false;configured=null;framedView=null;clearFrame();status.textContent=active?sourceStatus():'Graphics restored; waiting for model.';render()},0)}
 function onVisibility(e){
  if(!e.isTrusted||e.target!==document||departed||disposed)return;
  if(document.hidden){cameraInput?.retire();clearFrame();return}
  render();
 }
 can.addEventListener('webglcontextlost',onLost,true);can.addEventListener('webglcontextrestored',onRestored,true);window.addEventListener('pagehide',finish,true);
 document.addEventListener('visibilitychange',onVisibility,true);
 function sourceStatus(){return asset==='direct'?'3D asset loaded · Original metric GLB loaded. Closed exterior and detached drawing plaque.':'Installed Palace geometry loaded in its original metric coordinates. All surfaces passive.'}
 function viewport(){if(!ready()||document.hidden){clearFrame();return null}const b=can.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,1.6),v={x:b.x,y:b.y,width:b.width,height:b.height,ratio,w:Math.floor(b.width*ratio),h:Math.floor(b.height*ratio)};if(!Object.values(v).every(Number.isFinite)||v.width<=0||v.height<=0||v.ratio<=0||v.w<=0||v.h<=0){clearFrame();return null}return v}
 const frameKey=()=>asset+':'+view;
 const fixed=(v)=>configured?.width===v.width&&configured?.height===v.height&&configured?.ratio===v.ratio&&can.width===v.w&&can.height===v.h&&r.getPixelRatio()===v.ratio&&camera.aspect===v.width/v.height&&framedView===frameKey();
 function showLabel(v){
  label.hidden=true;if(!$('label-toggle').checked||!record||!v)return;
  const node=record.nodes.get(Number(chosen));
  if(!node)return;const box=new T.Box3().setFromObject(node);if(box.isEmpty())return;
  box.getCenter(center);const local=center.clone().project(camera);if(!Number.isFinite(local.x)||!Number.isFinite(local.y)||!Number.isFinite(local.z)||Math.abs(local.x)>.95||Math.abs(local.y)>.90||Math.abs(local.z)>1)return;
  const w=root.getBoundingClientRect();label.style.left=(v.x-w.x+(local.x+1)*v.width/2)+'px';label.style.top=(v.y-w.y+(1-local.y)*v.height/2)+'px';label.hidden=false;
 }
 function render(){
  if(!ready())return false;
  const v=viewport();if(!v)return false;if(!same(lastFrame,v)||!fixed(v))clearFrame();
  if(r.getPixelRatio()!==v.ratio)r.setPixelRatio(v.ratio);
  if(!configured||configured.width!==v.width||configured.height!==v.height||configured.ratio!==v.ratio||can.width!==v.w||can.height!==v.h){r.setSize(v.width,v.height,false);configured=v}
  if(camera.aspect!==v.width/v.height||framedView!==frameKey()){const plan=viewPlan(asset,view,v.width/v.height);if(!plan)return false;camera.aspect=v.width/v.height;camera.fov=plan.fov;camera.updateProjectionMatrix();framedView=frameKey()}
  if(!same(v,viewport())||!fixed(v)){clearFrame();return false}
  scene.background=new T.Color(matte());if(!same(v,viewport())||!fixed(v)){clearFrame();return false}
  r.render(scene,camera);if(!same(v,viewport())||!fixed(v)){clearFrame();return false}lastFrame=v;showLabel(v);return true;
 }
 function currentFrame(){const v=viewport();if(!v)return null;if(!same(lastFrame,v)||!fixed(v)){if(!render())return null;const q=viewport();if(same(lastFrame,q)&&fixed(q))return q;clearFrame();return null}return v}
 function goView(name){if(!ready())return;const v=viewport();const p=viewPlan(asset,name,v?v.width/v.height:1);if(!p)return;view=name;cameraInput?.retire();clearFrame();camera.position.set(...p.position);controls.target.set(...p.target);controls.update();render()}
 function selectPart(id,move=true){const part=(asset==='direct'?directParts:installedParts).find(p=>p.id===id);if(!part)return;chosen=id;$('part').value=id;label.textContent=part.label;$('part-info').textContent=part.label+' · '+part.note;if(move)goView(part.view);else render()}
 function populateParts(){const parts=asset==='direct'?directParts:installedParts;$('part').replaceChildren(...parts.map(p=>{const n=document.createElement('option');n.value=p.id;n.textContent=p.label;return n}));selectPart(parts[0].id,false);$('views').querySelector('[data-view=chart]').disabled=asset==='history'}
 const disposeGroup=g=>g.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of (Array.isArray(o.material)?o.material:[o.material]))m.dispose()}});
 async function loadHistory(){
  if(sources.has('history'))return sources.get('history');
  if(!historyPromise)historyPromise=(async()=>{const response=await fetch('/simulations/crystal-palace/working-models/07-14.glb.gz');if(!response.ok||!response.body||typeof DecompressionStream!=='function')throw Error('Installed archive unavailable');const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();const gltf=await new GLTFLoader().parseAsync(bytes,'');const nodes=resolveNodes(gltf,'history');if(departed||disposed){disposeGroup(gltf.scene);throw Error('Document retired')}const rec={gltf,nodes,owners:new Map()};sources.set('history',rec);return rec})().catch(e=>{historyPromise=null;throw e});
  return historyPromise;
 }
 async function setAsset(name){
  if(departed||disposed||!['direct','history'].includes(name))return;
  const token=++serial;cameraInput?.retire();clearFrame();$('asset-mode').disabled=true;
  try{const rec=name==='direct'?sources.get(name):await loadHistory();if(!rec||token!==serial||departed||disposed)return;
   if(active)world.remove(active);asset=name;record=rec;active=rec.gltf.scene;world.add(active);ownerSet.clear();for(const [o,a]of rec.owners)ownerSet.set(o,a);$('asset-mode').value=asset;view='whole';framedView=null;
   const plan=viewPlan(asset,view,1);camera.position.set(...plan.position);controls.target.set(...plan.target);controls.update();populateParts();status.textContent=lost?'Graphics held; source asset available.':sourceStatus();render();
  }catch(e){if(token===serial&&!departed&&!disposed){$('asset-mode').value=asset;status.textContent='Installed archive unavailable; original model remains available.';render()}}
  finally{if(token===serial&&!departed&&!disposed)$('asset-mode').disabled=false}
 }
 try{
  r=new T.WebGLRenderer({canvas:can,antialias:true});removeInputGuard=guardCanvasPointers(can);controls=new OrbitControls(camera,can);controls.minDistance=.16;controls.maxDistance=7;
  const witness=()=>{const v=currentFrame();if(!v)return null;camera.updateMatrixWorld(true);return {box:{x:v.x,y:v.y,width:v.width,height:v.height},matrix:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),asset,view,revision,backing:[can.width,can.height]}};
  const hit=()=>{if(!ready()||asset!=='direct')return;const a=pickFrontmost(ray.intersectObject(active,true),ownerSet);if(a){act(a)}};
  gesture=createGesture(can,witness,(e,w)=>{const b=w.box;ray.setFromCamera({x:2*(e.clientX-b.x)/b.width-1,y:1-2*(e.clientY-b.y)/b.height},camera);hit()},()=>ready()&&asset==='direct'&&!!currentFrame());cameraInput=bindNativeOrbitPointers(controls,can,gesture.clear,()=>ready()&&!!viewport());gesture.install();
  controls.addEventListener('change',render);ro=new ResizeObserver(()=>{cameraInput?.retire();clearFrame();render()});ro.observe(can);mo=new MutationObserver(()=>{refresh(station.read());render()});mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  const gltf=await new GLTFLoader().loadAsync('/equipment/07-14/tsx60086a-documentary.glb');if(departed||disposed){disposeGroup(gltf.scene);return}
  const nodes=resolveNodes(gltf,'direct'),owners=documentaryOwners(nodes);
  const cv=document.createElement('canvas');cv.width=480;cv.height=320;const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
  const screen=new T.Mesh(new T.PlaneGeometry(.507,.338),new T.MeshBasicMaterial({map:tex,toneMapped:false}));screen.name='Original detached abstract drawing overlay';nodes.get(43).add(screen);
  sources.set('direct',{gltf,nodes,owners,texture:tex});
  sync3D=s=>{if(departed||disposed)return;chart(cv,s);tex.needsUpdate=true;render()};
  $('asset-mode').addEventListener('change',e=>{if(e.isTrusted&&e.target===$('asset-mode'))setAsset(e.target.value)});
  $('views').addEventListener('click',e=>{if(e.isTrusted&&e.target.matches('button[data-view]'))goView(e.target.dataset.view)});$('camera-reset').addEventListener('click',e=>{if(e.isTrusted)goView('whole')});
  $('part').addEventListener('change',e=>{if(e.isTrusted&&e.target===$('part'))selectPart(e.target.value)});
  $('label-toggle').addEventListener('change',e=>{if(e.isTrusted)render()});
  await setAsset('direct');sync3D(station.read());
 }catch(e){if(!departed&&!disposed)status.textContent='3D unavailable. Detached drawing controls remain available.'}
 function finish(e){if(!e.isTrusted||e.target!==window&&e.target!==document||disposed)return;disposed=true;generation++;serial++;clearFrame();gesture?.dispose();ro?.disconnect();mo?.disconnect();try{if(cameraInput)cameraInput.dispose();else controls?.dispose()}finally{removeInputGuard?.()}for(const a of sources.values()){disposeGroup(a.gltf.scene);a.texture?.dispose()}r?.dispose();can.removeEventListener('webglcontextlost',onLost,true);can.removeEventListener('webglcontextrestored',onRestored,true);document.removeEventListener('visibilitychange',onVisibility,true)}
}
setup();

