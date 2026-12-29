import * as T from 'three';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {validateCarrier,DEFAULT_CARRIER,SOURCE_SHA,MAX_RAW,MAX_EVENTS,safeTerminal,recoveryAction,receipt} from './state.mjs';
import {createSessionStore,STORAGE_KEY} from './session.mjs';
import {loadRig,poseOf,applyPose,mixPose,nodeAction,CAMERA_VIEWS} from './rig.mjs';

const $=id=>document.getElementById(id);
const storage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)};
const store=createSessionStore(storage);
let staged=DEFAULT_CARRIER,rig=null,renderer=null,scene=null,floorMaterial=null,camera=null,orbit=null,pose=null,flight=null,viewName='system',dirty=true,frames=0,releaseLease=null,contextLost=false,disposed=false,gesture=null,lastHit=null,theme='system',modelError='',size={w:1,h:1};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const isDark=matchMedia('(prefers-color-scheme: dark)');
const locations={none:'Staging pad · not loaded',lock:'Load-lock seat',arm:'On transfer arm',reactor:'Reactor receiver',recovered:'Staging pad · recovered'};
const pretty=x=>x.charAt(0).toUpperCase()+x.slice(1);
function status(s,accepted=true){$('status').textContent=s;$('status').dataset.ok=String(accepted)}
function save(name,value){const url=URL.createObjectURL(new Blob([typeof value==='string'?value:JSON.stringify(value,null,2)+'\n'],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function validReceipt(s){try{return receipt(s)}catch{return null}}
function canAct(){return !flight&&!contextLost&&!disposed&&store.view().canWrite&&rig!==null}
function renderUI(){
 const a=store.view(),s=a.session.state,identity=s.carrier??staged,rec=validReceipt(a.session),w=canAct();
 $('custody').textContent=locations[s.custody];$('identity').textContent=identity.carrierId+' · r'+identity.carrierRevision+' / '+identity.witnessId+' · r'+identity.witnessRevision+(s.custody==='none'?' (staged identity)':'');
 $('pressure').textContent=pretty(s.pressure)+' (logical)';$('lid').textContent=pretty(s.lid);$('gate').textContent=pretty(s.gate);$('axis').textContent=pretty(s.horizontal)+' / '+s.vertical;
 $('lid-control').textContent=s.lid==='closed'?'Open access lid':'Close access lid';$('gate-control').textContent=s.gate==='closed'?'Open inner gate':'Close inner gate';$('sample-control').textContent=s.custody==='none'?'Load carrier':'Recover carrier';
 $('storage').textContent=modelError?'Inspection only · '+modelError:a.fault?a.fault:contextLost?'Graphics context lost. Saved state retained; reload to reacquire input.':a.writer&&a.healthy?'Exclusive local journal · '+a.session.events.length+'/'+MAX_EVENTS+' accepted events.':'Inspection only · another tab owns the writer, or the source/lock is unavailable.';
 $('motion').textContent=flight?'Moving the authored rig to the accepted index…':contextLost?'Last saved index; no live rendered motion asserted.':'Indexed pose settled (software only).';
 for(const b of document.querySelectorAll('[data-action],[data-toggle]'))b.disabled=!w;
 $('carrier-file').disabled=!w||s.custody!=='none';$('example').disabled=false;
 $('new-run').disabled=!w||!safeTerminal(s);
 $('receipt').disabled=!rec;$('session-export').disabled=a.raw===null;
 $('repair-box').hidden=!a.canRepair;$('session-file').disabled=!(w&&safeTerminal(s)||a.canRepair&&$('repair').checked&&!flight&&!contextLost);
 $('result').textContent=rec?'One completed round trip · all six owner changes · same witness revision.':s.custody==='recovered'?'Carrier recovered; no qualifying single round-trip receipt.':'No completed round-trip receipt.';
 $('journal-count').textContent=String(a.session.events.length);
 $('journal').replaceChildren(...a.session.events.slice(-40).reverse().map(e=>{const li=document.createElement('li');li.textContent=e.seq+' · '+e.command.type.replaceAll('_',' ').toLowerCase()+(e.from.custody!==e.to.custody?' · '+e.from.custody+' → '+e.to.custody:'');return li}));
 $('next').textContent=s.custody==='none'&&safeTerminal(s)?'Begin with logical vent, then open the access lid.':safeTerminal(s)?'Sealed teaching station. Export the receipt or start another trial.':'Safe return direction: '+recoveryAction(s).replaceAll('_',' ').toLowerCase()+'.';
 for(const box of document.querySelectorAll('[data-owner]'))box.classList.toggle('active',box.dataset.owner===s.custody);
 dirty=true;
}
function applyCommitted(before,command){
 if(!rig)return;
 const to=poseOf(T,rig,store.view().session.state);
 const changed=before.axis.some((v,i)=>v!==to.axis[i])||before.body.distanceTo(to.body)>1e-6;
 if(changed&&!reduced.matches){flight={from:before,to,command,start:performance.now(),duration:command==='LOAD'||command==='UNLOAD'?750:480};pose=before}
 else{pose=to;flight=null;applyPose(T,rig,pose,viewName==='transfer')}
 dirty=true;
}
function act(type){
 if(!canAct()){status('Input unavailable while the model moves or the session is read-only.',false);return false}
 const a=store.view(),before=poseOf(T,rig,a.session.state);
 const cmd=type==='LOAD'?{type,carrier:staged}:type==='NEW_RUN'?{type,runId:'FIJI-'+crypto.randomUUID()}:{type};
 const result=store.action(cmd);
 if(!result.accepted){status(result.reason,false);renderUI();return false}
 try{applyCommitted(before,type);status(result.reason+' · saved before movement.');renderUI()}
 catch(e){modelError='Saved event, rendering failed: '+e.message;release();status(modelError,false)}
 return true;
}
function toggle(name){
 const s=store.view().session.state;
 if(name==='lid')return act(s.lid==='closed'?'OPEN_LID':'CLOSE_LID');
 if(name==='gate')return act(s.gate==='closed'?'OPEN_GATE':'CLOSE_GATE');
 if(name==='sample')return act(s.custody==='none'?'LOAD':'UNLOAD');
 if(name==='lift')return act(s.vertical==='low'?'LIFT':'LOWER');
 if(name==='travel')return act(s.horizontal==='lock'?'EXTEND':'RETRACT');
 return false;
}
function snap(){if(rig){pose=poseOf(T,rig,store.view().session.state);flight=null;applyPose(T,rig,pose,viewName==='transfer');dirty=true}}
function release(){gesture=null;store.setWriter(false);if(releaseLease){releaseLease();releaseLease=null}}
function invalidateGraphics(){contextLost=true;flight=null;gesture=null;store.setHealthy(false);release();status('Graphics context lost. No further command accepted; saved indexed state retained.',false);renderUI()}
async function lease(){
 if(!navigator.locks?.request){status('Web Locks unavailable. Inspection only.',false);return}
 try{await navigator.locks.request(STORAGE_KEY,{mode:'exclusive',ifAvailable:true},async lock=>{
  if(!lock||contextLost||disposed){renderUI();return}
  store.setWriter(true);snap();renderUI();
  if(store.view().fault)status(store.view().fault,false);else status('Local journal ready. Actions remain cold and virtual.');
  await new Promise(resolve=>{releaseLease=resolve});
  releaseLease=null;store.setWriter(false);if(!disposed)renderUI();
 })}catch(e){status('Writer could not be acquired: '+e.message,false);release();renderUI()}
}
function setTheme(mode){
 theme=mode;if(mode==='system')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=mode;
 $('theme').textContent='Theme: '+mode;
 if(scene){const dark=mode==='dark'||(mode==='system'&&isDark.matches);scene.background.set(dark?'#302c26':'#d7cebf');floorMaterial?.color.set(dark?'#40382c':'#a79b89');dirty=true}
}
$('theme').onclick=()=>setTheme(theme==='system'?'dark':theme==='dark'?'light':'system');isDark.addEventListener('change',()=>{if(theme==='system')setTheme(theme)});
function selectView(name){
 if(!CAMERA_VIEWS[name]||!rig)return;
 viewName=name;const {p,t}=CAMERA_VIEWS[name];camera.position.set(...p);orbit.target.set(...t);orbit.update();camera.updateMatrixWorld(true);
 applyPose(T,rig,pose??poseOf(T,rig,store.view().session.state),name==='transfer');
 for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===name));
 $('model-note').textContent=name==='transfer'?'Inspection cutaway · source lid and covers hidden.':'Drag to orbit · scroll or pinch to zoom.';dirty=true;
}
function resize(){
 if(!renderer)return;const r=$('viewport').getBoundingClientRect();
 size={w:Math.max(1,Math.round(r.width-2)),h:Math.max(1,Math.round(r.height-2))};renderer.setSize(size.w,size.h,false);camera.aspect=size.w/size.h;camera.fov=camera.aspect<1.35?2*T.MathUtils.radToDeg(Math.atan(Math.tan(T.MathUtils.degToRad(43/2))*1.35/camera.aspect)):43;camera.updateProjectionMatrix();dirty=true;
}
function project(v){
 const p=v.clone().project(camera);return {x:(p.x+1)*size.w/2,y:(1-p.y)*size.h/2,visible:p.z>=-1&&p.z<=1&&Math.abs(p.x)<=1&&Math.abs(p.y)<=1}
}
function center(o){return new T.Box3().setFromObject(o).getCenter(new T.Vector3())}
const svgNS='http://www.w3.org/2000/svg';
let labelNodes=[];
function installLabels(){
 const defs=[['Carrier',()=>center(rig.carrier),'TL'],['Inner gate',()=>center(rig.gate),'TR'],['Receiver',()=>rig.dest.clone(),'BL']];
 labelNodes=defs.map(([name,anchor,corner])=>{const el=document.createElement('span');el.textContent=name;$('labels').append(el);const line=document.createElementNS(svgNS,'line');$('leaders').append(line);return{name,anchor,corner,el,line,visible:false}});
}
function updateLabels(){
 const carrierRight=labelNodes.length>1&&project(labelNodes[0].anchor()).x>project(labelNodes[1].anchor()).x;
 if(labelNodes.length>1){labelNodes[0].corner=carrierRight?'TR':'TL';labelNodes[1].corner=carrierRight?'TL':'TR';}
 for(const it of labelNodes){
  const p=project(it.anchor());it.visible=viewName==='transfer'&&p.visible;
  it.el.hidden=!it.visible;it.line.style.display=it.visible?'':'none';if(!it.visible)continue;
  const w=it.el.offsetWidth,h=it.el.offsetHeight,margin=10;
  const x=it.corner.endsWith('R')?size.w-margin-w:margin,y=it.corner.startsWith('B')?size.h-margin-h:margin;
  it.el.style.left=x+'px';it.el.style.top=y+'px';
  it.line.setAttribute('x1',x+w/2);it.line.setAttribute('y1',y+h/2);it.line.setAttribute('x2',p.x);it.line.setAttribute('y2',p.y);
 }
}
function frame(t){
 if(disposed)return;requestAnimationFrame(frame);
 if(!renderer||contextLost||!rig)return;
 if(flight){
  const u=Math.min(1,(t-flight.start)/flight.duration);
  pose=mixPose(T,flight.from,flight.to,Math.max(0,u),flight.command);applyPose(T,rig,pose,viewName==='transfer');dirty=true;
  if(u>=1){pose=flight.to;flight=null;renderUI()}
 }
 if(!dirty)return;
 try{renderer.render(scene,camera);frames++;updateLabels();dirty=false}
 catch(e){modelError='Rendering failed: '+e.message;store.setHealthy(false);release();status(modelError,false);renderUI()}
}
document.querySelectorAll('[data-action]').forEach(el=>el.onclick=()=>act(el.dataset.action));
document.querySelectorAll('[data-toggle]').forEach(el=>el.onclick=()=>toggle(el.dataset.toggle));
document.querySelectorAll('[data-view]').forEach(el=>el.onclick=()=>selectView(el.dataset.view));
$('new-run').onclick=()=>act('NEW_RUN');
$('example').onclick=()=>save('example-carrier-03-06.json',DEFAULT_CARRIER);
$('receipt').onclick=()=>{const rec=validReceipt(store.view().session);if(rec)save('03-06-custody-'+rec.runId+'.json',rec)};
$('session-export').onclick=()=>{const a=store.view();if(a.raw!==null)save('03-06-session.json',a.raw)};
$('repair').onchange=renderUI;
$('carrier-file').onchange=async e=>{
 const file=e.target.files?.[0],snap=store.capture();e.target.value='';if(!file)return;
 try{
  if(!canAct()||store.view().session.state.custody!=='none'||file.size>60000)throw Error('Carrier input unavailable or oversized.');
  const v=validateCarrier(JSON.parse(await file.text()));
  if(!store.current(snap)||!canAct()||store.view().session.state.custody!=='none')throw Error('Carrier selection became stale.');
  staged=v;status('Staged identity accepted. No physical specimen or journal changed.');renderUI();
 }catch(err){status(err.message,false)}
};
$('session-file').onchange=async e=>{
 const f=e.target.files?.[0],snapshot=store.capture(),repair=$('repair').checked&&snapshot.canRepair;e.target.value='';if(!f)return;
 if(f.size>MAX_RAW*4||flight||contextLost){status('Import unavailable or oversized.',false);return}
 const result=await store.importWithAuthority(snapshot,()=>f.text(),repair);
 if(result.accepted){$('repair').checked=false;snap();status('Exact indexed journal restored. No elapsed motion or physical transfer inferred.')}else status(result.reason,false);
 renderUI();
};
addEventListener('storage',e=>{if(e.key===STORAGE_KEY&&!store.view().writer){store.read();snap();renderUI()}});
addEventListener('pagehide',()=>{disposed=true;store.setHealthy(false);release()});
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
const canvas=$('model');
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();invalidateGraphics()});
canvas.addEventListener('webglcontextrestored',()=>{contextLost=false;store.setHealthy(false);modelError='Context restored for inspection; reload to reacquire writer.';snap();renderUI();dirty=true});
store.read();renderUI();
async function start(){
 try{
  const response=await fetch(new URL('./instrument.glb',import.meta.url));if(!response.ok)throw Error('Source HTTP '+response.status);
  rig=await loadRig(T,await response.arrayBuffer());
  renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
  scene=new T.Scene();scene.background=new T.Color();camera=new T.PerspectiveCamera(43,1,.01,35);orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.minDistance=.18;orbit.maxDistance=9;orbit.target.set(.14,1.01,0);orbit.addEventListener('change',()=>{dirty=true});
  scene.add(new T.HemisphereLight('#fff5e4','#868179',2.65));
  for(const [p,i] of [[[1.3,4,3],2.6],[[-3,2.9,-2.3],2.3],[[.1,2.3,-.9],1.1]]){const l=new T.DirectionalLight('#fff5e8',i);l.position.set(...p);scene.add(l)}
  scene.add(rig.root);
  floorMaterial=new T.MeshStandardMaterial({color:'#a79b89',roughness:.95,metalness:0});const floor=new T.Mesh(new T.PlaneGeometry(10,10),floorMaterial);floor.rotation.x=-Math.PI/2;floor.position.y=-.018;scene.add(floor);
  installLabels();setTheme('system');pose=poseOf(T,rig,store.view().session.state);applyPose(T,rig,pose);resize();new ResizeObserver(resize).observe($('viewport'));selectView('system');
  const ray=new T.Raycaster(),pointer=new T.Vector2();
  canvas.addEventListener('pointerdown',e=>{gesture={x:e.clientX,y:e.clientY,id:e.pointerId,epoch:store.view().epoch}});
  canvas.addEventListener('pointercancel',()=>{gesture=null});
  canvas.addEventListener('pointerup',e=>{
   const g=gesture;gesture=null;
   if(!g||g.id!==e.pointerId||Math.hypot(e.clientX-g.x,e.clientY-g.y)>6||!canAct()||g.epoch!==store.view().epoch)return;
   const b=canvas.getBoundingClientRect();pointer.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(pointer,camera);
   const hit=ray.intersectObject(rig.root,true).find(h=>{for(let n=h.object;n;n=n.parent){if(!n.visible)return false;if(n===rig.root)return true}return false});
   const name=hit?nodeAction(hit.object,rig.root):null;lastHit={object:hit?.object.name??null,action:name};
   if(name)toggle(name);
  });
  $('loading').hidden=true;store.setHealthy(true);renderUI();lease();
  requestAnimationFrame(frame);
 }catch(e){modelError='Original source unavailable: '+e.message;$('loading').textContent=modelError;store.setHealthy(false);release();status(modelError,false);renderUI()}
}
window.fijiCurrentAudit=()=>{
 const a=store.view(),data={state:a.session.state,events:a.session.events,writer:a.writer,canWrite:canAct(),contextLost,raw:a.raw,corrupt:a.corrupt,view:viewName,frames,source:rig?rig.hash:null,triangles:rig?rig.triangles:null,nodes:rig?rig.nodes.map(n=>n.name):null,physicalQuest:false,operationQualified:false,flight:!!flight,lastHit,pose:pose?{axis:pose.axis,body:pose.body.toArray()}:null};
 if(rig&&camera){data.scene={carrier:rig.carrier.getWorldPosition(new T.Vector3()).toArray(),lock:rig.source.toArray(),receiver:rig.dest.toArray(),gateY:rig.gate.position.y,liftY:rig.lift.position.y,travelX:rig.travel.position.x,doorQ:rig.door.quaternion.toArray(),covers:rig.covers.visible,camera:camera.position.toArray(),background:scene.background.getHexString(),floor:floorMaterial.color.getHexString(),projections:Object.fromEntries([rig.door,rig.gate,rig.carrier,rig.lift,rig.travel].map(n=>[n.name,project(center(n))])),labels:labelNodes.map(n=>({name:n.name,visible:n.visible,bounds:n.el.getBoundingClientRect().toJSON()}))};}
 return JSON.parse(JSON.stringify(data));
};
start();
