import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createPhysicalConsole,frontmost,viewPlan,VIEWS,ACTIONS} from './physical-model.mjs';
import {originalRecord,verifiedOriginal,nativeState} from './documentary.mjs';
import {createGesture} from './gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
const $=k=>document.getElementById('cad-'+k);
export function paintPlan(c,s){
 const d=c.getContext('2d'),w=c.width,h=c.height,p=s.layout,b=p.outline,k=Math.min((w-100)/(b[2]-b[0]),(h-145)/(b[3]-b[1])),X=x=>w/2+(x-(b[2]+b[0])/2)*k,Y=y=>h*.49-(y-(b[1]+b[3])/2)*k;
 d.fillStyle='#102c27';d.fillRect(0,0,w,h);
 for(let x=0;x<w;x+=20){d.fillStyle=x%80?'#1a3a32':'#294b40';d.fillRect(x,0,1,h)}
 for(let y=0;y<h;y+=20){d.fillStyle=y%80?'#1a3a32':'#294b40';d.fillRect(0,y,w,1)}
 d.font='normal 700 20px "Twentieth Century", sans-serif';d.fillStyle='#b0d8ab';d.fillText('RESTRICTED PLAN / '+p.sampleId,24,29,w-48);
 d.font='normal 400 17px "Twentieth Century", sans-serif';d.fillText('DBU '+p.dbuUm+' µm  ·  CONTACTS '+p.pads.length,24,55,w-48);
 for(const [kind,shapes]of [['outline',[{bounds:p.outline}]],['traces',p.traces],['pads',p.pads]]){if(!s.layer[kind])continue;d.fillStyle=kind==='traces'?'#79b58b':'#d8a95c';d.strokeStyle='#84a887';d.lineWidth=1;
  for(const m of shapes){const z=m.bounds,q=[X(z[0]),Y(z[3]),(z[2]-z[0])*k,(z[3]-z[1])*k];if(kind==='outline')d.strokeRect(...q);else{d.fillRect(...q);if(kind==='pads')d.fillText(m.id,q[0],q[1]-7,w-40)}}
 }
 const r=s.result;d.fillStyle=r?.findings.length?'#efa381':'#b7ddac';d.font='normal 700 18px "Twentieth Century", sans-serif';
 const text=!r?'CHECK NOT RUN':r.findings.length?'CHECK FINDINGS · '+r.findings.length:'CHECK PASS · '+r.spacingUm.toFixed(3)+' µm';d.fillText(text,24,h-54,w-48);
 d.font='normal 400 15px "Twentieth Century", sans-serif';d.fillText('ILLUSTRATIVE RECTANGULAR WITNESS / NOT A FABRICATION FILE VALIDATION',24,h-25,w-48);
}
export function createLayoutSession(api){
 let s=api.station(),serial=0,example='intact';
 return {get current(){return s},get serial(){return serial},get example(){return example},apply(kind,v){
  const next=api.act(s,kind,v);s=next;serial++;if(kind==='gap')example=v?'open':'intact';if(kind==='reset')example='intact';if(kind==='import')example=null;return s
 },exportLayout(){return api.gds(s.layout)},exportReport(){return s.result?JSON.stringify({layout:s.layout,check:s.result},null,2):null}}
}
export async function start(){
 // Native retirement must be armed before the asynchronous original source
 // module import. A departed document cannot acquire a late layout or rig.
 let bootRetired=false;
 const earlyDepart=e=>{if(e.isTrusted===true&&(e.target===window||e.target===document))bootRetired=true};
 window.addEventListener('pagehide',earlyDepart,true);let api;
 try{api=await window.cadPhysicalLayout}catch(e){window.removeEventListener('pagehide',earlyDepart,true);if(bootRetired)return;throw e}
 if(bootRetired){window.removeEventListener('pagehide',earlyDepart,true);return}
 const session=createLayoutSession(api),holder=$('viewport'),can=$('model'),map=$('map'),status=$('status'),partStatus=$('part-status'),assetSelect=$('asset'),partSelect=$('part');
 if(!holder||!can||!map||!status||!partStatus||!assetSelect||!partSelect){window.removeEventListener('pagehide',earlyDepart,true);throw Error('Current CAD source controls unavailable.');}
 let r=null,controls=null,gesture=null,cameraInput=null,removeInput=null,observer=null,themeObserver=null,active=null,enhanced=null,asset='enhanced',view='whole',chosen='desk',revision=0,epoch=0,fileEpoch=0,pressEpoch=0,loading=false,lost=false,glEpoch=0,departed=false,rendering=false,batch=false,last=null,pressed=null,releaseTimer=null;
 const cache=new Map(),scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.003,12),ray=new T.Raycaster();
 scene.userData.preserveBackdrop=true;scene.add(new T.HemisphereLight(0xfff2d6,0x9eaba2,2.2));const sun=new T.DirectionalLight(0xffedcf,2.3);sun.position.set(-1.5,3,3.2);scene.add(sun);const fill=new T.DirectionalLight(0xe5eff0,.8);fill.position.set(2,2,-3);scene.add(fill);
 const current=e=>e?.isConnected===true&&e.ownerDocument===document&&e.getRootNode()===document&&document.getElementById(e.id)===e;
 const native=e=>e.isTrusted===true&&current(e.currentTarget)&&!departed&&!document.hidden;
 const alive=()=>!departed&&current(can)&&current(holder)&&can.parentElement===holder;
 const nativeLost=()=>!!r&&r.getContext().isContextLost();
 const viewport=()=>{if(!alive()||document.hidden||lost||!r||nativeLost())return null;const b=can.getBoundingClientRect();if(![b.x,b.y,b.width,b.height].every(Number.isFinite)||Math.floor(b.width)<=0||Math.floor(b.height)<=0)return null;return {x:b.x,y:b.y,width:b.width,height:b.height,w:Math.floor(b.width),h:Math.floor(b.height)}};
 const fixed=v=>v&&can.width===v.w&&can.height===v.h&&r.getPixelRatio()===1&&camera.aspect===v.width/v.height;
 const equal=(a,b)=>a&&b&&a.width===b.width&&a.height===b.height&&a.w===b.w&&a.h===b.h;
 const matte=()=>{const v=getComputedStyle(document.documentElement).getPropertyValue('--viewer-bg').trim();return /^#[0-9a-f]{6}$/i.test(v)?v:document.documentElement.dataset.theme==='dark'?'#302f2d':'#e8dfce'};
 const sourceStatus=()=>asset==='enhanced'?'Original-design detailed console · live CRT and three source action keys · virtual dry inspection.':asset==='direct'?'Exact original metric Mk I preserved · passive reference only.':'Exact historical installed Palace asset preserved · passive reference only.';
 const state=()=>nativeState({active,asset,view,chosen,revision,layoutRevision:session.serial,loading,pressed});
 function updateButtons(){const ok=!!viewport()&&!!last&&!loading&&!!active;assetSelect.disabled=!ok;partSelect.disabled=!ok;for(const b of holder.parentElement.querySelectorAll('button[data-cad-view]'))b.disabled=!ok}
 function invalidate(){last=null;gesture?.clear();updateButtons()}
 function render(){
  if(rendering||batch||!active)return false;const v=viewport();if(!v){invalidate();return false}rendering=true;
  try{
   if(!equal(last,v)||!fixed(v)){last=null;if(can.width!==v.w||can.height!==v.h){r.setSize(v.width,v.height,false)}const p=viewPlan(view,v.width/v.height);if(!p){invalidate();return false}camera.aspect=v.width/v.height;camera.fov=p.fov;camera.updateProjectionMatrix()}
   scene.background=new T.Color(matte());const q=viewport();if(!equal(v,q)||!fixed(q)){invalidate();return false}r.render(scene,camera);
   const z=viewport();if(!equal(v,z)||!fixed(z)){invalidate();return false}last=z;updateButtons();return true
  }finally{rendering=false}
 }
 function setPose(name){const v=viewport(),p=v&&viewPlan(name,v.width/v.height);if(!p||!active)return false;view=name;revision++;cameraInput?.retire();last=null;batch=true;
  try{camera.position.set(...p.position);controls.target.set(...p.target);camera.aspect=v.width/v.height;camera.fov=p.fov;camera.updateProjectionMatrix();controls.update()}finally{batch=false}
  return render()
 }
 function selectPart(id,move){const p=active?.parts.find(t=>t.id===id);if(!p)return false;chosen=id;revision++;partSelect.value=id;partStatus.textContent=p.label+(asset==='enhanced'&&Object.hasOwn(ACTIONS,id)?' · linked source layout action on native physical tap.':' · passive physical inspection.');gesture?.clear();if(move)setPose(p.view);return true}
 function populate(){const ps=active.parts;partSelect.replaceChildren(...ps.map(p=>{const o=document.createElement('option');o.value=p.id;o.textContent=p.label;return o}));selectPart(ps[0].id,false)}
 function clearPressed(draw=false){pressEpoch++;if(releaseTimer!==null){clearTimeout(releaseTimer);releaseTimer=null}pressed=null;enhanced?.setPressed(null,false);if(draw)render()}
 let texture=null;
 function updatePlan(){paintPlan(map,session.current);if(texture)texture.needsUpdate=true;
  for(const [k,n]of [['pads','contacts'],['traces','routing'],['outline','outline']]){const b=$(k);b.textContent=(session.current.layer[k]?'Hide ':'Show ')+n;b.setAttribute('aria-pressed',String(session.current.layer[k]))}
  $('gap').textContent=session.example==='open'?'Restore intact example':'Replace with disconnected example';$('report').disabled=!session.current.result;
  const q=session.current.result;$('result').textContent=q?q.findings.length?q.findings.join(' '):'PASS · '+q.contactIds.join(' and ')+' connected · '+q.spacingDbu.toLocaleString('en-US')+' DBU / '+q.spacingUm.toFixed(3)+' µm spacing.':'Run the restricted design-rule and continuity check.';
  $('specimen').textContent=session.current.layout.sampleId+' · '+session.current.layout.dbuUm+' µm/DBU · source revision '+session.current.layout.revision+' · session change '+session.serial;
 }
 function apply(kind,v){if(departed||document.hidden)return false;try{session.apply(kind,v);fileEpoch++;updatePlan();$('layout-status').textContent=kind==='check'?'Current planar witness checked.':kind==='import'?'Restricted GDSII cell loaded into this session.':'Current layout display updated.';render();return true}catch(e){$('layout-status').textContent=e.message;return false}}
 function physicalHit(e,w){if(!viewport()||!active||loading||!last)return;camera.updateMatrixWorld(true);active.root.updateMatrixWorld(true);const b=w.box;ray.setFromCamera(new T.Vector2(2*(e.clientX-b.x)/b.width-1,1-2*(e.clientY-b.y)/b.height),camera);const h=frontmost(ray.intersectObject(active.root,true),active);if(!h||!selectPart(h.part,false))return;
  if(asset==='enhanced'&&h.action&&Object.hasOwn(ACTIONS,h.part)){if(!viewport()||loading||!last||nativeLost())return;clearPressed();pressed=h.part;enhanced.setPressed(pressed,true);if(!apply(...h.action)){clearPressed(true);return}const token=++pressEpoch,root=active.root;releaseTimer=setTimeout(()=>{releaseTimer=null;if(token!==pressEpoch||departed||active?.root!==root)return;clearPressed(true)},130)}
  else render()
 }
 const assetPromise=new Map();
 async function source(name){if(name==='enhanced')return enhanced;if(cache.has(name))return cache.get(name);if(!assetPromise.has(name))assetPromise.set(name,(async()=>{const bytes=await verifiedOriginal(name),g=await new GLTFLoader().parseAsync(bytes,'');const record=originalRecord(g,name);if(departed)throw Error('Document retired');cache.set(name,record);return record})().catch(e=>{assetPromise.delete(name);throw e}));return assetPromise.get(name)}
 async function setAsset(name){if(!['enhanced','direct','history'].includes(name)||name===asset||!viewport()||loading||!active)return;const token=++epoch;loading=true;clearPressed();cameraInput?.retire();assetSelect.value=asset;updateButtons();status.textContent='Verifying exact original source bytes…';
  try{const record=await source(name);if(token!==epoch||departed||document.hidden||nativeLost()||!viewport())return;
   batch=true;try{scene.remove(active.root);active=record;asset=name;scene.add(active.root);assetSelect.value=asset;view='whole';revision++;last=null;populate();loading=false}finally{batch=false}
   setPose('whole');status.textContent=sourceStatus()
  }catch(e){if(token===epoch&&!departed)status.textContent='Exact source unavailable; retained previous source. '+e.message}
  finally{if(token===epoch&&!departed){loading=false;assetSelect.value=asset;render();updateButtons()}}
 }
 function held(message){epoch++;loading=false;assetSelect.value=asset;clearPressed();cameraInput?.retire();invalidate();status.textContent=message}
 function reject(e){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}
 function onLost(e){if(!e.isTrusted||e.target!==can||!alive()||!r||!nativeLost()){reject(e);return}e.preventDefault();glEpoch++;lost=true;held('Graphics held · layout panel remains available.')}
 function onRestore(e){if(!e.isTrusted||e.target!==can||!alive()||!lost||!r||nativeLost()){reject(e);return}const token=++glEpoch;setTimeout(()=>{if(token!==glEpoch||departed||!alive()||nativeLost())return;lost=false;last=null;if(!document.hidden){render();status.textContent=sourceStatus()}},0)}
 function visibility(e){if(!e.isTrusted||e.target!==document||departed)return;if(document.hidden)held('Document hidden · physical inspection parked.');else if(!lost&&!nativeLost()){render();status.textContent=sourceStatus()}}
 function retireDocument(){if(departed)return;departed=true;epoch++;fileEpoch++;clearPressed();cameraInput?.dispose();gesture?.dispose();removeInput?.();controls?.dispose();observer?.disconnect();themeObserver?.disconnect();can.removeEventListener('webglcontextlost',onLost,true);can.removeEventListener('webglcontextrestored',onRestore,true);document.removeEventListener('visibilitychange',visibility,true);window.removeEventListener('pagehide',depart,true);r?.dispose();last=null}
 function depart(e){if(e.isTrusted===true&&(e.target===window||e.target===document))retireDocument()}
 window.addEventListener('pagehide',depart,true);window.removeEventListener('pagehide',earlyDepart,true);if(bootRetired){retireDocument();return}
 document.addEventListener('visibilitychange',visibility,true);
 for(const k of ['pads','traces','outline'])$(k).addEventListener('click',e=>{if(native(e))apply('layer',k)});
 $('check').addEventListener('click',e=>{if(native(e))apply('check')});$('reset').addEventListener('click',e=>{if(native(e))apply('reset')});$('gap').addEventListener('click',e=>{if(native(e))apply('gap',session.example!=='open')});
 const file=$('file');file.addEventListener('click',e=>{if(native(e))fileEpoch++});file.addEventListener('cancel',e=>{if(native(e))fileEpoch++});
 file.addEventListener('change',async e=>{if(!native(e))return;const token=++fileEpoch,f=e.currentTarget.files?.[0];if(!f)return;let admitted=false;try{if(f.size>262144)throw Error('Restricted GDSII importer: maximum 256 KiB.');const b=new Uint8Array(await f.arrayBuffer());if(token!==fileEpoch||departed||document.hidden||!current(file))return;admitted=apply('import',b)}catch(ex){if(token===fileEpoch&&!departed)$('layout-status').textContent=ex.message}finally{if((token===fileEpoch||(admitted&&token+1===fileEpoch))&&current(file)&&file.files?.[0]===f)file.value=''}});
 function save(data,name,type){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
 $('export').addEventListener('click',e=>{if(native(e))save(session.exportLayout(),session.current.layout.sampleId+'.gds','application/octet-stream')});
 $('report').addEventListener('click',e=>{if(native(e)){const t=session.exportReport();if(t!==null)save(t,session.current.layout.sampleId+'-check.json','application/json')}});
 updatePlan();
 can.addEventListener('webglcontextlost',onLost,true);can.addEventListener('webglcontextrestored',onRestore,true);
 try{
  await document.fonts.load('normal 700 20px "Twentieth Century"','RESTRICTED PLAN');await document.fonts.ready;if(departed||!alive())return;
  r=new T.WebGLRenderer({canvas:can,antialias:true});r.setPixelRatio(1);removeInput=guardCanvasPointers(can);controls=new OrbitControls(camera,can);controls.minDistance=.20;controls.maxDistance=8;
  const witness=()=>{const b=viewport();if(!b||!last||loading||!equal(last,b)||!fixed(b)||!active)return null;camera.updateMatrixWorld(true);return {box:{x:b.x,y:b.y,width:b.width,height:b.height},matrix:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),...state()}};
  gesture=createGesture(can,witness,physicalHit,()=>!loading&&!!viewport()&&!!last);
  cameraInput=bindNativeOrbitPointers(controls,can,gesture.clear,()=>!loading&&!!viewport());gesture.install();controls.addEventListener('change',render);
  camera.position.set(...VIEWS.whole.position);controls.target.set(...VIEWS.whole.target);controls.update();
  texture=new T.CanvasTexture(map);texture.colorSpace=T.SRGBColorSpace;
  enhanced=createPhysicalConsole({screenTexture:texture});enhanced.parts=enhanced.parts.slice();active=enhanced;cache.set('enhanced',enhanced);scene.add(active.root);populate();
  assetSelect.addEventListener('change',e=>{if(native(e)){const target=e.currentTarget.value;if(target!==asset)setAsset(target)}});
  partSelect.addEventListener('change',e=>{if(native(e)&&!loading&&viewport())selectPart(e.currentTarget.value,true)});
  for(const b of holder.parentElement.querySelectorAll('button[data-cad-view]'))b.addEventListener('click',e=>{if(native(e)&&!loading)setPose(e.currentTarget.dataset.cadView)});
  observer=new ResizeObserver(()=>{cameraInput?.retire();last=null;if(!render())updateButtons()});observer.observe(can);
  themeObserver=new MutationObserver(()=>render());themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  setPose('whole');status.textContent=sourceStatus();updatePlan();render()
 }catch(e){status.textContent='3D inspection unavailable; the independent restricted layout panel remains available. '+e.message;assetSelect.disabled=partSelect.disabled=true;for(const b of holder.parentElement.querySelectorAll('button[data-cad-view]'))b.disabled=true}
}
if(typeof document!=='undefined')start().catch(e=>{const s=$('status');if(s)s.textContent=e.message});

