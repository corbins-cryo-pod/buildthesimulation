import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh,
  MeshLambertMaterial, Uint8BufferAttribute, Vector3 } from 'three';
import { LeafCoordinates } from './exterior-leaf-material.js';
import { admitsExteriorVolume } from './exterior-sightlines.js';

const up = new Vector3(0,1,0);
const finite = Number.isFinite;
const rng = seed => () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0)/4294967296);

// The authors exported whole stands in each mesh, including vines. Seek
// broad, upright faces on the lower stems. Preserve their actual material,
// pigment and texture registration across the junction with the new wood.
function barkFaces(forest) {
  const sectors = Array.from({length:4},()=>[]);
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), n = new Vector3();
  forest.updateWorldMatrix(true,true);
  forest.traverseVisible(mesh => {
    const mat = mesh.material;
    if (!mesh.isMesh || mesh.isInstancedMesh || !mat?.visible ||
        !['Weathered banyan cortex and fluted bark','Fig bark and woody growth'].includes(mat.name)) return;
    const {index,attributes:{position,color,uv}} = mesh.geometry;
    if (!position || !index || !color || !uv) return;
    const get = (p,i) => p.fromBufferAttribute(position,index.getX(i)).applyMatrix4(mesh.matrixWorld);
    for (let i=0;i+2<index.count;i+=3) {
      get(a,i);
      if (a.y>11 || a.x*a.x+a.z*a.z>29*29) continue;
      get(b,i+1); get(c,i+2);
      n.crossVectors(b.sub(a),c.sub(a));
      const area = n.length();
      if (area<.049 || Math.abs(n.y)>.42*area || Math.max(Math.abs(b.y),Math.abs(c.y))<.22) continue;
      a.addScaledVector(b,1/3).addScaledVector(c,1/3);
      const {x,z} = a, r = Math.hypot(x,z);
      if (r<15.8 || r>28) continue;
      n.setY(0).normalize();
      const facing = -(x*n.x+z*n.z)/r;
      if (facing<-.55) continue;
      const score = .29*facing + Math.min(.65,Math.sqrt(area)) - .12*(r-18);
      sectors[(x>0?1:0)+(z>0?2:0)].push({p:a.clone(),n:n.clone(),mat,i,mesh,score});
    }
  });
  return sectors;
}

function batch(leaves) {
  const xyz=[], colors=[], uv=[], faces=[], blades=leaves && new LeafCoordinates();
  function vertex(p,tint,u,v) {
    const id=xyz.length/3;
    xyz.push(p.x,p.y,p.z);
    if (leaves) blades.push(u,v);
    else uv.push(u,v);
    for (const value of [tint.r,tint.g,tint.b]) colors.push(Math.min(255,Math.round(value*255)));
    return id;
  }
  function tri(a,b,c) { faces.push(a,b,c); }
  function publish(group,material,name) {
    if (!faces.length) return;
    const g=new BufferGeometry();
    g.setIndex(faces);
    g.setAttribute('position',new Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new Uint8BufferAttribute(colors,3,true));
    if (leaves) blades.attach(g);
    else g.setAttribute('uv',new Float32BufferAttribute(uv,2));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const mesh=new Mesh(g,material);
    mesh.name=name;
    mesh.receiveShadow=true;
    group.add(mesh);
  }
  return {vertex,tri,publish};
}

// A buttress is a tall, pinched fin becoming a rounded surface root. The
// two skirts follow separate samples of the slope. Reject the whole run at
// a cliff, stream or path instead of stretching a triangle across a gap.
function trace(soil,p,n,length,width,bend,secondary) {
  const side=n.clone().cross(up), rows=[];
  const steps=secondary ? [0,.22,.42,.64,.83,1] : [0,.055,.135,.24,.38,.52,.69,.85,1];
  for (const t of steps) {
    const center=p.clone().addScaledVector(n,length*t).addScaledVector(side,
      bend*length*t*(.45+Math.sin(5*t)));
    const w=width*(1-.86*t)*(.82+.36*Math.sin(t*5));
    const left=center.clone().addScaledVector(side,-w), right=center.clone().addScaledVector(side,w);
    for (const q of [left,center,right]) {
      q.y=soil(q.x,q.z);
      if (!finite(q.y)) return;
    }
    const h=p.y-(rows[0]?.center.y ?? center.y);
    const last=rows.at(-1);
    if (h<=.02 || Math.abs(left.y-right.y)>w*2 ||
        (last && Math.abs(center.y-last.center.y)>length*(t-last.t)*.94+.025)) return;
    const rise=h*(1-t)**(secondary?1.8:5) + width*(1-t)*Math.sin(t*3.3);
    const top=center.clone();
    top.y+=rise-.027*t**8;
    if (!admitsExteriorVolume(center.x,center.y-w-.08,center.z,w+.08,rise+2*w+.14)) return;
    rows.push({left,center,right,top,t});
  }
  return rows;
}

