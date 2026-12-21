import {isReliability,reliabilityMounts} from '../reliability/layout.js';
import {imagingMounts,isImaging} from '../imaging/layout.js';
import {supported,overlaps} from '../foundry/layout.js';

// The permanent equipment IDs also identify their working inserts. A new
// itinerary changes the viewpoint only. Physical pickups live in the bench.
export const interfacePaths=[
  ['record','Neural recording',[
    ['10-11','MEA carrier dock'], ['10-09','Headstage'], ['10-10','Acquisition'],
    ['01-05','Signal analysis'], ['10-12','Multiwell array'], ['10-13','Shank array'],
    ['10-14','Bath phantom'], ['10-15','Pulse legends'], ['09-03','Retrieve board']
  ]],
  ['stage','Precision stage',[
    ['16-01','Isolation table'], ['16-02','Shield enclosure'], ['10-16','Phantom sectioner'],
    ['10-06','Tip former'], ['10-08','Tip bevel'], ['10-05','Stage microscope'],
    ['10-07','XYZ manipulator'], ['10-01','Input amplifier'], ['10-03','Low-noise amplifier'],
    ['10-04','Auxiliary amplifier'], ['10-02','Digitizer']
  ]],
  ['print','Pattern studio',[
    ['06-10','Design plate'], ['06-01','Two-photon writer'], ['06-02','Extrusion gantry'],
    ['06-03','Light projection'], ['06-04','Resin printer'], ['06-05','Aligned fibres'],
    ['06-06','Wire fibres'], ['06-11','Finish plate'], ['06-10','Inspect plate']
  ]],
  ['flow','Flow & compliance',[
    ['06-07','Flow controller'], ['06-08','Pressure manifold'],
    ['06-09','Syringe drive'], ['06-12','Microindentation']
  ]],
  ['service','Shared utilities',[
    ['16-15','Archive & lamp'], ['16-03','Precision bench'], ['16-06','Balance'],
    ['16-14','Service ports'], ['16-04','Supply ledger'], ['16-05','Tray fit'],
    ['16-09','Rotary table'], ['16-10','Cage comparator']
  ]],
  ['gallery','Replay gallery',[
    ['16-12','Replay archive'], ['16-07','Drift viewer'], ['16-08','Handle witness'],
    ['07-08','Rotor viewer'], ['07-09','Pulse replay'], ['07-10','Event viewer'],
    ['07-12','Curve viewer'], ['07-15','Orbit viewer']
  ]]
];

export const interfaceIds=[...new Set(interfacePaths.flatMap(([, , stops])=>stops.map(([id])=>id)))];
export const isInterface=r=>isReliability(r)||isImaging(r)||interfacePaths.some(([id])=>id===r?.id);
const kit=id=>id==='flow'?'print':id;

