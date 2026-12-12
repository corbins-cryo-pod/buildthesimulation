import { LeafCoordinates } from './exterior-leaf-material.js';
// Fine-scale life at the roots and on real hosts, positioned in Palace world metres.
// This is a landscape composition, not a reconstructed biological survey.
// Keep the authored waterfall, SW stream, pools, rockwork and climbing Monstera:
// no second water surface, terrain cap, shadow caster or frame callback.
import * as THREE from 'three';

const PI=Math.PI, TAU=2*PI, GOLD=PI*(3-Math.sqrt(5));
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const radial=(a,d,y=0)=>v(Math.cos(a)*d,y,Math.sin(a)*d);
const color=hex=>new THREE.Color(hex);
const leafShades=['#497a45','#748748','#729953','#35634a','#657b48'].map(color);
const copper=color('#854c42'), vein=color('#c4c6a0');
const strewn=['#795836','#946d40','#9e7950','#5b4832'].map(color);
const violet=color('#bb6385'), cream=color('#d2bba0'), gold=color('#cf854d');
const wood=color('#69573c');
const ok=(x,z)=> Math.hypot(x,z)>18.45 && Math.min(Math.abs(x),Math.abs(z))>2.7;
const mix=(a,b,t)=>a.clone().lerp(b,t);
function rng(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};}

