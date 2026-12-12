import * as THREE from 'three';
import reference from '../../cochlear/atlas-reference.json' with {type:'json'};

const tau = 2 * Math.PI;

// A strip of curved quadrilaterals with shared normals along each continuous face.
function surface(g, part, color, rows, cols, point, closed = false) {
  const xyz = [], index = [], stride = closed ? cols : cols + 1;
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j < stride; j++) {
      xyz.push(...point(i, j));
      if (!i || j >= cols) continue;
      const a = (i - 1) * stride + j, b = (i - 1) * stride + (j + 1) % stride;
      index.push(a, b, a + stride, b, b + stride, a + stride);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  g.mesh(part, geometry, color);
}

function sweep(g, part, color, path, controls, sides) {
  const spline = new THREE.CatmullRomCurve3(controls.map(([x,y]) => new THREE.Vector3(x,y,0)), true);
  const shape = Array.from({length:sides}, (_, j) => spline.getPoint(j / sides));
  surface(g, part, color, path.length - 1, sides, (i,j) =>
    path[i](shape[j].x, shape[j].y), true);
  // A separate face at each section cut keeps its rim sharp.
  for (const end of [path[0], path.at(-1)]) {
    const cap = new THREE.BufferGeometry();
    cap.setAttribute('position', new THREE.Float32BufferAttribute(shape.flatMap(p => end(p.x, p.y)), 3));
    cap.setIndex(THREE.ShapeUtils.triangulateShape(shape.map(p => new THREE.Vector2(p.x,p.y)), []).flat());
    cap.computeVertexNormals();
    g.mesh(part, cap, color);
  }
}

function spiral(g) {
  // Sieber et al., OpenEar ZETA, CC BY 4.0. The existing registered medial
  // samples and local frames are in mm. These profiles are new schematic
  // sweeps, not boundaries measured by OpenEar. See docs/cochlear/ANATOMY_SOURCES.md.
  const c = reference.centerline;
  const rotation = new THREE.Euler(.38, .20, -.02);
  const display = p => new THREE.Vector3(...p).multiplyScalar(1000).applyEuler(rotation).toArray();
  const frames = c.displayPoints.map((p, i) => {
    // Smooth the orientation and thickness across sharp bends while
    // preserving each of the original 181 centerline coordinates.
    const inward = new THREE.Vector3(), up = new THREE.Vector3();
    let radius = 0, sum = 0;
    for(let k=Math.max(0,i-6); k<=Math.min(180,i+6); k++) {
      const weight = 7-Math.abs(i-k);
      inward.addScaledVector(new THREE.Vector3(...c.inwardNormals[k]),weight);
      up.addScaledVector(new THREE.Vector3(...c.superiorNormals[k]),weight);
      radius += c.clearanceMm[k]*weight;
      sum += weight;
    }
    const r = radius/sum;
    const width = Math.min(r * 1.85, 1.17 - .78 * (i/180)**2);
    inward.normalize();
    up.addScaledVector(inward,-inward.dot(up)).normalize();
    return (u,v) => display(new THREE.Vector3(...p)
      .addScaledVector(inward,-width*u).addScaledVector(up,r*v));
  });
  // Cut a window through the basal turn while retaining the medial shelf.
  const ranges = [frames.slice(0,89), frames.slice(108)];
  for (const path of ranges) {
    sweep(g,0,0x65afa4,path,[
      [-.98,.43],[-.87,.76],[.16,.82],[.94,.80],[1,.28],[.88,-.42],
      [.46,-.91],[-.14,-1.01],[-.72,-.62]
    ],32);
    sweep(g,1,0xc88d87,path,[
      [-1,1.24],[-.91,1.8],[-.5,2.46],[.09,2.67],[.57,2.44],
      [.88,1.98],[.20,1.23],[-.13,1.05],[-.86,1.03]
    ],32);
    sweep(g,2,0xe0aa4e,path,[
      [-.02,.99],[.2,1.14],[.87,1.89],[.99,1.41],[.95,.99],[.53,.96]
    ],20);
    // Reissner's membrane separates the triangular duct from the scala vestibuli.
    surface(g,3,0xffdbab,path.length-1,2,(i,j) => path[i](.45*j,1.026+.452*j));
    g.tube(3,path.map(f=>f(.90,1.93)),15,0xffedc1,6,path.length);
    g.tube(5,path.map(f=>f(.96,.91)),20,0xffdfb5,6,path.length);
  }
  sweep(g,5,0xc28c71,frames.map((f,i) => {
    const scale = 1 - .56*THREE.MathUtils.smoothstep(i,88,94)*THREE.MathUtils.smoothstep(109-i,2,7);
    return (x,y) => f((x+1.12)*scale-1.12,y);
  }),[
    [-1.12,.86],[-.96,1],[.01,.935],[.95,.91],[.89,.877],[-.22,.86],[-.92,.8]
  ],16);

  // A sample of radial projections converges in the modiolar core.
  const [cx,,cz] = c.estimatedModiolarAxisPoint;
  for(let i=2; i<170; i+=2) {
    const frame = frames[i], angle = i*2.40, spread = Math.sqrt(1-i/174);
    const x = cx + .48*spread*Math.cos(angle), z = cz + .47*spread*Math.sin(angle);
    const y = c.displayPoints[i][1] - .12;
    const soma = frame(-1.05,.77);
    const fiber = [frame(i>88 && i<107 ? -.42 : .41,.99),frame(-.48,.92),frame(-.78,.92),soma,
      display([x,y,z]), display([x-.05,y-.55,z]), display([x+.2,-2.71,z-.16]),
      display([x+.63,-3.48+.1*Math.cos(i),z-.34])];
    // Bundles and ganglion markers are enlarged for recognition at this scale.
    g.tube(4,fiber,[11,20,24,29,44,53,63,62],i%6 ? 0xe1a252 : 0xf5c67e,7,26);
    g.ellipsoid(4,soma,[74,89,74],0xcd7541,undefined,10);
    g.ellipsoid(4,frame(-1.07,.94),[56,54,56],0xdf8a4b,undefined,9);
    g.ellipsoid(4,frame(-1.06,.63),[53,48,53],0xc96d46,undefined,9);
  }
}