// Preserve the GLB quantized UV transform. Start at the triangle's own UV
// centroid and continue its projection down the root in world metres.
function barkSurface({mesh,i,p,mat}) {
  const {index,attributes:{color,uv}}=mesh.geometry;
  const tint=new Color(0,0,0);
  let u=0, v=0;
  for(let j=i;j<i+3;j++) {
    const k=index.getX(j);
    tint.add(new Color().fromBufferAttribute(color,k));
    u+=uv.getX(k); v+=uv.getY(k);
  }
  tint.multiplyScalar(1/3);
  const scale=mat.map?.repeat ?? {x:1,y:1};
  const fig=mat.name==='Fig bark and woody growth';
  return (out,q,value)=>{
    const x=q.x-p.x, y=q.y-p.y, z=q.z-p.z;
    const du=fig ? .53*x-.37*z : .629*x-.5695*z;
    const dv=fig ? .55*y : .46*y;
    return out.vertex(q,tint.clone().multiplyScalar(value),u/3+du/scale.x,v/3+dv/scale.y);
  };
}

function ridge(out,rows,bark,secondary) {
  const profile=secondary ? [[-1,0],[-.76,.72],[0,1],[.76,.72],[1,0]]
    : [[-1,0],[-.81,.22],[-.48,.65],[-.28,.91],[0,1],[.31,.89],[.45,.56],[.75,.27],[1,0]];
  let prev;
  for (const {left,center,right,top,t} of rows) {
    const row=profile.map(([side,f])=>{
      const q=center.clone().lerp(side<0?left:right,Math.abs(side));
      q.y=(q.y-.066)*(1-f)+top.y*f;
      return bark(out,q,.46+.63*f+.08*Math.sin(side*12+t*5));
    });
    // The heel is sunk into the measured trunk. Close its back as well
    // for leaning stems and forks along the exposed side of a buttress.
    if (!prev) {
      const heel=center.clone().sub(rows[1].center).setY(0).normalize();
      heel.multiplyScalar(secondary?.038:.084).add(center);
      heel.y-=.066;
      const foot=bark(out,heel,.42);
      for (let j=1;j<row.length;j++) out.tri(foot,row[j],row[j-1]);
    } else {
      for (let j=1;j<row.length;j++) {
        out.tri(prev[j-1],prev[j],row[j]);
        out.tri(prev[j-1],row[j],row[j-1]);
      }
    }
    prev=row;
  }
}

const moss=new Color('#627339'), shade=new Color('#263a23'), flush=new Color('#afbc55');
const fronds=[0x497441,0x558750,0x809847].map(c=>new Color(c));

// Small hummocks nest into the actual crest, with darker margins and an
// uneven upper ridge. Folded strap leaves emerge from the bark pocket.
function cushions(out,rows,n,random) {
  const side=n.clone().cross(up);
  for (const i of [1,2,3,4]) {
    const q=rows[i].top, r=.036+.043*random();
    const axis=rows[i+1].top.clone().sub(rows[i-1].top).normalize();
    const normal=side.clone().cross(axis).normalize();
    const peak=out.vertex(q.clone().addScaledVector(normal,r*.53),
      moss.clone().lerp(flush,random()*.57));
    const rim=[];
    for (let j=0;j<7;j++) {
      const angle=j*2*Math.PI/7;
      const p=q.clone().addScaledVector(side,r*Math.cos(angle)*(.6+.4*random()))
        .addScaledVector(axis,r*Math.sin(angle)*1.67).addScaledVector(normal,-r*.45);
      rim.push(out.vertex(p,shade.clone().lerp(moss,random()*.65)));
    }
    for(let j=0;j<7;j++) out.tri(peak,rim[j],rim[(j+1)%7]);
  }
}

function fern(out,base,n,random,high=false) {
  const side=n.clone().cross(up), count=high ? 10 : 7;
  for(let i=0;i<count;i++){
    const a=(i/(count-1)-.5)*2.66+.16*(random()-.5);
    const dir=n.clone().multiplyScalar(Math.cos(a)).addScaledVector(side,Math.sin(a));
    const across=dir.clone().cross(up), tint=fronds[Math.floor(random()*fronds.length)];
    const l=high ? .24+.11*random() : .19+.15*random();
    const droop=high ? .31+1.01*random() : .25+.93*random();
    const arch=high ? .97+.18*Math.cos(i*2.4) : .99;
    const start=out.vertex(base,shade,0,0);
    let prev;
    for(const t of [.23,.53,.79]) {
      const mid=base.clone().addScaledVector(dir,l*t).addScaledVector(up,l*(arch*t-droop*t*t));
      const w=l*(high?.15:.106)*Math.sin(t*Math.PI)**.7;
      const row=[-1,0,1].map(s=>out.vertex(mid.clone().addScaledVector(across,s*w)
        .addScaledVector(up,Math.abs(s)*w*.42),s?tint:tint.clone().lerp(flush,.42),s,t));
      for(let j=0;j<2;j++){
        if (!prev) out.tri(start,row[j],row[j+1]);
        else {
          out.tri(prev[j],row[j],row[j+1]);
          out.tri(prev[j],row[j+1],prev[j+1]);
        }
      }
      prev=row;
    }
    const tip=out.vertex(base.clone().addScaledVector(dir,l).addScaledVector(up,l*(arch-droop)),tint,0,1);
    out.tri(prev[0],tip,prev[1]); out.tri(prev[1],tip,prev[2]);
  }
}

