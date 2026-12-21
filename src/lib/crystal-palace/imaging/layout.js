// Routes keep the instrument register's permanent IDs. Sequence the controls
// in physical working order, including reconstruction beside the FIB-SEM.
export const imagingPaths=[
  ['optics','Optical bench',[
    ['11-06','Optical breadboard'], ['11-01','LED driver'],
    ['11-02','Laser module'], ['11-03','Pulse generator'],
    ['11-07','Fibre excitation'], ['11-05','Power meter'],
    ['11-04','Photometry console'], ['11-09','Holographic optics'],
    ['11-08','High-speed camera'], ['11-10','MicroLED array']
  ]],
  ['micro','Light microscopy',[
    ['12-01','Stereo microscope'], ['12-02','Inverted microscope'],
    ['12-03','Scanning confocal'], ['12-04','STED microscope'],
    ['12-05','Spinning disk'], ['12-06','Two-photon scope'],
    ['12-07','Light sheet'], ['12-08','Lattice light sheet'],
    ['12-09','Structured illumination'], ['12-10','Slide scanner'],
    ['12-11','Microdissection']
  ]],
  ['volume','Volume imaging',[
    ['13-01','Field-emission SEM'], ['13-02','FIB-SEM'],
    ['01-04','Volume reconstruction'], ['13-03','Plasma FIB-SEM'],
    ['13-04','Serial block face'], ['13-05','TEM'],
    ['13-06','Cryo-TEM'], ['13-15','Micro-CT'],
    ['13-07','Ultramicrotome'], ['13-08','High-pressure freezer'],
    ['13-09','Freeze substitution'], ['13-10','Vacuum coater'],
    ['13-11','Critical-point dryer'], ['13-12','Glow discharge'],
    ['13-13','Cryostat'], ['13-14','Rotary microtome']
  ]],
  ['archive','Image archive',[
    ['01-06','Data archive'], ['01-03','GPU visualization'],
    ['01-02','Multiphysics console']
  ]]
];

export const imagingIds=imagingPaths.flatMap(([, , stops])=>stops.map(([id])=>id));
export const isImaging=r=>imagingPaths.some(([id])=>id===r?.id);

// Metres in approved palace coordinates, +Z toward the aisle after yaw.
// These inserts use existing table tops. Each group mounts independently
// to preserve the original room when the operator leaves a work route.
export const imagingMounts={
  optics:{
    '11-06':[11.064072,-4.664090,1.908946],
    '11-01':[11.269119,-4.014107,1.841529],
    '11-02':[11.425733,-3.351779,1.770436],
    '11-03':[11.539009,-2.680650,1.699450],
    '11-07':[10.523087,-1.858720,0.019264],
    '11-05':[9.320118,-5.052475,-1.117288],
    '11-04':[8.964875,-5.705515,-1.029198],
    '11-09':[8.551345,-6.325402,-0.935088],
    '11-08':[5.622168,-5.991241,2.457931],
    '11-10':[5.031538,-6.411578,2.585604],
  },
  micro:{
    '12-01':[2.314537,6.878735,-2.965902],
    '12-02':[3.003829,6.720781,-2.863965],
    '12-03':[3.673111,6.493279,-2.763151],
    '12-04':[4.315592,6.197789,-2.661215],
    '12-05':[4.925030,5.839169,-2.559276],
    '12-06':[10.373683,5.362502,1.104185],
    '12-07':[9.989434,6.028452,0.990682],
    '12-08':[5.212827,9.165181,-2.705699],
    '12-09':[4.467595,9.471362,-2.802481],
    '12-10':[1.591469,10.256747,-1.693408],
    '12-11':[1.560992,10.974788,-1.614388],
  },
  volume:{
    '13-01':[-4.381613,12.159125,2.930171],
    '13-02':[-5.120331,11.969539,2.845347],
    '01-04':[-5.838807,11.714535,2.761497],
    '13-03':[-6.534510,11.406111,2.682467],
    '13-04':[-7.203111,11.037983,2.595411],
    '13-05':[-8.086604,10.434578,2.482170],
    '13-06':[-8.576392,10.026602,2.416821],
    '13-15':[-9.038445,9.584661,2.344272],
    '13-07':[-7.157706,-3.027510,1.485576],
    '13-08':[-7.032394,-3.779735,1.324628],
    '13-09':[-6.654655,-4.789212,1.101344],
    '13-10':[-6.255848,-5.438747,0.941626],
    '13-11':[-5.524502,-6.232966,0.711629],
    '13-12':[-4.909414,-6.683697,0.550681],
    '13-13':[-3.934370,-7.142279,0.328626],
    '13-14':[-3.194935,-7.328619,0.167679],
  },
  archive:{
    '01-06':[5.870966,1.720647,-0.124000],
    '01-03':[6.585437,1.809699,-0.124000],
    '01-02':[7.299909,1.898750,-0.124000],
  },
};
