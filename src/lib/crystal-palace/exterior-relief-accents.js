// A handful of geology/forest cues behind the SE overlook. These are small
// additions to the already modeled valley, not a second terrain or a sky wall.
// +X east, +Z south. Geometry stays beyond the actual r=70m relief transition.
import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { admitsExteriorVolume } from './exterior-sightlines.js';

const tau = Math.PI * 2, rad = Math.PI / 180;
const p = (x,y,z)=>new Vector3(x,y,z);
const mix=(a,b,t)=>a+(b-a)*t;
const pigments=c=>c.map(hex=>new Color(hex));
const strata=pigments(['#4c4e46','#666b57','#474c40','#656253','#58574d']);
const canopy=pigments(['#495d46','#4e6545','#687850','#597150','#4b604f']);
const cortex=new Color('#4c5143');

const seams = [
  { id:'descending east shoulder', r:80, bearing:21, strike:-54, length:22, width:2.55, rise:2.55, notch:.34 },
  { id:'south bluff above the trough', r:89, bearing:71, strike:-22, length:27, width:2.9, rise:2.1, notch:.63 },
  { id:'opposing deep valley bank', r:126, bearing:44, strike:-56, length:45, width:3.6, rise:2.95, notch:.49 },
  { id:'far upper shoulder', r:147, bearing:66, strike:-20, length:24, width:2.8, rise:1.50, notch:.40, extra:true },
];
const emergents = [
  {id:'east ridge sleeper tree', r:79,bearing:15,height:28,width:5.4,spread:.84,seed:0x7539192},
  {id:'south buttress tree', r:83,bearing:69,height:29,width:6.2,spread:1.0,seed:0xa5b2216},
  {id:'opposite ridge emergent', r:124,bearing:66,height:32,width:6.8,spread:1.12,seed:0x917fcd6},
  {id:'far east ridge keeper', r:141,bearing:21,height:29,width:5.9,spread:.98,seed:0xa4f1c27},
  {id:'outlying south boughs', r:107,bearing:77,height:27,width:5.6,spread:1.08,seed:0x21b0974,extra:true},
];
const polar=(r,angle)=>[r*Math.cos(angle*rad),r*Math.sin(angle*rad)];
function randomizer(seed) {
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function builder() {
  const coords=[],colors=[],index=[];
  function add(v,c){const i=coords.length/3;coords.push(v.x,v.y,v.z);colors.push(c.r,c.g,c.b);return i;}
  function tri(i,j,k){index.push(i,j,k);}
  function mesh(name){
    if(!index.length)return null;
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(coords,3));
    g.setAttribute('color',new Float32BufferAttribute(colors,3));
    g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();
    const m=new Mesh(g,new MeshStandardMaterial({vertexColors:true,roughness:.96,name}));
    m.name=name;m.castShadow=false;m.receiveShadow=false;m.raycast=()=>{};
    return m;
  }
  return {add,tri,mesh,get triangles(){return index.length/3;}};
}

