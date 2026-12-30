import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {KEY,FIXTURE,MODEL_SHA,SOLVER_SHA,LIMIT,MAX_BYTES,CONTACTS,blankRaw,parseRaw,appendRaw,encodeUnits,decodeUnits,createCustody,projectResult} from '../../../../public/equipment/09-01/passive-session.mjs';
import {buildPassiveRig,POSES,displayFractions,mixFractions} from './passive-rig.mjs';
import {paintPlot} from './passive-plot.mjs';
import {trustedAt,sourceStorageEvent,nativeLoss,installOuterRender,deferredTheme,verifiedBytes} from './passive-boundary.mjs';
const MODEL='/equipment/09-01/reference-600-plus.glb',SOLVER='/equipment/09-01/solver.mjs';
const fmt=n=>Number.isFinite(n)?Number(n.toPrecision(6)).toString():'—';
const readable={parallel:'Ideal parallel RC',capacitor:'Ideal capacitor ramp',overload:'Ideal overload refusal'};
const messages={'ready':'Inert circuit ready for a virtual acquisition.','acquired':'Virtual acquisition complete.','blocked-power':'Virtual acquisition refused: power state is off.','blocked-connector':'Virtual acquisition refused: connector state is detached.','parked':'Inert virtual fixture parked.'};
export async function startPassive(){
 const root=document.getElementById('pc-custody');if(!root)return;
 const $=id=>root.querySelector('#pc-'+id),canvas=$('model'),chart=$('chart'),dialog=$('consent'),file=$('file');
 const allControls=()=>root.querySelectorAll('button,input');
 let storage,session,storageDenied=false;
 try{storage=window.localStorage}catch{storageDenied=true}
 try{session=window.sessionStorage}catch{}
 let held=false,release=null,terminal=false,sourceOK=false,context=null,renderer=null,scene=null,camera=null,orbit=null,rig=null,solver=null;
 let pending=null,forensic=null,choice=null,arm=null,down=null,busy=false,raf=null,moveToken=0,observer=null,queue=null,resizeObserver=null,lostObserved=false;
 let projected=null,currentPose='bench',leaseStatus='Native writer not held.',selection='None';
 const visuals=[canvas,chart];
 function state(){return auth.current()}
 function stopMove(){moveToken++;if(raf!==null)cancelAnimationFrame(raf);raf=null;busy=false}
 function releaseWriter(){held=false;const r=release;release=null;r?.()}
 function retireTheme(){queue?.retire();observer?.disconnect()}
 function hide(message,phase='unknown'){
  for(const c of visuals){c.hidden=true;c.setAttribute('hidden','');c.setAttribute('aria-hidden','true');delete c.dataset.ready}
  chart.replaceChildren();if(rig)rig.root.visible=false;if(orbit)orbit.enabled=false;
  root.dataset.phase=phase;root.dataset.authority='false';root.dataset.graphics='false';root.dataset.motion='false';delete root.dataset.profile;
  for(const id of ['fixture','power','connector','leads','profile','revision','acquisitions','selection','result','fit','plot-title','source'])$(id).textContent='—';
  for(const b of allControls())b.disabled=true;
  $('status').textContent=message;projected=null;
  if(dialog.open)dialog.close();pending=choice=arm=down=null;file.value='';
 }
 function withdraw(message){if(terminal)return;terminal=true;retireTheme();stopMove();releaseWriter();resizeObserver?.disconnect();forensic=null;hide(message)}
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
  if(!r){hideChart();$('plot-title').textContent='Nominal acquisition';$('result').textContent='No current virtual acquisition.';$('fit').textContent='—';return}
  const eis=r.configuration.mode==='eis',good=r.points.filter(p=>!p.overload);
  $('plot-title').textContent=eis?'Nyquist plot · simulated impedance':'Ideal capacitor ramp · simulated current';
  if(!good.length)$('result').textContent='r'+r.revision+' · '+r.overloadCount+' virtual readings withheld. No measured data.';
  else if(eis){
   const near=good.reduce((a,b)=>Math.abs(b.phaseDeg+45)<Math.abs(a.phaseDeg+45)?b:a,good[0]);
   $('result').textContent='r'+r.revision+' · Closest nominal −45° point: '+fmt(near.frequencyHz)+' Hz · Z′ '+fmt(near.reOhm)+' Ω · Z″ '+fmt(near.imOhm)+' Ω · |Z| '+fmt(near.magnitudeOhm)+' Ω · '+fmt(near.phaseDeg)+'° · '+r.overloadCount+' withheld.';
  }else{
   const y=good.map(p=>p.currentA*1e6);$('result').textContent='r'+r.revision+' · '+r.points.length+' synthetic points · signed current '+fmt(Math.min(...y))+' to '+fmt(Math.max(...y))+' µA · '+r.overloadCount+' withheld.';
  }
  const f=r.fit;
  $('fit').textContent=f?('Nominal fit: '+(f.totalResistanceOhm!==undefined?'R '+fmt(f.totalResistanceOhm)+' Ω':('Rs '+fmt(f.rsOhm)+' Ω · Rp '+fmt(f.rpOhm)+' Ω'))+' · C '+fmt(f.cF*1e6)+' µF · complex residual '+fmt(f.rmsComplexResidualOhm)+' Ω'):'No nominal circuit fit for this trace.';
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
   if(!projected||projected.raw!==a.raw)projected={raw:a.raw,result:projectResult(solver,s)};
   if(!gate(a))return;
   if(updatePose)rig.pose(s,displayFractions(s),projected.result);
   if(!gate(a))return;
   rig.root.visible=true;show(canvas);orbit.enabled=!busy;root.dataset.phase=s.last.startsWith('blocked')?'blocked':s.last==='parked'?'parked':s.capture?'acquired':'ready';root.dataset.authority=String(a.authority);root.dataset.graphics='true';root.dataset.motion=String(busy);root.dataset.profile=s.profile;
   $('fixture').textContent=FIXTURE;$('power').textContent=s.power?'On (virtual)':'Off (virtual)';$('connector').textContent=s.cable?'Seated (virtual)':'Detached (virtual)';
   $('leads').textContent=CONTACTS.map(k=>k+': '+(s.leads[k]?'seated':'open')).join(' · ');
   $('profile').textContent=readable[s.profile];$('revision').textContent=s.revision+' / '+LIMIT;$('acquisitions').textContent=String(s.acquisitions);$('selection').textContent=selection;
   $('source').textContent='Exact original metric 600+ source · 23 named nodes · disconnected flex schematic only.';
   if(busy){hideChart();$('plot-title').textContent='Virtual connector movement';$('result').textContent='Inert display movement in progress; no acquisition.';$('fit').textContent='—'}else paintResults(projected.result);
   for(const b of root.querySelectorAll('[data-pc-action]')){
    const action=b.dataset.pcAction,value=b.dataset.pcValue??null;
    let enabled=a.authority&&!busy&&!pending;if(enabled)try{appendRaw(a.raw,{action,value})}catch{enabled=false}b.disabled=!enabled;
    if(action==='power')b.textContent=s.power?'Virtual power off':'Virtual power on';
    if(action==='connector')b.textContent=s.cable?'Detach virtual DB25':'Seat virtual DB25';
    if(action.startsWith('lead:')){const k=action.slice(5);b.textContent=k+' · '+(s.leads[k]?'seated':'open');b.setAttribute('aria-pressed',String(s.leads[k]))}
    if(action==='profile')b.setAttribute('aria-pressed',String(value===s.profile));
   }
   for(const b of root.querySelectorAll('[data-pc-view]'))b.disabled=busy||!!pending;
   $('download').disabled=busy||!!pending;$('report').disabled=busy||!!pending||!projected.result;$('csv').disabled=$('report').disabled;$('wave').disabled=$('report').disabled||projected.result?.configuration.mode!=='cv';$('repair').disabled=true;
   file.disabled=busy||!!pending||!a.authority;
   if(!gate(a))return;
   const m=messages[s.last]??(s.last.startsWith('blocked-open:')?'Virtual acquisition refused: open virtual terminal(s) '+s.last.slice(13)+'.':'Inert virtual custody.');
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
  try{const candidate=parseRaw(appendRaw(a.raw,{action,value}));projectResult(solver,candidate.state)}catch(e){if(!terminal)say('Virtual operation refused: '+e.message);return}
  if(!gate(a,true))return;
  const r=auth.apply({action,value},a);
  if(!r.ok){if(!terminal){refresh();say(r.message)}return}
  projected=null;
  const before=displayFractions(a.state),after=displayFractions(r.view.state);
  if(Object.keys(before).some(k=>before[k]!==after[k]))move(a,r.view);else refresh();
 }
 function modelAction(hit,a){
  if(!hit?.action||!a)return;
  selection=hit.source??hit.object;act(hit.action==='cable'?'connector':hit.action,null,a);
 }
 function pose(name,a){
  if(!gate(a)||!Object.hasOwn(POSES,name))return;currentPose=name;
  try{const p=POSES[name];camera.position.fromArray(p.from);orbit.target.fromArray(p.target);orbit.update();draw()}catch(error){fail('Virtual source view unavailable. Reopen explicitly.')}
 }
 function download(bytes,name,type='application/octet-stream'){
  const url=URL.createObjectURL(new Blob([bytes],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 $('download').addEventListener('click',e=>{
  const a=trusted(e,$('download'),false,false);if(!a)return;
  const bytes=encodeUnits(a.raw??blankRaw());if(!gate(a,false,false))return;
  download(bytes,a.valid?'09-01-passive-virtual-journal.utf16le':'09-01-unvalidated-exact.utf16le');
  if(!a.valid&&gate(a,false,false)){forensic=a.raw;refresh()}
 },false);
 function showConsent(kind,record,token){
  if(pending||!gate(token,true,kind!=='repair'))return;
  pending={kind,record,token};$('consent-text').textContent=kind==='repair'?'Replace the current readable corrupt journal with a new empty virtual journal? Exact forensic bytes remain in your download.':'Replace current inert circuit custody with the validated imported journal?';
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
  try{projectResult(solver,parseRaw(p.record).state)}catch(error){if(!terminal){refresh();say('Invalid imported virtual result: '+error.message)}return}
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
   const raw=decodeUnits(bytes),parsed=parseRaw(raw);projectResult(solver,parsed.state);if(!gate(p.a,true))return;
   showConsent('import',raw,p.a);
  }catch(e){if(!terminal)say('Import refused: '+e.message)}finally{file.value=''}
 });
 for(const [id,make,type,ext] of [['report',r=>JSON.stringify(r,null,2)+'\n','application/json','json'],['csv',r=>solver.csv(r),'text/csv','csv'],['wave',r=>JSON.stringify(solver.waveform(r),null,2)+'\n','application/json','json']]){
  const b=$(id);b.addEventListener('click',e=>{
   const a=trusted(e,b);if(!a)return;
   try{const r=projectResult(solver,a.state);if(!r||id==='wave'&&r.configuration.mode!=='cv')return;
    const bytes=make(r);if(!gate(a))return;
    download(bytes,'09-01-virtual-'+id+'-r'+r.revision+'.'+ext,type);
   }catch(error){if(!terminal)say('Virtual report unavailable: '+error.message)}
  });
 }
 for(const b of root.querySelectorAll('[data-pc-action]'))b.addEventListener('click',e=>act(b.dataset.pcAction,b.dataset.pcValue??null,trusted(e,b,true)));
 for(const b of root.querySelectorAll('[data-pc-view]'))b.addEventListener('click',e=>{const a=trusted(e,b);if(a)pose(b.dataset.pcView,a)});
 canvas.addEventListener('pointerdown',e=>{down=null;if(e.target!==canvas||e.isPrimary!==true||e.button!==0||e.buttons!==1)return;const a=trusted(e,canvas);if(a)down={a,pointer:e.pointerId,x:e.clientX,y:e.clientY}});
 canvas.addEventListener('pointercancel',e=>{if(trustedAt(e,canvas))down=null});
 canvas.addEventListener('pointerup',e=>{
  const d=down;down=null;if(e.target!==canvas||e.isPrimary!==true||e.button!==0||e.buttons!==0)return;const a=trusted(e,canvas);if(!d||!a||!gate(d.a,false)||d.pointer!==e.pointerId||Math.hypot(d.x-e.clientX,d.y-e.clientY)>5)return;
  const b=canvas.getBoundingClientRect();if(b.width<1||b.height<1||e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom||document.elementFromPoint(e.clientX,e.clientY)!==canvas)return;
  try{const ray=new T.Raycaster();ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},camera);const hit=rig.firstHit(ray);if(hit?.action&&gate(d.a,true))modelAction(hit,a)}catch(error){fail('Virtual source selection unavailable. Reopen explicitly.')}
 });
 hide('Verifying exact original source body and passive solver…','loading');
 if(storageDenied){fail('Storage unreadable; reopen for a fresh current view.');return}
 const initial=auth.begin();if(!initial.known||terminal)return;
 // This read-only boot token is never a writer. Every relevant native event
 // before source attachment retires it, even when the current value reverted.
 const bootCurrent=()=>!terminal&&auth.same(initial,false);
 try{
  const [sourceBytes,solverBytes]=await Promise.all([verifiedBytes(MODEL,472060,MODEL_SHA,undefined,bootCurrent),verifiedBytes(SOLVER,7893,SOLVER_SHA,undefined,bootCurrent)]);
  if(!bootCurrent())return;
  const url=URL.createObjectURL(new Blob([solverBytes],{type:'text/javascript'}));
  try{solver=await import(/* @vite-ignore */ url)}finally{URL.revokeObjectURL(url)}
  if(!bootCurrent())return;
  const donor=(await new GLTFLoader().parseAsync(sourceBytes,'')).scene;if(!bootCurrent())return;
  context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});if(!context)throw Error('WebGL2 unavailable');
  renderer=new T.WebGLRenderer({canvas,context,alpha:false,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;
  scene=new T.Scene();camera=new T.PerspectiveCamera(35,1,.003,5);
  scene.add(new T.HemisphereLight(0xfffaf0,0xb0bcc8,2.1));const key=new T.DirectionalLight(0xfff5e5,2.5);key.position.set(-1,2,2);scene.add(key);const fill=new T.DirectionalLight(0xe4ecff,1.35);fill.position.set(1,1,-2);scene.add(fill);
  if(!bootCurrent())return;
  if(context.isContextLost()){fail('Native graphics unavailable before source attachment.');return}
  rig=buildPassiveRig(donor);rig.root.visible=false;scene.add(rig.root);
  if(!bootCurrent())return;
  if(context.isContextLost()){fail('Native graphics unavailable before source attachment.');return}
  if(!window.BTSViewer?.attach)throw Error('Shared viewer theme owner unavailable');
  window.BTSViewer.attach(renderer);
  // Final instance boundary installed after the actual shared viewer wrap.
  installOuterRender(renderer,(s,c)=>s===scene&&c===camera&&!!gate()&&!canvas.hidden&&rig.root.visible,e=>fail('Source rendering failed; reopen explicitly.'));
  orbit=new OrbitControls(camera,canvas);orbit.minDistance=.055;orbit.maxDistance=2.4;orbit.maxPolarAngle=.88*Math.PI;
  orbit.addEventListener('change',()=>{if(gate())draw()});
  if(!bootCurrent())return;
  sourceOK=true;
  const resize=()=>{const a=gate(null,false,false);if(!a)return;try{const b=canvas.parentElement.getBoundingClientRect();if(b.width>0&&b.height>0){renderer.setSize(Math.floor(b.width),Math.floor(b.height),false);camera.aspect=b.width/b.height;camera.updateProjectionMatrix();if(a.valid){if(projected?.raw===a.raw&&!chart.hidden&&!busy){if(gate(a))paintPlot(chart,projected.result)}draw()}}}catch(error){fail('Virtual viewport unavailable. Reopen explicitly.')}};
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
