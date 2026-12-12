import { addPinna, sampledShoot } from './exterior-fronds.js';
import { LeafCoordinates } from './exterior-leaf-material.js';
// Read the grade through the planting: upright, clearly silhouetted specimens
// hold soil pockets under the NW shelf; close, recumbent fans echo the contour
// breaks on the opposite descent. These are botanical studies, not species scans.
import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh,
  Matrix4, MeshLambertMaterial, Quaternion, Uint8BufferAttribute, Vector3,
} from 'three';
import { admitsExteriorVolume } from './exterior-sightlines.js';

const TAU=2*Math.PI,GOLD=Math.PI*(3-Math.sqrt(5)),UP=new Vector3(0,1,0);
const v=(x=0,y=0,z=0)=>new Vector3(x,y,z);
const polar=(a,r,y=0)=>v(Math.cos(a)*r,y,Math.sin(a)*r);
const rgb=x=>new Color(x);
const blend=(a,b,t)=>a.clone().lerp(b,t);
const rng=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const paths=[
  {name:'Pocket tree fern',leaves:['#346443','#709d57','#9bba68'],stem:'#68563c'},
  {name:'Ridge cycad',leaves:['#496738','#75854a','#b9ac65'],stem:'#726947'},
  {name:'Upright peltate elephant ear',leaves:['#2a6450','#60916b','#a6bc83'],stem:'#73744d'},
  {name:'Trailing hillside fans',leaves:['#3d6947','#679276','#a6af76'],stem:'#5c6e4d'},
].map(o=>({...o,leaves:o.leaves.map(rgb),stem:rgb(o.stem)}));

