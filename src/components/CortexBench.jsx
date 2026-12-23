import {useMemo, useState} from 'preact/hooks';
import {extrema, geometries, exportObservations, seriesObservations, sampleObservation} from '../lib/cortex/bench.js';
import '../styles/cortex-bench.css';

const colors = ['#79e5cb','#ffbf72','#96baff','#ec98c7'];
const fmt = n => n == null ? '—' : Number(n.toPrecision(4)).toString();
function download(rows) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([exportObservations(rows)], {type:'application/json'}));
  link.download = 'cortical-responses.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
}

// Plot at measured times, never align events or silently upsample a recording.
function Signal({rows, field, title, unit, time, seek, duration}) {
  const graph = useMemo(() => {
    const traces = rows.flatMap((r,i) => r[field] && (field !== 'stimulus' || r.inputUnit === unit)
      ? [{values:r[field], times:r.timeMs, color:colors[i]}] : []);
    if (!traces.length) return null;
    const ranges = traces.map(t => extrema(t.values));
    const hi = Math.max(...ranges.map(r => r.hi)), lo = Math.min(...ranges.map(r => r.lo));
    const y = v => hi === lo ? 41 : 74 - 65*(v-lo)/(hi-lo);
    return <>{[lo,hi].map((v,i) => <text x="1" y={i?13:77}>{fmt(v)}</text>)}
      <path d="M63 9H419 M63 74H419" stroke="#375755" />
      {traces.map(({values,times,color},j) =>
        <polyline stroke={color} stroke-width="1.7" fill="none" stroke-dasharray={j?'5 3':undefined}
          points={Array.from(values,(v,k) => (63+355*times[k]/duration).toFixed(2)+','+y(v).toFixed(2)).join(' ')} />)}
    </>;
  },[rows,field,unit,duration]);
  const x=63+355*time/duration;
  return <div class="cx-signal"><strong>{title} · {unit}</strong>
    {graph ? <svg role="img" aria-label={title} viewBox="0 0 424 85" onClick={e=>{
      const r=e.currentTarget.getBoundingClientRect();
      seek(Math.max(0,Math.min(1,((e.clientX-r.left)*424/r.width-63)/355))*duration);
    }}>{graph}<path d={`M${x} 3V81`} stroke="#f6ebce" /></svg>
    : <p>No recording lead for this geometry.</p>}</div>;
}

