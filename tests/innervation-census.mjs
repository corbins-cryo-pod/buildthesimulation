import test from 'node:test';
import assert from 'node:assert/strict';
import {classify} from '../src/lib/innervation/census.js';

test('Every day-90 well has exactly one first exclusion or final pass',()=>{
 const run = {
  cfg:{out:false}, n:9,
  series:[], state: new Uint8Array(9*91),
  host:{contacts:[]}, death: new Uint8Array(9).fill(91)
 };
 run.death[0]=30;
 [0,1,2,3,4,4,5,5,6].forEach((level,i)=>run.state[91*i+90]=level);
 for(const [i,j] of [[4,1],[4,2],[5,2],[6,3],[7,4],[8,5],[0,6],[8,7]])
  run.host.contacts.push({i,j,assigned:true,copy:i!==6,day:65,ready:j===7?91:70});
 run.series[90]={alive:8,entry:7,near:6,linked:5,multiple:1,unique:3,uniqueCopy:2,isolated:1};
 const map = classify(run);
 assert.ok(map.agrees);
 assert.deepEqual(Array.from(map.index),[0,1,2,3,4,5,6,7,8]);
 assert.deepEqual(map.groups.map(g=>g.length),Array(9).fill(1));
 assert.equal(map.degree[8],1);
 run.series[90].alive--;
 assert.equal(classify(run).agrees,false);
});
