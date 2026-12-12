import { LeafCoordinates } from './exterior-leaf-material.js';
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';

// The glasshouse's specimen tree, not a botanical scale model. Its broad, exaggerated
// base and windswept silhouette follow the owner's landscape brief. The pendulous
// palmately compound leaves and terminal radiating red flower spikes distinguish
// Heptapleurum actinophyllum (syn. Schefflera actinophylla) from palms and banyans.
// Reference: https://apps.lucidcentral.org/rainforest/text/entities/schefflera_actinophylla.htm
const V = (x=0, y=0, z=0) => new Vector3(x, y, z);
const TAU = 2 * Math.PI;
const lichen = new Color(0x889076);
const clamp = (x,a,b) => Math.max(a,Math.min(x,b));
const smooth = x => (x=clamp(x,0,1), x*x*(3-2*x));
const lerp = (a,b,t) => a+(b-a)*t;
const between = (a,b,t) => a.clone().lerp(b,t);
const point = (p,x,y,z) => V(p.x+x,p.y+y,p.z+z);
const tint = (c,k) => c.clone().multiplyScalar(k);
function noise(i, j=0) {
  let n=Math.imul(i+401,0x45d9f3b)^Math.imul(j+97,0x27d4eb2d);
  n=Math.imul(n^(n>>>16),0x7feb352d); n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/4294967296;
}
// A soft bend rather than clipping the crown to a cylindrical wall. Low branches
// never enter the glazing; only high tips can reach over the eaves. Root tips
// are sampled after this transform so that they still meet the actual ground.
function outside(p) {
  const r=Math.hypot(p.x,p.z), guard=17.05-3.8*smooth((p.y-18.8)/3.6);
  if(r>0 && r<guard+1.2){const q=(guard+1.2*Math.exp((r-guard-1.2)/1.2))/r;p.x*=q;p.z*=q;}
  return p;
}
function stream(uv) {
  const xyz=[], colors=[], triangles=[];
  function vertex(p,c,x,t){uv?.push(x,t);const i=xyz.length/3;xyz.push(p.x,p.y,p.z);colors.push(c.r,c.g,c.b);return i;}
  function tri(a,b,c){triangles.push(a,b,c);}
  function mesh(name,material){
    const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new Float32BufferAttribute(colors,3));uv?.attach(g);g.setIndex(triangles);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
    const m=new Mesh(g,new MeshStandardMaterial({name,vertexColors:true,...material}));m.name=name;
    m.castShadow=false; m.receiveShadow=false;return m;
  }
  return {vertex,tri,mesh};
}
// Parallel-transported sections make the changing bend read as one piece of wood
// rather than a stack of cylinders. Intermediate Hermite samples soften the
// silhouette of the long leaders without moving their branching junctions.
function tube(s,knots,radii,sides,col,id,flutes=0){
  if ((sides>=6 && radii[0]>=.065 && flutes<.14) || radii[0]>1) {
    const pts=[],rs=[];
    for(let i=0;i<knots.length-1;i++) {
      const p=knots[i],q=knots[i+1],prev=knots[Math.max(0,i-1)],next=knots[Math.min(i+2,knots.length-1)];
      pts.push(p,between(p,q,.5).addScaledVector(q.clone().sub(prev),.055).addScaledVector(next.clone().sub(p),-.055));
      rs.push(radii[i],lerp(radii[i],radii[i+1],.5));
    }
    pts.push(knots.at(-1));rs.push(radii.at(-1));knots=pts;radii=rs;
  }
  let axis=null, previous=[];
  for(let k=0;k<knots.length;k++){
    const t=knots[Math.min(k+1,knots.length-1)].clone().sub(knots[Math.max(k-1,0)]).normalize();
    if(!axis)axis=Math.abs(t.x)<.80?V(1,0,0):V(0,0,1);
    axis.addScaledVector(t,-axis.dot(t)).normalize();
    const b=V().crossVectors(t,axis).normalize(), current=[];
    for(let i=0;i<sides;i++){
      const u=i*TAU/sides,h=.47+.53*Math.cos(u*5+.50*Math.sin(k*.8+id*.4));
      const r=radii[k]*(1+flutes*h);
      const p=knots[k].clone().addScaledVector(axis,r*Math.cos(u)).addScaledVector(b,r*Math.sin(u));
      const shade=.82+.29*noise(id,i)+.10*h+.04*noise(id+k,i);
      const patina=tint(col,shade);
      if(flutes>.10){
        // Pale, broken lichen flecks and darker vertical flutings on the old wood.
        const patch=noise(id+k*37,i*13);patina.lerp(lichen,patch>.81?.32:patch<.18?.08:.0);
      }
      current.push(s.vertex(p,patina));
    }
    if(k)for(let i=0;i<sides;i++) {const j=(i+1)%sides;s.tri(previous[i],previous[j],current[i]);s.tri(previous[j],current[j],current[i]);}
    previous=current;
  }
}

