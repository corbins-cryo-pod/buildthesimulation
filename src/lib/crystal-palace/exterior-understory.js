import { addPinna, sampledShoot } from './exterior-fronds.js';
import { LeafCoordinates } from './exterior-leaf-material.js';
// The low layer is a series of interlocking, contour-following drifts, not a
// circular hedge. Dimensions are in Palace world metres. All life in this
// planted collection is illustrative; these are growth forms, not survey data.
import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh,
  Matrix4, MeshLambertMaterial, Quaternion, Uint8BufferAttribute, Vector3,
} from 'three';
import { inRavineClearing } from './exterior-clearing.js';
import { admitsExteriorVolume } from './exterior-sightlines.js';

const TAU = 2 * Math.PI, GOLD = Math.PI * (3 - Math.sqrt(5));
const V = (x=0,y=0,z=0) => new Vector3(x,y,z);
const Y = V(0,1,0);
const C = hex => new Color(hex);
const radial = (angle,r,y=0) => V(Math.cos(angle)*r,y,Math.sin(angle)*r);
const lerp = (a,b,f) => a.clone().lerp(b,f);
const clamp = (n,min,max) => Math.min(max,Math.max(min,n));
const rnd = seed => () => ((seed = (Math.imul(1664525,seed) + 1013904223) >>> 0) / 4294967296);
const wrap = a => (a % TAU + TAU) % TAU;
export const understoryNames = ['Pinnate ground fern', 'Herringbone prayer plant', 'Creeping shingle vine', 'Fan of ginger paddles'];
const foliage = [
  ['#315839','#739347','#b8c56a'], ['#214936','#4e7d58','#b8bf81'],
  ['#385f4f','#6d9667','#9eb168'], ['#315c38','#709450','#bda657'],
].map(arr => arr.map(C));

function geometryBuilder() {
  const xyz=[], rgb=[], idx=[], uv=new LeafCoordinates();
  const vertex = (p,c,x,t) => {
    uv.push(x,t);
    const id = xyz.length/3;
    xyz.push(p.x,p.y,p.z);
    rgb.push(...[c.r,c.g,c.b].map(v=>Math.round(clamp(v,0,1)*255)));
    return id;
  };
  return {
    vertex, tri:(a,b,c)=>idx.push(a,b,c),
    finish(){
      const g=new BufferGeometry();
      uv.attach(g);
      g.setIndex(idx);
      g.setAttribute('position',new Float32BufferAttribute(xyz,3));
      g.setAttribute('color',new Uint8BufferAttribute(rgb,3,true));
      g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();
      return g;
    },
  };
}

// Tapering folded strip, used only for fine petioles and the runner's stem.
// Opaque two-sided geometry, not alpha-masked planes.
function stalk(b,points,width,color){
  const q=points.at(-1).clone().sub(points[0]); let side=V(-q.z,0,q.x);
  if(side.lengthSq()<1e-8)side=V(1,0,0);side.normalize();
  let prev;
  for(let i=0;i<points.length;i++){
    const p=points[i],w=width*(1-.55*i/(points.length-1));
    const row=[b.vertex(p.clone().addScaledVector(side,-w),color),b.vertex(p.clone().addScaledVector(side,w),color)];
    if(prev){b.tri(prev[0],row[0],prev[1]);b.tri(prev[1],row[0],row[1]);}
    prev=row;
  }
}

