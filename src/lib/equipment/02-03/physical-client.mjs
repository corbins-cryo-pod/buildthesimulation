import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {PINS,METRIC,DEFAULT,views,fit,createPhysical,pickVisible,descriptions} from './physical-detail.mjs';
import {createGesture} from './gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
const $=id=>document.getElementById('mla-doc-'+id),cv=$('canvas'),frame=$('frame'),label=$('label');
let renderer,orbit,gesture,inputs,unguard,ro,mo,media,scene,camera,active,model,configured,lastFrame=null,asset='physical',view='overview',pose={...DEFAULT},departed=false,lost=false,renderBusy=false,serial=0,generation=0,chosen=null,anchor=null;
const roots=new Map(),ray=new T.Raycaster(),titles={physical:'NIST photo-informed autoloader installation',direct:'Exact original manual-load metric reference',history:'Exact original historical reference'};
const coarse=new Set(['overview','front','left','right','rear']);
const commands=['cut','x-minus','x-plus','z-minus','z-plus','park'];
const trusted=e=>e.isTrusted===true&&e.currentTarget?.ownerDocument===document&&e.currentTarget.isConnected&&e.currentTarget.getRootNode()===document&&e.target===e.currentTarget;
async function sha(b){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')}
async function checked(kind){
 const p=PINS[kind],r=await fetch(p.url);if(!r.ok)throw Error('Source unavailable');let b=await r.arrayBuffer();if(b.byteLength!==p.bytes||await sha(b)!==p.sha)throw Error('Original byte mismatch');
 if(kind==='history'){b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();if(b.byteLength!==p.rawBytes||await sha(b)!==p.rawSha)throw Error('Historical raw byte mismatch')}
 return (await new GLTFLoader().parseAsync(b,'')).scene
}
const same=(a,b)=>!!a&&!!b&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>a[k]===b[k]);
function viewport(){
 if(departed||lost||!renderer||renderer.domElement!==cv||renderer.getContext().isContextLost()||!active||document.hidden||!cv.isConnected||cv.ownerDocument!==document||cv.getRootNode()!==document)return null;
 const b=cv.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,1.7),v={x:b.x,y:b.y,width:b.width,height:b.height,ratio,w:Math.floor(b.width*ratio),h:Math.floor(b.height*ratio)};return Object.values(v).every(Number.isFinite)&&v.width>0&&v.height>0&&ratio>0&&v.w>0&&v.h>0?v:null
}
function hide(){label.hidden=true;delete label.dataset.owner;delete label.dataset.anchorX;delete label.dataset.anchorY;delete label.dataset.sourceAsset;delete label.dataset.shifted}
function clear(){lastFrame=null;gesture?.clear();hide()}
function status(){return titles[asset]+' · '+(asset==='physical'?(pose.cut?'Illustrative inspection mask; not an open machine.':'Exterior view; closed documentary skin.')+' Dry stage position '+pose.x+', '+pose.z+' (unitless illustrative indices).':asset==='history'?'Source meshes unchanged; rigid +1.15 m Z placement for metric comparison.':'Source meshes unchanged. Original numerical simulator is separate.')}
function controls(ok){
 const dry=ok&&asset==='physical',$cut=$('cut');$('asset').disabled=!ok;$cut.disabled=!dry;$cut.textContent=pose.cut?'Restore exterior skin':'Inspect internal structure';$cut.setAttribute('aria-pressed',String(pose.cut));
 for(const [k,coord,sign] of [['x-minus','x',-1],['x-plus','x',1],['z-minus','z',-1],['z-plus','z',1]])$(k).disabled=!dry||!pose.cut||Math.abs(pose[coord]+sign)>1;
 $('park').disabled=!dry||!pose.cut||(pose.x===0&&pose.z===0);
 $('pose').textContent=asset==='physical'?'Dry stage X '+pose.x+' · Z '+pose.z:'Original reference · dry controls disabled';
 document.querySelectorAll('#mla-doc-views button').forEach(b=>{b.disabled=!ok||asset!=='physical'&&!coarse.has(b.dataset.view);b.setAttribute('aria-pressed',String(view===b.dataset.view))})
}
function invalidate(message){clear();controls(false);$('status').textContent=message}
function show(v){
 hide();if(!chosen||!anchor||!$('labels').checked||!same(lastFrame,v))return;
 const point=anchor.o.localToWorld(anchor.local.clone());camera.updateMatrixWorld(true);const p=point.clone().project(camera);if(![p.x,p.y,p.z].every(Number.isFinite)||Math.abs(p.x)>.98||Math.abs(p.y)>.98||Math.abs(p.z)>1)return;
 ray.setFromCamera(new T.Vector2(p.x,p.y),camera);const hit=pickVisible(ray,active);if(!hit||hit.object!==anchor.o)return;
 const x=(p.x+1)*v.width/2,y=(1-p.y)*v.height/2;label.textContent=chosen;label.hidden=false;label.style.left='0px';label.style.top='0px';
 const b=label.getBoundingClientRect();if(!same(viewport(),v)||b.width>v.width-4||b.height>v.height-4||label.scrollWidth>label.clientWidth||label.scrollHeight>label.clientHeight){hide();return}
 const wantX=x-b.width/2,wantY=y-b.height-8,left=Math.max(2,Math.min(v.width-b.width-2,wantX)),top=Math.max(2,Math.min(v.height-b.height-2,wantY));label.style.left=left+'px';label.style.top=top+'px';
 label.dataset.owner=anchor.o.name;label.dataset.anchorX=String(x);label.dataset.anchorY=String(y);label.dataset.sourceAsset=asset;label.dataset.shifted=String(left!==wantX||top!==wantY)
}
function fitProjection(v){const q=views[view],h=q.span*Math.max(1,1/(v.width/v.height)),w=h*v.width/v.height;camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix()}
function draw(){
 if(renderBusy)return false;renderBusy=true;try{
  const v=viewport();if(!v){invalidate('Verified current model unavailable.');return false}
  const dims=!configured||configured.width!==v.width||configured.height!==v.height||configured.ratio!==v.ratio||cv.width!==v.w||cv.height!==v.h;
  if(dims){clear();inputs?.retire();renderer.setPixelRatio(v.ratio);renderer.setSize(v.width,v.height,false);configured=v;fitProjection(v)}
  if(!same(v,viewport())||cv.width!==v.w||cv.height!==v.h){invalidate('Viewport changed; waiting for verified frame.');return false}
  scene.background=new T.Color(getComputedStyle(frame).getPropertyValue('--mla-matte').trim()||'#e8dfce');renderer.render(scene,camera);
  if(!same(v,viewport())||cv.width!==v.w||cv.height!==v.h){invalidate('Viewport changed; no current frame.');return false}
  lastFrame=v;controls(true);$('status').textContent=status();show(v);return true
 }catch(e){invalidate('Rendering unavailable: '+e.message);return false}finally{renderBusy=false}
}
function currentFrame(){const v=viewport();if(!v){invalidate('Verified current model unavailable.');return null}if(!lastFrame||cv.width!==v.w||cv.height!==v.h){invalidate('Waiting for a current verified frame.');return null}if(same(lastFrame,v))return v;if(!['width','height','ratio','w','h'].every(k=>lastFrame[k]===v[k])){invalidate('Viewport changed; waiting for verified frame.');return null}if(!draw())return null;const q=viewport();return q&&same(lastFrame,q)&&cv.width===q.w&&cv.height===q.h?q:null}
function witness(){const v=currentFrame();if(!v)return null;camera.updateMatrixWorld(true);return {box:{x:v.x,y:v.y,width:v.width,height:v.height},asset,view,serial,pose:{...pose},camera:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),source:active.uuid}}
function go(v){
 const q=viewport();if(!q){invalidate('Verified current model unavailable.');return}if(!Object.hasOwn(views,v)||asset!=='physical'&&!coarse.has(v))return;
 serial++;clear();inputs?.retire();view=v;
 if(asset==='physical'){pose={...pose,cut:views[v].cut===true};model.apply(pose)}
 camera.zoom=1;fit(camera,v,q.width/q.height);orbit.target.fromArray(views[v].t);orbit.update();draw()
}
function use(a){
 if(!roots.has(a)||!currentFrame()){$('asset').value=asset;return}
 inputs?.retire();clear();serial++;for(const [k,o]of roots)o.visible=k===a;asset=a;active=roots.get(a);chosen=anchor=null;$('part').textContent='Select a visible component.';$('asset').value=a;go('overview')
}
function command(action){
 if(!witness()||asset!=='physical')return;
 const next={...pose};if(action==='cut')next.cut=!pose.cut;
 else if(!pose.cut)return;
 else if(action==='park'){next.x=next.z=0}
 else if(action==='x-minus')next.x--;else if(action==='x-plus')next.x++;else if(action==='z-minus')next.z--;else if(action==='z-plus')next.z++;else return;
 if(Math.abs(next.x)>1||Math.abs(next.z)>1||same(next,pose))return;
 const old=pose;serial++;clear();inputs?.retire();pose=next;model.apply(pose);
 if(!draw()){pose=old;model.apply(pose);invalidate('Verified dry frame unavailable; previous preview retained.')}
}
function hit(e,w){
 if(!witness())return;const b=w.box;ray.setFromCamera(new T.Vector2((e.clientX-b.x)/b.width*2-1,1-(e.clientY-b.y)/b.height*2),camera);const h=pickVisible(ray,active);
 if(!h){chosen=anchor=null;$('part').textContent='Select a visible component.';draw();return}
 const owner=asset==='physical'?model.owners.get(h.object):null;chosen=h.object.name||'Original unnamed mesh';anchor={o:h.object,local:h.object.worldToLocal(h.point.clone())};$('part').textContent=chosen+' · '+(descriptions[owner]||'Immutable original reference mesh; not a measured manufacturer component.');draw()
}
function reject(e){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}
cv.addEventListener('webglcontextlost',e=>{if(!e.isTrusted||e.target!==cv||e.currentTarget!==cv||!renderer||!renderer.getContext().isContextLost()||departed){reject(e);return}e.preventDefault();lost=true;generation++;inputs?.retire();invalidate('Native graphics lost. Dry pose retained.')},true);
cv.addEventListener('webglcontextrestored',e=>{if(!e.isTrusted||e.target!==cv||e.currentTarget!==cv||!renderer||renderer.getContext().isContextLost()||!lost||departed){reject(e);return}const g=++generation;setTimeout(()=>{if(departed||g!==generation||renderer.getContext().isContextLost())return;lost=false;configured=null;draw()},0)},true);
const visibility=e=>{if(!e.isTrusted||e.target!==document||departed)return;if(document.hidden){inputs?.retire();invalidate('Document hidden. Dry pose retained.')}else draw()};
document.addEventListener('visibilitychange',visibility,true);
function releaseObjects(objects){const geometries=new Set(),mats=new Set(),textures=new Set();for(const o of objects)o.traverse(n=>{if(!n.isMesh)return;geometries.add(n.geometry);for(const m of (Array.isArray(n.material)?n.material:[n.material])){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v)}});for(const x of textures)x.dispose();for(const x of mats)x.dispose();for(const x of geometries)x.dispose()}
window.addEventListener('pagehide',e=>{
 if(!e.isTrusted||e.currentTarget!==window||![window,document].includes(e.target)||departed)return;departed=true;generation++;
 gesture?.dispose();inputs?.dispose();unguard?.();ro?.disconnect();mo?.disconnect();media?.removeEventListener('change',draw);document.removeEventListener('visibilitychange',visibility,true);invalidate('Document retired; reload to inspect.');releaseObjects(roots.values());renderer?.dispose()
},true);
window.addEventListener('pageshow',e=>{if(e.isTrusted&&e.currentTarget===window&&e.persisted)location.reload()});
$('asset').addEventListener('change',e=>{if(trusted(e))use(e.currentTarget.value)});
for(const k of commands)$(k).addEventListener('click',e=>{if(trusted(e))command(k)});
$('labels').addEventListener('change',e=>{if(trusted(e))draw()});
document.querySelectorAll('#mla-doc-views button').forEach(b=>b.addEventListener('click',e=>{if(trusted(e))go(b.dataset.view)}));
async function start(){try{
 const [direct,history]=await Promise.all([checked('direct'),checked('history')]);if(departed){releaseObjects([direct,history]);return}
 const historicView=new T.Group();historicView.name='Exact historical rigid placement wrapper';historicView.position.z=METRIC.historyOffsetZ;historicView.add(history);
 model=createPhysical();roots.set('physical',model.root);roots.set('direct',direct);roots.set('history',historicView);
 scene=new T.Scene();for(const [k,o]of roots){scene.add(o);o.visible=k==='physical'}active=model.root;
 camera=new T.OrthographicCamera(-1,1,1,-1,.01,30);renderer=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:false});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 unguard=guardCanvasPointers(cv);gesture=createGesture(cv,witness,hit,()=>!!witness());gesture.install();
 orbit=new OrbitControls(camera,cv);orbit.enableDamping=false;orbit.minZoom=.65;orbit.maxZoom=6;inputs=bindNativeOrbitPointers(orbit,cv,gesture.clear,()=>!!currentFrame());orbit.addEventListener('change',draw);
 scene.add(new T.HemisphereLight(0xffffff,0x62676c,1.7));for(const [col,i,pos]of [[0xfff8eb,2.3,[3,5,4]],[0xc7d7ed,1.55,[-3,4,-3]],[0xffeed6,.7,[1,2,-4]]]){const l=new T.DirectionalLight(col,i);l.position.set(...pos);scene.add(l)}
 ro=new ResizeObserver(()=>{inputs?.retire();clear();draw()});ro.observe(cv);mo=new MutationObserver(draw);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});media=matchMedia('(prefers-color-scheme: dark)');media.addEventListener('change',draw);
 go(view);draw()
 }catch(e){if(!departed)invalidate('Verified original or documentary source unavailable: '+e.message)}}
start();