// Indexed opaque sheets with vertex pigmentation, one bounded batch per habitat.
// Double sided for both eye levels. No alpha planes or sprite-facing rotation.
function batch() {
  const pos=[],col=[],indices=[],uv=new LeafCoordinates();
  return {
    vertex(p,c,x,t){uv.push(x,t);let i=pos.length/3;pos.push(p.x,p.y,p.z);col.push(c.r,c.g,c.b);return i;},
    tri(a,b,c){indices.push(a,b,c);},
    geometry(){
      if(!indices.length) return null;
      let g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      g.setAttribute('color',new THREE.Uint8BufferAttribute(col.map(n=>Math.round(255*THREE.MathUtils.clamp(n,0,1))),3,true));
      uv.attach(g);
      g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
      return g;
    },
  };
}
function shoot(b,a,e,rad,c){
  let dir=e.clone().sub(a);if(dir.lengthSq()<1e-7)return;
  dir.normalize();
  let s=dir.clone().cross(Math.abs(dir.y)<.9?v(0,1,0):v(1,0,0)).normalize();
  let t=dir.clone().cross(s);let ids=[];
  for(let p of [a,e]) for(let j=0;j<3;j++){
    let r=p===e?.73*rad:rad, phi=j*TAU/3;
    ids.push(b.vertex(p.clone().addScaledVector(s,r*Math.cos(phi)).addScaledVector(t,r*Math.sin(phi)),c));
  }
  for(let j=0;j<3;j++){let k=(j+1)%3;b.tri(ids[j],ids[k],ids[j+3]);b.tri(ids[k],ids[k+3],ids[j+3]);}
}
// All strip blades meet in a single tip; varying left/right widths makes the
// oblique insertion and copper reverse of the begonias legible from a window.
function blade(b,at,angle,len,width,shape,shade) {
  const n=shape.steps??6, d=radial(angle,1),side=radial(angle+PI/2,1);
  const center=t=> at.clone().addScaledVector(d,len*(shape.reach*t+.06*t*t))
    .addScaledVector(side,len*(shape.curl??0)*t*t)
    .add(v(0,len*(shape.lift*Math.sin(PI*t/2)-shape.droop*t*t),0));
  let start=b.vertex(center(0),shade,0,0),prev=null;
  for(let i=1;i<n;i++){
    const t=i/n, p=center(t), widthT=width*Math.pow(Math.sin(PI*Math.pow(t,shape.skew??1)),shape.power??.8);
    const rib=mix(shade,shape.light??vein,shape.rib??.22);
    const edge=(sign)=>{
      let w=widthT*(1+sign*(shape.asym??0))*(1+(shape.ripple??0)*Math.sin(12*t+sign*1.2));
      return p.clone().addScaledVector(side,sign*w).addScaledVector(d,sign*(shape.sweep??0)*w)
        .add(v(0,(-.25+sign*(shape.tilt??0))*w,0));
    };
    const left=edge(-1),right=edge(1);
    // Paint a broken pewter chevron *into* the lamina; never layer translucent
    // stripes. It is specific to a few begonia leaves, not every tropical plant.
    const here=[b.vertex(left,shade,-1,t)];
    if(shape.pattern)here.push(b.vertex(mix(p,left,.50+.13*Math.sin(5*t)),mix(shade,vein,i%3===0?.13:.38),-.5,t));
    here.push(b.vertex(p,rib,0,t));
    if(shape.pattern)here.push(b.vertex(mix(p,right,.55+.14*Math.sin(6*t+.6)),mix(shade,vein,i%3===1?.10:.31),.55,t));
    here.push(b.vertex(right,shade,1,t));
    for(let j=0;j<here.length-1;j++){
      if(prev){b.tri(prev[j],prev[j+1],here[j]);b.tri(prev[j+1],here[j+1],here[j]);}
      else b.tri(start,here[j+1],here[j]);
    }
    prev=here;
  }
  let tip=b.vertex(center(1),shade,0,1);
  for(let j=0;j<prev.length-1;j++)b.tri(prev[j],prev[j+1],tip);
}
function begonia(b,base,s,rand){
  let phase=rand()*TAU;
  for(let i=0;i<6;i++){
    let a=phase+i*GOLD,stalk=s*(.10+rand()*.16);
    let joint=base.clone().add(radial(a,stalk,stalk*(1+rand()*.7)));
    shoot(b,base,joint,s*.009,copper);
    let shade=i%4===0?mix(leafShades[3],copper,.58):mix(leafShades[3],leafShades[0],rand());
    blade(b,joint,a+.12,.32*s*(.66+.5*rand()),.115*s,
      {reach:.97,lift:.39,droop:.44,asym:.38,skew:.66,sweep:.21,curl:.13,tilt:.32,ripple:.075,rib:.36,pattern:i%3===1,steps:7},shade);
  }
}
function fern(b,root,s,rand,full){
  const phase=rand()*TAU;
  for(let i=0;i<(full?8:6);i++){
    const a=phase+GOLD*i+rand()*.14, h=(.6+rand()*.4)*s, r=h*(.65+rand()*.34);
    const point=t=>root.clone().add(radial(a,r*t,h*(1.50*t-.99*t*t)));
    let last=root, pairs=full?8:5;
    for(let k=1;k<=pairs;k++){
      const t=k/(pairs+1),p=point(t);
      shoot(b,last,p,(1-.7*t)*s*.008,leafShades[2]);last=p;
      const l=s*.21*Math.pow(Math.sin(PI*(.17+.81*t)),.7);
      for(let sign of [-1,1]){
        const aa=a+sign*(1.05-.28*t),w=l*.16, mid=p.clone().add(radial(aa,l*.53,l*.15));
        const side=radial(aa+PI/2,w);
        let x=b.vertex(p,leafShades[1],0,0), y=b.vertex(mid.clone().sub(side),leafShades[0],-1,.53),
          z=b.vertex(mid.clone().add(side),leafShades[4],1,.53),pt=b.vertex(p.clone().add(radial(aa,l,l*.06)),leafShades[2],0,1);
        b.tri(x,y,z);b.tri(y,pt,z);
      }
    }
    blade(b,last,a,r*.2,s*.032,{reach:1,lift:.12,droop:.5,steps:3},leafShades[1]);
  }
}
function nest(b,root,s,rand,full,brom=false){
  let phase=rand()*TAU, n=full?15:10;
  for(let i=0;i<n;i++){
    let young=i>n*.73,a=phase+GOLD*i,len=(young?.60:1)*s*(.70+.44*rand());
    let shade=brom&&young?mix(leafShades[1],copper,.62):leafShades[(i+(brom?0:1))%5];
    blade(b,root,a,len,len*(brom?.079:.116),{reach:young?.32:.83,lift:1.05,
      droop:young?.12:(brom?.62:.89),curl:(rand()-.5)*.3,ripple:.17,skew:brom?.64:1.2,
      steps:full?9:5,light:brom?copper:vein,rib:brom?.19:.27},shade);
  }
}
function orchid(b,p,s,rand){
  // Twin arching canes and a raceme of small five-part flowers with a
  // differently coloured, folded lip. Sparse accents, not a solid pink ball.
  let a=rand()*TAU;
  for(let j=0;j<2;j++){
    let joint=p.clone().add(radial(a+j*1.2,.17*s,.24*s)),end=joint.clone().add(radial(a,.32*s,.12*s));
    shoot(b,p,joint,.015*s,leafShades[0]);shoot(b,joint,end,.008*s,wood);
    blade(b,joint,a+1.1,.31*s,.064*s,{reach:.7,lift:.76,droop:.35},leafShades[3]);
    for(let k=0;k<3;k++){
      const c=mix(joint,end,.28+k*.32);
      const f=c.clone().add(radial(a+.85,.065*s,.022*s));
      shoot(b,c,f,.004*s,wood);
      const along=radial(a+PI/2,1),up=v(0,1,0),out=radial(a,1);
      for(let i=0;i<6;i++){
        let phi=i*PI/3-PI/2,lip=i===0;
        let d=along.clone().multiplyScalar(Math.cos(phi)).addScaledVector(up,Math.sin(phi));
        let across=up.clone().multiplyScalar(Math.cos(phi)).addScaledVector(along,-Math.sin(phi));
        let l=s*(lip?.071:.057), w=l*(lip?.37:i%2?.32:.48);
        let m=f.clone().addScaledVector(d,l*.6).addScaledVector(out,l*(lip?.48:.24));
        let c0=lip?violet:i%2?cream:mix(cream,violet,.52);
        // A cupped pair of lobes folds forward into the lip. Keep a warm
        // orange throat at the center of each flower.
        const x=b.vertex(f,gold);
        const y=b.vertex(m.clone().addScaledVector(across,-w),c0);
        const z=b.vertex(m.clone().addScaledVector(across,w),c0);
        const fold=b.vertex(m.clone().addScaledVector(out,-l*.22),mix(c0,gold,lip?.42:.12));
        const tip=b.vertex(f.clone().addScaledVector(d,l).addScaledVector(out,lip?l*.6:0),c0);
        b.tri(x,y,fold);b.tri(x,fold,z);b.tri(y,tip,fold);b.tri(fold,tip,z);
      }
    }
  }
}
export const habitatNames = ['Bronze begonia', 'Root-pocket fern', 'Bird’s-nest fern', 'Tank bromeliad', 'Orchid spray'];
export function makeHabitatSpecimen(kind, detailed) {
  const b=batch(),root=v(0,0,0),rand=rng(0xf3181+kind);
  if(kind===0)begonia(b,root,1,rand);
  else if(kind===1)fern(b,root,1,rand,detailed);
  else if(kind===4)orchid(b,root,1,rand);
  else nest(b,root,1,rand,detailed,kind===3);
  return b.geometry();
}

