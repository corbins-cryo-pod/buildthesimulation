import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createGesture} from './gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
import {assets,directParts,installedParts,enhancedParts,viewPlan,resolveNodes,documentaryOwners,directViews,historyViews,enhancedViews,visibleAnchor,frontmost} from './documentary.mjs';
import {createEnhancedModel,DRY,transferPath} from './enhanced-model.mjs';
const $=id=>document.getElementById('laur-doc-'+id),can=$('model');
let departed=false;
window.addEventListener('pagehide',e=>{if(e.isTrusted&&(e.target===window||e.target===document))departed=true},true);
async function setup(){
 const status=$('asset'),label=$('part-label'),root=$('viewport'),sources=new Map(),scene=new T.Scene(),world=new T.Group(),camera=new T.PerspectiveCamera(35,1,.003,8),ray=new T.Raycaster();
 scene.add(world);scene.add(new T.HemisphereLight(0xfff7e5,0xa6b5c2,2.10));
 for(const [p,co,k]of [[[.8,1.3,1.2],0xfffbef,2.1],[[-1,.7,-1],0xa7d2ee,1.0]]){const z=new T.DirectionalLight(co,k);z.position.set(...p);scene.add(z)}
 let r=null,controls=null,gesture=null,cameraInput=null,removeInputGuard=null,ro=null,mo=null,disposed=false,lost=false,generation=0,serial=0,revision=0,configured=null,framedView=null,lastFrame=null,frameHeld=false,rendering=false,active=null,record=null,enhanced=null,asset='enhanced',view='whole',chosen='cabinet',flight=null,transfer=null,raf=null,loading=false;
 let pose={lidOpen:0,latchOpen:0,waferPosition:DRY.stage.slice(),pressed:null},custody='stage';
 const copyPose=p=>({...p,waferPosition:p.waferPosition.slice()});
 const nativeLost=()=>!r||r.getContext().isContextLost();
 const ready=()=>!departed&&!disposed&&!lost&&!nativeLost()&&!!active;
 const matte=()=>document.documentElement.dataset.theme==='dark'?'#302f2d':'#e8dfce';
 const same=(a,b)=>!!a&&!!b&&Object.keys(a).every(k=>a[k]===b[k]);
 const partsFor=a=>a==='enhanced'?enhancedParts:a==='direct'?directParts:installedParts;
 const viewsFor=a=>a==='enhanced'?enhancedViews:a==='direct'?directViews:historyViews;
 const samePoint=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
 function hideLabel(){label.hidden=true;label.style.visibility='hidden';for(const k of ['anchorX','anchorY','sourcePart','sourceAsset','shifted'])delete label.dataset[k]}
 function clearFrame(){lastFrame=null;gesture?.clear();hideLabel()}
 function stopMotion(){if(raf!==null){cancelAnimationFrame(raf);raf=null}flight=null}
 function invalidateFrame(reason){clearFrame();stopMotion();if(active&&!departed&&!disposed){frameHeld=true;status.textContent=reason+' Dry pose parked; no material or hardware operation.'}previewControls(false)}
 function viewport(){
  if(!ready()){invalidateFrame('Graphics or source unavailable.');return null}
  if(document.hidden){invalidateFrame('Document hidden.');return null}
  if(!can.isConnected||can.ownerDocument!==document||document.defaultView!==window||can.parentElement!==root){invalidateFrame('Current canvas unavailable.');return null}
  const b=can.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,1.6),v={x:b.x,y:b.y,width:b.width,height:b.height,ratio,w:Math.floor(b.width*ratio),h:Math.floor(b.height*ratio)};
  if(!Object.values(v).every(Number.isFinite)||v.width<=0||v.height<=0||v.ratio<=0||v.w<=0||v.h<=0){invalidateFrame('Viewport unavailable.');return null}return v
 }
 function sourceStatus(){return asset==='enhanced'?'Photo-informed nominal dry physical reconstruction. No hardware, coating or actual spindle rotation.':asset==='direct'?'Original metric model retained without new physical modifications.':'Historical installed Palace geometry retained in its original metric coordinates.'}
 const frameKey=()=>asset+':'+view;
 const fixed=v=>configured?.width===v.width&&configured?.height===v.height&&configured?.ratio===v.ratio&&can.width===v.w&&can.height===v.h&&r.getPixelRatio()===v.ratio&&camera.aspect===v.width/v.height&&framedView===frameKey();
 function showLabel(v){
  hideLabel();if(!$('label-toggle').checked||!record||!v||flight)return;
  const point=visibleAnchor(record,chosen,camera);if(!point)return;
  const a=point.project(camera);if(![a.x,a.y,a.z].every(Number.isFinite)||Math.abs(a.x)>.95||Math.abs(a.y)>.90||Math.abs(a.z)>1)return;
  const owned=()=>root.isConnected&&root.ownerDocument===document&&can.parentElement===root&&label.isConnected&&label.ownerDocument===document&&label.parentElement===root;
  const fresh=()=>owned()&&same(lastFrame,v)&&same(viewport(),v)&&fixed(v);
  if(!fresh())return;
  const anchorX=(a.x+1)*v.width/2,anchorY=(1-a.y)*v.height/2,x=v.x+anchorX,y=v.y+anchorY,positive=b=>[b.x,b.y,b.width,b.height].every(Number.isFinite)&&b.width>0&&b.height>0;
  label.style.left='0px';label.style.top='0px';label.style.maxWidth=(.80*v.width)+'px';label.hidden=false;const b=label.getBoundingClientRect();
  if(label.offsetParent!==root||!positive(b)||b.width>v.width||b.height>v.height||label.scrollWidth>label.clientWidth||label.scrollHeight>label.clientHeight||!fresh()){hideLabel();return}
  const ix=Math.min(.5,(v.width-b.width)/2),iy=Math.min(.5,(v.height-b.height)/2),clamp=(n,l,h)=>Math.min(Math.max(n,l),h),wantX=x-b.width/2,wantY=y-1.1*b.height;
  const left=clamp(wantX,v.x+ix,v.x+v.width-b.width-ix),top=clamp(wantY,v.y+iy,v.y+v.height-b.height-iy);
  label.style.left=(left-b.x)+'px';label.style.top=(top-b.y)+'px';const q=label.getBoundingClientRect();
  if(!positive(q)||q.x<v.x||q.y<v.y||q.right>v.x+v.width||q.bottom>v.y+v.height||label.scrollWidth>label.clientWidth||label.scrollHeight>label.clientHeight||!fresh()){hideLabel();return}
  label.dataset.anchorX=String(anchorX);label.dataset.anchorY=String(anchorY);label.dataset.sourcePart=chosen;label.dataset.sourceAsset=asset;label.dataset.shifted=String(left!==wantX||top!==wantY);label.style.visibility='visible';
 }
 function render(){
  if(rendering)return false;const v=viewport();if(!v)return false;rendering=true;
  try{
   if(!same(lastFrame,v)||!fixed(v))clearFrame();
   if(r.getPixelRatio()!==v.ratio)r.setPixelRatio(v.ratio);
   if(!configured||configured.width!==v.width||configured.height!==v.height||configured.ratio!==v.ratio||can.width!==v.w||can.height!==v.h){r.setSize(v.width,v.height,false);configured=v}
   if(camera.aspect!==v.width/v.height||framedView!==frameKey()){const plan=viewPlan(asset,view,v.width/v.height);if(!plan){invalidateFrame('View unavailable.');return false}camera.aspect=v.width/v.height;camera.fov=plan.fov;camera.updateProjectionMatrix();framedView=frameKey()}
   const stillCurrent=()=>{const q=viewport();if(!q)return false;if(!same(v,q)||!fixed(q)){invalidateFrame('Viewport or projection changed.');return false}return true};
   if(!stillCurrent())return false;scene.background=new T.Color(matte());if(!stillCurrent())return false;
   r.render(scene,camera);if(!stillCurrent())return false;lastFrame=v;showLabel(v);previewControls(true);
   if(frameHeld){frameHeld=false;status.textContent=sourceStatus()}return true
  }finally{rendering=false}
 }
 function currentFrame(){const v=viewport();if(!v)return null;if(!same(lastFrame,v)||!fixed(v)){if(!render())return null;const q=viewport();if(same(lastFrame,q)&&fixed(q))return q;invalidateFrame('Current frame unavailable.');return null}return v}
 function goView(name){const v=viewport();if(!v||loading)return;const p=viewPlan(asset,name,v.width/v.height);if(!p)return;view=name;revision++;cameraInput?.retire();clearFrame();camera.position.set(...p.position);controls.target.set(...p.target);controls.update();render()}
 function partLabel(p){return p.note||'Authored nominal or reference-informed dry geometry; no measured internal machinery.'}
 function selectPart(id,move=true){
  const part=partsFor(asset).find(p=>p.id===id);if(!part)return;
  revision++;clearFrame();chosen=id;$('part').value=id;label.textContent=part.label;$('part-info').textContent=part.label+' · '+partLabel(part);
  if(move)goView(part.view);else render()
 }
 // Commit the incoming owner roster and caption without rendering. The
 // first OrbitControls change callback must already see the new source part.
 function populateParts(){const p=partsFor(asset),part=p[0];$('part').replaceChildren(...p.map(q=>{const o=document.createElement('option');o.value=q.id;o.textContent=q.label;return o}));
  revision++;clearFrame();chosen=part.id;$('part').value=chosen;label.textContent=part.label;$('part-info').textContent=part.label+' · '+partLabel(part);
 }
 function previewControls(valid=ready()&&!document.hidden&&!!lastFrame){
  const enabled=valid&&!loading&&!flight&&asset==='enhanced',partial=transfer!==null,viewNames=viewsFor(asset);
  $('asset-mode').disabled=loading||!!flight||partial||!valid;
  $('part').disabled=loading||!!flight||!valid;
  $('latch-preview').disabled=!enabled||partial||pose.lidOpen!==0;
  $('lid-preview').disabled=!enabled||partial||pose.latchOpen!==1;
  $('wafer-preview').disabled=!enabled||pose.lidOpen!==1||pose.latchOpen!==1;
  $('key-preview').disabled=!enabled||partial||(!chosen.startsWith('key-')&&pose.pressed===null);
  $('latch-preview').textContent=pose.latchOpen===1?'Return dry latch':'Release dry latch';
  $('lid-preview').textContent=pose.lidOpen===1?'Close dry lid':'Open dry lid';
  $('wafer-preview').textContent=partial?'Continue parked dry transfer':custody==='stage'?'Seat same dry wafer':'Return same dry wafer';
  $('key-preview').textContent=pose.pressed?'Release inert key':'Press selected inert key';
  $('latch-preview').setAttribute('aria-pressed',String(pose.latchOpen===1));$('lid-preview').setAttribute('aria-pressed',String(pose.lidOpen===1));$('wafer-preview').setAttribute('aria-pressed',String(custody==='chuck'&&!partial));$('key-preview').setAttribute('aria-pressed',String(pose.pressed!==null));
  $('custody').textContent=asset==='enhanced'?(partial?'Same source body: dry transfer parked or moving.':custody==='stage'?'Same source body: supported on independent staging pad.':'Same source body: supported by nominal dry chuck ring.'):'Original reference geometry; no current dry transfer.';
  for(const b of $('views').querySelectorAll('button[data-view]')){b.hidden=!viewNames.includes(b.dataset.view);b.disabled=loading||!valid}
 }
 function apply(p){enhanced.apply(p);pose=copyPose(p);revision++;clearFrame()}
 function startMotion(kind,to){
  if(asset!=='enhanced'||loading||flight||!currentFrame())return false;
  const start=copyPose(pose),epoch=generation,id=serial,fromProgress=kind==='transfer'?transfer.progress:0,duration=kind==='transfer'?840*Math.max(.1,1-fromProgress):360,started=performance.now();
  flight={kind,epoch,id};cameraInput?.retire();previewControls();
  const tick=now=>{
   raf=null;if(!flight||flight.epoch!==generation||flight.id!==serial||!viewport()){stopMotion();return}
   const prev=copyPose(pose),oldProgress=transfer?.progress??0,t=Math.max(0,Math.min(1,(now-started)/duration)),q=t*t*(3-2*t),p=copyPose(start);
   if(kind==='latch')p.latchOpen=start.latchOpen+(to-start.latchOpen)*q;
   else if(kind==='lid')p.lidOpen=start.lidOpen+(to-start.lidOpen)*q;
   else if(kind==='transfer'){const g=fromProgress+(1-fromProgress)*t;p.waferPosition=transferPath(transfer.from,transfer.to,g);transfer.progress=g}
   try{apply(p);if(!render()){enhanced.apply(prev);pose=prev;revision++;if(transfer)transfer.progress=oldProgress;stopMotion();return}}
   catch(e){enhanced.apply(prev);pose=prev;revision++;if(transfer)transfer.progress=oldProgress;invalidateFrame('Dry visual preview interrupted.');return}
   if(t<1){raf=requestAnimationFrame(tick);return}
   stopMotion();if(kind==='transfer'){custody=transfer.target;transfer=null}render();status.textContent=sourceStatus()
  };
  raf=requestAnimationFrame(tick);return true
 }
 function preview(kind){
  if(asset!=='enhanced'||loading||flight||!currentFrame())return;
  if(kind==='latch'&&!transfer&&pose.lidOpen===0)startMotion('latch',pose.latchOpen===1?0:1);
  else if(kind==='lid'&&!transfer&&pose.latchOpen===1)startMotion('lid',pose.lidOpen===1?0:1);
  else if(kind==='wafer'&&pose.lidOpen===1&&pose.latchOpen===1){
   if(!transfer){const from=custody==='stage'?DRY.stage:DRY.seat,to=custody==='stage'?DRY.seat:DRY.stage;if(!samePoint(pose.waferPosition,from))return;transfer={from:from.slice(),to:to.slice(),progress:0,target:custody==='stage'?'chuck':'stage'}}
   startMotion('transfer',1)
  }else if(kind==='key'&&!transfer&&(pose.pressed!==null||chosen.startsWith('key-'))){const p=copyPose(pose);p.pressed=pose.pressed===null?chosen:null;const old=copyPose(pose);apply(p);if(!render()){enhanced.apply(old);pose=old;revision++;return}}
 }
 function rejectGraphics(e){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}
 function onLost(e){if(!e.isTrusted||e.target!==can||!r||!nativeLost()){rejectGraphics(e);return}e.preventDefault();if(departed||disposed)return;generation++;lost=true;cameraInput?.retire();invalidateFrame('Graphics held.')}
 function onRestored(e){if(!e.isTrusted||e.target!==can||!lost||!r||nativeLost()){rejectGraphics(e);return}const token=++generation;setTimeout(()=>{if(token!==generation||departed||disposed||nativeLost())return;lost=false;configured=null;framedView=null;clearFrame();if(!active&&enhanced)setAsset('enhanced');else render()},0)}
 function onVisibility(e){if(!e.isTrusted||e.target!==document||departed||disposed)return;if(document.hidden){cameraInput?.retire();invalidateFrame('Document hidden.')}else if(!active&&enhanced)setAsset('enhanced');else render()}
 can.addEventListener('webglcontextlost',onLost,true);can.addEventListener('webglcontextrestored',onRestored,true);document.addEventListener('visibilitychange',onVisibility,true);window.addEventListener('pagehide',finish,true);
 const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 const exact=async (b,s,bytes)=>{if((bytes!==undefined&&b.byteLength!==bytes)||await sha(b)!==s)throw Error('Exact retained source byte mismatch.');return b};
 const disposeGroup=g=>{const geo=new Set(),mat=new Set(),tex=new Set();g.traverse(o=>{if(o.isMesh){geo.add(o.geometry);for(const m of(Array.isArray(o.material)?o.material:[o.material])){mat.add(m);for(const v of Object.values(m))if(v?.isTexture)tex.add(v)}}});for(const x of geo)x.dispose();for(const x of mat)x.dispose();for(const x of tex)x.dispose()};
 let directPromise=null,historyPromise=null;
 async function load(a){
  if(sources.has(a))return sources.get(a);const spec=assets[a],response=await fetch(spec.url,{cache:'no-store'});if(!response.ok)throw Error('Original source unavailable.');
  let bytes=await exact(await response.arrayBuffer(),spec.sha256,spec.bytes);
  if(a==='history'){if(typeof DecompressionStream!=='function')throw Error('Archive decompression unavailable.');bytes=await exact(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),spec.rawSHA,spec.rawBytes)}
  if(departed||disposed)throw Error('Document retired.');const gltf=await new GLTFLoader().parseAsync(bytes,'');
  try{if(departed||disposed)throw Error('Document retired.');const nodes=resolveNodes(gltf,a),own=documentaryOwners(nodes,a),rec={scene:gltf.scene,nodes,...own};sources.set(a,rec);return rec}catch(e){disposeGroup(gltf.scene);throw e}
 }
 const ensure=a=>a==='direct'?(directPromise??=load(a).catch(e=>{directPromise=null;throw e})):(historyPromise??=load(a).catch(e=>{historyPromise=null;throw e}));
 async function setAsset(name){
  if(departed||disposed||loading||flight||transfer||!['enhanced','direct','history'].includes(name)||active&&name===asset||active&&!currentFrame())return;
  const token=++serial,epoch=generation;loading=true;cameraInput?.retire();clearFrame();$('asset-mode').value=asset;previewControls(false);if(active)status.textContent='Verifying selected original source bytes.';
  try{
   const rec=name==='enhanced'?enhanced:await ensure(name);if(!rec||token!==serial||epoch!==generation||departed||disposed||nativeLost()||document.hidden)return;
   if(active){if(asset==='enhanced')enhanced.restoreWafer();world.remove(active)}
   pose={lidOpen:0,latchOpen:0,waferPosition:DRY.stage.slice(),pressed:null};custody='stage';transfer=null;
   if(name==='enhanced'){enhanced.attachWafer();enhanced.apply(pose)}
   asset=name;record=rec;active=rec.scene;world.add(active);$('asset-mode').value=asset;view='whole';framedView=null;revision++;
   populateParts();const b=can.getBoundingClientRect(),plan=viewPlan(asset,view,b.width>0&&b.height>0?b.width/b.height:1);camera.position.set(...plan.position);controls.target.set(...plan.target);controls.update();loading=false;if(render())status.textContent=sourceStatus()
  }catch(e){if(token===serial&&!departed&&!disposed){$('asset-mode').value=asset;status.textContent='Exact selected source unavailable; retained previous documentary view.'}}
  finally{if(token===serial&&!departed&&!disposed){loading=false;if(active)render();else previewControls(false)}}
 }
 try{
  const faces=await document.fonts.load('normal 700 20px "Twentieth Century"','MODEL WS-650MZ-23NPPB');await document.fonts.ready;if(departed||disposed)return;
  if(!faces.some(f=>f.family.replace(/["']/g,'')==='Twentieth Century'&&f.status==='loaded'&&f.style==='normal'&&String(f.weight)==='700'))throw Error('Pinned physical legend face not loaded.');
  r=new T.WebGLRenderer({canvas:can,antialias:true});removeInputGuard=guardCanvasPointers(can);controls=new OrbitControls(camera,can);controls.minDistance=.045;controls.maxDistance=4;
  const witness=()=>{if(loading||flight)return null;const v=currentFrame();if(!v)return null;camera.updateMatrixWorld(true);return {box:{x:v.x,y:v.y,width:v.width,height:v.height},matrix:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),asset,view,revision,backing:[can.width,can.height]}};
  function hit(){if(!currentFrame()||flight||loading)return;const h=frontmost(ray.intersectObject(active,true),record),id=h&&record.owners.get(h.object);if(!id)return;selectPart(id,false);
   if(asset==='enhanced'&&id==='latch'&&['Long front lever body','Molded upper finger grip'].includes(h.object.name))preview('latch');
   else if(asset==='enhanced'&&id==='wafer')preview('wafer');
   else if(asset==='enhanced'&&id.startsWith('key-'))preview('key')
  }
  gesture=createGesture(can,witness,(e,w)=>{const b=w.box;ray.setFromCamera({x:2*(e.clientX-b.x)/b.width-1,y:1-2*(e.clientY-b.y)/b.height},camera);hit()},()=>!flight&&!loading&&!!currentFrame());
  cameraInput=bindNativeOrbitPointers(controls,can,gesture.clear,()=>!flight&&!loading&&!!viewport());gesture.install();
  controls.addEventListener('change',render);ro=new ResizeObserver(()=>{cameraInput?.retire();clearFrame();render()});ro.observe(can);mo=new MutationObserver(render);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  const direct=await ensure('direct');if(departed||disposed)return;const wafer=direct.nodes.get(42);if(!wafer||wafer.name!=='wafer')throw Error('Original source wafer identity missing.');
  enhanced=createEnhancedModel(wafer);sources.set('enhanced',enhanced);
  for(const p of enhanced.paint)p();
  $('asset-mode').addEventListener('change',e=>{if(e.isTrusted&&e.target===$('asset-mode'))setAsset(e.target.value)});
  $('views').addEventListener('click',e=>{if(e.isTrusted&&e.target.matches('button[data-view]')&&viewport()&&!loading)goView(e.target.dataset.view)});
  $('camera-reset').addEventListener('click',e=>{if(e.isTrusted&&e.target===$('camera-reset'))goView('whole')});
  $('part').addEventListener('change',e=>{if(e.isTrusted&&e.target===$('part')&&!loading&&!flight&&currentFrame())selectPart(e.target.value)});
  $('label-toggle').addEventListener('change',e=>{if(e.isTrusted&&e.target===$('label-toggle'))render()});
  for(const k of ['latch','lid','wafer','key'])$(k+'-preview').addEventListener('click',e=>{if(e.isTrusted&&e.target===$(k+'-preview'))preview(k)});
  // Source scene always has exactly the original donor wafer; it is attached
  // between original direct and enhanced model only, never cloned.
  await setAsset('enhanced');
 }catch(e){if(!departed&&!disposed){status.textContent='Exact original source unavailable; documentary reference remains available.';previewControls(false)}}
 function finish(e){if(!e.isTrusted||e.target!==window&&e.target!==document||disposed)return;disposed=true;generation++;serial++;stopMotion();clearFrame();gesture?.dispose();ro?.disconnect();mo?.disconnect();try{if(cameraInput)cameraInput.dispose();else controls?.dispose()}finally{removeInputGuard?.()}if(enhanced?.wafer.parent===enhanced?.scene)enhanced.restoreWafer();for(const a of sources.values())disposeGroup(a.scene);r?.dispose();can.removeEventListener('webglcontextlost',onLost,true);can.removeEventListener('webglcontextrestored',onRestored,true);document.removeEventListener('visibilitychange',onVisibility,true)}
}
setup();
