import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {PINS,views,coarse,fit,createPhysical,pickVisible,descriptions,REST,transition,verifyChart,currentPhysicalOwner,currentStationControls,currentPhysicalControl} from './physical-detail.mjs';
import {createGesture} from './gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
const $=id=>document.getElementById('r4-doc-'+id),cv=$('canvas'),frame=$('frame'),label=$('label'),root=$('root'),rootParent=root?.parentElement,section=frame?.parentElement;
const records=Object.fromEntries(['asset','labels','chart','row','reset','views','status','part','result'].map(k=>[k,$(k)])),buttons=Array.from(records.views?.children??[]);
const owns=()=>currentPhysicalOwner(document,root,rootParent,section,frame,cv,label)&&currentStationControls(document,root,section,records,buttons);
let renderer,orbit,gesture,inputs,unGuard,ro,mo,scene,camera,active,model,solver,fixture,configured,lastFrame=null,asset='physical',view='overview',pose={...REST},departed=false,lost=false,renderBusy=false,batching=false,serial=0,generation=0,selected=null,anchor=null,labelOn=true;
const roots=new Map(),ray=new T.Raycaster(),titles={physical:'Photo-informed closed ProtoLaser R4 candidate',direct:'Exact original metric donor',history:'Exact installed historical reference'};
const trusted=e=>e.isTrusted===true&&!departed&&!document.hidden&&owns()&&currentPhysicalControl(document,root,records,buttons,e.currentTarget)&&e.target===e.currentTarget;
async function sha(b){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')}
async function checked(k){const p=PINS[k],r=await fetch(p.url,{cache:'no-store'});if(!r.ok)throw Error('Source unavailable: '+k);let b=await r.arrayBuffer();if(b.byteLength!==p.bytes||await sha(b)!==p.sha)throw Error('Original byte mismatch: '+k);if(k==='history'){b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();if(b.byteLength!==p.rawBytes||await sha(b)!==p.rawSha)throw Error('Historical decoded byte mismatch')}return b}
async function sourceAsset(k){return (await new GLTFLoader().parseAsync(await checked(k),'')).scene}
async function sourceSolver(){const b=await checked('solver');const url=URL.createObjectURL(new Blob([b],{type:'text/javascript'}));try{return await import(/* @vite-ignore */url)}finally{URL.revokeObjectURL(url)}}
const same=(a,b)=>!!a&&!!b&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>a[k]===b[k]);
function viewport(){
 if(departed||lost||!owns()||!renderer||renderer.domElement!==cv||renderer.getContext().isContextLost()||!active||document.hidden||!cv.isConnected||cv.ownerDocument!==document||cv.getRootNode()!==document)return null;
 const b=cv.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,1.7),v={x:b.x,y:b.y,width:b.width,height:b.height,ratio,w:Math.floor(b.width*ratio),h:Math.floor(b.height*ratio)};return Object.values(v).every(Number.isFinite)&&v.width>0&&v.height>0&&ratio>0&&v.w>0&&v.h>0?v:null;
}
function hide(){if(!owns())return;label.hidden=true;delete label.dataset.owner;delete label.dataset.anchorX;delete label.dataset.anchorY}
function clear(){lastFrame=null;gesture?.clear();hide()}
function available(v){return Object.hasOwn(views,v)&&(asset==='physical'||coarse.includes(v))}
function status(){return titles[asset]+' · '+(asset==='physical'?'Cabinet remains sealed and unpowered. Detached chart '+['A','B'][pose.display]+', saved row '+pose.row+'. No equipment or process operation.':'Original source geometry shown unchanged.')}
function result(){const q=solver.inspect(fixture,pose),fmt=v=>v===null?'Blank':v.toFixed(2)+' mm';return 'Synthetic printed row '+q.row+' · A '+fmt(q.measurements[0].widthMm)+' · B '+fmt(q.measurements[1].widthMm)+' · B − A '+fmt(q.differenceBMinusAMm)+'. Not a measurement from the instrument.'}
function controls(ok){if(!owns())return;const dry=ok&&asset==='physical';records.asset.value=asset;records.asset.disabled=!ok;records.labels.checked=labelOn;records.labels.disabled=!ok;records.chart.disabled=!dry;records.chart.textContent='Show detached chart '+['B','A'][pose.display];records.row.disabled=!dry;records.row.value=String(pose.row);records.reset.disabled=!dry;buttons.forEach(b=>{b.disabled=!ok||!available(b.dataset.view);b.setAttribute('aria-pressed',String(view===b.dataset.view))});if(solver&&fixture)records.result.textContent=asset==='physical'?result():'Detached chart readout retained, inactive while inspecting an original asset.'}
function invalidate(m){clear();if(!owns())return;controls(false);records.status.textContent=m}
function show(v){hide();if(!owns()||!selected||!anchor||!labelOn||!same(lastFrame,v))return;const point=anchor.o.localToWorld(anchor.local.clone());camera.updateMatrixWorld(true);const p=point.clone().project(camera);if(![p.x,p.y,p.z].every(Number.isFinite)||Math.abs(p.x)>.98||Math.abs(p.y)>.98||Math.abs(p.z)>1)return;
 ray.setFromCamera(new T.Vector2(p.x,p.y),camera);const hit=pickVisible(ray,active);if(!hit||hit.object!==anchor.o)return;
 const x=(p.x+1)*v.width/2,y=(1-p.y)*v.height/2;label.textContent=selected;label.hidden=false;label.style.left='0px';label.style.top='0px';const b=label.getBoundingClientRect();if(!same(viewport(),v)||!Number.isFinite(b.width)||!Number.isFinite(b.height)||b.width<=0||b.height<=0||b.width>v.width-4||b.height>v.height-4){hide();return}
 label.style.left=Math.max(2,Math.min(v.width-b.width-2,x-b.width/2))+'px';label.style.top=Math.max(2,Math.min(v.height-b.height-2,y-b.height-8))+'px';const placed=label.getBoundingClientRect();if(!same(viewport(),v)||![placed.x,placed.y,placed.right,placed.bottom].every(Number.isFinite)||placed.x<v.x+2-.015625||placed.y<v.y+2-.015625||placed.right>v.x+v.width-2+.015625||placed.bottom>v.y+v.height-2+.015625){hide();return}label.dataset.owner=anchor.o.name;label.dataset.anchorX=String(x);label.dataset.anchorY=String(y)
}
function fitProjection(v){const q=views[view],h=q.span*Math.max(1,1/(v.width/v.height)),w=h*v.width/v.height;camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix()}
function draw(){if(renderBusy||batching)return false;renderBusy=true;try{const v=viewport();if(!v){invalidate('Verified current model unavailable.');return false}
 const dims=!configured||configured.width!==v.width||configured.height!==v.height||configured.ratio!==v.ratio||cv.width!==v.w||cv.height!==v.h;
 if(dims){clear();inputs?.retire();renderer.setPixelRatio(v.ratio);renderer.setSize(v.width,v.height,false);configured=v;fitProjection(v)}
 if(!same(v,viewport())||cv.width!==v.w||cv.height!==v.h){invalidate('Viewport changed; waiting for verified frame.');return false}
 scene.background=new T.Color(getComputedStyle(frame).getPropertyValue('--r4-matte').trim()||'#e8dfce');renderer.render(scene,camera);if(!same(v,viewport())){invalidate('Viewport changed; no current frame.');return false}
 lastFrame=v;controls(true);records.status.textContent=status();show(v);return true
 }catch(e){invalidate('Rendering unavailable: '+e.message);return false}finally{renderBusy=false}}
