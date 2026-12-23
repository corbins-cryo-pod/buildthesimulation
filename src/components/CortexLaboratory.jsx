import {useInterfacePads,PadInstruments} from './InterfacePads.jsx';
import CortexTrials from './CortexTrials.jsx';
import {clearContactPose,padModes,padSetup,cableSetup,rotateOffset,padRotation,targetChoices,specimenFor} from '../lib/cortex/interface-session.js';
import {readExperiment,updateExperiment} from '../lib/crystal-palace/fields/experiment.js';
import '../styles/neural-interface.css';
import {nearCompartment, recordingElectrode, electrodeObservation} from '../lib/cortex/recording-electrode.js';
import CortexRecording from './CortexRecording.jsx';
import CortexBench from './CortexBench.jsx';
import { alignedPoint, observeCortex } from '../lib/cortex/bench.js';
import { cellLibraryExample } from '../lib/cortex/library-examples.js';
import { memo } from 'preact/compat';
import CortexRegistry from './CortexRegistry.jsx';
import CortexFiniteLaboratory from './CortexFiniteLaboratory.jsx';
import CortexPhysiology from './CortexPhysiology.jsx';
import {
  readWorkspace, readSetup, saveSetup, forPopulation, supportsPopulation, singleExample, populationExample, withSpecimen,
} from '../lib/cortex/workspace.js';
import CortexEvidencePanel from './CortexEvidencePanel.jsx';
import { loadActiveModel } from '../lib/cortex/browser-models.js';
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { ACTIVE_ENGINE_VERSION } from "../lib/cortex/config.js";
import { makeWorld, placedContacts } from "../lib/cortex/world.js";
import { CORTEX_IMPLANTS, getCortexImplant, getCortexImplantModel, selectCortexImplant } from "../lib/cortex/implants.js";
import { modelRegistry } from "../lib/cortex/model-registry.js";
import {
  encodeJson,
  resultBundle,
  resultCsv,
} from "../lib/cortex/experiment.js";
import CortexElectricalPanel from "./CortexElectricalPanel.jsx";
import CortexPopulationPanel, { PopulationControls, usePopulationExperiment } from "./CortexPopulationPanel.jsx";
import { freshPopulation, populationExampleConfig } from "../lib/cortex/population.js";
import {
  DEFAULT_ELECTRICAL,
  nearestFrame,
  resultSummary,
  configurationChanges,
} from "../lib/cortex/electrical.js";
import {
  placementReport,
  translationForTipDepth,
} from "../lib/cortex/placement.js";
import { currentStepSummary, adjacentSpikeFrame } from "../lib/cortex/current-step.js";
import { analyzeActiveResponse } from "../lib/cortex/response-analysis.js";
import { EXAMPLES, getExampleConfig } from "../lib/cortex/examples.js";
import "../styles/cortex-laboratory.css";

const Physiology = memo(CortexPhysiology);
const format = (value) =>
  !Number.isFinite(value)
    ? "—"
    : Math.abs(value) > 0 && Math.abs(value) < 0.001
      ? value.toExponential(2)
      : value.toFixed(Math.abs(value) < 1 ? 4 : 2);
