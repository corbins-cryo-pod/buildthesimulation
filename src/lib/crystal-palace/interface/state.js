import {probeItem,selected,visibleSite} from '../foundry/device.js';
import * as durability from '../reliability/durability.js';
import * as materials from '../reliability/materials.js';
import * as register from '../reliability/register.js';
import * as sensory from '../reliability/sensory.js';
// The experiment spans the fabrication, package and recording benches. Store
// only committed actions. A hand temporarily reserves a seat until release.
import * as micro from '../imaging/micro.js';
import * as optics from '../imaging/optics.js';
import * as volume from '../imaging/volume.js';
import * as archive from '../imaging/archive.js';
import * as session from '../imaging/session.js';
import * as record from './record.js';
import * as stage from './stage.js';
import * as print from './print.js';
import * as service from './service.js';
import * as gallery from './gallery.js';
import {initAssembly} from '../assembly/state.js';

export const domains={record,stage,print,service,gallery,micro,optics,volume,archive,durability,materials,register,sensory};
export const reliabilityGroup=name=>['durability','materials','register','sensory'].includes(name);
export const key=route=>route==='flow'?'print':Object.hasOwn(domains,route)?route:null;
export const onRoute=route=>!!key(route);
const entries=Object.entries(domains);
const station=new Map(),parts=new Map(),leads=new Set(),jacks=new Set();
for(const [name,d] of entries){
  for(const id of d.ids)station.set(id,name);
  for(const [id,[label,home]] of Object.entries(d.items))parts.set(id,{name,label,home});
  for(const id of d.leads)leads.add(id);
  for(const id of d.jacks)jacks.add(id);
}
parts.set(probeItem,{name:'record',label:'Foundry probe carrier',home:'probe-stock'});
for(const [id,[label,home]] of Object.entries(session.shared))parts.set(id,{name:'imaging',label,home});
export const names=Object.fromEntries(Array.from(parts,([id,{label}])=>[id,label]));
export const owner=id=>parts.get(id)?.name;
export const isLead=id=>leads.has(id);
export const isJack=id=>jacks.has(id);
export const matches=control=>Object.hasOwn(domains,control.split(':')[0]);
export const boardDock='rec-dock';
const ok=message=>({ok:true,message}),no=message=>({ok:false,message});
const activeParts=(s,held)=>held.filter(id=>parts.has(id)||session.isSpecimen(id));

export function initLab(s){
  if(!s.assembly)initAssembly(s);
  if(s.lab)return s;
  s.lab={imaging:session.initial(),links:{source:0,shield:false,isolated:false,service:true,probe:0,pattern:0,film:null},run:1};
  for(const [name,d] of entries)s.lab[name]=d.initial();
  for(const [id,part] of parts)s.locations[id]=part.home;
  return s;
}
function log(s,op,fields={}){
  s.history.push({kind:'interface',op,seq:s.history.length+1,serial:s.assembly.serial,rev:s.assembly.rev,
    run:s.lab.run,...fields});
}
// A new upstream run withdraws its own parts. Cancel only the associated
// exposures and free the affected clamps, leaving all completed data intact.
function withdraw(s,items){
  if(!s.lab)return;
  const {micro,volume,optics,archive}=s.lab;
  for(const item of items){
    const id=session.stationAt(s.locations[item]);
    if(!id)continue;
    domains[station.get(id)]?.withdraw?.(s,id,item);
    if(micro.scopes[id]){
      delete micro.running[id];
      micro.scopes[id].locked=false;
    }
    if(volume.stations[id]){
      delete volume.running[id];
      volume.stations[id].locked=false;
    }
    if(id==='11-06')optics.lock=false;
    if(id==='11-10')optics.power=false;
    if(id==='01-02')delete archive.running[id];
  }
}
export function resetLab(s){
  withdraw(s,['rec-ref','pr-plate']);
  // Keep the imaging archive independent of the recording run.
  const film=s.lab.links.film;
  for(const [name,d] of entries)if(!session.imagingGroup(name)&&!reliabilityGroup(name))s.lab[name]=d.initial();
  for(const [id,part] of parts)if(id!==probeItem&&!imagingPart(part.name)&&!reliabilityGroup(part.name))s.locations[id]=part.home;
  s.lab.run++;
  s.lab.links={source:0,shield:false,isolated:false,service:true,probe:0,pattern:0,film};
  // A docked PCB stays in its socket. Only the latch resets.
  log(s,'reset');
}
const imagingPart=name=>name==='imaging'||session.imagingGroup(name);
export function resetImaging(s){
  for(const [name,d] of entries)if(session.imagingGroup(name))s.lab[name]=d.initial();
  for(const [id,part] of parts)if(imagingPart(part.name))s.locations[id]=part.home;
  s.lab.imaging=session.initial();
  log(s,'resetImaging');
}
// Reset the teaching fixtures independently. Real wear belongs to the
// assembly. A board still in an opened clamp keeps its serial and revision.
export function resetReliability(s){
  // Finish the delivered part of an active exposure just as a physical
  // STOP does. The control event pins fractional time for deterministic replay.
  for(const [id,task] of Object.entries(s.lab.durability.running)){
    if((task.item==='board'||task.item===probeItem)&&task.seeded)operate(s,'durability:'+id+':run');
  }
  withdraw(s,['dur-ref']);
  const run=(s.lab.durability.run??1)+1;
  for(const [name,d] of entries)if(reliabilityGroup(name))s.lab[name]=d.initial();
  // A new reference must never inherit the identity of a cracked one.
  s.lab.durability.run=run;
  s.lab.durability.reference.serial='FLEX-'+String(run).padStart(2,'0');
  for(const [id,part] of parts)if(reliabilityGroup(part.name))s.locations[id]=part.home;
  log(s,'resetReliability');
}
export function releaseBoard(s){
  withdraw(s,['board','pkg','die','trainer']);
  if(s.lab&&s.locations.board===boardDock)s.lab.record.locked=false;
}

