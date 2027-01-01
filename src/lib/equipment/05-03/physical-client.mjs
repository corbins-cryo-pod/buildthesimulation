import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {PINS,VIEWS as views,fit,createPhysical,pickVisible,PARTS as descriptions,REST as zero,nextPose,HISTORY_OFFSET} from './physical-detail.mjs';
import {createGesture} from './gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
function currentPhysicalOwner(doc,root,rootParent,section,frame,canvas,label){
 try{
  const specs=[[root,'icon-doc-root','ARTICLE'],[frame,'icon-doc-frame','DIV'],[canvas,'icon-doc-canvas','CANVAS'],[label,'icon-doc-label','SPAN']];
  if(!doc||!rootParent||!section||section.tagName!=='SECTION')return false;
  if(!specs.every(([o,id,tag])=>o&&o.id===id&&o.tagName===tag&&doc.getElementById(id)===o))return false;
  if(![rootParent,root,section,frame,canvas,label].every(o=>o.ownerDocument===doc&&o.isConnected===true&&o.getRootNode()===doc))return false;
  return root.parentElement===rootParent&&section.parentElement===root&&frame.parentElement===section&&canvas.parentElement===frame&&label.parentElement===frame;
 }catch{return false}
}

function currentPhysicalControl(doc,root,node){
 try{
  if(!node||node.ownerDocument!==doc||node.getRootNode()!==doc||node.isConnected!==true||!root.contains(node))return false;
  const tags={'icon-doc-asset':'SELECT','icon-doc-labels':'INPUT','icon-doc-hatch':'BUTTON','icon-doc-head':'BUTTON','icon-doc-x':'BUTTON','icon-doc-z':'BUTTON'};
  if(node.id)return Object.hasOwn(tags,node.id)&&node.tagName===tags[node.id]&&doc.getElementById(node.id)===node;
  const views=doc.getElementById('icon-doc-views');return node.tagName==='BUTTON'&&node.parentElement===views&&views?.ownerDocument===doc&&root.contains(views);
 }catch{return false}
}

