import {porous} from './texture.mjs';

function reliefGrid(probe,segments,at,grain){
  const detail=segments>0;
  const v=[],idx=[],stone=probe.size*.5,lip=probe.slotWidth*.5,end=probe.slotLength*.5;
  const centers=Array.from({length:probe.grooves},(_,i)=>probe.spacing*(i-(probe.grooves-1)*.5));
  const border=[-stone,-stone+.15,-stone+probe.radius,stone-probe.radius,stone-.15,stone];
  const seq=()=>Array.from({length:segments+1},(_,i)=>probe.size*(i/segments-.5));
  const xs=detail?seq():border.concat(centers.flatMap(x=>[-lip-.13,-lip,-lip*.6,0,lip*.6,lip,lip+.13].map(d=>x+d))).sort((a,b)=>a-b);
  const ys=detail?seq():border.concat([-end-.21,-end-.08,-end,-end+.07,0,end-.07,end,end+.08,end+.21]).sort((a,b)=>a-b);
  const W=xs.length,H=ys.length;
  const sat=a=>Math.min(1,Math.max(0,a));
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const u=xs[i],q=ys[j],corner=stone-probe.radius;
    const a=Math.max(0,Math.abs(u)-corner),b=Math.max(0,Math.abs(q)-corner);
    const curve=a*b>0?1-Math.max(a,b)/Math.hypot(a,b):0;
    const x=u-Math.sign(u)*a*curve,y=q-Math.sign(q)*b*curve;
    const dist=Math.min(...centers.map(c=>Math.abs(x-c)));
    const mask=sat(.5+(lip-dist)/.111)*sat(.5+(end-Math.abs(y))/.151);
    const rim=sat((stone-Math.max(Math.abs(u),Math.abs(q)))/.22);
    const micro=grain ? .00042*porous(x+at[0],y+at[1],1)*rim*(1-.79*mask):0;
    const height=probe.relief-probe.depth*mask+micro-.043*(1-rim)**2;
    v.push(x,y,height);
    const k=i+j*W;
    if(i&&j)idx.push(k-W-1,k-W,k,k-W-1,k,k-1);
  }
  // Duplicate the edge vertices to keep a crisp sidewall normal.
  const ring=[];
  for(let i=0;i<W-1;i++)ring.push(i);
  for(let j=0;j<H-1;j++)ring.push((j+1)*W-1);
  for(let i=W-1;i>0;i--)ring.push((H-1)*W+i);
  for(let j=H-1;j>0;j--)ring.push(j*W);
  const base=v.length/3;
  v.push(0,0,0);
  for(const k of ring)v.push(v[3*k],v[3*k+1],0,...v.slice(k*3,k*3+3),v[3*k],v[3*k+1],0);
  for(let i=0;i<ring.length;i++){
    const k=base+1+3*i,l=base+1+3*((i+1)%ring.length);
    idx.push(k,l,l+1,k,l+1,k+1,base,l+2,k+2);
  }
  const endTop=6*(W-1)*(H-1),walls=[],back=[];
  for(let i=endTop;i<idx.length;i+=9){walls.push(...idx.slice(i,i+6));back.push(...idx.slice(i+6,i+9))}
  return finish(v,idx.slice(0,endTop).concat(walls,back),endTop,endTop+walls.length);
}