// Micrometre patch. x points toward the outer wall, z runs along the duct.
function hairCell(g, x, z, inner, open) {
  const part = inner ? 0 : 1, bottom = inner ? 17 : 23, height = 62-bottom;
  const color = inner ? 0xdd8070 : 0xa783b6;
  // [height fraction, radial semi-axis, longitudinal semi-axis, radial shift].
  const profile = inner ? [
    [0,.2,.2,2],[.04,4,3.3,2],[.13,7,5.1,1.7],[.32,9,5.9,1.2],
    [.49,8.9,5.7,.5],[.64,7.8,5.3,-.4],[.82,5.4,4.8,-.8],[.95,5,5,-.3],[1,5.3,5.2,0]
  ] : [
    [0,.25,.25,8],[.04,3,3,7.8],[.12,4.1,4.1,7.2],[.31,4.35,4.3,5.5],
    [.72,4.16,4.2,2.2],[.94,4.05,4.1,.45],[1,4.3,4.3,0]
  ];
  function site(i,angle) {
    const [u,rx,rz,shift] = profile[i];
    return [x+shift+rx*Math.cos(angle),bottom+u*height,z+rz*Math.sin(angle)];
  }
  surface(g,part,color,profile.length-1,24,(i,j) =>
    site(i,open ? Math.PI*.875+Math.PI*1.25*j/24 : tau*j/24),!open);
  if(open) {
    for(const a of [.875*Math.PI,2.125*Math.PI]) {
      g.tube(part,profile.map((_,i)=>site(i,a)),.2,inner ? 0xffafa0 : 0xe5afd5,6,14);
    }
    const nx = x+(inner ? 1.1 : 6.2), ny = bottom+(inner ? 16 : 9);
    g.ellipsoid(part,[nx,ny,z],inner ? [6.2,7,5] : [3.1,4,3.3],0x77446e,[0,0,.15],20);
    g.ellipsoid(part,[nx+.3,ny+.3,z+(inner ? 4.65 : 3.05)],[1,1,.85],0xd992a7);
    for(let side of [-1,1]) {
      for(let i=0;i<14;i++) {
        const u = .06+i*.065+(g.random()-.5)*.019;
        const k = profile.findIndex(p => p[0]>u);
        const [u0,r0,,s0] = profile[k-1], [u1,r1,,s1] = profile[k];
        const t = (u-u0)/(u1-u0);
        const mx = x+s0+(s1-s0)*t+side*(r0+(r1-r0)*t-.95-.35*g.random());
        g.ellipsoid(part,[mx,bottom+u*height,z+1.2*g.random()],[.46,.72+.35*g.random(),.55],
          i%3 ? 0xe3a66e : 0xe48c68,[0,0,g.random()-.5],9);
      }
    }
  }
  const r = inner ? 5.3 : 4.3;
  g.ellipsoid(part,[x,62,z],[r,.52,r],inner ? 0xf9b594 : 0xd8a9d0,undefined,18);

  // Three ranks, tall edge lateral. Shallow arc on IHCs, chevron on OHCs.
  for(let rank=0; rank<3; rank++) {
    for(let j=-6; j<=6; j++) {
      const u = j/6;
      const dx = (rank-1)*.64+(inner ? .48-.92*u*u : 1.8-3.08*Math.abs(u));
      const h = (inner ? 2.6+1.52*rank : 1.95+1.06*rank)+g.random()*.12;
      const foot = [x+dx,62.28,z+u*(inner ? 4.28 : 3.34)];
      const tip = [foot[0]+.2,62.28+h,foot[2]];
      g.tube(2,[foot,[foot[0]+.04,62.96,foot[2]],tip],[.095,.235,.21],
        rank===2 ? 0xffdfa0 : 0xe8b566,6,3);
    }
  }
}

