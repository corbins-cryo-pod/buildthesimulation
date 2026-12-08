// East +X, north −Z, metres. Keep the actual site survey mesh: its close
// northwest escarpment and falling southeast valley are the planting surface.
// No second ground plane, per-frame raycasts, moving terrain or light sources.
import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';

import { joinSoilToFoundation } from './exterior-foundation.js';

const CELL = 4;
const labels = mat => mat?.name || '';
const soil = /wrapped ridge soil|forest floor/i;
const water = /forest water|cascade film/i;
const key = (i, j) => i + 65536 * j;

// A grid indexes triangles by horizontal extent, not a raster of averaged heights.
// The query is the topmost vertical intersection, including UV seams, transformed
// children, steep banks and waterfalls; no triangle at this x/z means no ground.
function heightIndex() {
  const entries = [], cells = new Map();
  function triangle(pa,pb,pc) {
    const [ax,ay,az]=pa, [bx,by,bz]=pb, [cx,cy,cz]=pc;
    const ux=bx-ax,uz=bz-az,vx=cx-ax,vz=cz-az,det=ux*vz-vx*uz;
    if (!Number.isFinite(det) || Math.abs(det)<1e-9) return;
    const minX=Math.floor(Math.min(ax,bx,cx)/CELL), maxX=Math.floor(Math.max(ax,bx,cx)/CELL);
    const minZ=Math.floor(Math.min(az,bz,cz)/CELL), maxZ=Math.floor(Math.max(az,bz,cz)/CELL);
    const id=entries.length;
    entries.push([ax,ay,az,vz/det,-vx/det,-uz/det,ux/det,by-ay,cy-ay]);
    for(let j=minZ;j<=maxZ;j++)for(let i=minX;i<=maxX;i++){
      const k=key(i,j), bucket=cells.get(k);
      if(bucket)bucket.push(id);else cells.set(k,[id]);
    }
  }
  function sample(x,z) {
    if(!Number.isFinite(x)||!Number.isFinite(z))return null;
    const bucket=cells.get(key(Math.floor(x/CELL),Math.floor(z/CELL)));
    if(!bucket)return null;
    let top=-Infinity;
    for(const id of bucket){
      const t=entries[id],dx=x-t[0],dz=z-t[2];
      const u=dx*t[3]+dz*t[4],v=dx*t[5]+dz*t[6];
      if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7)top=Math.max(top,t[1]+u*t[7]+v*t[8]);
    }
    return Number.isFinite(top)?top:null;
  }
  return {triangle,sample,get count(){return entries.length;}};
}

export function indexExteriorSurfaces(forest) {
  const land=heightIndex(), wet=heightIndex(), temp=new Vector3();
  forest?.updateWorldMatrix(true,true);
  forest?.traverse(mesh=>{
    const pos=mesh.geometry?.getAttribute('position');
    if(!mesh.isMesh||!pos)return;
    const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];
    const classify=mat=>{
      const material=labels(mat);
      if(soil.test(material))return land;
      if(water.test(material))return wet;
      // Geometry exports with unnamed materials can retain useful node names.
      if(!material){
        const n=(mesh.name||'')+' '+(mesh.parent?.name||'');
        return soil.test(n)?land:water.test(n)?wet:null;
      }
      return null;
    };
    const indices=mats.map(classify);if(!indices.some(Boolean))return;
    const coordinates=new Array(pos.count);
    for(let i=0;i<pos.count;i++)coordinates[i]=temp.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld).toArray();
    const geo=mesh.geometry,idx=geo.index,max=idx?.count??pos.count;
    const groups=Array.isArray(mesh.material)?geo.groups:[{start:0,count:max,materialIndex:0}];
    for(const group of groups){
      const pick=indices[group.materialIndex??0];if(!pick)continue;
      const start=Math.max(group.start,geo.drawRange.start);
      const end=Math.min(max,group.start+group.count,geo.drawRange.start+geo.drawRange.count);
      for(let k=start;k+2<end;k+=3)pick.triangle(coordinates[idx?idx.getX(k):k],coordinates[idx?idx.getX(k+1):k+1],coordinates[idx?idx.getX(k+2):k+2]);
    }
  });
  return {sampleGround:land.sample,sampleWater:wet.sample,soilTriangles:land.count,waterTriangles:wet.count};
}

const rad=Math.PI/180;
const polar=(r,a)=>[r*Math.cos(a*rad),r*Math.sin(a*rad)];
const safe=(x,z)=>Math.hypot(x,z)>17.65 && Math.abs(x)>2.15 && Math.abs(z)>2.15;
function sequence(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);}
const splitFace=['#494841','#504b43','#42453f','#575445','#41433f'].map(c=>new Color(c));
const crowns=['#66694e','#6f7053','#596047','#4c563e','#64624d'].map(c=>new Color(c));
const joints=['#383936','#3c3d38','#353732','#40413b'].map(c=>new Color(c));
const talus=['#55554b','#646057','#696854','#514e45'].map(c=>new Color(c));