// Broken and tapering bedding traces. Each sample row follows the soil in
// all five profile positions, so a seam rolls with the original bank. Three
// tight profile levels give a green-grey cap, near-vertical fracture and
// dark bottom joint; no disembodied horizontal shelf or paper-thin riser.
function exposedSeam(h,sample,out,detailed){
  const [x,z]=polar(h.r,h.bearing),[ux,uz]=polar(1,h.strike);
  let vx=-uz,vz=ux;
  if(vx*x+vz*z>0){vx=-vx;vz=-vz;}
  const n=detailed?26:13, rows=[];
  let segments=0, minY=Infinity, maxY=-Infinity;
  for(let i=0;i<=n;i++){
    const t=i/n,taper=Math.sin(Math.PI*t)**.56;
    const squeeze=.15+.85*taper;
    const s=(t-.5)*h.length, wiggle=.67*Math.sin(t*8.4)+.29*Math.cos(t*16.0);
    const cx=x+s*ux+wiggle*vx,cz=z+s*uz+wiggle*vz;
    const height=h.rise*squeeze*(.98+.12*Math.sin(49*t+h.r)+.06*Math.cos(83*t));
    const width=h.width*mix(.46,1,squeeze);
    const offsets=[-.84,-.45,.15,.50,.83];
    const rise=[-.30,.79,.96,.38,-.42];
    const dyes=[strata[2],strata[1],strata[3],strata[0],strata[2]];
    const profile=[];
    for(let j=0;j<offsets.length;j++){
      const w=width*offsets[j],sx=cx+w*vx,sz=cz+w*vz;
      const base=sample(sx,sz);
      if(!Number.isFinite(base))break;
      const y=base+rise[j]*height + (j===2?.09*Math.sin(33*t):0);
      if(!admitsExteriorVolume(sx,Math.min(base-.02,y),sz,.13,Math.abs(y-base)+.02)) break;
      profile.push([p(sx,y,sz),dyes[j].clone().multiplyScalar(.97+.13*Math.sin(59*t+7*j+h.r))]);
    }
    // Two intentional breaks plus tapered ends keep strata from becoming walls.
    const breach=Math.abs(t-h.notch)<.045 || Math.abs(t-(.90-h.notch*.21))<.028;
    rows.push(profile.length===offsets.length&&!breach ? profile : null);
  }
  const reverse=(uz*vx-ux*vz)<0;
  for(let i=1;i<rows.length;i++){
    if(!rows[i-1]||!rows[i])continue;
    const pair=[rows[i-1],rows[i]];
    // Independent faces preserve fine cooler strata along the scarp.
    for(let j=0;j<4;j++){
      const points=[pair[0][j],pair[1][j],pair[0][j+1],pair[1][j+1]];
      const [a,b,c,d]=points.map(([v,col])=>{
        minY=Math.min(minY,v.y);maxY=Math.max(maxY,v.y);return out.add(v,col);
      });
      if(reverse){out.tri(a,c,b);out.tri(b,c,d);}
      else{out.tri(a,b,c);out.tri(b,d,c);}
    }
    segments++;
  }
  return segments?{id:h.id,segments,minY,maxY}:null;
}

