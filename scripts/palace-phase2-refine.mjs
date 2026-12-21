// Offline only. Run at repository root after generating the NEURON reference:
// node scripts/palace-phase2-refine.mjs <native-output-dir> <js-reference.json.gz> [jobs] [--extension]
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {gunzipSync,gzipSync} from 'node:zlib';
import {CHANNELS} from '../src/lib/cortex/active-channels.js';
import {createActiveCable,stepActiveCable} from '../src/lib/cortex/active-cable.js';
import {loadActiveModel} from '../src/lib/cortex/model-library.js';
import {makeActiveMorphology} from '../src/lib/cortex/active-morphology.js';
import {createActiveResponse} from '../src/lib/crystal-palace/fields/active-response.js';
import {placement} from '../src/lib/crystal-palace/fields/geometry.js';
import {cortical,defaults,designFor,shifted} from '../src/lib/crystal-palace/fields/selectivity-model.js';
import {recordingLead,trial} from '../src/lib/crystal-palace/fields/verification/run.js';
import {compare} from '../src/lib/crystal-palace/fields/verification/compare.js';
import {baseline,protocol,readSetup} from '../src/lib/crystal-palace/fields/verification/protocol.js';

const {device,model,stimulus,timing}=protocol;
const {shiftsUm}=protocol.design;
const state={...defaults,device:device.id,site:device.driveSite,ref:device.returnSite,
  x:device.anchorUm[0],y:device.anchorUm[1],z:device.anchorUm[2],spin:device.spinDeg,tilt:device.tiltDeg,
  sigma:baseline.sigmaSm,amp:baseline.ampUa,phase:stimulus.phaseUs,pattern:stimulus.pattern,reverse:0};
const resolution=[[10,.005],[10,.0025],[10,.00125],[10,.000625],
                  [5,.00125],[5,.000625],[2.5,.00125],[2.5,.000625]];
const gridSides=[16,32,64];
export const selectedShifts=[0,1,3,6].map(i=>shiftsUm[i]);
export const extension=[[10,.0003125],[10,.00015625],[1.25,.00125]]
  .map(([meshUm,dtMs])=>({meshUm,dtMs,gridSide:8}));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const json=bytes=>JSON.parse(gunzipSync(bytes));

export const schedule=[
  ...resolution.map(([meshUm,dtMs])=>({meshUm,dtMs,gridSide:8})),
  ...gridSides.map(gridSide=>({meshUm:10,dtMs:.005,gridSide}))
];

// Split every original square tile into equally weighted midpoint samples.
// The original 8×8 tile softening radius stays fixed, as do both sensor grids.
export function subdivide(pad,n) {
  if(pad.samples.length!==64||![8,...gridSides].includes(n))throw Error('Unexpected drive grid.');
  const ratio=n/8, {samples}=pad;
  const u=samples[1].p.map((x,i)=>x-samples[0].p[i]);
  const v=samples[8].p.map((x,i)=>x-samples[0].p[i]);
  if([u,v].some(a=>Math.abs(Math.hypot(...a)-1.5)>1e-9))throw Error('The 12 µm square pad changed.');
  const points=[];
  for(const {p,epsilon,weight} of samples){
    for(let j=0;j<ratio;j++)for(let k=0;k<ratio;k++){
      const du=(k+.5)/ratio-.5, dv=(j+.5)/ratio-.5;
      points.push({p:p.map((x,i)=>x+du*u[i]+dv*v[i]),epsilon,weight:weight/(ratio*ratio)});
    }
  }
  return points;
}

export function driveForGrid(pose,group,n) {
  const {site,ref}=placement(pose);
  if(ref||site.index!==0)throw Error('Expected pad 0 and a distant return.');
  const samples=subdivide(site,n);
  const field=group.map(item=>recordingLead(item,{samples},pose.sigma));
  return {phases:stimulus.signs.map(sign=>({durationUs:stimulus.phaseUs,
    fields:field.map(a=>a.map(value=>sign*value))}))};
}

