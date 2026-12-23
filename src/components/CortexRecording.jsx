import {useEffect, useRef, useState} from 'preact/hooks';
import {backgroundCurrent} from '../lib/cortex/continuous.js';
import {neuralSample} from '../lib/cortex/recording-electrode.js';

const windowMs = 40;
const signal = (s,channel) => channel===2 ? s.tip : s.uv[channel];

function plot(canvas, history, channel) {
  const ctx = canvas.getContext('2d');
  const w=canvas.width, h=canvas.height;
  ctx.clearRect(0,0,w,h);
  if (!history.length) return;
  const start=Math.max(0,history.at(-1).t-windowMs);
  const uv=Math.max(.001, ...history.map(s=>Math.abs(signal(s,channel))));
  ctx.fillStyle='#345854';
  for (const y of [h/2,3*h/4]) ctx.fillRect(0,y,w,1);
  for (let x=0;x<w;x+=w/8) ctx.fillRect(x,0,1,h);
  // Separate lanes share a time axis. The electrode lane auto-ranges about zero.
  for (const [key,color] of [['mv','#84efca'],['uv','#ffbc70']]) {
    if (key==='uv' && signal(history[0],channel)==null) continue;
    ctx.beginPath();
    history.forEach((s,i)=>{
      const x=(s.t-start)*w/windowMs;
      const y=key==='mv' ? 6+(40-s.mv)*(h/2-12)/140 : 3*h/4-(h/4-6)*signal(s,channel)/uv;
      if (i) ctx.lineTo(x,y);
      else ctx.moveTo(x,y);
    });
    ctx.strokeStyle=color;
    ctx.lineWidth=2.5;
    ctx.stroke();
  }
}

