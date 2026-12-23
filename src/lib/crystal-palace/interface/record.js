// The passive receiver is a dry, synthetic four-input test adapter. A reference
// tile has four independent sites. An as-built Phase II die has *two* metal
// traces brought out at four ends, so its inputs are not independent sites.
import {probeItem,selected,located,choose} from '../foundry/device.js';
import {terminalPair,wireOhms} from '../assembly/network.js';
import {getContactGeometry,getDeviceModel} from '../../devices/catalog.js';
import {electrical} from '../foundry/pattern.js';

export const ids=['10-11','10-09','10-10','01-05','10-12','10-13','10-14','10-15'];
const four=[0,1,2,3],number=i=>i+1;
export const leads=four.map(i=>'rec-lead'+number(i));
const parks=four.map(i=>'rec-park'+number(i));
const inputs=four.map(i=>'rec-in'+number(i));
export const jacks=[...parks,...inputs];
export const items={
  'rec-ref':['Dry reference tile','rec-home'],
  'rec-reel':['Signal cartridge','rec-writer'],
  'rec-array':['Six-field reference','rec-shelf'],
  'rec-gauge':['Dry fit standard','rec-rest'],
  ...Object.fromEntries(leads.map((id,i)=>[id,['N'+number(i)+' lead',parks[i]]]))
};
export function initial(){
  return {locked:false,aux:false,turn:0,gain:0,filter:false,clip:null,count:0,
    channel:0,threshold:2,review:null,well:0,bank:0,site:0,
    gap:4,offset:0,shape:0,key:1,match:null};
}
const good=message=>({ok:true,message}),bad=message=>({ok:false,message});
const cycle=(i,delta,n)=>(i+delta+n)%n;
const at=(s,id,slot,held)=>s.locations[id]===slot&&!held.includes(id);
const carrier=(s,held)=>['rec-ref','board',probeItem].find(k=>at(s,k,'rec-dock',held));
export function access(s,id,slot,held=[],leaving=false){
  const r=s.lab.record;
  if(id===probeItem){
    if(!s.lab.probe)return bad('Transfer a finished probe first');
    if(slot==='09-03'){
      if([s.locations.hi,s.locations.lo].some(k=>k.startsWith('tp')))return bad('Park HI and LO before moving the probe');
      return good('Dry path · HI / LO at N1–2 or N3–4');
    }
    if(slot!=='rec-dock')return bad('Use the recording dock, test fixture, optics or durability');
    if(!r.locked)return good('Probe carrier · clamp to record');
  }
  if(slot==='rec-dock'){
    if(r.locked)return bad('Release the clamp at 10-11');
    if(id==='rec-ref'||(id==='board'&&s.assembly?.mounted&&s.assembly.routed))return good('Seat on the indexing table');
    return bad('Use the reference or a mounted board');
  }
  if(id==='rec-gauge'&&slot==='rec-cradle'&&r.gap<3+Math.abs(r.offset)*1.5)
    return bad('Open the gauge jaws and centre the stage');
  if(!Object.hasOwn(items,id))return bad('Use the recording adapter');
  if(slot===items[id][1])return good(items[id][0]+' parked');
  if(leads.includes(id)&&inputs.includes(slot))return good(items[id][0]+' → CH '+(inputs.indexOf(slot)+1));
  if(id==='rec-reel'&&slot==='rec-reader')return good('Review cartridge');
  if(id==='rec-array'&&slot==='rec-arrayDock')return good('Reference plate seated');
  if(id==='rec-gauge'&&slot==='rec-cradle')return good('Fit gauge seated');
  return bad('Use a matching seat');
}