function organ(g) {
  const positions = [-21,-7,7,21];
  positions.forEach((z,i)=>{
    hairCell(g,-31,z,true,i===3);
    for(let j=0;j<3;j++) {
      const x = 5+14*j;
      hairCell(g,x,z,false,i===3 && j===2);
      // The cup holds the OHC base. A slender phalangeal process ascends
      // obliquely along the duct to a neighboring apical junction.
      g.tube(3,[[x+11,-.6,z],[x+10,7,z],[x+8,19,z],[x+8,24,z]],
        [6.2,6.4,4.2,5],0x74ac98,12,9);
      g.ellipsoid(3,[x+8,23.6,z],[5.15,2.2,5.16],0x9ac7ac);
      if(i>0) {
        g.tube(3,[[x+11,22,z],[x+13,32,z-4],[x+9,52,z-10],[x+7,61,z-14]],
          [1.8,1.1,1.16,2.2],0x77bfa7,7,8);
        g.ellipsoid(3,[x+7,61,z-14],[2.8,1,4.6],0x9ac7ac);
      }
    }
    for(const side of [-1,1]) {
      const base = side===1 ? 2 : -19;
      g.tube(3,[[base,-.6,z],[base,7,z],[base*.66-3.1,27,z],[-10+side*1.6,58,z]],
        [6,4.65,1.9,2.66],0x609a90,12,10);
      for(let j=-1; j<=1; j++) {
        g.tube(3,[[base+side*3.4,7,z+j],[base*.66-3.1+side*1.8,27,z+j],
          [-10+side*3.68,58,z+j]],.24,0xb3d8b6,5,6);
      }
    }
    g.ellipsoid(3,[-12,59.5,z],[15.5,2.4,6.4],0x9ac4ac,[0,0,-.04],16);
    g.ellipsoid(3,[-24,60.4,z],[3.5,1.5,5.24],0x9ac4ac,undefined,12);
    // Supporting epithelium flanks both edges of this clipped patch.
    if(i<3) g.tube(3,[[-45,-.4,z],[-44,13,z],[-44,34,z],[-41,53,z],[-40,60,z]],
      [5,5.9,4.4,4.1,4.5],0x659183,12,16);
    g.tube(3,[[53,-1,z],[54,13,z],[51,28,z],[48,46,z],[46,59,z]],
      [4.1,4.2,3.7,3.8,4.1],0x759888,12,16);
    for(let j=-2;j<=2;j++) {
      const tip = [-29+j*2,17.3+.45*Math.abs(j),z+Math.sin(j*2)*2];
      g.tube(6,[[-53,2,z+2*j],[-44,4,z+1.5*j],[-32+j*2,10,z+j],tip],
        [.9,.76,.51,.84],0xe49d48,7,9);
      g.ellipsoid(6,tip,[1.02,1.46,1.12],0xfbc073);
    }
  });

  const section = z => (x,y) => [x,y,z];
  sweep(g,4,0xc1886d,[section(-29),section(29)],[
    [-54,-.16],[-47,0],[-20,0],[10,0],[40,0],[55,-.05],
    [58,-1],[55,-4],[8,-5],[-48,-4],[-55,-2.5]
  ],32);
  for(let i=-28;i<=28;i+=2) {
    g.tube(4,[[-53,-.07,i],[0,.03,i],[56,-.26,i]],.24,0xe7b88f,6,6);
  }
  // The front of the tectorial membrane is omitted to expose the bundles.
  sweep(g,5,0x8bbbc1,[section(-29),section(-2)],[
    [-55,82],[-32,85],[-5,82],[29,76],[44,70],[42,66.5],
    [31,66.45],[5,66.48],[-20,69],[-39,73],[-52,76]
  ],48);
  sweep(g,5,0x9b7c72,[section(-29),section(-2)],[
    [-60,-2],[-60,42],[-59,74],[-53,79],[-49,74],[-49,61],[-52,35],[-51,-.2]
  ],24);
  for(let z=-28;z<=-2;z+=1.7) {
    g.tube(5,[[-55,82,z],[-32,85,z],[-5,82,z],[29,76,z],[44,70,z]],
      .32,0xb7deda,6,12);
  }
}

