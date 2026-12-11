import * as THREE from 'three';
import {galleryY} from './atrium-gallery.js';

const V = p=>new THREE.Vector3(...p);
const interpolate = (a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const lift = ([x,y,z],h)=>[x,y+h,z];
const distance = (a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const whiteEnamel = {color:0xf0efe7,metalness:.24,roughness:.4};

// Downes, The Building Erected in Hyde Park (1852), Plate VIII, Figs 1–2,
// 12–13: round bore, four flats alternating with four curved faces,
// socket band and octagonal bolted connecting pieces. Dimensionless
// profiles retain the existing simulation column envelope.
export function palaceColumnSection(radius,kind='shaft',sides=32){
  return Array.from({length:sides},(_,i)=>{
    const a=2*Math.PI*i/sides, x=Math.cos(a),z=Math.sin(a);
    if(kind==='octagon'){
      const sector=((a+Math.PI/8)%(Math.PI/4))-Math.PI/8;
      const r=radius*Math.cos(Math.PI/8)/Math.cos(sector);
      return [r*x,r*z];
    }
    if(kind==='shaft'){
      const k=Math.min(1,Math.cos(Math.PI/8)/Math.max(Math.abs(x),Math.abs(z)));
      return [radius*x*k,radius*z*k];
    }
    return [radius*x,radius*z];
  });
}
function railPaths(edges){
  const key=p=>p.map(v=>Math.round(v*10000)).join('/');
  const adjacency=new Map(), remaining=new Set(edges);
  for(const edge of edges) for(const p of [edge.a,edge.b]){
    const k=key(p);
    if(!adjacency.has(k))adjacency.set(k,[]);
    adjacency.get(k).push(edge);
  }
  const paths=[];
  function trace(p){
    const path=[p];
    for(let next;(next=adjacency.get(key(p)).find(e=>remaining.has(e)));){
      remaining.delete(next);
      p=key(next.a)===key(p)?next.b:next.a;
      path.push(p);
    }
    if(path.length>1) paths.push(path);
  }
  for(const e of edges)for(const p of [e.a,e.b])if(adjacency.get(key(p)).length===1)trace(p);
  while(remaining.size)trace(remaining.values().next().value.a);
  return paths;
}

function treadMaterial() {
  // Tileable raised pairs of lozenges on the walking face only, in world metres.
  const size=64, data=new Uint8Array(size*size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x%32)-16,v=(y%32)-16,sign=((x>>5)===(y>>5))?1:-1;
    data[y*size+x]=255*Math.max(0,1-Math.abs(u+sign*v)/19-Math.abs(u-sign*v)/4);
  }
  const bump=new THREE.DataTexture(data,size,size,THREE.RedFormat);
  bump.wrapS=bump.wrapT=THREE.RepeatWrapping;bump.magFilter=THREE.LinearFilter;
  bump.minFilter=THREE.LinearMipmapLinearFilter;bump.generateMipmaps=true;bump.needsUpdate=true;
  return new THREE.MeshStandardMaterial({color:0xbfc3be,metalness:.42,roughness:.52,bumpMap:bump,bumpScale:.0017});
}

function createAtriumGallery(plan, grain, parquetTexture) {
  const root=new THREE.Group();root.name='Hologram gallery and cast-iron stairs';
  const materials={
    enamel:new THREE.MeshStandardMaterial(whiteEnamel),
    edge:new THREE.MeshStandardMaterial({color:0xd5d8ce,metalness:.36,roughness:.41}),
    wood:new THREE.MeshStandardMaterial({color:0x705038,metalness:.02,roughness:.30,map:grain}),
    tread:treadMaterial(),
    ...(parquetTexture?{parquet:new THREE.MeshStandardMaterial({name:'Atrium gallery walking surface',color:0xffffff,roughness:.64,metalness:0,map:parquetTexture})}:{}),
  };
  const batches=new Map();
  function vertices(mat,points,indices,grainUV){
    if(!batches.has(mat))batches.set(mat,{pts:[],ids:[],uv:[]});
    const {pts,ids,uv}=batches.get(mat), start=pts.length/3;
    for(const [i,p] of points.entries()){
      pts.push(...p);
      if(grainUV)uv.push(grainUV[2*i],grainUV[2*i+1]);
      else if(mat==='parquet')uv.push(p[0]/1.8,-p[2]/1.8);
      else uv.push(p[0]*4,p[2]*4);
    }
    for(const i of indices)ids.push(i+start);
  }
  function face(mat,a,b,c,d){vertices(mat,[a,b,c,d],[0,1,2,0,2,3]);}
  // Sweep a round or turned section. A common frame around adjacent rings
  // keeps the paint continuous around handrail bends and cast scrolls.
  function tube(path,radii,mat='enamel',sides=8){
    const pts=[],ids=[];
    const grainUV=mat==='wood'?[]:null;
    let right, length=0;
    for(let i=0;i<path.length;i++){
      if(grainUV && i)length+=distance(path[i-1],path[i]);
      const tangent=V(path[Math.min(i+1,path.length-1)]).sub(V(path[Math.max(0,i-1)])).normalize();
      if(!right)right=Math.abs(tangent.y)<.85?new THREE.Vector3(0,1,0):new THREE.Vector3(1,0,0);
      right.addScaledVector(tangent,-right.dot(tangent)).normalize();
      const across=new THREE.Vector3().crossVectors(tangent,right);
      const r=Array.isArray(radii)?radii[i]:radii;
      for(let j=0;j<sides;j++){
        const a=j*2*Math.PI/sides;
        pts.push(V(path[i]).addScaledVector(right,r*Math.cos(a)).addScaledVector(across,r*Math.sin(a)).toArray());
        // Run the grain along the rail, including through the spiral's turns.
        if(grainUV)grainUV.push(length/.95,.5+.45*Math.cos(a));
        if(i){
          const curr=i*sides+j, next=i*sides+(j+1)%sides;
          ids.push(curr-sides,next-sides,curr,next-sides,next,curr);
        }
      }
    }
    for(let j=1;j<sides-1;j++){
      const end=pts.length-sides;
      ids.push(0,j+1,j,end,end+j,end+j+1);
    }
    vertices(mat,pts,ids,grainUV);
  }
  function shaft(p,profile,mat='enamel',sides=12){
    tube(profile.map(([y])=>lift(p,y)),profile.map(([,r])=>r),mat,sides);
  }
  function beam(a,b,w,h,mat='enamel'){
    const v=V(b).sub(V(a)).normalize(), side=new THREE.Vector3(-v.z,0,v.x).normalize().multiplyScalar(w/2);
    const up=new THREE.Vector3().crossVectors(side,v).normalize().multiplyScalar(h/2);
    const corners=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>V(p).addScaledVector(side,s).addScaledVector(up,t).toArray());
    const left=corners(a),right=corners(b);
    for(let i=0;i<4;i++){const j=(i+1)%4;face(mat,right[i],right[j],left[j],left[i]);}
    face(mat,...left);face(mat,...right.slice().reverse());
  }
  for(const {corners,depth,kind} of plan.slabs){
    let p=corners;
    if(V(p[1]).sub(V(p[0])).cross(V(p[2]).sub(V(p[0]))).y<0)p=[...p].reverse();
    const bottom=p.map(v=>lift(v,-depth));
    face(parquetTexture&&kind==='deck'?'parquet':'tread',...p);face('enamel',...bottom.slice().reverse());
    for(let i=0;i<4;i++){const j=(i+1)%4;face('edge',p[i],bottom[i],bottom[j],p[j]);}
    if(kind==='spiral'){
      const [h,o]=corners;
      beam(lift(h,-.19),lift(o,-.058),.037,.063);
      tube([lift(h,-.265),lift(interpolate(h,o,.37),-.148),lift(interpolate(h,o,.7),-.072)],.021,'edge');
    }
  }
  // Build the ten gallery posts as hollow castings. The axis of the four
  // flats follows the radial/tangential frame, not a fixed world direction.
  function downesColumn(p,r,h){
    const yaw=Math.atan2(p[2],p[0]), c=Math.cos(yaw),s=Math.sin(yaw);
    const world=(x,z,y)=>[p[0]+x*c-z*s,p[1]+y,p[2]+x*s+z*c];
    const ring=(y,radius,kind)=>palaceColumnSection(radius,kind).map(([x,z])=>world(x,z,y));
    function casting(y0,y1,radius,kind='shaft',bore=r*.75,mat='enamel'){
      const a=ring(y0,radius,kind),b=ring(y1,radius,kind);
      const i=ring(y0,bore,'round'),j=ring(y1,bore,'round');
      for(let k=0;k<a.length;k++){
        const n=(k+1)%a.length;
        face(mat,a[k],b[k],b[n],a[n]);
        face(mat,i[k],i[n],j[n],j[k]);
        face(mat,b[k],j[k],j[n],b[n]);
        face(mat,a[k],a[n],i[n],i[k]);
      }
    }
    // Fig. 1: flared foundation shoulders are below the finished floor.
    // Keep the visible base plate shallow, within the existing plinth clearance.
    casting(-.035,.025,r*1.60,'octagon');
    for(const a of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
      const ux=Math.cos(a),uz=Math.sin(a),vx=-uz,vz=ux;
      const poly=[[r*.93,-.26],[r*1.55,-.26],[r*1.40,-.245],[r*1.21,-.21],[r*1.05,-.14],[r*.93,-.035]];
      const rim=side=>poly.map(([q,y])=>world(ux*q+vx*side,uz*q+vz*side,y));
      const l=rim(-r*.10),b=rim(r*.10);
      const tris=[];for(let k=1;k<l.length-1;k++)tris.push(0,k,k+1);
      vertices('enamel',l,tris);vertices('enamel',b,[...tris].reverse());
      for(let k=0;k<l.length;k++){const n=(k+1)%l.length;face('enamel',l[k],b[k],b[n],l[n]);}
    }
    casting(-.26,h,r);
    // Fig. 2: the socket top is 4 ft 9 in above finished floor.
    // The 9 3/8 in collar over an 8 in shaft is retained proportionally.
    casting(1.3462,1.4478,r*(9.375/8),'octagon',r*.89);
    // The curved gallery needs seats for its two existing arch spring levels.
    // These are adapted from the drawing's bolted connecting-piece language,
    // not claimed as original Hyde Park arch dimensions.
    for(const y of [galleryY-.27-.195-1.48,galleryY-.27-.195-.65]){
      casting(y-.055,y+.055,r*1.34,'octagon',r*.88);
    }
    // Figs 12–13: top and bottom octagonal plates and four corner fasteners.
    casting(h-.31,h-.26,r*1.58,'octagon',r*.88);
    casting(h-.26,h-.055,r*1.12,'shaft',r*.88);
    casting(h-.055,h,r*1.58,'octagon',r*.88);
    for(const a of [Math.PI/4,3*Math.PI/4,5*Math.PI/4,7*Math.PI/4]){
      const pin=world(r*1.23*Math.cos(a),r*1.23*Math.sin(a),0);
      shaft(pin,[[h-.315,r*.105],[h-.045,r*.105]],'edge',8);
      shaft(pin,[[h-.33,r*.19],[h-.29,r*.19]],'enamel',6);
      shaft(pin,[[h-.085,r*.19],[h-.045,r*.19]],'enamel',6);
    }
  }
  for(const {p,r,h} of plan.posts){
    if(h<galleryY)downesColumn(p,r,h);
    else shaft(p,[[0,r*1.72],[.07,r*1.72],[.10,r*1.46],[.26,r*1.37],[.31,r],[h-.28,r*.87],
      [h-.23,r*1.14],[h-.18,r*1.06],[h-.10,r*1.4],[h,r*1.4]]);
  }
  // Sweep the web and both flanges through common sections. The curved
  // girders have continuous corners, including around the spiral landing.
  function girder(at,divisions){
    const centers=Array.from({length:divisions+1},(_,i)=>at(i/divisions));
    const sections=centers.map((p,i)=>{
      const a=centers[Math.max(0,i-1)],b=centers[Math.min(divisions,i+1)];
      const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
      return (offset,h)=>[p[0]-offset*dz/length,p[1]+h,p[2]+offset*dx/length];
    });
    for(const [w,bottom,top,mat] of [[.045,-.13,.13,'edge'],[.135,-.165,-.13,'enamel'],[.135,.13,.165,'enamel']]){
      let previous;
      for(const section of sections){
        const corners=[section(-w/2,bottom),section(w/2,bottom),section(w/2,top),section(-w/2,top)];
        if(!previous)face(mat,...corners);
        else for(let i=0;i<4;i++){const j=(i+1)%4;face(mat,corners[i],corners[j],previous[j],previous[i]);}
        previous=corners;
      }
      face(mat,...previous.slice().reverse());
    }
  }
  function castArch(at,rise,scrollRadius){
    const y=galleryY-.27;
    const span=distance(at(0),at(1));
    const point=(u,h)=>lift(at(u),h);
    const arc=[];
    for(let i=0;i<=32;i++){
      const a=Math.PI*i/32;
      arc.push(point((1-Math.cos(a))/2,y-.195-rise*(1-Math.sin(a))));
    }
    tube(arc,.049);
    for(const hand of [-1,1]){
      const u=t=>hand===1?t:1-t;
      const path=[point(u(.006),y-.195-rise*.68),point(u(.03),y-.195-rise*.43)];
      for(let i=0;i<=28;i++){
        const angle=2.57-2.5*Math.PI*i/28, r=scrollRadius*(1-.88*i/28);
        path.push(point(u(.145+r*Math.cos(angle)/span),y-.195-scrollRadius*1.22+r*Math.sin(angle)));
      }
      tube(path,.022);
    }
  }
  for(const {at,arched,divisions} of plan.spans){
    for(const offset of [-.078,.078]){
      const bearing=u=>{
        const [x,y,z]=at(u),radius=Math.hypot(x,z);
        return [x+offset*x/radius,y,z+offset*z/radius];
      };
      // Follow the actual stair-end deck curve rather than a coarse chord.
      girder(u=>lift(bearing(u),galleryY-.27),divisions??(arched?28:3));
      if(arched)castArch(bearing,1.48,.235);
    }
  }
  // Transverse girders tie each pair of capitals together. Cast arches
  // spring from both posts and bear against the underside of the cross girder.
  for(const [inside,outside] of plan.frames){
    const cross=u=>interpolate(inside,outside,u);
    girder(u=>lift(cross(u),galleryY-.27),1);
    castArch(cross,.65,.115);
  }
  for(const kind of ['gallery','spiral','flight']){
    const classic=kind==='gallery';
    for(const path of railPaths(plan.rails.filter(e=>e.kind===kind))){
      tube(path.map(p=>lift(p,1.03)),classic?.046:.032,'wood',10);
      if(kind==='flight')for(let j=1;j<path.length;j++)beam(lift(path[j-1],-.14),lift(path[j],-.14),.077,.18);
      if(classic){
        tube(path.map(p=>lift(p,.93)),.017,'enamel');
        tube(path.map(p=>lift(p,.105)),.022,'edge');
        tube(path.map(p=>lift(p,-.13)),.058,'enamel');
      }
      const lengths=path.slice(1).map((p,i)=>distance(path[i],p)), total=lengths.reduce((a,b)=>a+b,0);
      const count=Math.ceil(total/(classic?.218:.192));
      let seg=0,offset=0;
      for(let i=0;i<=count;i++){
        const station=total*i/count;
        while(seg<lengths.length-1 && offset+lengths[seg]<station)offset+=lengths[seg++];
        const p=interpolate(path[seg],path[seg+1],(station-offset)/lengths[seg]);
        if(!classic){
          // Carry newels down to the individual tread under the sloped rail.
          shaft(p,[[-.025,.024],[.17,.019],[.19,.030],[.22,.031],[.25,.018],[.50,.013],
            [.55,.024],[.59,.016],[.82,.015],[.85,.028],[.89,.016],[1.03,.015]],'enamel',7);
        }else{
          const outward=V([p[0],0,p[2]]).normalize().multiplyScalar(Math.hypot(p[0],p[2])<(plan.inner+plan.outer)/2?-1:1);
          const bow=(y,d)=>V(lift(p,y)).addScaledVector(outward,d).toArray();
          tube([bow(.09,0),bow(.23,.055),bow(.37,.092),bow(.50,.066),bow(.62,.023),bow(.80,0),bow(1.02,0)],
            [.014,.017,.017,.016,.014,.014,.018],'enamel',6);
          shaft(bow(.47,.072),[[0,.018],[.031,.032],[.066,.015]],'edge',6);
        }
      }
    }
  }
  for(const [key,{pts,ids,uv}] of batches){
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geometry.setIndex(ids);geometry.computeVertexNormals();geometry.computeBoundingSphere();
    const mesh=new THREE.Mesh(geometry,materials[key]);mesh.name='Atrium gallery · '+key;
    mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
  }
  return root;
}