// The public loader only exposes its validated mesh options. Attach the
// authenticated native export just for synchronous rigid-body transforms in
// this worker. Never leave it in the solver cache or change fitted parameters.
export function makeGroup(base,raw,meshUm) {
  if(![10,5,2.5,1.25].includes(meshUm))throw Error('Unsupported reference mesh.');
  for(const key of ['id','specimenId','sourceCommit','neuronVersion','fit',
     'sourceHashes','generatorSha256','geometryAdapterSha256'])assert.deepEqual(raw[key],base[key],key);
  const nodes=raw.variants[meshUm];
  if(!Array.isArray(nodes)||!nodes.length||nodes[0].kind!=='soma'||
      nodes.some((n,i)=>!Number.isInteger(n.parent)||n.parent>=i||n.parent<(i?0:-1)||
        (n.areaUm2>0&&n.kind!=='soma'&&!(n.lengthUm>0&&n.lengthUm<=meshUm+1e-6))))
    throw Error('Unexpected cell topology or segment length.');
  const info=cortical.find(c=>c.modelId===model.id);
  const original=base.variants;
  try {
    base.variants={...original,[meshUm]:nodes};
    const shape=makeActiveMorphology({neuron:{modelId:model.id,
      segmentLengthUm:meshUm,rotationDeg:model.rotationDeg,somaUm:[0,0,0]}});
    const cell={info,nodes:shape.nodes,focus:shape.somaIndex};
    return model.offsetsUm.map(offset=>({cell,offset}));
  } finally { base.variants=original; }
}

export async function readMesh(meshUm,dir) {
  const data=await readFile('public'+model.asset.replace('{meshUm}',10));
  assert.equal(sha(data),model.sha256[10],'Baseline mesh changed');
  const base=await loadActiveModel(model.id,10,()=>data);
  if(meshUm===10)return {group:makeGroup(base,base,10),digest:sha(data),fit:base.fit};
  const manifest=JSON.parse(await readFile(join(dir,meshUm===1.25?'summary-extension.json':'summary.json'),'utf8'));
  const bytes=await readFile(join(dir,'allen'+model.specimen+'-'+meshUm+'.json.gz'));
  const digest=sha(bytes);
  assert.equal(digest,manifest.meshes[meshUm].sha256,'Mesh does not match native reference');
  const group=makeGroup(base,json(bytes),meshUm);
  assert.equal(group[0].cell.nodes.length,manifest.meshes[meshUm].nodes);
  return {group,digest,fit:base.fit};
}

function verifyReplay(row,prior) {
  const expected=prior.find(r=>r.meshUm===row.meshUm&&r.dtMs===row.dtMs&&
    r.control===row.control&&r.deltaUm.every((v,i)=>v===row.deltaUm[i]));
  const check=compare(row,expected);
  if(!check.pass||check.maxErrorMv>1e-5||check.neuralRmsUv>1e-7||
     (check.maxTimingMs!==null&&check.maxTimingMs>1e-7))
    throw Error('Replay differs from published Phase 1 results. '+JSON.stringify(check));
}

export async function runBlock(index,dir,extend=false) {
  const {meshUm,dtMs,gridSide}=(extend?extension:schedule)[index];
  const shifts=extend?selectedShifts:shiftsUm;
  const {group,digest}=await readMesh(meshUm,dir);
  const {cell}=group[0];
  const solver=createActiveResponse(cell,{dtMs,settleMs:timing.settleMs,referenceStep:true});
  const replay=meshUm===10&&dtMs>=.00125&&gridSide===8;
  const drive=gridSide===8?designFor:(pose,items)=>driveForGrid(pose,items,gridSide);
  let prior;
  if(replay) {
    prior=json(await readFile('public/simulations/neuron-selectivity/verification/baseline.json.gz'));
    assert.deepEqual(readSetup(prior),baseline);
  }
  const rows=[];
  for(const [i,deltaUm] of [shifts[0],...shifts].entries()){
    const row=trial({state,group,solver,deltaUm,meshUm,dtMs,control:i===0,controlId:0},drive);
    if(!row.valid)throw Error('Invalid trial '+JSON.stringify({index,deltaUm,issues:row.issues}));
    if(replay)verifyReplay(row,prior.rows);
    rows.push({...row,gridSide});
  }
  return {rows,digest};
}

