import { useEffect, useState } from 'preact/hooks';
import CurrentClampExplorer from './CurrentClampExplorer.jsx';
import MembraneExplorer from './MembraneExplorer.jsx';
import CableExplorer from './CableExplorer.jsx';
import { activeModelData, loadActiveModel } from '../lib/cortex/browser-models.js';
import { getModelMetadata } from '../lib/cortex/model-registry.js';
import { CHANNELS } from '../lib/cortex/active-channels.js';
import { EXTRA_CHANNELS } from '../lib/cortex/extra-channels.js';
import '../styles/cortex-physiology.css';

const experiments = [
  ['soma', 'Current clamp', 'When does the soma spike?'],
  ['gates', 'Ion channels', 'How fast do gates open?'],
  ['cable', 'Passive cable', 'How far does voltage spread?'],
];

const somaParameters = [
  ['cm', 'µF/cm²'], ['g_pas', 'S/cm²'], ['e_pas', 'mV'],
  ['gamma_CaDynamics', ''], ['decay_CaDynamics', 'ms'],
];

function FitDetails({ model, area }) {
  const meta = getModelMetadata(model.id);
  const values = new Map(model.fit.genome.map(p => [p.section + '/' + p.name, p.value]));
  const sections = ['soma', 'axon', 'apic', 'dend'];
  const channels = [...CHANNELS, ...EXTRA_CHANNELS].filter(name => meta.mechanisms.includes(name));
  const directory = '/models/cortex/' + meta.dataset;
  const file = (meta.dataset === 'human-eap' ? 'optim_param_' : '') + model.specimenId + '.json';
  return <details class="cx-phys-details">
    <summary>Fitted parameters and source · {model.specimenId}</summary>
    <p>{meta.citation} · {meta.scope}</p>
    <p><a href={meta.source} target="_blank" rel="noopener">Source repository</a> · {' '}
      <a href={directory + '/' + file} target="_blank" rel="noopener">Parameter file</a> · {' '}
      <a href={directory + '/LICENSE.txt'} target="_blank" rel="noopener">License</a></p>
    <div class="cx-phys-scroll">
      <table>
        <caption>Maximum conductance density (S/cm²) at 34 °C. A dash means no fitted value.</caption>
        <thead><tr><th>Channel</th><th>Soma</th><th>Axon</th><th>Apical</th><th>Basal</th></tr></thead>
        <tbody>{channels.map(name => <tr key={name}><th>{name}</th>
          {sections.map(section => <td key={section}>{values.get(section + '/gbar_' + name) ?? '—'}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
    <table>
      <caption>Soma parameters</caption>
      <tbody>{somaParameters.map(([name, units]) =>
        <tr key={name}><th>{name}</th><td>{values.get('soma/' + name) ?? '—'} {units}</td></tr>)}
        <tr><th>Membrane area</th><td>{area.toFixed(3)} µm²</td></tr>
      </tbody>
    </table>
  </details>;
}

export default function CortexPhysiology({ config }) {
  const [experiment, setExperiment] = useState('soma');
  const [visited, setVisited] = useState(new Set(['soma']));
  const id = config?.neuron?.modelId || activeModelData.id;
  const length = config?.neuron?.segmentLengthUm || 40;
  const [cell, setCell] = useState(activeModelData);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  // Use the same fitted genome and membrane area as the selected reconstruction.
  // The shared loader also deduplicates requests while the scene is loading.
  useEffect(() => {
    let active = true;
    setError('');
    loadActiveModel(id, length).then(model => {
      if (active) setCell(model);
    }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [id, length, retry]);

  const nodes = cell.id === id && cell.variants[length];
  const area = nodes && nodes.reduce((sum, n) => sum + (n.sectionType === 'soma' ? n.areaUm2 : 0), 0);
  const useCell = experiment !== 'cable';
  const ready = area > 0;
  const select = key => {
    setExperiment(key);
    if (!visited.has(key)) setVisited(new Set([...visited, key]));
  };
  return <section class="cx-phys" aria-label="Cellular electrophysiology">
    <div class="cx-phys-select" role="group" aria-label="Electrophysiology experiment">
      {experiments.map(([key, label, question]) =>
        <button key={key} type="button" aria-pressed={key === experiment} onClick={() => select(key)}>
          <strong>{label}</strong><span>{question}</span>
        </button>)}
    </div>
    {useCell && !ready && (error || nodes
      ? <p role="alert">{error || 'Soma area unavailable.'} <button type="button" onClick={() => setRetry(n => n + 1)}>Retry</button></p>
      : <p role="status">Loading the selected specimen…</p>)}
    <div hidden={experiment !== 'soma'}>
      {ready && <>
        <p><strong>Specimen {cell.specimenId}.</strong> Inject a current step into the isolated soma. Compare its spikes with the full cell in Replay to see how branches change the response. These controls only affect this panel.</p>
        <CurrentClampExplorer key={cell.id} fit={cell.fit} specimenId={cell.specimenId}
          areaUm2={area} kv2TauGuard={cell.kv2TauGuard !== false} protocol={config?.protocol} />
        <details class="cx-phys-details">
          <summary>How to read the clamp</summary>
          <p>The shaded interval marks the current step. The simulation treats the soma as a single compartment at 34 °C, using the fitted ion channels, calcium dynamics and a 0.025 ms time step. Dendrites, axon and implanted contacts are excluded.</p>
          <p>The two lower plots use their own 200 ms baseline and 600 ms step. The current–voltage curve excludes steps that fire a spike. The firing curve counts spikes per second. A fall in rate at high current can reflect depolarization block. These reduced models have no independent biological validation.</p>
        </details>
      </>}
    </div>
    {visited.has('gates') && <div hidden={experiment !== 'gates'}>
      <p>Choose one of nine reference channels. Change the clamp voltage to see its open fraction and how quickly gates respond. The fitted densities below follow your selected cell. Each channel here is tested in isolation, even if it is absent from that cell.</p>
      <MembraneExplorer />
      <details class="cx-phys-details">
        <summary>Channel model assumptions</summary>
        <p>The model prescribes voltage and fixes intracellular calcium. At 34 °C it uses the same gate equations as the full simulation. NaV uses the stationary distribution of a 12-state model. It has no single time constant and this panel omits its transient response.</p>
      </details>
    </div>}
    {visited.has('cable') && <div hidden={experiment !== 'cable'}>
      <p>Inject current at one end of a uniform cable. Increase its diameter and watch the voltage at the far end. This separate model has sealed ends, passive leak and no active channels or branches.</p>
      <CableExplorer />
      <details class="cx-phys-details">
        <summary>How to read the cable plots</summary>
        <p>The first plot compares the numerical solution with the steady-state formula for a sealed cylinder. The time traces use the same backward Euler solver as Cortex, with 128 compartments and a 0.025 ms time step. Only the lateral membrane contributes area.</p>
      </details>
    </div>}
    {useCell && ready && <FitDetails model={cell} area={area} />}
  </section>;
}
