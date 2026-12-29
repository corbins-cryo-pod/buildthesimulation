import {createRegistry,validate,labInputs,format,version} from './schema.mjs';
import {catalog} from './catalog.mjs';
import {solid,assembly,project,unproject,scaleBar,lengthLabel,camera,surfaceBuffer,rotation,applyMatrix} from './geometry.mjs';
import {renderAtlas} from './image.mjs';
import {modelGLB} from './export.mjs';

const atlas=createRegistry();
// Only registrations materialized from factories can be safely reconstructed.
const generated=new Set();
export function releaseSpecimen(id){
  if(generated.delete(id))atlas.release(id);
}
export function registerSpecimen(record){
  // Construct each distinct shape once before admitting a registration.
  // A bad mesh must not evict the last working stage or reach a worker.
  const checked=validate(record);
  for(const part of checked.parts)solid(part.shape);
  return atlas.register(checked);
}
export function loadSpecimen(id){
  const entry=catalog.find(t=>t.id===id);
  if(entry&&!atlas.list().some(r=>r.id===id)){
    if(entry.owned){
      // Only fresh internal factories can transfer ownership of a large array.
      const fresh=validate(entry.create());
      for(const part of fresh.parts){solid(part.shape);if(part.coarseShape)solid(part.coarseShape)}
      atlas.register(fresh,true);
    }else registerSpecimen(entry.create());
    generated.add(id);
  }
  return atlas.load(id);
}
export function sitePoint(spec,index){
  return applyMatrix(rotation(spec.pose.rotation),spec.sites[index].center).map((x,j)=>x+spec.pose.translation[j]);
}
// Optional registered kinematics. A pose always derives from the canonical
// unloaded record. Its site indices remain stable across the worker boundary.
export function viewSpecimen(base,field,index){
  return catalog.find(c=>c.id===base.id)?.view?.(base,field,index)??base;
}
export function preset(spec,id,mode='sem',index=spec.initial,aspect=1,eye=false){
  const f=spec.fields.find(t=>t.id===id);
  if(!f||!spec.sites[index])throw Error('Unknown field or site');
  const custom=catalog.find(c=>c.id===spec.id)?.preset;
  if(custom)return custom(spec,f,index,aspect,eye);
  const [x,y,z]=sitePoint(spec,index),a=Math.max(.15,aspect),fit=Math.min(1.9,Math.max(.66,a));
  let [cx,cy]=f.center,span=f.span,roll=f.roll,focus=f.focus??0;
  let tilt=mode==='sem'?f.semTilt:f.optTilt;
  if(f.follow==='row')cy=Math.max(f.range[0],Math.min(f.range[1],y+(f.dy??0)));
  if(f.follow==='site'){cx=x+Math.sign(x)*(f.shift??0)*(spec.wrapEdge&&Math.abs(x)+Math.abs(f.shift)>spec.dimensions.halfX-spec.dimensions.radius?-1:1);cy=y;focus=z+(Number.isFinite(f.focusOffset)?f.focusOffset:0)}
  if(f.landmark==='end')cx=spec.routes[index].points.at(-1)[0];
  if(f.landmark==='neighbors'){
    const sign=(v)=>v>0?-1:1;
    cx=x+sign(x)*spec.parameters.pitch/2;cy=y+sign(y)*spec.parameters.pitch/2;
  }
  // A tall specimen needs a real three-dimensional pivot, including in profile.
  let cz=0;
  if(f.pivotUm!==undefined){
    cz=(f.follow==='site'?z:0)+f.pivotUm;
    cx+=f.dx??0;cy+=f.dy??0;focus=f.focus??0;
  }
  // Optional offsets point toward a real neighbor, including on the last row.
  if(f.neighbor){
    const [dx,dy]=f.neighbor;
    cx+=x>0?-dx:dx;
    cy+=y>=spec.sites.at(-1).center[1]?-dy:dy;
    focus=f.focus??focus;
  }
  const extra={cz:f.cz??cz};
  if(f.pivot===true){
    extra.cz=z;focus=0;
    if(f.edge)cx+=spec.sites[index].widthUm/2;
    if(f.isolate)extra.isolate=spec.sites[index].detailGroup;
  }
  if(f.layout)extra.layout=f.layout;
  if(spec.orbitSite&&f.follow==='site'&&spec.sites[index].normal?.[2]<0)tilt=180-tilt;
  switch(f.fit){
    case 'array': span=Math.max(span,spec.dimensions.length*a*1.17);break;
    case 'axial': span*=eye?1.18*Math.max(1,a):1;break;
    case 'outline': span=Math.max(span,f.height*a);break;
    case 'ribbon': if(a<1){span*=a;roll-=90}break;
    case 'package': if(a<1.18){roll=0;span=Math.max(35000,45000*a)}else span=Math.max(span,34000*a);break;
    case 'tile': span=Math.max(span,span*a)*(eye?1.25:1);break;
    case 'diagonal': span=eye?377*Math.max(1,a):span*a/Math.sqrt(a*a+1);roll=Math.round(Math.atan(a)*180/Math.PI);break;
    case 'strip': span=Math.max(span,spec.dimensions.width*a);roll=Math.round(roll*fit/1.5);break;
    case 'square': span*=Math.max(1,a)*(eye?1.22:1);break;
    case 'grain': span*=Math.max(1,a*.72);break;
    case 'wall': span*=Math.max(1,a*.66);focus=(cx+spec.dimensions.width/2)/Math.sin(tilt*Math.PI/180);break;
    case 'long': if(a<1){span*=a;roll=0}break;
  }

  if(spec.axialStage){
    const spin=f.follow==='site'?-spec.sites[index].deg:0;
    if(f.follow==='site'){cx=0;focus=Math.hypot(x,z)}
    return {span,cx,cy,spin,axis:90,na:f.na,roll,tilt,focus,gain:1,detector:1,eye};
  }
  if(f.radial){
    tilt=((tilt-Math.atan2(x,z)*180/Math.PI)%360+360)%360;
    focus=0;extra.cz=z;
  }
  const stage={field:id,...extra,span,cx,cy,axis:f.axis,na:f.na,roll,tilt,focus,gain:1,detector:1,eye};
  // Optional 3D pivot. A tilted landmark above the support plane should
  // stay under the crosshair when zooming or moving to another site.
  if(Array.isArray(f.pivot)){
    const [dx,dy,dz]=f.pivot;
    const origin=f.follow==='site'?[x,y,z]:[cx,cy,0];
    stage.cx=origin[0]+dx;stage.cy=origin[1]+dy;stage.cz=origin[2]+dz;
    stage.focusOffset=f.focusOffset??[-dx,-dy,-dz];
    stage.focus=applyMatrix(camera(stage),stage.focusOffset)[2];
  }
  return stage;
}
export function rasterAtlas(spec,w,h,v={}){
  const p=preset(spec,v.field??spec.fields[0].id,v.mode==='sem'?'sem':'light',v.site??spec.initial,w/h);
  const view=viewSpecimen(spec,v.field??spec.fields[0].id,v.site??spec.initial);
  return renderAtlas(view,{...p,...v,w,h,span:v.fov??v.span??p.span,cx:v.x??v.cx??p.cx,cy:v.y??v.cy??p.cy,
    focus:v.z??v.focus??p.focus,roll:v.roll??(v.turn==null?p.roll:v.turn*90),sem:v.mode==='sem'||v.sem===true,model:v.mode==='3d'});
}
// Public barrel. Structured specimen data is separate from calculations and controls.
export {validate,labInputs,format,version,assembly,project,unproject,scaleBar,lengthLabel,camera,surfaceBuffer,renderAtlas,modelGLB,catalog};

