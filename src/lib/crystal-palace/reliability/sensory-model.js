// Two dry, normalized teaching adapters. These projections illustrate how
// the topology of a particular device affects a model signal. They predict
// neither perception nor physiology, and contain no stimulator settings.
import {layersAt,ANATOMY_VERSION} from '../../retina-lab/anatomy.mjs';
import {retinalSurface,retinalToVisual} from '../../retina-lab/coordinates.mjs';
import atlas from '../../cochlear/atlas-reference.json' with {type:'json'};
import {device} from './durability.js';
import {padMap,projectSite} from '../interface/record.js';

// Derived centerline, Sieber et al., OpenEar ZETA, CC BY 4.0
// https://doi.org/10.5281/zenodo.1473724. The normalized display span is
// inherited from the atlas and is explicitly not an anatomical place map.
export const spine=atlas.centerline;
export const solver='CP-SENSE/1';
export const instruments={
  '15-14':{name:'Retinal array',mode:'field',eye:true,trim:0x1a7669},
  '15-10':{name:'Retinal OCT',mode:'scan',eye:true,trim:0x256188},
  '15-11':{name:'Retinal response',mode:'wave',eye:true,trim:0x9a573b},
  '15-13':{name:'Cochlear array',mode:'spiral',eye:false,trim:0x344f75},
  '15-12':{name:'Auditory response',mode:'wave',eye:false,trim:0x763b47}
};
export const sources=['TEST','SWEEP','SOLO','IV'];
export const gaps=[20,60,100,160,240];
export const side=45,traceLength=96;
export const visualSpan=5;
export const fraction=i=>spine.arcMm[i]/spine.lengthMm;
const four=[0,1,2,3],gaussian=x=>Math.exp(-.5*x*x);
const rounded=n=>Math.round(n*1e5)/1e5;
const onChart=x=>Math.min(1,Math.max(0,x));

export function landmark(place){
  const segment=onChart(place)*spine.lengthMm;
  const j=spine.arcMm.findIndex(x=>x>=segment);
  if(j<=0)return spine.displayPoints[j===0?0:spine.displayPoints.length-1].slice();
  const t=(segment-spine.arcMm[j-1])/(spine.arcMm[j]-spine.arcMm[j-1]);
  return spine.displayPoints[j-1].map((x,i)=>x+t*(spine.displayPoints[j][i]-x));
}

// Plate positions use the drawing's physical micrometres. An open tail
// eliminates a path into a contact, not the engraved contact itself.
function sites(s,item,turn){
  const assembly=device(s,item);
  if(!assembly)return padMap(s,'rec-ref').map(p=>projectSite(p.xy,turn));
  const {attach,pattern:p}=assembly,d=p.design;
  return [d.spacing/2+d.offset,-d.spacing/2].map(y=>
    projectSite([p.dx+(attach?.x??0),p.dy+(attach?.y??0)+d.bend+y],turn));
}
export function identity(s,item){
  const assembly=device(s,item);
  if(assembly)return {item,serial:assembly.serial,revision:assembly.rev};
  return {item,serial:item==='rec-ref'?'REF':'SENSE-4',revision:0};
}
function same(a,b){
  return a&&a.serial===b.serial&&a.revision===b.revision;
}
export function input(s,item){
  const key=identity(s,item),clip=s.lab.record?.clip;
  const matches=f=>f.item===item&&same(f.sample,key)&&
      !(f.volume?.missing!=null&&f.volume.missing===f.volume.index);
  const archived=s.lab.archive?.saved.findLast(matches);
  const image=s.lab.imaging?.frames.findLast(matches)??archived;
  const direct=same(clip,key)?clip:null;
  const fromArchive=direct?null:s.lab.archive?.saved.findLast(f=>matches(f)&&f.signal);
  const link=direct??fromArchive?.signal;
  return {link,signal:link?{n:link.n,origin:direct?'IV':'V'}:null,
    image:image?{id:image.id,n:image.n}:null};
}

// Keep the terminal order of the physical connector. Read by patched net,
// never by recorder channel number. Replay uses 64 normalized peak bins,
// preserving real zeros and silences from disconnected inputs.
function drive(terminal,controls,link){
  const {source,channel}=controls;
  const c=source===3?link?.channels.find(x=>x.live&&x.terminal===terminal):null;
  if(source===3&&(!c||!c.trace.length))return {absent:true,signal:[],amplitude:0};
  const signal=Array.from({length:64},(_,i)=>{
    if(c){
      let peak=0;
      for(let k=i*4;k<i*4+4;k++)peak=Math.max(peak,Math.abs(c.trace[k]??0));
      return rounded(peak/(100*link.gain));
    }
    if(source===2&&terminal!==channel)return 0;
    return rounded(gaussian((i-8-(source===1?terminal*13:0))/1.6));
  });
  return {signal,amplitude:Math.max(...signal),input:c?link.channels.indexOf(c):null,
    clipped:!!c?.clipped};
}