// The native planks and handrail share a textured mesh. Split its downward
// plank faces, keeping the original triangles and instancing for both tiers.
function separateBalconySoffit(mesh,deckY){
  const geometry=mesh.geometry, position=geometry.attributes.position, index=geometry.index;
  const bayToRoom=new THREE.Matrix4();
  mesh.getMatrixAt(0,bayToRoom);
  bayToRoom.premultiply(mesh.matrixWorld);
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),normal=new THREE.Vector3();
  const wood=[],paint=[];
  for(let i=0;i<(index?.count??position.count);i+=3){
    const ia=index?index.getX(i):i, ib=index?index.getX(i+1):i+1, ic=index?index.getX(i+2):i+2;
    a.fromBufferAttribute(position,ia).applyMatrix4(bayToRoom);
    b.fromBufferAttribute(position,ib).applyMatrix4(bayToRoom);
    c.fromBufferAttribute(position,ic).applyMatrix4(bayToRoom);
    const belowDeck=Math.max(a.y,b.y,c.y)<deckY-.002;
    normal.crossVectors(b.sub(a),c.sub(a)).normalize();
    (belowDeck && normal.y<-.05?paint:wood).push(ia,ib,ic);
  }
  if(!paint.length)return null;
  const soffit=mesh.clone(false);
  soffit.geometry=geometry.clone();
  soffit.geometry.setIndex(paint);
  soffit.material=new THREE.MeshStandardMaterial(whiteEnamel);
  soffit.material.name=mesh.material.name.replace(/Wood$/,'Soffit');
  geometry.setIndex(wood);
  return soffit;
}

