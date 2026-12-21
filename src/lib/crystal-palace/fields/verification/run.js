import {loadActiveModel} from '../../../cortex/model-library.js';
import {makeActiveMorphology} from '../../../cortex/active-morphology.js';
import {createActiveResponse} from '../active-response.js';
import {placement} from '../geometry.js';
import {fieldAt} from '../solve.js';
import {cortical,defaults,designFor,intersections,shifted,shifts} from '../selectivity-model.js';
import {protocol,settings} from './protocol.js';
import {compare,limits} from './compare.js';

const {model,device,timing,stimulus} = protocol;
const samples = timing.durationMs / timing.sampleMs;
const role = ['Target','Neighbor +X','Neighbor −X'];
const peak = a => Math.max(...a.map(Math.abs));
const zero = [0,0,0];

export function schedule(study) {
  const plan = [{meshUm:10,dtMs:.005,positions:study==='pulse'?[zero]:shifts}];
  if (study==='full') {
    for (const [meshUm,dtMs] of [[40,.005],[20,.005],[10,.0025],[10,.00125]])
      plan.push({meshUm,dtMs,positions:shifts});
  }
  return plan;
}

async function loadGroup(meshUm,read) {
  const info = cortical.find(c=>c.modelId===model.id);
  const raw = await loadActiveModel(model.id,meshUm,async path=>{
    if(path!==model.asset.replace('{meshUm}',meshUm)) throw Error('Unexpected model path.');
    let bytes;
    if(read) bytes=await read(path);
    else {
      const res=await fetch(path);
      if(!res.ok) throw Error('Could not load the '+meshUm+' µm cell ('+res.status+').');
      bytes=await res.arrayBuffer();
    }
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    const hex=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
    if(hex!==model.sha256[meshUm]) throw Error('Cell file changed. Check the source revision before replaying.');
    return bytes;
  });
  const {nodes,somaIndex,sourceCommit}=makeActiveMorphology({neuron:{modelId:model.id,
    segmentLengthUm:meshUm,rotationDeg:model.rotationDeg,somaUm:zero}});
  if(!model.source.endsWith('/'+sourceCommit)||raw.fit.conditions[0].celsius!==model.temperatureC ||
     nodes.length!==({10:176,20:118,40:84})[meshUm]) throw Error('Unexpected source, temperature or mesh.');
  const cell={info,nodes,focus:somaIndex};
  return model.offsetsUm.map(offset=>({cell,offset}));
}

