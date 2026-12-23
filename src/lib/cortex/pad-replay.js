import {createActiveResponse} from '../crystal-palace/fields/active-response.js';
import {runTrials} from '../crystal-palace/fields/engine.js';
import {population,parseSetup,timing} from '../crystal-palace/fields/selectivity-model.js';
import {sample} from '../crystal-palace/fields/verification/scope.js';
import {leadField,membraneDistanceUm} from './volume-conductor.js';
import {neuralSample} from './recording-electrode.js';

const frames = Math.round(timing.durationMs / timing.sampleMs);
const meshUm = 10;
const bytesPerFrameNode = Float32Array.BYTES_PER_ELEMENT + Float64Array.BYTES_PER_ELEMENT;
const maxReplayBytes = 64 * 1024 ** 2;
const clearance = 25;

// Geometry in the field viewer is local to each cell. The replay, recording
// lead and clicked compartments all use the same target-soma coordinates.
function worldNodes({cell,offset}) {
  const move = p => p.map((x,i) => x + offset[i]);
  return cell.nodes.map(n => ({
    ...n,centerUm:move(n.centerUm),startUm:move(n.startUm),endUm:move(n.endUm),
    pathUm:n.pathUm.map(move),
  }));
}

// Run the normal zero-current control and single trial with observers on the
// existing conditioned solvers. Search and refinement trials keep their small
// result format. The two rows emitted here are identical to runTrials('single').
export function runDetailedPadTrials(state,group,solvers,emit) {
  const bytes = group.reduce((sum,{cell}) => sum + cell.nodes.length * frames * bytesPerFrameNode, 0);
  const detail = [];
  const observed = new Map();
  for (const [id,solver] of solvers) {
    observed.set(id,{
      trial(options) {
        if (!options.amplitude || bytes > maxReplayBytes) return solver.trial(options);
        const entry = group[detail.length];
        const n = entry.cell.nodes.length;
        const membraneMv = new Float32Array(n * frames);
        const membraneCurrentNa = new Float64Array(n * frames);
        let count = 0;
        const response = solver.trial({...options,
          onMembraneSample(voltage,current) {
            const start = n * count++;
            membraneMv.set(voltage,start);
            membraneCurrentNa.set(current,start);
          },
        });
        detail.push({membraneMv,membraneCurrentNa,count});
        return response;
      },
    });
  }
  const [control,row] = runTrials(state,group,observed,state.dt,'single',emit);
  // Do not pad an interrupted response, or replay an invalid zero control.
  // The caller still has the original diagnostic rows and any failure reasons.
  if (!control.valid || !row || detail.length !== group.length || detail.some(d => d.count !== frames))
    return null;

  // The scope's somatic traces include t=0. The differential pad signal
  // starts after the first completed interval, so align all samples to that.
  const signals=retainedPadTrace(row,group);
  const cells=signals.cells.map((cell,i)=>({
    ...cell,nodes:worldNodes(group[i]),somaIndex:group[i].cell.focus,
    membraneMv:detail[i].membraneMv,membraneCurrentNa:detail[i].membraneCurrentNa,
  }));
  return {...signals,cells};
}

// A search or archived verification row retains the soma and pad signals,
// but has no per-compartment currents for a new extracellular lead.
export function retainedPadTrace(row,group) {
  const cells=group.map(({cell,offset},i)=>{
    const {somaMv,neuralUv,status,fired,apCrossingMs,firstLocalMs,reason}=row.cells[i];
    return {modelId:cell.info.modelId,offsetUm:[...offset],
      somaMv:Float32Array.from(somaMv.slice(1)),neuralUv:Float64Array.from(neuralUv),
      status,fired,apCrossingMs,firstLocalMs,reason};
  });
  const timeMs=Float64Array.from({length:frames},(_,i)=>(i+1)*timing.sampleMs);
  const {valid,issues,targetOnly,design,dtMs,sigmaSm,ampUa,neuralUv,senseUm,referenceUm,driveUm}=row;
  return {
    cells,timeMs,valid,issues,targetOnly,pads:row.pads??[2,12],design,dtMs,meshUm:row.meshUm??meshUm,
    sigmaSm,ampUa,senseUm,referenceUm,driveUm,sampleMs:timing.sampleMs,onsetMs:timing.onsetMs,
    drive:Float64Array.from(timeMs,(_,i)=>ampUa*sample(row.phases,i+1)),
    neuralUv:valid?Float64Array.from(neuralUv):null,
  };
}

// Standalone entry for a normalized active pad setup. The existing worker can
// instead call runDetailedPadTrials directly to reuse its solver cache.
export async function runPadReplay(state,progress=()=>{},readAsset) {
  const setup = parseSetup(state);
  for (const key of ['cell','other','count','spacing','angle','device','site','ref','x','y','z',
    'spin','tilt','sigma','amp','phase','target','dt','pattern','reverse']) {
    if (setup[key] !== state[key]) throw Error('Invalid active pad parameter: '+key);
  }
  progress({stage:'Loading fitted cells',progress:0});
  const group = await population(setup,readAsset,meshUm);
  const unique = new Map(group.map(({cell}) => [cell.info.id,cell]));
  const solvers = new Map();
  for (const [id,cell] of unique) {
    solvers.set(id,createActiveResponse(cell,{
      dtMs:setup.dt,settleMs:timing.settleMs,
      onProgress:f => progress({stage:'Conditioning '+id,progress:.8*(solvers.size+f)/unique.size}),
    }));
  }
  progress({stage:'Running control and pulse',progress:.8});
  const issues = [];
  const replay = runDetailedPadTrials(setup,group,solvers,row => issues.push(...row.issues));
  if (!replay) throw Error(issues.join(' ') || 'Incomplete pad replay.');
  progress({stage:'Replay ready',progress:1});
  return replay;
}

// Independent observation of the same membrane currents as the pads. This
// ideal tip uses the cortical line-source lead and a reference at infinity.
// It never moves a drive pad or changes the field applied to the cells.
export function movablePadLead(group,offsetUm,sigmaSm=.3) {
  if (!group?.length || !Array.isArray(offsetUm) || offsetUm.length !== 3 ||
      !offsetUm.every(Number.isFinite) || !Number.isFinite(sigmaSm) || sigmaSm <= 0)
    return {error:'Provide a fitted cell, three finite tip offsets and a positive conductivity.'};
  const site = {id:'Movable electrode',positionUm:[...offsetUm],offsetUm:[...offsetUm],
    sourceModel:'line',reference:'infinity',clearanceUm:Infinity};
  const nodes = group.map(entry => entry.nodes ?? worldNodes(entry));
  for (const cell of nodes) for (const n of cell) {
    if (n.kind !== 'junction')
      site.clearanceUm = Math.min(site.clearanceUm,membraneDistanceUm(site.positionUm,n));
  }
  if (site.clearanceUm < clearance)
    return {...site,error:'Leave at least 25 µm between the tip and every modeled membrane.'};
  const weights = nodes.map(cell => leadField(cell,[site],sigmaSm,site.sourceModel,clearance)[0]);
  return {...site,weights};
}

export function movablePadRecording(replay,offsetUm) {
  const {weights,...site} = movablePadLead(replay.cells,offsetUm,replay.sigmaSm);
  if (!weights || !replay.valid)
    return {...site,error:site.error ?? 'Resolve the trial before measuring a population signal.',neuralUv:null};
  const neuralUv = Float64Array.from(replay.timeMs,(_,k) =>
    replay.cells.reduce((sum,cell,i) =>
      sum + neuralSample(weights[i],cell.membraneCurrentNa,k*cell.nodes.length),0));
  return {...site,neuralUv};
}
