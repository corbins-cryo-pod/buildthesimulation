import {foundryLayout,foundryView,supported,overlaps} from '../foundry/layout.js';

// Stops are camera bookmarks. All three paths share the same physical insert
// for each station, including the board nest at the start of the test bench.
export const assemblyPaths=[
  ['package','Package assembly',[
    ['04-07','Wafer dicing'], ['08-04','Flip-chip attachment'],
    ['08-01','Manual ball bonder'], ['08-06','Bond pull test'],
    ['08-08','Lid & seam welder'], ['08-09','Leak detector'],
    ['08-11','Route board'], ['08-12','Mount package'],
    ['09-03','Source measure unit'], ['01-01','Return to design']
  ]],
  ['bond','Bond & seal',[
    ['04-07','Wafer dicing'], ['08-04','Pick up package'],
    ['08-05','Optical die bonder'], ['08-02','Manual wedge bonder'],
    ['08-03','Automatic bonder'], ['08-06','Bond pull test'],
    ['08-07','Plasma activation'], ['08-08','Lid & seam welder'],
    ['08-09','Leak detector'], ['08-10','Encapsulation'],
    ['08-11','Route board'], ['08-12','Mount package']
  ]],
  ['bench','Electrical bench',[
    ['08-12','Pick up board'], ['09-03','Source measure unit'],
    ['09-02','Semiconductor analyzer'], ['09-04','Digital oscilloscope'],
    ['09-07','LCR meter'], ['09-08','Network analyzer'],
    ['09-09','Power supply'], ['09-10','Preamplifier'],
    ['09-11','Lock-in amplifier'], ['09-12','Test cell'],
    ['09-01','Potentiostat']
  ]]
];
export const assemblyIds=[...new Set(assemblyPaths.flatMap(([, , stops])=>stops.map(([id])=>id)))];
export const isAssembly=route=>assemblyPaths.some(([id])=>id===route?.id);

// Operator edges on the three approved benches. Coordinates in metres from
// palace centre, half width, half depth and yaw. Leave gaps at the lamp arms.
const mounts={
  // Cleanroom horseshoe. The first fixture has space for a separate die tray.
  '08-04':[-3.58946,-7.27144,.44,.235,.24957],
  '08-01':[-4.91789,-6.71534,.34,.24,.55089],
  '08-02':[-5.53953,-6.26030,.34,.24,.71157],
  '08-03':[-6.28140,-5.45619,.34,.24,.94000],
  '08-06':[-6.68140,-4.80640,.34,.24,1.09913],
  // Outer arc of the electronics desk, approaching from the seam welder.
  '08-09':[10.02199,-6.71635,.31,.23,2.14801],
  '08-10':[10.79492,-5.28227,.31,.23,1.97990],
  '08-11':[11.35327,-3.56737,.31,.23,1.79375],
  '08-12':[11.49928,-2.78060,.31,.23,1.71124],
  // Both sides of the sorting bench. The test cell sits next to its reader.
  '09-03':[9.63243,1.26236,.40,.24,3.01759],
  '09-02':[7.24341,.94443,.24,.22,3.01759],
  '09-04':[6.59840,.86404,.24,.22,3.01759],
  '09-07':[5.72052,1.68174,.24,.22,-.124],
  '09-08':[6.30599,1.75471,.24,.22,-.124],
  '09-09':[6.89146,1.82769,.24,.22,-.124],
  '09-10':[7.47693,1.90066,.24,.22,-.124],
  '09-11':[8.35017,2.00950,.24,.22,-.124],
  '09-12':[8.86371,2.09366,.245,.20,-.124],
  '09-01':[9.38964,2.15921,.245,.20,-.124]
};

// Clear the neighbouring aligner, table ends and equipment. Corrections
// follow the cabinet's local axes if the user moves it.
const offsets={'04-07':[.025,.16],'08-05':[-.03,0],'08-07':[0,.05],'08-08':[-.028,.016]};
function offset([x,z,w,d,yaw,top,base],[u,v,width=w,depth=d]){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return [x+u*c+v*s,z-u*s+v*c,width,depth,yaw,top,base];
}

// The drafting arm on 01-07 extends past the desk side but behind the CAD
// worktop. Use the two measured parts of the native mesh for this pair.
function obstructs(id,row,other,box){
  if(id!=='01-01'||other!=='01-07')return overlaps(row,box);
  const desk=offset(row,[0,0,.696,.353]);
  return overlaps(desk,offset(box,[-.155,0,.605,.326]))||
    overlaps(desk,offset(box,[.60,-.24,.16,.04]));
}

// A valid landing alone cannot detect a cabinet pushed through a partition.
// Check both its outline and diagonals against the installed Palace walls.
function crossesWall(nav,row){
  if(!nav?.blocksGrab)return false;
  const [,,w,d,,top,base]=row;
  const points=[[-w,d],[w,d],[w,-d],[-w,-d]].map(uv=>offset(row,uv));
  return points.some(([x,z],i)=>points.slice(i+1).some(([u,v])=>{
    const distance=Math.hypot(u-x,v-z);
    return nav.blocksGrab({x,y:(base+top)/2,z},{x:(u-x)/distance,y:0,z:(v-z)/distance},distance);
  }));
}

// Resolve the whole set before checking clearance. Some original housings
// occupy another insert's footprint until the path is activated. Restoring a
// blocked housing may in turn obstruct a neighbour, so propagate to stability.
const mounted=new WeakSet();
export function assemblyLayout(plan,nav){
  if(mounted.has(plan))return plan;
  const original=plan.revisedFootprints.stations;
  const stations={...original},pilotBlocked=new Set();
  const desk=foundryLayout(plan).revisedFootprints.stations['01-01'];
  for(const id of assemblyIds){
    if(!original[id]){pilotBlocked.add(id);continue;}
    const fixture=mounts[id];
    const row=fixture?[...fixture,1.64,.9]:id==='01-01'?desk:offset(original[id],offsets[id]);
    const fits=fixture?supported(plan,row):row[6]===0&&!plan.extensions.some(box=>overlaps(row,box));
    if(fits&&!crossesWall(nav,row))stations[id]=row;
    else pilotBlocked.add(id);
  }
  let changed;
  do{
    changed=false;
    for(const id of assemblyIds){
      if(pilotBlocked.has(id))continue;
      if(Object.entries(stations).some(([other,r])=>other!==id&&obstructs(id,stations[id],other,r))){
        pilotBlocked.add(id);
        stations[id]=original[id];
        changed=true;
      }
    }
  }while(changed);
  const result={...plan,pilotBlocked,revisedFootprints:{...plan.revisedFootprints,stations}};
  mounted.add(result);
  return result;
}

export function assemblyView(id,row){
  if(id==='01-01')return foundryView(id,row);
  if(mounts[id])return [0,.97,0,.253,.14];
  const d=row[3];
  return [0,d+.83,0,1.18,d-.06];
}
