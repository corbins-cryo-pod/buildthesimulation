import * as THREE from 'three';

const tau = 2 * Math.PI;
const range = (n, fn) => Array.from({length:n}, (_,i) => fn(i));
const polar = (x, y, z, r, angle) => [x + r*Math.cos(angle), y, z + r*Math.sin(angle)];

function surface(g, id, color, points, indices) {
  const grid = new THREE.BufferGeometry();
  grid.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  grid.setIndex(indices);
  grid.computeVertexNormals();
  g.mesh(id, grid, color);
}

// Join corresponding contours without closing the intentional cut faces.
function loft(g, id, color, rows) {
  const n = rows[0].length;
  const faces = [];
  for (let y=1; y<rows.length; y++) {
    for (let x=1; x<n; x++) {
      const i = y*n+x;
      faces.push(i-n-1,i-1,i, i-n-1,i,i-n);
    }
  }
  surface(g, id, color, rows.flat(), faces);
}

function section(g) {
  const variation = spread => (g.random()-.5)*spread;
  // The vitreous is below. Cells are sampled at reduced density. Lateral arbors are cropped at the section edges.
  const clamp = x => Math.max(-86, Math.min(86, x));
  function branch(id, color, x, y, z, span, depth, radius) {
    const ex = clamp(x+span), ez = z+variation(6);
    g.tube(id, [[x,y,z], [x + (ex-x)*.48,y+depth*.62+variation(.29*Math.abs(depth)+.35),z+variation(2)],
      [ex,y+depth,ez]], [radius,radius*.8,radius*.52], color, 4, 3);
    return [ex, y+depth, ez];
  }
  // Pigmented cell mosaic and apical processes.
  for (let row=0; row<3; row++) {
    for (let i=0; i<9; i++) {
      const x = (i-4)*18.3+(row%2)*9, z = (row-1)*16;
      const y = 95 + variation(1);
      g.mesh(0, new THREE.CylinderGeometry(10.45,10.45,10,6)
        .translate(x,y,z), [0x965e54,0x884f4d,0x723f46][(row+i)%3]);
      for (let n=0; n<10; n++) {
        const a = x+variation(16), b=z+variation(12);
        g.tube(0, [[a,y-4,b],[a+.3,88,b],[a+variation(2),85+variation(4),b]],
          [.8,.54,.17], 0xb9755e, 4, 2);
      }
    }
  }
  for (let row=0; row<8; row++) {
    for (let i=0; i<41; i++) {
      const x = 4.1*(i-20) + (row%2)*1.85 + variation(1.52);
      const z = (row-3.5)*4.38 + variation(.42);
      const cone = (i+7*row)%28===3;
      const id = cone ? 2 : 1;
      const color = cone ? 0xe9935f : 0x75bfb2;
      const outer = cone ? 0xffc177 : 0x95d6bc;
      const tip = 90 + variation(2), tilt = variation(1.9);
      const joint = tip - (cone ? 13 : 24);
      g.tube(id, [[x,joint,z], [x+tilt*.65,joint+(tip-joint)*.55,z],
        [x+tilt,tip,z+.35]], cone ? [.94,.71,.4] : .67, outer, 5, 2);
      g.tube(id, [[x,48,z], [x+.2,54,z], [x,joint-2,z], [x,joint,z]],
        cone ? [1.7,1.64,1.22,.6] : [.82,1.2,1.18,.47],color,5,3);
      // Cone nuclei sit near the outer limiting membrane. Rod nuclei
      // occupy staggered ranks throughout the outer nuclear layer.
      const nucleus = cone ? 45 : 44.5-6.2*((3*i+row)%8)+variation(1.5);
      const nx = x+variation(1);
      g.tube(id, [[x,49,z], [nx,nucleus,z], [x-.5,-5,z]],
        cone ? .7 : .35, color, 4, 3);
      g.ellipsoid(id, [nx,nucleus,z], [2.61,3.18,2.42], cone ? 0xefac7a : 0x7db3ab, [0,0,variation(.23)], 6);
      g.ellipsoid(id, [x-.5,-5,z], cone ? [2.4,1.77,2.4] : [1.36,1.25,1.3], outer, [0,0,0], 5);
    }
  }
  // Bipolars fan into both plexiform layers. The terminal heights vary to
  // suggest distinct strata, without inventing a specific connectome.
  for (let i=0; i<36; i++) {
    const x = (i%18-8.5)*9.25+variation(2), z = i<18 ? 7 : -6;
    const y = -25+variation(7), level = -54-(i%4)*9+variation(4);
    const color = i%2===0 ? 0xe9b067 : 0xffcb83;
    g.ellipsoid(3,[x,y,z],[3.7,5,3.76], color, [0,0,variation(.32)], 8);
    g.tube(3,[[x,-13,z],[x,y,z],[x+variation(5),-43,z+.6],[x,level+5,z]], [.92,1.16,.87,.64],color,6,7);
    for (let j=-1; j<=1; j++) {
      const top = branch(3,color,x,-13,z, j*6+variation(4), 5.8, .72);
      for (const sign of [-1,1]) branch(3,color,...top,sign*1.77,2,.35);
      const end = branch(3,color,x,level+5,z,j*7+variation(6),-5+variation(3),.9);
      g.ellipsoid(3,end,[1.1,1.35,1.04],0xffce90,[0,0,0],6);
    }
  }
  for (let i=0; i<25; i++) {
    const horiz = i<7, y = horiz ? -17 : -39;
    const x = horiz ? (i-3)*24 : (i-15.5)*9.22;
    const z = horiz ? 11 : i%2===0 ? 9 : -5;
    const color = horiz ? 0xd497bb : 0xc18bb6;
    g.ellipsoid(4,[x,y,z],horiz ? [6,3.6,4.2] : [4,4.6,4.1],color,[0,0,variation(.14)],8);
    for (const side of [-1,1]) {
      const start = branch(4,color,x,y,z,side*7,horiz ? 6 : -10+variation(6),1.2);
      for (let j=0; j<3; j++) {
        const end = branch(4,color,...start,side*(16+variation(12)),horiz ? variation(3) : -j*8+variation(4),.57);
        branch(4,color,...end,side*(13+variation(10)),horiz ? 3 : variation(6),.35);
      }
    }
  }
  for (let i=0; i<11; i++) {
    const x = (i-5)*15.7 + variation(4), z = (i%2===0 ? 8 : -5)+variation(3), y=-96+variation(4);
    const color = i%2===0 ? 0xf38c78 : 0xdc7165;
    g.ellipsoid(5,[x,y,z],[7+variation(2.1),6.7+variation(1.2),6.5],color,[0,0,variation(.25)],10);
    g.tube(5, [[x,y,z],[x+1,-102,z],[x+4,-104-i*.4,z],[x+6,-104-i*.4,z+.2],[87,-104-i*.4,z+.3]],
      [1.6,1,.79,.7,.65],0xf5ac8a,6,7);
    for (const side of [-1,1]) {
      const trunk = branch(5,color,x,y+2,z,side*7,12,1.85);
      for (let j=0; j<4; j++) {
        const limb = branch(5,color,...trunk,side*(11+variation(7)),6+5*j+variation(5),1);
        for (const sign of [-1,1]) {
          const tip = branch(5,color,...limb,sign*(11+variation(8)),variation(12),.69);
          const end = branch(5,color,...tip,side*(15+variation(9)),variation(7),.34);
          g.ellipsoid(5,end,[.74,.66,.72],color,[0,0,0],5);
        }
      }
    }
  }
  for (let i=0; i<9; i++) {
    const x = (i-4)*19 + variation(7), z = (i%3===0 ? 13 : -11)+variation(3), color=0x7faac7;
    g.ellipsoid(6,[x,-29,z],[3.5,6,3.6],color,[0,0,0],8);
    g.tube(6, [[x,50,z],[x-1,24,z],[x+2,-9,z],[x,-29,z],[x-2,-57,z],
      [x+1,-90,z],[x,-106,z],[x,-109,z]], [3,.7,1.4,2,1.2,1.4,3,7.8],color,7,20);
    for (let j=0; j<12; j++) branch(6,color,x,-85+j*11,z,variation(16),variation(10),.7);
  }
}

