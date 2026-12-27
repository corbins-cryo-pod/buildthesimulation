import {useEffect,useMemo,useRef,useState} from 'preact/hooks';
import {examples,fields,pageSize,search} from '../../lib/cell-atlas/search.mjs';
import Plot from './Plot';
import {Projection} from './Projection';
import {Legend,Inspector,caption,save} from './Inspector';

const names={species:'Species',type:'Cell type',dataset:'Dataset',region:'Region',kind:'Model status',layer:'Layer',class:'Electrical class',line:'Driver line'};
const short={ 'NeuroMorpho.Org · human retina':'NeuroMorpho.Org', 'Allen human EAP · Mosher 2020':'Allen EAP',
  'Human epilepsy circuitry · 2023':'Human epilepsy study', 'Allen Cell Types Database':'Allen Cell Types'};
const regions=['Neocortex','Retina','Cerebellum','Hippocampus','Brainstem','Spinal cord','Peripheral nervous system'];
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
const format=r=>[r.species,r.region,r.layer].filter(Boolean).join(' · ');
function readState(rows){
  const params=new URLSearchParams(location.search);
  const state={};
  for (const k of [...fields,'q','page','sort','layout','plot']) if(params.get(k)) state[k]=params.get(k);
  const open=[...new Set((params.get('cell')||'').split(','))].filter(id=>rows.some(r=>r.id===id)).slice(0,4);
  return {state,open};
}
function values(rows,key){
  const counts=new Map();
  for(const r of rows) if(r[key]) counts.set(r[key],(counts.get(r[key])||0)+1);
  return [...counts].sort(([a],[b])=>a.localeCompare(b,'en',{numeric:true}));
}
function Page({page,pages,go}) {
  if(pages<=1)return null;
  return <div class="ca-page">
    <button aria-label="Previous page" disabled={page===1} onClick={()=>go(page-1)}>←</button>
    <select aria-label="Page number" value={page} onChange={e=>go(+e.target.value)}>
      {Array.from({length:pages},(_,i)=><option key={i} value={i+1}>{i+1} / {pages}</option>)}
    </select>
    <button aria-label="Next page" disabled={page===pages} onClick={()=>go(page+1)}>→</button>
  </div>;
}
export default function Atlas({seed,total}) {
  const [rows,setRows]=useState(seed),[filters,setFilters]=useState({}),[picked,setPicked]=useState([]);
  const [open,inspect]=useState([]),[more,expand]=useState(false),[theme,changeTheme]=useState('light');
  const [status,ready]=useState('loading'),[attempt,tryAgain]=useState(0);
  const top=useRef();
  useEffect(()=>{
    const change=()=>changeTheme(document.documentElement.dataset.theme);
    change();window.addEventListener('bts:themechange',change);
    const controller=new AbortController();
    fetch('/cells/records.json',{signal:controller.signal}).then(r=>{
      if(!r.ok)throw Error('Catalog unavailable');
      return r.json();
    }).then(records=>{
      const {state,open}=readState(records);
      setRows(records);setFilters(state);inspect(open);
      if(open.length>1)setPicked(open);
      if(state.line||state.class||state.kind||state.layer) expand(true);
      ready('loaded');
    }).catch(e=>{if(e.name!=='AbortError')ready('error');});
    return ()=>{controller.abort();window.removeEventListener('bts:themechange',change);};
  },[attempt]);
  useEffect(()=>{
    if(status!=='loaded')return;
    const url=new URL(location.href);
    for (const k of [...fields,'q','page','layout','sort','plot','cell']) {
      const v=k==='cell'?open.join(','):filters[k];
      if (v && !(k==='page'&&v==1)) url.searchParams.set(k,v); else url.searchParams.delete(k);
    }
    history.replaceState(null,'',url);
  },[status,filters,open]);
  const byId=useMemo(()=>new Map(rows.map(r=>[r.id,r])),[rows]);
  const options=useMemo(()=>Object.fromEntries(fields.map(k=>{
    const available=search(rows,{...filters,sort:'',[k]:''});
    const choices=values(available,k);
    if(filters[k]&&!choices.some(([v])=>v===filters[k]))choices.unshift([filters[k],0]);
    return [k,choices];
  })),[rows,filters]);
  const hits=useMemo(()=>search(rows,filters),[rows,filters]);
  const table=filters.layout==='table',plot=filters.layout==='plot';
  const perPage=table?50:pageSize;
  const pages=Math.max(1,Math.ceil(hits.length/perPage));
  const page=Math.max(1,Math.min(pages,Math.trunc(+filters.page)||1));
  const first=(page-1)*perPage,visible=hits.slice(first,first+perPage);
  const active=!!filters.q||fields.some(k=>filters[k]);
  const set=(k,v)=>setFilters({...filters,page:1,[k]:v,...(k==='layout'?{plot:''}:{})});
  const showExample=e=>{
    const example=examples[+e.currentTarget.value];
    e.currentTarget.selectedIndex=0;
    if (example) inspect(example[1]);
  };
  function choose(id){setPicked(old=>old.includes(id)?old.filter(x=>x!==id):old.length<4?[...old,id]:old);}
  const compareButton=r=><button class="ca-add" aria-pressed={picked.includes(r.id)} disabled={picked.length===4&&!picked.includes(r.id)}
    aria-label={'Compare '+r.accession} onClick={()=>choose(r.id)}>{picked.includes(r.id)?'✓ Selected':'+ Compare'}</button>;
  const go=p=>{set('page',p);top.current.scrollIntoView({block:'start'});};
  function next(d){
    const index=hits.findIndex(c=>c.id===open[0]);
    const dest=(index+d+hits.length)%hits.length;
    inspect([hits[dest].id]);set('page',Math.floor(dest/perPage)+1);
  }
  const facet=k=><label key={k}>{names[k]}
    <select value={filters[k]||''} onChange={e=>set(k,e.target.value)} disabled={!options[k].length}>
      <option value="">All</option>
      {options[k].map(([key,n])=><option key={key} value={key}>{key} ({n})</option>)}
    </select>
  </label>;
  const reset=()=>setFilters({layout:filters.layout,plot:filters.plot});
  const allCount=status==='loaded'?rows.length:total;
  return <div ref={top} class="ca-browser">
    <fieldset disabled={status!=='loaded'} aria-label="Browse cells">
      <nav class="ca-shortcuts" aria-label="Collections">
        <button aria-pressed={!active} onClick={reset}>All {fmt(allCount)}</button>
        {regions.map(s=><button key={s} aria-pressed={filters.region===s}
          onClick={()=>setFilters({layout:filters.layout,plot:filters.plot,region:s})}>{s==='Peripheral nervous system'?'Peripheral nerves':s}</button>)}
        <button aria-pressed={filters.kind==='Electrical model'} onClick={()=>setFilters({layout:filters.layout,plot:filters.plot,kind:'Electrical model'})}>Electrical models</button>
      </nav>
      <div class="ca-filters">
        <label>Search<input type="search" value={filters.q||''} placeholder="Type, ID, layer, archive…" onInput={e=>set('q',e.target.value)}/></label>
        {fields.slice(0,4).map(facet)}
        <button aria-expanded={more} onClick={()=>expand(!more)}>{more?'Fewer':'More'} filters {more?'−':'+'}</button>
      </div>
      {more&&<div class="ca-more">{fields.slice(4).map(facet)}</div>}
      <div class="ca-controls">
        <strong role="status">{status==='loaded'?hits.length?plot?fmt(hits.length)+' matches':fmt(first+1)+'–'+fmt(first+visible.length)+' of '+fmt(hits.length):'No matches':fmt(allCount)+' entries'}</strong>
        {active&&<button class="ca-text" onClick={reset}>Clear filters</button>}
        <div class="ca-switch">{['Gallery','Table','Plot'].map((v,i)=><button key={v} aria-pressed={i===(plot?2:+table)} onClick={()=>set('layout',i?v.toLowerCase():'')}>{v}</button>)}</div>
        <select aria-label="Compare examples" onChange={showExample}>
          <option value="" disabled selected>Compare examples…</option>
          {examples.map(([label],i)=><option key={label} value={i}>{label}</option>)}
        </select>
        {!plot&&<select aria-label="Sort results" value={filters.sort||''} onChange={e=>set('sort',e.target.value)}>
          <option value="">Atlas order</option><option value="type">Cell type A–Z</option><option value="extent">Largest extent</option>
          <option value="length">Longest paths</option><option value="branches">Most branch points</option>
        </select>}
        <button class="ca-text" disabled={!hits.length} onClick={()=>save(hits)}>CSV ↓</button>
        {!plot&&<Page page={page} pages={pages} go={go}/>}
      </div>
    </fieldset>
    {status==='error'&&<p role="alert">The full index could not load. <button onClick={()=>{ready('loading');tryAgain(attempt+1);}}>Retry</button></p>}
    {!hits.length?<div class="ca-empty"><h3>No cells match these filters.</h3><button onClick={reset}>Show all cells</button></div>:
    plot?<Plot hits={hits} mode={filters.plot} change={v=>set('plot',v)} theme={theme}
      inspect={id=>inspect([id])} compare={compareButton}/>:
    table?<div class="ca-table"><table><thead><tr>{['Cell type','ID','Species','Region','Source','Extent (µm)','Length (µm)','Branches','Compare'].map(h=><th key={h}>{h}</th>)}</tr></thead>
      <tbody>{visible.map(r=><tr key={r.id}>
        <td><button class="ca-text" onClick={()=>inspect([r.id])}>{caption(r)}</button></td><td>{r.accession}</td>
        <td>{r.species}</td><td>{r.region} {r.layer}</td><td><a href={r.source}>{short[r.dataset]||r.dataset}</a></td>
        <td>{fmt(Math.max(...r.size))}</td><td>{fmt(r.length)}</td><td>{r.branches??'—'}</td><td>{compareButton(r)}</td>
      </tr>)}</tbody></table></div>:
    <>
      <div class="ca-key"><Legend/><em>XY projection · Individual scale bars</em></div>
      <section class="ca-grid" aria-label="Cell drawings">
        {visible.map(r=><article key={r.id}>
          <button class="ca-show" aria-label={'Inspect '+r.type+' '+r.accession} onClick={()=>inspect([r.id])}>
            <span class="ca-meta">{format(r)}</span>
            <span class="ca-title">{caption(r)}</span>
            <Projection cell={r} theme={theme}/>
            <span class="ca-accession">{r.id.startsWith('worm-')?r.kind:r.accession}
              <span>{r.launch?'Electrical model':r.planar?'2D trace':r.kind==='EM skeleton'?'EM skeleton':r.line||''}</span>
            </span>
          </button>
          <div class="ca-actions">
            <a href={r.source} title={r.dataset} target="_blank" rel="noopener">{short[r.dataset]||r.dataset} ↗</a>
            {r.launch&&<a href={r.launch}>Run →</a>}
            {compareButton(r)}
          </div>
        </article>)}
      </section>
    </>}
    {picked.length>0&&<section class="ca-tray" aria-label="Comparison">
      <b>{picked.length} / 4</b>
      {picked.map(id=><button key={id} title={caption(byId.get(id))} onClick={()=>choose(id)}>{byId.get(id).accession} ×</button>)}
      <button class="ca-text" onClick={()=>setPicked([])}>Clear</button>
      <button class="ca-primary" disabled={picked.length<2} onClick={()=>inspect(picked)}>Compare{picked.length===1?' · select one more':' →'}</button>
    </section>}
    <footer class="ca-bottom"><button class="ca-text" onClick={()=>top.current.scrollIntoView()}>Back to filters ↑</button>{!plot&&<Page page={page} pages={pages} go={go}/>}</footer>
    {open.length>0&&<Inspector cells={open.map(id=>byId.get(id))} close={()=>inspect([])} picked={picked} choose={choose} theme={theme}
      step={hits.length>1&&hits.some(r=>r.id===open[0])?next:null}/>}
  </div>;
}
