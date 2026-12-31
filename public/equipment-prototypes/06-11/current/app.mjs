import * as T from '../../../vendor/three/three.module.js';
import {OrbitControls} from '../../../vendor/three/OrbitControls.js';
import {KEY,FIXTURE,LIMIT,MAX_BYTES,createCodec,encodeUnits,canonicalUTF8,createCustody} from './session.mjs';
import {ASSETS as ORIGINAL,SOLVER,decodeAsset} from './original-model.mjs';
const SOURCES=Object.freeze({model:ORIGINAL.direct,history:ORIGINAL.history,solver:SOLVER,drawing:{path:'/equipment/06-11/exhibit.json',bytes:508,sha256:'7ef43fd2c99fd20d43d6c2b0ec62de5e0d6ceb54999e5dd7d53c9a8822257354'},example:{path:'/equipment/06-11/example-projection.json',bytes:825,sha256:'2aea465f38292c25d12cb4227782648885175a8dc5487e27bd573fee901ce947'},interaction:{path:'/equipment/06-11/interaction.json',bytes:650,sha256:'eb6db9030db8d052fc08fe01f20494e272c141eff72e6275d9df14595b4c457d'}});
import {ASSETS,VIEWS,buildRig,fixedView} from './rig.mjs';
import {trustedAt,sourceStorageEvent,nativeLoss,installOuterRender,deferredTheme,verifiedBytes,guardCanvasPointers,bindNativeOrbitPointers,pointerCanvasPoint,bindGestureDeparture,metricViewport} from './pointer.mjs';

