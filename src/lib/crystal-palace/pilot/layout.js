// Phase I uses removable instruments on the operator edges of two existing,
// collision-backed tables. These poses never overwrite the furniture save,
// BNC register, native equipment poses or the fabrication survey routes.
const placements = {
  // Cleanroom horseshoe, between successive lamp envelopes.
  //                 X        Z      yaw    top (including opened lids)
  '16-11': [-7.1240, -3.4131, 1.40333, 1.32],
  '05-01': [-6.5166, -5.1558, 1.01333, 1.67],
  '05-06': [-5.2381, -6.4945,  .62333, 1.50],
  // Generator, loose leads, oscilloscope. Align the connectors in one
  // plane despite the different housing depths. ~45 cm centre spacing.
  '09-06': [ 5.6958, -5.8769, 2.48000, 1.52],
  '16-13': [ 5.3860, -6.2195, 2.48000, 1.52],
  '09-05': [ 4.9545, -6.3831, 2.48000, 1.52],
};

const sources = new WeakMap();
export const installedPlan = plan => sources.get(plan);

function outline([x,z,w,d,yaw]) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return [[-w,d],[w,d],[w,-d],[-w,-d]].map(([u,v])=>[x+u*c+v*s,z-u*s+v*c]);
}

// Separating axes for the two oriented rectangles. Allow a finger-width
// margin so e.g. a user's lamp stand cannot straddle a panel or cable dock.
function conflicts(a,b) {
  if(a[6]>=b[5]||b[6]>=a[5])return false;
  const dx=b[0]-a[0],dz=b[1]-a[1],c=Math.abs(Math.cos(a[4]-b[4])),s=Math.abs(Math.sin(a[4]-b[4]));
  const clear=(p,q)=>Math.abs(dx*Math.cos(p[4])-dz*Math.sin(p[4]))>=p[2]+q[2]*c+q[3]*s+.02||
    Math.abs(dx*Math.sin(p[4])+dz*Math.cos(p[4]))>=p[3]+q[2]*s+q[3]*c+.02;
  return !clear(a,b)&&!clear(b,a);
}

export function pilotLayout(plan) {
  if (sources.has(plan)) return plan;
  const stations={...plan.revisedFootprints.stations};
  const pilotBlocked=new Set();
  for(const [id,[x,z,yaw,top]] of Object.entries(placements)){
    const row=stations[id];
    if(!row){pilotBlocked.add(id);continue;}
    const next=[x,z,row[2],row[3],yaw,top,.9];
    if(!plan.supportsOutline(outline(next))||
       Object.entries(stations).some(([other,b])=>other!==id&&conflicts(next,b))){
      pilotBlocked.add(id);
      continue;
    }
    stations[id]=next;
  }
  // Never stretch a mounted cable back to a distant native room position
  // when a user has reconfigured one of the three supporting work surfaces.
  const circuit=['16-13','09-06','09-05'];
  if(circuit.some(id=>pilotBlocked.has(id))){
    for(const id of circuit){
      pilotBlocked.add(id);
      if(stations[id])stations[id]=plan.revisedFootprints.stations[id];
    }
  }
  const variant={...plan,pilotBlocked,revisedFootprints:{...plan.revisedFootprints,stations}};
  sources.set(variant,plan);
  return variant;
}
