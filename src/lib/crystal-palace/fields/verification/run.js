import {loadActiveModel} from '../../../cortex/model-library.js';
import {makeActiveMorphology} from '../../../cortex/active-morphology.js';
import {createActiveResponse} from '../active-response.js';
import {trial} from '../evoked.js';
export {trial,recordingLead,observe} from '../evoked.js';
import {cortical,defaults,describeDesign,designFor,population,shifts} from '../selectivity-model.js';
import {protocol} from './protocol.js';
import {studyRequest} from './setup.js';
import {compare} from './compare.js';

const {model,device,timing,stimulus} = protocol;
const zero = [0,0,0];

export function schedule(study) {
  const plan = [{meshUm:10,dtMs:.005,positions:study==='pulse'?[zero]:shifts}];
  if (study==='full') {
    for (const [meshUm,dtMs] of [[40,.005],[20,.005],[10,.0025],[10,.00125]])
      plan.push({meshUm,dtMs,positions:shifts});
  }
  return plan;
}

// Fetch may decode gzip. Pin both representations of the same archived fit.
const decoded={
  10:'5b78fda8fc097d05a9f9e1f16c9f73b585f24a64f5a931fb7b07cb6f0f720df6',
  20:'9deaa35a127e7ccc4cadb4bd55bed62279c265830befe54fef10429157b4bd08',
  40:'3c1dae27966d8b9fdff9c8e7753b159413387d68d0e994c25b24bd1ff8522f4a'
};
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
    if(hex===decoded[meshUm])
      return new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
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

export function summarize(rows,study,cellCount=3) {
  const placements=rows.filter(r=>!r.control&&r.meshUm===10&&r.dtMs===rows[0].dtMs);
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
      comparisons.push({position,kind:i<3?'mesh':'time',coarse,fine,...compare(rows[coarse],rows[fine],cellCount)});
    }
  }
  return {matrix,positions:placements.length,invalid:placements.filter(r=>!r.valid).length,
    targetOnly:placements.filter(r=>r.targetOnly).length,
    latencyRangeMs:crossings.length?[Math.min(...crossings),Math.max(...crossings)]:null,
    comparisons,agreement:comparisons.length?comparisons.every(c=>c.pass):null};
}

export async function runStudy(input,{read,progress=()=>{},setup}={}) {
  const request=studyRequest(input,setup);
  const {inputs,protocol:spec}=request, plan=schedule(inputs.study), rows=[];
  const state=request.state??{...defaults,device:device.id,site:device.driveSite,ref:device.returnSite,
    x:device.anchorUm[0],y:device.anchorUm[1],z:device.anchorUm[2],spin:device.spinDeg,tilt:device.tiltDeg,
    sigma:inputs.sigmaSm,amp:inputs.ampUa,phase:stimulus.phaseUs,pattern:stimulus.pattern,reverse:0};
  if(inputs.study!=='full')plan[0].dtMs=state.dt;
  // Estimate progress in node-steps using the reference cell's mesh sizes.
  const cellCount=state.count+1,models=state.other==='copy'||state.other===state.cell?1:2;
  let nominal;
  const cost=p=>({10:176,20:118,40:84})[p.meshUm]/p.dtMs;
  const total=plan.reduce((s,p)=>s+cost(p)*(models*timing.settleMs+(p.positions.length+1)*cellCount*timing.durationMs),0);
  let done=0;
  for(const p of plan) {
    const {meshUm,dtMs,positions}=p;
    const label=meshUm+' µm / '+(dtMs*1000)+' µs';
    progress(done/total,'Loading cell · '+label);
    const group=request.state?await population(state,read,meshUm):await loadGroup(meshUm,read);
    // Steered currents are chosen once on the nominal mesh. Translate the
    // contacts and recompute fields on other meshes without optimizing again.
    if(request.state&&!nominal){
      if(state.target!==-1&&!group[0].cell.nodes[state.target]?.areaUm2)throw Error('Choose a valid target compartment.');
      nominal=designFor(state,group,state.pattern);
    }
    const solvers=new Map();
    for(const {cell} of group){
      if(solvers.has(cell.info.id))continue;
      solvers.set(cell.info.id,createActiveResponse(cell,{dtMs,settleMs:timing.settleMs,
        onProgress:f=>progress((done+cost(p)*timing.settleMs*f)/total,'Conditioning · '+label)}));
      done+=timing.settleMs*cost(p);
    }
    const controlId=rows.length;
    for(const [j,deltaUm] of [zero,...positions].entries()){
      progress(done/total,(j===0?'Zero control':j===1?'Nominal':'Shift '+(j-1)+' of 6')+' · '+label);
      const row=trial({state,group,solvers,deltaUm,meshUm,dtMs,control:j===0,controlId,recording:spec.device},
        nominal?()=>designFor(state,group,state.pattern,deltaUm,nominal,meshUm!==10):designFor);
      rows.push(row);
      if(j===0&&!row.valid)throw Error('Control failed at '+label+'. '+row.issues.join(' '));
      done+=cost(p)*cellCount*timing.durationMs;
    }
  }
  const summary=summarize(rows,inputs.study,cellCount);
  progress(1,'Checks complete');
  return {protocol:spec,inputs,...(request.state?{design:describeDesign(nominal)}:{}),status:rows.every(r=>r.valid)?'complete':'inconclusive',rows,summary};
}
