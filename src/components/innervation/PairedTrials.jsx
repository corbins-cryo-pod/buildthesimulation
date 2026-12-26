import {useEffect,useMemo,useRef,useState} from 'preact/hooks';
import original from '../../lib/innervation/compact-trials.csv?raw';
import {parseTrials,byCondition,matchPairs,summary} from '../../lib/innervation/trial-pairs.js';
import {save} from '../../lib/innervation/archive.js';
import '../../styles/innervation-trials.css';

import attribution from '../../lib/innervation/Day-90-Loss-Sensitivity.csv?raw';
import attributionURL from '../../lib/innervation/Day-90-Loss-Sensitivity.csv?url';

const lossRecords=parseTrials(attribution,40);
const lossMetrics=[['alive_day21','Alive on day 21'],['alive_day90','Alive on day 90'],['loss_day90','Total lost'],
  ['early_injury_weighted_losses','Early injury share'],['damage_weighted_losses','Damage share'],['entry','Entry'],
  ['near','Within 8 µm'],['assumed_link','Assumed link'],['unique','One-to-one'],['local','Local drive'],['pass','All screens']];
const pairs=parseTrials(original,190);
const metrics=[['isolated','All screens'],['alive','Alive'],['entry','Entry'],['near','Within 8 µm'],
  ['linked','Assumed link'],['multiple','Multiple partners'],['unique','One-to-one'],['local','Local drive']];
const extra=[['isolated76','Day 76 passes'],['sustained76_90','Passed every day, 76–90'],['same_min_pulse76_90','Stable minimum pulse, 76–90']];
const num=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
const signed=n=>(n>0?'+':'')+num(n);
const defaults={loss:{A:[1,2],B:[1,2]},geometry:{A:[0,3],B:[0,3]},sensitivity:{A:[9,7],B:[9,10]}};