// One soma and the final membrane segment of the 60 µm axonal stub. Artificial
// changes start exactly at pulse onset, after an identical active history.
// Freezing every gate and calcium concentration holds the conductances and
// reversal potentials fixed at onset. It leaves only a linear driven cable.
export const diagnostics=[{meshUm:10,dtMs:.00125},{meshUm:2.5,dtMs:.000625}];
const modes=['active','noNaV','fixedGates'];
const phaseMs=stimulus.phaseUs/1000;
const offMs=timing.onsetMs+2*phaseMs;
export function endpoints(soma,stub,dtMs) {
  const off=Math.round(offMs/dtMs);
  if(soma.length!==Math.round(timing.durationMs/dtMs)+1||stub.length!==soma.length||
    !soma.every(Number.isFinite)||!stub.every(Number.isFinite))throw Error('Incomplete diagnostic trace.');
  function crossing(trace,level,start=1,down=false) {
    for(let i=start;i<trace.length;i++) {
      const a=trace[i-1],b=trace[i];
      if(down?a>=level&&b<level:a<level&&b>=level)
        return (i-1+(level-a)/(b-a))*dtMs;
    }
    return null;
  }
  let peak=0, post=off+1;
  for(let i=1;i<soma.length;i++){
    if(soma[i]>soma[peak])peak=i;
    if(i>off&&soma[i]>soma[post])post=i;
  }
  const zeroCrossingMs=crossing(soma,0);
  return {
    somaCrossingMs:crossing(soma,-25),zeroCrossingMs,
    recoveryMs:zeroCrossingMs===null?null:crossing(soma,-40,Math.ceil(zeroCrossingMs/dtMs),true),
    peakMv:soma[peak],peakMs:peak*dtMs,offsetMv:soma[off],
    postPeakMv:soma[post],postPeakMs:post*dtMs,postCrossingMs:crossing(soma,-25,off+1),
    postZeroCrossingMs:crossing(soma,0,off+1),stubCrossingMs:crossing(stub,-25),
    postStubCrossingMs:crossing(stub,-25,off+1)
  };
}

export async function diagnose(index,dir) {
  const {meshUm,dtMs}=diagnostics[index];
  const {group,fit,digest}=await readMesh(meshUm,dir);
  const {cell}=group[0], {nodes,focus}=cell;
  const tip=nodes.findLastIndex(n=>n.sectionId==='axon_stub[1]'&&n.areaUm2>0);
  if(tip<0||CHANNELS[0]!=='NaV')throw Error('Missing distal axon or unexpected channel order.');
  const initial=createActiveCable(nodes,fit);
  if(!initial.density[0].some(v=>v>0))throw Error('No NaV current to suppress.');
  const steps=ms=>Math.round(ms/dtMs), stride=steps(timing.sampleMs);
  for(let k=0;k<steps(timing.settleMs);k++)stepActiveCable(initial,dtMs);
  const traces=[];
  for(const [i,deltaUm] of [shiftsUm[0],shiftsUm[0],shiftsUm[6]].entries()) {
    const ampUa=i?baseline.ampUa:0;
    const {phases}=designFor(shifted(state,deltaUm),group,stimulus.pattern);
    const drive=phases.map(phase=>phase.fields[0].map(v=>ampUa*v));
    for(const mode of modes){
      const cable=structuredClone(initial);
      const soma=new Float64Array(steps(timing.durationMs)+1), stub=new Float64Array(soma.length);
      soma[0]=cable.voltageMv[focus]; stub[0]=cable.voltageMv[tip];
      let reset;
      for(let k=0;k<soma.length-1;k++){
        if(k===steps(timing.onsetMs)) {
          if(mode==='noNaV')cable.density[0].fill(0);
          if(mode==='fixedGates'){
            const states=[cable.sodium,cable.gates,cable.extraGates,cable.calciumMm]
              .filter(Boolean).map(a=>[a,a.slice()]);
            reset=()=>{for(const [a,frozen] of states)a.set(frozen);};
          }
        }
        const extracellularMv=k<steps(timing.onsetMs)||k>=steps(offMs)?undefined:
          drive[k<steps(timing.onsetMs+phaseMs)?0:1];
        stepActiveCable(cable,dtMs,{extracellularMv});
        reset?.();
        soma[k+1]=cable.voltageMv[focus];
        stub[k+1]=cable.voltageMv[tip];
      }
      const sample=a=>Array.from({length:steps(timing.durationMs)/stride+1},(_,i)=>Math.fround(a[i*stride]));
      traces.push({mode,meshUm,dtMs,deltaUm,ampUa,stubSegment:nodes[tip].id,
        ...endpoints(soma,stub,dtMs),somaMv:sample(soma),stubMv:sample(stub)});
    }
  }
  return {digest,traces};
}

