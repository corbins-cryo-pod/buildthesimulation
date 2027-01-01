import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {PINS,views,fit,createPhysical,pickVisible,descriptions} from './physical-detail.mjs';
import {createGesture} from './gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
const $=id=>document.getElementById('pvd-doc-'+id),cv=$('canvas'),frame=$('frame'),label=$('label');
let renderer,orbit,gesture,inputs,unGuard,ro,mo,scene,camera,active,model,configured,lastFrame=null,asset='physical',view='overview',pose={door:0,latch:0,stage:0,shutter:0,pressed:null},motion=null,departed=false,lost=false,renderBusy=false,serial=0,generation=0,selected=null,anchor=null;
const roots=new Map(),ray=new T.Raycaster(),titles={physical:'Photo-informed dry reconstruction',direct:'Exact original metric donor',history:'Exact installed historical reference'};
const coarse=['overview','front','side','rear'];
const trusted=e=>e.isTrusted===true&&e.currentTarget?.ownerDocument===document&&e.currentTarget.isConnected&&e.currentTarget.getRootNode()===document&&e.target===e.currentTarget;
async function sha(b){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')}
async function checked(k){const p=PINS[k],r=await fetch(p.url);if(!r.ok)throw Error('Source unavailable');let b=await r.arrayBuffer();if(b.byteLength!==p.bytes||await sha(b)!==p.sha)throw Error('Original byte mismatch');if(k==='history'){b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();if(b.byteLength!==p.rawBytes||await sha(b)!==p.rawSha)throw Error('Historical raw mismatch')}return (await new GLTFLoader().parseAsync(b,'')).scene}
const same=(a,b)=>!!a&&!!b&&Object.keys(a).every(k=>a[k]===b[k]);
function viewport(){
 if(departed||lost||!renderer||renderer.domElement!==cv||renderer.getContext().isContextLost()||!active||document.hidden||!cv.isConnected||cv.ownerDocument!==document||cv.getRootNode()!==document)return null;
 const b=cv.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,1.7),v={x:b.x,y:b.y,width:b.width,height:b.height,ratio,w:Math.floor(b.width*ratio),h:Math.floor(b.height*ratio)};return Object.values(v).every(Number.isFinite)&&v.width>0&&v.height>0&&ratio>0&&v.w>0&&v.h>0?v:null;
}
function hide(){label.hidden=true;delete label.dataset.owner;delete label.dataset.anchorX;delete label.dataset.anchorY}
function clear(){lastFrame=null;gesture?.clear();hide()}
function status(){return titles[asset]+' · '+(asset==='physical'?'Dry chamber '+(pose.door===1?'open':pose.door===0?'closed':'partially open')+'; no deposition or machine operation.':'Source geometry shown unchanged.')}
function controls(ok){const dry=ok&&asset==='physical'&&!motion&&pose.pressed===null;$('asset').disabled=!ok||!!motion;$('latch').disabled=!dry||pose.door!==0;$('door').disabled=!dry||pose.latch!==1;$('stage').disabled=!dry||pose.door!==1;$('shutter').disabled=!dry||pose.door!==1;
 $('latch').textContent=pose.latch===1?'Return dry handle':'Release dry handle';$('door').textContent=pose.door===1?'Close dry chamber':'Open dry chamber';$('shutter').textContent=pose.shutter===1?'Return dry flap':'Inspect dry flap';
 document.querySelectorAll('#pvd-doc-views button').forEach(b=>{b.disabled=!ok||!!motion||asset!=='physical'&&!coarse.includes(b.dataset.view);b.setAttribute('aria-pressed',String(view===b.dataset.view))});}