// Micrometres on the projected test field, positive y toward the back. The
// unrotated coordinates are always the source of a pose, never the last read.
const sites=[[-90,90],[90,90],[-90,-90],[90,-90]];
export function projectSite([x,y],turn){
  for(let n=0;n<turn;n++)[x,y]=[y,-x];
  return [x||0,y||0];
}
export function padMap(s,id){
  if(id==='rec-ref')return four.map(site=>({site,xy:sites[site],resistance:0,status:'OK'}));
  if(id===probeItem){
    // Four consecutive physical inputs, starting at the selected site.
    // Use a local field centred at N1 without rescaling contact pitch.
    const first=selected(s);
    return four.map(i=>{
      const path=selected(s,i);
      if(!path)return {status:'NO SITE'};
      if(path.kind!=='electrode')return {status:'NO INPUT'};
      if(path.open)return {status:'OPEN'};
      if(!located(path)||!located(first))return {status:'NO XY'};
      if(!(path.areaUm2>0))return {status:'COVERED'};
      if(!Number.isFinite(path.gain)||path.impedanceOhm==null)return {status:'NO AC'};
      return {site:path.id-1,xy:[path.xUm-first.xUm,path.yUm-first.yUm],
        resistance:path.seriesOhm,impedanceOhm:path.impedanceOhm,gain:path.gain,status:'OK'};
    });
  }
  if(!id)return four.map(()=>({status:'NO TILE'}));
  const p=s.assembly,w=p.pattern,d=w.design;
  const top=d.spacing/2+d.bend+d.offset+w.dy,bottom=d.bend-d.spacing/2+w.dy;
  const wires=p.bonds.filter(b=>b&&!b.broken);
  const bridge=electrical(w,0,2).ohms!==null||wires.some(a=>wires.some(b=>a.net===b.net&&(a.pad<2)!==(b.pad<2)));
  return four.map(terminal=>{
    const wire=wires.find(b=>b.net===terminal);
    if(!wire)return {status:'NO BOND'};
    const {pad}=wire,site=pad<2?0:1;
    // This model places P1 and P2 either side of contact A. The seeded
    // open interrupts the right branch beyond the contact. A missing
    // bond or that crack does not invalidate the left branch.
    if(Math.max(Math.abs(w.dx),Math.abs(w.dy))>=90+w.bias/2)return {status:'OFF PAD'};
    if(w.fault==='open'&&pad===1)return {status:'OPEN'};
    const mate=wires.find(b=>b.pad===(pad^1));
    const pair=mate&&mate.net!==terminal?terminalPair(p,terminal,mate.net).ohms:null;
    const resistance=pair==null?wireOhms(wire)+(electrical(w,pad,pad^1).ohms??0)/2:pair/2;
    return {site,pad,xy:[w.dx+(p.attach?.x??0),(site===0?top:bottom)+(p.attach?.y??0)],
      shape:d.shape,resistance,status:bridge?'BRIDGE':'OK'};
  });
}
const peaks=[[42,156],[61,192],[77,211],[52,118,203],[34,102,180],[48,130]];
const gaussian=x=>Math.exp(-x*x/2);
function wave(i,source){
  let v=0;
  for(const center of peaks[source]){
    const t=i-center;
    v+=.14*gaussian((t+4)/1.9)-gaussian(t/1.55)+.39*gaussian((t-5)/3.2);
  }
  return v;
}
// One 25.6 ms synthetic frame at 10 kHz, units µV. Add coherent hum and
// stage vibration separately from independent per-input digitizer noise.
const windows=peaks.map((_,i)=>Array.from({length:256},(_,k)=>wave(k,i)));
const phase=2*Math.PI/1e4;
function frame(index,source,amplitude,links,gain,filtered){
  const trace=[];
  let seed=0x57cd8+index*1327+source*679,baseline=0;
  const hum=links.shield?1.2:7.5,vibration=links.isolated?.65:4;
  let clipped=0;
  for(let k=0;k<256;k++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=(seed/4294967296-.5)*6;
    const raw=amplitude*windows[source][k]+hum*Math.sin(k*phase*60)+vibration*Math.cos(k*phase*22)+noise;
    baseline+=.08*(raw-baseline);
    const sample=(raw-(filtered?baseline:0))*gain;
    if(Math.abs(sample)>=200)clipped++;
    trace.push(Math.max(-200,Math.min(200,Math.round(sample*10)/10)));
  }
  return {trace,clipped};
}

