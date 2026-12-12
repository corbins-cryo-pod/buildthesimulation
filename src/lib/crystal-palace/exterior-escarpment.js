// Real shallow-earth relief above the existing northern/western ridge.
// The existing source terrain, water and navigation are not displaced.
// +X east, +Z south, physical metres. Matched to the released soils and basalt.
import { BufferGeometry, Color, Float32BufferAttribute, Group, Matrix3, Mesh,
  MeshStandardMaterial, Uint8BufferAttribute, Vector2, Vector3 } from 'three';
import { finishCascade } from './exterior-cascade.js';
import { admitsExteriorVolume } from './exterior-sightlines.js';

const TAU = Math.PI * 2;
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = (a,b,x) => {const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const tint = hex => new Color(hex);
const soils = ['#4b392e','#3a2d26','#433327','#4e3d31'].map(tint);
const basalt = ['#5a554b','#444640','#666258','#4d4d44'].map(tint);
const oxide = tint('#594635'), moss = tint('#515337'), loam = tint('#382a24');
const reliefEdge = .061;

// Each shoulder has a different fall line, degree of uplift and size.
// Breaking them into distinct lobes protects the central water cut and
// makes it possible to see behind one spur into a second, higher spur.
const swells = [
  {name:'west rill shoulder',x:-24.5,z:1.15,radial:4.45,cross:5.35,a:3.01,peak:2.40,fault:.27},
  {name:'west fork buttress',x:-22.9,z:-8.8,radial:4.20,cross:4.25,a:-2.56,peak:2.85,fault:.38},
  {name:'upper west spine',x:-28.4,z:-15.1,radial:5.70,cross:5.40,a:-2.43,peak:3.38,fault:.46},
  {name:'north shoulder',x:-5.45,z:-25.15,radial:4.35,cross:4.70,a:-1.69,peak:3.33,fault:.31},
  {name:'north ridge behind falls',x:-12.4,z:-28.9,radial:3.20,cross:3.55,a:-1.51,peak:2.52,fault:.29},
];
function readSampler(sampleGround) {
  const cache = new Map();
  return (x,z) => {
    // Index terrain queries shared by vertex, wet-margin and connectivity tests.
    const key=x.toFixed(4)+','+z.toFixed(4);
    if(!cache.has(key))cache.set(key,sampleGround(x,z));
    return cache.get(key);
  };
}
// Reuse the actual authored soil atlas, interpolated UV and occlusion tint.
// The patch's texture does not stretch around the top or restart at its edge.
function readReleaseSurfaces(forest) {
  if(!forest)return {};
  forest.updateWorldMatrix(true,true);
  const bin=2,key=(x,z)=>x+1024*z,k=n=>Math.floor(n/bin);
  const cells=new Map(), v=new Vector3(), norm=new Vector3(), matrix=new Matrix3();
  let soilMap, rockMap;
  forest.traverse(obj=>{
    const mat=obj.material,geo=obj.geometry;
    if(!obj.isMesh || Array.isArray(mat))return;
    if(!rockMap&&/basalt|rubble/i.test(mat?.name??'')&&mat?.map?.isTexture)rockMap=mat.map;
    if(!/wrapped ridge soil|forest floor/i.test(mat?.name??'')||!mat?.map?.isTexture)return;
    const pos=geo?.attributes.position,uv=geo?.attributes.uv,n=geo?.attributes.normal,c=geo?.attributes.color;
    if(!pos||!uv)return;
    if(soilMap&&soilMap!==mat.map)return;
    soilMap=mat.map;
    matrix.getNormalMatrix(obj.matrixWorld);
    const p=Array.from({length:pos.count},(_,i)=>{
      v.fromBufferAttribute(pos,i).applyMatrix4(obj.matrixWorld);
      if(n)norm.fromBufferAttribute(n,i).applyNormalMatrix(matrix);else norm.set(0,1,0);
      return [v.x,v.y,v.z,uv.getX(i),uv.getY(i),c?c.getX(i):1,c?c.getY(i):1,c?c.getZ(i):1,norm.x,norm.y,norm.z];
    });
    const idx=geo.index;
    for(let j=0;j+2<(idx?.count??pos.count);j+=3){
      const a=p[idx?idx.getX(j):j],b=p[idx?idx.getX(j+1):j+1],c=p[idx?idx.getX(j+2):j+2];
      const x0=Math.min(a[0],b[0],c[0]),x1=Math.max(a[0],b[0],c[0]);
      const z0=Math.min(a[2],b[2],c[2]),z1=Math.max(a[2],b[2],c[2]);
      if(x1<-38||x0>2||z1<-36||z0>9)continue; // exact area of the engineered patches
      const bx=b[0]-a[0],bz=b[2]-a[2],cx=c[0]-a[0],cz=c[2]-a[2];
      const det=bx*cz-cx*bz;if(Math.abs(det)<1e-9)continue;
      const tri={a,b,c,bx:cz/det,bz:-cx/det,cx:-bz/det,cz:bx/det};
      for(let u=k(x0);u<=k(x1);u++)for(let w=k(z0);w<=k(z1);w++) {
        const id=key(u,w), list=cells.get(id);if(list)list.push(tri);else cells.set(id,[tri]);
      }
    }
  });
  function sample(x,z) {
    const list=cells.get(key(k(x),k(z)));if(!list)return null;
    let best=null,hi=-Infinity;
    for(const {a,b,c,bx,bz,cx,cz} of list){
      const dx=x-a[0],dz=z-a[2],u=dx*bx+dz*bz,v=dx*cx+dz*cz,w=1-u-v;
      if(Math.min(u,v,w)<-1e-8)continue;
      const y=w*a[1]+u*b[1]+v*c[1];
      if(y<=hi)continue;
      hi=y;best=[3,4,5,6,7,8,9,10].map(i=>a[i]*w+b[i]*u+c[i]*v);
    }
    return best;
  }
  return {soilMap,rockMap,sample};
}
function inverseMapMatrix(map) {
  if(!map)return null;
  return !map.matrixAutoUpdate ? map.matrix.clone().invert() :
    new Matrix3().setUvTransform(map.offset.x,map.offset.y,map.repeat.x,map.repeat.y,
      map.rotation,map.center.x,map.center.y).invert();
}

function paint(u,v,y,ground,amp,w,index){
  const ripple=Math.sin(w*1.4+u*8.4+v*5.8)*.5+Math.cos(v*15-u*4.1+w)*.5;
  const fold=(y*1.29 + .32*u - .61*v + .34*Math.sin(v*4.0+.2*w))*Math.PI;
  const stratum=Math.sin(fold);
  const steep=smooth(.10,.43,amp)*smooth(.05,.82,Math.abs(stratum))*(.83+.17*ripple);
  const c=soils[index%4].clone().lerp(loam, smooth(-.3,.89,ripple)*.56);
  c.lerp(basalt[(index+1)%4],steep);
  c.lerp(oxide,smooth(.63,.98,stratum)*smooth(.16,.60,amp)*.35);
  c.lerp(moss,smooth(.45,.89,ripple)*(.50-.28*steep)*smooth(.11,.43,amp));
  // A partly shaded toe and subtly warmer crest integrate with original soil.
  c.multiplyScalar(.87+.13*smooth(.10,.45,amp)+.10*smooth(ground,ground+.75,y));
  return c;
}
function buildSwells(ground,detailed,palette) {
  const p=[],colors=[],uvs=[],edgeNormals=[],indices=[],stats=[];
  const N=detailed?22:15,K=detailed?10:8;
  const sourceUvInverse=inverseMapMatrix(palette.soilMap),uv=new Vector2();
  const scratch=new Color();
  function vertex(x,y,z,c){const i=p.length/3;p.push(x,y,z);scratch.copy(c);colors.push(...scratch.toArray().map(v=>Math.round(clamp(v)*255)));return i;}
  // A dry-point check alone misses river triangles crossing from two dry banks.
  // Check midpoints and interior too, and reject triangles crossing a source gap.
  const clearAt=(x,y,z)=>{
    const h=ground(x,z);
    return Number.isFinite(h) && admitsExteriorVolume(x,h-.075,z,.04,Math.max(0,y-h+.075));
  };
  for(const [index,h] of swells.entries()){
    const co=Math.cos(h.a),si=Math.sin(h.a),phase=1.527+index*1.74;
    let topHeight=0,topY=-Infinity,faces=0;
    const bands=[], points=[];
    function location(q,i){
      const a=i/N*TAU;
      const wrap=1+.073*Math.sin(3*a+phase)+.043*Math.cos(5*a-phase)+.029*Math.sin(9*a+phase*.63);
      const u=q*Math.cos(a)*wrap,v=q*Math.sin(a)*wrap;
      const U=u*h.radial,V=(v+.105*u*u*Math.sin(phase))*h.cross;
      return {u,v,x:h.x+co*U-si*V,z:h.z+si*U+co*V};
    }
    function get(q,i){
      const {u,v,x,z}=location(q,i),g=ground(x,z);
      if(!Number.isFinite(g)||!clearAt(x,g,z))return -1;
      // Neighbourhood support fades height toward gully banks and room guards.
      let margin=1;
      for(const [dx,dz] of [[.62,0],[-.62,0],[0,.62],[0,-.62]]){
        if(!Number.isFinite(ground(x+dx,z+dz))||!clearAt(x+dx,g,z+dz))margin*=.38;
      }
      const frictionLine = u+.13*Math.sin(v*3.75+phase)+.075*Math.sin(v*7.2-phase);
      const shock = h.fault*smooth(-.59,-.43,frictionLine)+.26*smooth(-.19,-.07,frictionLine)+.12*smooth(.26,.40,frictionLine);
      const split = 1-.27*smooth(.08,.45,Math.abs(v-.34-.24*u))*(.5+.5*Math.sin(u*5.1+phase));
      const noise = .91+.092*Math.sin(phase+u*8.28-v*5.5)+.055*Math.cos(v*11.84-u*7.0);
      let up = h.peak * (1-smooth(.13,1,q)) * ((.30+shock)*noise*split+.26*(1-q)) * margin;
      // Hold the water view even where the original soil is visible below it.
      if(!clearAt(x,g+up,z)){
        let a=0,b=up;
        for(let k=0;k<7;k++){
          const mid=.5*(a+b);
          if(clearAt(x,g+mid,z))a=mid;else b=mid;
        }
        up=a*.96;
      }
      const scour=(.063*Math.sin(x*3.9+z*1.7)+.039*Math.sin(z*6.6-x*1.35))*smooth(.36,.77,q)*smooth(1,.79,q);
      const y=g+up-reliefEdge+scour;
      const source=palette.sample?.(x,z),mixWeight=smooth(.14,1.4,up);
      let color;
      if(palette.soilMap){
        const organic=.5+.26*Math.sin(2.3*x+3.5*z)+.24*Math.sin(13*z-5.2*x);
        const grain=.94+.075*organic;
        color=new Color(source?.[2]??.67,source?.[3]??.67,source?.[4]??.67)
          .multiplyScalar(1-mixWeight+mixWeight*grain);
      }else color=paint(u,v,y,g,up,phase,index);
      const id=vertex(x,y,z,color);
      if(source){
        uvs.push(source[0],source[1]);
        edgeNormals.push(source[5],source[6],source[7],1-smooth(.06,.96,up));
      }else{
        uv.set(x*.33,-z*.33);
        if(sourceUvInverse)uv.applyMatrix3(sourceUvInverse);
        uvs.push(uv.x,uv.y);edgeNormals.push(0,1,0,0);
      }
      points[id]=[x,y,z,g];
      return id;
    }
    function triangle(a,b,c){
      if(a<0||b<0||c<0)return;
      const A=points[a],B=points[b],C=points[c];
      if([A,B,C].every(v=>v[1]<v[3]+.008))return;
      for(const [u,v,w] of [[.5,.5,0],[0,.5,.5],[.5,0,.5],[1/3,1/3,1/3]]){
        if(!clearAt(A[0]*u+B[0]*v+C[0]*w,A[1]*u+B[1]*v+C[1]*w,A[2]*u+B[2]*v+C[2]*w))return;
      }
      const top=Math.max(A[1]-A[3],B[1]-B[3],C[1]-C[3]);
      topHeight=Math.max(topHeight,top);topY=Math.max(topY,A[1],B[1],C[1]);
      indices.push(a,b,c);faces++;
    }
    const inner=get(0,0);
    for(let j=1;j<=K;j++) {
      const ring=Array.from({length:N},(_,i)=>get(j/K,i+(j%2)*.23));
      if(j===1)for(let i=0;i<N;i++)triangle(inner,ring[(i+1)%N],ring[i]);
      else if(j>1){
        const prev=bands.at(-1);
        for(let i=0;i<N;i++){
          const k=(i+1)%N;
          triangle(prev[i],ring[k],ring[i]); triangle(prev[i],prev[k],ring[k]);
        }
      }
      bands.push(ring);
    }
    stats.push({name:h.name,triangles:faces,maxRise:topHeight,highPoint:faces?topY:null});
  }
  return {p,colors,uvs,edgeNormals,indices,stats};
}

// Short discontinuous benches grow from the new hillside, rather than
// projecting as stand-alone blocks or neat retaining walls. Embedded stone
// skirts follow dry slope; ledges have split faces and taper off at both ends.
const strikes=[
  {x:-23.25,z:.30,a:1.52,length:2.55,size:.71,height:.49,n:5},
  {x:-24.8,z:1.70,a:1.33,length:1.85,size:.44,height:.33,n:4},
  {x:-22.3,z:-8.0,a:2.05,length:1.72,size:.64,height:.42,n:4},
  {x:-26.9,z:-14.3,a:2.15,length:2.40,size:.72,height:.60,n:5},
  {x:-5.60,z:-24.25,a:-.17,length:2.20,size:.67,height:.53,n:5},
  {x:-4.02,z:-25.62,a:-.30,length:1.25,size:.48,height:.43,n:3},
  {x:-12.30,z:-29.25,a:-.28,length:1.65,size:.58,height:.56,n:4},
];
function addRockLedges(data,ground,detailed,relief,palette){
  const {p,colors,uvs,indices}=data;
  const rockUvInverse=inverseMapMatrix(palette.rockMap),uv=new Vector2();
  const rockShade=new Color(), neutralRock=new Color(.75,.74,.70);
  const coarse=detailed?8:6;let stones=0,seed=0xd4f12c93;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const heightAt=(x,z)=>{
    const h=ground(x,z);if(!Number.isFinite(h))return null;
    return Math.max(h,relief(x,z)??h);
  };
  const blade=tint('#454238'), faceLight=tint('#6d6657'), pale=tint('#77745e');
  function vertex(a,c){
    const pos=p.length/3;p.push(...a);
    const [x,y,z]=a;
    if(rockUvInverse){
      uv.set(.91*x+.57*z,.71*y+.42*z-.31*x).applyMatrix3(rockUvInverse);
      // Albedo already carries the natural gray/lichen colors. The old flat
      // palette serves only as a muted modulation, not a second dark albedo.
      rockShade.copy(c).lerp(neutralRock,.86);
      c=rockShade;
    }else uv.set(x*.33,-z*.33);
    uvs.push(uv.x,uv.y);
    colors.push(...c.toArray().map(v=>Math.round(clamp(v)*255)));return pos;
  }
  for(const h of strikes){
    const ca=Math.cos(h.a),sa=Math.sin(h.a);
    for(let i=0;i<h.n;i++){
      const f=(i/(h.n-1)-.5)*h.length, t=((i+1)%3-.9)*h.size*.35;
      const x=h.x+ca*f-sa*t,z=h.z+sa*f+ca*t,site=heightAt(x,z);
      if(!Number.isFinite(site))continue;
      if(!admitsExteriorVolume(x,site-.27,z,h.size*.8,h.height*1.60+.31))continue;
      const H=h.height*(.62+rand()*.45),L=h.size*(1.04+.33*rand()),W=h.size*(.54+.13*rand()),phase=.11+rand();
      const band=[], tintPhase=rand();
      let valid=true;
      for(let j=0;j<coarse;j++){
        const q=j/coarse*TAU+phase, sway=.81+.28*rand(),c=Math.cos(q),s=Math.sin(q);
        const dx=(ca*L*c-sa*W*s)*sway,dz=(sa*L*c+ca*W*s)*sway;
        const g=heightAt(x+dx,z+dz);
        const beta=.71-.18*sinHash(i*2.09+j+phase);
        const mx=x+dx*.96,mz=z+dz*.96,ux=x+dx*beta,uz=z+dz*beta;
        const gm=heightAt(mx,mz),gu=heightAt(ux,uz);
        if([g,gm,gu].some(v=>!Number.isFinite(v))||Math.max(g,gm,gu)-Math.min(g,gm,gu)>1.14){valid=false;break;}
        const top=Math.max(gu+.08,(site+gu)*.5+H*(.83+.19*s+.11*rand()));
        const mid=Math.max(gm+.035,top-H*.31);
        for(const [xi,y,zi] of [[x+dx,g-.14,z+dz],[mx,mid,mz],[ux,top,uz]]){
          if(!admitsExteriorVolume(xi,Math.min(g,y),zi,.01,Math.abs(y-g))){valid=false;break;}
        }
        if(!valid)break;
        band.push({foot:[x+dx,g-.13,z+dz],mid:[mx,mid,mz],cap:[ux,top,uz],t:rand()});
      }
      if(!valid||band.length!==coarse)continue;
      const shade=basalt[Math.floor(rand()*4)],points=band.map(o=>[
        vertex(o.foot,blade.clone().lerp(shade,o.t*.32)),
        vertex(o.mid,shade.clone().lerp(oxide,o.t*.42)),
        vertex(o.cap,faceLight.clone().lerp(sinHash(o.t*4+tintPhase)>.11?moss:pale,o.t*.65)),
      ]);
      const summit=band.reduce((s,r)=>s+r.cap[1],0)/coarse + H*.15;
      const center=vertex([x,summit,z],faceLight.clone().lerp(moss,.51));
      for(let j=0;j<coarse;j++){
        const [a,b,c]=points[j],[A,B,C]=points[(j+1)%coarse];
        indices.push(a,b,A,A,b,B,b,c,B,B,c,C,c,center,C);
      }
      stones++;
    }
  }
  return stones;
}
function sinHash(n){return Math.sin(n*1.367+.67);}

// A compact grid of the emitted triangle surfaces, not a second analytic
// approximation. Callers placing new plants can use the visible surface.
function visibleHeight(p,index){
  const size=1.6,cell=new Map(),key=(x,z)=>x+1024*z,k=v=>Math.floor(v/size);
  for(let i=0;i<index.length;i+=3){
    const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
    const x0=p[a],y0=p[a+1],z0=p[a+2],bx=p[b]-x0,bz=p[b+2]-z0,cx=p[c]-x0,cz=p[c+2]-z0;
    const det=bx*cz-cx*bz;if(Math.abs(det)<1e-10)continue;
    const t=[x0,y0,z0,cz/det,-cx/det,-bz/det,bx/det,p[b+1]-y0,p[c+1]-y0];
    for(let x=k(Math.min(x0,p[b],p[c]));x<=k(Math.max(x0,p[b],p[c]));x++)
      for(let z=k(Math.min(z0,p[b+2],p[c+2]));z<=k(Math.max(z0,p[b+2],p[c+2]));z++){
        const id=key(x,z),list=cell.get(id);if(list)list.push(t);else cell.set(id,[t]);
      }
  }
  return (x,z)=>{
    if(!Number.isFinite(x)||!Number.isFinite(z))return null;
    const list=cell.get(key(k(x),k(z)));if(!list)return null;
    let high=-Infinity;
    for(const t of list){
      const dx=x-t[0],dz=z-t[2],u=dx*t[3]+dz*t[4],v=dx*t[5]+dz*t[6];
      if(u>=-1e-8&&v>=-1e-8&&u+v<=1+1e-8)high=Math.max(high,t[1]+u*t[7]+v*t[8]);
    }
    return Number.isFinite(high)?high:null;
  };
}
export function createExteriorEscarpment({ forest, sampleGround, detailed=false } = {}) {
  const group = new Group();
  group.name = 'Exterior escarpment | rising soil ridges, basalt seams and damp shoulders';
  const stats={faces:0,strataBlocks:0,features:[]};
  group.userData.escarpment=stats;
  group.userData.sampleRelief=()=>null;
  group.userData.sampleLoam=()=>null;
  if(typeof sampleGround!=='function')return group;
  if(detailed)finishCascade(forest);
  const palette=readReleaseSurfaces(forest);
  const ground=readSampler(sampleGround), data=buildSwells(ground,detailed,palette);
  const {p,colors,uvs,edgeNormals,indices,stats:features}=data;
  const loamIndices=indices.length;
  if(indices.length){
    group.userData.sampleLoam=visibleHeight(p,indices);
    stats.strataBlocks=addRockLedges(data,ground,detailed,group.userData.sampleLoam,palette);
  }
  stats.faces=indices.length/3;stats.features=features;
  if(!indices.length)return group;
  const geo=new BufferGeometry();
  const positions = new Float32BufferAttribute(p,3);
  geo.setAttribute('position',positions);
  geo.setAttribute('color',new Uint8BufferAttribute(colors,3,true));
  geo.setAttribute('uv',new Float32BufferAttribute(uvs,2));
  geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
  // Match the baked slope lighting where the added ground meets it.
  const n=geo.attributes.normal, a=new Vector3(), b=new Vector3();
  for(let i=0;i<edgeNormals.length/4;i++){
    const [x,y,z,w]=edgeNormals.slice(i*4,i*4+4);
    if(w<.001)continue;
    a.fromBufferAttribute(n,i).lerp(b.set(x,y,z),w).normalize();
    n.setXYZ(i,a.x,a.y,a.z);
  }
  const soilMat=new MeshStandardMaterial({vertexColors:true,roughness:.91,metalness:0,map:palette.soilMap??null});
  soilMat.name='Escarpment | matched wrapped ridge soil';
  let mat=soilMat;
  if(palette.rockMap&&indices.length>loamIndices){
    const rockMat=new MeshStandardMaterial({vertexColors:true,roughness:.94,metalness:0,map:palette.rockMap});
    rockMat.name='Escarpment | shared weathered basalt';
    mat=[soilMat,rockMat];
    geo.addGroup(0,loamIndices,0);
    geo.addGroup(loamIndices,indices.length-loamIndices,1);
  }
  stats.texturedLoam=Boolean(palette.soilMap);
  stats.texturedBasalt=Array.isArray(mat);
  const mesh=new Mesh(geo,mat);
  mesh.name='Irregular rising buttresses with wet mineral seams';
  mesh.castShadow=false;mesh.receiveShadow=true;group.add(mesh);
  group.userData.sampleRelief=visibleHeight(positions.array,indices);
  return group;
}