function builder() {
  const xyz=[],pigment=[],faces=[],uv=new LeafCoordinates();
  return {
    vertex(p,c,x,t){
      uv.push(x,t);
      const id=xyz.length/3;xyz.push(p.x,p.y,p.z);
      pigment.push(...[c.r,c.g,c.b].map(x=>Math.round(255*Math.min(1,Math.max(0,x)))));return id;
    },
    tri(a,b,c){faces.push(a,b,c);},
    quad(a,b,c,d){faces.push(a,b,c,a,c,d);},
    geometry(){
      const g=new BufferGeometry();
      g.setAttribute('position',new Float32BufferAttribute(xyz,3));
      g.setAttribute('color',new Uint8BufferAttribute(pigment,3,true));
      uv.attach(g);
      g.setIndex(faces);g.computeVertexNormals();g.computeBoundingSphere();
      return g;
    },
  };
}
// Indexed taper along a curved stem. Tiny secondary stems use paired planes,
// while the visible fern and cycad trunks are properly lobed in the round.
function shoot(b,nodes,width,shade,sides=2){
  let before=null;
  for(let i=0;i<nodes.length;i++){
    const p=nodes[i],along=nodes[Math.min(nodes.length-1,i+1)].clone().sub(nodes[Math.max(0,i-1)]).normalize();
    let side=along.clone().cross(UP);
    if(side.lengthSq()<.001)side.set(0,0,1);else side.normalize();
    const binormal=along.clone().cross(side),row=[];
    for(let j=0;j<sides;j++){
      const a=TAU*j/sides,w=width(i,j),c=shade(i,j);
      row.push(b.vertex(p.clone().addScaledVector(side,Math.cos(a)*w).addScaledVector(binormal,Math.sin(a)*w),c));
    }
    if(before)for(let j=0;j<(sides===2?1:sides);j++){
      const k=(j+1)%sides;b.quad(before[j],before[k],row[k],row[j]);
    }
    before=row;
  }
}
function pinna(b,base,a,len,w,droop,leaves,fold){
  const side=a+Math.PI/2,mid=base.clone().add(polar(a,.52*len,.12*len));
  const root=b.vertex(base,leaves[1],0,0);
  const l=b.vertex(mid.clone().add(polar(side,w,-w*.34)),leaves[0],1,.52);
  const r=b.vertex(mid.clone().add(polar(side,-w,-w*.23)),leaves[0],-1,.52);
  const tip=b.vertex(base.clone().add(polar(a,len,droop)),leaves[1],0,1);
  if(fold){
    const vein=b.vertex(mid,leaves[2],0,.52);b.tri(root,l,vein);b.tri(root,vein,r);b.tri(vein,l,tip);b.tri(vein,tip,r);
  }else{b.tri(root,l,r);b.tri(l,tip,r);}
}
function fernOrCycad(b,kind,full,rand) {
  const cycad=kind===1,{leaves,stem}=paths[kind],height=cycad?.46:.96;
  const trunk=t=>v(.075*t*t,height*t,.05*t*t);
  const barkColors=[stem,blend(stem,rgb('#302d25'),.62),blend(stem,rgb('#9c8058'),.52)];
  const shaftSteps=full?6:4;
  const shaft=Array.from({length:shaftSteps+1},(_,i)=>trunk(i/shaftSteps));
  shoot(b,shaft,(i,j)=>(cycad?.215:.093)*(1-.15*i/shaftSteps)*(1+.12*Math.cos(1.4*i+j*2)),
    (i,j)=>barkColors[(i+j*2)%3],full?6:5);
  const lip=trunk(1);
  const count=cycad?(full?9:7):(full?8:6);
  for(let i=0;i<count;i++){
    const young=i>=count-2;
    const a=i*GOLD+.22+.13*rand(),l=(young?.48:cycad?.82:1.02)*(.82+.23*rand());
    const arch=young?(cycad?.73:.93):cycad?.35:.47;
    const path=t=>lip.clone().add(polar(a,l*Math.pow(t,young?1.35:1),
      l*(arch*Math.sin(Math.PI*t*.67)-(young?.26:cycad?.28:.72)*t*t)));
    // The fine stems rise toward the crown, then bend as they age. Sample
    // the actual curved strip for each insertion, including the terminal fan.
    const {points,at}=sampledShoot(path,[0,.22,.44,.65,.84,1]);
    const rib=blend(leaves[1],stem,young?.11:.37);
    shoot(b,points,j=>.018*(1-.18*j),()=>rib);
    const pairs=cycad?(full?7:5):(full&&!young?8:5);
    const flush=blend(leaves[1],leaves[2],young?.65:.17);
    const handTint=leaves[0].clone().multiplyScalar(.77+.39*rand());
    for(let j=0;j<pairs;j++){
      for(const hand of [-1,1]){
        const t=.13+.72*(j+(hand>0?.34:0))/(pairs-.5),root=at(t);
        const variation=Math.cos(i*7.4+j*4.68+hand);
        const tangent=at(t+.018).sub(at(t-.018)).normalize();
        const lateral=polar(a+hand*Math.PI/2,1);
        const span=(cycad?.26:.30)*l*Math.sin(Math.PI*(.10+.88*t))**.78*(1+.08*variation);
        const width=(cycad?.041:.058)*l*(1-.39*t);
        const shade=blend(handTint,flush,.32+.23*t+.10*variation);
        const vertex=(u,w)=>{
          const sweep=(cycad?.67:.27)+.46*t;
          const rise=(young?.25:.13)*u-(cycad?.08:.41)*u*u;
          const q=root.clone().addScaledVector(lateral,span*u*(1-.39*t))
            .addScaledVector(tangent,span*u*(sweep+.13*u)+width*w)
            .addScaledVector(UP,span*(rise+.13*variation*u*u)+w*width*.26*hand);
          return b.vertex(q,blend(shade,flush,.24+.14*u-.17*w),w,u);
        };
        if(!cycad && (full||j>0&&j<pairs-1))addPinna(b,vertex,false);
        else {
          const foot=vertex(0,0),left=vertex(.34,-1),right=vertex(.56,1),tip=vertex(1,0);
          b.tri(foot,left,right);b.tri(left,tip,right);
        }
      }
    }
    // Grow the final blade around the end of the rachis.
    const shoulder=at(.94),end=at(1),base=b.vertex(at(.82),rib,0,0);
    const side=polar(a+Math.PI/2,cycad?.019:.035);
    const left=b.vertex(shoulder.clone().sub(side),handTint,-1,.48);
    const right=b.vertex(shoulder.clone().add(side),handTint,1,.48);
    const tip=b.vertex(end.add(polar(a,l*.07,young?.021:-.045)),flush,0,1);
    b.tri(base,left,right);b.tri(left,tip,right);
  }
}
// Peltate blades are attached well inside the outline, not to its end. Two
// posterior lobes and the deep central vein give an elephant-ear silhouette
// distinct from Monstera and the fan palms. Lamina is deeply folded.
function elephantEar(b,full,rand){
  const {leaves,stem}=paths[2];
  const ribs=[[.69,0,-.13],[.50,.25,-.066],[.19,.40,.066],[-.14,.37,.125],[-.31,.26,.15],
    [-.30,.12,.09],[-.177,0,.02],[-.30,-.12,.09],[-.31,-.26,.15],[-.14,-.37,.125],
    [.19,-.40,.066],[.50,-.25,-.066]];
  for(let i=0;i<(full?6:5);i++){
    const a=i*GOLD+.63,h=.40+(rand()**.63)*.87,r=.24+.22*rand(),s=.57+.34*rand();
    const foot=polar(a,.065,-.014),heel=polar(a,r,h);
    shoot(b,[foot,polar(a,r*.73,h*.62),heel],j=>.027*(1-.29*j),j=>blend(stem,leaves[1],.12*j),full?4:3);
    const port=polar(a+Math.PI/2,1),fwd=polar(a,1);
    const open=(1.27-h)/.87;
    const turn=.28+.15*rand()+.27*open;
    const fall=.045+.12*Math.sin(i*1.31)+.33*open;
    const shade=blend(leaves[0],rgb('#164339'),open*.55);
    const blade=blend(leaves[1],shade,.52*open);
    const lip=blend(blade,leaves[2],.24);
    // Broad leaves cup around the insertion, with the tip hanging farther
    // down on older leaves. Twist each half slightly around the midrib.
    const sag=(u,w)=>fall*u*u+.42*w*u*Math.cos(i*2.12)+.081*Math.sin(11*u+i)*w;
    const at=(u,w,dy)=>heel.clone().addScaledVector(fwd,s*(u+.033*Math.sin(12*w)*w))
      .addScaledVector(port,s*(w+.13*u*u*Math.cos(i*1.8))).addScaledVector(UP,s*(dy+.29*w*turn-.30*u*turn-sag(u,w)));
    const hub=b.vertex(heel,lip,0,.31);
    const rim=ribs.map(([u,w,dy],j)=>b.vertex(at(u,w,dy),j%3===1?blade:shade,w/.4,u+.31));
    if(full){
      const veins=ribs.map(([u,w,dy],j)=>b.vertex(at(u*.52,w*.50,dy*.58+.045),j%3===1?lip:blade,w/.8,u*.52+.31));
      for(let j=0;j<rim.length;j++){
        // Add detail at the outer contour only. A cubic midpoint rounds the
        // lobes and the slight edge ripple lifts alternating vein endings.
        const k=(j+1)%rim.length,prev=(j+rim.length-1)%rim.length,next=(k+1)%rim.length;
        const [u,w,dy]=ribs[j].map((q,n)=>(9*(q+ribs[k][n])-ribs[prev][n]-ribs[next][n])/16);
        const edge=b.vertex(at(u,w,dy+.035*Math.sin(j*2.5+i)),blend(shade,blade,.19),w/.4,u+.31);
        b.tri(hub,veins[j],veins[k]);
        b.tri(veins[j],rim[j],edge);
        b.tri(veins[j],edge,veins[k]);
        b.tri(veins[k],edge,rim[k]);
      }
    }else for(let j=0;j<rim.length;j++)b.tri(hub,rim[j],rim[(j+1)%rim.length]);
    if(!full)shoot(b,[heel.clone().addScaledVector(UP,.016),at(.31,0,.022),at(.65,0,-.095)],
      j=>.011*(1-.38*j),()=>blend(leaves[1],leaves[2],.65));
  }
}
// Three linked recumbent shoots rather than miniaturized upright plants. The
// oldest blade exposes a silver central fan; young blades close behind it.
function hillsideFans(b,full,rand){
  const {leaves,stem}=paths[3];
  for(let i=0;i<3;i++){
    const a=i===0?.11:i===1?.82:-.72,r=i===0?.45:.36;
    const q=polar(a,r,.028+i*.018);
    shoot(b,[v(),polar(a,r*.42,.04),q],j=>.016*(1-.25*j),()=>stem);
    for(let j=0;j<(full?3:2);j++){
      const a0=a+(j%2===0?-.44:.53)+(rand()-.5)*.26;
      const at=q.clone().multiplyScalar(.52+.24*j),end=at.clone().add(polar(a0,.098,.062));
      shoot(b,[at,end],k=>.009*(1-.51*k),()=>leaves[1]);
      const len=.27+.070*rand(),w=len*(j===0?.47:.34);
      const along=polar(a0,1),side=polar(a0+Math.PI/2,1);
      const put=(t,s,h,c)=>b.vertex(end.clone().addScaledVector(along,t*len).addScaledVector(side,s*w).addScaledVector(UP,h*len),c,t===1?0:s,t);
      const root=put(0,0,0,leaves[1]),cap=put(1,.12,.11,leaves[0]),spine=put(.49,0,.21,leaves[2]);
      const l=put(.31,1,.15,leaves[0]),r=put(.34,-.92,.08,leaves[1]);
      if(full){const l2=put(.71,.66,.18,leaves[1]),r2=put(.64,-.53,.09,leaves[0]);
        b.tri(root,l,spine);b.tri(root,spine,r);
        b.tri(l,l2,spine);b.tri(spine,r2,r);b.tri(spine,l2,cap);b.tri(spine,cap,r2);
      }else{b.tri(root,l,spine);b.tri(root,spine,r);b.tri(l,cap,spine);b.tri(spine,cap,r);}
    }
  }
}
function makeShape(k,detailed){
  const b=builder(),rand=rng(0x9c9619+k*7321);
  if(k<2)fernOrCycad(b,k,detailed,rand);
  else if(k===2)elephantEar(b,detailed,rand);
  else hillsideFans(b,detailed,rand);
  return b.geometry();
}