// Centre x, z in metres and yaw about the bench normal. These are removable
// tabletop kits. Only one kit occupies the benches at once. Include the flow
// fixtures on the print path so the same plate can travel between both rooms.
const mounts={
  ...imagingMounts,
  ...reliabilityMounts,
  record:{
    '10-11':[7.475708,1.950894,-0.124000],
    '10-09':[6.855424,1.873582,-0.124000],
    '10-10':[6.235140,1.796270,-0.124000],
    '01-05':[5.632172,1.580033,-0.124000],
    '10-12':[6.440848,0.794017,3.017593],
    '10-13':[7.233885,0.913016,3.017593],
    '10-14':[10.593253,2.339463,-0.124000],
    '10-15':[11.223564,2.362599,-0.124000],
    '09-03':[8.443841,2.066514,-0.124000],
  },
  stage:{
    '16-01':[12.649876,-6.490292,-1.075692],
    '16-02':[12.881413,-5.858629,-1.144923],
    '10-16':[13.137942,-5.243745,-1.214155],
    '10-06':[13.495565,-4.041728,-1.344472],
    '10-08':[13.643933,-3.252169,-1.427957],
    '10-05':[11.369778,-3.701966,1.806869],
    '10-07':[11.506744,-3.003392,1.733759],
    '10-01':[11.589046,-2.295867,1.660650],
    '10-03':[9.192887,1.137030,3.017593],
    '10-04':[7.343861,0.906568,3.017593],
    '10-02':[6.440848,0.794017,3.017593],
  },
  print:{
    '06-10':[-3.181588,-7.281238,0.165153],
    '06-01':[-3.891083,-7.105564,0.320294],
    '06-02':[-4.884794,-6.641806,0.553004],
    '06-03':[-5.475150,-6.210848,0.708145],
    '06-04':[-6.219659,-5.405715,0.940855],
    '06-05':[-6.603178,-4.783495,1.095996],
    '06-06':[-6.987886,-3.756591,1.328706],
    '06-11':[-7.107595,-3.035540,1.483847],
    '06-07':[-4.322720,12.126940,2.933289],
    '06-08':[-6.313383,11.461981,2.705233],
    '06-09':[-7.111180,11.043290,2.607494],
    '06-12':[-8.237175,10.257794,2.458560],
  },
  service:{
    '16-15':[-3.901348,-2.956567,-2.219361],
    '16-03':[-3.051272,-3.827370,-2.468594],
    '16-06':[-4.884794,-6.641806,0.553004],
    '16-14':[-5.475150,-6.210848,0.708145],
    '16-04':[-6.219659,-5.405715,0.940855],
    '16-05':[-6.603178,-4.783495,1.095996],
    '16-09':[-6.987886,-3.756591,1.328706],
    '16-10':[-7.107595,-3.035540,1.483847],
  },
  gallery:{
    '16-12':[2.322351,6.832070,3.318955],
    '16-07':[3.072286,6.725830,3.427573],
    '16-08':[3.730355,6.489130,3.528572],
    '07-08':[4.403700,6.158441,3.636158],
    '07-09':[4.969296,5.775651,3.734315],
    '07-10':[7.026179,8.080225,3.836275],
    '07-12':[6.446884,8.391406,3.757735],
    '07-15':[5.913514,8.756132,3.679196],
  },
};
// The same source meter is available on the packaging and recording benches.
export function interfaceView(id){
  return id==='09-03'?[0,.97,0,.253,.14]:[0,1.02,0,.26,.11];
}

// Reserve the central reach in front of a fixture for the two hands, plugs
// and opened drawers. A moved housing can obstruct this even with a clear top.
function handSpace([x,z,,depth,yaw]){
  const reach=depth+.18;
  return [x+reach*Math.sin(yaw),z+reach*Math.cos(yaw),.24,.18,yaw,1.60,.925];
}

const installed=new WeakMap();
export function interfaceLayout(plan,nav,routeId){
  const group=kit(routeId);
  if(installed.get(plan)===group)return plan;
  const source=plan.revisedFootprints.stations;
  const stations={...source},pilotBlocked=new Set();
  for(const [id,[x,z,yaw]] of Object.entries(mounts[group])){
    const [w,d,top]=id==='09-03'?[.40,.24,1.64]:[.30,.22,1.56];
    const row=[x,z,w,d,yaw,top,.90];
    if(source[id]&&supported(plan,row))stations[id]=row;
    else pilotBlocked.add(id);
  }
  // If an insert cannot be installed, its full-size housing remains. Resolve
  // neighbours again until no housing is obscured by a different insert.
  const active=Object.keys(mounts[group]);
  let changed;
  do{
    changed=false;
    for(const id of active){
      if(pilotBlocked.has(id))continue;
      const reach=handSpace(stations[id]);
      const blocked=Object.entries(stations).some(([key,r])=>
        id!==key&&(overlaps(stations[id],r)||overlaps(reach,r)));
      if(!blocked)continue;
      stations[id]=source[id];pilotBlocked.add(id);changed=true;
    }
  }while(changed);
  const out={...plan,pilotBlocked,revisedFootprints:{...plan.revisedFootprints,stations}};
  installed.set(out,group);
  return out;
}