// A folded, pointed lamina with a real arched midrib and a slightly twisted tip.
// Optional pigment bands run diagonally from rib to shoulder, not across a
// rectangular card: the entire perimeter cuts the silhouette.
function paddle(b,base,az,len,width,lift,bend,palette,opts={}){
  const [edge,face,rib]=palette,steps=opts.steps||4;
  const fd=radial(az,1),sd=radial(az+Math.PI/2,1);
  const p=t=>base.clone().addScaledVector(fd,len*t)
    .addScaledVector(sd,len*(opts.twist||0)*t*t)
    .addScaledVector(Y,len*(lift*Math.sin(Math.PI*t*.64)-bend*t*t));
  let prev=null,start=b.vertex(p(0),edge,0,0);
  for(let j=1;j<steps;j++){
    const t=j/steps,mid=p(t),w=width*Math.pow(Math.sin(Math.PI*t**(opts.skew||1)),.79);
    const roll=.26*Math.sin(az*1.7+t*4.8),outer=lerp(edge,face,.24+.14*Math.sin(8*az+j));
    const sweep=.13*w*Math.sin(az*3.7+t*5.7);
    const left=mid.clone().addScaledVector(sd,-w*(opts.asym||1)).addScaledVector(Y,(-.19+roll)*w).addScaledVector(fd,sweep);
    const right=mid.clone().addScaledVector(sd,w).addScaledVector(Y,(-.13-roll)*w).addScaledVector(fd,-sweep);
    let row=[b.vertex(left,outer,-1,t)];
    if(opts.painted){
      const shoulder=mid.clone().lerp(left,.59).addScaledVector(fd,.22*w);
      row.push(b.vertex(shoulder,j%2===1?rib:edge,-.59,t));
    }
    row.push(b.vertex(mid,lerp(face,rib,.41),0,t));
    if(opts.painted){
      const shoulder=mid.clone().lerp(right,.59).addScaledVector(fd,.22*w);
      row.push(b.vertex(shoulder,j%2===1?rib:edge,.59,t));
    }
    row.push(b.vertex(right,outer,1,t));
    for(let i=0;i+1<row.length;i++){
      if(!prev)b.tri(start,row[i],row[i+1]);
      else {b.tri(prev[i],row[i],prev[i+1]);b.tri(prev[i+1],row[i],row[i+1]);}
    }
    prev=row;
  }
  const tip=b.vertex(p(1),face,0,1);
  for(let i=0;i+1<prev.length;i++)b.tri(prev[i],tip,prev[i+1]);
}