const RIDGE_POCKETS=[
  {x:-6.71,z:-22.92,kind:2,n:2,spread:.63,span:.99},
  {x:-3.90,z:-23.15,kind:2,n:3,spread:1.01,span:.92},
  {x:-8.77,z:-24.90,kind:0,n:2,spread:.81,span:1.48},
  {x:-6.15,z:-25.08,kind:0,n:2,spread:.94,span:1.25},
  {x:-3.78,z:-26.16,kind:0,n:2,spread:.83,span:1.41},
  {x:-8.80,z:-27.64,kind:1,n:3,spread:1.04,span:1.43},
  {x:-5.22,z:-28.49,kind:1,n:3,spread:1.12,span:1.26},
  {x:-3.51,z:-27.68,kind:0,n:2,spread:.68,span:1.30},
  {x:-21.40,z:-9.24,kind:1,n:2,spread:1.21,span:1.30},
];
const SLOPE_FANS=[
  // Lines fan down and out from the palms' outer shoulder, never a row along
  // the façade. Different bearings pick different steps of the actual valley.
  {x:17.20,z:17.36,rx:1.4,rz:1.75,n:7},
  {x:18.50,z:21.05,rx:1.65,rz:1.68,n:8},
  {x:13.72,z:22.92,rx:1.92,rz:1.13,n:7},
  {x:16.91,z:25.12,rx:2.37,rz:1.33,n:8},
  {x:21.72,z:24.80,rx:2.75,rz:1.57,n:9},
  {x:22.98,z:28.27,rx:2.67,rz:1.70,n:10},
  {x:22.28,z:31.46,rx:2.60,rz:1.54,n:9},
  {x:27.44,z:25.82,rx:2.92,rz:1.64,n:9},
];

