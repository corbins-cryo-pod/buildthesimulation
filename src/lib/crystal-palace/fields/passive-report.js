import {fmt} from './selectivity-report.js';
import {fieldAt,dt,frames} from './solve.js';

export const time=i=>(i*dt).toFixed(2);

export function drawTrace(canvas,run,other,frame){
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

export function exportTrace(state,cell,placed,run,other){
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
}