// Count negative crossings at the threshold and enforce an eight-sample
// refractory window. A flat or missing trace contributes no detections.
export function features(trace,threshold=30){
  const crossings=[];
  let sum=0,peak=0,last=-8;
  for(let i=0;i<trace.length;i++){
    const v=trace[i];
    sum+=v*v;peak=Math.max(peak,Math.abs(v));
    if(v<=-threshold&&(i===0||trace[i-1]>-threshold)&&i-last>=8){
      crossings.push(i);last=i;
    }
  }
  return {rms:trace.length?Math.sqrt(sum/trace.length):0,peak,first:crossings[0]??null,events:crossings.length,crossings};
}
export const thresholds=[10,20,30,50,80,120,160],gains=[1,2,4,8];
const cache=new WeakMap();
export function sample(s,held=[]){
  const r=s.lab.record,links=s.lab.links,id=carrier(s,held),{source,pattern,isolated,shield}=links;
  const article=id===probeItem?s.lab.probe:null;
  const serial=article?.serial??(id==='board'?s.assembly.serial:id?'REF':'EMPTY');
  const revision=article?.rev??(id==='board'?s.assembly.rev:0);
  const {turn,locked,filter,aux}=r,gain=gains[r.gain];
  const drive=aux?links.probe:1;
  const routed=inputs.map(slot=>leads.findIndex(k=>at(s,k,slot,held)));
  const key=[aux,drive,serial,revision,article?.channel,source,pattern,isolated,shield,turn,locked,gain,filter,...routed].join('|');
  const prev=cache.get(s);
  if(prev?.key===key&&prev.model===r&&prev.package===s.assembly)return prev.reading;
  const origin=sites[source];
  const pads=padMap(s,id).map((pad,i)=>{
    if(!pad.xy)return {...pad,amplitude:0};
    const xy=projectSite(pad.xy,turn);
    // A dual-ended board has contacts A/B. The registration mask covers
    // independent site numbers, so both ends of a covered trace lose pickup.
    const masked=pattern===(article?i:pad.site)+1;
    const weight=([x,y])=>112/Math.sqrt(1+((origin[0]-x)**2+(origin[1]-y)**2)/40**2);
    const pickup=pad.status==='BRIDGE'?weight(xy)/2:weight(xy);
    return {...pad,xy,status:masked?'MASK':pad.status,amplitude:masked?0:article?pickup*pad.gain:pickup/(1+pad.resistance/1000)};
  });
  if(id==='board'){
    const mixed=[0,1].map(site=>pads.find(p=>p.site===site&&p.status==='BRIDGE'));
    if(mixed.every(Boolean)){
      const amplitude=mixed[0].amplitude+mixed[1].amplitude;
      for(const p of pads)if(p.status==='BRIDGE')p.amplitude=amplitude;
    }
  }
  const channels=routed.map((terminal,index)=>{
    const pad=pads[terminal];
    const status=!pad?'UNPLUGGED':!id?'NO TILE':!locked?'UNLOCKED':!drive?'NO TIP':pad.status;
    const live=status==='OK'||status==='BRIDGE';
    const amplitude=live?pad.amplitude*drive:0;
    const signal=live?frame(index,source,amplitude,links,gain,filter):{trace:[],clipped:0};
    return {index,terminal:terminal<0?null:terminal,site:pad?.site??null,live,status,amplitude,...signal,...features(signal.trace)};
  });
  const reading={serial,revision,...(article?{probeChannel:article.channel}:{}),source,origin,turn,locked,gain,filter,
    shield,isolated,pattern,pads,channels,aux,drive};
  cache.set(s,{key,reading,model:r,package:s.assembly});
  return reading;
}
// Replay pages are groups of 32 physical addresses from our pinned 1.0
// geometry. They make no claim about hardware channel multiplexing.
export const probe=getDeviceModel('BTSD-0004');
let geometry;
export function depthTrace(r){
  geometry??=getContactGeometry(probe);
  const address=r.bank*32+r.site;
  const {id,positionMm}=geometry[address],depth=Math.round(1000*(probe.length-positionMm[2]));
  const peak=120/(1+((depth-2350)/1700)**2);
  return {id,address,depth,x:Math.round(positionMm[0]*1000),trace:windows[r.bank%4].map(v=>v*peak)};
}
export function wellTrace(r){
  return windows[r.well].map(v=>r.well===5?0:v*(108-r.well*8));
}
export function operate(s,control,dir=1,held=[]){
  const r=s.lab.record,{links}=s.lab,here=carrier(s,held);
  const dial=(key,n)=>r[key]=cycle(r[key],dir<0?-1:1,n);
  switch(control){
    case 'record:10-11:path':
      if(here!==probeItem)return bad('Seat a Foundry probe to select a path');
      if(r.locked)return bad('Release clamp before selecting the first path');
      return choose(s,dir);
    case 'record:10-11:lock':
      if(!here&&!r.locked)return bad('Seat a tile or assembled board first');
      r.locked=!r.locked;return good(r.locked?'Clamp engaged':'Clamp released');
    case 'record:10-11:turn':
      if(r.locked)return bad('Release clamp before indexing');
      if(!here)return bad('Seat the tile first');
      return good(90*dial('turn',4)+'° clockwise from datum');
    case 'record:10-11:probe':
      r.aux=!r.aux;return good(r.aux?'Source coupled through 10-07 tip':'Source coupled directly');
    case 'record:10-11:source':
      links.source=cycle(links.source,dir<0?-1:1,4);return good('Test source S'+(links.source+1));
    case 'record:10-10:gain':return good('Gain ×'+gains[dial('gain',gains.length)]);
    case 'record:10-10:filter':
      r.filter=!r.filter;return good(r.filter?'Baseline rejected':'Wideband');
    case 'record:10-10:take':{
      if(!at(s,'rec-reel','rec-writer',held))return bad('Return signal cartridge to recorder');
      const q=sample(s,held);
      if(!q.channels.some(c=>c.live))return bad('Clamp a tile and patch a live input');
      r.clip={...structuredClone(q),n:++r.count};r.review=null;
      const {n,serial,turn,source,channels}=r.clip;
      return {...good('Frame '+n+' stored · take cartridge to 01-05'),
        reading:{n,serial,turn,source,...(q.probeChannel?{revision:q.revision,probeChannel:q.probeChannel}:{}),rms:channels.map(c=>c.live?c.rms:null)}};
    }
    case 'record:01-05:channel':return good('Read CH '+(dial('channel',4)+1));
    case 'record:01-05:threshold':return good('Threshold −'+thresholds[dial('threshold',thresholds.length)]+' µV');
    case 'record:01-05:analyze':{
      if(!at(s,'rec-reel','rec-reader',held)||!r.clip)return bad('Insert a recorded cartridge');
      const ch=r.clip.channels[r.channel];
      if(!ch.live)return bad('No signal on this input at capture');
      const threshold=thresholds[r.threshold],m=features(ch.trace,threshold);
      r.review={...m,n:r.clip.n,index:r.channel,threshold,clipped:ch.clipped};
      return {...good('Frame '+r.clip.n+' · '+m.events+' crossings'),reading:r.review};
    }
    case 'record:10-12:well':return good('Well '+(dial('well',6)+1)+' selected');
    case 'record:10-13:bank':return good('Replay block '+(dial('bank',probe.physicalSites/32)+1));
    case 'record:10-13:site':return good('Index '+(dial('site',32)+1));
    case 'record:10-14:gap':
      if(dir<0&&s.locations['rec-gauge']==='rec-cradle'&&r.gap-1<2+Math.abs(r.offset)*1.5)
        return bad('Jaw contact · reverse the dial');
      if(dir<0&&r.gap===0||dir>0&&r.gap===5)return bad('End stop');
      r.gap+=dir<0?-1:1;return good('Gap '+r.gap+' div');
    case 'record:10-14:offset':{
      const next=r.offset+(dir<0?-1:1);
      if(Math.abs(next)>2)return bad('End stop');
      if(s.locations['rec-gauge']==='rec-cradle'&&r.gap<2+Math.abs(next)*1.5)return bad('Open jaws before translating');
      r.offset=next;return good('Offset '+r.offset+' div');
    }
    case 'record:10-15:shape':dial('shape',4);r.match=null;return good('Reference legend '+(r.shape+1));
    case 'record:10-15:key':dial('key',4);r.match=null;return good('Compare legend '+(r.key+1));
    case 'record:10-15:check':
      r.match=r.key===r.shape;return good(r.match?'Legends match · no output':'Labels differ');
    default:return bad('Unrecognized recording control');
  }
}
export function hint(s,id,held=[]){
  const r=s.lab.record;
  if(id==='10-11'&&carrier(s,held)===probeItem)return 'Path '+s.lab.probe.channel+' · '+(r.locked?'Patch N1 at 10-09':'Select PATH and clamp, or grip to carry');
  if(id==='10-11')return !carrier(s,held)?'Place REF or a mounted PCB in the dock':r.locked?'Next · patch the four inputs':'Index the carrier and clamp';
  if(id==='10-09'||id==='10-10'){
    const q=sample(s,held);
    if(!q.locked)return 'Dock and clamp a carrier at 10-11';
    if(!q.drive)return 'Check TIP LINK or the 10-07 tip';
    if(!q.channels.some(c=>c.live))return id==='10-09'?'Patch a live terminal into an input':'Check input paths at 10-09';
    if(id==='10-09')return 'Next · capture at 10-10';
    if(held.includes('rec-reel'))return r.clip?'Carry cartridge to 01-05':'Return cartridge to the recorder';
    if(s.locations['rec-reel']==='rec-reader')return 'Review cartridge at 01-05';
    return r.clip?'Carry cartridge to 01-05':'Set gain and capture a frame';
  }
  if(id==='01-05')return at(s,'rec-reel','rec-reader',held)?'Select channel and threshold · analyze':'Load the cartridge from 10-10';
  if(id==='10-12')return 'Seat the dry array · select a well';
  if(id==='10-13')return 'Select replay block and site index';
  if(id==='10-14')return 'Seat the dry standard · close the jaws';
  return 'Match the two legends · no output';
}
