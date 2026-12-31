import * as T from 'three';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {DEFAULT_COUPON,validateCoupon,MAX_RAW,MAX_EVENTS,receipt,safeTerminal,recoveryAction,trace} from './state.mjs';
import {createSessionStore,STORAGE_KEY} from './session.mjs';
import {originalBuffer,loadRig,poseOf,applyPose,mixPose,nodeAction,CAMERAS,fasciaEvidence} from './rig.mjs';
const $=id=>document.getElementById(id),store=createSessionStore({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});
let staged=DEFAULT_COUPON,renderer=null,rig=null,camera=null,scene=null,orbit=null,floorMat=null,pose=null,flight=null,releaseLease=null,contextLost=false,disposed=false,modelError='',lastHit=null,gesture=null,dirty=true,frames=0,viewName='whole',theme='system',size={w:1,h:1};
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),media=matchMedia('(prefers-color-scheme: dark)'),pointers=new Set();
const locs={staged:'Staging pad · original body',holder:'On carrier · same body',recovered:'Recovered · same original body'};
function status(s,ok=true){$('status').textContent=s;$('status').dataset.ok=String(ok)}
function save(name,data){const url=URL.createObjectURL(new Blob([typeof data==='string'?data:JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
const canAct=()=>!flight&&!contextLost&&!disposed&&store.view().canWrite&&!!rig;
const currentReceipt=()=>{try{return receipt(store.view().session)}catch{return null}};
function isDark(){return theme==='dark'||theme==='system'&&media.matches}
function graph(){
 const canvas=$('trace'),rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;const d=Math.min(devicePixelRatio,2),w=Math.floor(rect.width),h=Math.floor(rect.height);if(canvas.width!==Math.floor(w*d)||canvas.height!==Math.floor(h*d)){canvas.width=Math.floor(w*d);canvas.height=Math.floor(h*d)}
 const c=canvas.getContext('2d');c.setTransform(d,0,0,d,0,0);c.fillStyle=isDark()?'#302d28':'#f8f1e5';c.fillRect(0,0,w,h);c.font='13px BTSLabel,Arial,sans-serif';c.textAlign='right';c.textBaseline='middle';c.strokeStyle=isDark()?'#665b4c':'#b6a994';c.fillStyle=isDark()?'#f1e5d1':'#292621';
 const samples=trace(store.view().session),end=Math.max(4,samples.at(-1).tick),X=t=>47+t*(w-63)/end,Y=i=>h-27-(h-51)*i/100;
 for(const i of [0,20,40,60,80,100]){c.fillText(i,40,Y(i));c.beginPath();c.moveTo(47,Y(i));c.lineTo(w-15,Y(i));c.stroke()}
 c.textAlign='left';c.fillText('Model index',48,12);c.textAlign='right';c.fillText('0–'+end+' tick scale',w-14,h-10);
 c.strokeStyle=isDark()?'#ddbd91':'#795332';c.fillStyle=c.strokeStyle;c.lineWidth=2.5;c.beginPath();samples.forEach((a,i)=>i?c.lineTo(X(a.tick),Y(a.index)):c.moveTo(X(a.tick),Y(a.index)));c.stroke();
 for(const a of samples){c.beginPath();c.arc(X(a.tick),Y(a.index),2.9,0,Math.PI*2);c.fill()}
}
function renderUI(){const a=store.view(),s=a.session.state,w=canAct(),r=currentReceipt(),c=s.coupon??staged;$('custody').textContent=locs[s.custody];$('identity').textContent=c.id+' · revision '+c.revision+' · 20 × 30 × 1 mm';
 $('door').textContent=s.door;$('carrier').textContent=s.carrier;$('door-control').textContent=s.door==='closed'?'Open door':'Seat door';$('carrier-control').textContent=s.carrier==='inside'?'Extend carrier':'Retract carrier';$('coupon-control').textContent=s.custody==='holder'?'Recover coupon':'Load coupon';$('gauge-control').textContent=s.gauge?'Indicator off':'Indicator on';$('response').value=s.response;
 $('indicator').textContent=s.gauge?'Index '+(s.index/1000).toFixed(3):'Indicator off';$('mode').textContent=s.mode+' · '+s.clock+' abstract ticks · model floor 20';
 $('storage').textContent=modelError?'Inspection only · '+modelError:a.fault?a.fault:contextLost?'Graphics unavailable; last saved state only.':a.writer&&a.healthy?'Exclusive local journal · '+a.session.events.length+'/'+MAX_EVENTS+' accepted events.':'Inspection only · another tab or source/lock unavailable.';
 $('motion').textContent=flight?'Moving exact indexed source parts…':contextLost?'Last saved pose; no live movement.':'Authored pose settled (software only).';
 $('next').textContent=safeTerminal(s)?s.custody==='staged'?'Open and extend the teaching holder.':'Station closed at model equilibrium; export or start a trial.':'Recovery direction: '+recoveryAction(s).toLowerCase()+'.';
 document.querySelectorAll('[data-toggle],[data-action],[data-steps]').forEach(b=>b.disabled=!w);$('response').disabled=!w||s.mode!=='idle'||s.index!==100000;$('coupon-file').disabled=!w||s.custody!=='staged';$('receipt').disabled=!r;$('session-export').disabled=a.raw===null;$('new-run').disabled=!w||!safeTerminal(s);$('repair-box').hidden=!a.canRepair;$('session-file').disabled=!(w&&safeTerminal(s)||a.canRepair&&$('repair').checked&&!flight&&!contextLost);
 $('result').textContent=r?'Completed indexed closed visit and recovery; same coupon, no treatment.':s.custody==='recovered'?'Coupon recovered; no qualifying model excursion receipt.':'No completed custody receipt.';
 $('journal-count').textContent=String(a.session.events.length);$('journal').replaceChildren(...a.session.events.slice(-40).reverse().map(e=>{const li=document.createElement('li');li.textContent=e.seq+' · '+e.command.type.toLowerCase().replaceAll('_',' ')+(e.from.custody!==e.to.custody?' · '+e.from.custody+' → '+e.to.custody:'');return li}));
 document.querySelectorAll('[data-owner]').forEach(el=>el.classList.toggle('active',el.dataset.owner===s.custody));graph();dirty=true;
}
function snap(){if(rig){flight=null;pose=poseOf(T,rig,store.view().session.state);applyPose(T,rig,pose);dirty=true}}
function release(){gesture=null;pointers.clear();store.setWriter(false);if(releaseLease){releaseLease();releaseLease=null}}
function act(command){
 if(!canAct()){status('Input unavailable while moving, read-only or source unavailable.',false);return false}
 const prior=poseOf(T,rig,store.view().session.state),r=store.action(command);
 if(!r.accepted){status(r.reason,false);renderUI();return false}
 const next=poseOf(T,rig,store.view().session.state),changed=prior.axis.some((v,i)=>v!==next.axis[i])||prior.body.distanceTo(next.body)>1e-7;
 try{if(changed&&!reduced.matches){flight={from:prior,to:next,t:performance.now(),duration:['LOAD','RECOVER'].includes(command.type)?550:390,command:command.type};pose=prior}else{pose=next;applyPose(T,rig,pose)}
 status(r.reason+' · journal committed before rendered movement.');renderUI();return true}catch(e){modelError='Accepted state saved; rendered pose failed: '+e.message;store.setHealthy(false);release();flight=null;status(modelError,false);renderUI();return false}
}
function toggle(id){const s=store.view().session.state;
 if(id==='door')return act({type:s.door==='closed'?'OPEN':'CLOSE'});
 if(id==='carrier')return act({type:s.carrier==='inside'?'EXTEND':'RETRACT'});
 if(id==='coupon')return act(s.custody==='holder'?{type:'RECOVER'}:{type:'LOAD',coupon:staged});
 if(id==='gauge')return act({type:'GAUGE',on:!s.gauge});
 if(id==='valve')return act({type:s.mode==='equalizing'?'HOLD':'EQUALIZE'});
 if(id==='power'||id==='rf'||id==='metering'){status('Passive source control · hardware power, RF and gas metering intentionally unavailable.',false);return false}
 return false
}
async function lease(){if(!navigator.locks?.request){status('Web Locks unavailable; inspection only.',false);return}
 try{await navigator.locks.request(STORAGE_KEY,{mode:'exclusive',ifAvailable:true},async lock=>{if(!lock||contextLost||disposed){renderUI();return}store.setWriter(true);snap();renderUI();status(store.view().fault||'Local journal ready. Power and RF remain locked off.',!store.view().fault);await new Promise(r=>releaseLease=r);releaseLease=null;store.setWriter(false);if(!disposed)renderUI()})}catch(e){status('Writer unavailable: '+e.message,false);release();renderUI()}}
function contextLoss(e){e.preventDefault();if(contextLost)return;contextLost=true;flight=null;gesture=null;pointers.clear();const a=store.view(),active=['drawing','equalizing'].includes(a.session.state.mode);let result=null;
 if(active&&a.canWrite)result=store.action({type:'CONTEXT_HOLD'});
 store.setHealthy(false);release();modelError=active&&!a.writer?'Context lost in inspection-only peer; no writer hold attempted.':active?(result?.accepted?'Context lost; logical response held and saved.':'Context lost; hold NOT durably saved; prior raw retained. Reload to inspect.'):'Context lost; saved index retained.';
 status(modelError,false);renderUI()
}
function setTheme(mode){theme=mode;if(mode==='system')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=mode;$('theme').textContent='Theme: '+mode;const dark=isDark();if(scene){scene.background.set(dark?'#302c26':'#d7cebf');floorMat.color.set(dark?'#40382c':'#a79b89')}graph();dirty=true}
$('theme').onclick=()=>setTheme(theme==='system'?'dark':theme==='dark'?'light':'system');media.addEventListener('change',()=>{if(theme==='system')setTheme(theme)});
function selectView(name){if(!rig||!CAMERAS[name])return;viewName=name;const {p,t}=CAMERAS[name];camera.position.set(...p);orbit.target.set(...t);orbit.update();camera.updateMatrixWorld(true);document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===name)));dirty=true}
function resize(){if(!renderer)return;const r=$('viewport').getBoundingClientRect();size={w:Math.max(1,Math.round(r.width-2)),h:Math.max(1,Math.round(r.height-2))};renderer.setSize(size.w,size.h,false);camera.aspect=size.w/size.h;camera.fov=camera.aspect<1.28?2*T.MathUtils.radToDeg(Math.atan(Math.tan(T.MathUtils.degToRad(42/2))*1.28/camera.aspect)):42;camera.updateProjectionMatrix();graph();dirty=true}
const center=o=>new T.Box3().setFromObject(o).getCenter(new T.Vector3());
function project(v){const p=v.clone().project(camera);return {x:(p.x+1)*size.w/2,y:(1-p.y)*size.h/2,visible:p.z>=-1&&p.z<=1&&Math.abs(p.x)<=1&&Math.abs(p.y)<=1}}
let labels=[];
function installLabels(){const defs=[['Door hinge',rig.root.getObjectByName('Hinge stainless hinge pin'),'TL',['chamber']],['Carrier',rig.carrier,'TR',['chamber']],['Coupon',rig.coupon,'BL',['chamber']],['Virtual index',rig.meter,'TL',['meter']],['Gauge rocker',rig.gauge,'BL',['meter']],['RF locked off',rig.rf,'TR',['front']]];
 labels=defs.map(([title,obj,corner,views])=>{const el=document.createElement('span');el.textContent=title;$('labels').append(el);const line=document.createElementNS('http://www.w3.org/2000/svg','line');$('leaders').append(line);return {title,obj,corner,views,el,line};})}
function updateLabels(){for(const l of labels){const p=project(l.title==='Virtual index'&&rig.overlay?rig.overlay.plane.localToWorld(new T.Vector3(-.039,.029,0)):center(l.obj)),show=l.views.includes(viewName)&&p.visible&&(l.title!=='Carrier'||store.view().session.state.door==='open'&&store.view().session.state.carrier==='outside');l.el.hidden=!show;l.line.style.display=show?'':'none';if(!show)continue;const w=l.el.offsetWidth,h=l.el.offsetHeight,x=l.corner.endsWith('R')?size.w-10-w:10,y=l.corner.startsWith('B')?size.h-10-h:10;l.el.style.left=x+'px';l.el.style.top=y+'px';l.line.setAttribute('x1',x+w/2);l.line.setAttribute('y1',y+h/2);l.line.setAttribute('x2',p.x);l.line.setAttribute('y2',p.y)}}
function frame(t){if(disposed)return;requestAnimationFrame(frame);if(!renderer||contextLost||!rig)return;try{if(flight){const u=Math.min(1,(t-flight.t)/flight.duration);pose=mixPose(T,flight.from,flight.to,u,flight.command);applyPose(T,rig,pose);dirty=true;if(u>=1){pose=flight.to;flight=null;applyPose(T,rig,pose);renderUI()}}if(!dirty)return;
 renderer.render(scene,camera);frames++;updateLabels();dirty=false}catch(e){store.setHealthy(false);release();modelError='Rendering failed: '+e.message;status(modelError,false);renderUI()}}
document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>act({type:b.dataset.action}));document.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=()=>toggle(b.dataset.toggle));document.querySelectorAll('[data-steps]').forEach(b=>b.onclick=()=>act({type:'ADVANCE',steps:Number(b.dataset.steps)}));document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>selectView(b.dataset.view));
$('response').onchange=e=>{act({type:'RESPONSE',response:e.target.value});renderUI()};$('example').onclick=()=>save('03-12-example-coupon.json',DEFAULT_COUPON);$('receipt').onclick=()=>{const r=currentReceipt();if(r)save('03-12-inert-receipt.json',r)};$('session-export').onclick=()=>{const a=store.view();if(a.raw!==null)save('03-12-cold-session.json',a.raw)};$('new-run').onclick=()=>act({type:'RESET',runId:'COLD-'+crypto.randomUUID()});$('repair').onchange=renderUI;
$('coupon-file').onchange=async e=>{const f=e.target.files?.[0],a=store.capture();e.target.value='';if(!f)return;try{if(!canAct()||a.session.state.custody!=='staged'||f.size>30000)throw Error('Identity input unavailable or too large.');const c=validateCoupon(JSON.parse(await f.text()));if(!store.current(a)||!canAct()||a.session.state.custody!=='staged')throw Error('Identity selection became stale.');staged=c;status('Staged compatible identity; source body unchanged.');renderUI()}catch(e){status(e.message,false)}};
$('session-file').onchange=async e=>{const f=e.target.files?.[0],a=store.capture(),repair=$('repair').checked&&a.canRepair;e.target.value='';if(!f)return;if(f.size>MAX_RAW*4||flight||contextLost){status('Session import unavailable or oversized.',false);return}const r=await store.importWithAuthority(a,()=>f.text(),repair);if(r.accepted){$('repair').checked=false;snap();status('Exact indexed journal restored.')}else status(r.reason,false);renderUI()};
addEventListener('storage',e=>{if(e.key===STORAGE_KEY&&!store.view().writer){store.read();snap();renderUI()}});addEventListener('pagehide',()=>{disposed=true;store.setHealthy(false);release()});addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
const canvas=$('model');canvas.addEventListener('webglcontextlost',contextLoss);canvas.addEventListener('webglcontextrestored',()=>{contextLost=false;store.setHealthy(false);modelError+=' · context restored for inspection only; reload to reacquire writer.';snap();renderUI();dirty=true});
store.read();renderUI();
async function start(){try{
 rig=await loadRig(T,await originalBuffer(new URL('../index.html',import.meta.url)));renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
 scene=new T.Scene();scene.background=new T.Color();camera=new T.PerspectiveCamera(42,1,.002,8);orbit=new OrbitControls(camera,canvas);orbit.minDistance=.08;orbit.maxDistance=3;orbit.enableDamping=false;orbit.addEventListener('change',()=>dirty=true);scene.add(new T.HemisphereLight('#fff5e4','#8b8278',2.9));
 for(const [p,i]of [[[.5,1,.8],2.9],[[-.8,.6,-.3],2.2],[[.2,.4,-.7],1.2]]){const l=new T.DirectionalLight('#fff8f0',i);l.position.set(...p);scene.add(l)}scene.add(rig.root);
 floorMat=new T.MeshStandardMaterial({color:'#a79b89',roughness:.8});const floor=new T.Mesh(new T.PlaneGeometry(8,8),floorMat);floor.rotation.x=-Math.PI/2;floor.position.y=-.001;scene.add(floor);
 installLabels();setTheme('system');snap();resize();new ResizeObserver(resize).observe($('viewport'));new ResizeObserver(graph).observe($('trace'));selectView('whole');
 const ray=new T.Raycaster(),p=new T.Vector2();ray.params.Line.threshold=.0003;
 canvas.addEventListener('pointerdown',e=>{if(!e.isTrusted)return;pointers.add(e.pointerId);gesture=pointers.size===1?{id:e.pointerId,x:e.clientX,y:e.clientY,epoch:store.view().epoch}:null});
 canvas.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);gesture=null});
 canvas.addEventListener('pointerup',e=>{pointers.delete(e.pointerId);const g=gesture;gesture=null;if(!e.isTrusted||!g||pointers.size||g.id!==e.pointerId||Math.hypot(e.clientX-g.x,e.clientY-g.y)>6||!canAct()||g.epoch!==store.view().epoch)return;const b=canvas.getBoundingClientRect();p.set((e.clientX-b.left)*2/b.width-1,1-(e.clientY-b.top)*2/b.height);ray.setFromCamera(p,camera);
 const hits=ray.intersectObject(rig.root,true);let hit=null,action=null;for(const h of hits){if(h.object.material?.transparent&&h.object.material?.opacity<.4)continue;const visible=(()=>{for(let n=h.object;n;n=n.parent){if(!n.visible)return false;if(n===rig.root)return true}return false})();if(!visible)continue;hit=h;action=nodeAction(h.object,rig.root);break}
 lastHit={name:hit?.object.name??null,action};if(action)toggle(action)});
 $('loading').hidden=true;store.setHealthy(true);renderUI();lease();requestAnimationFrame(frame)
 }catch(e){modelError='Source or graphics unavailable: '+e.message;$('loading').textContent=modelError;store.setHealthy(false);release();status(modelError,false);renderUI()}}