function gradient(x,z,ground){
  const f=.115;
  const x0=ground(x-f,z),x1=ground(x+f,z),z0=ground(x,z-f),z1=ground(x,z+f);
  if(![x0,x1,z0,z1].every(Number.isFinite))return null;
  return v((x1-x0)/(2*f),0,(z1-z0)/(2*f));
}
function footprint(g){
  const p=g.attributes.position;
  let r=0,min=Infinity,max=-Infinity;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    r=Math.max(r,Math.hypot(x,z));min=Math.min(min,y);max=Math.max(max,y);
  }
  return {r,min,max};
}
function siteBounds(spec,x,y,z,scale,tilt=0){
  const r=spec.r*Math.max(scale.x,scale.z),pad=tilt*r;
  const shoulder=Math.max(Math.abs(spec.min),Math.abs(spec.max))*scale.y*tilt;
  return admitsExteriorVolume(x,y+spec.min*scale.y-pad-.025,z,r+shoulder+.025,
    (spec.max-spec.min)*scale.y+2*pad+.05);
}
function placements(ground,sizes){
  const clusters=Array.from({length:4},()=>[]),plants=[];
  const crowded=(x,z,space)=>plants.some(p=>(x-p.x)**2+(z-p.z)**2<(space+p.s)**2);
  const keep=(kind,x,y,z,q,s,c,space)=>{clusters[kind].push({m:new Matrix4().compose(v(x,y,z),q,s),c});plants.push({x,z,s:space});};
  for(let p=0;p<RIDGE_POCKETS.length;p++){
    const {x:cx,z:cz,kind,n,spread,span}=RIDGE_POCKETS[p],rand=rng(0xec57a9+p*6271);
    let placed=0;
    for(let i=0;i<70&&placed<n;i++){
      const a=TAU*rand(),r=Math.sqrt(rand())*spread;
      const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
      const natural=rand(),h=ground(x,z),phase=TAU*rand(),tint=.80+.33*rand(),cool=rand();
      if(!Number.isFinite(h)||h<.25||h>21||crowded(x,z,kind===2?.53:.64))continue;
      const grad=gradient(x,z,ground);if(!grad||grad.length()>2.6)continue;
      // Only the root ball crosses the steep slope. Dip it into the soil by
      // 2–4 cm, preserving the visible narrow trunk base on upslope sides.
      const lean=kind===1?.049:.082;
      const up=v(-grad.x*lean,1,-grad.z*lean).normalize(),q=new Quaternion().setFromUnitVectors(UP,up);
      q.multiply(new Quaternion().setFromAxisAngle(UP,phase));
      const sx=span*(.71+.32*natural),sy=span*(.83+.39*natural),s=v(sx,sy,sx*(.91+.14*natural));
      const base=h-.028;
      if(!siteBounds(sizes[kind],x,base,z,s,Math.sin(up.angleTo(UP))))continue;
      keep(kind,x,base,z,q,s,new Color().setRGB(tint*(.99+.07*cool),tint,tint*(.87+.13*cool)),kind===2?.46:.61);
      placed++;
    }
  }
  // SE foliage is an order of magnitude lower. Younger leaves spread down
  // the incline while the central anchor and side shoots conform to it.
  for(let p=0;p<SLOPE_FANS.length;p++){
    const {x:cx,z:cz,rx,rz,n}=SLOPE_FANS[p],rand=rng(0x8125bf+p*83911);
    let placed=0;
    for(let i=0;i<92&&placed<n;i++){
      const a=TAU*rand(),r=Math.sqrt(rand());
      const x=cx+Math.cos(a)*r*rx,z=cz+Math.sin(a)*r*rz;
      const h=ground(x,z),size=.85+.54*rand(),spin=(rand()-.5)*2.10,tint=.86+.35*rand();
      if(!Number.isFinite(h)||h>-.44||h<-13||crowded(x,z,.45*size))continue;
      const grad=gradient(x,z,ground);if(!grad||grad.length()<.09||grad.length()>1.72)continue;
      const normal=v(-grad.x,1,-grad.z).normalize();
      const downAngle=Math.atan2(-grad.z,-grad.x)+spin,aim=polar(downAngle,1);aim.addScaledVector(normal,-aim.dot(normal)).normalize();
      const basis=new Matrix4().makeBasis(aim,normal,aim.clone().cross(normal)),q=new Quaternion().setFromRotationMatrix(basis);
      const fall=Math.min(1,Math.max(0,-h/12)),lx=size*(1.30+.22*fall),ly=1.31-.71*fall;
      const s=v(lx,ly,size*(1+.19*fall)),base=h+.013;
      if(!siteBounds(sizes[3],x,base,z,s,Math.sin(normal.angleTo(UP))))continue;
      let supported=true;
      for(const [a0,d] of [[0,.45],[.82,.36],[-.72,.36],[0,.28]]){
        const w=polar(a0,d,.01).multiply(s).applyQuaternion(q),floor=ground(x+w.x,z+w.z);
        if(!Number.isFinite(floor)||Math.abs(h+w.y-floor)>.13){supported=false;break;}
      }
      if(!supported)continue;
      keep(3,x,base,z,q,s,new Color().setRGB(tint*(.94+.10*fall),tint,tint*(1.02-.12*fall)),.48*size);
      placed++;
    }
  }
  return clusters;
}

