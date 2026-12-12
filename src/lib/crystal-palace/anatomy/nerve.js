import * as THREE from 'three';

const {sin, cos, PI} = Math;
const tau = 2*PI;
const range = (n, fn) => Array.from({length:n}, (_,i) => fn(i));

function surface(g,id,color,vertices,faces) {
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute('position',new THREE.Float32BufferAttribute(vertices.flat(),3));
  mesh.setIndex(faces);
  mesh.computeVertexNormals();
  g.mesh(id,mesh,color);
}

// Sweep a closed profile around an axis or along the curvature of a small
// sample. Keep the section faces flat so the wrap boundaries stay readable.
function sweep(g,id,color,path,map,steps,closed=false) {
  const n=path.length, vertices=[], faces=[];
  for (let j=0;j<(closed?steps:steps+1);j++) {
    for (const [x,y] of path) vertices.push(map(x,y,j/steps));
  }
  for (let j=0;j<steps;j++) {
    const a=j*n, b=(closed?(j+1)%steps:j+1)*n;
    for (let i=0;i<n;i++) {
      const k=(i+1)%n;
      faces.push(a+i,a+k,b+i, b+i,a+k,b+k);
    }
  }
  if (!closed) {
    for (const t of [0,1]) {
      const offset=vertices.length, edge=path.map(([x,y])=>map(x,y,t));
      vertices.push(...edge);
      // Re-triangulate a warped thin membrane in its final cutting plane.
      const profile=edge.every(p=>p[2]===edge[0][2])?edge:path;
      const caps=THREE.ShapeUtils.triangulateShape(profile.map(([x,y])=>new THREE.Vector2(x,y)),[]);
      for (const [i,j,k] of caps) faces.push(offset+i,offset+(t?j:k),offset+(t?k:j));
    }
  }
  surface(g,id,color,vertices,faces);
}

