import {useEffect, useRef, useState} from 'preact/hooks';
import {pointTrialPlan, trialConfig} from '../lib/cortex/point-trials.js';
import '../styles/cortex-trials.css';

const fmt = value => Number(value.toPrecision(5)).toString();
const axes = ['X','Y','Z'];
const labels = {
  control:'No drive', nominal:'Current setup', candidate:'Candidate', refined:'Half timestep',
};
function condition(row) {
  if (row.kind !== 'shift') return labels[row.kind];
  const axis = row.offsetUm.findIndex(value => value !== 0);
  return axes[axis]+' '+(row.offsetUm[axis]>0 ? '+' : '')+row.offsetUm[axis]+' µm';
}

function exportStudy(study) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(study,null,2)],{type:'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'cortical-'+study.operation+'.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}

function Evidence({study, onAdopt, busy}) {
  const {rows, verdict, config} = study;
  const sweep = study.operation === 'optimize';
  const many = study.settings?.count > 1;
  const candidates = rows.filter(row=>row.kind==='candidate' && !row.reason);
  const match = candidates.find(row=>row.current===verdict.recommendedCurrent);
  const [choice,setChoice] = useState(match ? String(match.current) : '');
  const selected = candidates.find(row=>String(row.current)===choice);
  return <div class="cx-trial-evidence">
    <div class="cx-trial-row">
      <strong role="status">{verdict.reason ?? (match
        ? 'Lowest qualifying current tested · '+fmt(match.current)+' '+match.unit
        : verdict.agreement ? 'Soma event and waveform counts agree across checks.'
          : 'Soma event or waveform counts changed across checks.')}</strong>
      {sweep && <>
        <label>Tested current<select disabled={busy} value={choice} onChange={e=>setChoice(e.currentTarget.value)}>
          <option value="">Select</option>
          {candidates.map(row=><option value={row.current} key={row.current}>{fmt(row.current)} {row.unit}</option>)}
        </select></label>
        <button disabled={busy || !selected} onClick={()=>onAdopt(trialConfig(config,selected))}>Use tested current</button>
      </>}
      <button onClick={()=>exportStudy(study)}>Export checks</button>
    </div>
    {selected && selected!==match && <p>Manual choice. The current will change without rerunning the experiment.</p>}
    <div class="cx-trial-table" tabIndex="0" role="region" aria-label="Trial evidence">
      <table>
        <thead><tr><th>Test</th><th>Current</th>{!sweep && <th>Step</th>}
          <th>Target soma</th><th>First crossing</th>{many && <><th>Neighbors with waveform</th><th>Excluded</th></>}
        </tr></thead>
        <tbody>{rows.map((row,i)=>{
          const cell = row.cells?.[0];
          return <tr key={i} data-match={row===selected}>
            <th scope="row">{condition(row)}</th>
            <td>{fmt(row.current)} {row.unit}</td>
            {!sweep && <td>{fmt(row.dtMs)} ms</td>}
            {row.reason ? <td colSpan={many?4:2}>{row.reason}</td> : <>
              <td>{cell.status==='excluded' ? 'Excluded' : cell.status==='crossing' ? 'Crossing only'
                : cell.waveforms ? cell.waveforms+' waveform'+(cell.waveforms===1?'':'s') : 'No crossing'}</td>
              <td>{cell.firstSomaMs==null?'—':fmt(cell.firstSomaMs)+' ms'}</td>
              {many && <><td>{row.neighborResponses} of {row.cells.slice(1).filter(c=>c.status!=='excluded').length} tested</td>
                <td>{row.excluded}</td></>}
            </>}
          </tr>;
        })}</tbody>
      </table>
    </div>
    <details>
      <summary>Cell evidence and limits</summary>
      <p>{study.scope}</p>
      {rows.map((row,i)=>row.cells && <details key={i}>
        <summary>{condition(row)} · {fmt(row.current)} {row.unit}</summary>
        <ul>{row.cells.map((cell,j)=><li key={cell.modelId}>
          {j ? 'Neighbor '+j : 'Target'} · {cell.modelId.split('/')[0].split('-').at(-1)} · {cell.reason ??
            cell.localCompartments+' compartments crossed −25 mV · '+cell.crossings+' soma events · '+cell.waveforms+' waveforms'}
        </li>)}</ul>
      </details>)}
    </details>
  </div>;
}

// Remount when the physical experiment changes. No prior worker can publish
// a late answer against a different cell, pose, placement seed or waveform.
export default function CortexTrials(props) {
  const {operation,config,settings} = props;
  if (!['optimize','verify'].includes(operation)) return null;
  return <Trials key={JSON.stringify([operation,config,settings])} {...props}/>;
}

