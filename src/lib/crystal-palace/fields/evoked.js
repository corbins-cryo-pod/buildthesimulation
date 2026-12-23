import {placement} from './geometry.js';
import {fieldAt} from './solve.js';
import {designFor,intersections,shifted} from './selectivity-model.js';
import {protocol} from './verification/protocol.js';
import {limits} from './verification/compare.js';

const {device,timing,stimulus}=protocol;
const samples=timing.durationMs/timing.sampleMs;
const peak=a=>Math.max(...a.map(Math.abs));

// Lead field per membrane node, in µV/nA. The same world transform applies
// to the drive, both recording contacts and each independent cell.
export function recordingLead({cell,offset},sensor,sigmaSm) {
  return Float64Array.from(cell.nodes,n=>fieldAt(
    n.centerUm.map((x,k)=>x+offset[k]),sensor.samples,sigmaSm,n.diameterUm/2
  )[0]);
}

export function observe(lead,stride) {
  if(!Number.isInteger(stride)||stride<1||!lead.length||!lead.every(Number.isFinite))
    throw Error('Invalid sampling interval or recording lead.');
  const trace=[];
  let maxResidualNa=0,steps=0;
  function sample(current,step) {
    if(current.length!==lead.length||step!==steps+1)throw Error('Incompatible current vector or time base.');
    steps=step;
    let residual=0, v=0;
    const emit=step%stride===0;
    for(let i=0;i<current.length;i++){
      residual+=current[i];
      if(emit)v+=current[i]*lead[i];
    }
    if(!Number.isFinite(residual)||!Number.isFinite(v))throw Error('Nonfinite recording.');
    maxResidualNa=Math.max(maxResidualNa,Math.abs(residual));
    if(emit)trace.push(v);
  }
  return {sample,trace,get maxResidualNa(){return maxResidualNa;}};
}

// Offline refinement changes only the drive integration rule. It reuses the
// same detector, contact poses, current observer and control checks.
export function trial({state,group,solver,solvers,deltaUm,meshUm,dtMs,control,controlId,recording=device,leadCache},designDrive=designFor) {
  const pose=shifted(state,deltaUm), placed=placement(pose);
  if(placed.probe.model.revision!==recording.revision||placed.site.samples.length!==recording.padSamples)
    throw Error('Device geometry revision changed.');
  const sensor=placement({...pose,site:recording.senseSite,ref:recording.referenceSite});
  // The caller owns a cache for just one population and mesh. Pulse
  // amplitudes, return weights and integration steps do not affect the lead.
  const key=[pose.device,pose.x,pose.y,pose.z,pose.spin,pose.tilt,pose.sigma,
    recording.senseSite,recording.referenceSite].join('/');
  let leads=leadCache?.get(key);
  if(!leads){
    leads=group.map(item=>recordingLead(item,sensor,state.sigma));
    leadCache?.set(key,leads);
  }
  const overlap=intersections(group,placed);
  const design=designDrive(pose,group,stimulus.pattern);
  const ampUa=control?0:state.amp;
  const role=group.map((_,i)=>recording===device?['Target','Neighbor +X','Neighbor −X'][i]:i?'Neighbor '+i:'Target');
  const issues=overlap.length?['Probe intersects '+overlap.map(i=>role[i]).join(', ')+'.']:[];
  const cells=group.map((item,i)=>{
    const obs=observe(leads[i],Math.round(timing.sampleMs/dtMs));
    const phases=design.phases.map(p=>({durationUs:p.durationUs,field:p.fields[i]}));
    const response=(solvers?.get(item.cell.info.id)??solver).trial({...timing,phases,amplitude:ampUa,onMembraneCurrent:obs.sample});
    if(response.fired===null||obs.trace.length!==samples||response.durationMs!==timing.durationMs)
      issues.push(role[i]+' — '+(response.reason??'incomplete trial.'));
    if(control&&response.status!=='quiet')issues.push(role[i]+' did not stay quiet at zero current.');
    if(obs.maxResidualNa>limits.currentResidualNa)issues.push(role[i]+' exceeded the current balance limit.');
    return {...response,timeMs:Array.from(response.timeMs),somaMv:Array.from(response.somaMv),
      phasePotentialMv:phases.map(p=>p.field[item.cell.focus]*ampUa),
      neuralUv:obs.trace,maxResidualNa:obs.maxResidualNa};
  });
  const valid=issues.length===0;
  // Never pad a failed solve or include its partial signal in a population sum.
  const neuralUv=valid?cells[0].neuralUv.map((v,k)=>cells.reduce((sum,c)=>sum+c.neuralUv[k],0)):null;
  const targetOnly=valid&&!control?cells[0].fired&&!cells.slice(1).some(c=>c.fired):null;
  const waveform=recording===device?{}:{
    pads:[recording.senseSite,recording.referenceSite],
    phases:design.phases.map(p=>({durationUs:p.durationUs,weight:p.weights[0]}))
  };
  return {...waveform,controlId,control,ampUa,sigmaSm:state.sigma,deltaUm,meshUm,dtMs,nodes:group[0].cell.nodes.length,
    driveUm:placed.site.center,senseUm:sensor.site.center,referenceUm:sensor.ref.center,
    cells,neuralUv,peakUv:valid?peak(neuralUv):null,maxResidualNa:Math.max(...cells.map(c=>c.maxResidualNa)),
    overlap,issues,valid,targetOnly};
}
