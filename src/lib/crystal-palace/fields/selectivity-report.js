import {outcome,summarize,timing} from './selectivity-model.js';
import {patterns} from './patterns.js';

export const palette=['#a6f6cc','#ffc881','#a2c6ff','#ffa9ec','#fff898'];
const status={ap:'AP',local:'Local',quiet:'Quiet',unresolved:'Unresolved'};
const verdict={target:'Target only',branch:'Neighbor local',shared:'Shared AP',miss:'Off-target AP',
  quiet:'Quiet',local:'Local only',unknown:'Unresolved',overlap:'Overlap'};
export const titles={optimize:"Candidate search",compare:'Pattern comparison',sweep:'Amplitude sweep',jitter:'Placement test',single:'Pulse test',check:'Time step comparison'};
export const cellName=i=>i?'N'+i:'Target';
export const fmt=x=>x==null?'—':String(+x.toPrecision(4));
const ms=x=>x==null?'—':x.toFixed(3)+' ms';
const otherCount=row=>row.cells.slice(1).some(c=>c.fired==null)?'—':row.cells.slice(1).filter(c=>c.fired).length+' / '+(row.cells.length-1);
const label=c=>status[c.status]+(c.fired&&c.duringDrive?' *':'');
export function nameOf(row,mode){
  if(mode==='check')return (row.amp?'Pulse':'Control')+' · '+row.dtMs*1000+' µs';
  if(!row.amp)return 'Control';
  if(row.plan){
    const {site,delta}=row.plan;
    return patterns.find(p=>p.id===row.design.id).label+' · pad '+site+
      (delta.some(Boolean)?' · Δ '+delta.join(',')+' µm':'')+(row.hits==null?'':' · '+row.hits+'/7');
  }
  if(mode==='jitter'){
    const i=row.delta.findIndex(d=>d);
    return i<0?'Nominal':'XYZ'[i]+(row.delta[i]>0?' +':' ')+row.delta[i]+' µm';
  }
  return patterns.find(p=>p.id===row.design.id).label;
}

export function summary(rows,mode){
  if(!rows.length)return '';
  if(rows.some(r=>!r.amp&&r.cells.some(c=>c.status!=='quiet')))return 'The zero-current control had a crossing or failed to resolve. No comparison can be made.';
  if(mode==='check'){
    const [a,b]=rows.filter(r=>r.amp);
    if(!a||!b||[a,b].some(r=>['unknown','overlap'].includes(outcome(r))))return 'Inconclusive. Inspect the cell responses.';
    if(a.cells.some((c,i)=>c.status!==b.cells[i].status||c.duringDrive!==b.cells[i].duringDrive))
      return 'The response changes with time step. Treat this result as unresolved.';
    const dt=a.cells[0].fired?Math.abs(a.cells[0].apCrossingMs-b.cells[0].apCrossingMs):null;
    return 'Cell classifications agree at both steps.'+(dt==null?'':' Target crossing times differ by '+ms(dt)+'.');
  }
  if(mode==='sweep'){
    const {target,neighbor,gap,error}=summarize(rows);
    if(error)return error;
    const interval=b=>b.hi===null?'no AP through '+fmt(b.lo)+' µA':fmt(b.lo)+'–'+fmt(b.hi)+' µA';
    const lead='Target, '+interval(target)+'. First neighbor, '+interval(neighbor)+'. ';
    return lead+(gap?'Estimated gap '+fmt(gap[0])+' to '+fmt(gap[1])+' µA, assuming monotonic response between samples.':'A finite gap needs both thresholds.');
  }
  const tested=rows.slice(1);
  const hits=tested.filter(r=>outcome(r)==='target').length;
  const caveats=tested.filter(r=>['overlap','unknown'].includes(outcome(r))).length;
  return hits+' of '+tested.length+' trials with a target AP and quiet neighbors.'+
    (caveats?' '+caveats+' inconclusive.':'')+(mode==='jitter'?' Current shares held fixed.':'');
}

function line(body,values){
  const tr=body.insertRow();
  for(const v of values){
    const td=tr.insertCell();
    if(v instanceof Node)td.append(v);
    else td.textContent=v;
  }
  return tr;
}

export function renderRows(body,rows,mode,selected,inspect){
  body.replaceChildren();
  for(const r of rows.toSorted((a,b)=>mode==='sweep'?a.amp-b.amp:0)){
    const b=document.createElement('button');
    b.textContent=nameOf(r,mode);
    b.setAttribute('aria-pressed',String(r===selected));
    b.setAttribute('aria-label','Inspect '+b.textContent+' at '+fmt(r.amp)+' µA');
    const tr=line(body,[b,fmt(r.amp),label(r.cells[0]),otherCount(r),verdict[outcome(r)],fmt(r.peakUv)]);
    tr.addEventListener('click',()=>{
      const focus=document.activeElement===b;
      inspect(r);
      if(focus)body.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
    });
    tr.classList.toggle('selected',r===selected);
    tr.dataset.outcome=outcome(r);
  }
}

