import {test} from 'node:test';
import assert from 'node:assert/strict';
import {comparisonOptions,compareRecords} from '../src/lib/innervation/run-log.js';
const a={id:'merkel',recorded:'A',metrics:[{label:'Original',value:'0 / 128'},{label:'Refine 5',value:'36 / 128'}],settings:{seed:100,clock:0}};
const b={id:'merkel',recorded:'B',metrics:[{label:'Original',value:'0 / 128'},{label:'Other',value:0}],settings:{seed:101,clock:0}};
const c={...a,id:'growth'};
test('The log compares only distinct records from the same model and excludes duplicate pins',()=>{
  assert.equal(comparisonOptions([a],[a,c]).length,0);
  assert.deepEqual(comparisonOptions([a],[a,b,c]),[{pin:a,others:[b]}]);
  assert.deepEqual(comparisonOptions([a,b],[a,c]),[{pin:a,others:[b]},{pin:b,others:[a]}]);
  assert.throws(()=>compareRecords(a,c),/same experiment/);
});
test('Changing labels preserves absent measurements, real zeros and original denominators',()=>{
  const {metrics,edits}=compareRecords(a,b);
  assert.equal(metrics.length,3);
  assert.equal(metrics[0].changed,false);
  assert.equal(metrics[1].right,'—');
  assert.equal(metrics[2].right,'0');
  assert.equal(metrics[1].left,'36 / 128');
  assert.deepEqual(edits,[{label:'seed',left:'100',right:'101',changed:true}]);
});
