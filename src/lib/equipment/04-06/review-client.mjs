import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createGesture} from './gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
import {createEnhanced,PARTS,VIEWS,frontmost} from './enhanced-model.mjs';
import {originalPaths,originalRecord,plan,selectedPoint,verifiedOriginal} from './documentary.mjs';
import {initial,reduce,report} from '../../../../public/equipment/04-06/footprint.mjs';
const $=id=>document.getElementById('wbr-'+id),can=$('model');
let departed=false;window.addEventListener('pagehide',e=>{if(e.isTrusted&&(e.target===window||e.target===document))departed=true},true);
const sourceNames={enhanced:'Photo-informed dry enclosure; individual proportions and moving inspection poses inferred.',direct:'Original metric direct model, including detached footprint stand. Geometry unchanged.',history:'Original installed archive model, fixed shell geometry unchanged.'};
const status=$('status'),label=$('part-label'),host=$('viewport');
let r=null,controls=null,gesture=null,cameraInput=null,unguard=null,ro=null,mo=null,disposed=false,lost=false,serial=0,generation=0,revision=0,pending=false,rendering=false,lastFrame=null,configured=null,frameHeld=false,framedView=null,asset='enhanced',view='whole',chosen='100',active=null,record=null;
const pose={shield:false,tray:false,wand:false},scene=new T.Scene(),world=new T.Group(),camera=new T.PerspectiveCamera(38,1,.008,18),ray=new T.Raycaster(),sources=new Map(),loads=new Map();
scene.userData.preserveBackdrop=true;scene.add(world);scene.add(new T.HemisphereLight(0xfff6e4,0x7a8b96,2.25));
for(const [p,color,power]of [[[2,3,3],0xfff7e8,2.8],[[-2,2,-1],0xb8cfe9,1.4],[[0,3,-3],0xfff5e7,.7]]){const l=new T.DirectionalLight(color,power);l.position.set(...p);scene.add(l)}
const nativeLost=()=>!r||r.getContext().isContextLost(),alive=()=>!departed&&!disposed,ready=()=>alive()&&!lost&&!nativeLost()&&!!active;
const matte=()=>document.documentElement.dataset.theme==='dark'?'#302f2d':'#e8dfce';
const trusted=(e,node)=>e.isTrusted===true&&e.currentTarget===node&&node.ownerDocument===document&&node.isConnected&&node.getRootNode()===document;
const equal=(a,b)=>!!a&&!!b&&Object.keys(a).every(k=>a[k]===b[k]);
function clearFrame(){lastFrame=null;gesture?.clear();label.hidden=true}
function hold(reason){clearFrame();if(alive()){frameHeld=true;status.textContent=reason}}
function viewport(){
 if(!ready()){hold('No current documentary graphics frame.');return null}
 if(document.hidden||!can.isConnected||can.ownerDocument!==document||document.defaultView!==window){hold('Document or canvas unavailable; no current documentary frame.');return null}
 const b=can.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,1.6),v={x:b.x,y:b.y,width:b.width,height:b.height,ratio,w:Math.floor(b.width*ratio),h:Math.floor(b.height*ratio)};
 if(!Object.values(v).every(Number.isFinite)||v.width<=0||v.height<=0||v.ratio<=0||v.w<=0||v.h<=0){hold('Viewport unavailable; no current documentary frame.');return null}return v;
}
function fixed(v){return configured?.width===v.width&&configured?.height===v.height&&configured?.ratio===v.ratio&&can.width===v.w&&can.height===v.h&&r.getPixelRatio()===v.ratio&&camera.aspect===v.width/v.height&&framedView===asset+':'+view}
function labelAt(v){
 label.hidden=true;if(!$('labels').checked||pending||!record)return;
 const p=selectedPoint(record,chosen,camera);if(!p)return;const n=p.clone().project(camera);if(Math.abs(n.x)>.94||Math.abs(n.y)>.9||Math.abs(n.z)>1)return;
 const h=host.getBoundingClientRect(),left=v.x-h.x,top=v.y-h.y,ax=left+(n.x+1)*v.width/2,ay=top+(1-n.y)*v.height/2;
 label.style.left=ax+'px';label.style.top=ay+'px';label.hidden=false;const b=label.getBoundingClientRect();
 if(b.width>v.width-8||b.height>v.height-8){label.hidden=true;return}
 label.style.left=Math.max(left+b.width/2+4,Math.min(left+v.width-b.width/2-4,ax))+'px';
 label.style.top=Math.max(top+b.height*1.1+4,Math.min(top+v.height+b.height*.1-4,ay))+'px';
 label.dataset.anchorX=String(ax);label.dataset.anchorY=String(ay);label.dataset.sourcePart=chosen;label.dataset.sourceAsset=asset;
}
function render(){
 if(rendering)return false;rendering=true;
 try{const v=viewport();if(!v)return false;if(!equal(lastFrame,v)||!fixed(v))clearFrame();
 if(r.getPixelRatio()!==v.ratio)r.setPixelRatio(v.ratio);
 if(!configured||configured.width!==v.width||configured.height!==v.height||configured.ratio!==v.ratio||can.width!==v.w||can.height!==v.h){r.setSize(v.width,v.height,false);configured=v}
 if(camera.aspect!==v.width/v.height||framedView!==asset+':'+view){const p=plan(asset,view,v.width/v.height);if(!p){hold('Named source view unavailable.');return false}camera.aspect=v.width/v.height;camera.fov=p.fov;camera.updateProjectionMatrix();framedView=asset+':'+view}
 const still=()=>{const q=viewport();if(!q)return false;if(!equal(v,q)||!fixed(q)){hold('Viewport or projection changed.');return false}return true};
 if(!still())return false;scene.background=new T.Color(matte());r.render(scene,camera);if(!still())return false;lastFrame=v;labelAt(v);
 if(frameHeld&&!pending){status.textContent=sourceNames[asset];frameHeld=false}return true;}finally{rendering=false}
}
function currentFrame(){const v=viewport();if(!v||pending)return null;if(!equal(lastFrame,v)||!fixed(v)){if(!render())return null;const q=viewport();return q&&equal(lastFrame,q)&&fixed(q)?q:null}return v}
function goView(k){
 if(!currentFrame())return false;const v=viewport(),p=plan(asset,k,v.width/v.height);if(!p)return false;
 view=k;revision++;cameraInput?.retire();clearFrame();framedView=null;camera.position.set(...p.position);controls.target.set(...p.target);controls.update();return render();
}
function rejectGraphics(e){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}
function admitted(e,restoring){return alive()&&trusted(e,can)&&e.target===can&&r?.domElement===can&&(!restoring?nativeLost():lost&&!nativeLost())}
function onLost(e){if(!admitted(e,false)){rejectGraphics(e);return}e.preventDefault();generation++;lost=true;cameraInput?.retire();hold('Graphics context held. No dry preview movement while unavailable.')}
function onRestored(e){if(!admitted(e,true)){rejectGraphics(e);return}const token=++generation;setTimeout(()=>{if(token!==generation||!alive()||nativeLost())return;lost=false;configured=null;framedView=null;clearFrame();hold('Graphics restored; waiting for current frame.');render()},0)}
function onVisibility(e){if(!e.isTrusted||e.target!==document||!alive())return;if(document.hidden){cameraInput?.retire();hold('Document hidden; no current documentary frame.')}else render()}
can.addEventListener('webglcontextlost',onLost,true);can.addEventListener('webglcontextrestored',onRestored,true);
document.addEventListener('visibilitychange',onVisibility,true);window.addEventListener('pagehide',finish,true);
function selected(id,move=true){
 const p=record?.parts.find(q=>q.id===id);if(!p||!currentFrame())return false;revision++;clearFrame();chosen=id;$('part').value=id;label.textContent=p.label;$('part-info').textContent=p.label+(p.action==='passive'?' · Documentary inspection only.':' · Inferred dry visual preview; no hardware function.');if(move)goView(p.view);else render();return true
}
function controlsState(){
 for(const k of ['shield','tray','wand']){const b=$(k+'-preview');b.disabled=asset!=='enhanced'||pending;b.setAttribute('aria-pressed',String(pose[k]));b.textContent=({shield:pose.shield?'Return clear shield':'Lift dry inspection shield',tray:pose.tray?'Return empty cover':'Tilt empty dry cover',wand:pose.wand?'Return inert wand':'Swivel inert wand'})[k]}
 for(const b of $('views').querySelectorAll('[data-view]'))b.hidden=b.dataset.view==='puzzle'?asset!=='direct':asset!=='enhanced'&&!['whole','front','side','rear','head','deck','controls','shield'].includes(b.dataset.view)
}
function preview(k){
 if(asset!=='enhanced'||!currentFrame()||!Object.hasOwn(pose,k))return false;
 pose[k]=!pose[k];record.apply(pose);revision++;cameraInput?.retire();clearFrame();controlsState();
 return selected(({shield:'110',tray:'104',wand:'112'})[k],true);
}
function free(g){const G=new Set(),M=new Set(),X=new Set();g.traverse(o=>{if(o.isMesh){G.add(o.geometry);for(const m of(Array.isArray(o.material)?o.material:[o.material])){M.add(m);for(const x of Object.values(m))if(x?.isTexture)X.add(x)}}});for(const x of G)x.dispose();for(const x of M)x.dispose();for(const x of X)x.dispose()}
async function loadOriginal(name){
 if(sources.has(name))return sources.get(name);
 if(!loads.has(name)){const q=(async()=>{
  const response=await fetch(originalPaths[name]);if(!response.ok||!response.body)throw Error('Original archive unavailable');
  const raw=await response.arrayBuffer();if(!alive())throw Error('Document retired');
  const bytes=await verifiedOriginal(name,raw);
  if(!alive())throw Error('Document retired');const gltf=await new GLTFLoader().parseAsync(bytes,'');
  if(!alive()){free(gltf.scene);throw Error('Document retired')}
  try{const a=originalRecord(gltf,name);sources.set(name,a);return a}catch(e){free(gltf.scene);throw e}
 })().catch(e=>{loads.delete(name);throw e});loads.set(name,q)}
 return loads.get(name)
}
async function setAsset(name){
 if(!alive()||!['enhanced','direct','history'].includes(name))return;
 const token=++serial;cameraInput?.retire();clearFrame();pending=true;$('asset-mode').value=asset;$('asset-mode').disabled=true;controlsState();status.textContent='Loading selected documentary source.';
 try{
  const next=name==='enhanced'?sources.get(name):await loadOriginal(name);
  if(token!==serial||!alive()||!next)return;if(active&&(lost||nativeLost()||document.hidden)){pending=false;$('asset-mode').value=asset;$('asset-mode').disabled=false;controlsState();hold('Selected source deferred; previous documentary model retained.');return}if(active){if(asset==='enhanced')record.apply({});world.remove(active)}
  asset=name;record=next;active=next.scene;world.add(active);Object.assign(pose,{shield:false,tray:false,wand:false});if(asset==='enhanced')record.apply(pose);
  revision++;view='whole';framedView=null;pending=false;$('asset-mode').value=asset;$('asset-mode').disabled=false;
  $('part').replaceChildren(...record.parts.map(p=>{const o=document.createElement('option');o.value=p.id;o.textContent=p.label;return o}));chosen=record.parts[0].id;$('part').value=chosen;label.textContent=record.parts[0].label;$('part-info').textContent=record.parts[0].label;
  const b=can.getBoundingClientRect(),p=plan(asset,'whole',b.height>0&&b.width>0?b.width/b.height:1);camera.position.set(...p.position);controls.target.set(...p.target);controls.update();controlsState();if(render())status.textContent=sourceNames[asset];
 }catch(e){if(token===serial&&alive()){pending=false;$('asset-mode').value=asset;$('asset-mode').disabled=false;controlsState();status.textContent='Original source unavailable; prior model retained.';render()}}
}
function finish(e){
 if(!e.isTrusted||(e.target!==window&&e.target!==document)||disposed)return;
 disposed=true;serial++;generation++;clearFrame();gesture?.dispose();ro?.disconnect();mo?.disconnect();
 try{if(cameraInput)cameraInput.dispose();else controls?.dispose()}finally{unguard?.()}
 for(const a of sources.values())free(a.scene);r?.dispose();
 can.removeEventListener('webglcontextlost',onLost,true);can.removeEventListener('webglcontextrestored',onRestored,true);document.removeEventListener('visibilitychange',onVisibility,true);
}
async function setup(){
 try{
  if(!alive())return;r=new T.WebGLRenderer({canvas:can,antialias:true});unguard=guardCanvasPointers(can);
  controls=new OrbitControls(camera,can);controls.minDistance=.15;controls.maxDistance=12;controls.enableDamping=false;
  const witness=()=>{const v=currentFrame();if(!v)return null;camera.updateMatrixWorld(true);return {box:{x:v.x,y:v.y,width:v.width,height:v.height},matrix:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),asset,view,revision,backing:[can.width,can.height]}};
  gesture=createGesture(can,witness,(e,w)=>{if(!currentFrame())return;const b=w.box;ray.setFromCamera({x:2*(e.clientX-b.x)/b.width-1,y:1-2*(e.clientY-b.y)/b.height},camera);const h=frontmost(ray.intersectObject(active,true),record.owners,record.glazing);if(!h)return;if(asset==='enhanced'&&h.hit.object.name==='Shield wide dry inspection grip')preview('shield');else if(asset==='enhanced'&&h.hit.object.name==='Empty lid handle')preview('tray');else selected(h.owner,false)},()=>!!currentFrame());
  cameraInput=bindNativeOrbitPointers(controls,can,gesture.clear,()=>!!currentFrame());gesture.install();controls.addEventListener('change',render);
  ro=new ResizeObserver(()=>{cameraInput?.retire();clearFrame();render()});ro.observe(can);mo=new MutationObserver(render);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  const enhanced=createEnhanced();sources.set('enhanced',enhanced);
  const assetControl=$('asset-mode'),part=$('part'),views=$('views'),reset=$('reset-view'),labels=$('labels');
  assetControl.addEventListener('change',e=>{if(trusted(e,assetControl)&&e.target===assetControl&&!pending){if(currentFrame())setAsset(e.target.value);else assetControl.value=asset}});
  part.addEventListener('change',e=>{if(trusted(e,part)&&e.target===part){if(!selected(e.target.value))part.value=chosen}});
  views.addEventListener('click',e=>{if(trusted(e,views)&&e.target.matches('button[data-view]'))goView(e.target.dataset.view)});
  reset.addEventListener('click',e=>{if(trusted(e,reset)&&e.target===reset)goView('whole')});
  labels.addEventListener('change',e=>{if(trusted(e,labels)&&e.target===labels)render()});
  for(const k of ['shield','tray','wand']){const b=$(k+'-preview');b.addEventListener('click',e=>{if(trusted(e,b)&&e.target===b)preview(k)})}
  await setAsset('enhanced');
 }catch(e){if(alive())status.textContent='3D unavailable; exact original reference and separate footprint remain available.'}
}
setup();
// Original unchanged detached rectangle puzzle. No station geometry or physics input.
let st=initial();const tile=$('tile'),tileRead=$('tile-result');
function reflect(){const q=report(st);tile.style.transform='rotate('+q.orientationDeg+'deg)';tileRead.textContent=q.orientationDeg+'° · '+q.projectedTileMm.join(' × ')+' mm · '+q.totalClearanceMm.map(v=>(v>=0?'+':'')+v).join(' / ')+' mm total · '+(q.fits?'Fits projected outline':'Outside projected outline')}
for(const k of ['turn','reset']){const b=$('tile-'+k);b.addEventListener('click',e=>{if(trusted(e,b)&&e.target===b){st=reduce(st,k);reflect()}})}
const save=$('tile-export');save.addEventListener('click',e=>{if(!trusted(e,save)||e.target!==save)return;const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(report(st),null,2)],{type:'application/json'}));a.href=u;a.download='04-06-offline-footprint.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)});reflect();
