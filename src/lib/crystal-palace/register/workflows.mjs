// Build-only projection of the same stop lists, fit decisions and mounts used in VR.
import {itineraries} from '../culture/routes.js';
import {stationIds,instrumentDefinition} from '../instrument-definitions.js';
import {phaseFixtures} from '../foundry/probe-fixtures.js';
import {commandsFor} from '../instrument-probe.js';
import {lines} from '../../../../public/simulations/foundry/probe-catalog.js';
import {nativeStep} from '../../../../public/simulations/foundry/probe-native-map.js';
import {adapterName} from '../../../../public/simulations/foundry/probe-adapter.js';
import {drawerName} from '../../../../public/simulations/foundry/probe-drawer.js';

const stationUrl='/simulations/crystal-palace/?route=';
export function workflowIndex() {
  const byStation = new Map();
  function add(id,item) {
    if(!byStation.has(id)) byStation.set(id,[]);
    byStation.get(id).push(item);
  }
  for(const id of stationIds){
    for(const visit of instrumentDefinition(id).routes)add(id,visit);
  }
  for(const [key,title,stops] of itineraries){
      stops.forEach(([id,task],i)=>add(id,{
        group:'Tour',key,title,task,stop:i+1,total:stops.length,
        kind:'tour',href:stationUrl+key+'&stop='+(i+1)
      }));
  }
  for(const line of lines) {
    line.steps.forEach((step,i)=>{
      const info=nativeStep(step);
      const {id,kind,reason}=info;
      const mount=kind!=='fixture'?reason:phaseFixtures.has(id)?phaseFixtures.label(id):
        drawerName(id)||adapterName(id)||reason;
      add(id,{
        group:'Foundry',key:line.key,title:line.label,task:step.title,
        stop:i+1,total:line.steps.length,kind,mount,
        detail:kind==='record'?undefined:step.operation,
        ...(info.seat?{receiver:info.seat}:{}),
        ...(step.allowModelMotion===false&&kind==='fixture'?{restricted:true}:{}),
        // Open the saved work order. Jumping to an unfiled step would break custody.
        href:stationUrl+'probes&probe='+encodeURIComponent(line.key)
      });
    });
  }
  return byStation;
}

export function probeCommands(id,visits){
  if(!visits.some(v=>v.kind==='native'||(v.kind==='fixture'&&['09-02','10-13'].includes(id))))return [];
  return commandsFor(id).map(({phase,command})=>[phase,command]);
}