/** Create one world-space exterior landmark. sampleHeight(x,z) returns the
 * terrain y in metres or null for a hole/water. Safe to skip a missing site.
 * No texture/GLB downloads, no per-frame updates and no added shadow passes. */
export function createExteriorCanopy({sampleHeight, anchor={x:-16.5,z:-23}, detail='detailed'}={}) {
  const group=new Group();group.name='Upland umbrella tree | Australian umbrella tree';
  const stats={species:'Heptapleurum actinophyllum',roots:0,rootTips:[],majorLimbs:0,leafWhorls:0,leaflets:0,flowerSpokes:0,triangles:0,draws:0};
  group.userData.canopyStats=stats;
  let disposed=false;
  group.userData.dispose=()=>{if(disposed)return;disposed=true;for(const m of group.children){m.geometry.dispose();m.material.dispose();}};
  const {x,z}=anchor;const radius=Math.hypot(x,z),y=sampleHeight?.(x,z);
  if(!Number.isFinite(y)||radius<19.4||Math.min(Math.abs(x),Math.abs(z))<3.7)return group;
  const rich=detail==='detailed', inward=V(-x/radius,0,-z/radius), across=V(-inward.z,0,inward.x);
  const center=V(x,y,z), wood=stream(), foliage=stream(new LeafCoordinates());
  const bark=new Color(0x7e7060), rootBark=new Color(0x766953), twigColor=new Color(0x777946);
  const leafPalette=[0x305d40,0x396744,0x45734c,0x537e48,0x487852,0x5b844d,0x678d50,0x8ba455].map(c=>new Color(c));
  // Small deviations in sweep, branching and bed level are site-locked and
  // deterministic. The terrain sampler, not a ruler-flat ring, sets the roots.
  const local=(side,up,front)=>outside(center.clone().addScaledVector(across,side).addScaledVector(inward,front).add(V(0,up,0)));
  const foot=local(0,-.57,0), ankle=local(.14,1.15,.1), knee=local(.52,3.18,.06), shoulder=local(-.35,5.38,1.07), fork=local(-.04,7.4,1.9);
  tube(wood,[foot,ankle,knee,shoulder,fork],[1.23,.99,.72,.57,.46],rich?22:14,bark,17,.19);
  for(let i=0;i<12;i++){
    const a=TAU*(i+.04+noise(i,7)*.23)/12, reach=3.3+noise(i,8)*2.6;
    let chain=[],samples=[];
    for(let k=0;k<=8;k++){
      const t=k/8,d=.48+t*reach,bend=a+.16*Math.sin(t*TAU+noise(i,11)*1.4)*t;
      let found=false;
      // Redirect a root along the dry shoulder if the desired path reaches
      // water. Never bridge a gap by projecting an entire root across it.
      for (const offset of [0,.12,-.12,.27,-.27]) {
        const p=outside(point(center,d*Math.cos(bend+offset),0,d*Math.sin(bend+offset)));
        if(Math.min(Math.abs(p.x),Math.abs(p.z))<2.6)continue;
        if(chain.length && Math.hypot(p.x-chain.at(-1).x,p.z-chain.at(-1).z)>reach/8+.38)continue;
        const bed=sampleHeight(p.x,p.z); if(!Number.isFinite(bed))continue;
        samples.push(bed);p.y=bed+(1-t)**2*(1.45+.55*noise(i,10))+.27*Math.sin(t*Math.PI)-.07*t;
        chain.push(p); found=true;break;
      }
      if(!found)break;
    }
    if(chain.length<4)continue;
    const radii=chain.map((_,k)=>lerp(.52+.18*noise(i,15),.055,(k/(chain.length-1))**.72));
    chain.at(-1).y=samples.at(-1)-.07;
    tube(wood,chain,radii,rich?9:6,rootBark,100+i,.14);stats.roots++;
    stats.rootTips.push(chain.at(-1).toArray());
    if(i%2===0){
      const from=chain[Math.floor(chain.length*.5)],ang=a+(i%4===0?.61:-.57),a2=.4*Math.sin(i);
      const q=outside(point(from,.96*Math.cos(ang),0,.96*Math.sin(ang))),end=outside(point(q,1.32*Math.cos(ang+a2),0,1.32*Math.sin(ang+a2)));
      const h=sampleHeight(q.x,q.z),h2=sampleHeight(end.x,end.z);
      if(Number.isFinite(h)&&Number.isFinite(h2)&&Math.min(Math.abs(end.x),Math.abs(end.z))>2.6){q.y=h+.16;end.y=h2-.06;tube(wood,[from,q,end],[.17,.11,.025],6,rootBark,i+142);}
    }
  }
  // Fanned spokes have visible negative space and a bent midrib, rather than
  // circular billboards. Seven vertices trace each fleshy folded leaflet.
  function compound(hub,phase,size,id){
    const count=rich?8+Math.floor(noise(id,900)*3):7, pitch=.13+.38*noise(id,901);
    const tilt=phase+.65, col=leafPalette[Math.min(7,Math.floor(noise(id,902)*8))];stats.leafWhorls++;
    for(let n=0;n<count;n++){
      const ang=phase+TAU*(n+noise(id,n)*.17)/count, ux=Math.cos(ang),uz=Math.sin(ang),sx=-uz,sz=ux;
      const len=size*(.70+.32*noise(id,15+n)),width=len*(.18+.05*noise(id,19+n)),off=.14*len;
      const drop=.26+pitch*Math.cos(ang-tilt), skew=.10*(noise(id,31+n)-.5);
      const shade=.84+.24*noise(id,128+n),c=tint(col,shade);
      const p=(f,w,dip)=>point(hub,ux*(off+f*len)+sx*(w*width+skew*f),len*(f*.22-f*f*(.58+drop)+dip),uz*(off+f*len)+sz*(w*width+skew*f));
      const add=(f,w,h,k)=>foliage.vertex(p(f,w,h),tint(c,k),w,f);
      const stem=foliage.vertex(hub,tint(c,.72)),stL=foliage.vertex(p(.015,.09,0),tint(c,.88)),stR=foliage.vertex(p(.015,-.09,0),tint(c,.88));foliage.tri(stem,stR,stL);
      const base=add(.014,0,0,.92),L=add(.4,1,-.045,.88),R=add(.4,-1,-.052,.92),rib=add(.40,0,.015,1.14),
        LL=add(.73,.78,-.044,.96),RR=add(.73,-.78,-.042,.99),tip=add(1,0,-.06,.89);
      // Upward-facing normals on the top; Three flips shading below.
      foliage.tri(base,L,rib);foliage.tri(base,rib,R);foliage.tri(L,LL,rib);foliage.tri(rib,LL,tip);foliage.tri(rib,tip,RR);foliage.tri(rib,RR,R);
      stats.leaflets++;
    }
  }
  // Small red terminal panicles, distributed on a few sun-exposed shoots only.
  // A handful of dense clusters reads as flowering without colouring the tree red.
  const bloom=new Color(0xa34430),petal=new Color(0xc45736);
  function flower(base,id){
    for(let i=0;i<5;i++){
      const a=TAU*(i+.27*noise(id,12))/5,c=Math.cos(a),s=Math.sin(a),reach=.45+.32*noise(id,i),h=.50+.30*noise(id,19+i);
      const tip=point(base,reach*c,h,reach*s),elbow=point(base,reach*.36*c,h*.75,reach*.36*s);
      tube(wood,[base,elbow,tip],[.025,.020,.008],4,bloom,id+i);stats.flowerSpokes++;
      for(let j=1;j<(rich?7:5);j++){
        const b=between(elbow,tip,j/(rich?7:5)),r=.036+.022*noise(id+j,i),ids=[];
        for(let k=0;k<4;k++)ids.push(foliage.vertex(point(b,r*Math.cos(k*Math.PI/2),0,r*Math.sin(k*Math.PI/2)),bloom));
        const up=foliage.vertex(point(b,0,r,0),petal),down=foliage.vertex(point(b,0,-r,0),bloom);
        for(let k=0;k<4;k++){const v=ids[k],w=ids[(k+1)%4];foliage.tri(up,w,v);foliage.tri(down,v,w);}
      }
    }
  }
  // Three uneven scaffold stems keep the trunk visually connected to the crown.
  // The high leader reaches beyond the outer eaves from the stream's western
  // bank. Keep this reach above the sightline; the lower trunk is unchanged.
  const arms=[[-.15,8.7,3.8, -.7,10.4,6.85],[-1.65,7.5,1.2,-3.4,9.6,1.8],[1.75,7.65,.35,2.8,10,-.05]];
  for(let j=0;j<arms.length;j++){
    const arm=arms[j],start=j===0?fork:between(knee,shoulder,j===1?.72:.90),mid=local(...arm.slice(0,3)),end=local(...arm.slice(3));
    tube(wood,[start,between(start,mid,.52).addScaledVector(across,.26*(j-1)),mid,end],[.49-j*.05,.40-j*.04,.29-j*.04,.15],rich?13:9,bark,210+j,.12);
    for(let q=0;q<4;q++){
      const id=j*4+q, a=(id+.22*noise(id,90))*2.39996323;
      const side=Math.cos(a), front=Math.sin(a),len=2.8+1.65*noise(id,91);
      const a0=between(mid,end,.18+.24*q),baseSide=(a0.x-x)*across.x+(a0.z-z)*across.z,baseFront=(a0.x-x)*inward.x+(a0.z-z)*inward.z;
      const p1=local(baseSide+side*len*.44,a0.y-y+.60,baseFront+front*len*.42);
      const p2=local(baseSide+side*len,a0.y-y+1.32+.95*noise(id,92),baseFront+front*len+.5);
      tube(wood,[a0,p1,p2],[.20,.12,.065],rich?9:6,bark,240+id,.05);stats.majorLimbs++;
      for(let t=0;t<4;t++){
        const idx=id*4+t, b=a+(t-1.5)*.80+.24*(noise(idx,633)-.5), reach=1.32+1.74*noise(idx,634),h=1.60+1.25*noise(idx,635);
        const source=between(p1,p2,.18+.22*t), dir=V().addScaledVector(across,Math.cos(b)).addScaledVector(inward,Math.sin(b));
        const middle=outside(source.clone().addScaledVector(dir,reach*.55).add(V(0,h*.27,0)));
        const shoot=outside(source.clone().addScaledVector(dir,reach).add(V(0,h,0)));
        tube(wood,[source,middle,shoot],[.075,.049,.018],rich?7:5,tint(bark,1.08),270+idx);
        // The terminal leaf whorls branch from the same shoot; no floating leaves.
        for(let k=0;k<7;k++){
          if(!rich&&(k===1||k===4))continue;
          const key=idx*7+k, angle=b+k*2.399963+.36*noise(key,292),rr=.58+.35*noise(key,293);
          const from=between(middle,shoot,.33+k*.105), up=.11+.40*noise(key,295);
          const hub=outside(point(from,rr*Math.cos(angle),up,rr*Math.sin(angle)));
          const bend=between(from,hub,.54);bend.y+=.09;
          tube(wood,[from,bend,hub],[.020,.013,.006],rich?5:3,twigColor,500+key);
          compound(hub,angle+.65*noise(key,298),.49+.26*noise(key,297),key+1000);
        }
        if(t===3&&id%3===0)flower(shoot,1500+idx);
      }
    }
  }
  group.add(wood.mesh('Umbrella tree · ribbed leaders, roots and flower stems',{roughness:.93}),
    foliage.mesh('Umbrella tree · drooping compound crowns and flowers',{roughness:.64,side:DoubleSide}));
  for(const m of group.children)stats.triangles+=m.geometry.index.count/3;
  stats.draws=group.children.length;
  return group;
}
