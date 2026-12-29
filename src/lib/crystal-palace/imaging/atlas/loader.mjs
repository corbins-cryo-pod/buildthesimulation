import {createRegistry,validate,labInputs,format,version} from './schema.mjs';
import {catalog} from './catalog.mjs';
import {solid,assembly,project,unproject,scaleBar,lengthLabel,camera,surfaceBuffer,rotation,applyMatrix} from './geometry.mjs';
import {renderAtlas} from './image.mjs';
import {modelGLB} from './export.mjs';

const atlas=createRegistry();
export function registerSpecimen(record){
  // Construct each distinct shape once before admitting a registration.
  // A bad mesh must not evict the last working stage or reach a worker.
  const checked=validate(record);
  for(const part of checked.parts)solid(part.shape);
  return atlas.register(checked);
}
export function loadSpecimen(id){
  const entry=catalog.find(t=>t.id===id);
  if(entry&&!atlas.list().some(r=>r.id===id))registerSpecimen(entry.create());
  return atlas.load(id);
}
export function sitePoint(spec,index){
  return applyMatrix(rotation(spec.pose.rotation),spec.sites[index].center).map((x,j)=>x+spec.pose.translation[j]);
}
export function preset(spec,id,mode='sem',index=spec.initial,aspect=1,eye=false){
  const f=spec.fields.find(t=>t.id===id);
  if(!f||!spec.sites[index])throw Error('Unknown field or site');
  const [x,y,z]=sitePoint(spec,index),a=Math.max(.15,aspect),fit=Math.min(1.9,Math.max(.66,a));
  let [cx,cy]=f.center,span=f.span,roll=f.roll,focus=f.focus??0;
  const tilt=mode==='sem'?f.semTilt:f.optTilt;
  if(f.follow==='row')cy=Math.max(f.range[0],Math.min(f.range[1],y+(f.dy??0)));
  if(f.follow==='site'){cx=x+Math.sign(x)*(f.shift??0);cy=y;focus=z}
  switch(f.fit){
    case 'diagonal': span=eye?377*Math.max(1,a):span*a/Math.sqrt(a*a+1);roll=Math.round(Math.atan(a)*180/Math.PI);break;
    case 'strip': span=Math.max(span,spec.dimensions.width*a);roll=Math.round(roll*fit/1.5);break;
    case 'square': span*=Math.max(1,a)*(eye?1.22:1);break;
    case 'grain': span*=Math.max(1,a*.72);break;
    case 'wall': span*=Math.max(1,a*.66);focus=(cx+spec.dimensions.width/2)/Math.sin(tilt*Math.PI/180);break;
    case 'long': if(a<1){span*=a;roll=0}break;
  }
  return {span,cx,cy,axis:f.axis,na:f.na,roll,tilt,focus,gain:1,detector:1,eye};
}
export function rasterAtlas(spec,w,h,v={}){
  const p=preset(spec,v.field??spec.fields[0].id,v.mode==='sem'?'sem':'light',v.site??spec.initial,w/h);
  return renderAtlas(spec,{...p,...v,w,h,span:v.fov??v.span??p.span,cx:v.x??v.cx??p.cx,cy:v.y??v.cy??p.cy,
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
