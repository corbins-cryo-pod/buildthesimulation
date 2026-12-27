import {useMemo,useState} from 'preact/hooks';
import {Projection} from './Projection';
import {caption} from './Inspector';

const axes={
  extent:['Largest extent (µm)',r=>Math.max(...r.size)],
  length:['Path length (µm)',r=>r.length],
  resistance:['Input resistance (MΩ)',r=>r.physiology?.[1]],
  tau:['Time constant (ms)',r=>r.physiology?.[2]]
};
const plots=[
  ['','Extent and path length','extent','length'],
  ['resistance','Path length and input resistance','length','resistance'],
  ['tau','Input resistance and time constant','resistance','tau']
];
const inks={'Electrical model':1,'Reconstruction':3,'Anatomical model':4,'EM skeleton':2};
const ink=r=>'var(--ca-'+inks[r.kind]+')';
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});

// Log axes keep small ganglion cells and long projection neurons legible together.
function axis(values) {
  const lo=Math.floor(Math.log10(Math.min(...values)));
  const hi=Math.max(lo+1,Math.ceil(Math.log10(Math.max(...values))));
  const at=v=>(Math.log10(v)-lo)/(hi-lo);
  const ticks=[];
  for(let i=lo;i<hi;i++) for(const n of (hi-lo<=2?[1,2,5]:[1])) ticks.push(n*10**i);
  ticks.push(10**hi);
  return {at,ticks};
}
function series(hits,x,y){
  const points=hits.map(r=>({r,x:x(r),y:y(r)})).filter(p=>p.x>0&&p.y>0);
  if(!points.length)return {points};
  const horizontal=axis(points.map(p=>p.x)),vertical=axis(points.map(p=>p.y));
  for(const p of points){
    p.cx=100+horizontal.at(p.x)*640;
    p.cy=370-vertical.at(p.y)*340;
  }
  return {points,horizontal,vertical};
}

export default function Plot({hits,mode,change,theme,inspect,compare}) {
  const [picked,pick]=useState('');
  const [, ,x,y]=plots.find(p=>p[0]===mode)||plots[0];
  const [xTitle,getX]=axes[x],[yTitle,getY]=axes[y];
  const {points,horizontal,vertical}=useMemo(()=>series(hits,getX,getY),[hits,x,y]);
  const index=Math.max(0,points.findIndex(p=>p.r.id===picked));
  const point=points[index],record=point?.r;
  const shift=d=>pick(points[(index+points.length+d)%points.length].r.id);
  function select(e){
    const svg=e.currentTarget;
    const pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    let min=Infinity,nearest;
    for (const p of points) {
      const dist=(p.cx-pos.x)**2+(p.cy-pos.y)**2;
      if (dist<min) { nearest=p; min=dist; }
    }
    pick(nearest.r.id);
  }
  return <section class="ca-plot">
    <div>
      <div class="ca-plot-options">
        <select aria-label="Plot measurements" value={mode||''} onChange={e=>change(e.target.value)}>
          {plots.map(([id,title])=><option key={id} value={id}>{title}</option>)}
        </select>
        <span>{fmt(points.length)} of {fmt(hits.length)} with both measurements</span>
      </div>
      {!point?<p>No cells in this selection have both measurements. Change the plot or clear the filters.</p>:
      <>
        <svg viewBox="0 0 790 442" role="img" aria-label={yTitle+' plotted against '+xTitle+'. Use previous and next to explore points.'} onClick={select}>
          {horizontal.ticks.map(v=><g key={'x'+v} transform={'translate('+(100+horizontal.at(v)*640)+' 370)'}>
            <path d="M0 4V-340"/><text y="26" text-anchor="middle">{fmt(v)}</text></g>)}
          {vertical.ticks.map(v=><g key={'y'+v} transform={'translate(100 '+(370-vertical.at(v)*340)+')'}>
            <path d="M-4 0H640"/><text x="-10" y="6" text-anchor="end">{fmt(v)}</text></g>)}
          <text x="420" y="431" text-anchor="middle">{xTitle}</text>
          <text transform="translate(19 200) rotate(-90)" text-anchor="middle">{yTitle}</text>
          {points.map(p=><circle key={p.r.id} cx={p.cx} cy={p.cy} r="4.6" fill={ink(p.r)} opacity=".66">
            <title>{caption(p.r)+' · '+p.r.species+' · '+p.r.accession}</title></circle>)}
          <circle cx={point.cx} cy={point.cy} r="8" stroke="var(--paper)" stroke-width="3" fill={ink(record)} pointer-events="none"/>
          <circle cx={point.cx} cy={point.cy} r="10" stroke="currentColor" stroke-width="2" fill="none" pointer-events="none"/>
        </svg>
        <div class="ca-legend">{Object.keys(inks).filter(k=>points.some(p=>p.r.kind===k)).map(kind=>
          <span key={kind}><i style={{background:ink({kind})}}/>{kind}</span>)}</div>
        <p>Choose a point to see its tracing. Both axes use logarithmic scales. Truncation and differences in tracing methods affect path length.</p>
      </>}
    </div>
    {record&&<div class="ca-sample">
      <div class="ca-plot-options">
        <button disabled={points.length===1} aria-label="Previous point" onClick={()=>shift(-1)}>←</button>
        <span>{fmt(index+1)} / {fmt(points.length)}</span>
        <button disabled={points.length===1} aria-label="Next point" onClick={()=>shift(1)}>→</button>
      </div>
      <button class="ca-show" onClick={()=>inspect(record.id)}>
        <span class="ca-meta">{record.species} · {record.accession}</span>
        <span class="ca-title">{caption(record)}</span>
        <Projection cell={record} theme={theme}/>
      </button>
      <div>{xTitle} · {fmt(point.x)}</div>
      <div>{yTitle} · {fmt(point.y)}</div>
      <div class="ca-actions"><button onClick={()=>inspect(record.id)}>Inspect →</button>{compare(record)}</div>
    </div>}
  </section>;
}