function currentFrame(){const v=viewport();if(!v||!lastFrame||cv.width!==v.w||cv.height!==v.h)return null;if(same(lastFrame,v))return v;if(!['width','height','ratio','w','h'].every(k=>lastFrame[k]===v[k])||!draw())return null;const q=viewport();return q&&same(lastFrame,q)&&cv.width===q.w&&cv.height===q.h?q:null}
function witness(){const v=currentFrame();if(!v)return null;camera.updateMatrixWorld(true);return {box:{x:v.x,y:v.y,width:v.width,height:v.height},asset,view,serial,camera:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),source:active.uuid}}
function go(v){const q=viewport();if(!q||!available(v))return false;serial++;clear();inputs?.retire();view=v;batching=true;try{camera.zoom=1;fit(camera,v,q.width/q.height);orbit.target.fromArray(views[v].t);orbit.update()}finally{batching=false}return draw()}
function use(a){if(!roots.has(a)||a===asset||!currentFrame())return;const old=asset,oldView=view;inputs?.retire();clear();serial++;for(const [k,o]of roots)o.visible=k===a;asset=a;active=roots.get(a);selected=anchor=null;records.part.textContent='Select a visible component.';if(!go('overview')){for(const [k,o]of roots)o.visible=k===old;asset=old;active=roots.get(old);view=oldView;const v=viewport();if(v){batching=true;try{camera.zoom=1;fit(camera,view,v.width/v.height);orbit.target.fromArray(views[view].t);orbit.update()}finally{batching=false}}invalidate('View held; original source selection retained.')}if(owns())records.asset.value=asset}
function command(action,value){if(!witness()||asset!=='physical')return false;const old={...pose},next=transition(old,action,value),q=solver.act(fixture,old,action,value);if(!next||!q.ok||!same(q.state,next))return false;serial++;clear();inputs?.retire();model.displayPose(next);pose=next;
 if(!draw()){pose=old;model.displayPose(old);invalidate('Detached chart held; last verified chart state retained.');return false}return true
}
function hit(e,w){if(!witness())return;const b=w.box;ray.setFromCamera(new T.Vector2((e.clientX-b.x)/b.width*2-1,1-(e.clientY-b.y)/b.height*2),camera);const h=pickVisible(ray,active);if(!h){selected=anchor=null;records.part.textContent='Select a visible component.';draw();return}
 const part=asset==='physical'?model.owners.get(h.object):null;selected=h.object.name||'Original unnamed mesh';anchor={o:h.object,local:h.object.worldToLocal(h.point.clone())};records.part.textContent=selected+' · '+(descriptions[part]||'Immutable reference mesh, not a manufacturer measurement.');draw();if(asset==='physical'&&h.object.userData.action==='next')command('next')
}
function reject(e){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}
cv?.addEventListener('webglcontextlost',e=>{if(!e.isTrusted||e.target!==cv||e.currentTarget!==cv||!owns()||!renderer||!renderer.getContext().isContextLost()||departed){reject(e);return}e.preventDefault();lost=true;generation++;inputs?.retire();invalidate('Native graphics lost; detached chart state retained.')},true);
cv?.addEventListener('webglcontextrestored',e=>{if(!e.isTrusted||e.target!==cv||e.currentTarget!==cv||!owns()||!renderer||renderer.getContext().isContextLost()||!lost||departed){reject(e);return}const g=++generation;setTimeout(()=>{if(departed||g!==generation||!owns()||renderer.getContext().isContextLost())return;lost=false;configured=null;draw()},0)},true);
document.addEventListener('visibilitychange',e=>{if(!e.isTrusted||e.target!==document||departed)return;if(document.hidden){inputs?.retire();invalidate('Document hidden; detached chart state retained.')}else draw()},true);
window.addEventListener('pagehide',e=>{if(!e.isTrusted||e.currentTarget!==window||![window,document].includes(e.target)||departed)return;departed=true;generation++;gesture?.dispose();inputs?.dispose();unGuard?.();ro?.disconnect();mo?.disconnect();orbit?.dispose();renderer?.dispose();invalidate('Document retired; reload to inspect.')},true);
window.addEventListener('pageshow',e=>{if(e.isTrusted&&e.currentTarget===window&&e.persisted)location.reload()});
records.asset?.addEventListener('change',e=>{if(e.isTrusted===true&&e.target===e.currentTarget&&owns()&&currentPhysicalControl(document,root,records,buttons,e.currentTarget)){const a=e.currentTarget.value;if(trusted(e)&&currentFrame())use(a);e.currentTarget.value=asset}});
records.labels?.addEventListener('change',e=>{if(e.isTrusted===true&&e.target===e.currentTarget&&owns()&&currentPhysicalControl(document,root,records,buttons,e.currentTarget)){const q=e.currentTarget.checked;if(trusted(e)&&currentFrame()){labelOn=q;draw()}e.currentTarget.checked=labelOn}});
records.chart?.addEventListener('click',e=>{if(trusted(e)&&currentFrame())command('next')});
records.reset?.addEventListener('click',e=>{if(trusted(e)&&currentFrame())command('reset')});
records.row?.addEventListener('input',e=>{
 const target=e.currentTarget;
 // A genuine focus/keyboard scroll can make currentFrame() redraw and
 // controls(true) then restores the committed range. Read the requested
 // number from the trusted current source control before that redraw.
 if(trusted(e)&&target===records.row&&!target.disabled){
  const requested=target.valueAsNumber;if(currentFrame())command('row',requested)
 }
 if(owns()&&target===records.row)target.value=String(pose.row)
});
buttons.forEach(b=>b.addEventListener('click',e=>{if(trusted(e)&&currentFrame())go(b.dataset.view)}));
async function start(){try{if(!owns()||departed)return;const [direct,history,raw,sol]=await Promise.all([sourceAsset('direct'),sourceAsset('history'),checked('chart'),sourceSolver()]);if(departed||!owns())return;fixture=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));if(!verifyChart(fixture)||sol.validate(fixture)!==fixture||!same(sol.initial(),REST))throw Error('Exact original chart solver or fixture mismatch');solver=sol;model=createPhysical(fixture);
 const faces=await document.fonts.load('700 20px "Twentieth Century"','LPKF ProtoLaser R4 PRINTED CHARTS SYNTHETIC NOT DRY VIEW');await document.fonts.ready;if(departed||!owns())return;if(!faces.some(f=>f.family.replace(/["']/g,'')==='Twentieth Century'&&f.status==='loaded'&&f.style==='normal'&&String(f.weight)==='700'))throw Error('Pinned physical legend face not loaded');model.paint();
 roots.set('physical',model.root);roots.set('direct',direct);roots.set('history',history);scene=new T.Scene();for(const [k,o]of roots){scene.add(o);o.visible=k==='physical'}active=model.root;
 camera=new T.OrthographicCamera(-1,1,1,-1,.01,30);renderer=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:false});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 unGuard=guardCanvasPointers(cv);gesture=createGesture(cv,witness,hit,()=>!!witness());gesture.install();orbit=new OrbitControls(camera,cv);orbit.enableDamping=false;orbit.minZoom=.65;orbit.maxZoom=6;inputs=bindNativeOrbitPointers(orbit,cv,gesture.clear,()=>!!viewport());orbit.addEventListener('change',draw);
 scene.add(new T.HemisphereLight(0xfff2dc,0x5d6061,2.2));for(const [col,i,pos]of [[0xfff5e4,3.1,[3,5,4]],[0xc7d7ed,2.0,[-3,4,-3]],[0xffe5c3,1,[1,2,-4]]]){const l=new T.DirectionalLight(col,i);l.position.set(...pos);scene.add(l)}
 ro=new ResizeObserver(draw);ro.observe(cv);mo=new MutationObserver(draw);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});matchMedia('(prefers-color-scheme: dark)').addEventListener('change',draw);go(view);draw()
 }catch(e){invalidate('Verified original or documentary source unavailable: '+e.message)}}
start();