function save(content, name, type = "application/json") {
  const url = URL.createObjectURL(new Blob([content], { type })),
    link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function NumberControl({ label, value, min, max, step = 1, onChange }) {
  return (
    <label class="cx-number">
      <span>{label}</span>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          if (e.currentTarget.value !== "")
            onChange(Number(e.currentTarget.value));
        }}
      />
    </label>
  );
}
function Trace({ time, series, unit, title, frame = 0, spikes = [] }) {
  const end = Math.max(time.at(-1), ...series.map(s => s.time?.at(-1) ?? 0)) || 1;
  const w = 440,
    h = 156,
    l = 57,
    r = 10,
    top = 17,
    bottom = 27;
  const plot = useMemo(() => {
    let low = Infinity,
      high = -Infinity;
    for (const s of series)
      for (const v of s.values) {
        low = Math.min(low, v);
        high = Math.max(high, v);
      }
    const span = Math.max(1e-8, high - low),
      margin = Math.max(
        span * 0.1,
        high === low ? Math.max(0.001, Math.abs(high) * 0.01) : 0,
      );
    low -= margin;
    high += margin;
    const x = (t) => l + (t / end) * (w - l - r),
      y = (v) => top + ((high - v) / (high - low)) * (h - top - bottom);
    // Keep extrema in every pixel bucket; narrow pulses must not disappear in a decimated plot.
    function path(values, times = time) {
      const points = [],
        bucket = Math.max(1, Math.floor(values.length / 380));
      for (let start = 0; start < values.length; start += bucket) {
        let min = start,
          max = start;
        for (let i = start; i < Math.min(values.length, start + bucket); i++) {
          if (values[i] < values[min]) min = i;
          if (values[i] > values[max]) max = i;
        }
        [
          ...new Set([
            start,
            min,
            max,
            Math.min(values.length - 1, start + bucket - 1),
          ]),
        ]
          .sort((a, b) => a - b)
          .forEach((i) =>
            points.push(`${x(times[i]).toFixed(2)},${y(values[i]).toFixed(2)}`),
          );
      }
      return points.join(" ");
    }
    return { low, high, paths: series.map((s) => path(s.values, s.time)) };
  }, [time, end, series[0]?.time, series[0]?.values, series[1]?.values, series[2]?.values]);
  const { low, high } = plot;
  const x = (t) => l + (t / end) * (w - l - r);
  const y = (v) => top + ((high - v) / (high - low)) * (h - top - bottom);
  return (
    <figure class="cx-trace">
      <figcaption>
        {title}
        <span>{unit}</span>
      </figcaption>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label={`${title}, ${unit}, 0 to ${end} milliseconds`}
      >
        {[low, (low + high) / 2, high].map((v) => (
          <g>
            <line x1={l} x2={w - r} y1={y(v)} y2={y(v)} class="cx-gridline" />
            <text x={l - 7} y={y(v) + 4} text-anchor="end">
              {format(v)}
            </text>
          </g>
        ))}
        {[0, end / 2, end].map((t) => (
          <text x={x(t)} y={h - 7} text-anchor="middle">
            {format(t)} ms
          </text>
        ))}
        {series.map((s, i) => (
          <polyline
            points={plot.paths[i]}
            fill="none"
            stroke={s.color}
            stroke-width="1.6"
          />
        ))}
        {spikes.map((s) => (
          <line
            x1={x(s.timeMs)}
            x2={x(s.timeMs)}
            y1={top}
            y2={top + 10}
            stroke="#b3532e"
          >
            <title>Computed crossing at {format(s.timeMs)} ms</title>
          </line>
        ))}
        <line
          x1={x(time[frame] ?? 0)}
          x2={x(time[frame] ?? 0)}
          y1={top}
          y2={h - bottom}
          class="cx-cursor"
        />
      </svg>
      <div class="cx-trace-legend">
        {series.map((s) => (
          <span>
            <i style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </figure>
  );
}
export default function CortexLaboratory({ initialPopulation = false, children } = {}) {
  const [operation,setOperation]=useState("experiment");
  const [trialsBusy,setTrialsBusy]=useState(false);
  const pad=useInterfacePads(operation,setOperation);
  const pads=pad.state;
  const diskTransfer=useRef(null);
  const transferred=useRef(null);
  const [poseAdjustment,setPoseAdjustment]=useState(null);
  const [populationEnabled, setPopulationEnabled] = useState(initialPopulation);
  const [geometry, setGeometry] = useState("point");
  const disk = geometry === "disk";
  const [tab, setTab] = useState(initialPopulation ? "devices" : "neurons");
  const [inspector, setInspector] = useState(initialPopulation ? "population" : "replay");
  const [physiologyLoaded, setPhysiologyLoaded] = useState(false);
  const [modelLoading, setModelLoading] = useState(false);
  const [mobilePanel, setMobilePanel] = useState("scene");
  const [importing, setImporting] = useState(false);
  const [implantVisible, setImplantVisible] = useState(true);
  const [restColor, setRestColor] = useState("#135a54");
  useEffect(() => {
    const update = () => setRestColor(document.documentElement.dataset.theme === "dark" ? "#79c9c1" : "#135a54");
    update();
    window.addEventListener("bts:themechange", update);
    return () => window.removeEventListener("bts:themechange", update);
  }, []);
  const [modeNote, setModeNote] = useState("");
  const previousSingle = useRef(null);
  const inspect = (name, scroll = false) => {
    if (name === "physiology") setPhysiologyLoaded(true);
    setInspector(name);
    setMobilePanel("scene");
    if (scroll) requestAnimationFrame(() => document.getElementById("cx-response")?.scrollIntoView({block: "start"}));
  };
  const [config, setConfig] = useState(() => populationEnabled ? populationExampleConfig() : getExampleConfig("active-intracellular-spike")),
    [singleResult, setResult] = useState(null),
    [pinned, setPinned] = useState(null);
  const [recordingConfig,setRecordingConfig] = useState(null);
  const [running, setRunning] = useState(false),
    [progress, setProgress] = useState(0),
    [error, setError] = useState(""),
    [runStage, setRunStage] = useState("Ready to calculate.");
  const [viewStatus, setViewStatus] = useState("Loading 3D workspace…"),
    [scale, setScale] = useState({ pixels: 80, label: "100 µm" });
  const [frame, setFrame] = useState(0),
    [playing, setPlaying] = useState(false),
    [selected, setSelected] = useState(0);
  const [section, setSection] = useState(true),
    [opacity, setOpacity] = useState(0.04),
    [projection, setProjection] = useState(false),
    [electrical, setElectrical] = useState(true),
    [component, setComponent] = useState("neural"),
    [plotReference, setPlotReference] = useState("infinity"),
    [visual, setVisual] = useState(() => structuredClone(DEFAULT_ELECTRICAL)),
    [replaySpeed, setReplaySpeed] = useState(1),
    [exampleId, setExampleId] = useState(populationEnabled ? "extracellular-soma-spike" : "active-intracellular-spike"),
    [guideOpen, setGuideOpen] = useState(false);
  const [series, setSeries] = useState(null);
  const [studyStatus, setStudyStatus] = useState("");
  const [studyError, setStudyError] = useState("");
  const [pointChannel, setPointChannel] = useState(initialPopulation ? 0 : 2);
  const [leadOffset, setLeadOffset] = useState(null);
  const [showGuides, setShowGuides] = useState(true);
  const [focusCell, setFocusCell] = useState(0);
  const [diskLoad, setDiskLoad] = useState(null);
  const [diskView, setDiskView] = useState(null);
  const diskVisited = useRef(false);
  const [diskReference, setDiskReference] = useState(null);
  const worker = useRef(null);
  const getWorker = () => worker.current ??= new Worker(
    new URL("../lib/cortex/worker.js", import.meta.url), { type: "module" },
  );
  const population = usePopulationExperiment({
    worker, getWorker,
    enabled: populationEnabled && !pads,
    config,
    onTarget: () => {
      setFrame(0);
      setSelected(0);
      setPlaying(false);
      inspect("replay");
    },
  });
  const populationRunning = population.running;
  const populationScene = population.scene;
  const result = populationEnabled ? population.ready?.targetResult : singleResult;
  const busy = trialsBusy || pad.loading || pad.busy || running || populationRunning || modelLoading || importing || !!studyStatus || (disk && !!diskView?.busy);
  const mode = disk ? "disk" : populationEnabled ? "population" : "single";
  const reference = mode === "single" && diskReference?.id === config.neuron.modelId ? diskReference : null;
  const chosenExample = EXAMPLES.find((e) => e.id === exampleId);
  const matchesExample = useMemo(() => encodeJson(config) === encodeJson(chosenExample.config), [config, chosenExample]);
  const displayEdit = (key, value) =>
    setVisual((v) => ({ ...v, [key]: value }));
  const host = useRef(null),
    view = useRef(null),
    runId = useRef(0),
    importInput = useRef(null),
    mounted = useRef(true);
  const [modelRevision, setModelRevision] = useState(0);
  useEffect(() => {
    let alive = true;
    setModelLoading(true);
    loadActiveModel(config.neuron.modelId, config.neuron.segmentLengthUm)
      .then(() => { if (alive) setModelRevision(v => v + 1); })
      .catch(e => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setModelLoading(false); });
    return () => { alive = false; };
  }, [config.neuron.modelId, config.neuron.segmentLengthUm]);
  const chooseModel = id => {
    setConfig(c => withSpecimen(c, id));
    setLeadOffset(null);
    setSelected(0);
    setFrame(0);
    setResult(null);
    setPlaying(false);
    setError("");
    setRunStage("Target loaded. Inspect the placement and run.");
    setModeNote("");
    setMobilePanel("scene");
  };
  const state = useMemo(() => {
    try {
      return { world: makeWorld(config), error: "" };
    } catch (e) {
      return { world: null, error: e.message };
    }
  }, [config, modelRevision]);
  const active = true,
    implant = getCortexImplant(config.implant.deviceId),
    model = modelRegistry.find(
      (m) => m.id === (config.neuron.modelId),
    );
  const world = state.world,
    stale = useMemo(() => !!result && encodeJson(result.config) !== encodeJson(config), [result, config]),
    ready = result && !stale && world && !running ? result : null;
  const channel = disk || (populationEnabled && pointChannel===2) ? 0 : pointChannel;
  const electrode = useMemo(() => {
    if (mode!=="single" || channel!==2 || !world) return null;
    const offset = leadOffset ?? nearCompartment(world,world.neuron.somaIndex) ?? [60,60,0];
    return recordingElectrode(world, offset);
  },[mode, channel, world, leadOffset]);
  const moveNear = index => {
    const offset = nearCompartment(world,index);
    if (!offset) return setError("No supported placement found here. Adjust the tip manually.");
    setLeadOffset(offset);
    setError("");
    setShowGuides(true);
  };
  const displayOptions = useMemo(
    () => ({ ...visual, electrical, component, implantVisible, restColor, population: populationScene, showGuides:showGuides && mode==="single", electrode:electrode?.positionUm, invalidTip:!!electrode?.error }),
    [visual, electrical, component, implantVisible, restColor, populationScene, mode, showGuides, electrode],
  );
  const placement = useMemo(
    () => (world ? placementReport(world, selected) : null),
    [world, selected],
  );
  function adjustPlacement(){
    const next=clearContactPose(world);
    if(!next)return setError('No supported nearby placement found. Adjust the implant position manually.');
    setPoseAdjustment({original:config,next});
    setConfig(next);
    setError('');
  }
  useEffect(()=>{
    if(!world||transferred.current!==config||pads||disk)return;
    transferred.current=null;
    // A newly chosen target may intersect the standard array. Preserve any
    // custom placement and let the user decide whether to move that array.
    if(!placement.supported&&[...config.implant.translationUm,...config.implant.rotationDeg].every(v=>v===0))adjustPlacement();
  },[config,world,pads,disk,placement]);
  const summary = useMemo(() => resultSummary(ready), [ready]);
  const stepSummary = useMemo(() => currentStepSummary(ready), [ready]);
  const responseAnalysis = useMemo(
    () => ready ? ready.responseAnalysis ?? analyzeActiveResponse(ready, world) : null,
    [ready, world],
  );
  const baselineSummary = useMemo(() => resultSummary(pinned), [pinned]);
  const baselineSoma = useMemo(
    () =>
      pinned
        ? Float64Array.from(
            pinned.timeMs,
            (_, k) =>
              pinned.membraneMv[
                k * pinned.diagnostics.compartments + (pinned.somaIndex ?? 0)
              ],
          )
        : null,
    [pinned],
  );
  const sameTimeGrid = useMemo(
    () =>
      !!pinned &&
      !!ready &&
      pinned.timeMs.length === ready.timeMs.length &&
      pinned.timeMs.every((t, i) => t === ready.timeMs[i]),
    [pinned, ready],
  );
  const changes = useMemo(
    () =>
      pinned && ready ? configurationChanges(pinned.config, ready.config) : [],
    [pinned, ready],
  );
  const latest = useRef({
    world,
    section,
    opacity,
    ready,
    frame,
    selected,
    projection,
    ...displayOptions,
  });
  latest.current = {
    world,
    section,
    opacity,
    ready,
    frame,
    selected,
    projection,
    ...displayOptions,
  };
  const edit = (group, key, value) => {
    setConfig((c) => ({ ...c, [group]: { ...c[group], [key]: value } }));
    setPlaying(false);
    setError("");
  };
  const editVector = (group, key, axis, value) =>
    edit(
      group,
      key,
      config[group][key].map((x, i) => (i === axis ? value : x)),
    );
  const cancel = () => {
    runId.current++;
    worker.current?.terminate();
    worker.current = null;
    setRunning(false);
    setProgress(0);
    setRunStage("Cancelled. Adjust settings or run again.");
  };
  const chooseImplant = (deviceId) => {
    setConfig(c => selectCortexImplant(c, deviceId));
    setPointChannel(0);
    setImplantVisible(true);
    setModeNote("");
    setMobilePanel("scene");
    setPlaying(false);
    setError("");
    setRunStage("Implant loaded. Inspect placement and recording sites, then run.");
  };
  const loadExample = (id = exampleId) => {
    const e = EXAMPLES.find((e) => e.id === id);
    setExampleId(id);
    setModeNote("");
    setDiskReference(null);
    setConfig(getExampleConfig(id));
    setLeadOffset(null);
    setElectrical(e.config.protocol.mode==="extracellular-stimulation");
    setImplantVisible(true);
    setResult(null);
    setFrame(0);
    setSelected(0);
    setPlaying(false);
    setError("");
    setComponent(e.view.recordingComponent);
    setReplaySpeed(e.view.replaySpeed ?? 1);
    setPlotReference(e.config.recording.reference);
    setRunStage("Example loaded. Inspect geometry, then run.");
  };
  async function run() {
    setError("");
    setPlaying(false);
    try {
      const valid = makeWorld(config).config;
      if (running) cancel();
      else runId.current++;
      const id = ++runId.current;
      setRunning(true);
      setResult(null);
      setProgress(0);
      setRunStage(
        valid.neuron.modelId
          ? "Conditioning the active cell"
          : "Integrating membrane response",
      );
      const finish = (r) => {
        if (!mounted.current || id !== runId.current) return;
        setResult(r);
        // Start just before the first computed crossing, without forcing a
        // propagation direction or adding activity to subthreshold runs.
        const onset = r.diagnostics.firstThresholdCrossing?.timeMs ?? r.config.protocol.startMs;
        setFrame(nearestFrame(r.timeMs,Math.max(0,onset-1.25)));
        setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        setRunning(false);
        setProgress(1);
        setRunStage("Complete. Replay and inspect the calculated response.");
        requestAnimationFrame(()=>{
          const stage=host.current?.parentElement;
          const signals=document.querySelector(".cx-observations");
          if (!stage || !signals || signals.getBoundingClientRect().bottom<0) return;
          if (stage.getBoundingClientRect().bottom>window.innerHeight)
            stage.scrollIntoView({block:"end",behavior:"instant"});
        });
        inspect("replay");
      };
      const fail = (message) => {
        if (!mounted.current || id !== runId.current) return;
        setError(message);
        setRunning(false);
        worker.current?.terminate();
        worker.current = null;
      };
      try {
        getWorker();
      } catch {
        fail("Workers are unavailable. This neuron requires a browser worker; use a browser with worker support and reload.");
        return;
      }
      worker.current.onmessage = ({ data }) => {
        if (data.id !== runId.current) return;
        if (data.type === "progress") {
          setProgress(data.progress);
          setRunStage(data.stage ?? "Integrating membrane response");
        } else if (data.type === "result") finish(data.result);
        else if (data.type === "error") fail(data.message);
      };
      worker.current.onerror = () =>
        fail(
          "The numerical worker failed to load or execute. Reload the page and try again.",
        );
      worker.current.postMessage({ id, config: valid });
    } catch (e) {
      setError(e.message);
      setRunning(false);
    }
  }
  useEffect(() => {
    mounted.current = true;
    const start = readWorkspace(new URL(window.location.href));
    const query=new URLSearchParams(location.search);
    if (padModes.includes(query.get('mode'))) {
      const initial=readExperiment(query);
      pad.enter(initial,null,true);
      setOperation(initial.mode==='verification'?'verify':'experiment');
      start.population=false;
      start.disk=false;
    }
    if (start.retired) history.replaceState(history.state, "", "/cortex/" + location.hash);
    setPopulationEnabled(start.population);
    setGeometry(start.disk ? "disk" : "point");
    if (start.population || location.search.includes("implant=")) {setPointChannel(0);setTab("devices");}
    setExampleId(start.id);
    setConfig(start.config);
    if (!start.population && !start.disk && (!location.search || start.retired) && !location.hash) {
      setRecordingConfig(start.config);
      setOperation("observe");
      setElectrical(false);
      setImplantVisible(false);
    }
    setInspector(start.population ? "population" : "replay");
    const follow = () => {
      const hash = location.hash;
      if (hash === "#electrophysiology") inspect("physiology", true);
      if (hash === "#cx-response" || hash === "#cx-export") inspect("replay", true);
      if (hash === "#cx-population" && start.population) inspect("population", true);
      if (hash === "#cx-geometry" || hash === "#cx-choose") setMobilePanel("setup");
      if (hash === "#cx-geometry") document.getElementById("cx-geometry")?.closest("details")?.setAttribute("open","");
      if (hash === "#neurons" || hash === "#devices" || hash === "#settings") {
        setTab(hash.slice(1));
        setMobilePanel("registry");
      }
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => {
      window.removeEventListener("hashchange", follow);
      mounted.current = false;
      runId.current++;
      worker.current?.terminate();
    };
  }, []);
  useEffect(() => {
    if (disk || pads) return;
    let cancelled = false;
    import("../lib/cortex/scene.js")
      .then(async ({ createCortexView }) => {
        if (cancelled || !host.current) return;
        const api = await createCortexView(
          host.current,
          (s) => !cancelled && setViewStatus(s),
          (s) => !cancelled && setScale(old => old.pixels === s.pixels && old.label === s.label ? old : s),
          (s) => !cancelled && setSelected(s),
        );
        if (cancelled) {
          api.dispose();
          return;
        }
        view.current = api;
        const s = latest.current;
        if (s.world) {
          api.setWorld(s.world, s);
          api.setProjection(s.projection);
          api.setFrame(s.ready || null, s.frame, s.selected, s);
          if (s.population) api.setView("population");
        }
      })
      .catch(() => {
        if (!cancelled)
          setViewStatus(
            "3D unavailable · numerical experiments and exports remain available",
          );
      });
    return () => {
      cancelled = true;
      view.current?.dispose();
      view.current = null;
    };
  }, [disk, !!pads]);
  useEffect(() => {
    setSelected(0);
    setPlaying(false);
  }, [config.neuron.modelId, config.neuron.segmentLengthUm]);
  useEffect(() => view.current?.setProjection(projection), [projection]);
  useEffect(() => {
    if (world && view.current) {
      view.current.setWorld(world, { section, opacity, ...displayOptions });
      view.current.setFrame(ready || null, frame, selected, displayOptions);
    }
  }, [world, section, opacity]);
  useEffect(() => {
    view.current?.setFrame(ready || null, frame, selected, displayOptions);
  }, [ready, frame, selected, displayOptions]);
  // The population can finish loading after the renderer is initialized.
  useEffect(() => {
    if (populationScene) view.current?.setView("population");
    else if (!populationEnabled) view.current?.setView("cell");
  }, [!!populationScene, populationEnabled]);
  useEffect(() => {
    if (!ready) setPlaying(false);
  }, [ready]);
  useEffect(() => {
    if (!playing || !ready) return;
    // Real elapsed replay time maps to retained samples with binary search; no history scan.
    const started = performance.now(),
      startMs = ready.timeMs[frame];
    const timer = setInterval(() => {
      const target =
        startMs + ((performance.now() - started) * replaySpeed) / 1000;
      setFrame(nearestFrame(ready.timeMs, target));
      if (target >= ready.timeMs.at(-1)) setPlaying(false);
    }, 40);
    return () => clearInterval(timer);
  }, [playing, ready, replaySpeed]);
  const contacts = useMemo(() => {
      try {
        return placedContacts(
          getCortexImplantModel(config.implant.deviceId),
          config.implant,
        );
      } catch {
        return [];
      }
    }, [config.implant]),
    selectedNode =
      world?.neuron.nodes[
        Math.min(selected, (world?.neuron.nodes.length ?? 1) - 1)
      ];
  const traces = useMemo(() => {
    if (!ready) return null;
    const n = result.diagnostics.compartments,
      index = Math.min(selected, n - 1),
      pair = result[`${component}Uv`];
    return {
      pair,
      differential: Float64Array.from(pair[0], (v, i) => v - pair[1][i]),
      voltage: Float64Array.from(
        result.timeMs,
        (_, k) => result.membraneMv[k * n + index],
      ),
      current: Float64Array.from(
        result.timeMs,
        (_, k) => result.membraneCurrentNa[k * n + index],
      ),
      soma: Float64Array.from(
        result.timeMs,
        (_, k) => result.membraneMv[k * n + (result.somaIndex ?? 0)],
      ),
    };
  }, [ready, result, component, selected]);
  const selector = (label, ids, onChange) => (
    <div class="cx-pair">
      {ids.map((id, i) => (
        <label>
          {label} {i === 0 ? "A" : "B"}
          <select
            value={id}
            onChange={(e) =>
              onChange(ids.map((v, j) => (j === i ? e.currentTarget.value : v)))
            }
          >
            {contacts.map((s) => (
              <option
                value={s.id}
                disabled={ids.some((other, j) => j !== i && other === s.id)}
              >
                {s.id} · {Math.round(s.positionUm[2])} µm depth{s.positionUm[2] < 0 || s.positionUm[2] > config.anatomy.thicknessUm ? " · outside slab" : ""}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  );
  // Replace the mode in the URL without reloading, so the current target,
  // the pinned comparison and the point-source view stay in memory.
  const switchMode = (next, transfer) => {
    if (busy || next === mode) return;
    setRecordingConfig(null);
    const url = new URL(location.href);
    url.pathname = "/cortex/";
    for (const key of ["field", "mode", "example", "cell", "implant"]) url.searchParams.delete(key);
    if (["#electrophysiology", "#cx-export", "#cx-response", "#cx-population"].includes(url.hash)) url.hash = "";
    setPlaying(false);
    setGeometry(next === "single" || next === "population" ? "point" : next);
    if (next === "disk") {
      url.searchParams.set("field", "finite-disk");
    } else {
      const many = next === "population";
      let nextConfig = transfer?.config ?? config;
      if (many) url.searchParams.set("mode", "population");
      if (transfer) {
        previousSingle.current = null;
        setPopulationEnabled(false);
        setModeNote("");
        setConfig(nextConfig);
        setExampleId(transfer.example);
        setDiskReference({ ...transfer.reference, setup: nextConfig });
        setPlotReference(nextConfig.recording.reference);
        setImplantVisible(true);
        setResult(null);
        setFrame(0);
        setSelected(0);
        setError("");
        inspect("replay");
        setRunStage("Run to overlay this cell’s soma voltage on the saved response.");
        requestAnimationFrame(() => document.getElementById("cortex")?.scrollIntoView());
      } else if (many !== populationEnabled) {
        setModeNote("");
        if (many) {
          nextConfig = forPopulation(config);
          previousSingle.current = nextConfig !== config ? {config, exampleId, preset: nextConfig} : null;
          if (nextConfig !== config || !supportsPopulation(chosenExample.config)) setExampleId(populationExample);
          if (nextConfig !== config) {
            setModeNote("The target is unchanged. A 40 µA Utah pulse replaces the single-cell drive. Choose one cell before editing to restore the original drive.");
          }
        } else if (previousSingle.current?.preset === config) {
          nextConfig = previousSingle.current.config;
          setExampleId(previousSingle.current.exampleId);
        }
        setPopulationEnabled(many);
        setConfig(nextConfig);
        setFrame(0);
        setSelected(0);
        setError("");
        inspect(many ? "population" : "replay");
      }
      const example = EXAMPLES.find(e => encodeJson(e.config) === encodeJson(nextConfig));
      if (example) url.searchParams.set("example", example.id);
      else {
        url.searchParams.set("cell", nextConfig.neuron.modelId);
        if (nextConfig.implant.deviceId !== "BTSD-0001") url.searchParams.set("implant", getCortexImplant(nextConfig.implant.deviceId).key);
      }
    }
    history.replaceState(history.state, "", url);
  };
  const external = disk ? diskView : null;
  const point = geometry === "point";
  const recording = !pads && operation==="observe" && mode === "single" && recordingConfig === config && !!world && !running && !studyStatus;
  const drive = config.protocol.mode === "extracellular-stimulation" ? "point" : config.protocol.mode === "intracellular-current" ? "clamp" : "legacy";
  const chooseInput = input => {
    if (busy) return;
    setRecordingConfig(null);
    if (input==="disk") return switchMode("disk");
    const many = input==="point" && populationEnabled;
    if (!point || many !== populationEnabled) switchMode(many?"population":"single");
    const protocol = input==="clamp" ? "intracellular-current" : "extracellular-stimulation";
    if (config.protocol.mode !== protocol || (input==="clamp" && populationEnabled)) {
      previousSingle.current = null;
      setConfig({...config,protocol:{...config.protocol,mode:protocol}});
      setResult(null);
      setFrame(0);
      setPlaying(false);
      setError("");
      setRunStage("Input changed. Run to compute the evoked response.");
    }
    setImplantVisible(input==="point");
    setElectrical(input==="point");
  };
  const startRecording = () => {
    setOperation("observe");
    setPlaying(false);
    setFrame(0);
    setResult(null);
    setRecordingConfig(config);
    setMobilePanel("scene");
    view.current?.setView("cell");
  };
  const observedRun = pads ? null : point ? (populationEnabled ? population.ready : ready) : external?.result;
  const selectedCell = populationEnabled && observedRun?.cells?.[focusCell]?.somaMv ? focusCell : 0;
  const leads = config.recording.contactIds;
  const observation = useMemo(() => {
    const row = observeCortex(mode, observedRun, selectedCell, electrode ? 0 : channel);
    return row && electrode ? electrodeObservation(row, observedRun, electrode) : row;
  }, [mode, observedRun, selectedCell, channel, electrode]);
  const onStudy = !!(series && observedRun && !external?.dirty && (
    mode === "population" ? observedRun === series.population && !selectedCell && !channel :
    mode === "single" ? observedRun === series.population.targetResult && !channel :
    observedRun === series.disk));
  const compareDisk = () => {
    if (!disk || !observation) return;
    const {id,specimen,timeMs,somaMv} = observation;
    switchMode("single",{
      config:alignedPoint(observedRun.config), example:populationExample,
      reference:{id,specimen,timeMs,somaMv}
    });
  };
  const changeCount = count => {
    if (count === 1) switchMode("single");
    else {
      population.setSettings(s => ({...s,count}));
      switchMode("population");
    }
    setFocusCell(0);
  };
  const seek = time => {
    if (!point) return external.seek(time);
    setPlaying(false);
    setFrame(nearestFrame(observation.timeMs, time));
  };
  const play = () => {
    if (!point) return external.play();
    if (frame === observation.timeMs.length - 1) setFrame(0);
    setPlaying(v=>!v);
  };
  // Only load the requested condition. Switching among solved conditions
  // uses the actual retained time grid and never schedules a second solve.
  const openStudy = (kind, time, study = series) => {
    const run = kind === "disk" ? study.disk : study.population;
    const index = nearestFrame(run.timeMs, time);
    setPlaying(false);
    setGeometry(kind === "single" || kind === "population" ? "point" : kind);
    setFocusCell(0);
    setPointChannel(0);
    const url = new URL("/cortex/", location.href);
    if (kind === "disk") {
      setDiskLoad({run,frame:index});
      url.searchParams.set("field","finite-disk");
    } else {
      const data = study.population;
      previousSingle.current = null;
      setPopulationEnabled(kind === "population");
      setConfig(data.config);
      setPlotReference(data.config.recording.reference);
      setImplantVisible(true);
      setResult(data.targetResult);
      population.restore(data);
      setSelected(0);
      setFrame(index);
      setExampleId(populationExample);
      setDiskReference(null);
      setModeNote("");
      setError("");
      setRunStage("Linked study complete. Inspect the point response.");
      inspect("replay");
      if (kind === "population") url.searchParams.set("mode","population");
      url.searchParams.set("cell",data.config.neuron.modelId);
    }
    history.replaceState(history.state,"",url);
  };
  const stopStudy = (message = "") => {
    ++runId.current;
    worker.current?.terminate();
    worker.current = null;
    setStudyStatus("");
    setStudyError(message);
  };
  const runStudy = setup => {
    if (busy) return;
    if (external?.playing) external.play();
    setPlaying(false);
    setRecordingConfig(null);
    setStudyStatus("Preparing study…");
    setStudyError("");
    const id = ++runId.current;
    try {
      const agent = getWorker();
      const activeJob = () => mounted.current && id === runId.current && agent === worker.current;
      agent.onerror = event => { if (activeJob()) stopStudy(event.message || "Study worker failed."); };
      agent.onmessage = ({data}) => {
        if (!activeJob() || data.id !== id) return;
        if (data.type === "progress") setStudyStatus(data.stage);
        else if (data.type === "result") {
          setSeries(data.result);
          setStudyStatus("");
          openStudy("population", 0, data.result);
        } else stopStudy(data.message || "Study failed.");
      };
      agent.postMessage({type:"linked-study",id,setup});
    } catch (e) { stopStudy(e.message); }
  };
  const solving = point ? running || populationRunning : external?.busy;
  const count = mode==="population" ? population.settings.count : 1;
  const capacity = disk ? 1 : population.state.capacity?.maxCells ?? Math.min(64, modelRegistry.length);
  if (disk) diskVisited.current = true;
  const plan = population.state.plan;
  const runLabel = populationEnabled
    ? populationRunning ? `Solving · ${Math.round(population.progress * 100)}%` : plan ? `Run ${plan.supportedCells} supported ${plan.supportedCells === 1 ? "cell" : "cells"}` : "Run population"
    : running ? `Solving · ${Math.round(progress * 100)}%` : "Run experiment";
  const canRun = !busy && world && ["intracellular-current","extracellular-stimulation"].includes(config.protocol.mode) && placement?.supported && (!populationEnabled || (plan && !plan.cells[0].unsupportedReason));
  const startRun = () => {
    setOperation("experiment");
    setRecordingConfig(null);
    setPlaying(false);
    setFrame(0);
    setError("");
    setMobilePanel("scene");
    if (populationEnabled) population.run();
    else run();
  };
  const resetConfig = () => {
    if (populationEnabled) population.setSettings(freshPopulation());
    loadExample(populationEnabled ? populationExample : singleExample);
  };
  const targetId=pads?.cell??String((disk?modelRegistry.find(m=>m.id===diskView?.modelId):model)?.specimenId??601927090);
  const fitted=!!specimenFor(targetId);
  const stage=operation==='observe' && !pads && !recording?'experiment':operation;
  const chooseDrive=(input,nextTarget=targetId,task='experiment')=>{
    if(busy)return;
    setOperation(task);
    setRecordingConfig(null);
    setPlaying(false);
    if(padModes.includes(input)){
      if(pads){
        pad.api.current?.change({mode:input,cell:nextTarget},true);
        return;
      }
      if(disk)switchMode("single");
      const setup=padSetup(diskView?.config&&disk?diskView.config:config,pad.last.current,input);
      const offset=rotateOffset(electrode?.offsetUm??leadOffset,config.neuron.rotationDeg,padRotation);
      pad.enter(updateExperiment(setup,{cell:nextTarget}),offset);
      return;
    }
    if(input==='disk'){
      const amp=pads?.mode==='record'?null:pads?.amp??(drive==='point'?config.protocol.amplitudeUa:null);
      diskTransfer.current=[specimenFor(targetId).id,amp];
    }
    if(pads){
      pad.exit();
      history.replaceState(history.state,'','/cortex/');
      if(input!=='disk'){
        previousSingle.current=null;
        transferred.current=cableSetup(config,pads,input);
        setConfig(transferred.current);
        setLeadOffset(rotateOffset(pad.offset,padRotation,config.neuron.rotationDeg));
        setPopulationEnabled(false);
        setImplantVisible(input==='point');
        setElectrical(input==='point');
        setResult(null);setSelected(0);setFrame(0);setError('');
        inspect('replay');
        setRunStage("Target transferred. Check the contact placement before running.");
        return;
      }
    }
    chooseInput(input);
    if(disk&&input!=='disk'&&fitted)setConfig(c=>withSpecimen(c,specimenFor(targetId).id));
  };
  useEffect(()=>{
    if(disk && diskView && diskTransfer.current){
      const args=diskTransfer.current;
      diskTransfer.current=null;
      diskView.setTarget(...args);
    }
  },[disk,diskView]);
  const changeTarget=id=>{
    if(!specimenFor(id))return chooseDrive(pads?.mode==='record'?'record':'stim',id);
    if(pads)return pad.api.current.change({cell:id,target:-1},true);
    if(disk)return diskView.setTarget(specimenFor(id).id);
    chooseModel(specimenFor(id).id);
  };
  const changeStage=next=>{
    setOperation(next);
    setRecordingConfig(null);
    setPlaying(false);
    if(!pads){
      if(next==='observe')startRecording();
      return;
    }
    pad.api.current.pause();
    if(next==='verify')pad.api.current.verify(false);
    else if(pads.mode==='verification')pad.api.current.change({mode:'selectivity'});
  };
  const supportsObserve=pads?pad.active:mode==='single'&&world&&placement?.supported;
  const supportedAnalysis=pads?pad.active:drive!=='legacy'&&!disk;
  const checks=stage==='verify'||stage==='optimize';
  const actions={
    observe:['Observe','Record a fitted target with an optional background current.'],
    experiment:['Experiment','Configure a stimulus and record its response.'],
    optimize:['Optimize','Search for an effective drive on this setup.'],
    verify:['Verify','Check how robust the response is.']
  };
  const description=pads&&!pad.active?'Passive response only. Choose a fitted cell and an active input for spike experiments.':
    stage==='observe'?'Record the target live. Run experiment switches off the background current.':
    stage==='verify'&&pads?'Test the pulse across placements or inspect the human spike predictions.':
    stage==='optimize'&&pads?'Compare patterns, find a current window or rank candidate placements.':
    disk?'Finite disk · one cell with a computed field map. Compare against the point array below.':
    populationEnabled&&plan&&plan.supportedCells<plan.cells.length?'Excluded cells cannot establish selectivity. Check the placement or adjust spacing in Population.':
    populationEnabled?'Run the population from rest. Select a cell to compare its soma voltage with the combined recording.':
    stage==='experiment'?'Run from rest, then move the recording electrode or pin a response to compare.':actions[stage][1];
  return (
    <>
    <section class="cortex-lab" data-mobile={mobilePanel} data-operation={stage}>
      <header class="cx-titlebar">
        <h1>Neural Interface Laboratory</h1>
        <nav aria-label="Experiment documentation">
          <a href="#methods">Methods</a>
          <a href="#validation">Neuron validation</a>
          <a href="#fields">Field gallery</a>
          <a href="#references">All references</a>
        </nav>
      </header>
      <div class="ni-steps">
        <nav aria-label="Experiment workflow">
          {Object.entries(actions).map(([key,[name,hint]])=><button aria-pressed={stage===key} title={hint}
            disabled={busy||key==='observe'&&!supportsObserve||key==='optimize'&&!supportedAnalysis||key==='verify'&&!supportedAnalysis&&!disk}
            onClick={()=>changeStage(key)}>{name}</button>)}
        </nav>
        <span>{description}</span>
        {checks&&!pads&&<button disabled={busy} onClick={()=>chooseDrive(stage==='verify'?'verification':'selectivity',targetId,stage)}>
          {stage==='verify'?'Pad placement & human prediction':'Optimize sampled pads'}</button>}
      </div>
      <CortexBench kind={pads?.mode??mode} drive={drive} change={chooseDrive} canStimulate={implant.extracellular}
        pads={pads?pad:null} fitted={fitted} verifyDisk={disk&&stage==='verify'}
        target={<label>Target<select name="cell" disabled={busy||disk&&!diskView} value={targetId} onChange={e=>changeTarget(e.currentTarget.value)}>
          {targetChoices.map(c=><option value={c.id}>{c.name}</option>)}
        </select></label>}
        count={count} cohort={capacity} setCount={n=>{setOperation('experiment');changeCount(n);}} busy={busy || (!point && !external)}
        current={pads?pad.observation:observation} frame={pads?pad.frame:point?frame:external?.frame??0} dirty={external?.dirty}
        seek={pads?time=>pad.api.current.seek(time):seek} play={pads?()=>pad.api.current.play():play}
        playing={pads?pad.playing:point?playing:external?.playing}
        series={series} onStudy={onStudy} compare={setup=>{setOperation('experiment');runStudy(setup);}} progress={studyStatus}
        cancel={()=>stopStudy()} inspect={openStudy} studyError={studyError}
        identity={pads?<small>{pad.loading?'Preparing setup…':pad.active?'Independent neighbors · 10 µm mesh':'Passive membrane · no spikes'}</small>:point ? <><b>{model.layer} · {model.cellType} · {model.specimenId}</b>
          <small>{plan ? `${plan.supportedCells} of ${plan.cells.length} supported · independent cells` : electrode ? "Somatic patch + recording tip" : implant.label}</small></> : null}
        lead={pads?pad.active&&<label>Extracellular recording<select disabled={busy} value={pad.channel}
          onChange={e=>pad.setChannel(+e.currentTarget.value)}>
          <option value={0}>Differential pads</option><option value={2}>Movable electrode</option>
        </select></label>:!disk && <label>Extracellular recording<select disabled={busy} value={channel}
          onChange={e=>{
            const next=+e.currentTarget.value;
            setPointChannel(next);
            if(next===2) setShowGuides(true);
            else setImplantVisible(true);
          }}>
          {!populationEnabled && <option value={2}>Movable electrode</option>}
          {leads.map((id,i)=><option value={i}>Site {i===0?"A":"B"} · {id}</option>)}
        </select></label>}
        focus={observation && mode === 'population' &&
          <label>Trace cell<select value={selectedCell} disabled={busy}
            onChange={e=>setFocusCell(+e.currentTarget.value)}>
            {observedRun.cells.map((c,i)=><option value={i} disabled={!c.somaMv}>
              {c.specimenId ?? c.modelId.split('/')[0].split('-').at(-1)}{!c.somaMv?' · excluded':''}
            </option>)}
          </select></label>}
        action={pads?<div class="cx-run" aria-busy={pad.busy}>
          {pad.busy&&<button onClick={()=>pad.api.current.cancel()}>Cancel</button>}
          <button class="cx-primary" disabled={busy||!pad.api.current} onClick={()=>{
            if(stage==='observe')setOperation('experiment');
            pad.api.current.run();
          }}>{pad.busy?'Solving…':pad.active?'Run experiment':'Show peak'}</button>
        </div>:<div class="cx-run" id="cx-run" aria-busy={!!solving}>
          {solving && <button onClick={point ? populationRunning ? population.stop : cancel : external.stop}>Cancel</button>}
          <button class="cx-primary" disabled={point ? !canRun : busy || !external || external.locked}
            onClick={point ? startRun : external?.run}>{point ? runLabel : solving ? "Solving…" : "Run experiment"}</button>
        </div>}/>
      {pad.error&&<p role="alert" class="cx-error">{pad.error}</p>}
      {checks&&!pads&&supportedAnalysis&&<CortexTrials operation={stage} config={config}
        settings={populationEnabled?population.settings:null} busy={busy} onBusy={setTrialsBusy}
        onAdopt={next=>{setOperation('experiment');setConfig(next);setResult(null);setFrame(0);setError('');
          setRunStage('Tested current applied. Run to record the full response.');}}/>}
      <div class="ni-fields" ref={pad.host} hidden={!pads}>{children}</div>
      {pads&&<PadInstruments pad={pad} onEnd={()=>setOperation('experiment')}/>}
      {diskVisited.current && <div hidden={!disk} inert={studyStatus ? true : undefined}>
        <CortexFiniteLaboratory active={disk} onView={setDiskView} incoming={diskLoad}
          getWorker={getWorker} worker={worker} compare={compareDisk} canCompare={!!observation && !busy}/>
      </div>}
      <div hidden={disk||!!pads} inert={studyStatus ? true : undefined}>
      <nav class="cx-mobile" aria-label="Workspace panels">
        {Object.entries({setup:"Load & set up", scene:"Scene & traces", registry:"Registry"}).map(([key,label]) =>
          <button aria-pressed={mobilePanel === key} onClick={() => setMobilePanel(key)}>{label}</button>)}
      </nav>
      {reference && <div class="cx-banner cx-disk-note" role="status">
        <div><strong>Disk comparison · specimen {reference.specimen}</strong>
          {config !== reference.setup ? <p>Point settings have changed. The reference still shows the original run.</p>
          : <p>The cell pose, mesh, source center and pulse are unchanged. The point array uses a local return in an unbounded conductor. Run to compare soma voltage.</p>}
        </div>
        <button onClick={() => setDiskReference(null)}>Remove reference</button>
      </div>}
      {modeNote && previousSingle.current?.preset === config && <p class="cx-banner" role="status">{modeNote}</p>}
      {(error || state.error || population.error || (populationEnabled && population.state.error && !plan)) &&
        <p class="cx-error" role="status">{error || state.error || population.error || population.state.error}</p>}
      {poseAdjustment?.next===config&&<div role="status" class="cx-banner">
        <span>The standard array was too close to this target. It moved to [{config.implant.translationUm.join(', ')}] µm to restore clearance.</span>
        <button disabled={busy} onClick={()=>setConfig(poseAdjustment.original)}>Undo placement</button>
      </div>}
      {world && !placement?.supported && <p class="cx-error">A contact is too close to the target. Adjust implant placement or choose another specimen to restore {config.recording.exclusionUm} µm of clearance. <button disabled={busy} onClick={adjustPlacement}>Find nearby placement</button> <button disabled={busy} onClick={resetConfig}>Restore default setup</button></p>}
      <div class="cx-lab-grid">
        <aside class="cx-config cx-loader" aria-label="Load experiment">
          <div class="cx-rail-title">Experiment setup</div>
          {electrode && <details class="cx-electrode" open>
            <summary>Recording electrode</summary>
            <p>Tip offset from soma · µm</p>
            <div class="cx-coordinates">
              {["X","Y","Z"].map((axis,i)=><NumberControl label={axis} step={1} min={-6000} max={6000}
                value={electrode.offsetUm[i]} onChange={value=>{
                  setLeadOffset(electrode.offsetUm.map((x,k)=>i===k?value:x));
                  setShowGuides(true);
                }}/>)}
            </div>
            <div class="cx-place">
              <button onClick={()=>moveNear(world.neuron.somaIndex)}>Near soma</button>
              <button disabled={!selectedNode} onClick={()=>moveNear(selected)}>Near selection</button>
            </div>
            {electrode.error ? <p role="alert">{electrode.error} Extracellular trace unavailable.</p>
              : <p class="cx-muted">{electrode.clearanceUm.toFixed(1)} µm from the closest membrane.</p>}
            <p class="cx-muted">Select a branch, then choose Near selection. Moving the tip updates the whole trace. The patch stays on the soma.</p>
          </details>}
          {populationEnabled && <div class="cx-quick-pop">
            <PopulationControls experiment={population} disabled={busy} />
            <button onClick={() => inspect("population", true)}>Positions, exclusions &amp; results ↓</button>
          </div>}
      <details
        class="cx-guide"
        open={guideOpen}
        onToggle={(e) => setGuideOpen(e.currentTarget.open)}
      >
        <summary>First run · a one-minute guide</summary>
        <p>{populationEnabled
          ? "Inspect the supported count and run the shared Utah stimulus. Gold cells are outside the model’s limits. Their responses remain unknown."
          : "Watch the cell during continuous recording. Choose current clamp or external stimulation above, then run an experiment from a fresh resting state. Scrub the replay to inspect voltage along the branches."}</p>
        <p>Pin the result to compare a second run. Changing the camera or display keeps the calculation. Editing the geometry or input requires a new run.</p>
        <a href="#methods">Equations and model limits</a>
      </details>
          <fieldset disabled={busy}>
            <details open>
              <summary id="cx-choose">Stimulus & timing</summary>
              <p class="cx-muted">Experiment input · {drive==="clamp" ? "Somatic current clamp through a patch pipette" : "External stimulation through point contacts"}</p>
              {!implant.extracellular && <p class="cx-muted">This implant is recording-only here. Current clamp drives the neuron, not the device.</p>}
              {config.protocol.mode === "synaptic-recording" ?
                <p role="alert">This legacy synaptic setup cannot drive an isolated experiment. Choose current clamp or external stimulation above.</p>
                : config.protocol.mode === "intracellular-current" ? (
                <>
                  <NumberControl
                    label="Soma current · nA"
                    value={config.protocol.injectionNa}
                    min={active ? -1 : -0.2}
                    max={active ? 2 : 0.2}
                    step={0.01}
                    onChange={(v) => edit("protocol", "injectionNa", v)}
                  />
                  <p class="cx-muted">
                    Includes a point bath return at [
                    {config.protocol.bathReturnUm.join(", ")}] µm. This is
                    distinct from extracellular stimulation.
                  </p>
                </>
              ) : (
                <>
                  {selector(
                    "Stimulating site",
                    config.protocol.sourceContactIds,
                    (v) => edit("protocol", "sourceContactIds", v),
                  )}
                  <NumberControl
                    label="Phase current magnitude · µA"
                    value={config.protocol.amplitudeUa}
                    min={0}
                    max={active ? 100 : 10}
                    step={0.1}
                    onChange={(v) => edit("protocol", "amplitudeUa", v)}
                  />
                  <NumberControl
                    label="Phase width · µs"
                    value={config.protocol.phaseUs}
                    min={50}
                    max={1000}
                    step={25}
                    onChange={(v) => edit("protocol", "phaseUs", v)}
                  />
                  <NumberControl
                    label="Interphase gap · µs"
                    value={config.protocol.gapUs}
                    min={0}
                    max={1000}
                    step={25}
                    onChange={(v) => edit("protocol", "gapUs", v)}
                  />
                  <p class="cx-muted">
                    One balanced biphasic pulse. A is cathodic first; B is its
                    local return. Ideal point sources at apices, without an
                    electrode interface model.
                  </p>
                </>
              )}
              <NumberControl
                label="Onset · ms"
                value={config.protocol.startMs}
                min={1}
                max={active ? 500 : 10}
                step={0.5}
                onChange={(v) => edit("protocol", "startMs", v)}
              />
              {active &&
                config.protocol.mode === "extracellular-stimulation" && (
                  <p class="cx-notice">
                    Local-crossing thresholds remain sensitive to spatial
                    discretization. These examples demonstrate model behavior;
                    they do not establish a converged biological threshold.{" "}
                    <a href="/cortex/methods/#numerical-reliability">
                      Numerical reliability →
                    </a>
                  </p>
                )}
              {config.protocol.mode !== "extracellular-stimulation" && (
                <NumberControl
                  label={config.protocol.mode === "intracellular-current" ? "Current step duration · ms" : "Drive duration · ms"}
                  value={config.protocol.durationMs}
                  min={0.1}
                  max={active ? 1000 : 10}
                  step={0.5}
                  onChange={(v) => edit("protocol", "durationMs", v)}
                />
              )}
              <NumberControl
                label="Recording length · ms"
                value={config.solver.durationMs}
                min={20}
                max={active ? 1200 : 100}
                step={10}
                onChange={(v) => edit("solver", "durationMs", v)}
              />
              {active && config.protocol.mode === "intracellular-current" && (
                <p class="cx-muted">
                  A sustained current step can produce repeated spikes and adaptation.
                  Choose “200 ms current step” or “500 ms current step” above, then
                  Load example and Run. Set recording length beyond onset + step
                  duration to include recovery. This is ideal somatic current clamp;
                  pipette resistance and clamp electronics are not modeled.
                </p>
              )}
            </details>
            <details>
              <summary>Examples & model</summary>
              <label>
                Curated example
                <select
                  value={exampleId}
                  onChange={(e) => setExampleId(e.currentTarget.value)}
                >
                  {EXAMPLES.filter(e => !populationEnabled || supportsPopulation(e.config)).map((e) => (
                    <option value={e.id}>{e.title}</option>
                  ))}
                </select>
              </label>
              <p>{chosenExample.purpose}</p>
              <details class="cx-example-details">
                <summary>Description & reset behavior</summary>
                <p>{chosenExample.description}</p>
                <p class="cx-reset-notice">{chosenExample.resetDisclosure}</p>
              </details>
              <button type="button" onClick={() => loadExample()}>
                Load example
              </button>
              <p class="cx-muted">
                {matchesExample
                  ? "Current settings match this example."
                  : "Preview only. Load this example to apply its settings."}
              </p>
              <details>
                <summary>Expected behavior & verification</summary>
                <p>{chosenExample.expectedBehavior}</p>
                <p class="cx-muted">{chosenExample.verification}</p>
                <button
                  type="button"
                  onClick={() =>
                    save(
                      encodeJson(chosenExample.config),
                      `cortex-example-${exampleId}.json`,
                    )
                  }
                >
                  Save exact example configuration
                </button>
              </details>
              <details class="cx-example-details"><summary>Neuron model · {model.specimenId}</summary>
              <p class="cx-device-name">{model.label}</p>
              <p class="cx-muted">
                {model.scope} <a href={model.source}>Model source →</a>
              </p>
              {active && (
                <p class="cx-muted">
                  34 °C · fitted channel distributions ·{" "}
                  {config.solver.settleMs} ms initialization conditioning.
                  Detailed runs can take several seconds; repeat runs reuse
                  identical conditioning.
                </p>
              )}
              </details>
            </details>
            <details open={populationEnabled || drive==="point" || channel!==2}>
              <summary id="cx-geometry">Implant position & recording</summary>
              <label>
                Implant geometry
                <select value={config.implant.deviceId} onChange={e => chooseImplant(e.currentTarget.value)}>
                  {CORTEX_IMPLANTS.map(d => <option value={d.deviceId} disabled={populationEnabled && !d.extracellular}>{d.label}</option>)}
                </select>
              </label>
              <p class="cx-muted">{implant.summary}</p>
              <p class="cx-reset-notice">Changing implant resets its pose and recording pair, keeping the neuron and solver settings. For recording-only implants, extracellular polarization switches to intracellular current clamp. Loading a curated example restores its Utah array.</p>
              {implant.notes && <details><summary>Geometry evidence & limits</summary><p class="cx-muted">{implant.notes}</p></details>}
              {[
                "X translation · µm",
                "Y translation · µm",
                implant.key === "utah" ? "Substrate origin Z · µm" : "Distal tip Z · µm",
              ].map((label, i) => (
                <NumberControl
                  label={label}
                  value={config.implant.translationUm[i]}
                  min={-implant.poseLimitUm}
                  max={implant.poseLimitUm}
                  step={25}
                  onChange={(v) => editVector("implant", "translationUm", i, v)}
                />
              ))}
              <div class="cx-pair">
                {[
                  ["Tilt X · °", 0],
                  ["Tilt Y · °", 1],
                  ["Rotate Z · °", 2],
                ].map(([label, i]) => (
                  <NumberControl
                    label={label}
                    value={config.implant.rotationDeg[i]}
                    min={-180}
                    max={180}
                    step={5}
                    onChange={(v) => editVector("implant", "rotationDeg", i, v)}
                  />
                ))}
              </div>
              <p class="cx-muted">
                Pia is Z = 0; +Z points into cortex. X/Y are lateral. Rotation
                applies X, Y, then Z about the {implant.origin},
                before translation. Layers are anatomical guides.
              </p>
              {world && (
                <>
                  <NumberControl
                    label={implant.key === "utah" ? "Mean tip depth below pia · µm" : "Distal tip depth below pia · µm"}
                    value={Math.round(placement.meanTipDepthUm * 100) / 100}
                    min={placement.meanTipDepthUm - config.implant.translationUm[2] - implant.poseLimitUm}
                    max={placement.meanTipDepthUm - config.implant.translationUm[2] + implant.poseLimitUm}
                    step={25}
                    onChange={(v) =>
                      edit(
                        "implant",
                        "translationUm",
                        translationForTipDepth(world, v),
                      )
                    }
                  />
                  <p class="cx-muted">
                    {implant.key === "utah" ? `Apex depth range: ${format(placement.minTipDepthUm)}–${format(placement.maxTipDepthUm)} µm. Without tilt, tip depth = substrate Z + 1500 µm.` : `Distal tip: ${format(placement.meanTipDepthUm)} µm. Recording sites run up the shaft toward the pia; their depths are not tip depth.`}
                  </p>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setError("");
                  setConfig((c) => ({
                    ...c,
                    implant: {
                      ...c.implant,
                      translationUm: [...implant.translationUm],
                      rotationDeg: [0, 0, 0],
                    },
                  }));
                }}
              >
                Reset implant pose
              </button>
              {selector("Recording site", config.recording.contactIds, (v) =>
                edit("recording", "contactIds", v),
              )}
              <a href={`/devices/${getCortexImplantModel(config.implant.deviceId).slug}/#model-3d`}>
                Catalog geometry & sources →
              </a>
            </details>
            <details>
              <summary>Neuron placement & advanced physiology</summary>
              <p class="cx-muted">
                {model.label} in an illustrative slab; the published model uses a synthetic active axon stub. Placement depth does not change its cortical identity.
              </p>
              <NumberControl
                label="Cortical thickness · µm"
                value={config.anatomy.thicknessUm}
                min={3000}
                max={5000}
                step={100}
                onChange={(v) => edit("anatomy", "thicknessUm", v)}
              />
              {["Soma X · µm", "Soma Y · µm", "Soma depth · µm"].map(
                (label, i) => (
                  <NumberControl
                    label={label}
                    value={config.neuron.somaUm[i]}
                    min={i === 2 ? 700 : -2000}
                    max={i === 2 ? 3500 : 2000}
                    step={25}
                    onChange={(v) => editVector("neuron", "somaUm", i, v)}
                  />
                ),
              )}
              {active &&
                ["X", "Y", "Z"].map((axis, i) => (
                  <NumberControl
                    label={`Cell rotation ${axis} · °`}
                    value={config.neuron.rotationDeg[i]}
                    min={-180}
                    max={180}
                    step={5}
                    onChange={(v) => editVector("neuron", "rotationDeg", i, v)}
                  />
                ))}
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setError("");
                  setConfig((c) => ({
                    ...c,
                    neuron: {
                      ...c.neuron,
                      somaUm: [-100, -200, 1500],
                      ...(active ? { rotationDeg: [0, 0, 0] } : {}),
                    },
                  }));
                }}
              >
                Reset neuron pose
              </button>
              <NumberControl
                label="Conductivity · S/m"
                value={config.tissue.conductivitySPerM}
                min={0.1}
                max={1}
                step={0.025}
                onChange={(v) => edit("tissue", "conductivitySPerM", v)}
              />
              {!active && (
                <>
                  <NumberControl
                    label="Specific capacitance · µF/cm²"
                    value={config.membrane.capacitanceUfPerCm2}
                    min={0.2}
                    max={2}
                    step={0.1}
                    onChange={(v) => edit("membrane", "capacitanceUfPerCm2", v)}
                  />
                  <NumberControl
                    label="Membrane resistance · Ω cm²"
                    value={config.membrane.resistanceOhmCm2}
                    min={5000}
                    max={100000}
                    step={1000}
                    onChange={(v) => edit("membrane", "resistanceOhmCm2", v)}
                  />
                  <NumberControl
                    label="Axial resistivity · Ω cm"
                    value={config.membrane.axialResistivityOhmCm}
                    min={50}
                    max={300}
                    step={10}
                    onChange={(v) =>
                      edit("membrane", "axialResistivityOhmCm", v)
                    }
                  />
                </>
              )}
              {active && (
                <p class="cx-muted">
                  Capacitance, axial resistivity and channel densities use the
                  pinned source model and vary by section type.{" "}
                  <a href="/cortex/methods/#active-model">
                    Read model conventions →
                  </a>
                </p>
              )}
            </details>
          </fieldset>
        </aside>
        <aside class="cx-right" aria-label="Device and cell registry">
          <nav class="cx-switch" aria-label="Registry panels">
            {Object.entries({devices:"Devices", neurons:"Neurons", settings:"Settings"}).map(([key,label]) =>
              <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>)}
          </nav>
          <div hidden={tab === "settings"}>
            <CortexRegistry tab={tab} config={config} onImplant={chooseImplant} onSelect={chooseModel}
              onPatch={id => {
                setConfig(cellLibraryExample(id));
                setImplantVisible(false); setElectrical(false); setPointChannel(2); setLeadOffset(null); setRunStage("Patch clamp loaded. Inspect the placement and run.");
                setResult(null); setFrame(0); setSelected(0); setPlaying(false); setError("");
                setMobilePanel("scene");
              }} disabled={busy} population={populationEnabled} />
          </div>
          <div hidden={tab !== "settings"} class="cx-config cx-settings">
            <fieldset disabled={busy}>
            <details open>
              <summary>Solver settings & files</summary>
              <NumberControl
                label="Timestep · ms"
                value={config.solver.dtMs}
                min={active ? 0.00125 : 0.0025}
                max={active ? 0.01 : 0.1}
                step={active ? 0.00125 : 0.0025}
                onChange={(v) => edit("solver", "dtMs", v)}
              />
              {active ? (
                <label>
                  Maximum segment length · µm
                  <select
                    value={config.neuron.segmentLengthUm}
                    onChange={(e) =>
                      edit(
                        "neuron",
                        "segmentLengthUm",
                        Number(e.currentTarget.value),
                      )
                    }
                  >
                    {[10, 20, 40, 80].map((v) => (
                      <option value={v}>{v}</option>
                    ))}
                  </select>
                </label>
              ) : (
                <NumberControl
                  label="Maximum segment length · µm"
                  value={config.neuron.segmentLengthUm}
                  min={10}
                  max={100}
                  step={10}
                  onChange={(v) => edit("neuron", "segmentLengthUm", v)}
                />
              )}
              {active && (
                <NumberControl
                  label="Output sample interval · ms"
                  value={config.solver.sampleMs}
                  min={config.solver.dtMs}
                  max={0.5}
                  step={0.005}
                  onChange={(v) => edit("solver", "sampleMs", v)}
                />
              )}
              {active && (
                <p class="cx-muted">
                  Output sampling changes saved plots, replay and exports, not integration
                  or internal spike detection. Longer runs remain limited to 64 MiB of
                  numeric output. At the default 40 µm mesh, use 0.1 ms for a 250 ms
                  recording, 0.25 ms for 600 ms, or 0.5 ms for 1200 ms. Coarser output
                  can miss spike peaks; use a shorter recording with finer output for
                  waveform inspection. No resolution is changed automatically.
                </p>
              )}
              <label>
                Neurite source model
                <select
                  value={config.recording.sourceModel}
                  onChange={(e) =>
                    edit("recording", "sourceModel", e.currentTarget.value)
                  }
                >
                  <option value="line">Uniform line sources</option>
                  <option value="point">
                    Compartment-center point sources
                  </option>
                </select>
              </label>
              <button
                type="button"
                onClick={resetConfig}
              >
                Reset current mode
              </button>
              <button
                type="button"
                disabled={!world || (populationEnabled && !plan)}
                onClick={() =>
                  save(saveSetup(config, populationEnabled && population.settings),
                    populationEnabled ? "cortex-population-setup.json" : "cortex-configuration.json")
                }
              >
                Save configuration
              </button>
              <button
                type="button"
                onClick={() => importInput.current?.click()}
              >
                Import configuration
              </button>
              <input
                ref={importInput}
                hidden
                type="file"
                accept=".json,application/json"
                onChange={async (e) => {
                  const file = e.currentTarget.files?.[0];
                  e.currentTarget.value = "";
                  if (!file) return;
                  setImporting(true);
                  try {
                    if (file.size > 100000)
                      throw new Error("Configuration exceeds 100 KB.");
                    const { config: next, population: imported } = await readSetup(await file.text(), populationEnabled);
                    if (imported) population.setSettings(imported);
                    setRunStage("Configuration loaded. Inspect the scene and run.");
                    setDiskReference(null);
                    setConfig(next);
                    setResult(null);
                    setFrame(0);
                    setPlotReference(next.recording.reference);
                    setSelected(0);
                    setPlaying(false);
                    setError("");
                  } catch (e) {
                    setError(e.message);
                  } finally {
                    setImporting(false);
                  }
                }}
              />
            </details>
            </fieldset>
            <CortexEvidencePanel config={config} />
          </div>
        </aside>
        <section class="cx-workspace" aria-label="Shared cortical geometry">
          <div class="cx-viewbar">
            <div>
              {["cell", ...(populationScene ? ["population"] : []), "contacts", "implant", "patch", "side", "top"].map((v) => (
                <button onClick={() => { if (v === "implant") setImplantVisible(true); view.current?.setView(v); }}>
                  {v === "cell"
                    ? "Cell detail"
                    : v === "contacts" ? "Contact detail" : v === "implant" ? "Whole implant" : v==="patch" ? "Tissue" : v.charAt(0).toUpperCase() + v.slice(1)}
                </button>
              ))}
            </div>
            <div>
              <button
                aria-label="Zoom in"
                onClick={() => view.current?.zoom(1.3)}
              >
                +
              </button>
              <button
                aria-label="Zoom out"
                onClick={() => view.current?.zoom(1 / 1.3)}
              >
                −
              </button>
            </div>
          </div>
          {recording && <CortexRecording config={config} view={view} selected={selected}
            channel={channel} electrode={electrode} displayOptions={displayOptions} onEnd={()=>setRecordingConfig(null)}/>}
          <div class="cx-stage">
            <div class="cx-canvas" ref={host} />
            <div class="cx-stage-label">
              Pia Z = 0 · +Z into cortex
              <br />
              {populationEnabled ? "Gold = excluded · response unknown" : "Physical scale · enlarged contact guides"}
            </div>
            {(recording||ready) && (recording||visual.neuronColor!==false) && <div class="cx-voltage-key">
              <span>Membrane voltage</span><span>−100</span><i/><span>+40 mV</span>
              {viewStatus.startsWith('WebGL') && <span class="cx-above">● &gt; −25 mV</span>}
            </div>}
            {ready && observation && mode==="single" && <div class="cx-scene-signals">
              <span>Patch {format(observation.somaMv[frame])} mV</span>
              {observation.neuralUv && <span>Extracellular {format(observation.neuralUv[frame])} µV</span>}
            </div>}
            <div class="cx-scale">
              <div style={{ width: `${scale.pixels}px` }} />
              {scale.label}
            </div>
            {!world && (
              <div class="cx-stage-error">
                Geometry unavailable: {state.error}
              </div>
            )}
          </div>
          {ready && <div class="cx-wave-strip">
            <button onClick={()=>setPlaying(v=>{
              if (!v && frame===ready.timeMs.length-1) setFrame(0);
              return !v;
            })}>{playing?'Pause':'Play'}</button>
            <input type="range" aria-label="Cell animation time" value={frame} min="0" max={ready.timeMs.length-1}
              onInput={e=>{setFrame(+e.currentTarget.value);setPlaying(false);}}/>
            <output>{ready.timeMs[frame]?.toFixed(2)} ms</output>
            {ready.diagnostics.firstThresholdCrossing &&
              <button onClick={()=>{
                setFrame(nearestFrame(ready.timeMs,ready.diagnostics.firstThresholdCrossing.timeMs-.5));
                setReplaySpeed(.5);
                setPlaying(true);
              }}>Watch voltage spread</button>}
          </div>}
          <div class="cx-view-options">
            {!populationEnabled && <label>
              <input type="checkbox" checked={showGuides} onChange={e=>setShowGuides(e.currentTarget.checked)} />
              Recording guides
            </label>}
            <label>
              <input type="checkbox" checked={implantVisible} onChange={e => setImplantVisible(e.currentTarget.checked)} />
              Show implant
            </label>
            <label>
              <input
                type="checkbox"
                checked={electrical}
                onChange={(e) => setElectrical(e.currentTarget.checked)}
              />{" "}
              Electrical overlays
            </label>
            <label>
              <input
                type="checkbox"
                checked={section}
                onChange={(e) => setSection(e.currentTarget.checked)}
              />{" "}
              Cutaway layers
            </label>
            <label>
              <input
                type="checkbox"
                checked={projection}
                onChange={(e) => {
                  setProjection(e.currentTarget.checked);
                }}
              />{" "}
              Orthographic
            </label>
            <label>
              Anatomy opacity{" "}
              <input
                aria-label="Tissue opacity"
                type="range"
                min={0}
                max={0.35}
                step={0.01}
                value={opacity}
                onInput={(e) => setOpacity(Number(e.currentTarget.value))}
              />
            </label>
          </div>
          <div class="cx-run-status" aria-live="polite">
            <span>{populationEnabled ? population.status : running ? runStage : stale ? "Configuration changed. Run again to update the traces." : ready
              ? `${world.neuron.membraneCompartments} membrane compartments · ${result.timeMs.at(-1)} ms solved` : runStage}</span>
            <span>{viewStatus}</span>
          </div>
          {(populationRunning || running) && <progress aria-label="Experiment progress" max="1" value={populationRunning ? population.progress : progress} />}
          <nav id="cx-response" class="cx-switch cx-inspect-tabs" aria-label="Electrophysiology and inspection">
            {Object.entries({replay:"Replay & inspect", ...(populationEnabled ? {population:"Population"} : {}), field:"Field & geometry", physiology:"Electrophysiology"}).map(([key,label]) =>
              <button key={key} aria-pressed={inspector === key} onClick={() => inspect(key)}>{label}</button>)}
          </nav>
          {populationEnabled && inspector === "population" && <CortexPopulationPanel
            config={config} experiment={population} Trace={Trace} frame={frame} onRun={startRun} canRun={canRun} disabled={busy}
            onLoadExample={amplitudeUa => edit("protocol", "amplitudeUa", amplitudeUa)} />}
          {physiologyLoaded && <div hidden={inspector !== "physiology"}>
            <Physiology config={config} />
          </div>}
          <div hidden={inspector !== "field"}>
          <p class="cx-muted cx-caption">
            Drag to orbit, scroll to zoom and click a branch to inspect it. Thin lines mark neurite centers; crosshairs mark
            recording sites. Colors{" "}
            {active
              ? "show membrane voltage from −100 to +40 mV."
              : "show ΔVₘ from −10 to +10 mV, saturating beyond this range."}{" "}
            The selection marker identifies the inspected compartment.
          </p>
          <CortexElectricalPanel
            world={world}
            result={ready}
            frame={frame}
            options={displayOptions}
            onChange={displayEdit}
            component={component}
          />
          <div class="cx-layers">
            {world?.layers.map((l) => (
              <span style={{ borderColor: l.color }}>
                <b>{l.id}</b>
                {format(l.topUm / 1000)}–{format(l.bottomUm / 1000)} mm
              </span>
            ))}
          </div>
          <p class="cx-muted cx-caption">
            Layer fractions are illustrative. CSF and white matter are
            anatomical guides; all electrical calculations use one homogeneous
            conductor.
          </p>
          {world && (
            <details class="cx-inspector" open>
              <summary>Inspect coordinates & membrane</summary>
              <label>
                Compartment
                <select
                  value={Math.min(selected, world.neuron.nodes.length - 1)}
                  onChange={(e) => setSelected(Number(e.currentTarget.value))}
                >
                  {world.neuron.nodes.map(
                    (n, i) =>
                      n.kind !== "junction" && (
                        <option value={i}>{n.id}</option>
                      ),
                  )}
                </select>
              </label>
              <div class="cx-readouts">
                <span>
                  Center / µm
                  <b>{selectedNode?.centerUm.map(format).join(", ")}</b>
                </span>
                <span>
                  Diameter / µm<b>{format(selectedNode?.diameterUm)}</b>
                </span>
                <span>
                  Membrane / mV
                  <b>
                    {traces ? format(traces.voltage[frame]) : "Run experiment"}
                  </b>
                </span>
                <span>
                  Outward current / nA
                  <b>{traces ? format(traces.current[frame]) : "—"}</b>
                </span>
              </div>
              {ready?.channels && (
                <div class="cx-readouts">
                  {[
                    ["sodiumNa", "Na outward / nA"],
                    ["potassiumNa", "K outward / nA"],
                    ["calciumNa", "Ca outward / nA"],
                    ["hcnNa", "HCN outward / nA"],
                    ["leakNa", "Leak outward / nA"],
                    ["capacitiveNa", "Capacitive / nA"],
                    ["calciumMm", "Intracellular Ca / mM"],
                    ["sodiumOpen", "NaV open probability"],
                  ].map(([key, label]) => (
                    <span>
                      {label}
                      <b>
                        {format(
                          ready.channels[key][
                            frame * ready.diagnostics.compartments + selected
                          ],
                        )}
                      </b>
                    </span>
                  ))}
                </div>
              )}
              {ready?.channels && (
                <p class="cx-muted">
                  Currents use channel states from the voltage solve. NaV open
                  probability and calcium are shown after the state update at
                  this sample.
                </p>
              )}
              <table>
                <caption>
                  Contact placement · conservative membrane-clearance estimates
                  (µm)
                </caption>
                <thead>
                  <tr>
                    <th>Contact / role</th>
                    <th>Depth Z</th>
                    <th>Soma</th>
                    <th>Axon</th>
                    <th>Selected</th>
                    <th>Nearest membrane</th>
                  </tr>
                </thead>
                <tbody>
                  {placement.rows.map((row) => (
                    <tr>
                      <td>
                        {row.id}
                        <br />
                        {row.role}
                      </td>
                      <td>{format(row.positionUm[2])}</td>
                      <td>{format(row.somaUm)}</td>
                      <td>{format(row.axonUm)}</td>
                      <td>{format(row.selectedUm)}</td>
                      <td>
                        {format(row.nearestUm)}
                        <br />
                        {row.nearestId}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {placement.supported ? (
                <p class="cx-muted">
                  Selected contacts pass the {config.recording.exclusionUm} µm
                  numerical exclusion. This does not validate near-field
                  accuracy or mechanical clearance.
                </p>
              ) : (
                <p class="cx-error" role="alert">
                  Unsupported near-contact configuration:{" "}
                  {placement.rows
                    .filter((r) => !r.supported)
                    .map(
                      (r) =>
                        `${r.id} is ${format(r.nearestUm)} µm from ${r.nearestId}`,
                    )
                    .join("; ")}
                  . Move the array or neuron, change depth or choose different
                  contacts until all selected contacts are at least{" "}
                  {config.recording.exclusionUm} µm from the membrane. Run is
                  disabled.
                </p>
              )}
            </details>
          )}
          </div>
        <section class="cx-analysis" hidden={inspector !== "replay"}>
          {reference && <Trace title="Soma voltage across setups" unit="mV"
            time={ready?.timeMs ?? reference.timeMs} frame={ready ? frame : 0}
            series={[
              { label: "Finite disk", time: reference.timeMs, values: reference.somaMv, color: restColor },
              ...(ready && traces ? [{ label: "One cell", values: traces.soma, color: "#b3532e" }] : []),
            ]} />}
          {populationEnabled && <p class="cx-notice">The traces here describe the target cell. <button onClick={() => inspect("population")}>See summed signals and per-cell responses</button></p>}
          {world?.warnings.map((w) => (
            <p class="cx-notice">{w}</p>
          ))}
          {stale && (
            <p class="cx-notice">
              The scene shows your edited geometry. Previous signals are hidden
              until you rerun.
            </p>
          )}
          {!ready && (
            <div class="cx-empty">
              <span>{running || populationRunning ? "Calculating membrane currents…" : "What will the contacts record?"}</span>
              <p>{populationEnabled
                ? "Run the supported cells to replay their voltages together and inspect the target in detail."
                : "Run the experiment to compare the input, voltage at the soma and signal at the recording sites. Click a branch in the scene to inspect its local voltage and current."}</p>
              <a href="#methods/electrical-display">How to read the traces →</a>
            </div>
          )}
          {ready && traces && (
            <>
              <div class="cx-replay">
                <label>
                  Replay speed
                  <select
                    value={replaySpeed}
                    onChange={(e) =>
                      setReplaySpeed(Number(e.currentTarget.value))
                    }
                  >
                    {[0.25, 0.5, 1, 5, 10, 25, 50, 100].map((v) => (
                      <option value={v}>{v} biological ms/s</option>
                    ))}
                  </select>
                </label>
                {config.protocol.mode === "extracellular-stimulation" && (
                  <>
                    <button
                      disabled={summary.negativeFrame < 0}
                      onClick={() => {
                        setPlaying(false);
                        setFrame(summary.negativeFrame);
                      }}
                    >
                      Phase 1
                    </button>
                    <button
                      disabled={summary.positiveFrame < 0}
                      onClick={() => {
                        setPlaying(false);
                        setFrame(summary.positiveFrame);
                      }}
                    >
                      Phase 2
                    </button>
                    <button
                      disabled={summary.gapFrame < 0}
                      title={
                        summary.gapFrame < 0
                          ? "No retained interval lies entirely within the gap; decrease output sampling interval and rerun."
                          : "Inspect a retained zero-drive interval inside the gap."
                      }
                      onClick={() => {
                        setPlaying(false);
                        setFrame(summary.gapFrame);
                      }}
                    >
                      Gap
                    </button>
                  </>
                )}
                {active && result.spikes.length > 0 && [-1, 1].map((direction) => {
                  const target = adjacentSpikeFrame(result, frame, direction);
                  return (
                    <button disabled={target < 0} onClick={() => {
                      setPlaying(false);
                      setFrame(target);
                    }}>
                      {direction < 0 ? "Previous soma event" : "Next soma event"}
                    </button>
                  );
                })}
                {config.protocol.mode === "intracellular-current" && [
                  ["Step onset", config.protocol.startMs],
                  ["Step end", config.protocol.startMs + config.protocol.durationMs],
                ].map(([label, time]) => (
                  <button onClick={() => {
                    setPlaying(false);
                    setFrame(nearestFrame(result.timeMs, time));
                  }}>{label}</button>
                ))}
                <button
                  onClick={() => {
                    setPlaying(false);
                    setFrame((f) => Math.max(0, f - 1));
                  }}
                >
                  Previous sample
                </button>
                <button
                  onClick={() => {
                    if (frame === result.timeMs.length - 1) setFrame(0);
                    setPlaying(!playing);
                  }}
                >
                  {playing ? "Pause replay" : "Replay"}
                </button>
                <button
                  onClick={() => {
                    setPlaying(false);
                    setFrame((f) => Math.min(result.timeMs.length - 1, f + 1));
                  }}
                >
                  Step
                </button>
                <output>{format(result.timeMs[frame])} ms</output>
                <input
                  aria-label="Inspect simulation time"
                  type="range"
                  min={0}
                  max={result.timeMs.length - 1}
                  step={1}
                  value={frame}
                  onInput={(e) => {
                    setPlaying(false);
                    setFrame(Number(e.currentTarget.value));
                  }}
                />
              </div>
              <p class="cx-muted">
                Replay: {replaySpeed} biological ms/s. Use phase buttons or
                sample stepping to inspect short pulses. Raw ideal potentials;
                amplifier, noise, filtering and ADC are not modeled.
              </p>
              {result.warnings.map((w) => (
                <p class="cx-notice">{w}</p>
              ))}
              <label>
                Signal component
                <select
                  value={component}
                  onChange={(e) => setComponent(e.currentTarget.value)}
                >
                  <option value="neural">Neural currents only</option>
                  <option value="applied">
                    Applied source / return artifact
                  </option>
                  <option value="total">Total ideal electrode potential</option>
                </select>
              </label>
              <label>
                Recording plot reference
                <select
                  value={plotReference}
                  onChange={(e) => setPlotReference(e.currentTarget.value)}
                >
                  <option value="infinity">
                    Individual contacts A and B · infinity
                  </option>
                  <option value="bipolar">Bipolar · A − B</option>
                </select>
              </label>
              <p class="cx-muted">
                A and B are individual ideal probes relative to infinity.
                Bipolar subtracts B from A; it is not another contact. CSV
                always includes all three. Display changes need no rerun.
              </p>
              <details>
                <summary>Membrane voltage, applied field and recorded signal</summary>
                <p>
                  Membrane voltage Vₘ is the intracellular minus local extracellular potential, in mV.
                  Applied extracellular potential comes from the stimulation source and return;
                  its spatial gradient gives the electric field (E = −∇φ, V/m).
                  Potential and field are different quantities.
                </p>
                <p>
                  Neural recording is the extracellular potential generated by modeled membrane currents, in µV.
                  The applied source/return contribution at a recording contact is the ideal stimulation artifact.
                  Total adds these two contributions. A large artifact does not demonstrate membrane polarization
                  or a neuronal action potential. Electrode interface and amplifier artifacts are not modeled.
                </p>
              </details>
              <Trace
                title={
                  config.protocol.mode === "extracellular-stimulation"
                    ? "Applied input · stimulating contact A"
                    : "Applied input"
                }
                time={result.timeMs}
                unit={
                  config.protocol.mode === "extracellular-stimulation"
                    ? "µA"
                    : config.protocol.mode === "intracellular-current"
                      ? "nA"
                      : "nS"
                }
                frame={frame}
                series={[
                  {
                    label: "Interval-average input",
                    values: result.drive,
                    color: "#79619d",
                  },
                ]}
              />
              <Trace
                title={
                  plotReference === "bipolar"
                    ? "A − B potential"
                    : "Contact potentials · infinity reference"
                }
                time={result.timeMs}
                unit="µV"
                frame={frame}
                series={
                  plotReference === "bipolar"
                    ? [
                        {
                          label: "A − B",
                          values: traces.differential,
                          color: "#ba7540",
                        },
                      ]
                    : [
                        {
                          label: config.recording.contactIds[0],
                          values: traces.pair[0],
                          color: "#ba7540",
                        },
                        {
                          label: config.recording.contactIds[1],
                          values: traces.pair[1],
                          color: "#4e7fab",
                        },
                      ]
                }
              />
              <Trace
                title={
                  active
                    ? "Soma voltage · computed threshold crossings"
                    : "Soma membrane voltage"
                }
                time={result.timeMs}
                unit="mV"
                frame={frame}
                spikes={result.spikes ?? []}
                series={[
                  { label: "Soma Vₘ", values: traces.soma, color: "#b3532e" },
                ]}
              />
              {stepSummary && (
                <div class="cx-notice">
                  <strong>During the current step: {stepSummary.spikeCount} soma threshold events</strong>
                  <p>
                    Count / step duration: {format(stepSummary.countRateHz)} Hz.
                    First-event latency: {format(stepSummary.latencyMs)} ms.
                    First / last event interval: {format(stepSummary.firstIsiMs)} / {format(stepSummary.lastIsiMs)} ms.
                    {" "}— means no applicable event or interval.
                  </p>
                  <details>
                    <summary>Soma event times and intervals</summary>
                    <table>
                      <caption>All soma crossings; times from recording start. Intervals use internal detection, not saved frame peaks.</caption>
                      <thead><tr><th>Event</th><th>Time · ms</th><th>Interval · ms</th><th>During step</th></tr></thead>
                      <tbody>{stepSummary.events.map((s, i) => (
                        <tr><td>{i + 1}</td><td>{format(s.timeMs)}</td><td>{format(s.intervalMs)}</td><td>{s.duringStep ? "Yes" : "No"}</td></tr>
                      ))}</tbody>
                    </table>
                  </details>
                </div>
              )}
              {responseAnalysis && (
                <div class="cx-notice">
                  <strong>What this response establishes</strong>
                  <p>
                    Membrane polarization: largest saved change from the conditioned baseline{" "}
                    {format(responseAnalysis.polarization.maxAbsChangeMv)} mV.
                    {" "}{responseAnalysis.membraneThresholdCrossings.compartmentCount} membrane
                    compartments crossed {responseAnalysis.membraneThresholdCrossings.thresholdMv} mV;
                    {" "}{responseAnalysis.soma.thresholdEventCount} soma threshold events.
                    Junction nodes are excluded.
                  </p>
                  <p>
                    Somatic action-potential evidence: {responseAnalysis.soma.waveformEvidenceCount} of{" "}
                    {responseAnalysis.soma.thresholdEventCount} event windows contain a saved positive-voltage peak
                    followed by return below {responseAnalysis.membraneThresholdCrossings.thresholdMv} mV.
                    This is descriptive AP-like waveform evidence; a threshold crossing alone does not confirm
                    a regenerative action potential. Saved samples can miss peaks or recovery.
                  </p>
                  <p>
                    <b>Propagation is not established.</b>{" "}
                    {responseAnalysis.membraneThresholdCrossings.first &&
                      `Earliest membrane crossing: ${responseAnalysis.membraneThresholdCrossings.first.compartmentId} at ${format(responseAnalysis.membraneThresholdCrossings.first.timeMs)} ms. `}
                    {responseAnalysis.propagation.firstCrossingToSomaDelayMs !== null &&
                      `Delay to first soma crossing: ${format(responseAnalysis.propagation.firstCrossingToSomaDelayMs)} ms. `}
                    Crossing order alone cannot locate initiation or demonstrate propagation;
                    the applied field can directly polarize multiple compartments.
                  </p>
                  {config.protocol.mode === "extracellular-stimulation" && <p>
                    <b>Spatial activation boundaries remain mesh-sensitive.</b>{" "}
                    Near a boundary, changing compartment length can change the crossing classification.
                    This result does not establish a minimum neuron separation or a device's spatial resolution.
                  </p>}
                  <details>
                    <summary>Detection convention and soma waveform evidence</summary>
                    <p>
                      Upward crossings at {responseAnalysis.membraneThresholdCrossings.thresholdMv} mV
                      use internal steps ({config.solver.dtMs} ms) and a{" "}
                      {result.spikeDetection.refractoryMs} ms soma refractory counting interval.
                      Waveform evidence uses saved output ({config.solver.sampleMs} ms).
                      Each window extends from a detected soma event to the next event or recording end.
                      “Not observed” is not proof of absence. Polarization extrema also use saved frames.
                    </p>
                    {responseAnalysis.soma.events.length > 0 && <table>
                      <caption>Descriptive somatic waveform measurements</caption>
                      <thead><tr><th>Event · ms</th><th>Saved peak · mV</th><th>Return below threshold · ms</th><th>Overshoot and return</th></tr></thead>
                      <tbody>{responseAnalysis.soma.events.map((event) => (
                        <tr><td>{format(event.timeMs)}</td><td>{format(event.sampledPeakMv)}</td><td>{format(event.returnBelowThresholdTimeMs)}</td><td>{event.overshootAndReturnObserved ? "Observed" : "Not observed"}</td></tr>
                      ))}</tbody>
                    </table>}
                    <a href="/cortex/methods/#numerical-reliability">Read numerical reliability and model limits →</a>
                  </details>
                </div>
              )}
              <Trace
                title={`${selectedNode.id} · membrane voltage`}
                time={result.timeMs}
                unit="mV"
                frame={frame}
                series={[
                  {
                    label: "Computed Vₘ",
                    values: traces.voltage,
                    color: "#429b94",
                  },
                ]}
              />
              <Trace
                title={`${selectedNode.id} · outward membrane current`}
                time={result.timeMs}
                unit="nA"
                frame={frame}
                series={[
                  {
                    label: active
                      ? "Capacitive + ionic + synaptic"
                      : "Capacitive + leak + synaptic",
                    values: traces.current,
                    color: "#8e739f",
                  },
                ]}
              />
              <div class="cx-metrics">
                <span>
                  Solver time<b>{format(result.diagnostics.elapsedMs)} ms</b>
                </span>
                {active && (
                  <span>
                    Compute / simulated time
                    <b>
                      {format(
                        result.diagnostics.elapsedMs / config.solver.durationMs,
                      )}
                      ×
                    </b>
                  </span>
                )}
                <span>
                  Current-balance error
                  <b>
                    {result.diagnostics.maxConservationResidualNa.toExponential(
                      2,
                    )}{" "}
                    nA
                  </b>
                </span>
                <span>
                  Stored numeric output
                  <b>{(result.diagnostics.outputBytes / 1e6).toFixed(2)} MB</b>
                </span>
                {config.protocol.mode === "extracellular-stimulation" && (
                  <span>
                    Charge / phase / contact
                    <b>{format(result.diagnostics.cathodicChargeNc)} nC</b>
                  </span>
                )}
              </div>
              {config.protocol.mode === "extracellular-stimulation" && (
                <p class="cx-muted">
                  Geometric charge density is unavailable: exposed tip area is
                  unknown. No safety threshold is inferred.
                </p>
              )}
              <h3 id="cx-export">Compare & export</h3>
              <div class="cx-export">
                <button
                  onClick={() =>
                    save(
                      resultCsv(result, component),
                      `cortex-${component}-signals.csv`,
                      "text/csv",
                    )
                  }
                >
                  Export CSV
                </button>
                <button
                  onClick={() =>
                    save(
                      encodeJson({
                        ...resultBundle(result),
                        visualization: {
                          ...displayOptions,
                          plotReference,
                          frame,
                        },
                      }),
                      "cortex-results.json",
                    )
                  }
                >
                  Results + provenance
                </button>
                <button onClick={() => setPinned(result)}>
                  Pin run as baseline
                </button>
              </div>
              {pinned && (
                <details open class="cx-inspector">
                  <summary>Comparison with pinned run</summary>
                  <p class="cx-muted">
                    Pinned baseline is retained when loading examples.{" "}
                    {changes.length} configuration fields differ; inspect them
                    before attributing an effect.
                  </p>
                  <details>
                    <summary>Changed settings</summary>
                    <ul>
                      {changes.map((change) => (
                        <li>
                          <code>{change.key}</code>:{" "}
                          {JSON.stringify(change.before) ?? "absent"} →{" "}
                          {JSON.stringify(change.after) ?? "absent"}
                        </li>
                      ))}
                    </ul>
                  </details>
                  {chosenExample.view.baselineExampleId && (!populationEnabled || supportsPopulation(getExampleConfig(chosenExample.view.baselineExampleId))) && (
                    <button
                      disabled={running}
                      onClick={() =>
                        loadExample(chosenExample.view.baselineExampleId)
                      }
                    >
                      Load paired comparison example
                    </button>
                  )}
                  <button onClick={() => setPinned(null)}>
                    Clear baseline
                  </button>
                  <table>
                    <thead>
                      <tr>
                        <th>Metric</th>
                        <th>Pinned</th>
                        <th>Current</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>Neuron model</td>
                        <td>
                          {pinned.config.neuron.modelId}
                        </td>
                        <td>{config.neuron.modelId}</td>
                      </tr>
                      <tr>
                        <td>Implant X / µm</td>
                        <td>{pinned.config.implant.translationUm[0]}</td>
                        <td>{config.implant.translationUm[0]}</td>
                      </tr>
                      <tr>
                        <td>Protocol</td>
                        <td>{pinned.config.protocol.mode}</td>
                        <td>{config.protocol.mode}</td>
                      </tr>
                      <tr>
                        <td>Peak |neural A| / µV</td>
                        <td>{format(baselineSummary.neuralPeakA)}</td>
                        <td>{format(summary.neuralPeakA)}</td>
                      </tr>
                      {[
                        ["Soma peak / mV", "somaPeak"],
                        ["Soma events", "somaSpikes"],
                        ["First soma event / ms", "firstSomaMs"],
                        ["Local crossing compartments", "localCrossings"],
                        ["Peak |applied A| / µV", "artifactPeakA"],
                      ].map(([label, key]) => (
                        <tr>
                          <td>{label}</td>
                          <td>{format(baselineSummary[key])}</td>
                          <td>{format(summary[key])}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p class="cx-muted">
                    Zero means the soma detector found no event. Each run retains the selected specimen identity. Compare source types explicitly.
                  </p>
                  {sameTimeGrid ? (
                    <>
                      <Trace
                        title="Comparison · soma membrane voltage"
                        unit="mV"
                        time={result.timeMs}
                        frame={frame}
                        series={[
                          {
                            label: "Pinned soma",
                            values: baselineSoma,
                            color: "#8e739f",
                          },
                          {
                            label: "Current soma",
                            values: traces.soma,
                            color: "#b3532e",
                          },
                        ]}
                      />
                      <Trace
                        title="Comparison · neural recording A"
                        unit="µV"
                        time={result.timeMs}
                        frame={frame}
                        series={[
                          {
                            label: `Pinned ${pinned.recordingSiteIds[0]}`,
                            values: pinned.neuralUv[0],
                            color: "#8e739f",
                          },
                          {
                            label: `Current ${result.recordingSiteIds[0]}`,
                            values: result.neuralUv[0],
                            color: "#429b94",
                          },
                        ]}
                      />
                      <p class="cx-muted">
                        Exact shared time samples; no waveform alignment or
                        interpolation. Contact coordinates belong to each run
                        and may differ.
                      </p>
                    </>
                  ) : (
                    <p class="cx-muted">
                      Time grids differ. Summary metrics and exports remain
                      available; no interpolated trace comparison is implied.
                    </p>
                  )}
                  <button
                    onClick={() =>
                      save(
                        encodeJson({
                          schemaVersion: "cortex-comparison/1",
                          pinned: resultBundle(pinned),
                          current: resultBundle(result),
                        }),
                        "cortex-comparison.json",
                      )
                    }
                  >
                    Export both runs
                  </button>
                </details>
              )}
            </>
          )}
          <details class="cx-inspector">
            <summary>Model limits & next steps</summary>
            <p>
              Each model has reconstructed human cortical dendrites, fitted active channels and a short synthetic axon stub.
              It does not reconstruct a full projection axon or establish M1/S1 excitability.
              Computed threshold crossings depend on the cell, the stub, placement and numerical refinement.{" "}
              Coupled population activity, layered conductivity, finite exposed
              contacts, acquisition electronics, mechanics and independent
              experimental validation remain outside this milestone.
            </p>
            <p>
              The existing active stimulation and synthetic recording tools
              remain available under <a href="/simulations/">Simulations</a>.
              Their outputs are not validation of this model.
            </p>
            <a href="/cortex/methods/">Read the scientific scope →</a>
            <p class="cx-muted">
              {ACTIVE_ENGINE_VERSION}
            </p>
          </details>
        </section>
        </section>
      </div>
      </div>
    </section>
    </>
  );
}
