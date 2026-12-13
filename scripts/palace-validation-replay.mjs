import fs from 'node:fs';
import {activeModelData as model} from '../src/lib/cortex/model-library.js';
import {runClamp,compare,sweeps,engine} from '../src/lib/crystal-palace/validation/experiment.js';
const files=process.argv.length>2?process.argv.slice(2).map(Number):sweeps;
for(const sweep of files){
  const dir='public/models/cortex/validation/';
  const p=JSON.parse(fs.readFileSync(dir+'sweep-'+sweep+'.json'));
  const branched=runClamp(model,p),soma=runClamp(model,p,true);
  const {sim,bio,native,nativeRmse,bioRmse}=compare(p,branched);
  console.log(sweep,'recorded/native/web',bio.count,native.count,sim.count, 'RMS web-native',nativeRmse,'masked RMS web-data',bioRmse);
  fs.writeFileSync(dir+'replay-'+sweep+'.json',JSON.stringify({engine,sweep,branched,soma})+'\n');
}
