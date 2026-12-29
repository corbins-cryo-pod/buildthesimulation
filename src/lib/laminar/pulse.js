import { tree, settings } from './circuit.js';
import { compileCable, stepCable } from '../stimulation/membrane.js';
import { pulseAverage } from '../stimulation/experiment.js';

export function localCells(pop,pad) {
  const cells=[];
  for (const id of pop.near(pad.x,pad.y+125,pad.z,280)) {
    const x=pop.x[id]-pad.x, y=pop.y[id]-pad.y, z=pop.z[id]-pad.z;
    if (y>0 && y<=250 && x*x+z*z<=62500)
      cells.push({id,x,y,z,diameter:pop.diameter[id],inhibitory:pop.inhibitory[id]});
  }
  return cells;
}

// Only accept complete trees. The 25 µm guard, 250 µm cylinder and convex
// capsule bounds match the detailed finite-contact workflow. No extrapolation.
export function screen(field,cells,pulse) {
  const {amplitudeUa,phaseUs,gapUs}=pulse;
  const accepted=[], xyz=[], ids=[];
  for (const cell of cells) {
    const {id,x,y,z,diameter,inhibitory}=cell;
    const model=tree(inhibitory,diameter,id*2.39996323);
    let valid=true;
    for (const node of model.nodes) {
      const [a,b,c]=node.position;
      const r=Math.max(node.diameter,model.nodes[node.parent]?.diameter??0)/2;
      if (Math.hypot(x+a,z+c)+r>250 || y+b-r<25 || y+b+r>250) {valid=false; break;}
    }
    if (!valid) continue;
    accepted.push(model); ids.push(id);
    for (const {position:[a,b,c]} of model.nodes) xyz.push((x+a)*1e-6,-(z+c)*1e-6,(y+b)*1e-6);
  }
  const n=ids.length;
  if (!n) return {responses:[],invalid:[],ids,excluded:cells.length};
  const sampled=field.sampleUnitPotential(Float64Array.from(xyz));
  if (sampled.status.some(v=>v!==0)) throw Error('Unexpected out-of-domain compartment.');
  const cable=compileCable(accepted,settings,Float64Array.from(sampled.values,v=>v*1e-3));
  const blank=()=>new Float64Array(n).fill(-1);
  const state={extreme:new Uint8Array(n),firstSpike:blank(),firstNode:blank(),somaSpike:blank(),axonSpike:blank()};
  const waveform={phaseWidth:phaseUs,gap:gapUs,pulses:1,frequency:1,recoveryRatio:1};
  // pulseAverage starts at t=1. Exact rest is a fixed point before onset.
  for(let i=0;i<8/settings.dt;i++) {
    const t=i*settings.dt;
    stepCable(cable,-amplitudeUa*pulseAverage(1+t,settings.dt,waveform),t+settings.dt,state);
  }
  const invalid=[],responses=[];
  for (let i=0;i<n;i++) {
    if (state.extreme[i]) invalid.push(ids[i]);
    else if(state.somaSpike[i]>=0) responses.push({id:ids[i],ms:state.somaSpike[i]});
  }
  responses.sort((a,b)=>a.ms-b.ms);
  return {responses,invalid,ids,excluded:cells.length-n};
}