function currentStationControls(doc,root,section,records,viewButtons){
 try{
  const specs={asset:'SELECT',labels:'INPUT',hatch:'BUTTON',head:'BUTTON',x:'BUTTON',z:'BUTTON',views:'DIV',status:'P',part:'P'},names=Object.keys(specs);
  if(!records||Object.keys(records).length!==names.length||!Array.isArray(viewButtons))return false;
  for(const id of names){const o=records[id],full='icon-doc-'+id;if(!o||o.id!==full||o.tagName!==specs[id]||doc.getElementById(full)!==o||o.ownerDocument!==doc||o.getRootNode()!==doc||o.isConnected!==true||!section.contains(o)||!root.contains(o))return false}
  const sourceViews=Object.keys(views),group=records.views,current=Array.from(group.children);
  return current.length===sourceViews.length&&viewButtons.length===sourceViews.length&&current.every((o,i)=>o===viewButtons[i]&&o.dataset.view===sourceViews[i]&&currentPhysicalControl(doc,root,o));
 }catch{return false}
}
const $=id=>document.getElementById('icon-doc-'+id),cv=$('canvas'),frame=$('frame'),label=$('label'),root=$('root'),rootParent=root?.parentElement,section=frame?.parentElement;
const sourceRecords=Object.fromEntries(['asset','labels','hatch','head','x','z','views','status','part'].map(k=>[k,$(k)])),sourceViews=Array.from(sourceRecords.views?.children??[]);
const owns=()=>currentPhysicalOwner(document,root,rootParent,section,frame,cv,label)&&currentStationControls(document,root,section,sourceRecords,sourceViews);
let renderer,orbit,gesture,inputs,unGuard,ro,mo,scene,camera,active,model,configured,lastFrame=null,asset='physical',view='overview',pose={...zero},motion=null,departed=false,lost=false,renderBusy=false,serial=0,generation=0,selected=null,anchor=null,labelOn=true;
const roots=new Map(),ray=new T.Raycaster(),titles={physical:'Photo-informed dry reconstruction',direct:'Exact original metric donor',history:'Exact historical reference'};
const coarse=['overview','front','side','rear'];const actionNames=['hatch','head','x','z'];const motionDuration={hatch:1250,head:950,x:900,z:900};
const trusted=e=>e.isTrusted===true&&!departed&&!document.hidden&&owns()&&currentPhysicalControl(document,root,e.currentTarget)&&e.target===e.currentTarget;
async function sha(b){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')}
async function checked(k){const p=PINS[k],r=await fetch(p.url);if(!r.ok)throw Error('Source unavailable');let b=await r.arrayBuffer();if(b.byteLength!==p.bytes||await sha(b)!==p.sha)throw Error('Original byte mismatch');if(k==='history'){b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();if(b.byteLength!==p.rawBytes||await sha(b)!==p.rawSha)throw Error('Historical raw mismatch')}return (await new GLTFLoader().parseAsync(b,'')).scene}
const same=(a,b)=>!!a&&!!b&&Object.keys(a).every(k=>a[k]===b[k]);
function viewport(){
 if(departed||lost||!owns()||!renderer||renderer.domElement!==cv||renderer.getContext().isContextLost()||!active||document.hidden||!cv.isConnected||cv.ownerDocument!==document||cv.getRootNode()!==document)return null;
 const b=cv.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,1.7),v={x:b.x,y:b.y,width:b.width,height:b.height,ratio,w:Math.floor(b.width*ratio),h:Math.floor(b.height*ratio)};return Object.values(v).every(Number.isFinite)&&v.width>0&&v.height>0&&ratio>0&&v.w>0&&v.h>0?v:null;
}
function hide(){if(!owns())return;label.hidden=true;delete label.dataset.owner;delete label.dataset.anchorX;delete label.dataset.anchorY}
function clear(){lastFrame=null;gesture?.clear();hide()}
function status(){return titles[asset]+' · '+(asset==='physical'?(motion?'Dry visual motion in progress. ':('Hatch '+(pose.hatch?'open':'closed')+'; head '+(pose.head?'withdrawn':'noncontact')+'; X '+(pose.x?'shifted':'home')+'; Y-plane '+(pose.z?'shifted':'home')+'. '))+'The sample is inert. Section views only hide covers; no real AFM operation or calibration.':'Original bytes unchanged; historical display uses only the disclosed rigid station-datum translation.')}
const buttonText={hatch:['Open dry window hatch','Close dry window hatch'],head:['Withdraw documentary head','Return documentary head'],x:['Shift dry X witness','Return dry X witness'],z:['Shift dry Y-plane witness','Return dry Y-plane witness']};
function controls(ok){if(!owns())return;const dry=ok&&asset==='physical'&&!motion;$('asset').value=asset;$('asset').disabled=!ok||!!motion;$('labels').checked=labelOn;$('labels').disabled=!ok||!!motion;for(const k of actionNames){const b=sourceRecords[k];b.disabled=!dry||!nextPose(pose,k);b.textContent=buttonText[k][pose[k]];b.setAttribute('aria-pressed',String(pose[k]!==0));}
 sourceViews.forEach(b=>{b.disabled=!ok||!!motion||asset!=='physical'&&!coarse.includes(b.dataset.view)||b.dataset.view==='probe'&&(pose.head!==0||pose.x!==0||pose.z!==0);b.setAttribute('aria-pressed',String(view===b.dataset.view))});}