// Phase I is a separate, versioned save. Capture a read-only metrology
// witness at entry, so replay never depends on another save's current state.
export function filmSnapshot(film){
  const c=film?.coupons?.blank;
  if(!c?.nm)return null;
  return {serial:c.tag,nm:c.nm,revision:c.revision,
    height:c.lastScan?.heightNm??null,sheet:c.lastProbe?.sheetOhms??null};
}
export function importFilm(s,film){
  if(film!==null&&(film?.serial!=='C–01'||!Number.isInteger(film.revision)||film.revision<0||
      !Number.isFinite(film.nm)||film.nm<=0||film.nm>1000||
      [film.height,film.sheet].some(n=>n!==null&&!Number.isFinite(n))))return false;
  // The witness on the stage is pinned until it returns to the film rack.
  if(s.locations['img-film']!=='img-filmhome')return false;
  const old=s.lab.links.film;
  if(JSON.stringify(old)===JSON.stringify(film))return false;
  s.lab.links.film=film?{...film}:null;
  log(s,'witness',{film:s.lab.links.film});return true;
}
export function consumed(s,id){
  const group=owner(id);
  return id===probeItem?!s.lab?.probe:!!(s.lab&&group&&domains[group]?.consumed?.(s,id));
}
export function lift(s,id,held=[]){
  if(held.includes(id)||consumed(s,id))return no('Part already in use');
  const seat=s.locations[id];
  if(Object.hasOwn(session.shared,id)&&session.shared[id][1]===seat&&id!=='img-data')
    return id==='img-film'&&!s.lab.links.film?no('Deposit a witness at Film first'):ok('Ready');
  const d=session.isStage(seat)?domains[station.get(session.stationAt(seat))]:
    id==='board'?record:domains[owner(id)];
  return d?.access(s,id,s.locations[id],activeParts(s,held),true)??no('Unrecognized part');
}
// Ring previews run every frame, so a readiness check must not clone or
// rasterize the whole substrate. Only the final acquisition takes a snapshot.
function prepared(s,id){
  if(id===probeItem)return !!s.lab.probe;
  if(id==='img-film')return !!s.lab.links.film;
  if(id==='dur-ref')return !!s.lab.durability.reference;
  if(id==='board')return s.assembly.mounted;
  if(id==='pkg')return s.assembly.attached;
  if(id==='die')return !!s.assembly.source&&!s.assembly.attached;
  if(id==='pr-plate')return !!s.lab.print.part;
  if(s.wafers[id])return s.wafers[id].stage==='finished';
  return id==='img-ref'||id==='rec-ref';
}
export function place(s,id,slot,held=[],commit=true){
  const stage=session.stationAt(slot),group=stage?station.get(stage):id==='board'?'record':owner(id);
  const park=(id==='img-ref'||id==='img-film')&&slot===session.shared[id][1];
  const d=park?{access:()=>ok('Returned to rack')}:domains[group];
  if(stage&&reliabilityGroup(group)){
    // Shared devices retain the locks of their upstream instruments.
    const shared=(id===probeItem&&group==='durability')||(id==='board'&&(group==='durability'||group==='sensory'))||
      (group==='sensory'&&(id==='rec-ref'||id==='dur-ref'));
    if(!slot.startsWith('img-')||(!shared&&owner(id)!==group))return no('Use the matching fixture');
    if(shared&&!prepared(s,id))return no('Mount the board before testing');
  }else if(!d||typeof slot!=='string'||(stage&&!session.imagingGroup(group)))return no('Use a marked socket');
  if(stage&&!reliabilityGroup(group)){
    if(id===probeItem&&s.lab.probe&&!visibleSite(selected(s)))
      return no('No mapped contact geometry for this path');
    if(id===probeItem&&group==='volume'&&!(s.lab.probe?.thicknessNm>0))
      return no('No film-depth model for this projection');
    if(slot.startsWith('data-')?id!=='img-data':!session.isSpecimen(id))return no('Use a compatible carrier');
    if(id!=='img-data'&&!prepared(s,id))return no('Finish this part before imaging');
  }else if(!stage&&id==='board'&&(slot!==boardDock||!s.assembly.mounted))return no('Use the mounted PCB at the array dock');
  const from=s.locations[id],others=activeParts(s,held.filter(k=>k!==id));
  if(from===slot)return ok('Returned');
  const prior=Object.keys(s.locations).find(k=>s.locations[k]===slot);
  if(prior)return no('Reserved for '+(names[prior]??prior));
  const result=d.access(s,id,slot,others,false);
  if(!result.ok||!commit)return result;
  s.locations[id]=slot;
  d.placed?.(s,id,from,slot);
  log(s,'seat',{id,from,slot,held:others});
  return result;
}
// The pressure meter can be sampled during a transient. Capture fractional
// progress at the detent, independently of headset frame rate and wall time.
function cursors(s){
  const list=[];
  for(const [group] of entries){
    const jobs=s.lab[group].running;
    for(const id in jobs)list.push([id,jobs[id].progress]);
  }
  return list;
}
function seek(s,at){
  if(!at)return true;
  if(!Array.isArray(at))return false;
  for(const [id,progress] of at){
    const task=s.lab[station.get(id)]?.running?.[id];
    if(!task||!Number.isFinite(progress)||progress<task.progress||progress>=1)return false;
    task.progress=progress;
  }
  return true;
}
export function operate(s,control,dir=1,held=[]){
  const [group,id]=control.split(':');
  if(station.get(id)!==group||![-1,1].includes(dir))return no('Control not installed here');
  const hands=activeParts(s,held),at=cursors(s);
  const result=domains[group].operate(s,control,dir,hands);
  if(result.ok)log(s,'control',{id,control,dir,held:hands,...(at.length?{at}:{}),
    ...(result.reading!=null?{reading:structuredClone(result.reading)}:{})});
  return result;
}
function finish(s,group,id){
  const tasks=s.lab[group]?.running;
  if(station.get(id)!==group||!tasks?.[id])return false;
  tasks[id].progress=1;
  const reading=domains[group].complete(s,id);
  delete tasks[id];
  log(s,'complete',{id,group,...(reading!=null?{reading:structuredClone(reading)}:{})});
  return true;
}
export function tick(s,dt){
  for(const [name] of entries){
    const jobs=s.lab[name].running;
    if(!jobs)continue;
    for(const id in jobs){
      const task=jobs[id];
      task.progress=Math.min(1,task.progress+dt/task.duration);
      if(task.progress>=1-1e-9)finish(s,name,id);
    }
  }
}
export function recoverProgress(s,raw){
  for(const [name] of entries){
    for(const id in s.lab[name].running){
      const p=raw.lab[name].running?.[id]?.progress;
      if(!Number.isFinite(p)||p<s.lab[name].running[id].progress||p>=1)return false;
      s.lab[name].running[id].progress=p;
    }
  }
  return true;
}
export function replay(s,e,placePart){
  if(e.op==='reset'){resetLab(s);return true;}
  if(e.run!==s.lab.run)return false;
  if(e.op==='resetReliability'){resetReliability(s);return true;}
  if(e.op==='resetImaging'){resetImaging(s);return true;}
  if(e.op==='witness')return importFilm(s,e.film);
  if(e.op==='complete')return finish(s,e.group,e.id);
  if(!Array.isArray(e.held)||e.held.length>2||new Set(e.held).size!==e.held.length||
     e.held.some(k=>!session.isSpecimen(k)&&!parts.has(k)))return false;
  if(e.op==='seat')return e.from===s.locations[e.id]&&!e.held.includes(e.id)&&placePart(s,e.id,e.slot,e.held).ok;
  if(e.op==='control')return seek(s,e.at)&&operate(s,e.control,e.dir,e.held).ok;
  return false;
}
export function hint(s,id,held){
  const group=station.get(id);
  if(!group)return '';
  return domains[group].hint(s,id,held);
}
export function inventory(s,held){
  const name=key(s.route),items=Object.keys(domains[name].items);
  if(name==='record'||name==='durability'||name==='sensory')items.unshift('board');
  if(s.lab.probe&&(name==='record'||name==='durability'))items.unshift(probeItem);
  if(name==='sensory')items.push('rec-ref','dur-ref');
  if(session.imagingGroup(name)){
    const list=[...held,...session.specimens.filter(k=>session.isStage(s.locations[k])),'img-data','img-ref'];
    return [...new Set(list)].slice(0,4).map(k=>(names[k]??k)+' '+(held.includes(k)?'HAND':s.locations[k])).join('  /  ');
  }
  const carried=items.filter(k=>held.includes(k));
  const first=carried.length?carried:items.filter(k=>!isLead(k)&&!consumed(s,k)).slice(0,3);
  return first.map(k=>(names[k]??'PCB')+' '+(held.includes(k)?'HAND':s.locations[k].replace(/^[a-z]+-/,''))).join('  /  ');
}

export const newItem=id=>imagingPart(owner(id));