// A finite patch across one mammalian inner hair cell active zone. All distances
// remain in µm here too. The section removes part of the near vesicle halo.
function ribbon(g) {
  const bend = (x,z) => .34*x*x + .19*z*z + .002*Math.sin(31*x+22*z);
  function sheet(part, color, depth, thickness, width, rear, front) {
    const point = (i,j,h) => {
      const z = rear+(front-rear)*i/16;
      const x = (j/16-1)*width*(1-2.8*z*z);
      return [x,bend(x,z)+h,z];
    };
    for(const h of [depth, depth-thickness]) surface(g,part,color,16,32,(i,j)=>point(i,j,h));
    for(const i of [0,16]) surface(g,part,color,1,32,(k,j)=>point(i,j,depth-k*thickness));
    for(const j of [0,32]) surface(g,part,color,16,1,(i,k)=>point(i,j,depth-k*thickness));
  }
  sheet(4,0xe5a980,0,.005,.266,-.18,.107);
  sheet(5,0x95c4b4,-.025,.005,.266,-.18,.107);
  sheet(5,0x517990,-.030,.023,.241,-.157,.102);
  // The section recedes below the dense zone, exposing a mesh of
  // submembrane filaments along the inner face of the afferent terminal.
  sheet(5,0x487885,-.053,.074,.232,-.15,-.033);
  for(let i=0;i<20;i++) {
    const x = -.215+i*.022, z = .018+.056*g.random();
    const d = .027*Math.sin(i*.57);
    g.tube(5,[[x,bend(x,z)-.051,z],[x*.97+d,-.076,z-.005],
      [x*.76+d,-.101,.015],[x*.72,-.112,-.037]],
      [.0042,.0035,.0024,.002],0x739eac,7,10);
  }
  for(let i=0;i<12;i++) {
    const x = -.181+i*.032;
    g.tube(5,[[x-.046,bend(x,0)-.051,.045],[x,-.064,.046],
      [x+.01,-.083,.012],[x+.065,-.093,-.04]],.0025,0xa5bda8,6,8);
  }
  // Schematic clusters along a truncated annulus. Their count has no functional meaning.
  for(let i=0;i<68;i++) {
    const a = tau*i/68, x = .205*Math.cos(a), z = .125*Math.sin(a);
    if(z>.096) continue;
    const y = bend(x,z)-.025;
    g.tube(6,[[x,y-.008,z],[x,y+.002,z],[x,y+.011,z]],
      [.004,.0033,.006],0xa7e5d6,8,4);
  }
  // Electron-dense ribbon and a separate membrane-associated anchoring plaque.
  const rx = .144, ry = .095, rz = .062, cy = .13;
  const body = new THREE.SphereGeometry(1,56,36), p = body.attributes.position;
  for(let i=0;i<p.count;i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const f = 1 + .022*Math.sin(17*x+8*z)*Math.cos(21*y) + .013*Math.sin(42*z+16*x);
    p.setXYZ(i,x*rx*f,cy+y*ry*f,z*rz*f);
  }
  body.computeVertexNormals();
  // Unindex to omit the two unused pole vertices left by SphereGeometry.
  g.mesh(0,body.toNonIndexed(),0x983f60);
  // Low relief suggests a granular dense matrix without assigning a molecular identity.
  for(let i=0;i<240;i++) {
    const y = 2*g.random()-1, r = Math.sqrt(1-y*y), a = tau*g.random();
    const p = [rx*r*Math.cos(a),cy+ry*y,rz*r*Math.sin(a)];
    const radius = .0025+.0025*g.random();
    g.ellipsoid(0,p,[radius,radius,radius],i%3 ? 0xb05b75 : 0xa64a69,undefined,7);
  }
  g.ellipsoid(2,[0,.009,0],[.135,.012,.023],0x99628e,undefined,24);
  for(let i=-8;i<=8;i++) {
    const x = i*.014, y = cy-ry*Math.sqrt(1-(x/rx)**2);
    const z = .008*Math.sin(i*4);
    g.tube(2,[[x,.011,z],[x*.95,.028,z],[x*.88,y+.01,z]],
      [.008,.006,.01],0xc28599,7,6);
  }

  const sites = [];
  function vesicle(part,center) {
    sites.push(center);
    g.ellipsoid(part,center,[.018,.018,.018],
      part===3 ? 0xeea556 : g.random()>.48 ? 0xffd796 : 0xf6ba70,undefined,16);
  }
  for(const side of [-1,1]) {
    for(let j=-2;j<=2;j++) {
      const x = j*.054+.008*(g.random()-.5), z = side*(.045+.016*g.random());
      vesicle(3,[x,bend(x,z)+.018+.003*g.random(),z]);
    }
  }
  // Pack without overlaps. The 25 nm filament starts on the ellipsoid,
  // aligned with its outward normal, and ends at a 36 nm vesicle.
  for(let i=0; i<850 && sites.length<106; i++) {
    const a = g.random()*tau, y = 2*g.random()-1, r = Math.sqrt(1-y*y);
    const x = Math.cos(a)*r, z = Math.sin(a)*r;
    if((z>.48 && y<.65 && Math.abs(x)<.71) || y<-.85) continue;
    const start = new THREE.Vector3(rx*x,cy+ry*y,rz*z);
    const n = new THREE.Vector3(x/rx,y/ry,z/rz).normalize();
    const pos = start.clone().addScaledVector(n,.043);
    if(pos.y < .035+bend(pos.x,pos.z)) continue;
    if(sites.some(([a,b,c])=>Math.hypot(pos.x-a,pos.y-b,pos.z-c)<.038)) continue;
    vesicle(1,pos.toArray());
    g.tube(1,[start.addScaledVector(n,-.004).toArray(),pos.addScaledVector(n,-.015).toArray()],
      .00185,0xf7c097,6,2);
  }
}

