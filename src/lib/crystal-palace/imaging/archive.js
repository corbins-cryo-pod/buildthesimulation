// The detector queue is volatile. The physical write-once cartridge holds
// independently replayable model inputs. Neither A/B indexing nor a fresh
// signal acquisition rewrites an older data set.
import {frames,hasData,isSpecimen,loaded,sample as seatedSample} from './session.js';
import {heightAt,fromField,toField} from './specimen.js';
import {raster} from './specimen-image.js';
import {sliceRaster} from './volume.js';
import {electrical,makePattern} from '../foundry/pattern.js';

export const ids=['01-06','01-03','01-02'],items={},jacks=[],leads=[];
export const [nas,gpu,cpu]=ids;
export const solver='CP-IMG/1',capacity=64;
const ok=message=>({ok:true,message}),no=message=>({ok:false,message});
const cycle=(x,n)=>(x%n+n)%n;
export function initial(){
  return {locked:Object.fromEntries(ids.map(id=>[id,false])),running:{},saved:[],
    source:null,a:0,b:0,split:5,display:0,comparison:null,
    frame:0,line:0,channel:0,signal:false,result:null};
}
export const deck=id=>'data-'+id;
export function access(s,item,slot,held=[],leaving=false){
  const id=slot.slice(-5),a=s.lab.archive;
  if(!ids.includes(id))return no('Use the archive reader');
  if(slot==='img-'+cpu&&isSpecimen(item)){
    if(a.running[cpu])return no('Wait for the profile solve');
    return ok(leaving?'Lift the carrier':'Reference specimen on the comparator');
  }
  if(item!=='img-data'||slot!==deck(id))return no('Use the image cartridge');
  if(a.locked[id]||a.running[id])return no('Release the drive latch first');
  return ok(leaving?'Cartridge ready':'Pull LATCH to load the drive');
}
// Queue selection follows the newest frame until a detent explicitly pins
// an acquisition number. A dropped frame can never silently become another.
export function source(s){
  const n=s.lab.archive.source,q=frames(s);
  return n===null?q.at(-1):q.find(f=>f.n===n);
}
export function readable(f){
  return !!f&&f.version===1&&f.solver===solver;
}
export function missing(f){
  const v=f?.volume;
  return !!v&&v.missing!=null&&v.index===v.missing;
}
export function sameSample(a,b){
  // Same label alone is insufficient after a new run. The frozen material,
  // pad mask, bonds and coordinate system must all be identical as well.
  return !!a&&!!b&&a.item===b.item&&a.serial===b.serial&&a.revision===b.revision&&
    JSON.stringify(a)===JSON.stringify(b);
}
function signalAtSave(s,f){
  const clip=s.lab.record?.clip;
  if(!clip||!['board','rec-ref','rec-probe'].includes(f.item)||
     (f.item==='rec-probe'&&clip.probeChannel!==f.sample.channel)||
     clip.serial!==f.sample.serial||clip.revision!==f.sample.revision)return null;
  return {n:clip.n,gain:clip.gain,turn:clip.turn,source:clip.source,
    channels:clip.channels.map(c=>({status:c.status,live:c.live,terminal:c.terminal,
      trace:c.trace.slice(),peak:c.peak,rms:c.rms,clipped:c.clipped}))};
}
const label=f=>f.sample.serial+' · r'+f.sample.revision;
export const frameLabel=f=>'#'+f.n+'  '+f.id+'  '+f.mode;
const round=n=>Math.round(n*1e6)/1e6;
// The strain viewer compresses XY in its camera plane. The tilt viewer
// integrates across Z and cannot be inverted by a single XY transform.
export function pose(f){
  if(f.volume?.source==='13-11'){
    const scale=1/(1-f.volume.setting*.01);
    return {...f.view,x:(f.view.x??0)*scale,y:(f.view.y??0)*scale,fov:f.view.fov*scale};
  }
  return f.view;
}
const tilted=f=>f.volume?.source==='13-06'&&f.volume.setting!==0;
function bounds(f){
  const v=pose(f),aspect=v.aspect||16/9;
  const [a,b]=fromField([0,0],v,aspect,1),[c,d]=fromField([aspect,1],v,aspect,1);
  return [Math.min(a,c),Math.min(b,d),Math.max(a,c),Math.max(b,d)];
}
// Registration is evaluated in substrate coordinates, even if a saved
// carrier was indexed a quarter turn. Never fill an absent section or use
// data beyond the common field to fabricate a comparison.
function overlap(a,b,match){
  if(!readable(a)||!readable(b))return {error:'Unsupported frame version'};
  if(missing(a)||missing(b))return {error:'Missing plane · no interpolation'};
  if(tilted(a)||tilted(b)||a.view.parallax||b.view.parallax)
    return {error:'Oblique projection · compare side by side'};
  if(!match(a.sample,b.sample))return {error:'Different specimen or revision'};
  const [x,y,u,v]=bounds(a),[X,Y,U,V]=bounds(b);
  const left=Math.max(x,X),right=Math.min(u,U),bottom=Math.max(y,Y),top=Math.min(v,V);
  if(left>=right||bottom>=top)return {error:'Fields do not overlap'};
  return {dx:round((X+U-x-u)/2),dy:round((Y+V-y-v)/2),
    width:round(right-left),height:round(top-bottom),x:(left+right)/2,y:(top+bottom)/2};
}
export function compare(a,b){
  return overlap(a,b,sameSample);
}

