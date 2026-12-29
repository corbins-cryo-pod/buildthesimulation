import * as T from 'three';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {newSession,step,restore,serialized,reading,displayMenu,SAMPLE,LIMIT,opticalReceipt,importWithAuthority} from './state.mjs';
import {loadRig,updateRig,drawLCD,nodeAction,SOURCE_SHA} from './rig.mjs';
const $=id=>document.getElementById(id),KEY='bts.instrument.11-05.optical.v1',LOCK=KEY;
let session=newSession(),writer=false,healthy=false,released=false,releaseLock=null,leaseActive=false,raw=null,token={},fault='',rig=null,renderer=null,scene=null,camera=null,orbit=null,dirty=true,gesture=null,frames=0,lastAction=null,lastHit=null,view='whole',unloaded=false,storageFault=false,graphLabelCssPx=0;
const format=n=>typeof n==='number'?Number(n.toPrecision(6)).toString():'—';
function status(message,accepted=true){$('status').textContent=message;$('status').dataset.ok=String(accepted)}
function invalidate(){token={};gesture=null}
function guard(){return writer&&healthy&&!released&&!fault?token:null}
function refreshStorage(){
 $('storage').textContent=fault?'Read-only: '+fault:!healthy?'Read-only until the exact 3D source and graphics context are ready.':writer?'Exclusive local session · '+session.events.length+' / '+LIMIT.maxEvents+' journal events.':'Read-only inspection · another tab owns the station or Web Locks unavailable.';
 for(const b of document.querySelectorAll('[data-action],#optical-file,#session-file,#blank'))b.disabled=!guard();
 $('capture-export').disabled=session.state.captures.length===0;$('raw-export').disabled=raw===null;$('repair').disabled=!(writer&&healthy&&storageFault&&raw!==null&&!released);
}
function commit(next){
 if(!guard()){status('Input locked in this session.',false);return false}
 let encoded;try{const before=localStorage.getItem(KEY);if(before!==raw){fault='Stored session changed independently; reload to inspect it.';invalidate();refreshStorage();return false}
 encoded=serialized(next);localStorage.setItem(KEY,encoded)
 }catch(e){status('Save failed; existing session retained. '+e.message,false);fault='Persistence unavailable.';invalidate();refreshStorage();return false}
 raw=encoded;session=next;invalidate();
 try{render()}catch(e){healthy=false;fault='Session saved; display update failed: '+e.message;invalidate();refreshStorage()}
 return true
}
function act(type,payload={}){
 if(!guard()){status('Station is read-only.',false);return false}
 const result=step(session,{type,...payload});if(!result.committed){status(result.reason,false);return false}
 if(!commit(result.session))return false;
 lastAction={type,accepted:result.accepted};status(fault?'Saved event; '+fault:result.accepted?'Accepted: '+type:result.reason,result.accepted&&!fault);return result.accepted
}
function saveFile(name,value){
 const url=URL.createObjectURL(new Blob([typeof value==='string'?value:JSON.stringify(value,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function recover(){
 try{raw=localStorage.getItem(KEY);session=raw===null?newSession():restore(raw);if(storageFault)fault='';storageFault=false;invalidate();render();return true}
 catch(e){storageFault=true;fault='Saved bytes were retained, but replay failed: '+e.message;invalidate();refreshStorage();status(fault,false);return false}
}
function startLease(){
 if(!navigator.locks?.request){fault='Web Locks unavailable; use read-only inspection.';refreshStorage();return}
 navigator.locks.request(LOCK,{mode:'exclusive',ifAvailable:true},async lock=>{
 if(!lock||released)return;
 writer=true;leaseActive=true;invalidate();recover();refreshStorage();
 await new Promise(r=>releaseLock=r);
 writer=false;leaseActive=false;releaseLock=null;invalidate();refreshStorage();
 }).catch(e=>{fault='Cannot acquire exclusive writer: '+e.message;refreshStorage()})
}
function getTheme(){return matchMedia('(prefers-color-scheme:dark)').matches}
function graph(){
 const c=$('spectrum'),g=c.getContext('2d'),s=session.state,sp=s.input.spectrum,x=sp.wavelength_nm,y=sp.density_mW_per_nm,style=getComputedStyle(document.documentElement),ink=style.getPropertyValue('--ink'),panel=style.getPropertyValue('--panel'),line=style.getPropertyValue('--line'),accent=style.getPropertyValue('--accent'),max=Math.max(...y)||1,ratio=(c.clientWidth||640)/640,font=Math.max(15,13/ratio),left=Math.max(56,48/ratio),right=640-Math.max(29,20/ratio),top=34+Math.max(0,font-15),bottom=250-Math.max(43,29/ratio),xx=n=>left+(n-440)/60*(right-left),yy=n=>bottom-n/max*(bottom-top);
 graphLabelCssPx=font*ratio;g.fillStyle=panel;g.fillRect(0,0,c.width,c.height);g.fillStyle=ink;g.font=font+'px BTSCentury, Georgia';g.fillText('mW/nm',8,font+4);
 const divisions=ratio<.7?3:4;
 for(let j=0;j<=divisions;j++){const val=max*j/divisions,q=yy(val);g.strokeStyle=line;g.beginPath();g.moveTo(left,q);g.lineTo(right,q);g.stroke();g.fillStyle=ink;g.fillText(Number(val.toPrecision(3)).toString(),5,q+font*.3,left-10)}
 for(let v=440;v<=500;v+=ratio<.7?20:10){g.textAlign='center';g.fillText(String(v),xx(v),bottom+font+5)}g.textAlign='right';g.fillText('nm',636,247);g.textAlign='left';
 g.beginPath();g.moveTo(xx(x[0]),yy(0));x.forEach((v,i)=>g.lineTo(xx(v),yy(y[i])));g.lineTo(xx(x.at(-1)),yy(0));g.closePath();g.globalAlpha=.19;g.fillStyle=accent;g.fill();g.globalAlpha=1;
 g.beginPath();x.forEach((v,i)=>i?g.lineTo(xx(v),yy(y[i])):g.moveTo(xx(v),yy(y[i])));g.strokeStyle=ink;g.lineWidth=2.5;g.stroke();g.lineWidth=1;
 g.setLineDash([7,4]);g.strokeStyle=accent;g.beginPath();g.moveTo(xx(s.lambda),top);g.lineTo(xx(s.lambda),bottom);g.stroke();g.setLineDash([]);
}
function tabular(rows){$('quantities').replaceChildren(...rows.map(([label,value])=>{const tr=document.createElement('tr'),th=document.createElement('th'),td=document.createElement('td');th.scope='row';th.textContent=label;td.textContent=value;tr.append(th,td);return tr}))}
function render(){
 const s=session.state,r=reading(s),menu=displayMenu(s);
 const labels={power:s.power?'Power off':'Power on',db9:s.db9?'Unseat DB9':'Seat DB9',fiber:s.fiber?'Unseat optical SMA':'Seat optical SMA',cover:s.cover?'Remove dark shield':'Attach dark shield'};
 for(const [type,label] of Object.entries(labels)){const b=document.querySelector('[data-action="'+type+'"]');b.textContent=label;b.setAttribute('aria-pressed',String(s[type]))}
 for(const type of ['delta','backlight'])document.querySelector('[data-action="'+type+'"]').setAttribute('aria-pressed',String(type==='delta'?!!s.relative:s.backlight));
 $('reading-label').textContent=r.status;$('reading').textContent=r.valid?(r.value===null?'Undefined logarithm':format(r.value)+' '+r.unit):'—';
 $('reading-info').textContent='Correction '+s.lambda+' nm · '+(s.relative?'relative reference active':'absolute')+' · '+(s.range==='auto'?'auto teaching range':s.range+' mA range');
 $('reading-aux').textContent=r.valid?'Input '+format(r.power_mW)+' mW · ideal current '+format(r.current_mA)+' mA':'No valid indication. Check power, sensor and optical path.';
 $('soft-menu').replaceChildren(...menu.options.map((v,i)=>{const n=document.createElement('span');n.textContent=String(v);if(i===menu.focus)n.className='focus';return n}));
 $('sample').textContent=s.input.sampleId+' · source revision '+s.input.revision+' · receiver plane '+format(s.input.outputPower_mW)+' mW';
 tabular([['Connection custody',(s.db9?'DB9 seated':'DB9 free')+' / '+(s.fiber?'SMA seated':s.cover?'shield seated':'SMA free')],['Receiver input',r.valid?format(r.power_mW)+' mW':'—'],['Photo current',r.valid?format(r.photo_mA)+' mA':'—'],['Dark offset (authored)','2 nA'],['Zero correction',format(s.zero_mA*1e6)+' nA'],['Absolute ideal power',r.valid?format(r.absolute_mW)+' mW':'—'],['Range fraction',r.valid?format(r.rangeFraction*100)+'%':'—'],['Recorded min / max',s.min===null?'—':format(s.min)+' / '+format(s.max)+' mW'],['Calibration','None · calculated only']]);
 $('event-count').textContent=session.events.length+' events · '+s.captures.length+' recorded indications';
 $('journal').replaceChildren(...session.events.slice(-16).reverse().map(e=>{const li=document.createElement('li');li.textContent=e.action.type+(e.accepted?' · accepted':' · refused: '+e.reason);return li}));
 graph();refreshStorage();
 if(rig){try{updateRig(rig,s);drawLCD(rig,s,r,menu);dirty=true}catch(e){healthy=false;fault='Geometry update failed: '+e.message;invalidate();refreshStorage();status(fault,false)}}
}
for(const b of document.querySelectorAll('[data-action]'))b.addEventListener('click',()=>act(b.dataset.action));
$('sample-export').onclick=()=>saveFile('11-07-example-receipt.json',SAMPLE);
$('capture-export').onclick=()=>saveFile('11-05-virtual-indications.json',{schema:'bts.pm100d.ideal-indications.v1',stationId:'11-05',calibrated:false,measured:false,indications:session.state.captures});
$('session-export').onclick=()=>saveFile('11-05-session.json',serialized(session));
$('raw-export').onclick=()=>{if(raw!==null)saveFile('11-05-stored-raw.json',raw)};
$('repair').onclick=()=>{if(!($('replace').checked&&writer&&healthy&&storageFault&&raw!==null&&!released))return status('Explicit replacement and exclusive writer required.',false);try{if(localStorage.getItem(KEY)!==raw)throw Error('Stored bytes changed; reload first.');const replacement=newSession(),encoded=serialized(replacement);localStorage.setItem(KEY,encoded);raw=encoded;session=replacement;storageFault=false;fault='';invalidate();$('replace').checked=false;render();status('Corrupt session deliberately replaced. Keep the raw export if recovery is needed.')}catch(e){status('Recovery failed; stored bytes retained. '+e.message,false)}};
$('replace').onchange=()=>invalidate();
$('blank').onclick=()=>{if(!$('replace').checked)return status('Check the explicit replacement box first.',false);if(commit(newSession())){$('replace').checked=false;status('New blank local session. Exported files remain independent.')}};
$('optical-file').onchange=async e=>{const f=e.target.files[0],authority=guard();e.target.value='';if(!f||!authority)return;try{if(f.size>LIMIT.maxText)throw Error('Receipt too large.');const content=await f.text();if(guard()!==authority)throw Error('Session changed during file read; receipt not applied.');const receipt=opticalReceipt(content);if(guard()!==authority)throw Error('Session changed; receipt not applied.');act('input',{receipt})}catch(err){status(err.message,false)}};
$('session-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(!$('replace').checked)throw Error('Check the explicit replacement box before choosing a session.');if(f.size>LIMIT.maxText)throw Error('Session file too large.');const replaced=await importWithAuthority(f,()=> $('replace').checked?guard():null,commit);if(replaced){$('replace').checked=false;status('Replay verified; imported session saved.')}}catch(err){status(err.message,false)}};
function setView(k){
 if(!rig||!camera)return;view=k;rig.named.Teaching_plinth.visible=k!=='rear';const targets={
 whole:[[0,.015,0],[-.12,.31,.31]],console:[[-.026,.039,.002],[0,.24,.012]],port:[[-.109,.019,.007],[-.150,.017,.002]],sensor:[[.102,.035,.015],[.055,.075,.10]],rear:[[-.018,.014,-.003],[.08,-.22,-.16]]
 };const [a,b]=targets[k]||targets.whole;const center=new T.Vector3(...a),offset=new T.Vector3(...b);if(k==='whole'&&camera.aspect<1.25)offset.multiplyScalar(1.32);orbit.target.copy(center);camera.position.copy(center).add(offset);orbit.update();dirty=true;
 document.querySelectorAll('[data-view]').forEach(q=>q.setAttribute('aria-pressed',String(q.dataset.view===k)))
}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>setView(b.dataset.view);
function renderTheme(){if(scene){scene.background.set(getTheme()?'#302d28':'#e3d8c5');dirty=true}graph()}
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',renderTheme);
window.addEventListener('storage',e=>{if(e.key===KEY){invalidate();if(!writer)recover();else{fault='Unexpected external storage modification. Reload to inspect.';refreshStorage()}}});
window.addEventListener('pagehide',()=>{released=true;unloaded=true;invalidate();releaseLock?.()});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
function sourceProblem(message){healthy=false;fault=message;invalidate();$('render-state').textContent='Unavailable';status(message,false);refreshStorage()}
function diagnostic(){const s=session.state;const points={};if(rig&&camera){for(const k of ['Key_Lambda','Key_OK','Key_Up','Key_Down','Key_Left','Key_Right','Key_Delta','Key_Backlight','Power_slider','Plug_DB9','Plug_Fiber','Port_DB9','Port_Fiber','Analog_SMA_OUT_electrical']){const o=rig.named[k],p=new T.Box3().setFromObject(o).getCenter(new T.Vector3()).project(camera),r=$('model').getBoundingClientRect();points[k]=[(p.x+1)*r.width/2+r.left,(1-p.y)*r.height/2+r.top]}}
 return {state:JSON.parse(JSON.stringify(s)),events:session.events.length,healthy,writer,leaseActive,frames,view,lastAction,lastHit,graphLabelCssPx,sourceSha:rig?SOURCE_SHA:null,points,background:scene?.background?.getHexString(),cableLengths:rig?{...rig.lengths}:null,poses:rig?Object.fromEntries(Object.entries(rig.plugs).map(([k,p])=>[k,p.p.position.toArray()])):null,coverVisible:rig?.cap.visible??false,rawSaved:raw!==null}}
Object.defineProperty(window,'__pm100dInspection',{value:diagnostic,writable:false});
async function model(){
 const canvas=$('model');renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.14;
 scene=new T.Scene();scene.background=new T.Color(getTheme()?'#302d28':'#e3d8c5');camera=new T.PerspectiveCamera(40,1,.0005,5);orbit=new OrbitControls(camera,canvas);orbit.minDistance=.035;orbit.maxDistance=1.2;orbit.enableDamping=false;orbit.addEventListener('change',()=>{dirty=true});
 scene.add(new T.HemisphereLight('#fff6de','#716958',2.1));for(const [p,i,c] of [[[-.25,.55,.5],2.5,'#fff0d9'],[[.5,.4,-.3],2,'#f7f2e8']]){const l=new T.DirectionalLight(c,i);l.position.set(...p);scene.add(l)}
 const loading=await fetch('./instrument.glb');if(!loading.ok)throw Error('Archive HTTP '+loading.status);rig=await loadRig(T,await loading.arrayBuffer());scene.add(rig.root);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();healthy=false;invalidate();$('render-state').textContent='Context lost';status('Graphics context lost. Input locked; saved session retained.',false);refreshStorage()});
 canvas.addEventListener('webglcontextrestored',()=>{if(unloaded||(fault&&!storageFault))return;dirty=true;try{renderer.render(scene,camera);if(renderer.getContext().isContextLost())throw Error('Context remains lost');frames++;healthy=true;invalidate();$('render-state').textContent='Exact donor · restored';status('Graphics restored; original journal retained.');refreshStorage()}catch(e){sourceProblem('Graphics restoration failed: '+e.message)}});
 new ResizeObserver(()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true}}).observe(canvas);
 setView('whole');render();
 renderer.render(scene,camera);if(renderer.getContext().isContextLost())throw Error('Initial graphics context unavailable.');frames++;healthy=true;$('render-state').textContent='Exact donor · 228 nodes';invalidate();refreshStorage();
 canvas.addEventListener('pointerdown',e=>{gesture=e.isPrimary&&e.button===0?{id:e.pointerId,x:e.clientX,y:e.clientY,authority:guard()}:null});
 canvas.addEventListener('pointercancel',()=>gesture=null);
 canvas.addEventListener('pointerup',e=>{const g=gesture;gesture=null;if(!g||g.id!==e.pointerId||g.authority!==guard()||!g.authority||Math.hypot(e.clientX-g.x,e.clientY-g.y)>5)return;const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);scene.updateMatrixWorld(true);const hit=ray.intersectObject(rig.root,true).find(h=>{for(let n=h.object;n;n=n.parent)if(!n.visible)return false;return true});if(!hit){lastHit=null;return}const action=nodeAction(hit.object,rig.root);lastHit={name:hit.object.name,action};if(action)act(action)});
 const tick=()=>{if(unloaded)return;requestAnimationFrame(tick);if(dirty&&healthy&&!renderer.getContext().isContextLost()){try{renderer.render(scene,camera);frames++;dirty=false}catch(e){sourceProblem('Render failed: '+e.message)}}};requestAnimationFrame(tick)
}
recover();render();startLease();model().catch(e=>sourceProblem('Exact 3D source failed: '+e.message));
document.fonts?.ready.then(()=>graph());new ResizeObserver(graph).observe($('spectrum'));