function invalidate(message){clear();controls(false);$('status').textContent=message}
function show(v){hide();if(!selected||!anchor||!$('labels').checked||motion||!same(lastFrame,v))return;
 const point=anchor.o.localToWorld(anchor.local.clone());camera.updateMatrixWorld(true);const p=point.clone().project(camera);if(![p.x,p.y,p.z].every(Number.isFinite)||Math.abs(p.x)>.98||Math.abs(p.y)>.98||Math.abs(p.z)>1)return;
 ray.setFromCamera(new T.Vector2(p.x,p.y),camera);const hit=pickVisible(ray,active);if(!hit||hit.object!==anchor.o)return;
 const x=(p.x+1)*v.width/2,y=(1-p.y)*v.height/2;label.textContent=selected;label.hidden=false;label.style.left='0px';label.style.top='0px';const b=label.getBoundingClientRect();if(!same(viewport(),v)||b.width>v.width||b.height>v.height){hide();return}
 label.style.left=Math.max(2,Math.min(v.width-b.width-2,x-b.width/2))+'px';label.style.top=Math.max(2,Math.min(v.height-b.height-2,y-b.height-8))+'px';label.dataset.owner=anchor.o.name;label.dataset.anchorX=String(x);label.dataset.anchorY=String(y)
}
function fitProjection(v){const q=views[view],h=q.span*Math.max(1,1/(v.width/v.height)),w=h*v.width/v.height;camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix()}
function draw(){if(renderBusy)return false;renderBusy=true;try{
 const v=viewport();if(!v){invalidate('Verified current model unavailable.');return false}
 const dims=!configured||configured.width!==v.width||configured.height!==v.height||configured.ratio!==v.ratio||cv.width!==v.w||cv.height!==v.h;
 if(dims){clear();inputs?.retire();renderer.setPixelRatio(v.ratio);renderer.setSize(v.width,v.height,false);configured=v;fitProjection(v)}
 if(!same(v,viewport())||cv.width!==v.w||cv.height!==v.h){invalidate('Viewport changed; waiting for verified frame.');return false}
 scene.background=new T.Color(getComputedStyle(frame).getPropertyValue('--pvd-matte').trim()||'#e8dfce');renderer.render(scene,camera);
 if(!same(v,viewport())){invalidate('Viewport changed; no current frame.');return false}
 lastFrame=v;controls(true);$('status').textContent=status();show(v);return true;
 }catch(e){invalidate('Rendering unavailable: '+e.message);return false}finally{renderBusy=false}}
