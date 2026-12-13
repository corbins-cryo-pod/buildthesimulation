// Separate the effect of repositioning the soma to maintain clearance from
// the effect of replacing the stub. The same detector and timing apply here.
import {loadActiveModel} from '../src/lib/cortex/model-library.js';
import {createActiveCable,stepActiveCable} from '../src/lib/cortex/active-cable.js';
import {DEFAULT_CONFIG} from '../src/lib/microfabrication/model.js';
import {modelKey} from '../src/lib/crystal-palace/validation/experiment.js';
import {axonIds,assetPath,defaultProtocol,tracePath,runCommand,commands} from '../src/lib/crystal-palace/validation/propagation.js';
import {height} from '../src/lib/crystal-palace/validation/axon-view.js';
import {field,release} from '../src/lib/crystal-palace/validation/device.js';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const {sites}=release({schema:'microfabrication-1',stage:9,config:DEFAULT_CONFIG});
const {dx,dt,gap}=defaultProtocol,rows=[];
for(const [j,id] of axonIds.entries()){
  const model=await loadActiveModel(modelKey(id),dx,path=>readFileSync('public'+path));
  const nodes=model.variants[dx],path=tracePath(nodes),initial=createActiveCable(nodes,model.fit);
  const traced=JSON.parse(gunzipSync(readFileSync('public'+assetPath(id,dx))));
  const tracedHeight=height(traced.nodes,gap),stubHeight=height(nodes,gap);
  for(let k=0;k<Math.round(100/dt);k++)stepActiveCable(initial,dt);
  const row={id,stubHeight,tracedHeight};
  for(const [key,clearance] of [['sameGap',gap],['sameHeight',gap+tracedHeight-stubHeight]]){
    const pads=sites.slice(1,3).map(s=>field(nodes,s,sites[j+1],clearance));
    row[key]=commands.slice(0,4).map(cmd=>{
      const r=runCommand(initial,path,pads,defaultProtocol,cmd);
      return {command:cmd,status:r.readings[0].status,first:r.readings[0].time,peakMv:Math.max(...r.traces[0])};
    });
  }
  console.log(id,stubHeight,tracedHeight,row.sameGap.map(r=>r.status),row.sameHeight.map(r=>r.status));
  rows.push(row);
}
writeFileSync('public/models/cortex/propagation/height.json',JSON.stringify({protocol:defaultProtocol,rows},null,2)+'\n');