function trunk(g) {
  // Local z follows the nerve. Expose staggered sections of five fascicles.
  const aim=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),
    new THREE.Vector3(-.28,.58,.77).normalize());
  const xyz=(x,y,z)=>{
    // A common small warp carries every cut together, including the vessels.
    const wave=1+.017*sin(y*.022+x*.015)+.014*cos(x*.024-y*.014);
    return new THREE.Vector3(x*wave,y*wave,z+wave*(.014*x+.033*y))
      .applyQuaternion(aim).toArray();
  };
  const oval=(x,y,rx,ry,phase)=> (r,z,a)=>{
    const d=r*(1+.025*sin(a*3+phase)+.017*cos(a*5-phase));
    return xyz(x+d*rx*cos(a),y+d*ry*sin(a),z);
  };
  function shell(id,map,inner,outer,start,end,color,sides=48) {
    sweep(g,id,color,[[inner,start],[outer,start],[outer,end],[inner,end]],
      (r,z,t)=>map(r,z,t*tau),sides,true);
  }
  function solid(id,map,r,start,end,color,sides=48) {
    const points=[map(0,start,0),map(0,end,0)], faces=[];
    for (let i=0;i<sides;i++) {
      const a=2+2*i, b=2+2*((i+1)%sides);
      points.push(map(r,start,i*tau/sides),map(r,end,i*tau/sides));
      faces.push(a,b,b+1,a,b+1,a+1,1,a+1,b+1,0,b,a);
    }
    surface(g,id,color,points,faces);
  }
  function strands(id,map,n,a,b,r,color) {
    for (let i=0;i<n;i++) {
      const phase=tau*g.random(), lean=(g.random()-.5)*.22;
      const path=range(6,j=>map(1,(b-a)*j/5+a,tau*i/n+lean*j/5+.038*sin(phase+j*1.4)));
      g.tube(id,path,[r*.2,r,r*.75,r,r*.9,r*.12],color,4,8);
      if (i%3===1) {
        const t=1+Math.floor(3*g.random());
        g.tube(id,path.slice(t-1,t+2),[.15*r,1.75*r,.15*r],id?0x3c776f:0x9f6457,5,4);
      }
    }
  }
  const epi=oval(0,0,243,220,1);
  solid(0,epi,.921,-222,-42,0x955952,72);
  shell(0,epi,.92,1,-222,-10,0xe8ac82,72);
  strands(0,epi,88,-222,-10,2.8,0xeec697);
  // Color follows vessel family. Each branch joins its longitudinal trunk.
  for (const [a,color,r] of [[.23,0x9a4755,10],[.35,0x766487,8],[2.1,0xb85346,8],
      [4,0x935850,7],[4.85,0x9e4646,9],[5,0x545578,7]]) {
    const along=z=>a+.081*sin(z/41+a);
    g.tube(5,range(9,i=>epi(i===8 ? .961 : 1.018,-222+26*i,along(-222+26*i))),r,color,10,18);
    for (const z of [-194,-125]) {
      const path=range(7,j=>epi(j===6 ? .962 : 1.011,z+j*15+7*sin(j*2.2+a),along(z)+j*.13+.032*sin(a*j)));
      const branch=range(6,j=>epi(j===5 ? .955 : 1.009,z+30+j*7,along(z)+.26-j*.073));
      g.tube(5,branch,[.27*r,.24*r,.2*r,.16*r,.1*r,.07*r],color,5,10);
      g.tube(5,path,range(7,j=>r*(.55-.067*j)),color,6,13);
    }
  }
  // The model samples myelinated profiles only. Pack disks in normalized
  // fascicle coordinates, keeping irregular margins free of crossing fibers.
  const bundles=[[-63,72,87,159],[104,83,61,75],[82,-68,78,122],[-69,-96,61,55],[-156,-25,40,80]];
  for (const [k,[x,y,r,h]] of bundles.entries()) {
    const edge=oval(x,y,r,r,k), z=h+5;
    shell(1,edge,.94,1,-42,h,k%2?0x65aaa0:0x76b99d);
    shell(1,edge,.969,.982,h,h+.65,0xb3e1c6);
    strands(1,edge,24,-40,h,1.35,0x9dd4b3);
    solid(2,edge,.941,-42,z,0xbb8576);
    const profiles=[];
    for (let j=0;j<r*24;j++) {
      const radius=2+g.random()*5.25;
      const angle=tau*g.random(), d=Math.sqrt(g.random())*(r*.89-radius);
      const cx=d*cos(angle), cy=d*sin(angle);
      if (profiles.some(([u,v,q])=>(u-cx)**2+(v-cy)**2 < ((q+radius)*1.042+.12)**2)) continue;
      profiles.push([cx,cy,radius]);
      const fiber=oval(x+cx,y+cy,radius,radius,g.random()*tau);
      const inner=.56+g.random()*.17;
      const end=z+2+g.random()*5+(k===0?Math.max(0,1-d/46)*37:0);
      shell(3,fiber,inner,1,z-.3,end,g.random()>.5?0x304f55:0x496771,10);
      // A short exposed axon cap projects beyond each myelin rim.
      const points=[xyz(x+cx,y+cy,end+1.45)];
      const faces=[];
      for (let i=0;i<10;i++) {
        points.push(fiber(inner,end,i*tau/10),fiber(inner*.98,end+1.45,i*tau/10));
        const a=1+2*i, b=1+2*((i+1)%10);
        faces.push(a,b,b+1,a,b+1,a+1,0,a+1,b+1);
      }
      surface(g,4,g.random()>.3?0xf8c079:0xefa974,points,faces);
    }
  }
  for (const [x,y,z,r] of [[10,-6,56,9],[24,3,54,6],[-4,-164,33,8],[-106,-24,39,5]]) {
    const wall=oval(x,y,r,r,x);
    shell(5,wall,.56,1,-43,z,0xcf6151,18);
    solid(5,wall,.57,-43,z-2,0x762d35,18);
  }
}

// One two-dimensional turn of compact myelin opens into a cytoplasmic
// loop. The inner wraps terminate furthest from the node. Dimensions in µm.
const pitch=.016, loopPitch=.075, turns=53;
const neck=j=>.067+Math.min(10,j)*pitch;
function wrap(c,j,end,bends,halfWidth=.0065) {
  const h=.108+j*pitch;
  const arm=s=>[
    ...[end,...bends.filter(x=>x<end && x>c+.05)].map(x=>[x,h+s*halfWidth]),
    [c+.031,h+s*halfWidth],[c+.009-s*.7*halfWidth,h-.009+s*.7*halfWidth],
    [c-s*halfWidth,h-.031],[c-s*halfWidth,neck(j)]
  ];
  return [...arm(1),...arm(-1).reverse()];
}
function loop(c,j) {
  const h=neck(j);
  return [[-.0065,h],[-.026,h-.009],[-.033,h-.028],[-.031,.016],[-.022,.004],
    [.022,.004],[.031,.016],[.033,h-.028],[.026,h-.009],[.0065,h]].map(([x,y])=>[c+x,y]);
}

