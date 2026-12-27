import test from 'node:test';
import assert from 'node:assert/strict';
import {constructionRegister,constructionData,validateConstruction} from '../src/lib/crystal-palace/palace-construction.js';
import {withoutRetiredWorkstation} from '../src/lib/crystal-palace/table-layout.js';
const plan={tables:[{id:'table-1',row:[1.234567,-2],modules:[{stationId:'03-01'}]}]};
const register=constructionRegister(plan);
const tables=new Map([['table-1',plan.tables[0]]]),devices=new Map([['03-01',[]]]);
const row={id:'copy:vr-1',kind:'device',source:'03-01',x:2,y:.9,z:1,yaw:0};
const valid=d=>validateConstruction(d,register,tables,devices,15);
test('construction draft is compatible with furniture studio register and empty layouts',()=>{
  assert.equal(register,'table-1:03-01:1.2346:-2');
  assert.ok(valid(constructionData(register,[])));
  assert.ok(valid(constructionData(register,[row])));
  const data=constructionData(register,[row]);row.x=3;assert.equal(data.tables[0].x,2);
});
test('reject invalid object and geometry records',()=>{
  assert.equal(valid(constructionData(register,[row,row])),false);
  assert.equal(valid(constructionData(register,[{...row,source:'missing'}])),false);
  assert.equal(valid(constructionData(register,[{...row,y:-1}])),false);
  assert.equal(valid(constructionData(register,[{...row,x:100}])),false);
  assert.equal(valid(constructionData(register,[{...row,kind:'custom',spec:{shape:'curved'}}])),false);
});

test('old studio and VR drafts retain other placements and drop every internet desk',()=>{
  const desk={...row,id:'device:atrium-workstation',source:'atrium-workstation'};
  const old=constructionData(register,[desk,row,{...desk,id:'copy:vr-22',x:-7}]);
  for(const editableWorkstation of [true,undefined]){
    const restored=withoutRetiredWorkstation({...old,editableWorkstation});
    assert.ok(valid(restored));
    assert.deepEqual(restored.tables,[row]);
    assert.deepEqual(withoutRetiredWorkstation(restored),restored);
  }
  assert.equal(old.tables.length,3);
  assert.equal(valid(withoutRetiredWorkstation(constructionData(register,[desk,{...row,source:'unknown'}]))),false);
});
