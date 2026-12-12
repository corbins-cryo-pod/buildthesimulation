import {Vector3} from 'three';
import {loadCell,specimens} from './cells.js';
import {defaultPose,fromSearch,placement,probes,intersectsDevice} from './geometry.js';
import {simulate,fieldAt,dt,frames} from './solve.js';
import {createView} from './view.js';
import {lengthLabel} from '../anatomy/catalog.js';

const fmt=x=>Math.abs(x)<1e-12?'0':Number(x.toPrecision(3)).toString();
const time=i=>(i*dt).toFixed(2);
const clip=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));

function drawTrace(canvas,run,other,frame){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!run) return;
  const scale=Math.min(2,devicePixelRatio);
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const ctx=canvas.getContext('2d');
  ctx.scale(scale,scale);
  const x=i=>52+(w-64)*i/(frames-1);
  const max=Math.max(Math.abs(run.trace[run.peak]),other?Math.abs(other.trace[other.peak]):0);
  const y=v=>h*.43-v/(max||1)*h*.32;
  ctx.font='11px monospace';ctx.strokeStyle='#405952';ctx.fillStyle='#bbd0c7';
  ctx.textAlign='right';
  for(const t of [-1,0,1]){
    const row=y(t*(max||1));
    ctx.fillText(fmt(t*max),46,row+4,45);
    ctx.beginPath();ctx.moveTo(x(0),row);ctx.lineTo(w-12,row);ctx.stroke();
  }
  ctx.textAlign='center';
  for(let i=0;i<frames;i+=50){
    ctx.beginPath();ctx.moveTo(x(i),7);ctx.lineTo(x(i),h-21);ctx.stroke();
    ctx.fillText(String(dt*i),x(i),h-5);
  }
  for(const series of [other,run]){
    if(!series)continue;
    ctx.strokeStyle=series===run?'#99f0cd':'#c3a9ff';ctx.lineWidth=2;
    ctx.beginPath();
    series.trace.forEach((v,i)=>ctx.lineTo(x(i),y(v)));
    ctx.stroke();
  }
  ctx.lineWidth=1;ctx.strokeStyle=ctx.fillStyle='#ffca78';
  ctx.beginPath();ctx.moveTo(x(frame),4);ctx.lineTo(x(frame),h-18);ctx.stroke();
  ctx.beginPath();ctx.arc(x(frame),y(run.trace[frame]),4,0,Math.PI*2);ctx.fill();
}

