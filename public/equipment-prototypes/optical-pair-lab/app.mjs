import * as T from 'three';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {createOpticalPairMount} from './mount.mjs';
import {reading,displayMenu} from '../11-05/current/state.mjs';
const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)],canvas=$('model');
const names={dc:'DC boundary',electrical:'M8 LED lead',source:'Source SMA',receiver:'Receiver fixture SMA',mod:'BNC command (not optical)'};
for(const [key,label] of Object.entries(names)){const b=document.createElement('button');b.dataset.connector=key;b.textContent=label;$('led-connectors').append(b)}
let mount=null,dirty=true,unloaded=false,ready=false,pointer=null,lastHit=null,frameCount=0,view='both',confirmation=null;
const abort=new AbortController(),media=matchMedia('(prefers-color-scheme:dark)');
let renderer,scene,camera,orbit,table;
const fmt=x=>typeof x==='number'?Number(x.toPrecision(6)).toString():'—';
const status=(k,msg,error=false)=>{const el=$(k+'-status');el.textContent=msg;el.dataset.error=String(error)};
function renderSelected(ticket,pending=false){const rows=ticket?[['Sample / revision',ticket.sampleId+' · r'+ticket.revision],['Source plane',ticket.planes.input],['Receiver fixture plane',ticket.planes.output],['Synthetic power',fmt(ticket.outputPower_mW)+' mW*'],['Receipt SHA-256',ticket.sha256]]:[];$('selected').replaceChildren(...rows.flatMap(([k,v])=>{const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;return[dt,dd]}));$('confirm').disabled=!ticket;$('cancel').disabled=!ticket&&!pending;if(pending)status('transfer','Verifying current receipt fingerprint… cancel anytime.');}
function refresh(){
 dirty=true;if(!mount)return;
 const l=mount.source.view(),s=l.engine.snapshot,m=mount.meter.view(),q=m.session.state,r=reading(q),a=mount.source.guard(),b=mount.meter.guard();
 $('led-authority').textContent=a?'Exclusive station writer · r'+s.revision:'Read-only inspection or graphics unavailable';
 $('meter-authority').textContent=b?'Exclusive station writer · '+m.session.events.length+' events':'Read-only inspection or graphics unavailable';
 for(const el of all('[data-connector]')){const k=el.dataset.connector;el.textContent=(s.connections[k]?'Release ':'Seat ')+names[k];el.disabled=!a||s.hold;el.setAttribute('aria-pressed',String(s.connections[k]))}
 for(const el of all('[data-led-mode]')){el.disabled=!a||s.hold;el.setAttribute('aria-pressed',String(s.mode===el.dataset.ledMode))}
 for(const el of all('[data-led-cmd],[data-led-value]'))el.disabled=!a||s.hold;
 $('led-recover').disabled=!a||!s.hold;
 for(const [id,v] of [['led-limit',s.limit_mA],['led-knob',s.knob??0],['led-tau',s.tauPct],['led-mod',s.mod_mV]])if(document.activeElement!==$(id))$(id).value=v;
 $('led-reading').textContent=s.last?fmt(s.last.outputPower_mW)+' mW*':'—';
 $('led-path').textContent=s.sample.sampleId+' · '+(s.hold?'HELD':s.knob===null?'OFF':s.mode+' synthetic command')+' · '+(s.connections.electrical&&s.connections.source&&s.connections.receiver?'Authored path seated':'Authored path incomplete');
 for(const el of all('[data-meter]')){const k=el.dataset.meter;el.disabled=!b;if(['power','db9','fiber','cover'].includes(k))el.setAttribute('aria-pressed',String(q[k]))}
 $('meter-read-label').textContent=r.status;$('meter-reading').textContent=r.valid?fmt(r.value)+' '+r.unit+'*':'—';
 $('meter-input').textContent=(m.session.events.some(e=>e.action.type==='input'&&e.accepted)?'Stored receipt: ':'Initial authored example (not linked): ')+q.input.sampleId+' · source r'+q.input.revision+' · '+fmt(q.input.outputPower_mW)+' mW* · '+q.lambda+' nm correction · 2 nA authored dark offset; zero '+fmt(q.zero_mA*1e6)+' nA*';
 const menu=displayMenu(q);$('meter-menu').replaceChildren(...menu.options.map((v,i)=>{const el=document.createElement('span');el.textContent=v;if(i===menu.focus)el.className='focus';return el}));
 $('select').disabled=!a||!b||!s.last;$('confirm').disabled=!mount.handoff.view()||!a||!b;$('cancel').disabled=!mount.handoff.view()&&!mount.handoff.pending();
 $('release').disabled=l.closed&&m.closed;
}
function theme(){if(scene){scene.background=new T.Color(media.matches?'#25231f':'#e3d8c5');table.material.color.set(media.matches?'#544c40':'#b6a994');dirty=true}}
const views={
 'led-panel':['led',[-.087,.16,-.018],[-.087,.034,0]],'led-ports':['led',[-.055,.085,.145],[-.06,.018,.034]],'led-limit':['led',[-.085,.063,-.13],[-.087,.025,-.025]],
 'meter-console':['meter',[-.026,.279,.014],[-.026,.039,.002]],'meter-port':['meter',[-.259,.036,.009],[-.109,.019,.007]],'meter-sensor':['meter',[.157,.110,.115],[.102,.035,.015]]
};
function setView(v){if(!mount)return;view=v;if(v==='both'){
 const b=new T.Box3().setFromObject(mount.root,true),center=b.getCenter(new T.Vector3());orbit.target.copy(center);
 const mult=camera.aspect<1.15?1.85:1;camera.position.copy(center).add(new T.Vector3(-.05,.50,.72).multiplyScalar(mult))
 }else{const [k,p,q]=views[v],root=k==='led'?mount.ledRig.root:mount.meterRig.root;camera.position.copy(root.localToWorld(new T.Vector3(...p)));orbit.target.copy(root.localToWorld(new T.Vector3(...q)))}
 orbit.update();dirty=true;all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===v)))
}
function resize(){if(!renderer)return;const b=canvas.getBoundingClientRect();renderer.setSize(Math.max(1,b.width),Math.max(1,b.height),false);camera.aspect=b.width/b.height;camera.updateProjectionMatrix();dirty=true}
function labelFrame(){
 const wrap=$('bench-viewport').getBoundingClientRect(),box=canvas.getBoundingClientRect();
 for(const [id,rig] of [['led-label',mount?.ledRig],['meter-label',mount?.meterRig]]){
  const el=$(id);if(view!=='both'||!rig){el.hidden=true;continue}
  const b=new T.Box3().setFromObject(rig.root,true),p=b.getCenter(new T.Vector3());p.y=b.max.y+.08;p.project(camera);
  const x=box.left-wrap.left+(p.x+1)*box.width/2,y=box.top-wrap.top+(1-p.y)*box.height/2;
  el.hidden=!Number.isFinite(x+y)||p.z<-1||p.z>1||x<35||x>box.width-35||y<30||y>box.height;
  if(!el.hidden){el.style.left=x+'px';el.style.top=y+'px'}
 }
}
function drawNow(){renderer.render(scene,camera);if(renderer.getContext().isContextLost())throw Error('Graphics context unavailable');frameCount++;dirty=false;labelFrame()}
function download(name,text){const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
async function initialize(){
 try{
 renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
 scene=new T.Scene();camera=new T.PerspectiveCamera(40,1,.0005,8);orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.minDistance=.025;orbit.maxDistance=3;orbit.maxPolarAngle=Math.PI*.495;orbit.addEventListener('change',()=>dirty=true);
 scene.add(new T.HemisphereLight('#fff6de','#716958',2.4));for(const [p,i,c] of [[[-.4,.9,.75],3,'#fff0d9'],[[.7,.5,-.4],2.3,'#f7f2e8']]){const l=new T.DirectionalLight(c,i);l.position.set(...p);scene.add(l)}
 table=new T.Mesh(new T.BoxGeometry(1.18,.025,.53),new T.MeshStandardMaterial({color:'#b6a994',roughness:.85}));table.name='Authored optical bench';table.position.y=-.0125;scene.add(table);theme();
 mount=await createOpticalPairMount({T,parent:scene,storage:localStorage,locks:navigator.locks,graphicsAvailable:()=>!unloaded&&!renderer.getContext().isContextLost(),
 onChange:()=>{refresh()},onStatus:status,onTransfer:renderSelected,signal:abort.signal});
 resize();setView('both');drawNow();ready=mount.activateAfterHostDraw();$('source-status').textContent=ready?'Exact 11-07 + 11-05 donor hashes verified':'Inspection only';
 new ResizeObserver(resize).observe(canvas);media.addEventListener('change',theme);refresh();
 const tick=()=>{if(unloaded)return;requestAnimationFrame(tick);if(dirty&&ready&&!renderer.getContext().isContextLost()){try{drawNow()}catch(e){ready=false;status('transfer',e.message,true);mount.onGraphicsLost()}}};requestAnimationFrame(tick)
 }catch(e){$('source-status').textContent='Source unavailable; no writer acquired. '+e.message;status('transfer',e.message,true);ready=false;mount?.dispose()}
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;pointer=null;mount?.onGraphicsLost();status('transfer','Graphics lost, pending selection cancelled.',true);refresh()});
canvas.addEventListener('webglcontextrestored',()=>{if(unloaded||!mount)return;try{drawNow();ready=true;const allSafe=mount.onGraphicsRestoredAfterDraw();status('transfer',allSafe?'Graphics restored. Selection cancelled; choose a new receipt after any required source recovery.':'Graphics restored. Source recovery not verified; inspection only. Receiver journal remains independent.',!allSafe);refresh()}catch(e){status('transfer','Restore not verified: '+e.message,true)}});
canvas.addEventListener('pointerdown',e=>{pointer=e.isPrimary&&e.button===0&&mount?{id:e.pointerId,x:e.clientX,y:e.clientY,ticket:mount.pointerTicket()}:null});
canvas.addEventListener('pointercancel',()=>pointer=null);
canvas.addEventListener('pointerup',e=>{const p=pointer;pointer=null;if(!p||p.id!==e.pointerId||Math.hypot(e.clientX-p.x,e.clientY-p.y)>5||!ready)return;const box=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-box.left)/box.width*2-1,-(e.clientY-box.top)/box.height*2+1),camera);scene.updateMatrixWorld(true);lastHit=mount.pick(ray,p.ticket,[mount.root,table]);refresh()});
all('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
for(const b of all('[data-connector]'))b.onclick=()=>{const k=b.dataset.connector,s=mount.source.view().engine.snapshot;mount.source.dispatch('connect',{name:k,seated:!s.connections[k]})};
for(const b of all('[data-led-mode]'))b.onclick=()=>mount.source.dispatch('mode',b.dataset.ledMode);
for(const b of all('[data-led-cmd]'))b.onclick=()=>{const a=b.dataset.ledCmd;mount.source.dispatch(a==='on'||a==='off'?'knob':a,a==='on'?0:null)};
for(const b of all('[data-led-value]'))b.onclick=()=>mount.source.dispatch(b.dataset.ledValue,$('led-'+b.dataset.ledValue).valueAsNumber);
for(const b of all('[data-meter]'))b.onclick=()=>mount.meter.act(b.dataset.meter);
$('select').onclick=async()=>{try{await mount.handoff.select();status('transfer','Inspect selected receipt; receiver journal is unchanged.')}catch(e){status('transfer',e.message,true)}refresh()};
$('confirm').onclick=()=>{try{confirmation=mount.handoff.confirm();$('handoff-committed').textContent='Imported '+confirmation.sampleId+' · r'+confirmation.revision+' · '+confirmation.sha256+' · synthetic only';status('transfer','Receiver typed input committed. Source journal unchanged.')}catch(e){status('transfer',e.message,true)}refresh()};
$('cancel').onclick=()=>{mount.handoff.cancel();status('transfer','Selection cancelled; no journal writes.');refresh()};
$('download-led').onclick=()=>mount&&download('11-07-session.json',mount.source.export());
$('download-meter').onclick=()=>mount&&download('11-05-session.json',mount.meter.export());
$('release').onclick=()=>{mount?.handoff.cancel();mount?.source.close();mount?.meter.close();status('transfer','Both leases released. Inspect/export only; reload to request writers.');refresh()};
window.addEventListener('storage',e=>mount?.storageChanged(e));window.addEventListener('pagehide',()=>{unloaded=true;abort.abort();mount?.dispose()});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
function diagnostic(){if(!mount)return {ready:false};const points={};for(const [prefix,rig,names] of [
 ['led',mount.ledRig,['Plug_Electrical','M8_socket_rim','Control_Knob','Mode_Selector','Inferred_front_current_limit_control']],
 ['meter',mount.meterRig,['Power_slider','Plug_DB9','Plug_Fiber','Key_Lambda','Key_Right','Key_OK','Analog_SMA_OUT_electrical']]]){
 for(const name of names){const o=rig.root.getObjectByName(name);if(!o)continue;const p=new T.Box3().setFromObject(o).getCenter(new T.Vector3()).project(camera),b=canvas.getBoundingClientRect();points[prefix+':'+name]=[(p.x+1)*b.width/2+b.left,(1-p.y)*b.height/2+b.top]}
 }return {ready,frameCount,view,lastHit,points,source:mount.source.view(),meter:mount.meter.view(),selection:mount.handoff.view(),confirmation,selectionPending:mount.handoff.pending(),labels:['led-label','meter-label'].map(id=>{const e=$(id),r=e.getBoundingClientRect();return {id,hidden:e.hidden,box:[r.x,r.y,r.width,r.height],font:getComputedStyle(e).fontSize}}),evidence:mount.evidence(),background:scene.background.getHexString(),metricBounds:new T.Box3().setFromObject(mount.root,true).getSize(new T.Vector3()).toArray()}}
Object.defineProperty(window,'__opticalPairInspection',{value:diagnostic,writable:false});
for(const b of all('[data-connector],[data-led-mode],[data-led-cmd],[data-led-value],[data-meter],#select,#download-led,#download-meter,#release'))b.disabled=true;
initialize().then(()=>{if(mount){$('download-led').disabled=false;$('download-meter').disabled=false;refresh()}})
