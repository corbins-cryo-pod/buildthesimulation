import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {KEY,FIXTURE,SOURCES,HISTORY_DECODED,LIMIT,MAX_BYTES,createCodec,encodeUnits,decodeUnits,createCustody} from '../../../../public/equipment/11-01/passive-session.mjs';
import {ASSETS,VIEWS,buildRig,fixedView} from './passive-rig.mjs';
import {trustedAt,sourceStorageEvent,nativeLoss,installOuterRender,deferredTheme,verifiedBytes,guardCanvasPointers,bindNativeOrbitPointers,pointerCanvasPoint} from './passive-boundary.mjs';
const ids=['fixture','card-name','total','circle-count','square-count','diamond-count','circle-share','square-share','diamond-share','revision','sequence','source','field','lease-label','feature'];
const pointerTypes=['mouse','pen','touch'];
const fmt=x=>Number.isFinite(x)?Number(x.toPrecision(7)).toString():'—';
export async function startPassive(){
 const root=document.getElementById('doric-custody');if(!root)return;
 const $=id=>root.querySelector('#doric-'+id),canvas=$('model'),dialog=$('consent'),file=$('file'),host=$('host');
 const allControls=()=>root.querySelectorAll('button,input,select');
 let storage,session,storageDenied=false;
 try{storage=window.localStorage}catch{storageDenied=true}
 try{session=window.sessionStorage}catch{}
 let held=false,release=null,terminal=false,sourceOK=false,context=null,renderer=null,scene=null,camera=null,orbit=null,rig=null,codec=null;
 let pending=null,forensic=null,choice=null,arm=null,down=null,observer=null,queue=null,resizeObserver=null,layoutObserver=null,lostObserved=false;
 let retireOrbit=()=>{},retireLayout=()=>{},asset='direct',view='whole',viewEpoch=0,fieldWidth=.50,lastViewport=null,appliedPalette=null,artwork=true,cameraReady=false,leaseStatus='Native writer not held.',feature='Select a visible original source surface.';
 function releaseWriter(){held=false;const r=release;release=null;r?.()}
 function retireGesture(){down=null;viewEpoch++}
 function hide(message,phase='unknown'){
  $('chart').hidden=true;$('chart').setAttribute('aria-hidden','true');canvas.hidden=true;canvas.setAttribute('hidden','');canvas.setAttribute('aria-hidden','true');delete canvas.dataset.ready;
  if(rig)rig.root.visible=false;if(orbit)orbit.enabled=false;
  root.dataset.phase=phase;root.dataset.authority='false';root.dataset.graphics='false';delete root.dataset.asset;delete root.dataset.view;
  for(const k of ids)$(k).textContent='—';
  for(const b of allControls())b.disabled=true;
  $('status').textContent=message;feature='Select a visible original source surface.';retireGesture();if(dialog.open)dialog.close();pending=choice=arm=null;file.value='';
 }
 function withdraw(message){if(terminal)return;terminal=true;queue?.retire();observer?.disconnect();layoutObserver?.disconnect();resizeObserver?.disconnect();retireLayout();releaseWriter();try{retireOrbit()}catch{}forensic=null;hide(message)}
 const auth=createCustody({storage,holds:()=>held&&!terminal,onWithdraw:withdraw});
 function fail(message){auth.withdraw(message);if(!terminal)withdraw(message)}
 function checkContext(){
  if(terminal||!sourceOK||!context||!renderer)return false;
  try{if(!canvas.isConnected||canvas.ownerDocument!==document||context.canvas!==canvas||renderer.domElement!==canvas||renderer.getContext()!==context){fail('Current renderer identity unavailable. Reopen explicitly.');return false}
   if(context.isContextLost()){fail('Graphics unavailable. Reopen for exact saved card custody.');return false}
  }catch{fail('Graphics unavailable. Reopen explicitly.');return false}return true;
 }
 function gate(token=null,write=false,valid=true){
  if(terminal||!sourceOK||!checkContext())return null;const a=auth.current();
  if(!a.known||valid&&!a.valid||write&&!a.authority||token&&!auth.same(token,write))return null;return a;
 }
 function trusted(e,target,write=false,valid=true){return trustedAt(e,target)&&e.target===target&&!pending?gate(null,write,valid):null}
 function say(s){if(!terminal)$('status').textContent=s}
 window.addEventListener('storage',e=>{if(trustedAt(e,window))auth.relevant(sourceStorageEvent(e,storage,session),!sourceOK)},true);
 window.addEventListener('pagehide',e=>{if(trustedAt(e,window)&&(e.target===window||e.target===document))fail('Page closed. Reopen the exact saved card custody.')},true);
 canvas.addEventListener('webglcontextlost',e=>{if(!nativeLoss(canvas,context,e)){e.stopImmediatePropagation();return}e.preventDefault();lostObserved=true;fail('Trusted native context loss. Saved dry custody was not rewritten.')},true);
 canvas.addEventListener('webglcontextrestored',e=>{if(!trustedAt(e,canvas)||e.target!==canvas||!lostObserved||context?.isContextLost()!==false){e.stopImmediatePropagation();return}$('status').textContent='Native context restored. This page remains withdrawn; reopen explicitly.'},true);
 function show(){canvas.hidden=false;canvas.removeAttribute('hidden');canvas.removeAttribute('aria-hidden');canvas.dataset.ready='true'}
 function draw(){if(gate()&&!canvas.hidden){$('field').textContent=fmt(fieldWidth*1e3)+' mm fixed preset · '+fmt(fieldWidth*1e3/camera.zoom)+' mm current horizontal field';renderer.render(scene,camera)}}
 function cameraProjection(){const b=host.getBoundingClientRect();if(b.width<=0||b.height<=0)return false;const aspect=b.width/b.height;camera.left=-fieldWidth/2;camera.right=fieldWidth/2;camera.top=fieldWidth/aspect/2;camera.bottom=-fieldWidth/aspect/2;camera.updateProjectionMatrix();return true}
 function setCamera(a,name=asset,preset=view){
  if(!gate(a))return;retireGesture();feature='Select a visible original source surface.';
  try{asset=name;view=preset;rig.selectAsset(asset);const f=fixedView(asset,view);fieldWidth=f.width;camera.near=f.near;camera.far=f.far;camera.zoom=1;
   camera.position.fromArray(f.eye);orbit.target.fromArray(f.target);orbit.minZoom=.5;orbit.maxZoom=10;cameraReady=cameraProjection();orbit.update();draw();
  }catch{fail('Fixed original source view unavailable. Reopen explicitly.')}
 }
 function configure(a){
  if(!gate(a,false,false))return;
  if(!a.valid){hide('Readable corrupt detached card journal. Download exact code units, then explicitly repair.','corrupt');
   if(!gate(a,false,false))return;root.dataset.graphics='true';$('download').disabled=typeof a.raw!=='string';$('repair').disabled=!a.authority||forensic!==a.raw;return}
  const s=a.state;
  try{
   if(!gate(a))return;const r=codec.report(s);rig.pose(r);if(!gate(a))return;if(!cameraReady)setCamera(a,asset,view);if(!gate(a))return;rig.root.visible=true;show();orbit.enabled=true;$('chart').hidden=false;$('chart').removeAttribute('aria-hidden');
   root.dataset.phase=s.sealed?'sealed':'ready';root.dataset.authority=String(a.authority);root.dataset.graphics='true';root.dataset.asset=asset;root.dataset.view=view;
   $('fixture').textContent=FIXTURE;$('card-name').textContent=r.cardId;$('total').textContent=String(r.total);
   for(const m of r.marks){const k=m.symbol.toLowerCase();$(k+'-count').textContent=String(m.count);$(k+'-share').textContent=m.share===null?'Undefined':String(m.share*100)+'%';$(k+'-bar').style.width=m.share===null?'0%':String(m.share*100)+'%';}
   $('revision').textContent=String(r.revision);$('sequence').textContent=s.sequence+' / '+LIMIT+(s.sealed?' · sealed':'');
   $('source').textContent=asset==='direct'?'Original metric dormant LEDD_1 cabinet and separate detached count-card exhibit.':'Original installed historic cabinet only, rigidly translated to the same comparison datum.';
   $('field').textContent=fmt(fieldWidth*1e3)+' mm fixed preset · '+fmt(fieldWidth*1e3/camera.zoom)+' mm current horizontal field';$('lease-label').textContent=a.authority?'Exclusive virtual writer':'Read-only virtual inspection';$('feature').textContent=feature;
   $('card').value=String(s.index);
   for(const id of ['card','next','reset','seal']){const c=$(id);c.disabled=!a.authority||s.sealed||!!pending||s.sequence>=LIMIT-1&&id!=='seal'}
   for(const c of root.querySelectorAll('[data-doric-asset]')){c.disabled=!!pending;c.setAttribute('aria-pressed',String(c.dataset.doricAsset===asset))}
   for(const c of root.querySelectorAll('[data-doric-view]')){c.disabled=!!pending||asset==='history'&&c.dataset.doricView==='card';c.setAttribute('aria-pressed',String(c.dataset.doricView===view))}
   $('artwork').disabled=!!pending||asset==='history';$('artwork').setAttribute('aria-pressed',String(artwork));
   $('download').disabled=$('report').disabled=!!pending;$('repair').disabled=true;file.disabled=!!pending||!a.authority;
   if(!gate(a))return;say((s.sealed?'Detached card journal sealed.':'Detached unitless archive; cabinet stays dormant.')+' '+(a.authority?'Exclusive virtual custody.':leaseStatus));draw();
  }catch{fail('Verified original source projection unavailable. Reopen explicitly.')}
 }
 function refresh(){const a=gate(null,false,false);if(a)configure(a)}
 function act(action,value,a){
  if(!a||!gate(a,true)||pending)return;retireGesture();
  const r=auth.apply({action,value},a);if(!r.ok){if(!terminal){refresh();say(r.message)}return}
  refresh();if(!terminal&&gate(r.view))say('Detached archive only: '+(action==='reset'?'Reference card selected.':action==='seal'?'Journal sealed.':'Fixed original card selected.'));
 }
 function download(data,name,mime){const url=URL.createObjectURL(new Blob([data],{type:mime})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 $('download').addEventListener('click',e=>{const a=trusted(e,$('download'),false,false);if(!a)return;if(!gate(a,false,false))return;download(encodeUnits(a.raw??codec.blankRaw()),a.valid?'11-01-detached-card-journal.utf16le':'11-01-unvalidated-exact.utf16le','application/octet-stream');if(!a.valid&&gate(a,false,false)){forensic=a.raw;refresh()}});
 function showConsent(kind,record,token){
  if(pending||!gate(token,true,kind!=='repair'))return;retireGesture();pending={kind,record,token};$('consent-text').textContent=kind==='repair'?'Replace current readable corrupt journal with a new reference card journal? The exact forensic bytes remain in your download.':'Replace current detached card journal with the validated imported journal?';
  dialog.showModal();for(const b of allControls())if(!dialog.contains(b))b.disabled=true;$('affirm').disabled=$('cancel').disabled=false;$('affirm').focus();
 }
 function cancel(){if(!pending)return;pending=null;dialog.close();refresh()}
 $('cancel').addEventListener('click',e=>{if(trustedAt(e,$('cancel'))&&e.target===$('cancel'))cancel()});
 dialog.addEventListener('cancel',e=>{if(!trustedAt(e,dialog)||e.target!==dialog)return;e.preventDefault();cancel()});
 $('affirm').addEventListener('click',e=>{
  if(!trustedAt(e,$('affirm'))||e.target!==$('affirm')||!pending)return;const p=pending;pending=null;dialog.close();
  if(!gate(p.token,true,p.kind!=='repair')){if(!terminal){refresh();say('Stale consent refused.')}return}
  try{codec.report(codec.parseRaw(p.record).state)}catch{if(!terminal){refresh();say('Invalid original count report.')}return}
  if(!gate(p.token,true,p.kind!=='repair'))return;const r=auth.replace(p.record,p.token,{repair:p.kind==='repair',forensic});forensic=null;
  if(r.ok)refresh();else if(!terminal){refresh();say(r.message)}
 });
 $('repair').addEventListener('click',e=>{const a=trusted(e,$('repair'),true,false);if(a&&!a.valid&&forensic===a.raw)showConsent('repair',codec.blankRaw(),a)});
 file.addEventListener('click',e=>{if(!trustedAt(e,file)||e.target!==file)return;choice=trusted(e,file,true);arm=null});
 file.addEventListener('input',e=>{if(!trustedAt(e,file)||e.target!==file)return;const a=choice&&gate(choice,true)&&file.files?.length===1?choice:null;arm=a?{a,file:file.files[0]}:null});
 file.addEventListener('change',async e=>{if(!trustedAt(e,file)||e.target!==file)return;const p=arm;arm=choice=null;if(!p||file.files?.length!==1||file.files[0]!==p.file||!gate(p.a,true))return;
  try{if(!p.file.size||p.file.size>MAX_BYTES)throw Error('Detached card journal file size invalid');const bytes=new Uint8Array(await p.file.arrayBuffer());if(!gate(p.a,true))return;const raw=decodeUnits(bytes),parsed=codec.parseRaw(raw);codec.report(parsed.state);if(!gate(p.a,true))return;showConsent('import',raw,p.a)}catch(e){if(!terminal)say('Import refused: '+e.message)}finally{file.value=''}
 });
 $('report').addEventListener('click',e=>{const a=trusted(e,$('report'));if(!a)return;try{const r=codec.report(a.state);if(!gate(a))return;download(JSON.stringify(r,null,2)+'\n','11-01-original-count-card-r'+r.revision+'.json','application/json')}catch{if(!terminal)say('Original count report unavailable.')}});
 const card=$('card');card.addEventListener('change',e=>{const a=trusted(e,card,true);if(a&&/^[0-2]$/.test(card.value))act('select',Number(card.value),a)});
 for(const id of ['next','reset','seal']){const c=$(id);c.addEventListener('click',e=>act(id,null,trusted(e,c,true)))}
 for(const c of root.querySelectorAll('[data-doric-asset]'))c.addEventListener('click',e=>{const a=trusted(e,c);if(a&&ASSETS.includes(c.dataset.doricAsset)){setCamera(a,c.dataset.doricAsset,'whole');refresh()}});
 for(const c of root.querySelectorAll('[data-doric-view]'))c.addEventListener('click',e=>{const a=trusted(e,c);if(a&&VIEWS.includes(c.dataset.doricView)&&(asset==='direct'||c.dataset.doricView!=='card')){setCamera(a,asset,c.dataset.doricView);refresh()}});
 $('artwork').addEventListener('click',e=>{const a=trusted(e,$('artwork'));if(a&&asset==='direct'){retireGesture();artwork=!artwork;rig.setArtwork(artwork);refresh()}});
 const rectArray=b=>[b.left,b.top,b.right,b.bottom,b.width,b.height],sameRect=(a,b)=>rectArray(b).every((v,i)=>v===a[i]);
 // Effective source projection custody, without observing raw or drawing. A
 // genuine compatible secondary touch need not retire the primary press until
 // it actually changes projection/zoom/backing; even a restored ABA is stale.
 function projectionWitness(){const m=camera?.projectionMatrix?.elements,z=camera?.zoom,w=canvas.width,h=canvas.height;if(!Array.isArray(m)||m.length!==16||!m.every(Number.isFinite)||!Number.isFinite(z)||z<=0||!Number.isSafeInteger(w)||w<=0||!Number.isSafeInteger(h)||h<=0)return null;return [z,w,h,...m]}
 const sameProjection=(a,b)=>!!a&&!!b&&a.length===19&&b.length===19&&a.every((v,i)=>Object.is(v,b[i]));
 function retireProjection(){if(down&&!sameProjection(down.projection,projectionWitness()))retireGesture()}
 const orbitChanged=()=>{retireProjection();draw()};
 const own=e=>trustedAt(e,canvas)&&e.target===canvas&&canvas.ownerDocument===document&&canvas.isConnected&&pointerTypes.includes(e.pointerType)&&Number.isInteger(e.pointerId)&&e.pointerId>=0;
 const sameGesture=e=>own(e)&&down&&e.pointerId===down.id&&e.pointerType===down.type;
 function hit(e,b){camera.updateMatrixWorld(true);const ray=new T.Raycaster();ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},camera);return rig.nearest(ray)}
 function sameHit(a,b){return !!a&&!!b&&a.asset===b.asset&&a.sourceUUID===b.sourceUUID&&a.index===b.index&&a.action===b.action&&a.value===b.value}
 canvas.addEventListener('pointerdown',e=>{if(!own(e))return;if(down&&(e.pointerId!==down.id||e.pointerType!==down.type))return;down=null;const b=pointerCanvasPoint(e,canvas,document);if(!b)return;if(e.isPrimary!==true||e.button!==0||e.buttons!==1)return;const projection=projectionWitness();if(!projection)return;const a=trusted(e,canvas);if(!a)return;try{const h=hit(e,b);if(h)down={a,id:e.pointerId,type:e.pointerType,x:e.clientX,y:e.clientY,rect:rectArray(b),epoch:viewEpoch,asset,view,projection,hit:h}}catch{fail('Original source selection unavailable. Reopen explicitly.')}});
 const invalidHeldMask=e=>e.pointerType!=='touch'&&e.buttons!==1;
 const retireUnheld=e=>{if(down&&e.pointerId===down.id&&e.pointerType===down.type)down=null};
 canvas.addEventListener('pointermove',e=>{if(sameGesture(e)&&(invalidHeldMask(e)||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY)||Math.hypot(down.x-e.clientX,down.y-e.clientY)>5))down=null});
 const retireMatching=e=>{if(sameGesture(e))down=null};
 canvas.addEventListener('pointercancel',retireMatching);canvas.addEventListener('lostpointercapture',retireMatching);
 canvas.addEventListener('wheel',e=>{if(trustedAt(e,canvas)&&e.target===canvas&&down)retireGesture()},{capture:true,passive:true});
 canvas.addEventListener('pointerup',e=>{if(!sameGesture(e))return;const d=down;down=null;const b=pointerCanvasPoint(e,canvas,document);if(!b||!sameRect(d.rect,b)||!sameProjection(d.projection,projectionWitness())||d.epoch!==viewEpoch||d.asset!==asset||d.view!==view||e.isPrimary!==true||e.button!==0||e.buttons!==0||Math.hypot(d.x-e.clientX,d.y-e.clientY)>5)return;
  if(!gate(d.a))return;try{const h=hit(e,b);if(!sameHit(h,d.hit)||!gate(d.a))return;
   feature=h.originalName+' · original '+(h.asset==='history'?'historical cabinet surface':h.kind==='card'?'detached card panel (read-only archive navigation)':h.kind==='card-static'?'static detached exhibit surface':'static dormant cabinet surface')+'.';$('feature').textContent=feature;
   if(h.action&&gate(d.a,true))act(h.action,h.value,d.a);
  }catch{fail('Original source selection unavailable. Reopen explicitly.')}
 });
 hide('Verifying exact original Doric LEDD_1 static sources and detached fixed cards…','loading');
 if(storageDenied){fail('Storage unreadable; reopen for a fresh card record.');return}
 const initial=auth.begin();if(!initial.known||terminal)return;
 const bootCurrent=()=>!terminal&&auth.same(initial,false);
 try{
  const b={};for(const [k,v]of Object.entries(SOURCES)){b[k]=await verifiedBytes(v.path,v.bytes,v.sha256,undefined,bootCurrent);if(!bootCurrent())return;}
  const url=URL.createObjectURL(new Blob([b.solver],{type:'text/javascript'}));let solver;try{solver=await import(/* @vite-ignore */url)}finally{URL.revokeObjectURL(url)}
  if(!bootCurrent())return;const decoder=new TextDecoder('utf-8',{fatal:true}),manifest=JSON.parse(decoder.decode(b.interaction));codec=createCodec(solver,JSON.parse(decoder.decode(b.archive)),JSON.parse(decoder.decode(b.example)));
  const historyBytes=await new Response(new Blob([b.history]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();if(!bootCurrent())return;
  const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',historyBytes))].map(v=>v.toString(16).padStart(2,'0')).join('');if(!bootCurrent())return;
  if(historyBytes.byteLength!==HISTORY_DECODED.bytes||hash!==HISTORY_DECODED.sha256)throw Error('Original installed history bytes changed');
  const loader=new GLTFLoader();const direct=await loader.parseAsync(b.model,'');if(!bootCurrent())return;const historical=await loader.parseAsync(historyBytes,'');if(!bootCurrent())return;
  rig=buildRig(direct,historical,b.model,historyBytes,manifest);rig.root.visible=false;
  auth.bind(codec,initial);if(!bootCurrent())return;
  context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});if(!context||!bootCurrent()||context.isContextLost())throw Error('Native graphics unavailable');
  renderer=Reflect.construct(T.WebGLRenderer,[{canvas,context,alpha:false,antialias:true}]);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;
  scene=new T.Scene();camera=new T.OrthographicCamera(-.25,.25,.25,-.25,.001,5);scene.add(new T.HemisphereLight(0xffffff,0x687674,2.8));const sun=new T.DirectionalLight(0xffffff,3);sun.position.set(.44,.74,.88);const fill=new T.DirectionalLight(0xffffff,.8);fill.position.set(-.46,.35,-.60);scene.add(sun,fill,rig.root);
  if(!bootCurrent())return;if(context.isContextLost())throw Error('Native graphics unavailable before source attachment');if(!window.BTSViewer?.attach)throw Error('Shared viewer unavailable');
  // The shared viewer keeps its cached theme, original clear/restore and RAF.
  // Only this instance's exact dark display-matte clear changes; no model material does.
  const originalClear=renderer.setClearColor;
  renderer.setClearColor=function(...args){
   if(this===renderer&&args.length===2&&args[0]==='#302f2d'&&document.documentElement.dataset.theme==='dark')args[0]='#10100f';
   return Reflect.apply(originalClear,this,args);
  };
  window.BTSViewer.attach(renderer);installOuterRender(renderer,(s,c)=>s===scene&&c===camera&&!!gate()&&!canvas.hidden&&rig.root.visible,()=>fail('Original source rendering unavailable. Reopen explicitly.'));
  const removeGuard=guardCanvasPointers(canvas);retireOrbit=removeGuard;orbit=new OrbitControls(camera,canvas);const disposeOrbit=bindNativeOrbitPointers(orbit,canvas,retireUnheld);retireOrbit=()=>{orbit.enabled=false;try{disposeOrbit()}finally{removeGuard()}};
  orbit.enableDamping=false;orbit.enablePan=true;orbit.addEventListener('change',orbitChanged);if(!bootCurrent())return;sourceOK=true;
  const resize=()=>{if(terminal)return;try{const b=host.getBoundingClientRect(),next=[b.width,b.height],changed=!lastViewport||next.some((v,i)=>!Object.is(v,lastViewport[i]));if(down&&(!sameRect(down.rect,canvas.getBoundingClientRect())||!sameProjection(down.projection,projectionWitness())))retireGesture();if(changed)retireGesture();lastViewport=next;if(!changed)return;if(!gate(null,false,false))return;if(b.width>0&&b.height>0){renderer.setSize(Math.floor(b.width),Math.floor(b.height),false);cameraProjection();retireProjection();draw()}}catch{fail('Original source viewport unavailable.')}};
  resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);
  const layoutChanged=()=>{if(down&&(!sameRect(down.rect,canvas.getBoundingClientRect())||!sameProjection(down.projection,projectionWitness())))retireGesture()};layoutObserver=new MutationObserver(layoutChanged);for(const e of [root,host,canvas])layoutObserver.observe(e,{attributes:true,attributeFilter:['style','class','hidden','width','height']});
  window.addEventListener('scroll',layoutChanged,true);window.addEventListener('resize',layoutChanged,true);retireLayout=()=>{window.removeEventListener('scroll',layoutChanged,true);window.removeEventListener('resize',layoutChanged,true)};
  function theme(){if(terminal)return;const palette=getComputedStyle(document.documentElement).getPropertyValue('--panel').trim()||'#302d28';if(palette===appliedPalette)return;if(!gate(null,false,false))return;try{appliedPalette=palette;renderer.setClearColor(palette);draw()}catch{fail('Virtual theme unavailable.')}}
  queue=deferredTheme({schedule:cb=>setTimeout(cb,0),cancel:id=>clearTimeout(id),apply:theme});observer=new MutationObserver(()=>{layoutChanged();queue.request()});observer.observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme','style']});theme();resize();
  const current=gate(null,false,false);if(current?.valid){rig.pose(codec.report(current.state));setCamera(current)}refresh();
  if(!terminal&&navigator.locks?.request){navigator.locks.request(KEY,{mode:'exclusive',ifAvailable:true},async lock=>{
    if(!lock||terminal||!bootCurrent()||!checkContext()){if(!terminal){leaseStatus='Another virtual writer holds the journal.';refresh()}return}
    await new Promise(done=>{if(terminal||!bootCurrent()){done();return}release=done;held=true;refresh()});if(!terminal){held=false;release=null;refresh()}
   }).catch(()=>{if(!terminal){leaseStatus='Native writer unavailable; read-only inspection.';refresh()}})}
 }catch{if(!terminal)fail('Verified original Doric LEDD_1 source unavailable. Reopen explicitly.')}
}