export function mountFields(host){
  const abort=new AbortController(), {signal}=abort;
  const $=sel=>host.querySelector(sel);
  const input=k=>$('[name="'+k+'"]'), say=(k,text)=>{$('[data-'+k+']').textContent=text;};
  const listen=(el,type,fn)=>el.addEventListener(type,fn,{signal});
  let state=fromSearch(location.search),cell,placed,run,other,frame,view,generation=0;
  const plot=$('[data-plot]'), tags=[...host.querySelectorAll('.ef-tag')];
  function project(points,bar){
    const scale=$('.ef-scale');
    scale.textContent=bar.label;scale.style.width=bar.width+'px';
    for(const [i,[x,y]] of points.entries()){
      const tag=tags[i];
      tag.hidden=(i===2&&!placed?.ref)||!Number.isFinite(x+y);
      tag.style.transform='translate('+Math.round(x+(i===0?-13-tag.offsetWidth:13))+'px,'+Math.round(y+(i===2?8:-21))+'px)';
    }
  }
  try{
    view=createView($('[data-scene]'),signal,{project,
      move:pose=>change(pose),
      pad:site=>change({site,ref:site===state.ref?-1:state.ref}),
      cell:target=>change({target}),
      preview:pose=>{
        for(const k of ['x','y','z'])input(k).value=pose[k];
        say('status','Release to recalculate');
      }});
  }catch(error){
    say('status','3D requires WebGL 2. The traces and placement controls still work.');
  }
  function setOptions(el,items){
    el.replaceChildren(...items.map(([value,label])=>new Option(label,value)));
  }
  setOptions(input('cell'),specimens.map(s=>[s.id,s.name]));
  setOptions(input('device'),probes.map(p=>[p.id,p.name]));
  function controls(){
    const stim=state.mode==='stim';
    const {probe}=placed;
    if(input('site').dataset.probe!==probe.id){
      const list=probe.sites.map((s,i)=>[i,s.id]);
      setOptions(input('site'),list);
      setOptions(input('ref'),[[-1,'Distant'],...list]);
      input('site').dataset.probe=probe.id;
    }
    for(const opt of input('ref').options) opt.disabled=Number(opt.value)===state.site;
    for(const e of host.querySelectorAll('[name]')) e.value=state[e.name];
    for(const e of host.querySelectorAll('[data-mode]')) e.setAttribute('aria-pressed',String(e.dataset.mode===state.mode));
    for(const k of ['drive','phase','input'])input(k).parentElement.hidden=k==='input'?stim:!stim;
    say('return',stim?'Return':'Reference');
    say('experiment',stim?'Biphasic pulse':'Inward current');
    say('dim',probe.sites.length.toLocaleString('en-US')+' sites · '+(probe.circle?'Ø ':'')+fmt(probe.size)+' µm '+(probe.circle?'disk':'square')+' · Anchor '+probe.sites[probe.anchor].id);
    const node=cell.nodes[run.target];
    const label=node.kind+' '+run.target;
    say('focus-label',label[0].toUpperCase()+label.slice(1));
    say('tip','Pick a branch to change the '+(stim?'readout':'current source')+'. Pick a pad to change the contact.');
    tags[0].textContent=probe.sites[state.site].id;
    tags[1].textContent=label;
    tags[2].textContent=stim?'return':'reference';
    const separation=new Vector3(...node.centerUm).distanceTo(new Vector3(...placed.site.center));
    say('distance',separation===0?'0 µm':lengthLabel(separation));
    say('field-title',stim?'Field at target':'Field at pad center');
    say('metric',stim?'Membrane ΔV':'Contact voltage');
    say('trace',stim?'Membrane change · mV':'Recording · µV');
    const unit=stim?' mV':' µV';
    say('peak','Peak '+fmt(run.trace[run.peak])+unit+(other?'  /  Neighbor '+fmt(other.trace[other.peak])+unit:''));
    const hits=[intersectsDevice(cell,placed)&&'cell',other&&intersectsDevice(cell,placed,state.neighbor)&&'neighbor'].filter(Boolean);
    say('conflict',hits.length?'Possible overlap with '+hits.join(' and ')+'. Adjust placement before interpreting the trace.':'');
    say('caption',(stim?'Gold marks the driven pad. Mint marks the membrane sample.':'Mint marks the inward current source. Gold marks the sensing pad.')+
      (other?' Violet shows an independent trial on a translated copy.':'')+(state.layer==='membrane'?' Blue shows negative membrane changes and orange shows positive changes.':state.layer==='off'?'':' Arrows show the XY field direction.')+' Colors rescale at each time point. Passive model only.');
    say('cell-note',cell.info.note);
    say('device-note',probe.model.notes);
    $('[data-cell-source]').href=cell.info.source;
    $('[data-device-source]').href='/devices/'+probe.model.slug+'/';
    $('[data-atlas]').href='/simulations/crystal-palace/anatomy/?anatomy='+cell.info.tissue;
  }
  function showFrame(reset=false){
    if(!run)return;
    frame=state.frame<0?run.peak:state.frame;
    const stim=state.mode==='stim', mag=state.layer==='field';
    const max=view?.update(cell,state,placed,run,frame,reset)??0;
    const point=stim?cell.nodes[run.target].centerUm:placed.site.center;
    const [,x,y,z]=fieldAt(point,run.fieldSources(frame),state.sigma);
    say('field',fmt(Math.hypot(x,y,z))+' V/m');
    say('reading',fmt(run.trace[frame])+(stim?' mV':' µV'));
    $('.ef-legend').hidden=state.layer==='off'||!view;
    $('.ef-legend').classList.toggle('magnitude',mag);
    say('map',state.layer==='membrane'?'ΔVm':mag?'|E|':'Ve');
    say('max',state.layer==='membrane'?'±'+fmt(max)+' mV':mag?'0 – '+fmt(max)+' V/m':'±'+fmt(max/(stim?1000:1))+(stim?' mV':' µV'));
    input('frame').value=frame;
    say('time',time(frame)+' ms');
    drawTrace(plot,run,other,frame);
    const query=new URLSearchParams(state);
    const active=$('[data-to-selectivity]');
    if(active){
      const inherited=new URLSearchParams({...state,amp:state.drive||1,spacing:Math.max(20,state.neighbor||150)});
      active.href='/simulations/crystal-palace/selectivity/'+(cell.info.modelId?'?'+inherited:'');
      active.textContent=cell.info.modelId?'Test this geometry with active neighbors ↗':'Open the cortical selectivity example ↗';
    }
    $('[data-room]').href='/simulations/crystal-palace/?experiment=fields&'+query;
    clearTimeout(saveTime);
    if(location.protocol!=='file:'){
      const save=()=>history.replaceState(history.state,'','?'+query);
      if(scrubbing)saveTime=setTimeout(save,160);
      else save();
    }
  }
  function change(patch,reset=false){
    if(!cell)return;
    state={...state,...patch};
    if(state.site===state.ref)state.ref=-1;
    placed=placement(state);
    if(!cell.nodes[state.target]?.areaUm2)state.target=-1;
    run=simulate(cell,placed,state);
    other=state.neighbor?simulate(cell,placed,state,state.neighbor):null;
    controls();
    if(view)say('status','');
    showFrame(reset);
  }
  async function selectCell(id){
    const job=++generation;
    say('status','Loading neuron…');
    try{
      const loaded=await loadCell(id);
      if(job!==generation||signal.aborted)return;
      cell=loaded;
      change(id===state.cell?{}:{cell:id,target:-1,slice:0,frame:-1},true);
      if(!view)say('status','WebGL 2 unavailable. Traces and controls are active.');
    }catch(error){
      if(job!==generation||signal.aborted)return;
      console.warn('Field experiment',error);
      input('cell').value=state.cell;
      say('status','Could not load the selected model. Choose another neuron or reload.');
    }
  }
  for(const e of host.querySelectorAll('[data-focus]'))listen(e,'click',()=>view?.focus(e.dataset.focus));
  for(const e of host.querySelectorAll('[data-mode]'))listen(e,'click',()=>change({mode:e.dataset.mode,frame:-1}));
  for(const e of host.querySelectorAll('aside [name]'))listen(e,'change',()=>{
    const k=e.name;
    if(k==='cell')return selectCell(e.value);
    if(k==='device')return change({device:e.value,...defaultPose(probes.find(p=>p.id===e.value))},true);
    if(e.value===''||!e.checkValidity()){e.value=state[k];return;}
    change({[k]:k==='layer'?e.value:Number(e.value)});
  });
  listen($('[data-soma]'),'click',()=>change({target:-1,slice:0},true));
  listen($('[data-reset]'),'click',()=>{if(placed) change({...defaultPose(placed.probe),slice:0,target:-1,frame:-1},true);});
  listen($('[data-center]'),'click',()=>{
    if(!cell)return;
    const p=cell.nodes[run.target].centerUm;
    const delta=p.map((x,j)=>x-placed.site.center[j]);
    const [x,y,z]=[state.x+delta[0],state.y+delta[1],state.z+delta[2]+defaultPose(placed.probe).z]
      .map(x=>clip(Math.round(x),-40000,40000));
    change({x,y,z,slice:Math.round(p[2])},true);
  });
  let task=0,saveTime=0,scrubbing=false;
  function scrub(i){
    state.frame=i;
    if(!task)task=requestAnimationFrame(()=>{task=0;scrubbing=true;showFrame();scrubbing=false;});
  }
  listen(input('frame'),'input',e=>scrub(Number(e.target.value)));
  listen($('[data-peak-button]'),'click',()=>scrub(-1));
  listen(plot,'pointerdown',e=>scrub(clip(Math.round((e.offsetX-52)*(frames-1)/(plot.clientWidth-64)),0,frames-1)));
  const observer=new ResizeObserver(()=>drawTrace(plot,run,other,frame));
  observer.observe(plot);
  listen($('[data-csv]'),'click',()=>{
    if(!run)return;
    const stim=state.mode==='stim';
    const header=['time_ms',stim?'drive_uA':'inward_nA','target_delta_mV',stim?'target_extracellular_mV':'recorded_uV'];
    if(other)header.push(stim?'neighbor_delta_mV':'neighbor_recorded_uV');
    header.push('field_x_V_per_m','field_y_V_per_m','field_z_V_per_m','field_norm_V_per_m');
    const point=stim?cell.nodes[run.target].centerUm:placed.site.center;
    const meta={...state,target:run.target,deviceRevision:placed.probe.model.revision};
    const rows=[[...header,...Object.keys(meta)].join(',')];
    for(let i=0;i<frames;i++){
      const values=[time(i),run.applied[i],run.local[i],stim?run.potential[i]:run.trace[i]];
      if(other)values.push(other.trace[i]);
      const [,ex,ey,ez]=fieldAt(point,run.fieldSources(i),state.sigma);
      rows.push([...values,ex,ey,ez,Math.hypot(ex,ey,ez),...Object.values(meta)].join(','));
    }
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'}));
    a.download='palace-'+state.cell+'-'+state.device+'-'+state.mode+'.csv';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  });
  listen(window,'pagehide',e=>{
    if(!e.persisted){abort.abort();observer.disconnect();cancelAnimationFrame(task);clearTimeout(saveTime);}
  });
  selectCell(state.cell);
}