// Round but visibly asymmetric gallery trees with actual bough silhouettes.
// Structural branches have their own sharp fork lines. Leaf clusters close
// in volume beneath limbs and are different sizes, not crossed alpha cards.
function tube(out, points, radii, sides, bark, rnd){
  const rings=[];
  for (let j=0;j<points.length;j++){
    const a=points[Math.max(0,j-1)],b=points[Math.min(points.length-1,j+1)],v=points[j];
    const direction=b.clone().sub(a).normalize();
    const tangent=p(0,1,0).cross(direction);
    if(tangent.lengthSq()<.0001)tangent.set(1,0,0);else tangent.normalize();
    const bitangent=direction.clone().cross(tangent);
    const ring=[];
    for(let i=0;i<sides;i++){
      const angle=i*tau/sides, shade=.89+.18*rnd();
      const pt=v.clone().addScaledVector(tangent,Math.cos(angle)*radii[j])
        .addScaledVector(bitangent,Math.sin(angle)*radii[j]);
      ring.push(out.add(pt,bark.clone().multiplyScalar(shade)));
    }
    rings.push(ring);
  }
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<sides;i++){
    const n=(i+1)%sides, a=rings[j], b=rings[j+1];
    out.tri(a[i],a[n],b[i]);out.tri(a[n],b[n],b[i]);
  }
}
function leafCluster(out,pt,width,h,theta,c,rnd){
  const ring=[],inner=[],n=7,twist=rnd()*.9;
  const shaded=c.clone().multiplyScalar(.66),sun=c.clone().multiplyScalar(1.13);
  const top=out.add(pt.clone().add(p(-width*.14,h*.69,width*.10)),sun);
  const bottom=out.add(pt.clone().add(p(0,-h*.54,0)),shaded);
  const ca=Math.cos(theta),sa=Math.sin(theta);
  for(let i=0;i<n;i++){
    const a=twist-i*tau/n+.22*(rnd()-.5),r=width*mix(.72,1,rnd());
    const x=r*Math.cos(a),z=r*.71*Math.sin(a);
    const v=c.clone().multiplyScalar(mix(.83,1.09,rnd()));
    ring.push(out.add(pt.clone().add(p(x*ca-z*sa,h*mix(-.22,.14,rnd()),x*sa+z*ca)),v.clone().lerp(shaded,.27)));
    inner.push(out.add(pt.clone().add(p((x*ca-z*sa)*.53,h*mix(.32,.53,rnd()),(x*sa+z*ca)*.53)),v));
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    out.tri(top,inner[i],inner[j]);
    out.tri(inner[i],ring[i],ring[j]);out.tri(inner[i],ring[j],inner[j]);
    out.tri(bottom,ring[j],ring[i]);
  }
}
function emergentTree(h,sample,out,detailed){
  const [x,z]=polar(h.r,h.bearing),y=sample(x,z),H=h.height,R=h.width,W=h.spread;
  if(!Number.isFinite(y)||!admitsExteriorVolume(x,y-.64,z,1.57*R,H*1.047+.64))return null;
  const az=randomizer(h.seed)()*tau;
  const barkRandom=(j)=>randomizer(h.seed^Math.imul(j+3,1098476373));
  const bend=f=>p(x+Math.cos(az)*f*R*.54,y+f*H,z+Math.sin(az)*f*R*.54);
  tube(out,[bend(0).add(p(0,-.62,0)),bend(.12),bend(.42),bend(.68),bend(.86),bend(.955)],
    [.78,.56,.44,.35,.21,.13],detailed?9:7,cortex,barkRandom(1));
  const cuffs=detailed?6:4;
  for(let i=0;i<cuffs;i++){
    const rnd=barkRandom(i+1), a=az+(i<4?i/4:i===4?.365:.872)*tau, extent=mix(1.85,3.45,rnd());
    const dx=Math.cos(a)*extent,dz=Math.sin(a)*extent,tipY=sample(x+dx,z+dz);
    const halfY=sample(x+dx*.50,z+dz*.50);
    if(Number.isFinite(tipY)&&Number.isFinite(halfY))tube(out,[bend(.085),
      p(x+dx*.50,halfY+.24,z+dz*.50),p(x+dx,tipY-.16,z+dz)],[.37,.27,.055],5,cortex,rnd);
  }
  const count=detailed?7:5;
  for(let j=0;j<count;j++){
    const rnd=barkRandom(j+7), a=az+(j<5?j/5:j===5?.379:.911)*tau+.28*(rnd()-.5);
    const f=j<5 ? .56+.075*j : j===5?.638:.805, root=bend(f);
    const spread=R*W*mix(.46,.66,rnd())*(j===4?.62:1);
    const lane=p(Math.cos(a)*spread,0,Math.sin(a)*spread);
    const tip=root.clone().add(lane).add(p(0,H*mix(.067,.11,rnd()),0));
    const knot=root.clone().lerp(tip,.52).add(p(0,-.34,0));
    tube(out,[root,knot,tip],[.27-(f-.5)*.18,.17,.09],detailed?6:5,cortex,barkRandom(j+17));
    const secondary=tip.clone().add(p(Math.cos(a+.5)*R*.23,H*.040,Math.sin(a+.5)*R*.23));
    tube(out,[knot,secondary],[.12,.05],4,cortex,rnd);
    leafCluster(out,tip.clone().add(p(0,H*.025,0)),mix(1.12,1.86,rnd()),H*.053,a,canopy[j%canopy.length],rnd);
    leafCluster(out,secondary, mix(1.04,1.57,rnd()),H*.045,a-.61,canopy[(j+2)%canopy.length],rnd);
    if(detailed&&j%2===0){
      leafCluster(out,knot.clone().lerp(tip,.66).add(p(0,H*.048,0)),1.16,H*.043,a+.56,
        canopy[(j+3)%canopy.length],rnd);
    }
  }
  leafCluster(out,bend(.949),1.76,H*.061,az,canopy[2],barkRandom(31));
  return {id:h.id,x,y,z,top:y+H};
}

export function createExteriorReliefAccents({sampleGround,detailed=false}={}){
  const group=new Group();group.name='Deep valley | exposed beds and gallery emergents';
  const stats={strata:[],emergents:[],triangles:0,batches:0};group.userData.reliefStats=stats;
  if(typeof sampleGround!=='function')return group;
  const geology=builder(),trees=builder();
  for(const h of seams)if(detailed||!h.extra){
    const meta=exposedSeam(h,sampleGround,geology,detailed);
    if(meta)stats.strata.push(meta);
  }
  for(const h of emergents)if(detailed||!h.extra){
    const meta=emergentTree(h,sampleGround,trees,detailed);
    if(meta)stats.emergents.push(meta);
  }
  for(const m of [geology.mesh('Valley strata | eroded green-grey stone'),
    trees.mesh('Gallery emergents on the high shoulders')])if(m)group.add(m);
  stats.triangles=geology.triangles+trees.triangles;
  stats.batches=group.children.length;
  return group;
}
