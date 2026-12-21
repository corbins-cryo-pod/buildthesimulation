import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
import test from 'node:test';
import { nominalDiagnostics } from '../scripts/palace-nominal-diagnostics.mjs';

const replay = JSON.parse(gunzipSync(readFileSync(new URL('../public/simulations/neuron-selectivity/verification/baseline.json.gz',import.meta.url))));
const saved = JSON.parse(readFileSync(new URL('../src/lib/crystal-palace/fields/verification/nominal-diagnostics.json',import.meta.url)));

test('the nominal page table matches the saved solver record with unchanged failed comparisons',()=>{
  const diagnostics=nominalDiagnostics(replay);
  assert.deepEqual(diagnostics,saved);
  assert.equal(replay.summary.comparisons.filter(c=>c.position===0&&c.pass).length,0);
  assert.equal(diagnostics.pairs.length,4);
  for(const pair of diagnostics.pairs) {
    assert.equal(pair.coarseStatus,'ap');
    assert.equal(pair.fineStatus,'ap');
    assert.ok(Math.abs(pair.deltaApMs)>.1);
    assert.ok(pair.windows.every(w=>w.quietRmsMv<.001));
    const [pre,first,second,recovery]=pair.windows;
    assert.ok(pre.rmsMv<first.rmsMv&&first.rmsMv<second.rmsMv&&second.rmsMv<recovery.rmsMv);
    assert.ok(first.peakAtMs>=.2&&first.peakAtMs<.7);
  }
});
test('diagnostic refuses missing controls and different drive',()=>{
  assert.throws(()=>nominalDiagnostics({...replay,rows:replay.rows.filter(r=>!r.control)}),/missing nominal trial\/control/);
  assert.throws(()=>nominalDiagnostics({...replay,inputs:{...replay.inputs,ampUa:24}}),/pinned/);
});
