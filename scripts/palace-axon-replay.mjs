import {gzipSync,gunzipSync} from 'node:zlib';
import {readFileSync,writeFileSync} from 'node:fs';
import {axonIds,assetPath,simulateAxon,defaultProtocol} from '../src/lib/crystal-palace/validation/propagation.js';
import {DEFAULT_CONFIG} from '../src/lib/microfabrication/model.js';
const [specimen,dx=20,dt=.005]=process.argv.slice(2).map(Number);
const recipe={schema:'microfabrication-1',stage:9,config:DEFAULT_CONFIG};
for(const id of specimen?[specimen]:axonIds){
  const model=JSON.parse(gunzipSync(readFileSync('public'+assetPath(id,dx))));
  const result=simulateAxon(model,recipe,{...defaultProtocol,dx,dt});
  console.log(id,dx,dt,result.distance,result.cases.map(c=>[c.command,c.direction,c.speed,c.tips,c.unknownTips,c.readings.map(r=>r.status+':'+r.time).join('/')]));
  const folder='public/models/cortex/propagation/';
  writeFileSync(folder+'replay-'+id+'-'+dx+'-'+dt+'.json.gz',gzipSync(JSON.stringify(result),{level:9}));
}