function litter(b,p,rand,ground){
  const a=rand()*TAU,r=.11+rand()*.15;
  let color0=strewn[Math.floor(rand()*strewn.length)];
  const pt=(d,off,h)=>{let q=p.clone().add(radial(a,d)).add(radial(a+PI/2,off));let y=ground(q.x,q.z); if(!Number.isFinite(y))return null;q.y=y+h;return q;};
  let pairs=[pt(-r*.5,0,.017),pt(0,-r*.24,.01),pt(r*.06,0,.036),pt(0,r*.3,.011),pt(r*.67,0,.029)];
  if(pairs.includes(null))return;
  const [t,l,m,q,e]=pairs.map((p,i)=>b.vertex(p,i===2?mix(color0,cream,.14):color0));
  b.tri(t,l,m);b.tri(t,m,q);b.tri(l,e,m);b.tri(m,e,q);
}

function woodyAnchors(forest,ground,wet,max) {
  if(!forest)return [];
  forest.updateWorldMatrix(true,true);
  const candidates=[], a=v(),b=v(),c=v(),ab=v(),ac=v(),cross=v(),centroid=v();
  forest.traverse(mesh=>{
    if(!mesh.isMesh||mesh.isInstancedMesh||!mesh.visible)return;
    // Loaded forest GLBs give each bark primitive an explicit source material.
    const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];
    if(materials.length!==1||!/(forest timber|fig bark|weathered banyan)/i.test(materials[0]?.name))return;
    const g=mesh.geometry,p=g?.attributes.position;if(!p)return;
    const idx=g.getIndex(),count=Math.floor((idx?idx.count:p.count)/3);
    const stride=Math.max(1,Math.ceil(count/3500)), M=mesh.matrixWorld;
    const get=(out,i)=>out.fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(M);
    for(let tri=0;tri<count;tri+=stride){
      get(a,3*tri);if(a.x<16||a.x>33||Math.abs(a.z)>19)continue;
      get(b,tri*3+1);get(c,tri*3+2);
      centroid.copy(a).add(b).add(c).multiplyScalar(1/3);
      let {x,y,z}=centroid,r=Math.hypot(x,z);
      if(r<19||r>34||Math.abs(z)<3.6||x/r<.78)continue;
      ab.subVectors(b,a);ac.subVectors(c,a);cross.crossVectors(ab,ac);
      let s=cross.length();if(s<.002||cross.y/s<.40)continue;
      candidates.push({p:centroid.clone(),rank:Math.abs(r-22)*.17+Math.abs(z+10)*.24-y*.035});
    }
  });
  const selected=[];
  for(let c of candidates.sort((p,q)=>p.rank-q.rank).slice(0,800)){
    const {x,y,z}=c.p,h=ground(x,z),wy=wet?.(x,z);
    if(!Number.isFinite(h)||y-h<.85||y-h>6.5||Number.isFinite(wy)&&wy>y-.28)continue;
    if(selected.some(p=>p.distanceToSquared(c.p)<1.8**2))continue;
    selected.push(c.p);if(selected.length>=max)break;
  }
  return selected;
}

