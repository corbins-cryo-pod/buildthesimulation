import * as T from '/vendor/three/three.module.js';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {loadScience,LIMIT,ORIGINAL,SAMPLE,KEY,PORTS,CHANNELS,STORED} from './identity.mjs';
import {createModel} from './state.mjs';
import {createController,localStorageEvent,forensicUTF16LE} from './controller.mjs';
import {loadOriginal,createRig,command} from './rig.mjs';
import {layoutLabels,projectFeatureGroup} from './labels.mjs';
import {drawChart} from './chart.mjs';
const $=id=>document.getElementById(id),q=sel=>[...document.querySelectorAll(sel)],text=(id,s)=>{$(id).textContent=s},theme=()=>document.documentElement.dataset.theme==='dark'?'dark':'light';
const buttons=q('button').filter(x=>!x.matches('[data-view],#focus,#theme'));buttons.forEach(b=>b.disabled=true);
const canvas=$('model'),panel=$('model-panel'),labels=$('labels'),plot=$('plot'),channel=$('channel');
for(const id of CHANNELS){const o=document.createElement('option');o.value=id;o.textContent=id+(STORED.includes(id)?' · stored':id==='D-01'?' · empty port':' · no stored stream');channel.append(o)}
channel.selectedIndex=-1;
let ctrl,model,science,rig,renderer,scene,camera,orbit,grid,sourceReady=false,lastRay=null,lastAction=null,viewName='overall',importConsent=null,forensicSaved=null,consentedGeneration=null,capturedStorageArea=null,observedGraphicsLoss=false,press=null,playback=null,playRAF=0,labelLayout=null;
const viewDefs={
 overall:{p:[.52,.37,.86],t:[0,.026,.06],width:.72,bar:.05,label:'Overall'},
 front:{p:[0,.026,1.06],t:[0,.026,.06],width:.72,bar:.05,label:'Front'},
 rear:{p:[0,.026,-.94],t:[0,.026,.06],width:.72,bar:.05,label:'Rear'},
 left:{p:[-1,.026,.06],t:[0,.026,.06],width:.72,bar:.05,label:'Left'},
 right:{p:[1,.026,.06],t:[0,.026,.06],width:.72,bar:.05,label:'Right'},
 ports:{p:[-.086,.060,.55],t:[-.086,.028,.102],width:.29,bar:.02,label:'Original RHS port detail'},
 'head-A':{width:.052,bar:.005,label:'Original M4032-A headstage'},
 'head-B':{width:.052,bar:.005,label:'Original M4016-B headstage'},
 'head-C':{width:.052,bar:.005,label:'Original M4032-C headstage'}
};
const anchorNames={port_A:'RHS A',port_B:'RHS B',port_C:'RHS C',port_D:'RHS D · empty',head_A:'M4032-A',head_B:'M4016-B',head_C:'M4032-C',red_lead_A:'A lead*',red_lead_B:'B lead*',red_lead_C:'C lead*'};
const svgNS='http://www.w3.org/2000/svg',leaders=document.createElementNS(svgNS,'svg');leaders.setAttribute('aria-hidden','true');labels.append(leaders);
const labelSpans=[];for(const [k,name] of Object.entries(anchorNames)){const el=document.createElement('span');el.dataset.anchor=k;el.textContent=name;labels.append(el);labelSpans.push(el)}
const dpr=()=>Math.min(devicePixelRatio||1,1.5),known=()=>ctrl?.view().session.snapshot??null;
function graphicsOK(){return !!(sourceReady&&renderer&&rig&&!renderer.getContext().isContextLost())}
function currentForDisplay(){return !!(ctrl&&ctrl.verifyCurrentForProjection()&&known())}
function setTheme(){const dark=theme()==='dark';text('theme',dark?'Light':'Dark');if(!scene)return;const color=getComputedStyle(document.documentElement).getPropertyValue('--model').trim();scene.background=new T.Color(color);grid.material.color.set(dark?0x514939:0xb8ad96);render();if(known()&&!plot.hidden)drawGraph(known(),playback?.shown??121)}
$('theme').onclick=e=>{if(!e.isTrusted)return;const next=theme()==='dark'?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem('bts_theme',next)}catch{}setTheme()};
window.addEventListener('bts:themechange',setTheme);window.addEventListener('bts:viewer-theme',setTheme);new MutationObserver(setTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
function scaleView(){if(!renderer||!camera)return;const w=Math.max(1,panel.clientWidth),h=Math.max(1,panel.clientHeight),v=viewDefs[viewName],width=v.width,height=width*h/w;renderer.setPixelRatio(dpr());renderer.setSize(w,h,false);camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;camera.updateProjectionMatrix();$('metric-bar').querySelector('i').style.width=(v.bar/(width/camera.zoom)*w)+'px';text('bar-label',(v.bar*1000).toFixed(0)+' mm');caption();render()}
function caption(){if(!camera)return;const v=viewDefs[viewName],width=v.width/camera.zoom;text('view-caption',v.label+' · '+(width>=.1?width.toFixed(3)+' m':(width*1000).toFixed(1)+' mm')+' width')}
function snapView(k){if(!camera||!viewDefs[k])return;viewName=k;const v=viewDefs[k];let p=v.p,t=v.t;if(k.startsWith('head-')){const center=rig.nodes['head_'+k.slice(-1)].getWorldPosition(new T.Vector3());t=center.toArray();p=center.clone().add(new T.Vector3(.032,.072,.080)).toArray()}
 camera.position.fromArray(p);camera.zoom=1;orbit.target.fromArray(t);orbit.update();q('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===k));scaleView()
}
function rayAt(x,y){const rect=canvas.getBoundingClientRect(),r=new T.Raycaster();r.setFromCamera(new T.Vector2(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),camera);return rig.hit(r)}
function projectedAnchors(only=null){
 if(!rig||!camera||!known()||!rig.root.visible||!graphicsOK()||canvas.hidden)return {};
 const rect=canvas.getBoundingClientRect(),out={};
 for(const [kind,candidates] of Object.entries(rig.anchorCandidates())){
  if(only&&kind!==only)continue;
  for(const p of candidates){const v=p.clone().project(camera);if(Math.abs(v.x)>1||Math.abs(v.y)>1||v.z< -1||v.z>1)continue;const x=rect.left+(v.x+1)*rect.width/2,y=rect.top+(1-v.y)*rect.height/2,hit=rayAt(x,y);if(hit?.kind!==kind)continue;out[kind]={x,y,localX:x-rect.left,localY:y-rect.top,firstHit:hit};break}
 }return out
}
function drawLabels(){
 if(!rig||!$('show-labels').checked||!known()||!graphicsOK()||!rig.root.visible||canvas.hidden){labels.hidden=true;labelLayout=null;return}
 labels.hidden=false;const micro=viewName.startsWith('head-'),focus=micro?'head_'+viewName.slice(-1):null,pts=projectedAnchors(focus),rect=canvas.getBoundingClientRect(),width=rect.width,height=rect.height;
 const localRect=e=>{const b=e.getBoundingClientRect();return {left:b.left-rect.left,top:b.top-rect.top,right:b.right-rect.left,bottom:b.bottom-rect.top}};
 const featureGroup=micro?projectFeatureGroup(T,rig.nodes[focus],camera,width,height):null,items=[];
 for(const e of labelSpans){const p=pts[e.dataset.anchor];e.hidden=!p;if(!e.hidden){const b=e.getBoundingClientRect();items.push({kind:e.dataset.anchor,x:p.localX,y:p.localY,width:b.width,height:b.height})}}
 const rail=width<=480&&!micro,layout=layoutLabels({width,height,items,avoid:[localRect($('view-caption')),localRect($('metric-bar'))],featureBounds:featureGroup?.bounds??null,rail,micro});
 leaders.replaceChildren();leaders.setAttribute('viewBox','0 0 '+width+' '+height);
 for(const e of labelSpans){const b=layout.placed.find(x=>x.kind===e.dataset.anchor);e.hidden=!b;if(!b)continue;e.style.left=b.left+'px';e.style.top=b.top+'px';if(b.leader){const line=document.createElementNS(svgNS,'line');for(const [key,value]of Object.entries(b.leader))line.setAttribute(key,value);leaders.append(line)}}
 labelLayout={rail,micro,width,height,featureGroup,eligible:items.map(x=>x.kind),omitted:layout.omitted,visible:labelSpans.filter(e=>!e.hidden).map(e=>({kind:e.dataset.anchor,...localRect(e)})),placements:layout.placed}
}
// The published shared theme adapter can redraw its cached scene via the
// renderer's dynamically looked-up method, not through app render(). Guard
// this station's final instance boundary after construction/attachment.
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
function stopPlayback(){const pending=playRAF;playback=null;playRAF=0;if(pending)cancelAnimationFrame(pending)}
function schedulePlayback(s){
 stopPlayback();const token={receipt:s.receipt,relative:s.relative,start:performance.now(),shown:1};playback=token;drawGraph(s,1);
 function traceFrame(now){
  if(playback!==token)return;const current=known();if(!graphicsOK()||plot.hidden||current?.receipt!==token.receipt||current?.relative!==token.relative||!currentForDisplay()){stopPlayback();return}
  const f=Number.isFinite(now)?Math.max(0,Math.min(1,(now-token.start)/1300)):(token.shown-1)/120;
  token.shown=Math.max(token.shown,Math.min(121,Math.floor(f*120)+1));drawGraph(current,token.shown);
  if(playback!==token)return;if(token.shown<121){playRAF=requestAnimationFrame(traceFrame);return}playback=null;playRAF=0
 }
 playRAF=requestAnimationFrame(traceFrame)
}
function drawGraph(s,count=121){
 if(!model||!s?.receipt||plot.hidden||!currentForDisplay())return false;const w=plot.clientWidth,h=plot.clientHeight;if(!(w>0&&h>0))return false;
 const d=Math.max(1,Math.min(2,devicePixelRatio||1)),bw=Math.round(w*d),bh=Math.round(h*d);if(plot.width!==bw)plot.width=bw;if(plot.height!==bh)plot.height=bh;
 const c=getComputedStyle(document.documentElement),get=x=>c.getPropertyValue(x).trim(),style={ink:get('--ink'),bg:get('--model'),grid:get('--grid'),gold:get('--gold'),teal:get('--teal'),muted:get('--muted')};drawChart(plot.getContext('2d'),plot,w,h,style,s.relative,model.diagnostic(s.receipt).waveform,model.baseline(),count);return true
}
function tableRows(id,rows,selected=null){const target=$(id);target.replaceChildren();for(const row of rows){const tr=document.createElement('tr');if(selected&&row[0]===selected)tr.className='selected';for(const v of row){const td=document.createElement('td');td.textContent=v;tr.append(td)}target.append(tr)}}
function clearProjection(){
 stopPlayback();press=null;lastRay=null;lastAction=null;rig.root.visible=false;canvas.hidden=true;plot.hidden=true;labels.hidden=true;labelLayout=null;$('trace-legend').hidden=true;$('trace-empty').hidden=false;$('model-empty').hidden=false;
 channel.selectedIndex=-1;for(const id of ['selected','headstage','sample-count','trace-revision','marker','relative','peak'])text(id,'—');
 for(const id of ['ports','samples'])$(id).replaceChildren();text('selection-note','Current state unavailable.');text('lineage','Current exact state unavailable.');text('ray-status','No current verified visible source selection.');text('trace-note','No current verified waveform.');text('trace-empty','No current verified waveform.');text('reserve','—')
}
function dispatch(a){
 if(!ctrl)return;const r=ctrl.dispatch(a);if(known()&&graphicsOK()){lastAction={action:a,accepted:r.ok,error:r.error??null};text('action-status',r.ok?'Recorded '+a.type+' in exact passive journal.':r.error)}
 return r
}
function sync(v){
 if(!v)return;
 if(!v.closed&&v.session.snapshot&&v.session.rawKnown&&!ctrl.verifyCurrentForProjection())return;
 if(consentedGeneration!==v.generation){$('replace-confirm').checked=false;importConsent=null;consentedGeneration=null}
 const s=v.session.snapshot,visible=!!s&&!v.session.invalid&&!v.session.unknown&&graphicsOK()&&v.healthy;
 text('authority',v.fault?'Fault · reload required':v.writer?'Exclusive writer · exact session':v.waiting?'Waiting for lease':v.blockedAfterLoss?'Graphics restored · explicit lease required':'Inspection only');
 text('store-status',v.closed?'Session closed. Reload to verify current storage.':v.session.unknown?'Storage unknown; no cached source or export.':v.session.invalid?(v.session.oversize?'Oversize invalid raw · forensic only.':'Invalid known raw · exact forensic export available.'):v.session.raw===null?'Known empty journal; no stored session.':'Exact stored session available.');
 if(!visible){clearProjection();if(v.session.unknown){forensicSaved=null;text('action-status',v.closed?'Session closed. Reload.':'Current storage unknown; no writer or cached projection. Reload required.')}text('model-empty',v.session.unknown?'Current storage unknown. Reload.':v.session.invalid?'Invalid known raw. Repair only after exact forensic export.':'Source or graphics unavailable. No visible cached projection.')}
 else{
  rig.root.visible=true;canvas.hidden=false;$('model-empty').hidden=true;rig.project(s);if(!render())return;
  channel.value=s.selected;text('selected',s.selected);text('headstage',PORTS[s.selected[0]]?.headstageId??'Empty D');text('trace-revision',s.receipt?'R'+s.receipt.readRevision:'—');text('sample-count',s.receipt?'121 · fixed':'No trace');
  const outcome=s.outcome==='empty-port'?'Port D is empty. No trace is available.':s.outcome==='no-stored-stream'?'This original family includes '+s.selected+', but no synthetic trace was stored.':s.outcome==='stored'?'Exact fixed source '+s.selected+' · '+PORTS[s.selected[0]].headstageId+'.':'Choose or read an original stored channel.';
  text('selection-note',outcome);
  tableRows('ports',[...'ABCD'].map(k=>['RHS '+k,PORTS[k]?.headstageId??'Empty',PORTS[k]?.capacity??0,STORED.filter(id=>id[0]===k).join(', ')||'None']),'RHS '+s.selected[0]);text('lineage','Same original A/B/C identities and shortened digital lead witnesses; D empty. No physical connection or biological recording.');
  if(s.receipt){const d=model.diagnostic(s.receipt).waveform,p=d.playback;plot.hidden=false;$('trace-empty').hidden=true;$('trace-legend').hidden=false;text('marker',p.markerIndex+' · '+(p.markerTimeS*1000).toFixed(1)+' ms');text('relative',(p.relativeToAms>=0?'+':'')+p.relativeToAms.toFixed(1)+' ms');text('peak',(p.peakAbsV*1000).toFixed(1)+' mV');tableRows('samples',d.channels[0].samples.map((v,i)=>[i,(i*.5).toFixed(1),(i*.5-(s.relative?20:0)).toFixed(1),(v*1000).toFixed(3)]));text('trace-note','Original 121 values at 0.5 ms spacing; first magnitude crossing of 5 mV compared with A-01 index 40. Display alignment changes only time labels. No real acquisition or electrical delivery.');if(playback?.receipt!==s.receipt||playback?.relative!==s.relative)stopPlayback();drawGraph(s,playback?.shown??121)}
  else{stopPlayback();plot.hidden=true;$('trace-empty').hidden=false;$('trace-legend').hidden=true;for(const k of ['marker','relative','peak'])text(k,'—');$('samples').replaceChildren();text('trace-empty',outcome);text('trace-note','No samples are invented for a missing or unselected source.')}
  if(!known()||!rig.root.visible)return;
  text('reserve',(LIMIT.events-s.revision)+' event slots remain; '+(s.hold?'explicit graphics recovery required.':'two slots reserved for graphics hold/recovery.'));
 }
 const active=v.writer&&visible,permit=a=>active&&model.permitted(s,a);
 for(const k of 'ABCD')$('select-'+k).disabled=!permit({type:'select',channelId:k+'-01'});
 channel.disabled=!active||!model.permitted(s,{type:'select',channelId:s?.selected??'A-01'});
 $('read').disabled=!permit({type:'read'});$('align').disabled=!permit({type:'align'});text('align',s?.relative?'Show native clock':'Align labels to A-01');
 $('play').disabled=!visible||!s?.receipt;$('recover').disabled=!permit({type:'recover'});$('lease').disabled=!v.healthy||v.writer||v.waiting||!!v.fault;
 $('export-raw').disabled=v.closed||!v.session.rawKnown||v.session.raw===null||v.session.invalid;$('export-forensic').disabled=v.closed||!v.session.rawKnown||!v.session.invalid||v.session.raw===null;$('report-json').disabled=!visible||!s?.receipt;$('report-csv').disabled=$('report-json').disabled;
 $('replace-confirm').disabled=!v.canReplace||(v.session.invalid&&forensicSaved!==v.session.raw);$('choose-import').disabled=$('replace-confirm').disabled||!$('replace-confirm').checked;$('new-session').disabled=$('choose-import').disabled;
 text('replace-label',v.session.invalid?'I saved the exact invalid raw and authorize repair.':'I authorize replacing the terminal virtual session with an exact validated archive or an empty session.')
}
function trusted(id,fn){$(id).addEventListener('click',e=>{if(!e.isTrusted)return;try{fn()}catch(err){text('action-status',err.message)}})}
for(const k of Object.keys(viewDefs))q('[data-view="'+k+'"]').forEach(b=>b.addEventListener('click',e=>{if(e.isTrusted)snapView(k)}));
$('show-labels').addEventListener('change',e=>{if(e.isTrusted&&currentForDisplay())drawLabels()});
trusted('focus',()=>{const active=document.body.dataset.modelFocus==='true';document.body.dataset.modelFocus=String(!active);text('focus',active?'Enlarge model':'Return to bench');window.scrollTo(0,0);requestAnimationFrame(scaleView)});
for(const k of 'ABCD')trusted('select-'+k,()=>dispatch({type:'select',channelId:k+'-01'}));
channel.addEventListener('change',e=>{if(e.isTrusted)dispatch({type:'select',channelId:channel.value})});
trusted('read',()=>dispatch({type:'read'}));trusted('align',()=>dispatch({type:'align'}));trusted('play',()=>{if(ctrl.verifyCurrentForExport()&&known()?.receipt&&graphicsOK()&&!plot.hidden)schedulePlayback(known())});
trusted('recover',()=>dispatch({type:'recover'}));trusted('lease',()=>ctrl.retry());
function download(data,name,type){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([data],{type}));a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}
function guardedExport(fn){if(!ctrl?.verifyCurrentForExport()){text('action-status','Exact current storage not available; download refused.');return}fn(ctrl.view().session)}
trusted('export-raw',()=>guardedExport(s=>{if(!s.invalid&&s.raw!==null)download(s.raw,'10-09-session.json','application/json')}));
trusted('export-forensic',()=>guardedExport(s=>{if(s.invalid&&s.raw!==null){download(forensicUTF16LE(s.raw),'10-09-invalid-raw-utf16le.bin','application/octet-stream');forensicSaved=s.raw;sync(ctrl.view())}}));
trusted('report-json',()=>guardedExport(s=>{if(s.snapshot?.receipt&&graphicsOK()&&!plot.hidden)download(JSON.stringify(model.diagnostic(s.snapshot.receipt),null,2),'10-09-fixed-waveform-diagnostic.json','application/json')}));
trusted('report-csv',()=>guardedExport(s=>{if(s.snapshot?.receipt&&graphicsOK()&&!plot.hidden)download(model.reportCSV(s.snapshot.receipt),'10-09-original-samples.csv','text/csv')}));
$('replace-confirm').addEventListener('change',e=>{if(!ctrl)return;if(e.isTrusted&&$('replace-confirm').checked&&!$('replace-confirm').disabled)consentedGeneration=ctrl.view().generation;else{$('replace-confirm').checked=false;ctrl.cancelConsent();importConsent=null;consentedGeneration=null}sync(ctrl.view())});
function token(){if(!$('replace-confirm').checked||consentedGeneration!==ctrl.view().generation)throw Error('Explicit current confirmation required.');return ctrl.importToken({repairInvalid:ctrl.view().session.invalid})}
function replace(raw,t){if(!$('replace-confirm').checked||consentedGeneration!==ctrl.view().generation){ctrl.cancelConsent();throw Error('Confirmation withdrawn.')}stopPlayback();const r=ctrl.replace(raw,t,true);$('replace-confirm').checked=false;importConsent=null;sync(ctrl.view());text('action-status',r.ok?'Exact validated virtual session restored.':r.error)}
trusted('choose-import',()=>{importConsent=token();$('import-file').value='';$('import-file').click()});
$('import-file').addEventListener('change',async e=>{const t=importConsent,f=e.target.files?.[0];if(!e.isTrusted||!t||!f){ctrl?.cancelConsent();importConsent=null;return}try{if(f.size>LIMIT.rawChars*4)throw Error('Import too large.');const b=new Uint8Array(await f.arrayBuffer());const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b);if(raw.length>LIMIT.rawChars)throw Error('Import too large.');replace(raw,t)}catch(err){ctrl.cancelConsent();importConsent=null;$('replace-confirm').checked=false;sync(ctrl.view());text('action-status',err.message)}});
$('import-file').addEventListener('cancel',()=>{ctrl?.cancelConsent();importConsent=null;$('replace-confirm').checked=false;if(ctrl)sync(ctrl.view())});
trusted('new-session',()=>replace(model.serialize([]),token()));
function handleStorage(e){
 if(!ctrl||!e?.isTrusted||(e.key!==KEY&&e.key!==null))return;
 if(capturedStorageArea&&e.storageArea&&e.storageArea!==capturedStorageArea)return;
 let area;try{area=window.localStorage}catch{ctrl.storageUnavailable('Local storage getter denied during relevant event; current state unknown. Reload.');return}
 if(!area||capturedStorageArea&&area!==capturedStorageArea){ctrl.storageUnavailable('Local storage area changed; current state unknown. Reload.');return}
 capturedStorageArea=area;if(localStorageEvent(e,area))ctrl.observeStorage(e)
}
window.addEventListener('storage',handleStorage);window.addEventListener('pagehide',()=>{press=null;stopPlayback();ctrl?.close()});
const acceptedLossEvents=new WeakSet();
function guardGraphicsEvent(e){
 const gl=renderer?.getContext(),lost=!!gl?.isContextLost(),isLoss=e.type==='webglcontextlost';
 if(!e.isTrusted||!gl||(isLoss?!lost||observedGraphicsLoss:lost||!observedGraphicsLoss)){e.stopImmediatePropagation();return}
 if(isLoss){observedGraphicsLoss=true;e.preventDefault()}acceptedLossEvents.add(e)
}
function onGraphicsLost(e){if(!acceptedLossEvents.has(e)||!observedGraphicsLoss||graphicsOK()||!ctrl)return;press=null;stopPlayback();ctrl.loss();if(!ctrl.view().session.unknown)text('action-status','Actual graphics context lost. Writer released; no further ray or control writes.')}
function onGraphicsRestored(e){if(!acceptedLossEvents.has(e)||!observedGraphicsLoss||!graphicsOK()||!ctrl)return;observedGraphicsLoss=false;const pending=ctrl.rendered(),v=ctrl.view();if(v.healthy&&!v.fault&&!v.session.unknown)text('action-status','Graphics restored. Request writer and explicit recovery before further replay.');return pending}
async function start(){
 try{
  science=await loadScience();const root=await loadOriginal(T);model=createModel(science.solver,science.reference,science.example,science.verification);rig=createRig(T,root,science.manifest);rig.root.visible=false;canvas.hidden=true;plot.hidden=true;labels.hidden=true;
  canvas.addEventListener('webglcontextlost',guardGraphicsEvent,true);canvas.addEventListener('webglcontextrestored',guardGraphicsEvent,true);
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});installProjectionRenderBoundary(renderer);renderer.setPixelRatio(dpr());scene=new T.Scene();scene.add(root,new T.HemisphereLight(0xfff5e3,0x9a9790,2.15));const sun=new T.DirectionalLight(0xfff2de,2.3);sun.position.set(.7,1.4,1.0);scene.add(sun);const fill=new T.DirectionalLight(0xd8e2e4,.75);fill.position.set(-.5,.75,-.7);scene.add(fill);
  grid=new T.GridHelper(.85,17,0x9f9176,0xb8ad96);grid.position.y=-.001;grid.material.transparent=true;grid.material.opacity=.24;scene.add(grid);
  camera=new T.OrthographicCamera(-1,1,1,-1,.00015,20);orbit=new OrbitControls(camera,canvas);orbit.minZoom=.3;orbit.maxZoom=25;orbit.enableDamping=false;orbit.addEventListener('change',scaleView);
  sourceReady=true;text('source-status','Original GLB, fixed solver, example, verification and source anchors verified');
  try{capturedStorageArea=window.localStorage}catch{/* controller reads unknown */}
  ctrl=createController({model,storage:{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)},locks:navigator.locks,probe:graphicsOK,notify:sync});
  canvas.addEventListener('webglcontextlost',onGraphicsLost);canvas.addEventListener('webglcontextrestored',onGraphicsRestored);
  canvas.addEventListener('pointerdown',e=>{if(e.isTrusted)press=[e.clientX,e.clientY]});canvas.addEventListener('pointercancel',()=>press=null);canvas.addEventListener('pointerup',e=>{
   if(!e.isTrusted||!press||Math.hypot(e.clientX-press[0],e.clientY-press[1])>5||!known()||!graphicsOK()||!currentForDisplay()){press=null;return}press=null;const hit=rayAt(e.clientX,e.clientY),a=command(hit?.kind);
   if(!a){lastRay={hit,accepted:false,action:null};text('ray-status','First surface: '+(hit?.name??'none')+'; no passive replay action.');return}
   const r=dispatch(a);if(!known()||!graphicsOK())return;lastRay={hit,action:a,accepted:!!r?.ok};text('ray-status',hit.name+' → '+a.channelId+' · '+(r?.ok?'recorded':'refused'))
  });
  new ResizeObserver(scaleView).observe(panel);let lastPlotWidth=null;new ResizeObserver(()=>{const w=plot.clientWidth;if(w===lastPlotWidth)return;lastPlotWidth=w;const s=known();if(w>0&&s?.receipt&&!plot.hidden)drawGraph(s,playback?.shown??121)}).observe(plot);
  document.fonts?.ready.then(()=>{if(currentForDisplay())drawLabels()});snapView('overall');setTheme();sync(ctrl.view());await ctrl.rendered();
  if(!ctrl.view().session.unknown)text('action-status',ctrl.view().writer?'Ready. Original fixed A/B/C headstages and D empty.':'Inspection only until exclusive writer available.')
 }catch(e){sourceReady=false;canvas.hidden=true;plot.hidden=true;labels.hidden=true;buttons.forEach(b=>b.disabled=true);channel.disabled=true;text('source-status','Source or graphics unavailable: '+e.message);text('model-empty','Source verification or graphics failure; no writer or projected state.');text('action-status','No storage mutation or fallback.');if(ctrl)ctrl.fail(e.message)}
}
Object.defineProperty(globalThis,'__intanInspection',{value:()=>{if(ctrl?.view().session.rawKnown)ctrl.verifyCurrentForProjection();return {ready:sourceReady&&!!ctrl,authority:ctrl?.view()??null,playback:playback?{shown:playback.shown}:null,poseVisible:!!rig?.root.visible&&!canvas.hidden,theme:theme(),lastRay,lastAction,actual:known()&&rig?.root.visible&&!canvas.hidden?rig.inspect(known()):null,targets:projectedAnchors(),labelLayout:labels.hidden?null:labelLayout,camera:camera?{view:viewName,orthographic:camera.isOrthographicCamera,horizontalWidthM:(camera.right-camera.left)/camera.zoom,position:camera.position.toArray(),target:orbit.target.toArray(),zoom:camera.zoom}:null,canvas:{width:canvas.width,height:canvas.height,clientWidth:canvas.clientWidth,clientHeight:canvas.clientHeight,visible:!canvas.hidden},plot:{visible:!plot.hidden,width:plot.width,height:plot.height}}},writable:false});
start();
