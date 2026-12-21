import {readFile,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {baseline} from '../src/lib/crystal-palace/fields/verification/protocol.js';
import {runStudy} from '../src/lib/crystal-palace/fields/verification/run.js';

const result=await runStudy(baseline,{read:path=>readFile('public'+path),progress:(f,label)=>{
  if(!label.startsWith('Conditioning'))console.log(Math.round(100*f)+'%',label);
}});
console.table(result.rows.map(r=>({mesh:r.meshUm,step:r.dtMs,drive:r.ampUa,delta:r.deltaUm.join(','),
  cells:r.cells.map(c=>c.status).join(', '),crossing:r.cells[0].apCrossingMs,peakUv:r.peakUv,residual:r.maxResidualNa})));
console.table(result.summary.matrix.map(indices=>indices.map(i=>result.rows[i].targetOnly?'Target':result.rows[i].cells[0].status)));
console.log('Agreement',result.summary.comparisons.filter(c=>c.pass).length,'/',result.summary.comparisons.length);
if(result.status!=='complete')throw Error('Incomplete baseline. Review before publishing.');
await writeFile('public/simulations/neuron-selectivity/verification/baseline.json.gz',gzipSync(JSON.stringify(result)+'\n',{level:9}));
