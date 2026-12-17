import { useEffect, useState } from 'preact/hooks';
import { memo } from 'preact/compat';
import { modelRegistry, eligibleModels, getModelMetadata } from '../lib/cortex/model-registry.js';

const all = { cellClass: 'all', dataset: 'all', layer: 'all', atlasOnly: false, search: '' };
const datasets = [...new Map(modelRegistry.map(m => [m.dataset, m.datasetLabel]))];

const Projection = memo(function Projection({ drawing, label }) {
  return <figure class="cx-reg-preview">
    <svg viewBox="0 0 280 280" role="img" aria-label={`Source morphology projection for ${label}`}>
      <path d={drawing.d} stroke="currentColor" strokeWidth="1.1" fill="none" strokeLinejoin="round" />
    </svg>
    <figcaption>Source XY extent · {drawing.span} µm</figcaption>
  </figure>;
});

export default function CortexCellLibrary({ active, selectedId, onSelect, onPatch, disabled, population }) {
  const [filters, setFilters] = useState(all);
  const [candidate, setCandidate] = useState(selectedId);
  const [anatomy, setAnatomy] = useState(false);
  const [atlas, setAtlas] = useState(null);
  const [failed, setFailed] = useState(false);

  // Keep model selection functional even if the optional atlas request fails.
  useEffect(() => {
    if (!active || atlas || failed) return;
    const controller = new AbortController();
    fetch('/cortex/atlas.json', { signal: controller.signal }).then(response => {
      if (!response.ok) throw new Error('Atlas unavailable');
      return response.json();
    }).then(entries => {
      if (!Array.isArray(entries)) throw new Error('Invalid atlas');
      setAtlas(entries);
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [active, atlas, failed]);

  useEffect(() => {
    setCandidate(selectedId);
    setAnatomy(false);
  }, [selectedId]);
  const references = atlas?.filter(item => item.kind === 'Morphology only') ?? [];
  const entries = (anatomy ? references : eligibleModels(filters))
    .filter(item => `${item.label} ${item.cellType} ${item.layer} ${item.datasetLabel}`
      .toLowerCase().includes(filters.search.trim().toLowerCase()));
  const index = Math.max(0, entries.findIndex(item => item.id === candidate));
  const item = entries[index];
  const drawing = item && atlas?.find(entry => entry.id === item.id);
  const selected = getModelMetadata(selectedId);
  const isTarget = item?.id === selectedId;
  const change = (key, value) => setFilters(prev => ({ ...prev, [key]: value }));
  const step = direction => setCandidate(entries[(index + direction + entries.length) % entries.length].id);

  return <section class="cx-reg-library" aria-label="Published neuron library">
    <header class="cx-reg-title">
      <h2>Choose a neuron</h2>
      <a href="/cells/" target="_blank" rel="noopener">Full atlas →</a>
    </header>
    <p class="cx-reg-note">{modelRegistry.length} distinct human specimens with fitted channels. The target is {selected.specimenId}.</p>
    <div class="cx-reg-kind" role="group" aria-label="Atlas model status">
      <button type="button" aria-pressed={!anatomy} onClick={() => setAnatomy(false)}>Electrical models</button>
      <button type="button" aria-pressed={anatomy} onClick={() => setAnatomy(true)}>Morphology only</button>
    </div>
    <label class="cx-reg-search">
      <input type="search" aria-label="Search cells" placeholder="Find by ID, type or layer" value={filters.search}
        onInput={e => change('search', e.currentTarget.value)} />
    </label>
    {!anatomy && <details class="cx-reg-filter">
      <summary>Filter specimens · {entries.length} of {modelRegistry.length}</summary>
      <label>Cell type<select value={filters.cellClass} onChange={e => change('cellClass', e.currentTarget.value)}>
        <option value="all">All cell types</option>
        <option value="excitatory">Pyramidal / spiny excitatory</option>
        <option value="inhibitory">Aspiny inhibitory interneurons</option>
      </select></label>
      <label>Dataset<select value={filters.dataset} onChange={e => change('dataset', e.currentTarget.value)}>
        <option value="all">All published datasets</option>
        {datasets.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      <label>Source layer<select value={filters.layer} onChange={e => change('layer', e.currentTarget.value)}>
        <option value="all">All source layers</option>
        <option value="L2">Layer 2</option>
        <option value="L3">Layer 3</option>
      </select></label>
      <label><input type="checkbox" checked={filters.atlasOnly}
        onChange={e => change('atlasOnly', e.currentTarget.checked)} /> Also in Finger Atlas</label>
      <button type="button" onClick={() => setFilters(all)}>Clear filters</button>
    </details>}
    {failed && <p role="alert">Previews unavailable. <button type="button" onClick={() => setFailed(false)}>Retry</button></p>}
    {!atlas && !failed && active && <p role="status">Loading source drawings…</p>}
    {item ? <>
      <select aria-label={anatomy ? 'Morphology reference' : 'Target specimen'}
        value={item.id} onChange={e => setCandidate(e.currentTarget.value)}>
        {entries.map(m => <option key={m.id} value={m.id}>{anatomy ? m.label :
          `${m.specimenId} · ${m.layer} ${m.class === 'excitatory' ? 'spiny' : 'interneuron'}`}</option>)}
      </select>
      <div class="cx-reg-browse">
        <button type="button" disabled={entries.length < 2} aria-label="Previous specimen" onClick={() => step(-1)}>←</button>
        <span aria-live="polite">{index + 1} / {entries.length}</span>
        <button type="button" disabled={entries.length < 2} aria-label="Next specimen" onClick={() => step(1)}>→</button>
      </div>
      {drawing && <Projection drawing={drawing} label={item.label} />}
      <h3>{item.layer} · {item.cellType}</h3>
      <p class="cx-reg-note">{item.datasetLabel}</p>
      {anatomy ? <p>This tracing has no matched membrane model and cannot be run.</p> :
        <div class="cx-reg-target">
          {isTarget ? <span class="cx-reg-current" role="status">✓ Current target</span> :
            <button type="button" disabled={disabled} onClick={() => onSelect(item.id)}>
              Use as target
            </button>}
          {isTarget && !population && <>
            <button type="button" disabled={disabled} onClick={() => onPatch(item.id)}>
              Load 20 ms patch-clamp example
            </button>
            <small>This example resets the device, pose and protocol.</small>
          </>}
        </div>}
      <details class="cx-reg-source">
        <summary>Source & model limits</summary>
        <p>{item.region}. {item.scope}</p>
        {!anatomy && <p>The drawing shows the original tracing. The active model uses the published axon stub.</p>}
        <div class="cx-reg-actions">
          <a href={item.source} target="_blank" rel="noreferrer">Original source →</a>
          {drawing && <a href={drawing.asset} target="_blank" rel="noopener">Morphology data →</a>}
        </div>
        {anatomy && <a href="/assets/finger-pathway-atlas/v4/provenance.json" target="_blank" rel="noopener">Atlas provenance →</a>}
      </details>
    </> : (!anatomy || atlas) && <p>No matches. <button type="button" onClick={() => setFilters(all)}>Clear filters</button></p>}
  </section>;
}