function invalidate(message){clear();if(!owns())return;controls(false);$('status').textContent=message}
function show(v){hide();if(!owns()||!selected||!anchor||!labelOn||motion||!same(lastFrame,v))return;
 const point=anchor.o.localToWorld(anchor.local.clone());camera.updateMatrixWorld(true);const p=point.clone().project(camera);if(![p.x,p.y,p.z].every(Number.isFinite)||Math.abs(p.x)>.98||Math.abs(p.y)>.98||Math.abs(p.z)>1)return;
 ray.near=camera.near;ray.far=camera.far;ray.setFromCamera(new T.Vector2(p.x,p.y),camera);const hit=pickVisible(ray,active);if(!hit||hit.object!==anchor.o)return;
 const x=(p.x+1)*v.width/2,y=(1-p.y)*v.height/2;label.textContent=selected;label.hidden=false;label.style.left='0px';label.style.top='0px';const b=label.getBoundingClientRect();if(!same(viewport(),v)||!Number.isFinite(b.width)||!Number.isFinite(b.height)||b.width<=0||b.height<=0||b.width>v.width-4||b.height>v.height-4){hide();return}
 label.style.left=Math.max(2,Math.min(v.width-b.width-2,x-b.width/2))+'px';label.style.top=Math.max(2,Math.min(v.height-b.height-2,y-b.height-8))+'px';const placed=label.getBoundingClientRect();if(!same(viewport(),v)||![placed.x,placed.y,placed.right,placed.bottom].every(Number.isFinite)||placed.x<v.x+2-.015625||placed.y<v.y+2-.015625||placed.right>v.x+v.width-2+.015625||placed.bottom>v.y+v.height-2+.015625){hide();return}label.dataset.owner=anchor.o.name;label.dataset.anchorX=String(x);label.dataset.anchorY=String(y)
}
function fitProjection(v){const q=views[view],a=v.width/v.height,h=Math.max(q.height,q.width/a),w=h*a;camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix()}
function draw(){if(renderBusy||batching)return false;renderBusy=true;try{
 const v=viewport();if(!v){cancel();invalidate('Verified current model unavailable.');return false}
 const dims=!configured||configured.width!==v.width||configured.height!==v.height||configured.ratio!==v.ratio||cv.width!==v.w||cv.height!==v.h;
 if(dims){clear();inputs?.retire();renderer.setPixelRatio(v.ratio);renderer.setSize(v.width,v.height,false);configured=v;fitProjection(v)}
 if(!same(v,viewport())||cv.width!==v.w||cv.height!==v.h){cancel();invalidate('Viewport changed; waiting for verified frame.');return false}
 scene.background=new T.Color(getComputedStyle(frame).getPropertyValue('--icon-matte').trim()||'#e8dfce');renderer.render(scene,camera);
 if(!same(v,viewport())){cancel();invalidate('Viewport changed; no current frame.');return false}
 lastFrame=v;controls(true);$('status').textContent=status();show(v);return true;
 }catch(e){cancel();invalidate('Rendering unavailable: '+e.message);return false}finally{renderBusy=false}}
