import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {assetPath,axonIds} from '../src/lib/crystal-palace/validation/propagation.js';
import {validateDesign} from '../src/lib/crystal-palace/validation/design-active.js';

const [input,id,output,offsets]=process.argv.slice(2);
if(!input||!id||!output)throw Error('Usage: node scripts/palace-design-active.mjs study.json id output.json [posesJSON]');
const study=JSON.parse(readFileSync(input,'utf8'));
const row=(study.rows??study.candidates)?.find(candidate=>String(candidate.id)===id);
if(!row)throw Error('No such design in the study: '+id);
const poses=offsets?JSON.parse(offsets):[[0,0],[-5,0],[5,0],[0,-5],[0,5]];
const models=axonIds.map(sid=>{
  const url=new URL('../public'+assetPath(sid,study.settings.dx),import.meta.url);
  return JSON.parse(gunzipSync(readFileSync(url)));
});
let last=-1;
const report=validateDesign(models,study,row,poses,f=>{
  const tick=Math.floor(f*20);
  if(tick>last){last=tick;console.error(id,tick*5+'%');}
});
writeFileSync(output,JSON.stringify(report,null,2)+'\n');
for(const c of report.checks)console.log(c.pose,c.soma,c.path,c.outside,c.errors);
