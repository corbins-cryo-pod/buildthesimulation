import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runLinkedStudy} from '../src/lib/cortex/linked-study.js';
import {benchmarkCell, seriesObservations} from '../src/lib/cortex/bench.js';
import {resultBuffers} from '../src/lib/cortex/buffers.js';
import {validateInterfaceReplay} from '../src/lib/cortex/interface-replay-validation.js';

const read = path => readFile(new URL('../public'+path,import.meta.url));

// Exercise the real solvers and the same transferable payload the page uses.
// Exact voltages are covered by the solver-specific reference suites.
test('one pulse produces four synchronized, independently inspectable responses',async()=>{
  const output = await runLinkedStudy({amplitudeUa:10,contact:3},undefined,read);
  const study = structuredClone(output,{transfer:resultBuffers(output)});
  validateInterfaceReplay(study.shank);
  const rows = seriesObservations(study);
  const [point,group,shank,disk] = rows;
  for(const row of rows) {
    assert.equal(row.id,benchmarkCell);
    assert.equal(row.timeMs.length,201);
    assert.ok(row.somaMv.every(Number.isFinite));
    assert.ok(row.peakSomaMv>row.somaMv[0]);
    for(let i=0;i<row.timeMs.length;i++){
      assert.ok(Math.abs(row.timeMs[i]-point.timeMs[i])<1e-9);
      assert.ok(Math.abs(row.stimulus[i]-point.stimulus[i])<1e-9);
    }
  }
  assert.deepEqual(group.somaMv,point.somaMv);
  assert.deepEqual(group.contributionUv,point.neuralUv);
  assert.notDeepEqual(group.neuralUv,point.neuralUv);
  assert.equal(group.cohort.filter(c=>c.status==='excluded').length,2);
  assert.equal(shank.measured,'Pad 4');
  assert.ok(shank.neuralPeakToPeakUv>0);
  assert.notDeepEqual(disk.somaMv,point.somaMv);
  assert.equal(disk.neuralUv,null);
});
