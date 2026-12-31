import * as T from '../../../vendor/three/three.module.js';
import {OrbitControls} from '../../../vendor/three/OrbitControls.js';
import {KEY,LIMIT,FIXTURE,IDS,SLOTS,VIALS,TRAYS,createCodec,createCustody,canonicalUTF8,encodeUnits} from './session.mjs';
import {ASSETS,SOLVER,decodeAsset} from './original-model.mjs';
import {VIEWS,buildRig,fitCamera} from './rig.mjs';
import {trustedAt,guardCanvasPointers,bindNativeOrbitPointers,pointerCanvasPoint,sourceStorageEvent,nativeLoss,installOuterRender,deferredTheme,verifiedBytes,bindGestureDeparture,metricViewport,sourceMoveRetires,sourceReleaseMatches} from './pointer.mjs';
export async function startWorthington(){
 const root=document.getElementById('ls0713');if(!root)return;
 const $=k=>root.querySelector('#ls0713-'+k),canvas=$('model'),host=$('host'),dialog=$('consent'),file=$('file'),plot=$('poster-plot');
 let storage,session;try{storage=window.localStorage}catch{}try{session=window.sessionStorage}catch{}
 let terminal=false,sourceOK=false,held=false,release=null,acquiring=false,context=null,renderer=null,camera=null,scene=null,orbit=null,rig=null,solver=null,poster=null,texture=null,view='whole',configured=null,preparing=false,graphicsHeld=false,lostObserved=false,graphicsEpoch=0,viewEpoch=0,down=null,pending=null,fileEpoch=0,forensic=null,replayIndex=null,observer=null,paletteObserver=null,queue=null;
 let cleanupOrbit=()=>{},cleanupDeparture=()=>{},cleanupDoc=()=>{};
 const codec=createCodec();
 const trusted=(e,t)=>trustedAt(e,t)&&e.target===t;
 const say=m=>{if(!terminal)$('status').textContent=m};
 const retireGesture=()=>{down=null;viewEpoch++};
 function clearModal(){fileEpoch++;pending=null;file.value='';if(dialog.open)dialog.close()}
 function releaseWriter(){held=false;const r=release;release=null;r?.()}
 function conceal(){canvas.style.visibility='hidden';canvas.setAttribute('aria-hidden','true');delete canvas.dataset.ready}
 function retire(message){
  if(terminal)return;terminal=true;conceal();$('inventory').hidden=true;$('feature').textContent='—';$('authority').textContent='Retired · no current writer';$('revision').textContent='—';$('status').textContent=message;root.dataset.phase='retired';root.dataset.authority='false';for(const e of root.querySelectorAll('button,input,select'))e.disabled=true;
  retireGesture();try{clearModal()}catch{}releaseWriter();observer?.disconnect();paletteObserver?.disconnect();queue?.retire();try{cleanupDeparture();cleanupDoc();cleanupOrbit()}catch{}
  try{renderer?.dispose();texture?.dispose()}catch{}
 }
 const nativeHealthy=()=>{try{return !terminal&&sourceOK&&!!context&&!!renderer&&!graphicsHeld&&canvas.isConnected&&canvas.ownerDocument===document&&context.canvas===canvas&&renderer.domElement===canvas&&renderer.getContext()===context&&context.isContextLost()===false}catch{return false}};
 const actualViewport=()=>{const b=metricViewport(host,canvas),ratio=renderer?.getPixelRatio();return b&&Number.isFinite(ratio)&&ratio>0&&Math.floor(b.width*ratio)>0&&Math.floor(b.height*ratio)>0?b:null};
 const sameViewport=b=>!!configured&&b&&['width','height','clientWidth','clientHeight'].every(k=>configured[k]===b[k]);
 const backing=b=>!!b&&canvas.width===Math.floor(b.width*renderer.getPixelRatio())&&canvas.height===Math.floor(b.height*renderer.getPixelRatio());
 const writableGraphics=()=>{try{const b=actualViewport();return nativeHealthy()&&sameViewport(b)&&backing(b)}catch{return false}};
 const auth=createCustody({storage,holds:()=>held&&!terminal,writeGate:writableGraphics,onWithdraw:retire});
 const fail=m=>{auth.withdraw(m);retire(m)};
 cleanupDeparture=bindGestureDeparture(window,document,retireGesture);
 function docGuard(e){if(!down||!e.isTrusted)return;if(e.type==='pointerdown'&&e.pointerId!==down.id||e.pointerId===down.id&&e.target!==canvas&&(e.type==='pointerup'||e.type==='pointermove'||e.type==='pointercancel'))retireGesture()}
 for(const t of ['pointerdown','pointerup','pointermove','pointercancel'])document.addEventListener(t,docGuard,true);
 cleanupDoc=()=>{for(const t of ['pointerdown','pointerup','pointermove','pointercancel'])document.removeEventListener(t,docGuard,true)};
 window.addEventListener('storage',e=>{if(trustedAt(e,window))auth.relevant(sourceStorageEvent(e,storage,session))},true);
 window.addEventListener('pagehide',e=>{if(trustedAt(e,window)&&(e.target===window||e.target===document))fail('Page closed; reopen exact saved fictional inventory.')},true);
 window.addEventListener('pageshow',e=>{if(trustedAt(e,window)&&(e.target===window||e.target===document)&&e.persisted===true)fail('History restored; reopen exact saved fictional inventory.')},true);
 function parkViewport(){if(configured||down)retireGesture();configured=null;conceal();root.dataset.viewport='parked'}
 function parkGraphics(){if(graphicsHeld)return;graphicsHeld=true;parkViewport();try{clearModal()}catch{}if(orbit)orbit.enabled=false;root.dataset.phase='graphics-held';root.dataset.authority='false';$('authority').textContent='Graphics held · no current writes';$('revision').textContent='—';$('inventory').hidden=true;for(const b of root.querySelectorAll('button,input,select'))b.disabled=true;say('Native graphics held; no inventory writes or stale display.')}
 canvas.addEventListener('webglcontextlost',e=>{if(!nativeLoss(canvas,context,e)){e.stopImmediatePropagation();return}e.preventDefault();lostObserved=true;graphicsEpoch++;parkGraphics()},true);
 canvas.addEventListener('webglcontextrestored',e=>{if(!trusted(e,canvas)||!lostObserved||context?.canvas!==canvas||context?.isContextLost()!==false){e.stopImmediatePropagation();return}
  lostObserved=false;const ctx=context,epoch=graphicsEpoch;setTimeout(()=>{if(terminal||!graphicsHeld||lostObserved||epoch!==graphicsEpoch||context!==ctx||ctx.isContextLost())return;graphicsHeld=false;configured=null;refresh()},0)},true);
 function health(){if(terminal||!sourceOK||!context||!renderer||graphicsHeld)return false;try{if(context.canvas!==canvas||renderer.domElement!==canvas||renderer.getContext()!==context||!canvas.isConnected||canvas.ownerDocument!==document){fail('Current renderer identity unavailable. Reopen.');return false}if(context.isContextLost()){parkGraphics();return false}}catch{fail('Graphics unavailable. Reopen.');return false}return true}
 function gate(token=null,write=false,valid=true){if(!health())return null;const a=auth.current();if(!health()||!a.known||valid&&!a.valid||write&&!a.authority||token&&!auth.same(token,write)||write&&!writableGraphics())return null;return a}
 function syncViewport(force=false){
  if(preparing||!health())return null;const b=actualViewport();if(!b){parkViewport();return null}
  if(!force&&sameViewport(b)&&backing(b))return b;
  preparing=true;try{
   retireGesture();renderer.setSize(b.width,b.height,false);
   if(!backing(b)||!fitCamera(T,camera,orbit,rig.bounds(view),view,b.aspect)){parkViewport();return null}
   configured=b;return b;
  }catch{parkViewport();fail('Current metric viewport unavailable. Reopen.');return null}finally{preparing=false}
 }
 function matte(){return document.documentElement.dataset.theme==='dark'?'#302f2d':'#e8dfce'}
 function admitRender(s,c){if(preparing||s!==scene||c!==camera||!gate()||!syncViewport()||!gate())return false;scene.background.set(matte());renderer.setClearColor(matte(),1);return true}
 function draw(){if(preparing||!gate())return;const b=syncViewport();if(!b)return;renderer.render(scene,camera);if(!health()||!sameViewport(actualViewport())||!backing(b)){parkViewport();return}canvas.style.visibility='visible';canvas.removeAttribute('aria-hidden');canvas.dataset.ready='true';root.dataset.viewport='ready'}
 function labelCanvas(text){const c=document.createElement('canvas');c.width=256;c.height=96;const g=c.getContext('2d');g.fillStyle='#e8dfce';g.fillRect(0,0,256,96);g.fillStyle='#282621';g.font='bold 34px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,128,48,244);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
 function drawPoster(){
  const g=plot.getContext('2d'),dark=document.documentElement.dataset.theme==='dark',paper=dark?'#302f2d':'#e8dfce',ink=dark?'#f0e7d5':'#302d28',colors=['#b39365','#8b9991','#9c7a61'],sc=4,x=119,y=376,r=solver.evaluate(poster.mode);
  g.fillStyle=paper;g.fillRect(0,0,plot.width,plot.height);g.fillStyle=ink;g.font='bold 24px sans-serif';g.fillText(solver.labels[poster.mode],16,28);g.strokeStyle=ink;g.lineWidth=2;g.strokeRect(x,y-75*sc,100*sc,75*sc);
  for(const [i,t]of r.tiles.entries()){const [a,b]=t.min,[c,d]=t.max;g.fillStyle=colors[i];g.fillRect(x+a*sc,y-d*sc,(c-a)*sc,(d-b)*sc);g.strokeStyle=ink;g.strokeRect(x+a*sc,y-d*sc,(c-a)*sc,(d-b)*sc);g.fillStyle=ink;g.font='bold 19px sans-serif';g.fillText(t.id,x+a*sc+7,y-d*sc+24)}
  g.fillStyle=ink;g.font='19px sans-serif';g.fillText('Independent original artwork · millimeters only',16,plot.height-14);
  $('poster-mode').value=poster.mode;$('poster-result').textContent=poster.report?'Union '+poster.report.occupiedMm2+' mm² · A/B overlap '+poster.report.pairs[0].overlapAreaMm2+' mm² · B signed gap '+poster.report.clearances[1].signedMinMm+' mm':'Inspect the unrelated artwork.';
  $('poster-save').disabled=!poster.report||!!pending;texture.needsUpdate=true;
 }
 function fillSelect(el,values){el.replaceChildren(...values.map(v=>{const o=document.createElement('option');o.value=v;o.textContent=v;return o}))}
 function rowsFor(report){const cells=values=>{const tr=document.createElement('tr');for(const v of values){const td=document.createElement('td');td.textContent=String(v);tr.append(td)}return tr};
  $('records').replaceChildren(...report.records.map(r=>cells([r.id,r.batch,r.initial,r.location??'Checked out',r.status])));
  $('trays').replaceChildren(...report.trays.map(r=>cells([r.tray,r.occupied,r.capacity-r.occupied,r.capacity])));
  $('batches').replaceChildren(...report.batches.map(r=>cells([r.batch,r.total,r.indexed,r.checkedOut])));
 }
 function drawReplay(a){const k=replayIndex===null?a.state.sequence:Math.min(replayIndex,a.state.sequence),r=codec.replayAt(a.raw,k),v=codec.report(r.state);$('replay').max=String(r.total);$('replay').value=String(k);$('replay').disabled=!!pending;$('replay-summary').textContent='Read-only prefix '+k+' / '+r.total+' · '+v.stored+' indexed · '+v.checkedOut+' checked out · '+(r.state.pending?r.state.pending.id+' from '+r.state.pending.origin:'none checked out');const row=values=>{const tr=document.createElement('tr');for(const value of values){const td=document.createElement('td');td.textContent=String(value);tr.append(td)}return tr};$('replay-records').replaceChildren(...v.records.map(x=>row([x.id,x.batch,x.location??'Checked out'])));$('journal').replaceChildren(...r.events.map((e,i)=>row([i+1,e.action,e.value??'—'])))}
 function refresh(){
  if(terminal||!health())return;const a=gate(null,false,false);if(!a)return;
  syncViewport();if(!health())return;const now=gate(null,false,false);if(!now)return;
  root.dataset.authority=String(now.authority);$('accept').disabled=false;$('cancel').disabled=false;$('authority').textContent=now.authority?'Exclusive fictional inventory writer':'Read-only fictional inspection';$('claim').disabled=held||acquiring||!navigator.locks||!health();
  const actions=['select','slot','retrieve','place','return','seal'];for(const b of root.querySelectorAll('[data-view],[data-poster]'))b.disabled=!!pending||!now.valid;
  $('file').disabled=!now.authority||!!pending||!now.valid&&forensic!==now.raw;
  $('save').disabled=!now.authority||!!pending||!now.valid&&typeof now.raw!=='string';$('report').disabled=!now.authority||!!pending||!now.valid;
  if(!now.valid){root.dataset.phase='corrupt';$('inventory').hidden=true;conceal();rig.root.visible=false;orbit.enabled=false;$('save').disabled=!now.authority||typeof now.raw!=='string';for(const k of actions)$(k).disabled=true;say('Readable noncanonical inventory; save exact UTF-16 code units before authorized repair.');return}
  if(!gate(now))return;rig.root.visible=true;orbit.enabled=true;const s=now.state,r=codec.report(s);rig.update(s);root.dataset.phase=s.sealed?'sealed':'ready';root.dataset.view=view;
  $('inventory').hidden=false;drawReplay(now);$('identity').textContent=s.selected+' · '+VIALS.find(v=>v.id===s.selected).batch+' · '+(s.positions[s.selected]??'checked out');$('selected-slot').textContent=s.slot;$('checked-out').textContent=s.pending?s.pending.id+' from '+s.pending.origin:'None';$('counts').textContent=r.stored+' indexed · '+r.checkedOut+' checked out · '+r.vacant+' vacant / '+r.capacity+' fictional coordinates';$('revision').textContent=s.sequence+' / '+LIMIT+(s.sealed?' · sealed':'');
  $('select').value=s.selected;$('slot').value=s.slot;rowsFor(r);
  const can=now.authority&&!s.sealed&&!pending&&s.sequence<LIMIT-1;
  $('select').disabled=!can||!!s.pending;$('slot').disabled=!can;$('retrieve').disabled=!can||!!s.pending;
  $('place').disabled=!can||!s.pending||Object.values(s.positions).includes(s.slot);
  $('return').disabled=!can||!s.pending||Object.values(s.positions).includes(s.pending.origin);
  $('seal').disabled=!now.authority||s.sealed||!!s.pending||!!pending;
  $('poster-mode').disabled=!!pending;$('poster-inspect').disabled=!!pending;$('poster-next').disabled=!!pending;
  for(const b of root.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===view));
  drawPoster();draw();
 }
 function setView(next){if(!VIEWS.includes(next)||!gate()||pending)return;retireGesture();view=next;rig.active(next);configured=null;syncViewport(true);$('feature').textContent=next.startsWith('desk')?'Separate fictional dry index, not an internal tray.':'Sealed documentary exterior or independent original artwork.';refresh()}
 function action(a,value){const t=gate(null,true);if(!t||pending)return;const result=auth.apply({action:a,value},t);if(result.ok)replayIndex=null;say(result.ok?'Saved fictional inventory event '+result.view.state.sequence+'.':result.message);refresh()}
 function posterAction(a,payload){if(!gate()||pending)return;try{poster=solver.action(poster,{type:a,payload});drawPoster();draw()}catch(e){say(String(e.message))}}
 function download(data,name,type='application/json',token=null,write=true){if(!gate(token,write,false))return false;const b=new Blob([data],{type}),url=URL.createObjectURL(b);let sent=false;try{if(!gate(token,write,false))return false;const a=document.createElement('a');a.href=url;a.download=name;if(!gate(token,write,false))return false;a.click();sent=true;setTimeout(()=>URL.revokeObjectURL(url),1800);return true}finally{if(!sent)URL.revokeObjectURL(url)}}
 function acquire(){
  if(terminal||held||acquiring||!navigator.locks)return;acquiring=true;$('claim').disabled=true;
  navigator.locks.request(KEY,{mode:'exclusive',ifAvailable:true},async lock=>{
   acquiring=false;if(terminal||!lock){if(!terminal){say('Another tab owns the fictional inventory writer.');refresh()}return}
   let end;const latch=new Promise(r=>{end=r});release=end;held=true;
   if(!health()||!auth.current().known){releaseWriter();return}refresh();await latch;
  }).catch(()=>{acquiring=false;releaseWriter();if(!terminal){say('Native writer lock unavailable; read-only.');refresh()}})
 }
 $('replay').addEventListener('input',e=>{if(!trusted(e,$('replay'))||pending)return;const v=gate();if(!v)return;const n=Number(e.target.value);if(Number.isSafeInteger(n)&&n>=0&&n<=v.state.sequence){replayIndex=n;drawReplay(v)}});
 $('claim').addEventListener('click',e=>{if(trusted(e,$('claim'))&&gate(null,false,false)&&!pending)acquire()});
 for(const b of root.querySelectorAll('[data-view]'))b.addEventListener('click',e=>{if(trusted(e,b))setView(b.dataset.view)});
 for(const a of ['select','slot'])$(a).addEventListener('change',e=>{if(trusted(e,$(a)))action(a,e.target.value)});
 for(const a of ['retrieve','return','seal'])$(a).addEventListener('click',e=>{if(trusted(e,$(a)))action(a,null)});
 $('place').addEventListener('click',e=>{if(trusted(e,$('place'))){const t=gate(null,true);if(t)action('place',t.state.slot)}});
 $('poster-mode').addEventListener('change',e=>{if(trusted(e,$('poster-mode')))posterAction('select',e.target.value)});
 for(const a of ['inspect','next'])$('poster-'+a).addEventListener('click',e=>{if(trusted(e,$('poster-'+a)))posterAction(a)});
 $('poster-save').addEventListener('click',e=>{if(trusted(e,$('poster-save'))&&!pending&&poster.report){const a=gate();if(a)download(JSON.stringify(poster.report,null,2)+'\n','07-13-original-artwork.json','application/json',a,false)}});
 $('save').addEventListener('click',e=>{if(!trusted(e,$('save'))||pending)return;const a=gate(null,true,false);if(!a)return;if(a.valid)download(a.raw??codec.blankRaw(),'07-13-dry-inventory.json','application/json',a);else{if(typeof a.raw!=='string')return;const b=encodeUnits(a.raw);if(download(b,'07-13-forensic.utf16le','application/octet-stream',a)){forensic=a.raw;refresh()}}});
 $('report').addEventListener('click',e=>{if(!trusted(e,$('report'))||pending)return;const a=gate(null,true);if(a)download(JSON.stringify(codec.report(a.state),null,2)+'\n','07-13-dry-inventory-report.json','application/json',a)});
 file.addEventListener('click',e=>{if(!trusted(e,file)||!gate(null,true,false)||pending){e.preventDefault();return}fileEpoch++});
 file.addEventListener('cancel',e=>{if(trusted(e,file)){clearModal();refresh()}});
 file.addEventListener('change',async e=>{
  if(!trusted(e,file)||pending)return;const a=gate(null,true,false),f=file.files?.[0],epoch=++fileEpoch;file.value='';if(!a||!f)return;
  try{if(f.size>262144)throw Error('Inventory file too large');const b=await f.arrayBuffer();if(epoch!==fileEpoch||!gate(a,true,false))return;const raw=canonicalUTF8(b);codec.parseRaw(raw);if(!a.valid&&forensic!==a.raw)throw Error('Save exact unreadable code units before repair');pending={a,raw,repair:!a.valid};$('consent-note').textContent=(a.valid?'Replace current fictional inventory journal?':'Replace corrupt bytes with this validated fictional inventory?')+' Original IDs and replay must match. No physical record.';dialog.showModal();refresh()}
  catch(e2){say(String(e2.message));refresh()}
 });
 $('accept').addEventListener('click',e=>{if(!trusted(e,$('accept'))||!pending)return;const p=pending;clearModal();if(!gate(p.a,true,false))return;const r=auth.replace(p.raw,p.a,{repair:p.repair,forensic});if(r.ok){forensic=null;replayIndex=null;say('Validated fictional journal replacement saved.')}else say(r.message);refresh()});
 $('cancel').addEventListener('click',e=>{if(trusted(e,$('cancel'))){clearModal();refresh()}});
 dialog.addEventListener('cancel',e=>{if(trusted(e,dialog)){e.preventDefault();clearModal();refresh()}});
 try{
  conceal();if(!storage||!auth.begin().known)throw Error('Exact local storage unavailable.');
  const boot=auth.current();const admit=()=>!terminal&&auth.same(boot);
  const [modelBytes,solverBytes]=await Promise.all([verifiedBytes(ASSETS.direct.path,ASSETS.direct.bytes,ASSETS.direct.sha256,fetch,admit),verifiedBytes(SOLVER.path,SOLVER.bytes,SOLVER.sha256,fetch,admit)]);
  if(!admit())return;
  const digest=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(v=>v.toString(16).padStart(2,'0')).join('');
  const model=await decodeAsset('direct',new Uint8Array(modelBytes),digest);if(!admit())return;
  const url=URL.createObjectURL(new Blob([solverBytes],{type:'text/javascript'}));try{solver=await import(url)}finally{URL.revokeObjectURL(url)}
  if(!admit())return;poster=solver.blank();if(solver.evaluate('overlap').occupiedMm2!==1480||solver.evaluate('outside').clearances[1].signedMinMm!==-7)throw Error('Original poster source domain differs.');
  renderer=new T.WebGLRenderer({canvas,antialias:true});context=renderer.getContext();renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));scene=new T.Scene();scene.background=new T.Color(matte());scene.add(new T.HemisphereLight(0xffffff,0x83776b,2.0));const light=new T.DirectionalLight(0xfff4df,2.4);light.position.set(2,3,3);scene.add(light);
  camera=new T.PerspectiveCamera(41,1,.006,20);const remove=guardCanvasPointers(canvas);orbit=new OrbitControls(camera,canvas);orbit.minDistance=.06;orbit.maxDistance=15;orbit.enableDamping=false;const dispose=bindNativeOrbitPointers(orbit,canvas,retireGesture);cleanupOrbit=()=>{orbit.enabled=false;try{dispose()}finally{remove()}};
  texture=new T.CanvasTexture(plot);texture.colorSpace=T.SRGBColorSpace;rig=buildRig(T,model,texture,labelCanvas);scene.add(rig.root);rig.active(view);rig.update(codec.initial());
  installOuterRender(renderer,admitRender,()=>fail('Native source draw unavailable. Reopen.'));
  orbit.addEventListener('change',draw);
  canvas.addEventListener('pointerdown',e=>{
   if(!trusted(e,canvas)||!pointerCanvasPoint(e,canvas,document)||!e.isPrimary||!['mouse','pen','touch'].includes(e.pointerType)||e.button!==0||e.pointerType!=='touch'&&e.buttons!==1||!gate()||pending){retireGesture();return}
   if(!syncViewport())return;camera.updateMatrixWorld(true);down={id:e.pointerId,type:e.pointerType,x:e.clientX,y:e.clientY,epoch:viewEpoch,matrix:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),rect:canvas.getBoundingClientRect().toJSON()};
  });
  canvas.addEventListener('pointermove',e=>{if(down&&trusted(e,canvas)&&sourceMoveRetires(down,e))retireGesture()});
  for(const type of ['pointercancel','lostpointercapture','pointerleave','wheel'])canvas.addEventListener(type,e=>{if(trusted(e,canvas))retireGesture()});
  canvas.addEventListener('pointerup',e=>{
   const d=down;down=null;if(!trusted(e,canvas)||!sourceReleaseMatches(d,e,viewEpoch)||pending||!gate())return;
   const b=pointerCanvasPoint(e,canvas,document);if(!b||!syncViewport()||d.epoch!==viewEpoch||JSON.stringify(b.toJSON())!==JSON.stringify(d.rect))return;camera.updateMatrixWorld(true);if(!d.matrix.every((x,i)=>x===camera.matrixWorld.elements[i])||!d.projection.every((x,i)=>x===camera.projectionMatrix.elements[i]))return;
   const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height),camera);const hit=rig.pick(ray,view);
   if(!hit)return;$('feature').textContent=hit.owner.label;if(hit.owner.action==='poster-next')posterAction('cycle');else if(hit.owner.action==='slot'||hit.owner.action==='select')action(hit.owner.action,hit.owner.value);
  });
  fillSelect($('select'),IDS);fillSelect($('slot'),SLOTS);fillSelect($('poster-mode'),solver.modes);
  sourceOK=true;if(!auth.bind(codec,boot).known)return;
  observer=new ResizeObserver(()=>{if(!terminal&&health()){syncViewport();refresh()}});observer.observe(host);
  queue=deferredTheme({schedule:f=>setTimeout(f,0),cancel:id=>clearTimeout(id),apply:()=>{if(!terminal&&health())refresh()}});paletteObserver=new MutationObserver(()=>queue.request());paletteObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  syncViewport(true);refresh();say('Exact original sealed exterior and independent fictional inventory ready.');acquire();
 }catch(e){fail('Source or renderer could not be verified: '+String(e.message))}
}
startWorthington();
