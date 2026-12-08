import assert from 'node:assert/strict';
import {access,readFile} from 'node:fs/promises';
import test from 'node:test';
import {
  BNC_ELECTRONICS_NEXT_AUDIT as confirmed,
  BNC_ELECTRONICS_NEXT_UNRESOLVED as unresolved,
} from '../src/lib/crystal-palace/bnc-audit-electronics-next.js';

test('electronics follow-up accounts for the remaining 12 named register devices',async()=>{
  const ids=Object.keys({...confirmed,...unresolved}).sort();
  assert.equal(Object.keys(confirmed).length+Object.keys(unresolved).length,ids.length);
  assert.deepEqual(ids,['09-12','10-05','10-06','10-07','10-08','10-11','10-12','10-14','10-16','11-06','11-09','11-10']);
  const equipment=(await Promise.all(['09','10','11'].map(async zone=>
    JSON.parse(await readFile(new URL(`../src/data/equipment/zones/${zone}.json`,import.meta.url),'utf8'))))).flat();
  assert.ok(ids.every(id=>equipment.some(device=>device.id===id)));
  assert.ok(Object.isFrozen(confirmed)&&Object.isFrozen(unresolved));
  for(const row of Object.values(confirmed)){
    assert.ok(Object.isFrozen(row));
    assert.deepEqual(Object.keys(row),['status','source','note']);
    assert.equal(row.status,'verified-other','no standard BNC was verified in this pass');
    assert.equal(new URL(row.source).protocol,'https:');
  }
  for(const row of Object.values(unresolved)){
    assert.ok(Object.isFrozen(row));
    assert.deepEqual(Object.keys(row),['source','note']);
    if(row.source.startsWith('public/')) await access(new URL(`../${row.source}`,import.meta.url));
    else assert.equal(new URL(row.source).protocol,'https:');
  }
});

test('documented variations and non-instrument fixtures are not promoted into cable targets',()=>{
  assert.match(confirmed['10-06'].note,/fused AC power inlet/);
  assert.match(confirmed['10-07'].note,/9-pin D-sub RS-232.*MP-285A only/);
  assert.match(confirmed['10-08'].note,/absent from the D package.*separate meter/);
  assert.match(confirmed['10-16'].note,/VibroCheck cable as USB/);
  assert.match(confirmed['11-06'].note,/B7590A.*M6 mechanical mounting holes/);
  assert.match(confirmed['11-09'].note,/HD-BNC.*not the standard BNC plug/);
  assert.match(unresolved['10-05'].note,/exact rack variant/);
  assert.match(unresolved['10-11'].note,/separate DigiPins/);
  assert.match(unresolved['10-12'].note,/Six-well plate compatibility does not identify/);
});
