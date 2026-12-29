/* Actual registered Palace station adapter. The frozen standalone source controllers,
 * rig loaders, reducers, keys and explicitly selected receipt handoff are reused. */
import * as T from 'three';
const IDS=new Set(['11-07','11-05']);
// Absolute same-origin URL prevents Astro/Vite dev from appending ?import to public modules.
const url=name=>new URL('/equipment-prototypes/optical-pair-lab/'+name+'.mjs',location.origin).href;
export const isNativeOptical=id=>IDS.has(id);
const modules=()=>Promise.all(['source-rigs','led-controller','meter-controller','handoff'].map(name=>import(/* @vite-ignore */url(name))));
const v3=()=>new T.Vector3(), bounds=()=>new T.Box3();
const liveMember=(r,scene)=>{for(let n=r;n;n=n.parent){if(!n.visible||!n.isObject3D||!n.matrixAutoUpdate||!n.parent?.children.includes(n)&&n!==scene)return false;if(n===scene)return !n.parent;}return false};
const disposeRoot=root=>{const geometries=new Set(),materials=new Set(),textures=new Set();root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of [].concat(o.material||[])){materials.add(m);if(m.map)textures.add(m.map)}});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());root.removeFromParent()};
function poseOf(frame){if(!frame?.userData.equipmentBasis||!frame.userData.equipmentLocalBounds)return null;frame.updateWorldMatrix(true,false);const pose=new T.Matrix4().fromArray(frame.userData.equipmentBasis).premultiply(frame.matrixWorld);return {pose,box:new T.Box3(v3().fromArray(frame.userData.equipmentLocalBounds),v3().fromArray(frame.userData.equipmentLocalBounds,3))}}
const buttonsLed=[
 ['electrical','M8 head'],['dc','DC power'],['source','Fiber source'],['receiver','Fiber receiver'],
 ['mod','Virtual BNC'],['off','Off'],['zero','Zero / on'],['full','100% knob'],
 ['cw','CW'],['trig','TRIG'],['modmode','MOD'],['limit','Limit +200 mA'],
 ['input','Virtual input 0/5000 mV'],['tau','Transmission +20%'],['measure','Record transfer'],['recover','Recover hold']
];
const buttonsMeter=[
 ['power','Power'],['db9','DB9 sensor'],['fiber','Optical SMA'],['cover','Dark shield'],
 ['lambda','λ'],['delta','Δ'],['backlight','Backlight'],['exit','Exit menu'],
 ['up','↑'],['left','←'],['ok','OK'],['right','→'],['down','↓'],['capture','Record indication'],
 ['select','Select 11-07 receipt'],['confirm','Confirm receipt'],['cancel','Cancel selection']
];
export function createNativeOpticalPair({scene,container,targets,getDetail,announce,blocked,graphicsAvailable,canOperate,visit,patched,prepareLighting,invalidateShadows,observedBy,supportsOutline,signal,storage,locks=globalThis.navigator?.locks}){
 if(!storage){try{storage=globalThis.localStorage}catch{storage={getItem(){throw Error('Storage unavailable')},setItem(){throw Error('Storage unavailable')}}}}
 const evidenceMode=location.hostname==='127.0.0.1'&&new URL(location.href).searchParams.get('optical-evidence')==='1';
 const runs=new Map();let active=null,closed=false,loadingModules,transfer=null,transferStatus='',panel=null,dom=null;
 const controllerAbort=new AbortController();
 const status=(r,text,error)=>{r.status=text;r.error=error;refresh()};
 function samePose(a,b){return !!a&&!!b&&a.elements.every((v,i)=>Math.abs(v-b.elements[i])<1e-6)}
 function alive(r){return !closed&&runs.get(r.id)===r&&r.root?.parent===scene&&liveMember(r.root,scene)&&graphicsAvailable()&&!signal?.aborted&&r.placementValid&&samePose(r.pose,poseOf(targets.portFrame(r.id))?.pose)}
 function syncPose(r){
  const now=poseOf(targets.portFrame(r.id));
  if(!now||!samePose(r.pose,now.pose)){r.placementValid=false;remove(r.id);announce(r.id+' position changed; reopen the instrument at its registered placement.');return false}
  return true;
 }
 function makePanel(){
  if(panel)return;
  const canvas=document.createElement('canvas');canvas.width=1120;canvas.height=960;
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(.69,.59),new T.MeshBasicMaterial({map:tex,toneMapped:false,side:T.DoubleSide}));
  mesh.name='Optical station operator panel';scene.add(mesh);
  panel={canvas,tex,mesh,regions:[]};
  dom=document.createElement('aside');dom.className='palace-optical-panel';dom.setAttribute('aria-label','Optical instrument controls');dom.hidden=true;container.append(dom);
 }
 function panelRows(r){return [...(r.id==='11-07'?buttonsLed:buttonsMeter),['visit',r.id==='11-07'?'Visit 11-05 meter':'Visit 11-07 source'],['close','Close controls']]}
 function lines(r){
  if(!r.controller)return ['Loading exact original metric source geometry…'];
  const c=r.controller,v=c.view();
  if(r.id==='11-07'){const s=v.engine.snapshot;return [v.lease&&v.ready&&!v.failed?'Exclusive source session':'Inspection only · source lease unavailable',`Revision ${s.revision} | ${s.mode} | ${s.knob===null?'OFF':s.knob+'%'} | limit ${s.limit_mA} mA`,`DC ${s.connections.dc?'✓':'○'} · M8 ${s.connections.electrical?'✓':'○'} · Fiber ${s.connections.source?'✓':'○'} / receiver ${s.connections.receiver?'✓':'○'}`,`Transmission ${s.tauPct}% · ideal virtual input ${s.mod_mV} mV`,s.last?`Recorded ${s.last.sampleId} r${s.last.revision}: ${s.last.outputPower_mW.toPrecision(5)} mW`:'No recorded teaching receipt',s.hold?'Persisted hold · switch knob off, recover':'Synthetic spectrum · not measured or calibrated',r.status||'Touch physical controls or use these typed actions.']}
  const s=v.session.state,q=c.reading(),picked=transfer?.view();return [v.writer&&v.healthy&&!v.fault?'Exclusive meter session':'Inspection only · meter lease unavailable',`Power ${s.power?'ON':'OFF'} · DB9 ${s.db9?'✓':'○'} · Optical ${s.fiber?'✓':'○'} · Shield ${s.cover?'ON':'OFF'}`,`Input: ${s.input.sampleId} r${s.input.revision} · ${s.input.outputPower_mW.toPrecision(5)} mW`,q.valid?`Ideal indication: ${q.value.toPrecision(7)} ${q.unit}`:q.status,`Menu: ${c.menu().name} | ${c.menu().options[c.menu().focus]??'—'}`,picked?`Selected ${picked.sampleId} r${picked.revision} · ${picked.outputPower_mW.toPrecision(5)} mW`:'No selected source receipt; default stored input is authored.',picked?`SHA256 ${picked.sha256.slice(0,32)}`:transfer?.pending()?'Checking source fingerprint…':'Reference: BTS-RX-11-07-A post-transmission; synthetic only',...(picked?[`          ${picked.sha256.slice(32)}`,picked.planes.input,picked.planes.output]:[]),transferStatus||r.status||'Visit the source and record; then explicitly select and confirm.'];
 }
 function refresh(){
  if(!panel||!dom)return;
  const r=runs.get(active);panel.mesh.visible=!!r;dom.hidden=!r;
  if(!r)return;
  const c=panel.canvas.getContext('2d'),rows=panelRows(r),messages=lines(r);
  c.fillStyle='#282520';c.fillRect(0,0,1120,960);c.fillStyle='#eee1c6';c.font='48px Futura Book, Georgia';c.fillText(r.id+' · '+(r.id==='11-07'?'LEDD1B / M470F1':'PM100D'),32,57);
  c.font='26px sans-serif';messages.forEach((m,i)=>{c.fillStyle=i===messages.length-1?'#e0bf89':'#eee2ca';c.fillText(String(m),32,101+i*31,1056)});
  panel.regions=[];const top=Math.max(410,108+messages.length*31),h=70,w=258;
  rows.forEach(([id,label],i)=>{const x=32+(i%4)*264,y=top+Math.floor(i/4)*78;
   c.fillStyle='#484138';c.fillRect(x,y,w,h);c.strokeStyle='#aa9070';c.strokeRect(x,y,w,h);c.fillStyle='#f4e6cb';c.textAlign='center';c.font='bold 25px sans-serif';c.fillText(label,x+w/2,y+43,w-16);c.textAlign='left';panel.regions.push({id,x,y,w,h});
  });panel.tex.needsUpdate=true;
  // Keep accessible DOM controls stable between updates (native panel is primary).
  if(dom.dataset.station!==r.id){dom.replaceChildren();dom.dataset.station=r.id;const title=document.createElement('strong');title.textContent=r.id+' · '+(r.id==='11-07'?'LEDD1B / M470F1':'PM100D');dom.append(title);const details=document.createElement('div');details.className='palace-optical-status';dom.append(details);const controls=document.createElement('div');controls.className='palace-optical-actions';for(const [id,label] of rows){const b=document.createElement('button');b.type='button';b.dataset.opticalAction=id;b.textContent=label;b.addEventListener('click',e=>{if(e.isTrusted)act(r,id,r.controller?.guard())});controls.append(b)}dom.append(controls)}
  dom.querySelector('.palace-optical-status').textContent=messages.join(' · ');
  dom.dataset.ready=String(!!r.drawn&&!!r.controller);dom.dataset.writer=String(!!r.controller?.guard());
  dom.dataset.sourceHash=r.hash||'';dom.dataset.rootScale=r.root?.scale.toArray().join(',')||'';dom.dataset.sourceObserved=String(!!runs.get('11-07')?.drawn);dom.dataset.meterObserved=String(!!runs.get('11-05')?.drawn);
  const extent=b=>b?{min:b.min.toArray(),max:b.max.toArray()}:null;
  dom.dataset.donorBounds=JSON.stringify(extent(r.localBounds));dom.dataset.registerBounds=JSON.stringify(extent(r.registerBounds));dom.dataset.worldBounds=JSON.stringify(extent(r.worldBounds));dom.dataset.footprintInside=String(!!r.footprintInside);dom.dataset.plinthSupported=String(!!r.supported);dom.dataset.plinthCorners=JSON.stringify(r.supportCorners||[]);
  dom.dataset.receipt=transfer?.view()?JSON.stringify(transfer.view()):'';
 }
 function seatPanel(r,eye){
  const center=bounds().setFromObject(r.root,true).getCenter(v3()),toward=eye.clone().sub(center);toward.y=0;if(toward.lengthSq()<.00001)toward.set(0,0,1);toward.normalize();const side=v3().crossVectors(new T.Vector3(0,1,0),toward);
  panel.mesh.position.copy(center).addScaledVector(toward,.16).addScaledVector(side,.46);panel.mesh.position.y=Math.max(.97,Math.min(eye.y-.17,center.y+.37));panel.mesh.lookAt(eye);panel.mesh.updateMatrixWorld(true);
 }
 function initTransfer(){if(!transfer&&runs.get('11-07')?.controller&&runs.get('11-05')?.controller){transfer=runs.get('11-07').api[3].createReceiptHandoff({source:runs.get('11-07').controller,meter:runs.get('11-05').controller,onChange:refresh})}}
 async function load(r){
  let rig;
  try{
   const api=await(loadingModules??=modules());if(runs.get(r.id)!==r||closed)return;r.api=api;const isLed=r.id==='11-07';
   rig=await (isLed?api[0].loadLedRig(T):api[0].loadMeterRig(T));if(runs.get(r.id)!==r||closed){disposeRoot(rig.root);return}
   const f=poseOf(targets.portFrame(r.id));if(!f)throw Error('Registered equipment frame unavailable.');
   const dims=v3(),rot=new T.Quaternion(),pos=v3();f.pose.decompose(pos,rot,dims);if(dims.toArray().some(v=>Math.abs(v-1)>1e-5)||f.pose.determinant()<.99999)throw Error('Registered placement is not a rigid metric transform.');
   r.rig=rig;r.hash=isLed?api[0].ledSource:api[0].meterSource;
   const contextAvailable=()=>alive(r);
   const changed=v=>{if(r.closing)return;try{if(isLed)rig.update(v.engine.snapshot);else api[0].meterProjection(rig,v.session.state)}catch(e){r.controller?.fail('Source projection failed: '+e.message)}invalidateShadows?.();refresh()};
   r.controller=isLed?api[1].createLedController({storage,locks,contextAvailable,onChange:changed,onStatus:(m,e)=>status(r,m,e)}):api[2].createMeterController({storage,locks,contextAvailable,onChange:changed,onStatus:(m,ok)=>status(r,m,!ok)});
   changed(r.controller.view());rig.root.updateMatrixWorld(true);
   const local=bounds().setFromObject(rig.root,true),plinth=rig.root.getObjectByName(isLed?'Presentation_plinth':'Teaching_plinth');if(!plinth)throw Error('Missing source plinth.');
   const plinthBox=bounds().setFromObject(plinth,true),own=plinthBox.getCenter(v3()),seat=f.box.getCenter(v3());seat.y=f.box.min.y;own.y=plinthBox.min.y;
   r.localBounds=local.clone();const offset=seat.sub(own);r.pose=f.pose.clone();r.root=rig.root;rig.root.position.copy(pos).add(offset.applyQuaternion(rot));rig.root.quaternion.copy(rot);rig.root.scale.set(1,1,1);
   r.root.name=r.id+' · exact source rig';scene.add(r.root);r.root.updateMatrixWorld(true);
   // Match the actual original plinth, not any cable overhang or fitted bounding box.
   const supportCorners=[[plinthBox.min.x,plinthBox.min.z],[plinthBox.max.x,plinthBox.min.z],[plinthBox.max.x,plinthBox.max.z],[plinthBox.min.x,plinthBox.max.z]].map(([x,z])=>new T.Vector3(x,plinthBox.min.y,z).applyMatrix4(r.root.matrixWorld));
   r.supportCorners=supportCorners.map(p=>p.toArray());r.supported=!!supportsOutline(supportCorners.map(p=>[p.x,p.z]));
   if(!r.supported)throw Error('Source plinth does not fit current registered table outline; original apparatus retained.');
   r.placementValid=true;
   // Source geometry stays unscaled, and original overview/working-detail is masked.
   // Native fixture overhang is reported rather than hidden by fitting the model.
   r.worldBounds=bounds().setFromObject(r.root,true);r.registerBounds=f.box.clone().applyMatrix4(f.pose);r.footprintInside=r.registerBounds.clone().expandByScalar(.01).containsBox(new T.Box3(new T.Vector3(r.worldBounds.min.x,r.registerBounds.min.y,r.worldBounds.min.z),new T.Vector3(r.worldBounds.max.x,r.registerBounds.min.y,r.worldBounds.max.z)));
   r.root.traverse(o=>{if(o.isMesh){const old=o.onAfterRender;o.onAfterRender=function(...a){old?.apply(this,a);if(o.visible&&runs.get(r.id)===r&&active===r.id&&a[1]===scene&&observedBy(a[2])){r.renderPending=true;r.observationCamera=a[2]}}}});
   prepareLighting?.(r.root);getDetail()?.replace(r.id,true);r.replaced=true;invalidateShadows?.();
   r.status='Exact donor loaded; waiting for actual host draw.';initTransfer();refresh();
  }catch(e){if(rig&&r.root!==rig.root)disposeRoot(rig.root);if(runs.get(r.id)===r){remove(r.id);announce(r.id+' native source unavailable: '+e.message)}}
 }
 function open(hit){
  const id=hit.stationId;if(!IDS.has(id)||closed)return false;
  if(patched?.(id)){announce('Disconnect legacy 11-07 MOD IN in Patch mode before opening the native source. Circuit graph was not changed.');return true}
  let r=runs.get(id);if(!r){r={id,drawn:false,placementValid:false,status:'Loading exact source',title:hit.label,closing:false};runs.set(id,r);void load(r)}
  if(active!==id){transfer?.cancel();transferStatus='';active=id;}makePanel();r.recall=true;refresh();return true;
 }
 function remove(id){const r=runs.get(id);if(!r)return;r.closing=true;r.placementValid=false;transfer?.cancel();transfer=null;r.controller?.close();if(r.replaced)getDetail()?.replace(id,false);if(r.root)disposeRoot(r.root);runs.delete(id);if(active===id)active=null;invalidateShadows?.();refresh()}
 function close(){active=null;transfer?.cancel();transferStatus='';refresh()}
 function leave(){close();for(const id of [...runs.keys()])remove(id)}
 function update(eye,show){if(!show){if(runs.size)leave();return}for(const r of [...runs.values()])if(r.root){if(!syncPose(r))continue;if(patched?.(r.id)){remove(r.id);continue}}
  const r=runs.get(active);if(!r?.root)return;if(r.root.position.distanceTo(eye)>5){close();return}if(r.recall){r.recall=false;seatPanel(r,eye);refresh();if(r.drawn)rayEvidence(r)}}
 // Local-only read-only diagnostic: locate screen pixels that actually hit
 // the source's named visible control, without dispatching any command.
 function rayEvidence(r){
  if(!evidenceMode||active!==r.id||!r.observationCamera||!dom)return;
  const camera=r.observationCamera,canvas=container.querySelector('canvas'),rect=canvas?.getBoundingClientRect(),ray=new T.Raycaster(),found={};
  if(!rect?.width||!rect?.height)return;
  function sample(p){
   const q=p.clone().project(camera);if(Math.abs(q.x)>=1||Math.abs(q.y)>=1||Math.abs(q.z)>=1)return;
   const x=rect.left+(q.x+1)*rect.width/2,y=rect.top+(1-q.y)*rect.height/2;
   if(document.elementFromPoint(x,y)!==canvas)return;
   ray.setFromCamera({x:q.x,y:q.y},camera);
   const hit=pick(ray);if(!hit||hit.stationId!==r.id)return;
   let key=null;
   if(hit.object===panel?.mesh)key='panel:'+hit.label.split(' · ').at(-1);
   else if(r.id==='11-07'){const a=r.api[0].ledHit(r.rig,ray,r.controller.view().engine.snapshot);if(a)key=a.action==='connect'?'connect:'+a.value.name:a.action;}
   else {const a=r.api[0].meterHit(r.rig,ray);if(a?.action)key=a.action;}
   if(key&&!found[key])found[key]={x,y,node:hit.object.name,world:hit.point.toArray()};
  }
  r.root.traverse(o=>{if(!o.isMesh||!o.visible)return;
   if(r.id==='11-07'&&!o.userData.control)return;
   if(r.id==='11-05'){let yes=false;for(let n=o;n&&n!==r.root;n=n.parent)if(/Key_|Power_slider|Plug_|Port_|BTS_DarkShield/.test(n.name))yes=true;if(!yes)return}
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const box=o.geometry.boundingBox,c=box.getCenter(v3());sample(c.clone().applyMatrix4(o.matrixWorld));
  });
  if(panel?.mesh.visible)for(const b of panel.regions){const local=new T.Vector3(((b.x+b.w/2)/1120-.5)*.69,(.5-(b.y+b.h/2)/960)*.59,0);sample(local.applyMatrix4(panel.mesh.matrixWorld))}
  dom.dataset.rayTargets=JSON.stringify(found);
 }
 function afterDraw(){for(const r of runs.values())if(r.renderPending){r.renderPending=false;if(!r.drawn&&alive(r)){r.drawn=true;r.status='Source observed in actual Palace scene.';r.controller.start();r.controller.setHealthy();refresh();rayEvidence(r);r.evidenceAt=performance.now()}
   if(r.drawn&&evidenceMode&&active===r.id&&canOperate()&&performance.now()-(r.evidenceAt||0)>1000){
    const c=r.observationCamera,rect=container.querySelector('canvas')?.getBoundingClientRect();
    if(rect&&c){const stamp=[rect.left,rect.top,rect.width,rect.height,c.zoom,...c.matrixWorld.elements].map(v=>Math.round(v*1000)).join(',');
     if(r.evidenceStamp!==stamp){r.evidenceStamp=stamp;r.evidenceAt=performance.now();rayEvidence(r)}}
   }
  }
  // Browser compositor screenshot can stall on software WebGL. This local-
  // only request reads the actual just-rendered canvas before buffer discard.
  if(evidenceMode&&container.dataset.captureOptical==='1'){delete container.dataset.captureOptical;try{container.dataset.capturedOptical=container.querySelector('canvas').toDataURL('image/png')}catch(e){container.dataset.capturedOptical='ERROR:'+e.message}}
 }
 function loss(){transfer?.cancel();for(const r of runs.values())if(r.controller){r.controller.loss();r.drawn=false;r.renderPending=false;}refresh()}
 function storageChanged(e){for(const r of runs.values())r.controller?.onStorage(e)}
 window.addEventListener('storage',storageChanged,{signal:controllerAbort.signal});
 function act(r,id,ticket){
  if(active!==r.id||runs.get(r.id)!==r||!canOperate())return false;
  if(id==='close'){close();return true}if(id==='visit'){transfer?.cancel();visit(r.id==='11-07'?'11-05':'11-07');return true}
  if(!r.drawn||!alive(r)||!ticket||ticket!==r.controller.guard())return false;
  const c=r.controller;
  if(r.id==='11-07'){const s=c.view().engine.snapshot;let a=id,v=null;if(['electrical','dc','source','receiver','mod'].includes(id)){a='connect';v={name:id,seated:!s.connections[id]}}else if(['off','zero','full'].includes(id)){a='knob';v=id==='off'?null:id==='zero'?0:100}else if(['cw','trig','modmode'].includes(id)){a='mode';v=id==='modmode'?'MOD':id.toUpperCase()}else if(id==='limit'){v=s.limit_mA===1000?200:Math.min(1000,s.limit_mA+200)}else if(id==='input'){a='mod';v=s.mod_mV===0?5000:0}else if(id==='tau'){v=s.tauPct===100?0:Math.min(100,s.tauPct+20)}return c.dispatch(a,v,ticket)}
  if(['select','confirm','cancel'].includes(id)){if(!transfer){transferStatus='Visit the actual 11-07 source first and record a receipt.';refresh();return false}if(id==='cancel'){transfer.cancel();transferStatus='Selection cancelled.';refresh();return true}if(id==='select'){transferStatus='Checking exact source receipt…';void transfer.select().then(s=>{transferStatus='Selected '+s.sampleId+' r'+s.revision+' · inspect fingerprint; confirm separately.';refresh()}).catch(e=>{transferStatus=e.message;refresh()});refresh();return true}try{const x=transfer.confirm();transferStatus='Confirmed '+x.sampleId+' r'+x.revision+' · one meter input event; source unchanged.';refresh();return true}catch(e){transferStatus=e.message;refresh();return false}}
  return c.act(id,{},ticket)
 }
 function pick(ray){
  if(!canOperate())return null;
  let best=null;const r=runs.get(active);
  if(r&&panel?.mesh.visible){const h=ray.intersectObject(panel.mesh,false)[0];if(h?.uv){const x=h.uv.x*1120,y=(1-h.uv.y)*960,b=panel.regions.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h);if(b){const ticket=r.controller?.guard();best={...h,stationId:r.id,id:r.id,label:'Optical panel · '+b.id,command:true,physical:true,press:()=>act(r,b.id,ticket)}}}}
  for(const rr of runs.values()){if(!rr.root||!rr.drawn||!alive(rr))continue;const h=ray.intersectObject(rr.root,true).find(h=>{for(let n=h.object;n;n=n.parent)if(!n.visible)return false;return true});if(!h||(best&&best.distance<=h.distance))continue;
   const ticket=rr.controller.guard(),a=rr.id==='11-07'?rr.api[0].ledHit(rr.rig,ray,rr.controller.view().engine.snapshot):rr.api[0].meterHit(rr.rig,ray);
   const action=rr.id==='11-07'?a:a?.action;
   best={...h,stationId:rr.id,id:rr.id,command:true,physical:true,label:rr.title+' · '+(action?h.object.name:'Recall optical controls'),press:()=>{if(!alive(rr)||!rr.drawn)return false;if(active!==rr.id)open({stationId:rr.id,label:rr.title});if(!action){rr.recall=true;return true}if(ticket!==rr.controller.guard())return false;return rr.id==='11-07'?rr.controller.dispatch(a.action,a.value,ticket):rr.controller.act(a.action,{},ticket)}};
  }
  if(best&&blocked(ray.ray.origin,ray.ray.direction,best.distance,best.stationId))return null;return best
 }
 function offer(hit){if(!IDS.has(hit.stationId))return null;return {...hit,command:true,label:hit.label+' · Open optical source controls',press:()=>open(hit)}}
 function cover(id,owned){if(owned&&IDS.has(id))remove(id)}
 function dispose(){if(closed)return;leave();closed=true;controllerAbort.abort();if(panel)disposeRoot(panel.mesh);dom?.remove()}
 signal?.addEventListener('abort',dispose,{once:true});
 return {open,close,leave,update,afterDraw,loss,pick,offer,cover,dispose,readyAt:id=>active===id&&!!runs.get(id)?.drawn,isRunning:id=>!!runs.get(id)?.drawn,get active(){return active}};
}
