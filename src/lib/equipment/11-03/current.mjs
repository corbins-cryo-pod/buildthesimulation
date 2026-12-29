import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {initial,reduce,decode,encode} from '../../../../public/equipment/11-03/current/logic.mjs';
const $=id=>document.getElementById('otg-'+id), key='bts.instrument.11-03.virtual.v1';
let state=initial(),renderer,scene,camera,controls,model,overlays,positions=[];
let writer=false,release,sourceReady=false,sourceFailed=false,rawBaseline=null,storageFault=null;
const canEdit=()=>writer&&!storageFault&&sourceReady&&renderer&&!renderer.getContext().isContextLost();
const status=(s)=>$('status').textContent=s;
function readStored(){
 try{rawBaseline=localStorage.getItem(key)}catch(e){storageFault='unavailable';status('Stored session cannot be read. Editing and export are unavailable.');return false}
 try{state=rawBaseline!==null?decode(rawBaseline):initial();storageFault=null;return true}catch(e){storageFault='malformed';state=initial();status('Stored session is invalid and remains unchanged. The displayed channels are only a read-only template. Export the stored text for backup; no reset is available here.');return false}
}
readStored();
const field=(n,k,opts,v)=>'<label>'+k+'<select name="'+n+'-'+k+'">'+opts.map(o=>'<option value="'+o+'"'+(String(v)===String(o)?' selected':'')+'>'+o+'</option>').join('')+'</select></label>';
const number=(n,k,v)=>'<label>'+k+'<input name="'+n+'-'+k+'" type="number" min="1" max="1000" value="'+v+'"/></label>';
function program(){
 $('rows').innerHTML=state.channels.map(c=>'<fieldset><legend>Channel '+c.id+'</legend>'+field(c.id,'mode',['off','input','output'],c.mode)+field(c.id,'form',['square','continuous'],c.form)+field(c.id,'start',['manual','trigger'],c.start)+field(c.id,'trigger',['none','1','2','3','4'],c.trigger??'none')+number(c.id,'period',c.period)+number(c.id,'width',c.width)+number(c.id,'count',c.count)+'</fieldset>').join('');
 $('program').querySelectorAll('input,select,button').forEach(x=>x.disabled=!canEdit());
}
function redraw(){
 $('revision').textContent=storageFault?'No validated session · read-only template':'Session revision '+state.revision+(canEdit()?' · edit lease':' · read-only');
 $('export').disabled=storageFault==='unavailable';$('export').textContent=storageFault==='malformed'?'Export unvalidated stored text':'Export session';
 ['connect','disconnect','manual','trigger','clear','import'].forEach(k=>$(k).disabled=!canEdit());
 $('cables').replaceChildren(...state.cables.map(c=>{let li=document.createElement('li');li.textContent='CH '+c.port+' ↔ '+c.peer;return li}));
 const run=state.run,d=run?.duration??400;
 let svg='<title>Ideal digital transitions in simulation ticks</title>';
 for(let j=0;j<=4;j++){const x=70+j*160;svg+='<path d="M'+x+' 10V183" stroke="currentColor" opacity=".16"/><text x="'+x+'" y="201" text-anchor="middle" fill="currentColor" font-size="11">'+(d*j/4).toLocaleString('en-US',{maximumFractionDigits:2})+'</text>'}
 for(let p=1;p<=4;p++){let base=37+(p-1)*43,level=0,path='M70 '+base;
 for(const e of run?.edges.filter(x=>x.port===p)??[]){const x=70+640*e.t/d;path+='H'+x+'V'+(base-e.level*20);level=e.level}
 path+='H710';svg+='<text x="7" y="'+(base-8)+'" fill="currentColor" font-size="13">CH '+p+'</text><path d="'+path+'" fill="none" stroke="#b58b53" stroke-width="2"/><path d="M70 '+base+'H710" stroke="currentColor" opacity=".12"/>'}
 $('wave').innerHTML=svg;
 $('summary').textContent=run?run.edges.length+' programmed transitions • '+run.observed.length+' observer transitions • window '+d+' ticks.':'No run captured.';
 $('events').textContent=run?.observed.map(e=>'tick '+e.t+' | CH '+e.port+' | '+e.level).join('\n')??'No observed edges.';$('events').style.whiteSpace='pre-line';
 syncModel();
}
function write(next){if(!canEdit())throw Error('Read-only session.');if(localStorage.getItem(key)!==rawBaseline){writer=false;release?.();program();redraw();throw Error('Persistent session changed outside this lease; reload.')};const raw=encode(next);localStorage.setItem(key,raw);if(localStorage.getItem(key)!==raw)throw Error('Persistent write not retained');rawBaseline=raw;state=next}
function commit(a){if(!canEdit())return status('Read-only session.');try{const next=reduce(state,a);write(next);program();redraw();status('Saved virtual revision '+state.revision+'.')}catch(e){status(e.message)}}
$('program').addEventListener('submit',e=>{e.preventDefault();let f=new FormData(e.target);commit({type:'program',channels:state.channels.map(c=>{let n=c.id,v=k=>f.get(n+'-'+k);return{id:n,mode:v('mode'),form:v('form'),start:v('start'),trigger:v('trigger')==='none'?null:Number(v('trigger')),period:Number(v('period')),width:Number(v('width')),count:Number(v('count'))}})})});
const port=()=>Number($('port').value);
$('connect').onclick=()=>commit({type:'connect',port:port(),peer:$('peer').value});$('disconnect').onclick=()=>commit({type:'disconnect',port:port()});
$('manual').onclick=()=>commit({type:'run',duration:Number($('duration').value),source:{kind:'manual',port:null,at:0}});
$('trigger').onclick=()=>commit({type:'run',duration:Number($('duration').value),source:{kind:'external',port:port(),at:Number($('at').value)}});
$('clear').onclick=()=>commit({type:'clear'});
$('export').onclick=()=>{if(storageFault==='unavailable')return;let payload=encode(state),name='11-03-virtual-session.json',type='application/json';if(storageFault==='malformed'){const raw=rawBaseline;const wellFormed=typeof raw.isWellFormed==='function'?raw.isWellFormed():!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(raw);if(wellFormed){payload=raw;name='11-03-unvalidated-session.txt';type='text/plain'}else{payload=JSON.stringify({format:'bts.invalid-stored-text.v1',raw});name='11-03-unvalidated-session-escaped.json'} }const a=document.createElement('a'),u=URL.createObjectURL(new Blob([payload],{type}));a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
$('import').onchange=async(e)=>{if(!canEdit())return;try{const f=e.target.files[0];if(!f||f.size>1000000)throw Error('Invalid import size');const next=decode(await f.text());write(next);program();redraw();status('Imported verified virtual session.')}catch(err){status(err.message)}finally{e.target.value=''}};
$('port').onchange=()=>syncModel();
async function lease(){
 if(storageFault||sourceFailed)return;
 if(!navigator.locks)return status('Web Locks unavailable; inspection/export only.');
 try{await navigator.locks.request(key,{ifAvailable:true},async lock=>{if(!lock)return status('Already open in another tab; inspection/export only.');if(sourceFailed||!readStored()){program();redraw();return}writer=true;program();redraw();await new Promise(r=>release=r);writer=false;program();redraw()})}catch(e){status('Edit lease refused: '+e.message)}
}
window.addEventListener('pagehide',()=>{writer=false;release?.()},{once:true});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
window.addEventListener('storage',e=>{if((e.key===key||e.key===null)&&localStorage.getItem(key)!==rawBaseline){writer=false;release?.();program();redraw();status('Session changed in another context; reload to inspect the latest record.')}});
const render=()=>renderer?.render(scene,camera);
function label(text,position,p,selected=false,width=.023){const c=document.createElement('canvas');c.width=384;c.height=100;const ct=c.getContext('2d');ct.fillStyle=selected?'#e8c795':'#3a332a';ct.fillRect(0,0,c.width,c.height);ct.strokeStyle='#a8865a';ct.lineWidth=6;ct.strokeRect(3,3,c.width-6,c.height-6);ct.fillStyle=selected?'#27231f':'#f1ddbd';ct.font='bold 38px sans-serif';ct.textAlign='center';ct.textBaseline='middle';ct.fillText(text,192,50,365);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const v=new T.Sprite(new T.SpriteMaterial({map:tex,depthTest:true}));v.position.copy(position);v.scale.set(width,width*100/384,1);v.userData.port=p;overlays.add(v)}
function syncModel(){if(!overlays||!sourceReady)return;for(const o of [...overlays.children]){overlays.remove(o);o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()}for(let p=1;p<=4;p++){const pos=positions[p-1];if(!pos)continue;const mode=state.channels[p-1].mode;
 const marker=new T.Mesh(new T.RingGeometry(.0046,.0057,36),new T.MeshBasicMaterial({color:p===port()?0xf8cf8b:mode==='off'?0x888078:0xc39b62,side:T.DoubleSide}));marker.position.copy(pos);marker.position.z+=.001;marker.userData.port=p;overlays.add(marker);label('CH '+p+' '+({input:'IN',output:'OUT',off:'OFF'}[mode]),pos.clone().add(new T.Vector3(0,.012,.004)),p,p===port());
 const connection=state.cables.find(c=>c.port===p);if(connection){let start=pos.clone().add(new T.Vector3(0,0,.001)),end=pos.clone().add(new T.Vector3(0,-.035,.052));let curve=new T.CatmullRomCurve3([start,start.clone().add(new T.Vector3(0,0,.018)),end]);let cable=new T.Mesh(new T.TubeGeometry(curve,24,.0015,10,false),new T.MeshStandardMaterial({color:0xa88760,roughness:.65}));cable.userData.port=p;overlays.add(cable);const endpoint=new T.Mesh(new T.BoxGeometry(.009,.006,.007),new T.MeshStandardMaterial({color:0x53483a,roughness:.8}));endpoint.position.copy(end);endpoint.userData.port=p;overlays.add(endpoint);label(connection.peer==='virtual-trigger'?'VIRTUAL IN':'VIRTUAL OUT',end.clone().add(new T.Vector3(0,-.008,0)),p,false,.025)}
 }render()}
async function initModel(){
 const canvas=$('model');canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();sourceReady=false;sourceFailed=true;writer=false;release?.();program();redraw();status('3D source lost. Editing stopped; reload to reacquire.');$('viewstatus').textContent='Source context lost; inspection data only.'});try{renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));scene=new T.Scene();camera=new T.PerspectiveCamera(36,1,.001,2);controls=new OrbitControls(camera,canvas);controls.minDistance=.035;controls.maxDistance=.55;controls.addEventListener('change',render);
 const theme=()=>{scene.background=new T.Color(document.documentElement.dataset.theme==='dark'?0x24211e:0xd3c5b1);render()};window.addEventListener('bts:themechange',theme);theme();
 scene.add(new T.HemisphereLight(0xfff5e6,0x4d443a,2.9));const l=new T.DirectionalLight(0xffffff,3);l.position.set(.1,.25,.2);scene.add(l);
 const fit=()=>{renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);camera.aspect=canvas.clientWidth/canvas.clientHeight;camera.updateProjectionMatrix();render()};new ResizeObserver(fit).observe(canvas);
 const view=(k)=>{camera.position.set(...({overview:[.14,.14,.23],front:[0,.035,.25],rear:[0,.05,-.25]}[k]));controls.target.set(0,.012,0);controls.update();render()};['overview','front','rear'].forEach(k=>$(k).onclick=()=>view(k));view('overview');fit();
 model=(await new GLTFLoader().loadAsync('/equipment/11-03/otpg4.glb')).scene;model.traverse(o=>{if(o.name.startsWith('Offline_'))o.visible=false});scene.add(model);model.updateMatrixWorld(true);
 positions=Array.from({length:4},(_,i)=>model.getObjectByName('Doric_solid_blind_cap_'+(i+1))?.getWorldPosition(new T.Vector3()));if(positions.some(p=>!p))throw Error('Missing original connector annotations');
 overlays=new T.Group();scene.add(overlays);sourceReady=true;program();redraw();
 let down;canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});canvas.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const b=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-b.left)*2/b.width-1,1-(e.clientY-b.top)*2/b.height),camera);const hit=ray.intersectObjects([...overlays.children,...model.children.filter(o=>o.visible)],true).find(x=>x.object.visible);const match=hit?.object.name.match(/^Doric_(?:solid_blind_cap|inactive_ring|fixed_collar)_(\d)$/),p=hit?.object.userData.port??Number(match?.[1]);if(p){$('port').value=String(p);syncModel()}});
 $('viewstatus').textContent='Archived metric case loaded; inferred virtual port overlays.';
 }catch(e){sourceReady=false;sourceFailed=true;writer=false;release?.();program();redraw();$('viewstatus').textContent='3D unavailable: '+e.message+'. Digital editing and runs are disabled; inspection/export only.';if(!storageFault)status('3D source unavailable. Read-only session; reload to try again.');}
}
program();redraw();lease();initModel();