function currentFrame(){const v=viewport();if(!v||!lastFrame||motion||cv.width!==v.w||cv.height!==v.h)return null;if(same(lastFrame,v))return v;if(!['width','height','ratio','w','h'].every(k=>lastFrame[k]===v[k])||!draw())return null;const q=viewport();return q&&same(lastFrame,q)&&cv.width===q.w&&cv.height===q.h?q:null}
function witness(){const v=currentFrame();if(!v)return null;camera.updateMatrixWorld(true);return {box:{x:v.x,y:v.y,width:v.width,height:v.height},asset,view,serial,camera:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),source:active.uuid}}
let batching=false;
function go(v){const q=viewport();if(!q||motion||!Object.hasOwn(views,v)||asset!=='physical'&&!coarse.includes(v)||v==='probe'&&(pose.head!==0||pose.x!==0||pose.z!==0))return;serial++;clear();inputs?.retire();view=v;if(asset==='physical'){pose={...pose,cut:views[v].cut??0};model.apply(pose)}batching=true;try{camera.zoom=1;fit(camera,v,q.width/q.height);orbit.target.fromArray(views[v].target);orbit.update()}finally{batching=false}draw()}
function use(a){if(!roots.has(a)||a===asset||!currentFrame()||motion)return;inputs?.retire();clear();serial++;for(const [k,o]of roots)o.visible=k===a;asset=a;active=roots.get(a);selected=anchor=null;$('part').textContent='Select a visible component.';$('asset').value=a;go('overview')}
function cancel(){if(motion){motion=null;model.apply(pose)}}
function command(action){if(!actionNames.includes(action)||!witness()||asset!=='physical'||motion||!nextPose(pose,action))return;if(action==='hatch'&&pose.cut!==0)go('hatch');if(action==='head'&&view==='probe')go('head');if(!witness())return;const old={...pose},next=nextPose(pose,action);if(!next)return;serial++;clear();inputs?.retire();motion={action,old,next,start:performance.now(),generation,duration:motionDuration[action]};controls(true);requestAnimationFrame(tick)}
function tick(now){if(!motion||departed)return;const p=motion;if(!viewport()||p.generation!==generation){cancel();invalidate('Documentary movement held; committed dry pose restored.');return}const t=Math.max(0,Math.min(1,(now-p.start)/p.duration)),k=t*t*(3-2*t);model.apply({...p.old,[p.action]:p.old[p.action]+(p.next[p.action]-p.old[p.action])*k});if(!draw()){cancel();return}if(t===1){const v=viewport();if(!v||!same(lastFrame,v)||motion!==p){cancel();invalidate('Documentary movement held.');return}pose={...p.next};motion=null;controls(true);$('status').textContent=status();show(v);return}if(motion===p)requestAnimationFrame(tick)}
function hit(e,w){if(!witness())return;const b=w.box;ray.near=camera.near;ray.far=camera.far;ray.setFromCamera(new T.Vector2((e.clientX-b.x)/b.width*2-1,1-(e.clientY-b.y)/b.height*2),camera);const h=pickVisible(ray,active);if(!h){selected=anchor=null;$('part').textContent='Select a visible component.';draw();return}
 const part=asset==='physical'?model.owners.get(h.object):null;selected=h.object.name||'Original unnamed mesh';anchor={o:h.object,local:h.object.worldToLocal(h.point.clone())};$('part').textContent=selected+' · '+(descriptions[part?.owner]||'Immutable reference mesh, not a manufacturer measurement.');draw();
 if(asset==='physical'){const act=h.object.userData.action;if(actionNames.includes(act))command(act)}
}
function paintLabel(spec){const c=document.createElement('canvas');c.width=spec.width;c.height=spec.height;const ctx=c.getContext('2d');if(!ctx)throw Error('Source plaque canvas unavailable');ctx.clearRect(0,0,c.width,c.height);ctx.fillStyle=spec.ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 '+Math.round(c.height/(spec.lines.length*1.4))+'px "Twentieth Century"';for(const [i,t]of spec.lines.entries())ctx.fillText(t,c.width/2,c.height*(i+.5)/spec.lines.length,.93*c.width);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;}
function reject(e){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}
cv.addEventListener('webglcontextlost',e=>{if(!e.isTrusted||e.target!==cv||e.currentTarget!==cv||!owns()||!renderer||!renderer.getContext().isContextLost()||departed){reject(e);return}e.preventDefault();lost=true;generation++;inputs?.retire();cancel();invalidate('Native graphics lost. Dry pose restored.')},true);
cv.addEventListener('webglcontextrestored',e=>{if(!e.isTrusted||e.target!==cv||e.currentTarget!==cv||!owns()||!renderer||renderer.getContext().isContextLost()||!lost||departed){reject(e);return}const g=++generation;setTimeout(()=>{if(departed||g!==generation||!owns()||renderer.getContext().isContextLost())return;lost=false;configured=null;draw()},0)},true);
document.addEventListener('visibilitychange',e=>{if(!e.isTrusted||e.target!==document||departed)return;if(document.hidden){inputs?.retire();cancel();invalidate('Document hidden. Dry pose restored.')}else draw()},true);
window.addEventListener('pagehide',e=>{if(!e.isTrusted||e.currentTarget!==window||![window,document].includes(e.target)||departed)return;departed=true;generation++;cancel();gesture?.dispose();inputs?.dispose();unGuard?.();ro?.disconnect();mo?.disconnect();orbit?.dispose();renderer?.dispose();invalidate('Document retired; reload to inspect.')},true);
window.addEventListener('pageshow',e=>{if(e.isTrusted&&e.currentTarget===window&&e.persisted)location.reload()});
sourceRecords.asset?.addEventListener('change',e=>{if(e.isTrusted===true&&e.target===e.currentTarget&&owns()&&currentPhysicalControl(document,root,e.currentTarget)){const a=e.currentTarget.value;if(trusted(e)&&currentFrame())use(a);e.currentTarget.value=asset}});
for(const k of actionNames)sourceRecords[k]?.addEventListener('click',e=>{if(trusted(e)&&currentFrame())command(k)});
sourceRecords.labels?.addEventListener('change',e=>{if(e.isTrusted===true&&e.target===e.currentTarget&&owns()&&currentPhysicalControl(document,root,e.currentTarget)){const q=e.currentTarget.checked;if(trusted(e)&&currentFrame()){labelOn=q;draw()}e.currentTarget.checked=labelOn}});
sourceViews.forEach(b=>b.addEventListener('click',e=>{if(trusted(e)&&currentFrame())go(b.dataset.view)}));
async function start(){try{
 if(!owns()||departed)return;const [direct,history]=await Promise.all([checked('direct'),checked('history')]);if(departed||!owns())return;
 const faces=await document.fonts.load('700 20px "Twentieth Century"','BRUKER DIMENSION ICON SPM NANOSCOPE V DIMENSION STAGE CONTROLLER DISPLAY OFF');await document.fonts.ready;if(departed||!owns())return;if(!faces.some(f=>f.family.replace(/["']/g,'')==='Twentieth Century'&&f.status==='loaded'&&f.style==='normal'&&String(f.weight)==='700'))throw Error('Pinned physical legend face not loaded');model=createPhysical(paintLabel);
 roots.set('physical',model.root);roots.set('direct',direct);const historicalDatum=new T.Group();historicalDatum.name='Disclosed original station datum translation only';historicalDatum.position.set(...HISTORY_OFFSET);historicalDatum.add(history);roots.set('history',historicalDatum);
 scene=new T.Scene();for(const [k,o]of roots){scene.add(o);o.visible=k==='physical'}active=model.root;
 camera=new T.OrthographicCamera(-1,1,1,-1,.01,30);renderer=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:false});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 unGuard=guardCanvasPointers(cv);gesture=createGesture(cv,witness,hit,()=>!!witness());gesture.install();
 orbit=new OrbitControls(camera,cv);orbit.enableDamping=false;orbit.minZoom=.65;orbit.maxZoom=6;inputs=bindNativeOrbitPointers(orbit,cv,gesture.clear,()=>!!viewport()&&!motion);orbit.addEventListener('change',draw);
 scene.add(new T.HemisphereLight(0xfff2dc,0x5d6061,2.2));for(const [col,i,pos]of [[0xfff5e4,3.1,[3,5,4]],[0xc7d7ed,2.0,[-3,4,-3]],[0xffe5c3,1,[1,2,-4]]]){const l=new T.DirectionalLight(col,i);l.position.set(...pos);scene.add(l)}
 ro=new ResizeObserver(draw);ro.observe(cv);mo=new MutationObserver(draw);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});matchMedia('(prefers-color-scheme: dark)').addEventListener('change',draw);
 go(view);draw()
 }catch(e){invalidate('Verified original or documentary source unavailable: '+e.message)}}
start();