export function createExteriorHillsideBotany({samplePlantableGround,detailed=false}={}){
  const group=new Group();group.name='Hillside botany | rising rock pockets and recumbent valley fans';
  const stats=group.userData.hillsideBotany={forms:[0,0,0,0],instances:0,triangles:0,drawCalls:0};
  if(typeof samplePlantableGround!=='function')return group;
  const geometries=paths.map((_,i)=>[makeShape(i,false),makeShape(i,true)]);
  // Clearances and plant placements use one fixed approved instance layout
  // in both tiers. Tier swaps change leaf density, not specimen positions.
  const bounds=geometries.map(pair=>{
    const [a,b]=pair.map(footprint);
    return {r:Math.max(a.r,b.r),min:Math.min(a.min,b.min),max:Math.max(a.max,b.max)};
  });
  const geometry=geometries.map(pair=>{pair[detailed?0:1].dispose();return pair[detailed?1:0];});
  const items=placements(samplePlantableGround,bounds);
  const material=new MeshLambertMaterial({name:'Hillside botany | moulded fronds and vein pigments',vertexColors:true,side:DoubleSide});
  for(let k=0;k<geometry.length;k++){
    const g=geometry[k],entries=items[k];if(!entries.length){g.dispose();continue;}
    const mesh=new InstancedMesh(g,material,entries.length);mesh.name=paths[k].name;
    mesh.userData.form=k;mesh.castShadow=false;mesh.receiveShadow=true;
    entries.forEach(({m,c},i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);});
    mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();
    group.add(mesh);stats.forms[k]=entries.length;stats.instances+=entries.length;
    stats.drawCalls++;stats.triangles+=entries.length*g.index.count/3;
  }
  if(!group.children.length)material.dispose();
  return group;
}

