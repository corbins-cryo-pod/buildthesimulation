import * as T from '/vendor/three/three.module.js';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {loadTeaching,LIMIT,KEY,FIXTURES} from './identity.mjs';
import {createModel} from './state.mjs';
import {createController,localStorageEvent,forensicUTF16LE} from './controller.mjs';
import {loadOriginal,createRig} from './rig.mjs';
import {loadHistorical,alignHistorical} from './history.mjs';
import {createPointer,guardOrbitCanvas,bindOrbitPointerOwnership} from './pointer.mjs';
import {PALETTE,prepare,drawTimeline,drawSummary} from './display.mjs';
import {layoutLabels,projectFeatureGroup} from './labels.mjs';
const $=id=>document.getElementById(id),q=sel=>[...document.querySelectorAll(sel)],text=(id,s)=>{$(id).textContent=s},theme=()=>document.documentElement.dataset.theme==='dark'?'dark':'light';
const canvas=$('model'),panel=$('model-panel'),labels=$('labels'),timelineCanvas=$('timeline-map'),summaryCanvas=$('summary-map');
q('[data-authority]').forEach(b=>b.disabled=true);
let ctrl,model,rig,history,historicalAlignment,renderer,scene,camera,orbit,grid,sourceReady=false,departed=false,lastRay=null,lastAction=null,viewName='overall',importConsent=null,forensicSaved=null,consentedGeneration=null,capturedStorageArea=null,capturedSessionArea=null,preInitStorageFault=null,startupRawKnown=false,startupRaw=null,observedGraphicsLoss=false,pointer=null,labelLayout=null,displayProof=null,historyMode=false,projectionEpoch=0,projectionSignature=null;
const viewDefs={
 overall:{p:[.58,.40,.78],t:[-.055,.075,.025],width:.90,bar:.10,label:'Common original bench'},
 front:{p:[-.055,.075,.83],t:[-.055,.075,.025],width:.90,bar:.10,label:'Common front'},
 rear:{p:[-.055,.075,-.83],t:[-.055,.075,.025],width:.90,bar:.10,label:'Common rear'},
 left:{p:[-.9,.075,.025],t:[-.055,.075,.025],width:.90,bar:.10,label:'Common left'},
 right:{p:[.8,.075,.025],t:[-.055,.075,.025],width:.90,bar:.10,label:'Common right'},
 stage:{p:[.40,.25,.35],t:[.16,.082,.009],width:.32,bar:.05,label:'Authored stage detail'},
 controls:{p:[.06,.24,.38],t:[.02,.04,.16],width:.19,bar:.02,label:'Authored prop detail'}
};
const anchorNames={'controller':'Original tabletop replica','stand':'Original mounting plate','stage_base':'Original stage base','slide_x':'Authored X group','slide_xy':'Authored XY group','slide_z':'Authored XYZ group','sample_base':'Original datum support','inert_cube':'Stationary inert cube','joystick':'Original input prop','joy_xy':'Prop · next archive','joy_x':'Prop · rotated case','joy_y':'Prop · positive bound','joy_z':'Prop · negative Z','datum-marker':'Separate abstract mark','hist:MP285_T_nominal':'Historical tabletop shell','hist:Controller_front_plaque':'Historical front plaque','hist:Joystick_twist_grip':'Historical prop grip','hist:X_lower_moving_carriage':'Historical X carriage · static','hist:Y_motor_discrete_rear_body':'Historical Y body · static','hist:Z_upper_actuator_separate':'Historical Z body · static','hist:CUBE_DIE':'Historical inert cube','hist:Inert_blunt_witness_end':'Historical blunt witness'};
const svgNS='http://www.w3.org/2000/svg',leaders=document.createElementNS(svgNS,'svg');leaders.setAttribute('aria-hidden','true');labels.append(leaders);const labelSpans=[];for(const [k,name] of Object.entries(anchorNames)){const el=document.createElement('span');el.dataset.anchor=k;el.textContent=name;labels.append(el);labelSpans.push(el)}
const dpr=()=>Math.min(devicePixelRatio||1,1.5),known=()=>ctrl?.view().session.snapshot??null;
function graphicsOK(){return !!(!departed&&sourceReady&&renderer&&rig&&history&&!renderer.getContext().isContextLost())}
function projectionVisible(){return !!(historyMode?history?.group.visible:rig?.root.visible)}
function setProjectionVisible(value){if(rig)rig.root.visible=!!value&&!historyMode;if(history)history.group.visible=!!value&&historyMode}
function currentForDisplay(){return !!(ctrl&&ctrl.verifyCurrentForProjection()&&known())}
function refreshCharts(s){
 if(!model||!s||!rig||timelineCanvas.hidden||summaryCanvas.hidden||!graphicsOK()||!currentForDisplay()||s!==known())return false;
 const d=model.inspect(s),p=PALETTE[theme()];rig.pose(d);if(timelineCanvas.getBoundingClientRect().width<=2||summaryCanvas.getBoundingClientRect().width<=2){displayProof=null;return currentForDisplay()&&s===known()}const a=prepare(timelineCanvas,'timeline'),b=prepare(summaryCanvas,'summary');displayProof={timeline:drawTimeline(a.ctx,a.width,a.height,d,p),summary:drawSummary(b.ctx,b.width,b.height,d,p),revision:s.revision};return currentForDisplay()&&s===known()
}
let appliedThemeScene=null,appliedThemeMode=null,themeTask=null,themeNotificationsRetired=false;
function themeLabel(mode){const button=$('theme'),label=mode==='dark'?'Light':'Dark';if(button.textContent!==label)button.textContent=label}
function cancelThemeTask(){const task=themeTask;themeTask=null;if(task)clearTimeout(task.timer)}
function applyThemePalette(mode){
 if(!scene||!grid||departed||themeNotificationsRetired||appliedThemeScene===scene&&appliedThemeMode===mode)return false;
 scene.background=new T.Color(getComputedStyle(document.documentElement).getPropertyValue('--model').trim());grid.material.color.set(mode==='dark'?0x514939:0xb8ad96);appliedThemeScene=scene;appliedThemeMode=mode;return true
}
// Initial application and an explicit trusted local toggle stay synchronous.
// Repeated same effective mode notifications never read or repaint source.
function setTheme(){cancelThemeTask();const mode=theme();themeLabel(mode);if(!applyThemePalette(mode))return;const s=known();if(s&&refreshCharts(s))render()}
function queueThemeUpdate(){
 const mode=theme();themeLabel(mode);
 if(themeNotificationsRetired||departed||!scene||!grid||appliedThemeScene===scene&&appliedThemeMode===mode){cancelThemeTask();return}
 if(!graphicsOK()||ctrl?.view().session.unknown){cancelThemeTask();return}
 // A genuine native storage event can have observer microtasks between its
 // listeners. Only the latest changed notification may apply on a new task,
 // after the actual source event has had its own synchronous authority turn.
 if(themeTask)return;const task={timer:null};themeTask=task;task.timer=setTimeout(()=>{if(themeTask!==task)return;themeTask=null;if(themeNotificationsRetired||departed||!scene||!grid||!graphicsOK()||ctrl?.view().session.unknown)return;setTheme()},0)
}
function retireThemeNotifications(){cancelThemeTask();if(themeNotificationsRetired)return;themeNotificationsRetired=true;themeObserver.disconnect();window.removeEventListener('bts:themechange',queueThemeUpdate);window.removeEventListener('bts:viewer-theme',queueThemeUpdate)}
$('theme').onclick=e=>{if(!e.isTrusted)return;const next=theme()==='dark'?'light':'dark';document.documentElement.dataset.theme=next;try{capturedStorageArea?.setItem('bts_theme',next)}catch{}setTheme()};
window.addEventListener('bts:themechange',queueThemeUpdate);window.addEventListener('bts:viewer-theme',queueThemeUpdate);const themeObserver=new MutationObserver(queueThemeUpdate);themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
function scaleView(){if(!renderer||!camera)return;const w=Math.max(1,panel.clientWidth),h=Math.max(1,panel.clientHeight),v=viewDefs[viewName],width=v.width,height=width*h/w;renderer.setPixelRatio(dpr());renderer.setSize(w,h,false);camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;camera.updateProjectionMatrix();$('metric-bar').querySelector('i').style.width=(v.bar/(width/camera.zoom)*w)+'px';text('bar-label',(v.bar*1000).toFixed(0)+' mm');text('view-caption',(historyMode?'Historical static · ':'Original · ')+v.label+' · '+(width/camera.zoom).toFixed(3)+' m width');observeProjection();render()}