import {renderPlates} from './charts.mjs';
import {STEPS,NAMES} from './thermal.mjs';
const ids=['fixture','drawing-view','near','far','ratio','thermal-step','thermal-capacity','sequence','source','field','lease-label','feature',...['weak','strong'].flatMap(k=>[...NAMES,'mean','spread','energy','injected','residual'].map(n=>k+'-'+n))];
const pointerTypes=['mouse','pen','touch'],fmt=x=>Number.isFinite(x)?Number(x.toPrecision(7)).toString():'—';
const allActions=['next','reset','advance','rewind','seal'];
export async function startOF12G(){
 const root=document.getElementById('of12g-custody');if(!root)return;
 const $=id=>root.querySelector('#of12g-'+id),canvas=$('model'),dialog=$('consent'),file=$('file'),host=$('host'),raster=$('raster'),tile=$('tile'),trace=$('trace'),plaque=$('plaque');
 const allControls=()=>root.querySelectorAll('button,input,select');
 let storage,session,storageDenied=false;try{storage=window.localStorage}catch{storageDenied=true}try{session=window.sessionStorage}catch{}
 let held=false,release=null,terminal=false,sourceOK=false,context=null,renderer=null,scene=null,camera=null,orbit=null,rig=null,codec=null;
 let pending=null,forensic=null,choice=null,arm=null,fileEpoch=0,down=null,observer=null,queue=null,resizeObserver=null,layoutObserver=null,lostObserved=false;
 let retireOrbit=()=>{},retireLayout=()=>{},retireDeparture=()=>{},asset='direct',view='whole',viewEpoch=0,baseWidth=1.9,minimumHeight=1.25,fieldWidth=1.9,selection=null,lastViewport=null,appliedPalette=null,cameraReady=false,poseReady=false,leaseStatus='Native writer not held.',feature='Select a visible original source surface.';
 function releaseWriter(){held=false;const r=release;release=null;r?.()}
 function retireGesture(){down=null;viewEpoch++}
 function clearSelection(){selection=null;plaque.hidden=true;plaque.textContent=''}
 function hide(message,phase='unknown'){
  $('chart').hidden=true;$('chart').setAttribute('aria-hidden','true');try{for(const c of [raster,tile,trace])c.replaceChildren()}catch{}
  clearSelection();canvas.hidden=true;canvas.setAttribute('hidden','');canvas.setAttribute('aria-hidden','true');delete canvas.dataset.ready;
  if(rig)rig.root.visible=false;if(orbit)orbit.enabled=false;lastViewport=null;cameraReady=false;
  root.dataset.phase=phase;root.dataset.authority='false';root.dataset.graphics='false';root.dataset.viewport='parked';delete root.dataset.asset;delete root.dataset.view;
  for(const k of ids)$(k).textContent='—';for(const b of allControls())b.disabled=true;
  $('status').textContent=message;feature='Select a visible original source surface.';retireGesture();
  if(dialog.open)dialog.close();pending=choice=arm=null;fileEpoch++;file.value='';
 }
 function withdraw(message){
  if(terminal)return;terminal=true;queue?.retire();observer?.disconnect();layoutObserver?.disconnect();resizeObserver?.disconnect();retireLayout();retireDeparture();releaseWriter();
  try{retireOrbit()}catch{}forensic=null;hide(message);try{renderer?.dispose()}catch{}
 }
 const auth=createCustody({storage,holds:()=>held&&!terminal,onWithdraw:withdraw});
 function fail(message){auth.withdraw(message);if(!terminal)withdraw(message)}
 function checkContext(){
  if(terminal||!sourceOK||!context||!renderer)return false;
  try{if(!canvas.isConnected||canvas.ownerDocument!==document||context.canvas!==canvas||renderer.domElement!==canvas||renderer.getContext()!==context){fail('Current renderer identity unavailable. Reopen explicitly.');return false}
   if(context.isContextLost()){fail('Graphics unavailable. Reopen for exact saved geometry custody.');return false}
  }catch{fail('Graphics unavailable. Reopen explicitly.');return false}return true;
 }
 function gate(token=null,write=false,valid=true){if(terminal||!sourceOK||!checkContext())return null;const a=auth.current();if(!a.known||valid&&!a.valid||write&&!a.authority||token&&!auth.same(token,write))return null;return a}
 function trusted(e,target,write=false,valid=true){return trustedAt(e,target)&&e.target===target&&!pending?gate(null,write,valid):null}
 function say(s){if(!terminal)$('status').textContent=s}
 retireDeparture=bindGestureDeparture(window,document,()=>{if(down)retireGesture()});
 // Captured actual storage identities and trusted current lifecycle registered
 // synchronously before first source await. Never reacquire the accessor.
 window.addEventListener('storage',e=>{if(trustedAt(e,window))auth.relevant(sourceStorageEvent(e,storage,session))},true);
 window.addEventListener('pagehide',e=>{if(trustedAt(e,window)&&(e.target===window||e.target===document))fail('Page closed. Reopen the exact saved geometry custody.')},true);
 window.addEventListener('pageshow',e=>{if(trustedAt(e,window)&&(e.target===window||e.target===document)&&e.persisted===true){if(!terminal)fail('History restored. Reopen the exact saved geometry custody.');else hide('History restored. Reopen the exact saved geometry custody.')}},true);
 canvas.addEventListener('webglcontextlost',e=>{if(!nativeLoss(canvas,context,e)){e.stopImmediatePropagation();return}e.preventDefault();lostObserved=true;fail('Trusted native context loss. Saved inert custody was not rewritten.')},true);
 canvas.addEventListener('webglcontextrestored',e=>{if(!trustedAt(e,canvas)||e.target!==canvas||!lostObserved||context?.isContextLost()!==false){e.stopImmediatePropagation();return}$('status').textContent='Native context restored. This page remains withdrawn; reopen explicitly.'},true);
 function show(){canvas.hidden=false;canvas.removeAttribute('hidden');canvas.removeAttribute('aria-hidden')}
 function draw(){if(gate()&&!canvas.hidden&&rig.root.visible&&syncViewport()){renderer.render(scene,camera);updatePlaque()}}
 function updatePlaque(){
  plaque.hidden=true;if(!selection||!gate()||pending||selection.asset!==asset||!readyViewport())return;
  const o=(asset==='direct'?rig.direct:rig.historical).meshes.find(m=>m.uuid===selection.sourceUUID);if(!o)return;
  camera.updateMatrixWorld(true);rig.root.updateMatrixWorld(true);const p=selection.local.clone().applyMatrix4(o.matrixWorld),q=p.clone().project(camera),b=host.getBoundingClientRect();
  if(![q.x,q.y,q.z,b.width,b.height].every(Number.isFinite)||Math.max(Math.abs(q.x),Math.abs(q.y),Math.abs(q.z))>1||b.width<=0||b.height<=0)return;
  const ray=new T.Raycaster();ray.setFromCamera(q,camera);const h=rig.nearest(ray);
  if(!h||h.sourceUUID!==selection.sourceUUID||new T.Vector3(...h.world).distanceTo(p)>1e-6||!gate())return;
  plaque.textContent=selection.label;plaque.hidden=false;
  const x=(q.x+1)*b.width/2,y=(1-q.y)*b.height/2,w=plaque.offsetWidth,t=plaque.offsetHeight;
  plaque.style.left=Math.max(4,Math.min(b.width-w-4,x-w/2))+'px';plaque.style.top=Math.max(4,Math.min(b.height-t-4,y-t-7))+'px';
 }
 function setSelection(h){
  const o=(asset==='direct'?rig.direct:rig.historical).meshes.find(m=>m.uuid===h.sourceUUID);if(!o)return;
  selection={asset:h.asset,sourceUUID:h.sourceUUID,label:h.label,local:o.worldToLocal(new T.Vector3(...h.world))};
 }
 const viewportKey=b=>[b.width,b.height,b.clientWidth,b.clientHeight],sameViewport=b=>!!lastViewport&&viewportKey(b).every((v,i)=>Object.is(v,lastViewport[i]));
 function backingMatches(b){const dpr=renderer.getPixelRatio();return Number.isFinite(dpr)&&dpr>0&&canvas.width===Math.floor(b.clientWidth*dpr)&&canvas.height===Math.floor(b.clientHeight*dpr)}
 function readyViewport(){if(canvas.hidden||!cameraReady)return null;const b=metricViewport(host,canvas);return b&&sameViewport(b)&&backingMatches(b)?b:null}
 function parkViewport(){if(lastViewport||down)retireGesture();lastViewport=null;cameraReady=false;delete canvas.dataset.ready;canvas.setAttribute('aria-hidden','true');plaque.hidden=true;root.dataset.viewport='parked';$('field').textContent='Viewport unavailable; model not rendered.'}
 function cameraProjection(b){if(!b)return false;const aspect=b.aspect;fieldWidth=Math.max(baseWidth,minimumHeight*aspect);camera.left=-fieldWidth/2;camera.right=fieldWidth/2;camera.top=fieldWidth/aspect/2;camera.bottom=-fieldWidth/aspect/2;camera.updateProjectionMatrix();return true}
 // Only prepare a real positive viewport. A collapsed ancestor invalidates the
 // backing/projection witness even if canvas.hidden is false. No journal writes.
 function syncViewport(){
  try{
   const b=metricViewport(host,canvas);if(!b){parkViewport();return null}
   const changed=!sameViewport(b)||!backingMatches(b),projectionChanged=changed||!cameraReady;if(changed){retireGesture();renderer.setSize(b.clientWidth,b.clientHeight,false)}
   if(projectionChanged)cameraReady=cameraProjection(b);
   if(!cameraReady||!backingMatches(b)){parkViewport();return null}
   lastViewport=viewportKey(b);if(!canvas.hidden){canvas.dataset.ready='true';canvas.removeAttribute('aria-hidden');root.dataset.viewport='ready';$('field').textContent=fmt(fieldWidth*1e3)+' mm common viewport field · '+fmt(fieldWidth*1e3/camera.zoom)+' mm current documentary field';if(projectionChanged)updatePlaque()}return b
  }catch{parkViewport();fail('Original source viewport unavailable.');return null}
 }
 function admitRender(s,c){return s===scene&&c===camera&&!!gate()&&!canvas.hidden&&rig.root.visible&&!!syncViewport()&&!!gate()}
 function resize(){if(terminal)return;try{layoutChanged();if(!gate(null,false,false))return;const wasReady=readyViewport();if(syncViewport()&&!canvas.hidden&&!wasReady)draw()}catch{fail('Original source viewport unavailable.')}}
 function setCamera(a,name=asset,preset=view){
  if(!gate(a))return;retireGesture();clearSelection();feature='Select a visible original source surface.';
  try{asset=name;view=preset;rig.selectAsset(asset);const f=fixedView(asset,view);baseWidth=f.width;minimumHeight=f.height;fieldWidth=baseWidth;camera.near=f.near;camera.far=f.far;camera.zoom=1;
   camera.position.fromArray(f.eye);orbit.target.fromArray(f.target);orbit.minZoom=.5;orbit.maxZoom=10;poseReady=true;cameraReady=false;syncViewport();orbit.update();draw()
  }catch{fail('Fixed original source view unavailable. Reopen explicitly.')}
 }
 function renderDrawings(a,r){
  if(!gate(a))return false;renderPlates({projection:raster,network:tile,trace},r,document.documentElement.dataset.theme==='dark');return !!gate(a)
 }
 function configure(a){
  if(!gate(a,false,false))return;
  if(!a.valid){hide('Readable corrupt virtual journal. Download exact code units, then explicitly repair.','corrupt');if(!gate(a,false,false))return;root.dataset.graphics='true';$('download').disabled=typeof a.raw!=='string';$('repair').disabled=!a.authority||forensic!==a.raw;return}
  const s=a.state;
  try{if(!gate(a))return;const r=codec.report(s);
   if(!poseReady)setCamera(a,asset,view);if(!gate(a))return;rig.root.visible=true;show();orbit.enabled=true;$('chart').hidden=false;$('chart').removeAttribute('aria-hidden');
   root.dataset.phase=s.sealed?'sealed':'ready';root.dataset.authority=String(a.authority);root.dataset.graphics='true';root.dataset.asset=asset;root.dataset.view=view;
   if(!renderDrawings(a,r))return;
   $('fixture').textContent=FIXTURE;$('sequence').textContent=s.sequence+' / '+LIMIT+(s.sealed?' · sealed':'');
   $('drawing-view').textContent=r.original.viewId;$('near').textContent=r.original.cards[0].displaySizeMm.join(' × ')+' synthetic mm';$('far').textContent=r.original.cards[1].displaySizeMm.join(' × ')+' synthetic mm';$('ratio').textContent=fmt(r.original.nearToFarWidthRatio)+' : 1';
   $('thermal-step').textContent=String(s.step)+' / '+STEPS;$('thermal-capacity').textContent=String(s.capacity)+' : 1 (dimensionless)';
   for(const t of r.thermal.comparison){const k=t.mode,q=t.current;NAMES.forEach((n,i)=>$(k+'-'+n).textContent=q.values[i].toFixed(6));for(const [id,value]of [['mean',q.zoneMean],['spread',q.zoneSpread],['energy',q.energy],['injected',q.injected],['residual',q.residual]])$(k+'-'+id).textContent=fmt(value)}
   $('source').textContent=asset==='direct'?'Exact direct closed cabinet and detached projection stand.':'Distinct installed historical closed cabinet, no actions.';
   $('field').textContent=fmt(fieldWidth*1e3)+' mm common viewport field · '+fmt(fieldWidth*1e3/camera.zoom)+' mm current documentary field';$('lease-label').textContent=a.authority?'Exclusive virtual writer':'Read-only virtual inspection';
   $('step').value=String(s.step);$('capacity').value=String(s.capacity);
   for(const id of ['step','capacity',...allActions])$(id).disabled=!a.authority||s.sealed||!!pending||s.sequence>=LIMIT-1&&id!=='seal'||id==='advance'&&s.step===STEPS||id==='rewind'&&s.step===0;
   for(const c of root.querySelectorAll('[data-of12g-asset]')){c.disabled=!!pending;c.setAttribute('aria-pressed',String(c.dataset.of12gAsset===asset))}
   for(const c of root.querySelectorAll('[data-of12g-view]')){c.disabled=!!pending||asset==='history'&&c.dataset.of12gView==='detached';c.setAttribute('aria-pressed',String(c.dataset.of12gView===view))}
   $('download').disabled=!!pending;$('report').disabled=!!pending;$('repair').disabled=true;file.disabled=!!pending||!a.authority;
   if(!gate(a))return;say((s.sealed?'Virtual projection-exchange journal sealed.':'Independent projection and normalized exchange; no equipment operation.')+' '+(a.authority?'Exclusive virtual custody.':leaseStatus));draw()
  }catch{fail('Verified independent geometry unavailable. Reopen explicitly.')}
 }
 function refresh(){const a=gate(null,false,false);if(a)configure(a)}
 function act(action,value,a){if(!a||!gate(a,true)||pending)return;retireGesture();const r=auth.apply({action,value},a);if(!r.ok){if(!terminal){refresh();say(r.message)}return}refresh()}
 function download(data,name,mime){const url=URL.createObjectURL(new Blob([data],{type:mime})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 $('download').addEventListener('click',e=>{const a=trusted(e,$('download'),false,false);if(!a||!gate(a,false,false))return;
  if(a.valid)download(new TextEncoder().encode(a.raw??codec.blankRaw()),'06-11-projection-exchange-journal.json','application/json');
  else if(typeof a.raw==='string'){download(encodeUnits(a.raw),'06-11-unvalidated-exact.utf16le','application/octet-stream');if(gate(a,false,false)){forensic=a.raw;refresh()}}
 });
 function showConsent(kind,record,token){if(pending||!gate(token,true,kind!=='repair'))return;pending={kind,record,token};retireGesture();plaque.hidden=true;$('consent-text').textContent=kind==='repair'?'Replace the exact readable corrupt record with a fresh virtual projection-exchange journal?':'Replace the current exact virtual projection-exchange journal with this verified input record?';dialog.showModal();for(const b of allControls())b.disabled=b!==$('cancel')&&b!==$('affirm')}
 $('cancel').addEventListener('click',e=>{if(!trustedAt(e,$('cancel'))||e.target!==$('cancel')||!pending)return;pending=null;dialog.close();refresh()});
 dialog.addEventListener('cancel',e=>{if(!trustedAt(e,dialog)||e.target!==dialog||!pending)return;e.preventDefault();pending=null;dialog.close();refresh()});
 $('affirm').addEventListener('click',e=>{
  if(!trustedAt(e,$('affirm'))||e.target!==$('affirm')||!pending)return;const p=pending;pending=null;dialog.close();
  if(!gate(p.token,true,p.kind!=='repair')){if(!terminal){refresh();say('Stale consent refused.')}return}
  try{codec.report(codec.parseRaw(p.record).state)}catch{if(!terminal){refresh();say('Invalid virtual projection-exchange record.')}return}
  if(!gate(p.token,true,p.kind!=='repair'))return;const r=auth.replace(p.record,p.token,{repair:p.kind==='repair',forensic});forensic=null;if(r.ok)refresh();else if(!terminal){refresh();say(r.message)}
 });
 $('repair').addEventListener('click',e=>{const a=trusted(e,$('repair'),true,false);if(a&&!a.valid&&forensic===a.raw)showConsent('repair',codec.blankRaw(),a)});
 file.addEventListener('click',e=>{if(!trustedAt(e,file)||e.target!==file)return;fileEpoch++;choice=trusted(e,file,true);arm=null});
 file.addEventListener('input',e=>{if(!trustedAt(e,file)||e.target!==file)return;const a=choice&&gate(choice,true)&&file.files?.length===1?choice:null;arm=a?{a,file:file.files[0],epoch:fileEpoch}:null});
 file.addEventListener('cancel',e=>{if(!trustedAt(e,file)||e.target!==file)return;fileEpoch++;arm=choice=null;file.value=''});
 file.addEventListener('change',async e=>{if(!trustedAt(e,file)||e.target!==file)return;const p=arm;arm=choice=null;
  const selected=()=>!!p&&p.epoch===fileEpoch&&file.files?.length===1&&file.files[0]===p.file;
  const active=()=>selected()&&!pending&&!!gate(p.a,true);
  if(!active())return;
  try{if(!p.file.size||p.file.size>MAX_BYTES)throw Error('Virtual projection-exchange journal file size invalid');const bytes=new Uint8Array(await p.file.arrayBuffer());if(!active())return;const raw=canonicalUTF8(bytes),parsed=codec.parseRaw(raw);codec.report(parsed.state);if(!active())return;if(raw===(p.a.raw??codec.blankRaw())){refresh();say('Identical current journal; no replacement.');return}showConsent('import',raw,p.a)}catch(e){if(!terminal&&active()){refresh();say('Import refused: '+e.message)}}finally{if(selected())file.value=''}
 });
 $('report').addEventListener('click',e=>{const a=trusted(e,$('report'));if(!a)return;try{const r=codec.report(a.state);if(!gate(a))return;download(JSON.stringify(r,null,2)+'\n','06-11-independent-projection-exchange-diagnostic.json','application/json')}catch{if(!terminal)say('Independent projection-exchange diagnostic unavailable.')}});
 for(const [id,values]of [['step',Array.from({length:STEPS+1},(_,i)=>String(i))],['capacity',['1','4']]]){const c=$(id);c.addEventListener('change',e=>{const a=trusted(e,c,true);if(a&&values.includes(c.value))act(id,Number(c.value),a)})}
 for(const id of allActions){const c=$(id);c.addEventListener('click',e=>act(id,null,trusted(e,c,true)))}
 for(const c of root.querySelectorAll('[data-of12g-asset]'))c.addEventListener('click',e=>{const a=trusted(e,c);if(a&&ASSETS.includes(c.dataset.of12gAsset)){setCamera(a,c.dataset.of12gAsset,'whole');refresh()}});
 for(const c of root.querySelectorAll('[data-of12g-view]'))c.addEventListener('click',e=>{const a=trusted(e,c);if(a&&VIEWS.includes(c.dataset.of12gView)&&!(asset==='history'&&c.dataset.of12gView==='detached')){setCamera(a,asset,c.dataset.of12gView);refresh()}});
 const rectArray=b=>[b.left,b.top,b.right,b.bottom,b.width,b.height],sameRect=(a,b)=>rectArray(b).every((v,i)=>v===a[i]);
 function projectionWitness(){camera?.updateMatrixWorld(true);const m=camera?.projectionMatrix?.elements,p=camera?.matrixWorld?.elements,z=camera?.zoom,w=canvas.width,h=canvas.height;if(!Array.isArray(m)||m.length!==16||!m.every(Number.isFinite)||!Array.isArray(p)||p.length!==16||!p.every(Number.isFinite)||!Number.isFinite(z)||z<=0||!Number.isSafeInteger(w)||w<=0||!Number.isSafeInteger(h)||h<=0)return null;return [z,w,h,...m,...p]}
 const sameProjection=(a,b)=>!!a&&!!b&&a.length===35&&b.length===35&&a.every((v,i)=>Object.is(v,b[i]));
 function retireProjection(){if(down&&!sameProjection(down.projection,projectionWitness()))retireGesture()}
 const orbitChanged=()=>{retireProjection();draw()};
 const own=e=>trustedAt(e,canvas)&&e.target===canvas&&canvas.ownerDocument===document&&canvas.isConnected&&pointerTypes.includes(e.pointerType)&&Number.isInteger(e.pointerId)&&e.pointerId>=0;
 const sameGesture=e=>own(e)&&down&&e.pointerId===down.id&&e.pointerType===down.type;
 function hit(e,b){camera.updateMatrixWorld(true);rig.root.updateMatrixWorld(true);const ray=new T.Raycaster();ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},camera);return rig.nearest(ray)}
 function sameHit(a,b){return !!a&&!!b&&a.asset===b.asset&&a.sourceUUID===b.sourceUUID&&a.nodeIndex===b.nodeIndex&&a.primitive===b.primitive&&a.action===b.action&&a.value===b.value}
 canvas.addEventListener('pointerdown',e=>{if(!own(e))return;if(down&&(e.pointerId!==down.id||e.pointerType!==down.type)){retireGesture();return}down=null;const b=pointerCanvasPoint(e,canvas,document);if(!b||!readyViewport())return;if(e.isPrimary!==true||e.button!==0||e.buttons!==1)return;const projection=projectionWitness();if(!projection)return;const a=trusted(e,canvas);if(!a)return;try{const h=hit(e,b);if(h)down={a,id:e.pointerId,type:e.pointerType,x:e.clientX,y:e.clientY,rect:rectArray(b),epoch:viewEpoch,asset,view,projection,hit:h}}catch{fail('Original source selection unavailable. Reopen explicitly.')}});
 const invalidHeldMask=e=>e.pointerType!=='touch'&&e.buttons!==1;
 const retireUnheld=e=>{if(down&&e.pointerId===down.id&&e.pointerType===down.type)down=null};
 canvas.addEventListener('pointermove',e=>{if(sameGesture(e)&&(invalidHeldMask(e)||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY)||Math.hypot(down.x-e.clientX,down.y-e.clientY)>5))down=null});
 const retireMatching=e=>{if(sameGesture(e))down=null};
 canvas.addEventListener('pointercancel',retireMatching);canvas.addEventListener('lostpointercapture',retireMatching);
 canvas.addEventListener('wheel',e=>{if(trustedAt(e,canvas)&&e.target===canvas&&down)retireGesture()},{capture:true,passive:true});
 canvas.addEventListener('pointerup',e=>{if(!sameGesture(e))return;const d=down;down=null;const b=pointerCanvasPoint(e,canvas,document);
  if(!b||!readyViewport()||!sameRect(d.rect,b)||!sameProjection(d.projection,projectionWitness())||d.epoch!==viewEpoch||d.asset!==asset||d.view!==view||e.isPrimary!==true||e.button!==0||e.buttons!==0||Math.hypot(d.x-e.clientX,d.y-e.clientY)>5)return;
  if(!gate(d.a))return;try{const h=hit(e,b);if(!sameHit(h,d.hit)||!gate(d.a))return;setSelection(h);feature=h.label+' · original '+(h.asset==='history'?'historical passive surface':'documentary source primitive')+'.';$('feature').textContent=feature;if(h.action&&gate(d.a,true))act(h.action,h.value,d.a);else draw()}catch{fail('Original source selection unavailable. Reopen explicitly.')}
 });
 // A source gesture is never admitted outside its exact canvas. Native doc
 // events invalidate matching pending input before the vendor can update it.
 const docGuard=e=>{const d=down;if(!d||e.isTrusted!==true||e.currentTarget!==document||e.pointerId!==d.id||e.pointerType!==d.type)return;
  if(e.target!==canvas||e.type==='pointermove'&&(invalidHeldMask(e)||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY)||Math.hypot(d.x-e.clientX,d.y-e.clientY)>5)||e.type==='pointercancel')down=null};
 for(const type of ['pointermove','pointerup','pointercancel'])document.addEventListener(type,docGuard,true);
 const removeDocGuard=()=>{for(const type of ['pointermove','pointerup','pointercancel'])document.removeEventListener(type,docGuard,true)};retireLayout=removeDocGuard;
 hide('Verifying exact original OF-12G source, independent optical projection and normalized exchange and distinct historical geometry…','loading');
 if(storageDenied){fail('Storage unreadable; reopen for a fresh projection-exchange record.');return}
 const initial=auth.begin();if(!initial.known||terminal)return;
 const bootCurrent=()=>!terminal&&auth.same(initial,false);
 try{
  const b={};for(const [k,v]of Object.entries(SOURCES)){b[k]=new Uint8Array(await verifiedBytes(v.path,v.bytes,v.sha256,undefined,bootCurrent));if(!bootCurrent())return}
  const url=URL.createObjectURL(new Blob([b.solver],{type:'text/javascript'}));let solver;try{solver=await import(url)}finally{URL.revokeObjectURL(url)}
   if(!bootCurrent())return;const decoder=new TextDecoder('utf-8',{fatal:true}),interaction=JSON.parse(decoder.decode(b.interaction));
   if(interaction.equipmentId!=='06-11'||interaction.ports.length!==0||interaction.actions.length!==1||interaction.actions[0].action!=='next'||interaction.actions[0].node!=='detached_projection_panel')throw Error('Original projection action manifest differs');
   codec=createCodec(solver,JSON.parse(decoder.decode(b.drawing)),JSON.parse(decoder.decode(b.example)),Object.fromEntries(Object.entries(SOURCES).map(([k,v])=>[k,v.sha256])));
   const digest=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(v=>v.toString(16).padStart(2,'0')).join(''),inflate=async b=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
   const direct=await decodeAsset('direct',b.model,digest,inflate);if(!bootCurrent())return;
   const history=await decodeAsset('history',b.history,digest,inflate);if(!bootCurrent())return;
   rig=buildRig(T,direct,history,[]);rig.root.visible=false;auth.bind(codec,initial);if(!bootCurrent())return;

  context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});if(!context||context.isContextLost()||!bootCurrent())throw Error('Native graphics unavailable');
  renderer=Reflect.construct(T.WebGLRenderer,[{canvas,context,alpha:false,antialias:true}]);if(terminal||context.isContextLost()){try{renderer.dispose()}catch{}throw Error('Native graphics retired during renderer construction')};renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;
  scene=new T.Scene();camera=new T.OrthographicCamera(-.95,.95,.625,-.625,.0001,20);scene.add(new T.HemisphereLight(0xffffff,0x687674,2.8));const sun=new T.DirectionalLight(0xffffff,3);sun.position.set(.44,.74,.88);const fill=new T.DirectionalLight(0xffffff,.8);fill.position.set(-.46,.35,-.60);scene.add(sun,fill,rig.root);
  if(context.isContextLost()||!bootCurrent())throw Error('Native graphics unavailable before source attachment');if(!window.BTSViewer?.attach)throw Error('Shared viewer unavailable');
  window.BTSViewer.attach(renderer);if(terminal||context.isContextLost())throw Error('Native graphics retired during source attachment');installOuterRender(renderer,admitRender,()=>fail('Original source rendering unavailable. Reopen explicitly.'));
  const removeGuard=guardCanvasPointers(canvas);retireOrbit=removeGuard;orbit=new OrbitControls(camera,canvas);const disposeOrbit=bindNativeOrbitPointers(orbit,canvas,retireUnheld);retireOrbit=()=>{orbit.enabled=false;try{disposeOrbit()}finally{removeGuard()}};
  orbit.enableDamping=false;orbit.enablePan=true;orbit.addEventListener('change',orbitChanged);if(terminal||context.isContextLost())throw Error('Native graphics retired before source admission');if(!bootCurrent())return;sourceOK=true;
  const layoutChanged=()=>{if(down&&(!sameRect(down.rect,canvas.getBoundingClientRect())||!sameProjection(down.projection,projectionWitness())))retireGesture()};
  resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);
  layoutObserver=new MutationObserver(layoutChanged);for(const e of [root,host,canvas])layoutObserver.observe(e,{attributes:true,attributeFilter:['style','class','hidden','width','height','viewBox']});
  window.addEventListener('scroll',layoutChanged,true);window.addEventListener('resize',layoutChanged,true);
  retireLayout=()=>{window.removeEventListener('scroll',layoutChanged,true);window.removeEventListener('resize',layoutChanged,true);removeDocGuard()};
  function theme(){if(terminal)return;const palette=getComputedStyle(document.documentElement).getPropertyValue('--viewer-bg').trim()||'#302f2d';if(palette===appliedPalette)return;if(!gate(null,false,false))return;try{appliedPalette=palette;renderer.setClearColor(palette);refresh()}catch{fail('Virtual theme unavailable.')}}
  queue=deferredTheme({schedule:cb=>setTimeout(cb,0),cancel:id=>clearTimeout(id),apply:theme});observer=new MutationObserver(()=>{layoutChanged();queue.request()});observer.observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme','style']});resize();theme();
  refresh();
  // Read-only current source inspection; no scripted actions or stale export.
  window.of12gInspection=Object.freeze({
   state(){const a=gate();return a?codec.report(a.state):null},
   journal(){const a=gate();return a?a.raw:null},
   scene(){const a=gate();if(!a||!readyViewport())return null;camera.updateMatrixWorld(true);rig.root.updateMatrixWorld(true);return {asset,view,fieldWidth,zoom:camera.zoom,camera:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),worldInverse:camera.matrixWorldInverse.elements.slice(),bounds:rig.sourceBounds,source:asset==='direct'?rig.direct.meshes.map(x=>({uuid:x.uuid,name:x.name})):rig.historical.meshes.map(x=>({uuid:x.uuid,name:x.name})),raw:a.raw,authority:a.authority}},
   hitAt(x,y){const a=gate();if(!a||!readyViewport()||!Number.isFinite(x)||!Number.isFinite(y)||document.elementFromPoint(x,y)!==canvas)return null;const b=canvas.getBoundingClientRect();if(x<b.left||x>b.right||y<b.top||y>b.bottom)return null;return hit({clientX:x,clientY:y},b)}
  });
  if(!terminal&&navigator.locks?.request){navigator.locks.request(KEY,{mode:'exclusive',ifAvailable:true},async lock=>{
    if(!lock||terminal||!checkContext()||!bootCurrent()){if(!terminal){leaseStatus='Native writer unavailable; read-only inspection.';refresh()}return}
    await new Promise(done=>{if(terminal||!checkContext()||!bootCurrent()){done();return}release=done;held=true;refresh()});if(!terminal){held=false;release=null;refresh()}
   }).catch(()=>{if(!terminal){leaseStatus='Native writer unavailable; read-only inspection.';refresh()}})}
 }catch{if(!terminal)fail('Verified original OF-12G source unavailable. Reopen explicitly.')}
}
if(typeof document!=='undefined')startOF12G();