function seedCSV(rows) {
  const fields=['comparison',...Object.keys(rows[0].first)];
  const data=rows.flatMap(p=>['first','second'].map(which=>[which,...fields.slice(1).map(k=>p[which][k])]));
  const blob=new Blob([[fields,...data].map(r=>r.join(',')).join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'});
  save(blob,'Innervation-Paired-Seeds.csv');
}
const sendTrial = row => window.dispatchEvent(new CustomEvent('biohybrid:replay',{detail:row}));

function Partition({sample}) {
  return <div class="pt-partition">
    <h4>Losses for seed {sample.seed}</h4>
    {['first','second'].map((key,i)=>{
      const row=sample[key];
      const percent=100*row.early_injury_weighted_losses/row.loss_day90;
      return <div>
        <b>{i?'Comparison':'Reference'} · {num(+row.loss_day90)} losses</b>
        <div class="pt-bar" aria-hidden="true"><i style={{width:percent+'%'}}/></div>
        <div class="pt-shares"><span>Early injury {num(percent)}%</span><span>Damage {num(100-percent)}%</span></div>
      </div>;
    })}
    <p>The model splits each loss in proportion to its two risk terms on the day the cell died. Fractional counts reflect those weights. The two bars each represent 100% of that run’s losses.</p>
    <div class="pt-actions"><a href={attributionURL} download="Day-90-Loss-Sensitivity.csv">All 40 records · CSV ↓</a></div>
  </div>;
}
function Comparison({dataset,side,mode}) {
  const weighted=mode==='loss';
  const bins=useMemo(()=>byCondition(dataset,side),[dataset,side]);
  const labels=Array.from(bins.keys());
  const [initial,second]=defaults[mode][side];
  const [[left,right],setPair]=useState([labels[initial],labels[second]]);
  const [seed,select]=useState('621907');
  const [metric,setMetric]=useState(weighted?'alive_day90':'isolated');
  const [highlight,mark]=useState(false);
  const logged=useRef(null);
  useEffect(()=>{if(highlight)logged.current?.focus({preventScroll:true});},[highlight]);
  const choices=weighted?(side==='B'?[...lossMetrics,['receiver_retained','Pass with retained axon']]:lossMetrics):
    mode==='geometry'?metrics:[...metrics,...extra];
  const rows=matchPairs(bins,left,right);
  const sample=rows.find(p=>p.seed===seed) || rows[0];
  const values=summary(rows,metric);
  const max=Math.max(1,...rows.flatMap(r=>[+r.first[metric],+r.second[metric]]));
  const label=choices.find(m=>m[0]===metric)[1];
  const total=Number(sample.first.seeded);
  const A=side==='A';
  const selectCondition=(name,value,fn)=><label>{name}
    <select value={value} onChange={e=>fn(e.currentTarget.value)}>
      {labels.map(title=><option key={title} value={title}>{title}</option>)}
    </select>
  </label>;
  function set(left,right) {setPair([left,right]);mark(false);}
  function log() {
    window.dispatchEvent(new CustomEvent('biohybrid:result',{detail:{
      id:'trials',title:(A?'Emitter':'Receiver')+' · '+label.toLowerCase(),
      metrics:[{label:left,value:num(values.base)},{label:right,value:num(values.next)},
        {label:'Paired difference',value:signed(values.delta)}],
      note:rows.length+' paired seeds. Mean counts per '+num(total)+' wells. '+(weighted?'Archived loss model 284538a. Risk weights are assumptions.':'Settings are model assumptions.'),
      settings:{series:mode,side,metric,reference:left,comparison:right,seeds:rows.map(r=>+r.seed)},
    }}));
    mark(true);
  }
  return <>
    <div class="pt-compare">
      {selectCondition('Reference',left,title=>set(title,right))}
      <button onClick={()=>set(right,left)} aria-label="Swap comparison conditions">Swap</button>
      {selectCondition('Comparison',right,title=>set(left,title))}
      <label>Measure<select value={metric} onChange={e=>{setMetric(e.currentTarget.value);mark(false);}}>
        {choices.map(([id,title])=><option value={id}>{title}</option>)}
      </select></label>
    </div>
    <div class="pt-stats">
      {[[num(values.base),'Reference mean'],[num(values.next),'Comparison mean'],
         [signed(values.delta),'Mean difference'],[values.up+' / '+rows.length,'Seeds with higher counts']].map(([value,title])=>
         <div><span>{title}</span><b>{value}</b></div>)}
    </div>
    <div class="pt-split">
      <div class="pt-chart">
        <h3>{label} per {num(total)} wells</h3>
        <div class="pt-legend"><span>Reference</span><span>Comparison</span></div>
        <div class="pt-columns"><span>Seed</span><span>0</span><span>{num(max)}</span><span>Change</span></div>
        {rows.map(row=>{
          const v=+row.first[metric], w=+row.second[metric];
          const x=100*v/max, y=100*w/max;
          return <button key={row.seed} aria-label={'Seed '+row.seed+' '+signed(w-v)+', reference '+v+', comparison '+w}
            aria-pressed={sample===row} onClick={()=>select(row.seed)}>
            <span>{row.seed}</span>
            <span class="pt-line">
              <i style={{left:Math.min(x,y)+'%',width:Math.abs(x-y)+'%'}}/>
              <i style={{left:x+'%'}}/><i style={{left:y+'%'}}/>
            </span>
            <span>{signed(w-v)}</span>
          </button>;
        })}
        <p>{weighted?'The five initial seeds appear in every condition.':rows.length===5?'Only the five initial seeds exist for both choices.':'Five initial and five repeat seeds are paired by identity.'} {values.down} lower, {values.ties} unchanged. Counts describe simulated wells.{metric==='multiple'&&' A higher count of multiple partners means more ambiguous links.'}</p>
        <div class="pt-actions"><button onClick={()=>seedCSV(rows)}>Export pairs · CSV ↓</button>
        {highlight?<a ref={logged} href="#notebook">View in run log →</a>:<button onClick={log}>Add to run log</button>}</div>
        {weighted&&<Partition sample={sample}/>}
      </div>
      <article class="pt-inspect">
        <div class="bi-label">Selected pair / {A?'Emitter':'Receiver'}</div>
        <h3>Seed {sample.seed}</h3>
        <table><thead><tr><th>Screen</th><th>Reference</th><th>Comparison</th></tr></thead>
          <tbody>{choices.map(([id,name])=><tr class={metric===id?'pt-chosen':''}>
            <td><button onClick={()=>{setMetric(id);mark(false);}}>{name}</button></td>
            <td>{num(+sample.first[id])}</td><td>{num(+sample.second[id])}</td>
          </tr>)}</tbody>
        </table>
        {!weighted&&<><p>Recreate either run with its recorded seed. This replaces the live settings for both arrays. Only side {side} is checked against this record.</p>
        <div class="pt-actions"><button onClick={()=>sendTrial(sample.first)}>Run reference</button>
          <button class="pt-apply" onClick={()=>sendTrial(sample.second)}>Run comparison</button></div></>}
      </article>
    </div>
  </>;
}
export default function PairedTrials(){
  const [side,choose]=useState('A');
  const [mode,select]=useState('geometry');
  const [probability,load]=useState();
  const [error,warn]=useState('');
  const [attempt,retry]=useState(0);
  useEffect(()=>{
    if(mode!=='sensitivity'||probability)return;
    const job=new AbortController();
    warn('');
    fetch('/innervation/paired-sensitivity.csv',{signal:job.signal})
      .then(r=>r.ok?r.text():Promise.reject(Error('Sensitivity table unavailable.')))
      .then(text=>load(parseTrials(text,300)))
      .catch(e=>{if(!job.signal.aborted)warn(e.message);});
    return ()=>job.abort();
  },[mode,attempt]);
  const data=mode==='loss'?lossRecords:mode==='geometry'?pairs:probability;
  return <section class="pt-lab">
    <header class="bi-shelf-head">
      <div><span class="bi-label">Paired study · 90 days</span><h2>Which change made the difference?</h2></div>
      <p>Compare two conditions with the same random seed. Each line joins two simulations. Select one to inspect its counts. The design and link studies also support live replay.</p>
    </header>
    <div class="pt-tools">
      <div><button aria-pressed={side==='A'} onClick={()=>choose('A')}>A · Graft to nerve</button><button aria-pressed={side==='B'} onClick={()=>choose('B')}>B · Nerve to graft</button></div>
      <div><button aria-pressed={mode==='geometry'} onClick={()=>select('geometry')}>190 design trials</button><button aria-pressed={mode==='sensitivity'} onClick={()=>select('sensitivity')}>300 link trials</button><button aria-pressed={mode==='loss'} onClick={()=>select('loss')}>40 loss trials</button></div>
    </div>
    <p>{mode==='loss'?'How many additional cells would survive if one risk term fell by a quarter? Compare a compact reference with a single change. This archived model (284538a) separates early injury and accumulated damage. Their weights are hypothetical, and only the compact designs were perturbed.':
      mode==='geometry'?'The paired pad positions share identical growth. Compare offset and centered with all other conditions held fixed to isolate electrode placement. The axial cue is hypothetical.':
     'The link percentage is an assumed conversion probability after an encounter. More links can also mean more competing partners. Choose the sustained measure to require a pass every day from day 76 through day 90.'}</p>
    {data ? <Comparison key={side+mode} dataset={data} side={side} mode={mode}/> :
      error?<p role="alert">{error} <button onClick={()=>retry(attempt+1)}>Retry</button></p>:<p role="status">Reading the paired trials…</p>}
    <div class="bi-next"><a href="/innervation/Compact-Array-Comparison.png" download>Array drawing · PNG ↓</a><a href="#report">Open the 90-day report</a><a href="#arrayData">Live data &amp; assumptions</a><a href="#merkel">Compare Merkel layouts →</a></div>
  </section>;
}
