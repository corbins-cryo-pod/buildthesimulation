import {useEffect, useMemo, useRef, useState} from 'preact/hooks';
export const TRACE_COLORS=['#247f80','#b36d28','#8459a3','#4877b4','#a6434a','#6a8c48','#ad6280'].map((color,i)=>'var(--bh-trace-'+i+','+color+')');
export const fmt=(v,d=2)=>Number.isFinite(v)?v.toLocaleString(undefined,{maximumFractionDigits:d}):'—';
const axisValue=v=>Math.abs(v)>9999||Math.abs(v)<.001&&v!==0?v.toExponential(1):fmt(v,Math.abs(v)<1?3:1);
const intervals=[0,.25,.5,.75,1];

export function Field({name,label,unit,min,max,step=1,value,onChange}){
  // A parent replay tick can occur between keystrokes. Keep a local string
  // until blur, so a decimal or negative sign can be entered without reset.
  const [draft,setDraft]=useState(null);
  const commit=e=>{
    const v=e.currentTarget.valueAsNumber;
    const next=Number.isFinite(v)?Math.max(min,Math.min(max,v)):value;
    if(next!==value)onChange(name,next);
    setDraft(null);
  };
  return <label class="bh-field"><span>{label}<small>{unit}</small></span>
    <input type="number" name={name} aria-label={label+' ('+unit+')'} min={min} max={max} step={step}
      value={draft??value} onInput={e=>setDraft(e.currentTarget.value)} onBlur={commit}
      onKeyDown={e=>{
        if(e.key==='Enter')e.currentTarget.blur();
        if(e.key==='Escape'){setDraft(null);e.currentTarget.value=value;e.currentTarget.blur();}
      }}/>
  </label>;
}

export function Metric({label,value,unit,detail}){
  return <div class="bh-metric"><span>{label}</span><div>{value}<small>{unit}</small></div><p>{detail}</p></div>;
}

function usePlotWidth(){
  const svg=useRef(null);
  const [width,setWidth]=useState(690);
  useEffect(()=>{
    const observer=new ResizeObserver(([entry])=>{
      if(entry.contentRect.width>0)setWidth(Math.max(265,Math.round(entry.contentRect.width)));
    });
    observer.observe(svg.current);
    return()=>observer.disconnect();
  },[]);
  return [svg,width];
}

function movement(times,time,onTime,chart){
  const end=times[times.length-1],step=times[1]-times[0];
  const inspect=e=>{
    const r=e.currentTarget.getBoundingClientRect();
    const position=((e.clientX-r.left)/r.width*chart.width-chart.left)/(chart.right-chart.left);
    onTime(Math.max(0,Math.min(end,position*chart.end)));
  };
  return {
    role:'slider',tabindex:0,'aria-valuemin':0,'aria-valuemax':end,'aria-valuenow':time,
    'aria-valuetext':fmt(time,5)+' milliseconds',
    onPointerDown:e=>{e.currentTarget.setPointerCapture(e.pointerId);inspect(e);},
    onPointerMove:e=>{if(e.buttons&&e.currentTarget.hasPointerCapture(e.pointerId))inspect(e);},
    onKeyDown:e=>{
      const delta=step*(e.shiftKey?10:1);
      const key={ArrowLeft:-delta,ArrowRight:delta,ArrowDown:-delta,ArrowUp:delta,Home:-end,End:end};
      if(!Object.hasOwn(key,e.key))return;
      e.preventDefault();
      onTime(Math.max(0,Math.min(end,time+key[e.key])));
    },
  };
}

function TimeAxis({chart,y}){
  return <>
    <text x={chart.left-9} y={y} text-anchor="end">ms</text>
    {intervals.map(f=><text key={f} x={chart.px(f*chart.end)} y={y} text-anchor="middle">{fmt(f*chart.end,2)}</text>)}
  </>;
}

