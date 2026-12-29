import * as T from 'three';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {ORIGINAL,PORTABLE_RECEIPTS,SAMPLE,KEY,LIMIT,loadScience,forensicBytes} from './identity.mjs';
import {createModel,terminal,terminalAction,terminalSteps,heldTerminalOnly,reflection,straight} from './state.mjs';
import {createController,localStorageEvent} from './controller.mjs';
import {loadOriginal,createRig,command} from './rig.mjs';
import {spectra,profile,residuals} from './charts.mjs';
const $=id=>document.getElementById(id),all=sel=>[...document.querySelectorAll(sel)],cv=$('model');
let model,solver,ctrl,rig,renderer,scene,cam,orbit,floor,grid,frameReady=false,glLost=false,closed=false,drawFault=false,sourceFault=null,lastRay=null,consent=null,worldWidth=.76,currentView='overall';
const storage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)};
const state=()=>ctrl?.view().session.snapshot??null,probe=()=>!!renderer&&!!rig&&!!model&&!glLost&&frameReady&&!drawFault&&!renderer.getContext().isContextLost();
const labels={source:'Source',detector:'Detector','source-indexer':'Source indexer','detector-indexer':'Detector indexer','source-support':'Source support grip','detector-support':'Detector support grip',stage:'Vacuum chuck',sample:'Same coupon',tray:'Reference tray',power:'Power',vacuum:'Vacuum switch'};
function status(msg,error=false){$('operator-status').textContent=String(msg);$('operator-status').dataset.error=String(error)}
function doAction(a){
 if(!a||!ctrl)return;
 const r=ctrl.dispatch(a);if(!r.ok){status(r.error,true);return}
 status(a.type==='acquire'?'Collected 27 exact original independent synthetic rows for this indexed angle.':a.type==='fit'?'Canonical finite reference report selected; original runtime solver diagnostic is separate.':a.type==='recover'?'Persisted hold recovered; virtual power remains off.':'Recorded '+a.type+'.');
}
function clearConsent({clearRepair=true}={}){
 consent=null;ctrl?.cancelConsent();$('replace-confirm').checked=false;if(clearRepair)$('repair-confirm').checked=false;
}
function currentReport(s=state()){return s?($('report-select').value==='archive'?s.archive:s.report):null}
function selectedCapture(s=state()){return s?.captures[Number($('capture-angle').value)]??null}
function textRow(body,vals){const row=document.createElement('tr');for(const val of vals){const td=document.createElement('td');td.textContent=String(val);row.append(td)}body.append(row)}
function reports(s){
 const capBody=$('captures');capBody.replaceChildren();
 for(const angle of [65,70,75]){const c=s?.captures[angle];textRow(capBody,[angle+'°',c?'r'+c.captureRevision:'—',c?c.rows.length:'—',c?'380–900':'—'])}
 const report=currentReport(s),captures=s?.captures??null,allCap=Object.values(captures??{}).filter(Boolean);
 $('spectrum-info').textContent=!s?'Current session unknown; no capture record available.':report?`Viewing saved ${$('report-select').value==='archive'?'archived':'active'} report observations, mount ${report.mountSeq}, captures r${report.captureRevisions.join('/r')}.`:allCap.length?`${allCap.reduce((n,c)=>n+c.rows.length,0)} original synthetic rows from mounting ${s.mountSeq}. No physical measurement.`:'No current captures. Mount, clamp, align and acquire at a matched reflected angle.';
 spectra($('psi-chart'),$('delta-chart'),captures,report);profile($('profile-chart'),report);residuals($('residual-chart'),report);
 $('candidates').replaceChildren();
 if(report){
  const f=report.fit,d=f.diagnostics;
  $('fit-info').textContent=`${$('report-select').value==='archive'?'Archived evidence, not current live result':'Saved synthetic fit'} · ${report.mode==='combined'?'three-angle spectrum':'one 600 nm datum'}\nThickness ${f.thicknessNm.toFixed(4)} nm · RMS ${f.rmsDeg.toExponential(3)}° · ${f.rowCount} rows\n${d.status} · ${d.candidateCount} comparable minima · model agreement threshold ${d.agreementDeg}°\nFixed n=1.46, k=0; sample material revision R0 / model report r1. ${report.mode==='combined'?(report.withinReferenceInterval?'Inside original synthetic 123.38–123.42 nm interval.':'Outside original synthetic reference interval.'):'One datum can admit multiple thickness orders; not a unique film thickness.'}`;
  try{
   const live=model.liveDiagnostic(report);
   const authority=report.fitAuthority;
   $('fit-info').textContent+='\n'+(authority?'Canonical full-precision source receipt · '+authority.runtime+' · '+authority.receiptId+'.':'Exact supported legacy v1 report · read-only, original bytes retained.')+'\nCurrent browser original solver diagnostic (not persisted): '+live.thicknessNm.toPrecision(15)+' nm · RMS '+live.rmsDeg.toExponential(12)+'°.';
  }catch(e){$('fit-info').textContent+='\nCurrent runtime diagnostic unavailable: '+e.message}
  for(const c of d.candidates)textRow($('candidates'),[c.thicknessNm.toFixed(4),c.rmsDeg.toExponential(3)]);
 }else $('fit-info').textContent=!s?'Current session unknown; no report.':$('report-select').value==='archive'?'No archived report yet.':'No current fit. Capture all three spectra, or compare one 600 nm datum.';
 $('export-capture').disabled=!selectedCapture(s);$('export-spectrum').disabled=!allCap.length;
 $('export-report').disabled=!report;$('export-csv').disabled=!report;
 const v=ctrl?.view().session;$('export-raw').disabled=!v?.rawKnown||v.raw===null;
 $('export-raw').textContent=v?.invalid?'Exact raw UTF-16LE (forensic)':v?.legacy?'Exact legacy v1 JSON':'Portable session v2 JSON';
 $('journal').replaceChildren(...(v?.record?.events??[]).map((a,i)=>[a,i]).slice(-24).reverse().map(([a,i])=>{const li=document.createElement('li');li.textContent='r'+(i+1)+' · '+a.type+(a.side?' '+a.side:'')+('angle'in a&&a.angle!==null?' '+a.angle+'°':'')+('on'in a?(a.on?' on':' off'):'')+(a.mode?' '+a.mode:'');return li}));
}
function sync(){
 const v=ctrl?.view(),s=v?.session.snapshot??null,write=!!v?.writer&&!v.session.readOnly;
 if(consent&&!ctrl?.tokenValid(consent))clearConsent();
 $('source-status').textContent=sourceFault??(drawFault?'Projection unavailable.':frameReady?(s?'Original GLB, solver, reference and portable receipt authority verified · metric model observed':'Exact source and receipt authority verified · current pose unavailable'):'Verifying exact original sources…');
 $('authority-status').textContent=v?.fault??(v?.session.oversize?'Oversize stored raw · forensic export only; no replacement.':v?.session.legacyUnsupported?'Unsupported exact legacy v1 · forensic export only; no replacement.':v?.session.invalid?'Known invalid raw retained · explicit repair only':v?.session.legacy?'Exact legacy v1 · '+v.session.legacyProfile+' · read-only; export raw. Terminal replacement only.':v?.writer?'Exclusive writer · same original key':v?.waiting?'Requesting exclusive lease…':v?.blockedAfterLoss?'Graphics loss · request new lease after restore':'Inspection only · no writer lease');
 $('revision').textContent=s?'Revision '+s.revision:'Revision unknown';$('custody').textContent=s?s.custody[0].toUpperCase()+s.custody.slice(1):'Unknown';
 $('source-angle').textContent=s?s.source+'°'+(s.sourcePulled?' / pulled':''):'Unknown';$('detector-angle').textContent=s?s.detector+'°'+(s.detectorPulled?' / pulled':''):'Unknown';$('stage-pose').textContent=s?s.stage:'Unknown';
 $('sample-info').textContent=s?SAMPLE.id+' · material R0 · one authored 82 mm × 2.3 mm substrate body.':'Current specimen identity unavailable.';
 $('power').textContent=s?(s.power?'Virtual power off':'Virtual power on'):'Power unavailable';$('vacuum').textContent=s?(s.vacuum?'Release chuck vacuum':'Engage chuck vacuum'):'Vacuum unavailable';
 $('stage-info').textContent=s?`Virtual power ${s.power?'ON':'OFF'} · fixture ${s.vacuum?'clamped':'released'} · ${s.stage==='aligned'?'nominal modeled optical plane':'parked −5 mm (authored)'}.`:'Current alignment unavailable.';
 $('index-info').textContent=s?`Source ${s.source}° ${s.sourcePulled?'pulled':'locked'} · detector ${s.detector}° ${s.detectorPulled?'pulled':'locked'}.`:'Current detents unavailable.';
 $('path-info').textContent=!s?'No verified optical path.':reflection(s)?'Nominal reflected geometry · acquired data are the original independent synthetic reference.':straight(s)?'Nominal 90° straight-through inspection only · no transmission or calibration solved.':'No solved reflected path: match and lock both arms, seat/clamp and align the same specimen, switch virtual power on.';
 const can=a=>write&&model?.permitted(s,a);
 $('power').disabled=!can({type:'power',on:!s?.power});$('vacuum').disabled=!can({type:'vacuum',on:!s?.vacuum});
 for(const b of all('[data-action]'))b.disabled=!can({type:b.dataset.action});
 for(const b of all('[data-pull]'))b.disabled=!can({type:'pull',side:b.dataset.pull});
 for(const b of all('[data-release]'))b.disabled=!can({type:'release',side:b.dataset.release});
 for(const b of all('[data-index]')){const [side,angle]=b.dataset.index.split(':');b.disabled=!can({type:'index',side,angle:Number(angle)});b.setAttribute('aria-pressed',String(s?.[side]===Number(angle)))}
 $('fit-combined').disabled=!can({type:'fit',mode:'combined',angle:null});$('fit-single').disabled=!can({type:'fit',mode:'single',angle:Number($('single-angle').value)});
 $('reacquire').disabled=!v||v.writer||v.waiting||!v.healthy||!!v.fault||!v.locksSupported;
 $('repair-confirm').disabled=!v?.canReplace||!v.session.invalid;if($('repair-confirm').disabled)$('repair-confirm').checked=false;
 $('replace-confirm-label').textContent=v?.session.legacy?'I saved the exact legacy JSON; confirm terminal replacement':'Confirm terminal replacement';
 $('replace-confirm').disabled=!v?.canReplace||v.session.invalid&&!$('repair-confirm').checked;
 $('new-session').disabled=!ctrl?.tokenValid(consent);$('import-file').disabled=!ctrl?.tokenValid(consent);
 const next=s?terminalAction(s):null,move=next?next.type+(next.side?' '+next.side:'')+(next.type==='power'?' off':next.type==='vacuum'?' release':''):'';
 $('journal-reserve').textContent=!s?'Current state unavailable.':v.session.legacy?(terminal(s)?'Legacy v1 terminal: save exact raw export first, then explicitly replace.':'Legacy v1 nonterminal: inspection/export only; same-custody migration not implemented. Do not clear the mounted or held specimen.'):heldTerminalOnly(s)?`Held terminal recovery only: next ${move}. Preserve hold until terminal, then recover explicitly.`:terminal(s)?`Terminal custody · ${LIMIT.events-s.revision} journal slots remain; replacement available with consent.`:`Return path: ${terminalSteps(s)} ordered moves; next ${move}. ${LIMIT.events-s.revision} slots remain.`;
 reports(s);
 // Withdraw the actual scene even while the renderer context is lost.
 if(rig)rig.root.visible=!!s;
 // Visibility, not display, keeps the metric canvas dimensions for a safe future draw.
 for(const el of [cv,$('view-tag'),$('metric-bar')])el.style.visibility=s?'visible':'hidden';
 if(!s){$('labels').replaceChildren();$('hover').hidden=true;$('hover').textContent='';cv.style.cursor='grab'}
 if(rig&&!glLost&&!drawFault)try{if(s)rig.project(s);draw()}catch(e){drawFault=true;frameReady=false;ctrl?.fail('Projection failed: '+e.message)}
}
function download(bytes,name,type='application/json'){const blob=new Blob([bytes],{type}),a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
const json=o=>JSON.stringify(o,null,2)+'\n';
function onFile(id,func){$(id).addEventListener('click',event=>{try{func(event)}catch(e){status(e.message,true)}})}
function onExport(id,func){onFile(id,event=>{if(!ctrl?.verifyCurrentForExport({rawDownload:id==='export-raw'&&event.isTrusted}))throw Error('Current stored state could not be verified. No download.');func(event)})}
onExport('export-capture',()=>{const c=selectedCapture();if(c)download(json(c),`05-04-capture-r${c.captureRevision}.json`)});
onExport('export-spectrum',()=>{
 const s=state();if(!s||!model)return;const cap=Object.values(s.captures).filter(Boolean);if(!cap.length)return;
 const r=model.reference;download(json({schema:r.schema,sampleId:SAMPLE.id,revision:SAMPLE.materialRevision,stack:r.stack,substrate:r.substrate,rows:cap.flatMap(c=>c.rows),provenance:{...r.provenance,mountSeq:s.mountSeq,captureRevisions:cap.map(c=>c.captureRevision),sourceSHA256:ORIGINAL.reference.sha256,measuredPhysical:false}}),'05-04-collected-spectrum.json');
});
onExport('export-report',()=>{const r=currentReport();if(r)download(json(r),`05-04-fit-session-r${r.sessionRevision}.json`)});
onExport('export-csv',()=>{const r=currentReport();if(r)download(solver.csv(r.fit),`05-04-residuals-r${r.sessionRevision}.csv`,'text/csv')});
onExport('export-raw',()=>{
 const v=ctrl?.view().session,raw=ctrl?.export();if(!v?.rawKnown||raw===null)return;
 if(v.invalid)download(forensicBytes(raw),'05-04-invalid-raw.utf16le.bin','application/octet-stream');
 else {download(raw,v.legacy?'05-04-legacy-v1-session.json':'05-04-session.json');if(v.legacy){const observed=ctrl.noteLegacyRawExport(raw);status(observed?'Exact legacy v1 download initiated. Save the copy before terminal replacement; no migration or automatic rewrite.':'Legacy raw download initiated; a trusted raw export gesture is required before terminal replacement.')}}
});
function replacement(r,msg){clearConsent();sync();status(r.ok?(ctrl.view().session.legacy?'Exact legacy v1 restored for read-only inspection. Export original raw; no automatic migration.':msg):r.error,!r.ok)}
onFile('new-session',event=>{if(ctrl?.view().session.legacy&&!event.isTrusted)throw Error('Trusted explicit legacy terminal replacement required.');if(ctrl&&model)replacement(ctrl.replace(model.serialize([]),consent,$('replace-confirm').checked),'Explicitly replaced with blank terminal session.')});
$('import-file').addEventListener('change',async()=>{
 const file=$('import-file').files[0],token=consent;if(!file)return;
 try{
  if(file.size>LIMIT.rawChars*4)throw Error('Session file too large.');
  const raw=await file.text();
  if(token!==consent||!$('replace-confirm').checked)throw Error('Stale consent after deferred file read; re-confirm current state.');
  replacement(ctrl.replace(raw,token,true),'Exact validated saved virtual session restored.');
 }catch(e){clearConsent();status(e.message,true)}finally{$('import-file').value='';sync()}
});
$('repair-confirm').addEventListener('change',()=>{clearConsent({clearRepair:false});sync()});
$('replace-confirm').addEventListener('change',event=>{
 if(ctrl?.view().session.legacy&&!event.isTrusted){clearConsent();sync();status('Trusted legacy saved-copy confirmation required.',true);return}
 if(!$('replace-confirm').checked){clearConsent({clearRepair:false});sync();return}
 try{consent=ctrl.importToken({repairInvalid:$('repair-confirm').checked});sync()}catch(e){clearConsent();sync();status(e.message,true)}
});
for(const b of all('[data-action]'))b.addEventListener('click',()=>doAction({type:b.dataset.action}));
for(const b of all('[data-pull]'))b.addEventListener('click',()=>doAction({type:'pull',side:b.dataset.pull}));
for(const b of all('[data-release]'))b.addEventListener('click',()=>doAction({type:'release',side:b.dataset.release}));
for(const b of all('[data-index]'))b.addEventListener('click',()=>{const [side,a]=b.dataset.index.split(':');doAction({type:'index',side,angle:Number(a)})});
$('power').addEventListener('click',()=>doAction({type:'power',on:!state()?.power}));$('vacuum').addEventListener('click',()=>doAction({type:'vacuum',on:!state()?.vacuum}));
$('fit-combined').addEventListener('click',()=>doAction({type:'fit',mode:'combined',angle:null}));
$('fit-single').addEventListener('click',()=>doAction({type:'fit',mode:'single',angle:Number($('single-angle').value)}));
$('reacquire').addEventListener('click',async()=>{const ok=await ctrl?.retry();status(ok?'Exclusive writer acquired. Recover an existing hold explicitly.':'No active writer acquired.',!ok)});
for(const id of ['single-angle','capture-angle','report-select','target-angle'])$(id).addEventListener('change',sync);
function actualLocalStorageEvent(e){try{return localStorageEvent(e,localStorage)}catch{return false}}
window.addEventListener('storage',e=>{if(actualLocalStorageEvent(e)&&(e.key===KEY||e.key===null))ctrl?.observeStorage({key:e.key,newValue:e.newValue})});
window.addEventListener('pagehide',()=>{closed=true;ctrl?.close()},{once:true});
const media=matchMedia('(prefers-color-scheme: dark)');
function themeValue(){try{const a=localStorage.getItem('bts_theme');if(['dark','light'].includes(a))return a}catch{}return media.matches?'dark':'light'}
function theme(){
 const dark=document.documentElement.dataset.theme==='dark';$('theme').textContent=dark?'Light':'Dark';
 if(scene){scene.background.set(dark?0x302f2d:0xe8dfce);floor.material.color.set(dark?0x34312c:0xd3c8b5);grid.material.color.set(dark?0x5b5345:0xb8a891);draw()}
}
function setTheme(v){document.documentElement.dataset.theme=v;theme()}
setTheme(themeValue());
$('theme').addEventListener('click',()=>{const v=document.documentElement.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('bts_theme',v)}catch{}setTheme(v);window.dispatchEvent(new Event('bts:themechange'))});
media.addEventListener('change',()=>setTheme(themeValue()));window.addEventListener('storage',e=>{if(actualLocalStorageEvent(e)&&(e.key==='bts_theme'||e.key===null))setTheme(themeValue())});window.addEventListener('bts:themechange',theme);
const ray=new T.Raycaster();
function hitAt(x,y){
 if(!rig||!cam||!state())return null;const b=cv.getBoundingClientRect();
 ray.setFromCamera(new T.Vector2(2*(x-b.left)/b.width-1,1-2*(y-b.top)/b.height),cam);return rig.hit(ray);
}
function projectedTargets(search=true){
 if(!rig||!cam||!state())return {};const b=cv.getBoundingClientRect(),rows={};cam.updateMatrixWorld(true);
 for(const [k,p]of Object.entries(rig.anchorPoints())){
  const q=p.project(cam);if(q.z<-1||q.z>1||Math.abs(q.x)>1||Math.abs(q.y)>1)continue;
  const x=b.left+(q.x+1)*b.width/2,y=b.top+(1-q.y)*b.height/2;
  const offsets=search?[[0,0],...[3,6,10,16,24,36,48].flatMap(r=>[[r,0],[-r,0],[0,r],[0,-r],[r,r],[-r,r],[r,-r],[-r,-r]])]:[[0,0]];
  for(const [dx,dy]of offsets){if(x+dx<=b.left||x+dx>=b.right||y+dy<=b.top||y+dy>=b.bottom)continue;const h=hitAt(x+dx,y+dy);if(h?.kind===k){rows[k]={x:x+dx,y:y+dy,node:h.name,kind:k};break}}
 }
 return rows;
}
function drawLabels(){
 $('labels').replaceChildren();if(!$('show-labels').checked||!rig||!state())return;
 const b=cv.getBoundingClientRect(),placed=[];
 for(const [k,v]of Object.entries(projectedTargets(false))){
  const span=document.createElement('span');span.className='part-label';span.textContent=labels[k]??k;
  span.style.left=(v.x-b.left)+'px';span.style.top=(v.y-b.top)+'px';$('labels').append(span);
  let r=span.getBoundingClientRect();if(placed.some(p=>r.left<p.right+3&&r.right>p.left-3&&r.top<p.bottom+3&&r.bottom>p.top-3)){
   span.style.top=(v.y-b.top+29)+'px';r=span.getBoundingClientRect();
   if(placed.some(p=>r.left<p.right+2&&r.right>p.left-2&&r.top<p.bottom+2&&r.bottom>p.top-2)){span.remove();continue}
  }
  placed.push(r);
 }
}
function scaleBar(){if(!cam)return;const mm=worldWidth<=.4?25:100,px=mm/1000/(worldWidth/cam.zoom)*cv.clientWidth;$('metric-bar').querySelector('i').style.width=px+'px';$('metric-bar').querySelector('span').textContent=mm+' mm'}
function draw(){
 if(!rig||!renderer||!cam||glLost||drawFault||closed)return;
 renderer.render(scene,cam);if(renderer.getContext().isContextLost())return;frameReady=true;drawLabels();scaleBar();
}
const views={
 overall:{target:[0,.145,.047],dir:[.65,.34,1],w:.76,label:'Overall · common 0.76 m width'},
 front:{target:[0,.145,.047],dir:[0,0,1],w:.76,label:'Front · common 0.76 m width'},
 rear:{target:[0,.145,.047],dir:[0,0,-1],w:.76,label:'Rear · common 0.76 m width'},
 left:{target:[0,.145,.047],dir:[-1,0,0],w:.76,label:'Left · common 0.76 m width'},
 right:{target:[0,.145,.047],dir:[1,0,0],w:.76,label:'Right · common 0.76 m width'},
 source:{target:[-.156,.174,.018],dir:[-.28,.08,1],w:.36,label:'Source indexer & support · 0.36 m width'},
 detector:{target:[.156,.174,.018],dir:[.28,.08,1],w:.36,label:'Detector indexer & support · 0.36 m width'},
 chuck:{target:[0,.080,.045],dir:[.16,.44,1],w:.29,label:'Chuck / coupon · 0.29 m width'},
 vacuum:{target:[.164,.035,.129],dir:[.28,-.15,1],w:.20,label:'Vacuum switch · 0.20 m width'},
 power:{target:[-.13,.252,-.045],dir:[-.15,.03,1],w:.20,label:'Power switch · 0.20 m width'},
 tray:{target:[-.095,.066,.210],dir:[-.25,.45,1],w:.32,label:'Reference tray / held coupon · 0.32 m width'}
};
function projectCamera(){const b=cv.getBoundingClientRect();if(!b.width||!b.height||!cam)return;const h=worldWidth*b.height/b.width;cam.left=-worldWidth/2;cam.right=worldWidth/2;cam.top=h/2;cam.bottom=-h/2;cam.updateProjectionMatrix()}
function snap(k){const v=views[k];if(!v||!orbit)return;currentView=k;worldWidth=v.w;cam.zoom=1;orbit.target.fromArray(v.target);cam.position.copy(orbit.target).add(new T.Vector3(...v.dir).normalize().multiplyScalar(1.3));projectCamera();orbit.update();$('view-tag').textContent=v.label;draw()}
for(const b of all('[data-view]'))b.addEventListener('click',()=>snap(b.dataset.view));
$('show-labels').addEventListener('change',draw);
$('focus-view').addEventListener('click',()=>{const on=document.body.dataset.modelFocus!=='true';document.body.dataset.modelFocus=String(on);$('focus-view').textContent=on?'Return to bench':'Enlarge model';window.scrollTo(0,0);requestAnimationFrame(()=>snap(currentView))});
let press=null;
cv.addEventListener('pointerdown',e=>{press=[e.clientX,e.clientY]});
cv.addEventListener('pointermove',e=>{const h=hitAt(e.clientX,e.clientY);$('hover').hidden=!h?.kind;$('hover').textContent=h?.kind?labels[h.kind]:'';cv.style.cursor=h?.kind?'pointer':'grab'});
cv.addEventListener('pointerleave',()=>{$('hover').hidden=true;press=null});
cv.addEventListener('pointerup',e=>{
 if(!e.isTrusted||!press||Math.hypot(e.clientX-press[0],e.clientY-press[1])>5){press=null;return}press=null;
 const h=hitAt(e.clientX,e.clientY);if(!h?.kind)return;
 const a=command(h.kind,state(),{angle:Number($('target-angle').value)}),before=ctrl?.export();doAction(a);lastRay={...h,action:a,accepted:ctrl?.export()!==before};
 $('last-ray').textContent=`${h.name} · ${a?.type??'inspection'} · ${lastRay.accepted?'recorded':'no journal change'}`;
});
async function boot(){
 try{
  renderer=new T.WebGLRenderer({canvas:cv,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;cv.dataset.bts3d='';
  scene=new T.Scene();scene.background=new T.Color();cam=new T.OrthographicCamera(-.38,.38,.25,-.25,.002,8);
  orbit=new OrbitControls(cam,cv);orbit.enableDamping=false;orbit.minZoom=.75;orbit.maxZoom=4.5;
  scene.add(new T.HemisphereLight(0xf8f3e5,0x756d60,2.1));
  for(const [x,y,z,p,c]of [[.6,.95,.7,2.6,0xfff0d9],[-.65,.42,.5,1.5,0xe7e9ee],[.25,.85,-.65,1.55,0xfff4df]]){const l=new T.DirectionalLight(c,p);l.position.set(x,y,z);scene.add(l)}
  floor=new T.Mesh(new T.PlaneGeometry(8,8),new T.MeshBasicMaterial({toneMapped:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-.002;scene.add(floor);
  grid=new T.GridHelper(3,60,0x978672,0x978672);grid.material.transparent=true;grid.material.opacity=.23;grid.position.y=-.001;scene.add(grid);theme();
  const [g,science]=await Promise.all([loadOriginal(T),loadScience()]);if(closed)return;
  solver=science.solver;model=createModel(solver,science.reference,science.receipts);rig=createRig(T,g);scene.add(rig.root);
  ctrl=createController({model,storage,locks:navigator.locks,probe,notify:()=>{if(!closed)sync()}});
  const s=state();rig.root.visible=!!s;if(s)rig.project(s);
  function size(){const b=cv.getBoundingClientRect();if(!b.width||!b.height||glLost)return;renderer.setSize(b.width,b.height,false);projectCamera();draw()}
  new ResizeObserver(size).observe($('view'));orbit.addEventListener('change',draw);
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();glLost=true;frameReady=false;ctrl.loss();status('Graphics context lost. Durable hold or exact prior raw retained; no operational writes.',true)});
  cv.addEventListener('webglcontextrestored',()=>{glLost=false;try{sync();size();draw();ctrl.rendered();status(ctrl.view().fault?'Graphics restored; current authority fault requires fresh reload.':'Graphics restored. Request a lease and recover an existing hold explicitly.',!!ctrl.view().fault)}catch(e){ctrl.fail(e.message)}});
  size();snap('overall');if(!probe())throw Error('Exact source model not rendered.');
  await ctrl.rendered();sync();status(state()?'Exact legacy instrument source, independent synthetic observations and portable receipt authority verified.':'Exact source verified; current session pose unavailable.');
 }catch(e){sourceFault='Source or graphics unavailable: '+e.message;drawFault=true;frameReady=false;ctrl?.fail(sourceFault);sync();status(sourceFault,true)}
}
if(['127.0.0.1','localhost'].includes(location.hostname)&&new URLSearchParams(location.search).get('evidence')==='1'){
 Object.defineProperty(window,'__alphaInspection',{value:()=>({authority:ctrl?.view()??null,rig:rig&&state()?rig.inspect(state()):null,targets:projectedTargets(),lastRay,
  ready:probe(),poseVisible:rig?.root.visible??false,sourceFault,sourceIdentity:ORIGINAL,receiptIdentity:PORTABLE_RECEIPTS,theme:document.documentElement.dataset.theme,actualBackdrop:scene?.background?.getHexString(),
  camera:{view:currentView,horizontalWidthM:cam?worldWidth/cam.zoom:null,zoom:cam?.zoom,position:cam?.position.toArray(),target:orbit?.target.toArray(),orthographic:!!cam?.isOrthographicCamera},
  canvas:{width:cv.width,height:cv.height,clientWidth:cv.clientWidth,clientHeight:cv.clientHeight,visible:getComputedStyle(cv).visibility==='visible'}})});
}
sync();boot();
