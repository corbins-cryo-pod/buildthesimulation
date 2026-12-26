import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import SimHero from './SimHero.jsx';
import Anatomy, { Anatomy2D, WellDetail } from './axon-interface/Anatomy.jsx';
import { TracePlot, Matrix, Cascade, NodalReplay } from './axon-interface/Charts.jsx';
import { NoDeviceAudit, ContactTable, ApertureStudyTable } from './axon-interface/AuditDetails.jsx';
import {
  DEFAULT_SETTINGS,
  MODEL_VERSION,
  normalizeSettings,
  PARAMETER_REGISTER,
  validateBudget,
} from '../lib/axon-interface/settings.mjs';
import { createCohort, geometryDiagnostics } from '../lib/axon-interface/geometry.mjs';
import {
  DEFAULT_STAGE1_SETTINGS,
  STAGE1_MODEL_VERSION,
  STAGE1_PARAMETER_REGISTER,
  normalizeStage1Settings,
  validateStage1Budget,
} from '../lib/axon-interface/stage1-settings.mjs';
import { createStage1Cohort } from '../lib/axon-interface/identities.mjs';
import {
  centralCompartment,
  centralTraceIndex,
  centralValues,
  siteLabel,
  isBipolar,
} from './axon-interface/presentation.mjs';
import { acceptWorkerMessage } from '../lib/axon-interface/requests.mjs';
import {
  resultJSON,
  importSettings,
  matrixCSV,
  eventCSV,
  timeSeriesCSV,
  cascadeCSV,
} from '../lib/axon-interface/export.mjs';
import { createMorphology } from '../lib/axon-interface/mrg.mjs';
import { createBipolarMorphology, createNativeStumpMorphologies } from '../lib/axon-interface/bipolar.mjs';
import {
  DrivePreview,
  PairLocator,
  EventInspector,
  InterventionTable,
  ChannelOverlap,
  RunDifferences,
  resultSummary,
  pairVoltagesCSV,
} from './axon-interface/Inspection.jsx';
import '../styles/axon-interface.css';
import '../styles/axon-workbench.css';
const ROOT = '/simulations/biohybrid-axon-interface/',
  COLORS = ['#b98137', '#436f78', '#9b5c67', '#618d71'];
