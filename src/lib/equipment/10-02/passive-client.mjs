import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {KEY,FIXTURE,MODEL_SHA,SOLVER_SHA,MANIFEST_SHA,ARCHIVE_SHA,LIMIT,MAX_BYTES,blankRaw,parseRaw,appendRaw,encodeUnits,decodeUnits,createCustody,projectResult,profileInput} from '../../../../public/equipment/10-02/passive-session.mjs';
import {buildPassiveRig,POSES,displayFractions,mixFractions} from './passive-rig.mjs';
import {paintPlot} from './passive-plot.mjs';
import {trustedAt,sourceStorageEvent,nativeLoss,installOuterRender,deferredTheme,verifiedBytes,guardCanvasPointers,bindNativeOrbitPointers,pointerCanvasPoint} from './passive-boundary.mjs';
const MODEL='/equipment/10-02/digidata-1550b.glb',SOLVER='/equipment/10-02/adc.mjs',MANIFEST='/equipment/10-02/xr-manifest.json',ARCHIVE='/equipment/10-02/multiclamp-input.json';
const fmt=n=>Number.isFinite(n)?Number(n.toPrecision(6)).toString():'—';
const readable={ramp:'Original signed ramp',dual:'Two supplied synthetic channels',archive:'Archived synthetic ideal-circuit handoff'};
const messages={'ready':'Inert ADC fixture ready.','acquired':'Virtual digitization complete.','blocked-power':'Virtual acquisition refused: display power state is off.','blocked-usb':'Virtual acquisition refused: host display disconnected.','blocked-source':'Virtual acquisition refused: dry source plug parked.','blocked-map':'Virtual acquisition refused: two supplied channels do not fit beyond AI7.','parked':'Inert virtual fixture parked.'};
export async function startPassive(){
 const root=document.getElementById('pc-custody');if(!root)return;
 const $=id=>root.querySelector('#pc-'+id),canvas=$('model'),chart=$('chart'),dialog=$('consent'),file=$('file');
 const allControls=()=>root.querySelectorAll('button,input');
 let storage,session,storageDenied=false;
 try{storage=window.localStorage}catch{storageDenied=true}
 try{session=window.sessionStorage}catch{}
 let held=false,release=null,terminal=false,sourceOK=false,context=null,renderer=null,scene=null,camera=null,orbit=null,rig=null,solver=null,archive=null;
 let pending=null,forensic=null,choice=null,arm=null,down=null,busy=false,raf=null,moveToken=0,observer=null,queue=null,resizeObserver=null,lostObserved=false;
 let retireOrbitInput=()=>{};
 let projected=null,currentPose='bench',leaseStatus='Native writer not held.',selection='None';
 const visuals=[canvas,chart];
 function state(){return auth.current()}
 function stopMove(){moveToken++;if(raf!==null)cancelAnimationFrame(raf);raf=null;busy=false}
 function releaseWriter(){held=false;const r=release;release=null;r?.()}
 function retireTheme(){queue?.retire();observer?.disconnect()}
 function hide(message,phase='unknown'){
  for(const c of visuals){c.hidden=true;c.setAttribute('hidden','');c.setAttribute('aria-hidden','true');delete c.dataset.ready}
  chart.replaceChildren();$('samples').replaceChildren();if(rig)rig.root.visible=false;if(orbit)orbit.enabled=false;
  root.dataset.phase=phase;root.dataset.authority='false';root.dataset.graphics='false';root.dataset.motion='false';delete root.dataset.profile;
  for(const id of ['fixture','power','usb','connector','first','rate','profile','revision','acquisitions','selection','result','fit','plot-title','source'])$(id).textContent='—';
  for(const b of allControls())b.disabled=true;
  $('status').textContent=message;projected=null;
  if(dialog.open)dialog.close();pending=choice=arm=down=null;file.value='';
 }
 function withdraw(message){if(terminal)return;terminal=true;retireTheme();stopMove();releaseWriter();try{retireOrbitInput()}catch{}resizeObserver?.disconnect();forensic=null;hide(message)}
 const auth=createCustody({storage,holds:()=>held&&!terminal,onWithdraw:withdraw});
 function fail(message){auth.withdraw(message);if(!terminal)withdraw(message)}
 function checkContext(){
  if(terminal||!sourceOK||!context||!renderer)return false;
  try{
   if(!canvas.isConnected||context.canvas!==canvas||renderer.domElement!==canvas||renderer.getContext()!==context){fail('Renderer identity unavailable. Reopen explicitly.');return false}
   if(context.isContextLost()){fail('Graphics unavailable. Reopen explicitly; saved virtual custody has not been rewritten.');return false}
  }catch{fail('Graphics unavailable. Reopen explicitly.');return false}
  return true;
 }
 function gate(token=null,write=false,valid=true){
  if(terminal||!sourceOK||!checkContext())return null;
  const a=state();if(!a.known||valid&&!a.valid||write&&!a.authority||token&&!auth.same(token,write))return null;
  return a;
 }
 function trusted(event,target,write=false,valid=true){return trustedAt(event,target)&&!pending&&!busy?gate(null,write,valid):null}
 function say(text){if(!terminal)$('status').textContent=text}
 window.addEventListener('storage',event=>{if(trustedAt(event,window))auth.relevant(sourceStorageEvent(event,storage,session),!sourceOK)},true);
 canvas.addEventListener('webglcontextlost',e=>{
  if(!nativeLoss(canvas,context,e)){e.stopImmediatePropagation();return}
  e.preventDefault();lostObserved=true;fail('Trusted native graphics loss. Reopen for the exact inert checkpoint; no physical process or new record was fabricated.');
 },true);
 canvas.addEventListener('webglcontextrestored',e=>{
  if(!trustedAt(e,canvas)||e.target!==canvas||!lostObserved||context?.isContextLost()!==false){e.stopImmediatePropagation();return}
  $('status').textContent='Native context restored; this page remains withdrawn. Reopen explicitly.';
 },true);
 window.addEventListener('pagehide',e=>{if(trustedAt(e,window)&&(e.target===window||e.target===document))fail('Page closed. Reopen for exact saved custody.')},true);
 function draw(){if(gate())renderer.render(scene,camera)}
 function show(c){c.hidden=false;c.removeAttribute('hidden');c.removeAttribute('aria-hidden');c.dataset.ready='true'}
 function hideChart(){chart.hidden=true;chart.setAttribute('hidden','');chart.setAttribute('aria-hidden','true');delete chart.dataset.ready;chart.replaceChildren()}
 function paintResults(r){
  $('samples').replaceChildren();if(!r){hideChart();$('plot-title').textContent='Nominal digitization';$('result').textContent='No current virtual record.';$('fit').textContent='—';return}
  $('plot-title').textContent='Nominal input-referred voltage';
  const overload=r.channels.reduce((n,c)=>n+c.overload.filter(k=>k!==0).length,0);
  $('result').textContent=r.sampleId+' · source revision '+r.parentRevision+' · selected output revision '+r.revision+' · '+r.channels[0].codes.length+' samples per channel · '+overload+' overload flag(s).';
  $('fit').textContent='Source t₀ '+fmt(r.t0S)+' s; nominal shared interval '+fmt(r.dtS*1000)+' ms; '+r.channels.map(c=>c.terminal+': '+c.id).join(' · ')+'. No measured data.';
  for(const c of r.channels){const count=c.codes.length;for(const i of [...new Set([0,Math.floor((count-1)/2),count-1])]){const p=document.createElement('p');p.textContent=c.terminal+' n='+i+': '+fmt(c.samples[i])+' V, signed code '+c.codes[i]+(c.overload[i]===0?', in range':c.overload[i]>0?', high overload':', low overload');$('samples').append(p)}}
  show(chart);paintPlot(chart,r);
 }
 function renderState(a,updatePose=true){
  if(!gate(a,false,false))return;
  if(!a.valid){
   hide('Readable corrupt virtual journal. Download exact code units, then explicitly repair.','corrupt');
   if(!gate(a,false,false))return;
   root.dataset.graphics='true';$('download').disabled=typeof a.raw!=='string';$('repair').disabled=!a.authority||forensic!==a.raw;return
  }
  const s=a.state;
  try{
   if(!projected||projected.raw!==a.raw)projected={raw:a.raw,result:projectResult(solver,s,archive)};
   if(!gate(a))return;
   if(updatePose)rig.pose(s,displayFractions(s),projected.result);
   if(!gate(a))return;
   rig.root.visible=true;show(canvas);orbit.enabled=!busy;root.dataset.phase=s.last.startsWith('blocked')?'blocked':s.last==='parked'?'parked':s.capture?'acquired':'ready';root.dataset.authority=String(a.authority);root.dataset.graphics='true';root.dataset.motion=String(busy);root.dataset.profile=s.profile;
   $('fixture').textContent=FIXTURE;$('power').textContent=s.power?'On (virtual)':'Off (virtual)';$('usb').textContent=s.usb?'Connected display':'Disconnected display';$('connector').textContent=s.connected?'Seated display':'Dry parked display';
   $('first').textContent='AI'+s.firstInput;$('rate').textContent=String(s.rateHz)+' Hz';
   $('profile').textContent=readable[s.profile];$('revision').textContent=s.revision+' / '+LIMIT;$('acquisitions').textContent=String(s.acquisitions);$('selection').textContent=selection;
   $('source').textContent='Original metric 1550B source · 46 named nodes, 13,468 triangles; dry plug movement and flex inferred.';
   if(busy){hideChart();$('samples').replaceChildren();$('plot-title').textContent='Virtual connector movement';$('result').textContent='Inert display movement in progress; no acquisition.';$('fit').textContent='—'}else paintResults(projected.result);
   for(const b of root.querySelectorAll('[data-pc-action]')){
    const action=b.dataset.pcAction,value=eventValue(b);
    let enabled=a.authority&&!busy&&!pending;if(enabled)try{appendRaw(a.raw,{action,value})}catch{enabled=false}b.disabled=!enabled;
    if(action==='power')b.textContent=s.power?'Virtual power off':'Virtual power on';
    if(action==='usb')b.textContent=s.usb?'Disconnect host display':'Connect host display';
    if(action==='connected')b.textContent=s.connected?'Dry park source plug':'Seat virtual source plug';
    if(action==='map')b.setAttribute('aria-pressed',String(value===s.firstInput));if(action==='rate')b.setAttribute('aria-pressed',String(value===s.rateHz));
    if(action==='profile')b.setAttribute('aria-pressed',String(value===s.profile));
   }
   for(const b of root.querySelectorAll('[data-pc-view]'))b.disabled=busy||!!pending;
   $('download').disabled=busy||!!pending;$('report').disabled=busy||!!pending||!projected.result;$('csv').disabled=$('report').disabled;$('replay-1').disabled=$('report').disabled;$('replay-2').disabled=$('report').disabled||projected.result?.channels.length!==2;$('repair').disabled=true;
   file.disabled=busy||!!pending||!a.authority;
   if(!gate(a))return;
   const m=messages[s.last]??'Inert virtual custody.';
   say(busy?'Moving the virtual source geometry only…':m+' '+(a.authority?'Exclusive virtual custody.':leaseStatus));
   draw();
  }catch(e){fail('Verified virtual source projection failed; reopen explicitly.')}
 }
 function refresh(){const a=gate(null,false,false);if(a)renderState(a)}
 function move(before,after){
  busy=true;const token=++moveToken,a=displayFractions(before.state),b=displayFractions(after.state);
  try{rig.pose(after.state,a,null);renderState(after,false)}catch(error){fail('Virtual source movement unavailable. Reopen explicitly.');return}
  if(!gate(after)||token!==moveToken)return;
  let segment=0,start=null,last=0;
  function tick(ts){
   raf=null;if(token!==moveToken||!gate(after))return;
   if(start===null)start=ts;const t=Math.max(last,Math.min(1,Math.max(0,(ts-start)/220)));last=t;
   try{rig.pose(after.state,mixFractions(a,b,(segment+t)/3),null);draw()}catch(error){fail('Virtual source movement unavailable. Reopen explicitly.');return}
   if(token!==moveToken||!gate(after))return;
   if(t===1){segment++;start=null;last=0;if(segment===3){busy=false;refresh();return}}
   raf=requestAnimationFrame(tick);
  }
  raf=requestAnimationFrame(tick);
 }
 function act(action,value,a){
  if(!a||!gate(a,true)||busy||pending)return;
  try{const candidate=parseRaw(appendRaw(a.raw,{action,value}));projectResult(solver,candidate.state,archive)}catch(e){if(!terminal)say('Virtual operation refused: '+e.message);return}
  if(!gate(a,true))return;
  const r=auth.apply({action,value},a);
  if(!r.ok){if(!terminal){refresh();say(r.message)}return}
  projected=null;
  const before=displayFractions(a.state),after=displayFractions(r.view.state);
  if(Object.keys(before).some(k=>before[k]!==after[k]))move(a,r.view);else refresh();
 }
 function modelAction(hit,a){
  if(!hit?.action||!a)return;
  selection=hit.source??hit.object;act(hit.action,hit.value,a);
 }
 function pose(name,a){
  if(!gate(a)||!Object.hasOwn(POSES,name))return;down=null;currentPose=name;
  try{rig.setView(name);const p=POSES[name];camera.position.fromArray(p.from);orbit.target.fromArray(p.target);orbit.update();draw()}catch(error){fail('Virtual source view unavailable. Reopen explicitly.')}
 }
 function download(bytes,name,type='application/octet-stream'){
  const url=URL.createObjectURL(new Blob([bytes],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 $('download').addEventListener('click',e=>{
  const a=trusted(e,$('download'),false,false);if(!a)return;
  const bytes=encodeUnits(a.raw??blankRaw());if(!gate(a,false,false))return;
  download(bytes,a.valid?'10-02-passive-virtual-journal.utf16le':'10-02-unvalidated-exact.utf16le');
  if(!a.valid&&gate(a,false,false)){forensic=a.raw;refresh()}
 },false);
 function showConsent(kind,record,token){
  if(pending||!gate(token,true,kind!=='repair'))return;
  pending={kind,record,token};$('consent-text').textContent=kind==='repair'?'Replace the current readable corrupt journal with a new empty virtual journal? Exact forensic bytes remain in your download.':'Replace current inert ADC custody with the validated imported journal?';
  dialog.showModal();for(const b of allControls())if(!dialog.contains(b))b.disabled=true;
  $('affirm').disabled=$('cancel').disabled=false;$('affirm').focus();
 }
 function cancel(){if(!pending)return;pending=null;dialog.close();refresh()}
 $('cancel').addEventListener('click',e=>{if(trustedAt(e,$('cancel')))cancel()});
 dialog.addEventListener('cancel',e=>{if(!trustedAt(e,dialog))return;e.preventDefault();cancel()});
 $('affirm').addEventListener('click',e=>{
  if(!trustedAt(e,$('affirm'))||!pending)return;
  const p=pending;pending=null;dialog.close();
  if(!gate(p.token,true,p.kind!=='repair')){if(!terminal){refresh();say('Stale consent refused.')}return}
  try{projectResult(solver,parseRaw(p.record).state,archive)}catch(error){if(!terminal){refresh();say('Invalid imported virtual result: '+error.message)}return}
  if(!gate(p.token,true,p.kind!=='repair'))return;
  const r=auth.replace(p.record,p.token,{repair:p.kind==='repair',forensic});forensic=null;projected=null;
  if(r.ok)refresh();else if(!terminal){refresh();say(r.message)}
 });
 $('repair').addEventListener('click',e=>{const a=trusted(e,$('repair'),true,false);if(a&&!a.valid&&forensic===a.raw)showConsent('repair',blankRaw(),a)});
 file.addEventListener('click',e=>{choice=trusted(e,file,true);arm=null});
 file.addEventListener('input',e=>{const a=trustedAt(e,file)&&choice&&gate(choice,true)&&file.files?.length===1?choice:null;arm=a?{a,file:file.files[0]}:null});
 file.addEventListener('change',async e=>{
  const p=arm;arm=choice=null;
  if(!trustedAt(e,file)||!p||file.files?.length!==1||file.files[0]!==p.file||!gate(p.a,true))return;
  try{
   if(!p.file.size||p.file.size>MAX_BYTES)throw Error('Virtual journal file size invalid');
   const bytes=new Uint8Array(await p.file.arrayBuffer());if(!gate(p.a,true))return;
   const raw=decodeUnits(bytes),parsed=parseRaw(raw);projectResult(solver,parsed.state,archive);if(!gate(p.a,true))return;
   showConsent('import',raw,p.a);
  }catch(e){if(!terminal)say('Import refused: '+e.message)}finally{file.value=''}
 });
 for(const [id,make,type,ext] of [['report',r=>JSON.stringify(r,null,2)+'\n','application/json','json'],['csv',r=>solver.csv(r),'text/csv','csv'],['replay-1',r=>solver.scopeReplay(r,0),'text/csv','csv'],['replay-2',r=>solver.scopeReplay(r,1),'text/csv','csv']]){
  const b=$(id);b.addEventListener('click',e=>{
   const a=trusted(e,b);if(!a)return;
   try{const r=projectResult(solver,a.state,archive);if(!r||id==='replay-2'&&r.channels.length!==2)return;
    const bytes=make(r);if(!gate(a))return;
    download(bytes,'10-02-virtual-'+id+'-r'+r.revision+'.'+ext,type);
   }catch(error){if(!terminal)say('Virtual report unavailable: '+error.message)}
  });
 }
 function eventValue(b){return ['map','rate'].includes(b.dataset.pcAction)?Number(b.dataset.pcValue):b.dataset.pcValue??null}
 for(const b of root.querySelectorAll('[data-pc-action]'))b.addEventListener('click',e=>act(b.dataset.pcAction,eventValue(b),trusted(e,b,true)));
 for(const b of root.querySelectorAll('[data-pc-view]'))b.addEventListener('click',e=>{const a=trusted(e,b);if(a)pose(b.dataset.pcView,a)});
 const pointerRect=b=>[b.left,b.top,b.right,b.bottom,b.width,b.height];
 const samePointerRect=(prior,b)=>pointerRect(b).every((value,i)=>value===prior[i]);
 function pointerHit(e,b){
  camera.updateMatrixWorld(true);const ray=new T.Raycaster();ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},camera);
  return rig.firstHit(ray);
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!trustedAt(e,canvas)||e.target!==canvas)return;
  const b=pointerCanvasPoint(e,canvas,document);if(!b)return;
  down=null;if(e.isPrimary!==true||e.button!==0||e.buttons!==1)return;
  const a=trusted(e,canvas);if(!a)return;
  try{const hit=pointerHit(e,b);if(hit?.action)down={a,pointer:e.pointerId,x:e.clientX,y:e.clientY,rect:pointerRect(b),view:currentPose,source:hit.source,action:hit.action,value:hit.value}}catch(error){fail('Virtual source selection unavailable. Reopen explicitly.')}
 });
 const clearPointer=e=>{if(trustedAt(e,canvas)&&e.target===canvas&&down?.pointer===e.pointerId)down=null};
 canvas.addEventListener('pointermove',e=>{
  if(trustedAt(e,canvas)&&e.target===canvas&&down?.pointer===e.pointerId&&(!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY)||Math.hypot(down.x-e.clientX,down.y-e.clientY)>5))down=null;
 });
 canvas.addEventListener('pointercancel',clearPointer);
 canvas.addEventListener('lostpointercapture',clearPointer);
 canvas.addEventListener('pointerup',e=>{
  if(!trustedAt(e,canvas)||e.target!==canvas||!down||down.pointer!==e.pointerId)return;
  const d=down;down=null;
  const b=pointerCanvasPoint(e,canvas,document);
  if(!b||!samePointerRect(d.rect,b)||d.view!==currentPose||e.isPrimary!==true||e.button!==0||e.buttons!==0||Math.hypot(d.x-e.clientX,d.y-e.clientY)>5)return;
  const a=trusted(e,canvas);if(!a||!gate(d.a,false))return;
  try{const hit=pointerHit(e,b);if(hit&&hit.source===d.source&&hit.action===d.action&&hit.value===d.value&&gate(d.a,true))modelAction(hit,a)}catch(error){fail('Virtual source selection unavailable. Reopen explicitly.')}
 });
  hide('Verifying exact original source body and passive solver…','loading');
 if(storageDenied){fail('Storage unreadable; reopen for a fresh current view.');return}
 const initial=auth.begin();if(!initial.known||terminal)return;
 // This read-only boot token is never a writer. Every relevant native event
 // before source attachment retires it, even when the current value reverted.
 const bootCurrent=()=>!terminal&&auth.same(initial,false);
 try{
  const [sourceBytes,solverBytes,manifestBytes,archiveBytes]=await Promise.all([verifiedBytes(MODEL,644092,MODEL_SHA,undefined,bootCurrent),verifiedBytes(SOLVER,5133,SOLVER_SHA,undefined,bootCurrent),verifiedBytes(MANIFEST,3584,MANIFEST_SHA,undefined,bootCurrent),verifiedBytes(ARCHIVE,4617,ARCHIVE_SHA,undefined,bootCurrent)]);
  if(!bootCurrent())return;
  const url=URL.createObjectURL(new Blob([solverBytes],{type:'text/javascript'}));
  try{solver=await import(/* @vite-ignore */ url)}finally{URL.revokeObjectURL(url)}
  if(!bootCurrent())return;
  const decoder=new TextDecoder('utf-8',{fatal:true}),manifest=JSON.parse(decoder.decode(manifestBytes));archive=profileInput(solver,'archive',JSON.parse(decoder.decode(archiveBytes)));if(!bootCurrent())return;
  const donor=(await new GLTFLoader().parseAsync(sourceBytes,'')).scene;if(!bootCurrent())return;
  context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});if(!context)throw Error('WebGL2 unavailable');
  renderer=new T.WebGLRenderer({canvas,context,alpha:false,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;
  scene=new T.Scene();camera=new T.PerspectiveCamera(35,1,.003,5);
  scene.add(new T.HemisphereLight(0xfffaf0,0xb0bcc8,2.1));const key=new T.DirectionalLight(0xfff5e5,2.5);key.position.set(-1,2,2);scene.add(key);const fill=new T.DirectionalLight(0xe4ecff,1.35);fill.position.set(1,1,-2);scene.add(fill);
  if(!bootCurrent())return;
  if(context.isContextLost()){fail('Native graphics unavailable before source attachment.');return}
  rig=buildPassiveRig(donor,manifest);rig.root.visible=false;scene.add(rig.root);
  if(!bootCurrent())return;
  if(context.isContextLost()){fail('Native graphics unavailable before source attachment.');return}
  if(!window.BTSViewer?.attach)throw Error('Shared viewer theme owner unavailable');
  window.BTSViewer.attach(renderer);
  // Final instance boundary installed after the actual shared viewer wrap.
  installOuterRender(renderer,(s,c)=>s===scene&&c===camera&&!!gate()&&!canvas.hidden&&rig.root.visible,e=>fail('Source rendering failed; reopen explicitly.'));
  const removePointerGuard=guardCanvasPointers(canvas);retireOrbitInput=removePointerGuard;
  orbit=new OrbitControls(camera,canvas);
  const disposeOrbit=bindNativeOrbitPointers(orbit,canvas);
  retireOrbitInput=()=>{orbit.enabled=false;try{disposeOrbit()}finally{removePointerGuard()}};
  orbit.minDistance=.055;orbit.maxDistance=2.4;orbit.maxPolarAngle=.88*Math.PI;
  orbit.addEventListener('change',()=>{if(gate())draw()});
  if(!bootCurrent())return;
  sourceOK=true;
  let previousViewport=null;
  const resize=()=>{const a=gate(null,false,false);if(!a)return;try{const b=canvas.parentElement.getBoundingClientRect();const size=[b.width,b.height];if(down&&(!samePointerRect(down.rect,canvas.getBoundingClientRect())||!previousViewport||size.some((v,i)=>v!==previousViewport[i])))down=null;previousViewport=size;if(b.width>0&&b.height>0){renderer.setSize(Math.floor(b.width),Math.floor(b.height),false);camera.aspect=b.width/b.height;camera.updateProjectionMatrix();if(a.valid){if(projected?.raw===a.raw&&!chart.hidden&&!busy){if(gate(a))paintPlot(chart,projected.result)}draw()}}}catch(error){fail('Virtual viewport unavailable. Reopen explicitly.')}};
  const initialPose=POSES[currentPose];camera.position.fromArray(initialPose.from);orbit.target.fromArray(initialPose.target);orbit.update();
  resizeObserver=new ResizeObserver(resize);resizeObserver.observe(canvas.parentElement);resize();
  function theme(){if(!gate(null,false,false))return;try{renderer.setClearColor(getComputedStyle(document.documentElement).getPropertyValue('--panel').trim()||'#302d28');draw()}catch(error){fail('Virtual theme unavailable. Reopen explicitly.')}}
  queue=deferredTheme({schedule:cb=>setTimeout(cb,0),cancel:id=>clearTimeout(id),apply:theme});
  observer=new MutationObserver(queue.request);if(!terminal){observer.observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme','style']});theme()}
  refresh();
  if(!terminal&&navigator.locks?.request){
   const token=state();navigator.locks.request(KEY,{ifAvailable:true},async lock=>{
    if(!lock){leaseStatus='Read-only view; another page holds the native writer.';if(!terminal)refresh();return}
    if(terminal||!gate(token,false,false))return;
    await new Promise(resolve=>{if(terminal||!gate(token,false,false)){resolve();return}held=true;release=resolve;refresh()});
   }).catch(()=>{if(!terminal)fail('Native exclusive lock unavailable. Reopen explicitly.')});
  }else if(!terminal){leaseStatus='Native writer locking unavailable; read-only view.';refresh()}
 }catch(e){fail('Exact source unavailable: '+e.message)}
}
