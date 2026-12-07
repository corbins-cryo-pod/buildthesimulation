import test from 'node:test';
import assert from 'node:assert/strict';
import {createBenchField} from '../src/lib/crystal-palace/task-light-field.js';
import {makeFloorContactData} from '../src/lib/crystal-palace/floor-lighting.js';
const lamp={id:'one',x:0,y:1.3,z:0,dx:0,dy:-1,dz:0,power:3.4,range:2.8};
test('task cone stays fixed in world space and only updates after the lamp changes',()=>{
  const f=createBenchField();
  assert.ok(f.update([lamp])>0);
  assert.ok(f.sample(0,.7,0).energy>0);
  assert.equal(f.update([lamp]),0);
  assert.ok(f.update([{...lamp,x:3}])>0);
  assert.ok(f.sample(0,.7,0).energy<.001);
  assert.ok(f.sample(3,.7,0).energy>0);
  assert.ok(f.update([])>0);
  assert.ok(f.sample(3,.7,0).energy<.001);
});
test('multiple task cones contribute simultaneously and do not need a viewer position',()=>{
  const f=createBenchField(),two={...lamp,id:'two',x:5};
  f.update([lamp,two]);assert.equal(f.sourceCount,2);
  assert.ok(f.sample(0,.7,0).energy>0);assert.ok(f.sample(5,.7,0).energy>0);
  assert.equal(f.update([lamp,two]),0);
});
test('floor-contact bake tracks the actual supplied footprints and leaves empty floor bright',()=>{
  const a=makeFloorContactData({stations:{a:[0,0,.5,.5,0,1,0]}},128);
  const b=makeFloorContactData({stations:{a:[5,0,.5,.5,0,1,0]}},128);
  assert.ok(a[64+128*64]<255);assert.equal(b[64+128*64],255);
  assert.equal(a[0],255);assert.ok(b[84+128*64]<255);
});
