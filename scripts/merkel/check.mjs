// Run with node scripts/merkel/check.mjs. Published references Q224–234 and
// Q241–247, plus the per-layout identity and denominator invariants below.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {branchesCSV, compare, designs, primary, receivers, resultsCSV, rules, schedules, visits} from '../../src/lib/merkel/compare.js';

const data = JSON.parse(readFileSync(new URL('../../src/lib/merkel/layouts.json', import.meta.url), 'utf8'));
const main = compare(data, primary);
assert.equal(main.planned, true);
assert.deepEqual([main.n, main.assigned, main.base, main.next, main.change], [128, 83, 15, 36, 16.40625]);
assert.deepEqual(main.counts, {both:14, gain:22, loss:1, neither:46, unassigned:45});
assert.deepEqual(['screen','all','intervals'].map(rule => compare(data, {...primary, rule}).next), [36,10,1]);
assert.equal(compare(data, {...primary, size:5, rule:'intervals'}).limits[1], -1);
assert.deepEqual([1,2,3,4,5].map(size => compare(data, {...primary, size}).next), [126, 116, 80, 36, 12]);
assert.deepEqual([1,2,3,4,5].map(size => compare(data, {...primary, size}).base), [126, 103, 54, 15, 0]);
assert.deepEqual(['plain100','local256'].map(arm => compare(data, {...primary, arm}).next), [41,36]);

let comparisons = 0;
function check(result) {
  const {n, assigned, base, next, settings:{size, mode}, rows, counts} = result;
  assert.equal(n, 128);
  assert.equal(rows.length, n);
  assert.equal(Object.values(counts).reduce((a,b) => a+b,0), n);
  assert.equal(next - base, counts.gain - counts.loss);
  assert.ok(assigned >= next && assigned >= base);
  const csv = resultsCSV(result).trim().split('\r\n');
  assert.equal(csv.length, n+1);
  for (const line of csv) assert.equal(line.split(',').length, csv[0].split(',').length);
  for (const [i, row] of rows.entries()) {
    assert.equal(row.seed, 1234501 + i);
    const {baseline:a, candidate:b} = row;
    assert.equal(!!a, !!b);
    if (!b) {
      assert.equal(row.outcome, 'unassigned');
      continue;
    }
    for (const record of [a,b]) {
      assert.equal(record.parents.length, size);
      assert.equal(record.chambers.length, size);
      assert.ok(record.exact >= 0 && record.exact <= 128);
      assert.ok(record.outside >= 0 && record.outside <= 128);
      if (mode === 'stream') {
        assert.equal(record.pass, record.streak === 16);
        assert.equal(a.physical, b.physical);
        assert.deepEqual(a.parents, b.parents);
        assert.deepEqual(a.chambers, b.chambers);
      }
    }
  }
  comparisons++;
}

for (const arm of Object.keys(designs)) {
  for (const policy of Object.keys(receivers).filter(name => name !== 'base')) {
    for (const size of [1,2,3,4,5]) {
      for (const rule of Object.keys(rules)) {
        check(compare(data, {...primary, arm, size, policy, rule}));
      }
    }
  }
  for (const clock of Object.keys(schedules)) check(compare(data, {...primary, arm, mode:'stream', clock}));
}
assert.equal(comparisons, 220);
assert.deepEqual(data.clocks.map(clock => {
  const r = compare(data, {...primary, mode:'stream', clock});
  return [r.base,r.next,r.physical];
}), [[7,38,76],[0,0,0],[0,4,9],[5,16,27],[7,28,49]]);

for (const layout of data.layouts) {
  const lines = branchesCSV(layout).trim().split('\r\n').slice(1);
  for (const arm of Object.keys(designs)) {
    const entries = visits(layout, arm);
    const ids = new Set(entries.map(e => e.id));
    assert.equal(lines.filter(line => line.split(',')[1] === arm).length, entries.length + 24 - ids.size);
    for (const {id,site,live,contacts} of entries) {
      assert.ok(id >= 0 && id < 24);
      assert.ok(site >= 0 && site < layout[arm].side ** 2);
      assert.ok(live >= 0 && contacts >= 0);
    }
  }
}
console.log('Verified 220 paired comparisons, the 128 matched branch maps and both CSV formats.');