function finish(vertices,indices,top=indices.length,bottom=indices.length){
  const v=new Float32Array(vertices),idx=new Uint32Array(indices);
  const normal=new Float32Array(v.length);
  let radius=0;
  for(let i=0;i<idx.length;i+=3){
    const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
    const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2];
    const X=v[c]-v[a],Y=v[c+1]-v[a+1],Z=v[c+2]-v[a+2];
    const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X;
    if(!(nx*nx+ny*ny+nz*nz>0))throw Error('Degenerate face');
    for(let j=i;j<i+3;j++){
      const t=3*idx[j];normal[t]+=nx;normal[t+1]+=ny;normal[t+2]+=nz;
    }
  }
  for(let i=0;i<v.length;i+=3){
    const l=Math.hypot(normal[i],normal[i+1],normal[i+2]);
    if(l===0)throw Error('Zero vertex normal');
    for(let j=0;j<3;j++)normal[i+j]/=l;
    radius=Math.max(radius,Math.hypot(v[i],v[i+1],v[i+2]));
  }
  const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for(let i=0;i<v.length;i++){
    const j=i%3;box[j]=Math.min(box[j],v[i]);box[j+3]=Math.max(box[j+3],v[i]);
  }
  return {v,normal,idx,radius,top,bottom,box};
}
// Extrusions use separate cap and wall vertices. Outer and inner loops correspond
// angle by angle. Include the exact rectangle corner angles for an open bore.
export function solid(g,level='standard',at=[0,0,0]){
  if(g.type==='mesh'){
    const m=(level==='export'?g.detail??g.fine:level==='coarse'?g.draft:null)??g;
    return finish(m.xyz,m.indices,m.topEnd??m.faceCuts?.[0]??m.top,m.wallEnd??m.faceCuts?.[1]??m.bottom);
  }
  if(g.type==='grooved'&&level!=='coarse')return reliefGrid(g,level==='export'?384:level==='fine'?128:0,at,level==='export'||level==='fine');
  const h=g.height??g.relief,v=[],top=[],wall=[],bottom=[];
  const count=level==='coarse'?32:g.segments??160;
  const angles=Array.from({length:count},(_,i)=>i*Math.PI*2/count);
  let poly=g.xy,hole;
  if(g.type==='grooved'){
    const a=g.size/2;poly=[[-a,-a],[a,-a],[a,a],[-a,a]];
  }else if(g.type==='aperture'||g.type==='cylinder'){
    if(g.type==='aperture'){
      const a=Math.atan2(g.length,g.width);
      for(const k of [a,Math.PI-a,Math.PI+a,2*Math.PI-a])if(angles.every(q=>Math.abs(q-k)>1e-7))angles.push(k);
      angles.sort((a,b)=>a-b);
      hole=angles.map(t=>[g.radius*Math.cos(t),g.radius*Math.sin(t)]);
      poly=angles.map(t=>{
        const x=Math.cos(t),y=Math.sin(t),k=.5*Math.min(g.width/Math.abs(x),g.length/Math.abs(y));return [k*x,k*y];
      });
    }else poly=angles.map(t=>[g.radius*Math.cos(t),g.radius*Math.sin(t)]);
  }
  if(hole&&g.contour){
    if(g.contour.length!==hole.length)throw Error('Aperture contour count');
    poly=g.contour;
  }
  const N=poly.length;
  for(const z of [h,0]){
    const base=v.length/3,f=[];
    for(const pt of poly)v.push(...pt,z);
    if(hole){
      for(const pt of hole)v.push(...pt,z);
      for(let i=0;i<N;i++){
        const a=base+i,b=base+(i+1)%N;
        f.push(a,b,b+N,a,b+N,a+N);
      }
    }else for(let i=1;i<N-1;i++)f.push(base,base+i,base+i+1);
    if(z)top.push(...f);else bottom.push(...f.reverse());
  }
  for(const loop of hole?[poly,hole.slice().reverse()]:[poly]){
    for(let i=0;i<N;i++){
      const p=loop[i],q=loop[(i+1)%N],k=v.length/3;
      v.push(...p,0,...q,0,...q,h,...p,h);
      wall.push(k,k+1,k+2,k,k+2,k+3);
    }
  }
  return finish(v,top.concat(wall,bottom),top.length,top.length+wall.length);
}
export function rotation(angles=[0,0,0]){
  const [x,y,z]=angles.map(t=>t*Math.PI/180),a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);
  return [e*c,e*d*b-f*a,e*d*a+f*b, f*c,f*d*b+e*a,f*d*a-e*b, -d,c*b,c*a];
}
export function applyMatrix(m,[x,y,z]){
  return [m[0]*x+m[1]*y+m[2]*z,m[3]*x+m[4]*y+m[5]*z,m[6]*x+m[7]*y+m[8]*z];
}
export function compose(a,b){
  const m=[];
  for(let r=0;r<9;r+=3)for(let c=0;c<3;c++)m.push(a[r]*b[c]+a[r+1]*b[3+c]+a[r+2]*b[6+c]);
  return m;
}
const assemblies=new WeakMap(),fineMeshes=new WeakMap();
export function assembly(spec){
  if(assemblies.has(spec))return assemblies.get(spec);
  const global=rotation(spec.pose.rotation),offset=spec.pose.translation;
  const mats=new Map(spec.materials.map(m=>[m.id,m])),sites=new Map();
  for(const site of spec.sites){if(!sites.has(site.instance))sites.set(site.instance,[]);sites.get(site.instance).push(site)}
  const items=[],batches=[];
  for(const part of spec.parts){
    const faces=['top','wall','bottom'].map(k=>mats.get(part.faces[k]??part.faces.all));
    const standard=solid(part.shape),coarse=part.coarseShape?solid(part.coarseShape):part.shape.type==='grooved'||part.shape.draft?solid(part.shape,'coarse'):standard;
    const ids=[];
    for(const obj of part.instances){
      if(spec.hiddenSide && spec.hiddenSide===obj.side)continue;
      const at=applyMatrix(global,obj.at).map((v,j)=>v+offset[j]);
      const item={part,obj,faces,at,shadingIndex:part.continuous?items.length-ids.length:items.length,rot:compose(global,rotation(obj.rotation)),standard,coarse,sites:sites.get(obj.id)??[],site:sites.get(obj.id)?.length===1?sites.get(obj.id)[0]:undefined,index:items.length};
      ids.push({instance:obj.id,site:item.site?.id??null,sites:item.sites.map(s=>s.id),index:item.index});
      items.push(item);
    }
    batches.push({part:part.id,ids});
  }
  const result={items,batches};
  assemblies.set(spec,result);return result;
}
// Orthographic camera basis. Z points from surface to observer.
export function camera(p){
  const a=p.tilt*Math.PI/180,m=(p.axis||0)*Math.PI/180,b=p.roll*Math.PI/180+m;
  const x=Math.cos(m),y=Math.sin(m),c=Math.cos(a),s=Math.sin(a),u=Math.cos(b),v=Math.sin(b);
  const m0=[u*c*x+v*y,u*c*y-v*x,u*s,-v*c*x+u*y,-v*c*y-u*x,-v*s,-s*x,-s*y,c];
  if(p.spin)return compose(m0,rotation([0,p.spin,0]));
  return p.spinX?compose(m0,rotation([p.spinX,0,0])):m0;
}
// Pan in the stage plane even when the sample turns about its long axis.
export function stageCenter(p){
  const a=(p.spinX||0)*Math.PI/180;
  return [p.cx,p.cy*Math.cos(a),(p.cz??0)-p.cy*Math.sin(a)];
}
export function project([x,y,z],p){
  const c=stageCenter(p),q=applyMatrix(camera(p),[x-c[0],y-c[1],z-c[2]]);
  return [p.w*(.5+q[0]/p.span),p.h/2+q[1]*p.w/p.span,q[2]];
}
export function unproject(i,j,z,p){
  const c=stageCenter(p),a=camera(p),x=(i-p.w/2)*p.span/p.w,y=(j-p.h/2)*p.span/p.w;
  return [c[0]+a[0]*x+a[3]*y+a[6]*z,c[1]+a[1]*x+a[4]*y+a[7]*z,c[2]+a[2]*x+a[5]*y+a[8]*z];
}
export function scaleBar(field,width){
  const want=field*Math.min(.225,116/width),unit=10**Math.floor(Math.log10(want));
  const um=[1,2,5,10].map(x=>x*unit).reduce((a,b)=>Math.abs(a-want)<Math.abs(b-want)?a:b);
  return {um,px:width*um/field,label:lengthLabel(um)};
}
export function lengthLabel(v){
  return v>=1000?+(v/1000).toFixed(2)+' mm':v>=1?+v.toFixed(v<10?2:1)+' µm':Math.round(v*1000)+' nm';
}
// One shared depth buffer, with exact instance IDs. Translate to camera-local
// doubles before projection. The small shared mesh stays in its local frame.
function* latticeInstances(grid,cam,p,radius){
  const {origin,nx,ny,dx,dy,stride,rowStride,first}=grid;
  // A conservative projected box, inverted on the electrode plane.
  const a=p.span/2+radius,b=p.span*p.h/(2*p.w)+radius;
  const u=Math.abs(cam[8]),rx=(a*Math.abs(cam[4])+b*Math.abs(cam[1]))/u;
  const ry=(a*Math.abs(cam[3])+b*Math.abs(cam[0]))/u;
  const x=(p.cx-origin[0])/dx,y=(p.cy-origin[1])/dy;
  const bounds=(v,r,n)=>u<1e-6?[0,n-1]:[Math.max(0,Math.floor(v-r)),Math.min(n-1,Math.ceil(v+r))];
  const [l,h]=bounds(x,rx/Math.abs(dx),nx),[t,f]=bounds(y,ry/Math.abs(dy),ny);
  for(let j=t;j<=f;j++)for(let i=l;i<=h;i++)
    yield {at:[origin[0]+dx*i,origin[1]+dy*j,0],siteIndex:first+j*rowStride+i*stride};
}
function fieldItems(spec,cam,p){
  const items=[],rot=rotation(),mats=new Map(spec.materials.map(m=>[m.id,m]));
  const far=spec.overview&&spec.dimensions.columnPitch*p.w/p.span<(p.draft?3:1.45);
  const parts=far?[...spec.parts.filter(q=>!q.batch),spec.overview]:spec.parts;
  for(const part of parts){
    const standard=solid(part.shape),coarse=part.coarseShape?solid(part.coarseShape):standard;
    const faces=['top','wall','bottom'].map(k=>mats.get(part.faces[k]??part.faces.all));
    const sx=p.span/2+standard.radius,sy=p.span*p.h/p.w/2+standard.radius;
    const instances=part.lattice?latticeInstances(part.lattice,cam,p,standard.radius):part.instances;
    for(const obj of instances){
      const at=obj.at,x=at[0]-p.cx,y=at[1]-p.cy,z=at[2];
      if(Math.abs(cam[0]*x+cam[1]*y+cam[2]*z)>sx||Math.abs(cam[3]*x+cam[4]*y+cam[5]*z)>sy)continue;
      const site=part.exposed.length&&obj.siteIndex!=null?spec.sites[obj.siteIndex]:undefined;
      items.push({part,obj,at,rot:obj.rotation?rotation(obj.rotation):rot,standard,coarse,faces,site,index:items.length});
    }
  }
  return items;
}
export function surfaceBuffer(spec,p){
  const {w,h,span}=p,N=w*h,scale=w/span,cam=camera(p);
  const depth=new Float32Array(N).fill(-Infinity),hit=new Int32Array(N).fill(-1);
  // Registered, translation-only batches can be clipped before expanding
  // matrices. Public assembly() remains complete even for a cropped field.
  const raw=spec.parts.some(o=>o.batch)&&spec.pose.rotation.every(x=>x===0)&&spec.pose.translation.every(x=>x===0)
    ? fieldItems(spec,cam,p) : assembly(spec).items;
  const origin=stageCenter(p);
  const field=spec.fields.find(f=>f.id===p.field);
  const stretch=p.stretch??[1,1,1],transform=cam.map((x,i)=>x*stretch[i%3]);
  // Only the registered strip comparison uses a separate display transform.
  const items=p.layout?raw.map(item=>{
    const a=item.obj.layouts?.[p.layout];
    return a?{...item,at:a.at,rot:rotation(a.rotation)}:item;
  }):raw;
  const transmit=!p.sem&&(!p.model||spec.showBuried||spec.neutralTransmission||spec.hasWindow)&&spec.materials.some(m=>m.optical.transmission>0);
  const rear=transmit?new Int32Array(N).fill(-1):null,backZ=transmit?new Float32Array(N).fill(-Infinity):null;
  let visible=0,triangles=0;
  for(const item of items){
    if(p.layout&&!item.obj.layouts?.[p.layout])continue;
    if(p.isolate!=null&&item.obj.detailGroup!==p.isolate)continue;
    const {at,standard,part}=item;
    if(field?.hideGroups?.includes(part.group))continue;
    const [x,y,z]=applyMatrix(cam,[at[0]*stretch[0]-origin[0],at[1]*stretch[1]-origin[1],at[2]*stretch[2]-origin[2]]);
    const radius=standard.radius*Math.max(...stretch);
    if(Math.abs(x)>span/2+radius||Math.abs(y)>h/scale/2+radius)continue;
    // A long flat flex may have its local origin far outside the solid.
    // Its projected bounding box is much tighter than a sphere at that origin.
    if(standard.radius>span){
      const b=standard.box,m=compose(transform,item.rot);
      const off=(row,o,limit)=>{
        let center=o,r=0;
        for(let j=0;j<3;j++){
          center+=m[row+j]*(b[j+3]+b[j])/2;
          r+=Math.abs(m[row+j])*(b[j+3]-b[j])/2;
        }
        return Math.abs(center)>limit+r+1e-6;
      };
      if(off(0,x,span/2)||off(3,y,h/scale/2))continue;
    }
    let mesh=p.draft&&part.shape.draft?item.coarse:standard;
    // Conservative camera-space AABB rejects off-field tall needles.
    if(part.shape.bounds && !item.obj.rotation && spec.pose.rotation.every(x=>x===0)){
      const [r,lo,hi]=part.shape.bounds;
      const t=.5*(lo+hi),d=.5*(hi-lo);
      if(Math.abs(x+cam[2]*t)>span/2+Math.abs(cam[2])*d+r ||
         Math.abs(y+cam[5]*t)>h/scale/2+Math.abs(cam[5])*d+r)continue;
    }
    if(part.coarseShape&&(p.draft||span>=spec.lod.detailBelowUm||part.pitch*scale<spec.lod.coarseBelowPx))mesh=item.coarse;
    if(part.shape.fine&&span<spec.lod.detailBelowUm&&!p.draft){
      const shape=part.shape.fine;
      if(!fineMeshes.has(shape))fineMeshes.set(shape,solid(shape));
      mesh=fineMeshes.get(shape);
    }else if(part.shape.type==='grooved'){
      if(span<spec.lod.detailBelowUm&&!p.draft&&Math.abs(x)<span/2+standard.radius&&Math.abs(y)<h/scale/2+standard.radius)
        mesh=solid(part.shape,'fine',item.obj.at);
      else if(part.shape.size*scale<spec.lod.coarseBelowPx||p.draft&&span>150)mesh=item.coarse;
    }
    const {v,idx,top,bottom}=mesh,rot=compose(transform,item.rot);
    const pts=new Float64Array(v.length);
    visible++;triangles+=idx.length/3;
    for(let j=0;j<v.length;j+=3){
      const a=v[j],b=v[j+1],c=v[j+2];
      pts[j]=w/2+scale*(x+rot[0]*a+rot[1]*b+rot[2]*c)-.5;
      pts[j+1]=h/2+scale*(y+rot[3]*a+rot[4]*b+rot[5]*c)-.5;
      pts[j+2]=z+rot[6]*a+rot[7]*b+rot[8]*c;
    }
    for(let t=0;t<idx.length;t+=3){
      const A=idx[t]*3,B=idx[t+1]*3,C=idx[t+2]*3;
      const ax=pts[A],ay=pts[A+1],bx=pts[B],by=pts[B+1],cx=pts[C],cy=pts[C+1];
      const l=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),r=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)));
      if(l>r)continue;
      const low=Math.max(0,Math.ceil(Math.min(ay,by,cy))),high=Math.min(h-1,Math.floor(Math.max(ay,by,cy)));
      if(low>high)continue;
      const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,det=dx*ey-dy*ex;
      if(Math.abs(det)<1e-12)continue;
      const az=pts[A+2],dz=pts[B+2]-az,ez=pts[C+2]-az;
      const code=3*(item.shadingIndex??item.index)+(t<top?0:t<bottom?1:2);
      // On long rotated traces a bounding box can cover a whole field.
      // Narrow it per scanline, keeping the original barycentric inclusion test.
      const clip=spec.scanline&&r-l>12&&high-low>6;
      for(let j=low;j<=high;j++){
        let start=l,end=r;
        if(clip){
          const ab=dy?(j-ay)/dy:-1,ac=ey?(j-ay)/ey:-1,bc=cy!==by?(j-by)/(cy-by):-1;
          let a=Infinity,b=-Infinity;
          if(ab>=0&&ab<=1){const x=ax+ab*dx;a=x;b=x}
          if(ac>=0&&ac<=1){const x=ax+ac*ex;a=Math.min(a,x);b=Math.max(b,x)}
          if(bc>=0&&bc<=1){const x=bx+bc*(cx-bx);a=Math.min(a,x);b=Math.max(b,x)}
          if(a<=b){start=Math.max(l,Math.floor(a)-1);end=Math.min(r,Math.ceil(b)+1)}
        }
        for(let i=start;i<=end;i++){
        const u=((i-ax)*ey-(j-ay)*ex)/det,b=(dx*(j-ay)-dy*(i-ax))/det;
        if(u< -1e-8||b< -1e-8||u+b>1.00000001)continue;
        const k=j*w+i,d=az+u*dz+b*ez;
        if(field?.excludeBefore!=null){
          const yy=(cam[1]*((i+.5-w/2)/scale)+cam[4]*((j+.5-h/2)/scale)+cam[7]*d+p.cy)/stretch[1];
          if(yy<field.excludeBefore-1e-6||yy>field.excludeAfter)continue;
        }
        if(transmit&&d>backZ[k]&&(!item.faces[code%3].optical.transmission||(item.faces[code%3].optical.boundary&&
           Math.abs(cam[0]*((i+.5-w/2)/scale)+cam[3]*((j+.5-h/2)/scale)+cam[6]*d+p.cx-at[0]*stretch[0])<=part.windowWidth*stretch[0]/2))){rear[k]=code;backZ[k]=d}
        if(d>depth[k]){depth[k]=d;hit[k]=code}
        }
      }
    }
  }
  return {depth,hit,items,cam,visible,triangles,rear,backZ};
}

