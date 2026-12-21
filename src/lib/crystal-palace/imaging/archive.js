// The detector queue is volatile. The physical write-once cartridge holds
// independently replayable model inputs. Neither A/B indexing nor a fresh
// signal acquisition rewrites an older data set.
import {frames,hasData,isSpecimen,loaded,sample as seatedSample} from './session.js';
import {heightAt,fromField} from './specimen.js';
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
  if(!clip||!['board','rec-ref'].includes(f.item)||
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
export function compare(a,b){
  if(!readable(a)||!readable(b))return {error:'Unsupported frame version'};
  if(missing(a)||missing(b))return {error:'Missing plane · no interpolation'};
  if(tilted(a)||tilted(b)||a.view.parallax||b.view.parallax)
    return {error:'Oblique projection · compare side by side'};
  if(!sameSample(a.sample,b.sample))return {error:'Different specimen or revision'};
  const [x,y,u,v]=bounds(a),[X,Y,U,V]=bounds(b);
  const left=Math.max(x,X),right=Math.min(u,U),bottom=Math.max(y,Y),top=Math.min(v,V);
  if(left>=right||bottom>=top)return {error:'Fields do not overlap'};
  return {dx:round((X+U-x-u)/2),dy:round((Y+V-y-v)/2),
    width:round(right-left),height:round(top-bottom),x:(left+right)/2,y:(top+bottom)/2};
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
        a.display=cycle(a.display+dir,3);
        return ok(['Side by side','Registered wipe','Single replay A'][a.display]);
      }
      if(op==='split'){
        a.split=cycle(a.split+dir,11);a.display=1;
        return ok('Registered wipe · '+a.split*10+'%');
      }
      if(op==='mark'){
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
  return id===gpu?'Select A and B · turn WIPE to register':'Select a frame and section · press SOLVE';
}
