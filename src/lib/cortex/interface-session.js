// The selection lives in physical units. Keep electrode-specific pose, returns
// and waveform rules with each conductor; never interpret a pad as a point.
import {modelRegistry} from './model-registry.js';
import {rotateVector} from './world.js';
import {placementReport} from './placement.js';
import {getCortexImplant} from './implants.js';
import {readExperiment, updateExperiment, supportsTrials} from '../crystal-palace/fields/experiment.js';
import {specimens} from '../crystal-palace/fields/cells.js';
import {extrema} from './bench.js';

export const padModes = ['selectivity','verification','stim','record'];
export const isActivePad = mode => mode==='selectivity'||mode==='verification';
export const specimenFor = id => modelRegistry.find(m=>String(m.specimenId)===id);
export const targetChoices = specimens.map(s=>({id:s.id,name:s.modelId?
  s.id+' · '+specimenFor(s.id).layer+' '+(specimenFor(s.id).class==='excitatory'?'spiny':'interneuron'):s.name}));

// Convert tip displacement through the source morphology frame. The cortical
// view uses depth-positive Z, the pad view positions the soma at its origin.
export function rotateOffset(offset, from, to) {
  if (!offset) return null;
  let v=offset;
  for(let i=2;i>=0;i--) v=rotateVector(v,from.map((a,k)=>k===i?-a:0));
  return rotateVector(v,to).map(x=>Number(x.toFixed(6)));
}
export const padRotation = [90,0,0];

export function padSetup(config, previous, mode) {
  const prior=previous??readExperiment('mode='+mode);
  const cell=String(modelRegistry.find(m=>m.id===config.neuron.modelId).specimenId);
  const changes={cell,mode,sigma:config.tissue.conductivitySPerM};
  if (config.protocol.mode==='extracellular-stimulation') {
    const {amplitudeUa,phaseUs}=config.protocol;
    changes.amp=amplitudeUa;
    changes.phase=10*Math.round(phaseUs/10);
  }
  return updateExperiment(prior,changes);
}

export function cableSetup(config, pads, drive) {
  const model=specimenFor(pads.cell);
  if (!model) throw new Error('Select a fitted cortical cell first.');
  const sigma=pads.sigma>=.1 && pads.sigma<=1 ? pads.sigma : config.tissue.conductivitySPerM;
  const protocol={...config.protocol,mode:drive==='clamp'?'intracellular-current':'extracellular-stimulation'};
  if (drive==='point' && pads.mode!=='record') {
    protocol.amplitudeUa=isActivePad(pads.mode)?pads.amp:Math.min(20,pads.amp);
    if(pads.phase>=50) protocol.phaseUs=pads.phase;
  }
  return {...config,neuron:{...config.neuron,modelId:model.id},
    membrane:{...config.membrane,sourceModelId:model.id},
    tissue:{...config.tissue,conductivitySPerM:sigma},protocol};
}

export function padMonitorConfig(setup,pair){
  if(!supportsTrials(setup.cell)) throw Error('Continuous recording requires a fitted neuron.');
  return {neuron:{modelId:specimenFor(setup.cell).id,rotationDeg:padRotation,somaUm:[0,0,0],segmentLengthUm:10},
    solver:{dtMs:setup.dt,settleMs:100},tissue:{conductivitySPerM:setup.sigma},
    recording:{contactIds:[`Pads ${pair.senseSite} − ${pair.referenceSite}`],sourceModel:'sampled pads'},
    implant:{...pair,pose:setup},padSetup:setup};
}

// Keep the signed drive and the completed intervals from this solve. Pinned
// comparisons use their own clocks, without interpolation or peak alignment.
export function padObservation(run,setup,tip) {
  if(!run?.valid) return null;
  const target=run.cells[0], id=target.modelId;
  const neuralUv=tip?tip.neuralUv:run.neuralUv;
  const span=neuralUv&&extrema(neuralUv);
  const measured=tip ? (neuralUv?'XYZ ['+tip.positionUm.join(', ')+'] µm':null) : 'Pads '+run.pads.join(' − ');
  const {neuralUv:_,...site}=tip??{};
  return {kind:'selectivity',label:'Sampled pads',id,specimen:setup.cell,count:run.cells.length,
    measured, timeMs:run.timeMs, somaMv:target.somaMv, neuralUv, stimulus:run.drive, inputUnit:'µA',
    peakSomaMv:extrema(target.somaMv).hi,neuralPeakToPeakUv:span?span.hi-span.lo:null,
    config:setup,ampUa:run.ampUa??setup.amp,meshUm:run.meshUm,design:run.design,electrode:tip?site:undefined,
    cohort:run.cells.map(({modelId,offsetUm,status,fired})=>({modelId,offsetUm,status,fired}))};
}

// Passive cable voltages are changes from rest at the chosen compartment.
// They cannot be overlaid with an absolute soma recording.
export function passiveObservation(run,state,dt) {
  const recording=state.mode==='record';
  const neuralUv=recording?run.trace:null;
  const span=neuralUv&&extrema(neuralUv);
  const contact='Pad '+state.site+(state.ref>=0?' − '+state.ref:'');
  const timeMs=Float64Array.from(run.local,(_,i)=>i*dt);
  return {kind:state.mode,label:'Passive · compartment '+run.target,id:state.cell,specimen:state.cell,
    count:1,measured:recording?contact:null,timeMs,deltaMv:run.local,neuralUv,stimulus:run.applied,
    inputUnit:recording?'nA':'µA',peakDeltaMv:extrema(run.local).hi,neuralPeakToPeakUv:span?span.hi-span.lo:null,
    config:state};
}

// Search only rigid translations, keeping the chosen cell, lead pair and
// current source fixed in their respective coordinate systems.
export function clearContactPose(world) {
  const {config,contacts}=world;
  const {poseLimitUm}=getCortexImplant(config.implant.deviceId);
  for(const distance of [25,50,75,100,150,200,300,450,600]){
    for(const axis of [0,1,2])for(const sign of [-1,1]){
      const shifted=p=>p.map((v,i)=>v+(axis===i?distance*sign:0));
      const translationUm=shifted(config.implant.translationUm);
      if(translationUm.some(v=>Math.abs(v)>poseLimitUm))continue;
      const moved=contacts.map(c=>({...c,positionUm:shifted(c.positionUm)}));
      if(placementReport({...world,contacts:moved}).supported)
        return {...config,implant:{...config.implant,translationUm}};
    }
  }
  return null;
}
