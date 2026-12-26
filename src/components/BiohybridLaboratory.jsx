import SimHero from './SimHero.jsx';
import {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'preact/hooks';
import {DEFAULT_SETTINGS, normalizeSettings, createGeometry} from '../lib/biohybrid/model.js';
import {PRESETS} from '../lib/biohybrid/presets.js';
import {VOLTAGE_STOPS} from '../lib/biohybrid/colors.js';
import {experimentJSON, parseExperiment, simulationCSV, spikeCSV, MODEL_VERSION} from '../lib/biohybrid/export.js';
import {Metric, Plot, Raster, TRACE_COLORS, fmt} from './biohybrid/Instrumentation.jsx';
import {Scene, Anatomy2D} from './biohybrid/Anatomy.jsx';
import GrowthPanel from './biohybrid/GrowthPanel.jsx';
import RecordingSources from './biohybrid/RecordingSources.jsx';
import ProtocolWorkbench from './biohybrid/ProtocolWorkbench.jsx';
import BridgeControls from './biohybrid/BridgeControls.jsx';
import Pathway from './biohybrid/Pathway.jsx';
import '../styles/biohybrid.css';
import '../styles/bridge-workbench.css';

const DEFAULT_GEOMETRY = createGeometry({...DEFAULT_SETTINGS});
const VM_RANGE = [-90, 55];
const VOLTAGE_GRADIENT = 'linear-gradient(90deg,' + VOLTAGE_STOPS.map(([v,color])=>color+' '+(v+90)/130*100+'%').join(',')+')';
const resources = [
  {href:'/simulations/biohybrid-interface/questions/',label:'34 crucial questions & answers'},
  {href:'/simulations/biohybrid-interface/methods/',label:'Methods & validation'},
];

function download(text,type,name) {
  const url=URL.createObjectURL(new Blob([text],{type}));
  const a=document.createElement('a');
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

function membraneSeries(result) {
  return ['graft-1','graft-1:terminal','host-1'].map((id,i)=>{
    const trace=result?.traces.find(t=>t.id===id);
    return trace?{...trace,color:TRACE_COLORS[i]}:null;
  }).filter(Boolean);
}

function observation(result, title) {
  const m=result.metrics;
  const detail={
    id:'bridge', title,
    settings:result.settings,
    metrics:[
      {label:'Hosts recruited',value:m.recruitedHosts+' / '+m.hostCount},
      {label:'Tip − soma',value:Number.isFinite(m.conductionDelayMs)?fmt(m.conductionDelayMs,3)+' ms':'No paired crossings'},
      {label:'Recording 2',value:fmt(m.recordingPeakToPeakUv[1],3)+' µV p–p'},
    ],
    note:m.graftCount+' graft · '+result.settings.durationMs+' ms · '+fmt(result.settings.stimAmplitudeUa)+' µA first phase. Recruitment counts host soma spikes. Run matched controls to test synaptic dependence.',
  };
  window.dispatchEvent(new CustomEvent('biohybrid:result',{detail}));
}

function RunComparison({pinned, result, onSwap, disabled}) {
  const before=pinned.result.metrics, now=result.metrics;
  const rows=[
    ['Recruited hosts / cells',before.recruitedHosts,now.recruitedHosts,0],
    ['Tip − graft soma / ms',before.conductionDelayMs,now.conductionDelayMs,3],
    ['Host − graft soma / ms',before.relayDelayMs,now.relayDelayMs,3],
    ['Recording 2 / µV p–p',before.recordingPeakToPeakUv[1],now.recordingPeakToPeakUv[1],3],
  ];
  const changes=Object.keys(DEFAULT_SETTINGS).filter(k=>pinned.result.settings[k]!==result.settings[k]);
  return <section class="bh-comparison" id="bridge-comparison">
    <header><h3>Pinned · {pinned.label}</h3>
      <button disabled={disabled||result===pinned.result} onClick={onSwap}>Swap runs</button>
    </header>
    <table><thead><tr><th>Measurement</th><th>Pinned</th><th>Current</th><th>Change</th></tr></thead>
      <tbody>{rows.map(([label,a,b,precision])=><tr key={label}>
        <td>{label}</td><td>{fmt(a,precision)}</td><td>{fmt(b,precision)}</td>
        <td>{Number.isFinite(a)&&Number.isFinite(b)?fmt(b-a,precision):'—'}</td>
      </tr>)}</tbody>
    </table>
    {changes.length?<details><summary>Changed settings ({changes.length})</summary>
      <table><thead><tr><th>Parameter</th><th>Pinned</th><th>Current</th></tr></thead>
        <tbody>{changes.map(k=><tr key={k}><td>{k}</td><td>{String(pinned.result.settings[k])}</td><td>{String(result.settings[k])}</td></tr>)}</tbody>
      </table></details>:<p>Change a setting and calculate again. The dashed curves will retain the pinned values.</p>}
  </section>;
}

export default function BiohybridLaboratory({integrated=false, active=true}={}) {
  const [settings,setSettings]=useState({...DEFAULT_SETTINGS}),[preset,setPreset]=useState('functional');
  const [result,setResult]=useState(null),[label,setLabel]=useState(PRESETS[0].title);
  const [pinned,setPinned]=useState(null),[busy,setBusy]=useState(false),[progress,setProgress]=useState(0),[error,setError]=useState('');
  const [time,setTime]=useState(0),[playing,setPlaying]=useState(false),[speed,setSpeed]=useState(4);
  const [view,setView]=useState('2d'),[focus,setFocus]=useState(null),[selected,setSelected]=useState(null);
  const [tab,setTab]=useState('stimulus'),[recordMode,setRecordMode]=useState('neural'),[reduced,setReduced]=useState(false);
  const [unavailable,setUnavailable]=useState(''),[scaffold,setScaffold]=useState(true),[clip,setClip]=useState(false);
  const [clipValue,setClipValue]=useState(.55),[theme,setTheme]=useState('light'),[growthOpen,setGrowthOpen]=useState(false);
  const [expanded,onExpand]=useState(false),[labels,setLabels]=useState(true),[thickness,setThickness]=useState(2);
  const [reset,setReset]=useState(0),[fitReturn,setFitReturn]=useState(false);
  const worker=useRef(null),runId=useRef(0),fileInput=useRef(null),started=useRef(false);
  const selectedPreset=PRESETS.find(p=>p.id===preset);
  const dirty=!!result&&JSON.stringify(settings)!==JSON.stringify(result.settings);
  const geometry=result?.geometry??DEFAULT_GEOMETRY;
  const frame=result?Math.max(0,Math.min(result.timeMs.length-1,Math.round(time/result.settings.sampleDtMs))):0;
  const voltages=useMemo(()=>result?.voltageMv.subarray(frame*geometry.nodes.length,(frame+1)*geometry.nodes.length),[result,frame]);
  const options=useMemo(()=>({theme,scaffold,tissue:true,clip:clip?clipValue:null,diameterExaggeration:thickness,labels,fitReturn}),[theme,scaffold,clip,clipValue,thickness,labels,fitReturn]);
  const growthAnchor=integrated?'bridge-growth':'growth';
  const cancel=()=>{
    ++runId.current;
    worker.current?.terminate();
    worker.current=null;
    setBusy(false);setPlaying(false);setError('');
  };
  const update=(name,value)=>{
    cancel();
    if(name==='hostCount'||name==='graftCount')setReduced(false);
    setSettings(s=>{
      const next={...s,[name]:value};
      if(name==='hostCount')next.connectedHosts=Math.min(next.connectedHosts,value);
      if(['pulseCount','pulseIntervalMs','pulseWidthMs','pulseGapMs'].includes(name)){
        const end=next.stimStartMs+(next.pulseCount-1)*next.pulseIntervalMs+2*next.pulseWidthMs+next.pulseGapMs;
        next.durationMs=Math.max(next.durationMs,Math.min(100,Math.ceil((end+8)/5)*5));
      }
      return next;
    });
  };
  const loadResult=(next,title)=>{
    setResult(next);setSettings(next.settings);setLabel(title);
    setTime(0);setSelected(null);setFocus(null);
  };
  const restoreControls=s=>{
    setSettings(s);
    setReduced(s.graftCount===1&&s.hostCount===2);
    setPreset('custom');
  };
  const launch=(draft=settings,runLabel=dirty?'Custom experiment':label)=>{
    cancel();
    const id=runId.current;
    setBusy(true);setProgress(0);
    try{
      const effective=normalizeSettings(draft);
      const w=new Worker(new URL('../lib/biohybrid/worker.js',import.meta.url),{type:'module'});
      worker.current=w;
      const finish=()=>{w.terminate();worker.current=null;setBusy(false);};
      w.onmessage=({data})=>{
        if(data.id!==id||id!==runId.current)return;
        if(data.type==='progress'){setProgress(data.progress);return;}
        if(data.type==='error'){setError(data.message);finish();return;}
        if(data.type==='result'){
          finish();
          loadResult(data.result,runLabel);
          setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
          observation(data.result, runLabel);
        }
      };
      w.onerror=e=>{
        if(id!==runId.current)return;
        setError(e.message||'Calculation worker could not start.');finish();
      };
      w.postMessage({id,settings:effective});
    }catch(e){cancel();setError(e.message);}
  };
  useEffect(()=>{
    const sync=()=>setTheme(document.documentElement.dataset.theme==='dark'?'dark':'light');
    sync();
    const ob=new MutationObserver(sync);
    ob.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    return()=>{++runId.current;worker.current?.terminate();ob.disconnect();};
  },[]);
  useEffect(()=>{
    if(!active||started.current)return;
    started.current=true;
    const mobile=window.matchMedia('(max-width:700px)').matches;
    setReduced(mobile);
    const initial=mobile?{...DEFAULT_SETTINGS,graftCount:1,hostCount:2,connectedHosts:2}:{...DEFAULT_SETTINGS};
    setSettings(initial);
    launch(initial,PRESETS[0].title);
  },[active]);
  useLayoutEffect(()=>{
    if(!active||!playing||!result)return;
    let id,previous=performance.now();
    const tick=now=>{
      if(now-previous>=33){
        const elapsed=(now-previous)*speed/1000;
        previous=now;
        setTime(t=>t+elapsed>result.settings.durationMs?0:t+elapsed);
      }
      id=requestAnimationFrame(tick);
    };
    id=requestAnimationFrame(tick);
    return()=>cancelAnimationFrame(id);
  },[active,playing,result,speed]);
  const choose=p=>{
    setPreset(p.id);
    setGrowthOpen(p.id==='growth');
    const next={...DEFAULT_SETTINGS,...p.settings};
    if(reduced)Object.assign(next,{graftCount:1,hostCount:2,connectedHosts:Math.min(2,next.connectedHosts)});
    setSettings(next);
    launch(next,p.title);
  };
  const block=()=>{
    setPinned({result,label});
    const next={...result.settings,synapticWeightUs:0};
    restoreControls(next);
    launch(next,'Matched run · synapses off');
  };
  const swap=()=>{
    cancel();setPinned({result,label});
    restoreControls(pinned.result.settings);
    loadResult(pinned.result,pinned.label);
  };
  const scrub=t=>{setPlaying(false);setTime(Math.max(0,Math.min(result?.settings.durationMs??40,t)));};
  const selectNode=index=>{
    const n=geometry.nodes[index];
    setSelected(n?index:null);
    if(n&&focus&&focus!==n.neuronId)setFocus(null);
  };
  const pick=(index,t)=>{scrub(t);selectNode(index);};
  const unavailableHandler=message=>{
    setUnavailable(typeof message==='string'?message:'WebGL is unavailable on this device.');
    setView('2d');
  };
  const traceSeries=useMemo(()=>{
    const list=membraneSeries(result);
    if(result&&Number.isInteger(selected)&&geometry.nodes[selected]){
      const n=geometry.nodes.length;
      list.push({id:'inspected',label:'Inspected #'+selected,color:TRACE_COLORS[4],
        values:Float64Array.from(result.timeMs,(_,i)=>result.voltageMv[i*n+selected])});
    }
    return list;
  },[result,selected]);
  const recordings=run=>run?.recordings.map((r,i)=>({id:r.id,label:r.label,values:r[recordMode+'Uv'],color:TRACE_COLORS[i+2]}))??[];
  const records=useMemo(()=>recordings(result),[result,recordMode]);
  const stimSeries=useMemo(()=>result?[{id:'stimulus',label:'Stimulating contact',values:result.stimulusUa,color:'#a37335'}]:[],[result]);
  const comparison=useMemo(()=>pinned?{times:pinned.result.timeMs,series:membraneSeries(pinned.result)}:null,[pinned]);
  const recordComparison=useMemo(()=>pinned?{times:pinned.result.timeMs,series:recordings(pinned.result)}:null,[pinned,recordMode]);
  const node=Number.isInteger(selected)?geometry.nodes[selected]:null,m=result?.metrics;
  const loadFile=async e=>{
    const input=e.currentTarget,file=input.files?.[0];
    if(!file)return;
    cancel();
    const importId=runId.current;
    try{
      if(file.size>1000000)throw new Error('Settings file is too large.');
      const doc=parseExperiment(await file.text());
      if(importId!==runId.current)return;
      restoreControls(doc.settings);onExpand(true);
      document.getElementById('bridge-settings')?.scrollIntoView({block:'start'});
    }catch(err){
      if(importId===runId.current){
        setError(err.message);
        document.getElementById('living-bridge')?.scrollIntoView({block:'start'});
      }
    }
    finally{input.value='';}
  };

  // These workbenches use the completed geometry, never the electrical
  // playhead. Avoid rebuilding protocol tables on each animation frame.
  const protocolPanel=useMemo(()=><ProtocolWorkbench result={result} disabled={busy} onApplySettings={(next,runLabel)=>{
      restoreControls(next);
      launch(next,runLabel);
      document.getElementById('living-bridge')?.scrollIntoView({behavior:'auto',block:'start'});
    }}/>,[result,busy]);
  const growthPanel=useMemo(()=>growthOpen&&<GrowthPanel geometry={geometry} onApply={count=>{
        cancel();
        setSettings(s=>({...s,connectedHosts:Math.min(s.hostCount,count)}));
        setTab('coupling');onExpand(true);
      }}/>,[growthOpen,geometry]);

  return <div class={'bh bridge-lab'+(integrated?' bw-integrated':'')} data-model-version={MODEL_VERSION}>
    {!integrated&&<SimHero kicker="Neural interface laboratories / Experimental series 02" title="Biohybrid Neural Interface Laboratory"
      intro="An engineered living bridge between electronics and neural tissue."
      links={[{href:'/simulations/biohybrid-innervation/',label:'90-day innervation'},...resources]} />}
    <header class="bw-index">
      <h2>Living bridge</h2>
      <nav class="bh-stage-nav" aria-label="Living bridge sections">
        <a href="#living-bridge">Anatomy</a>
        <a href="#bridge-pathway">Voltage map</a>
        <a href="#bridge-signals">Traces &amp; export</a>
        <a href="#recording-sources">Signal sources</a>
        <a href="#controlled-experiments">Controlled experiments</a>
        <a href={'#'+growthAnchor}>Growth model</a>
        {integrated&&<><a href="#bridge-questions">34 questions</a><a href="#bridge-methods">Methods</a></>}
      </nav>
    </header>
    <nav class="bh-experiments" aria-label="Biohybrid experiments">
      {PRESETS.map(p=><button key={p.id} aria-pressed={p.id===preset} onClick={()=>choose(p)}>
        <span>{p.number}</span>{p.title}
      </button>)}
    </nav>
    <div class="bh-experiment-description">
      <label class="bw-mobile-preset">Experiment
        <select value={preset} onChange={e=>choose(PRESETS.find(p=>p.id===e.currentTarget.value))}>
          {!selectedPreset&&<option value="custom" disabled>Custom settings</option>}
          {PRESETS.map(p=><option key={p.id} value={p.id}>{p.number} · {p.title}</option>)}
        </select>
      </label>
      <p>{selectedPreset?.description??'Custom or controlled-study case. Measurements describe the completed calculation.'}
        {growthOpen&&<a href={'#'+growthAnchor}> Inspect growth ↓</a>}
      </p>
      <span class="bw-model">Hodgkin–Huxley · {fmt(result?.settings.temperatureC??settings.temperatureC,1)} °C · Synthetic anatomy</span>
    </div>

    <div class="bh-workbench" id="living-bridge" onFocusCapture={e=>{if(e.target.type==='number')setPlaying(false);}}>
      <BridgeControls {...{settings,setSettings,busy,dirty,tab,setTab,reduced,setReduced,progress,update,cancel,expanded,onExpand}}
        launch={()=>{if(dirty)setPreset('custom');launch();}}
        discard={()=>{cancel();restoreControls(result.settings);}}
        loadingError={error} />
      <div class="bh-observation">
        <div class="bh-runbar">
          <div><span class={'bh-status-dot '+(busy?'is-busy':'')}/>
            <span role="status">{busy?'Calculating · '+Math.round(progress*100)+'%':result?m.graftCount+' graft / '+m.hostCount+' host · '+m.membraneCompartments+' active compartments':'Awaiting a calculation'}</span>
            {dirty&&<b>Settings changed</b>}
          </div>
          <div class="bh-run-actions">
            <button disabled={!result||busy} onClick={()=>setPinned({result,label})}>{pinned?'Replace pinned run':'Pin for comparison'}</button>
            {pinned?<><button onClick={()=>document.getElementById('bridge-comparison')?.scrollIntoView({block:'center'})}>Compare runs</button>
              <button onClick={()=>setPinned(null)}>Clear pin</button></>:
              <button onClick={block} disabled={busy||dirty||!m?.activeConnections}
                title="Pin this result and rerun with all synaptic weights at zero">Pin &amp; block synapses</button>}
          </div>
        </div>
        {error&&<p class="bh-error" role="alert">{error}</p>}

        <section class="bh-viewer" aria-label="Living bridge anatomy and replay">
          <div class="bh-viewbar">
            <div class="bh-view-tabs">
              {[['2d','2D projection'],['xz','Side view'],['3d','3D anatomy']].map(([id,name])=>
                <button key={id} aria-pressed={view===id} disabled={id==='3d'&&!!unavailable} onClick={()=>setView(id)}>{name}</button>)}
            </div>
            <div class="bw-focus"><span>Focus</span>
              <select aria-label="Focus neuron" value={focus??''} onChange={e=>{setFocus(e.currentTarget.value||null);setSelected(null);}}>
                <option value="">Complete construct</option>
                {geometry.neurons.map(n=><option key={n.id} value={n.id}>{n.label}</option>)}
              </select>
              {(view==='3d'||focus)&&<button onClick={()=>{setFocus(null);setReset(x=>x+1);}}>Reset view</button>}
            </div>
          </div>
          <div class="bh-viewport">
            {view==='3d'?
              <Scene {...{geometry,voltages,focus,options,selected,reset}} onSelect={({index})=>selectNode(index)} onUnavailable={unavailableHandler}/>:
              <Anatomy2D {...{geometry,voltages,focus,scaffold,selected,labels,thickness}} axis={view==='xz'?2:1} onSelect={({index})=>selectNode(index)}/>}
            {!result&&<div class="bh-view-loading">{busy?'Solving membrane dynamics…':'No completed run'}</div>}
          </div>
          <div class="bh-view-options">
            <div class="bh-voltage-legend" title="Color scale saturates below −90 and above +40 mV. Traces show the full range.">
              <span>Membrane</span><i style={{background:VOLTAGE_GRADIENT}}/><span>−90</span><span>−40</span><span>0</span><span>+40 mV</span>
            </div>
            <div>
              <label class="bh-check">Width
                <select aria-label="Visible neurite width multiplier" value={thickness} onChange={e=>setThickness(+e.currentTarget.value)}>
                  {[1,2,4,6].map(n=><option key={n} value={n}>×{n}</option>)}
                </select>
              </label>
              <label class="bh-check"><input type="checkbox" checked={labels} onChange={e=>setLabels(e.currentTarget.checked)}/>Labels</label>
              <label class="bh-check"><input type="checkbox" checked={scaffold} onChange={e=>setScaffold(e.currentTarget.checked)}/>Scaffold</label>
              {view==='3d'&&<label class="bh-check"><input type="checkbox" checked={fitReturn} disabled={!!focus} onChange={e=>setFitReturn(e.currentTarget.checked)}/>Fit return</label>}
              {view==='3d'&&<label class="bh-check"><input type="checkbox" checked={clip} onChange={e=>setClip(e.currentTarget.checked)}/>Clip</label>}
              {clip&&view==='3d'&&<input aria-label="Clipping plane position" type="range" min="0" max="1" step=".02" value={clipValue} onInput={e=>setClipValue(+e.currentTarget.value)}/>}
            </div>
          </div>
          <div class="bh-replay">
            <button disabled={!result} onClick={()=>setPlaying(v=>!v)} aria-label={playing?'Pause replay':'Play replay'}>{playing?'Pause':'Play'}</button>
            <button disabled={!result} onClick={()=>scrub(0)} aria-label="Reset replay">Reset</button>
            <input disabled={!result} aria-label="Simulation time" type="range" min="0" max={result?.settings.durationMs??40}
              step={result?.settings.sampleDtMs??.05} value={time} onInput={e=>scrub(+e.currentTarget.value)}/>
            <output>{fmt(result?.timeMs[frame]??0,2)} <small>ms</small></output>
            <select aria-label="Replay speed" value={speed} onChange={e=>setSpeed(+e.currentTarget.value)}>
              <option value="1">1 ms / s</option><option value="4">4 ms / s</option><option value="10">10 ms / s</option>
            </select>
          </div>
        </section>
        <div class="bw-selection">{!node&&<p class="bh-scene-note">
          {view==='3d'?'Drag to orbit, right-drag to pan, scroll to zoom. Fit return includes the distant electrode in the frame.':
            (focus?'':'Solid gold dots mark assigned junctions. Open dots mark zero conductance. ')+(view==='xz'&&!focus?'Recording disks overlap in this view. ':'')+'Use arrow keys to inspect.'}
          {' '}Select a compartment to add its voltage trace. Width changes the display only.
          {unavailable&&' '+unavailable}
        </p>}
        {node&&<div class="bh-inspector">
          <span class="bh-label">Compartment {selected}</span><strong>{node.neuronId} / {node.kind}</strong>
          <span>{fmt(voltages?.[selected],2)} mV</span><span>Diameter {fmt(node.diameterUm,2)} µm</span><span>Length {fmt(node.lengthUm,2)} µm</span>
          <a href="#bridge-signals">View trace</a>
          <button aria-label="Close compartment inspector" onClick={()=>setSelected(null)}>×</button>
        </div>}</div>

        {result?<Pathway {...{result,frame,selected,download}} onPick={pick} />:<div id="bridge-pathway" />}
      </div>
    </div>
    {result&&<section aria-label="Completed bridge measurements">
          <div class="bh-metrics">
            <Metric label="Host recruitment" value={m.recruitedHosts+' / '+m.hostCount} unit="cells" detail="Somatic spikes in this run"/>
            <Metric label="Tip − graft soma" value={fmt(m.conductionDelayMs,3)} unit="ms" detail="Signed first crossings, graft 1"/>
            <Metric label="Host − graft soma" value={fmt(m.relayDelayMs,3)} unit="ms" detail="Earliest host soma − graft 1 soma"/>
            <Metric label="Recording 2" value={fmt(m.recordingPeakToPeakUv[1],3)} unit="µV p–p" detail="Neural signal, artifact excluded"/>
          </div>
          <p class="bh-note">These measurements describe the whole run. A negative timing difference means the tip or host crossed 0 mV before the soma of graft 1. Inspect first upward crossings together with the voltage traces and matched controls.</p>
          <div class={'bh-outcome '+(m.relayConsistentHosts?'is-transmitted':'')}>
            <span class="bh-label">{m.relayConsistentHosts?'Relay-consistent recruitment':m.recruitedHosts?'Host response detected':'No host spike detected'}</span>
            <p>{m.relayConsistentHosts?m.relayConsistentHosts+(m.relayConsistentHosts===1?' host cell':' host cells')+' spiked after local synaptic events. Run the matched causal audit to test whether recruitment depends on those junctions.':m.recruitedHosts?'The host spikes had no earlier local synaptic event. The applied field may contribute directly.':'Check whether the graft soma and tract tip spiked. A graft response alone does not establish host activation.'}
              {m.earlyHostSpikes>0&&' Host spikes without a preceding local event · '+m.earlyHostSpikes+'.'}
              {' '}<a href="#controlled-experiments">Test dependence ↓</a>
            </p>
          </div>
          {pinned&&<RunComparison {...{pinned,result}} onSwap={swap} disabled={busy||dirty}/>}
    </section>}

    <section class="bw-signals" id="bridge-signals" aria-labelledby="bw-signals-title">
      <header>
        <h2 id="bw-signals-title">Traces &amp; recordings</h2>
        {result&&<span>{label} · {fmt(result.timeMs[frame],3)} ms</span>}
      </header>
      {result&&<div class="bh-plots">
        <Plot title="Intracellular membrane voltage" subtitle="Engineered soma, tract tip and host 1. Select any compartment in the anatomy or voltage map to add a trace."
          unit="mV" times={result.timeMs} series={traceSeries} time={result.timeMs[frame]} onTime={scrub} range={VM_RANGE} compare={comparison}/>
        <div><div class="bh-record-tabs">
          {['neural','artifact','total'].map(mode=><button key={mode} aria-pressed={recordMode===mode} onClick={()=>setRecordMode(mode)}>
            {mode==='neural'?'Neural only':mode==='artifact'?'Applied field':'Total ideal'}
          </button>)}
        </div>
        <Plot title="Extracellular recording" subtitle="Three finite disk contacts with a distant reference. The vertical scale follows the displayed signals."
          unit="µV" times={result.timeMs} series={records} time={result.timeMs[frame]} onTime={scrub} compare={recordComparison}/></div>
        <Raster result={result} time={result.timeMs[frame]} onTime={scrub}/>
        <Plot title="Delivered stimulation" subtitle="Signed interval-average current in a charge-balanced biphasic pulse."
          unit="µA" times={result.timeMs} series={stimSeries} time={result.timeMs[frame]} onTime={scrub}/>
      </div>}
      <div class="bh-export">
        <div><span class="bh-label">Experiment record</span>
          {result&&<p>{fmt(result.settings.dtMs,5)} ms solver step · {fmt(result.settings.sampleDtMs,5)} ms saved samples · {fmt(result.settings.segmentLengthUm,2)} µm maximum segment</p>}
        </div>
        <div>
          {result&&<>
            <button onClick={()=>download(simulationCSV(result),'text/csv','biohybrid-traces.csv')}>Traces CSV</button>
            <button onClick={()=>download(simulationCSV(result,{allCompartments:true}),'text/csv','biohybrid-all-compartments.csv')}>All compartments CSV</button>
            <button onClick={()=>download(spikeCSV(result),'text/csv','biohybrid-spikes.csv')}>Spikes CSV</button>
            <button onClick={()=>download(experimentJSON(result,label),'application/json','biohybrid-experiment.json')}>Settings JSON</button>
          </>}
          <button disabled={busy} onClick={()=>fileInput.current?.click()}>Load settings</button>
          <input ref={fileInput} class="bh-file-input" type="file" accept="application/json,.json" onChange={loadFile}/>
        </div>
      </div>
    </section>
    {result?<RecordingSources result={result} time={result.timeMs[frame]} onTime={scrub}/>:<div id="recording-sources"/>}
    {protocolPanel}
    <section class="bh-growth-shell" id={growthAnchor}>
      <header>
        <div><span class="bh-kicker">Separate biological timescale</span><h2>Growth &amp; integration</h2></div>
        <button aria-expanded={growthOpen} onClick={()=>setGrowthOpen(v=>!v)}>{growthOpen?'Close module':'Explore growth'}</button>
      </header>
      <p>A seeded exploratory model follows extension, turning, branching, target encounters and candidate synapses over days. Contact and functional transmission remain separate assumptions.</p>
      {growthPanel}
    </section>
    <section class="bh-reading">
      <div><span class="bh-label">What this model can test</span>
        <p>The calculation tests action potential propagation, recruitment through assigned host–graft synapses and the effect of electrode geometry on ideal recordings. Every active branch follows the canonical Hodgkin–Huxley equations.</p>
      </div>
      <div><span class="bh-label">Where evidence stops</span>
        <p>The anatomy, synaptic strengths and electronic bridge are synthetic. Published micro-TENN and cortical engraftment experiments motivate the architecture. Graft-specific thresholds, growth outcomes and chronic performance remain uncalibrated. <a href={integrated?'#bridge-methods':'/simulations/biohybrid-interface/methods/'}>Read the evidence register.</a></p>
      </div>
    </section>
  </div>;
}