function snapView(k){if(!camera||!viewDefs[k])return;pointer?.clear();projectionEpoch++;viewName=k;const v=viewDefs[k],s=known();let t=v.t,p=v.p;
 camera.position.fromArray(p);camera.zoom=1;orbit.target.fromArray(t);orbit.update();q('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===k));scaleView()}
function projectionKey(){if(!renderer||!camera||!orbit)return null;const b=canvas.getBoundingClientRect();return JSON.stringify([historyMode,viewName,b.left,b.top,b.right,b.bottom,b.width,b.height,canvas.clientWidth,canvas.clientHeight,panel.clientWidth,panel.clientHeight,canvas.width,canvas.height,camera.projectionMatrix.toArray()])}
function observeProjection(){const v=projectionKey();if(v!==projectionSignature){projectionSignature=v;projectionEpoch++;pointer?.clear()}}
function rayAt(x,y){const rect=canvas.getBoundingClientRect(),r=new T.Raycaster();camera.updateMatrixWorld(true);r.setFromCamera(new T.Vector2(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),camera);if(!historyMode)return rig.hit(r);if(!history.group.visible)return null;history.group.updateMatrixWorld(true);const hit=r.intersectObject(history.group,true).find(q=>q.object.visible);if(!hit)return null;const o=hit.object;return {name:o.name,sourceName:'hist:'+o.userData.sourceName,uuid:o.uuid,sourceNodeUUID:o.parent.uuid,sourcePrimitive:0,original:false,historical:true,point:hit.point.toArray(),distance:hit.distance,uv:hit.uv?.toArray()??null}}
function historicalCandidates(){const out={};history.group.updateMatrixWorld(true);for(const kind of Object.keys(anchorNames).filter(x=>x.startsWith('hist:'))){const g=history.group.getObjectByName(kind.slice(5));if(!g)continue;const b=new T.Box3().setFromObject(g),pts=[b.getCenter(new T.Vector3())];for(const o of g.children){const a=o.geometry.attributes.position,ix=o.geometry.index,nt=(ix?.count??a.count)/3;for(let i=0;i<Math.min(nt,24);i++){const k=Math.floor(i*nt/Math.min(nt,24))*3,v=new T.Vector3(),x=new T.Vector3(),y=new T.Vector3();v.fromBufferAttribute(a,ix?ix.getX(k):k);x.fromBufferAttribute(a,ix?ix.getX(k+1):k+1);y.fromBufferAttribute(a,ix?ix.getX(k+2):k+2);pts.push(v.add(x).add(y).multiplyScalar(1/3).applyMatrix4(o.matrixWorld))}}out[kind]=pts}return out}
function activeNodes(){return historyMode?Object.fromEntries(Object.keys(anchorNames).filter(k=>k.startsWith('hist:')).map(k=>[k,history.group.getObjectByName(k.slice(5))]).filter(([k,v])=>v)):rig.nodes}
function projectedAnchors(only=null){
 if(!rig||!camera||!known()||!projectionVisible()||!graphicsOK()||canvas.hidden)return {};
 const rect=canvas.getBoundingClientRect(),out={};
 for(const [kind,candidates] of Object.entries(historyMode?historicalCandidates():rig.anchorCandidates())){
  if(only&&kind!==only)continue;
  for(const p of candidates){const v=p.clone().project(camera);if(Math.abs(v.x)>1||Math.abs(v.y)>1||v.z< -1||v.z>1)continue;const x=rect.left+(v.x+1)*rect.width/2,y=rect.top+(1-v.y)*rect.height/2,hit=rayAt(x,y);if(hit?.sourceName!==kind)continue;out[kind]={x,y,localX:x-rect.left,localY:y-rect.top,firstHit:hit};break}
 }return out
}



function drawLabels(){
 if(!rig||!$('show-labels').checked||!known()||!graphicsOK()||!projectionVisible()||canvas.hidden){labels.hidden=true;labelLayout=null;return}
 if(!currentForDisplay()||!projectionVisible()||canvas.hidden){labels.hidden=true;labelLayout=null;return}
 const focus=null;
 labels.hidden=false;const pts=projectedAnchors(focus),rect=canvas.getBoundingClientRect(),width=rect.width,height=rect.height;
 const localRect=e=>{const b=e.getBoundingClientRect();return {left:b.left-rect.left,top:b.top-rect.top,right:b.right-rect.left,bottom:b.bottom-rect.top}};
 const ns=activeNodes(),featureBounds=focus?projectFeatureGroup(T,ns[focus],camera,width,height)?.bounds:null,items=[];
 const protect=historyMode?['hist:Controller_front_plaque','hist:Joystick_twist_grip','hist:CUBE_DIE','hist:Inert_blunt_witness_end']:['joy_xy','joy_x','joy_y','joy_z','inert_cube','slide_z'];const protectedRects=protect.filter(k=>pts[k]&&ns[k]).map(k=>projectFeatureGroup(T,ns[k],camera,width,height)?.bounds).filter(Boolean);
 for(const e of labelSpans){const p=pts[e.dataset.anchor];e.hidden=!p;if(!e.hidden){const b=e.getBoundingClientRect();items.push({kind:e.dataset.anchor,x:p.localX,y:p.localY,width:b.width,height:b.height})}}
 const rail=width<=480,layout=layoutLabels({width,height,items,avoid:[localRect($('view-caption')),localRect($('metric-bar')),...protectedRects],featureBounds,rail,micro:!!focus});
 leaders.replaceChildren();leaders.setAttribute('viewBox','0 0 '+width+' '+height);
 for(const e of labelSpans){const b=layout.placed.find(x=>x.kind===e.dataset.anchor);e.hidden=!b;if(!b)continue;e.style.left=b.left+'px';e.style.top=b.top+'px';if(b.leader){const line=document.createElementNS(svgNS,'line');for(const [key,value]of Object.entries(b.leader))line.setAttribute(key,value);leaders.append(line)}}
 labelLayout={rail,width,height,featureBounds,protectedRects,eligible:items.map(x=>x.kind),omitted:layout.omitted,visible:labelSpans.filter(e=>!e.hidden).map(e=>({kind:e.dataset.anchor,...localRect(e)})),placements:layout.placed}
}

// Actual renderer instance boundary after automatic shared-theme attachment.
function installProjectionRenderBoundary(instance){
 const attachedRender=instance.render.bind(instance);let drawing=false;
 instance.render=(s,c)=>{
  if(drawing||instance!==renderer||s!==scene||c!==camera||!graphicsOK()||!known()||!projectionVisible()||canvas.hidden)return false;
  drawing=true;
  try{
   // Actual exact current storage, including a queued theme callback before
   // a storage event/getter. A mismatch revokes and synchronously clears the
   // source via controller notification; never pass stale geometry to Three.
   if(!currentForDisplay()||!graphicsOK()||!known()||!projectionVisible()||canvas.hidden)return false;
   attachedRender(s,c);return true
  }finally{drawing=false}
 };
}
function render(){if(!renderer||!scene||!camera||renderer.render(scene,camera)!==true)return false;drawLabels();return true}


function clearProjection(){
 cancelThemeTask();pointer?.clear();lastRay=null;lastAction=null;displayProof=null;setProjectionVisible(false);canvas.hidden=true;timelineCanvas.hidden=true;summaryCanvas.hidden=true;labels.hidden=true;labelLayout=null;$('model-empty').hidden=false;$('charts-empty').hidden=false;
 for(const c of [timelineCanvas,summaryCanvas]){const ctx=c.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,c.width,c.height)}
 for(const id of ['case-readout','yaw-readout','limit-flag','requested','applied','displacement','sample-mark','session-revision','reserve','read-revision'])text(id,'—');
 for(const id of ['fixture'])$(id).value='';text('ray-status','No current verified visible source.');text('selection-note','No current exact archived replay state.')
}
function dispatch(a){if(historyMode&&a.type!=='recover')return {ok:false,error:'Historical static view is passive; return to original authored model.'};if(!ctrl)return {ok:false,error:'Exact source unavailable.'};const r=ctrl.dispatch(a);if(known()&&graphicsOK()){lastAction={action:a,accepted:r.ok,error:r.error??null};text('action-status',r.ok?'Recorded '+a.type+' in exact archived replay journal.':r.error)}return r}
function sync(v){
 if(!v)return;if(!v.closed&&v.session.snapshot&&v.session.rawKnown&&!ctrl.verifyCurrentForProjection())return;
 if(consentedGeneration!==v.generation){$('replace-confirm').checked=false;importConsent=null;consentedGeneration=null}
 const s=v.session.snapshot,visible=!!s&&!v.session.invalid&&!v.session.unknown&&graphicsOK()&&v.healthy;
 text('authority',v.fault?'Fault · reload required':v.writer?'Exclusive writer · exact session':v.waiting?'Waiting for lease':v.blockedAfterLoss?'Graphics restored · explicit lease required':'Inspection only');
 text('store-status',v.closed?'Session closed. Reload to verify current storage.':v.session.unknown?'Storage unknown; no cached source or export.':v.session.invalid?(v.session.oversize?'Oversize invalid raw · forensic only.':'Invalid known raw · exact forensic export available.'):v.session.raw===null?'Known empty journal; no stored session.':'Exact stored session available.');
 if(!visible){clearProjection();if(v.session.unknown){retireThemeNotifications();forensicSaved=null;text('action-status',v.closed?'Session closed. Reload.':'Current storage unknown; no writer or cached projection. Reload required.')}text('model-empty',v.session.unknown?'Current storage unknown. Reload.':v.session.invalid?'Invalid known raw; repair only after exact forensic export.':'Source or graphics unavailable. No cached projection.')}
 else{applyThemePalette(theme());setProjectionVisible(true);canvas.hidden=false;timelineCanvas.hidden=false;summaryCanvas.hidden=false;$('model-empty').hidden=true;$('charts-empty').hidden=true;if(!lastRay)text('ray-status','No source surface selected yet.');
  if(!refreshCharts(s)||!render())return;const d=model.inspect(s),r=d.originalDiagnostic;$('fixture').value=s.fixtureId??'';
  const fmt=v=>v===null||v===undefined?'—':'('+v.join(', ')+')';
  text('case-readout',d.caseName);text('yaw-readout',r?r.sample.yawAboutPlusZDeg+'°':'—');text('limit-flag',r?(r.local.blockedAxes.length?'Abstract bound: '+r.local.blockedAxes.join(', '):'No abstract bound flag'):'—');
  text('requested',fmt(r?.local.requestedStageMm));text('applied',fmt(r?.local.appliedStageMm));text('displacement',fmt(r?.sample.displacementSampleMm));text('sample-mark',fmt(r?.sample.tipSampleMm));text('session-revision','r'+s.revision);text('read-revision','r'+s.readRevision);
  text('selection-note',s.hold?'Graphics hold: recover before archive navigation.':historyMode?'Historical model is passive; original archive readout remains separate.':r?'Original fixed synthetic geometry; not a physical location or movement command.':'Neutral original geometry; no archived transform selected.');text('reserve',(LIMIT.events-s.revision)+' slots remain; '+(s.hold?'one recovery':'two loss/recovery')+' reserved.')
 }
 const active=v.writer&&visible&&!historyMode,permit=a=>active&&model.permitted(s,a);$('home').disabled=!permit({type:'home'});$('previous').disabled=!permit({type:'casePrevious'});$('case-next').disabled=!permit({type:'caseNext'});$('recover').disabled=!(v.writer&&visible&&model.permitted(s,{type:'recover'}));
 $('fixture').disabled=!FIXTURES.some(id=>permit({type:'fixture',id}))&&!permit({type:'home'});
 $('lease').disabled=!v.healthy||v.writer||v.waiting||!!v.fault;$('export-raw').disabled=v.closed||!v.session.rawKnown||v.session.raw===null||v.session.invalid;$('export-forensic').disabled=v.closed||!v.session.rawKnown||!v.session.invalid||v.session.raw===null;$('report-json').disabled=!visible;
 $('replace-confirm').disabled=!v.canReplace||(v.session.invalid&&forensicSaved!==v.session.raw);$('choose-import').disabled=$('replace-confirm').disabled||!$('replace-confirm').checked;$('new-session').disabled=$('choose-import').disabled;text('replace-label',v.session.invalid?'I saved the exact invalid raw and authorize repair.':'I authorize replacing the exact archived inspection journal with a validated archive or empty replay session.')
}
function trusted(id,fn){$(id).addEventListener('click',e=>{if(!e.isTrusted)return;try{fn()}catch(err){text('action-status',err.message)}})}
for(const k of Object.keys(viewDefs))q('[data-view="'+k+'"]').forEach(b=>b.addEventListener('click',e=>{if(e.isTrusted)snapView(k)}));$('show-labels').addEventListener('change',e=>{if(e.isTrusted&&currentForDisplay())drawLabels()});
trusted('focus',()=>{pointer?.clear();projectionEpoch++;const active=document.body.dataset.modelFocus==='true';document.body.dataset.modelFocus=String(!active);text('focus',active?'Enlarge model':'Return to bench');window.scrollTo(0,0);requestAnimationFrame(scaleView)});
for(const [id,type] of [['home','home'],['previous','casePrevious'],['case-next','caseNext'],['recover','recover']])trusted(id,()=>dispatch({type}));
$('fixture').addEventListener('change',e=>{if(e.isTrusted){dispatch(e.target.value?{type:'fixture',id:e.target.value}:{type:'home'});if(ctrl)sync(ctrl.view())}});
function switchModel(h){if(!currentForDisplay()||!graphicsOK()||historyMode===h)return;historyMode=h;pointer?.clear();lastRay=null;lastAction=null;$('source-mode').setAttribute('aria-pressed',String(!h));$('history-mode').setAttribute('aria-pressed',String(h));setProjectionVisible(true);snapView('overall');sync(ctrl.view())}
trusted('source-mode',()=>switchModel(false));trusted('history-mode',()=>switchModel(true));
trusted('lease',()=>ctrl.retry());
function download(data,name,type){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([data],{type}));a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}
function guardedExport(fn){if(!ctrl?.verifyCurrentForExport()){text('action-status','Exact current storage not available; download refused.');return}fn(ctrl.view().session)}
trusted('export-raw',()=>guardedExport(s=>{if(!s.invalid&&s.raw!==null)download(s.raw,'10-07-session.json','application/json')}));
trusted('export-forensic',()=>guardedExport(s=>{if(s.invalid&&s.raw!==null){download(forensicUTF16LE(s.raw),'10-07-invalid-raw-utf16le.bin','application/octet-stream');forensicSaved=s.raw;sync(ctrl.view())}}));

