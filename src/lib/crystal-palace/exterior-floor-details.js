// Fallen nurse wood on the actual dry banks. Low forest-floor habitat, not
// collision geometry or additional soil. All pieces share one opaque batch.
import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh,
  MeshStandardMaterial, Uint8BufferAttribute } from 'three';
import { admitsExteriorVolume } from './exterior-sightlines.js';

const TAU=2*Math.PI, limit=x=>Math.max(0,Math.min(1,x));
const bark=['#46392f','#57483b','#71604d','#4f4337','#635047'].map(x=>new Color(x));
const moss=['#667044','#566243','#7b8050'].map(x=>new Color(x));
const dark=new Color('#302a26'), heart=new Color('#9a7956'), cambium=new Color('#ad926e');
const cap=new Color('#84563d'), band=new Color('#b08258'), edge=new Color('#ceb48b'), pore=new Color('#947e66');
function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
const blend=(a,b,t)=>a.clone().lerp(b,t);
const finite=n=>Number.isFinite(n);

// Discontinuous drifts rather than a circle of evenly spaced ornaments.
// Coordinates in world metres (x east, z south). Keep the central north
// cascades, NW show tree roots, SE palm stand and four approach pads open.
const banks=[
  [18,-7,1.9],[22,-14,2.5],[27,-6,1.1],     // East branch bank
  [9,-20,.65],[7,-27,-.8],                  // North-facing shoulder
  [-24,-13,1.1],[-20,-8,2.25],               // Below western basalt ledges
  [-21,4,.9],[-18,12,-.75],[-26,14,.2],      // West/southwest rill bank
  [-8,20,1.15],[-11,24,.4],[5.6,19,-.4],     // Southern humus pockets
  [17,17,2.2],[23,15,1.35],[16,28,2.85],    // Beyond the SE valley lip
  [-7,-28,-.15],[27,5,2.9],[-24,-19,-.5],[7,33,2.2],
];
const offsets=[[0,0],[1.20,-.75],[-1.1,.9],[1.9,1.3],[-1.75,-1.2],[.7,2.3],[-2.15,.32],[1.05,-2.2]];

function drySite(sampleGround, cx,cz,a,L,R,phase){
  const dx=Math.cos(a),dz=Math.sin(a),sx=-dz,sz=dx, points=[];
  // Plan view bends imperceptibly. In elevation the timber spans between
  // contacts; reject an ill-fitting site rather than draping it like fabric.
  function xz(t){
    const twist=.28*R*Math.sin(Math.PI*t)*Math.sin(phase+2.5*t);
    return [cx+(t-.5)*L*dx+twist*sx,cz+(t-.5)*L*dz+twist*sz];
  }
  for(let i=0;i<=8;i++){
    const [x,z]=xz(i/8),h=sampleGround(x,z);
    if(!finite(h))return null;
    // Include the bark, broken ends and shelf fungi inside the dry footprint.
    for(const sign of [-1,1]){
      if(!finite(sampleGround(x+sign*sx*(R*1.7),z+sign*sz*(R*1.7))))return null;
    }
    points.push([x,z,h]);
  }
  const h0=points[0][2],h1=points[8][2];
  if(Math.abs(h1-h0)>.62*L)return null;
  // Lift just enough to keep this short trunk grounded without clipping a
  // convexity; discard deep hollows and conspicuously steep cross-slopes.
  const residuals=points.map(([, ,h],i)=>h-(h0+(h1-h0)*i/8));
  const lift=Math.max(...residuals);
  if(lift-Math.min(...residuals)>Math.min(.34,1.05*R))return null;
  for(const [i,[x,z,h]] of points.entries()){
    const high=h0+(h1-h0)*i/8+lift+2.50*R;
    if (!admitsExteriorVolume(x,h,z,1.85*R,Math.max(.01,high-h)))return null;
  }
  return {dx,dz,sx,sz,xz,axisY:t=>h0+(h1-h0)*t+lift+R*(.66-.14*t)};
}

