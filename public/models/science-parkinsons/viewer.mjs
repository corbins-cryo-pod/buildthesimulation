import { defaults, transient, commonVolume } from './timing.mjs';
import { buildMesh, exportGLB } from './mesh.mjs';
import { renderer, drawMap } from './render.mjs';
import { drawCell } from './cell.mjs';

const root=document.querySelector('#instrument-plate.pd');
const get=selector=>root.querySelector(selector);
const all=selector=>[...root.querySelectorAll(selector)];
const stage=get('.stage'),gl=get('[data-gl]'),art=get('[data-art]'),plot=get('[data-graph]');
const slider=get('[name=cursor]');
const model=buildMesh();
let draw;
try{ draw=renderer(gl,model); }catch(error){ console.warn('Mesh preview unavailable',error); }
const camera={yaw:0,pitch:0,zoom:1,cut:false};
const state={...defaults,view:'mesh',band:1,radius:2.5,spacing:4};
let signal=transient(state),time=500,animation=0;
const set=(key,text)=>{get('[data-'+key+']').textContent=text;};
const pct=x=>(x*100).toFixed(1)+'%';
function buttons(type,value){
  for(const b of all('[data-'+type+']'))b.setAttribute('aria-pressed',String(b.dataset[type]===String(value)));
}
function fit(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2.5,Math.max(1.5,devicePixelRatio||1));
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  }
  if(canvas===gl)return [w,h];
  const c=canvas.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
  return [c,w,h];
}
function scene(){
  const opts={...state,...camera,light:+(signal.enabled&&time>=state.command&&time<state.command+state.duration),release:signal.level(time)};
  const mesh=state.view==='mesh',map=state.view==='map';
  get('[data-poster]').hidden=!mesh||!!draw;
  gl.hidden=!mesh||!draw;art.hidden=mesh;
  get('[data-cut]').hidden=!mesh||!draw;
  get('[data-cut]').setAttribute('aria-pressed',String(camera.cut));
  get('[data-save]').hidden=!mesh;
  get('[data-spatial]').hidden=!map;
  for(const name of ['minus','plus','home'])get('[data-'+name+']').hidden=mesh&&!draw;
  get('[data-run]').hidden=mesh&&!draw;
  set('tip',mesh&&!draw?'Still image · WebGL unavailable':animation?time+' ms':'Drag to rotate');
  let scale;
  if(mesh&&draw)scale=draw(...fit(gl),opts);
  if(map)scale=drawMap(...fit(art),opts);
  if(!mesh&&!map)drawCell(...fit(art),opts);
  const ruler=get('.ruler');ruler.hidden=!scale;
  if(scale){
    const length=[.05,.1,.2,.5,1,2,5,10,20].find(v=>v*scale>=42)||20;
    ruler.style.width=length*scale+'px';ruler.textContent=length+' mm';
  }
}
function describe(){
  const mesh=state.view==='mesh',map=state.view==='map';
  if(mesh)set('caption',(camera.cut?'A section of mesh and hydrogel has been removed to expose the graft. ':'')+'The model shows 2.16 mm of a nominal 0.5 mm diameter implant. Turquoise dots mark microLEDs, violet dots mark electrodes and fine branches represent neurites. Lattice spacing, wiring and cell arrangement are inferred.');
  else if(map){
    set('geometry','Two vertically adjacent fields share '+pct(commonVolume(state.radius,state.spacing))+' of one sphere’s volume. This measures geometric overlap, not the fraction of dopamine reaching the next territory.');
    set('caption','Each sphere represents the reach of axons from one deposit. Orange marks the selected row. Three tracks spaced 3.5 mm apart illustrate one possible arrangement from Figure 2 of the paper. Human movement maps overlap and vary from person to person.');
  }else set('caption','The emitter illuminates a light-sensitive neuron in the gel. An impulse travels down its axon, and the terminals release dopamine into surrounding tissue. Replay the burst below to see the sequence. The cell and its branches are enlarged for clarity.');
}
function graph(){
  const [c,w,h]=fit(plot), left=30,right=w-15,top=42,base=h-40;
  const x=t=>left+(right-left)*(t+250)/3500;
  const y=f=>base-(base-top)*f;
  const {a,b,level,enabled}=signal;
  c.fillStyle='#dbe8dc';c.fillRect(x(a),top,x(b)-x(a),base-top);
  c.font=(w<420?'11':'13')+'px Georgia';c.textAlign='center';
  c.fillStyle='#214942';c.fillText('Plasticity window',x((a+b)/2),top+14);
  c.fillStyle='#374d49';c.textAlign='left';c.fillText('Extra dopamine · relative units',left,17);
  c.strokeStyle='#b6bab0';c.lineWidth=1;
  for(const t of [0,1000,2000,3000]){
    c.beginPath();c.moveTo(x(t),top);c.lineTo(x(t),base);c.stroke();
    c.textAlign='center';c.fillText(t?'+'+t/1000+' s':'0',x(t),base+16);
  }
  c.fillStyle='#344a47';c.fillText('Time from movement onset',w/2,h-5);
  c.textAlign='right';c.fillText('1',left-5,top+3);c.fillText('0',left-5,base+3);
  c.beginPath();c.moveTo(left,top);c.lineTo(left,base);c.lineTo(right,base);c.strokeStyle='#53615b';c.stroke();
  if(enabled){
    c.fillStyle='#226c73';c.fillRect(x(state.command),top-12,x(state.command+state.duration)-x(state.command),6);
    c.textAlign='right';c.fillStyle='#226c73';c.fillText('Light on',right,17);c.fillRect(right-(w<420?55:65),10,11,5);
    c.beginPath();
    for(let t=-250;t<=3250;t+=5)c.lineTo(x(t),y(level(t)));
    c.strokeStyle='#a94c1e';c.lineWidth=2.25;c.stroke();
    c.lineTo(right,base);c.lineTo(left,base);c.closePath();c.fillStyle='#bc5d2424';c.fill();
    c.save();c.clip();c.fillStyle='#a84a2448';c.fillRect(x(a),top,x(b)-x(a),base-top);c.restore();
  }
  c.lineWidth=1.2;c.strokeStyle='#233632';c.beginPath();c.moveTo(x(time),top-1);c.lineTo(x(time),base);c.stroke();
  c.fillStyle='#a94c1e';c.beginPath();c.arc(x(time),y(level(time)),4,0,2*Math.PI);c.fill();
  set('clock',time+' ms');slider.value=time;
}
function sync(){
  signal=transient(state);
  for(const output of all('[data-for]')){
    const k=output.dataset.for,control=get('[name="'+k+'"]'),spatial=k==='spacing'||k==='radius';
    control.value=state[k];control.disabled=!spatial&&k!=='input'&&!signal.enabled;
    output.textContent=state[k]+(spatial?' mm':' ms');
  }
  const {on,a,b,enabled,overlap}=signal;
  set('rise',enabled?on+' ms':'None');
  set('window',(a/1000).toFixed(2)+'–'+(b/1000).toFixed(2)+' s');
  set('fraction',enabled?pct(overlap):'—');
  const message=!enabled?'The graft can still supply background dopamine. This comparison adds no commanded burst, so there is no extra area to divide.':
    (state.command<150||state.command>300?'This delay is outside Science’s proposed 150–300 ms range. ':'')+
    'The shaded interval starts 300 ms after the cortical input. '+pct(overlap)+' of the extra dopamine signal falls inside it. This fraction measures timing alone. It cannot predict a change in movement speed.';
  set('interpret',message);
  buttons('mode',state.mode);buttons('band',state.band);buttons('view',state.view);
  describe();scene();graph();
}
function stop(){
  cancelAnimationFrame(animation);animation=0;
  set('replay','Replay');set('run','Replay');
  set('tip',state.view==='mesh'&&!draw?'Still image · WebGL unavailable':'Drag to rotate');
}
function home(){Object.assign(camera,{yaw:0,pitch:0,zoom:1,cut:false});}
function zoom(by){camera.zoom=Math.min(3,Math.max(.65,camera.zoom*by));scene();}
function rotate(dx,dy){camera.yaw+=dx;camera.pitch+=dy;scene();}
let drag;
stage.addEventListener('pointerdown',e=>{
  if(!e.isPrimary)return;
  stage.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];
});
stage.addEventListener('pointermove',e=>{
  if(!drag||!stage.hasPointerCapture(e.pointerId))return;
  const dx=(e.clientX-drag[0])*.012,dy=(e.clientY-drag[1])*.012;
  drag=[e.clientX,e.clientY];if(state.view==='mesh')rotate(-dy,dx);else rotate(dx,dy);
});
stage.addEventListener('lostpointercapture',()=>drag=null);
stage.addEventListener('keydown',e=>{
  const moves={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,-.15],ArrowDown:[0,.15]};
  if(moves[e.key]){e.preventDefault();rotate(...moves[e.key]);}
  if(['+','=','-'].includes(e.key)){e.preventDefault();zoom(e.key==='-'?1/1.2:1.2);}
});
get('[data-cut]').onclick=()=>{camera.cut=!camera.cut;scene();describe();};
get('[data-minus]').onclick=()=>zoom(1/1.2);
get('[data-plus]').onclick=()=>zoom(1.2);
get('[data-home]').onclick=()=>{home();scene();describe();};
for(const b of all('[data-view]'))b.onclick=()=>{state.view=b.dataset.view;home();sync();};
for(const b of all('[data-band]'))b.onclick=()=>{state.band=+b.dataset.band;sync();};
for(const b of all('[data-mode]'))b.onclick=()=>{
  stop();state.mode=b.dataset.mode;state.command=state.mode==='late'?2200:200;time=state.command+250;sync();
};
for(const control of all('input[type=range]'))control.oninput=()=>{
  stop();
  if(control===slider){time=+control.value;scene();graph();return;}
  state[control.name]=+control.value;
  if(control.name==='command'){state.mode=state.command===200?'timed':state.command===2200?'late':'custom';time=state.command+200;}
  sync();
};
get('[data-run]').onclick=get('[data-replay]').onclick=()=>{
  if(animation){stop();return;}
  const start=performance.now();set('replay','Stop');set('run','Stop');
  const tick=now=>{
    time=Math.min(3250,Math.round(((now-start)/2-250)/5)*5);
    scene();graph();
    if(time<3250)animation=requestAnimationFrame(tick);else stop();
  };
  animation=requestAnimationFrame(tick);
};
get('[data-reset]').onclick=()=>{stop();Object.assign(state,defaults,{radius:2.5,spacing:4,band:1});time=500;home();sync();};
function download(data,type,name){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([data],{type}));link.download=name;
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
get('[data-save]').onclick=()=>download(exportGLB(model),'model/gltf-binary','science-biohybrid-mesh-segment.glb');
get('[data-csv]').onclick=()=>{
  const lines=['movement_ms,command_ms,duration_ms,half_life_ms,cortical_input_ms,light_on,extra_dopamine_relative,inside_window'];
  for(let t=-250;t<=5000;t+=5)lines.push([t,signal.enabled?state.command:'',signal.enabled?state.duration:0,state.halfLife,state.input,
    +(signal.enabled&&t>=state.command&&t<state.command+state.duration),signal.level(t).toFixed(8),+(t>=signal.a&&t<=signal.b)].join(','));
  download(lines.join('\n'),'text/csv','dopamine-timing.csv');
};
gl.addEventListener('webglcontextlost',e=>{e.preventDefault();draw=null;scene();});
gl.addEventListener('webglcontextrestored',()=>{draw=renderer(gl,model);scene();});
new ResizeObserver(()=>{scene();graph();}).observe(stage);
sync();