trusted('report-json',()=>guardedExport(v=>{if(v.record&&graphicsOK()&&!summaryCanvas.hidden)download(JSON.stringify(model.resultExport(v.record)),'10-07-inert-coordinate-report.json','application/json')}));
$('replace-confirm').addEventListener('change',e=>{if(!ctrl)return;if(e.isTrusted&&$('replace-confirm').checked&&!$('replace-confirm').disabled)consentedGeneration=ctrl.view().generation;else{$('replace-confirm').checked=false;ctrl.cancelConsent();importConsent=null;consentedGeneration=null}sync(ctrl.view())});
function token(){if(!$('replace-confirm').checked||consentedGeneration!==ctrl.view().generation)throw Error('Explicit current confirmation required.');return ctrl.importToken({repairInvalid:ctrl.view().session.invalid})}
function replace(raw,t){if(!$('replace-confirm').checked||consentedGeneration!==ctrl.view().generation){ctrl.cancelConsent();throw Error('Confirmation withdrawn.')}const r=ctrl.replace(raw,t,true);$('replace-confirm').checked=false;importConsent=null;sync(ctrl.view());text('action-status',r.ok?'Exact validated virtual session restored.':r.error)}
trusted('choose-import',()=>{importConsent=token();$('import-file').value='';$('import-file').click()});
$('import-file').addEventListener('change',async e=>{const t=importConsent,f=e.target.files?.[0];if(!e.isTrusted||!t||!f){ctrl?.cancelConsent();importConsent=null;return}try{if(f.size>LIMIT.rawChars*4)throw Error('Import too large.');const b=new Uint8Array(await f.arrayBuffer());if(departed)return;const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b);if(raw.length>LIMIT.rawChars)throw Error('Import too large.');replace(model.parseArchive(raw),t)}catch(err){if(departed)return;ctrl.cancelConsent();importConsent=null;$('replace-confirm').checked=false;sync(ctrl.view());text('action-status',err.message)}});
$('import-file').addEventListener('cancel',()=>{ctrl?.cancelConsent();importConsent=null;$('replace-confirm').checked=false;if(ctrl)sync(ctrl.view())});
trusted('new-session',()=>replace(model.serialize([]),token()));

