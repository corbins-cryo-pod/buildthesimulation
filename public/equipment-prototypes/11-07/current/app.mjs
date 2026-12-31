import * as T from 'three';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {createRig,loadOriginal} from './rig.mjs';
import {KEY,EXAMPLE,base,session,parse,serialize,current_uA,spectra,area,LIMIT} from './state.mjs';
const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)];
const canvas=$('model'),media=matchMedia('(prefers-color-scheme:dark)');
let lease=false,release=null,epoch=0,engine,currentRig,renderer,scene,camera,controls,ready=false,lost=false,failed=false,frame=0;
const names={dc:'DC boundary',electrical:'M8 LED lead',source:'Source SMA',receiver:'Receiver SMA',mod:'BNC input'};
for(const [key,name] of Object.entries(names)){let b=document.createElement('button');b.dataset.connector=key;b.textContent=name;$('connections').append(b)}
const status=(msg,error=false)=>{$('status').textContent=msg;$('status').dataset.error=String(error)};
const read=()=>localStorage.getItem(KEY);
const authority=()=>lease&&ready&&!failed;
function create(raw){return session({raw,write:text=>{if(!lease||read()!==engine.view().raw)throw Error('Stored session changed; reload for inspection.');localStorage.setItem(KEY,text)},authority})}
function download(name,text){const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function guard(){
 if(renderer?.getContext().isContextLost()&&!lost)lose();
 if(!authority()||lost||engine?.view().readOnly)throw Error('No active safe write authority. Inspect/export only.');
}
function dispatch(a,v=null){try{guard();engine.dispatch(a,v);status('Recorded '+a+'.');refresh()}catch(e){status(e.message,true);refresh()}}
function lose(){if(lost)return;lost=true;epoch++;if(engine&&lease&&ready&&!failed)engine.lose();status(engine?.view().snapshot.hold?'Graphics context lost. Durable hold recorded.':'Graphics context lost. Hold not persisted; inspection only.',true);refresh()}
function refresh(){
 const view=engine?.view(),s=view?.snapshot??base(),p=s.last,active=authority()&&!lost&&!view?.readOnly;
 $('storage').textContent=view?.readOnly?'Stored bytes invalid or recovery failed — inspection only; export raw.':lease?(ready&&!lost?'Exclusive local writer · replayed revision '+s.revision:'Exclusive writer awaiting graphics / recovery.'): 'Inspection only — no exclusive writer.';
 for(const b of all('[data-connector]')){const k=b.dataset.connector;b.textContent=(s.connections[k]?'Release ':'Seat ')+names[k];b.setAttribute('aria-pressed',String(s.connections[k]));b.disabled=!active||s.hold}
 for(const b of all('[data-mode]')){b.setAttribute('aria-pressed',String(s.mode===b.dataset.mode));b.disabled=!active||s.hold}
 for(const b of all('[data-cmd],[data-apply],#apply-sample,#example-sample'))b.disabled=!active||s.hold;
 for(const k of ['knob','limit','mod','tau'])if(document.activeElement!==$(k))$(k).value=k==='knob'?(s.knob??0):s[{limit:'limit_mA',mod:'mod_mV',tau:'tauPct'}[k]];
 $('mode-label').textContent=(view?.readOnly||lost?'SAVED SNAPSHOT · ':'')+(s.hold?'HELD':s.knob===null?'OFF':s.mode+' · VIRTUAL COMMAND');
 $('current').textContent=(s.knob===null?'Off':(current_uA(s)/1000).toFixed(2)+' mA*');
 $('reading').textContent=p?(view?.readOnly||lost?'Stored teaching receiver: ':'Teaching receiver: ')+p.outputPower_mW.toPrecision(6)+' mW*':'No recorded optical reading';
 $('receipt-export').disabled=!p;
 $('recover').disabled=!active||!s.hold;
 $('blank').disabled=!active;
 $('session-file').disabled=!active;
 const sp=spectra(s);
 const rows=[['Source identity',s.sample.sampleId+' · r'+s.sample.revision],['Authored reference integral',area(s.sample.wavelength_nm,s.sample.density_mW_per_nm).toPrecision(6)+' mW*'],['Commanded source integral',area(sp.wavelength_nm,sp.density_mW_per_nm).toPrecision(6)+' mW*'],['Receiver transmission',s.tauPct+'%*'],['Recorded transfer revision',p?.revision??'—'],['Recorded power',p?p.outputPower_W.toPrecision(6)+' W*':'—'],['Exposure qualification','None']];
 $('quantities').replaceChildren(...rows.map(([k,v])=>{const tr=document.createElement('tr');for(const [tag,text] of [['th',k],['td',String(v)]]){const cell=document.createElement(tag);cell.textContent=text;tr.append(cell)}return tr}));
 $('event-count').textContent=(view?.events.length??0)+' / '+LIMIT.events+' journal entries';
 $('journal').replaceChildren(...(view?.events??[]).map((e,i)=>{let li=document.createElement('li');li.textContent='r'+(i+1)+' · '+e.action+(e.action==='sample'?' · '+e.value.sampleId:e.value===null?'':' · '+JSON.stringify(e.value));return li}));
 if(currentRig&&!lost){try{currentRig.update(s);const l=currentRig.cableLengths();$('render-state').textContent='Original authored geometry · exact source hash verified · cable centerlines '+(l.electrical*1000).toFixed(2)+' / '+(l.fiber*1000).toFixed(2)+' mm*'}catch(e){failed=true;status('Rig unavailable: '+e.message,true)}}
 draw(sp,p);invalidate();
}
function draw(sp,p){
 const c=$('spectrum'),box=c.getBoundingClientRect(),w=Math.max(280,box.width-2),h=Math.max(150,box.height-2),dpr=Math.min(devicePixelRatio,2);c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);const ctx=c.getContext('2d');ctx.scale(dpr,dpr);const styles=getComputedStyle(document.documentElement);
 const color=k=>styles.getPropertyValue(k).trim();
 ctx.fillStyle=color('--panel');ctx.fillRect(0,0,w,h);ctx.strokeStyle=color('--line');ctx.fillStyle=color('--ink');ctx.font='12px Georgia';
 const ref=engine?.view().snapshot.sample??EXAMPLE,top=Math.max(.01,...ref.density_mW_per_nm,...sp.density_mW_per_nm);
 const x=n=>59+(n-440)/60*(w-78),y=v=>h-42-v/top*(h-67);
 for(let i=0;i<=4;i++){let v=top*i/4;ctx.beginPath();ctx.moveTo(59,y(v));ctx.lineTo(w-19,y(v));ctx.stroke();ctx.fillText(v.toPrecision(2),6,y(v)+4)}
 for(let n=440;n<=500;n+=(w<400?20:10)){ctx.fillText(String(n),x(n)-11,h-23)}
 ctx.fillText('mW/nm',6,16);ctx.fillText('nm',w-27,h-7);
 const path=(s,dash,col)=>{ctx.beginPath();ctx.setLineDash(dash);ctx.strokeStyle=col;ctx.lineWidth=2.5;s.wavelength_nm.forEach((n,i)=>i?ctx.lineTo(x(n),y(s.density_mW_per_nm[i])):ctx.moveTo(x(n),y(s.density_mW_per_nm[i])));ctx.stroke();ctx.setLineDash([])};
 path(sp,[],color('--ink'));if(p)path(p.spectrum,[8,5],color('--accent'));
}
function invalidate(){if(!frame&&renderer&&ready&&!lost)frame=requestAnimationFrame(()=>{frame=0;if(renderer.getContext().isContextLost()){lose();return}renderer.render(scene,camera)})}
const views={whole:[[.25,.27,.34],[-.03,.022,.025]],panel:[[-.087,.16,-.018],[-.087,.034,0]],ports:[[-.055,.085,.145],[-.06,.018,.034]],limit:[[-.085,.063,-.13],[-.087,.025,-.025]],head:[[.044,.075,.15],[.022,.014,.025]]};
function cameraView(k){const a=views[k];camera.position.set(...a[0]);controls.target.set(...a[1]);controls.update();invalidate()}
function applyTheme(){if(!scene)return;scene.background=new T.Color(media.matches?'#25231f':'#e2d3bd');scene.getObjectByName('Workbench').material.color.set(media.matches?'#544c40':'#b6a994');refresh()}
function hitAction(a){const s=engine?.view().snapshot??base();if(!a)return;if(a.type==='connect')dispatch('connect',{name:a.name,seated:!s.connections[a.name]});else if(a.type==='knob')dispatch('knob',s.knob===null?0:s.knob===100?null:Math.min(100,s.knob+10));else if(a.type==='mode')dispatch('mode',({CW:'TRIG',TRIG:'MOD',MOD:'CW'})[s.mode]);else if(a.type==='limit')dispatch('limit',s.limit_mA===1000?200:Math.min(1000,s.limit_mA+200))}
async function initialize(){
 try{
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.3;
  scene=new T.Scene();camera=new T.PerspectiveCamera(39,1,.001,3);
  controls=new OrbitControls(camera,canvas);controls.minDistance=.035;controls.maxDistance=.9;controls.maxPolarAngle=Math.PI*.49;controls.addEventListener('change',invalidate);
  scene.add(new T.HemisphereLight(0xfff8e9,0x8f8170,2.6));for(const [xyz,p] of [[[.1,.35,.25],3.3],[[-.25,.24,-.1],2.3]]){let l=new T.DirectionalLight(0xffffff,p);l.position.set(...xyz);scene.add(l)}
  const bench=new T.Mesh(new T.BoxGeometry(.55,.008,.4),new T.MeshStandardMaterial({color:0xb6a994,roughness:.83}));bench.name='Workbench';bench.position.set(-.015,-.008,.02);scene.add(bench);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lose()});canvas.addEventListener('webglcontextrestored',()=>{lost=false;epoch++;status(engine?.view().readOnly?'Graphics restored; no durable hold recorded. Inspection only.':'Graphics restored. Recover persisted hold before continuing.',!!engine?.view().readOnly);refresh()});
  const gltf=await loadOriginal(T);currentRig=createRig(T,gltf);scene.add(currentRig.root);
  function size(){const r=canvas.getBoundingClientRect();renderer.setSize(Math.max(1,r.width),Math.max(1,r.height),false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();invalidate()}
  new ResizeObserver(size).observe(canvas);size();cameraView('whole');ready=true;$('render-state').textContent='Original authored geometry · exact source hash verified';
  let pointer=null;canvas.addEventListener('pointerdown',e=>{pointer=e.isPrimary?[e.clientX,e.clientY]:null});canvas.addEventListener('pointercancel',()=>pointer=null);canvas.addEventListener('pointerup',e=>{if(!pointer||Math.hypot(e.clientX-pointer[0],e.clientY-pointer[1])>5){pointer=null;return}pointer=null;const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);hitAction(currentRig.pick(ray))});
  media.addEventListener('change',applyTheme);applyTheme();
 }catch(e){failed=true;$('render-state').textContent='Model unavailable — '+e.message;status('Inspection only: original geometry failed.',true);refresh()}
}
for(const b of all('[data-view]'))b.onclick=()=>camera&&cameraView(b.dataset.view);
for(const b of all('[data-connector]'))b.onclick=()=>{const k=b.dataset.connector;dispatch('connect',{name:k,seated:!engine.view().snapshot.connections[k]})};
for(const b of all('[data-mode]'))b.onclick=()=>dispatch('mode',b.dataset.mode);
for(const b of all('[data-cmd]'))b.onclick=()=>b.dataset.cmd==='off'?dispatch('knob',null):b.dataset.cmd==='on'?dispatch('knob',0):dispatch(b.dataset.cmd);
for(const b of all('[data-apply]'))b.onclick=()=>dispatch(b.dataset.apply,$(b.dataset.apply).valueAsNumber);
$('apply-sample').onclick=()=>{try{if($('sample').value.length>LIMIT.text)throw Error('Source too large.');dispatch('sample',JSON.parse($('sample').value))}catch(e){status(e.message,true)}};
$('example-sample').onclick=()=>{$('sample').value=JSON.stringify(EXAMPLE,null,2);dispatch('sample',EXAMPLE)};
$('sample').value=JSON.stringify(EXAMPLE,null,2);
$('recover').onclick=()=>dispatch('recover');
$('receipt-export').onclick=()=>{const p=engine?.view().snapshot.last;if(p)download('11-07-optical-transfer.json',JSON.stringify(p,null,2))};
$('session-export').onclick=()=>download('11-07-session.json',engine?.export()??serialize([]));
$('raw-export').onclick=()=>download('11-07-raw.json',engine?.view().raw??'');
$('blank').onclick=()=>{try{guard();if(!$('replace').checked)throw Error('Confirm replacement first.');engine.import(serialize([]),engine.view().raw);epoch++;$('replace').checked=false;status('Blank session saved.');refresh()}catch(e){status(e.message,true)}};
$('session-file').onchange=async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;try{guard();if(!$('replace').checked)throw Error('Confirm replacement first.');if(file.size>LIMIT.text)throw Error('Session too large.');const ticket=engine.view().raw,stamp=epoch,text=await file.text();guard();if(epoch!==stamp||!$('replace').checked)throw Error('Stale import cancelled.');engine.import(text,ticket);epoch++;$('replace').checked=false;status('Session replayed and saved.');refresh()}catch(err){status(err.message,true)}};
try{engine=create(read())}catch(e){failed=true;engine=session({raw:null,write:()=>{throw Error('Storage unavailable.')}});status('Storage unavailable.',true)}
if(navigator.locks&&!failed)navigator.locks.request(KEY,{ifAvailable:true},async lock=>{if(!lock){refresh();return}lease=true;epoch++;try{engine=create(read());refresh();await new Promise(r=>release=r)}finally{lease=false;epoch++;refresh()}}).catch(e=>status(e.message,true));
window.addEventListener('pagehide',()=>{lease=false;epoch++;release?.();release=null});
window.addEventListener('storage',e=>{if(e.key===KEY&&!lease){engine=create(e.newValue);refresh()}});
new ResizeObserver(()=>{const s=engine?.view().snapshot??base();draw(spectra(s),s.last)}).observe($('spectrum'));
refresh();initialize();