export function makeUnderstorySpecimen(kind,detailed) {
  const b=geometryBuilder(),rand=rnd(0xab7201+kind*3541), cp=foliage[kind];
  if(kind===0){
    // Each frond has separate, offset, tapering pinnae. The space between
    // pinnae matters more than printed vein lines at this viewing distance.
    const n=detailed?6:5,pairs=detailed?5:4;
    for(let f=0;f<n;f++){
      const az=f*GOLD+.31,reach=.48+.28*rand(),h=.39+.24*rand();
      const swing=radial(az+Math.PI/2,.076*Math.sin(f*3.7));
      const curve=t=>radial(az,reach*t,h*(1.90*t-(1.47-.13*f)*t*t))
        .addScaledVector(swing,Math.sin(Math.PI*t));
      const {points,at}=sampledShoot(curve,[0,.17,.48,.76,1]);
      const shade=lerp(cp[0],cp[1],f/n);
      stalk(b,points,.010,shade);
      for(let k=0;k<pairs;k++){
        const t=.16+.68*k/(pairs-1),l=(.23+.045*rand())*Math.sin(Math.PI*(.18+.76*t));
        for(const hand of [-1,1]){
          const start=at(t+(hand===1?.026:0)),dir=az+hand*(1.27-.56*t);
          const side=radial(dir+Math.PI/2,l*(.215-.088*t));
          const phase=Math.cos(3.71*k+4.03*f+hand);
          addPinna(b,(u,w)=>{
            const drop=.35*u*u*(1-.11*f)+.11*phase*u;
            const p=start.clone().add(radial(dir,l*u,l*(.27*u-drop)))
              .addScaledVector(side,w+.65*u*u*hand)
              .addScaledVector(Y,w*l*(.044*phase+.095*u));
            return b.vertex(p,lerp(shade,cp[2],.11+.15*u+.08*phase-.068*w),w,u);
          },false);
        }
      }
    }
  } else if(kind===1) {
    // Prayer-plant fans: high asymmetric ovate blades with a broken pale
    // herringbone. A few overlapping young lances stand nearly vertical.
    const n=detailed?6:5;
    for(let i=0;i<n;i++){
      const a=GOLD*i+.81,young=i>=n-1,base=radial(a,.15+rand()*.12,.24+rand()*.15);
      stalk(b,[V(),base],.013,cp[0]);
      paddle(b,base,a,young?.24:.42+rand()*.14,young?.065:.135+rand()*.04,
        young?1.16:.49,young?.12:.59,cp,{steps:detailed?5:4,asym:1.12,skew:.88,twist:(rand()-.5)*.32,painted:i%2===0});
    }
  } else if(kind===2){
    // Thin prostrate runner with visible nodes and alternating heart-shaped
    // leaves. The soil tangent and endpoint checks below keep it on the bank.
    const points=[], n=detailed?7:5;
    for(let i=0;i<n;i++)points.push(V((i/(n-1)-.42)*1.03,.023+.012*Math.sin(i*2.2),.045*Math.sin(i*1.8)));
    stalk(b,points,.017,C('#66724b'));
    points.forEach((p,i)=>{
      const a=(i%2===0?1:-1)*(1.02+.12*rand());
      const joint=p.clone().add(radial(a,.053,.052));
      stalk(b,[p,joint],.011,cp[0]);
      // Sinus and two basal lobes remain readable at a glance.
      const len=.20+.08*rand(),w=.083+.034*rand(),d=radial(a,1),s=radial(a+Math.PI/2,1);
      const at=(f,k,h)=>joint.clone().addScaledVector(d,f).addScaledVector(s,k).addScaledVector(Y,h);
      const ring=[[-.035,-.040,.024],[.004,-w,.038],[len*.45,-w*.81,.046],[len,0,.023],
        [len*.46,w*.92,.038],[-.002,w,.029],[-.041,.039,.018],[0,0,0]];
      const ids=ring.map(([l,off,h],j)=>b.vertex(at(l,off,h), j<4?cp[0]:cp[1],off/w,(l+.041)/(len+.041)));
      const mid=b.vertex(at(len*.37,0,.055+.018*Math.sin(i*2.3)),lerp(cp[1],cp[2],.22+.078*i),0,(len*.37+.041)/(len+.041));
      for(let j=0;j<ids.length;j++)b.tri(ids[j],ids[(j+1)%ids.length],mid);
    });
  } else {
    // A ginger-like fan is an upright pseudostem of staggered paddle leaves,
    // not another radial rosette. Dried old sheath below yellow-green shoots.
    const stems=[{x:-.09,z:0,a:1.4,h:.87},{x:.12,z:.07,a:.2,h:.64}];
    for(const {x,z,a,h} of stems){
      const foot=V(x,0,z),tip=V(x+.09,h,z+.065),count=detailed?5:4;
      // A narrow three-sided pseudostem stays round when viewed edge on.
      const stalkShade=C('#75633e');
      const ring=(p,w)=>[0,1,2].map(j=>b.vertex(p.clone().add(radial(a+j*TAU/3,w)),
        lerp(stalkShade,cp[1],.1*j+.60*p.y)));
      const start=ring(foot,.026),end=ring(tip,.010);
      for(let j=0;j<3;j++){
        const k=(j+1)%3;
        b.tri(start[j],end[j],start[k]);b.tri(start[k],end[j],end[k]);
      }
      for(let i=0;i<count;i++){
        const t=.28+i*.72/(count-1),pos=lerp(foot,tip,t);
        const heading=a+Math.PI*(i%2)+.27*i;
        paddle(b,pos,heading,(.56-.29*t)*(.87+.27*rand()),(.112-.045*t),.72+.14*t,.87-.40*t,cp,
          {steps:detailed?4:3,asym:.87,skew:1.14,twist:.14});
      }
    }
  }
  return b.finish();
}