function latchStorageUnavailable(reason){
 if(ctrl){ctrl.storageUnavailable(reason);return}
 if(preInitStorageFault!==null)return;
 preInitStorageFault=String(reason);sourceReady=false;retireThemeNotifications();clearProjection();
 text('store-status','Storage unknown before initialization; reload required.');
 text('authority','Fault · reload required');text('source-status','No current verified source or session.');
 text('action-status',preInitStorageFault);
 for(const id of ['export-raw','export-forensic','report-json','replace-confirm','choose-import','new-session','lease'])$(id).disabled=true;
}
function captureStorageAreas(){
 let reason=null;
 try{capturedStorageArea=window.localStorage;if(!capturedStorageArea||typeof capturedStorageArea.getItem!=='function'||typeof capturedStorageArea.setItem!=='function')throw Error('Local Storage instance unavailable.')}catch{capturedStorageArea=null;reason='Local storage unavailable before initialization; current state unknown. Reload.'}
 try{capturedSessionArea=window.sessionStorage}catch{capturedSessionArea=null}
 if(reason)latchStorageUnavailable(reason)
}
// Bind an exact read-only startup witness before any original source work.
// No null/unknown conflation or adoption of a changed journal during awaits.
function startupCurrent(){
 if(departed||preInitStorageFault!==null)return false;
 try{
  const raw=capturedStorageArea.getItem(KEY);
  if(raw!==null&&typeof raw!=='string')throw Error('Unexpected storage read.');
  if(!startupRawKnown){startupRaw=raw;startupRawKnown=true;return true}
  if(raw===startupRaw)return true
 }catch{latchStorageUnavailable('Storage read unavailable during source initialization; current state unknown. Reload.');return false}
 latchStorageUnavailable('Exact stored raw changed during source initialization; current state unknown. Reload.');return false
}
function bindStartupStorage(){
 let firstRead=true;
 return {getItem:k=>{const raw=capturedStorageArea.getItem(k);if(firstRead){firstRead=false;if(!startupRawKnown||raw!==startupRaw)throw Error('Exact startup raw changed at controller binding. Reload.')}return raw},setItem:(k,v)=>capturedStorageArea.setItem(k,v)}
}
function handleStorage(e){
 if(departed||!e?.isTrusted||(e.key!==KEY&&e.key!==null))return;
 // Use the actual Storage identities captured synchronously; never
 // re-read a global accessor to decide which event is authoritative.
 const area=e.storageArea;
 if(area&&capturedSessionArea&&area===capturedSessionArea&&area!==capturedStorageArea)return;
 if(area&&capturedStorageArea&&area!==capturedStorageArea)return;
 if(!area||!capturedStorageArea){latchStorageUnavailable('Relevant storage event has unknown area; current state unknown. Reload.');return}
 if(!localStorageEvent(e,capturedStorageArea))return;
 if(!ctrl){latchStorageUnavailable('Relevant local storage event before initialization; current state unknown. Reload.');return}
 ctrl.observeStorage(e)
}
captureStorageAreas();
window.addEventListener('storage',handleStorage);
function handlePageHide(e){
 if(departed||!e?.isTrusted||e.currentTarget!==window||(e.target!==window&&e.target!==document))return;
 // Latch before asynchronous source initialization or a pending lock can
 // publish a session. Never reopen a departed document without a fresh load.
 departed=true;sourceReady=false;pointer?.clear();retireThemeNotifications();if(ctrl)ctrl.close();else clearProjection()
}
window.addEventListener('pagehide',handlePageHide);

