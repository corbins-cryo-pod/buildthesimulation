import test from 'node:test';
import assert from 'node:assert/strict';
import {angles,angleIndex,solveAngle,angleSummary,angleCsv} from '../src/lib/crystal-palace/research-angles.js';
import {normalizeSetup} from '../src/lib/crystal-palace/research-model.js';

test('one rotation has 72 unique orientations, a single seam and a stable largest margin',()=>{
  const setup=normalizeSetup();
  assert.equal(angles.length,72);
  for(const [i,a] of angles.entries()){
    assert.equal(angleIndex(a),i);
    assert.equal(angleIndex(a+360),i);
  }
  assert.equal(angleIndex(180),angleIndex(-180));
  const rows=angles.map(a=>solveAngle(setup,a));
  const summary=angleSummary(rows);
  assert.equal(summary.best.angle,-30);
  assert.equal(summary.eligible,72);
  assert.equal(summary.leads,7);
  assert.equal(summary.best.otherId,'A10');
  assert.deepEqual(rows.filter(r=>r.margin>0).map(r=>r.angle),[-50,-45,-40,-35,-30,-25,-20]);
  const lines=angleCsv(setup,rows).trim().split('\n');
  assert.equal(lines.length,73);
  assert.equal(lines[angleIndex(-30)+1].split(',')[7],'-30');
  assert.ok(lines.every(row=>row.split(',').length===13));
});

test('overlap samples stay in the export but never enter the rotation ranking',()=>{
  const setup=normalizeSetup({offset:20,drive:0});
  const rows=angles.map(a=>solveAngle(setup,a));
  const result=angleSummary(rows);
  assert.equal(result.leads,0);
  assert.equal(result.eligible,64);
  assert.equal(result.best.angle,0);
  assert.ok(rows.every(r=>r.otherId===''&&r.margin===0));
  const invalid=rows.find(r=>r.overlaps.length);
  assert.equal(angleSummary([invalid]).best,undefined);
  assert.ok(angleCsv(setup,[invalid]).includes(invalid.overlaps.join('|')));
  assert.throws(()=>solveAngle({...setup,design:'sieve'},15),/cuff/);
});