// A window across the junction of the inner and outer segments. Most of
// each neighboring compartment is outside this 3.4 µm longitudinal crop.
function cilium(g) {
  const cx=.5, cz=.22;
  function shell(id, color, x, z, profile, gap=1.13) {
    loft(g,id,color,profile.map(([y,r]) => range(41,i =>
      polar(x,y,z,r,Math.PI/2+gap + (tau-2*gap)*i/40))));
  }
  shell(0,0x438982,.07,0,[[-1.72,1.02],[-1.11,1],[-.8,.94],[-.68,.87],
    [-.59,.78],[-.53,.67]],.95);
  shell(0,0x58a392,cx,cz,[[-.48,.15],[-.46,.15],[.47,.15],[.49,.15]],1.46);
  for (const side of [-1,1]) {
    const lower = side<0, x = lower ? .07 : 0, gap = lower ? .95 : 1.31;
    const funnel = range(8,j=>{
      const t=j/7, angle=1.46+(gap-1.46)*t;
      const y = lower ? -.48-.05*Math.sqrt(t) : .49+.06*Math.sqrt(t);
      return range(41,i=>polar(cx+(x-cx)*t,y,cz*(1-t),.15+t*(lower ? .52 : .505),
        Math.PI/2+angle+(tau-2*angle)*i/40));
    });
    loft(g,0,0x539c94,funnel);
  }
  shell(0,0x4e9489,0,0,[[.55,.655],[.69,.66],[1.69,.66]],1.31);
  // Mitochondrial profiles in the ellipsoid. Open the front two for a view
  // of cristae, with illustrative fold geometry.
  for (const [x,z,open] of [[-.51,-.38,false],[.06,-.54,false],[.61,-.39,false],
    [-.6,.14,true],[-.15,.35,true],[.72,.28,false]]) {
    const top = -.68-g.random()*.16-(x>.4 && z>0 ? .28 : 0);
    const r = .167+g.random()*.029;
    shell(1,0xd37960,x,z,[[-1.72,r*.83],[-1.41,r],[-1.31,r*.96],
      [top-.14,r],[top-.055,r*.8],[top-.014,r*.46],[top,r*.035]],open ? 1.28 : 0);
    if (open) {
      for (let i=0; i<10; i++) {
        const y = top-.1-i*.093+g.random()*.02;
        if (y< -1.71) continue;
        const sign = i%2 ? 1 : -1;
        const p = [x+sign*.055,y,z-.027];
        g.ellipsoid(1,p,[.126,.019,.126],i%2 ? 0xffb085 : 0xe89d72,[.08,0,sign*(.09+g.random()*.08)],12);
        g.tube(1,[[p[0]-.096,y,z+.045],[p[0],y,z+.098],[p[0]+.096,y,z+.045]],
          .011,0xf4d395,6,8);
      }
    }
  }
  // Nine pairs around an empty center. A third element is present only
  // below the transition zone, in the mother centriole.
  for (let i=0; i<9; i++) {
    const a = i*tau/9;
    for (let j=0; j<3; j++) {
      const r=.089+.007*j, theta=a+j*.201;
      const p = y => polar(cx,y,cz,r,theta);
      g.tube(2,[p(-.8),p(-.5)],.0115,0xe78169,8,2);
      if (j<2) g.tube(3,[p(-.5),p(.5),p(1.68)],.0115,j ? 0xe9a34a : 0xffda7e,8,4);
      // The adjacent daughter centriole lies across the basal body.
      const q = x => [x,-.824+r*Math.cos(theta),.071+r*Math.sin(theta)];
      g.tube(2,[q(.06),q(.36)],.0115,0xc982a4,8,2);
    }
    const root = polar(cx,-.79,cz,.09,a);
    g.tube(2,[root,[root[0]-.034,-1.11,root[2]-.045],
      [root[0]-.105,-1.72,root[2]-.1]],.009,0xd69c83,5,6);
    for (let j=0; j<13; j++) {
      const y=-.44+j*.075;
      const point = polar(cx,y,cz,.122,a);
      g.tube(4,[polar(cx,y,cz,.097,a),point],.004,0xa495e1,5,1);
      for (const side of [-1,1]) {
        g.tube(4,[point,polar(cx,y,cz,.15,a+side*.145)],.004,0xd3bcf0,5,1);
      }
    }
  }
  for (let i=0; i<14; i++) {
    const u=i/13;
    g.mesh(2,new THREE.TorusGeometry(.096,.008,5,18).rotateX(Math.PI/2)
      .translate(cx-.105*u,-.827-.86*u,cz-.1*u),0xf4bb8e);
  }
  // The axoneme occupies a groove on the edge of the lamellar stack.
  // Show the first folds as short lobes near it, then broaden the discs.
  for (let i=0; i<33; i++) {
    const y=.565+i*.035, f=Math.min(1,.26+i*.098);
    const row = (h,r) => range(53,j => {
      const a=tau*j/52, t=Math.cos(a-.42);
      const radius = r*(.63-.206*Math.exp((t-1)*18));
      return [f*radius*Math.cos(a)+(1-f)*.362,y+h,f*radius*Math.sin(a)+(1-f)*.16];
    });
    const color = i<8 ? 0xefbc76 : 0xb4d4ad;
    const lower = row(-.01,.981), upper = row(.01,.981);
    loft(g,5,color,[lower,row(0,1),upper]);
    for (const face of [lower,upper]) {
      const center = [(1-f)*.362,face[0][1],(1-f)*.16];
      surface(g,5,color,[center,...face],range(52,j=>[0,j+1,j+2]).flat());
    }
  }
  // Transport vesicles are distributed schematically around the base.
  for (let i=0; i<44; i++) {
    const a=tau*g.random(), r=.022+g.random()*.017;
    const p=polar(cx,-.63-g.random()*.39,cz,.178+g.random()*.138,a);
    if (p[0]>.58 && p[1]<-.91) continue;
    g.ellipsoid(6,p,[r,r,r],i%2 ? 0x83d1c1 : 0xb4e6ce,[0,0,0],8);
  }
}

