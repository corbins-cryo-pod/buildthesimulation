import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {KEY,FIXTURE,SOURCES,HISTORY_DECODED,BANKS,LIMIT,MAX_BYTES,blankRaw,parseRaw,appendRaw,encodeUnits,decodeUnits,createCustody,projectResult,verifyFixture} from '../../../../public/equipment/10-13/passive-session.mjs';
import {ASSETS,VIEWS,buildRig,fixedView,validateMap,preserveHistoryMatrices} from './passive-rig.mjs';
import {paintPlot} from './passive-plot.mjs';
import {trustedAt,sourceStorageEvent,nativeLoss,installOuterRender,deferredTheme,verifiedBytes,guardCanvasPointers,bindNativeOrbitPointers,pointerCanvasPoint} from './passive-boundary.mjs';
const fmt=x=>Number.isFinite(x)?Number(x.toPrecision(7)).toString():'—';
const ids=['fixture','bank-label','site-label','local','world','revision','result','source','field','lease-label'];
const viewNames={shank:'Original detailed shank',assembly:'Separate original reference assembly',history:'Separate historical installed display'};
const pointerTypes=['mouse','pen','touch'];
// Below the shared viewer and final custody guard: only this station's native dark canvas.
function installDarkMatte(renderer,root,document){
 const original=renderer.render;
 renderer.render=function(...args){
  if(document.documentElement.dataset.theme!=='dark'||renderer.getRenderTarget()||renderer.xr?.isPresenting)return Reflect.apply(original,this,args);
  const matte=getComputedStyle(root).getPropertyValue('--nc-native-dark-matte').trim();
  if(!/^#[0-9a-f]{6}$/i.test(matte))throw Error('Virtual dark matte unavailable');
  const previous=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
  try{renderer.setClearColor(matte,alpha);return Reflect.apply(original,this,args)}
  finally{renderer.setClearColor(previous,alpha)}
 };
}
export async function startPassive(){
 const root=document.getElementById('nc-custody');if(!root)return;
 const $=id=>root.querySelector('#nc-'+id),canvas=$('model'),chart=$('chart'),dialog=$('consent'),file=$('file'),host=$('host');
 const allControls=()=>root.querySelectorAll('button,input,select');
 let storage,session,storageDenied=false;
 try{storage=window.localStorage}catch{storageDenied=true}
 try{session=window.sessionStorage}catch{}
 let held=false,release=null,terminal=false,sourceOK=false,context=null,renderer=null,scene=null,camera=null,orbit=null,rig=null,solver=null,map=null,archive=null;
 let pending=null,forensic=null,choice=null,arm=null,down=null,observer=null,queue=null,resizeObserver=null,layoutObserver=null,lostObserved=false;
 let retireOrbit=()=>{},retireLayout=()=>{},projected=null,asset='shank',view='site',viewEpoch=0,fieldHeight=.00014,lastViewport=null,leaseStatus='Native writer not held.';
 const visuals=[canvas,chart];
 function releaseWriter(){held=false;const r=release;release=null;r?.()}
 function retireGesture(){down=null;viewEpoch++}
 function hide(message,phase='unknown'){
  for(const c of visuals){c.hidden=true;c.setAttribute('hidden','');c.setAttribute('aria-hidden','true');delete c.dataset.ready}
  chart.replaceChildren();if(rig)rig.root.visible=false;if(orbit)orbit.enabled=false;
  root.dataset.phase=phase;root.dataset.authority='false';root.dataset.graphics='false';delete root.dataset.asset;delete root.dataset.view;
  for(const k of ids)$(k).textContent='—';
  for(const b of allControls())b.disabled=true;
  $('status').textContent=message;projected=null;retireGesture();if(dialog.open)dialog.close();pending=choice=arm=null;file.value='';
 }
 function withdraw(message){if(terminal)return;terminal=true;queue?.retire();observer?.disconnect();layoutObserver?.disconnect();resizeObserver?.disconnect();retireLayout();releaseWriter();try{retireOrbit()}catch{}forensic=null;hide(message)}
 const auth=createCustody({storage,holds:()=>held&&!terminal,onWithdraw:withdraw});
 function fail(message){auth.withdraw(message);if(!terminal)withdraw(message)}
 function checkContext(){
  if(terminal||!sourceOK||!context||!renderer)return false;
  try{if(!canvas.isConnected||canvas.ownerDocument!==document||context.canvas!==canvas||renderer.domElement!==canvas||renderer.getContext()!==context){fail('Current renderer identity unavailable. Reopen explicitly.');return false}
   if(context.isContextLost()){fail('Graphics unavailable. Reopen for the exact saved virtual record.');return false}
  }catch{fail('Graphics unavailable. Reopen explicitly.');return false}return true;
 }
 function gate(token=null,write=false,valid=true){
  if(terminal||!sourceOK||!checkContext())return null;const a=auth.current();
  if(!a.known||valid&&!a.valid||write&&!a.authority||token&&!auth.same(token,write))return null;return a;
 }
 function trusted(e,target,write=false,valid=true){return trustedAt(e,target)&&e.target===target&&!pending?gate(null,write,valid):null}
 function say(s){if(!terminal)$('status').textContent=s}
 window.addEventListener('storage',e=>{if(trustedAt(e,window))auth.relevant(sourceStorageEvent(e,storage,session),!sourceOK)},true);
 window.addEventListener('pagehide',e=>{if(trustedAt(e,window)&&(e.target===window||e.target===document))fail('Page closed. Reopen the exact saved virtual record.')},true);
 canvas.addEventListener('webglcontextlost',e=>{if(!nativeLoss(canvas,context,e)){e.stopImmediatePropagation();return}e.preventDefault();lostObserved=true;fail('Trusted native context loss. Saved virtual custody was not rewritten.')},true);
 canvas.addEventListener('webglcontextrestored',e=>{if(!trustedAt(e,canvas)||e.target!==canvas||!lostObserved||context?.isContextLost()!==false){e.stopImmediatePropagation();return}$('status').textContent='Native context restored. This page remains withdrawn; reopen explicitly.'},true);
 function show(c){c.hidden=false;c.removeAttribute('hidden');c.removeAttribute('aria-hidden');c.dataset.ready='true'}
 function hideChart(){chart.hidden=true;chart.setAttribute('hidden','');chart.setAttribute('aria-hidden','true');delete chart.dataset.ready;chart.replaceChildren()}
 function draw(){if(gate())renderer.render(scene,camera)}
 const selected=s=>map[s.bank*384+s.channel];
 function cameraProjection(){const b=host.getBoundingClientRect();if(b.width<=0||b.height<=0)return false;const aspect=b.width/b.height;camera.left=-fieldHeight*aspect/2;camera.right=fieldHeight*aspect/2;camera.top=fieldHeight/2;camera.bottom=-fieldHeight/2;camera.updateProjectionMatrix();return true}
 function setCamera(a,name=asset,preset=view){
  if(!gate(a))return;retireGesture();
  try{
   asset=name;view=name==='history'?'whole':preset;rig.selectAsset(asset);
   const f=fixedView(asset,view,selected(a.state),a.state.yShiftUm);fieldHeight=f.height;camera.near=f.near;camera.far=f.far;camera.zoom=1;
   camera.position.fromArray(f.eye);orbit.target.fromArray(f.target);orbit.minZoom=.5;orbit.maxZoom=30;cameraProjection();orbit.update();draw();
  }catch{fail('Fixed original source view unavailable. Reopen explicitly.')}
 }
 function configure(a){
  if(!gate(a,false,false))return;
  if(!a.valid){
   hide('Readable corrupt virtual journal. Download exact code units, then explicitly repair.','corrupt');
   if(!gate(a,false,false))return;root.dataset.graphics='true';$('download').disabled=typeof a.raw!=='string';$('repair').disabled=!a.authority||forensic!==a.raw;return
  }
  const s=a.state,p=selected(s);
  try{
   if(!projected||projected.raw!==a.raw)projected={raw:a.raw,result:projectResult(solver,map,s,archive)};
   if(!gate(a))return;
   rig.pose(s,map);if(!gate(a))return;rig.root.visible=true;show(canvas);orbit.enabled=true;
   root.dataset.phase=s.sealed?'sealed':s.preview?'replayed':'ready';root.dataset.authority=String(a.authority);root.dataset.graphics='true';root.dataset.asset=asset;root.dataset.view=view;
   $('fixture').textContent=FIXTURE;$('bank-label').textContent='Virtual group '+s.bank+' / index '+s.channel+' ('+BANKS[s.bank]+' geometric sites)';
   $('site-label').textContent='Site '+p.siteId+' / row '+p.row;
   $('local').textContent=[p.xUm,p.yUm,p.zUm].map(fmt).join(', ')+' µm';
   $('world').textContent=[p.xUm,p.yUm+s.yShiftUm,p.zUm].map(fmt).join(', ')+' µm';
   $('revision').textContent=s.revision+' / '+LIMIT+(s.sealed?' · sealed':'');$('source').textContent=viewNames[asset]+(asset==='history'?' · original historical fixture; no selectable site IDs.':' · exact original relief geometry and material; bank is a virtual index.');
   $('field').textContent=fmt(fieldHeight*1e3)+' mm preset vertical field at zoom 1';$('lease-label').textContent=a.authority?'Exclusive virtual writer':'Read-only virtual inspection';
   $('bank').value=String(s.bank);$('channel').max=String(BANKS[s.bank]-1);$('channel').value=String(s.channel);$('shift').value=String(s.yShiftUm);
   const r=projected.result;
   if(r){$('result').textContent='Site '+r.selected.siteId+' · '+fmt(r.selected.initialV*1e6)+' µV at synthetic t=0 · '+r.trace.timeS.length+' fixed samples. No measured data.';show(chart);paintPlot(chart,r)}
   else{$('result').textContent='No current synthetic replay. Select a site and evaluate the fixed archive.';hideChart()}
   for(const b of [ $('bank'),$('channel'),$('shift'),$('run'),$('seal')]){
    const action=b.dataset.ncAction;let enabled=a.authority&&!s.sealed&&!pending&&(s.revision<LIMIT-1||action==='seal');b.disabled=!enabled;
   }
   for(const b of root.querySelectorAll('[data-nc-asset]')){b.disabled=!!pending;b.setAttribute('aria-pressed',String(b.dataset.ncAsset===asset))}
   for(const b of root.querySelectorAll('[data-nc-view]')){b.disabled=!!pending||asset==='history'&&b.dataset.ncView!=='whole';b.setAttribute('aria-pressed',String(b.dataset.ncView===view))}
   $('download').disabled=!!pending;$('report').disabled=$('csv').disabled=!!pending||!r;$('repair').disabled=true;file.disabled=!!pending||!a.authority;
   if(!gate(a))return;say((s.sealed?'Virtual journal sealed.':s.preview?'Fixed synthetic archive evaluated.':'Original geometric site selected.')+' '+(a.authority?'Exclusive virtual custody.':leaseStatus));
   draw();
  }catch(error){fail('Verified original source projection unavailable. Reopen explicitly.')}
 }
 function refresh(){const a=gate(null,false,false);if(a)configure(a)}
 function act(action,value,a){
  if(!a||!gate(a,true)||pending)return;retireGesture();
  try{const c=parseRaw(appendRaw(a.raw,{action,value}));projectResult(solver,map,c.state,archive)}catch(e){if(!terminal&&gate(a,true)){const s=a.state;$('bank').value=String(s.bank);$('channel').value=String(s.channel);$('shift').value=String(s.yShiftUm);say('Virtual review refused: '+e.message)}return}
  if(!gate(a,true))return;const r=auth.apply({action,value},a);
  if(!r.ok){if(!terminal){refresh();say(r.message)}return}
  projected=null;
  try{if(['bank','channel','site','shift'].includes(action)&&gate(r.view)){rig.pose(r.view.state,map);if(asset!=='history')setCamera(r.view)}}catch{fail('Original source projection unavailable. Reopen explicitly.');return}
  refresh();
 }
 function download(data,name,mime){const url=URL.createObjectURL(new Blob([data],{type:mime})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 $('download').addEventListener('click',e=>{
  const a=trusted(e,$('download'),false,false);if(!a)return;
  if(!gate(a,false,false))return;download(encodeUnits(a.raw??blankRaw()),a.valid?'10-13-virtual-journal.utf16le':'10-13-unvalidated-exact.utf16le','application/octet-stream');
  if(!a.valid&&gate(a,false,false)){forensic=a.raw;refresh()}
 });
 function showConsent(kind,record,token){
  if(pending||!gate(token,true,kind!=='repair'))return;retireGesture();
  pending={kind,record,token};$('consent-text').textContent=kind==='repair'?'Replace the current readable corrupt virtual journal with a new empty virtual journal? Exact forensic bytes remain in your download.':'Replace current inert site-review custody with the validated imported journal?';
  dialog.showModal();for(const b of allControls())if(!dialog.contains(b))b.disabled=true;$('affirm').disabled=$('cancel').disabled=false;$('affirm').focus();
 }
 function cancel(){if(!pending)return;pending=null;dialog.close();refresh()}
 $('cancel').addEventListener('click',e=>{if(trustedAt(e,$('cancel'))&&e.target===$('cancel'))cancel()});
 dialog.addEventListener('cancel',e=>{if(!trustedAt(e,dialog)||e.target!==dialog)return;e.preventDefault();cancel()});
 $('affirm').addEventListener('click',e=>{
  if(!trustedAt(e,$('affirm'))||e.target!==$('affirm')||!pending)return;const p=pending;pending=null;dialog.close();
  if(!gate(p.token,true,p.kind!=='repair')){if(!terminal){refresh();say('Stale consent refused.')}return}
  try{projectResult(solver,map,parseRaw(p.record).state,archive)}catch(e){if(!terminal){refresh();say('Invalid virtual report.')}return}
  if(!gate(p.token,true,p.kind!=='repair'))return;const r=auth.replace(p.record,p.token,{repair:p.kind==='repair',forensic});forensic=null;projected=null;
  if(r.ok){try{if(gate(r.view)){rig.pose(r.view.state,map);setCamera(r.view)}}catch{fail('Imported original source projection unavailable.');return}refresh()}else if(!terminal){refresh();say(r.message)}
 });
 $('repair').addEventListener('click',e=>{const a=trusted(e,$('repair'),true,false);if(a&&!a.valid&&forensic===a.raw)showConsent('repair',blankRaw(),a)});
 file.addEventListener('click',e=>{if(!trustedAt(e,file)||e.target!==file)return;choice=trusted(e,file,true);arm=null});
 file.addEventListener('input',e=>{if(!trustedAt(e,file)||e.target!==file)return;const a=choice&&gate(choice,true)&&file.files?.length===1?choice:null;arm=a?{a,file:file.files[0]}:null});
 file.addEventListener('change',async e=>{
  if(!trustedAt(e,file)||e.target!==file)return;const p=arm;arm=choice=null;
  if(!p||file.files?.length!==1||file.files[0]!==p.file||!gate(p.a,true))return;
  try{if(!p.file.size||p.file.size>MAX_BYTES)throw Error('Virtual journal file size invalid');const bytes=new Uint8Array(await p.file.arrayBuffer());if(!gate(p.a,true))return;
   const raw=decodeUnits(bytes),parsed=parseRaw(raw);projectResult(solver,map,parsed.state,archive);if(!gate(p.a,true))return;showConsent('import',raw,p.a);
  }catch(e){if(!terminal)say('Import refused: '+e.message)}finally{file.value=''}
 });
 for(const [id,make,type,ext] of [['report',r=>JSON.stringify(r,null,2)+'\n','application/json','json'],['csv',r=>solver.csv(r),'text/csv','csv']]){
  const b=$(id);b.addEventListener('click',e=>{const a=trusted(e,b);if(!a)return;try{const r=projectResult(solver,map,a.state,archive);if(!r)return;const bytes=make(r);if(!gate(a))return;download(bytes,'10-13-synthetic-site-'+r.selected.siteId+'.'+ext,type)}catch(e){if(!terminal)say('Synthetic report unavailable.')}})
 }
 for(const id of ['bank','channel','shift']){const b=$(id);b.addEventListener('change',e=>{const a=trusted(e,b,true);if(!a)return;const v=id==='bank'?Number(b.value):b.valueAsNumber;act(id,v,a)})}
 for(const id of ['run','seal']){const b=$(id);b.addEventListener('click',e=>act(id,null,trusted(e,b,true)))}
 for(const b of root.querySelectorAll('[data-nc-asset]'))b.addEventListener('click',e=>{const a=trusted(e,b);if(a&&ASSETS.includes(b.dataset.ncAsset)){setCamera(a,b.dataset.ncAsset,b.dataset.ncAsset==='history'?'whole':b.dataset.ncAsset==='assembly'?'whole':'site');refresh()}});
 for(const b of root.querySelectorAll('[data-nc-view]'))b.addEventListener('click',e=>{const a=trusted(e,b);if(a&&VIEWS.includes(b.dataset.ncView)){setCamera(a,asset,b.dataset.ncView);refresh()}});
 const rectArray=b=>[b.left,b.top,b.right,b.bottom,b.width,b.height],sameRect=(a,b)=>rectArray(b).every((v,i)=>v===a[i]);
 const own=e=>trustedAt(e,canvas)&&e.target===canvas&&pointerTypes.includes(e.pointerType)&&Number.isInteger(e.pointerId)&&e.pointerId>=0;
 const sameGesture=e=>own(e)&&down&&e.pointerId===down.id&&e.pointerType===down.type;
 function hit(e,b){camera.updateMatrixWorld(true);const ray=new T.Raycaster();ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},camera);return rig.nearest(ray)}
 canvas.addEventListener('pointerdown',e=>{
  if(!own(e))return;
  if(down&&(e.pointerId!==down.id||e.pointerType!==down.type))return;
  const b=pointerCanvasPoint(e,canvas,document);if(!b)return;
  down=null;if(e.isPrimary!==true||e.button!==0||e.buttons!==1||asset==='history')return;
  const a=trusted(e,canvas,true);if(!a||a.state.sealed||a.state.revision>=LIMIT-1)return;try{const h=hit(e,b);if(h?.siteId!==null&&h?.siteId!==undefined)down={a,id:e.pointerId,type:e.pointerType,x:e.clientX,y:e.clientY,rect:rectArray(b),epoch:viewEpoch,asset,view,siteId:h.siteId,sourceUUID:h.sourceUUID}}catch{fail('Original source selection unavailable. Reopen explicitly.')}
 });
 const unheld=e=>e.pointerType!=='touch'&&e.buttons===0;
 const retireUnheld=e=>{if(down&&e.pointerId===down.id&&e.pointerType===down.type)down=null};
 canvas.addEventListener('pointermove',e=>{if(sameGesture(e)&&(unheld(e)||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY)||Math.hypot(down.x-e.clientX,down.y-e.clientY)>5))down=null});
 const retireMatching=e=>{if(sameGesture(e))down=null};
 canvas.addEventListener('pointercancel',retireMatching);canvas.addEventListener('lostpointercapture',retireMatching);
 canvas.addEventListener('wheel',e=>{if(trustedAt(e,canvas)&&e.target===canvas&&down)retireGesture()},{capture:true,passive:true});
 canvas.addEventListener('pointerup',e=>{
  if(!sameGesture(e))return;const d=down;down=null;const b=pointerCanvasPoint(e,canvas,document);
  if(!b||!sameRect(d.rect,b)||d.epoch!==viewEpoch||d.asset!==asset||d.view!==view||e.isPrimary!==true||e.button!==0||e.buttons!==0||Math.hypot(d.x-e.clientX,d.y-e.clientY)>5)return;
  if(!gate(d.a,true))return;try{const h=hit(e,b);if(h&&h.siteId===d.siteId&&h.sourceUUID===d.sourceUUID&&h.sourceAsset===d.asset&&gate(d.a,true))act('site',h.siteId,d.a)}catch{fail('Original source selection unavailable. Reopen explicitly.')}
 });
 hide('Verifying exact original Neuropixels 1.0 assets and synthetic archive…','loading');
 if(storageDenied){fail('Storage unreadable; reopen for a fresh virtual record.');return}
 const initial=auth.begin();if(!initial.known||terminal)return;
 const bootCurrent=()=>!terminal&&auth.same(initial,false);
 try{
  const values=await Promise.all(Object.entries(SOURCES).map(async([k,v])=>[k,await verifiedBytes(v.path,v.bytes,v.sha256,undefined,bootCurrent)]));if(!bootCurrent())return;const b=Object.fromEntries(values);
  const url=URL.createObjectURL(new Blob([b.solver],{type:'text/javascript'}));
  try{solver=await import(/* @vite-ignore */url)}finally{URL.revokeObjectURL(url)}
  if(!bootCurrent())return;
  const decoder=new TextDecoder('utf-8',{fatal:true});map=validateMap(solver.parseMap(decoder.decode(b.map)));archive=verifyFixture(solver,JSON.parse(decoder.decode(b.fixture)));
  const spec=JSON.parse(decoder.decode(b.specification));if(spec.revision!=='BTS-NPX1-R1'||spec.documented_nominal.site_count!==960||spec.documented_nominal.shank_thickness_mm!==.024)throw Error('Original specification identity unavailable');
  if(!bootCurrent())return;
  const historyBytes=await new Response(new Blob([b.history]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();if(!bootCurrent())return;
  const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',historyBytes))].map(v=>v.toString(16).padStart(2,'0')).join('');if(!bootCurrent())return;
  if(historyBytes.byteLength!==HISTORY_DECODED.bytes||hash!==HISTORY_DECODED.sha256)throw Error('Original installed history bytes changed');
  const loader=new GLTFLoader();const [shank,assembly,historical]=await Promise.all([loader.parseAsync(b.shank,''),loader.parseAsync(b.assembly,''),loader.parseAsync(historyBytes,'')]);if(!bootCurrent())return;
  rig=buildRig(shank.scene,assembly.scene,preserveHistoryMatrices(historical,historyBytes),map);rig.root.visible=false;
  context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});if(!context||!bootCurrent()||context.isContextLost())throw Error('Native graphics unavailable');
  // Explicit single attachment below: raw native constructor first, station
  // matte inner, then shared viewer/RAF, then the final custody boundary.
  renderer=Reflect.construct(T.WebGLRenderer,[{canvas,context,alpha:false,antialias:true}]);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;
  scene=new T.Scene();camera=new T.OrthographicCamera(-.0001,.0001,.0001,-.0001,.000001,3);scene.add(new T.HemisphereLight(0xfffaf0,0xb4b6c0,2.2));
  const a=new T.DirectionalLight(0xfff6e6,2.4);a.position.set(-1,2,3);scene.add(a);const f=new T.DirectionalLight(0xe8eeff,1.4);f.position.set(2,1,-1);scene.add(f,rig.root);
  if(!bootCurrent())return;if(context.isContextLost())throw Error('Native graphics unavailable before source attachment');
  if(!window.BTSViewer?.attach)throw Error('Shared viewer unavailable');
  installDarkMatte(renderer,root,document);
  window.BTSViewer.attach(renderer);installOuterRender(renderer,(s,c)=>s===scene&&c===camera&&!!gate()&&!canvas.hidden&&rig.root.visible,()=>fail('Original source rendering unavailable. Reopen explicitly.'));
  const removeGuard=guardCanvasPointers(canvas);retireOrbit=removeGuard;orbit=new OrbitControls(camera,canvas);const disposeOrbit=bindNativeOrbitPointers(orbit,canvas,retireUnheld);retireOrbit=()=>{orbit.enabled=false;try{disposeOrbit()}finally{removeGuard()}};
  orbit.enableDamping=false;orbit.enablePan=true;orbit.addEventListener('change',()=>draw());
  if(!bootCurrent())return;sourceOK=true;
  const resize=()=>{const a=gate(null,false,false);if(!a)return;try{const b=host.getBoundingClientRect(),next=[b.width,b.height];if(!lastViewport||next.some((v,i)=>v!==lastViewport[i])||down&&!sameRect(down.rect,canvas.getBoundingClientRect()))retireGesture();lastViewport=next;if(b.width>0&&b.height>0){renderer.setSize(Math.floor(b.width),Math.floor(b.height),false);cameraProjection();if(a.valid&&projected?.raw===a.raw&&projected.result&&!chart.hidden){if(gate(a))paintPlot(chart,projected.result)}draw()}}catch{fail('Original source viewport unavailable.')}}
  resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);
  const layoutChanged=()=>{if(down)retireGesture()};
  layoutObserver=new MutationObserver(layoutChanged);for(const e of [root,host,canvas])layoutObserver.observe(e,{attributes:true,attributeFilter:['style','class','hidden','width','height']});
  window.addEventListener('scroll',layoutChanged,true);window.addEventListener('resize',layoutChanged,true);retireLayout=()=>{window.removeEventListener('scroll',layoutChanged,true);window.removeEventListener('resize',layoutChanged,true)};
  function theme(){if(!gate(null,false,false))return;try{renderer.setClearColor(getComputedStyle(document.documentElement).getPropertyValue('--panel').trim()||'#302d28');draw()}catch{fail('Virtual theme unavailable.')}}
  queue=deferredTheme({schedule:cb=>setTimeout(cb,0),cancel:id=>clearTimeout(id),apply:theme});
  observer=new MutationObserver(()=>{layoutChanged();queue.request()});observer.observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme','style']});theme();resize();
  const current=gate(null,false,false);if(current?.valid){rig.pose(current.state,map);setCamera(current)}refresh();
  if(!terminal&&navigator.locks?.request){
   navigator.locks.request(KEY,{mode:'exclusive',ifAvailable:true},async lock=>{
    if(!lock||terminal||!bootCurrent()||!checkContext()){if(!terminal){leaseStatus='Another virtual writer holds the journal.';refresh()}return}
    await new Promise(done=>{if(terminal||!bootCurrent()){done();return}release=done;held=true;refresh()});
    if(!terminal){held=false;release=null;refresh()}
   }).catch(()=>{if(!terminal){leaseStatus='Native writer unavailable; read-only inspection.';refresh()}});
  }
 }catch(e){if(!terminal)fail('Verified original Neuropixels source unavailable. Reopen explicitly.')}
}