// Known near-field limits from the 100-foot room and four cardinal landings;
// the shared volume test separately protects views, especially the cascades.
function outsideApproaches(x,z){
  const r=Math.hypot(x,z);
  return r>18.20 && (r<39.5 || inRavineClearing(x,z)) && !(r<21.5 && Math.min(Math.abs(x),Math.abs(z))<2.65);
}
function plantKind(sector,band,rand){
  // Distinct patches (rather than even, four-colour confetti). S/SW cover
  // leans toward runners and ferns; ginger/prayer plant alternate on east
  // shoulders. Most of the original mature Monstera live on the NW bank.
  const choices=[
    [1,3,1,2],[0,1,3,0],[2,1,2,0],[3,2,3,1],
    [0,2,0,3],[1,0,2,0],[0,1,0,2],[3,0,1,2],
  ][Math.floor(sector/3)];
  return choices[(band+Math.floor(rand()*4))%4];
}
// Camera-matched pockets in the released ridge and rill terrain. These are
// small site envelopes, not assumed flat terraces. Every anchor is resampled.
// For North the hillside climbs toward −Z; West climbs toward −X. Long axes
// follow approximately along the contour, leaving irregular open rock seams.
const SLOPE_PATCHES=[
  {id:'north',x:-7.60,z:-24.10,lx:1.46,lz:.68,angle:.39,count:13},
  {id:'north',x:-4.85,z:-25.42,lx:1.53,lz:.65,angle:.35,count:15},
  {id:'north',x:-7.03,z:-22.85,lx:1.49,lz:.62,angle:.40,count:12},
  {id:'north',x:-4.48,z:-23.70,lx:1.43,lz:.55,angle:.38,count:14},
  {id:'west',x:-24.13,z:.15,lx:1.89,lz:.56,angle:-Math.PI/2+.30,count:13},
  {id:'west',x:-23.29,z:-.14,lx:1.83,lz:.52,angle:-Math.PI/2+.25,count:13},
  {id:'west',x:-22.47,z:-.08,lx:1.67,lz:.46,angle:-Math.PI/2+.14,count:10},
  {id:'east',x:18.08,z:-6.38,lx:1.32,lz:.60,angle:.73,count:7},
  {id:'east',x:20.58,z:-18.08,lx:1.77,lz:.64,angle:.83,count:6},
];
const PATCHES=24;
function rollOnSlope(y,x,z,axis,sr,ground,tolerance){
  // Check several actual rooting nodes along the main runner, from heel to
  // the newest growing tip. Leaves may bridge short bumps; stems may not.
  for(const t of [-.43,-.20,.15,.39,.61]){
    const p=V(t*sr,.006,0).applyQuaternion(axis);
    const h=ground(x+p.x,z+p.z);
    if(!Number.isFinite(h)||Math.abs(h-(y+p.y))>tolerance)return false;
  }
  return true;
}
function sites(sampleGround,detailed){
  const out=[],occupied=new Map(),cell=1.15;
  const key=(ix,iz)=>ix+4096*iz;
  function vacant(x,z,dist){
    const ix=Math.floor(x/cell),iz=Math.floor(z/cell);
    for(let i=ix-1;i<=ix+1;i++)for(let j=iz-1;j<=iz+1;j++){
      for(const a of occupied.get(key(i,j))||[])if((a.x-x)**2+(a.z-z)**2<((a.spacing+dist)/2)**2)return false;
    }
    return true;
  }
  function accept(x,z,spacing){let k=key(Math.floor(x/cell),Math.floor(z/cell));if(!occupied.has(k))occupied.set(k,[]);occupied.get(k).push({x,z,spacing});}
  // Start with narrow on-contour strips on the two visible steep faces that
  // could not admit upright ferns. Longer leaves overlap between adjacent
  // runners, but not over the protected cascade or across the wet rill throat.
  // Reuse the same vine geometry and draw bins as the rest of the ground.
  let shelfCount=0;
  for(let j=0;j<SLOPE_PATCHES.length;j++){
    const {id,x:cx,z:cz,lx,lz,angle,count}=SLOPE_PATCHES[j];
    const rand=rnd(0x73826a+j*0x6357bd);
    let n=0;
    for(let i=0;i<count*10&&n<count&&shelfCount<82;i++){
      const a=TAU*rand(),r=Math.sqrt(rand()),u=Math.cos(a)*r*lx,v=Math.sin(a)*r*lz;
      const x=cx+Math.cos(angle)*u-Math.sin(angle)*v,z=cz+Math.sin(angle)*u+Math.cos(angle)*v;
      const sr=.85+.44*rand(),sy=.85+.28*rand(),sz=sr*(1.12+.37*rand()),spacing=.34*sr;
      if(!outsideApproaches(x,z)||!vacant(x,z,spacing))continue;
      const y=sampleGround(x,z),f=.115;
      const x0=sampleGround(x-f,z),x1=sampleGround(x+f,z),z0=sampleGround(x,z-f),z1=sampleGround(x,z+f);
      if(![y,x0,x1,z0,z1].every(Number.isFinite))continue;
      const gx=(x1-x0)/(2*f),gz=(z1-z0)/(2*f),grad=Math.hypot(gx,gz);
      if(grad>3.4)continue;
      const normal=V(-gx,1,-gz).normalize();
      // Derive true upslope in the sampled plane. Twist subtly off contour so
      // neighbors don't all form a horizontal line across the view.
      const tangent=grad>.20?Math.atan2(gx,-gz):angle;
      const a0=tangent+(rand()<.5?0:Math.PI)+(rand()-.5)*1.38;
      const aim=radial(a0,1);aim.addScaledVector(normal,-aim.dot(normal)).normalize();
      const frame=new Matrix4().makeBasis(aim,normal,aim.clone().cross(normal));
      const axis=new Quaternion().setFromRotationMatrix(frame);
      const reach=Math.max(sr,sz),tilt=.78*reach*grad/Math.hypot(1,grad);
      if(!admitsExteriorVolume(x,y-.03-tilt,z,.79*reach,.32+2*tilt))continue;
      if(!rollOnSlope(y,x,z,axis,sr,sampleGround,.059))continue;
      const h=y+.014,tint=rand(),tone=.93+.15*rand();
      const m=new Matrix4().compose(V(x,h,z),axis,V(sr,sy,sz));
      accept(x,z,spacing);n++;shelfCount++;
      out.push({x,y:h,z,kind:2,band:3,shelf:id,m,c:new Color().setRGB(tone*(.94+.12*tint),tone,tone*(.89+.08*tint))});
    }
  }
  // Lower-tier anchors are admitted first, so adding fine fill never moves a
  // retained clump. Seed streams belong to each drift, not a global draw count.
  for(let pass=0;pass<(detailed?2:1);pass++)for(let sector=0;sector<PATCHES;sector++){
    for(let band=0;band<4;band++){
      const seed=0x5fe117+sector*0xd4bfd+band*0x35791;
      const layout=rnd(seed),angle=TAU*(sector+.27+.46*layout()+(band===3?.52:0))/PATCHES;
      // An off-beat second front drift fills the ground between isolated
      // vignettes, especially through the east and west glazing. At the
      // seven palms it sits back instead of competing with their trunks.
      const a0=wrap(angle),windowBank=a0>2.80 && a0<3.80 || a0>5.0 || a0<.40;
      const clearingDrift=band===3 && a0>.27 && a0<1.29;
      const r=clearingDrift ? 38+10*Math.sin(a0*11)**2 : [19.4,24.7,32.3,windowBank?19.5:22.45][band]+(layout()-.5)*[1.2,3.7,6.8,2.1][band];
      const shape=.82+layout()*.50,az=angle+Math.PI/2+(layout()-.5)*1.1;
      const stretch=(clearingDrift?4.3:band===2?2.9:2.1)*shape,spread=(clearingDrift?2.2:band===0?.79:1.3)*(1.3-.32*shape);
      const major=clearingDrift ? 0 : plantKind(sector,band,layout);
      const minor=clearingDrift ? (sector%2?1:3) : (major+1+Math.floor(layout()*3))%4;
      const patchSize=.89+.24*layout(),leafTone=.88+.18*layout(),cx=r*Math.cos(angle),cz=r*Math.sin(angle);
      const local=rnd(seed+0x61e46b+pass*0x55253f);
      const count=clearingDrift ? (pass===0?11:6) : (pass===0?[6,7,5,7]:[5,6,4,5])[band];
      for(let i=0;i<count;i++){
        const theta=TAU*local(),rad=Math.sqrt(local());
        const u=Math.cos(theta)*rad*stretch,v=(Math.sin(theta)*rad+.18*Math.sin(2.8*u))*spread;
        const x=cx+Math.cos(az)*u-Math.sin(az)*v,z=cz+Math.sin(az)*u+Math.cos(az)*v;
        const kind=local()<.79?major:minor;
        const s=patchSize*(.74+local()*.62)*(band===2?1.19:band===0?.90:1),sr=s*(.90+.23*local()),sy=s*(.75+.39*local());
        const a=TAU*local(),tone=leafTone*(.87+.18*local()),tint=local(),spacing=(kind===2?.46:.68)*sr;
        if(!outsideApproaches(x,z)||!vacant(x,z,spacing))continue;
        const y=sampleGround(x,z); if(!Number.isFinite(y))continue;
        const plantR=[.95,.84,.77,.63][kind]*sr,plantH=[.78,.84,.19,1.15][kind]*sy;

        // Damp banks and basalt pockets are not generic planting planes. Skip
        // any site whose tiny root footprint is wet, unmeshed, or on a cliff.
        const f=.20*sr, hx=sampleGround(x+f,z),hz=sampleGround(x,z+f);
        if(!Number.isFinite(hx)||!Number.isFinite(hz))continue;
        const gx=(hx-y)/f,gz=(hz-y)/f,grad=Math.hypot(gx,gz);
        if(grad>1.30)continue;
        const runnerTilt=kind===2 ? .80*sr*grad/Math.hypot(1,grad) : 0;
        if(!admitsExteriorVolume(x,y-.03-runnerTilt,z,plantR+.08,plantH+.12+2*runnerTilt))continue;
        const axis=new Quaternion().setFromAxisAngle(Y,a);
        if(kind===2){
          const normal=V(-gx,1,-gz).normalize();
          const tilt=new Quaternion().setFromUnitVectors(Y,normal);
          axis.premultiply(tilt);
          // The runner has daughter nodes across the slope; reject candidates
          // that bridge depressions/ponds. Vines aren't suspended flat decals.
          if(!rollOnSlope(y,x,z,axis,sr,sampleGround,.059))continue;
        }
        const h=y+(kind===2?.01:-.016),m=new Matrix4().compose(V(x,h,z),axis,V(sr,sy,sr));
        accept(x,z,spacing);
        out.push({x,y:h,z,kind,pass,sector,band,m,c:new Color().setRGB(tone*(1.02-.07*tint),tone,tone*(.94+.08*tint))});
      }
    }
  }
  return out;
}

