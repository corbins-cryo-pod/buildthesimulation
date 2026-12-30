import * as T from '/vendor/three/three.module.js';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {loadTeaching,LIMIT,KEY,FIXTURE_IDS,SEEDS,FRAMES,WIDTHS} from './identity.mjs';
import {createModel} from './state.mjs';
import {createController,localStorageEvent,forensicUTF16LE} from './controller.mjs';
import {loadOriginal,createRig,SOURCE_ROOT} from './rig.mjs';
import {PALETTE,prepare,drawRectangle,drawOrientation} from './display.mjs';
import {layoutLabels,projectFeatureGroup} from './labels.mjs';
const $=id=>document.getElementById(id),q=sel=>[...document.querySelectorAll(sel)],text=(id,s)=>{$(id).textContent=s},theme=()=>document.documentElement.dataset.theme==='dark'?'dark':'light';
const canvas=$('model'),panel=$('model-panel'),labels=$('labels'),rectCanvas=$('rectangle-map'),orientationCanvas=$('orientation-map');
q('[data-authority]').forEach(b=>b.disabled=true);
let ctrl,model,rig,renderer,scene,camera,orbit,grid,sourceReady=false,departed=false,lastRay=null,lastAction=null,viewName='overall',importConsent=null,forensicSaved=null,consentedGeneration=null,capturedStorageArea=null,observedGraphicsLoss=false,press=null,labelLayout=null,displayProof=null;
const viewDefs={
 overall:{p:[2.0,1.35,2.4],t:[.20,.52,0],width:2.10,bar:.25,label:'Overall'},
 front:{p:[.20,.52,3],t:[.20,.52,0],width:2.10,bar:.25,label:'Front'},
 rear:{p:[.20,.52,-3],t:[.20,.52,0],width:2.10,bar:.25,label:'Rear'},
 left:{p:[-3,.52,0],t:[.20,.52,0],width:2.10,bar:.25,label:'Left'},
 right:{p:[3,.52,0],t:[.20,.52,0],width:2.10,bar:.25,label:'Right'},
 panel:{p:[-.12,.46,1.35],t:[-.10,.14,.30],width:.78,bar:.10,label:'Unpowered fascia'},
 board:{p:[.84,1.00,.62],t:[.648,.527,.098],width:.34,bar:.05,label:'Detached board'},
 rectangle:{p:[.648,1.05,.30],t:[.648,.5425,.098],width:.27,bar:.05,label:'Original detached rectangle'},
 orientation:{p:[.648,1.15,.10],t:[.648,.542,.012],width:.10,bar:.01,label:'Authored synthetic orientation tray'}
};
const anchorNames={'NE200_model_name':'NE200','NE200_opaque_front_window':'Opaque sealed glazing','NE200_static_horizontal_handle':'Static handle','NE200_unpowered_screen':'Unpowered OEM screen','NE200_inactive_amber_beacon':'Inactive beacon','NE200_opaque_right_glazing':'Right opaque glazing','NE200_opaque_left_glazing':'Left opaque glazing','NE200_rear_and_sides':'Sealed cabinet','Offline_rectangle_board':'Detached board','Offline_gold_rect':'Original rectangle','Authored orientation tray':'Synthetic orientation tray'};
const svgNS='http://www.w3.org/2000/svg',leaders=document.createElementNS(svgNS,'svg');leaders.setAttribute('aria-hidden','true');labels.append(leaders);const labelSpans=[];for(const [k,name] of Object.entries(anchorNames)){const el=document.createElement('span');el.dataset.anchor=k;el.textContent=name;labels.append(el);labelSpans.push(el)}
const dpr=()=>Math.min(devicePixelRatio||1,1.5),known=()=>ctrl?.view().session.snapshot??null;
function graphicsOK(){return !!(!departed&&sourceReady&&renderer&&rig&&!renderer.getContext().isContextLost())}
function currentForDisplay(){return !!(ctrl&&ctrl.verifyCurrentForProjection()&&known())}
function refreshCharts(s){
 if(!model||!s||!rig||rectCanvas.hidden||orientationCanvas.hidden||!graphicsOK()||!currentForDisplay()||s!==known())return false;
 const d=model.inspect(s),p=PALETTE[theme()],a=prepare(rectCanvas,'rectangle'),b=prepare(orientationCanvas,'orientation');rig.pose(d);displayProof={rectangle:drawRectangle(a.ctx,a.width,a.height,d.rectangle,p),orientation:drawOrientation(b.ctx,b.width,b.height,d.orientation,p),revision:s.revision};return currentForDisplay()&&s===known()
}
function setTheme(){text('theme',theme()==='dark'?'Light':'Dark');if(!scene)return;scene.background=new T.Color(getComputedStyle(document.documentElement).getPropertyValue('--model').trim());grid.material.color.set(theme()==='dark'?0x514939:0xb8ad96);const s=known();if(s&&refreshCharts(s))render()}
$('theme').onclick=e=>{if(!e.isTrusted)return;const next=theme()==='dark'?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem('bts_theme',next)}catch{}setTheme()};
window.addEventListener('bts:themechange',setTheme);window.addEventListener('bts:viewer-theme',setTheme);new MutationObserver(setTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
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
 const focus=viewName==='rectangle'?'Offline_gold_rect':viewName==='orientation'?'Authored orientation tray':null;
 labels.hidden=false;const pts=projectedAnchors(focus),rect=canvas.getBoundingClientRect(),width=rect.width,height=rect.height;
 const localRect=e=>{const b=e.getBoundingClientRect();return {left:b.left-rect.left,top:b.top-rect.top,right:b.right-rect.left,bottom:b.bottom-rect.top}};
 const featureBounds=focus?projectFeatureGroup(T,rig.nodes[focus],camera,width,height)?.bounds:null,items=[];
 const protectedRects=['Offline_gold_rect','Authored orientation tray'].filter(k=>pts[k]).map(k=>projectFeatureGroup(T,rig.nodes[k],camera,width,height)?.bounds).filter(Boolean);
 for(const e of labelSpans){const p=pts[e.dataset.anchor];e.hidden=!p;if(!e.hidden){const b=e.getBoundingClientRect();items.push({kind:e.dataset.anchor,x:p.localX,y:p.localY,width:b.width,height:b.height})}}
 const rail=width<=480&&!focus,layout=layoutLabels({width,height,items,avoid:[localRect($('view-caption')),localRect($('metric-bar')),...protectedRects],featureBounds,rail,micro:!!focus});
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
 press=null;lastRay=null;lastAction=null;displayProof=null;if(rig)rig.root.visible=false;canvas.hidden=true;rectCanvas.hidden=true;orientationCanvas.hidden=true;labels.hidden=true;labelLayout=null;$('model-empty').hidden=false;$('charts-empty').hidden=false;
 for(const c of [rectCanvas,orientationCanvas]){const ctx=c.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,c.width,c.height)}
 for(const id of ['rectangle-readout','area','perimeter','orientation-readout','order','moment','session-revision','reserve','rectangle-revision','orientation-revision'])text(id,'—');
 for(const id of ['rectangle-width','fixture','seed','frame'])$(id).value='';text('ray-status','No current verified visible source.');text('selection-note','No current exact detached teaching state.')
}
function dispatch(a){if(!ctrl)return {ok:false,error:'Exact source unavailable.'};const r=ctrl.dispatch(a);if(known()&&graphicsOK()){lastAction={action:a,accepted:r.ok,error:r.error??null};text('action-status',r.ok?'Recorded '+a.type+' in exact independent teaching journal.':r.error)}return r}
function sync(v){
 if(!v)return;if(!v.closed&&v.session.snapshot&&v.session.rawKnown&&!ctrl.verifyCurrentForProjection())return;
 if(consentedGeneration!==v.generation){$('replace-confirm').checked=false;importConsent=null;consentedGeneration=null}
 const s=v.session.snapshot,visible=!!s&&!v.session.invalid&&!v.session.unknown&&graphicsOK()&&v.healthy;
 text('authority',v.fault?'Fault · reload required':v.writer?'Exclusive writer · exact session':v.waiting?'Waiting for lease':v.blockedAfterLoss?'Graphics restored · explicit lease required':'Inspection only');
 text('store-status',v.closed?'Session closed. Reload to verify current storage.':v.session.unknown?'Storage unknown; no cached source or export.':v.session.invalid?(v.session.oversize?'Oversize invalid raw · forensic only.':'Invalid known raw · exact forensic export available.'):v.session.raw===null?'Known empty journal; no stored session.':'Exact stored session available.');
 if(!visible){clearProjection();if(v.session.unknown){forensicSaved=null;text('action-status',v.closed?'Session closed. Reload.':'Current storage unknown; no writer or cached projection. Reload required.')}text('model-empty',v.session.unknown?'Current storage unknown. Reload.':v.session.invalid?'Invalid known raw; repair only after exact forensic export.':'Source or graphics unavailable. No cached projection.')}
 else{rig.root.visible=true;canvas.hidden=false;rectCanvas.hidden=false;orientationCanvas.hidden=false;$('model-empty').hidden=true;$('charts-empty').hidden=true;if(!lastRay)text('ray-status','No source surface selected yet.');
  if(!refreshCharts(s)||!render())return;const d=model.inspect(s),r=d.rectangle,o=d.orientation;$('rectangle-width').value=String(s.rectWidth);$('fixture').value=s.fixtureId;$('seed').value=String(s.seed);$('frame').value=String(s.frame);
  text('rectangle-readout',r.width+' × '+r.height);text('area',r.area+' units²');text('perimeter',r.perimeter+' units');text('orientation-readout',o.distribution+' · '+o.count+' axes');text('order',o.axialOrder.toFixed(2));text('moment',o.CNumerator+'/'+o.denominator+' · '+o.SNumerator+'/'+o.denominator);text('session-revision','r'+s.revision);text('rectangle-revision','r'+s.rectRevision);text('orientation-revision','r'+s.orientationRevision);
  text('selection-note',s.hold?'Graphics hold: recover before changing either detached fixture.':'Two independent teaching fixtures, no equipment connection or manufacture.');text('reserve',(LIMIT.events-s.revision)+' slots remain; '+(s.hold?'one recovery':'two loss/recovery')+' reserved.')
 }
 const active=v.writer&&visible,permit=a=>active&&model.permitted(s,a);$('rectangle-next').disabled=!permit({type:'rectangleNext'});$('orientation-next').disabled=!permit({type:'orientationNext'});$('recover').disabled=!permit({type:'recover'});
 $('rectangle-width').disabled=!WIDTHS.some(width=>permit({type:'rectangleWidth',width}));$('fixture').disabled=!FIXTURE_IDS.some(id=>permit({type:'fixture',id}));$('seed').disabled=!SEEDS.some(seed=>permit({type:'seed',seed}));$('frame').disabled=!FRAMES.some(degrees=>permit({type:'frame',degrees}));
 $('lease').disabled=!v.healthy||v.writer||v.waiting||!!v.fault;$('export-raw').disabled=v.closed||!v.session.rawKnown||v.session.raw===null||v.session.invalid;$('export-forensic').disabled=v.closed||!v.session.rawKnown||!v.session.invalid||v.session.raw===null;$('report-json').disabled=!visible;$('rectangle-json').disabled=!visible;
 $('replace-confirm').disabled=!v.canReplace||(v.session.invalid&&forensicSaved!==v.session.raw);$('choose-import').disabled=$('replace-confirm').disabled||!$('replace-confirm').checked;$('new-session').disabled=$('choose-import').disabled;text('replace-label',v.session.invalid?'I saved the exact invalid raw and authorize repair.':'I authorize replacing the terminal detached teaching session with an exact validated archive or empty session.')
}
function trusted(id,fn){$(id).addEventListener('click',e=>{if(!e.isTrusted)return;try{fn()}catch(err){text('action-status',err.message)}})}
for(const k of Object.keys(viewDefs))q('[data-view="'+k+'"]').forEach(b=>b.addEventListener('click',e=>{if(e.isTrusted)snapView(k)}));$('show-labels').addEventListener('change',e=>{if(e.isTrusted&&currentForDisplay())drawLabels()});
trusted('focus',()=>{const active=document.body.dataset.modelFocus==='true';document.body.dataset.modelFocus=String(!active);text('focus',active?'Enlarge model':'Return to bench');window.scrollTo(0,0);requestAnimationFrame(scaleView)});
for(const [id,type] of [['rectangle-next','rectangleNext'],['orientation-next','orientationNext'],['recover','recover']])trusted(id,()=>dispatch({type}));
for(const [id,type,key,convert] of [['rectangle-width','rectangleWidth','width',Number],['fixture','fixture','id',String],['seed','seed','seed',Number],['frame','frame','degrees',Number]])$(id).addEventListener('change',e=>{if(e.isTrusted){dispatch({type,[key]:convert(e.target.value)});if(ctrl)sync(ctrl.view())}});
trusted('lease',()=>ctrl.retry());
function download(data,name,type){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([data],{type}));a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}
function guardedExport(fn){if(!ctrl?.verifyCurrentForExport()){text('action-status','Exact current storage not available; download refused.');return}fn(ctrl.view().session)}
trusted('export-raw',()=>guardedExport(s=>{if(!s.invalid&&s.raw!==null)download(s.raw,'06-05-session.json','application/json')}));
trusted('export-forensic',()=>guardedExport(s=>{if(s.invalid&&s.raw!==null){download(forensicUTF16LE(s.raw),'06-05-invalid-raw-utf16le.bin','application/octet-stream');forensicSaved=s.raw;sync(ctrl.view())}}));

