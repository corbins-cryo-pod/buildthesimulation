// Run from the repository root with Node >=22. No network access or downloaded
// code. Only the pinned public cell asset and derived current commands are read.
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {makeActiveMorphology} from '../../src/lib/cortex/active-morphology.js';
import {loadActiveModel} from '../../src/lib/cortex/model-library.js';
import {createActiveCable,stepActiveCable} from '../../src/lib/cortex/active-cable.js';
import {protocol} from '../../src/lib/crystal-palace/fields/verification/protocol.js';
import {gains,calibrate,auditSplit} from '../../src/lib/crystal-palace/fields/verification/calibration.js';

const hash=b=>createHash('sha256').update(b).digest('hex');
const dt=.005;
const path=name=>new URL(name,import.meta.url);
const splitDigest='3a3e12e23664ed3902dc83132dd45c281ff9718f3449d678842e7869869b8679';

export function firstResponse(v,step=dt,start=0) {
  if(!(step>0 && Number.isFinite(step)) || Math.abs((v.length-start-1)*step-30)>1e-7 ||
    !v.every(Number.isFinite))throw Error('Incomplete trial');
  for(let i=Math.max(1,start);i<v.length && (i-1-start)*step<20;i++){
    if(!(v[i-1]<-25 && v[i]>=-25)) continue;
    const t=(i-1-start+(-25-v[i-1])/(v[i]-v[i-1]))*step;
    if(t<0 || t>=20) continue;
    let up=false;
    for(let j=i;j<v.length;j++){
      if(!up && (j-start)*step>t+3+1e-9) break;
      if(!up && v[j]<-40) break;
      if(v[j]>=0)up=true;
      if(up && v[j]<-40)return t;
    }
  }
  return null;
}

export async function simulator(step=dt,trace=false) {
  if(![.005,.00125].includes(step))throw Error("Unsupported step.");
  const id=protocol.model.id;
  const model=await loadActiveModel(id,10,async p=>{
    const bytes=await readFile('public'+p);
    if(hash(bytes)!==protocol.model.sha256[10])throw Error('Cell source changed.');
    return bytes;
  });
  const {nodes,somaIndex}=makeActiveMorphology({neuron:{modelId:id,segmentLengthUm:10,
    rotationDeg:protocol.model.rotationDeg,somaUm:[0,0,0]}});
  if(nodes.length!==176||model.fit.conditions[0].celsius!==34)throw Error('Wrong fit');
  const options={injectionNa:new Float64Array(nodes.length)};
  return ({holdingPa,steps})=>{
    const c=createActiveCable(nodes,model.fit,{kv2TauGuard:model.kv2TauGuard!==false});
    options.injectionNa[somaIndex]=holdingPa/1000;
    // State is shared only for identical holding current. Preserve all evolving
    // quantities and the preceding voltage sample for a crossing exactly at 0.
    const pre=[];
    for(let k=0;k<120/step;k++){
      if(k>=100/step) pre.push(c.voltageMv[somaIndex]);
      stepActiveCable(c,step,options);
    }
    const driftMv=c.voltageMv[somaIndex]-pre[0];
    const prePeakMv=Math.max(...pre);
    const history=trace==="display"?pre.slice():null;
    pre.sort((a,b)=>a-b);
    const medianMv=(pre[pre.length/2-1]+pre[pre.length/2])/2;
    const save=[c.voltageMv,c.sodium,c.gates,c.extraGates,c.calciumMm,c.previous]
      .filter(Boolean).map(a=>[a,a.slice()]);
    const baselineMv=c.voltageMv[somaIndex];
    const predictions=steps.map(increment=>{
      for(const [a,b] of save)a.set(b);
      const v=new Float64Array(30/step+2);
      v[0]=c.previous[somaIndex];
      v[1]=c.voltageMv[somaIndex];
      for(let k=0;k<30/step;k++){
        options.injectionNa[somaIndex]=(holdingPa+(k<3/step?increment:0))/1000;
        stepActiveCable(c,step,options);
        v[k+2]=c.voltageMv[somaIndex];
      }
      const predictedMs=firstResponse(v,step,1);
      if(!trace)return predictedMs;
      if(history){
        const traceMv=history.concat(Array.from(v.subarray(1,v.length-1)));
        const stride=Math.round(.1/step);
        const displayMv=Array.from({length:500},(_,i)=>{
          let sum=0;
          for(let k=0;k<stride;k++)sum+=traceMv[i*stride+k];
          return Number((sum/stride).toFixed(4));
        });
        return {predictedMs,displayMv};
      }
      return {predictedMs,somaMv:Array.from({length:1201},(_,i)=>v[1+i*Math.round(.025/step)])};
    });
    return {holdingPa,baselineMv,medianMv,driftMv,prePeakMv,predictions};
  };
}