function batch(){
  const positions=[],colors=[],indices=[];
  function vertex(p,c){const i=positions.length/3;positions.push(...p);colors.push(...[c.r,c.g,c.b].map(v=>Math.round(limit(v)*255)));return i;}
  const tri=(a,b,c)=>indices.push(a,b,c);
  const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
  function finish(){
    if(!indices.length)return null;
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(positions,3));
    g.setAttribute('color',new Uint8BufferAttribute(colors,3,true));g.setIndex(indices);
    g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
    const material=new MeshStandardMaterial({vertexColors:true,roughness:.98,metalness:0});
    material.name='Wet bark, muted lichen and bracket pore surfaces';
    const mesh=new Mesh(g,material);
    mesh.name='Nurse logs | broken wood, bark ridges, moss, bracket colonies';
    mesh.castShadow=false;mesh.receiveShadow=false;return mesh;
  }
  return {vertex,tri,quad,finish,get faces(){return indices.length/3;}};
}

function log(b,site,L,R,seed,detail,hollow,endChoice){
  const rand=rng(seed),{dx,dz,sx,sz,xz,axisY}=site,phase=rand()*TAU;
  const rings=detail?6:4,N=detail?12:9;
  const ends=[[],[]], strips=[], knots=[], displacement=[];
  for(let j=0;j<N;j++){strips.push(bark[Math.floor(rand()*bark.length)]);knots.push(rand());displacement.push(rand());for(const e of ends)e.push((rand()-.42)*.70*R);}
  const rough=(t,j)=>(1-.22*t)*(.94+.14*displacement[j]+.047*Math.sin(phase+3*t+j*1.49));
  function surface(t,j,rad,offset=0){
    const a=(j/N)*TAU,rr=rad*rough(t,j),[x,z]=xz(t);
    return [x+sx*Math.cos(a)*rr+dx*offset,axisY(t)+Math.sin(a)*rr,z+sz*Math.cos(a)*rr+dz*offset];
  }
  let rows=[];
  for(let i=0;i<=rings;i++){
    const t=i/rings,row=[];
    for(let j=0;j<N;j++){
      const a=j/N*TAU,patch=Math.sin(phase+7*t+j*.8)*.45+Math.sin(13*t-1.22*j)*.17+knots[j]*.54;
      const verdigris=limit((Math.sin(a)*.63+patch-.23)*1.6);
      const c=blend(strips[j],moss[(j+i)%3],verdigris);
      row.push(b.vertex(surface(t,j,R,i===0?ends[0][j]:i===rings?ends[1][j]:0),c));
    }
    if(i)for(let j=0;j<N;j++){let k=(j+1)%N;b.quad(rows[i-1][j],row[j],row[k],rows[i-1][k]);}
    rows.push(row);
  }
  for(const e of [0,1]){
    const sign=e===0?1:-1,hole=hollow&&e===endChoice,tmp=[];
    // Real recessed hollow on the broken end; use a closed dark interior
    // rather than a painted black disc. Other ends have nested heartwood.
    for(let i=0;i<3;i++){
      const rr=[1,hole?.70:.85,hole?.47:.40][i]*R;
      const off=[0,.02,hole?1.08:.055][i]*R*sign;
      const row=[];
      for(let j=0;j<N;j++){
        const d=ends[e][j]*(1-i*.44)+off;
        const shade=i===0?strips[j]:i===1?blend(cambium,heart,knots[j]*.55):hole?dark:blend(heart,dark,.12);
        row.push(b.vertex(surface(e,j,rr,d),shade));
      }
      if(i)for(let j=0;j<N;j++){let k=(j+1)%N;const q=e?[tmp[i-1][k],tmp[i-1][j],row[j],row[k]]:[tmp[i-1][j],tmp[i-1][k],row[k],row[j]];b.quad(...q);}
      tmp.push(row);
    }
    const [x,z]=xz(e),o=(hole?1.48:.07)*R*sign,center=b.vertex([x+o*dx,axisY(e),z+o*dz],hole?dark:heart);
    for(let j=0;j<N;j++){const k=(j+1)%N;e?b.tri(center,tmp[2][k],tmp[2][j]):b.tri(center,tmp[2][j],tmp[2][k]);}
  }

  // Fan brackets grow out of the wood, not out of the ground. Caps project
  // horizontally; an ochre growth band and a pore underside thicken the lip.
  // A snapped side branch changes the silhouette of selected timbers. The
  // basal collar sinks into the bole and the irregular tip shows pale wood.
  if((seed%5)<3){
    const t=.23+.4*rand(),[x,z]=xz(t),side=rand()<.5?-1:1,tilt=.35+.20*rand();
    const center=[x+sx*R*side*.42,axisY(t)+.56*R,z+sz*R*side*.42];
    const count=detail?8:6,lower=[],upper=[],tip=[];
    for(let i=0;i<count;i++){
      const a=i/count*TAU, ax=Math.cos(a)*R, az=Math.sin(a)*R;
      lower.push(b.vertex([center[0]+dx*.55*ax+sx*.45*az,center[1]-.14*R,center[2]+dz*.55*ax+sz*.45*az],bark[(i+2)%bark.length]));
      const rough=.1*Math.sin(a*3+.5),cx=center[0]+R*(dx*tilt+sx*side*.62),cz=center[2]+R*(dz*tilt+sz*side*.62);
      upper.push(b.vertex([cx+dx*.30*ax+sx*.21*az,center[1]+(.80+rough)*R,cz+dz*.30*ax+sz*.21*az],bark[i%bark.length]));
      tip.push(b.vertex([cx+dx*.20*ax+sx*.15*az,center[1]+(.75+rough)*R,cz+dz*.20*ax+sz*.15*az],blend(heart,cambium,.65)));
    }
    const c=b.vertex([center[0]+R*(dx*tilt+sx*side*.62),center[1]+.70*R,center[2]+R*(dz*tilt+sz*side*.62)],heart);
    for(let j=0;j<count;j++){const k=(j+1)%count;b.quad(lower[j],upper[j],upper[k],lower[k]);b.quad(upper[j],tip[j],tip[k],upper[k]);b.tri(tip[k],tip[j],c);}
  }
  const total=seed%7===2?0:seed%5===1?2:(detail?4+Math.floor(rand()*4):3+Math.floor(rand()*3));
  const sign=rand()<.5?1:-1, colony=.22+rand()*.30;
  for(let i=0;i<total;i++){
    const t=colony+i*.048+(rand()-.5)*.09,[x,z]=xz(t),s=R*(.31+rand()*.38);
    const out=R*(.61+.21*rand())*(1-.22*t),lift=R*(.14+.46*rand());
    const center=[x+sx*out*sign,axisY(t)+lift,z+sz*out*sign];
    const sym=rand()*.19+.9,n=detail?8:5,rings=[],col=[cap,cap,band,edge,pore];
    const dims=[[.02,.10],[.43,.23],[.75,.16],[1,0],[.35,-.095]];
    for(let k=0;k<dims.length;k++){
      const row=[];
      for(let j=0;j<=n;j++){
        const theta=(j/n-.5)*2.60,wide=Math.sin(theta)*s*1.09*dims[k][0],out=Math.cos(theta)*s*sym*dims[k][0];
        row.push(b.vertex([center[0]+sx*out*sign+dx*wide,center[1]+s*(dims[k][1]-.14*Math.abs(Math.sin(theta))*dims[k][0]),center[2]+sz*out*sign+dz*wide],col[k]));
      }
      if(k)for(let j=0;j<n;j++){
        const q=[rings[k-1][j],row[j],row[j+1],rings[k-1][j+1]];
        b.quad(...(sign>0?q:q.reverse()));
      }rings.push(row);
    }
  }
  return total;
}

export function createExteriorFloorDetails({sampleGround,detailed=false}={}){
  const group=new Group();group.name='Exterior floor | nurse wood and bracket colonies';
  const stats={logs:0,hollows:0,brackets:0,triangles:0,anchors:[]};group.userData.floorDetails=stats;
  if(typeof sampleGround!=='function')return group;
  const b=batch();
  for(let i=0;i<banks.length;i++){
    const [cx,cz,a]=banks[i],rand=rng((0x4418eae+7919*i)>>>0),L=2.0+1.85*rand(),R=.18+.20*rand(),phase=rand()*TAU;
    for(const [ox,oz] of offsets){
      const x=cx+ox,z=cz+oz,site=drySite(sampleGround,x,z,a,L,R,phase);
      if(!site) continue;
      const hollow=(i%3)!==0;
      stats.brackets+=log(b,site,L,R,(0xf9e381+i*6701)>>>0,detailed,hollow,i%2);
      stats.logs++;stats.hollows+=Number(hollow);stats.anchors.push([x,sampleGround(x,z),z]);
      break;
    }
  }
  const m=b.finish();if(m)group.add(m);stats.triangles=b.faces;
  return group;
}
