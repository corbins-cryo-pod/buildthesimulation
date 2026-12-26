import {Field, fmt} from './Instrumentation.jsx';

function PulsePreview({settings, dirty}) {
  const {stimAmplitudeUa:amp, pulseWidthMs:width, pulseGapMs:gap, pulseCount:count} = settings;
  const w = 172 * width / (2 * width + gap);
  const g = 172 - 2 * w;
  const h = Math.sign(amp) * 15;
  const path = 'M0 26 H30 V' + (26-h) + ' h' + w + ' V26 h' + g + ' V' + (26+h) + ' H202 V26 H232';
  return <div class="bw-pulse">
    <div><span>{dirty ? 'Draft' : 'Pulse'} · {count} × {fmt(2*width+gap,4)} ms</span><span>{fmt(Math.abs(amp*width),5)} nC / phase</span></div>
    <svg viewBox="0 0 232 52" role="img" aria-label={'Single pulse with first phase ' + amp + ' microamps, normalized amplitude'}>
      <path d="M0 26 H232" stroke="currentColor" opacity=".28" />
      <path d={path} fill="none" stroke="currentColor" strokeWidth="1.8" />
      <text x="1" y="12">+</text>
      <text x="1" y="47">−</text>
      <text x="231" y="12" textAnchor="end">µA</text>
    </svg>
    <span>One pulse · normalized amplitude</span>
  </div>;
}

export default function BridgeControls({settings, setSettings, busy, dirty, tab, setTab, reduced, setReduced, progress,
  update, cancel, launch, discard, expanded, onExpand, loadingError}) {
  const stepOptions=[...new Set([.0025,.005,.01,settings.dtMs])].filter(dt=>Math.abs(settings.sampleDtMs/dt-Math.round(settings.sampleDtMs/dt))<1e-7).sort((a,b)=>a-b);
  const f=(name,label,unit,min,max,step=1)=><Field key={name} name={name} label={label} unit={unit} min={min} max={max} step={step} value={settings[name]} onChange={update}/>;
  return <aside class={'bh-controls' + (expanded ? ' bw-open' : '')} id="bridge-settings">
    <header>
      <h2>Experiment settings</h2>
      <span>{busy?'Solving':dirty?'Modified':'Ready'}</span>
      <button class="bw-toggle" aria-expanded={expanded} aria-controls="bw-control-set" onClick={() => onExpand(!expanded)}>{expanded?'Close':'Edit'}</button>
    </header>
    <div id="bw-control-set">
      <div class="bh-control-tabs">
        {[['stimulus','Stimulus'],['construct','Construct'],['coupling','Coupling']].map(([id,name])=>
          <button key={id} aria-pressed={tab===id} onClick={()=>setTab(id)}>{name}</button>)}
      </div>
      <fieldset disabled={busy}><div class="bh-control-body">
        {tab==='stimulus'&&<>
          <PulsePreview settings={settings} dirty={dirty} />
          {f('stimAmplitudeUa','First-phase current','µA',-100,100,.5)}
          {f('pulseWidthMs','Phase duration','ms',.05,2,.05)}
          {f('pulseGapMs','Interphase gap','ms',0,1,.05)}
          {f('pulseCount','Pulse count','pulses',1,4)}
          {f('pulseIntervalMs','Pulse interval','ms',5,30,1)}
          <p class="bh-note">A negative current delivers the cathodic phase first. The opposite phase balances its charge. The recording window extends to cover the pulse train.</p>
          <h3>Stimulating contact</h3>
          {f('stimXUm','Longitudinal position','µm',-250,300,10)}
          {f('stimYUm','Lateral position','µm',-200,200,10)}
          {f('stimDistanceUm','Contact height','µm',30,400,5)}
          {f('contactRadiusUm','Contact radius','µm',2,50,1)}
        </>}
        {tab==='construct'&&<>
          {f('graftCount','Engineered neurons','cells',1,4)}
          {f('hostCount','Host neurons','cells',1,5)}
          {f('axonLengthUm','Tract length','µm',300,2500,100)}
          {f('axonDiameterUm','Axon diameter','µm',.6,5,.2)}
          {f('scaffoldRadiusUm','Scaffold radius','µm',55,200,5)}
          {f('sodiumScale','Na conductance scale','×',.1,2,.1)}
          {f('potassiumScale','K conductance scale','×',.5,2,.1)}
          {f('axialResistivityOhmCm','Axial resistivity','Ω·cm',50,200,10)}
          <p class="bh-note">Each neurite has active membrane compartments. The scaffold defines a geometric boundary. The model assumes uniform conductivity through it.</p>
        </>}
        {tab==='coupling'&&<>
          {f('connectedHosts','Connected host targets','cells',0,settings.hostCount)}
          {f('synapticWeightUs','Each connection','µS',0,.1,.0005)}
          {f('synapticDelayMs','Synaptic delay','ms',.1,5,.1)}
          {f('synapticDecayMs','Decay constant','ms',2,8,.5)}
          <p class="bh-note">A spike at the end of a graft branch triggers a conductance with finite rise and decay. A zero-weight junction preserves the structure and passes no synaptic current.</p>
          <h3>Recording &amp; tissue</h3>
          {f('recordDistanceUm','Recording height','µm',45,400,5)}
          {f('recordXOffsetUm','Recording offset','µm',-200,200,10)}
          {f('recordRadiusUm','Recording radius','µm',2,40,1)}
          {f('conductivitySPerM','Conductivity','S/m',.1,.6,.025)}
        </>}
        <details class="bh-numerics">
          <summary>Resolution &amp; computation</summary>
          <label class="bh-field"><span>Solver time step<small>ms</small></span>
            <select aria-label="Solver time step (ms)" value={settings.dtMs} onChange={e=>update('dtMs',+e.currentTarget.value)}>
              {stepOptions.map(v=><option key={v} value={v}>{v}{[.0025,.005,.01].includes(v)?'':' (imported)'}</option>)}
            </select>
          </label>
          {f('segmentLengthUm','Maximum segment','µm',6.25,50,6.25)}
          {f('durationMs','Experiment duration','ms',15,100,5)}
          <label class="bh-check">
            <input type="checkbox" checked={reduced} onChange={e=>{
              const checked=e.currentTarget.checked;
              cancel();
              setReduced(checked);
              setSettings(s=>({...s,graftCount:checked?1:2,hostCount:checked?2:3,connectedHosts:Math.min(s.connectedHosts,checked?2:3)}));
            }}/>Reduced population
          </label>
          <p class="bh-note">Reduced mode starts with one graft and two host cells. The default step is 0.005 ms with 25 µm segments. Changing population preserves the current solver resolution.</p>
        </details>
      </div></fieldset>
      <div class="bh-control-footer">
        <button class="bh-primary" onClick={launch} disabled={busy}>{busy?'Calculating…':dirty?'Calculate changes':'Run experiment'}</button>
        {busy?<button onClick={cancel}>Cancel</button>:dirty&&<button onClick={discard}>Revert</button>}
        {busy&&<progress aria-label="Electrical calculation" max="1" value={progress}/>}
        <p aria-live="polite">{busy?'Solving active compartments · '+Math.round(progress*100)+'%':dirty?'The display still shows the last completed calculation.':'Run the experiment to apply changes.'}</p>
        {loadingError&&<a href="#living-bridge">Check calculation message</a>}
      </div>
    </div>
  </aside>;
}