export function nodalRadius(y) {
  const u=Math.abs(y);
  return 1.12+.15*Math.min(1,Math.max(0,(u-.5)/.95))
    +.64*Math.min(1,Math.max(0,(u-1.45)/1.95))+.14*Math.min(1,Math.max(0,(u-3.4)/1.1));
}

function node(g) {
  const tilt=.62, end=6.7, knots=[4.5,3.4,1.45,.5];
  const xyz=(x,y,z)=>{
    x+=.12*sin(.73*y)+.05*sin(z*3);
    return [cos(tilt)*x+sin(tilt)*y,cos(tilt)*y-sin(tilt)*x,z];
  };
  const radial=(y,r,a)=>xyz(r*cos(a),y,r*sin(a));
  const radius=nodalRadius;
  const ring=(y,r,t)=>radial(y,r,1.72+t*(tau-1.72));
  const axis=[-end,...knots.map(x=>-x),...knots.slice().reverse(),end];
  // Remove the front of the axolemma as well to reveal the cytoskeleton.
  sweep(g,0,0xe99863,[...axis.map(y=>[y,radius(y)]),...axis.slice().reverse().map(y=>[y,radius(y)-.038])],ring,16);
  for (const side of [-1,1]) {
    const bend=(x,d,t)=>ring(side*x,radius(x)+d,t);
    for (let j=0;j<turns;j++) {
      const c=.54+(turns-1-j)*loopPitch;
      sweep(g,1,j%2?0x4b817a:0x91c9b4,wrap(c,j,end,knots),bend,16);
      sweep(g,2,j%2?0xe1bd72:0xebd9aa,loop(c,j),bend,16);
    }
    // The inner tongue fills the region just inside the first compact wrap.
    sweep(g,3,0x87b6ac,[[end,.015],[4.51,.015],[4.48,.049],[4.51,.1],[end,.1]],bend,16);
    const collar=[end,...knots.slice(0,3),.65];
    sweep(g,3,0x66a796,[...collar.map(x=>[x,1.035]),[.49,1.01],[.413,.89],[.441,.67],[.509,.58],
      [.527,.91],...collar.slice().reverse().map(x=>[x,.95])],bend,16);
    for (let i=0;i<=28;i++) {
      const a=1.74+(tau-1.74)*i/28;
      const sway=(g.random()-.5)*.25;
      const path=[[.49,1.91],[.35,1.72],[.29,1.48],[.24,.23*g.random()+1.2]]
        .map(([x,r],k)=>radial(side*(x-.047*g.random()*k),r,a+k*sway/3));
      g.tube(4,path,[.091,.077,.061,.037],0xe39390,7,7);
    }
    for (let i=0;i<22;i++) {
      const path=range(6,j=>bend(.7+j*1.18,1.032,(i+.5+.16*sin(2*j+i))/22));
      g.tube(3,path,[.008,.022,.016,.029,.018,.007],0x91c9b7,4,7);
    }
    for (const [a,x] of [[.24,4.2],[1.77,2.4],[1.3,5.9]]) {
      const r=radius(x)-.29;
      g.ellipsoid(6,radial(side*x,r,a),[.21,.56,.21],0xcd6e64,[0,0,-tilt],16);
    }
  }
  for (let i=0;i<51;i++) {
    const a=tau*i/51, d=.12+g.random()*.77;
    const path=axis.map((y,k)=>radial(y,radius(y)*d,a+.068*sin(i+k*1.9)));
    g.tube(5,path,i%5 ? .005 : .0125,i%5?0xfdd288:0xba7657,5,15);
  }
}

