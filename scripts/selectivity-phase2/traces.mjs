// Pair the original event times with display-only 100 µs voltage means.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Worker} from 'node:worker_threads';
import {gunzipSync,gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {calibrate,unscaled} from '../../src/lib/crystal-palace/fields/verification/calibration.js';

const [dir,measured,parallel='3']=process.argv.slice(2);
const jobs=Number(parallel);
assert(Number.isInteger(jobs)&&jobs>=1&&jobs<=8);
const study=JSON.parse(await readFile(dir+'/development.json'));
const controls=JSON.parse(await readFile(dir+'/hold-control.json'));
const windows=JSON.parse(gunzipSync(await readFile(measured)));
assert.deepEqual(calibrate(study.split,study.records),study.outcome);
const queue=new Map(),output=[];
const same=(x,y)=>x===y || (Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<1e-6);
for(const fold of study.outcome.folds){
  const donor=study.records.find(r=>r.cell===fold.cell);
  for(const s of donor.sweeps.filter(s=>s.valid)){
    const match=v=>v.cell===donor.cell && v.sweep===s.sweep;
    const win=windows.find(match),hold=controls.rows.find(match);
    assert(win && hold && win.sha256===donor.sha256 && win.donor===fold.donor);
    for(const k of ['start','rateHz','incrementPa','holdingPa','observedMs'])assert.equal(s[k],win[k]);
    assert.equal(hold.holdingPa,s.holdingPa);
    const row={cell:donor.cell,sweep:s.sweep,recordedMv:win.recordedMv,gain:fold.gain};
    output.push(row);
    if(!queue.has(s.holdingPa))queue.set(s.holdingPa,new Map());
    const steps=queue.get(s.holdingPa);
    for(const [name,inc,when] of [['originalMv',s.incrementPa,s.predictedMs[unscaled]],
      ['calibratedMv',s.incrementPa*fold.gain,s.predictedMs[fold.index]],['controlMv',0,hold.predictedMs]]){
      if(!steps.has(inc))steps.set(inc,[]);
      steps.get(inc).push(p=>{
        assert(same(p.predictedMs,when),'The integrated event changed.');
        row[name]=p.displayMv;
      });
    }
  }
}
assert.equal(output.length,windows.length);
const tasks=[...queue].sort((a,b)=>b[1].size-a[1].size);
let completed=0;
async function processTasks(){
  const w=new Worker(new URL('./replay.mjs',import.meta.url),{workerData:'display'});
  try{
    while(tasks.length){
      const [holdingPa,callbacks]=tasks.shift();
      const result=await new Promise((resolve,reject)=>{
        function fail(err){w.off('message',done);reject(err);}
        function done(value){w.off('error',fail);resolve(value);}
        w.once('message',done);w.once('error',fail);
        w.postMessage({holdingPa,steps:[...callbacks.keys()]});
      });
      const list=[...callbacks.values()];
      result.predictions.forEach((p,i)=>list[i].forEach(callback=>callback(p)));
      console.log('Matched',++completed,'of',queue.size,'holding currents');
    }
  }finally{await w.terminate();}
}
await Promise.all(Array.from({length:jobs},processTasks));
const data={schema:'bts.short-square-voltages/1',source:study.source,scope:'Display only. Use native-clock event times in development.json.',
  startMs:-20,binMs:.1,endMs:30,operator:'mean in left-closed right-open 0.1 ms intervals, rounded to 0.0001 mV',
  recordedCorrectionMv:-14,rows:output};
const bytes=gzipSync(JSON.stringify(data),{level:9});
const meta={name:'voltages.json.gz',bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
await writeFile(dir+'/'+meta.name,bytes);
await writeFile(dir+'/voltage-index.json',JSON.stringify(meta)+'\n');