export function Plot({title,subtitle,unit,times,series,time,onTime,range,compare}){
  const [svg,width]=usePlotWidth();
  const chart=useMemo(()=>{
    let lo=Infinity,hi=-Infinity;
    for(const s of [...series,...(compare?.series||[])])for(const v of s.values||[]){
      if(Number.isFinite(v)){lo=Math.min(lo,v);hi=Math.max(hi,v);}
    }
    if(range){
      lo=Math.min(Number.isFinite(lo)?lo:range[0],range[0]);
      hi=Math.max(Number.isFinite(hi)?hi:range[1],range[1]);
    }else{
      if(!Number.isFinite(lo)){lo=-1;hi=1;}
      const pad=Math.max((hi-lo)*.12,.0001);
      lo-=pad;hi+=pad;
    }
    const end=Math.max(times?.at(-1)||40,compare?.times?.at(-1)||0);
    const left=57,right=width-21,top=15,bottom=148;
    const px=t=>left+(right-left)*t/end,py=v=>bottom-(bottom-top)*(v-lo)/(hi-lo||1);
    const paths=(list,t,old=false)=>list.map((s,k)=>({
      key:(old?'old':'new')+'-'+s.id,color:s.color||TRACE_COLORS[k%TRACE_COLORS.length],old,
      d:Array.from(s.values||[],(v,i)=>(i?'L':'M')+px(t[i]).toFixed(2)+','+py(v).toFixed(2)).join(' '),
    }));
    return{lo,hi,width,end,left,right,top,bottom,px,py,paths:[...(compare?paths(compare.series,compare.times,true):[]),...paths(series,times)],ticks:Array.from({length:4},(_,i)=>lo+(hi-lo)*i/3)};
  },[width,times,series,range?.[0],range?.[1],compare]);
  const frame=Math.round(time/times[1]);
  return <section class="bh-plot">
    <header><h3>{title} / {unit}</h3><span>{fmt(time,4)} ms</span></header><p>{subtitle}</p>
    <svg ref={svg} viewBox={'0 0 '+width+' 180'} aria-label={title+', '+unit+' versus milliseconds. Select a time or use the arrow keys.'}
      {...movement(times,time,onTime,chart)}>
      {chart.ticks.map((v,i)=><g key={i}>
        <line x1={chart.left} x2={chart.right} y1={chart.py(v)} y2={chart.py(v)} class="bh-grid-line"/>
        <text x={chart.left-9} y={chart.py(v)+4} text-anchor="end">{axisValue(v)}</text>
      </g>)}
      {intervals.map(f=><line key={f} x1={chart.px(f*chart.end)} x2={chart.px(f*chart.end)} y1={chart.top} y2={chart.bottom} class="bh-grid-line"/>)}
      {chart.paths.map(p=><path key={p.key} d={p.d} fill="none" vector-effect="non-scaling-stroke" stroke={p.color}
        stroke-width={p.old?1.1:1.6} stroke-dasharray={p.old?'5 4':undefined} opacity={p.old?.5:1}/>)}
      <line x1={chart.px(time)} x2={chart.px(time)} y1={chart.top} y2={chart.bottom} class="bh-cursor"/>
      <TimeAxis chart={chart} y={170}/>
    </svg>
    <div class="bh-chart-legend">
      {series.map((s,i)=><span key={s.id}>
        <i style={{background:s.color||TRACE_COLORS[i%TRACE_COLORS.length]}}/>{s.label}
        <b>{fmt(s.values[frame],unit==='µV'?4:2)} {unit}</b>
      </span>)}
      {compare&&<span class="bh-dashed-label">Dashed curves show the pinned run.</span>}
    </div>
  </section>;
}

export function Raster({result,time,onTime}){
  const [svg,width]=usePlotWidth();
  const cells=result.geometry.neurons,left=width>430?100:59,right=width-20,row=25;
  const height=cells.length*row+42,end=result.settings.durationMs,px=t=>left+(right-left)*t/end;
  const chart={width,end,px,left,right};
  return <section class="bh-plot bh-raster">
    <header><h3>Spike timing</h3><span>{fmt(time,4)} ms</span></header>
    <p>Vertical bars mark somatic crossings. Circles mark terminal crossings.</p>
    <svg ref={svg} viewBox={'0 0 '+width+' '+height} aria-label="Calculated neuronal spike raster. Select a time or use the arrow keys."
      {...movement(result.timeMs,time,onTime,chart)}>
      {cells.map((n,i)=><g key={n.id}>
        <text x={left-8} y={20+i*row+4} text-anchor="end">{width>430?n.label:n.label.replace('Engineered','Graft')}</text>
        <line x1={left} x2={right} y1={20+i*row} y2={20+i*row} class="bh-grid-line"/>
        {result.spikes.filter(s=>s.neuronId===n.id).map((s,j)=>s.kind==='soma'?
          <line key={j} x1={px(s.timeMs)} x2={px(s.timeMs)} y1={13+i*row} y2={27+i*row} stroke={TRACE_COLORS[i%TRACE_COLORS.length]} stroke-width="2.4"/>:
          <circle key={j} cx={px(s.timeMs)} cy={20+i*row} r="3" fill="none" stroke={TRACE_COLORS[i%TRACE_COLORS.length]}/>)}
      </g>)}
      <line x1={px(time)} x2={px(time)} y1="8" y2={height-28} class="bh-cursor"/>
      <TimeAxis chart={chart} y={height-8}/>
    </svg>
  </section>;
}