export function assemble(blocks,diagnosticBlocks,extend=false) {
  const plan=extend?extension:schedule, shifts=extend?selectedShifts:shiftsUm;
  if(blocks.length!==plan.length)throw Error('Missing refinement blocks.');
  const rows=[],quadrature=[],meshes={};
  for(const [index,{meshUm,dtMs,gridSide}] of plan.entries()) {
    const part=blocks[index];
    if(!part||part.rows.length!==shifts.length+1)throw Error('A control and all scheduled placements are required.');
    const output=gridSide===8?rows:quadrature, controlId=output.length;
    meshes[meshUm]??=part.digest;
    assert.equal(meshes[meshUm],part.digest);
    for(const [i,row] of part.rows.entries()) {
      assert.deepEqual([row.meshUm,row.dtMs,row.gridSide,row.control,row.deltaUm,row.valid],
        [meshUm,dtMs,gridSide,i===0,shifts[Math.max(0,i-1)],true]);
      output.push({...row,controlId});
    }
  }
  if(extend)return {schema:'bts.selectivity-refinement-extension/1',protocol,inputs:baseline,meshes,
    schedule:plan,shiftsUm:shifts,rows};
  const diagnostic=[];
  for(const [index,{meshUm,dtMs}] of diagnostics.entries()){
    const {traces,digest}=diagnosticBlocks[index];
    assert.equal(digest,meshes[meshUm]);
    assert.equal(traces.length,9);
    for(const [i,t] of traces.entries()){
      assert.deepEqual([t.meshUm,t.dtMs,t.mode,t.ampUa,t.deltaUm],
        [meshUm,dtMs,modes[i%3],i<3?0:baseline.ampUa,shiftsUm[i<6?0:6]]);
      const row=rows.find(r=>r.meshUm===meshUm&&r.dtMs===dtMs&&r.ampUa===t.ampUa&&
        r.deltaUm.every((x,k)=>x===t.deltaUm[k]));
      const stop=t.mode==='active'?t.somaMv.length:Math.round(timing.onsetMs/timing.sampleMs)+1;
      assert.deepEqual(t.somaMv.slice(0,stop),row.cells[0].somaMv.slice(0,stop),'Unmatched active history');
      if(!t.ampUa)assert.equal(t.somaCrossingMs,null,'Nonquiet zero control');
      diagnostic.push(t);
    }
  }
  return {schema:'bts.selectivity-refinement/1',protocol,inputs:baseline,meshes,
    schedule,rows,quadrature,diagnostic,
    diagnosticRule:'Target only. At 0.2 ms, continue active dynamics, remove NaV conductance or fix gates and calcium. Post-drive crossings start strictly after 1.2 ms. Stub voltage is local to the final segment.',
    quadratureRule:'Fixed 8 × 8 softening radius for drive. Both sensor grids stay 8 × 8.'};
}

export async function runStudy(dir,jobs=2,extend=false) {
  if(!Number.isInteger(jobs)||jobs<1||jobs>8)throw Error('Use 1–8 workers.');
  const tasks=extend?extension:[...schedule,...diagnostics], blocks=[];
  const queue=tasks.map((_,i)=>i).sort((a,b)=>
    tasks[a].meshUm*tasks[a].dtMs-tasks[b].meshUm*tasks[b].dtMs);
  async function worker(){
    while(queue.length) {
      const index=queue.shift();
      const start=performance.now();
      const thread=new Worker(new URL(import.meta.url),{workerData:{task:'refine',index,dir,extend}});
      blocks[index]=await new Promise((resolve,reject)=>{
        thread.once('message',resolve);
        thread.once('error',reject);
        thread.once('exit',code=>reject(Error('Worker exited without reporting a block ('+code+').')));
      });
      console.log(tasks[index],Math.round((performance.now()-start)/1000)+' s');
    }
  }
  await Promise.all(Array.from({length:jobs},worker));
  return assemble(blocks.slice(0,schedule.length),blocks.slice(schedule.length),extend);
}

if(!isMainThread&&workerData?.task==='refine') {
  const {index,dir,extend}=workerData;
  parentPort.postMessage(index<schedule.length?await runBlock(index,dir,extend):await diagnose(index-schedule.length,dir));
} else if(process.argv[1]===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2),extend=args.at(-1)==='--extension';
  if(extend)args.pop();
  const [dir,output,jobs='2']=args;
  if(!dir||args.length>3||!output?.endsWith('.json.gz'))throw Error('Supply native directory, output.json.gz and optional worker count.');
  const record=await runStudy(dir,Number(jobs),extend);
  await writeFile(output,gzipSync(JSON.stringify(record),{level:9}));
  console.log(output,record.rows.length+' reference, '+(record.quadrature?.length??0)+' pad trials');
}
