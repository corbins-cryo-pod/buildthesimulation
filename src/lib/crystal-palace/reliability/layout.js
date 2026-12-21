// Keep the physical register IDs stable when switching between the bench,
// specimen log and route map. Start each sensory loop at the implant dock.
export const reliabilityPaths=[
  ['durability','Device durability',[
    ['14-10','Cyclic bend fixture'], ['14-11','Accelerated aging'],
    ['14-12','Environmental chamber']
  ]],
  ['materials','Material response',[
    ['14-01','Universal micro-tester'], ['14-02','Universal test frame'],
    ['14-03','Plate rheometer'], ['14-04','Rotary tribometer'],
    ['14-05','Nanoindenter'], ['14-06','Dynamic mechanical analysis'],
    ['14-07','Thermogravimetry'], ['14-08','Scanning calorimeter'],
    ['14-09','Infrared camera']
  ]],
  ['register','Anatomical registration',[
    ['15-01','Stereotaxic frame'], ['15-02','Stereo microscope'],
    ['15-03','Gait analysis'], ['15-04','Motion tracking'],
    ['15-05','MRI'], ['15-06','Micro-CT'],
    ['15-07','High-frequency ultrasound'], ['15-08','Functional ultrasound'],
    ['15-09','Bioluminescence imager']
  ]],
  ['sensory','Vision and hearing',[
    ['15-14','Retinal prosthesis bench'], ['15-10','Retinal OCT'],
    ['15-11','Retinal electrophysiology'], ['15-13','Cochlear implant bench'],
    ['15-12','Auditory electrophysiology']
  ]]
];

export const reliabilityIds=reliabilityPaths.flatMap(([, , stops])=>stops.map(([id])=>id));
export const isReliability=r=>reliabilityPaths.some(([id])=>id===r?.id);

// Removable inserts in approved room coordinates (x, z in metres, yaw in
// radians). Local +Z points into the aisle. Each itinerary reserves its own
// set of work surfaces, leaving other equipment in its saved position.
export const reliabilityMounts={
  durability:{
    '14-10':[5.929294,1.745049,-.124000],
    '14-11':[6.644179,1.834152,-.124000],
    '14-12':[7.359064,1.923255,-.124000]
  },
  materials:{
    '14-01':[-3.172920,-7.320980,.162051],
    '14-02':[-3.903288,-7.141339,.320294],
    '14-03':[-4.898090,-6.678011,.551453],
    '14-04':[-5.505582,-6.234545,.709696],
    '14-05':[-6.241298,-5.440157,.937752],
    '14-06':[-6.636942,-4.800490,1.095996],
    '14-07':[-7.022731,-3.773128,1.327155],
    '14-08':[-7.145915,-3.031149,1.485398],
    // Opposite the thermal instruments, on the inner desk.
    '14-09':[-3.920833,-2.897032,-2.207143]
  },
  register:{
    '15-01':[4.849888,5.929926,3.707735],
    '15-02':[4.056848,6.364529,3.578097],
    '15-03':[3.214280,6.692965,3.448458],
    '15-04':[2.336323,6.909721,3.318820],
    // Transfer to the volume imaging bench for the five scanner heads.
    '15-05':[-4.358318,12.149834,2.930031],
    '15-06':[-6.251719,11.523350,2.714076],
    '15-07':[-7.291449,10.967060,2.586551],
    '15-08':[-8.137643,10.374514,2.474849],
    '15-09':[-8.949208,9.654946,2.357563]
  },
  sensory:{
    '15-14':[4.917873,5.901677,3.718106],
    '15-10':[4.313860,6.252780,3.618167],
    '15-11':[3.677832,6.541866,3.518227],
    '15-13':[3.016133,6.766051,3.418288],
    '15-12':[2.335369,6.923098,3.318348]
  }
};
