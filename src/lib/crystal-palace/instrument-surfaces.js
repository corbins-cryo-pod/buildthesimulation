// Corrections are in mesh-local coordinates for the digest-pinned exhibits.
// Recess backing faces just enough to clear their trim. Separate vertex
// copies on the sides move with that face, keeping the solid closed.
const backingFaces = {
  // PlasmaPro top deck and cabinet.
  '04-01': {'Assembly:Structural_nominal_762x940_cabinet:2': [['Y', .5, -.0005/.955]]},
  // ProtoLaser right-side insert, rear cover and top trim.
  '04-10': {
    'Assembly:LPKF_R4_candidate_photo_anchored_dormant_exterior:3': [
      ['X', .5, -.0015/.91], ['Z', -.5, .0005/.779]
    ],
    'Assembly:LPKF_R4_candidate_photo_anchored_dormant_exterior:19': [
      ['Y', 1.496, -.0005], ['Y', 1.046, .0005], ['Z', -.394, .0005]
    ]
  },
  // Mini-Mite front control inset and rear louvers.
  '03-09': {'Assembly:Nominal_lower_alumina_chassis:2': [
    ['Z', .5, -.0015/.2794], ['Z', -.5, .001/.2794]
  ]},
  // LSM 980 scan-head cover behind its grey inset.
  '12-03': {'12-03__placement:12-03_%C2%B7_11_placement:28': [['Z', .27, -.0005]]},
  // Instron 5969 deck top and upper frame underside (normalized int16 positions).
  '14-02': {
    '14-02__placement:base_coupling:34': [['X', 3834/32767, -.0005], ['X', -3834/32767, .0005]],
    '14-02__placement:base_coupling:43': [['Y', -20545/32767, -.0005]],
    '14-02__placement:base_coupling:42': [['Y', .765007, .0005]]
  }
};

export function fitInstrumentSurface(id,key,node) {
  const faces=backingFaces[id]?.[key];
  if(!faces||!node.geometry)return;
  // Several exhibit components share one unit-box geometry.
  const geometry=node.geometry.clone();
  const position=geometry.getAttribute('position');
  for(const [axis,plane,offset] of faces){
    const read=position['get'+axis],write=position['set'+axis];
    for(let i=0;i<position.count;i++){
      const value=read.call(position,i);
      if(Math.abs(value-plane)<.000005)write.call(position,i,value+offset);
    }
  }
  position.needsUpdate=true;
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
  node.geometry=geometry;
}