export function createExteriorUnderstory({samplePlantableGround,detailed=false}={}) {
  const group=new Group();group.name='Rooted forest floor | interlocking fern, vine, prayer-plant and ginger drifts';
  const stats=group.userData.understoryStats={
    instances:0,forms:[0,0,0,0],octants:[0,0,0,0,0,0,0,0],bands:[0,0,0,0],shelves:{north:0,west:0,east:0},triangles:0,drawCalls:0,
  };
  if(typeof samplePlantableGround!=='function')return group;
  const planted=sites(samplePlantableGround,detailed);if(!planted.length)return group;
  const material=new MeshLambertMaterial({name:'Understory | folded leaf pigments',vertexColors:true,side:DoubleSide});
  const geometries=new Map(),slices=new Map();
  for(const site of planted){
    const theta=wrap(Math.atan2(site.z,site.x));
    // Three wide spatial slices per prototype can be culled from the Palace;
    // these are draw partitions, never visible breaks in the planting pattern.
    const bin=site.kind*3+Math.floor(theta/TAU*3);
    if(!slices.has(bin))slices.set(bin,[]);
    slices.get(bin).push(site);
    stats.instances++;stats.forms[site.kind]++;stats.octants[Math.floor(theta/TAU*8)]++;stats.bands[site.band]++;
    if(site.shelf)stats.shelves[site.shelf]++;
  }
  for(const [bin,entries] of slices){
    const k=entries[0].kind;
    if(!geometries.has(k))geometries.set(k,makeUnderstorySpecimen(k,detailed));
    const g=geometries.get(k),mesh=new InstancedMesh(g,material,entries.length);
    mesh.name=understoryNames[k]+' | understory sector '+(bin%3+1);
    mesh.userData.growthForm=k;mesh.castShadow=false;mesh.receiveShadow=true;
    entries.forEach(({m,c},i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);});
    mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();group.add(mesh);stats.drawCalls++;stats.triangles+=entries.length*g.index.count/3;
  }
  // Disposal is owned by the Palace scene loader during a tier change.
  return group;
}