function currentFrame(){const v=viewport();if(!v||!lastFrame||motion||cv.width!==v.w||cv.height!==v.h)return null;if(same(lastFrame,v))return v;if(!['width','height','ratio','w','h'].every(k=>lastFrame[k]===v[k])||!draw())return null;const q=viewport();return q&&same(lastFrame,q)&&cv.width===q.w&&cv.height===q.h?q:null}
function witness(){const v=currentFrame();if(!v)return null;camera.updateMatrixWorld(true);return {box:{x:v.x,y:v.y,width:v.width,height:v.height},asset,view,serial,camera:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),source:active.uuid}}
function go(v){const q=viewport();if(!q||motion||!Object.hasOwn(views,v)||asset!=='physical'&&!coarse.includes(v))return;serial++;clear();inputs?.retire();view=v;camera.zoom=1;fit(camera,v,q.width/q.height);orbit.target.fromArray(views[v].t);orbit.update();draw()}
function use(a){if(!roots.has(a)||!viewport()||motion)return;inputs?.retire();clear();serial++;for(const [k,o]of roots)o.visible=k===a;asset=a;active=roots.get(a);selected=anchor=null;$('part').textContent='Select a visible component.';$('asset').value=a;go('overview')}
function cancel(){if(motion){motion=null;model.apply(pose)}}
function command(action){
 if(!witness()||asset!=='physical'||pose.pressed!==null)return;const old={...pose},next={...pose};
 if(action==='latch'&&pose.door===0)next.latch=pose.latch===1?0:1;
 else if(action==='door'&&pose.latch===1)next.door=pose.door===1?0:1;
 else if(action==='stage'&&pose.door===1){if(pose.stage>=Math.PI*2-1e-9)old.stage=0;next.stage=old.stage+Math.PI/6;}
 else if(action==='shutter'&&pose.door===1)next.shutter=pose.shutter===1?0:1;
 else if(action==='stop'||model.parts.some(o=>o.userData.action===action&&action.startsWith('key-')))next.pressed=action;
 else return;
 serial++;clear();inputs?.retire();
 if(next.pressed!==null){pose=next;model.apply(pose);draw();setTimeout(()=>{if(!departed&&pose.pressed===action){pose={...pose,pressed:null};model.apply(pose);draw()}},180);return}
 motion={old,next,start:performance.now(),generation};controls(true);requestAnimationFrame(tick)
}
function tick(now){if(!motion||departed)return;const p=motion;if(!viewport()||p.generation!==generation){cancel();invalidate('Documentary motion held.');return}const t=Math.max(0,Math.min(1,(now-p.start)/560)),k=t*t*(3-2*t),q={...p.old};for(const key of ['door','latch','stage','shutter'])q[key]=p.old[key]+(p.next[key]-p.old[key])*k;model.apply(q);if(t===1){pose={...p.next};motion=null}if(!draw()){cancel();return}if(motion)requestAnimationFrame(tick)}
function hit(e,w){if(!witness())return;const b=w.box;ray.setFromCamera(new T.Vector2((e.clientX-b.x)/b.width*2-1,1-(e.clientY-b.y)/b.height*2),camera);const h=pickVisible(ray,active);if(!h){selected=anchor=null;$('part').textContent='Select a visible component.';draw();return}
 const part=asset==='physical'?model.owners.get(h.object):null;selected=h.object.name||'Original unnamed mesh';anchor={o:h.object,local:h.object.worldToLocal(h.point.clone())};$('part').textContent=selected+' · '+(descriptions[part]||'Immutable reference mesh, not a manufacturer measurement.');draw();
 if(asset==='physical'){const act=h.object.userData.action||(part==='door'?'door':part==='stage'?'stage':null);if(act)command(act)}
}
function reject(e){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}
cv.addEventListener('webglcontextlost',e=>{if(!e.isTrusted||e.target!==cv||e.currentTarget!==cv||!renderer||!renderer.getContext().isContextLost()||departed){reject(e);return}e.preventDefault();lost=true;generation++;inputs?.retire();cancel();invalidate('Native graphics lost. Dry pose restored.')},true);
cv.addEventListener('webglcontextrestored',e=>{if(!e.isTrusted||e.target!==cv||e.currentTarget!==cv||!renderer||renderer.getContext().isContextLost()||!lost||departed){reject(e);return}const g=++generation;setTimeout(()=>{if(departed||g!==generation||renderer.getContext().isContextLost())return;lost=false;configured=null;draw()},0)},true);
document.addEventListener('visibilitychange',e=>{if(!e.isTrusted||e.target!==document||departed)return;if(document.hidden){inputs?.retire();cancel();invalidate('Document hidden. Dry pose restored.')}else draw()},true);
window.addEventListener('pagehide',e=>{if(!e.isTrusted||e.currentTarget!==window||![window,document].includes(e.target))return;departed=true;generation++;cancel();gesture?.dispose();inputs?.dispose();unGuard?.();ro?.disconnect();mo?.disconnect();invalidate('Document retired; reload to inspect.')},true);
window.addEventListener('pageshow',e=>{if(e.isTrusted&&e.currentTarget===window&&e.persisted)location.reload()});
$('asset').addEventListener('change',e=>{if(trusted(e))use(e.currentTarget.value)});
for(const k of ['latch','door','stage','shutter'])$(k).addEventListener('click',e=>{if(trusted(e))command(k)});
$('labels').addEventListener('change',e=>{if(trusted(e))draw()});
document.querySelectorAll('#pvd-doc-views button').forEach(b=>b.addEventListener('click',e=>{if(trusted(e))go(b.dataset.view)}));
async function start(){try{
 const [direct,history]=await Promise.all([checked('direct'),checked('history')]);if(departed)return;
 const wafer=direct.getObjectByName('sample_wafer');if(!wafer?.isMesh)throw Error('Exact source sample absent');
 model=createPhysical(wafer);const faces=await document.fonts.load('700 20px "Twentieth Century"','PVD 75');await document.fonts.ready;if(departed)return;if(!faces.some(f=>f.family.replace(/["']/g,'')==='Twentieth Century'&&f.status==='loaded'&&f.style==='normal'&&String(f.weight)==='700'))throw Error('Pinned physical legend face not loaded');model.paint();
 roots.set('physical',model.root);roots.set('direct',direct);roots.set('history',history);
 scene=new T.Scene();for(const [k,o]of roots){scene.add(o);o.visible=k==='physical'}active=model.root;
 camera=new T.OrthographicCamera(-1,1,1,-1,.01,30);renderer=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:false});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 unGuard=guardCanvasPointers(cv);gesture=createGesture(cv,witness,hit,()=>!!witness());gesture.install();
 orbit=new OrbitControls(camera,cv);orbit.enableDamping=false;orbit.minZoom=.65;orbit.maxZoom=6;inputs=bindNativeOrbitPointers(orbit,cv,gesture.clear,()=>!!viewport()&&!motion);orbit.addEventListener('change',draw);
 scene.add(new T.HemisphereLight(0xfff2dc,0x5d6061,2.2));for(const [col,i,pos]of [[0xfff5e4,3.1,[3,5,4]],[0xc7d7ed,2.0,[-3,4,-3]],[0xffe5c3,1,[1,2,-4]]]){const l=new T.DirectionalLight(col,i);l.position.set(...pos);scene.add(l)}
 ro=new ResizeObserver(draw);ro.observe(cv);mo=new MutationObserver(draw);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});matchMedia('(prefers-color-scheme: dark)').addEventListener('change',draw);
 go(view);draw()
 }catch(e){invalidate('Verified original or documentary source unavailable: '+e.message)}}
start();