export function installAtriumGallery(root,plan,bay,deckY,parquetTexture=null){
  const transform=new THREE.Matrix4(), position=new THREE.Vector3(), additions=[];
  let grain=null;
  root.updateWorldMatrix(true,true);
  root.traverse(mesh=>{
    if(!mesh.isInstancedMesh || !/^(Far|Near) \/ Gallery \/ (Metal|Wood)$/.test(mesh.material.name))return;
    if(mesh.material.name.endsWith('Wood')){
      if(!grain && mesh.material.map){
        grain=mesh.material.map.clone();
        grain.offset.set(0,0);grain.repeat.set(1,1);grain.wrapS=THREE.RepeatWrapping;
        grain.needsUpdate=true;
      }
      const soffit=separateBalconySoffit(mesh,deckY);
      if(soffit)additions.push([mesh.parent,soffit]);
    }
    // Open the native railing where the upper flight meets the balcony.
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,transform);
      const angle=Math.atan2(transform.elements[8],transform.elements[10]);
      if((Math.round(angle*18/Math.PI)+36)%36!==bay)continue;
      if(mesh.material.name.startsWith('Near')){
        const geom=mesh.geometry, pos=geom.attributes.position, index=geom.index, keep=[];
        for(let n=0;n<(index?.count??pos.count);n+=3){
          const tri=[0,1,2].map(k=>index?index.getX(n+k):n+k);
          if(tri.every(v=>position.fromBufferAttribute(pos,v).applyMatrix4(transform).y<deckY+.055))keep.push(...tri);
        }
        if(keep.length){
          const cut=geom.clone();cut.setIndex(keep);
          const remaining=new THREE.Mesh(cut,mesh.material);
          remaining.applyMatrix4(transform);remaining.castShadow=remaining.receiveShadow=true;
          remaining.applyMatrix4(mesh.matrix);
          additions.push([mesh.parent,remaining]);
        }
      }
      const last=new THREE.Matrix4();mesh.getMatrixAt(mesh.count-1,last);mesh.setMatrixAt(i,last);
      mesh.count--;mesh.instanceMatrix.needsUpdate=true;break;
    }
  });
  for(const [parent,part] of additions)parent.add(part);
  const gallery=createAtriumGallery(plan,grain,parquetTexture);
  root.add(gallery);
  return gallery;
}
