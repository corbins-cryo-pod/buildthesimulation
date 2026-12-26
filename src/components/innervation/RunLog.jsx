import {identifier,comparisonOptions,compareRecords} from '../../lib/innervation/run-log.js';
import {useState} from 'preact/hooks';
import {save} from '../../lib/innervation/archive.js';
import '../../styles/innervation-log.css';

const key='biohybrid-log-v1';
const moduleNames={bridge:'Living bridge',axon:'Axon resolution',modalities:'Stimulation modes',growth:'Innervation',trials:'Paired trials',merkel:'Merkel layouts',
 'two-wells':'Two wells',drg:'DRG replay',selector:'Axon selector',gate:'Growth cone gate'};
function load(){
  try{
    const rows=JSON.parse(localStorage.getItem(key));
    return Array.isArray(rows) ? rows.filter(r=>Object.hasOwn(moduleNames,r.id)&&Array.isArray(r.metrics)) : [];
  }catch { return []; }
}
const snapshot = ({signature,...row})=>row;
function Summary({record,children}) {
  return <article class="bl-result">
    <div class="bl-row"><a href={'#'+record.id}>{moduleNames[record.id]} →</a>
      <time dateTime={record.recorded}>{new Date(record.recorded).toLocaleString(undefined,{dateStyle:'short',timeStyle:'short'})}</time>
    </div>
    <h3>{record.title}</h3>
    <dl>{record.metrics.map((metric,i)=><div key={i}><dt>{metric.label}</dt><dd>{metric.value}</dd></div>)}</dl>
    <p>{record.note}</p>
    {record.settings && <details><summary>Recorded settings</summary><pre>{JSON.stringify(record.settings,null,2)}</pre></details>}
    {children}
  </article>;
}
function Compare({pins,results}) {
  const [reference,pick]=useState('');
  const [comparison,choose]=useState('');
  const choices=comparisonOptions(pins,results);
  if(!choices.length)return pins.length?<p>Run one of your pinned experiments again to compare the results here.</p>:null;
  const {pin,others}=choices.find(p=>identifier(p.pin)===reference)||choices[0];
  const next=others.find(r=>identifier(r)===comparison)||others[0];
  const {metrics,edits}=compareRecords(pin,next);
  const date=r=>new Date(r.recorded).toLocaleString(undefined,{dateStyle:'short',timeStyle:'medium'});
  const name=r=>(results.some(x=>identifier(x)===identifier(r))?'Latest':'Pinned')+' · '+date(r)+' · '+r.title;
  function row({label,left,right,changed}) {
    return <tr key={label} class={changed?'bl-changed':''}>
      <th scope="row">{label}</th><td>{left}</td><td>{right}</td>
    </tr>;
  }
  return <section class="bl-diff">
    <div class="bi-label">Compare runs · {moduleNames[pin.id]}</div>
    <div class="bl-pair">
      <label>Reference pin
        <select value={identifier(pin)} onChange={e=>{pick(e.currentTarget.value);choose('');}}>
          {choices.map(({pin:r})=><option value={identifier(r)}>{moduleNames[r.id]} · {date(r)} · {r.title}</option>)}
        </select>
      </label>
      <label>Comparison
        <select value={identifier(next)} onChange={e=>choose(e.currentTarget.value)}>
          {others.map(r=><option value={identifier(r)}>{name(r)}</option>)}
        </select>
      </label>
    </div>
    <table>
      <caption>Shading indicates a different entry. A dash means the result was unavailable or used another label.</caption>
      <thead><tr><th scope="col">Measure</th><th scope="col">Reference</th><th scope="col">Comparison</th></tr></thead>
      <tbody>{metrics.map(row)}</tbody>
      {!!edits.length&&<tbody><tr><th colSpan={3} scope="rowgroup">Changed settings · {edits.length}</th></tr>{edits.map(row)}</tbody>}
    </table>
    <div class="bl-pair bl-notes">
      {[pin,next].map(r=><p><strong>{r.title}</strong> {r.note}</p>)}
    </div>
  </section>;
}
export default function RunLog({results=[]}){
  const [pins,update]=useState(load);
  const [warning,show]=useState('');
  function adopt(next){
    update(next);
    try{localStorage.setItem(key,JSON.stringify(next));show('');}
    catch { show('Storage is unavailable. Export the log before leaving this page.'); }
  }
  function exportLog(){
    save(new Blob([JSON.stringify({schema:'biohybrid-summary/1',pinned:pins,current:results.map(snapshot)},null,2)],
      {type:'application/json'}),'Biohybrid-Run-Log.json');
  }
  return <div class="bl-book">
    <div class="bi-shelf-head">
      <div><span class="bi-label">Comparisons / This browser</span><h2>Run log</h2></div>
      <div><p>Pin a result before changing settings. Pins and your notes stay in this browser. Use the individual experiments for full traces and any additional exports.</p>
      <button class="bl-export" onClick={exportLog} disabled={!pins.length&&!results.length}>Export summaries · JSON ↓</button></div>
    </div>
    {warning && <p role="alert">{warning}</p>}
    <p class="bl-caution">A passing well, an exclusive output and a decoded layout measure different events. Compare runs within the same model and keep the original denominator with each result.</p>
    <Compare pins={pins} results={results}/>
    {pins.length>0 && <><h2>Pinned results</h2><div class="bl-results">
      {pins.map((r,i)=><Summary key={r.id+r.recorded} record={r}>
        <label>Notes<textarea value={r.annotation||''} maxLength={3000} onInput={e=>adopt(pins.map((p,j)=>j===i?{...p,annotation:e.currentTarget.value}:p))}/></label>
        <button onClick={()=>adopt(pins.filter((_,j)=>i!==j))}>Unpin</button>
      </Summary>)}
    </div></>}
    <h2>Latest results</h2>
    {!results.length&&<p>Open a model to see a result here. Try the <a href="#merkel">paired layouts</a> for a completed experiment or run the <a href="#bridge">living bridge</a>.</p>}
    <div class="bl-results">{results.map(r=>{
      const pinned=pins.some(p=>p.id===r.id&&p.recorded===r.recorded);
      return <Summary key={r.id} record={r}>
        <button disabled={pinned} onClick={()=>adopt([snapshot(r),...pins])}>{pinned?'Pinned':'Pin result'}</button>
      </Summary>;
    })}</div>
    <h2>Open an experiment</h2>
    <nav>{Object.entries(moduleNames).map(([id,title])=><a key={id} href={'#'+id}>{title}</a>)}</nav>
  </div>;
}