// An optional display skin suppresses internal clear-to-clear boundaries.
// Quantitative sections continue to intersect the closed parent solid.
export function displaySkin(part,g){
  if(!part.skin)return g;
  const {v,normal,idx}=g,keep=[],xyz=v.slice(),rule=part.skin;
  let top=0,bottom=0;
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3,z=normal[a+2];
    let visible=true;
    const cut=rule.cut&&[0,1].some(j=>v[b+j]===v[a+j]&&v[c+j]===v[a+j]&&Math.abs(v[a+j])===rule.cut);
    if(rule.face==='front')visible=z>.99||cut;
    if(rule.face==='back')visible=z<-.99||cut;
    if(rule.face==='bore'&&i>=g.top&&i<g.bottom)visible=i>=g.top+(g.bottom-g.top)/2;
    if(rule.face==='relief'){
      visible=z>=0;
      if(z===0&&!cut){
        const r=rule.inner&&i>=g.top+(g.bottom-g.top)/2?rule.inner:rule.step;
        for(const k of [a,b,c])xyz[k+2]=Math.max(v[k+2],rule.height-r);
      }
    }
    if(visible){
      keep.push(idx[i],idx[i+1],idx[i+2]);
      if(i<g.top)top+=3;
      if(i<g.bottom)bottom+=3;
    }
  }
  return {...g,v:xyz,idx:new Uint32Array(keep),top,bottom};
}