export const cochlea = {
  name: 'Cochlea',
  intro: 'Follow the human cochlear spiral to its sensory epithelium and a mammalian inner hair cell synapse.',
  sources: [
    ['Sieber et al. · OpenEar ZETA, derived centerline','https://doi.org/10.5281/zenodo.1473724'],
    ['OpenEar license · CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'],
    ['Rask-Andersen et al. · Human cochlear anatomy','https://pubmed.ncbi.nlm.nih.gov/23044521/'],
    ['Wright · Human hair cell rows and bundles','https://pmc.ncbi.nlm.nih.gov/articles/PMC1438986/'],
    ['Wright · Stereocilium dimensions','https://pubmed.ncbi.nlm.nih.gov/6706866/'],
    ['Inner hair cell electron tomography · Vesicles and tethers','https://pmc.ncbi.nlm.nih.gov/articles/PMC4510854/'],
    ['Inner hair cell ribbon composition and structure','https://pmc.ncbi.nlm.nih.gov/articles/PMC4487357/'],
    ['Mouse cochlea · Active zones and postsynaptic densities','https://pmc.ncbi.nlm.nih.gov/articles/PMC8248813/']
  ],
  levels: [
    {
      title:'Cochlear spiral',
      description:'Synthetic chambers follow the 22.25 mm scala tympani centerline derived from OpenEar ZETA. A basal window exposes enlarged nerve bundles.',
      structures:[
        ['Scala tympani','The lower perilymphatic space curves inward from the round window region.'],
        ['Scala vestibuli','The upper perilymphatic space runs toward the apex. The apical connection is omitted here.'],
        ['Scala media','The endolymphatic duct sits above the basilar membrane, toward the outer wall.'],
        ['Reissner’s membrane','This thin roof of the cochlear duct separates it from the scala vestibuli.'],
        ['Auditory nerve','Representative radial bundles converge toward the central axis. Their size and routes are illustrative.'],
        ['Spiral shelf','The bony spiral lamina and basilar membrane share this shelf. Its lateral edge is cut back at the window.']
      ],
      build:spiral
    },
    {
      title:'Organ of Corti',
      description:'A synthetic patch with 45 µm inner and roughly 40 µm outer hair cells. Two cells and the tectorial canopy are cut open at the front.',
      structures:[
        ['Inner hair cells','One row of flask-shaped cells receives most of the afferent contacts.'],
        ['Outer hair cells','Three rows of slender cells lean toward the tunnel. Their nuclei sit near the base.'],
        ['Stereocilia','Three height ranks form shallow arcs on inner cells and chevrons on outer cells. Counts are sampled.'],
        ['Supporting cells','Pillar cells frame the triangular tunnel. Deiters’ cells cradle the outer cells and send processes upward.'],
        ['Basilar membrane','A strip of the fibrous floor supporting the sensory epithelium.'],
        ['Tectorial membrane','The tallest outer bundles reach toward this matrix, attached medially at the spiral limbus.'],
        ['Type I afferents','A sample of fine nerve endings contacts the base of each inner hair cell.']
      ],
      build:organ
    },
    {
      title:'Ribbon synapse',
      description:'Mammalian inner hair cell model informed by animal electron microscopy. A partial halo exposes the ribbon above an assumed 20 nm synaptic cleft.',
      structures:[
        ['Synaptic ribbon','This RIBEYE-rich body supports vesicles at the active zone. Its 288 × 190 × 124 nm dimensions are illustrative.'],
        ['Tethered vesicles','36 nm vesicles attach to the ribbon by 25 nm links, approximating electron tomography measurements.'],
        ['Presynaptic density','A scaffold anchors the ribbon at the hair cell membrane.'],
        ['Near-membrane vesicles','These vesicles sit close to the membrane. Their positions do not imply a release state.'],
        ['Hair cell membrane','A 5 nm curved sheet represents the basal membrane at the active zone.'],
        ['Afferent ending','The opposing membrane, postsynaptic density and a sample of internal filaments are visible in section.'],
        ['AMPA receptor clusters','Symbols trace part of a ring on the afferent membrane. Molecular shapes and counts are schematic.']
      ],
      build:ribbon
    }
  ]
};