// The uphill boardwalk used to look into one big brown sheet. Plant it in
// interleaved bands: large leaves at eye level, fern crowns with varied
// heights farther up, and low, slope-hugging runners between the crowns.
// Keep the west edge open to the actual cascades rather than planting around
// the entire circumference with the same density.
const FERN_BANK = [
  // x, z, half lengths along/into slope, stand count, forms, horizontal scale
  [-7.5,-22.25,2.6,.83,14,[2,0,2,1],1.46],
  [-3.35,-21.90,2.44,.93,15,[2,2,0,4],1.48],
  [ 2.10,-21.85,2.65,.94,13,[2,0,4,1],1.48],
  [ 6.10,-21.65,2.40,1.05,11,[1,0,2,4],1.39],
  [-7.75,-24.35,2.35,1.21,13,[0,2,0,4],1.39],
  [-3.40,-24.25,2.9,1.24,18,[0,1,2,0,4],1.71],
  [ 2.60,-24.55,3.10,1.29,18,[0,2,0,4,1],1.64],
  [ 7.20,-24.55,2.20,1.16,10,[2,0,1,4],1.49],
  [-7.40,-27.35,2.88,1.33,15,[0,1,0,4],1.68],
  [-2.00,-27.50,3.46,1.64,19,[0,2,1,4,0],1.75],
  [ 4.95,-27.45,3.29,1.60,18,[1,2,0,4,0],1.62],
  [-5.30,-30.35,3.21,1.25,13,[0,0,2,1],1.62],
  [ 1.60,-30.28,3.19,1.51,14,[2,0,4,0],1.60],
];
const BANK_MATS = [
  [-7.6,-21.1,2.45,.89],[-3.7,-22.65,2.31,.78],[1.8,-22.65,2.85,.89],[6.45,-22.2,2.28,.98],
  [-7.7,-24.9,2.85,1.3],[-3.7,-24.2,2.85,1.37],[1.8,-24.8,2.96,1.45],[6.4,-25,2.84,1.27],
  [-7.4,-27.0,2.71,1.2],[-2.4,-27.65,3.1,1.32],[3.05,-27.31,2.94,1.48],[7.1,-27,2.34,1.04],
];
export const fernBankNames=['Tree-fern canopy','Cycad crowns','Giant elephant ears','Cascading ground fans','Red flowering ginger'];
function floweringGinger(full){
  const b=builder(),r=rng(0x6a1cf30d);
  const foliage=['#397047','#63a057','#b8c878'].map(rgb);
  for(let i=0;i<(full?8:6);i++){
    const a=i*GOLD;
    const l=.49+.30*r(),y=.26+.37*r(),p=polar(a,.22,y);
    shoot(b,[polar(a,.06,-.02),polar(a,.13,y*.56),p],j=>.024-.005*j,()=>foliage[0],3);
    const fall=.05+(r()-.5)*.16;
    if(!full){pinna(b,p,a,l,l*.24,fall,foliage,true);continue;}
    // Opposite leaf margins twist away from the rib and taper toward a
    // reflexed tip. All the leaves remain attached to the original shoots.
    const tip=(t,w)=>{
      const q=p.clone().add(polar(a,l*t,l*.19*Math.sin(t*Math.PI)+fall*t));
      const y=l*(-.064*Math.abs(w)+w*(t-.48)*.16*Math.sin(i*1.67));
      q.add(polar(a+Math.PI/2,l*(w*.24+.045*Math.sin(i)*t*t),y));
      return b.vertex(q,w===0?blend(foliage[1],foliage[2],.53):foliage[0],w,t);
    };
    const foot=tip(0,0),end=tip(1,0),rib=tip(.51,0);
    for(const hand of [-1,1]){
      const shoulder=tip(.3,hand*.86),edge=tip(.59,hand),outer=tip(.83,hand*.56);
      const face=(x,y,z)=>hand>0?b.tri(x,y,z):b.tri(x,z,y);
      face(foot,shoulder,rib);face(shoulder,edge,rib);face(edge,outer,rib);face(outer,end,rib);
    }
  }
  // Each spike grows as a stack of cupped, overlapping bracts. The three
  // corners of one tier sit in the gaps of the next. Giving the petals
  // their own rim pigments avoids applying a green leaf vein to the flower.
  const red=['#6e142c','#bd2843','#f06a56'].map(rgb);
  for(let i=0;i<3;i++){
    const a=i*GOLD+.29,h=[1.01,.79,.88][i],rad=.20+.11*r();
    const p=t=>polar(a,.07+t*t*rad,t*h-.015);
    shoot(b,[p(0),p(.32),p(.58),p(.75)],j=>.022-.004*j,j=>j===3?red[0]:foliage[0],3);
    const tiers=full?3:2;
    const baseCap=b.vertex(p(.697),red[0]);
    let prev;
    for(let k=0;k<=tiers;k++){
      const u=k/tiers,t=.72+.28*u,base=p(t);
      const radius=(.034+.049*Math.sin(u*Math.PI))*(1-.17*u);
      const phase=a+Math.PI*k/3;
      const rim=[];
      for(let j=0;j<3;j++){
        const angle=phase+TAU*j/3;
        const q=base.clone().add(polar(angle,radius,.007*Math.sin(j*2.25+k)));
        rim.push(b.vertex(q,blend(red[0],red[1],.28+.51*u)));
      }
      for(let j=0;j<3;j++){
        const next=(j+1)%3;
        if(!prev){b.tri(baseCap,rim[j],rim[next]);continue;}
        const angle=phase+TAU*j/3;
        const flare=.016+.018*Math.sin(u*Math.PI);
        const high=.031+.012*Math.cos(j*1.73+k);
        const color=blend(red[1],red[2],.34+.21*Math.sin(j*1.7+i));
        const left=b.vertex(base.clone().add(polar(angle-.52,radius+flare,high*.76)),color);
        const right=b.vertex(base.clone().add(polar(angle+.37,radius+flare*1.06,high)),color);
        b.tri(prev[j],left,prev[next]);
        b.tri(prev[next],left,right);
        b.tri(prev[j],rim[j],left);
        b.tri(left,rim[j],right);
        b.tri(prev[next],right,rim[j]);
        b.tri(prev[next],rim[j],rim[next]);
      }
      prev=rim;
    }
    const tip=b.vertex(p(1.078),rgb('#f8b393'));
    for(let j=0;j<3;j++)b.tri(prev[j],tip,prev[(j+1)%3]);
  }
  return b.geometry();
}

