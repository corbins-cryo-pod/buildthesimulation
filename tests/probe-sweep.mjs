import assert from 'node:assert/strict';
import * as kit from '../public/simulations/foundry/probe-bench.js';
import {receipt} from '../public/simulations/foundry/probe-state.js';
import {fixture} from './helpers/palace-workbench.mjs';
const jobs=[],ctx={after:f=>jobs.unshift(f)};
const visited=new Set(),hosts=new Set();
let num=0;
for(const [xr,h] of [[false,1.62],[true,1.16],[true,1.62]]){
 const {room,step,hand,ray,covered}=fixture(ctx,xr,h);
 const c=hand(),event={clientX:90,clientY:82,pointerId:0,shiftKey:true};
 function down(name){
   if(xr)assert.ok(name.startsWith('Grip')?c.grip(name):c.tap(name),name);
   else{const r=ray(name);assert.ok(room.pointer('down',event,r),name);room.pointer('up',event,r);}
 }
 function move(dest){
   down('Grip · probe');
   if(xr){c.aim('Socket · '+dest);room.drop(c.k,false);}
   else down('Socket · '+dest);
   step(1);
 }
 function hit(id){down('Control · '+id);step(1);}
 for(const l of kit.lines){
   room.openProbe(kit,l.key);step(2);
   for(const [i,x] of l.steps.entries()){
     try{
       const key=[...covered].join(',');
       hosts.add(key);
       move('chuck');hit('lock');
       for(let j=0;j<(receipt(x)?1:xr?6-i%3:1+i%3);j++)hit('align');
       hit('run');step(10);
       const r=room.probeReport();
       assert.equal(r.completed,i+1);
       visited.add(l.key+'-'+i);num++;
       hit('lock');move('shelf');
       if(i+1<l.total)hit('next');
     }catch(e){console.log('FAILED',l.key,i,x.title,h,xr,[...covered],room.probeReport()?.tests.slice(-1),e.message);break;}
   }
   console.log('PROGRESS',num,xr,h,l.key,room.probeReport()?.completed,l.total);
 }
 while(jobs.length)jobs.shift()();
}
console.log('Coverage',visited.size,num,Array.from(hosts));
assert.equal(num,1038);