// A few larger rosettes occupy the next tier up. Follow the surveyed lean
// of each stem by looking for another actual triangle above its root collar.
function upperGardens(out,sector,accepted,soil,walk) {
  const placed=[];
  for(const root of accepted) {
    const {p,n}=root;
    if(placed.some(q=>q.distanceToSquared(p)<2.25)) continue;
    for(const face of sector) {
      const {x,y,z}=face.p;
      if(y-p.y<.82 || y-p.y>2.1 || (x-p.x)**2+(z-p.z)**2>.58 || face.n.dot(n)<.66) continue;
      // On long upright faces, move a little towards the highest corner
      // to leave room for the older blades to hang below the insertion.
      const {index,attributes:{position}}=face.mesh.geometry;
      const top=face.p.clone(), v=new Vector3();
      for(let i=face.i;i<face.i+3;i++){
        v.fromBufferAttribute(position,index.getX(i)).applyMatrix4(face.mesh.matrixWorld);
        if(v.y>top.y) top.copy(v);
      }
      const base=face.p.clone().lerp(top,.1);
      if(!admitsExteriorVolume(base.x,base.y-.19,base.z,.36,.52) ||
          walk?.contains(base.x,base.z,.55) || !finite(soil(base.x,base.z))) continue;
      fern(out,base,face.n,rng(Math.round(p.x*3721+p.z*937)),true);
      placed.push(p);
      break;
    }
    if(placed.length===2) break;
  }
}

export function createExteriorRoots({forest,sampleGround,sampleWater,walk,detailed}={}) {
  const group=new Group(), hosts=[];
  group.name='Forest floor | fluted roots and bark gardens';
  group.userData.hosts=hosts;
  if (!forest?.isObject3D || typeof sampleGround!=='function') return group;
  function soil(x,z) {
    if (walk?.contains(x,z,.18)) return;
    const y=sampleGround(x,z);
    if (!finite(y)) return;
    const water=sampleWater?.(x,z);
    if (!finite(water) || water<y-.04) return y;
  }
  let green;
  const occupied=[];
  for(const sector of barkFaces(forest)) {
    const wood=batch(false), leaves=batch(true), accepted=[];
    for(const face of sector.sort((a,b)=>b.score-a.score).slice(0,550)) {
      const {p,n}=face;
      if (occupied.some(h=>{
        const d=Math.hypot(h.p.x-p.x,h.p.z-p.z);
        return d<.33 || (d<1.1 && n.dot(h.n)>.52);
      })) continue;
      const h=p.y-soil(p.x,p.z);
      if (!(h>.69 && h<1.86)) continue;
      const random=rng(Math.round(p.x*15131)^Math.round(p.z*7949));
      const width=.105+.064*random(), length=.84+.57*random()+.23*h;
      const bend=.32*(random()-.5);
      const rows=trace(soil,p,n,length,width,bend,false) ||
        trace(soil,p,n,length*.65,width,bend,false);
      if (!rows) continue;
      const bark=barkSurface(face);
      ridge(wood,rows,bark,false);
      const fork=rows[4].top;
      const branch=n.clone().applyAxisAngle(up,(random()<.5?-1:1)*(.55+.43*random()));
      const twigs=trace(soil,fork,branch,length*.57,width*.41,-bend,true);
      if (twigs) ridge(wood,twigs,bark,true);
      const full=detailed && random()<.7 && !walk?.contains(p.x,p.z,.45) &&
        admitsExteriorVolume(p.x,p.y-.35,p.z,.36,.72);
      cushions(leaves,rows,n,random);
      if(full) fern(leaves,p,n,random);
      occupied.push(face);
      accepted.push(face);
      hosts.push({bark:p.toArray(),tip:rows.at(-1).top.toArray(),rootlet:twigs?.at(-1).top.toArray(),
        epiphyte:!!full});
      if (accepted.length===(detailed?9:4)) break;
    }
    if (!accepted.length) continue;
    if (detailed) upperGardens(leaves,sector,accepted,soil,walk);
    green??=new MeshLambertMaterial({name:'Cushion moss and strap ferns',vertexColors:true,side:DoubleSide});
    wood.publish(group,accepted[0].mat,'Buttress ridges and forking surface roots');
    leaves.publish(group,green,'Epiphytic pockets on the root flares');
  }
  return group;
}
