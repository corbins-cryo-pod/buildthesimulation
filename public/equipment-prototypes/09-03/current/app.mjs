import * as T from '/vendor/three/three.module.js';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {loadTeaching,LIMIT,KEY,FIXTURES,CURSORS} from './identity.mjs';
import {createModel} from './state.mjs';
import {createController,localStorageEvent,forensicUTF16LE} from './controller.mjs';
import {loadOriginal,createRig,SOURCE_ROOT} from './rig.mjs';
import {PALETTE,prepare,drawTimeline,drawSummary} from './display.mjs';
import {layoutLabels,projectFeatureGroup} from './labels.mjs';
const $=id=>document.getElementById(id),q=sel=>[...document.querySelectorAll(sel)],text=(id,s)=>{$(id).textContent=s},theme=()=>document.documentElement.dataset.theme==='dark'?'dark':'light';
const canvas=$('model'),panel=$('model-panel'),labels=$('labels'),timelineCanvas=$('timeline-map'),summaryCanvas=$('summary-map');
q('[data-authority]').forEach(b=>b.disabled=true);
let ctrl,model,rig,renderer,scene,camera,orbit,grid,sourceReady=false,departed=false,lastRay=null,lastAction=null,viewName='overall',importConsent=null,forensicSaved=null,consentedGeneration=null,capturedStorageArea=null,capturedSessionArea=null,preInitStorageFault=null,startupRawKnown=false,startupRaw=null,observedGraphicsLoss=false,press=null,labelLayout=null,displayProof=null;
const viewDefs={
 overall:{p:[.58,.37,.72],t:[0,.054,0],width:.70,bar:.10,label:'Original documentary exterior'},
 front:{p:[0,.054,.80],t:[0,.054,0],width:.70,bar:.10,label:'Front exterior'},
 rear:{p:[0,.054,-.80],t:[0,.054,0],width:.70,bar:.10,label:'Rear exterior'},
 left:{p:[-.80,.054,0],t:[0,.054,0],width:.70,bar:.10,label:'Left exterior'},
 right:{p:[.80,.054,0],t:[0,.054,0],width:.70,bar:.10,label:'Right exterior'},
 panel:{p:[0,.055,.72],t:[0,.055,.208],width:.32,bar:.05,label:'Original static front panel'},
 controls:{p:[.068,.060,.58],t:[.068,.060,.208],width:.18,bar:.02,label:'Original inert terminal and archive surfaces'}
};
const anchorNames={'chassis':'Original enclosure','front_legend':'Original front legend','lcd':'Static display','lcd_art':'Original display art','rotary_encoder':'Encoder · next archive case','output_key':'Key · next archive point','jack_sense_hi':'Original SENSE HI · inert','jack_force_hi':'Original FORCE HI · inert','jack_sense_lo':'Original SENSE LO · inert','jack_force_lo':'Original FORCE LO · inert','jack_earth':'Original earth terminal · inert','sense_mode':'Original selector · inert','rear_panel':'Original rear panel · inert'};
const svgNS='http://www.w3.org/2000/svg',leaders=document.createElementNS(svgNS,'svg');leaders.setAttribute('aria-hidden','true');labels.append(leaders);const labelSpans=[];for(const [k,name] of Object.entries(anchorNames)){const el=document.createElement('span');el.dataset.anchor=k;el.textContent=name;labels.append(el);labelSpans.push(el)}
const dpr=()=>Math.min(devicePixelRatio||1,1.5),known=()=>ctrl?.view().session.snapshot??null;
function graphicsOK(){return !!(!departed&&sourceReady&&renderer&&rig&&!renderer.getContext().isContextLost())}
function currentForDisplay(){return !!(ctrl&&ctrl.verifyCurrentForProjection()&&known())}
function refreshCharts(s){
 if(!model||!s||!rig||timelineCanvas.hidden||summaryCanvas.hidden||!graphicsOK()||!currentForDisplay()||s!==known())return false;
 const d=model.inspect(s),p=PALETTE[theme()],a=prepare(timelineCanvas,'timeline'),b=prepare(summaryCanvas,'summary');rig.pose(d);displayProof={timeline:drawTimeline(a.ctx,a.width,a.height,d,p),summary:drawSummary(b.ctx,b.width,b.height,d,p),revision:s.revision};return currentForDisplay()&&s===known()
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
function scaleView(){if(!renderer||!camera)return;const w=Math.max(1,panel.clientWidth),h=Math.max(1,panel.clientHeight),v=viewDefs[viewName],width=v.width,height=width*h/w;renderer.setPixelRatio(dpr());renderer.setSize(w,h,false);camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;camera.updateProjectionMatrix();$('metric-bar').querySelector('i').style.width=(v.bar/(width/camera.zoom)*w)+'px';text('bar-label',(v.bar*1000).toFixed(0)+' mm');text('view-caption',v.label+' · '+(width/camera.zoom).toFixed(3)+' m width');render()}

function snapView(k){if(!camera||!viewDefs[k])return;viewName=k;const v=viewDefs[k],s=known();let t=v.t,p=v.p;
 camera.position.fromArray(p);camera.zoom=1;orbit.target.fromArray(t);orbit.update();q('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===k));scaleView()}
function rayAt(x,y){const rect=canvas.getBoundingClientRect(),r=new T.Raycaster();r.setFromCamera(new T.Vector2(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),camera);return rig.hit(r)}
function projectedAnchors(only=null){
 if(!rig||!camera||!known()||!rig.root.visible||!graphicsOK()||canvas.hidden)return {};
 const rect=canvas.getBoundingClientRect(),out={};
 for(const [kind,candidates] of Object.entries(rig.anchorCandidates())){
  if(only&&kind!==only)continue;
  for(const p of candidates){const v=p.clone().project(camera);if(Math.abs(v.x)>1||Math.abs(v.y)>1||v.z< -1||v.z>1)continue;const x=rect.left+(v.x+1)*rect.width/2,y=rect.top+(1-v.y)*rect.height/2,hit=rayAt(x,y);if(hit?.sourceName!==kind)continue;out[kind]={x,y,localX:x-rect.left,localY:y-rect.top,firstHit:hit};break}
 }return out
}



function drawLabels(){
 if(!rig||!$('show-labels').checked||!known()||!graphicsOK()||!rig.root.visible||canvas.hidden){labels.hidden=true;labelLayout=null;return}
 const focus=null;
 labels.hidden=false;const pts=projectedAnchors(focus),rect=canvas.getBoundingClientRect(),width=rect.width,height=rect.height;
 const localRect=e=>{const b=e.getBoundingClientRect();return {left:b.left-rect.left,top:b.top-rect.top,right:b.right-rect.left,bottom:b.bottom-rect.top}};
 const featureBounds=focus?projectFeatureGroup(T,rig.nodes[focus],camera,width,height)?.bounds:null,items=[];
 const protectedRects=['lcd','lcd_art','rotary_encoder','output_key','jack_sense_hi','jack_force_hi','jack_sense_lo','jack_force_lo','jack_earth'].filter(k=>pts[k]).map(k=>projectFeatureGroup(T,rig.nodes[k],camera,width,height)?.bounds).filter(Boolean);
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
  if(drawing||instance!==renderer||s!==scene||c!==camera||!graphicsOK()||!known()||!rig.root.visible||canvas.hidden)return false;
  drawing=true;
  try{
   // Actual exact current storage, including a queued theme callback before
   // a storage event/getter. A mismatch revokes and synchronously clears the
   // source via controller notification; never pass stale geometry to Three.
   if(!currentForDisplay()||!graphicsOK()||!known()||!rig.root.visible||canvas.hidden)return false;
   attachedRender(s,c);return true
  }finally{drawing=false}
 };
}
function render(){if(!renderer||!scene||!camera||renderer.render(scene,camera)!==true)return false;drawLabels();return true}


function clearProjection(){
 cancelThemeTask();press=null;lastRay=null;lastAction=null;displayProof=null;if(rig)rig.root.visible=false;canvas.hidden=true;timelineCanvas.hidden=true;summaryCanvas.hidden=true;labels.hidden=true;labelLayout=null;$('model-empty').hidden=false;$('charts-empty').hidden=false;
 for(const c of [timelineCanvas,summaryCanvas]){const ctx=c.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,c.width,c.height)}
 for(const id of ['case-readout','point-readout','ideal-current','limit-flag','ideal-dut','ideal-terminal','ideal-sensed','apparent-ohm','session-revision','reserve','read-revision'])text(id,'—');
 for(const id of ['cursor','fixture'])$(id).value='';text('ray-status','No current verified visible source.');text('selection-note','No current exact archived replay state.')
}
function dispatch(a){if(!ctrl)return {ok:false,error:'Exact source unavailable.'};const r=ctrl.dispatch(a);if(known()&&graphicsOK()){lastAction={action:a,accepted:r.ok,error:r.error??null};text('action-status',r.ok?'Recorded '+a.type+' in exact archived replay journal.':r.error)}return r}
function sync(v){
 if(!v)return;if(!v.closed&&v.session.snapshot&&v.session.rawKnown&&!ctrl.verifyCurrentForProjection())return;
 if(consentedGeneration!==v.generation){$('replace-confirm').checked=false;importConsent=null;consentedGeneration=null}
 const s=v.session.snapshot,visible=!!s&&!v.session.invalid&&!v.session.unknown&&graphicsOK()&&v.healthy;
 text('authority',v.fault?'Fault · reload required':v.writer?'Exclusive writer · exact session':v.waiting?'Waiting for lease':v.blockedAfterLoss?'Graphics restored · explicit lease required':'Inspection only');
 text('store-status',v.closed?'Session closed. Reload to verify current storage.':v.session.unknown?'Storage unknown; no cached source or export.':v.session.invalid?(v.session.oversize?'Oversize invalid raw · forensic only.':'Invalid known raw · exact forensic export available.'):v.session.raw===null?'Known empty journal; no stored session.':'Exact stored session available.');
 if(!visible){clearProjection();if(v.session.unknown){retireThemeNotifications();forensicSaved=null;text('action-status',v.closed?'Session closed. Reload.':'Current storage unknown; no writer or cached projection. Reload required.')}text('model-empty',v.session.unknown?'Current storage unknown. Reload.':v.session.invalid?'Invalid known raw; repair only after exact forensic export.':'Source or graphics unavailable. No cached projection.')}
 else{applyThemePalette(theme());rig.root.visible=true;canvas.hidden=false;timelineCanvas.hidden=false;summaryCanvas.hidden=false;$('model-empty').hidden=true;$('charts-empty').hidden=true;if(!lastRay)text('ray-status','No source surface selected yet.');
  if(!refreshCharts(s)||!render())return;const d=model.inspect(s),p=d.p,r=d.originalDiagnostic;$('cursor').value=p?String(s.point):'';$('fixture').value=s.fixtureId;
  const fmt=v=>v===null||v===undefined?'—':Number(v.toPrecision(7)).toString();
  text('case-readout',d.caseName);text('point-readout',p?String(s.point+1)+' of 11':'No points');text('ideal-current',p?fmt(p.currentA*1000)+' mA':'—');text('limit-flag',p?(p.compliance?'Ideal limit flag':'No ideal limit flag'):'Fixed refusal');
  text('ideal-dut',p?fmt(p.dutV)+' V':'—');text('ideal-terminal',p?fmt(p.terminalV)+' V':'—');text('ideal-sensed',p?fmt(p.sensedV)+' V':'—');text('apparent-ohm',r?fmt(r.apparentOhm)+' Ω':'—');text('session-revision','r'+s.revision);text('read-revision','r'+s.readRevision);
  text('selection-note',s.hold?'Graphics hold: recover before changing the archived case or point.':d.refused?'Original fixed mathematical example refused; no readings.':'Ideal synthetic mathematical data, not physical measurement or output.');text('reserve',(LIMIT.events-s.revision)+' slots remain; '+(s.hold?'one recovery':'two loss/recovery')+' reserved.')
 }
 const active=v.writer&&visible,permit=a=>active&&model.permitted(s,a);$('next').disabled=!permit({type:'next'});$('previous').disabled=!permit({type:'previous'});$('case-next').disabled=!permit({type:'caseNext'});$('recover').disabled=!permit({type:'recover'});
 $('cursor').disabled=!CURSORS.some(point=>permit({type:'seek',point}));$('fixture').disabled=!FIXTURES.some(id=>permit({type:'fixture',id}));
 $('lease').disabled=!v.healthy||v.writer||v.waiting||!!v.fault;$('export-raw').disabled=v.closed||!v.session.rawKnown||v.session.raw===null||v.session.invalid;$('export-forensic').disabled=v.closed||!v.session.rawKnown||!v.session.invalid||v.session.raw===null;$('report-json').disabled=!visible;
 $('replace-confirm').disabled=!v.canReplace||(v.session.invalid&&forensicSaved!==v.session.raw);$('choose-import').disabled=$('replace-confirm').disabled||!$('replace-confirm').checked;$('new-session').disabled=$('choose-import').disabled;text('replace-label',v.session.invalid?'I saved the exact invalid raw and authorize repair.':'I authorize replacing the exact archived inspection journal with a validated archive or empty replay session.')
}
function trusted(id,fn){$(id).addEventListener('click',e=>{if(!e.isTrusted)return;try{fn()}catch(err){text('action-status',err.message)}})}
for(const k of Object.keys(viewDefs))q('[data-view="'+k+'"]').forEach(b=>b.addEventListener('click',e=>{if(e.isTrusted)snapView(k)}));$('show-labels').addEventListener('change',e=>{if(e.isTrusted&&currentForDisplay())drawLabels()});
trusted('focus',()=>{const active=document.body.dataset.modelFocus==='true';document.body.dataset.modelFocus=String(!active);text('focus',active?'Enlarge model':'Return to bench');window.scrollTo(0,0);requestAnimationFrame(scaleView)});
for(const [id,type] of [['next','next'],['previous','previous'],['case-next','caseNext'],['recover','recover']])trusted(id,()=>dispatch({type}));
for(const [id,type,key,convert] of [['cursor','seek','point',Number],['fixture','fixture','id',String]])$(id).addEventListener('change',e=>{if(e.isTrusted){dispatch({type,[key]:convert(e.target.value)});if(ctrl)sync(ctrl.view())}});
trusted('lease',()=>ctrl.retry());
function download(data,name,type){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([data],{type}));a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}
function guardedExport(fn){if(!ctrl?.verifyCurrentForExport()){text('action-status','Exact current storage not available; download refused.');return}fn(ctrl.view().session)}
trusted('export-raw',()=>guardedExport(s=>{if(!s.invalid&&s.raw!==null)download(s.raw,'09-03-session.json','application/json')}));
trusted('export-forensic',()=>guardedExport(s=>{if(s.invalid&&s.raw!==null){download(forensicUTF16LE(s.raw),'09-03-invalid-raw-utf16le.bin','application/octet-stream');forensicSaved=s.raw;sync(ctrl.view())}}));