trusted('rectangle-json',()=>guardedExport(v=>{if(v.record&&graphicsOK()&&!rectCanvas.hidden)download(JSON.stringify(model.inspect(v.snapshot).rectangle),'06-05-offline-rectangle.json','application/json')}));
trusted('report-json',()=>guardedExport(v=>{if(v.record&&graphicsOK()&&!orientationCanvas.hidden)download(JSON.stringify(model.resultExport(v.record)),'06-05-detached-teaching-report.json','application/json')}));
$('replace-confirm').addEventListener('change',e=>{if(!ctrl)return;if(e.isTrusted&&$('replace-confirm').checked&&!$('replace-confirm').disabled)consentedGeneration=ctrl.view().generation;else{$('replace-confirm').checked=false;ctrl.cancelConsent();importConsent=null;consentedGeneration=null}sync(ctrl.view())});
function token(){if(!$('replace-confirm').checked||consentedGeneration!==ctrl.view().generation)throw Error('Explicit current confirmation required.');return ctrl.importToken({repairInvalid:ctrl.view().session.invalid})}
function replace(raw,t){if(!$('replace-confirm').checked||consentedGeneration!==ctrl.view().generation){ctrl.cancelConsent();throw Error('Confirmation withdrawn.')}const r=ctrl.replace(raw,t,true);$('replace-confirm').checked=false;importConsent=null;sync(ctrl.view());text('action-status',r.ok?'Exact validated virtual session restored.':r.error)}
trusted('choose-import',()=>{importConsent=token();$('import-file').value='';$('import-file').click()});
$('import-file').addEventListener('change',async e=>{const t=importConsent,f=e.target.files?.[0];if(!e.isTrusted||!t||!f){ctrl?.cancelConsent();importConsent=null;return}try{if(f.size>LIMIT.rawChars*4)throw Error('Import too large.');const b=new Uint8Array(await f.arrayBuffer());const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b);if(raw.length>LIMIT.rawChars)throw Error('Import too large.');replace(model.parseArchive(raw),t)}catch(err){ctrl.cancelConsent();importConsent=null;$('replace-confirm').checked=false;sync(ctrl.view());text('action-status',err.message)}});
$('import-file').addEventListener('cancel',()=>{ctrl?.cancelConsent();importConsent=null;$('replace-confirm').checked=false;if(ctrl)sync(ctrl.view())});
trusted('new-session',()=>replace(model.serialize([]),token()));

