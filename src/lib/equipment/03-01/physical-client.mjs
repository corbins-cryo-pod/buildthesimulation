import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {makePhysical,PHYSICAL_VIEWS} from './physical-detail.mjs';
import {createGesture} from './gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
const $=id=>document.getElementById('bjd-'+id),cv=$('canvas'),frame=$('frame');
const pins={
 original:{url:'/equipment/03-01/bjd-1800-witness.glb',length:474016,sha:'a249afcf5cb5c7ad90d58d2efc2847404da54ebce53e496b0765f1e6c329074a'},
 installed:{url:'/simulations/crystal-palace/working-models/03-01.glb.gz',length:121128,sha:'24620179c794fac6f86a7dd28abc392600f6ab70ef908f83328c315a179bcd55',rawLength:596040,raw:'e4b043e9e0d310fad0efc003ec83bbc0284ca17e6e89c0024462e56be46b42c1'}
};
async function sha(b){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(n=>n.toString(16).padStart(2,'0')).join('')}
async function checked(name){const q=pins[name],r=await fetch(q.url);if(!r.ok)throw Error('Original asset unavailable');let b=await r.arrayBuffer();if(b.byteLength!==q.length||await sha(b)!==q.sha)throw Error('Original asset integrity mismatch');
 if(q.raw){const d=new DecompressionStream('gzip');b=await new Response(new Blob([b]).stream().pipeThrough(d)).arrayBuffer();if(b.byteLength!==q.rawLength||await sha(b)!==q.raw)throw Error('Archived model integrity mismatch')}
 return (await new GLTFLoader().parseAsync(b,'')).scene;
}
let renderer,orbit,inputs,gesture,removeGuard,ro,mo,physical,scene,camera,active,asset='physical',view='physical-overview',opened=false,selected=null,lost=false,departed=false,generation=0,serial=0,pose=null,lastFrame=null,configured=null,renderBusy=false;
const roots=new Map(),ray=new T.Raycaster();
const title={physical:'Photo-informed documentary model',original:'Exact original metric donor',installed:'Exact installed historical geometry'};
const coarse=['physical-overview','physical-front','physical-side','physical-rear'];
const trusted=e=>e.isTrusted===true&&e.currentTarget?.ownerDocument===document&&e.currentTarget.isConnected&&e.currentTarget.getRootNode()===document&&e.target===e.currentTarget;
function viewport(){
 if(departed||lost||!renderer||renderer.domElement!==cv||renderer.getContext().isContextLost()||document.hidden||!active||!cv.isConnected||cv.ownerDocument!==document||cv.getRootNode()!==document)return null;
 const b=cv.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,1.7),v={x:b.x,y:b.y,width:b.width,height:b.height,ratio,w:Math.floor(b.width*ratio),h:Math.floor(b.height*ratio)};
 return Object.values(v).every(Number.isFinite)&&v.width>0&&v.height>0&&ratio>0&&v.w>0&&v.h>0?v:null;
}
const same=(a,b)=>!!a&&!!b&&Object.keys(a).every(k=>a[k]===b[k]);
function controls(on){$('asset').disabled=!on;$('hinge').disabled=!on||asset!=='physical'||!!pose;$('hinge').textContent=opened?'Close documentary cover':'Open documentary cover';$('hinge').setAttribute('aria-pressed',String(opened));document.querySelectorAll('#bjd-views button').forEach(b=>{b.disabled=!on||asset!=='physical'&&!coarse.includes(b.dataset.view);b.setAttribute('aria-pressed',String(view===b.dataset.view))})}
function clearFrame(){lastFrame=null;gesture?.clear();$('part').textContent=selected?'Selected: '+selected:'Select a visible part.'}
function invalidate(message){clearFrame();controls(false);$('status').textContent=message}
function sourceStatus(){return title[asset]+' · '+(asset==='physical'?(opened?'Open dry display; inferred hinge and holder layout.':'Closed dry display; no operation available.'):'Original geometry shown without alterations or motion.')}
function fit(v){const old=PHYSICAL_VIEWS[view],h=old.span*Math.max(1,1/(v.width/v.height)),w=h*v.width/v.height;camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix()}
function draw(){
 if(renderBusy)return false;renderBusy=true;try{
  const v=viewport();if(!v){invalidate('Verified current model frame unavailable.');return false}
  const dimsChanged=!configured||configured.width!==v.width||configured.height!==v.height||configured.ratio!==v.ratio||cv.width!==v.w||cv.height!==v.h;
  if(dimsChanged){clearFrame();inputs?.retire();renderer.setPixelRatio(v.ratio);renderer.setSize(v.width,v.height,false);configured=v;fit(v)}
  if(!same(v,viewport())||cv.width!==v.w||cv.height!==v.h){invalidate('Viewport changed; waiting for current frame.');return false}
  scene.background=new T.Color(getComputedStyle(frame).getPropertyValue('--bjd-matte').trim()||'#e8dfce');
  renderer.render(scene,camera);
  if(!same(v,viewport())){invalidate('Viewport changed; no current frame.');return false}
  lastFrame=v;controls(true);$('status').textContent=sourceStatus();return true;
 }catch(e){invalidate('Rendering unavailable: '+e.message);return false}finally{renderBusy=false}
}
// A translated CSS canvas still has the same projection and pixels. Refresh the
// native frame at its new position, never treat a changed backing size as current.
function currentFrame(){const v=viewport();if(!v||!lastFrame||pose||cv.width!==v.w||cv.height!==v.h)return null;
 if(same(lastFrame,v))return v;
 if(!['width','height','ratio','w','h'].every(k=>lastFrame[k]===v[k])||!draw())return null;
 const q=viewport();return q&&same(lastFrame,q)&&cv.width===q.w&&cv.height===q.h?q:null;
}
function witness(){const v=currentFrame();if(!v)return null;camera.updateMatrixWorld(true);return {box:{x:v.x,y:v.y,width:v.width,height:v.height},asset,view,serial,camera:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),source:active.uuid}}
function go(v){if(!viewport()||!Object.hasOwn(PHYSICAL_VIEWS,v)||asset!=='physical'&&!coarse.includes(v))return;
 clearFrame();inputs?.retire();view=v;const q=PHYSICAL_VIEWS[v];camera.position.fromArray(q.p);orbit.target.fromArray(q.t);camera.zoom=1;fit(viewport());camera.lookAt(orbit.target);orbit.update();draw()}
