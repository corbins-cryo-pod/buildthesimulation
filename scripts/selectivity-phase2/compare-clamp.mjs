// Matched, unaligned intracellular numerics. Neither solver reads biological outcomes.
// Usage: node scripts/selectivity-phase2/compare-clamp.mjs CLAMP_OUTPUT_DIR clamp.json
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {limits} from '../../src/lib/crystal-palace/fields/verification/compare.js';

const steps = [.005, .00125];
const grid = Array.from({length:1201}, (_,i)=>i*.025);
const commandHash = '622edb1ea2e155fb50472626024506bd9480026d712d93681a823b587ffdb180';
const assetHash = '457fe99ff57078c906244322f80468f36e1a05cd8d30cc7fdb5d6913d8f4a4de';
const sha = bytes=>createHash('sha256').update(bytes).digest('hex');
const validTime = t=>t===null || (Number.isFinite(t) && t>=0 && t<20);
const key = (id,dt)=>id+'@'+dt;

function index(record,commands,solver) {
  assert.equal(record.commandsSha256,commandHash,solver+' command list changed');
  assert.deepEqual(record.timeMs,grid,solver+' needs onset and 1200 samples on the 25 µs clock');
  assert.equal(record.rows.length,commands.length*steps.length,solver+' needs both dt values per command');
  const indexed = new Map();
  for(const row of record.rows){
    const command=commands.find(c=>c.id===row.id);
    assert.ok(command && steps.includes(row.dtMs),'Unknown command or step');
    for(const [k,v] of Object.entries(command))assert.equal(row[k],v,solver+' mismatched '+k);
    const id=key(row.id,row.dtMs);
    assert.ok(!indexed.has(id),'Duplicate '+solver+' row '+id);
    assert.ok(validTime(row.predictedMs),solver+' requires an event in [0,20) ms or explicit null');
    assert.ok(Array.isArray(row.somaMv) && row.somaMv.length===grid.length &&
      row.somaMv.every(Number.isFinite),solver+' requires complete finite soma traces');
    assert.equal(row.somaMv[0],row.baselineMv,solver+' baseline differs from onset');
    indexed.set(id,row);
  }
  return indexed;
}

export function difference(a,b) {
  const sameLabel=(a.predictedMs===null)===(b.predictedMs===null);
  const timingErrorMs=sameLabel && a.predictedMs!==null?Math.abs(a.predictedMs-b.predictedMs):null;
  const delta=a.somaMv.map((v,i)=>Math.abs(v-b.somaMv[i]));
  const maxMv=Math.max(...delta);
  const rmsMv=maxMv===0?0:maxMv*Math.sqrt(delta.reduce((s,d)=>s+(d/maxMv)**2,0)/delta.length);
  if(!Number.isFinite(rmsMv)||!Number.isFinite(maxMv))throw Error('Nonfinite soma error');
  // Allow only subtraction roundoff at the scale of the 30 ms recording.
  const pass=sameLabel && (timingErrorMs===null || timingErrorMs<=limits.eventTimeMs+30*Number.EPSILON)
    && rmsMv<=limits.voltageRmsMv && maxMv<=limits.voltageMaximumMv;
  return {sameLabel,timingErrorMs,rmsMv,maxMv,pass};
}

function summary(rows) {
  const times=rows.flatMap(r=>r.timingErrorMs===null?[]:[r.timingErrorMs]);
  return {total:rows.length,passed:rows.filter(r=>r.pass).length,
    labelsMatched:rows.filter(r=>r.sameLabel).length,pairedEvents:times.length,
    maxTimingErrorMs:times.length?Math.max(...times):null,
    maxRmsMv:Math.max(...rows.map(r=>r.rmsMv)),maxMv:Math.max(...rows.map(r=>r.maxMv))};
}

export function compareClamp(rawCommands,rawJs,rawNeuron) {
  assert.equal(sha(rawCommands),commandHash,'Frozen current commands changed');
  const {commands}=JSON.parse(rawCommands);
  const js=JSON.parse(gunzipSync(rawJs)), neuron=JSON.parse(gunzipSync(rawNeuron));
  for(const [k,v] of Object.entries({schema:'bts.intracellular-native/1',model:'allen-human-601927090/1',
    meshUm:10,temperatureC:34,assetSha256:assetHash,neuronVersion:'9.0.1',initialMv:-80,
    settleMs:100,preMs:20,stepMs:3,postMs:27,sampleMs:.025,eventWindowMs:[0,20],gain:1}))
    assert.deepEqual(neuron[k],v,'Native settings mismatch at '+k);
  const j=index(js,commands,'JavaScript'), n=index(neuron,commands,'NEURON');
  const rows=steps.flatMap(dtMs=>commands.map(c=>{
    const id=key(c.id,dtMs), a=j.get(id), b=n.get(id);
    return {...c,dtMs,jsMs:a.predictedMs,neuronMs:b.predictedMs,...difference(a,b)};
  }));
  const refine=(left,right)=>commands.map(c=>{
    const a=left.get(key(c.id,steps[0])),b=right.get(key(c.id,steps[1]));
    return {id:c.id,coarseMs:a.predictedMs,fineMs:b.predictedMs,...difference(a,b)};
  });
  // The two within-solver contrasts isolate time resolution. The third changes
  // both solver and step, directly checking the development replay against NEURON.
  const refinement={neuron:refine(n,n),js:refine(j,j),jsToFineNeuron:refine(j,n)};
  const {eventTimeMs,voltageRmsMv,voltageMaximumMv}=limits;
  return {schema:'bts.intracellular-clamp-comparison/1',model:neuron.model,meshUm:10,stepsMs:steps,
    sampleMs:.025,samples:grid.length,windowMs:[0,30],eventWindowMs:[0,20],
    neuronVersion:neuron.neuronVersion,commandsSha256:commandHash,
    jsSha256:sha(rawJs),neuronSha256:sha(rawNeuron),nativeGeneratorSha256:neuron.generatorSha256,
    limits:{eventTimeMs,voltageRmsMv,voltageMaximumMv},rows,refinement,
    summary:{crossSolver:summary(rows),byStep:steps.map(dtMs=>({dtMs,...summary(rows.filter(r=>r.dtMs===dtMs))})),
      refinement:Object.fromEntries(Object.entries(refinement).map(([k,v])=>[k,summary(v)]))}};
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [,,source,destination]=process.argv;
  if(!source || !destination)throw Error('Expected a clamp output directory and a JSON destination.');
  const result=compareClamp(...await Promise.all([
    readFile(new URL('./commands.json',import.meta.url)),readFile(join(source,'js-clamp.json.gz')),
    readFile(join(source,'clamp-reference.json.gz'))
  ]));
  await writeFile(destination,JSON.stringify(result)+'\n');
  console.log(JSON.stringify(result.summary,null,2));
}
