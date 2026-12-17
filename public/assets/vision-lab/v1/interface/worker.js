/* Volume conductor, transient surrogates and inspection plots. The engine and
 * numerical fields are external classic scripts supplied by the site. */
'use strict';

let graph, axons, engineURL, fields, model, serial = -1;
const MODES = ['argus','prima','supra','opto','hybrid'];
const LAST_LAYER = 162.1;

// The video/image passed in is one luminance sample at each source-pixel centre.
// The implant is centered over the inner retinal column (310,0), not over the
// photoreceptor origins. Preserve the finite footprint, with zero outside.
function options(o,raster) {
  if(o.pattern !== 'image') return {...o};
  if(!raster || raster.length !== 270*160) throw new Error('No source frame available.');
  return {...o, sample:(x,y)=>{
    const i=Math.floor(x-175), j=Math.floor(y+80);
    return i<0||i>=270||j<0||j>=160 ? 0 : raster[i+j*270];
  }};
}
function metadata(s) {
  const {options,contacts,active,layers,peak,photoPeak,duration,z,pitch,phaseCharge,circuit,model}=s;
  const phaseReference=s.wave(options.width).unitCharge;
  return {options,contacts,active,layers,peak,photoPeak,duration,z,pitch,phaseCharge,phaseReference,circuit,model};
}
function breaks(s) {
  const {width}=s.options;
  const t=[0,s.peak,width,width*2,s.photoPeak,s.duration,...(s.breakpoints||[])];
  return [...new Set(t.filter(x=>Number.isFinite(x) && x>=0 && x<=s.duration))].sort((a,b)=>a-b);
}
function trace(s,id) {
  // Insert samples immediately before and after a discontinuity. A short
  // electrical phase must not disappear between uniform display samples.
  const times = new Set(breaks(s));
  for(const t of [...times]) {
    if(t>1e-7) times.add(t-1e-7);
    if(t+1e-7<s.duration) times.add(t+1e-7);
  }
  const fast = Math.min(s.duration,2.5*s.options.width);
  for(let i=0;i<=360;i++) times.add(Math.min(s.duration,s.duration*(i/360)));
  for(let i=0;i<=100;i++) times.add(fast*(i/100));
  let top=0, tTop=0;
  const points=[...times].sort((a,b)=>a-b).map(t=>{
    const u=s.cell(id,t), w=s.wave(t);
    if(Math.abs(u.dv)>Math.abs(top)) {top=u.dv; tTop=t;}
    return {t,current:w.current,irradiance:w.irradiance,photo:u.photo,dv:u.dv,
            electric:u.electric,optical:u.optical,mv:u.mv,E:u.E};
  });
  return {points,top,tTop};
}
function state(s,id,t) {
  return {t,id,cell:s.cell(id,t),wave:s.wave(t),frame:s.frame(t)};
}
function axonProfile(s,id) {
  if(!axons||s.options.mode==='opto')return null;
  let gid=id;
  if(!axons[gid]){
    const partners=graph.edges.filter(e=>e.pre===id && axons[e.post]).map(e=>e.post);
    if(!partners.length || !['onB','offB'].includes(graph.cells[id].type))return null;
    gid=partners.find(i=>graph.cells[i].type.endsWith('G'))??partners[0];
  }
  const path=axons[gid].points,step=12,points=[];
  let arc=0,next=0;
  for(let j=1;j<path.length;j++) {
    const a=path[j-1],b=path[j],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    const distance=Math.sqrt(dx*dx+dy*dy+dz*dz);
    if(!distance)continue;
    while(next<=arc+distance) {
      const f=(next-arc)/distance,x=a[0]+f*dx,y=a[1]+f*dy,z=a[2]+f*dz;
      const w=s.point(x,y,z);
      points.push({x,y,z,s:next,mv:w.mv,E:w.E,af:null});
      next+=step;
    }
    arc+=distance;
  }
  let index=1;
  for(let i=1;i<points.length-1;i++){
    const v=points[i];
    v.af=(points[i-1].mv-2*v.mv+points[i+1].mv)*1000/(step*step);
    if(Math.abs(v.af)>Math.abs(points[index].af))index=i;
  }
  return {gid,points,index,step,length:arc};
}
function section(s) {
  const o=s.options;
  let a=Math.min(0,s.z??0)-20, b=Math.max(LAST_LAYER,s.z??0)+20;
  const span=Math.max(386,(b-a)*1.87,o.mode==='supra'?1120:0);
  const x0=310-span/2, x1=310+span/2;
  const nx=273, ny=Math.max(125,Math.round((b-a)*272/span)+1);
  return {x0,x1,y0:a,y1:b,nx,ny,at:o.y,...s.grid(x0,x1,a,b,nx,ny,o.y,s.peak)};
}
function plane(s,id) {
  const z=graph.cells[id].z, x0=133, x1=487, y0=-118,y1=118;
  const nx=193, ny=129;
  return {x0,x1,y0,y1,nx,ny,at:z,...s.gridXY(x0,x1,y0,y1,nx,ny,z,s.peak)};
}
function scale(s) {
  // The displayed reference uses the largest |passive voltage| at the
  // waveform boundaries and a set of early & late samples. Fixed in time.
  const q=new Set(breaks(s));
  for(let i=0;i<18;i++) q.add(s.duration*(i/18)**2);
  let vmax=0;
  for(const t of q) {
    const a=s.frame(t);
    for(let j=0;j<a.length;j++) if(Math.abs(a[j])>vmax) vmax=Math.abs(a[j]);
  }
  return vmax;
}
function send(msg,transfer=[]) { self.postMessage(msg,transfer); }
function comparison(s,id) {
  const g=s.grid(140,480,0,LAST_LAYER,101,49,s.options.y,s.peak);
  const {top,tTop}=trace(s,id);
  const u=s.cell(id,s.peak);
  return {
    ...metadata(s), id, top,tTop, E:u.E, light:u.light,
    map:{nx:101,ny:49,data:s.options.mode==='opto'?g.light:g.E}
  };
}
let tableLoad;
async function loadCableTable(src){
  const part=async(index)=>{
    const url=new URL(src);
    if(index!=null)url.pathname+='.'+index;
    const response=await fetch(url);
    if(!response.ok || response.headers.get('content-type')?.startsWith('text/html'))
      throw Error('Missing cable data, part '+String(index));
    return response.arrayBuffer();
  };
  let bytes;
  // File storage is split on the host. Header, DEFLATE stream and checksum
  // are one continuous gzip member, so join all parts before decoding.
  try {
    const head=await part(0);
    const parts=await Promise.all([1,2,3,4].map(part));
    bytes=await new Blob([head,...parts]).arrayBuffer();
  } catch(_) {
    bytes=await part(null);
  }
  const header=new Uint8Array(bytes,0,2);
  if(header[0]===31 && header[1]===139) {
    const gz=new Response(bytes).body.pipeThrough(new DecompressionStream('gzip'));
    bytes=await new Response(gz).arrayBuffer();
  }
  return fields.install(new Uint16Array(bytes));
}
self.onmessage = async ({data:q})=>{
  const {cmd,seq,id,request}=q;
  try {
    if(cmd==='init'){
      importScripts(q.fieldURL);
      fields=self.RetinaFields;
      if(!fields || !fields.solve) throw new Error('No field solver at the configured location.');
      graph=q.graph;axons=q.axons;engineURL=q.engineURL;
      let fallback='';
      if(typeof fields.install==='function'){
        try {await (tableLoad ||= loadCableTable(q.tableURL||new URL('table.bin',q.fieldURL)));}
        catch(e){fallback='Cable data unavailable. Using two compartments per modeled cell. '+e.message;}
      }
      send({cmd,fallback,modes:Object.fromEntries(MODES.map(k=>[k,fields.defaults(k)]))});
      return;
    }
    if(cmd==='solve') {
      const start=performance.now();
      const s=fields.solve(graph,options(q.opts,q.raster),axons);
      const t=q.t==null?(s.options.mode==='prima'?Math.min(1,s.options.width*.2):
             s.options.mode==='opto'?(s.photoPeak||s.peak):s.peak):Math.min(s.duration,q.t);
      const result={cmd,seq,request,meta:metadata(s),base:s.base,vmax:scale(s),
                    state:state(s,id,t),trace:trace(s,id),profile:axonProfile(s,id),section:section(s),plane:plane(s,id)};
      serial=seq;model=s;
      result.elapsed=performance.now()-start;
      send(result);
      return;
    }
    if(seq!==serial || !model)return;
    const s=model;
    switch(cmd) {
      case 'frame': {
        const u=state(s,id,q.t);
        send({cmd,seq,request,state:u},[u.frame.buffer]);
        break;
      }
      case 'pick':
        send({cmd,seq,request,state:state(s,id,q.t),trace:trace(s,id),profile:axonProfile(s,id),plane:plane(s,id)});
        break;
      case 'compare': {
        // One alternate at a time; the main thread may cancel the sequence.
        const alt=q.opts.mode===s.options.mode?s:fields.solve(graph,options(q.opts,q.raster),axons);
        send({cmd,seq,request,comparison:comparison(alt,id)});
        break;
      }
      case 'pulse': {
        if(!self.VisionPhys) importScripts(engineURL);
        const pulse=self.VisionPhys.pulse(s);
        send({cmd,seq,request,pulse},pulse.samples.map(a=>a.buffer));
        break;
      }
      case 'data':
        send({cmd,seq,request,t:q.t,photo:s.photo(q.t),frame:s.frame(q.t),wave:s.wave(q.t)});
        break;
      default:throw new Error('Unsupported field experiment.');
    }
  } catch(e){
    send({cmd:'error',for:cmd,seq,request,message:String(e?.message||e)});
  }
};
