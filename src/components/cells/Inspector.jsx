import {useEffect,useRef,useState} from 'preact/hooks';
import {Projection,initialView,diameter,labels} from './Projection';
import {csv} from '../../lib/cell-atlas/search.mjs';

const num = n => n?.toLocaleString('en-US',{maximumFractionDigits:1}) ?? '—';
export const caption = r => r.id.startsWith('worm-')?r.accession+' · '+r.type:r.type;
export function save(records) {
  const url=URL.createObjectURL(new Blob(['\uFEFF',csv(records)],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');
  a.href=url; a.download='cell-atlas-'+records.length+'.csv'; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

export function Legend({view,setView}) {
  return <div class="ca-legend">{[2,3,4,1,0].map(i=>{
    const label=<><i style={{background:'var(--ca-'+i+')'}}/>{labels[i]}</>;
    return view ? <button key={i} aria-pressed={!view.hide.includes(i)}
      onClick={()=>setView({...view,hide:view.hide.includes(i)?view.hide.filter(k=>k!==i):[...view.hide,i]})}>{label}</button> :
      <span key={i}>{label}</span>;
  })}</div>;
}

function Profile({profile}) {
  const [active,show]=useState(null);
  const {step,bins}=profile,peak=Math.max(1,...bins),k=active??bins.indexOf(Math.max(...bins));
  return <figure class="ca-profile">
    <figcaption>Sholl intersections <span>{bins[k]} at {num(step*(k+1))} µm</span></figcaption>
    <svg viewBox="0 0 320 88" role="img" aria-label="Intersections with concentric spheres from the soma">
      <path d="M0 0 V66 H320 M0 33 H320" stroke="currentColor" opacity=".24" fill="none"/>
      {bins.map((v,i)=><rect key={i} x={i*10+1} y={66-64*v/peak} height={64*v/peak} width="8" fill={k===i?'var(--ca-2)':'var(--ca-3)'}/>)}
      <text x="0" y="83">0</text><text x="320" y="83" text-anchor="end">{num(step*32)} µm</text>
    </svg>
    <input aria-label="Sholl sample radius" type="range" min="0" max="31" value={k}
      aria-valuetext={num(step*(k+1))+' µm, '+bins[k]+' intersections'} onInput={e=>show(+e.target.value)}/>
  </figure>;
}

function Facts({r}) {
  const rows=[
    ['Dataset',r.dataset],['Location',[r.region,r.area,r.layer].filter(Boolean).join(' · ')],
    ['Source components',r.roots],['Source status',r.integrity],['Dimensions',r.planar?'Reported as 2D':null],
    ['Driver line',r.line],['Reporter',r.reporter],['Cell class',r.class],['Source labels',r.tags],
    ['Archive',r.archive],['Original name',r.name]
  ];
  return <div class="ca-facts">
    <dl class="ca-metrics">
      <div><dt>X × Y × Z (µm)</dt><dd>{r.size.map(num).join(' × ')}</dd></div>
      <div><dt>Path length</dt><dd>{num(r.length)} µm</dd></div>
      <div><dt>Branch points</dt><dd>{num(r.branches)}</dd></div>
      <div><dt>Tips</dt><dd>{num(r.tips)}</dd></div>
    </dl>
    <div class="ca-links">
      {r.launch&&<a class="ca-run" href={r.launch}>Run electrical model →</a>}
      <a href={r.source} target="_blank" rel="noopener">Source ↗</a>
      <a href={r.asset} target="_blank" rel="noopener">{r.dataset==='H01'?'Skeletons (JSON)':r.id.startsWith('worm-')?'NeuroML':'SWC'}</a>
      {r.derived&&<a href={r.derived}>Atlas data</a>}
      {r.recording&&<a href={r.recording}>Recording (NWB)</a>}
    </div>
    {r.physiology&&<section class="ca-ephys"><h4>Allen current clamp</h4>
      <dl>{['Rest (mV)','Rᵢₙ (MΩ)','τ (ms)'].map((key,i)=><div key={key}><dt>{key}</dt><dd>{num(r.physiology[i])}</dd></div>)}</dl>
    </section>}
    {r.sholl&&<Profile key={r.id} profile={r.sholl}/>}
    <dl class="ca-details">
      {rows.filter(([,value])=>value).map(([term,value])=><div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}
    </dl>
    <div class="ca-links">
      {r.citation}
      {r.dois?.map(d=><a key={d} target="_blank" rel="noopener" href={'https://doi.org/'+d}>doi.org/{d}</a>)}
      {r.pmids?.map(n=><a key={n} target="_blank" rel="noopener" href={'https://pubmed.ncbi.nlm.nih.gov/'+n+'/'}>PMID {n}</a>)}
      {r.specimen && r.specimen!==r.source&&<a href={r.specimen}>Allen specimen</a>}
    </div>
  </div>;
}

export function Inspector({cells,theme,close,step,choose,picked}) {
  const ref=useRef();
  const [view,setView]=useState(initialView),[scale,common]=useState(true),[copied,setCopy]=useState('');
  const comparing=cells.length>1,shared=comparing&&scale?Math.max(...cells.map(diameter)):0;
  useEffect(()=>{
    const dialog=ref.current;
    dialog.showModal();
    const old=document.body.style.overflow;
    document.body.style.overflow='hidden';
    return ()=>{dialog.close();document.body.style.overflow=old;};
  },[]);
  function face(yaw,pitch){setView({...initialView,yaw,pitch,hide:view.hide});}
  async function copy(){
    try{await navigator.clipboard.writeText(location.href);setCopy('Copied');}
    catch{setCopy('Copy the address bar');}
    setTimeout(()=>setCopy(''),2000);
  }
  return <dialog class="ca-inspector" ref={ref} onCancel={e=>{e.preventDefault();close();}}
    aria-label={comparing?'Compare cells':'Inspect cell'}>
    <div class="ca-caption">
      <h2>{comparing?'Compare cells':'Cell anatomy'}</h2>
      {!comparing&&step&&<><button onClick={()=>step(-1)}>← Previous</button><button onClick={()=>step(1)}>Next →</button></>}
      <button class="ca-close" onClick={close} autoFocus>Close ×</button>
    </div>
    <div class="ca-tools">
      <div>{[['XY',0,0],['XZ',0,-Math.PI/2],['YZ',-Math.PI/2,0]].map(([label,a,b])=>
        <button key={label} aria-pressed={view.yaw===a&&view.pitch===b} onClick={()=>face(a,b)}>{label}</button>)}</div>
      <div><button aria-pressed={!view.pan} onClick={()=>setView({...view,pan:false})}>Rotate</button>
      <button aria-pressed={!!view.pan} onClick={()=>setView({...view,pan:true})}>Pan</button></div>
      <div><button aria-label="Zoom out" disabled={view.zoom<=.25} onClick={()=>setView({...view,zoom:view.zoom/2})}>−</button>
      <button onClick={()=>setView(initialView)}>Reset</button>
      <button aria-label="Zoom in" disabled={view.zoom>=16} onClick={()=>setView({...view,zoom:view.zoom*2})}>+</button></div>
      {comparing&&<label><input type="checkbox" checked={scale} onChange={e=>common(e.target.checked)}/> Same scale</label>}
      <button onClick={copy}>{copied||'Copy link'}</button><button onClick={()=>save(cells)}>CSV ↓</button>
    </div>
    <div class="ca-key"><Legend view={view} setView={setView}/><em>Drag or use the arrow keys. Select a color to hide a structure.</em></div>
    <div class={'ca-comparison ca-cols-'+cells.length}>
      {cells.map(r=><section key={r.id} class="ca-specimen">
        <header><small>{r.species} · {r.accession} · {r.kind}</small><h3>{caption(r)}</h3><small>{r.domain}</small></header>
        <Projection cell={r} theme={theme} view={view} setView={setView} shared={shared}/>
        {!comparing&&<button class="ca-pin" disabled={picked.length===4&&!picked.includes(r.id)}
          onClick={()=>choose(r.id)}>{picked.includes(r.id)?'Remove from comparison':'Add to comparison'}</button>}
        <Facts r={r}/>
      </section>)}
    </div>
    <p class="ca-fine">Measurements cover the retained geometry, including any truncation. A dash indicates an unavailable measure. Display filters leave measurements unchanged.</p>
  </dialog>;
}
