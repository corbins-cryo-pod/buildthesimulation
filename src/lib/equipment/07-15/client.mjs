import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {initial,act as reduce,outlines} from './solver.mjs';
import {createGesture,pickFrontmost} from './gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
import {directParts,installedParts,viewPlan,resolveNodes,documentaryOwners} from './documentary.mjs';
const $=id=>document.getElementById('rccs-'+id),can=$('model');let sync3D=()=>{},departed=false,state=reduce(initial(),'view'),revision=0;
const sx=x=>88+23*x,sy=y=>203-23*y;
function paint(canvas,s){
 const g=canvas.getContext('2d'),dark=document.documentElement.dataset.theme==='dark',r=s.result,p=outlines[s.outline];
 g.fillStyle=dark?'#302f2d':'#e8dfce';g.fillRect(0,0,432,268);
 g.fillStyle=dark?'#f0e7d5':'#302d28';g.font='bold 22px Twentieth Century, Arial, sans-serif';g.textAlign='center';g.fillText('DETACHED OUTLINE READER',216,30,400);
 if(p){const x=a=>106+a*27,y=a=>219-a*23;g.lineWidth=3;g.strokeStyle=dark?'#e7b878':'#925a25';g.beginPath();for(const [i,v] of p.vertices.entries()){if(i)g.lineTo(x(v[0]),y(v[1]));else g.moveTo(x(v[0]),y(v[1]))}g.closePath();if(r?.area>0){g.fillStyle=dark?'#9c785344':'#a4774844';g.fill()}g.stroke();for(const [a,b] of p.vertices){g.beginPath();g.arc(x(a),y(b),4,0,2*Math.PI);g.fillStyle=dark?'#f0e7d5':'#302d28';g.fill()}}
 if(r){g.fillStyle=dark?'#f0e7d5':'#302d28';g.font='22px Twentieth Century, Arial, sans-serif';g.fillText(r.area===null?'NO ENCLOSED REGION':r.area+' SQUARE DRAWING UNITS',216,251,400)}
}
function refresh(s){
 const r=s.result,d=outlines[s.outline];$('outline').value=s.outline;
 $('status').textContent=s.error||(r?'Fixed drawing '+r.sourceId+' · '+d.label+' · '+r.vertexCount+' stored vertices':'No outline read.');
 $('result').textContent=r?(r.area===null?'No enclosed region. Area is undefined.':r.area+' square drawing units.'):'No area read.';$('json').disabled=!r||departed;
 if(d){$('shape').setAttribute('d','M'+d.vertices.map(([x,y])=>sx(x)+' '+sy(y)).join('L')+'Z');for(let i=0;i<6;i++){const e=$('marker-'+i),v=d.vertices[i];e.setAttribute('visibility',v?'visible':'hidden');if(v){e.setAttribute('cx',sx(v[0]));e.setAttribute('cy',sy(v[1]));}}$('shape').classList.toggle('flat',r?.area===null)}
 sync3D(s)
}
function act(k,v){if(departed)return;revision++;state=k==='reset'?reduce(initial(),'view'):reduce(state,k,v);refresh(state)}
$('reset').addEventListener('click',e=>{if(e.isTrusted)act('reset')});$('outline').addEventListener('change',e=>{if(e.isTrusted&&e.target===$('outline'))act('select',e.target.value)});
$('json').addEventListener('click',e=>{if(!e.isTrusted||departed||!state.result)return;const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(state.result,null,2)+'\n'],{type:'application/json'}));a.href=u;a.download=state.result.sourceId+'-'+state.result.outlineId+'-area.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)});
window.addEventListener('pagehide',e=>{if(e.isTrusted&&(e.target===window||e.target===document)){departed=true;$('json').disabled=true}},true);
refresh(state);document.fonts?.load('22px "Twentieth Century"').then(()=>{if(!departed)refresh(state)}).catch(()=>{});
async function setup(){
 const status=$('asset'),label=$('part-label'),root=$('viewport');
 let r=null,disposed=false,lost=false,generation=0,lastFrame=null,configured=null,framedView=null,asset='direct',view='whole',chosen='0',serial=0,active=null,record=null,gesture=null,ro=null,mo=null,controls=null,historyPromise=null,cameraInput=null,removeInputGuard=null;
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
 function sourceStatus(){return asset==='direct'?'3D asset loaded · Original metric GLB loaded. Closed exterior and detached outline desk.':'Installed Palace geometry loaded in its original metric coordinates. All surfaces passive.'}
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
  if(!ready()){clearFrame();return false;}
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
 function populateParts(){const parts=asset==='direct'?directParts:installedParts;$('part').replaceChildren(...parts.map(p=>{const n=document.createElement('option');n.value=p.id;n.textContent=p.label;return n}));selectPart(parts[0].id,false);$('views').querySelector('[data-view=desk]').disabled=asset==='history'}
 const disposeGroup=g=>g.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of (Array.isArray(o.material)?o.material:[o.material]))m.dispose()}});
 async function loadHistory(){
  if(sources.has('history'))return sources.get('history');
  if(!historyPromise)historyPromise=(async()=>{const response=await fetch('/simulations/crystal-palace/working-models/07-15.glb.gz');if(!response.ok||!response.body||typeof DecompressionStream!=='function')throw Error('Installed archive unavailable');const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();const gltf=await new GLTFLoader().parseAsync(bytes,'');const nodes=resolveNodes(gltf,'history');if(departed||disposed){disposeGroup(gltf.scene);throw Error('Document retired')}const rec={gltf,nodes,owners:new Map()};sources.set('history',rec);return rec})().catch(e=>{historyPromise=null;throw e});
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
  const hit=()=>{if(!ready()||asset!=='direct')return;const a=pickFrontmost(ray.intersectObject(active,true),ownerSet);if(a){const [k,v]=a.split(':');act(k,v)}};
  gesture=createGesture(can,witness,(e,w)=>{const b=w.box;ray.setFromCamera({x:2*(e.clientX-b.x)/b.width-1,y:1-2*(e.clientY-b.y)/b.height},camera);hit()},()=>ready()&&asset==='direct'&&!!currentFrame());cameraInput=bindNativeOrbitPointers(controls,can,gesture.clear,()=>ready()&&!!viewport());gesture.install();
  controls.addEventListener('change',render);ro=new ResizeObserver(()=>{cameraInput?.retire();clearFrame();render()});ro.observe(can);mo=new MutationObserver(()=>{refresh(state);render()});mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  const gltf=await new GLTFLoader().loadAsync('/equipment/07-15/synthecon-rccs4d.glb');if(departed||disposed){disposeGroup(gltf.scene);return}
  const nodes=resolveNodes(gltf,'direct'),owners=documentaryOwners(nodes);
  const cv=document.createElement('canvas');cv.width=432;cv.height=268;const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
  const screen=new T.Mesh(new T.PlaneGeometry(.320,.197),new T.MeshBasicMaterial({map:tex,toneMapped:false}));screen.name='Original detached abstract outline overlay';screen.position.set(0,.001,0);nodes.get(5).add(screen);owners.set(screen,'view');
  sources.set('direct',{gltf,nodes,owners,texture:tex});
  sync3D=s=>{if(departed||disposed)return;paint(cv,s);tex.needsUpdate=true;render()};
  $('asset-mode').addEventListener('change',e=>{if(e.isTrusted&&e.target===$('asset-mode'))setAsset(e.target.value)});
  $('views').addEventListener('click',e=>{if(e.isTrusted&&e.target.matches('button[data-view]'))goView(({bench:'whole',desk:'chart'})[e.target.dataset.view]??e.target.dataset.view)});$('camera-reset').addEventListener('click',e=>{if(e.isTrusted)goView('whole')});
  $('part').addEventListener('change',e=>{if(e.isTrusted&&e.target===$('part'))selectPart(e.target.value)});
  $('label-toggle').addEventListener('change',e=>{if(e.isTrusted)render()});
  await setAsset('direct');sync3D(state);
 }catch(e){if(!departed&&!disposed)status.textContent='3D unavailable. Detached drawing controls remain available.'}
 function finish(e){if(!e.isTrusted||e.target!==window&&e.target!==document||disposed)return;disposed=true;generation++;serial++;clearFrame();gesture?.dispose();ro?.disconnect();mo?.disconnect();try{if(cameraInput)cameraInput.dispose();else controls?.dispose()}finally{removeInputGuard?.()}for(const a of sources.values()){disposeGroup(a.gltf.scene);a.texture?.dispose()}r?.dispose();can.removeEventListener('webglcontextlost',onLost,true);can.removeEventListener('webglcontextrestored',onRestored,true);document.removeEventListener('visibilitychange',onVisibility,true)}
}
setup();