const acceptedLossEvents=new WeakSet();
function guardGraphicsEvent(e){
 const gl=renderer?.getContext(),lost=!!gl?.isContextLost(),isLoss=e.type==='webglcontextlost';
 if(!e.isTrusted||!gl||(isLoss?!lost||observedGraphicsLoss:lost||!observedGraphicsLoss)){e.stopImmediatePropagation();return}
 if(isLoss){observedGraphicsLoss=true;cancelThemeTask();e.preventDefault()}acceptedLossEvents.add(e)
}
function onGraphicsLost(e){if(!acceptedLossEvents.has(e)||!observedGraphicsLoss||graphicsOK()||!ctrl)return;pointer?.clear();ctrl.loss();if(!ctrl.view().session.unknown)text('action-status','Actual graphics context lost. Writer released; no further ray or control writes.')}
function onGraphicsRestored(e){if(!acceptedLossEvents.has(e)||!observedGraphicsLoss||!graphicsOK()||!ctrl)return;observedGraphicsLoss=false;cancelThemeTask();applyThemePalette(theme());const pending=ctrl.rendered(),v=ctrl.view();if(v.healthy&&!v.fault&&!v.session.unknown)text('action-status','Graphics restored. Request writer and explicit recovery before further replay actions.');return pending}


function pointerWitness(){if(!graphicsOK()||!projectionVisible()||canvas.hidden||!currentForDisplay())return null;observeProjection();const v=ctrl.view(),s=v.session;return JSON.stringify([projectionEpoch,projectionSignature,v.generation,v.writer,v.lease,v.healthy,s.raw,s.snapshot?.revision])}
function acceptPointer(hit){if(!currentForDisplay()||!graphicsOK()||!projectionVisible())return;const a=historyMode?null:rig.command(hit);if(!a){lastRay={hit,accepted:false,action:null};text('ray-status','First surface: '+(hit?.sourceName??'none')+'; inert documentary surface, no instrument operation.');return}
 const r=dispatch(a);if(!known()||!graphicsOK())return;lastRay={hit,action:a,accepted:!!r?.ok};text('ray-status',hit.sourceName+' → archived '+a.type+' · '+(r?.ok?'recorded':'refused'))
}
function installPointerControls(){pointer=createPointer({canvas,doc:document,capture:pointerWitness,ray:rayAt,accept:acceptPointer});canvas.addEventListener('pointerdown',pointer.down);canvas.addEventListener('pointermove',pointer.move);canvas.addEventListener('pointerup',pointer.end);canvas.addEventListener('pointercancel',pointer.cancel);canvas.addEventListener('lostpointercapture',pointer.cancel);window.addEventListener('scroll',observeProjection,{passive:true,capture:true});window.addEventListener('resize',observeProjection,{passive:true})}
async function start(){
 if(!startupCurrent())return;
 try{const teaching=await loadTeaching(undefined,startupCurrent);if(!startupCurrent()||!teaching)return;const root=await loadOriginal(T,undefined,startupCurrent);if(!startupCurrent()||!root)return;history=await loadHistorical(T,undefined,startupCurrent);if(!startupCurrent()||!history)return;model=createModel(teaching);rig=createRig(T,root);historicalAlignment=alignHistorical(T,history,rig.source);setProjectionVisible(false);canvas.hidden=true;timelineCanvas.hidden=true;summaryCanvas.hidden=true;labels.hidden=true;if(!startupCurrent())return;
 canvas.addEventListener('webglcontextlost',guardGraphicsEvent,true);canvas.addEventListener('webglcontextrestored',guardGraphicsEvent,true);
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(dpr());scene=new T.Scene();scene.add(rig.root,history.group);scene.background=new T.Color(getComputedStyle(document.documentElement).getPropertyValue('--model').trim());scene.add(new T.HemisphereLight(0xffffff,0x888073,2.5));const light=new T.DirectionalLight(0xfff9eb,3);light.position.set(2,3,3);scene.add(light);const fill=new T.DirectionalLight(0xc2d5dc,1.15);fill.position.set(-2,1,-2);scene.add(fill);grid=new T.GridHelper(1,20,0x9f9176,0xb8ad96);grid.position.y=-.0005;grid.material.transparent=true;grid.material.opacity=.24;scene.add(grid);
 camera=new T.OrthographicCamera(-1,1,1,-1,.001,6);guardOrbitCanvas(canvas);orbit=new OrbitControls(camera,canvas);bindOrbitPointerOwnership(orbit,canvas,document);orbit.minZoom=.3;orbit.maxZoom=12;orbit.enableDamping=false;orbit.addEventListener('change',scaleView);installProjectionRenderBoundary(renderer);
 if(!startupCurrent())return;
 // Bind the controller's own first actual read to the startup witness too,
 // so cross-document drift between adjacent synchronous reads cannot adopt B.
 ctrl=createController({model,storage:bindStartupStorage(),locks:navigator.locks,probe:graphicsOK,notify:sync});
 if(ctrl.view().session.unknown){sync(ctrl.view());text('source-status','No current verified source or session.');return}
 if(!startupCurrent())return;sourceReady=true;text('source-status','Original metric GLB + separate installed gzip/GLB/texture + fixed coordinate archive verified');
 canvas.addEventListener('webglcontextlost',onGraphicsLost);canvas.addEventListener('webglcontextrestored',onGraphicsRestored);
 installPointerControls();
 new ResizeObserver(scaleView).observe(panel);const obs=new ResizeObserver(()=>{const s=known();if(s&&refreshCharts(s))render()});obs.observe(timelineCanvas);obs.observe(summaryCanvas);document.fonts?.ready.then(()=>{if(currentForDisplay())drawLabels()});snapView('overall');setTheme();sync(ctrl.view());if(departed||preInitStorageFault!==null)return;await ctrl.rendered();if(departed||preInitStorageFault!==null)return;if(!ctrl.view().session.unknown)text('action-status',ctrl.view().writer?'Ready. Fixed original inert coordinate archive.':'Inspection only until exclusive writer available.')
 }catch(e){if(departed||preInitStorageFault!==null)return;sourceReady=false;clearProjection();q('[data-authority]').forEach(b=>b.disabled=true);text('source-status','Source or graphics unavailable: '+e.message);text('model-empty','Source verification or graphics failure; no writer or projected state.');text('action-status','No storage mutation or fallback.');if(ctrl)ctrl.fail(e.message)}
}
Object.defineProperty(globalThis,'__mp2851007Inspection',{value:()=>{if(ctrl?.view().session.rawKnown)ctrl.verifyCurrentForProjection();const s=known();return {ready:sourceReady&&!!ctrl,authority:ctrl?.view()??null,poseVisible:projectionVisible()&&!canvas.hidden,historyMode,projectionEpoch,theme:theme(),lastRay,lastAction,actual:s&&projectionVisible()&&!canvas.hidden?rig.inspect():null,historical:s&&projectionVisible()&&!canvas.hidden&&historicalAlignment?{...historicalAlignment,visible:history.group.visible,uuid:history.group.uuid,sourceNames:history.group.children.map(x=>x.name)}:null,diagnostic:s&&projectionVisible()?model.inspect(s):null,displayProof,targets:projectedAnchors(),labelLayout:labels.hidden?null:labelLayout,camera:camera?{view:viewName,orthographic:camera.isOrthographicCamera,horizontalWidthM:(camera.right-camera.left)/camera.zoom,position:camera.position.toArray(),target:orbit.target.toArray(),zoom:camera.zoom}:null,canvas:{width:canvas.width,height:canvas.height,clientWidth:canvas.clientWidth,clientHeight:canvas.clientHeight,visible:!canvas.hidden},maps:{visible:!timelineCanvas.hidden&&!summaryCanvas.hidden,timeline:[timelineCanvas.width,timelineCanvas.height],summary:[summaryCanvas.width,summaryCanvas.height]}}},writable:false});start();
