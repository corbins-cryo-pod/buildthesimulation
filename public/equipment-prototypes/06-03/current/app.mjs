import * as T from '../../../vendor/three/three.module.js';
import {OrbitControls} from '../../../vendor/three/OrbitControls.js';
import {KEY,GRID,SOURCES,HISTORY_DECODED,MAX_BYTES,DESIGNS,FILTERS,THRESHOLDS,SPACING,CARRIERS,evaluate,report,blankRaw,decodePortable,encodeUnits,createAuthority,parseRaw,transition} from './session.mjs';
import {ASSETS,VIEWS,TEACHING,buildRig,fixedView} from './rig.mjs';
import {trustedAt,sourceStorageEvent,nativeLoss,installOuterRender,deferredTheme,verifiedBytes,guardCanvasPointers,bindNativeOrbitPointers,pointerCanvasPoint} from './pointer.mjs';
const fields=['phase','revision','carrier','layer','footprint','agreement','dark','distance','lease-label','feature','field'];
const finite=x=>Number.isFinite(x),sameArray=(a,b)=>a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
export async function startLX(){
 const root=document.getElementById('lx-current');if(!root)return;const $=id=>root.querySelector('#lx-'+id),canvas=$('model'),host=$('host'),dialog=$('consent'),file=$('file');
 const controls=()=>root.querySelectorAll('button,input,select');
 let storage,session,storageDenied=false;try{storage=window.localStorage}catch{storageDenied=true}try{session=window.sessionStorage}catch{}
 let held=false,release=null,terminal=false,sourceOK=false,context=null,renderer=null,scene=null,camera=null,orbit=null,rig=null,originalSolver=null;
 let pending=null,forensic=null,choice=null,arm=null,fileEpoch=0,down=null,observer=null,queue=null,resizeObserver=null,lostObserved=false,viewEpoch=0,asset='direct',view='whole',lastViewport=null,appliedPalette=null,selection=null,cameraReady=false,retireOrbit=()=>{},retireLayout=()=>{};
 const pointerTypes=['mouse','pen','touch'];
 const releaseWriter=()=>{held=false;const r=release;release=null;r?.()};
 function retireGesture(){down=null;viewEpoch++}
 function hide(message,phase='unknown'){
  retireGesture();selection=null;$('plaque').hidden=true;$('plaque').textContent='';
  for(const id of ['chart','model']){$(id).hidden=true;$(id).setAttribute('aria-hidden','true')}delete canvas.dataset.ready;
  for(const id of ['input-mask','solid-mask'])try{const c=$(id);c.getContext('2d')?.clearRect(0,0,c.width,c.height)}catch{}
  if(rig)rig.root.visible=false;if(orbit)orbit.enabled=false;
  root.dataset.phase=phase;root.dataset.authority='false';root.dataset.graphics='false';delete root.dataset.asset;delete root.dataset.view;
  for(const k of fields)$(k).textContent='—';$('rows').replaceChildren();for(const e of controls())e.disabled=true;
  for(const e of root.querySelectorAll('select'))e.selectedIndex=-1;
  $('status').textContent=message;if(dialog.open)dialog.close();pending=choice=arm=null;fileEpoch++;file.value='';
 }
 function withdraw(message){if(terminal)return;terminal=true;queue?.retire();observer?.disconnect();resizeObserver?.disconnect();retireLayout();releaseWriter();try{retireOrbit()}catch{}forensic=null;hide(message);try{renderer?.dispose()}catch{}}
 const auth=createAuthority({storage,owns:()=>held&&!terminal,onWithdraw:withdraw});
 function fail(message){auth.fail(message);if(!terminal)withdraw(message)}
 function checkContext(){if(terminal||!sourceOK||!context||!renderer)return false;try{
  if(!canvas.isConnected||canvas.ownerDocument!==document||context.canvas!==canvas||renderer.domElement!==canvas||renderer.getContext()!==context){fail('Current renderer identity unavailable; reopen.');return false}
  if(context.isContextLost()){fail('Graphics unavailable; saved detached traveler was not rewritten. Reopen explicitly.');return false}
 }catch{fail('Graphics unavailable; reopen.');return false}return true}
 function gate(token=null,write=false,valid=true){if(terminal||!sourceOK||!checkContext())return null;const a=auth.current();if(!a.known||valid&&!a.valid||write&&!a.authority||token&&!auth.same(token))return null;return a}
 function trusted(e,target,write=false,valid=true){return trustedAt(e,target)&&e.target===target&&!pending?gate(null,write,valid):null}
 function say(s){if(!terminal)$('status').textContent=s}
 // Install capture boundaries before any awaiting source or lock work.
 window.addEventListener('storage',e=>{if(trustedAt(e,window))auth.observedStorage(sourceStorageEvent(e,storage,session))},true);
 window.addEventListener('pagehide',e=>{if(trustedAt(e,window)&&(e.target===window||e.target===document))fail('Page closed; reopen the exact detached journal.')},true);
 window.addEventListener('pageshow',e=>{if(trustedAt(e,window)&&(e.target===window||e.target===document)&&e.persisted===true){if(!terminal)fail('History restored; reopen exact saved custody.');else hide('History restored; reopen explicitly.')}},true);
 canvas.addEventListener('webglcontextlost',e=>{if(!nativeLoss(canvas,context,e)){e.stopImmediatePropagation();return}e.preventDefault();lostObserved=true;fail('Trusted native context loss. No journal change; reopen.')},true);
 canvas.addEventListener('webglcontextrestored',e=>{if(!trustedAt(e,canvas)||e.target!==canvas||!lostObserved||context?.isContextLost()!==false){e.stopImmediatePropagation();return}$('status').textContent='Native graphics restored. Page remains withdrawn; reopen explicitly.'},true);
 function show(){for(const id of ['chart','model']){$(id).hidden=false;$(id).removeAttribute('aria-hidden')}canvas.dataset.ready='true'}
 function cameraWitness(){if(!camera)return [];camera.updateMatrixWorld(true);return [...camera.matrixWorld.elements,...camera.projectionMatrix.elements,camera.zoom]}
 function rect(b){return [b.left,b.top,b.width,b.height]}
 function hit(e,b){const ray=new T.Raycaster(),p=new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);camera.updateMatrixWorld(true);ray.setFromCamera(p,camera);return rig.nearest(ray)}
 function updatePlaque(){
  const plaque=$('plaque');plaque.hidden=true;if(!selection||!gate()||canvas.hidden||(asset==='history'&&selection.asset!=='history'||asset==='direct'&&selection.asset==='history'))return;
  const mesh=rig.root.getObjectByProperty('uuid',selection.uuid);if(!mesh)return;camera.updateMatrixWorld(true);rig.root.updateMatrixWorld(true);
  const p=selection.local.clone().applyMatrix4(mesh.matrixWorld),q=p.clone().project(camera),b=host.getBoundingClientRect();
  if(![q.x,q.y,q.z,b.width,b.height].every(finite)||Math.max(Math.abs(q.x),Math.abs(q.y),Math.abs(q.z))>1)return;
  const ray=new T.Raycaster();ray.setFromCamera(q,camera);const h=rig.nearest(ray);if(!h||h.uuid!==selection.uuid||new T.Vector3(...h.world).distanceTo(p)>1e-6||!gate())return;
  plaque.textContent=selection.label;plaque.hidden=false;plaque.style.left=Math.max(4,Math.min(b.width-plaque.offsetWidth-4,(q.x+1)*b.width/2-plaque.offsetWidth/2))+'px';plaque.style.top=Math.max(4,Math.min(b.height-plaque.offsetHeight-4,(1-q.y)*b.height/2-plaque.offsetHeight-7))+'px';
 }
 function draw(){if(!cameraReady||!gate()||canvas.hidden)return;const aspect=camera.right-camera.left;$('field').textContent=(aspect*1000).toFixed(1)+' mm documentary viewport · '+(aspect*1000/camera.zoom).toFixed(1)+' mm current field; detached cells unitless';renderer.render(scene,camera);updatePlaque()}
 function setProjection(){const b=host.getBoundingClientRect();if(b.width<1||b.height<1)return false;const f=fixedView(asset,view,b.width/b.height);camera.left=-f.width/2;camera.right=f.width/2;camera.top=f.height/2;camera.bottom=-f.height/2;camera.updateProjectionMatrix();return true}
 function setCamera(nextAsset=asset,nextView=view){const a=gate();if(!a)return;try{asset=nextAsset;view=nextView;rig.selectAsset(asset);retireGesture();selection=null;$('feature').textContent=asset==='history'?'Historical original surface only; no controls.':'Select a visible original surface or detached virtual control.';const b=host.getBoundingClientRect(),f=fixedView(asset,view,b.width/Math.max(1,b.height));camera.position.fromArray(f.eye);orbit.target.fromArray(f.target);camera.zoom=1;cameraReady=setProjection();orbit.update();refresh();draw()}catch(e){fail('Fixed view unavailable; reopen.')}}
 function paint(target,values,kind){const c=target;c.width=GRID.width;c.height=GRID.height;const ctx=c.getContext('2d');if(!ctx)throw Error('Mask raster unavailable');const out=ctx.createImageData(c.width,c.height);const dark=document.documentElement.dataset.theme==='dark',bg=dark?[48,47,45]:[232,223,206],fg=kind==='input'?(dark?[239,212,169]:[99,75,44]):(dark?[214,164,101]:[131,80,26]);
  for(let y=0;y<GRID.height;y++)for(let x=0;x<GRID.width;x++){const i=4*((GRID.height-1-y)*GRID.width+x),v=values[y*GRID.width+x]?fg:bg;out.data.set([...v,255],i)}ctx.putImageData(out,0,0);
 }
 function allowed(s,a,p=null){try{transition(s,a,p);return true}catch{return false}}
 function refresh(){
  const a=gate(null,false,false);if(!a)return;
  if(!a.valid){if(pending&&choice&&dialog.open)return;hide(a.message,'corrupt');root.dataset.graphics='true';$('export').disabled=typeof a.raw!=='string';$('repair').disabled=!a.repairable||forensic!==a.raw;file.disabled=!a.repairable;return}
  const s=a.state,calc=evaluate(s,s.layer),active=calc.layers[Math.min(s.layer,3)],can=a.authority&&!pending&&asset==='direct';
  if(!gate(a))return;try{rig.update(s);if(!gate(a))return;rig.root.visible=true;show();orbit.enabled=true;
   root.dataset.phase=s.phase;root.dataset.authority=String(a.authority);root.dataset.graphics='true';root.dataset.asset=asset;root.dataset.view=view;
   $('phase').textContent=s.phase;$('revision').textContent=String(s.revision);$('carrier').textContent=s.carrier;$('layer').textContent=s.layer+' / 4 · next display '+active.layer;
   $('footprint').textContent=active.occupied+' occupied sample cells · '+calc.occupiedCommitted+' committed across layers';
   $('agreement').textContent=active.exact?'Exact binary footprint':'Added '+active.added+' / removed '+active.removed;$('dark').textContent=calc.darkEmpty?'All-dark control remains empty':'Unexpected dark occupancy';
   const orig=originalSolver.read(s.point,0);$('distance').textContent=orig.pointId+' ('+orig.x+', '+orig.y+') · '+orig.distance+' abstract diagram units';
   $('lease-label').textContent=a.authority?'Exclusive writer lease':'Read-only inspection';say((a.authority?'Exclusive writer. ':'Read only. ')+a.message);
   for(const e of root.querySelectorAll('[data-lx-action]'))e.disabled=!can||a.recoveryOnly&&e.dataset.lxAction!=='recover'||!allowed(s,e.dataset.lxAction);
   for(const e of root.querySelectorAll('[data-lx-edit]')){const k=e.dataset.lxEdit;e.value=String(s[k]);e.disabled=!can||a.recoveryOnly||s.phase!=='empty'}
   for(const e of root.querySelectorAll('[data-lx-point]')){e.setAttribute('aria-pressed',String(e.dataset.lxPoint===s.point));e.disabled=!can||a.recoveryOnly||!allowed(s,'point',e.dataset.lxPoint)}
   for(const e of root.querySelectorAll('[data-lx-asset]')){e.disabled=!!pending;e.setAttribute('aria-pressed',String(asset===e.dataset.lxAsset))}
   for(const e of root.querySelectorAll('[data-lx-view]')){e.disabled=!!pending||asset==='history'&&['desk','mask','stack'].includes(e.dataset.lxView);e.setAttribute('aria-pressed',String(view===e.dataset.lxView))}
   $('export').disabled=!!pending;$('report').disabled=!!pending;$('import').disabled=!can||!['empty','released'].includes(s.phase);$('repair').disabled=true;file.disabled=!can;
   paint($('input-mask'),active.input,'input');paint($('solid-mask'),active.solid,'solid');$('rows').replaceChildren();
   for(const l of calc.layers){const tr=document.createElement('tr');for(const v of [l.layer===4?'4 · dark control':String(l.layer),l.expected,l.occupied,l.added,l.removed,l.components.length,l.linePair?l.linePair.emptyGapCells+'/'+l.linePair.intendedGapCells:'—',l.exact?'Exact':'Different',l.layer<=s.layer?'Committed':'Planned']){const td=document.createElement('td');td.textContent=String(v);tr.append(td)}$('rows').append(tr)}
   if(gate(a))draw();
  }catch(e){fail('Current geometry or teaching chart unavailable; reopen.')}
 }
 function act(a,p=null,token=null){const w=gate(token,true);if(!w||asset!=='direct'||pending)return;auth.act(a,p);refresh()}
 for(const b of root.querySelectorAll('[data-lx-action]'))b.addEventListener('click',e=>{const a=trusted(e,b,true);if(a)act(b.dataset.lxAction,null,a)});
 for(const e of root.querySelectorAll('[data-lx-edit]'))e.addEventListener('change',v=>{const a=trusted(v,e,true);if(!a)return;const k=e.dataset.lxEdit,val=['threshold','spacing'].includes(k)?Number(e.value):e.value;act(k,val,a)});
 for(const b of root.querySelectorAll('[data-lx-point]'))b.addEventListener('click',e=>{const a=trusted(e,b,true);if(a)act('point',b.dataset.lxPoint,a)});
 for(const b of root.querySelectorAll('[data-lx-asset]'))b.addEventListener('click',e=>{if(trusted(e,b)){const k=b.dataset.lxAsset;setCamera(k,k==='history'?'whole':view)}});
 for(const b of root.querySelectorAll('[data-lx-view]'))b.addEventListener('click',e=>{if(trusted(e,b))setCamera(asset,b.dataset.lxView)});
 function download(name,bytes,mime,token){if(!gate(token,false,false))return;const blob=new Blob([bytes],{type:mime}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;try{if(gate(token,false,false))a.click()}finally{setTimeout(()=>URL.revokeObjectURL(url),0)}}
 $('export').addEventListener('click',e=>{const a=trusted(e,$('export'),false,false);if(!a)return;if(a.valid){download('06-03-detached-mask-journal.json',a.raw??blankRaw(),'application/json',a)}else if(typeof a.raw==='string'){download('06-03-corrupt-traveler.utf16le',encodeUnits(a.raw),'application/octet-stream',a);if(gate(a,false,false)){forensic=a.raw;refresh()}}});
 $('report').addEventListener('click',e=>{const a=trusted(e,$('report'));if(!a)return;const r=report(a.raw);if(gate(a))download('06-03-detached-mask-report.json',JSON.stringify(r,null,2)+'\n','application/json',a)});
 function importAuthority(token){
  const a=token&&gate(token,false,false);return !!a&&(token.repair?a.repairable&&forensic===a.raw:a.authority&&['empty','released'].includes(a.state.phase))&&asset==='direct';
 }
 function armFile(repair){
  const a=gate(null,false,false);if(!a||repair&&(!a.repairable||forensic!==a.raw)||!repair&&(!a.authority||!['empty','released'].includes(a.state.phase))||pending||asset!=='direct')return;
  let token;try{token=auth.token(repair)}catch(e){say(e.message);return}
  const epoch=++fileEpoch;arm={token,epoch,first:null};file.value='';file.click()
 }
 $('import').addEventListener('click',e=>{if(trusted(e,$('import'),true))armFile(false)});
 $('repair').addEventListener('click',e=>{const a=trusted(e,$('repair'),false,false);if(a?.repairable&&forensic===a.raw)armFile(true)});
 file.addEventListener('input',e=>{if(!trustedAt(e,file)||e.target!==file||!arm||arm.epoch!==fileEpoch||!importAuthority(arm.token))return;arm.first=file.files?.length===1?file.files[0]:null});
 file.addEventListener('cancel',e=>{
  if(!trustedAt(e,file)||e.target!==file)return;
  fileEpoch++;arm=null;file.value='';if(pending&&choice){pending=choice=null;if(dialog.open)dialog.close();refresh()}
 });
 file.addEventListener('change',async e=>{
  if(!trustedAt(e,file)||e.target!==file||!arm)return;const aa=arm;arm=null;
  const selected=()=>aa.epoch===fileEpoch&&aa.first&&file.files?.length===1&&file.files[0]===aa.first;
  const active=()=>!pending&&selected()&&importAuthority(aa.token);
  if(!active())return;
  try{
   if(!aa.first.size||aa.first.size>MAX_BYTES)throw Error('Portable traveler size invalid');
   const b=new Uint8Array(await aa.first.arrayBuffer());if(!active())return;
   const raw=decodePortable(b),next=parseRaw(raw);if(!['empty','released'].includes(next.state.phase))throw Error('Only parked or released exact travelers may replace the record');if(!active())return;
   if(raw===aa.token.raw){say('Identical current traveler; no replacement.');return}
   choice={token:aa.token,raw,epoch:aa.epoch};$('consent-text').textContent=aa.token.repair?'Replace the readable damaged record after exact forensic export?':'Replace the complete local detached teaching journal?';pending=true;retireGesture();dialog.showModal();refresh();$('affirm').disabled=false;$('cancel').disabled=false;$('cancel').focus()
  }catch(err){
   if(active())say('Import refused: '+err.message);
   else if(choice?.epoch===aa.epoch&&aa.epoch===fileEpoch&&pending){choice=pending=null;if(dialog.open)dialog.close();refresh();say('Import refused: '+err.message)}
  }finally{if(selected())file.value=''}
 });
 function endChoice(commit){
  if(!choice)return;const c=choice;
  const allowed=commit&&c.epoch===fileEpoch&&pending&&importAuthority(c.token);
  choice=pending=arm=null;fileEpoch++;file.value='';if(dialog.open)dialog.close();
  if(allowed&&importAuthority(c.token)){auth.accept(c.token,c.raw);forensic=null}
  if(gate()&&!cameraReady)setCamera();else refresh()
 }
 $('affirm').addEventListener('click',e=>{if(trustedAt(e,$('affirm'))&&e.target===$('affirm')&&dialog.open)endChoice(true)});
 $('cancel').addEventListener('click',e=>{if(trustedAt(e,$('cancel'))&&e.target===$('cancel')&&dialog.open)endChoice(false)});
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(trustedAt(e,dialog)&&dialog.open)endChoice(false)});
 const sameGesture=e=>down&&e.isTrusted&&e.pointerId===down.id&&e.pointerType===down.type;
 const cancelNative=e=>{if(sameGesture(e))down=null};
 function setSelection(h){const mesh=rig.root.getObjectByProperty('uuid',h.uuid);
  selection=mesh?{asset:h.asset,uuid:h.uuid,label:h.label,local:mesh.worldToLocal(new T.Vector3(...h.world))}:null;$('feature').textContent=h.label+(h.source?' · original source surface.':' · authored teaching geometry.')
 }
 canvas.addEventListener('pointerdown',e=>{if(!trustedAt(e,canvas)||e.target!==canvas)return;if(down){down=null;return}if(!pointerTypes.includes(e.pointerType)||e.isPrimary!==true||e.button!==0||e.buttons!==1)return;
  const a=gate(),b=pointerCanvasPoint(e,canvas,document);if(!a||!b||pending)return;try{const h=hit(e,b);if(!h||!gate(a))return;down={a,id:e.pointerId,type:e.pointerType,x:e.clientX,y:e.clientY,rect:rect(b),camera:cameraWitness(),epoch:viewEpoch,hit:h}}catch{fail('Source pick unavailable.')}
 },true);
 canvas.addEventListener('pointerup',e=>{if(!sameGesture(e))return;const d=down;down=null;const b=pointerCanvasPoint(e,canvas,document);
  if(!b||!sameArray(d.rect,rect(b))||!sameArray(d.camera,cameraWitness())||d.epoch!==viewEpoch||e.isPrimary!==true||e.button!==0||e.buttons!==0||Math.hypot(e.clientX-d.x,e.clientY-d.y)>4||!gate(d.a))return;
  try{const h=hit(e,b);if(!h||h.uuid!==d.hit.uuid||h.action!==d.hit.action||h.asset!==d.hit.asset||!gate(d.a))return;setSelection(h);if(h.action==='read'){refresh();draw()}else if(h.action&&gate(d.a,true)){const [action,val]=h.action.split(':');act(action,val??null,d.a)}else draw()}catch{fail('Source pick unavailable.')}
 });
 for(const ev of ['pointercancel','lostpointercapture','contextmenu'])canvas.addEventListener(ev,cancelNative,true);canvas.addEventListener('wheel',e=>{if(trustedAt(e,canvas))retireGesture()},{capture:true,passive:true});
 const docGuard=e=>{if(!sameGesture(e)||e.currentTarget!==document)return;if(e.target!==canvas||e.type==='pointercancel'||e.type==='pointermove'&&(e.pointerType!=='touch'&&e.buttons!==1||!finite(e.clientX)||!finite(e.clientY)||Math.hypot(e.clientX-down.x,e.clientY-down.y)>4))down=null};
 for(const ev of ['pointermove','pointerup','pointercancel'])document.addEventListener(ev,docGuard,true);
 const removeDocGuard=()=>{for(const ev of ['pointermove','pointerup','pointercancel'])document.removeEventListener(ev,docGuard,true)};retireLayout=removeDocGuard;
 hide('Verifying original closed cabinet, independent desk and embedded historical textures…','loading');if(storageDenied){fail('Storage unavailable; reopen.');return}
 const initial=auth.load();if(!initial.known||terminal)return;const boot=()=>!terminal&&auth.same(initial);
 try{
  const b={};for(const [k,v]of Object.entries(SOURCES)){b[k]=await verifiedBytes(v.path,v.bytes,v.sha,undefined,boot);if(!boot())return}
  const u=URL.createObjectURL(new Blob([b.originalSolver],{type:'text/javascript'}));try{originalSolver=await import(u)}finally{URL.revokeObjectURL(u)}
  if(!boot())return;for(const [i,k]of ['P-01','P-02','P-03'].entries()){const r=originalSolver.read(k);if(r.distance!==[5,10,9][i]||r.sourceRevision!==0||r.instrumentStateModeled!==false)throw Error('Original readout changed')}
  const decoder=new TextDecoder('utf-8',{fatal:true}),manifest=JSON.parse(decoder.decode(b.manifest)),hb=await new Response(new Blob([b.history]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();if(!boot())return;
  const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',hb))].map(x=>x.toString(16).padStart(2,'0')).join('');if(!boot())return;if(hb.byteLength!==HISTORY_DECODED.bytes||hash!==HISTORY_DECODED.sha)throw Error('Historical source decoded bytes changed');
  const imageFactory=async bytes=>{if(!boot())throw Error('Source retired');const img=await createImageBitmap(new Blob([bytes],{type:'image/png'}),{imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'});if(!boot()){img.close();throw Error('Source retired')}return img};
  rig=await buildRig(T,b.direct,hb,manifest,imageFactory);if(!boot())return;rig.root.visible=false;
  context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});if(!context||context.isContextLost()||!boot())throw Error('Native graphics unavailable');
  renderer=Reflect.construct(T.WebGLRenderer,[{canvas,context,alpha:false,antialias:true}]);if(terminal||context.isContextLost()){try{renderer.dispose()}catch{}throw Error('Native graphics retired')}renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;
  scene=new T.Scene();camera=new T.OrthographicCamera(-.7,.7,.4,-.4,.0001,10);scene.add(new T.HemisphereLight(0xffffff,0x73716b,2.5));const sun=new T.DirectionalLight(0xffffff,2.8);sun.position.set(1,1.5,1.2);const fill=new T.DirectionalLight(0xfff3d9,.8);fill.position.set(-.7,1,-1);scene.add(sun,fill,rig.root);
  if(!boot()||context.isContextLost()||!window.BTSViewer?.attach)throw Error('Original source attachment unavailable');window.BTSViewer.attach(renderer);
  installOuterRender(renderer,(s,c)=>s===scene&&c===camera&&cameraReady&&!!gate()&&!canvas.hidden&&rig.root.visible,()=>fail('Source render unavailable; reopen.'));
  const removeGuard=guardCanvasPointers(canvas);retireOrbit=removeGuard;orbit=new OrbitControls(camera,canvas);const disposeOrbit=bindNativeOrbitPointers(orbit,canvas,e=>{if(sameGesture(e))down=null});retireOrbit=()=>{orbit.enabled=false;try{disposeOrbit()}finally{removeGuard()}};orbit.enableDamping=false;orbit.enablePan=true;orbit.minZoom=.5;orbit.maxZoom=10;orbit.addEventListener('change',()=>{if(down&&!sameArray(down.camera,cameraWitness()))retireGesture();draw()});
  if(!boot()||context.isContextLost())throw Error('Source retired before admission');await document.fonts.load('48px BTS Gothic');if(!boot()||context.isContextLost())throw Error('Source retired before label admission');sourceOK=true;auth.graphics(true);
  // Authored printed key labels on the separate teaching buttons.
  for(const b of rig.demo.buttons){const c=document.createElement('canvas');c.width=256;c.height=96;const g=c.getContext('2d');g.fillStyle='#292622';g.fillRect(0,0,256,96);g.fillStyle='#f0e9d9';g.font='48px BTS Gothic, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(b.name,128,48);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;
   const label=new T.Mesh(new T.PlaneGeometry(.064,.023),new T.MeshBasicMaterial({map:tx,side:T.FrontSide}));label.rotation.x=-Math.PI/2;label.position.copy(b.key.position);label.position.y+=.0061;label.name='Authored detached key label '+b.name;rig.demo.root.add(label);rig.demo.tags.set(label,{asset:'teaching',source:false,authored:true,action:b.action,originalName:label.name,label:label.name});
  }
  // Original read-only diagram overlay is an authored legibility layer on
  // the already detached original desk, not a powered instrument screen.
  const cv=document.createElement('canvas');cv.width=512;cv.height=270;const cg=cv.getContext('2d'),tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
  const screen=new T.Mesh(new T.PlaneGeometry(.191,.101),new T.MeshBasicMaterial({map:tex}));screen.position.set(.276,.139,.025);screen.name='Authored original diagram legibility overlay';rig.direct.root.add(screen);rig.direct.tags.set(screen,{asset:'direct',source:false,authored:true,action:'read',originalName:screen.name,label:'Detached original diagram legibility overlay'});
  const prevUpdate=rig.update;rig.update=s=>{prevUpdate(s);const r=originalSolver.read(s.point,0);cg.fillStyle='#292622';cg.fillRect(0,0,512,270);cg.fillStyle='#f0e9d9';cg.font='27px BTS Gothic, sans-serif';cg.fillText('ORIGINAL ABSTRACT COORDINATES',16,34);const X=x=>256+x*12,Y=y=>143-y*9;cg.strokeStyle='#a49a8a';cg.beginPath();cg.moveTo(55,Y(0));cg.lineTo(460,Y(0));cg.moveTo(X(0),48);cg.lineTo(X(0),239);cg.stroke();for(const [k,[x,y]]of Object.entries(originalSolver.points)){cg.fillStyle=k===s.point?'#e6ba73':'#a49a8a';cg.beginPath();cg.arc(X(x),Y(y),k===s.point?7:4,0,Math.PI*2);cg.fill()}cg.fillStyle='#f0e9d9';cg.font='26px BTS Gothic, sans-serif';cg.fillText(r.pointId+'  /  '+r.distance+' units',20,258);tex.needsUpdate=true};
  const layoutChanged=()=>{if(down&&(!sameArray(down.rect,rect(canvas.getBoundingClientRect()))||!sameArray(down.camera,cameraWitness())))retireGesture()};
  const resize=()=>{if(terminal)return;try{layoutChanged();const b=host.getBoundingClientRect(),v=[b.width,b.height];if(lastViewport&&sameArray(lastViewport,v))return;lastViewport=v;retireGesture();if(!gate(null,false,false)||b.width<1||b.height<1)return;renderer.setSize(Math.floor(b.width),Math.floor(b.height),false);if(cameraReady)setProjection();draw()}catch{fail('Viewport unavailable.')}};
  resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);window.addEventListener('scroll',layoutChanged,true);window.addEventListener('resize',layoutChanged,true);retireLayout=()=>{window.removeEventListener('scroll',layoutChanged,true);window.removeEventListener('resize',layoutChanged,true);removeDocGuard()};
  function theme(){if(!gate(null,false,false))return;const v=getComputedStyle(document.documentElement).getPropertyValue('--viewer-bg').trim()||'#302f2d';if(v===appliedPalette)return;appliedPalette=v;renderer.setClearColor(v);refresh()}
  queue=deferredTheme({schedule:cb=>setTimeout(cb,0),cancel:clearTimeout,apply:theme});observer=new MutationObserver(()=>{layoutChanged();queue.request()});observer.observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme','style']});
  theme();resize();if(gate())setCamera();refresh();
  window.lxInspection=Object.freeze({state(){const a=gate();return a?report(a.raw):null},journal(){const a=gate();return a?a.raw:null},scene(){const a=gate();if(!a)return null;camera.updateMatrixWorld(true);rig.root.updateMatrixWorld(true);return {asset,view,camera:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),counts:{direct:rig.direct.counts,history:rig.history.counts},source:(asset==='direct'?rig.direct:rig.history).meshes.map(x=>({uuid:x.uuid,name:x.name})),teaching:rig.demo.layers.map(l=>({visible:l.group.visible,position:l.group.position.toArray(),count:l.a.filter(x=>x.visible).length})),raw:a.raw,authority:a.authority}},hitAt(x,y){if(!gate()||!finite(x)||!finite(y)||document.elementFromPoint(x,y)!==canvas)return null;const b=canvas.getBoundingClientRect();if(x<b.left||x>b.right||y<b.top||y>b.bottom)return null;return hit({clientX:x,clientY:y},b)}});
  const established=auth.current();
  if(!terminal&&navigator.locks?.request)navigator.locks.request(KEY,{mode:'exclusive',ifAvailable:true},async lock=>{
   if(!lock||terminal||!checkContext()||!auth.same(established)){if(!terminal)refresh();return}
   await new Promise(done=>{if(terminal||!checkContext()||!auth.same(established)){done();return}release=done;held=true;refresh()});if(!terminal){held=false;release=null;refresh()}
  }).catch(()=>{if(!terminal)refresh()});
 }catch(e){if(!terminal)fail('Verified original LUMEN X source unavailable. Reopen explicitly.')}
}
if(typeof document!=='undefined')startLX();
