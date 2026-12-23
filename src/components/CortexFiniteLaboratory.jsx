import {useEffect,useRef,useState} from 'preact/hooks';

export default function CortexFiniteLaboratory({active,incoming,onView,getWorker,worker,compare,canCompare}){
  const activeRef=useRef(active);
  activeRef.current=active;
  const host=useRef(null),[error,setError]=useState('');
  useEffect(()=>{
    let cancelled=false,dispose;
    import('../lib/cortex/finite-ui.js').then(({mountFiniteLaboratory})=>{
      if(!cancelled)dispose=mountFiniteLaboratory(host.current,{activeRef,incoming,onView,getWorker,shared:worker});
    }).catch(e=>{if(!cancelled)setError(e.message);});
    return()=>{cancelled=true;dispose?.();};
  },[incoming]);
  return <section ref={host} class="cx-finite" aria-label="Finite disk">
    <aside>
      <h2 class="cx-rail-title">Disk stimulus</h2>
      <div class="cx-finite-settings">
        <label>Human cell<select id="disk-cell" /></label>
        <label>Compartment length (µm)<select id="disk-mesh">{[10,20,40,80].map(v=><option key={v}>{v}</option>)}</select></label>
        <label>Current amplitude (µA)<input id="disk-current" type="number" defaultValue="1" min="0" max="100" step="0.1" /></label>
        <label>Cell height offset (µm)<input id="disk-offset" type="number" defaultValue="0" min="-200" max="200" step="5" /></label>
        <label>Timestep (ms)<select id="disk-dt">{['0.00125','0.0025','0.005','0.01'].map(v=><option key={v}>{v}</option>)}</select></label>
        <p>One cathodic-first pulse begins at 5 ms. Each phase lasts 200 µs, with a 100 µs gap.</p>
        <button id="disk-export" disabled>Export full disk result</button>
        <button disabled={!canCompare} onClick={compare}>Compare with point contacts</button>
        <small>Carry the cell, pulse and source center into the point model. This replaces the current point setup.</small>
      </div>
    </aside>
    <div class="cx-disk-scene">
      {error&&<p role="alert">{error}</p>}
      <div id="disk-scene" aria-label="Finite disk and human neuron in three dimensions" />
      <p id="disk-status" role="status" aria-live="polite">Loading field and cell…</p>
      <div class="cx-finite-actions"><button id="disk-play" disabled>Play</button><input id="disk-frame" aria-label="Replay frame" type="range" min="0" max="0" defaultValue="0" disabled /></div>
      <p>Drag to orbit, scroll to zoom and select a branch to inspect it. Membrane colors range from blue (−100 mV) to orange (+40 mV). Gold marks an excluded cell. The two slices show applied potential on a ±10 mV scale.</p>
      <canvas id="disk-trace" width="800" height="180" aria-label="Selected compartment membrane voltage over time" />
    </div>
    <aside>
      <h2 class="cx-rail-title">Membrane response</h2>
      <div class="cx-finite-settings">
        <label>Inspect compartment<select id="disk-compartment" /></label>
        <p id="disk-readout">Run the cell to inspect membrane voltage and ionic currents.</p>
        <details class="cx-evidence"><summary>Evidence for this setup</summary><p id="disk-evidence">Loading scoped evidence…</p><a href="/cortex/validation/">Validation and limitations</a></details>
        <p>A 50 µm equipotential disk sits in an insulating plane with a distant grounded return. Tissue conductivity is 0.3 S/m.</p>
        <p>The cylinder bounds field coverage. The entire membrane must fit within a 250 µm radius and 25–250 µm above the plane. Reconstructions retain their full size and shape.</p>
        <p>The patch trace shows the soma voltage. Extracellular recording and field magnitude are unavailable. Threshold crossings alone cannot establish propagation. Spatial and timestep convergence and firing thresholds remain unresolved.</p>
        <a href="/cortex/finite-contact/">Field benchmark</a><a href="/cortex/fields/">Other geometries and sizes</a>
      </div>
    </aside>
  </section>;
}