const fmt = (n, d = 2) => (Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: d }) : '—');
const presets = [
  {
    id: 'b3',
    title: '01 · Ganglion replacement',
    mode: 'b3',
    note: 'Test two contact pairs separately against all 128 cells and wells. Complete resection and fixed projections are assumed. Every original identity stays in the denominator.',
    settings: {},
  },
  {
    id: 'small',
    title: '02 · Four-cell experiment',
    mode: 'b3',
    note: 'Four physical wells and four bipolar cells, one addressed pair. Parameter studies retain the equations and resolution of the full cohort.',
    settings: { axonCount: 4, channelCount: 1 },
  },
  {
    id: 'passive',
    title: '03 · Passive soma',
    mode: 'b3',
    note: 'Remove active soma conductance while preserving both active stems and myelinated arms. This is a declared hypothesis, not a change in cell identity.',
    settings: { axonCount: 4, channelCount: 1, somaActiveScale: 0 },
  },
  {
    id: 'zero',
    title: '04 · Zero stimulus',
    mode: 'b3',
    note: 'Same four-cell architecture with no drive. The model still runs the full audit and the no-device comparator.',
    settings: { axonCount: 4, channelCount: 1, amplitudeUa: 0 },
  },
  {
    id: 'full',
    title: '05 · 256-cell census',
    mode: 'b3',
    note: '256 physical wells and cells in a 350 µm-radius fascicle. One isolated contact pair is tested against every cell. The solver resolves every cell in the cohort.',
    settings: { axonCount: 256, channelCount: 1, fascicleRadiusUm: 350 },
  },
  {
    id: 'core',
    title: '06 · Motor-fiber benchmark',
    mode: 'core',
    note: 'Test 128 straight MRG cables with two external Gaussian source–return pairs. This benchmark has no ganglion replacement.',
    settings: {},
  },
  {
    id: 'failure',
    title: '07 · Retained soma failure',
    mode: 'core',
    note: 'The earlier enlarged-node hypothesis fires without a stimulus. Failed baseline checks withhold its selectivity headlines.',
    settings: { axonCount: 8, channelCount: 1, somaDiameterUm: 20, somaActiveScale: 1, amplitudeUa: 0, durationMs: 6 },
  },
];
const normalizeInput = (s) => (isBipolar(s) ? normalizeStage1Settings(s) : normalizeSettings(s));
const presetSettings = (p) => ({ ...(p.mode === 'b3' ? DEFAULT_STAGE1_SETTINGS : DEFAULT_SETTINGS), ...p.settings });
function preview(s) {
  const settings = normalizeInput(s),
    b3 = isBipolar(settings),
    geometry = b3 ? createStage1Cohort(settings) : createCohort(settings);
  const diagnostics = b3
    ? {
        geometricCapacity: geometry.capacity,
        poissonSingleOccupancy: settings.seedingLambda * Math.exp(-settings.seedingLambda),
        chargePerPhaseNc: settings.amplitudeUa * settings.phaseWidthMs,
      }
    : geometryDiagnostics(settings, geometry);

  // Preflight the very same compartment and sample budgets enforced by the worker.
  // Geometry and occupancy stay inspectable even if a work request is too large.
  try {
    let plan;
    if (b3) {
      const m = createBipolarMorphology(settings);
      plan = validateStage1Budget(settings, m, createNativeStumpMorphologies(m));
    } else {
      plan = validateBudget(settings, createMorphology({ ...settings, nodes: settings.nodeCount }).compartments.length);
    }
    return { settings, geometry, diagnostics, plan };
  } catch (e) {
    return { settings, geometry, diagnostics, error: e.message };
  }
}
function download(text, name, mime = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type: mime })),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Heading({ n, title, children }) {
  return (
    <header class="ax-section-heading">
      <span>{n}</span>
      <div>
        <h2>{title}</h2>
        {children && <p>{children}</p>}
      </div>
    </header>
  );
}
function Metric({ label, value, unit, note }) {
  return (
    <div class="ax-metric">
      <span>{label}</span>
      <strong>
        {value}
        {unit && <small> {unit}</small>}
      </strong>
      <p>{note}</p>
    </div>
  );
}
function Field({ name, label, settings, onChange, step = 1, options }) {
  const p = (isBipolar(settings) ? STAGE1_PARAMETER_REGISTER : PARAMETER_REGISTER).find((x) => x.key === name);
  const value = settings[name],
    invalid = !Number.isFinite(value) || value < p.min || value > p.max;
  // Imported settings can contain valid intermediate values beyond the shortcut choices.
  const choices = options && !options.includes(value) ? [...options, value].sort((a, b) => a - b) : options;
  return (
    <label class="ax-field">
      <span>
        {label}
        <small>{p.units}</small>
      </span>
      {options ? (
        <select aria-label={label} value={value} onChange={(e) => onChange(name, +e.currentTarget.value)}>
          {choices.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      ) : (
        <input
          aria-label={label}
          aria-invalid={invalid}
          type="number"
          value={Number.isNaN(value) ? '' : value}
          min={p.min}
          max={p.max}
          step={step}
          onInput={(e) => onChange(name, e.currentTarget.value === '' ? NaN : +e.currentTarget.value)}
        />
      )}
      <span class={'ax-evidence ' + p.evidence} title={p.provenance}>
        {p.evidence}
      </span>
    </label>
  );
}
export default function AxonInterfaceLaboratory({ integrated = false, active = true } = {}) {
  const anchor = (id) => (integrated ? 'axon-' + id : id);
  const [previewDraft, setPreviewDraft] = useState(false),
    [openSettings, setOpenSettings] = useState(false);
  const [replayRate, setReplayRate] = useState(1),
    [arm, setArm] = useState('central');
  const [zoom, setZoom] = useState('fit');
  const [reload, setReload] = useState(0);
  const [origin, setOrigin] = useState(null);
  // Start the shared laboratory on the short matched-control experiment.
  // The original 128-cell cohort remains the first preset and standalone default.
  const initialPreset = integrated ? presets.find(p=>p.id==='small') : presets[0];
  const [settings, setSettings] = useState(()=>presetSettings(initialPreset)),
    [preset, setPreset] = useState(initialPreset.id),
    [result, setResult] = useState(null),
    [study, setStudy] = useState(null),
    [pinned, setPinned] = useState(null);
  const [busy, setBusy] = useState(false),
    [progress, setProgress] = useState({ fraction: 0, phase: 'Ready to calculate' }),
    [error, setError] = useState(''),
    [channel, setChannel] = useState(0),
    [selected, setSelected] = useState(0),
    [view, setView] = useState('oblique'),
    [traceMode, setTraceMode] = useState('assigned'),
    [recordMode, setRecordMode] = useState('neural'),
    [frame, setFrame] = useState(0),
    [playing, setPlaying] = useState(false),
    [colorMode, setColorMode] = useState('recruitment'),
    [validation, setValidation] = useState(null),
    [studyKind, setStudyKind] = useState('aperture');
  const worker = useRef(null),
    request = useRef(0),
    file = useRef(null);
  const draft = useMemo(() => {
    try {
      return preview(settings);
    } catch (e) {
      return { error: e.message };
    }
  }, [settings]);
  const dirty = !!result && JSON.stringify(settings) !== JSON.stringify(result.settings),
    shown = result?.settings ?? settings;
  const point = study?.runs.indexOf(result) ?? -1;
  const pointTitle =
    point < 0
      ? ''
      : study.kind.replaceAll('-', ' ') +
        ' · ' +
        fmt(study.values[point], 6) +
        ' ' +
        (study.parameterUnit ?? (study.kind === 'amplitude' ? 'µA' : 'Ω m'));
  const metric = result?.metrics,
    metricsAvailable = !!result?.auditValid;
  const previewing = !!(dirty && previewDraft && draft.geometry);
  const displayed = previewing ? null : result;
  const geometry = displayed?.geometry ?? draft.geometry;
  const [draftSelected, setDraftSelected] = useState(0),
    [draftChannel, setDraftChannel] = useState(0);
  const viewerSelection = displayed ? selected : Math.min(draftSelected, (geometry?.cells.length ?? 1) - 1);
  const viewerChannel = displayed ? channel : Math.min(draftChannel, (geometry?.channels.length ?? 1) - 1);
  const inspectCell = displayed ? setSelected : setDraftSelected,
    inspectChannel = displayed ? setChannel : setDraftChannel;
  const editingB3 = isBipolar(settings),
    shownB3 = isBipolar(shown);
  const chosenPreset = presets.find((x) => x.id === preset);
  const base = chosenPreset ? presetSettings(chosenPreset) : origin;
  const modified = base && Object.keys(base).some((key) => base[key] !== settings[key]);
  const pair = result?.pairTraces.find((p) => p.channel === channel && p.cell === selected),
    trace = pair?.[traceMode],
    record = result?.recordings[channel];
  const seek = (i) => {
    setPlaying(false);
    setFrame(i);
  };
  const showCompleted = (run) => {
    setPlaying(false);
    setResult(run);
    if (integrated) window.dispatchEvent(new CustomEvent('biohybrid:result', { detail: resultSummary(run) }));
    setPreviewDraft(false);
    setTraceMode('assigned');
    setArm('central');
    setFrame(0);
    setSelected(Math.min(viewerSelection, run.geometry.cells.length - 1));
    setChannel(Math.min(viewerChannel, run.geometry.channels.length - 1));
    setColorMode('recruitment');
  };
  const restore = (s, name = 'imported') => {
    cancel();
    setPreset(name);
    setOrigin(s);
    setSettings({ ...s });
    setError('');
    setPlaying(false);
    setDraftChannel(0);
    setDraftSelected(0);
    setPreviewDraft(true);
    setZoom('fit');
  };
  const choose = (p) => restore(presetSettings(p), p.id);
  const cancel = () => {
    ++request.current;
    worker.current?.terminate();
    worker.current = null;
    setBusy(false);
    if (busy) setProgress((p) => ({ ...p, phase: 'Calculation cancelled.' }));
  };
  const change = (key, value) => {
    if (busy) cancel();
    setSettings((s) => ({ ...s, [key]: value }));
    setError('');
    setPlaying(false);
  };
  function run(kind = null) {
    worker.current?.terminate();
    const id = ++request.current;
    setError('');
    setPlaying(false);
    try {
      if (draft.error) throw Error(draft.error);
      const normalized = draft.settings;
      const w = new Worker(new URL('../lib/axon-interface/worker.mjs', import.meta.url), { type: 'module' });
      worker.current = w;
      setBusy(true);
      setProgress({ fraction: 0, phase: 'Starting matched experiment' });
      w.onmessage = ({ data }) => {
        if (!acceptWorkerMessage(data, request.current) || data.id !== id) return;
        if (data.type === 'progress') {
          setProgress({ fraction: data.fraction, phase: data.phase });
          return;
        }
        if (data.type === 'error') {
          setError(data.message);
          setBusy(false);
          setProgress((p) => ({ ...p, phase: 'Stopped · previous completed result retained' }));
          w.terminate();
          worker.current = null;
          return;
        }
        const completed =
          data.type === 'study' ? [...data.result.runs].reverse().find((r) => r.auditComplete === true) : data.result;
        setStudy(data.type === 'study' ? data.result : null);
        if (completed) showCompleted(completed);
        setBusy(false);
        setProgress({
          fraction: 1,
          phase: completed
            ? completed.auditValid
              ? 'Completed · controls passed'
              : 'Completed · audit failed, diagnostics only'
            : 'No completed points. Check the study table.',
        });
        w.terminate();
        worker.current = null;
      };
      w.onerror = (e) => {
        if (id !== request.current) return;
        setError(
          e.message ||
            'The calculation worker could not start or stopped unexpectedly. The previous completed result is retained.'
        );
        setBusy(false);
        setProgress((p) => ({ ...p, phase: 'Worker stopped' }));
        w.terminate();
        worker.current = null;
      };
      w.postMessage({ id, settings: normalized, study: kind });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  const evidenceRef = useRef(null);
  useEffect(() => {
    // Load the large numerical archive only for readers who approach the evidence.
    const abort = new AbortController();
    const read = () =>
      fetch(ROOT + 'validation.json', { signal: abort.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((r) => {
          if (r && !abort.signal.aborted) setValidation(r.summary ?? r.status);
        })
        .catch(() => {});
    let observer;
    if (evidenceRef.current && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            observer.disconnect();
            read();
          }
        },
        { rootMargin: '450px' }
      );
      observer.observe(evidenceRef.current);
    } else read();
    return () => {
      abort.abort();
      observer?.disconnect();
      ++request.current;
      worker.current?.terminate();
    };
  }, []);
  useEffect(() => {
    if (!active) setPlaying(false);
  }, [active]);
  useEffect(() => {
    if (!active || !playing || !result || previewing) return;
    const id = setInterval(() => setFrame((i) => (i + 1) % result.baseline.timeMs.length), 70 / replayRate);
    return () => clearInterval(id);
  }, [playing, result, replayRate, active, previewing]);
  const f = (name, label, step = 1, options) => (
    <Field name={name} label={label} settings={settings} onChange={change} step={step} options={options} />
  );
  const central = centralCompartment(result),
    displayMonitors =
      result?.morphology.armMonitors?.[arm]?.compartmentIndices ??
      [shown.nodeCount - 4, shown.nodeCount - 3, shown.nodeCount - 2].map((n) => result?.morphology.nodeIndices[n]);
  const traceSeries = trace
    ? trace.voltageMv
        .map((values, i) => ({ label: siteLabel(trace, i), values, index: trace.indices[i] }))
        .filter((row) => row.index === central || displayMonitors.includes(row.index))
        .map((row, i) => ({ ...row, color: COLORS[i % COLORS.length] }))
    : [];
  const controlKeys = pair
    ? ['assigned', 'localSilenced', ...(pair.somaSilenced ? ['somaSilenced'] : []), 'wholeSilenced']
    : [];
  const controlNames = {
    assigned: 'Assigned',
    localSilenced: 'Initiation-region silencing',
    somaSilenced: 'Soma-only silencing',
    wholeSilenced: 'Whole-cell silencing',
  };
  const matchedCentral = controlKeys.map((key, i) => ({
    label: controlNames[key],
    values: centralValues(result, pair[key]),
    color: COLORS[i % COLORS.length],
    dashed: i > 0,
  }));

  const currentClasses = result?.matrices.assigned[channel]?.reduce((n, x) => n + Number(x), 0);
  const doExport = (kind) => {
    try {
      const stem = 'axon-interface-seed-' + result.settings.seed;
      if (kind === 'pair')
        download(
          pairVoltagesCSV(result, pair),
          stem + '-' + result.geometry.channels[channel].id + '-' + result.geometry.cells[selected].id + '-voltages.csv',
          'text/csv'
        );
      else if (kind === 'json') download(resultJSON(result), stem + '.json');
      else
        download(
          { matrix: matrixCSV, events: eventCSV, recordings: timeSeriesCSV, cascade: cascadeCSV }[kind](result),
          stem + '-' + kind + '.csv',
          'text/csv'
        );
    } catch (e) {
      setError(e.message);
    }
  };
  const pinnedPair = pinned?.pairTraces.find((p) => p.channel === channel && p.cell === selected),
    pinCenter = centralTraceIndex(pinned, pinnedPair?.assigned);

  const viewerProps = {
    geometry,
    result: displayed,
    channel: viewerChannel,
    selected: viewerSelection,
    onSelect: inspectCell,
    frame: displayed ? frame : 0,
    colorMode,
  };
  const goTo = (id) => {
    const section = document.getElementById(anchor(id));
    if (!section) return;
    section.setAttribute('tabindex', '-1');
    section.focus({ preventScroll: true });
    section.scrollIntoView({ block: 'start' });
  };
  const nav = [
    ['design', 'Experiment'],
    ...(result
      ? [
          ['replay', 'Replay'],
          ['causal-audit', 'Audit'],
          ['selectivity', 'Matrix & traces'],
          ['yield', 'Yield'],
        ]
      : []),
    ['feasibility', 'Feasibility'],
    ['studies', 'Studies'],
    ['compare', 'Compare'],
    ['export', 'Files'],
  ];
  return (
    <div
      class="ax-lab ax-work"
      data-model-version={result?.modelVersion ?? (editingB3 ? STAGE1_MODEL_VERSION : MODEL_VERSION)}
    >
      {!integrated && (
        <SimHero
          kicker="Neural interface laboratories / Axon resolution"
          title="Biohybrid Axon-Resolution Laboratory"
          intro="Can one channel drive one output—and survive its own controls?"
          links={[
            { href: '/simulations/biohybrid-innervation/', label: '90-day innervation' },
            { href: ROOT + 'methods/', label: 'Methods & numerical evidence' },
            { href: ROOT + 'questions/', label: '15 scientific questions' },
          ]}
          family={[
            { label: 'Axon resolution', current: true },
            { label: 'Modalities & selectivity', href: '/simulations/biohybrid-axon-interface/stage2/' },
            { label: 'Biohybrid bridge', href: '/simulations/biohybrid-interface/' },
            { label: 'Nerve regeneration', href: '/simulations/nerve-regeneration/' },
          ]}
        />
      )}
      <div class="ax-desk-head" id={anchor('design')}>
        <div>
          <span class="ax-kicker">Electrical model · {editingB3 ? 'B3 replacement' : 'MRG benchmark'}</span>
          <h2>{integrated ? 'Can one channel drive a single output?' : 'Choose a test of electrical selectivity'}</h2>
        </div>
        <details class="ax-scope">
          <summary>Model boundary · Conditional Stage 1</summary>
          <div class="ax-boundary">
            <p>
              <strong>
                Explicit bipolar cells at 37 °C · anisotropic volume conduction · insulating wells and resolved perineurium.
              </strong>{' '}
              Electrical behavior is calculated on a fixed hypothetical replacement anatomy. Projections are assumed present.
              Cell survival, target reinnervation and chronic repair remain uncalibrated. Each new B3 neuron owns both
              projecting arms, so this topology needs no engineered-to-host synapse.
            </p>
            <a href={ROOT + 'methods/#scope'}>Equations, numerical gates and stated biological assumptions ↗</a>
          </div>{' '}
          <p class="ax-directionality">
            Stimulation direction matters. Contact with a myelinated host shaft does not establish excitatory transmission.
            Complete ganglion replacement instead uses each engineered cell’s own axon, while removing the original neuronal
            identities. The no-device comparison retains the same declared resection.
          </p>
          <div class="ax-source-links">
            <a href={ROOT + 'methods/'}>Methods & numerical evidence ↗</a>
            <a href={ROOT + 'questions/'}>15 scientific questions ↗</a>
            <a href="/simulations/nerve-regeneration/">Nerve regeneration ↗</a>
          </div>
        </details>
      </div>
      <nav class="ax-presets" aria-label="Declared experiment presets">
        {presets.map((p, i) => (
          <button key={p.id} aria-pressed={p.id === preset} onClick={() => choose(p)}>
            <span>{String(i + 1).padStart(2, '0')}</span>
            {p.title.split(' · ')[1]}
          </button>
        ))}
        <label>
          Experiment
          <select
            aria-label="Experiment preset"
            value={chosenPreset?.id ?? ''}
            onChange={(e) => choose(presets.find((p) => p.id === e.currentTarget.value))}
          >
            {!chosenPreset && (
              <option value="" disabled>
                Custom settings
              </option>
            )}
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </label>
      </nav>
      <p class="ax-preset-description">
        {modified
          ? 'Custom settings based on ' +
            (chosenPreset?.title ?? 'the loaded parameters') +
            '. The register and pulse diagram follow your edits.'
          : (chosenPreset?.note ??
            (preset === 'saved'
              ? 'The register matches the selected result.'
              : 'Imported parameters require a fresh calculation. No imported result is assumed.'))}
      </p>
      <nav class="ax-jump" aria-label="Axon experiment sections">
        {nav.map(([id, title]) => (
          <button
            key={id}
            onClick={() => {
              if (id === 'replay') setPreviewDraft(false);
              requestAnimationFrame(() => goTo(id));
            }}
          >
            {title}
          </button>
        ))}
      </nav>
      <div class="ax-workbench">
        <aside class="ax-controls">
          <div class="ax-run-controls">
            <button class="ax-primary" disabled={busy || !!draft.error} onClick={() => run()}>
              {busy ? 'Calculating matched controls…' : 'Calculate experiment'}
            </button>
            <button class="ax-mobile-register" aria-expanded={openSettings} onClick={() => setOpenSettings((v) => !v)}>
              {openSettings ? 'Hide settings' : 'Edit settings'}
            </button>
            {busy && <button onClick={cancel}>Cancel calculation</button>}
            <progress max="1" value={progress.fraction} hidden={!busy} aria-label="Calculation progress" />
            <p role="status" aria-live="polite">
              {busy
                ? progress.phase + ' · ' + Math.floor(progress.fraction * 100) + '%'
                : error || draft.error
                  ? 'Check settings and calculation details.'
                  : pointTitle
                    ? 'Showing ' + pointTitle
                    : dirty
                      ? 'Edited settings · previous run retained'
                      : progress.phase}
            </p>
            {(error || draft.error) && (
              <div class="ax-error" role="alert">
                <strong>{draft.error ? 'Check this setting' : 'Calculation stopped'}</strong>
                <p>{error || draft.error}</p>
              </div>
            )}
          </div>
          <div class="ax-settings" data-shown={openSettings ? 'yes' : 'no'}>
            <div class="ax-control-heading">
              <span class="ax-kicker">Experiment register</span>
              <button disabled={!modified} onClick={() => restore(base, preset)}>
                Reset edits
              </button>
            </div>
            <DrivePreview settings={draft.settings} plan={draft.plan} />
            <details open>
              <summary>
                <b>01</b> Target & census
              </summary>
              <p class="ax-fine">
                One synthetic fascicle, with every declared cell resolved.{' '}
                {editingB3
                  ? 'Original H identities and new E identities remain distinct.'
                  : 'This is the straight motor-fiber verification benchmark.'}
              </p>
              {f('axonCount', 'Resolved cells', 1, [4, 8, 16, 32, 64, 128, 256])}
              {f('seed', 'Cohort seed')}
              {!editingB3 && f('fiberDiameterUm', 'Fiber diameter', 0.1, [5.7, 7.3, 8.7, 10, 11.5, 12.8, 14, 15, 16])}
            </details>
            <details>
              <summary>
                <b>02</b> Architecture & morphology
              </summary>
              {editingB3 ? (
                <>
                  <p class="ax-fine">
                    B3 complete replacement. A soma connects a peripheral stem/axon and a central stem/axon. Both paths are
                    fixed assumptions. The model does not simulate their growth.
                  </p>
                  {f('somaDiameterUm', 'Soma diameter', 1, [15, 20, 25])}
                  {f('somaActiveScale', 'Soma active conductance', 0.01)}
                  {f('stemActiveScale', 'Stem active conductance', 0.01)}
                  {f(
                    'peripheralFiberDiameterUm',
                    'Peripheral fiber diameter',
                    0.1,
                    [5.7, 7.3, 8.7, 10, 11.5, 12.8, 14, 15, 16]
                  )}
                  {f('centralFiberDiameterUm', 'Central fiber diameter', 0.1, [5.7, 7.3, 8.7, 10, 11.5, 12.8, 14, 15, 16])}
                  {f('armNodeCount', 'Nodes per projecting arm')}
                  {f('peripheralStemLengthUm', 'Peripheral stem length', 5)}
                  {f('peripheralStemDiameterUm', 'Peripheral stem diameter', 0.1)}
                  {f('centralStemLengthUm', 'Central stem length', 5)}
                  {f('centralStemDiameterUm', 'Central stem diameter', 0.1)}
                  <p class="ax-callout-small">
                    The strict original-host yield is structurally zero after the declared complete resection. New E outputs
                    are reported separately and never inherit H identity.
                  </p>
                </>
              ) : (
                <>
                  <p class="ax-fine">Straight MRG motor fiber, with the earlier optional enlarged central-node load.</p>
                  {f('somaDiameterUm', 'Central soma diameter', 1, [0, 15, 20, 30, 40])}
                  {f('somaActiveScale', 'Soma active conductance', 0.1)}
                  {f('nodeCount', 'Nodes of Ranvier', 2, [11, 13, 15, 17, 19, 21])}
                  <p class="ax-callout-small">This benchmark does not instantiate a replacement operation.</p>
                </>
              )}
            </details>
            <details>
              <summary>
                <b>03</b> Fascicle & wells
              </summary>
              {f('fascicleRadiusUm', 'Fascicle radius', 10)}
              {f('wellPitchUm', 'Lateral well pitch', 1)}
              {f('wellWallUm', 'Well wall thickness', 0.5)}
              {f('positionJitter', 'Position jitter', 0.01)}
              {editingB3 && (
                <>
                  {f('wellInnerRadiusUm', 'Well cavity radius', 0.5)}
                  {f('wellHalfLengthUm', 'Well half length', 5)}
                  {f('wellApertureRadiusUm', 'Aperture radius', 0.1)}
                  <p class="ax-fine">
                    Physical walls and end caps are ideal insulators. The mesh resolves the open fluid aperture around each
                    process. There is no fitted shielding multiplier.
                  </p>
                </>
              )}
              <p class="ax-capacity">
                Seeded positions that fit{' '}
                <b>
                  {draft.geometry?.capacity ?? '—'} <small> / requested {settings.axonCount}</small>
                </b>
              </p>
            </details>
            <details open>
              <summary>
                <b>04</b> Electrical addressing
              </summary>
              {f('channelCount', 'Isolated channels', 1, [1, 2, 3, 4])}
              {f('amplitudeUa', 'Current per phase', editingB3 ? 0.05 : 1)}
              {f('phaseWidthMs', 'Phase duration', 0.025)}
              {f('phaseGapMs', 'Interphase gap', 0.025)}
              {editingB3 ? (
                <>
                  {f('wellContactHalfWidthUm', 'Contact half width', 0.5)}
                  {f('wellContactHalfHeightUm', 'Contact half height', 0.5)}
                  {f('wellContactSeparationUm', 'Contact separation', 1)}
                  <p class="ax-fine">
                    Finite source/return patches on the inner side wall. Actual mesh-integrated contact areas determine
                    charge density. Only the named pair is driven for each matrix row.
                  </p>
                </>
              ) : (
                <>
                  {f('electrodeRadiusUm', 'Finite-source radius', 5)}
                  {f('sourceOffsetUm', 'Radial source offset', 5)}
                  {f('returnSeparationUm', 'Return spacing', 25)}
                  <p class="ax-fine">Gaussian volume sources with equal opposite returns.</p>
                </>
              )}
              <p class="ax-fine">
                Charge balance is not a safety determination. Optical and coil experiments have separate controls.
              </p>
            </details>
            <details>
              <summary>
                <b>05</b> Biology & comparator
              </summary>
              <p class="ax-fine">
                {editingB3
                  ? 'After complete resection, the replacement includes new E processes. The no-device comparison removes the E cells, wells, contacts and drive. Original remnant processes are absent in both matched conditions. A separate viable-stump diagnostic preserves that comparison. Degeneration and repair remain unmodeled.'
                  : 'Growth, postoperative continuity, organoid junctions and target repair are outside this benchmark.'}
              </p>
              <p class="ax-fine">
                The electrical clock runs in milliseconds. No confirmed cell identities transfer from the 90-day growth
                study.
              </p>
            </details>
            <details>
              <summary>
                <b>06</b> Conductor & numerics
              </summary>
              {f('perineuriumResistivityOhmM', 'Perineurium resistivity', 50)}
              {f('perineuriumThicknessFraction', 'Perineurium thickness fraction', 0.005)}
              {f('endoneuriumLongitudinalSPerM', 'Endoneurium longitudinal', 0.01)}
              {f('endoneuriumTransverseSPerM', 'Endoneurium transverse', 0.01)}
              {f('epineuriumSPerM', 'Epineurium conductivity', 0.01)}
              {f('surroundingSPerM', 'Surrounding conductivity', 0.01)}
              {f('stimulusStartMs', 'Stimulus start', 0.05)}
              {f('durationMs', 'Observation window', 1)}
              {f('dtMs', 'Solver time step', 0.0003125, editingB3 ? [0.000625, 0.0003125] : [0.00125, 0.000625])}
              {f('sampleDtMs', 'Saved sample interval', 0.025)}
              {f('passiveSegments', 'Passive subdivisions', 2, [1, 3, 5])}
              {editingB3 && (
                <>
                  {f('stemSegments', 'Stem subdivisions', 2, [1, 3, 5])}
                  {f('somaSegments', 'Soma subdivisions', 2, [1, 3, 5])}
                  {f('equilibrationMs', 'Preparation duration', 10)}
                  {f('wellFluidSPerM', 'Well fluid conductivity', 0.05)}
                  {f('wellAngularSegments', 'Well angular segments', 4, [8, 12, 16, 24, 48])}
                  {f('localAxialStepUm', 'Local axial mesh step', 2.5)}
                  {f('resolvedCellExtensionUm', 'Resolved surface extension', 10)}
                  {f('fieldAngularSegments', 'Outer angular segments', 16, [16, 32, 64])}
                  {f('fieldRadialRefinement', 'Field radial refinement', 1, [1, 2, 3])}
                  {f('fieldAxialRefinement', 'Field axial refinement', 1, [1, 2, 3, 4])}
                </>
              )}
              <p class="ax-fine">
                Temperature is fixed at 37 °C. All settings and resolution are retained with the completed run. The solver
                rejects requests above its work budget and preserves the selected resolution.
              </p>
            </details>
          </div>
        </aside>
        <div class="ax-observations">
          {dirty && (
            <div class="ax-draft-change">
              <div>
                <b>{pointTitle ? 'Study point · ' + pointTitle : 'Previous result retained'}</b>
                <span>
                  {shownB3 ? 'B3' : 'MRG'} · {shown.axonCount} cells · {fmt(shown.amplitudeUa, 6)} µA · seed {shown.seed}.
                  The traces and individual run exports keep these settings.
                </span>
              </div>
              <div class="ax-actions">
                <button
                  disabled={!draft.geometry}
                  onClick={() => {
                    setPreviewDraft(!previewing);
                    setPlaying(false);
                  }}
                >
                  {previewing ? 'Show completed anatomy' : 'Preview edited anatomy'}
                </button>
                <button onClick={() => restore(result.settings, 'saved')}>Restore run settings</button>
              </div>
            </div>
          )}
          <div class="ax-observation-header">
            <div>
              <span class="ax-kicker">
                {displayed ? 'Completed geometry' : previewing ? 'Edited anatomy · unsolved' : 'Seeded geometry · unsolved'}
              </span>
              <h2>
                {geometry?.wells?.length
                  ? 'Bipolar cells & insulating wells'
                  : geometry
                    ? 'Myelinated motor fibers'
                    : 'Geometry unavailable'}
              </h2>
            </div>
            <div class="ax-view-buttons">
              {[
                ['oblique', 'Oblique'],
                ['cross', 'Cross-section'],
                ['longitudinal', 'Longitudinal'],
                ['2d', '2D'],
              ].map(([v, label]) => (
                <button
                  key={v}
                  aria-pressed={view === v}
                  onClick={() => {
                    setView(v);
                    setZoom('fit');
                    setReload((v) => v + 1);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {geometry ? (
            <section class="ax-viewer">
              {view === '2d' ? (
                <div class="ax-anatomy-2d">
                  <Anatomy2D {...viewerProps} />
                </div>
              ) : (
                <Anatomy inspection {...viewerProps} view={view} active={active} zoom={zoom} reset={reload} />
              )}
              <div class="ax-viewer-footer">
                <span>
                  <i class="ax-dot" />
                  {geometry.cells.length} explicit fibers · {geometry.channels.length} isolated{' '}
                  {geometry.channels.length === 1 ? 'pair' : 'pairs'}
                </span>
                <span>Coordinates in µm · 37 °C</span>
                {view !== '2d' && (
                  <div>
                    <button aria-pressed={zoom === 'fiber'} onClick={() => setZoom('fiber')}>
                      Focus fiber
                    </button>
                    <button
                      onClick={() => {
                        setZoom('fit');
                        setReload((v) => v + 1);
                      }}
                    >
                      Fit view
                    </button>
                  </div>
                )}
              </div>
              <PairLocator {...viewerProps} onChannel={inspectChannel} />
            </section>
          ) : (
            <p class="ax-error">{draft.error}</p>
          )}
          {result && !result.auditValid && (
            <div class="ax-error">
              <strong>Matched audit failed. Selectivity withheld.</strong>
              <p>
                Inspect the zero-input and silenced traces. Raw matrices remain diagnostic evidence. This run cannot support
                a unique-addressability claim.
              </p>
            </div>
          )}
          {!displayed && geometry && (
            <div class="ax-empty">
              <span class="ax-kicker">Before calculation</span>
              <p>
                {geometry.wells?.length
                  ? 'Each engineered cell owns both projecting arms. Complete resection disconnects each original identity by assumption.'
                  : 'This straight-cable benchmark has no postoperative host identities.'}{' '}
                Select a fiber to inspect its position. Calculate to compare every output under matched controls.
              </p>
              {settings.axonCount > 4 && (
                <button onClick={() => choose(presets[1])}>Set up four cells at full resolution</button>
              )}
            </div>
          )}
          <div id={anchor('replay')} />
          {displayed && (
            <div class="ax-replay-controls">
              <label>
                Color by
                <select aria-label="Color by" value={colorMode} onChange={(e) => setColorMode(e.currentTarget.value)}>
                  <option value="recruitment">Matched recruitment</option>
                  <option value="voltage">{shownB3 ? 'Central soma-band voltage' : 'Central nodal voltage'}</option>
                </select>
              </label>
              <button
                aria-pressed={playing}
                onClick={() => {
                  if (!playing) setColorMode('voltage');
                  setPlaying((p) => !p);
                }}
              >
                {playing ? 'Pause replay' : 'Play saved voltages'}
              </button>
              <select
                aria-label="Voltage replay speed"
                value={replayRate}
                onChange={(e) => setReplayRate(+e.currentTarget.value)}
              >
                {[0.5, 1, 2, 4].map((r) => (
                  <option key={r} value={r}>
                    {r}×
                  </option>
                ))}
              </select>
              <label class="ax-time-slider">
                Sample
                <input
                  aria-label="Saved sample"
                  type="range"
                  min="0"
                  max={result.baseline.timeMs.length - 1}
                  step="1"
                  value={frame}
                  onInput={(e) => seek(+e.currentTarget.value)}
                />
              </label>
              <output>{fmt(result.baseline.timeMs[frame], 6)} ms</output>
              <div class="ax-voltage-key">
                <span>≤ −100 mV</span>
                <i />
                <span>≥ +60 mV</span>
                <small>Color saturation only · exact values retained</small>
              </div>
              <EventInspector
                key={result.modelVersion + '-' + result.morphology.compartments.length}
                pair={pair}
                result={result}
                frame={frame}
                onSeek={seek}
              />
              <NodalReplay result={result} pair={pair} frame={frame} />
            </div>
          )}
          {geometry?.wells?.length > 0 && <WellDetail {...viewerProps} />}
          {result && (
            <div class="ax-actions ax-result-tools">
              <button onClick={() => goTo('selectivity')}>Inspect matrix & traces</button>
              <button disabled={busy || pinned === result} onClick={() => setPinned(result)}>
                {pinned === result ? 'Pinned' : pinned ? 'Replace reference' : 'Pin this run'}
              </button>
              <button disabled={busy} onClick={() => doExport('pair')}>
                Export {result.geometry.channels[channel].id} / {result.geometry.cells[selected].id} · CSV
              </button>
            </div>
          )}
          <div class="ax-summary-metrics">
            <Metric
              label="Original-host Yₐₓₒₙ"
              value={shownB3 ? '0 / ' + shown.axonCount : 'Not modeled'}
              note={
                shownB3
                  ? 'Structural zero under complete resection. New E identities are not original H axons.'
                  : 'No original host identity or postoperative operation is instantiated.'
              }
            />
            <Metric
              label="Exclusive model outputs"
              value={metricsAvailable ? metric.engineeredExclusiveCount + ' / ' + shown.axonCount : '—'}
              note="Requires one isolated row with exactly one recruited output."
            />
            <Metric
              label="Exclusive + local evidence"
              value={metricsAvailable ? metric.engineeredCausalExclusiveCount + ' / ' + shown.axonCount : '—'}
              note="The first observed crossing is local and a regional block removes recruitment. The depolarizing source remains unknown."
            />
            <Metric
              label="Shared-channel tier"
              value={metricsAvailable ? metric.sharedOnlyCount : '—'}
              unit={metricsAvailable ? 'outputs' : ''}
              note="Explicit co-recruited sets; excluded from the exclusive count."
            />
          </div>
        </div>
      </div>
      <div class="ax-analysis">
        {result && (
          <>
            <section id={anchor('causal-audit')} class="ax-section">
              <Heading n="07" title="Causal audit">
                The interventions share morphology, initial state, field, temperature, resolution and observation window.
                Each entry describes what changes.
              </Heading>
              <div class="ax-control-cards">
                {result.controls.map((c) => (
                  <article key={c.id} class={'ax-control-card ' + (c.status === 'failed' ? 'is-failed' : '')}>
                    <div>
                      <h3>{c.name}</h3>
                      <span class={'ax-chip ' + (c.status === 'passed' ? 'passed' : c.status === 'failed' ? 'failed' : '')}>
                        {c.status}
                      </span>
                    </div>
                    <p>{c.reason}</p>
                    {c.driftMv != null && (
                      <strong>
                        {fmt(c.driftMv, 6)} mV drift · {c.spikes} crossings
                      </strong>
                    )}
                  </article>
                ))}
              </div>
              <details class="ax-inspection">
                <summary>Zero-input membrane trace and matched silencing baselines</summary>
                <TracePlot
                  times={result.baseline.timeMs}
                  series={[
                    ['Zero input', result.baseline],
                    ['Local silencing, zero input', result.localSilencedBaseline],
                    ...(result.somaSilencedBaseline
                      ? [['Soma-only silencing, zero input', result.somaSilencedBaseline]]
                      : []),
                    ['Whole silencing, zero input', result.wholeSilencedBaseline],
                  ].map(([label, tr], i) => ({ label, values: centralValues(result, tr), color: COLORS[i] }))}
                />
              </details>
              {shownB3 && (
                <>
                  <p class="ax-callout-small">
                    <strong>
                      Soma-dependent exclusive outputs:{' '}
                      {metricsAvailable
                        ? result.metrics.engineeredSomaDependentExclusiveCount + ' / ' + shown.axonCount
                        : 'withheld'}
                      .
                    </strong>{' '}
                    This requires loss of the recruited output when active conductances are removed from every soma band. A
                    retained response does not support somatic-conductance necessity. Even a lost response would not, by
                    itself, identify the source of depolarization.
                  </p>
                  <NoDeviceAudit result={result} />
                </>
              )}
            </section>
            <section id={anchor('selectivity')} class="ax-section">
              <Heading n="08" title="Channel-by-output matrix">
                Select a channel and output. Each color compares the assigned drive with initiation-region silencing.
              </Heading>
              <Matrix result={result} channel={channel} selected={selected} onChannel={setChannel} onSelect={setSelected} />
              <div class="ax-inspect-controls">
                <label>
                  Channel
                  <select aria-label="Channel" value={channel} onChange={(e) => setChannel(+e.currentTarget.value)}>
                    {result.geometry.channels.map((c) => (
                      <option key={c.id} value={c.index}>
                        {c.id}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Output
                  <select aria-label="Output" value={selected} onChange={(e) => setSelected(+e.currentTarget.value)}>
                    {result.geometry.cells.map((c) => (
                      <option key={c.id} value={c.index}>
                        {c.id}
                      </option>
                    ))}
                  </select>
                </label>
                <span>
                  {result.metrics.classes[channel]?.[selected]} · {currentClasses} recruited in this row
                </span>
              </div>
              <InterventionTable
                pair={pair}
                controls={controlKeys}
                names={controlNames}
                traceMode={traceMode}
                onTrace={setTraceMode}
              />
              <div class="ax-trace-columns">
                <article>
                  <h3>{shownB3 ? 'Central soma band' : 'Central node'} · matched interventions</h3>
                  <p class="ax-fine">Full sampled voltage traces without alignment or amplitude rescaling.</p>
                  <TracePlot times={pair?.assigned.timeMs} series={matchedCentral} frame={frame} onSeek={seek} />
                </article>
                <article>
                  <div class="ax-plot-header">
                    <h3>Propagation along the output arm</h3>
                    {shownB3 && (
                      <select aria-label="Propagation arm" value={arm} onChange={(e) => setArm(e.currentTarget.value)}>
                        <option value="central">Central arm</option>
                        <option value="peripheral">Peripheral arm</option>
                      </select>
                    )}
                    <select
                      aria-label="Trace intervention"
                      value={traceMode}
                      onChange={(e) => setTraceMode(e.currentTarget.value)}
                    >
                      <option value="assigned">Assigned</option>
                      <option value="localSilenced">Local silencing</option>
                      {pair?.somaSilenced && <option value="somaSilenced">Soma-only silencing</option>}
                      <option value="wholeSilenced">Whole-cell silencing</option>
                    </select>
                  </div>
                  <p class="ax-fine">
                    Three ordered distal crossings are required. Event order alone does not establish mediation.
                  </p>
                  <TracePlot times={trace?.timeMs} series={traceSeries} frame={frame} onSeek={seek} />
                </article>
              </div>
              <details class="ax-inspection">
                <summary>Exact pair measurements & co-recruited identities</summary>
                <dl>
                  <dt>Selected output</dt>
                  <dd>
                    {result.geometry.cells[selected].id}; x={fmt(result.geometry.cells[selected].xUm, 4)} µm, y=
                    {fmt(result.geometry.cells[selected].yUm, 4)} µm
                  </dd>
                  <dt>Assigned propagation</dt>
                  <dd>
                    {pair.assigned.propagation.recruited
                      ? 'Three ordered distal crossings'
                      : 'Not demonstrated in the observation window'}
                  </dd>
                  <dt>Earliest observed crossing</dt>
                  <dd>
                    {pair.assigned.initiatingSite
                      ? pair.assigned.initiatingSite.role.replaceAll('_', ' ') +
                        ' at ' +
                        fmt(pair.assigned.initiatingSite.timeMs, 6) +
                        ' ms'
                      : pair.assigned.initiatingNode == null
                        ? 'None'
                        : 'Node ' + (pair.assigned.initiatingNode + 1)}
                    . Crossing order alone does not identify the source of depolarization.
                  </dd>
                  <dt>Confinement proxy</dt>
                  <dd>
                    {fmt(result.field.confinement[channel][selected], 6)} · potential-range ratio, not recruitment
                    probability
                  </dd>
                  <dt>Co-recruited set</dt>
                  <dd>
                    {result.metrics.channels[channel].members.map((i) => result.geometry.cells[i].id).join(', ') || 'Empty'}
                  </dd>
                </dl>
              </details>
              <ChannelOverlap result={result} channel={channel} onChannel={setChannel} onSelect={setSelected} />
              <article class="ax-recording">
                <div class="ax-plot-header">
                  <h3>Reciprocal recording · known source partition</h3>
                  <select
                    aria-label="Recording quantity"
                    value={recordMode}
                    onChange={(e) => setRecordMode(e.currentTarget.value)}
                  >
                    <option value="neural">Model & host sources</option>
                    <option value="all">Artifact, neural & sum</option>
                  </select>
                </div>
                <TracePlot
                  frame={frame}
                  onSeek={seek}
                  unit="µV"
                  label="Known source recording decomposition"
                  times={record.timeMs}
                  series={[
                    { label: 'Model outer-membrane sources', values: record.engineeredUv, color: '#436f78' },
                    {
                      label: shownB3
                        ? 'Original sources (absent in replacement domain)'
                        : 'Host sources (no host cells modeled)',
                      values: record.hostUv,
                      color: '#618d71',
                    },
                    ...(recordMode === 'all'
                      ? [
                          { label: 'Imposed-field artifact', values: record.artifactUv, color: '#b98137' },
                          { label: 'Instantaneous sum', values: record.totalUv, color: '#9b5c67', dashed: true },
                        ]
                      : []),
                  ]}
                />
                <p class="ax-fine">
                  This partitions known simulated sources using the same transfer coefficients. It is not an inverse
                  reconstruction. Instantaneous voltages add; peak-to-peak amplitudes do not. A waveform alone does not
                  establish that an axon fired. Generated neural fields do not feed back into the cable dynamics. The model
                  omits ephaptic coupling.
                </p>
              </article>
            </section>
            <section id={anchor('yield')} class="ax-section">
              <Heading n="09" title="Yield cascade & unresolved gates">
                Missing biological and fabrication stages remain uncalculated. They are never multiplied in as a yield of
                one.
              </Heading>
              <Cascade rows={result.cascade} />
              <p class="ax-callout-small">
                {shownB3
                  ? 'The original-host endpoint is zero under the explicit complete-resection topology in both replacement and no-device conditions. Engineered-output selectivity is conditional on the imposed E projections.'
                  : 'The original-host endpoint is not modeled in this straight-cable benchmark.'}
              </p>
            </section>
          </>
        )}
        <section class="ax-section" id={anchor('feasibility')}>
          <Heading n="10" title="Geometry & feasibility arithmetic">
            Live arithmetic for the edited controls. Completed electrical results retain their original settings.
          </Heading>
          <div class="ax-feasibility-grid">
            <article>
              <span class="ax-kicker">Single-cell occupancy</span>
              <h3>
                λe<sup>−λ</sup>
              </h3>
              {f('seedingLambda', 'Mean cells per well', 0.1)}
              <strong class="ax-big-value">
                {draft.diagnostics ? fmt(draft.diagnostics.poissonSingleOccupancy * 100, 2) + '%' : '—'}
              </strong>
              <p>
                Poisson exactly-one occupancy for the declared λ. This analytic diagnostic is not a measured loading yield
                and is not applied to the electrical cohort.
              </p>
            </article>
            <article>
              <span class="ax-kicker">Charge per phase</span>
              <h3>
                {fmt(draft.diagnostics?.chargePerPhaseNc, 3)} <small>nC</small>
              </h3>
              {!editingB3 && f('contactAreaUm2', 'Declared metal contact area', 100)}
              <p>
                {editingB3
                  ? 'Charge density uses the actual finite contact areas after the mesh is solved; the completed contact table below retains those values.'
                  : fmt(draft.diagnostics?.geometricChargeDensityUcCm2, 3) +
                    ' µC/cm² geometric charge density. Source-distribution radius and physical metal area are separate inputs.'}
              </p>
              <p class="ax-fine">
                {!editingB3 && 'Shannon k arithmetic: ' + fmt(draft.diagnostics?.shannonK, 3) + '. '}No safe/unsafe
                classification. Polarization, reaction kinetics and tissue injury are unsolved.
              </p>
            </article>
            <article>
              <span class="ax-kicker">Later stages</span>
              <ul>
                <li>Oxygen diffusion and vascular supply</li>
                <li>Fabrication and interconnect</li>
                <li>Thermal accumulation and radio power</li>
                <li>Cell identity, immunity and chronic drift</li>
              </ul>
              <p>These are not simulated in this electrical-core release.</p>
            </article>
          </div>
          {shownB3 && <ContactTable result={result} />}
        </section>
        <section id={anchor('studies')} class="ax-section">
          <Heading n="11" title="Declared parameter studies">
            Each point reruns the matched controls. Valid sampled amplitudes bound each threshold without interpolation.
          </Heading>
          <div class="ax-study-actions">
            <button disabled={busy || !!draft.error} onClick={() => run('amplitude')}>
              Run ordered amplitude sweep
            </button>
            <button disabled={busy || !!draft.error} onClick={() => run('perineurium')}>
              Compare 400 / 1149 / 3750 Ω m
            </button>
            {editingB3 && (
              <>
                <select
                  aria-label="Hypothesis sensitivity"
                  value={studyKind}
                  onChange={(e) => setStudyKind(e.currentTarget.value)}
                >
                  <option value="aperture">Aperture: 3.1 / 3.5 / 5 µm</option>
                  <option value="soma-density">Soma conductance: 0 / .03 / .1 / .3 / 1</option>
                  <option value="stem-density">Stem conductance: 0 / .03 / .1 / .3 / 1</option>
                  <option value="soma-diameter">Soma diameter: 15 / 20 / 25 µm</option>
                </select>
                <button disabled={busy || !!draft.error} onClick={() => run(studyKind)}>
                  Run hypothesis sensitivity
                </button>
              </>
            )}
            <p class="ax-fine">
              A full-cohort study can exceed the total budget. Try the four-cell preset to keep resolution unchanged.
            </p>
          </div>
          {busy && (
            <div class="ax-study-job">
              <progress max="1" value={progress.fraction} />
              <span>
                {progress.phase} · {Math.floor(progress.fraction * 100)}%
              </span>
              <button onClick={cancel}>Cancel calculation</button>
            </div>
          )}
          {(error || draft.error) && <p class="ax-callout-small">{error || draft.error}</p>}
          {study && (
            <div class="ax-table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>
                      {study.parameterKey ?? (study.kind === 'amplitude' ? 'Amplitude / µA' : 'Perineurium / Ω m')}
                      {study.parameterUnit ? ' / ' + study.parameterUnit : ''}
                    </th>
                    <th>Audit</th>
                    <th>Any recruitment</th>
                    <th>Exclusive</th>
                    <th>Exclusive + local evidence</th>
                    <th>Inspect point</th>
                  </tr>
                </thead>
                <tbody>
                  {study.runs.map((r, i) => (
                    <tr>
                      <td>{fmt(study.values[i], 6)}</td>
                      <td>
                        {r.auditValid ? 'Completed' : r.auditComplete === false ? 'Rejected point' : 'Failed audit'}
                        {r.failure && (
                          <small class="ax-study-failure">
                            {typeof r.failure === 'string' ? r.failure : (r.failure.message ?? JSON.stringify(r.failure))}
                          </small>
                        )}
                      </td>
                      <td>{r.auditValid ? r.metrics.anyRecruitment : 'withheld'}</td>
                      <td>{r.auditValid ? r.metrics.engineeredExclusiveCount : 'withheld'}</td>
                      <td>{r.auditValid ? r.metrics.engineeredCausalExclusiveCount : 'withheld'}</td>
                      <td>
                        <button
                          disabled={!r.auditComplete || busy}
                          aria-pressed={r === result}
                          onClick={() => {
                            showCompleted(r);
                            requestAnimationFrame(() => goTo('replay'));
                          }}
                        >
                          Replay {fmt(study.values[i], 6)}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>{study.rule}</p>
              {study.brackets && (
                <details class="ax-inspection">
                  <summary>Exact threshold brackets, by channel and output</summary>
                  <pre>{JSON.stringify(study.brackets, null, 2)}</pre>
                </details>
              )}
              <p>{study.bracketStatus}</p>
              <ApertureStudyTable study={study} channel={channel} />
              <button onClick={() => download(JSON.stringify(study, null, 2), 'axon-' + study.kind + '-study.json')}>
                Export full study JSON
              </button>
            </div>
          )}
        </section>
        <section id={anchor('compare')} class="ax-section">
          <Heading n="12" title="Compare completed runs">
            A pinned run keeps its original normalized settings, cohort and audit.
          </Heading>
          <div class="ax-actions">
            <button disabled={!result || busy} onClick={() => setPinned(result)}>
              {pinned ? 'Replace pinned reference' : 'Pin current result'}
            </button>
            {pinned && <button onClick={() => setPinned(null)}>Clear reference</button>}
          </div>
          {pinned && result && (
            <>
              <RunDifferences pinned={pinned} current={result} />
              <div class="ax-table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Measurement</th>
                      <th>Pinned</th>
                      <th>Current</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ['Seed', pinned.settings.seed, result.settings.seed],
                      ['Resolved census', pinned.settings.axonCount, result.settings.axonCount],
                      ['Amplitude / µA', pinned.settings.amplitudeUa, result.settings.amplitudeUa],
                      [
                        'Perineurium / Ω m',
                        pinned.settings.perineuriumResistivityOhmM,
                        result.settings.perineuriumResistivityOhmM,
                      ],
                      ['Audit valid', String(pinned.auditValid), String(result.auditValid)],
                      [
                        'Exclusive model outputs',
                        pinned.auditValid ? pinned.metrics.engineeredExclusiveCount : 'withheld',
                        result.auditValid ? result.metrics.engineeredExclusiveCount : 'withheld',
                      ],
                      [
                        'Exclusive with local evidence',
                        pinned.auditValid ? pinned.metrics.engineeredCausalExclusiveCount : 'withheld',
                        result.auditValid ? result.metrics.engineeredCausalExclusiveCount : 'withheld',
                      ],
                    ].map(([label, a, b]) => (
                      <tr key={label}>
                        <td>{label}</td>
                        <td>{a}</td>
                        <td>{b}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {pinnedPair && (
                <div class="ax-trace-columns">
                  <article>
                    <h3>Pinned central voltage</h3>
                    <p class="ax-fine">
                      {pinned.geometry.cells[selected].id}; seed {pinned.settings.seed}; {pinned.settings.amplitudeUa} µA
                    </p>
                    <TracePlot
                      times={pinnedPair.assigned.timeMs}
                      series={[
                        { label: 'Pinned assigned', values: pinnedPair.assigned.voltageMv[pinCenter], color: COLORS[0] },
                      ]}
                    />
                  </article>
                  <article>
                    <h3>Current central voltage</h3>
                    <p class="ax-fine">
                      {result.geometry.cells[selected].id}; seed {result.settings.seed}; {result.settings.amplitudeUa} µA
                    </p>
                    <TracePlot times={pair.assigned.timeMs} series={[matchedCentral[0]]} />
                  </article>
                </div>
              )}
            </>
          )}
        </section>
        <section id={anchor('export')} class="ax-section">
          <Heading n="13" title="Export & reproduce">
            Exports carry settings, units, identities, controls and limitations of the completed run.
          </Heading>
          <div class="ax-actions">
            {[
              ['json', 'Complete JSON'],
              ['matrix', 'Recruitment CSV'],
              ['events', 'Per-axon events'],
              ['recordings', 'Source time series'],
              ['pair', 'Selected pair voltages'],
              ['cascade', 'Yield cascade'],
            ].map(([id, label]) => (
              <button key={id} disabled={!result || busy} onClick={() => doExport(id)}>
                {label}
              </button>
            ))}
            <button onClick={() => file.current?.click()}>Import settings</button>
            {error && <span class="ax-callout-small">{error}</span>}
            <input
              ref={file}
              type="file"
              accept=".json,application/json"
              hidden
              onChange={async (e) => {
                const input = e.currentTarget,
                  chosen = input.files?.[0];
                if (!chosen) return;
                try {
                  const imported = importSettings(await chosen.text());
                  restore(imported);
                  goTo('design');
                } catch (err) {
                  setError(err.message);
                }
                input.value = '';
              }}
            />
          </div>
          <p class="ax-fine">
            Import restores parameters for a fresh calculation. The selected pair CSV contains the retained sites for every
            intervention at each saved time. The same seed and model version reproduce the same cohort in the same runtime.
          </p>
        </section>
      </div>
      <div class="ax-actions">
        <button onClick={() => goTo('design')}>Back to experiment</button>
        {result && <button onClick={() => goTo('selectivity')}>Inspect selected output</button>}
      </div>
      <section ref={evidenceRef} class="ax-evidence-footer">
        <div>
          <span class="ax-kicker">Evidence & limits</span>
          <h2>What the controls establish</h2>
          <p>
            Field and cable verification check the stated equations. They do not validate a biological junction, an implanted
            organoid, human sensation or device safety. No output is a device specification, surgical recommendation or
            forecast of human recovery.
          </p>
        </div>
        <div>
          <p>{validation ? 'Numerical report · ' + validation : 'The numerical report is linked from the methods page.'}</p>
          <a href={ROOT + 'methods/'}>Equations, parameters & retained failures ↗</a>
          <a href={ROOT + 'validation.json'}>Machine-readable numerical report ↗</a>
          <a href={ROOT + 'questions/'}>Scientific questions and primary sources ↗</a>
        </div>
      </section>
    </div>
  );
}
