// Post hoc negative control. Keep the measured DC input and remove only
// the 3 ms increment. No voltage is fitted and this experiment cannot
// change the registered donor scores or exclude any trial.
import {readFile,writeFile} from 'node:fs/promises';
import {simulator} from './replay.mjs';
import {auditSplit} from '../../src/lib/crystal-palace/fields/verification/calibration.js';
import assert from 'node:assert/strict';
const [input,destination]=process.argv.slice(2);
const data=JSON.parse(await readFile(input));
const split=JSON.parse(await readFile(new URL('./split.json',import.meta.url)));
auditSplit(split,data.records);
const solve=await simulator(.005,true);
const rows=[],map=new Map();
for(const r of data.records){
  if(r.cell===split.sameCell.cell)continue;
  for(const s of r.sweeps.filter(v=>v.valid)){
    const key=s.holdingPa;
    if(!map.has(key)){
      const {predictions:[p],medianMv,baselineMv,driftMv,prePeakMv}=solve({holdingPa:key,steps:[0]});
      map.set(key,{predictedMs:p.predictedMs,medianMv,baselineMv,driftMv,prePeakMv,peakMv:Math.max(...p.somaMv)});
      console.log('Completed holding current',map.size);
    }
    const control=map.get(key);
    assert(Math.abs(control.medianMv-s.predictedBaselineMv)<1e-5,'Inconsistent conditioned baseline.');
    rows.push({donor:r.donor,cell:r.cell,sweep:s.sweep,holdingPa:key,...control});
  }
}
assert.equal(rows.length,data.outcome.calibrated.n);
const result={schema:'bts.hold-control/1',scope:'Post hoc model only. No measured sham is available.',
  stepPa:0,dtMs:.005,meshUm:10,conditionMs:120,eventWindowMs:[0,20],commands:map.size,rows};
await writeFile(destination,JSON.stringify(result)+'\n');
