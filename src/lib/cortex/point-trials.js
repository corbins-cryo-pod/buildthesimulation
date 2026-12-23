import { ACTIVE_ENGINE_VERSION, ACTIVE_SCHEMA_VERSION, validateConfig } from './config.js';
import { loadActiveModels } from './browser-models.js';
import { runCorticalExperiment } from './finite-experiment.js';
import { planPopulation, populationModels, runPopulation, POPULATION_LIMITS } from './population.js';
import { getModelMetadata } from './model-registry.js';
import { makeWorld } from './world.js';
import { placementReport } from './placement.js';

// All trials hold the selected specimen, mesh, contacts and pulse timing fixed.
// A zero-current control checks the same independently conditioned cells.
export function pointTrialPlan({ operation, config, settings, minimum, maximum, count, axis, shiftUm }) {
  const c = validateConfig(config);
  const clamp = c.protocol.mode === 'intracellular-current';
  if (c.schemaVersion !== ACTIVE_SCHEMA_VERSION || (!clamp && c.protocol.mode !== 'extracellular-stimulation'))
    throw Error('Select current clamp or external point stimulation on a fitted cortical neuron.');
  if (clamp && settings) throw Error('Current clamp requires a single neuron.');
  const unit = clamp ? 'nA' : 'µA';
  const limit = clamp ? 2 : 100;
  if (!clamp && c.protocol.startMs + (2*c.protocol.phaseUs + c.protocol.gapUs)/1000 > c.solver.durationMs)
    throw Error('Extend the recording to include both phases of the pulse.');
  const base = { unit, current:clamp ? c.protocol.injectionNa : c.protocol.amplitudeUa, dtMs:c.solver.dtMs, offsetUm:[0,0,0] };
  const control = { ...base, kind:'control', current:0 };
  if (operation === 'optimize') {
    if (!Number.isFinite(minimum) || !Number.isFinite(maximum) || minimum <= 0 || minimum >= maximum || maximum > limit)
      throw Error('Choose increasing currents above 0 and up to '+limit+' '+unit+'.');
    if (!Number.isInteger(count) || count < 2 || count > 7) throw Error('Choose 2–7 currents.');
    const sweep = Array.from({length:count}, (_,i) => ({
      ...base, kind:'candidate',
      current:i === 0 ? minimum : i === count-1 ? maximum : Number((minimum + i*(maximum-minimum)/(count-1)).toPrecision(14)),
    }));
    if (new Set(sweep.map(row => row.current)).size !== count)
      throw Error('Increase the range to give each candidate a distinct current.');
    return [control, ...sweep];
  }
  if (operation !== 'verify') throw Error('Choose a current sweep or a robustness check.');
  const nominal = { ...base, kind:'nominal' };
  const refined = { ...base, kind:'refined', dtMs:base.dtMs/2 };
  if (clamp) return [control, nominal, refined];
  if (!Number.isInteger(axis) || axis < 0 || axis > 2 || !Number.isFinite(shiftUm) || shiftUm < 1 || shiftUm > 50)
    throw Error('Choose an axis and a shift between 1 and 50 µm.');
  return [control, nominal,
    ...[-shiftUm,shiftUm].map(delta => ({ ...base, kind:'shift',
      offsetUm:base.offsetUm.map((_,i) => axis === i ? delta : 0) })),
    refined];
}

export function trialConfig(config, trial) {
  const next = structuredClone(config);
  if (next.protocol.mode === 'intracellular-current') next.protocol.injectionNa = trial.current;
  else next.protocol.amplitudeUa = trial.current;
  next.solver.dtMs = trial.dtMs;
  next.implant.translationUm = next.implant.translationUm.map((x,i) => x + trial.offsetUm[i]);
  return next;
}

function cellSummary({modelId, somaUm, response, reason}) {
  if (!response) return {modelId,somaUm,reason,status:'excluded'};
  const { soma, membraneThresholdCrossings } = response;
  const status = soma.waveformEvidenceCount ? 'waveform' : soma.thresholdEventCount ? 'crossing' : 'quiet';
  return {modelId,somaUm,status,crossings:soma.thresholdEventCount,waveforms:soma.waveformEvidenceCount,
    localCompartments:membraneThresholdCrossings.compartmentCount, firstSomaMs:soma.firstCrossingTimeMs};
}

