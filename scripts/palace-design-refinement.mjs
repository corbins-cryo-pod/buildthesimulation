// Replay just the numerically unresolved cell/command in the secondary budget check.
// Retain the original spatial mesh and halve the active step, including conditioning.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {assetPath,axonIds,tracePath,runCommand} from '../src/lib/crystal-palace/validation/propagation.js';
import {designFields} from '../src/lib/crystal-palace/validation/design.js';
import {createActiveCable,stepActiveCable} from '../src/lib/cortex/active-cable.js';

const study=JSON.parse(readFileSync('public/models/cortex/validation/design.json'));
const row=study.rows.find(r=>r.id==='D001');
const settings={...study.settings,drive:40,dt:.0025};
const m=JSON.parse(gunzipSync(readFileSync('public'+assetPath(axonIds[2],settings.dx))));
const path=tracePath(m.nodes),c=createActiveCable(m.nodes,m.fit);
const pads=designFields(m,2,study,row,[0,0]);
for(let j=0;j<Math.round(100/settings.dt);j++)stepActiveCable(c,settings.dt);
const context={id:row.id,cell:m.specimenId,command:'11',settings};
try{
  const r=runCommand(c,path,pads,settings,context.command);
  console.log({...context,soma:r.readings[0],direction:r.direction,tips:r.tips,unknownTips:r.unknownTips});
}catch(error){
  if(!error.message.startsWith('Active solution left the supported voltage domain'))throw error;
  console.log({...context,status:'failed',reason:error.message});
}