trusted('report-json',()=>guardedExport(v=>{if(v.record&&graphicsOK()&&!summaryCanvas.hidden)download(JSON.stringify(model.resultExport(v.record)),'09-03-fixed-passive-report.json','application/json')}));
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
 departed=true;sourceReady=false;press=null;retireThemeNotifications();if(ctrl)ctrl.close();else clearProjection()
}
window.addEventListener('pagehide',handlePageHide);

const acceptedLossEvents=new WeakSet();
function guardGraphicsEvent(e){
 const gl=renderer?.getContext(),lost=!!gl?.isContextLost(),isLoss=e.type==='webglcontextlost';
 if(!e.isTrusted||!gl||(isLoss?!lost||observedGraphicsLoss:lost||!observedGraphicsLoss)){e.stopImmediatePropagation();return}
 if(isLoss){observedGraphicsLoss=true;cancelThemeTask();e.preventDefault()}acceptedLossEvents.add(e)
}
function onGraphicsLost(e){if(!acceptedLossEvents.has(e)||!observedGraphicsLoss||graphicsOK()||!ctrl)return;press=null;ctrl.loss();if(!ctrl.view().session.unknown)text('action-status','Actual graphics context lost. Writer released; no further ray or control writes.')}
function onGraphicsRestored(e){if(!acceptedLossEvents.has(e)||!observedGraphicsLoss||!graphicsOK()||!ctrl)return;observedGraphicsLoss=false;cancelThemeTask();applyThemePalette(theme());const pending=ctrl.rendered(),v=ctrl.view();if(v.healthy&&!v.fault&&!v.session.unknown)text('action-status','Graphics restored. Request writer and explicit recovery before further replay actions.');return pending}