// Shifting an implant must not drag a cloud centered on one of its contacts.
// Freeze the nominal population plan and solve its same independent cells.
function fixedCells(plan, trial, progress) {
  return plan.map(({config},i) => {
    const next = trialConfig(config,trial);
    const cell = {modelId:next.neuron.modelId,somaUm:next.neuron.somaUm};
    try {
      const invalid = placementReport(makeWorld(next)).rows.find(row => !row.supported);
      if (invalid) throw Error(invalid.id+' violates the '+next.recording.exclusionUm+' µm clearance.');
    } catch (e) {
      return cellSummary({...cell, reason:e.message});
    }
    const result = runCorticalExperiment(next, p => progress({
      stage:'Cell '+(i+1)+' of '+plan.length, progress:(i+p.progress)/plan.length,
    }));
    return cellSummary({...cell,response:result.responseAnalysis});
  });
}

function summarize(trial,cells,startMs) {
  const target = cells[0];
  const neighbors = cells.slice(1);
  const excluded = cells.filter(c => c.status === 'excluded').length;
  const ambiguous = cells.some(c => c.status === 'crossing' || (c.firstSomaMs != null && c.firstSomaMs < startMs));
  const eligible = !excluded && !ambiguous;
  const neighborResponses = neighbors.filter(c => c.status === 'waveform').length;
  return {...trial,cells,excluded,neighborResponses,eligible,
    targetOnly:eligible && neighbors.length ? target.status === 'waveform' && !neighborResponses : null};
}

export function pointTrialVerdict(rows, operation) {
  const [control, ...trials] = rows;
  if (!control.eligible || control.cells.some(c => c.status !== 'quiet'))
    return {reason:'The control has missing cells or soma activity. The comparison is inconclusive.'};
  if (operation === 'optimize') {
    const match = trials.find(t => t.eligible && t.cells[0].status === 'waveform' && !t.neighborResponses);
    if (match) return {recommendedCurrent:match.current};
    return {reason:trials.some(t => !t.eligible)
      ? 'No qualifying current. Some trials were incomplete or had unresolved soma crossings.'
      : 'No tested current met the target criterion.'};
  }
  const nominal = trials[0];
  if (trials.some(t => !t.eligible))
    return {reason:'Some trials lack complete waveform or placement evidence. Agreement is unresolved.'};
  const changed = trials.slice(1).filter(t => t.cells.some((cell,i) =>
    cell.crossings !== nominal.cells[i].crossings || cell.waveforms !== nominal.cells[i].waveforms));
  return {agreement:!changed.length};
}

export async function runPointTrials(input, progress = () => {}, readAsset) {
  const trials = pointTrialPlan(input);
  const {config, settings, operation} = input;
  const models = settings ? populationModels(config,settings) : [getModelMetadata(config.neuron.modelId)];
  const count = settings?.count ?? 1;
  if (!Number.isInteger(count) || count < 1 || count > models.length) throw Error('Invalid population size.');
  const ids = models.slice(0,count).map(m => m.id);
  await loadActiveModels(ids,config.neuron.segmentLengthUm,readAsset);
  const plan = settings ? planPopulation(config, settings, {allowUnsupported:true}).cells : [{config}];
  const nodeCount = models.slice(0,count).reduce((sum,m) => sum + m.nodes[config.neuron.segmentLengthUm],0);
  const rows = trials.map((trial,index) => {
    const next = trialConfig(config,trial);
    const report = ({stage,progress:fraction}) => progress({
      index:index+1, total:trials.length, stage, progress:(index+fraction)/trials.length,
    });
    const steps = Math.ceil(next.solver.durationMs/trial.dtMs) + Math.round(next.solver.settleMs/trial.dtMs);
    const issue = trial.dtMs < .00125 ? 'Half-step is below the solver minimum of 0.00125 ms.'
      : nodeCount*steps > POPULATION_LIMITS.nodeSteps ? 'This trial exceeds the work budget.' : null;
    if (issue) {
      if (trial.kind !== 'refined') throw Error(issue);
      return {...trial,eligible:false,reason:issue};
    }
    report({stage:'Checking placement',progress:0});
    const cells = settings && trial.kind !== 'shift'
      ? runPopulation(next,settings,report).cells.map(cellSummary)
      : fixedCells(plan,trial,report);
    if (trial.kind === 'control' && cells[0].reason) throw Error(cells[0].reason);
    report({stage:'Complete',progress:1});
    return summarize(trial,cells,config.protocol.startMs);
  });
  return {schema:'cortex-point-trials/1', engine:ACTIVE_ENGINE_VERSION, operation, config, settings, rows,
    verdict:pointTrialVerdict(rows,operation),
    scope:'Independent cells. A waveform requires a sampled positive peak followed by recovery below −25 mV. '
      +'Neighbor selectivity requires zero soma crossings on all neighbors. Shift tests fix all cell positions. '
      +'These discrete trials cannot establish propagation, converged thresholds or biological selectivity.'};
}