function select(mode){if(!Object.hasOwn(title,mode)||!roots.has(mode)||!viewport())return;
 inputs?.retire();clearFrame();serial++;if(pose){pose=null;physical.setOpen(opened)}
 for(const [k,o] of roots)o.visible=k===mode;asset=mode;active=roots.get(mode);selected=null;$('asset').value=mode;go('physical-overview')}
function toggle(){if(!witness()||asset!=='physical')return;
 inputs?.retire();clearFrame();serial++;const target=!opened;pose={start:performance.now(),from:opened?1:0,to:target?1:0,target};controls(true);requestAnimationFrame(animate)}
function animate(now){if(!pose||departed)return;if(!viewport()){pose=null;physical.setOpen(opened);invalidate('Documentary motion withdrawn; no current frame.');return}
 const p=pose,t=Math.max(0,Math.min(1,(now-p.start)/560)),k=t*t*(3-2*t);physical.setProgress(p.from+(p.to-p.from)*k);if(t===1){opened=p.target;pose=null}draw();if(pose)requestAnimationFrame(animate)}
function pick(e,w){if(!witness())return;const b=w.box;ray.setFromCamera(new T.Vector2((e.clientX-b.x)/b.width*2-1,1-(e.clientY-b.y)/b.height*2),camera);
 const h=ray.intersectObject(active,true).find(k=>{for(let p=k.object;p;p=p.parent){if(!p.visible)return false;if(p===active)return true}return false});
 if(!h){selected=null;clearFrame();draw();return}selected=h.object.name||h.object.parent?.name||'Original anonymous surface';$('part').textContent='Selected: '+selected;
 if(asset==='physical'&&physical.action(h.object)==='documentary-cover')toggle();
}
function stopPose(){if(pose){pose=null;physical?.setOpen(opened)}}
function reject(e){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}
cv.addEventListener('webglcontextlost',e=>{if(!e.isTrusted||e.target!==cv||e.currentTarget!==cv||!renderer||!renderer.getContext().isContextLost()||departed){reject(e);return}e.preventDefault();lost=true;generation++;inputs?.retire();stopPose();invalidate('Native graphics lost. Documentary motion held.')},true);
cv.addEventListener('webglcontextrestored',e=>{if(!e.isTrusted||e.target!==cv||e.currentTarget!==cv||!renderer||renderer.getContext().isContextLost()||!lost||departed){reject(e);return}const g=++generation;setTimeout(()=>{if(departed||g!==generation||renderer.getContext().isContextLost())return;lost=false;configured=null;draw()},0)},true);
document.addEventListener('visibilitychange',e=>{if(!e.isTrusted||e.target!==document||departed)return;if(document.hidden){inputs?.retire();stopPose();invalidate('Document hidden; no current frame.')}else draw()},true);
window.addEventListener('pagehide',e=>{if(!e.isTrusted||e.currentTarget!==window||![window,document].includes(e.target))return;departed=true;generation++;stopPose();gesture?.dispose();inputs?.dispose();removeGuard?.();ro?.disconnect();mo?.disconnect();invalidate('Document retired; reload for inspection.')},true);
window.addEventListener('pageshow',e=>{if(e.isTrusted&&e.currentTarget===window&&e.persisted)location.reload()});
$('asset').addEventListener('change',e=>{if(trusted(e))select(e.currentTarget.value)});
$('hinge').addEventListener('click',e=>{if(trusted(e))toggle()});
document.querySelectorAll('#bjd-views button').forEach(b=>b.addEventListener('click',e=>{if(trusted(e))go(b.dataset.view)}));
async function start(){try{
 const [original,installed]=await Promise.all([checked('original'),checked('installed')]);if(departed)return;
 physical=makePhysical(T);roots.set('physical',physical.root);roots.set('original',original);roots.set('installed',installed);
 scene=new T.Scene();for(const [k,o] of roots){scene.add(o);o.visible=k==='physical'}active=physical.root;
 camera=new T.OrthographicCamera(-1,1,1,-1,.01,20);renderer=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:false});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;
 removeGuard=guardCanvasPointers(cv);gesture=createGesture(cv,witness,pick,()=>!!witness());gesture.install();
 orbit=new OrbitControls(camera,cv);orbit.enableDamping=false;orbit.minZoom=.65;orbit.maxZoom=5;inputs=bindNativeOrbitPointers(orbit,cv,gesture.clear,()=>!!viewport());orbit.addEventListener('change',draw);
 scene.add(new T.HemisphereLight(0xfff2d8,0x66606a,2.35));for(const [color,intensity,pos] of [[0xfff3db,3.5,[2,3,3]],[0xc9dbec,2.2,[-2,3,-2]],[0xffe4ba,1,[1,.7,-1]]]){const l=new T.DirectionalLight(color,intensity);l.position.fromArray(pos);scene.add(l)}
 ro=new ResizeObserver(draw);ro.observe(cv);mo=new MutationObserver(draw);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});matchMedia('(prefers-color-scheme: dark)').addEventListener('change',draw);
 go(view);draw();
 }catch(e){invalidate('Verified original source or documentary inspection unavailable: '+e.message)}}
start();