export function recipe(s,id,item,m){
  const {eye}=instruments[id],key=identity(s,item),{link,image,signal}=input(s,item);
  const {turn,channel,source,position,gap,muted}=m;
  const controls={turn,channel,source,position,gap,muted};
  const board=device(s,item),pads=board?padMap({assembly:board},'board'):padMap(s,'rec-ref');
  const width=board?64+board.pattern.bias:64;
  const shape=board?board.pattern.design.shape:'round';
  const points=sites(s,item,turn).map(([x,y])=>{
    if(eye){
      const yUm=y+position*60;
      return {x,y:yUm,z:retinalSurface(x,yUm),...retinalToVisual(x,yUm)};
    }
    // A magnified, schematic adapter fans the planar chip out along the
    // atlas. The physical PCB never becomes a curved implanted array.
    const place=onChart(.5+position*.045+y/1650+x/3300);
    return {x,y,place,point:landmark(place)};
  });
  const z0=eye?Math.max(...points.map(p=>p.z))+gaps[gap]:gaps[gap];
  for(const p of points)p.clearance=z0-(p.z??0);
  const channels=four.map(n=>{
    const p=pads[n],d=drive(n,controls,link),location=points[p.site];
    const status=p.status!=='OK'?p.status:d.absent?'NO INPUT':muted&(1<<n)?'MUTE':'OK';
    // Two terminals of one board trace each account for half the same site.
    // Never normalize by the active count; a mute cannot amplify its peers.
    const response=status==='OK'&&location
      ?(board?.5:1)/(1+p.resistance/1000)/(1+(location.clearance/155)**2):0;
    return {n,site:p.site??null,status,weight:response,level:response*d.amplitude,
      input:d.input??null,clipped:!!d.clipped,wave:d.signal};
  });
  return {...key,id,solver,anatomy:eye?ANATOMY_VERSION:atlas.schema,
    signal:source===3?signal:null,image,controls,width,shape,z0,points,channels};
}

// The field and time responses are deterministic linear superpositions.
// Keep them uncompressed during comparison; clamp only for the display.
export function contribution(record,n){
  const {id,channels,points,width,shape}=record,{mode,eye}=instruments[id];
  const c=channels[n],p=points[c.site];
  const size=mode==='wave'?traceLength:eye?side*side:spine.arcMm.length;
  const out=new Float64Array(size);
  if(!c.level)return out;
  if(mode==='wave'){
    // Reduced filters in dimensionless frame bins. Their different
    // transient shapes are visual cues only, not ERG or ABR predictions.
    const delay=eye?4+Math.hypot(p.x,p.y)/140:2+9*p.place;
    const support=eye?30:16;
    for(let j=0;j<c.wave.length;j++){
      const a=c.weight*c.wave[j];
      if(!a)continue;
      for(let k=j;k<Math.min(size,j+support);k++){
        const t=k-j-delay;
        const kernel=eye?-.31*gaussian((t-1)/1.8)+.22*gaussian((t-9)/3.6):
          .37*gaussian(t/1.1)-.28*gaussian((t-2.8)/1.2)+.12*gaussian((t-6)/1.6);
        out[k]+=a*kernel;
      }
    }
  }else if(eye){
    const projected=width*(shape==='square'?Math.sqrt(4/Math.PI):1);
    const sigma=Math.hypot(projected/3,52,p.clearance*.6)*.00356;
    const scale=visualSpan/(side-1);
    for(let j=0;j<side;j++)for(let i=0;i<side;i++){
      const x=i*scale-visualSpan/2,y=visualSpan/2-j*scale;
      out[j*side+i]=c.level*gaussian((x-p.xDeg)/sigma)*gaussian((y-p.yDeg)/sigma);
    }
  }else{
    const sigma=.032+p.clearance/4000;
    for(let i=0;i<size;i++)out[i]=c.level*gaussian((fraction(i)-p.place)/sigma);
  }
  return out;
}
export function predict(record){
  const values=contribution(record,0);
  for(let n=1;n<4;n++){
    const c=contribution(record,n);
    for(let j=0;j<values.length;j++)values[j]+=c[j];
  }
  return values;
}
export function difference(current,reference){
  if(!current||!reference||current.solver!==solver||reference.solver!==solver||
     current.serial!==reference.serial||current.item!==reference.item||current.id!==reference.id||
     current.anatomy!==reference.anatomy)return null;
  const now=predict(current),before=predict(reference);
  let peak=0,sum=0;
  for(let i=0;i<now.length;i++){
    const delta=now[i]-before[i];
    peak=Math.max(peak,Math.abs(delta));sum+=delta*delta;
  }
  return {peak,rms:Math.sqrt(sum/now.length),before};
}
// Side section through the highlighted terminal. OCT-style bands sample
// the same nine layer boundaries and curved reference as the retina lab.
export function section(record){
  const selected=record.points[record.channels[record.controls.channel].site];
  const x=selected?.x??0;
  return Array.from({length:121},(_,i)=>{
    const y=(i-60)*12;
    return {x,y,surface:retinalSurface(x,y),layers:layersAt(x,y)};
  });
}