export default function CortexRecording({config,view,selected,displayOptions,channel,electrode,onEnd}) {
  const [paused,setPaused]=useState(false), [quiet,setQuiet]=useState(false);
  const [status,setStatus]=useState('Conditioning cell…');
  const [sample,setSample]=useState(null);
  const canvas=useRef(null), ui=useRef(), samples=useRef([]), lastFrame=useRef(null);
  ui.current={selected,displayOptions,paused,channel,electrode};
  const current=quiet?0:backgroundCurrent(config);
  const present=()=>{
    const history=samples.current;
    const {selected,displayOptions,channel}=ui.current;
    plot(canvas.current,history,channel);
    if (!history.length || !lastFrame.current) return;
    const {chunk,index}=lastFrame.current;
    view.current?.setFrame(chunk,index,selected,{...displayOptions,electrical:false,neuronColor:true});
    const s=history.at(-1);
    setSample({t:s.t,mv:s.mv,uv:signal(s,channel),local:chunk.membraneMv[index*chunk.diagnostics.compartments+selected]});
  };
  useEffect(()=>{
    // Re-read the same 40 ms of membrane currents at the new location.
    for (const s of samples.current) s.tip=electrode?.weights ? neuralSample(electrode.weights,s.currents) : null;
    present();
  },[channel,electrode]);
  useEffect(()=>{present();},[selected,displayOptions,paused]);
  useEffect(()=>{
    let worker, handle, disposed=false, waiting=false;
    const history=[], queue=[];
    samples.current=history;
    lastFrame.current=null;
    let frame=0, last=0;
    const request=()=>{
      if(!waiting && queue.length<2 && !disposed && !document.hidden && !ui.current.paused) {
        waiting=true;
        worker.postMessage({});
      }
    };
    const stop=()=>{disposed=true;worker?.terminate();cancelAnimationFrame(handle);};
    const fail=message=>{stop();setStatus(message);};
    setSample(null);
    setStatus('Conditioning cell…');
    plot(canvas.current,[]);
    try {
      worker=new Worker(new URL('../lib/cortex/continuous-worker.js',import.meta.url),{type:'module'});
      worker.onerror=e=>fail(e.message || 'Recording worker unavailable');
      worker.onmessage=({data})=>{
        if(disposed)return;
        if(data.error)return fail(data.error);
        queue.push(data.chunk);
        waiting=false;
        setStatus('');
        request();
      };
      waiting=true;
      worker.postMessage({config,quiet});
    } catch(e){fail(e.message);return stop;}
    function tick(now) {
      if(disposed)return;
      handle=requestAnimationFrame(tick);
      if(document.hidden || ui.current.paused || now-last<32)return;
      request();
      if(!queue.length)return;
      const chunk=queue[0], n=chunk.diagnostics.compartments;
      const voltage=chunk.membraneMv[frame*n+chunk.somaIndex];
      // Retain every solved sample. Slow the playback near the upstroke.
      const end=Math.min(frame+(voltage > -60 ? 1 : 5),chunk.timeMs.length);
      for(;frame<end;frame++){
        const t=chunk.timeMs[frame];
        const currents=chunk.membraneCurrentNa.subarray(frame*n,(frame+1)*n);
        const weights=ui.current.electrode?.weights;
        history.push({t,mv:chunk.membraneMv[frame*n+chunk.somaIndex],currents,
          uv:chunk.neuralUv.map(series=>series[frame]),tip:weights?neuralSample(weights,currents):null});
        while(history[0].t<t-windowMs)history.shift();
      }
      lastFrame.current={chunk,index:frame-1};
      present();
      if(frame>=chunk.timeMs.length){queue.shift();frame=0;}
      last=now;
    }
    handle=requestAnimationFrame(tick);
    return ()=>{
      stop();
      view.current?.setFrame(null,0,ui.current.selected,ui.current.displayOptions);
    };
  },[config,quiet,view]);

  const saveWindow=()=>{
    const history=samples.current;
    const {weights,...site}=electrode ?? {};
    const data={schema:'cortex-recording/1',neuron:config.neuron,backgroundNa:current,solver:config.solver,padSetup:config.padSetup,
      sourceModel:electrode?.sourceModel??config.recording.sourceModel,conductivitySPerM:config.tissue.conductivitySPerM,
      electrode:electrode?site:{id:config.recording.contactIds[channel],implant:config.implant},
      timeMs:history.map(s=>s.t),somaMv:history.map(s=>s.mv),neuralUv:history.map(s=>signal(s,channel))};
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
    link.download='cortical-recording.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1500);
  };
  return <section class="cx-recording" aria-label="Continuous recording">
    <div class="cx-monitor-strip">
      <strong>{paused?'Paused':'Continuous recording'}</strong>
      <span>{status || (sample ? sample.t.toFixed(2)+' ms' : 'Starting…')}</span>
      <button onClick={()=>setPaused(p=>!p)}>{paused?'Resume':'Pause'}</button>
      <button onClick={saveWindow} disabled={!sample}>Save window</button>
      <button onClick={onEnd}>Stop recording</button>
    </div>
    <canvas width="1400" height="156" ref={canvas} aria-label="Top trace shows somatic patch voltage. Bottom trace shows extracellular neural voltage."/>
    <div class="cx-monitor-strip">
      <span>Patch · soma <b>{sample?sample.mv.toFixed(2):'—'} mV</b></span>
      <span>Extracellular {channel===2?'':config.recording.contactIds[channel]} <b>{sample?.uv!=null?sample.uv.toPrecision(3)+' µV':'—'}</b></span>
      <span>Selected {sample?.local!=null?sample.local.toFixed(2):'—'} mV</span>
      <span>40 ms window · slowed playback</span>
    </div>
    <div class="cx-monitor-strip">
      {backgroundCurrent(config)>0 && <label><input type="checkbox" checked={!quiet} onChange={e=>{setPaused(false);setQuiet(!e.currentTarget.checked);}} /> Background current</label>}
      <span>{current} nA at soma · Run experiment starts from rest with this drive off.</span>
    </div>
  </section>;
}