function ownedPrimaryPointer(e,buttons){
 if(!e?.isTrusted||!e.isPrimary||e.button!==0||e.buttons!==buttons||!['mouse','touch','pen'].includes(e.pointerType)||e.target!==canvas||e.currentTarget!==canvas)return false;
 const r=canvas.getBoundingClientRect(),x=e.clientX,y=e.clientY;
 return Number.isFinite(x)&&Number.isFinite(y)&&r.width>0&&r.height>0&&x>=r.left&&x<r.right&&y>=r.top&&y<r.bottom&&document.elementFromPoint(x,y)===canvas
}
function armPointer(e){
 press=null;if(ownedPrimaryPointer(e,1))press={x:e.clientX,y:e.clientY,id:e.pointerId,type:e.pointerType}
}
function movePointer(e){
 if(press&&(!e.isTrusted||!e.isPrimary||e.buttons!==1||e.pointerId!==press.id||e.pointerType!==press.type||Math.hypot(e.clientX-press.x,e.clientY-press.y)>5))press=null
}
function releasePointer(e){
 const prior=press;press=null;
 if(!prior||!ownedPrimaryPointer(e,0)||e.pointerId!==prior.id||e.pointerType!==prior.type||Math.hypot(e.clientX-prior.x,e.clientY-prior.y)>5||!known()||!graphicsOK()||!currentForDisplay())return;
 const hit=rayAt(e.clientX,e.clientY),a=rig.command(hit);if(!a){lastRay={hit,accepted:false,action:null};text('ray-status','First surface: '+(hit?.sourceName??'none')+'; inert documentary surface, no instrument operation.');return}
 const r=dispatch(a);if(!known()||!graphicsOK())return;lastRay={hit,action:a,accepted:!!r?.ok};text('ray-status',hit.sourceName+' → archived '+a.type+' · '+(r?.ok?'recorded':'refused'))
}
function installPointerControls(){
 canvas.addEventListener('pointerdown',armPointer);canvas.addEventListener('pointermove',movePointer);canvas.addEventListener('pointercancel',()=>press=null);canvas.addEventListener('pointerup',releasePointer)
}
async function start(){
 if(!startupCurrent())return;
 try{const teaching=await loadTeaching(undefined,startupCurrent);if(!startupCurrent()||!teaching)return;const root=await loadOriginal(T,undefined,startupCurrent);if(!startupCurrent()||!root)return;model=createModel(teaching);rig=createRig(T,root);root.visible=false;canvas.hidden=true;timelineCanvas.hidden=true;summaryCanvas.hidden=true;labels.hidden=true;if(!startupCurrent())return;
 canvas.addEventListener('webglcontextlost',guardGraphicsEvent,true);canvas.addEventListener('webglcontextrestored',guardGraphicsEvent,true);
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(dpr());scene=new T.Scene();scene.add(root);scene.background=new T.Color(getComputedStyle(document.documentElement).getPropertyValue('--model').trim());scene.add(new T.HemisphereLight(0xffffff,0x888073,2.5));const light=new T.DirectionalLight(0xfff9eb,3);light.position.set(2,3,3);scene.add(light);const fill=new T.DirectionalLight(0xc2d5dc,1.15);fill.position.set(-2,1,-2);scene.add(fill);grid=new T.GridHelper(.8,16,0x9f9176,0xb8ad96);grid.position.y=-.0005;grid.material.transparent=true;grid.material.opacity=.24;scene.add(grid);
 camera=new T.OrthographicCamera(-1,1,1,-1,.001,6);orbit=new OrbitControls(camera,canvas);orbit.minZoom=.3;orbit.maxZoom=12;orbit.enableDamping=false;orbit.addEventListener('change',scaleView);installProjectionRenderBoundary(renderer);
 if(!startupCurrent())return;
 // Bind the controller's own first actual read to the startup witness too,
 // so cross-document drift between adjacent synchronous reads cannot adopt B.
 ctrl=createController({model,storage:bindStartupStorage(),locks:navigator.locks,probe:graphicsOK,notify:sync});
 if(ctrl.view().session.unknown){sync(ctrl.view());text('source-status','No current verified source or session.');return}
 if(!startupCurrent())return;sourceReady=true;text('source-status','Original quantized GLB + binary + fixed passive archives verified');
 canvas.addEventListener('webglcontextlost',onGraphicsLost);canvas.addEventListener('webglcontextrestored',onGraphicsRestored);
 installPointerControls();
 new ResizeObserver(scaleView).observe(panel);const obs=new ResizeObserver(()=>{const s=known();if(s&&refreshCharts(s))render()});obs.observe(timelineCanvas);obs.observe(summaryCanvas);document.fonts?.ready.then(()=>{if(currentForDisplay())drawLabels()});snapView('overall');setTheme();sync(ctrl.view());if(departed||preInitStorageFault!==null)return;await ctrl.rendered();if(departed||preInitStorageFault!==null)return;if(!ctrl.view().session.unknown)text('action-status',ctrl.view().writer?'Ready. Fixed original archived synthetic replay.':'Inspection only until exclusive writer available.')
 }catch(e){if(departed||preInitStorageFault!==null)return;sourceReady=false;clearProjection();q('[data-authority]').forEach(b=>b.disabled=true);text('source-status','Source or graphics unavailable: '+e.message);text('model-empty','Source verification or graphics failure; no writer or projected state.');text('action-status','No storage mutation or fallback.');if(ctrl)ctrl.fail(e.message)}
}
Object.defineProperty(globalThis,'__keithley0903Inspection',{value:()=>{if(ctrl?.view().session.rawKnown)ctrl.verifyCurrentForProjection();const s=known();return {ready:sourceReady&&!!ctrl,authority:ctrl?.view()??null,poseVisible:!!rig?.root.visible&&!canvas.hidden,theme:theme(),lastRay,lastAction,actual:s&&rig?.root.visible&&!canvas.hidden?rig.inspect():null,diagnostic:s&&rig?.root.visible?model.inspect(s):null,displayProof,targets:projectedAnchors(),labelLayout:labels.hidden?null:labelLayout,camera:camera?{view:viewName,orthographic:camera.isOrthographicCamera,horizontalWidthM:(camera.right-camera.left)/camera.zoom,position:camera.position.toArray(),target:orbit.target.toArray(),zoom:camera.zoom}:null,canvas:{width:canvas.width,height:canvas.height,clientWidth:canvas.clientWidth,clientHeight:canvas.clientHeight,visible:!canvas.hidden},maps:{visible:!timelineCanvas.hidden&&!summaryCanvas.hidden,timeline:[timelineCanvas.width,timelineCanvas.height],summary:[summaryCanvas.width,summaryCanvas.height]}}},writable:false});start();