// Unknown amplifier metadata never enter the primary calibration. Calculate
// alternative command scenarios independently and keep them in their own field.
export function hypotheses(s) {
  if(s.valid)return [{mode:'measured',holdingPa:s.holdingPa}];
  if(!s.reason?.startsWith('Holding current ') || s.holdingPa!==null || !Array.isArray(s.eventsMs))return [];
  const cases=[{mode:'zero',holdingPa:0}];
  if(s.biasStatus==='unit conflict' && Number.isFinite(s.biasAsStored) && Math.abs(s.biasAsStored)<=2000)
    cases.push({mode:'assumePa',holdingPa:Number(s.biasAsStored.toFixed(5))});
  return cases;
}

async function replay(measurements,destination,jobs){
  const raw=await readFile(measurements), {lock,records}=JSON.parse(raw);
  const allocation=await readFile(path('./split.json')), split=JSON.parse(allocation);
  if(hash(allocation)!==splitDigest||lock!==splitDigest)throw Error('Allocation changed.');
  auditSplit(split,records);
  const sources=JSON.parse(await readFile(path('./sources.json')));
  const commands=new Map();
  for(const r of records) {
    if(r.sha256!==sources[r.cell]?.sha256 || r.fileId!==sources[r.cell]?.fileId)
      throw Error('Source file mismatch.');
    for(const s of r.sweeps) for(const {holdingPa} of hypotheses(s)) {
      if(!commands.has(holdingPa)) commands.set(holdingPa,new Set());
      for(const g of gains)commands.get(holdingPa).add(s.incrementPa*g);
    }
  }
  const tasks=[...commands].map(([holdingPa,set])=>({holdingPa,steps:[...set]}))
    .sort((a,b)=>b.steps.length-a.steps.length);
  if(!tasks.length || !Number.isSafeInteger(jobs) || jobs<1 || jobs>16)throw Error('Invalid replay plan.');
  const results=new Map();
  const start=Date.now();
  console.log(tasks.length,'holding currents and',tasks.reduce((sum,t)=>sum+t.steps.length,0),'distinct steps');
  async function run() {
    const worker=new Worker(new URL(import.meta.url));
    try {
      for(let task;(task=tasks.shift());){
        const result=await new Promise((resolve,reject)=>{
          const fail=e=>{worker.off('message',receive);reject(e);};
          const receive=r=>{worker.off('error',fail);resolve(r);};
          worker.once('error',fail);worker.once('message',receive);worker.postMessage(task);
        });
        results.set(task.holdingPa,{baselineMv:result.baselineMv,medianMv:result.medianMv,driftMv:result.driftMv,
          steps:new Map(task.steps.map((v,i)=>[v,result.predictions[i]]))});
        console.log(results.size,'of',commands.size,'at',((Date.now()-start)/1000).toFixed(1),'s');
      }
    } finally {await worker.terminate();}
  }
  await Promise.all(Array.from({length:Math.min(jobs,tasks.length)},run));
  for(const r of records)for(const s of r.sweeps)for(const {mode,holdingPa} of hypotheses(s)){
    const result=results.get(holdingPa);
    const prediction={predictedMs:gains.map(g=>result.steps.get(s.incrementPa*g)),
      predictedBaselineMv:result.medianMv,preStepEndpointMv:result.baselineMv,preStepDriftMv:result.driftMv};
    if(mode==='measured')Object.assign(s,prediction);
    else (s.scenarios??={})[mode]={holdingPa,...prediction};
  }
  const outcome=calibrate(split,records);
  const output={schema:'bts.intracellular-development/1',evidence:'Retrospective development only',
    source:'Allen Cell Types Database, Allen Institute for Brain Science',split,lock,sourceFeaturesSha256:hash(raw),
    model:protocol.model.id,assetSha256:protocol.model.sha256[10],gains,meshUm:10,dtMs:dt,
    settleMs:100,preMs:20,stepMs:3,postMs:27,eventWindowMs:[0,20],correctionMv:-14,
    records,outcome};
  await writeFile(destination,JSON.stringify(output)+'\n');
  console.log(outcome.original,outcome.calibrated,outcome.difference,outcome.final);
}

if(!isMainThread){
  const run=await simulator(dt,workerData==='display'?'display':false);
  parentPort.on('message',cmd=>parentPort.postMessage(run(cmd)));
} else if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const [, ,source,dest,parallel='3']=process.argv;
  if(!source||!dest)throw Error('Usage: node '+fileURLToPath(import.meta.url)+' measurements.json development.json [jobs]');
  await replay(source,dest,Number(parallel));
}
