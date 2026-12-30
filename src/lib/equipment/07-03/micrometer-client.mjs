import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {KEY,FIXTURE,LIMIT,MAX_BYTES,blankRaw,parseRaw,encodeUnits,decodeUnits,createCustody,frameFor,compareFrames,appendRaw} from '../../../../public/equipment/07-03/micrometer-session.mjs';
import {buildMicrometerRig,POSES} from './micrometer-rig.mjs';
import {trustedAt,sourceStorageEvent,nativeLoss,installOuterRender,deferredTheme,verifiedBytes} from './micrometer-boundary.mjs';
const MODEL='/equipment/07-03/microscope.glb',MODEL_SHA='5ce30cffdfffd88fbe3633ba137c4771399266bf3a80dfd6ce0dfcaedc612691';
const OPTICS='/equipment/07-03/optics.mjs',OPTICS_SHA='fdc39017b85962dfb3c6c9d6bcbae4f59a04b3c29a5d30824e5ee00a096f4478';
const digest=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(v=>v.toString(16).padStart(2,'0')).join('');
export async function startMicrometer(){
 const root=document.getElementById('mm-custody');if(!root)return;
 const $=id=>root.querySelector('#mm-'+id),canvas=$('model'),dialog=$('consent'),file=$('file'),field=$('field');
 const visuals=[canvas,field,$('ten'),$('twenty')],allControls=()=>root.querySelectorAll('button,input');
 let storage,session;
 try{storage=window.localStorage}catch{storage={getItem(){throw Error('Storage unavailable')},setItem(){throw Error('Storage unavailable')}}}
 try{session=window.sessionStorage}catch{}
 let held=false,release=null,terminal=false,sourceOK=false,context=null,renderer=null,scene=null,camera=null,orbit=null,rig=null,optics=null;
 let pending=null,forensic=null,choice=null,arm=null,down=null,selection='none',busy=false,raf=null,moveToken=0,observer=null,queue=null,resizeObserver=null,lostObserved=false;
 let projected=null,currentPose='whole',leaseStatus='Native writer not held.';
 function state(){return auth.current()}
 function stopMove(){moveToken++;if(raf!==null)cancelAnimationFrame(raf);raf=null;busy=false}
 function releaseWriter(){held=false;const r=release;release=null;r?.()}
 function retireTheme(){queue?.retire();observer?.disconnect()}
 function hide(message,phase='unknown'){
  for(const c of visuals){c.hidden=true;c.setAttribute('aria-hidden','true');delete c.dataset.ready}
  if(rig)rig.root.visible=false;if(orbit)orbit.enabled=false;
  root.dataset.phase=phase;root.dataset.authority='false';root.dataset.graphics='false';
  for(const id of ['sample','location','objective','focus','stage','revision','pitch10','pitch20','comparison','selection','live-meta','capture10','capture20','scale-live','scale10','scale20'])$(id).textContent='—';
  for(const b of allControls())b.disabled=true;
  $('status').textContent=message;projected=null;
  if(dialog.open)dialog.close();pending=choice=arm=down=null;file.value='';
 }
 function withdraw(message){
  if(terminal)return;terminal=true;retireTheme();stopMove();releaseWriter();resizeObserver?.disconnect();forensic=null;hide(message);
 }
 const auth=createCustody({storage,holds:()=>held&&!terminal,onWithdraw:withdraw});
 function fail(message){auth.withdraw(message);if(!terminal)withdraw(message)}
 function checkContext(){
  if(terminal||!sourceOK||!context||!renderer)return false;
  try{if(!canvas.isConnected||context.canvas!==canvas||renderer.domElement!==canvas||renderer.getContext()!==context){fail('Renderer identity unavailable. Reopen explicitly.');return false}
   if(context.isContextLost()){fail('Graphics unavailable. Reopen explicitly; saved custody has not been rewritten.');return false}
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
 window.addEventListener('storage',event=>{if(trustedAt(event,window))auth.relevant(sourceStorageEvent(event,storage,session))},true);
 // Capture before Three's native handlers. Synthetic loss/restoration cannot
 // alter graphics, write, release authority or hide actual source.
 canvas.addEventListener('webglcontextlost',e=>{
  if(!nativeLoss(canvas,context,e)){e.stopImmediatePropagation();return}
  e.preventDefault();lostObserved=true;fail('Trusted native graphics loss. Reopen for exact saved custody; no process or new record was fabricated.');
 },true);
 canvas.addEventListener('webglcontextrestored',e=>{
  if(!trustedAt(e,canvas)||e.target!==canvas||!lostObserved||context?.isContextLost()!==false){e.stopImmediatePropagation();return}
  $('status').textContent='Native context restored; this page remains withdrawn. Reopen explicitly.';
 },true);
 window.addEventListener('pagehide',e=>{if(trustedAt(e,window)&&(e.target===window||e.target===document))fail('Page closed. Reopen for exact saved custody.')},true);
 function draw(){if(gate())renderer.render(scene,camera)}
 function show(c){c.hidden=false;c.removeAttribute('aria-hidden');c.dataset.ready='true'}
 function drawFrame(c,frame){const g=c.getContext('2d');g.putImageData(new ImageData(frame.pixels,frame.width,frame.height),0,0);show(c)}
 function scaleLabel(id,frame){const e=$(id);e.replaceChildren();if(!frame){e.textContent='—';return}const line=document.createElement('span');line.className='mm-scale-rule';line.style.width=(100*frame.metadata.scaleBar.lengthPx/frame.width)+'%';e.append(line,document.createTextNode(frame.metadata.scaleBar.lengthUm+' µm nominal scale'))}
 function hiddenFrame(c){c.hidden=true;c.setAttribute('aria-hidden','true');delete c.dataset.ready;const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height)}
 function renderState(a,updatePose=true){
  if(!gate(a,false,false))return;
  if(!a.valid){
   hide('Readable corrupt custody. Download exact code units, then explicitly repair.','corrupt');
   if(!gate(a,false,false))return;
   root.dataset.graphics='true';$('download').disabled=typeof a.raw!=='string';$('repair').disabled=!a.authority||forensic!==a.raw;
   return;
  }
  const s=a.state;
  try{
   if(!projected||projected.raw!==a.raw){
    const frames=compareFrames(optics,s);
    const preview=s.location==='holder'?frameFor(optics,{objective:s.objective,focusHalfUm:s.focusHalfUm,xUm:s.xUm,yUm:s.yUm,revision:s.revision+1}):null;
    projected={raw:a.raw,frames,preview};
   }
   if(!gate(a))return;
   if(updatePose)rig.place(s);
   if(!gate(a))return;
   rig.root.visible=true;show(canvas);orbit.enabled=!busy;root.dataset.phase=s.location;root.dataset.authority=String(a.authority);root.dataset.graphics='true';
   $('sample').textContent=FIXTURE;$('location').textContent=busy?(s.location==='holder'?'Transferring toward source holder':'Transferring toward inert tray'):(s.location==='holder'?'Seated on source holder':'Parked on inert tray');
   $('objective').textContent=s.objective+'×';$('focus').textContent=(s.focusHalfUm/2).toFixed(1)+' µm';$('stage').textContent=s.xUm+' / '+s.yUm+' µm';$('revision').textContent=s.revision+' / '+LIMIT;$('selection').textContent=selection==='none'?'None':selection==='stage'?'Source stage dial selected':selection==='focus'?'Source fine focus selected':selection;
   if(busy){hiddenFrame(field);scaleLabel('scale-live',null);$('live-meta').textContent='Transfer in progress; no live optical field until seated.'}
   else if(projected.preview){drawFrame(field,projected.preview);scaleLabel('scale-live',projected.preview);const m=projected.preview.metadata;$('live-meta').textContent='Nominal live preview · '+m.fovUm.width.toFixed(3)+' µm width · '+m.pixelSizeUm.toFixed(6)+' µm/px'}
   else {hiddenFrame(field);scaleLabel('scale-live',null);$('live-meta').textContent='Seat the same inert slide to view its synthetic field.'}
   const {ten,twenty,sameInputs}=projected.frames;
   for(const [mag,f] of [[10,ten],[20,twenty]]){
    const c=$(mag===10?'ten':'twenty'),p=$('pitch'+mag),m=$('capture'+mag);
    if(f){drawFrame(c,f);scaleLabel('scale'+mag,f);const z=f.metadata;
     if(z.measurement){const error=z.measurement.pitchUm-10;p.textContent=z.measurement.pitchUm.toFixed(6)+' µm · error '+(error>=0?'+':'')+error.toFixed(6)+' µm · '+(Math.abs(error)<=z.pixelSizeUm?'within':'outside')+' one nominal pixel'}
     else p.textContent='No resolvable pitch';
     m.textContent='Capture r'+z.revision+' · '+z.pixelSizeUm.toFixed(6)+' µm/px · '+z.fovUm.width.toFixed(3)+' µm field'}
    else {hiddenFrame(c);scaleLabel('scale'+mag,null);p.textContent='Not captured';m.textContent='Capture the '+mag+'× field.'}
   }
   $('comparison').textContent=ten&&twenty?(sameInputs?'Matched nominal field inputs. ':'Different field or focus; not a matched comparison. ')+(ten.metadata.measurement&&twenty.metadata.measurement?'Pixel-derived pitches above; authored interval 10 µm. Each nominal tolerance is one object-space pixel.':'At least one image has no resolvable mark spacing.'): 'Capture both objectives on this same slide.';
   for(const b of root.querySelectorAll('[data-mm-action]')){
    const action=b.dataset.mmAction,value=b.dataset.mmValue===undefined?null:Number(b.dataset.mmValue);
    let enabled=a.authority&&!busy&&!pending;
    if(enabled)try{appendRaw(a.raw,{action,value})}catch{enabled=false}
    b.disabled=!enabled;
   }
   for(const b of root.querySelectorAll('[data-mm-view]'))b.disabled=busy||!!pending;
   $('download').disabled=busy||!!pending;
   $('report').disabled=busy||!!pending||!(ten||twenty);$('repair').disabled=true;
   file.disabled=busy||!!pending||!a.authority;
   if(!gate(a))return;
   say(busy?'Transferring the one inert slide…':a.authority?'Exclusive virtual custody.':leaseStatus);
   draw();
  }catch(e){fail('Verified source projection failed; reopen explicitly.')}
 }
 function refresh(){const a=gate(null,false,false);if(a)renderState(a)}
 function move(before,after){
  busy=true;const token=++moveToken,points=rig.motion(before.state,after.state);
  rig.poseAt(points,0);renderState(after,false);
  if(!gate(after)||token!==moveToken)return;
  let segment=0,start=null,last=0;
  function tick(ts){
   raf=null;if(token!==moveToken||!gate(after))return;
   if(start===null)start=ts;
   const t=Math.max(last,Math.min(1,Math.max(0,(ts-start)/260)));last=t;
   rig.poseAt(points,(segment+t)/3);draw();
   if(token!==moveToken||!gate(after))return;
   if(t===1){segment++;start=null;last=0;if(segment===3){busy=false;refresh();return}}
   raf=requestAnimationFrame(tick);
  }
  raf=requestAnimationFrame(tick);
 }
 function act(action,value,a){
  if(!a||!gate(a,true)||busy||pending)return;
  const r=auth.apply({action,value},a);
  if(!r.ok){if(!terminal){refresh();say(r.message)}return}
  projected=null;
  if(action==='seat'||action==='return')move(a,r.view);else refresh();
 }
 function modelAction(hit,a){
  if(!hit?.action||!a)return;
  if(hit.action==='transfer')act(a.state.location==='holder'?'return':'seat',null,a);
  else if(hit.action==='index')act('index',null,a);
  else if(hit.action==='focus'||hit.action==='stage'){
   selection=hit.action;refresh();say(hit.action==='focus'?'Selected original fine-focus knob; adjust with the ± focus steps.':'Selected original combined stage controls; choose a labeled virtual X/Y step.');
  }
 }
 function pose(name,a){
  if(!gate(a)||!Object.hasOwn(POSES,name))return;currentPose=name;
  const p=POSES[name];camera.position.fromArray(p.from);orbit.target.fromArray(p.target);orbit.update();draw();
 }
 function download(bytes,name,type='application/octet-stream'){
  const url=URL.createObjectURL(new Blob([bytes],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 $('download').addEventListener('click',e=>{
  const a=trusted(e,$('download'),false,false);if(!a)return;
  const bytes=encodeUnits(a.raw??blankRaw());if(!gate(a,false,false))return;
  download(bytes,a.valid?'07-03-micrometer-journal.utf16le':'07-03-unvalidated-exact.utf16le');
  if(!a.valid&&gate(a,false,false)){forensic=a.raw;refresh()}
 },false);
 function showConsent(kind,record,token){
  if(pending||!gate(token,true,kind!=='repair'))return;
  pending={kind,record,token};$('consent-text').textContent=kind==='repair'?'Replace the current readable corrupt journal with a new empty virtual journal? Exact forensic bytes remain in your download.':'Replace current virtual micrometer custody with the validated imported journal?';
  dialog.showModal();for(const b of allControls())if(!dialog.contains(b))b.disabled=true;
  $('affirm').disabled=$('cancel').disabled=false;$('affirm').focus();
 }
 function cancel(){if(!pending)return;pending=null;dialog.close();refresh()}
 $('cancel').addEventListener('click',e=>{if(trustedAt(e,$('cancel')))cancel()});
 dialog.addEventListener('cancel',e=>{if(!trustedAt(e,dialog))return;e.preventDefault();cancel()});
 $('affirm').addEventListener('click',e=>{
  if(!trustedAt(e,$('affirm'))||!pending)return;
  const p=pending;pending=null;dialog.close();
  if(!gate(p.token,true,p.kind!=='repair')){if(!terminal)say('Stale consent refused.');return}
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
   const raw=decodeUnits(bytes);parseRaw(raw);if(!gate(p.a,true))return;
   showConsent('import',raw,p.a);
  }catch(e){if(!terminal)say('Import refused: '+e.message)}finally{file.value=''}
 });
 $('report').addEventListener('click',async e=>{
  const a=trusted(e,$('report'));if(!a||!projected)return;
  const frames=compareFrames(optics,a.state),report={schema:'bts.ts2.virtual-micrometer-report.v1',sourceGLB:MODEL_SHA,sourceOptics:OPTICS_SHA,fixture:FIXTURE,revision:a.state.revision,authoredPitchUm:10,sameInputs:frames.sameInputs,measurements:[]};
  for(const [objective,f] of [[10,frames.ten],[20,frames.twenty]])if(f){report.measurements.push({objective,metadata:f.metadata,pixelSHA256:await digest(f.pixels),nominalOnePixelToleranceUm:f.metadata.pixelSizeUm})}
  if(!gate(a))return;download(JSON.stringify(report,null,2)+'\n','07-03-nominal-micrometer-report.json','application/json');
 });
 for(const b of root.querySelectorAll('[data-mm-action]'))b.addEventListener('click',e=>act(b.dataset.mmAction,b.dataset.mmValue===undefined?null:Number(b.dataset.mmValue),trusted(e,b,true)));
 for(const b of root.querySelectorAll('[data-mm-view]'))b.addEventListener('click',e=>{const a=trusted(e,b);if(a)pose(b.dataset.mmView,a)});
 canvas.addEventListener('pointerdown',e=>{down=null;const a=trusted(e,canvas);if(a)down={a,pointer:e.pointerId,x:e.clientX,y:e.clientY}});
 canvas.addEventListener('pointercancel',e=>{if(trustedAt(e,canvas))down=null});
 canvas.addEventListener('pointerup',e=>{
  const d=down;down=null;const a=trusted(e,canvas);if(!d||!a||!gate(d.a,false)||d.pointer!==e.pointerId||Math.hypot(d.x-e.clientX,d.y-e.clientY)>5)return;
  const b=canvas.getBoundingClientRect();if(b.width<1||b.height<1||e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom||document.elementFromPoint(e.clientX,e.clientY)!==canvas)return;
  const ray=new T.Raycaster();ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},camera);
  const hit=rig.firstHit(ray);if(gate(d.a,hit?.action==='index'||hit?.action==='transfer'))modelAction(hit,a);
 });
 hide('Verifying exact original optical solver and source body…','loading');
 try{
  const [sourceBytes,opticsBytes]=await Promise.all([verifiedBytes(MODEL,1712920,MODEL_SHA),verifiedBytes(OPTICS,14631,OPTICS_SHA)]);
  if(terminal)return;
  const url=URL.createObjectURL(new Blob([opticsBytes],{type:'text/javascript'}));
  try{optics=await import(/* @vite-ignore */ url)}finally{URL.revokeObjectURL(url)}
  if(terminal)return;
  const donor=(await new GLTFLoader().parseAsync(sourceBytes,'' )).scene;if(terminal)return;
  context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});if(!context)throw Error('WebGL2 unavailable');
  renderer=new T.WebGLRenderer({canvas,context,alpha:false,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  scene=new T.Scene();camera=new T.PerspectiveCamera(35,1,.003,5);
  const gen=new T.PMREMGenerator(renderer),room=new RoomEnvironment();scene.environment=gen.fromScene(room,.04).texture;scene.environmentIntensity=.8;room.dispose();gen.dispose();
  scene.add(new T.HemisphereLight(0xfffaf0,0xa9b4be,1.45));const key=new T.DirectionalLight(0xfff6de,2);key.position.set(-1,2,2);scene.add(key);
  if(terminal||context.isContextLost()){fail('Native graphics unavailable during inert environment setup.');return}
  rig=buildMicrometerRig(donor);rig.root.visible=false;scene.add(rig.root);
  if(terminal||context.isContextLost()){fail('Native graphics unavailable before source attachment.');return}
  if(!window.BTSViewer?.attach)throw Error('Shared viewer theme owner unavailable');
  window.BTSViewer.attach(renderer);
  // Final instance boundary is installed AFTER the actual shared viewer wrap.
  // Its native scheduled renderer.render(...last) cannot bypass this gate.
  installOuterRender(renderer,(s,c)=>s===scene&&c===camera&&!!gate()&&!canvas.hidden&&rig.root.visible,e=>fail('Source rendering failed; reopen explicitly.'));
  orbit=new OrbitControls(camera,canvas);orbit.minDistance=.055;orbit.maxDistance=2.4;orbit.maxPolarAngle=.88*Math.PI;
  orbit.addEventListener('change',()=>{if(gate())draw()});
  sourceOK=true;
  const initial=auth.begin();if(!initial.known||terminal)return;
  // Set actual camera and backing size before first eligible source render.
  const resize=()=>{const a=gate(null,false,false);if(!a)return;const b=canvas.parentElement.getBoundingClientRect();if(b.width>0&&b.height>0){renderer.setSize(Math.floor(b.width),Math.floor(b.height),false);camera.aspect=b.width/b.height;camera.updateProjectionMatrix();if(a.valid)draw()}};
  const initialPose=POSES[currentPose];camera.position.fromArray(initialPose.from);orbit.target.fromArray(initialPose.target);orbit.update();
  resizeObserver=new ResizeObserver(resize);resizeObserver.observe(canvas.parentElement);resize();
  function theme(){if(!gate(null,false,false))return;renderer.setClearColor(getComputedStyle(document.documentElement).getPropertyValue('--panel').trim()||'#302d28');draw()}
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
