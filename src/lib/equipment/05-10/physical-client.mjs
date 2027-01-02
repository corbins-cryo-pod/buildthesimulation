import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {PINS,VIEWS,PARTS,REST,ACTIONS,buildPhysical,transition,pickVisible,viewPlan,availableView,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from './physical-detail.mjs';
import {createGesture} from './gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
const $=id=>document.getElementById('labram-doc-'+id),cv=$('canvas'),frame=$('frame'),label=$('label'),root=$('root'),rootParent=root?.parentElement,section=frame?.parentElement;
const sourceRecords=Object.fromEntries(['asset','labels',...ACTIONS,'views','status','part','reset'].map(k=>[k,$(k)])),sourceViews=Array.from(sourceRecords.views?.children??[]);
const owns=()=>currentPhysicalOwner(document,root,rootParent,section,frame,cv,label)&&currentStationControls(document,root,section,sourceRecords,sourceViews);
let renderer,orbit,gesture,inputs,unGuard,ro,mo,scene,camera,active,model,configured,lastFrame=null,asset='physical',view='overview',pose={...REST},motion=null,departed=false,lost=false,renderBusy=false,serial=0,generation=0,selected=null,anchor=null,labelOn=true;
const roots=new Map(),ray=new T.Raycaster(),titles={physical:'Photo-informed dry LabRAM HR Evolution reconstruction',direct:'Exact original metric LabRAM HR Evolution',history:'Exact historical Crystal Palace reference'};
const trusted=e=>e.isTrusted===true&&!departed&&!document.hidden&&owns()&&currentPhysicalControl(document,root,e.currentTarget)&&e.target===e.currentTarget;
async function sha(b){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')}
async function checked(k){const p=PINS[k],r=await fetch(p.url,{cache:'no-store'});if(!r.ok)throw Error('Original source unavailable');let b=await r.arrayBuffer();if(b.byteLength!==p.bytes||await sha(b)!==p.sha)throw Error('Original source byte mismatch');if(k==='history'){b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();if(b.byteLength!==p.rawBytes||await sha(b)!==p.rawSha)throw Error('Historical raw mismatch')}const scene=(await new GLTFLoader().parseAsync(b,'')).scene;if(departed||!owns())throw Error('Current source document retired');return scene}
function paint(spec){
 const c=document.createElement('canvas');c.width=spec.width;c.height=spec.height;const ctx=c.getContext('2d');if(!ctx)throw Error('Source plaque canvas unavailable');
 ctx.clearRect(0,0,c.width,c.height);
 if(spec.bg){ctx.fillStyle=spec.bg;ctx.fillRect(0,0,c.width,c.height)}
 ctx.fillStyle=spec.ink;ctx.textAlign='center';ctx.textBaseline='middle';
 // Source font is loaded before the actual single shared paint. Fit each
 // complete source line to its physical plaque without nonuniform distortion.
 let size=Math.max(8,Math.floor(c.height/(spec.lines.length*1.30)));
 for(;size>8;size--){ctx.font='700 '+size+'px "Twentieth Century"';if(spec.lines.every(line=>ctx.measureText(line).width<=c.width*.92))break}
 ctx.font='700 '+size+'px "Twentieth Century"';
 spec.lines.forEach((line,i)=>ctx.fillText(line,c.width/2,c.height*(i+1)/(spec.lines.length+1)));
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
}
const same=(a,b)=>!!a&&!!b&&Object.keys(a).every(k=>a[k]===b[k]);
function viewport(){
 if(departed||lost||!owns()||!renderer||renderer.domElement!==cv||renderer.getContext().isContextLost()||!active||document.hidden||!cv.isConnected||cv.ownerDocument!==document||cv.getRootNode()!==document)return null;
 const b=cv.getBoundingClientRect(),ratio=1,v={x:b.x,y:b.y,width:b.width,height:b.height,ratio,w:Math.floor(b.width*ratio),h:Math.floor(b.height*ratio)};return Object.values(v).every(Number.isFinite)&&v.width>0&&v.height>0&&v.w>0&&v.h>0?v:null;
}
function hide(){if(!owns())return;label.hidden=true;delete label.dataset.owner;delete label.dataset.anchorX;delete label.dataset.anchorY}
function clear(){lastFrame=null;gesture?.clear();hide()}
function status(){return titles[asset]+' · '+(asset==='physical'?'Visor '+(pose.shield===0?'closed dry':'raised dry')+' · nosepiece '+(pose.turret===0?'reference position':'illustrative alternate')+' · stage '+(pose.focus===0?'nominal dry plane':'4 mm lowered display')+' · dry X '+(pose.x===0?'center':pose.x>0?'right':'left')+' · dry longitudinal '+(pose.z===0?'center':pose.z>0?'front':'rear')+'. '+(motion?'Virtual documentary movement.':'Unpowered, no illumination, acquisition or calibrated focus.'):'Source geometry shown unchanged and passive.')}
function controls(ok){
 if(!owns())return;const dry=ok&&asset==='physical'&&!motion;$('asset').value=asset;$('asset').disabled=!ok||!!motion;for(const k of ACTIONS)$(k).disabled=!dry||!transition(pose,k);$('reset').disabled=!ok||!!motion;$('labels').checked=labelOn;$('labels').disabled=!ok||!!motion;
 $('shield').textContent=pose.shield===1?'Return dry visor':'Raise dry visor';$('turret').textContent=pose.turret===1?'Return dry nosepiece':'Rotate dry nosepiece';$('focus').textContent=pose.focus===1?'Return dry stage plane':'Lower dry stage 4 mm';
 sourceViews.forEach(b=>{b.disabled=!ok||!!motion||!availableView(b.dataset.view,asset,pose);b.setAttribute('aria-pressed',String(view===b.dataset.view))});
}
function invalidate(message){clear();if(!owns())return;controls(false);$('status').textContent=message}
function show(v){hide();if(!owns()||!selected||!anchor||!labelOn||motion||!same(lastFrame,v))return;
 const point=anchor.o.localToWorld(anchor.local.clone());camera.updateMatrixWorld(true);const p=point.clone().project(camera);if(![p.x,p.y,p.z].every(Number.isFinite)||Math.abs(p.x)>.98||Math.abs(p.y)>.98||Math.abs(p.z)>1)return;
 ray.near=camera.near;ray.far=camera.far;ray.setFromCamera(new T.Vector2(p.x,p.y),camera);const hit=pickVisible(ray,active);if(!hit||hit.object!==anchor.o)return;
 const x=(p.x+1)*v.width/2,y=(1-p.y)*v.height/2;label.textContent=selected;label.hidden=false;label.style.left='0px';label.style.top='0px';const b=label.getBoundingClientRect();if(!same(viewport(),v)||b.width>v.width-4||b.height>v.height-4){hide();return}
 label.style.left=Math.max(2,Math.min(v.width-b.width-2,x-b.width/2))+'px';label.style.top=Math.max(2,Math.min(v.height-b.height-2,y-b.height-8))+'px';const placed=label.getBoundingClientRect();if(!same(viewport(),v)||![placed.x,placed.y,placed.right,placed.bottom].every(Number.isFinite)||placed.x<v.x+2-.015625||placed.y<v.y+2-.015625||placed.right>v.x+v.width-2+.015625||placed.bottom>v.y+v.height-2+.015625){hide();return}label.dataset.owner=anchor.o.name;label.dataset.anchorX=String(x);label.dataset.anchorY=String(y);
}
function fitProjection(v){const q=viewPlan(view,v.width,v.height,asset);camera.left=q.left;camera.right=q.right;camera.top=q.top;camera.bottom=q.bottom;camera.updateProjectionMatrix()}
let batching=false;
function draw(){if(renderBusy||batching)return false;renderBusy=true;try{
 const v=viewport();if(!v){if(motion)cancel();invalidate('Verified current model unavailable.');return false}
 const dims=!configured||configured.width!==v.width||configured.height!==v.height||configured.ratio!==v.ratio||cv.width!==v.w||cv.height!==v.h;
 if(dims){clear();inputs?.retire();renderer.setPixelRatio(v.ratio);renderer.setSize(v.width,v.height,false);configured=v;fitProjection(v)}
 if(!same(v,viewport())||cv.width!==v.w||cv.height!==v.h){invalidate('Viewport changed; waiting for verified frame.');return false}
 scene.background=new T.Color(getComputedStyle(frame).getPropertyValue('--labram-matte').trim()||'#e8dfce');renderer.render(scene,camera);
 if(!same(v,viewport())||cv.width!==v.w||cv.height!==v.h){invalidate('Viewport changed; no current frame.');return false}
 lastFrame=v;controls(true);$('status').textContent=status();show(v);return true;
 }catch(e){invalidate('Rendering unavailable: '+e.message);return false}finally{renderBusy=false}}
function currentFrame(){const v=viewport();if(!v||!lastFrame||motion||cv.width!==v.w||cv.height!==v.h)return null;if(same(lastFrame,v))return v;if(!['width','height','ratio','w','h'].every(k=>lastFrame[k]===v[k])||!draw())return null;const q=viewport();return q&&same(lastFrame,q)&&cv.width===q.w&&cv.height===q.h?q:null}
function witness(){const v=currentFrame();if(!v)return null;camera.updateMatrixWorld(true);return {box:{x:v.x,y:v.y,width:v.width,height:v.height},asset,view,serial,camera:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),source:active.uuid}}
function go(name){const q=viewport();if(!q||motion||!availableView(name,asset,pose))return;serial++;clear();inputs?.retire();view=name;batching=true;try{camera.zoom=1;const p=viewPlan(view,q.width,q.height,asset);camera.position.fromArray(p.eye);orbit.target.fromArray(p.target);fitProjection(q);orbit.update()}finally{batching=false}draw()}
function use(a){if(!roots.has(a)||a===asset||!viewport()||!lastFrame||motion)return;inputs?.retire();clear();serial++;for(const [k,o]of roots)o.visible=k===a;asset=a;active=roots.get(a);selected=anchor=null;$('part').textContent='Select a visible component.';$('asset').value=a;go('overview')}
function cancel(){if(motion){motion=null;model.displayPose(pose)}}
function command(action){
 if(!witness()||asset!=='physical')return;
 const next=transition(pose,action);if(!next)return;
 const old={...pose};serial++;clear();inputs?.retire();motion={old,next,action,start:performance.now(),generation,duration:action==='shield'?1550:action==='turret'?1650:action==='focus'?1250:1050,presented:null,elapsed:0};controls(true);
 const p=motion;requestAnimationFrame(now=>tick(now,p));
}
// Count elapsed time between successfully presented, current source frames.
// A delayed first callback presents the starting pose, not an instant jump.
// Later starvation slows the documentary animation rather than skipping its
// visible middle. The cap is a quarter of the existing nominal duration.
function tick(now,p){
 if(!p||motion!==p||departed)return;
 if(!viewport()||p.generation!==generation||!Number.isFinite(now)||(p.presented!==null&&now<p.presented)){cancel();invalidate('Documentary motion held; prior dry pose retained.');return}
 const elapsed=Math.min(p.duration,p.elapsed+(p.presented===null?0:Math.min(now-p.presented,p.duration/4))),t=elapsed/p.duration,k=t*t*(3-2*t),axis=['shield','turret','focus'].includes(p.action)?p.action:p.action[0],q={...p.old,[axis]:p.old[axis]+(p.next[axis]-p.old[axis])*k};
 model.displayPose(q);
 if(!draw()){cancel();return}
 if(motion!==p)return;
 p.presented=now;p.elapsed=elapsed;
 if(t===1){pose={...p.next};motion=null;draw();return}
 requestAnimationFrame(next=>tick(next,p));
}
function hit(e,w){if(!witness())return;const b=w.box;ray.near=camera.near;ray.far=camera.far;ray.setFromCamera(new T.Vector2((e.clientX-b.x)/b.width*2-1,1-(e.clientY-b.y)/b.height*2),camera);const h=pickVisible(ray,active);if(!h){selected=anchor=null;$('part').textContent='Select a visible component.';draw();return}
 const part=asset==='physical'?h.object.userData.owner:null;selected=h.object.name||'Original unnamed mesh';anchor={o:h.object,local:h.object.worldToLocal(h.point.clone())};$('part').textContent=selected+' · '+(PARTS[part]||'Immutable reference mesh, not a manufacturer measurement.');draw();
 if(asset==='physical'){const act=h.object.userData.action;if(act)command(act)}
}
function reject(e){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}
cv.addEventListener('webglcontextlost',e=>{if(!e.isTrusted||e.target!==cv||e.currentTarget!==cv||!owns()||!renderer||!renderer.getContext().isContextLost()||departed){reject(e);return}e.preventDefault();lost=true;generation++;inputs?.retire();cancel();invalidate('Native graphics lost. Prior dry pose restored.')},true);
cv.addEventListener('webglcontextrestored',e=>{if(!e.isTrusted||e.target!==cv||e.currentTarget!==cv||!owns()||!renderer||renderer.getContext().isContextLost()||!lost||departed){reject(e);return}const g=++generation;setTimeout(()=>{if(departed||g!==generation||!owns()||renderer.getContext().isContextLost())return;lost=false;configured=null;draw()},0)},true);
document.addEventListener('visibilitychange',e=>{if(!e.isTrusted||e.target!==document||departed)return;if(document.hidden){inputs?.retire();cancel();invalidate('Document hidden. Prior dry pose restored.')}else draw()},true);
window.addEventListener('pagehide',e=>{if(!e.isTrusted||e.currentTarget!==window||![window,document].includes(e.target)||departed)return;departed=true;generation++;cancel();gesture?.dispose();inputs?.dispose();unGuard?.();ro?.disconnect();mo?.disconnect();orbit?.dispose();renderer?.dispose();invalidate('Document retired; reload to inspect.')},true);
window.addEventListener('pageshow',e=>{if(e.isTrusted&&e.currentTarget===window&&e.persisted)location.reload()});
sourceRecords.asset.addEventListener('change',e=>{if(e.isTrusted===true&&e.target===e.currentTarget&&owns()&&currentPhysicalControl(document,root,e.currentTarget)){const a=e.currentTarget.value;if(trusted(e)&&currentFrame())use(a);e.currentTarget.value=asset}});
for(const k of ACTIONS)$(k).addEventListener('click',e=>{if(trusted(e))command(k)});
sourceRecords.labels.addEventListener('change',e=>{if(e.isTrusted===true&&e.target===e.currentTarget&&owns()&&currentPhysicalControl(document,root,e.currentTarget)){const q=e.currentTarget.checked;if(trusted(e)&&currentFrame()){labelOn=q;draw()}e.currentTarget.checked=labelOn}});
$('reset').addEventListener('click',e=>{if(trusted(e)&&currentFrame())go('overview')});
sourceViews.forEach(b=>b.addEventListener('click',e=>{if(trusted(e)&&currentFrame())go(b.dataset.view)}));
async function start(){try{
 if(!owns())throw Error('Current documentary owner unavailable');const [direct,history]=await Promise.all([checked('direct'),checked('history')]);if(departed||!owns())return;
 const faces=await document.fonts.load('normal 700 20px "Twentieth Century"','LabRAM HR EVOLUTION RAMAN MICROSCOPE HORIBA DRY VISOR INERT OPTICAL HEAD NO LIGHT SOURCE X− X+ Z− Z+ SEALED • DOCUMENTARY');await document.fonts.ready;if(departed||!owns())return;
 if(!faces.some(f=>f.family.replace(/["']/g,'')==='Twentieth Century'&&f.status==='loaded'&&f.style==='normal'&&String(f.weight)==='700'))throw Error('Pinned physical legend face not loaded');model=buildPhysical(paint);
 roots.set('physical',model.root);roots.set('direct',direct);roots.set('history',history);
 scene=new T.Scene();for(const [k,o]of roots){scene.add(o);o.visible=k==='physical'}active=model.root;
 camera=new T.OrthographicCamera(-1,1,1,-1,.002,12);renderer=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:false});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 unGuard=guardCanvasPointers(cv);gesture=createGesture(cv,witness,hit,()=>!!witness());gesture.install();
 orbit=new OrbitControls(camera,cv);orbit.enableDamping=false;orbit.minZoom=.65;orbit.maxZoom=6;inputs=bindNativeOrbitPointers(orbit,cv,gesture.clear,()=>!!viewport()&&!motion);orbit.addEventListener('change',draw);
 scene.add(new T.HemisphereLight(0xfff2dc,0x5d6061,2.2));for(const [col,i,pos]of [[0xfff5e4,3.1,[3,5,4]],[0xc7d7ed,2.0,[-3,4,-3]],[0xffe5c3,1,[1,2,-4]]]){const l=new T.DirectionalLight(col,i);l.position.set(...pos);scene.add(l)}
 ro=new ResizeObserver(draw);ro.observe(cv);mo=new MutationObserver(draw);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});matchMedia('(prefers-color-scheme: dark)').addEventListener('change',draw);
 go(view);draw();
 }catch(e){invalidate('Verified original or documentary source unavailable: '+e.message)}}
start();
