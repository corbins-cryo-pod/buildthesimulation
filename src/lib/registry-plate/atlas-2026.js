// Measured reference geometry in mm. Meshes show one specific configuration each.
export const records = {
  'BTSD-ATLAS-0221': {
    kind: 'rice-ecog', name: 'Rice μECoG · rat contact field',
    scope: 'All 5,376 surface recording sites at the pitch of the rat array.',
    placement: 'Cortical surface of the rat. The larger human layout has a different pitch and contact diameter.',
    documented: '25 µm circular contacts on 120 µm centers. The paper gives a 7.6 × 10 mm recording area and approximately 13 µm total film thickness.',
    assumptions: 'An 84 × 64 rectangle fits the reported span and count. The thin carrier extends just beyond the site centers. The outline is a crop of the recording area.',
    omitted: 'Bonds, traces, return paths, ASIC, headstage and stimulation routing.',
    sources: [
      { label: 'Fan et al. · array fabrication and recording', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13015372/' },
      { label: 'Published report', url: 'https://www.nature.com/articles/s44385-026-00103-8' }
    ],
    parts: [
      ['film', 'Flexible sheet', 'The contact field covers approximately 76 mm².'],
      ['contacts', '5,376 recording sites', 'Select a single feature to inspect one 25 µm disk. The 180 µm ASIC pixel pitch belongs to another layer.']
    ]
  },
  'BTSD-ATLAS-0264': {
    kind: 'flex-isms', name: 'flex-ISMS · bilateral spinal array',
    scope: 'Fourteen arms in seven pairs along the cord. Three SIROF contacts on each arm provide 42 sites.',
    placement: 'Penetrating portions descend into lumbar spinal gray matter. The connecting film rests over the surface.',
    documented: '40 × 8 µm arms, 6 mm longitudinal separation and 500 µm center spacing along each terminal. The methods give 75 × 15 µm sites. Figure 1 gives 70 × 15 µm.',
    assumptions: 'This view follows the 70 µm figure caption. The 4 mm lateral separation, 2.4 mm descending segments, serpentine shape and bends illustrate placement. The two rows are shown level.',
    omitted: 'Cable, junction, individual traces, insertion guides and anatomical curvature.',
    sources: [{label: 'flex-ISMS preprint · methods and Fig. 1',url:'https://doi.org/10.64898/2026.02.23.707511'}],
    parts: [
      ['spine', 'Serpentine interconnect', 'The longitudinal film links seven pairs of arms and accommodates motion.'],
      ['arms', 'Polyimide arms', 'Seven arms on each side. The first and last pairs are 36 mm apart.'],
      ['contacts', '42 depth contacts', 'The first and last site centers on each arm span 1 mm. Use Single feature to inspect one site.']
    ]
  },
  'BTSD-ATLAS-0271': {
    kind: 'nanochap-retinal', name: 'Nanochap E-BCI · retinal stimulation module',
    scope: 'A possible arrangement of 320 pillars on the reported 3 mm chip. The manufacturer has not released a contact map.',
    placement: 'The pillar side of the implant faces retinal tissue. The model represents the stimulation module alone.',
    documented: '320 electrode channels, a 3 × 3 mm chip, a 0.5 mm module thickness, 50 µm pillar diameter and 100 µm center spacing.',
    assumptions: 'The illustrative 20 × 16 grid assumes one pillar per channel. A 0.06 mm pillar height and a 0.44 mm backing split the module thickness for display. Neither the height split nor the grid is verified.',
    omitted: 'Coil, telemetry package, internal circuitry, routing, fixation and eye curvature.',
    sources: [
      { label: 'Nanochap · E-BCI', url: 'https://nanochap.com/product/1.html' },
      { label: 'Wenzhou Medical University Eye Hospital · dimensions', url: 'https://www.wzeye.cn/xww/article/72030-1.html' }
    ],
    parts: [
      ['module', 'Stimulation module', 'The complete ocular implant also includes power and communication components.'],
      ['contacts', 'Pillar arrangement*', 'Pillar diameter is half the nominal pitch. Arrangement and height are illustrative.']
    ]
  },
  'BTSD-ATLAS-0276': {
    kind: 'an-usa', name: 'AN-USA · auditory nerve array',
    scope: 'Slanted 3 × 5 grid. Twelve shanks have electrical connections. Three remain unwired.',
    placement: 'The shanks enter the auditory nerve. The different lengths address different positions across the nerve.',
    documented: '1.2 × 2.0 mm footprint, 400 µm pitch and shanks from 0.5 to 0.9 mm. Connected and unwired positions follow Stump et al., Figs. 1 and 8.',
    assumptions: 'Heights increase linearly along the five columns for display. The direction of the slope, base thickness, taper and exposed tip length are illustrative. Color marks wiring status.',
    omitted: 'Surgical fin, interposer, helical lead, transmitter and stimulator.',
    sources: [
      {label:'Stump et al. · mapping and bench characterization',url:'https://doi.org/10.1186/s42234-026-00215-x'},
      {label:'Array design',url:'https://doi.org/10.1186/s42234-025-00188-3'}
    ],
    parts: [
      ['base', 'Silicon base', 'The long edge spans five columns.'],
      ['shanks', 'Fifteen tapered shanks', 'Parylene insulates the shafts. The tips are exposed.'],
      ['contacts', 'Twelve connected tips', 'The gold color indicates a wired position. The tip material is iridium oxide.'],
      ['unwired', 'Three unwired tips', 'NC1, NC2 and NC3 appear in gray. They count toward the physical array footprint.']
    ]
  }
};

// Stump et al., Fig. 8, viewed from the tips.
export const aniMap = [
  [12, 10, 7, 4, 'NC2'],
  [11, 9, 6, 3, 1],
  ['NC3', 8, 5, 2, 'NC1']
];

export function make(T, record) {
  const root = new T.Group();
  const metal = (color, metalness=.24) => new T.MeshStandardMaterial({color, metalness, roughness:.43, side:T.DoubleSide});
  const film = metal(0x9f6533), gold = metal(0xf3c56d,.48), dark = metal(0x38474c), silver = metal(0x9cabb4);
  function add(key, geometry, material, x, y, z) {
    const mesh = new T.Mesh(geometry, material);
    mesh.userData.registryPart = key;
    mesh.position.set(x,y,z);
    root.add(mesh);
    return mesh;
  }
  // Reuse geometry so the registry renderer can instance the contact field.
  function grid(nx,ny,pitch,diameter,height) {
    const cylinder = new T.CylinderGeometry(diameter/2,diameter/2,height,24);
    cylinder.rotateX(Math.PI/2);
    for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) {
      add('contacts',cylinder,gold,(i-(nx-1)/2)*pitch,(j-(ny-1)/2)*pitch,height/2);
    }
  }
  switch (record.kind) {
    case 'rice-ecog':
      add('film',new T.BoxGeometry(10,7.6,.012),dark,0,0,-.006);
      grid(84,64,.120,.025,.001);
      break;
    case 'nanochap-retinal':
      add('module',new T.BoxGeometry(3,3,.44),dark,0,0,-.22);
      grid(20,16,.100,.050,.060);
      break;
    case 'an-usa': {
      add('base',new T.BoxGeometry(2,1.2,.15),dark,0,0,-.075);
      const tip = new T.CylinderGeometry(.002,.014,.06,16).rotateX(Math.PI/2);
      for(let col=0;col<5;col++) {
        const shaft = .5 + col*.1 - .06;
        const cone = new T.CylinderGeometry(.014,.055,shaft,16).rotateX(Math.PI/2);
        for(let row=0;row<3;row++) {
          const x=(col-2)*.4, y=(1-row)*.4;
          add('shanks',cone,dark,x,y,shaft/2);
          const wired = typeof aniMap[row][col] === 'number';
          add(wired?'contacts':'unwired',tip,wired?gold:silver,x,y,shaft+.03);
        }
      }
      break;
    }
    case 'flex-isms': {
      // A flat ribbon with two surfaces and constant thickness. Lateral bends
      // and the cable path are schematic, independent of the measured sites.
      const edge = new T.Shape();
      const dy=.13;
      for (const sign of [1,-1]) {
        for(let k=0;k<=360;k++) {
          const x=sign*(k/10-18), y=sign*dy+.24*Math.sin(x*Math.PI);
          if (sign===1 && k===0) edge.moveTo(x,y);
          else edge.lineTo(x,y);
        }
      }
      edge.closePath();
      add('spine',new T.ExtrudeGeometry(edge,{depth:.008,bevelEnabled:false}),film,0,0,-.008);
      const branch = new T.BoxGeometry(.04,2,.008);
      const arm = new T.BoxGeometry(.04,.008,2.4);
      const site = new T.BoxGeometry(.015,.001,.070);
      for(let i=-3;i<=3;i++) for(const side of [-1,1]) {
        add('arms',branch,film,i*6,side,-.004);
        add('arms',arm,film,i*6,2*side,-1.2);
        for(let j=0;j<3;j++) add('contacts',site,gold,i*6,2*side-.0045,-2.25+j*.5);
      }
      break;
    }
    default: throw new Error('Unknown array geometry: '+record.kind);
  }
  return root;
}
