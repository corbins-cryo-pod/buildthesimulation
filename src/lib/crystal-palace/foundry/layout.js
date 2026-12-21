import {pilotLayout} from '../pilot/layout.js';
const ac=[['16-13','Cable rack'],['09-06','Waveform generator'],['09-05','Scope · device load']];
// The carrier returns to the original bench at the end of each path. The
// station ID remains the same, while stop IDs and targets remain distinct.
export const foundryPaths = [
  ['lift','Contact · lift-off',[
    ['01-01','Design & issue mask'], ['02-08','Coat & bake'],
    ['02-01','Contact aligner'], ['02-10','Develop openings'],
    ['03-01','Evaporate film'], ['04-06','Lift off'],
    ['05-02','Optical inspection'], ['05-07','Electrical test'],
    ['01-01','Return & compare'],...ac
  ]],
  ['etch','Maskless · etch',[
    ['01-01','Design & send file'], ['03-03','Sputter film'],
    ['02-08','Coat & bake'], ['02-03','Direct writer'],
    ['02-10','Develop openings'], ['04-01','Etch film'],
    ['04-05','Strip resist'], ['05-02','Optical inspection'],
    ['05-07','Electrical test'], ['01-01','Return & compare'],...ac
  ]]
];
export const foundryIds = [...new Set(foundryPaths.flatMap(([, , route])=>route.map(([id])=>id)))];
export const isFoundry = route=>foundryPaths.some(([id])=>id===route?.id);

// Bench models are smaller than some of their original housings. Use the
// operator edge of the existing horseshoe desk between the lamp arms.
const mounts={
  //       centre X,  centre Z,  half W, half D, yaw,     top,  base
  '02-08':[-5.2381, -6.4945, .36, .245, .62333, 1.62,.9],
  '05-02':[-6.5166, -5.1558, .58, .26, 1.01333, 1.68,.9],
  '05-07':[-7.1240, -3.4131, .58, .26, 1.40333, 1.68,.9],
};
// Shift the replacement desk past the neighboring drafting arm. Leave the
// aligner clear of the adjacent saw. These small offsets follow the source
// equipment's local axes and do not modify its saved room pose.
const offsets={'01-01':[.02,.11],'02-01':[.14,.08]};
function offsetRow(row,[u,v]){
  const [x,z,w,d,a,top,base]=row,c=Math.cos(a),s=Math.sin(a);
  return [x+c*u+s*v,z-s*u+c*v,w,d,a,Math.max(top,base+1.55),base];
}

export function supported(plan,[x,z,w,d,a]){
  const c=Math.cos(a),s=Math.sin(a);
  const corners=[[-w,d],[w,d],[w,-d],[-w,-d]].map(([u,v])=>[x+c*u+s*v,z-s*u+c*v]);
  if(!plan.supportsOutline(corners))return false;
  // Check the entire lamp arm, including the projecting shade.
  for(const table of plan.tables){
    for(const m of table.modules??[]){
      if(!m.lamp)continue;
      for(const t of [0,.12,.282]){
        const dx=m.lamp.x+m.front*t*Math.sin(m.yaw)-x;
        const dz=m.lamp.z+m.front*t*Math.cos(m.yaw)-z;
        if(Math.abs(dx*c-dz*s)<w+.12&&Math.abs(dx*s+dz*c)<d+.12)return false;
      }
    }
  }
  return true;
}

export function overlaps(p,q){
  if(p[6]>=q[5]||q[6]>=p[5])return false;
  const dx=q[0]-p[0],dz=q[1]-p[1];
  const c=Math.abs(Math.cos(p[4]-q[4])),s=Math.abs(Math.sin(p[4]-q[4]));
  const apart=(a,b)=>Math.abs(dx*Math.cos(a[4])-dz*Math.sin(a[4]))>=a[2]+c*b[2]+s*b[3]+.02||
    Math.abs(dx*Math.sin(a[4])+dz*Math.cos(a[4]))>=a[3]+s*b[2]+c*b[3]+.02;
  return !apart(p,q)&&!apart(q,p);
}

// Mount only while a Phase II path is active. Keep a blocked stop in the
// itinerary so later stop numbers survive furniture edits and URL restores.
const mounted=new WeakSet();
export function foundryLayout(plan){
  if(mounted.has(plan))return plan;
  const stations={...plan.revisedFootprints.stations},pilotBlocked=new Set();
  for(const [id,offset] of Object.entries(offsets)){
    if(stations[id])stations[id]=offsetRow(stations[id],offset);
  }
  for(const [id,row] of Object.entries(mounts)){
    if(!stations[id]||!supported(plan,row)||Object.entries(stations).some(([k,r])=>k!==id&&overlaps(row,r))){
      pilotBlocked.add(id);
      continue;
    }
    stations[id]=row.slice();
  }
  const signal=pilotLayout(plan);
  for(const [id] of ac){
    stations[id]=signal.revisedFootprints.stations[id];
    if(signal.pilotBlocked.has(id))pilotBlocked.add(id);
  }
  const out={...plan,pilotBlocked,revisedFootprints:{...plan.revisedFootprints,stations}};
  mounted.add(out);
  return out;
}

// Eye X/Z, target X/Y/Z in the instrument frame. The operator grip and
// auxiliary screens stay in the same view at seated and standing heights.
export function foundryView(id,[,,,d]){
  if(ac.some(([k])=>k===id))return undefined; // Phase I framing
  switch(id){
    case '01-01':return [0,1.10,0,1.16,.15];
    case '02-08':return [0,.93,0,.222,.15];
    case '05-02':
    case '05-07':return [0,.97,0,.29,.12];
    case '02-01':
    case '02-03':return [0,d+.80,0,1.18,d-.13];
    default:return [0,d+.78,0,1.16,d];
  }
}