window.harrickCurrentAudit=()=>{const a=store.view(),s={state:a.session.state,events:a.session.events,raw:a.raw,writer:a.writer,canWrite:canAct(),corrupt:a.corrupt,contextLost,flight:!!flight,frames,lastHit,source:rig?.hash??null,triangles:rig?.triangles??null,nodes:rig?.nodes.map(n=>n.name)??null,physicalQuest:false,operationQualified:false};if(rig&&camera){s.scene={camera:camera.position.toArray(),coupon:rig.coupon.position.toArray(),carrier:rig.carrier.position.toArray(),doorQ:rig.door.quaternion.toArray(),valveQ:rig.valve.quaternion.toArray(),gaugeQ:rig.gauge.quaternion.toArray(),background:scene.background.getHexString(),floor:floorMat.color.getHexString(),points:Object.fromEntries([rig.door,rig.carrier,rig.coupon,rig.valve,rig.gauge,rig.power,rig.rf,...['Viewport retaining ring','Coated viewing glass | no emissive plasma','Cradle edge 21','Isolate-vent lever'].map(n=>rig.root.getObjectByName(n))].map(o=>[o.name,project(center(o))])),fascia:fasciaEvidence(T,rig,camera,size),labels:labels.filter(l=>!l.el.hidden).map(l=>({name:l.title,rect:l.el.getBoundingClientRect().toJSON()}))}}return JSON.parse(JSON.stringify(s))};
start();
