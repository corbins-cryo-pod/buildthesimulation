import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {runSearch,defaults} from '../src/lib/crystal-palace/validation/design.js';
import {axonIds,assetPath} from '../src/lib/crystal-palace/validation/propagation.js';
import {DEFAULT_CONFIG} from '../src/lib/microfabrication/model.js';
const [file='public/models/cortex/validation/design.json',step='.02']=process.argv.slice(2);
const models=axonIds.map(id=>JSON.parse(gunzipSync(readFileSync('public'+assetPath(id,20)))));
const recipe={schema:'microfabrication-1',stage:9,config:DEFAULT_CONFIG};
const result=runSearch(models,recipe,defaults,x=>{
  if(Math.round(90*x)%10===0)console.log('progress',Math.round(x*100));
},Number(step));
console.table(result.finalists.map(id=>result.rows.find(r=>r.id===id)).map(({id,pitch,opening,x,y,mode,margin,worst,weak,spill,command})=>({id,pitch,opening,x,y,mode,margin,worst,weak,spill,command})));
console.log(result.rows.length,result.rejected);
writeFileSync(file,JSON.stringify(result)+'\n');
