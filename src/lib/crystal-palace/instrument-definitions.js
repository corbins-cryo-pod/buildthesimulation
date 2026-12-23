// The station number, never a route, model filename or current specimen, is
// the identity of an instrument. A different view cannot mint a second bench.
import programs from './instrument-packages.json' with {type:'json'};
import parts from './equipment-parts.json' with {type:'json'};
import masses from './equipment-masses.json' with {type:'json'};
import history from '../../data/equipment-model-history.json' with {type:'json'};
import {pilotItineraries} from './culture/routes.js';
import {foundryPaths} from './foundry/layout.js';
import {assemblyPaths} from './assembly/layout.js';
import {interfacePaths} from './interface/layout.js';
import {imagingPaths} from './imaging/layout.js';
import {reliabilityPaths} from './reliability/layout.js';

// Select only static members from the installed equipment export. Limits
// are metres above the station floor. Unlisted fixtures keep their own base.
const frames={
  '02-01':[.901,/^(stand_worktop|leg_|foot_|leveler_|caster_|shelf_|cross_member_)/,['stand_worktop','shelf_285','leg_RF']],
  '02-03':[.901,/^(chiller_|foot_stem_|leveling_foot_|rack|lower_fascia|lower_sill)/,['rack','chiller_shell','lower_fascia']],
  '02-10':[.887,/./,['base_plinth','worktop','door_panel_right']],
  '03-01':[.909,/^bench_/,['bench_1','bench_7']],
  '03-03':[.695,/^(Nominal_plinth_|Closed_lower_|Lower_|Console_solid_lower)/,['Nominal_plinth_1194x889','Closed_lower_access_panel']],
  '04-01':[.9,/^(Installed_leveling_|Static_|Main_|Lower_|Fixed_rear_vent|Closed_rear|Blank_rear)/,['Main_storage_front_door_closed','Lower_storage_front_door_closed']],
  '04-06':[.921,/^(Published_baseline_|Authored_width_|Dry_counter_FRONT_|Lower_|Inactive_front_|Toe_cover|Fixed_floor_|Dry_exhibit_level_|Closed_door_)/,['Published_baseline_authored_1828p8mm_body','Authored_width_deck_caps']]
};
const groups=[
  ['Phase I',pilotItineraries], ['Phase II',foundryPaths], ['Phase III',assemblyPaths],
  ['Phase IV',interfacePaths], ['Phase V',imagingPaths], ['Phase VI',reliabilityPaths]
];
const visits=new Map();
for(const [group,paths] of groups)for(const [key,title,stops] of paths){
  stops.forEach(([id,task],i)=>{
    if(!Object.hasOwn(programs,id))throw Error('Unknown station '+id+' in '+key);
    if(!visits.has(id))visits.set(id,[]);
    visits.get(id).push(Object.freeze({group,key,title,task,stop:i+1,total:stops.length,kind:'phase',
      href:'/simulations/crystal-palace/?route='+key+'&stop='+(i+1)}));
  });
}
export const stationIds=Object.freeze(Object.keys(programs).sort());
export const benchPrefix='palace.bench.v1.';
const definitions=new Map(stationIds.map(id=>{
  const routes=Object.freeze(visits.get(id)??[]);
  const source=history.assets[id];
  const [limit,select,required]=frames[id]??[];
  const chassis=required?Object.freeze({limit,select,required:Object.freeze(required)}):null;
  if(!source?.path.startsWith('public/')||!masses[id])throw Error('Incomplete station '+id);
  return [id,Object.freeze({
    id,original:source.path.slice(6),model:'/simulations/crystal-palace/working-models/'+id+'.glb.gz',
    package:programs[id],joints:parts[id]??{},mass:masses[id],key:benchPrefix+id,
    routes,chassis,assembly:chassis?'hybrid':routes.length?'phase':'installed'
  })];
}));

export function instrumentDefinition(id){return definitions.get(id);}