function junction(g) {
  // A curved 800 nm window near the inner end of one paranode, aligned
  // with the axon. The 16 nm repeat is the same as in the cellular view.
  // Undulations are shared by the membrane, loops, bands and glial layers.
  // Subdivide long segments before bending so adjacent layers stay separated.
  const warp=([x,y,z])=>[
    x+.003*sin(x*27+y*32+z*21),y+.072*x+.006*sin(17*x+12*z)+.002*cos(54*x+27*z)-.25*z*z,z
  ];
  const bend=(x,y,t)=>warp([x,y,.16-.32*t]);
  const grid=range(25,i=>i*.032-.384);
  function conform(profile) {
    return profile.flatMap(([x,y],i)=>{
      const [u,v]=profile[(i+1)%profile.length];
      const n=Math.max(1,Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))/.032));
      return range(n,j=>[x+(u-x)*j/n,y+(v-y)*j/n]);
    });
  }
  function membrane(path,center) {
    sweep(g,0,0x8fc7b7,conform(path),bend,12);
    // The dark stripe marks apposed cytoplasmic surfaces at the cut edge.
    sweep(g,0,0x294f55,conform(center),(x,y,t)=>bend(x,y,-.001+t*.04),1);
  }
  for (let j=0;j<15;j++) {
    const c=.18-j*loopPitch+.0028*sin(1.8*j), h=.108+j*pitch;
    if (j>=8) {
      const band=w=>[[-.4,h+w],[.4,h+w],[.4,h-w],[-.4,h-w]];
      membrane(band(.0065),band(.0016));
      continue;
    }
    membrane(wrap(c,j,.4,grid.slice().reverse()),wrap(c,j,.4,grid.slice().reverse(),.0016));
    const bulb=loop(c,j).map(([x,y])=>[x+.0035*sin(y*50+j)*sin(PI*(y-.004)/(neck(j)-.004)),
      y+.0045*sin(j*4)*sin(PI*(y-.004)/(neck(j)-.004))]);
    sweep(g,1,0x9f7051,bulb,bend,12);
    // The cut surface marks the cytoplasm inside each noncompact loop.
    sweep(g,1,0xffdb8a,bulb.map(([x,y])=>[c+(x-c)*.78,y+.007-.014*(y-.004)/(neck(j)-.004)]),
      (x,y,t)=>bend(x,y,-.002+t*.1),2);
    for (const x of [c-.018,c,c+.018]) {
      sweep(g,2,0xd37c5a,[[x-.005,0],[x+.005,0],[x+.005,.004],[x-.005,.004]],bend,14);
    }
  }
  sweep(g,1,0xefbc80,conform([[.22,.031],[.241,.015],[.4,.015],[.4,.099],[.25,.099],[.22,.08]]),bend,12);
  sweep(g,3,0xf7b578,conform([[-.4,0],[.4,0],[.4,-.007],[-.4,-.007]]),bend,16);
  // The axoplasmic window shows the lumen of each microtubule in section.
  for (const [y,z] of [[-.042,.075],[-.084,-.009],[-.208,-.013],[-.307,-.004],[-.351,.08]]) {
    const map=(x,r,t)=>warp([x,y+r*cos(t*tau)+.007*sin(x*9),z+r*sin(t*tau)+.004*cos(x*6)]);
    const axis=range(17,i=>i*.05-.4);
    sweep(g,4,0xf6be67,[...axis.map(x=>[x,.0125]),...axis.slice().reverse().map(x=>[x,.0075])],map,14,true);
  }
  for (let j=0;j<23;j++) {
    const y=-.024-(j%9)*.042, z=-.146+.047*Math.floor(j/9);
    const path=range(12,i=>[i*.8/11-.4,y+.009*cos(i*.7+j),z+.007*sin(i*.97+j)]);
    g.tube(5,path.map(warp),.005,j%2?0xaf987d:0x9db4cc,7,22);
  }
  for (const y of [-.025,-.052,-.324,-.36]) {
    g.tube(5,range(13,i=>[i*.8/12-.4,y+.009*sin(i*.87+y*38),.138-.015*Math.cos(i*.6)]).map(warp),.005,0xe9cd93,7,24);
  }
  // A mitochondrion opened through its long axis. The inner membrane has
  // individual folds projecting into the matrix, with varying spans.
  const rim=(r,s)=>[.033+.298*r*cos(s),-.19+.111*r*sin(s),.135];
  for (const [r,color] of [[1,0xaa5260],[.90,0xe89078]]) {
    const geo=new THREE.SphereGeometry(1,48,24,PI,PI)
      .scale(.298*r,.111*r,.111*r).translate(.033,-.19,.135);
    const p=geo.attributes.position;
    for (let i=0;i<p.count;i++) p.setXYZ(i,...warp([p.getX(i),p.getY(i),p.getZ(i)]));
    g.mesh(6,geo,color);
    g.tube(6,range(53,i=>warp(rim(r,tau*i/52))),.0054,color,8,64);
  }
  for (let k=0;k<12;k++) {
    const phi=Math.acos((k-5.5)/6.3)*(k%2?1:-1);
    const [x,y]=rim(.9,phi), w=(.074+g.random()*.045)*sin(phi), d=.068*Math.abs(sin(phi));
    const arch=(u,v,t)=>warp([x+u+.012*sin(v*4+k+t),y-v*w,.135-t*d+.005*sin(7*v+k)]);
    sweep(g,6,0xffb17d,[[-.004,0],[.005,0],[.01,.27],[.011,.56],[.01,.91],[.004,1.19],[0,1.24],
      [-.01,1.17],[-.014,.83],[-.012,.56],[-.009,.28]],arch,12);
  }
}