// Irregular rock benches follow short strikes across the FALL LINE, broken by
// gullies rather than ringing the Palace. Two smaller aprons of detached stone
// below the cuts help the eye read the distance to the valley. No base-plane mesh.
const strikes=[
  {id:'west wall',angle:-155,r:23.4,sweep:17,count:6,length:2.35,width:.99,height:.90},
  {id:'crown shoulder',angle:-142,r:27.3,sweep:11,count:5,length:2.05,width:.96,height:.65},
  {id:'north return',angle:-104,r:26.6,sweep:11,count:4,length:1.66,width:.81,height:.58},
  {id:'near apron',angle:-150,r:20.5,sweep:17,count:5,length:.74,width:.56,height:.30},
  {id:'valley lip',angle:54,r:23.4,sweep:19,count:5,length:.95,width:.67,height:.33},
  {id:'valley outwash',angle:40,r:34.5,sweep:15,count:4,length:1.18,width:.76,height:.37},
];
function makeContactGeology({sampleGround,sampleWater},detailed) {
  const xyz=[],rgb=[],rand=sequence(0xe457197a);
  const counts={};
  function dry(x,z){
    if(!safe(x,z))return null;
    const h=sampleGround(x,z),w=sampleWater(x,z);
    if(h===null||(w!==null&&w>=h-.08))return null;
    return h;
  }
  function face(a,b,c,colorA,colorB=colorA,colorC=colorA) {
    xyz.push(...a,...b,...c);
    for(const q of [colorA,colorB,colorC])rgb.push(q.r,q.g,q.b);
  }
  function stone(x,z,a,L,W,H,isApron) {
    const y=dry(x,z);if(y===null)return false;
    const n=8,phase=rand()*.7,ca=Math.cos(a),sa=Math.sin(a);
    const foot=[],fracture=[],upper=[],cap=[],tints=[];
    // Beds dip along their strike, but gentler than the bank falling off below.
    // Sink the skirt into the sampled earth at EACH corner; detached geometry
    // must not hover where a single center-height lookup misses a ravine lip.
    for(let i=0;i<n;i++){
      const t=i/n*2*Math.PI+phase,rx=Math.cos(t)*L*(.80+rand()*.20),rz=Math.sin(t)*W*(.82+rand()*.18);
      const x0=x+rx*ca-rz*sa,z0=z+rx*sa+rz*ca,h=dry(x0,z0);if(h===null)return false;
      const u=.83+rand()*.09;
      const x1=x+(x0-x)*u,z1=z+(z0-z)*u,h1=dry(x1,z1);if(h1===null)return false;
      const high=Math.max(h1+.10,y+.50*(h1-y)+H*(.72+rand()*.26));
      foot.push([x0,h-.18,z0]);fracture.push([x0+(x1-x0)*.34,Math.max(h-.08,high-.31*H),z0+(z1-z0)*.34]);
      upper.push([x1,high,z1]);cap.push([x+(x1-x)*.49,high+.10*H,z+(z1-z)*.49]);
      tints.push(crowns[Math.floor(rand()*crowns.length)]);
    }
    const middle=[x,cap.reduce((s,p)=>s+p[1],0)/n+.1*H,z];
    for(let i=0;i<n;i++){
      const j=(i+1)%n,lower=joints[(i+Math.floor(rand()*joints.length))%joints.length];
      const band=(isApron?talus:splitFace)[Math.floor(rand()*(isApron?talus:splitFace).length)];
      // Order is outward/upward in Three's east, up, south coordinates.
      face(foot[i],fracture[i],foot[j],lower);face(foot[j],fracture[i],fracture[j],lower);
      face(fracture[i],upper[i],fracture[j],band);face(fracture[j],upper[i],upper[j],band);
      face(upper[i],cap[i],upper[j],tints[i],tints[i],tints[j]);
      face(upper[j],cap[i],cap[j],tints[j],tints[i],tints[j]);face(cap[i],middle,cap[j],tints[i],tints[i],tints[j]);
    }
    return true;
  }
  for(const h of strikes){
    let count=0;const isApron=h.height<.40;
    for(let i=0;i<h.count;i++){
      const t=(i+.5)/h.count-.5,angle=h.angle+t*h.sweep;
      const [x,z]=polar(h.r+Math.sin(i*.94+1.1)*.50,angle);
      if(stone(x,z,(angle+90+Math.sin(i+1)*14)*rad,h.length*(.6+rand()*.4),h.width*(.75+rand()*.25),h.height*(.8+rand()*.2),isApron))count++;
      // Optional finer scree has the same stable base landforms in both tiers;
      // place after the fixed strikes so switching does not shift their geometry.
    }
    counts[h.id]=count;
  }
  if(detailed){
    let count=0;
    for(const h of strikes)for(let i=0;i<8;i++){
      const [x,z]=polar(h.r-1.22-rand()*1.2,h.angle+(rand()-.5)*(h.sweep+5));
      if(stone(x,z,rand()*Math.PI,.16+rand()*.23,.13+rand()*.18,.10+rand()*.16,true))count++;
    }
    counts.scree=count;
  }
  const group=new Group();group.name='Exterior terrain | basalt benches and valley talus';
  group.userData.terrain={features:counts,triangles:xyz.length/9};
  if(!xyz.length)return group;
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new Float32BufferAttribute(rgb,3));
  geo.computeVertexNormals();geo.computeBoundingSphere();
  const mesh=new Mesh(geo,new MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0}));
  mesh.name='Exposed weathered beds | split faces, lichen crowns and talus';
  mesh.receiveShadow=true;mesh.castShadow=false;
  group.add(mesh);return group;
}
export function createExteriorTerrain(forest,{detailed=false}={}) {
  joinSoilToFoundation(forest);
  const surfaces=indexExteriorSurfaces(forest);
  const group=makeContactGeology(surfaces,detailed);
  let contact=null;
  // A distinct query for soil-rooted habitat accents. Do not elevate the source
  // soil or the crest of the waterfall just because a boulder is above the site.
  function sampleRock(x,z){
    if(!group.children.length)return null;
    if(!contact){
      contact=heightIndex();
      const mesh=group.children[0],p=mesh.geometry.getAttribute('position');
      const v=i=>[p.getX(i),p.getY(i),p.getZ(i)];
      for(let i=0;i<p.count;i+=3)contact.triangle(v(i),v(i+1),v(i+2));
    }
    return contact.sample(x,z);
  }
  return {...surfaces,group,sampleRock};
}