// The display and the line scanner use exactly the same detector pixels.
// At most two native frames are cached. No textures go into the event log.
const detectors=new Map();
export function detectorPlane(f){
  if(detectors.has(f))return detectors.get(f);
  const camera=f.id.startsWith('11-'),width=camera?410:480;
  const height=camera?230:Math.round(width/(f.view.aspect||16/9));
  const plane=f.volume?sliceRaster(f):
    {width,height,pixels:raster(f.sample,width,height,f.view)};
  if(detectors.size>=2)detectors.delete(detectors.keys().next().value);
  detectors.set(f,plane);
  return plane;
}
// Damage comparison is a separate, explicit instrument setting. Only the
// revision and the transition intact -> open may differ. Unchanged geometry
// at a later revision is a valid negative control. Reworked bonds, moved
// die, different wafers and other carriers cannot enter this comparison.
const board=q=>q?.kind==='board'&&['board','dur-ref'].includes(q.item);
function sameBoard(a,b){
  if(!board(a)||
    !a.wafer||!a.serial||a.serial!==b?.serial||!a.pattern||!b.pattern||
    !Number.isInteger(a.revision)||!Number.isInteger(b.revision)||a.revision>=b.revision)return false;
  if(a.pattern.fault!=='none'||!['none','open'].includes(b.pattern.fault))return false;
  return sameSample({...a,revision:b.revision,pattern:{...a.pattern,fault:b.pattern.fault}},b);
}
// A and B can be written to the drive in either order. Only the selected
// pair is eligible. Turning VIEW must never silently replace a selection.
export function tracePair(a){
  const f=a.saved[a.a],g=a.saved[a.b];
  if(!readable(f)||!readable(g))return null;
  if(sameBoard(f.sample,g.sample))return [a.a,a.b];
  if(sameBoard(g.sample,f.sample))return [a.b,a.a];
  return null;
}
// Sample the upper trace at native pixel centres along substrate X. The
// conductor on each side of the witness and a parallel blank on the same
// die define the half-contrast threshold. Recover both edges independently
// of the electrical calculation and the damage flag. Never upsample a gap.
function lineScan(f,x,y,width){
  const {pixels,width:w,height:h}=detectorPlane(f),v=pose(f),pitch=v.fov/w;
  if(!(pitch>0&&pitch<=5)||width<1.6*pitch)return {error:'Too few pixels · try 12-01 at 10×'};
  const intensity=(u,t)=>{
    const [i,j]=toField([u,t],v,w,h).map(Math.floor);
    if(i<0||i>=w||j<0||j>=h)return NaN;
    const p=i+j*w;
    return f.volume?pixels[p]:pixels[p*4+1];
  };
  const side=width/2+12,pts=[];
  const [u,t]=toField([x+58,y],v,w,h).map(n=>Math.floor(n)+.5);
  let X=fromField([u,t],v,w,h)[0];
  if(X<x+58)X+=pitch;
  for(;X<=x+158;X+=pitch){
    const bg=(intensity(X,y-side)+intensity(X,y+side))/2;
    pts.push([X,intensity(X,y)-bg]);
  }
  const shoulder=pts.filter(([u])=>u<x+88||u>x+142);
  const level=shoulder.reduce((sum,p)=>sum+p[1],0)/shoulder.length;
  if(!(Math.abs(level)>24)||shoulder.some(p=>p[1]/level<.6))
    return {error:'Low contrast · refocus in 12-01 Pair'};
  const edge=[];
  for(let i=1;i<pts.length;i++){
    const [x0,a]=pts[i-1],[x1,b]=pts[i];
    if((a/level<.5)!==(b/level<.5))edge.push(x0+(x1-x0)*(.5*level-a)/(b-a));
  }
  const gap=edge.length?edge[1]-edge[0]:0;
  if(edge.length&&(edge.length!==2||gap<2*pitch))return {error:'Unresolved edges · increase magnification'};
  return {pitch:round(pitch),edges:edge.map(round),gap:round(gap)};
}
export function traceChange(first,last){
  const reg=overlap(first,last,sameBoard);
  if(reg.error)return reg;
  const q=first.sample,{dx,dy,design,bias}=q.pattern;
  const x=(q.attach?.x??0)+dx,y=(q.attach?.y??0)+dy+design.spacing/2+design.bend+design.offset;
  const width=design.width+bias;
  if(Math.abs(x+108-reg.x)+50>reg.width/2||Math.abs(y-reg.y)+width/2+12>reg.height/2)
    return {error:'Trace outside shared field · HOME at 5×'};
  const before=lineScan(first,x,y,width),after=lineScan(last,x,y,width);
  if(before.error||after.error)return {error:before.error||after.error};
  return {kind:'Image comparison',mode:'Before / after',a:first.n,b:last.n,solver,
    serial:q.serial,revision:last.sample.revision,registration:reg,
    trace:{x:x+108,y,delta:round(after.gap-before.gap),
      before:{...before,revision:q.revision,ohms:electrical(q.pattern).ohms},
      after:{...after,revision:last.sample.revision,ohms:electrical(last.sample.pattern).ohms}}};
}
export function scanY(f,line){
  return f.sample.height*line/20;
}
// The profile is a forward prediction of top surface relief, including
// wire arches. The DC calculation uses the same sheet solver as Phase II
// and explicitly excludes package leads. It is not an inversion of pixels.
export function profile(f,line){
  const q=f.sample,y=scanY(f,line),h=[];
  for(let i=0;i<=256;i++)h.push(heightAt(q,(i/256-.5)*q.width,y));
  const finite=h.filter(Number.isFinite);
  return {y,h,range:finite.length?round(Math.max(...finite)-Math.min(...finite)):null};
}
function solve(f,line,channel,withSignal){
  const q=f.sample,{y,range}=profile(f,line);
  const reading={kind:'Model cross-section',solver,frame:f.n,serial:q.serial,
    revision:q.revision,y,range};
  if(q.pattern){
    const r=electrical(q.pattern),nominal=electrical(makePattern(q.pattern.design));
    reading.ohms=r.ohms;reading.nominal=nominal.ohms;
    // Virtual 1 mV test load. Power in microwatts is 1/R in this convention.
    reading.microwatts=r.ohms>0?1/r.ohms:null;
    reading.bridge=electrical(q.pattern,0,2).status==='short';
  }
  if(q.film){
    // Earlier stylus and four-point results stay independent of this
    // geometric section. A blank instrument record is not a zero reading.
    reading.film={nm:q.nm,stylus:q.film.height,sheet:q.film.sheet,
      deltaNm:Number.isFinite(q.film.height)&&range!==null?round(1000*range-q.film.height):null};
  }
  if(q.kind==='plate'){
    const fields=flag=>q.part.regions.flatMap((region,i)=>region[flag]?[i+1]:[]);
    reading.plate={id:q.part.id,gridUm:q.gridUm,missing:fields('dropped'),merged:fields('unresolved')};
  }
  if(q.kind==='grid')reading.pitch=q.pitch;
  if(withSignal){
    const ch=f.signal.channels[channel];
    reading.signal={frame:f.signal.n,channel:channel+1,status:ch.status,
      rms:ch.live?ch.rms:null,peak:ch.live?ch.peak:null};
  }
  return reading;
}
export function operate(s,control,dir=1,held=[]){
  const [name,id,op,...extra]=control.split(':'),a=s.lab.archive;
  if(name!=='archive'||extra.length||!ids.includes(id)||![-1,1].includes(dir))return no('Unknown archive control');
  if(a.running[id])return no('Drive busy · wait for completion');
  if(!hasData(s,id,held))return no('Seat the image cartridge from 01-06');
  if(op==='latch'){
    a.locked[id]=!a.locked[id];
    return ok(a.locked[id]?'Drive latched':'Drive ejected · lift the cartridge');
  }
  if(!a.locked[id])return no('Pull the drive latch first');
  if(id===nas){
    const q=frames(s),f=source(s);
    if(!q.length)return no('Capture a field on an imaging instrument');
    if(op==='source'){
      // The last detent after the newest frame is AUTO.
      const pos=a.source===null?q.length:q.findIndex(x=>x.n===a.source);
      a.source=q[cycle((pos<0?q.length:pos)+dir,q.length+1)]?.n??null;
      return ok(a.source===null?'Auto · newest field':frameLabel(source(s)));
    }
    if(op==='write'){
      if(!f)return no('Frame expired · turn SOURCE');
      if(f.version!==1)return no('Unsupported frame version');
      if(a.saved.some(k=>k.n===f.n))return no('Frame already archived');
      if(a.saved.length>=capacity)return no('Cartridge full · archive is read-only');
      a.running[id]={duration:1.2,progress:0,pending:{...structuredClone(f),solver,signal:signalAtSave(s,f)}};
      return ok('Writing '+frameLabel(f));
    }
  }else{
    const n=a.saved.length;
    if(!n)return no('Write a capture at 01-06');
    if(id===gpu){
      if(op==='a'||op==='b'){
        a[op]=cycle(a[op]+dir,n);
        return ok(op.toUpperCase()+' · '+frameLabel(a.saved[a[op]]));
      }
      if(op==='view'){
        const pair=tracePair(a);
        const modes=pair||a.display===3?[0,3,1,2]:[0,1,2];
        a.display=modes[cycle(modes.indexOf(a.display)+dir,modes.length)];
        if(a.display===3){
          [a.a,a.b]=pair;
          // Start left of the witness so both edges of a break are visible.
          a.split=3;
          return ok('Before / after · turn WIPE and press MARK');
        }
        return ok(['Side by side','Registered wipe','Single replay A'][a.display]);
      }
      if(op==='split'){
        a.split=cycle(a.split+dir,11);
        if(a.display===3)return ok('Before / after · '+a.split*10+'%');
        a.display=1;
        return ok('Registered wipe · '+a.split*10+'%');
      }
      if(op==='mark'){
        if(a.display===3){
          const reading=traceChange(a.saved[a.a],a.saved[a.b]);
          if(reading.error)return no(reading.error);
          a.comparison=reading;
          return {...ok('Stored · gap change '+reading.trace.delta.toFixed(1)+' µm'),reading};
        }
        const first=a.saved[a.a],second=a.saved[a.b],reg=compare(first,second);
        if(reg.error&&a.display===1)return no(reg.error);
        const pair=a.display!==2;
        if(!readable(first)||pair&&!readable(second))return no('Unsupported frame version');
        if(missing(first)||pair&&missing(second))return no('Missing plane · unavailable');
        const reading={kind:'Image comparison',a:first.n,b:pair?second.n:null,
          registration:pair&&!reg.error?reg:null,solver,serial:first.sample.serial,revision:first.sample.revision};
        if(pair&&!reg.error&&[first,second].every(f=>Number.isFinite(f.metrics?.distance)))
          reading.spanDelta=round(second.metrics.distance-first.metrics.distance);
        a.comparison=reading;
        return {...ok(pair?'Pair bookmarked':'Replay bookmarked'),reading};
      }
    }
    if(id===cpu){
      if(op==='frame'){
        a.frame=cycle(a.frame+dir,n);a.signal=false;
        return ok(frameLabel(a.saved[a.frame]));
      }
      const f=a.saved[a.frame];
      if(!readable(f)||missing(f))return no('Select a supported plane');
      if(op==='line'){
        a.line=cycle(a.line+10+dir,21)-10;
        return ok('Section Y '+scanY(f,a.line)+' µm');
      }
      if(op==='channel'){
        if(!f.signal)return no('No matching Phase IV frame on this capture');
        a.channel=cycle(a.channel+dir,4);a.signal=true;
        return ok('Phase IV · CH '+(a.channel+1));
      }
      if(op==='trace'){
        if(!f.signal)return no('No matching Phase IV frame on this capture');
        a.signal=!a.signal;
        return ok(a.signal?'Archived signal and relief':'Height profile');
      }
      if(op==='solve'){
        if(held.some(k=>isSpecimen(k)&&s.locations[k]==='img-'+cpu))return no('Finish moving the specimen first');
        if(loaded(s,id,held)&&!sameSample(seatedSample(s,id,held),f.sample))
          return no('Different specimen or revision · remove it for frozen replay');
        a.running[id]={duration:1.1,progress:0,pending:solve(f,a.line,a.channel,a.signal)};
        return ok('Solving '+label(f));
      }
    }
  }
  return no('Unknown archive control');
}
export function complete(s,id){
  const a=s.lab.archive,value=a.running[id]?.pending;
  if(!value)return;
  if(id===nas){
    a.saved.push(value);
    a.a=a.frame=a.saved.length-1;a.b=Math.max(0,a.a-1);a.signal=false;
    // Suggest the latest matching revision when unrelated acquisitions
    // intervene. Keep adjacent images of the same revision together.
    if(board(value.sample)&&!sameSample(value.sample,a.saved[a.b].sample)){
      const match=a.saved.findLastIndex(f=>sameBoard(value.sample,f.sample)||sameBoard(f.sample,value.sample));
      if(match>=0)a.b=match;
    }
    a.display=a.saved.length===1?2:0;
    return {kind:'Image archive',solver,frame:value.n,station:value.id,serial:value.sample.serial,
      revision:value.sample.revision,signal:value.signal?.n??null};
  }
  if(id===cpu){
    a.result=value;
    return value;
  }
}
export function hint(s,id,held=[]){
  const a=s.lab.archive;
  if(!hasData(s,id,held))return 'Seat the image cartridge from 01-06';
  if(a.running[id])return id===nas?'Writing · leave the drive latched':'Solving the archived section';
  if(!a.locked[id])return 'Pull the drive latch to engage';
  if(id===nas){
    if(!frames(s).length)return 'Capture an image at a microscope first';
    return a.saved.some(k=>k.n===source(s)?.n)?'Select another source or release latch':'WRITE copies this frame to the cartridge';
  }
  if(!a.saved.length)return 'Archive a frame at 01-06';
  if(id===gpu&&a.display===3)return 'WIPE across the trace · MARK to store';
  if(id===gpu&&a.display===0&&tracePair(a))return 'VIEW compares board revisions · MARK stores';
  return id===gpu?'Select A and B · turn WIPE to register':'Select a frame and section · press SOLVE';
}
