// Stress the two frozen layouts without reranking or fitting. ABC denotes
// the original specimens, in order of occupancy of the three fixed anchors.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {assetPath,axonIds,validateGeometry} from '../src/lib/crystal-palace/validation/propagation.js';
import {field,release} from '../src/lib/crystal-palace/validation/device.js';
import {commandsFor,contrast,designSchema,fixedCenter,makeCable,mixedPeak,modes,recipeFor,unitResponse}
  from '../src/lib/crystal-palace/validation/design.js';

const dir='public/models/cortex/validation/';
const study=JSON.parse(readFileSync(dir+'design.json','utf8'));
const {passiveStep,settings:{drive,dx}}=study;
assert.equal(study.schema,designSchema);
assert.deepEqual(study.patterns,modes);
assert.equal(study.settings.gap,10);
assert.equal(study.baselineId,'D001');
const gaps=[5,10,20,40],orders=['ABC','ACB','BAC','BCA','CAB','CBA'];
const cables=axonIds.map((id,i)=>{
  const model=validateGeometry(JSON.parse(gunzipSync(readFileSync('public'+assetPath(id,dx)))),id,dx);
  assert.deepEqual(study.sources[i],{id,hashes:model.sources});
  return makeCable(model);
});

function sensitivity(id){
  const row=study.rows.find(r=>r.id===id);
  const {sites}=release(recipeFor(study,row));
  const weights=commandsFor(row.mode);
  const margins=[],commands=[];
  for(const gap of gaps){
    // With uncoupled cells, each specimen / anchor response can be reused
    // across permutations. Channel commands keep their original meanings.
    const peaks=study.anchors.map((_,j)=>{
      const center=fixedCenter(study,row,[0,0],j);
      return cables.map(c=>{
        const basis=sites.map(s=>unitResponse(c,field(c.nodes,s,center,gap),passiveStep));
        return weights.map(w=>mixedPeak(basis,w)*drive);
      });
    });
    const results=orders.map(order=>contrast(weights.map((_,k)=>
      peaks.map((cells,j)=>cells['ABC'.indexOf(order[j])][k]))));
    if(gap===study.settings.gap){
      const first=results[0];
      assert.equal(first.command,row.command);
      assert.ok(Math.abs(first.margin-row.margin)<1e-9,'Original margin changed for '+id);
      first.peaks.forEach((v,k)=>v.forEach((x,j)=>assert.ok(Math.abs(x-row.peaks[k][j])<1e-9,
        'Original command response changed for '+id)));
    }
    margins.push(results.map(r=>r.margin));
    commands.push(results.map(r=>r.command));
  }
  return {id,margins,commands};
}

const designs=[study.baselineId,study.bestId].map(sensitivity);
const output={schema:'palace-design-sensitivity/1',specimens:axonIds,orders,gaps,drive,passiveStep,dx,designs};
writeFileSync(dir+'design-sensitivity.json',JSON.stringify(output)+'\n');
for(const design of designs){
  console.log(design.id,...orders);
  design.margins.forEach((row,j)=>console.log(gaps[j],...row.map(m=>m.toFixed(3))));
}
