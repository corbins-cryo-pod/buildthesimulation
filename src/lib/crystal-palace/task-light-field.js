// Camera-independent high-resolution task illumination. CPU updates are
// incremental: subtract the previous cone and add the new cone only within
// that lamp's range. No shadow render pass and no per-fragment light loop.
export const BENCH_FIELD = Object.freeze({nx:97,ny:16,nz:97,width:34,height:3.2,bottom:0});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
const finite=s=>[s.x,s.y,s.z,s.dx,s.dy,s.dz,s.power,s.range].every(Number.isFinite)&&s.range>0&&s.power>=0;
export function createBenchField(config=BENCH_FIELD){
  const {nx,ny,nz,width,height,bottom}=config, sx=width/nx,sy=height/ny,sz=width/nz;
  const values=new Float32Array(nx*ny*nz*4),bytes=new Uint8Array(values.length);
  const previous=new Map(),dirty=new Set();
  function encode(i){
    const energy=Math.max(0,values[i+3]), scale=energy>.00001?127.5/energy:0;
    for(let c=0;c<3;c++)bytes[i+c]=Math.round(clamp(127.5+values[i+c]*scale,0,255));
    bytes[i+3]=Math.round(255*energy/(1.65+energy));
  }
  for(let i=0;i<bytes.length;i+=4)encode(i);
  function stamp(s,sign){
    const {x,y,z,dx,dy,dz,power,range}=s,r2=range*range;
    const x0=clamp(Math.floor((x-range+width/2)/sx),0,nx-1),x1=clamp(Math.ceil((x+range+width/2)/sx),0,nx-1);
    const y0=clamp(Math.floor((y-range-bottom)/sy),0,ny-1),y1=clamp(Math.ceil((y+range-bottom)/sy),0,ny-1);
    const z0=clamp(Math.floor((z-range+width/2)/sz),0,nz-1),z1=clamp(Math.ceil((z+range+width/2)/sz),0,nz-1);
    const outer=Math.cos(s.angle??.93),inner=Math.cos((s.angle??.93)*(1-(s.penumbra??.64)));
    for(let iz=z0;iz<=z1;iz++)for(let iy=y0;iy<=y1;iy++)for(let ix=x0;ix<=x1;ix++){
      const px=(ix+.5)*sx-width/2,py=(iy+.5)*sy+bottom,pz=(iz+.5)*sz-width/2;
      const lx=x-px,ly=y-py,lz=z-pz,d2=lx*lx+ly*ly+lz*lz;
      if(d2>=r2)continue;
      const inv=1/Math.sqrt(Math.max(.0025,d2));
      const cone=smooth(outer,inner,-(lx*dx+ly*dy+lz*dz)*inv);
      if(cone<=0)continue;
      const falloff=1-d2*d2/(r2*r2),e=sign*power*cone*falloff*falloff/Math.max(.10,d2);
      const i=4*(ix+nx*(iy+ny*iz));
      values[i]+=e*lx*inv;values[i+1]+=e*ly*inv;values[i+2]+=e*lz*inv;values[i+3]+=e;
      if(values[i+3]<.00001)values.fill(0,i,i+4);
      dirty.add(i);
    }
  }
  function changed(a,b){
    return !a||Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>.012||
      a.dx*b.dx+a.dy*b.dy+a.dz*b.dz<.9997||a.power!==b.power||a.range!==b.range||a.angle!==b.angle||a.penumbra!==b.penumbra;
  }
  function update(sources){
    const next=new Map();
    for(const raw of sources??[]){
      if(!finite(raw))continue;
      const length=Math.hypot(raw.dx,raw.dy,raw.dz);if(length<.0001)continue;
      const s={...raw,dx:raw.dx/length,dy:raw.dy/length,dz:raw.dz/length},old=previous.get(s.id);
      if(changed(old,s)){if(old)stamp(old,-1);stamp(s,1);next.set(s.id,s);}
      else next.set(s.id,old);
    }
    for(const [id,s] of previous)if(!next.has(id))stamp(s,-1);
    previous.clear();for(const [id,s] of next)previous.set(id,s);
    const count=dirty.size;for(const i of dirty)encode(i);dirty.clear();
    return count;
  }
  function sample(x,y,z){
    const ix=clamp(Math.floor((x+width/2)/sx),0,nx-1),iy=clamp(Math.floor((y-bottom)/sy),0,ny-1),iz=clamp(Math.floor((z+width/2)/sz),0,nz-1);
    const i=4*(ix+nx*(iy+ny*iz));return {energy:Math.max(0,values[i+3]),direction:Array.from(values.slice(i,i+3))};
  }
  return {bytes,update,sample,get sourceCount(){return previous.size;}};
}