export function makeFernBankSpecimen(kind, detailed) {
  return kind === 4 ? floweringGinger(detailed) : makeShape(kind, detailed);
}

export function createExteriorFernBank({sampleSoil,walk,detailed=false}={}){
  const group=new Group();group.name='Fern Bank | lush north boardwalk hillside';
  const stats=group.userData.fernBank={instances:0,triangles:0,drawCalls:0,forms:[0,0,0,0,0]};
  if(typeof sampleSoil!=='function'||!walk?.locations.some(p=>p.id==='fern-bank'))return group;
  const shapes=fernBankNames.map((_,k)=>[0,1].map(j=>makeFernBankSpecimen(k,!!j)));
  const limits=shapes.map(pair=>{
    const [a,b]=pair.map(footprint);
    return {r:Math.max(a.r,b.r),min:Math.min(a.min,b.min),max:Math.max(a.max,b.max)};
  });
  const entries=fernBankNames.map(()=>[]), roots=[[],[]];
  const push=(kind,x,z,stretch,rand)=>{
    const h=sampleSoil(x,z);
    if(!Number.isFinite(h))return false;
    const slope=gradient(x,z,sampleSoil);
    if(!slope||slope.length()>(kind===3?3.60:2.50))return false;
    const r=rand(),t=rand(),s=stretch*(.83+.33*r);
    const size=v(s,s*(kind===3?.73:.94+.18*t),s*(.90+.12*t));
    const up=kind===3?v(-slope.x,1,-slope.z).normalize():v(-slope.x*.065,1,-slope.z*.065).normalize();
    const phase=kind===3?Math.atan2(slope.x,slope.z)+(rand()<.5?Math.PI:0)+(rand()-.5)*1.3:TAU*rand();
    const q=new Quaternion().setFromUnitVectors(UP,up).multiply(new Quaternion().setFromAxisAngle(UP,phase));
    const tilt=Math.sin(up.angleTo(UP)),l=limits[kind];
    const radius=l.r*Math.max(size.x,size.z)+Math.max(Math.abs(l.min),Math.abs(l.max))*size.y*tilt+.035;
    // Keep the entire silhouette off decking (including the edge rails).
    // For the largest forms sample the complete disk rather than relying on
    // the route's short-range spatial index with an oversize search radius.
    if(walk.contains(x,z,.30))return false;
    for(let j=0;j<16;j++){
      const a=j*TAU/16;if(walk.contains(x+Math.cos(a)*radius,z+Math.sin(a)*radius,.30))return false;
    }
    if(x-radius<-10.05||!siteBounds(l,x,h-.023,z,size,tilt))return false;
    if(kind===3){
      // Don't have the long trailing stems float off a kink in the bank.
      for(const [a,d] of [[.11,.43],[.82,.36],[-.72,.39]]){
        const p=polar(a,d).multiply(size).applyQuaternion(q),g=sampleSoil(x+p.x,z+p.z);
        if(!Number.isFinite(g)||Math.abs(g-(h+p.y))>.21)return false;
      }
    }
    const spacing=kind===3?.36*size.x:kind===4?.49*size.x:.68*size.x;
    const list=roots[kind===3?1:0];
    if(list.some(p=>Math.hypot(x-p.x,z-p.z)<(spacing+p.spacing)*.5))return false;
    list.push({x,z,spacing});
    const tint=.92+.27*rand(),emphasis=rand(),color=new Color().setRGB(tint*(.93+.08*emphasis),tint,tint*(.88+.18*emphasis));
    entries[kind].push({m:new Matrix4().compose(v(x,h-.023,z),q,size),color});
    return true;
  };
  for(const [drifts,mat] of [[FERN_BANK,false],[BANK_MATS,true]])for(let i=0;i<drifts.length;i++){
    const [x,z,ru,rv,n=10,forms=[3],scale=1.48]=drifts[i];
    const rand=rng((mat?0x81bca62:0x2e6849a)+i*82367);
    for(let j=0,k=0;j<n*10&&k<n;j++){
      const a=rand()*TAU,d=Math.sqrt(rand()),u=d*Math.cos(a)*ru,w=d*Math.sin(a)*rv;
      const role=forms[Math.floor(rand()*forms.length)];
      if(push(role,x+u,z+w+.28*Math.sin(u*1.14+i)+u*.13,scale,rand))k++;
    }
  }
  const leaf=new MeshLambertMaterial({name:'Fern Bank | sculpted leaves and bracts',vertexColors:true,side:DoubleSide});
  for(let k=0;k<entries.length;k++){
    const g=shapes[k][+detailed];shapes[k][1-Number(detailed)].dispose();
    if(!entries[k].length){g.dispose();continue;}
    const m=new InstancedMesh(g,leaf,entries[k].length);
    m.name='Fern Bank · '+fernBankNames[k];m.userData.form=k;m.castShadow=false;m.receiveShadow=true;
    entries[k].forEach(({m:transform,color},i)=>{m.setMatrixAt(i,transform);m.setColorAt(i,color);});
    m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.computeBoundingSphere();group.add(m);
    stats.forms[k]=m.count;stats.instances+=m.count;stats.triangles+=m.count*g.index.count/3;stats.drawCalls++;
  }
  if(!group.children.length)leaf.dispose();
  return group;
}