function Trials({operation,config,settings,busy,onBusy,onAdopt}) {
  const sweep = operation === 'optimize';
  const clamp = config.protocol.mode === 'intracellular-current';
  const many = settings?.count > 1;
  const unit = clamp ? 'nA' : 'µA';
  const limit = clamp ? 2 : 100;
  const current = clamp ? config.protocol.injectionNa : config.protocol.amplitudeUa;
  const center = current>0 ? current : clamp ? 1.2 : 40;
  const [minimum,setMinimum] = useState(fmt(center*.5));
  const [maximum,setMaximum] = useState(fmt(Math.min(limit,center*1.5)));
  const [count,setCount] = useState(3);
  const [axis,setAxis] = useState(0);
  const [shift,setShift] = useState('5');
  const [status,setStatus] = useState(null);
  const [result,setResult] = useState(null);
  const [error,setError] = useState('');
  const worker = useRef(null);

  function terminate() {
    if (!worker.current) return;
    worker.current.terminate();
    worker.current = null;
    onBusy(false);
  }
  useEffect(()=>terminate,[]);
  function stop(message='') {
    terminate();
    setStatus(null);
    setError(message);
  }
  function start() {
    if (worker.current || busy) return;
    const data = {operation,config,settings,minimum:+minimum,maximum:+maximum,count,axis,shiftUm:+shift};
    setError('');
    setResult(null);
    try {
      const plan = pointTrialPlan(data);
      const job = new Worker(new URL('../lib/cortex/point-trials-worker.js',import.meta.url),{type:'module'});
      worker.current = job;
      onBusy(true);
      setStatus({stage:'Loading cells', index:1,total:plan.length,progress:0});
      job.onmessage = ({data})=>{
        if (worker.current!==job) return;
        if (data.type==='progress') setStatus(data);
        else if (data.type==='result') {
          setResult(data.result);
          stop();
        } else stop(data.message || 'The study could not finish.');
      };
      job.onerror = event=>{
        if (worker.current===job) stop(event.message || 'The study worker could not start.');
      };
      job.postMessage(data);
    } catch (e) { stop(e.message); }
  }

  const title = sweep ? many ? 'Target selectivity' : 'Current sweep' : 'Response stability';
  const checks = sweep ? count+1 : clamp ? 3 : 5;
  const cells = settings?.count ?? 1;
  return <section class="cx-trials" aria-label={title}>
    <div class="cx-trial-row">
      <h2>{title}</h2>
      <span>{clamp?'Somatic clamp':config.protocol.sourceContactIds.join(' → ')} · {fmt(current)} {unit}</span>
    </div>
    <p>{sweep
      ? 'Find the lowest tested current with a positive soma peak and recovery below −25 mV.' +
        (many ? ' Every neighbor must stay below the soma threshold.' : clamp ? '' : ' Add neighbors to measure selectivity.')
      : 'Compare the configured response against zero drive and repeat with half the timestep.' +
        (clamp ? '' : ' Test both directions along one axis while the cells stay fixed.')}
      {' '}{checks} trials · {many?cells+' cells each':'one cell'}.
      {cells*checks>12 && ' A large comparison can take several minutes.'}</p>
    <div class="cx-trial-row">
      <fieldset disabled={busy || !!status} onInput={()=>{setResult(null);setError('');}}>
        {sweep ? <>
          <label>From · {unit}<input type="number" min="0" max={limit} step="any" value={minimum} onInput={e=>setMinimum(e.currentTarget.value)}/></label>
          <label>To · {unit}<input type="number" min="0" max={limit} step="any" value={maximum} onInput={e=>setMaximum(e.currentTarget.value)}/></label>
          <label>Currents<select value={count} onChange={e=>setCount(+e.currentTarget.value)}>
            {[2,3,4,5,6,7].map(v=><option key={v} value={v}>{v}</option>)}
          </select></label>
        </> : !clamp && <>
          <label>Shift axis<select value={axis} onChange={e=>setAxis(+e.currentTarget.value)}>
            {axes.map((label,i)=><option key={label} value={i}>{label}</option>)}
          </select></label>
          <label>Shift ±µm<input type="number" min="1" max="50" step="any" value={shift} onInput={e=>setShift(e.currentTarget.value)}/></label>
        </>}
        <button class="cx-primary" onClick={start}>{sweep?'Run sweep':'Run checks'}</button>
      </fieldset>
      {status && <>
        <span role="status">Trial {status.index} of {status.total} · {status.stage} · {Math.round(100*status.progress)}%</span>
        <button onClick={()=>stop()}>Cancel checks</button>
      </>}
    </div>
    {error && <p role="alert">{error}</p>}
    {result && <Evidence study={result} onAdopt={onAdopt} busy={busy}/>}
  </section>;
}
