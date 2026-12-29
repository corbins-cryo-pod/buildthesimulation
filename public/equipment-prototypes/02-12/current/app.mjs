import * as T from 'three';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {KEY,serialize,parked,opticalReady,settings,profile,raster,camera,SAMPLE,capturedPixels,SOURCE_SHA,permitted,terminalSteps,terminal,heldTerminalOnly,terminalAction,LIMIT,forensicBytes} from './state.mjs';
import {loadOriginal,createRig,command} from './rig.mjs';
import {createController} from './controller.mjs';
const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)],cv=$('model'),image=$('image');
let renderer,scene,cam,orbit,rig,floor,grid,glLost=false,renderedFrame=false,drawFault=false,closed=false,previewKey='',livePixels=null,lastRay=null,replaceConsent=null;
const storage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)};
const probe=()=>!!renderer&&!glLost&&renderedFrame&&!renderer.getContext().isContextLost();
const controller=createController({storage,locks:navigator.locks,probe,notify:()=>{if(!closed)sync()}});
const state=()=>controller.view().session.snapshot;
const labelNames={coarse:'Coarse focus',fine:'Fine focus',x:'X stage',y:'Y stage',objective:'Objective turret',light:'Light switch',intensity:'Epi intensity',coupon:'Same specimen',tray:'Tray',seat:'Stage seat'};
function status(message,error=false){$('operator-status').textContent=message;$('operator-status').dataset.error=String(error)}
function doAction(action){
 if(!action)return;
 const r=controller.dispatch(action);
 if(!r.ok){status(r.error,true);return}
 status(action.type==='capture'?'Captured exact synthetic grayscale raster and original row measurement.':action.type==='compare'?'Compared two separately captured records.':
        action.type==='recover'?'Held session recovered; reflected illumination remains off.':'Recorded '+action.type+'.');
}
function grayCanvas(pixels,target){
 const ctx=target.getContext('2d');if(!ctx)throw Error('2D image plane unavailable.');
 const out=ctx.createImageData(camera.widthPx,camera.heightPx);
 for(let i=0;i<pixels.length;i++){const k=i*4;out.data[k]=out.data[k+1]=out.data[k+2]=pixels[i];out.data[k+3]=255}
 ctx.putImageData(out,0,0);return ctx;
}
function preview(s){
 const ready=opticalReady(s)&&renderedFrame&&!glLost&&!drawFault;
 $('image-empty').hidden=ready;
 if(!ready){
  if(previewKey!=='none'){image.getContext('2d').fillStyle='#201f1d';image.getContext('2d').fillRect(0,0,image.width,image.height);previewKey='none';livePixels=null}
  $('image-empty').textContent=!s?'Current session unknown; no optical image or specimen state.':glLost?'Graphics lost; exact recorded data remains available.':!renderedFrame?'Original geometry not yet observed.':s.hold?'Persisted graphics hold; recover to resume.':'Seat specimen, approach focus and switch reflected illumination on.';
  $('view-info').textContent='No active optical image. Existing capture records are preserved.';return;
 }
 const v=profile(settings(s)),key=JSON.stringify(v.settings)+':'+String($('mark').checked);
 if(key!==previewKey){
  livePixels=raster(v);const g=grayCanvas(livePixels,image),w=image.width,h=image.height,len=20/v.samplePixelUm;
  g.fillStyle='#1e1d1b';g.fillRect(12,h-40,len+32,29);g.strokeStyle='#eee3cb';g.lineWidth=2;g.beginPath();g.moveTo(22,h-22);g.lineTo(22+len,h-22);g.stroke();g.fillStyle='#eee3cb';g.font='12px sans-serif';g.fillText('20 µm',22,h-27);
  if($('mark').checked){
   const u=(SAMPLE.markUm[0]-v.settings.xUm)/v.samplePixelUm+w/2-.5,z=(v.settings.yUm-SAMPLE.markUm[1])/v.samplePixelUm+h/2-.5;
   if(u>=0&&u<w&&z>=0&&z<h){g.strokeStyle='#e6c28f';g.lineWidth=1.4;g.beginPath();g.arc(u,z,7,0,Math.PI*2);g.stroke();g.fillStyle='#f3d6ad';g.fillText('Known mark',u+9,z-8)}
  }
  previewKey=key;
 }
 $('view-info').textContent=`${s.objective}× · NA ${v.objective.na.toFixed(2)} · WD ${v.objective.workingMm} mm\nFOV ${v.fovUm.join(' × ')} µm · ${v.samplePixelUm.toFixed(2)} µm/px · ideal Rayleigh ${v.rayleighUm.toFixed(3)} µm\nFocus ${s.zUm} µm · synthetic preview; capture to record pixel pitch.`;
}
function recordSelected(){return state()?.captures[Number($('export-record').value)]}
function records(s){
 const body=$('captures');body.replaceChildren();
 for(const obj of [10,20]){
  const c=s?.captures[obj],tr=document.createElement('tr'),vals=c?[obj+'×','r'+c.captureRevision,
   c.optical.measurement.pixelPitch===null?'—':c.optical.measurement.pixelPitch.toFixed(2),
   c.optical.measurement.pitchUm===null?'—':c.optical.measurement.pitchUm.toFixed(3),c.optical.scale.samplePixelUm.toFixed(2)]:[obj+'×','—','—','—','—'];
  for(const v of vals){const td=document.createElement('td');td.textContent=v;tr.append(td)}body.append(tr);
 }
 const c=s?.comparison;
 $('comparison').textContent=c?`${c.agreesWithinOnePixel&&c.referenceWithinOnePixel.every(Boolean)?'Within the one-pixel synthetic reference tolerance.':'Reference comparison outside tolerance.'} Captures r${c.revisions.join(' / r')} · ${c.pixelPitch.map(x=>x.toFixed(2)).join(' / ')} px · ${c.physicalPitchUm.map(x=>x.toFixed(3)).join(' / ')} µm · difference ${c.differenceUm.toFixed(3)} µm (tolerance ${c.toleranceUm.toFixed(2)} µm). Not physically measured.`:!s?'Current records unavailable; no derived report.':'Capture both objective positions separately at matching XY, illumination and near-zero focus before comparing.';
 for(const id of ['export-pgm','export-png','export-capture'])$(id).disabled=!recordSelected();
 $('export-compare').disabled=!c;
 const v=controller.view().session;$('export-raw').disabled=v.raw===null;$('export-raw').textContent=!v.rawKnown||v.invalid?'Exact raw UTF-16LE (forensic)':'Session JSON';
 $('journal').replaceChildren(...(v.record?.events??[]).map((a,i)=>[a,i]).slice(-25).map(([a,i])=>{
  const li=document.createElement('li');li.textContent='r'+(i+1)+' · '+a.type+('value'in a?' '+a.value+'×':'')+('deltaUm'in a?' '+(a.axis??'Z')+' '+a.deltaUm+' µm':'')+('on'in a?(a.on?' on':' off'):'')+('percent'in a?' '+a.percent+'%':'');return li
 }).reverse());
}
function clearConsent({clearRepair=true}={}){
 replaceConsent=null;controller.cancelConsent();$('replace-confirm').checked=false;
 if(clearRepair)$('repair-confirm').checked=false;
}
function sync(){
 const v=controller.view(),s=v.session.snapshot,write=v.writer&&!v.session.readOnly;
 if(replaceConsent&&!controller.tokenValid(replaceConsent))clearConsent();
 $('source-status').textContent=drawFault?'Projection unavailable; inspection only.':renderedFrame?(s?'Original GLB SHA verified · metric model observed':'Original GLB SHA verified · current pose unavailable'):v.fault??'Verifying original geometry…';
 $('authority-status').textContent=v.fault??(v.session.invalid?'Invalid raw retained · explicit repair only':v.session.failed?'Persistence failure · reload required':v.writer?'Exclusive writer · same original key':v.waiting?'Requesting exclusive lease…':v.blockedAfterLoss?'Graphics loss · request new lease after restore':'Inspection only · no writer lease');
 $('revision').textContent=s?'Revision '+s.revision:'Revision unknown';
 $('custody').textContent=s?s.custody[0].toUpperCase()+s.custody.slice(1):'Unknown';
 $('sample-info').textContent=s?SAMPLE.fixtureId+' · '+SAMPLE.sampleRevision+' · authored 26 × 19 × 1 mm grating':'Current specimen identity and custody unavailable.';
 $('physical-objective').textContent=s?s.objective+'×':'Unknown';$('physical-height').textContent=s?(parked(s)?'Parked −5.000 mm':s.zUm+' µm'):'Unknown';
 $('focus-info').textContent=s?(parked(s)?'Parked for specimen transfer / manual turret index.':'Focal band: '+s.zUm+' µm of ±30 µm (authored). Fine 1 µm graduations.'):'Current focus unavailable.';
 $('xy-info').textContent=s?`View center X ${s.xUm} µm · Y ${s.yUm} µm · Epi ${s.light?'ON':'OFF'}, factor ${(s.intensityPercent/100).toFixed(2)}.`:'Current XY and illumination unavailable.';
 $('coarse').textContent=s?(parked(s)?'Coarse approach −30 µm':'Coarse park −5 mm'):'Coarse unavailable';
 $('light').textContent=s?(s.light?'Reflected light off':'Reflected light on'):'Reflected light unavailable';
 const can=a=>write&&permitted(s,a);
 $('light').disabled=!can({type:'light',on:!s?.light});
 for(const b of all('[data-action]'))b.disabled=!can({type:b.dataset.action});
 for(const b of all('[data-objective]')){const value=Number(b.dataset.objective);b.disabled=!can({type:'objective',value});b.setAttribute('aria-pressed',String(!!s&&value===s.objective))}
 for(const b of all('[data-fine]'))b.disabled=!can({type:'fine',deltaUm:Number(b.dataset.fine)});
 for(const b of all('[data-xy]')){const [axis,sign]=b.dataset.xy.split(':');b.disabled=!can({type:'xy',axis,deltaUm:Number(sign)*Number($('step').value)})}
 for(const b of all('[data-intensity]'))b.disabled=!s||!can({type:'intensity',percent:s.intensityPercent+Number(b.dataset.intensity)});
 $('reacquire').disabled=v.writer||v.waiting||!v.healthy||!!v.fault||!v.locksSupported;
 $('repair-confirm').disabled=!v.canReplace||!v.session.invalid;
 if($('repair-confirm').disabled)$('repair-confirm').checked=false;
 $('replace-confirm').disabled=!v.canReplace||(v.session.invalid&&!$('repair-confirm').checked);
 $('new-session').disabled=!controller.tokenValid(replaceConsent);
 $('import-file').disabled=!controller.tokenValid(replaceConsent);
 const next=s?terminalAction(s):null;
 const move=next?(next.type==='xy'?`center ${next.axis.toUpperCase()} by ${next.deltaUm} µm`:next.type==='coarse'?'park stage':next.type==='light'?'switch reflected light off':next.type==='lift'?'lift same coupon':'return same coupon to tray'):'';
 $('journal-reserve').textContent=s?(heldTerminalOnly(s)?`Held terminal recovery only: next ${move}. Hold remains until terminal; then recover explicitly.`:terminal(s)?'Terminal custody; replacement available with explicit consent.':`Return path: ${terminalSteps(s)} ordered moves; next ${move}. ${LIMIT.events-s.revision} journal slots remain.`):'Current state unavailable; no operation or derived record.';
 try{preview(s);records(s)}catch(e){status(e.message,true)}
 if(rig&&!glLost&&!drawFault){
  try{
   rig.root.visible=!!s;
   if(s){rig.project(s);const m=rig.inspect(s);$('gap').textContent=m.workingGapM===null?'—':(m.workingGapM*1000).toFixed(3)+' mm'}
   else $('gap').textContent='Unknown';
   draw();
  }catch(e){drawFault=true;renderedFrame=false;controller.fail('Projection failed: '+e.message)}
 }
}
function download(blob,name){const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
const jsonBlob=o=>new Blob([JSON.stringify(o,null,2)+'\n'],{type:'application/json'});
function fileAction(id,fn){$(id).addEventListener('click',()=>{try{Promise.resolve(fn()).catch(e=>status(e.message,true))}catch(e){status(e.message,true)}})}
fileAction('export-pgm',()=>{const c=recordSelected();if(!c)return;const b=capturedPixels(c),header=`P5\n${camera.widthPx} ${camera.heightPx}\n255\n`;download(new Blob([header,b],{type:'image/x-portable-graymap'}),`02-12-r${c.captureRevision}.pgm`)});
fileAction('export-png',async()=>{const c=recordSelected();if(!c)return;const t=document.createElement('canvas');t.width=camera.widthPx;t.height=camera.heightPx;grayCanvas(capturedPixels(c),t);const b=await new Promise(r=>t.toBlob(r,'image/png'));if(!b)throw Error('PNG export unavailable.');download(b,`02-12-r${c.captureRevision}.png`)});
fileAction('export-capture',async()=>{const c=recordSelected();if(!c)return;const p=capturedPixels(c),digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',p)),x=>x.toString(16).padStart(2,'0')).join('');download(jsonBlob({...c,image:{...c.image,gray8SHA256:digest,pngOverlay:false}}),`02-12-r${c.captureRevision}-capture.json`)});
fileAction('export-compare',()=>{const c=state()?.comparison;if(c)download(jsonBlob(c),'02-12-comparison.json')});
fileAction('export-raw',()=>{
 const v=controller.view().session,raw=controller.export();if(raw===null)return;
 if(!v.rawKnown||v.invalid){download(new Blob([forensicBytes(raw)],{type:'application/octet-stream'}),v.rawKnown?'02-12-invalid-raw.utf16le.bin':'02-12-last-observed-raw.utf16le.bin')}
 else download(new Blob([raw],{type:'application/json'}),'02-12-session.json');
});
function replacement(r,success){clearConsent();sync();status(r.ok?success:r.error,!r.ok)}
fileAction('new-session',()=>replacement(controller.replace(serialize([]),replaceConsent,$('replace-confirm').checked),'Explicitly replaced with empty inspection session.'));
$('import-file').addEventListener('change',async()=>{
 const f=$('import-file').files[0],token=replaceConsent;if(!f)return;
 try{
  if(f.size>256000)throw Error('Session file too large.');
  const raw=await f.text();
  if(token!==replaceConsent||!$('replace-confirm').checked)throw Error('Stale replacement consent; confirm again.');
  replacement(controller.replace(raw,token,true),'Exact canonical saved session restored to its virtual pose.');
 }catch(e){clearConsent();status(e.message,true)}finally{$('import-file').value='';sync()}
});
$('repair-confirm').addEventListener('change',()=>{clearConsent({clearRepair:false});sync()});
$('replace-confirm').addEventListener('change',()=>{
 if(!$('replace-confirm').checked){clearConsent({clearRepair:false});sync();return}
 try{replaceConsent=controller.importToken({repairInvalid:$('repair-confirm').checked});sync()}
 catch(e){clearConsent();sync();status(e.message,true)}
});
for(const b of all('[data-action]'))b.addEventListener('click',()=>doAction({type:b.dataset.action}));
for(const b of all('[data-objective]'))b.addEventListener('click',()=>doAction({type:'objective',value:Number(b.dataset.objective)}));
for(const b of all('[data-fine]'))b.addEventListener('click',()=>doAction({type:'fine',deltaUm:Number(b.dataset.fine)}));
for(const b of all('[data-xy]'))b.addEventListener('click',()=>{const [axis,d]=b.dataset.xy.split(':');doAction({type:'xy',axis,deltaUm:Number(d)*Number($('step').value)})});
for(const b of all('[data-intensity]'))b.addEventListener('click',()=>doAction({type:'intensity',percent:(state()?.intensityPercent??0)+Number(b.dataset.intensity)}));
$('light').addEventListener('click',()=>doAction({type:'light',on:!state()?.light}));
$('reacquire').addEventListener('click',async()=>status(await controller.retry()?'Exclusive writer acquired. Recover a persisted hold explicitly.':'No active writer acquired.',!controller.view().writer));
for(const id of ['mark','export-record','step'])$(id).addEventListener('change',sync);
$('show-labels').addEventListener('change',()=>{if(rig)draw()});
window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null)controller.refresh()});
window.addEventListener('pagehide',()=>{closed=true;controller.close()},{once:true});
const media=matchMedia('(prefers-color-scheme: dark)');
function themeValue(){try{const a=localStorage.getItem('bts_theme');if(['dark','light'].includes(a))return a}catch{}return media.matches?'dark':'light'}
function theme(){const dark=document.documentElement.dataset.theme==='dark';$('theme').textContent=dark?'Light':'Dark';if(scene){scene.background.set(dark?0x302f2d:0xe8dfce);floor.material.color.set(dark?0x34312c:0xd3c8b5);grid.material.color.set(dark?0x5b5345:0xb8a891);draw()}}
function setTheme(value){document.documentElement.dataset.theme=value;theme()}
setTheme(themeValue());
$('theme').addEventListener('click',()=>{const v=document.documentElement.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('bts_theme',v)}catch{}setTheme(v);window.dispatchEvent(new Event('bts:themechange'))});
media.addEventListener('change',()=>setTheme(themeValue()));window.addEventListener('storage',e=>{if(e.key==='bts_theme'||e.key===null)setTheme(themeValue())});window.addEventListener('bts:themechange',theme);
const ray=new T.Raycaster();
function hitAt(x,y){
 if(!rig||!cam||!state())return null;const b=cv.getBoundingClientRect();ray.setFromCamera(new T.Vector2(2*(x-b.left)/b.width-1,1-2*(y-b.top)/b.height),cam);return rig.hit(ray);
}
function projectedTargets(search=true){
 if(!rig||!cam||!state())return {};
 const b=cv.getBoundingClientRect(),rows={};cam.updateMatrixWorld(true);
 for(const[k,p]of Object.entries(rig.anchorPoints())){
  const q=p.project(cam);if(q.z<-1||q.z>1||Math.abs(q.x)>1||Math.abs(q.y)>1)continue;
  const x=b.left+(q.x+1)*b.width/2,y=b.top+(1-q.y)*b.height/2;
  // A diagnostic/label point must be on an actually visible related source mesh.
  const offsets=search?[[0,0],...[4,8,12,20,30,45].flatMap(r=>[[r,0],[-r,0],[0,r],[0,-r],[r,r],[-r,r],[r,-r],[-r,-r]])]:[[0,0]];
  for(const [dx,dy]of offsets){
   if(x+dx<=b.left||x+dx>=b.right||y+dy<=b.top||y+dy>=b.bottom)continue;
   const h=hitAt(x+dx,y+dy);if(h?.kind===k){rows[k]={x:x+dx,y:y+dy,node:h.name,kind:k};break}
  }
 }
 return rows;
}
function labels(){
 $('labels').replaceChildren();if(!$('show-labels').checked||!rig)return;const b=cv.getBoundingClientRect();
 for(const[k,v]of Object.entries(projectedTargets(false))){const d=document.createElement('span');d.className='part-label';d.textContent=labelNames[k];d.style.left=(v.x-b.left)+'px';d.style.top=(v.y-b.top)+'px';$('labels').append(d)}
}
function draw(){if(!rig||!renderer||glLost||drawFault||closed)return;renderer.render(scene,cam);if(renderer.getContext().isContextLost())return;renderedFrame=true;labels()}
const views={overall:[[.64,.51,.82],[0,.25,.012],'Overall · original metric geometry'],stage:[[.31,.31,.33],[0,.216,.078],'Objective / specimen · true metric scale'],left:[[-.42,.24,.125],[-.092,.122,-.025],'Left coarse and fine control'],right:[[.44,.26,.22],[.091,.18,.015],'Right fine focus and XY controls'],tray:[[-.27,.23,.34],[-.063,.09,.145],'One authored specimen tray'],rear:[[.48,.43,-.67],[0,.25,-.09],'Rear optics · original housing']};
function snap(k){const v=views[k];if(!v||!orbit)return;cam.position.fromArray(v[0]);orbit.target.fromArray(v[1]);orbit.update();$('view-tag').textContent=v[2];draw()}
for(const b of all('[data-view]'))b.addEventListener('click',()=>snap(b.dataset.view));
let press=null;cv.addEventListener('pointerdown',e=>{press=[e.clientX,e.clientY]});cv.addEventListener('pointermove',e=>{const h=hitAt(e.clientX,e.clientY);$('hover').hidden=!h?.kind;$('hover').textContent=h?.kind?labelNames[h.kind]:'';cv.style.cursor=h?.kind?'pointer':'grab'});cv.addEventListener('pointerleave',()=>{$('hover').hidden=true;press=null});
cv.addEventListener('pointerup',e=>{
 if(!e.isTrusted||!press||Math.hypot(e.clientX-press[0],e.clientY-press[1])>5){press=null;return}press=null;
 const h=hitAt(e.clientX,e.clientY);if(!h?.kind)return;const a=command(h.kind,state(),{direction:Number($('direction').value),step:Number($('step').value)});
 const before=controller.export();doAction(a);lastRay={...h,action:a,accepted:controller.export()!==before};$('last-ray').textContent=`${h.name} · ${a?.type??'inspection'} · ${lastRay.accepted?'recorded':'no journal change'}`;
});
async function boot(){
 try{
  renderer=new T.WebGLRenderer({canvas:cv,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.07;cv.dataset.bts3d='';scene=new T.Scene();scene.background=new T.Color();
  cam=new T.PerspectiveCamera(36,1,.002,8);orbit=new OrbitControls(cam,cv);orbit.enableDamping=false;orbit.minDistance=.085;orbit.maxDistance=2.4;
  scene.add(new T.HemisphereLight(0xf9f2df,0x726b60,2.25));for(const [x,y,z,p,c]of [[.7,1.1,.8,2.8,0xfff3dd],[-.7,.5,.4,1.6,0xe6e9ed],[.4,.7,-.9,1.8,0xfff6eb]]){const l=new T.DirectionalLight(c,p);l.position.set(x,y,z);scene.add(l)}
  floor=new T.Mesh(new T.PlaneGeometry(10,10),new T.MeshBasicMaterial({toneMapped:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-.002;scene.add(floor);
  grid=new T.GridHelper(3,60,0x978672,0x978672);grid.material.transparent=true;grid.material.opacity=.25;grid.position.y=-.001;scene.add(grid);theme();
  const model=await loadOriginal(T);if(closed)return;rig=createRig(T,model);scene.add(rig.root);const current=state();rig.root.visible=!!current;if(current)rig.project(current);
  const size=()=>{const b=cv.getBoundingClientRect();if(!b.width||!b.height||glLost)return;renderer.setSize(b.width,b.height,false);cam.aspect=b.width/b.height;cam.updateProjectionMatrix();draw()};
  new ResizeObserver(size).observe($('view'));orbit.addEventListener('change',draw);
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();glLost=true;renderedFrame=false;controller.loss();status('Graphics context lost. Exact source hold or prior raw retained; no further writes.',true)});
  cv.addEventListener('webglcontextrestored',()=>{glLost=false;try{size();draw();controller.rendered();status('Graphics restored. Request a lease, then recover a stored hold explicitly.')}catch(e){controller.fail(e.message)}});
  size();snap('overall');if(!probe())throw Error('Original model not rendered.');
  await controller.rendered();sync();status((state()?'Original metric microscope observed. ':'Original source verified; current pose unavailable. ')+(controller.view().writer?'Exclusive local writer active.':'Inspection only; another writer or unavailable locks.'));
 }catch(e){drawFault=true;renderedFrame=false;controller.fail('Source or graphics unavailable: '+e.message);status(e.message,true)}
}
// Read-only diagnostic solely on loopback with explicit evidence query. No action/lease/state setter.
if(['127.0.0.1','localhost'].includes(location.hostname)&&new URLSearchParams(location.search).get('evidence')==='1'){
 Object.defineProperty(window,'__nikonInspection',{value:()=>({authority:controller.view(),rig:rig&&state()?rig.inspect(state()):null,targets:projectedTargets(),lastRay,sourceSHA:SOURCE_SHA,ready:probe(),
  canvas:{width:cv.width,height:cv.height,clientWidth:cv.clientWidth,clientHeight:cv.clientHeight},theme:document.documentElement.dataset.theme,actualBackdrop:scene?.background?.getHexString()})});
}
sync();boot();