// Tomogram-sized window at the rod periphery. Construct contours in nm and
// convert to µm at the geometry boundary. Independent rounded outer / inner
// rim profiles leave a genuine lumen between the opposing membranes.
function discStack(g) {
  const um = p => p.map(v=>v*.001);
  const depth = x => 111+Math.sqrt(636**2-x**2)-636;
  const extent = 177;
  const count = 10, pitch = 35;
  for (let i=0; i<count; i++) {
    const y = (i-4.5)*pitch, axis = -34+g.random()*9, end = -43+g.random()*12;
    const tilt = (g.random()-.5)*.06;
    const point = (x,h,z) => um([x,y+h,z]);
    // Increasing offset d traces a parallel contour further inside the rim.
    // The incisure is a cleft open to cytoplasm, never a hole in a disc.
    function edge(d,h) {
      const path = [];
      const add = (x,z) => path.push(point(x,h,z));
      const a = axis-48, b = axis+48, r=36-d;
      for (let j=0; j<=9; j++) {
        const x = -extent+(a+extent)*j/9;
        add(x,depth(x)-d);
      }
      for (let j=1; j<=6; j++) {
        const t=j*Math.PI/12;
        add(a+r*Math.sin(t), depth(a)-36+r*Math.cos(t));
      }
      const center = axis+tilt*(end-75);
      for (let j=0; j<=10; j++) {
        const t = Math.PI*j/10;
        add(center-(12+d)*Math.cos(t), end-(12+d)*Math.sin(t));
      }
      for (let j=0; j<=6; j++) {
        const t=j*Math.PI/12;
        add(b-r*Math.cos(t),depth(b)-36+r*Math.sin(t));
      }
      for (let j=1; j<=13; j++) {
        const x=b+(extent-b)*j/13;
        add(x,depth(x)-d);
      }
      return path;
    }
    // Carry the same two surfaces around the incisure, labeling that
    // stretch of membrane separately so its shape can be isolated.
    const outer=[[28,10],[17,12],[12,13],[6,11.5],[2,7],[0,0]];
    const inner=[[28,2],[17,4],[12,5],[9,4],[7,2],[6.5,0]];
    const sections = [];
    for (const profile of [outer,inner]) {
      const pairs = profile.concat(profile.slice(0,-1).reverse().map(([d,h])=>[d,-h]));
      const rows = pairs.map(([d,h]) => edge(d,h));
      sections.push(rows);
      const rimTint = profile===outer ? 0x80c5ac : 0x518c82;
      loft(g,1,rimTint,rows.map(row=>row.slice(0,10)));
      loft(g,2,profile===outer ? 0xf0ac69 : 0xca7865,rows.map(row=>row.slice(9,34)));
      loft(g,1,rimTint,rows.map(row=>row.slice(33)));
    }
    for (const side of [0,-1]) {
      loft(g,1,0xa6ccb4,sections.map(rows=>rows.map(row=>row.at(side))));
    }
    // A sampled stretch of the three-row scaffold at the right-hand rim.
    // The repeats mark density peaks, without assigning a protein complex.
    for (let j=0; j<23; j++) {
      for (const row of [-1,0,1]) {
        const x=29+(j+Math.abs(row)*.5)*4.1;
        const p=point(x,row*5.2,depth(x)-(row===0 ? 3.8 : 5.6));
        g.ellipsoid(6,p,[.00155,.0018,.0052],row===0 ? 0x399181 : 0x64ab89,
          [-row*.43,x/636,0],5);
      }
    }
    for (const sign of [-1,1]) {
      const faces = [];
      for (const h of [10,2]) {
        const loop=edge(28,sign*h);
        loop.push(point(extent,sign*h,-118),point(-extent,sign*h,-118));
        const plan = loop.map(([x,,z])=>new THREE.Vector2(x,z));
        surface(g,0,h===10 ? 0x609f96 : 0x437d76,loop,THREE.ShapeUtils.triangulateShape(plan,[]).flat());
        faces.push([loop.at(-3), loop.at(-2),loop.at(-1),loop[0]]);
      }
      loft(g,0,0xafd4bc,faces);
    }
    // Sparse spacers show the two kinds of gap. Their locations, detailed
    // shapes and number are illustrative.
    if (i<count-1) {
      for (let j=0; j<24; j++) {
        const x = -extent+6+g.random()*(2*extent-12);
        if (Math.abs(x-axis)<55) continue;
        const near = j%2===0;
        const z = near ? depth(x)-13 : -110+g.random()*147;
        const h = near ? 12 : 9;
        g.tube(4,[point(x,h,z),point(x+1,17,z+1),point(x,pitch-h,z)],
          [.0028,.0019,.0028],0xe98271,6,3);
      }
    }
    for (const x of [-163,-142,-127,153,165]) {
      g.tube(4,[point(x,0,depth(x)-1),point(x+1.4,0,depth(x)+20)],
        .0026,0xe98271,6,2);
    }
    if (i===count-1) {
      // Only sample the exposed face; dots are relief, not molecule counts.
      for (let j=0; j<500; j++) {
        const x = -171+342*g.random(), z=-112+179*g.random();
        if (Math.abs(x-axis)<55 && z>end-48) continue;
        g.ellipsoid(5,point(x,9.7,z),[.0024,.0017,.0022],j%3 ? 0xb4d793 : 0xd9d793,[0,0,0],6);
      }
    }
  }
  // Two cut edges of the same membrane. A front window exposes the rims.
  for (const [start,end] of [[-extent,-109],[136,extent]]) {
    const arc = (d,y) => range(12,i=>{
      const wave = 9*Math.sin(y*.035)+4*Math.sin(y*.08);
      const x = start+(end-start)*i/11+wave*(start<0 ? i : 11-i)/11;
      return um([x,y,depth(x)+d+1.8*Math.sin(x*.08+y*.048)]);
    });
    const layers = [17,24].map(d=>range(34,i=>arc(d,-180+i*360/33)));
    for (const layer of layers) loft(g,3,0x926b9f,layer);
    for (const side of [0,-1]) {
      loft(g,3,0xe2b9c5,layers.map(layer=>layer.map(row=>row.at(side))));
      loft(g,3,0xe2b9c5,layers.map(layer=>layer.at(side)));
    }
  }
}

