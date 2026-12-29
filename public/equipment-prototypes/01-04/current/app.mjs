import * as T from '/vendor/three/three.module.js';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {loadScience,LIMIT,VOLUME,KEY} from './identity.mjs';
import {createModel} from './state.mjs';
import {createController,localStorageEvent,forensicUTF16LE} from './controller.mjs';
import {loadOriginal,createRig} from './rig.mjs';
import {PRIMARY,SIDE,PALETTE,cellAtPixel,drawSlice,drawProvenance} from './display.mjs';
import {layoutLabels,projectFeatureGroup} from './labels.mjs';
const $=id=>document.getElementById(id),q=sel=>[...document.querySelectorAll(sel)],text=(id,s)=>{$(id).textContent=s},theme=()=>document.documentElement.dataset.theme==='dark'?'dark':'light';
const canvas=$('model'),panel=$('model-panel'),labels=$('labels'),slice=$('slice-map'),side=$('provenance-map');
const buttons=q('[data-authority]');buttons.forEach(b=>b.disabled=true);slice.width=PRIMARY.width;slice.height=PRIMARY.height;side.width=SIDE.width;side.height=SIDE.height;
let ctrl,model,rig,renderer,scene,camera,orbit,grid,sourceReady=false,lastRay=null,lastAction=null,viewName='overall',importConsent=null,forensicSaved=null,consentedGeneration=null,capturedStorageArea=null,observedGraphicsLoss=false,press=null,labelLayout=null,displayProof=null;
const viewDefs={
 overall:{p:[2.4,1.8,2.8],t:[0,.69,0],width:2.86,bar:.25,label:'Overall'},
 front:{p:[0,.68,3],t:[0,.68,0],width:2.86,bar:.25,label:'Front'},
 rear:{p:[0,.68,-3],t:[0,.68,0],width:2.86,bar:.25,label:'Rear'},
 left:{p:[-3,.68,0],t:[0,.68,0],width:2.86,bar:.25,label:'Left'},
 right:{p:[3,.68,0],t:[0,.68,0],width:2.86,bar:.25,label:'Right'},
 screens:{p:[.10,1.10,1.8],t:[.10,1.10,-.10],width:1.48,bar:.10,label:'Original display anchors'},
 controls:{p:[.32,1.62,1.32],t:[.20,.825,.18],width:.95,bar:.10,label:'Original operator controls'},
 primary:{p:[-.202,1.104,1.4],t:[-.202,1.104,-.0938],width:.92,bar:.05,label:'Primary slice screen'},
 side:{p:[.438,1.061,1.4],t:[.438,1.061,-.0928],width:.62,bar:.05,label:'Provenance screen'}
};
const anchorNames={primary_live_display:'XY slice',side_live_display:'Provenance',zoom_trackball:'Scale trackball',annotation_key:'Annotate key',keyboard_shell:'Keyboard (static)',compute_tower:'Tower (static)',desk_top:'Original desk'};
const svgNS='http://www.w3.org/2000/svg',leaders=document.createElementNS(svgNS,'svg');leaders.setAttribute('aria-hidden','true');labels.append(leaders);
const labelSpans=[];for(const [k,name] of Object.entries(anchorNames)){const el=document.createElement('span');el.dataset.anchor=k;el.textContent=name;labels.append(el);labelSpans.push(el)}
const dpr=()=>Math.min(devicePixelRatio||1,1.5),known=()=>ctrl?.view().session.snapshot??null;
function graphicsOK(){return !!(sourceReady&&renderer&&rig&&!renderer.getContext().isContextLost())}
function currentForDisplay(){return !!(ctrl&&ctrl.verifyCurrentForProjection()&&known())}
function refreshMonitors(s){
 if(!model||!s||!rig||slice.hidden||side.hidden||!graphicsOK()||!currentForDisplay()||s!==known())return false;
 const style=PALETTE[theme()];displayProof={slice:drawSlice(slice.getContext('2d'),s,model,style),side:drawProvenance(side.getContext('2d'),s,model,style),revision:s.revision};
 if(!currentForDisplay()||s!==known())return false;rig.update();return true
}
function setTheme(){const dark=theme()==='dark';text('theme',dark?'Light':'Dark');if(!scene)return;const color=getComputedStyle(document.documentElement).getPropertyValue('--model').trim();scene.background=new T.Color(color);grid.material.color.set(dark?0x514939:0xb8ad96);const s=known();if(s&&refreshMonitors(s))render()}
$('theme').onclick=e=>{if(!e.isTrusted)return;const next=theme()==='dark'?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem('bts_theme',next)}catch{}setTheme()};
window.addEventListener('bts:themechange',setTheme);window.addEventListener('bts:viewer-theme',setTheme);new MutationObserver(setTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

function scaleView(){if(!renderer||!camera)return;const w=Math.max(1,panel.clientWidth),h=Math.max(1,panel.clientHeight),v=viewDefs[viewName],width=v.width,height=width*h/w;renderer.setPixelRatio(dpr());renderer.setSize(w,h,false);camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;camera.updateProjectionMatrix();$('metric-bar').querySelector('i').style.width=(v.bar/(width/camera.zoom)*w)+'px';text('bar-label',(v.bar*1000).toFixed(0)+' mm');text('view-caption',v.label+' · '+(width/camera.zoom).toFixed(3)+' m width');render()}
function snapView(k){if(!camera||!viewDefs[k])return;viewName=k;const v=viewDefs[k];camera.position.fromArray(v.p);camera.zoom=1;orbit.target.fromArray(v.t);orbit.update();q('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===k));scaleView()}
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
 const focus=viewName==='primary'?'primary_live_display':viewName==='side'?'side_live_display':null;
 labels.hidden=false;const pts=projectedAnchors(focus),rect=canvas.getBoundingClientRect(),width=rect.width,height=rect.height;
 const localRect=e=>{const b=e.getBoundingClientRect();return {left:b.left-rect.left,top:b.top-rect.top,right:b.right-rect.left,bottom:b.bottom-rect.top}};
 const featureBounds=focus?projectFeatureGroup(T,rig.planes[focus],camera,width,height)?.bounds:null,items=[];
 const protectedRects=['primary_live_display','side_live_display','zoom_trackball','annotation_key'].filter(k=>pts[k]).map(k=>projectFeatureGroup(T,rig.planes[k]??rig.nodes[k],camera,width,height)?.bounds).filter(Boolean);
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

function tableRows(id,rows){const target=$(id);target.replaceChildren();for(const row of rows){const tr=document.createElement('tr');for(const v of row){const td=document.createElement('td');td.textContent=v;tr.append(td)}target.append(tr)}}
function clearProjection(){
 press=null;lastRay=null;lastAction=null;displayProof=null;if(rig)rig.root.visible=false;canvas.hidden=true;slice.hidden=true;side.hidden=true;labels.hidden=true;labelLayout=null;$('model-empty').hidden=false;$('slice-empty').hidden=false;
 for(const c of [slice,side])c.getContext('2d').clearRect(0,0,c.width,c.height);
 for(const k of ['world','shown-label','tile','scale','annotation','session-revision','reserve','agreement'])text(k,'—');
 for(const k of ['world-x','world-y','world-z','slice-index'])$(k).value='';for(const k of ['lookups','nodes','edits'])$(k).replaceChildren();text('ray-status','No current verified visible source.');text('selection-note','No current exact synthetic state.')
}
function dispatch(a){if(!ctrl)return;const r=ctrl.dispatch(a);if(known()&&graphicsOK()){lastAction={action:a,accepted:r.ok,error:r.error??null};text('action-status',r.ok?'Recorded '+a.type+' in exact synthetic journal.':r.error)}return r}
function sync(v){
 if(!v)return;
 if(!v.closed&&v.session.snapshot&&v.session.rawKnown&&!ctrl.verifyCurrentForProjection())return;
 if(consentedGeneration!==v.generation){$('replace-confirm').checked=false;importConsent=null;consentedGeneration=null}
 const s=v.session.snapshot,visible=!!s&&!v.session.invalid&&!v.session.unknown&&graphicsOK()&&v.healthy;
 text('authority',v.fault?'Fault · reload required':v.writer?'Exclusive writer · exact session':v.waiting?'Waiting for lease':v.blockedAfterLoss?'Graphics restored · explicit lease required':'Inspection only');
 text('store-status',v.closed?'Session closed. Reload to verify current storage.':v.session.unknown?'Storage unknown; no cached source or export.':v.session.invalid?(v.session.oversize?'Oversize invalid raw · forensic only.':'Invalid known raw · exact forensic export available.'):v.session.raw===null?'Known empty journal; no stored session.':'Exact stored session available.');
 if(!visible){clearProjection();if(v.session.unknown){forensicSaved=null;text('action-status',v.closed?'Session closed. Reload.':'Current storage unknown; no writer or cached projection. Reload required.')}text('model-empty',v.session.unknown?'Current storage unknown. Reload.':v.session.invalid?'Invalid known raw; repair only after exact forensic export.':'Source or graphics unavailable. No cached projection.');text('slice-empty',$('model-empty').textContent)}
 else{
  rig.root.visible=true;canvas.hidden=false;slice.hidden=false;side.hidden=false;$('model-empty').hidden=true;$('slice-empty').hidden=true;
  if(!refreshMonitors(s)||!render())return;
  const d=model.inspect(s),p=d.shown;for(const [i,k] of ['world-x','world-y','world-z'].entries())$(k).value=String(s.cursor[i]);$('slice-index').value=d.native.indexVox[2];text('world',s.cursor.join(', ')+' nm');text('shown-label',String(p.segmentId));text('tile',p.tileId);text('scale',p.voxelSizeNm.join(' × ')+' nm');text('annotation','r'+s.annotationRevision+' · '+s.nodes.length+' nodes');text('session-revision','r'+s.revision);
  text('agreement',d.scaleAgreement?'Native/coarse labels agree':'Native/coarse labels DIFFER');text('selection-note',s.hold?'Graphics hold. Recover before annotation.':d.canAdd?'Non-background point; shown/native IDs agree and trace permits add.':'Cannot add this point: background, scale mismatch, or different trace segment.');
  tableRows('lookups',[d.native,d.coarse].map(x=>[x.level?'2× coarse':'Native',x.indexVox.join(', '),x.tileId,x.tileLocalVox.join(', '),x.segmentId,x.intensity,x.voxelSizeNm.join(' × ')]));
  tableRows('nodes',s.nodes.map(n=>[n.id,n.worldNm.join(', '),n.segmentId,n.prevNodeId??'—']));
  tableRows('edits',s.edits.map(e=>[e.revision,e.type,e.nodeId??'—',e.worldNm?.join(', ')??'—',e.segmentId??'—']));
  text('reserve',(LIMIT.events-s.revision)+' session slots remain; '+(s.hold?'explicit graphics recovery required.':'two slots reserved for graphics hold/recovery.'));
 }
 const active=v.writer&&visible,permit=a=>active&&model.permitted(s,a);
 for(const k of ['zoom','add','clear','demo','undo','recover'])$(k).disabled=!permit({type:k});
 text('zoom',s?.level?'Native resolution':'2× coarse resolution');
 for(const k of ['world-x','world-y','world-z','slice-index','select-world','select-seam','select-mismatch'])$(k).disabled=!active||s?.hold||!permit({type:'select',worldNm:s?.cursor??VOLUME.seamNm});
 $('lease').disabled=!v.healthy||v.writer||v.waiting||!!v.fault;
 $('export-raw').disabled=v.closed||!v.session.rawKnown||v.session.raw===null||v.session.invalid;$('export-forensic').disabled=v.closed||!v.session.rawKnown||!v.session.invalid||v.session.raw===null;$('report-json').disabled=!visible;
 $('replace-confirm').disabled=!v.canReplace||(v.session.invalid&&forensicSaved!==v.session.raw);$('choose-import').disabled=$('replace-confirm').disabled||!$('replace-confirm').checked;$('new-session').disabled=$('choose-import').disabled;
 text('replace-label',v.session.invalid?'I saved the exact invalid raw and authorize repair.':'I authorize replacing the terminal virtual session with an exact validated archive or an empty session.')
}
function trusted(id,fn){$(id).addEventListener('click',e=>{if(!e.isTrusted)return;try{fn()}catch(err){text('action-status',err.message)}})}
for(const k of Object.keys(viewDefs))q('[data-view="'+k+'"]').forEach(b=>b.addEventListener('click',e=>{if(e.isTrusted)snapView(k)}));
$('show-labels').addEventListener('change',e=>{if(e.isTrusted&&currentForDisplay())drawLabels()});
trusted('focus',()=>{const active=document.body.dataset.modelFocus==='true';document.body.dataset.modelFocus=String(!active);text('focus',active?'Enlarge model':'Return to bench');window.scrollTo(0,0);requestAnimationFrame(scaleView)});

for(const k of ['zoom','add','clear','demo','undo','recover'])trusted(k,()=>dispatch({type:k}));
trusted('select-world',()=>dispatch({type:'select',worldNm:['world-x','world-y','world-z'].map(k=>$(k).valueAsNumber)}));
trusted('select-seam',()=>dispatch({type:'select',worldNm:[...VOLUME.seamNm]}));trusted('select-mismatch',()=>dispatch({type:'select',worldNm:[1012,-172,640]}));
$('slice-index').addEventListener('change',e=>{if(e.isTrusted)dispatch({type:'slice',index:e.target.valueAsNumber})});
slice.addEventListener('click',e=>{if(!e.isTrusted||slice.hidden||!graphicsOK()||!currentForDisplay())return;const r=slice.getBoundingClientRect(),p=cellAtPixel(model,known(),(e.clientX-r.left)*slice.width/r.width,(e.clientY-r.top)*slice.height/r.height);if(p)dispatch({type:'select',worldNm:p})});
trusted('lease',()=>ctrl.retry());
function download(data,name,type){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([data],{type}));a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}
function guardedExport(fn){if(!ctrl?.verifyCurrentForExport()){text('action-status','Exact current storage not available; download refused.');return}fn(ctrl.view().session)}
trusted('export-raw',()=>guardedExport(s=>{if(!s.invalid&&s.raw!==null)download(s.raw,'01-04-session.json','application/json')}));
trusted('export-forensic',()=>guardedExport(s=>{if(s.invalid&&s.raw!==null){download(forensicUTF16LE(s.raw),'01-04-invalid-raw-utf16le.bin','application/octet-stream');forensicSaved=s.raw;sync(ctrl.view())}}));

trusted('report-json',()=>guardedExport(s=>{if(s.snapshot&&graphicsOK()&&!slice.hidden)download(JSON.stringify(model.report(s.snapshot),null,2),'01-04-synthetic-annotation-diagnostic.json','application/json')}));
$('replace-confirm').addEventListener('change',e=>{if(!ctrl)return;if(e.isTrusted&&$('replace-confirm').checked&&!$('replace-confirm').disabled)consentedGeneration=ctrl.view().generation;else{$('replace-confirm').checked=false;ctrl.cancelConsent();importConsent=null;consentedGeneration=null}sync(ctrl.view())});
function token(){if(!$('replace-confirm').checked||consentedGeneration!==ctrl.view().generation)throw Error('Explicit current confirmation required.');return ctrl.importToken({repairInvalid:ctrl.view().session.invalid})}
function replace(raw,t){if(!$('replace-confirm').checked||consentedGeneration!==ctrl.view().generation){ctrl.cancelConsent();throw Error('Confirmation withdrawn.')}const r=ctrl.replace(raw,t,true);$('replace-confirm').checked=false;importConsent=null;sync(ctrl.view());text('action-status',r.ok?'Exact validated virtual session restored.':r.error)}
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
window.addEventListener('storage',handleStorage);window.addEventListener('pagehide',()=>{press=null;ctrl?.close()});

const acceptedLossEvents=new WeakSet();
function guardGraphicsEvent(e){
 const gl=renderer?.getContext(),lost=!!gl?.isContextLost(),isLoss=e.type==='webglcontextlost';
 if(!e.isTrusted||!gl||(isLoss?!lost||observedGraphicsLoss:lost||!observedGraphicsLoss)){e.stopImmediatePropagation();return}
 if(isLoss){observedGraphicsLoss=true;e.preventDefault()}acceptedLossEvents.add(e)
}
function onGraphicsLost(e){if(!acceptedLossEvents.has(e)||!observedGraphicsLoss||graphicsOK()||!ctrl)return;press=null;ctrl.loss();if(!ctrl.view().session.unknown)text('action-status','Actual graphics context lost. Writer released; no further ray or control writes.')}
function onGraphicsRestored(e){if(!acceptedLossEvents.has(e)||!observedGraphicsLoss||!graphicsOK()||!ctrl)return;observedGraphicsLoss=false;const pending=ctrl.rendered(),v=ctrl.view();if(v.healthy&&!v.fault&&!v.session.unknown)text('action-status','Graphics restored. Request writer and explicit recovery before further annotation.');return pending}

async function start(){
 try{
  const science=await loadScience(),root=await loadOriginal(T);model=createModel(science.solver,science.volume,science.reference,science.example,science.verification,science.manifest);rig=createRig(T,root,science.manifest,[slice,side]);root.visible=false;canvas.hidden=true;slice.hidden=true;side.hidden=true;labels.hidden=true;
  canvas.addEventListener('webglcontextlost',guardGraphicsEvent,true);canvas.addEventListener('webglcontextrestored',guardGraphicsEvent,true);
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});installProjectionRenderBoundary(renderer);renderer.setPixelRatio(dpr());scene=new T.Scene();scene.add(root,new T.HemisphereLight(0xfff5e3,0x9a9790,2.15));const sun=new T.DirectionalLight(0xfff2de,2.3);sun.position.set(2,3,1.5);scene.add(sun);const fill=new T.DirectionalLight(0xd8e2e4,.75);fill.position.set(-1,1.5,-1);scene.add(fill);
  grid=new T.GridHelper(2.6,26,0x9f9176,0xb8ad96);grid.position.y=-.008;grid.material.transparent=true;grid.material.opacity=.24;scene.add(grid);
  camera=new T.OrthographicCamera(-1,1,1,-1,.001,20);orbit=new OrbitControls(camera,canvas);orbit.minZoom=.3;orbit.maxZoom=12;orbit.enableDamping=false;orbit.addEventListener('change',scaleView);
  sourceReady=true;text('source-status','Original GLB, solver, two tiles, reference, annotation and source anchors verified');
  try{capturedStorageArea=window.localStorage}catch{/* controller reads unknown */}
  ctrl=createController({model,storage:{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)},locks:navigator.locks,probe:graphicsOK,notify:sync});
  canvas.addEventListener('webglcontextlost',onGraphicsLost);canvas.addEventListener('webglcontextrestored',onGraphicsRestored);
  canvas.addEventListener('pointerdown',e=>{if(e.isTrusted&&e.isPrimary&&e.button===0)press={x:e.clientX,y:e.clientY,id:e.pointerId}});canvas.addEventListener('pointercancel',()=>press=null);canvas.addEventListener('pointerup',e=>{
   if(!e.isTrusted||!press||e.pointerId!==press.id||Math.hypot(e.clientX-press.x,e.clientY-press.y)>5||!known()||!graphicsOK()||!currentForDisplay()){press=null;return}
   press=null;const hit=rayAt(e.clientX,e.clientY),a=rig.command(hit,known(),model);
   if(!a){lastRay={hit,accepted:false,action:null};text('ray-status','First surface: '+(hit?.sourceName??'none')+'; no annotation action.');return}
   const r=dispatch(a);if(!known()||!graphicsOK())return;lastRay={hit,action:a,accepted:!!r?.ok};text('ray-status',hit.sourceName+' → '+a.type+' · '+(r?.ok?'recorded':'refused'))
  });
  new ResizeObserver(scaleView).observe(panel);document.fonts?.ready.then(()=>{if(currentForDisplay())drawLabels()});snapView('overall');setTheme();sync(ctrl.view());await ctrl.rendered();
  if(!ctrl.view().session.unknown)text('action-status',ctrl.view().writer?'Ready. Fixed synthetic two-tile console.':'Inspection only until exclusive writer available.')
 }catch(e){sourceReady=false;clearProjection();buttons.forEach(b=>b.disabled=true);text('source-status','Source or graphics unavailable: '+e.message);text('model-empty','Source verification or graphics failure; no writer or projected state.');text('action-status','No storage mutation or fallback.');if(ctrl)ctrl.fail(e.message)}
}
Object.defineProperty(globalThis,'__connectomicsInspection',{value:()=>{if(ctrl?.view().session.rawKnown)ctrl.verifyCurrentForProjection();const s=known();return {ready:sourceReady&&!!ctrl,authority:ctrl?.view()??null,poseVisible:!!rig?.root.visible&&!canvas.hidden,theme:theme(),lastRay,lastAction,actual:s&&rig?.root.visible&&!canvas.hidden?rig.inspect():null,diagnostic:s&&rig?.root.visible?model.inspect(s):null,displayProof,targets:projectedAnchors(),labelLayout:labels.hidden?null:labelLayout,camera:camera?{view:viewName,orthographic:camera.isOrthographicCamera,horizontalWidthM:(camera.right-camera.left)/camera.zoom,position:camera.position.toArray(),target:orbit.target.toArray(),zoom:camera.zoom}:null,canvas:{width:canvas.width,height:canvas.height,clientWidth:canvas.clientWidth,clientHeight:canvas.clientHeight,visible:!canvas.hidden},maps:{visible:!slice.hidden&&!side.hidden,primary:[slice.width,slice.height],side:[side.width,side.height]}}},writable:false});
start();