export default function CortexBench({kind, change, count, setCount, busy, action, current, frame,
  seek, play, playing, series, compare, progress, cancel, inspect, dirty, cohort, focus, lead, identity, onStudy, studyError}) {
  const [pin,setPin] = useState(null);
  const [amplitude,setAmplitude] = useState('10'), [contact,setContact] = useState(3);
  const [overlay,setOverlay] = useState(true);
  const linked = useMemo(()=>series ? seriesObservations(series) : [],[series]);
  const studying = onStudy && overlay;
  const rows = useMemo(()=>{
    if (studying) return linked;
    if (!current) return [];
    const same = pin?.timeMs===current.timeMs && pin.kind===current.kind &&
      pin.id===current.id && pin.measured===current.measured;
    return pin && !same ? [current,pin] : [current];
  },[studying,linked,pin,current]);
  const geometry=kind==='population'||kind==='single'?'point':kind;
  const end=Math.max(...rows.map(r=>r.timeMs.at(-1)),.001);
  const time=current?.timeMs[frame] ?? 0;


  return <section class="cx-bench" aria-label="Cortical experiment">
    <div class="cx-controls">
      <label>Electrode model<select value={geometry} disabled={busy}
        onChange={e=>{
          const geometry=e.currentTarget.value;
          if(studying) inspect(geometry==='point'?'population':geometry,time);
          else change(geometry==='point'?'single':geometry);
        }}>
        {Object.entries(geometries).map(([key,label])=><option value={key}>{label}</option>)}
      </select></label>
      <label>Cells<select disabled={busy||kind==='disk'} value={count} onChange={e=>setCount(+e.currentTarget.value)}>
        {Array.from({length:Math.max(cohort,count)},(_,i)=><option value={i+1}>{i+1}</option>)}
      </select></label>
      {focus}{lead}
      <div class="cx-identity">{current ? <><b>Specimen {current.specimen}</b>
        <small>{current.count} simulated{current.measured ? '' : ' · Membrane only'}{dirty?' · previous run':''}</small></>
        : identity ?? <span>{kind==='disk'?'One complete morphology':kind==='interface'?'Calibrated shank placement':count===1?'Single reconstruction':'Independent cortical cells'}</span>}</div>
      {action}
    </div>
    <details class="cx-series" open={!!progress || !!studyError}>
      <summary>{series?'Linked study · '+series.shank.config.amplitudeUa+' µA on pad '+(series.contact+1)+' · settings and results':'Compare one pulse across all three electrode models'}</summary>
      <p>Use human specimen 601927090 across all three electrodes. The point and disk share a source center and cell pose. The shank uses its calibrated placement. Each uses a 40 µm mesh and one pulse at 5 ms with 200 µs phases and a 100 µs gap.</p>
      <p>Opening each result replaces that electrode’s setup. The full study may take several minutes.</p>
      <div class="cx-study-inputs">
        <label>Current · µA<input type="number" min="0" max="100" step="any" value={amplitude} disabled={busy} onInput={e=>setAmplitude(e.currentTarget.value)}/></label>
        <label>Shank drive<select value={contact} disabled={busy} onChange={e=>setContact(+e.currentTarget.value)}>
          {Array.from({length:8},(_,i)=><option value={i}>Pad {i+1}</option>)}
        </select></label>
        <button disabled={busy||amplitude===''||!(+amplitude>=0&&+amplitude<=100)}
          onClick={()=>{setOverlay(true);compare({amplitudeUa:+amplitude,contact});}}>Run linked study</button>
        {progress && <><span role="status">{progress}</span><button onClick={cancel}>Cancel study</button></>}
        {series && <button disabled={busy} onClick={()=>{
          if(!onStudy) inspect('population',time);
          setOverlay(!studying);
        }}>{studying?'Inspect current run':'Show study overlay'}</button>}
      </div>
      {studyError && <p role="alert">{studyError}</p>}
      {series && <p>Completed at {series.shank.config.amplitudeUa} µA on pad {series.contact+1}. The disk and point source share a center and cell pose. Their boundaries and returns differ. The shank uses its calibrated placements. The point target is part of the population, so its voltage is identical. {series.population.cells.filter(c=>!c.somaMv).length} excluded point placements contribute no signal. The disk has no recording model.</p>}
    </details>
    {rows.length>0 && current && <div class="cx-observations" inert={progress ? true : undefined}>
      <div class="cx-observations-header"><span>{studying?'Linked study · stored results':'Experiment signals'}</span>
        {!studying && <button onClick={()=>setPin(pin?null:current)}>{pin?'Clear reference':'Pin response'}</button>}
        <button onClick={()=>download(rows)}>Export traces</button>
      </div>
      <div class="cx-curves">
        <Signal rows={rows} field="stimulus" title={studying?'Shared pulse':kind==='interface'?'Pad current':'Input'} unit={rows[0].inputUnit} time={time} seek={seek} duration={end}/>
        <Signal rows={rows} field="somaMv" title="Soma" unit="mV" time={time} seek={seek} duration={end}/>
        <Signal rows={rows} field="neuralUv" title={!studying && !current.neuralUv && pin?.neuralUv?'Pinned recording':'Neural signal'} unit="µV" time={time} seek={seek} duration={end}/>
      </div>
      <div class="cx-transport"><button onClick={play}>{playing?'Pause':'Play'}</button>
        <input type="range" aria-label="Experiment time" min={0} max={current.timeMs.length-1} value={frame} onInput={e=>seek(current.timeMs[+e.currentTarget.value])}/>
        <output>{time.toFixed(2)} / {fmt(current.timeMs.at(-1))} ms</output>
      </div>
      <div class="cx-conditions">{rows.map((row,i)=>{
        const sample=sampleObservation(row,time);
        const offset=sample && Math.abs(sample.timeMs-time)>1e-6;
        return <button style={{'--curve':colors[i]}} aria-pressed={studying?row.kind===kind:undefined} disabled={!studying||busy}
          onClick={()=>inspect(row.kind,time)}>
          <b>{!studying && i?'Pinned · ':''}{row.label} · {row.specimen}</b>
          <span class="cx-instant">{sample ?
            <>{fmt(sample.somaMv)} mV{row.measured ? ' · '+fmt(sample.neuralUv)+' µV at '+row.measured : ''}
              {offset && ' · '+fmt(sample.timeMs)+' ms'}</> : 'Outside replay window'}</span>
          <span>{row.count} {row.count===1?'cell':'cells'} · peak {fmt(row.peakSomaMv)} mV
            {row.measured && ' · '+fmt(row.neuralPeakToPeakUv)+' µV p-p'}</span>
        </button>;
      })}</div>
      {pin&&!studying&&pin.timeMs.at(-1)!==current.timeMs.at(-1)&&<small>The plots span {fmt(end)} ms. Replay follows the current run’s time range.</small>}
      {pin&&!studying&&pin.inputUnit!==current.inputUnit&&<small>Different input units. Only the current drive is plotted.</small>}
      {studying && <small>Select a result to inspect its scene at this time. Both point traces share the same target. {series.population.cells.filter(c=>!c.somaMv).length} unsupported placements are excluded. The disk has no recording lead.</small>}
      {rows.some(row=>row.measured) && <small>Readouts show soma voltage and neural signal at the cursor. Peak-to-peak (p-p) values span each recording and exclude stimulus artifact.</small>}
    </div>}
  </section>;
}