export function createExteriorHabitats({forest,sampleHeight,sampleGround=sampleHeight,sampleWater,heroAnchor={x:-16,z:-17},detail='detailed'}={}) {
  const group=new THREE.Group(),full=detail!=='lightweight';
  group.name='Habitat islands | understory and epiphytes';
  const stats={begonias:0,ferns:0,fallenLeaves:0,epiphytes:0,drawCalls:0,triangles:0};
  group.userData.habitatStats=stats;
  let mat;
  group.userData.dispose=()=>{for(let c of group.children)c.geometry.dispose();mat?.dispose();group.clear();};
  if(typeof sampleGround!=='function')return group;
  const rand=rng(0x3b267d61);
  const publish=(b,name)=>{
    mat??=new THREE.MeshStandardMaterial({name:'Habitat blades | opaque folded pigments',vertexColors:true,
      roughness:.78,metalness:0,side:THREE.DoubleSide});
    const g=b.geometry();if(!g)return;
    const m=new THREE.Mesh(g,mat);m.name=name;m.receiveShadow=true;group.add(m);stats.drawCalls++;stats.triangles+=m.geometry.index.count/3;
  };
  function dry(x,z){
    if(!ok(x,z))return null;
    const y=sampleGround(x,z),w=sampleWater?.(x,z);
    if(!Number.isFinite(y)||Number.isFinite(w)&&w>y-.20)return null;
    return v(x,y,z);
  }
  function groundIsland(name,centers){
    let out=batch();
    for(let [cx,cz,s] of centers){
      for(let i=0;i<(full?5:3);i++){
        let a=rand()*TAU,r=rand()**.5*1.0*s,p=dry(cx+Math.cos(a)*r,cz+Math.sin(a)*r);if(!p)continue;
        if(i%3===0){fern(out,p,s*(.7+.48*rand()),rand,full);stats.ferns++;}
        else{begonia(out,p,s*(.75+.46*rand()),rand);stats.begonias++;}
        for(let k=0;k<(full?4:2);k++){
          let a=rand()*TAU,rr=.2+rand()*.7*s,lp=dry(p.x+Math.cos(a)*rr,p.z+Math.sin(a)*rr);
          if(lp){litter(out,lp,rand,sampleGround);stats.fallenLeaves++;}
        }
      }
    }
    publish(out,name);
  }
  // The hero is on the NW bank. Lay the shade garden to its window-facing side,
  // with islands rather than a continuous planted ring or camera foreground.
  const h=heroAnchor,inward=radial(Math.atan2(-h.z,-h.x),1),tangent=v(-inward.z,0,inward.x);
  const rootPatch=(u,t,s)=>[h.x+inward.x*u+tangent.x*t,h.z+inward.z*u+tangent.z*t,s];
  groundIsland('NW | bronze begonia and fern at the exposed roots',[
    rootPatch(1.7,-2.9,1.10),rootPatch(2.6,.7,.90),rootPatch(-.3,3.4,.84)]);
  groundIsland('SW | dry stream-bank fern and folded leaf litter',[[-16.2,12.2,1.04],[-13.9,16.7,.86]]);
  const hostPoints=woodyAnchors(forest,sampleGround,sampleWater,full?4:2);
  const epi=batch();
  hostPoints.forEach((p,i)=>{
    if(i%3===0)nest(epi,p,1.02,rand,full);
    else if(i%3===1)orchid(epi,p,1.28,rand);
    else nest(epi,p,.63,rand,full,true);
    stats.epiphytes++;
  });
  publish(epi,'E | bird’s-nest ferns, orchid and tank bromeliad on actual woody hosts');
  group.userData.epiphyteAnchors=hostPoints.map(p=>p.toArray());
  return group;
}