// Lead field per membrane node, in µV/nA. The same world transform applies
// to the drive, both recording contacts and all three independent trials.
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
export function trial({state,group,solver,deltaUm,meshUm,dtMs,control,controlId},designDrive=designFor) {
  const pose=shifted(state,deltaUm), placed=placement(pose);
  if(placed.probe.model.revision!==device.revision||placed.site.samples.length!==device.padSamples)
    throw Error('Device geometry revision changed.');
  const sensor=placement({...pose,site:device.senseSite,ref:device.referenceSite});
  const overlap=intersections(group,placed);
  const design=designDrive(pose,group,stimulus.pattern);
  const ampUa=control?0:state.amp;
  const issues=overlap.length?['Probe intersects '+overlap.map(i=>role[i]).join(', ')+'.']:[];
  const cells=group.map((item,i)=>{
    const obs=observe(recordingLead(item,sensor,state.sigma),Math.round(timing.sampleMs/dtMs));
    const phases=design.phases.map(p=>({durationUs:p.durationUs,field:p.fields[i]}));
    const response=solver.trial({...timing,phases,amplitude:ampUa,onMembraneCurrent:obs.sample});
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
  const neuralUv=valid?cells[0].neuralUv.map((v,k)=>v+cells[1].neuralUv[k]+cells[2].neuralUv[k]):null;
  const targetOnly=valid&&!control?cells[0].fired&&!cells[1].fired&&!cells[2].fired:null;
  return {controlId,control,ampUa,sigmaSm:state.sigma,deltaUm,meshUm,dtMs,nodes:group[0].cell.nodes.length,
    driveUm:placed.site.center,senseUm:sensor.site.center,referenceUm:sensor.ref.center,
    cells,neuralUv,peakUv:valid?peak(neuralUv):null,maxResidualNa:Math.max(...cells.map(c=>c.maxResidualNa)),
    overlap,issues,valid,targetOnly};
}

export function summarize(rows,study) {
  const placements=rows.filter(r=>!r.control&&r.meshUm===10&&r.dtMs===.005);
  const crossings=placements.filter(r=>r.valid&&r.cells[0].fired).map(r=>r.cells[0].apCrossingMs);
  const comparisons=[];
  const matrix=[];
  if(study==='full')for(const [position,shift] of shifts.entries()){
    const index=(mesh,dt)=>rows.findIndex(r=>!r.control&&r.meshUm===mesh&&r.dtMs===dt&&r.deltaUm.every((d,k)=>d===shift[k]));
    const nominal=index(10,.005);
    const sequence=[index(40,.005),index(20,.005),nominal,index(10,.0025),index(10,.00125)];
    if(sequence.includes(-1))throw Error('Missing trial in refinement study.');
    matrix.push(sequence);
    for(let i=1;i<sequence.length;i++) {
      const coarse=sequence[i-1], fine=sequence[i];
      comparisons.push({position,kind:i<3?'mesh':'time',coarse,fine,...compare(rows[coarse],rows[fine])});
    }
  }
  return {matrix,positions:placements.length,invalid:placements.filter(r=>!r.valid).length,
    targetOnly:placements.filter(r=>r.targetOnly).length,
    latencyRangeMs:crossings.length?[Math.min(...crossings),Math.max(...crossings)]:null,
    comparisons,agreement:comparisons.length?comparisons.every(c=>c.pass):null};
}

export async function runStudy(input,{read,progress=()=>{}}={}) {
  const inputs=settings(input), plan=schedule(inputs.study), rows=[];
  const state={...defaults,device:device.id,site:device.driveSite,ref:device.returnSite,
    x:device.anchorUm[0],y:device.anchorUm[1],z:device.anchorUm[2],spin:device.spinDeg,tilt:device.tiltDeg,
    sigma:inputs.sigmaSm,amp:inputs.ampUa,phase:stimulus.phaseUs,pattern:stimulus.pattern,reverse:0};
  // Fractions are proportional to integrated node-steps, not guessed wall times.
  const cost=p=>({10:176,20:118,40:84})[p.meshUm]/p.dtMs;
  const total=plan.reduce((s,p)=>s+cost(p)*(timing.settleMs+(p.positions.length+1)*3*timing.durationMs),0);
  let done=0;
  for(const p of plan) {
    const {meshUm,dtMs,positions}=p;
    const label=meshUm+' µm / '+(dtMs*1000)+' µs';
    progress(done/total,'Loading cell · '+label);
    const group=await loadGroup(meshUm,read);
    const solver=createActiveResponse(group[0].cell,{dtMs,settleMs:timing.settleMs,
      onProgress:f=>progress((done+cost(p)*timing.settleMs*f)/total,'Conditioning · '+label)});
    done+=timing.settleMs*cost(p);
    const controlId=rows.length;
    for(const [j,deltaUm] of [zero,...positions].entries()){
      progress(done/total,(j===0?'Zero control':j===1?'Nominal':'Shift '+(j-1)+' of 6')+' · '+label);
      const row=trial({state,group,solver,deltaUm,meshUm,dtMs,control:j===0,controlId});
      rows.push(row);
      if(j===0&&!row.valid)throw Error('Control failed at '+label+'. '+row.issues.join(' '));
      done+=cost(p)*3*timing.durationMs;
    }
  }
  const summary=summarize(rows,inputs.study);
  progress(1,'Checks complete');
  return {protocol,inputs,status:rows.every(r=>r.valid)?'complete':'inconclusive',rows,summary};
}