function handleStorage(e){
 if(departed||!ctrl||!e?.isTrusted||(e.key!==KEY&&e.key!==null))return;
 if(capturedStorageArea&&e.storageArea&&e.storageArea!==capturedStorageArea)return;
 let area;try{area=window.localStorage}catch{ctrl.storageUnavailable('Local storage getter denied during relevant event; current state unknown. Reload.');return}
 if(!area||capturedStorageArea&&area!==capturedStorageArea){ctrl.storageUnavailable('Local storage area changed; current state unknown. Reload.');return}
 capturedStorageArea=area;if(localStorageEvent(e,area))ctrl.observeStorage(e)
}
window.addEventListener('storage',handleStorage);
function handlePageHide(e){
 if(departed||!e?.isTrusted||e.currentTarget!==window||(e.target!==window&&e.target!==document))return;
 // Latch before asynchronous source initialization or a pending lock can
 // publish a session. Never reopen a departed document without a fresh load.
 departed=true;sourceReady=false;press=null;if(ctrl)ctrl.close();else clearProjection()
}
window.addEventListener('pagehide',handlePageHide);

const acceptedLossEvents=new WeakSet();
function guardGraphicsEvent(e){
 const gl=renderer?.getContext(),lost=!!gl?.isContextLost(),isLoss=e.type==='webglcontextlost';
 if(!e.isTrusted||!gl||(isLoss?!lost||observedGraphicsLoss:lost||!observedGraphicsLoss)){e.stopImmediatePropagation();return}
 if(isLoss){observedGraphicsLoss=true;e.preventDefault()}acceptedLossEvents.add(e)
}
function onGraphicsLost(e){if(!acceptedLossEvents.has(e)||!observedGraphicsLoss||graphicsOK()||!ctrl)return;press=null;ctrl.loss();if(!ctrl.view().session.unknown)text('action-status','Actual graphics context lost. Writer released; no further ray or control writes.')}
function onGraphicsRestored(e){if(!acceptedLossEvents.has(e)||!observedGraphicsLoss||!graphicsOK()||!ctrl)return;observedGraphicsLoss=false;const pending=ctrl.rendered(),v=ctrl.view();if(v.healthy&&!v.fault&&!v.session.unknown)text('action-status','Graphics restored. Request writer and explicit recovery before further dry actions.');return pending}