// Column adapter for existing imaging/specimen-geometry.js callers. Intersect
// closed triangle meshes with an axial ray. Do not fill holes with their bounds.
export function atlasDetector(spec){
  const {items}=assembly(spec);
  function read(x,y,low=-Infinity,high=Infinity,hits){
    read.top=-Infinity;
    let value=0;
    for(const item of items){
      const {at,rot,standard:g}=item;
      if(Math.abs(x-at[0])>g.radius||Math.abs(y-at[1])>g.radius)continue;
      if(rot[0]===1&&rot[4]===1&&(x<at[0]+g.box[0]||x>at[0]+g.box[3]||y<at[1]+g.box[1]||y>at[1]+g.box[4]))continue;
      const v=g.v,idx=g.idx,zs=[];
      for(let t=0;t<idx.length;t+=3){
        const pt=k=>{
          const a=v[k],b=v[k+1],c=v[k+2];
          return [at[0]+rot[0]*a+rot[1]*b+rot[2]*c,at[1]+rot[3]*a+rot[4]*b+rot[5]*c,at[2]+rot[6]*a+rot[7]*b+rot[8]*c];
        };
        const [ax,ay,az]=pt(idx[t]*3),[bx,by,bz]=pt(idx[t+1]*3),[cx,cy,cz]=pt(idx[t+2]*3);
        const d=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
        if(Math.abs(d)<1e-12)continue;
        const u=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/d,b=((bx-ax)*(y-ay)-(by-ay)*(x-ax))/d;
        if(u< -1e-7||b< -1e-7||u+b>1.0000001)continue;
        zs.push(az+u*(bz-az)+b*(cz-az));
      }
      zs.sort((a,b)=>a-b);
      const z=zs.filter((q,j)=>!j||Math.abs(q-zs[j-1])>1e-7);
      for(let i=0;i+1<z.length;i+=2){
        const lo=z[i],hi=z[i+1];
        if(hi<=low||lo>high)continue;
        const response=item.faces[0].sem.yield/255;
        hits?.push([lo,hi,response]);
        if(hi>read.top){read.top=hi;value=response}
      }
    }
    return value;
  }
  return read;
}
