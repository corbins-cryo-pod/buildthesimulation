// Accelerated *virtual* fixture tests. The beam relation uses mm. Lifetimes,
// exponents, seal factors and the seeded weak section are teaching parameters,
// never measured material constants or service-life predictions.
import {probeItem,selected,condition,wearPath,resistance} from '../foundry/device.js';
import {terminalPair} from '../assembly/network.js';
import {makePattern} from '../foundry/pattern.js';

export const ids=['14-10','14-11','14-12'];
export const items={'dur-ref':['Practice flex board','dur-home']};
export const leads=[],jacks=[];
export const fixtures={
  '14-10':{name:'Cyclic bend',dial:'TRAVEL',unit:' mm',levels:[.15,.3,.6,.9,1.2,1.5],counts:[10,100,500,1000,5000,10000],duration:4},
  '14-11':{name:'Aging bath',dial:'BATH',unit:' °C',levels:[25,35,45,55,65,75],counts:[1,4,16,48,96,192],duration:5},
  '14-12':{name:'Thermal cycles',dial:'SWING',unit:' K',levels:[5,10,20,40,60,80],counts:[5,10,25,50,100,200],duration:4.5}
};
const yes=message=>({ok:true,message}),no=message=>({ok:false,message});
const round=n=>Math.round(n*1e9)/1e9;
const cycle=(x,dir,n)=>(x+dir+n)%n;
const demo=()=>({
  serial:'FLEX-01',rev:1,mounted:true,routed:true,attached:true,sealed:true,seam:-1,coated:false,
  source:'demo',wafer:'FLEX',drawing:1,attach:{x:0,y:0},tools:{},
  pattern:makePattern(),bonds:[0,1,2,3].map(i=>({pad:i,net:i,height:2,broken:false,type:'08-03'}))
});
export function initial(){
  return {reference:demo(),running:{},stations:Object.fromEntries(ids.map(id=>[id,{
    locked:false,mode:false,level:3,count:3,last:null
  }]))};
}
export function loaded(s,id,held=[]){
  return ['board','dur-ref',probeItem].find(item=>s.locations[item]==='img-'+id&&!held.includes(item));
}
export const device=(s,item)=>item===probeItem?s.lab.probe:item==='board'?s.assembly:item==='dur-ref'?s.lab.durability.reference:null;
export function access(s,item,slot,held=[],leaving=false){
  if(slot==='dur-home')return item==='dur-ref'?yes('Practice board parked'):no('Rack reserved for FLEX');
  const id=slot.slice(4),d=s.lab.durability;
  if(slot!=='img-'+id||!ids.includes(id))return no('Use a durability fixture');
  if(d.stations[id].locked||d.running[id])return no('Release the fixture at '+id);
  if(item===probeItem){
    const p=s.lab.probe;
    if(!p||selected(s).kind!=='electrode'||!(p.widthUm>0&&p.thicknessNm>0))
      return no('Needs an electrode with known film thickness and trace width');
  }else if(!device(s,item)?.mounted)return no('Bring FLEX or a mounted board');
  return yes(leaving?'Board released':'On supports · close LOCK');
}
export function withdraw(s,id,item){
  const d=s.lab.durability,t=d.stations[id];
  if(t&&s.locations[item]==='img-'+id){
    delete d.running[id];
    t.locked=t.mode=false;
  }
}
export function settings(id,t){
  const f=fixtures[id];
  return {level:f.levels[t.level],count:f.counts[t.count],duration:f.duration};
}
// End reactions are at x = ±L/2, the central support is displacement driven.
// The elastic neutral-axis profile is continuous in deflection and slope.
// A tangent extension carries each small overhang beyond its support.
export function beam(x,delta,span=40){
  const u=Math.abs(2*x/span);
  return delta*(u>1?-1.5*(u-1):1-1.5*u*u+.5*u*u*u);
}
export const strain=travel=>6*.4*travel/(40*40);
// The chamber uses sinusoidal cycling. The bath uses a first-order saturation
// term. Integrating that term analytically preserves the thermal history if
// the user interrupts a bath and resumes at a different temperature.
export function exposure(p,id,level,count){
  const thickness=(p.thicknessNm??p.pattern.nm)/200;
  const width=(p.widthUm??Math.max(1,p.pattern.design.width+p.pattern.bias))/20;
  const strength=width**.75*thickness**.55;
  if(id==='14-10')return count/740*(strain(level)/.00135)**3.2/strength;
  if(id==='14-11'){
    const elapsed=p.durability?.hours??0;
    const equivalent=count+4*Math.exp(-elapsed/4)*Math.expm1(-count/4);
    const barrier=(p.coated?2.6:1)*(p.seam>=0?.35:1);
    return equivalent*2**((level-25)/10)/(640*strength*barrier);
  }
  return count/90*(level/40)**2.35/strength;
}
// Read through the same bond topology as the source meter. Keep the physical
// pad pair distinct from the external terminal numbers after manual remapping.
function pair(p,pad){
  const terminals=[pad,pad+1].map(i=>p.bonds.find(b=>b?.pad===i&&!b.broken)?.net??null);
  const [a,b]=terminals;
  const valid=a!==null&&b!==null&&a!==b;
  return {pair:terminals,ohms:valid?terminalPair(p,a,b).ohms:null};
}
export function continuity(p,s){
  if(p.wear)return condition(s);
  return {revision:p.rev,...pair(p,0),other:pair(p,2)};
}
export function obstacle(p,s){
  if(p.wear)return resistance(selected(s))>0?null:'Need a continuous dry lead · use proof';
  if(p.durability?.failed)return 'P2 already open · inspect at 12-01';
  if(p.pattern.fault!=='none')return 'Existing defect · use PROOF';
  const {pair:[a,b],ohms}=continuity(p);
  if(ohms===null)return 'P1–P2 not continuous · check bonds';
  if(p.bonds.filter(w=>w&&!w.broken&&(w.net===a||w.net===b)).length!==2)
    return 'Shared terminal · cannot isolate P2';
  return null;
}
function evidence(s,item,p,pair){
  if(item!=='board'&&item!==probeItem)return {};
  const matches=o=>o?.serial===p.serial&&o.revision===p.rev&&
    (item!==probeItem||(o.probeChannel??o.channel)===p.channel);
  const meter=p.meters?.['09-03']?.saved;
  const film=s.lab.links?.film,clip=s.lab.record?.clip;
  const img=s.lab.imaging?.frames?.findLast(f=>f.item===item&&matches(f.sample));
  return {
    bench:matches(meter)&&pair.includes(meter.a)&&pair.includes(meter.b)?meter.ohms:null,
    capture:matches(clip)?clip.n:null,image:img?.n??null,
    // Witness thickness is reference metadata, not the film on this device.
    witness:film?{serial:film.serial,nm:film.nm,revision:film.revision}:null
  };
}
// A run has one source and one frozen recipe. Stops commit only the delivered
// dose. A proof is a reversible check on the unmodified article.
function begin(s,id,t,item){
  const p=device(s,item);
  if(t.mode){
    const reason=obstacle(p,s);
    if(reason)return no(reason);
  }
  const before=continuity(p,s);
  const {level,count}=settings(id,t);
  const control=structuredClone(p.durability?.control??before);
  s.lab.durability.running[id]={...settings(id,t),progress:0,item,serial:p.serial,
    seeded:t.mode,before,control,evidence:evidence(s,item,p,before.pair),
    hours:p.durability?.hours??0,start:p.durability?.damage??0,possible:exposure(p,id,level,count)};
  return yes((t.mode?'Seeded exposure':'Proof only')+' · RUN stops');
}
export function elapsed(id,job){
  return id==='14-11'?round(job.count*job.progress):Math.floor(job.count*job.progress+1e-9);
}
function settle(s,id,stopped){
  const d=s.lab.durability,t=d.stations[id],job=d.running[id];
  if(!job)return null;
  const {before,item,serial,seeded,control,start,level,evidence}=job;
  const p=device(s,item);
  t.mode=false;
  if(loaded(s,id)!==item||p.serial!==serial||p.rev!==before.revision)return null;
  const delivered=elapsed(id,job);
  const delta=seeded?exposure(p,id,level,delivered):0;
  const damage=Math.min(1,round(start+delta));
  const failed=damage>=1;
  if(delta>0){
    // Clone rather than modifying the source wafer or frozen Phase V image.
    // The established P2 gap is also used by the electrical and MEA solvers.
    if(item===probeItem)wearPath(s,damage);
    else{
      if(failed)p.pattern={...p.pattern,fault:'open'};
      p.rev++;
    }
  }
  const after=continuity(p,s);
  const tip=failed&&!p.durability?.failed;
  const value=tip?(item===probeItem?'Path '+p.channel+' opened':'P2 opened'):stopped?'Stopped':seeded?'Exposed':'Proof only';
  const reading={kind:'Device durability',id,item,serial,revision:p.rev,seeded,level,
    delivered,unit:id==='14-11'?'h':'cycles',requested:job.count,stopped,hours:job.hours,
    before,after,control,evidence,start,damage,failed,value,...(item===probeItem?{probeChannel:p.channel}:{})};
  if(delta>0){
    const prior=p.durability;
    p.durability={damage,failed,control,hours:(prior?.hours??0)+(id==='14-11'?delivered:0),
      bend:(prior?.bend??0)+(id==='14-10'?delivered:0),
      thermal:(prior?.thermal??0)+(id==='14-12'?delivered:0),last:structuredClone(reading)};
  }
  t.last=structuredClone(reading);
  return reading;
}
export function complete(s,id){return settle(s,id,false);}
export function operate(s,control,dir=1,held=[]){
  const [route,id,op,...tail]=control.split(':'),d=s.lab.durability;
  if(route!=='durability'||!ids.includes(id)||tail.length||![-1,1].includes(dir))return no('Unrecognized control');
  const t=d.stations[id],item=loaded(s,id,held),f=fixtures[id];
  if(d.running[id]){
    if(op!=='run')return no('Busy · RUN stops and records partial exposure');
    const reading=settle(s,id,true);
    delete d.running[id];
    return {...yes(reading?.failed?(item===probeItem?'Open · retest 09-03':'Open · inspect P2'):'Exposure stopped'),reading};
  }
  if(op==='level'||op==='count'){
    const values=op==='level'?f.levels:f.counts;
    t[op]=cycle(t[op],dir,values.length);
    return yes(values[t[op]]+(op==='level'?f.unit:id==='14-11'?' h':' cycles'));
  }
  if(!item)return no('Load FLEX or your mounted board');
  if(op==='lock'){
    t.locked=!t.locked;t.mode=false;
    return yes(t.locked?'Locked · proof or arm SEED':'Released · lift the board');
  }
  if(!t.locked)return no('Close LOCK first');
  if(op==='mode'){
    if(!t.mode){
      const reason=obstacle(device(s,item),s);
      if(reason)return no(reason);
    }
    t.mode=!t.mode;
    return yes(t.mode?(item===probeItem?'SEED armed · RUN can open path '+s.lab.probe.channel:'SEED armed · RUN can fracture P2'):'Proof · no permanent change');
  }
  if(op==='run')return begin(s,id,t,item);
  return no('Unrecognized control');
}
export function hint(s,id,held=[]){
  const d=s.lab.durability,t=d.stations[id],item=loaded(s,id,held);
  if(!item)return id==='14-10'?'Seat FLEX or bring the mounted board':'Bring FLEX or board from the previous clamp';
  if(d.running[id])return 'RUN to stop · '+Math.floor(100*d.running[id].progress)+'%';
  const p=device(s,item);
  if(!t.locked)return 'Pull LOCK to seat the device';
  if(p.durability?.failed)return item===probeItem?'Path open · verify at 09-03':'Open P2 · release LOCK and retest at 09-03';
  if(t.mode)return 'SEED armed · RUN can damage this board';
  if(t.last?.serial===p.serial&&t.last.revision===p.rev)return 'Release LOCK or arm SEED for another test';
  return 'RUN for a proof · pull SEED for damage';
}
