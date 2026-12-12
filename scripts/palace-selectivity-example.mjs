// Run from the repository root to regenerate the replay from the same solver as the worker.
import {readFile, writeFile} from 'node:fs/promises';
import {defaults,experiment,population,timing,outcome} from '../src/lib/crystal-palace/fields/selectivity-model.js';
import {createActiveResponse} from '../src/lib/crystal-palace/fields/active-response.js';

const cells=await population(defaults,p=>readFile('public'+p));
const solver=createActiveResponse(cells[0].cell,{dtMs:defaults.dt,settleMs:timing.settleMs});
const solvers=new Map([[defaults.cell,solver]]);
const rows=experiment(defaults,cells,solvers,'compare',r=>console.log(r.design.id,r.amp,outcome(r),r.cells.map(c=>c.somaPeakMv)));
for(const row of rows)for(const c of new Set(row.cells)){
  // Decimate plots only. All event times and peaks retain full solver precision.
  for(const key of ['timeMs','somaMv'])c[key]=Array.from(c[key]).filter((_,i)=>i%2===0).map(x=>+x.toFixed(3));
}
await writeFile('src/lib/crystal-palace/fields/selectivity-example.json',JSON.stringify({state:defaults,rows})+'\n');