export const retina = {
  name: 'Retina',
  intro: 'Follow a mouse rod from a retinal section through its connecting cilium to the edge of a disc stack.',
  sources: [
    ['Kolb · Photoreceptors', 'https://www.ncbi.nlm.nih.gov/books/NBK11522/'],
    ['Mouse retina · Layer thickness', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3695045/'],
    ['Mouse rods and cones · Dimensions', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2877390/'],
    ['Photoreceptor sensory cilia · Structure', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11216635/'],
    ['Nickell et al. · Rod disc dimensions, Table I', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2064290/'],
    ['Lewis et al. · Disc incisures', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10361718/'],
    ['Rod rim scaffold · Three rows of repeats', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8758146/']
  ],
  levels: [
    {
      title: 'Retinal layers',
      description: 'Light enters from below, opposite the signal path. The cell density is reduced and branch patterns are illustrative.',
      structures: [
        ['Pigment epithelium', 'Apical processes reach between the outer segment tips.'],
        ['Rods', 'Slender 24 µm outer segments lead to staggered cell bodies in the outer nuclear layer.'],
        ['Cones', 'Shorter, tapered outer segments and broader synaptic pedicles distinguish the cones.'],
        ['Bipolar cells', 'These cells span the two plexiform layers, with terminals at different depths.'],
        ['Horizontal and amacrine cells', 'Horizontal cells branch near photoreceptor terminals. Amacrine cells arborize in the inner plexiform layer.'],
        ['Ganglion cells', 'Dendrites fan into the inner plexiform layer. Axons run along the vitreous face.'],
        ['Müller glia', 'These glial cells span the neural retina and widen into endfeet on the vitreous side.']
      ],
      build: section
    },
    {
      title: 'Rod photoreceptor',
      description: 'A cutaway at the junction of the two segments. The connecting cilium is 1 µm long and 300 nm across. The rest of the rod lies outside the view.',
      structures: [
        ['Cell membrane', 'The outer segment sits above the inner segment. A window exposes the ciliary shaft.'],
        ['Mitochondria', 'Long mitochondria fill the inner segment ellipsoid. Selected cut faces show simplified cristae.'],
        ['Basal body and rootlet', 'Nine microtubule triplets form the mother centriole. Its neighbor lies across the base.'],
        ['Axoneme', 'Nine microtubule doublets encircle the ciliary lumen, with no central pair.'],
        ['Y-links', 'Forked links bridge doublets and membrane. Their number and spacing are illustrative.'],
        ['Disc stack', 'The basal folds broaden into flattened discs. The folds and their enclosure are simplified here.'],
        ['Vesicles', 'A sample of small vesicles near the base indicates the transport compartment.']
      ],
      build: cilium
    },
    {
      title: 'Outer segment discs',
      description: 'A window through ten mature mouse rod discs. The 35 nm repeat and 4 nm lumen follow cryo-electron tomography. Rotate to see the paired membranes.',
      structures: [
        ['Disc membranes', 'Two 8 nm membrane profiles face each other across a 4 nm lumen. Flat cut faces expose the gap.'],
        ['Disc rims', 'Each rounded, 26 nm thick rim folds the disc membrane back on itself.'],
        ['Incisure', 'A narrow cleft in each mature mouse rod disc opens to cytoplasm. Its depth and alignment vary here.'],
        ['Plasma membrane', 'Violet strips flank the cutaway. The gap between membrane and disc edges averages about 17 nm.'],
        ['Spacers', 'Examples bridge adjacent discs or link rims to the plasma membrane. Shape and number are schematic.'],
        ['Protein relief', 'Dots on the top face suggest rhodopsin-rich membrane. Their positions and density are illustrative.'],
        ['Rim scaffold', 'A sample at the right edge marks 4.1 nm repeats in three offset rows. The shapes represent density peaks.']
      ],
      build: discStack
    }
  ]
};
