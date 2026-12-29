import * as T from 'three';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {loadOriginal,decodeOriginal,createRig,VIEWS,DONOR} from './rig.mjs';
import {KEY,LOCK,STROKE_MM,LIMIT,base,example,normalizePair,session,report} from './state.mjs';
const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)],canvas=$('model'),media=matchMedia('(prefers-color-scheme: dark)');
let lease=false,release=null,epoch=0,engine,rig,scene,renderer,camera,orbit,grid,floor,environmentTarget,ready=false,lost=false,fault=false,closed=false,currentView='whole';
const held={left:new Set(),right:new Set()},pointer=new Map();
let timer=null;
const activeHolds=()=>({left:held.left.size>0,right:held.right.size>0});
const state=()=>engine?.view().snapshot??base();
const raw=()=>localStorage.getItem(KEY);
const authority=()=>lease&&ready&&!fault&&!closed;
const active=()=>authority()&&!lost&&!engine?.view().readOnly;
const canReplace=()=>authority()&&!lost&&!engine?.view().failed;
const status=(m,error=false)=>{$('status').textContent=m;$('status').dataset.error=String(error)};
function make(stored){return session({raw:stored,authority,write:(next,expected)=>{
 if(!authority()||raw()!==expected)throw Error('Stored bytes changed; reload to inspect');
 localStorage.setItem(KEY,next);
 if(raw()!==next)throw Error('Session persistence could not be confirmed');
}})}
try{engine=make(raw())}catch(e){fault=true;engine=make(null);status('Local storage unavailable; inspection only.',true)}
function download(name,text){const blob=new Blob([text],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function clearHolds(){
 held.left.clear();held.right.clear();pointer.clear();if(timer!==null){clearInterval(timer);timer=null}
 if(orbit)orbit.enabled=true;holdAppearance();
}
function holdAppearance(){
 const h=activeHolds();
 for(const side of ['left','right'])$(side).setAttribute('aria-pressed',String(h[side]));
 if(rig&&!lost){rig.update(state(),h);render()}
}
function acquire(){
 if(fault||!navigator.locks){status('Exclusive Web Locks unavailable; inspection and export only.',true);refresh();return}
 navigator.locks.request(LOCK,{ifAvailable:true},async lock=>{
  if(!lock||closed){refresh();return}
  lease=true;
  try{engine=make(raw())}catch(e){fault=true;status('Stored bytes unavailable; inspection only.',true)}
  refresh();
  await new Promise(resolve=>release=resolve);lease=false;refresh();
 }).catch(e=>{fault=true;status('Exclusive writer unavailable: '+e.message,true);refresh()})
}
function lose(){
 if(lost)return;lost=true;epoch++;environmentTarget=undefined;if(scene)scene.environment=null;clearHolds();
 if(engine&&authority())engine.lose();
 status(engine?.view().snapshot.hold?'Graphics context lost. Durable hold recorded; exact specimen custody retained.':'Graphics context lost. Hold not persisted; inspection only.',true);refresh()
}
function guard(replace=false){
 if(renderer?.getContext().isContextLost()&&!lost)lose();
 if(!(replace?canReplace():active()))throw Error('No active safe write authority; inspection and export only');
}
function dispatch(a,quiet=false){
 try{guard();engine.dispatch(a);epoch++;
  if(a.type==='stop')clearHolds();
  if(!quiet)status('Recorded '+a.type+(a.slot?' · coupon '+a.slot:'')+'.');
  refresh();return true
 }catch(e){if(!quiet)status(e.message,true);refresh();return false}
}
function hoist(){
 if(!active()||state().hold||!activeHolds().left||!activeHolds().right){if(timer!==null){clearInterval(timer);timer=null}return}
 const s=state();
 if((s.direction==='up'&&s.hoodMm===STROKE_MM)||(s.direction==='down'&&s.hoodMm===0)){if(timer!==null){clearInterval(timer);timer=null}return}
 if(!dispatch({type:'hoist',left:true,right:true})){clearHolds()}
}
function hold(side,token,on){
 if(on){
  try{guard();if(state().hold)throw Error('Recover held state before hoist motion');if(held[side==='left'?'right':'left'].has(token))throw Error('Distinct input sources required');
   const was=activeHolds();held[side].add(token);holdAppearance();
   if(orbit)orbit.enabled=false;
   if(!was.left||!was.right){const h=activeHolds();if(h.left&&h.right){hoist();const now=activeHolds();if(active()&&now.left&&now.right&&timer===null)timer=setInterval(hoist,150)}}
  }catch(e){status(e.message,true)}
 }else{
  held[side].delete(token);const h=activeHolds();
  if((!h.left||!h.right)&&timer!==null){clearInterval(timer);timer=null}
  if(orbit&&!h.left&&!h.right)orbit.enabled=true;holdAppearance()
 }
}
function selection(k){if(['A','B'].includes(k))$('slot').value=k}
function action(type,k=$('slot').value){
 if(type==='compare'||type==='stop'||type==='recoverHold'){dispatch({type});return}
 if(type==='place'){
  const val=id=>{const t=$(id).value,n=Number(t);if(t.trim()===''||!Number.isFinite(n)||Math.round(n*1000)/1000!==n)throw Error('Alignment requires finite 0.001 mm increments');return Math.round(n*1000)};
  try{dispatch({type,slot:k,xUm:val('x-offset'),zUm:val('z-offset')})}catch(e){status(e.message,true)}return
 }dispatch({type,slot:k})
}
function direction(value){clearHolds();dispatch({type:'direction',value})}
function fromHit(hit){
 if(hit==='direction')direction(state().direction==='up'?'down':'up');
 else if(hit==='place'||hit==='stop'||hit==='recoverCoupon')action(hit);
 else if(hit.startsWith('coupon-')){const k=hit.slice(-1);selection(k);action(state().coupons[k].phase==='platen'?'retrieve':'pickup',k)}
 else if(hit.startsWith('rack-')){const k=hit.slice(-1);selection(k);action('returnRack',k)}
 else if(hit==='nest'){const k=$('slot').value;action(state().coupons[k].phase==='retrieved'?'load':'seat',k)}
 else if(hit==='read'){const s=state();action(s.coupons.A.phase==='recovered'&&s.coupons.B.phase==='recovered'?'compare':'read')}
}
function formatPf(x){if(x===undefined||x===null)return '—';const f=x/1e6;return f>=.01&&f<1e6?f.toFixed(3)+' pF*':f.toExponential(3)+' pF*'}
function formatRatio(x){const f=Number(x)/1e6;return f>=.001&&f<1e6?f.toFixed(3):f.toExponential(3)}
function el(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n}
function diagram(s){
 const svg=$('cross'),NS='http://www.w3.org/2000/svg',newNode=(tag,attrs,txt)=>{const n=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,v);if(txt!==undefined)n.textContent=txt;return n};
 const slices=k=>s.pair.coupons[k].thickness.tiles??[{fraction:1,thicknessNm:s.pair.coupons[k].thickness.uniformNm}],max=Math.max(...['A','B'].flatMap(k=>slices(k).map(t=>t.thicknessNm)));
 const items=[newNode('title',{id:'cross-title'},'Conceptual parallel plates, thickness exaggerated; tiles mapped by authored area fraction.')];
 for(const [k,origin]of [['A',22],['B',190]]){
  items.push(newNode('text',{x:origin+64,y:17,'text-anchor':'middle'},'Coupon '+k));
  let x=origin;const ts=slices(k);
  for(const t of ts){const w=128*t.fraction,h=10+50*t.thicknessNm/max;
   for(const [cls,y,height]of [['electrode',25,10],['dielectric',35,h],['electrode',35+h,10]])items.push(newNode('rect',{x,y,width:w,height,class:cls}));
   x+=w
  }
  const label=ts.length===1?ts[0].thicknessNm+' nm':Math.min(...ts.map(t=>t.thicknessNm))+'–'+Math.max(...ts.map(t=>t.thicknessNm))+' nm / '+ts.length+' tiles';
  items.push(newNode('text',{x:origin+64,y:127,'text-anchor':'middle'},label))
 }
 items.push(newNode('text',{x:170,y:151,'text-anchor':'middle'},'Schematic · gap exaggerated'));
 svg.replaceChildren(...items)
}
function drawSpecimens(s){
 const items=[],barItems=[],max=Math.max(1,...['A','B'].map(k=>s.measurements[k]?.capacitanceMicroPf??0));
 for(const k of ['A','B']){
  const c=s.pair.coupons[k],q=s.coupons[k],m=s.measurements[k],article=el('article'),title=el('h3','Coupon '+k+' · '+q.phase),t=el('table'),body=el('tbody');
  for(const [a,b]of [['Identity',c.sampleId+' · r'+c.revision],['Contact',c.contactId],['Body',Object.values(c.bodyMm).join(' × ')+' mm*'],['Plate',Object.values(c.plateMm).join(' × ')+' mm*'],['Permittivity',String(c.relativePermittivity)+'*'],['Gap',c.thickness.uniformNm!==undefined?c.thickness.uniformNm+' nm*':c.thickness.tiles.length+' authored tiles*'],['Cold visit',q.visit?(q.phase==='platen'&&s.hoodMm<STROKE_MM?'Closed visit; reopen to retrieve':'Closed and reopened cycle'):'Not completed'],['On platen',q.phase==='platen'?(q.xUm/1000)+' / '+(q.zUm/1000)+' mm*':'—'],['Ideal C',formatPf(m?.capacitanceMicroPf)]]){
   const tr=el('tr');tr.append(el('th',a),el('td',b));body.append(tr)
  }t.append(body);article.append(title,t);items.push(article);
  const bar=el('div');bar.className='bar';const track=el('div');track.className='track';const fill=el('div');fill.className='fill';fill.style.width=(100*(m?.capacitanceMicroPf??0)/max)+'%';track.append(fill);const value=el('span',formatPf(m?.capacitanceMicroPf));value.className='bar-value';bar.append(el('strong',k),track,value);barItems.push(bar)
 }
 $('specimen-cards').replaceChildren(...items);$('bars').replaceChildren(...barItems);diagram(s);
}
function refresh(){
 const v=engine?.view(),s=v?.snapshot??base(),enabled=active()&&!s.hold;
 $('storage').textContent=v?.readOnly?(v.failed?'Persistence failed; inspection only. Reload before writing.':'Stored bytes invalid; export the original before explicit replacement.'):(lease?(ready&&!lost&&!fault?'Exclusive local writer · revision '+s.revision:'Exclusive writer awaiting verified graphics / recovery.'):'Inspection only · no exclusive writer');
 for(const b of all('[data-act],[data-direction],#left,#right,#stop'))b.disabled=!enabled;
 for(const b of all('[data-direction]'))b.setAttribute('aria-pressed',String(s.direction===b.dataset.direction));
 $('recover-hold').disabled=!active()||!s.hold;
 for(const b of all('#new-fixture,#pair-file,#session-file'))b.disabled=!canReplace();
 $('report-export').disabled=!s.comparison;
 $('raw-export').disabled=v?.raw===null;
 $('hood-state').textContent=s.hold?'HELD':s.hoodMm===0?'CLOSED':s.hoodMm===STROKE_MM?'OPEN':'IN TRAVEL / STOPPED';
 $('hood-travel').textContent=s.hoodMm+' / '+STROKE_MM+' mm*';
 $('direction-state').textContent=s.direction.toUpperCase()+' selected';$('hood-meter').value=s.hoodMm;
 $('calc-readout').textContent=s.comparison?'A/B = '+formatRatio(s.comparison.ratioMicro)+' · ideal, not measured':('A: '+formatPf(s.measurements.A?.capacitanceMicroPf)+'  /  B: '+formatPf(s.measurements.B?.capacitanceMicroPf));
 drawSpecimens(s);
 const events=v?.events??[];$('event-count').textContent=events.length+' / '+LIMIT.events+' events · most recent 40 shown';
 $('journal').replaceChildren(...events.slice(-40).map((a,i)=>el('li','r'+(events.length-Math.min(40,events.length)+i+1)+' · '+a.type+(a.slot?' '+a.slot:'')+(a.value?' · '+a.value:'')+(a.type==='place'?' · '+a.xUm+' / '+a.zUm+' µm':''))));
 if(rig&&!lost){try{rig.update(s,activeHolds());render()}catch(e){fault=true;status('Model update failed; inspection only: '+e.message,true);clearInterval(timer);timer=null;for(const b of all('[data-act],[data-direction],#left,#right,#stop,#recover-hold,#new-fixture,#pair-file,#session-file'))b.disabled=true}}
}
function render(){
 if(!renderer||lost)return;
 renderer.render(scene,camera);
 if(rig)canvas.dataset.pose=JSON.stringify(rig.inspection())
}
function view(name){const v=VIEWS[name];if(!camera||!v)return;currentView=name;camera.position.set(...v.eye);orbit.target.set(...v.aim);orbit.update();render()}
function theme(){
 if(!scene)return;const dark=media.matches;
 scene.background.set(dark?0x292925:0xd9cbb4);floor.material.color.set(dark?0x32302b:0xcabda4);grid.material.color.set(dark?0x565145:0xad9d80);render()
}
function buildEnvironment(){
 const studio=new T.Scene();studio.background=new T.Color(0xa49b8a);for(const [x,y,z,w,h]of [[-3,2,2,2,4],[3,3,0,3,4],[0,5,-1,5,3]]){const card=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(3,2.85,2.6),side:T.DoubleSide}));card.position.set(x,y,z);card.lookAt(0,0,0);studio.add(card)}
 const pmrem=new T.PMREMGenerator(renderer);const nextTarget=pmrem.fromScene(studio,.04);environmentTarget?.dispose();environmentTarget=nextTarget;scene.environment=nextTarget.texture;scene.environmentIntensity=.48;pmrem.dispose();for(const card of studio.children){card.geometry.dispose();card.material.dispose()}
}
function initGraphics(){
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 scene=new T.Scene();scene.background=new T.Color();camera=new T.PerspectiveCamera(43,1,.012,20);orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.minDistance=.06;orbit.maxDistance=8;orbit.addEventListener('change',render);
 scene.add(new T.HemisphereLight(0xf4ece0,0x74716c,1.65));const a=new T.DirectionalLight(0xfff5e7,2.25),b=new T.DirectionalLight(0xe3efff,1.5),c=new T.DirectionalLight(0xffffff,1.1);a.position.set(3,5,4);b.position.set(-4,4,-1);c.position.set(.3,2,-4);scene.add(a,b,c);
 buildEnvironment();
 floor=new T.Mesh(new T.PlaneGeometry(12,12),new T.MeshBasicMaterial({toneMapped:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-.004;scene.add(floor);grid=new T.GridHelper(8,40,0x8a7e69,0x8a7e69);grid.position.y=-.003;grid.material.transparent=true;grid.material.opacity=.33;scene.add(grid);
 const ro=new ResizeObserver(()=>{if(lost)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();render()}});ro.observe(canvas);view('whole');theme();
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lose()});
 canvas.addEventListener('webglcontextrestored',()=>{lost=false;epoch++;try{buildEnvironment()}catch(err){fault=true;status('Graphics restored but scene environment failed: '+err.message,true);refresh();return}theme();view(currentView);status('Graphics restored. '+(engine?.view().failed?'Hold not persisted; reload required.':'Recover the recorded hold explicitly.'));refresh()});
}
const ray=new T.Raycaster(),ndc=new T.Vector2();
function getHit(e){if(!rig||lost)return null;const bb=canvas.getBoundingClientRect();ndc.set((e.clientX-bb.left)/bb.width*2-1,-(e.clientY-bb.top)/bb.height*2+1);ray.setFromCamera(ndc,camera);return rig.hit(ray)}
function hover(e){
 const tag=$('hover-label'),h=getHit(e);if(!h||pointer.size){tag.hidden=true;return}
 tag.textContent=h.part.replaceAll('_',' ');tag.hidden=false;const bb=canvas.getBoundingClientRect();tag.style.left=Math.max(5,Math.min(bb.width-tag.offsetWidth-5,e.clientX-bb.left+12))+'px';tag.style.top=Math.max(5,Math.min(bb.height-tag.offsetHeight-5,e.clientY-bb.top+12))+'px';
}
canvas.addEventListener('pointermove',hover);canvas.addEventListener('pointerleave',()=>{$('hover-label').hidden=true});
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;const h=getHit(e);if(!h)return;
 pointer.set(e.pointerId,{h,x:e.clientX,y:e.clientY});$('hover-label').hidden=true;
 if(['left','right'].includes(h.action)){e.preventDefault();e.stopImmediatePropagation();canvas.setPointerCapture(e.pointerId);hold(h.action,'p:'+e.pointerId,true)}
},true);
for(const kind of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(kind,e=>{
 const p=pointer.get(e.pointerId);if(!p)return;pointer.delete(e.pointerId);
 if(['left','right'].includes(p.h.action)){hold(p.h.action,'p:'+e.pointerId,false);return}
 if(kind==='pointerup'&&Math.abs(e.clientX-p.x)+Math.abs(e.clientY-p.y)<8){canvas.dataset.lastHit=p.h.part;fromHit(p.h.action)}
});
for(const side of ['left','right']){
 const b=$(side);b.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();b.setPointerCapture(e.pointerId);hold(side,'p:'+e.pointerId,true)});
 for(const kind of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(kind,e=>hold(side,'p:'+e.pointerId,false))
}
const keys={KeyQ:'left',KeyE:'right'};
addEventListener('keydown',e=>{if(keys[e.code]&&!e.repeat&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName)){e.preventDefault();hold(keys[e.code],e.code,true)}});
addEventListener('keyup',e=>{if(keys[e.code])hold(keys[e.code],e.code,false)});
addEventListener('blur',clearHolds);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearHolds()});
addEventListener('pagehide',()=>{closed=true;clearHolds();release?.();release=null});
addEventListener('storage',e=>{if(e.key===KEY){clearHolds();if(lease){fault=true;status('Stored record changed outside this writer; reload to inspect.',true)}else{try{engine=make(raw())}catch{fault=true}}refresh()}});
for(const b of all('[data-view]'))b.onclick=()=>view(b.dataset.view);
for(const b of all('[data-direction]'))b.onclick=()=>direction(b.dataset.direction);
for(const b of all('[data-act]'))b.onclick=()=>action(b.dataset.act);
$('stop').onclick=()=>{clearHolds();action('stop')};
$('recover-hold').onclick=()=>action('recoverHold');
$('session-export').onclick=()=>download('03-07-session.json',engine.export());
$('raw-export').onclick=()=>{const r=engine.view().raw;if(r!==null)download('03-07-stored.json',r)};
$('report-export').onclick=()=>{try{download('03-07-ideal-comparison.json',JSON.stringify(report(state()),null,2))}catch(e){status(e.message,true)}};
function replaceIntent(){guard(true);if(!$('replace').checked)throw Error('Confirm intentional session replacement first');clearHolds();return{rev:state().revision,expected:raw(),epoch}}
function finishReplace(value,isPair,token){
 guard(true);if(token.epoch!==epoch||token.rev!==state().revision||token.expected!==raw()||!$('replace').checked)throw Error('Session changed during import; no replacement made');
 engine.replace(value,isPair);epoch++;$('replace').checked=false;status(isPair?'New authored pair saved.':'Canonical session replayed and saved.');refresh()
}
$('new-fixture').onclick=()=>{try{const token=replaceIntent();finishReplace(example($('fixture').value),true,token)}catch(e){status(e.message,true);refresh()}};
for(const [id,isPair]of [['pair-file',true],['session-file',false]])$(id).onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 try{const token=replaceIntent();if(f.size>(isPair?100000:LIMIT.raw))throw Error('Input file exceeds limit');const text=await f.text();const value=isPair?normalizePair(JSON.parse(text)):text;finishReplace(value,isPair,token)}
 catch(err){status('Import rejected: '+err.message,true);refresh()}finally{e.target.value=''}
};
media.addEventListener('change',theme);
refresh();acquire();
try{
 initGraphics();
 const bytes=await loadOriginal(),decoded=decodeOriginal(bytes);rig=createRig(decoded);scene.add(rig.root);rig.update(state(),activeHolds());ready=true;status(state().revision?'Model verified. Continue from the saved instrument pose and specimen custody.':'Model verified. Open fully with both independent hoist inputs.');
 $('render-state').textContent='Original authored GLB · exact HTML/model hashes verified · '+DONOR.nodes+' named nodes · '+DONOR.triangles.toLocaleString('en-US')+' source triangles';
 refresh();
}catch(e){ready=false;fault=true;$('render-state').textContent='Original model unavailable: '+e.message;status('Inspection only; no operation saved.',true);refresh()}