export const nerve={
  name:'Nerve',
  intro:'From five fascicles to a Schwann cell junction. The synthetic profiles are independent of the 21 passive cables at the research desk.',
  sources:[
    ['Grinberg et al. · Human fascicles and perineurium','https://pmc.ncbi.nlm.nih.gov/articles/PMC2918421/'],
    ['Nodal narrowing in peripheral axons','https://pmc.ncbi.nlm.nih.gov/articles/PMC4575975/'],
    ['Peripheral myelin and its repeating layers','https://pmc.ncbi.nlm.nih.gov/articles/PMC10901618/'],
    ['Paranodal loops and axon–glia junctions','https://pmc.ncbi.nlm.nih.gov/articles/PMC3143265/'],
    ['Axonal microtubules and neurofilaments','https://pmc.ncbi.nlm.nih.gov/articles/PMC7202067/'],
    ['Perkins and Ellisman · Axonal mitochondria','https://pubmed.ncbi.nlm.nih.gov/20600951/']
  ],
  levels:[
    {
      title:'Nerve trunk',
      description:'Staggered cuts expose fascicles 80–174 µm across. The profiles sample myelinated fibers only. Packing and vessel paths are illustrative.',
      structures:[
        ['Epineurium','The outer connective tissue continues between fascicles and carries larger vessels.'],
        ['Perineurium','A sheath encircles each fascicle. Its thickness here is 3% of the fascicle diameter.'],
        ['Endoneurium','Fine connective tissue fills the spaces between individual nerve fibers within each sheath.'],
        ['Myelin','Dark rims show myelin in section. Fiber diameters range from about 4 to 14.5 µm.'],
        ['Axons','Gold centers show the axons. The nominal ratio of axon diameter to fiber diameter spans 0.56 to 0.73.'],
        ['Blood vessels','Longitudinal vessels branch over the trunk. Small open profiles mark vessels between fascicles.']
      ],
      build:trunk
    },
    {
      title:'Node of Ranvier',
      description:'The axon narrows through a 1 µm gap in the myelin. This window shows the tips of two Schwann cells. Their internodes extend beyond the cuts.',
      structures:[
        ['Axolemma','The axon membrane continues across the node. The modeled diameter falls from 4.1 to 2.24 µm.'],
        ['Compact myelin','The cut face exposes 53 layers per side. Each ring approximates a turn of a continuous spiral.'],
        ['Paranodal loops','Each layer opens into a cytoplasmic loop. The outer layers extend closer to the node.'],
        ['Schwann cytoplasm','Thin inner and outer collars flank compact myelin. The outer collar extends over the loops.'],
        ['Microvilli','Fine Schwann cell processes project toward the exposed nodal axolemma.'],
        ['Axon cytoskeleton','Selected longitudinal filaments trace the constriction. The internal network is sampled sparsely.'],
        ['Mitochondria','Elongated organelles lie among axonal filaments beside the node.']
      ],
      build:node
    },
    {
      title:'Myelin lamellae',
      description:'An 800 nm window through the paranode. Eight loops curve toward the axon. Layer pitch, cleft and filament sizes are representative model values.',
      structures:[
        ['Compact lamellae','Stacked membrane pairs repeat every 16 nm. Each turquoise sheet represents one compact wrap.'],
        ['Schwann cytoplasm','Gold interiors mark the loops beside the junction and the inner tongue on the right.'],
        ['Transverse bands','Rows of junctional densities span the modeled 4 nm cleft between glial loops and axolemma.'],
        ['Axolemma','A continuous membrane separates the axoplasm below from the narrow extracellular space above.'],
        ['Microtubules','These hollow tracks have a 25 nm outer diameter. Rotate the plate to see the open ends.'],
        ['Neurofilaments','Finer 10 nm filaments run along the axon. The model omits their side arms.'],
        ['Mitochondrion','The two boundary membranes enclose the matrix. Cristae extend inward from the inner membrane.']
      ],
      build:junction
    }
  ]
};
