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

import {createRotation} from '../src/lib/crystal-palace/research-rotation.js';
test('desk submits the setup to its worker, rejects stale results and applies only the chosen angle',t=>{
  const jobs=[],events=[],ui=new Map();
  const context={setTransform(){},fillRect(){},beginPath(){},arc(){},fill(){},stroke(){},lineTo(){},fillText(){}};
  const get=key=>{
    if(!ui.has(key))ui.set(key,{getContext:()=>context});
    return ui.get(key);
  };
  const old=globalThis.Worker;
  globalThis.Worker=class{
    constructor(){jobs.push(this);}
    postMessage(data){this.setup=data;}
    terminate(){this.cancelled=true;}
  };
  t.after(()=>{if(old)globalThis.Worker=old;else delete globalThis.Worker;});
  const controller=createRotation({host:{querySelector:get},dispatch:(...args)=>events.push(args),back:()=>{}});
  const first=normalizeSetup(),second=normalizeSetup({offset:2});
  controller.paint({result:{setup:first}});
  assert.deepEqual(jobs[0].setup,first);
  controller.paint({result:{setup:second}});
  assert.ok(jobs[0].cancelled);
  assert.deepEqual(jobs[1].setup,second);
  const rows=angles.map(angle=>({angle,target:2,other:1,otherId:'A10',margin:angle===-30?1:0,overlaps:[]}));
  jobs[0].onmessage({data:rows});
  assert.ok(get('[data-rr="best"]').disabled);
  jobs[1].onmessage({data:rows});
  assert.ok(jobs[1].cancelled);
  get('[data-rr="best"]').onclick();
  assert.equal(get('output').textContent,'-30°');
  assert.deepEqual(events,[]);
  get('[data-rr="apply"]').onclick();
  assert.deepEqual(events,[['set',{angle:-30}]]);
  controller.stop();
});