async function start(){
 if(departed)return;
 try{const teaching=await loadTeaching();if(departed)return;const root=await loadOriginal(T);if(departed)return;model=createModel(teaching);rig=createRig(T,root);root.visible=false;canvas.hidden=true;rectCanvas.hidden=true;orientationCanvas.hidden=true;labels.hidden=true;if(departed)return;
 canvas.addEventListener('webglcontextlost',guardGraphicsEvent,true);canvas.addEventListener('webglcontextrestored',guardGraphicsEvent,true);
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(dpr());scene=new T.Scene();scene.add(root);scene.background=new T.Color(getComputedStyle(document.documentElement).getPropertyValue('--model').trim());scene.add(new T.HemisphereLight(0xffffff,0x888073,2.5));const light=new T.DirectionalLight(0xfff9eb,3);light.position.set(2,3,3);scene.add(light);const fill=new T.DirectionalLight(0xc2d5dc,1.15);fill.position.set(-2,1,-2);scene.add(fill);grid=new T.GridHelper(2.5,25,0x9f9176,0xb8ad96);grid.position.y=-.006;grid.material.transparent=true;grid.material.opacity=.24;scene.add(grid);
 camera=new T.OrthographicCamera(-1,1,1,-1,.001,15);orbit=new OrbitControls(camera,canvas);orbit.minZoom=.3;orbit.maxZoom=12;orbit.enableDamping=false;orbit.addEventListener('change',scaleView);installProjectionRenderBoundary(renderer);
 if(departed)return;sourceReady=true;text('source-status','Original GLB + embedded binary + rectangle module + fixtures verified');
 try{capturedStorageArea=window.localStorage}catch{}
 if(departed)return;ctrl=createController({model,storage:{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)},locks:navigator.locks,probe:graphicsOK,notify:sync});
 canvas.addEventListener('webglcontextlost',onGraphicsLost);canvas.addEventListener('webglcontextrestored',onGraphicsRestored);
 canvas.addEventListener('pointerdown',e=>{if(e.isTrusted&&e.isPrimary&&e.button===0)press={x:e.clientX,y:e.clientY,id:e.pointerId}});canvas.addEventListener('pointercancel',()=>press=null);canvas.addEventListener('pointerup',e=>{if(!e.isTrusted||!press||e.pointerId!==press.id||Math.hypot(e.clientX-press.x,e.clientY-press.y)>5||!known()||!graphicsOK()||!currentForDisplay()){press=null;return}press=null;const hit=rayAt(e.clientX,e.clientY),a=rig.command(hit);if(!a){lastRay={hit,accepted:false,action:null};text('ray-status','First surface: '+(hit?.sourceName??'none')+'; no device action.');return}const r=dispatch(a);if(!known()||!graphicsOK())return;lastRay={hit,action:a,accepted:!!r?.ok};text('ray-status',hit.sourceName+' → '+a.type+' · '+(r?.ok?'recorded':'refused'))});
 new ResizeObserver(scaleView).observe(panel);const obs=new ResizeObserver(()=>{const s=known();if(s&&refreshCharts(s))render()});obs.observe(rectCanvas);obs.observe(orientationCanvas);document.fonts?.ready.then(()=>{if(currentForDisplay())drawLabels()});snapView('overall');setTheme();sync(ctrl.view());if(departed)return;await ctrl.rendered();if(departed)return;if(!ctrl.view().session.unknown)text('action-status',ctrl.view().writer?'Ready. Two independent detached teaching fixtures.':'Inspection only until exclusive writer available.')
 }catch(e){if(departed)return;sourceReady=false;clearProjection();q('[data-authority]').forEach(b=>b.disabled=true);text('source-status','Source or graphics unavailable: '+e.message);text('model-empty','Source verification or graphics failure; no writer or projected state.');text('action-status','No storage mutation or fallback.');if(ctrl)ctrl.fail(e.message)}
}
Object.defineProperty(globalThis,'__ne200Inspection',{value:()=>{if(ctrl?.view().session.rawKnown)ctrl.verifyCurrentForProjection();const s=known();return {ready:sourceReady&&!!ctrl,authority:ctrl?.view()??null,poseVisible:!!rig?.root.visible&&!canvas.hidden,theme:theme(),lastRay,lastAction,actual:s&&rig?.root.visible&&!canvas.hidden?rig.inspect():null,diagnostic:s&&rig?.root.visible?model.inspect(s):null,displayProof,targets:projectedAnchors(),labelLayout:labels.hidden?null:labelLayout,camera:camera?{view:viewName,orthographic:camera.isOrthographicCamera,horizontalWidthM:(camera.right-camera.left)/camera.zoom,position:camera.position.toArray(),target:orbit.target.toArray(),zoom:camera.zoom}:null,canvas:{width:canvas.width,height:canvas.height,clientWidth:canvas.clientWidth,clientHeight:canvas.clientHeight,visible:!canvas.hidden},maps:{visible:!rectCanvas.hidden&&!orientationCanvas.hidden,rectangle:[rectCanvas.width,rectCanvas.height],orientation:[orientationCanvas.width,orientationCanvas.height]}}},writable:false});start();