export function detail(host,row,group){
  const el=k=>host.querySelector('[data-'+k+']');
  const put=(k,v)=>{el(k).textContent=v;};
  const body=el('cells');
  body.replaceChildren();
  put('target',row?label(row.cells[0]):'—');
  put('count',row?otherCount(row):'—');
  put('latency',ms(row?.cells[0].apCrossingMs));
  put('peak',row?'Peak '+row.cells[0].somaPeakMv.toFixed(1)+' mV':'Awaiting trial');
  put('reason','');
  put('detail',row?'Times from trial start. Drive begins at 0.2 ms.':'Test the new setup to see peak voltage and crossing times.');
  el('key').replaceChildren();
  const notes=new Set();
  for(const [i,p] of group.entries()){
    const key=document.createElement('span');
    key.textContent=cellName(i)+(row?' · '+label(row.cells[i]):'');
    key.style.color=palette[i];
    el('key').append(key);
    if(!row)continue;
    const c=row.cells[i], kind=row.meshUm&&row.meshUm!==10?null:p.cell.nodes[c.firstLocalIndex]?.kind;
    line(body,[cellName(i),c.somaPeakMv.toFixed(2),kind?kind+' '+ms(c.firstLocalMs):ms(c.firstLocalMs),
      ms(c.apCrossingMs),ms(c.repolarizationMs)]);
    if(c.reason)notes.add(cellName(i)+' · '+c.reason);
    if(c.fired&&c.duringDrive)notes.add('* Crossing occurred during the pulse. Direct forcing can mimic an AP.');
    if(c.lateLocal)notes.add('A late local crossing limits interpretation.');
  }
  put('reason',[...notes].join(' '));
}

export function drawPlot(canvas,row){
  const width=canvas.clientWidth,height=canvas.clientHeight;
  if(!width||!height)return;
  const ratio=Math.min(2,window.devicePixelRatio);
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
  const ctx=canvas.getContext('2d');
  ctx.scale(ratio,ratio);
  ctx.font='11px ui-monospace, monospace';
  const low=Math.min(-100,...(row?.cells??[]).map(c=>Math.floor(Math.min(...c.somaMv)/20)*20));
  const high=Math.max(40,...(row?.cells??[]).map(c=>Math.ceil(Math.max(...c.somaMv)/20)*20));
  const x=t=>37+(width-73)*t/timing.durationMs;
  const y=v=>12+(height-37)*(high-v)/(high-low);
  if(row&&row.amp){
    ctx.fillStyle='#ffcb8019';
    const end=timing.onsetMs+row.design.phases.reduce((s,p)=>s+p.durationUs/1000,0);
    ctx.fillRect(x(timing.onsetMs),y(high),x(end)-x(timing.onsetMs),y(low)-y(high));
  }
  ctx.fillStyle='#b1cec8';
  for(const v of [high,0,-25,low]){
    if(v===-25&&y(-25)-y(0)<12)continue;
    ctx.textAlign='right';ctx.fillText(v,30,y(v)+4);
    ctx.strokeStyle=v===-25?'#e3c27d91':'#38605c';
    ctx.setLineDash(v===-25?[4,4]:[]);
    ctx.beginPath();ctx.moveTo(x(0),y(v));ctx.lineTo(x(12),y(v));ctx.stroke();
  }
  ctx.setLineDash([]);ctx.textAlign='center';
  for(let t=0;t<=12;t+=2){
    ctx.fillText(t===12?'12 ms':t,x(t),height-5);
    ctx.fillStyle='#38605c';ctx.fillRect(x(t),y(high),1,y(low)-y(high));ctx.fillStyle='#b1cec8';
  }
  for(let i=(row?.cells.length??0)-1;i>=0;i--){
    const c=row.cells[i];
    ctx.strokeStyle=palette[i];ctx.lineWidth=i?1.6:2.2;
    ctx.setLineDash(i?[7+i*2,3+i]:[]);
    ctx.beginPath();
    for(let j=0;j<c.timeMs.length;j++)ctx.lineTo(x(c.timeMs[j]),y(c.somaMv[j]));
    ctx.stroke();
    if(c.apCrossingMs!=null){
      ctx.fillStyle=palette[i];
      ctx.beginPath();ctx.arc(x(c.apCrossingMs),y(-25),3.5,0,Math.PI*2);ctx.fill();
    }
  }
}
