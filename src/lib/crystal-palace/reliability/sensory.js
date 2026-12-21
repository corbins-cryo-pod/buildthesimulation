import {instruments,sources,gaps,identity,input,recipe,predict,difference} from './sensory-model.js';

export const ids=Object.keys(instruments);
export const items={'sense-ref':['Sensory reference','sense-home']};
export const jacks=[],leads=[];
const compatible=['sense-ref','rec-ref','board','dur-ref'];
const yes=message=>({ok:true,message}),no=message=>({ok:false,message});
const settings=()=>({turn:0,channel:0,source:0,position:0,gap:1,muted:0});
const label=q=>q.serial+' · r'+q.revision;
export const seat=id=>'img-'+id;
export const loaded=(s,id,held=[])=>compatible.find(k=>s.locations[k]===seat(id)&&!held.includes(k));
export function initial(){
  return {running:{},count:0,registration:{},stations:Object.fromEntries(ids.map(id=>
    [id,{...settings(),locked:false,compare:false,saved:null}]))};
}
export function access(s,item,slot,held=[],leaving=false){
  if(item==='sense-ref'&&slot==='sense-home')return yes(leaving?'Grip the tile':'Reference returned');
  const id=slot.slice(4),domain=s.lab.sensory;
  if(slot!==seat(id)||!ids.includes(id)||!compatible.includes(item))return no('Use SENSE, REF, FLEX or an assembled PCB');
  if(domain.stations[id].locked||domain.running[id])return no('Release LOCK before moving the carrier');
  if(item==='board'&&(!s.assembly?.mounted||!s.assembly.routed||!s.assembly.pattern))return no('Mount a routed board first');
  return yes(leaving?'Lift carrier':'Seat registered · pull LOCK');
}
// Remember contact controls on the same carrier between adjacent instruments.
// A new physical revision reopens with unmuted inputs. It can still be
// compared to a frozen measurement of this serial at the same instrument.
export function placed(s,item,from,to){
  const id=to.slice(4);
  if(!ids.includes(id))return;
  const lab=s.lab.sensory,station=lab.stations[id],last=lab.registration[item];
  const {serial,revision}=identity(s,item);
  Object.assign(station,settings(),{compare:false});
  if(!last||last.serial!==serial||last.revision!==revision)return;
  Object.assign(station,last.settings);
  if(last.eye!==instruments[id].eye)station.position=0;
  if(station.source===3&&!input(s,item).link)station.source=0;
}
export function withdraw(s,id,item){
  const l=s.lab.sensory;
  delete l.running[id];
  const m=l.stations[id];
  if(m){m.locked=false;m.compare=false;}
  delete l.registration[item];
}
function remember(s,item,id){
  const l=s.lab.sensory,{turn,channel,source,position,gap,muted}=l.stations[id];
  l.registration[item]={...identity(s,item),eye:instruments[id].eye,
    settings:{turn,channel,source,position,gap,muted}};
}
export function operate(s,control,dir=1,held=[]){
  const [group,id,op,...extra]=control.split(':');
  if(group!=='sensory'||!ids.includes(id)||extra.length||![-1,1].includes(dir))return no('Unknown sensory control');
  const l=s.lab.sensory,m=l.stations[id],item=loaded(s,id,held);
  if(!item)return no('Seat a tile or PCB first');
  if(l.running[id]){
    if(op!=='save')return no('Capture running · press SAVE to cancel');
    delete l.running[id];return yes('Cancelled · previous record kept');
  }
  if(op==='lock'){
    m.locked=!m.locked;
    if(!m.locked)m.compare=false;
    return yes(m.locked?'Carrier clamped · SAVE a baseline':'Carrier released');
  }
  if(!m.locked)return no('Pull LOCK first');
  const step=(key,n)=>m[key]=(m[key]+dir+n)%n;
  let result;
  switch(op){
    case 'channel':result='Terminal N'+(step('channel',4)+1);break;
    case 'mute':
      m.muted^=1<<m.channel;
      result='N'+(m.channel+1)+(m.muted&(1<<m.channel)?' muted':' restored');break;
    case 'source':
      step('source',4);
      if(m.source===3&&!input(s,item).link){
        step('source',4);
        result=sources[m.source]+' · IV unavailable for this revision';
      }else result=sources[m.source]+' · synthetic input';
      break;
    case 'position':
      if(Math.abs(m.position+dir)>4)return no('Travel limit · reverse dial');
      m.position+=dir;
      result=instruments[id].eye?'Chart shift '+m.position*60+' µm':'Atlas shift '+(m.position*4.5)+'%';
      break;
    case 'gap':
      if(!gaps[m.gap+dir])return no('Gap limit · reverse dial');
      result='Reference gap '+gaps[m.gap+=dir]+' µm';break;
    case 'turn':result=step('turn',4)*90+'° · adapter indexed';break;
    case 'compare':{
      if(m.compare){m.compare=false;return yes('Live prediction');}
      if(!m.saved)return no('SAVE a baseline here first');
      const q=recipe(s,id,item,m);
      if(q.controls.source===3&&!q.signal)return no('No matching clip · change source');
      const delta=difference(q,m.saved);
      if(!delta)return no('Use the carrier from '+label(m.saved));
      m.compare=true;
      return {...yes('Live vs #'+m.saved.n+' · peak change '+delta.peak.toFixed(3)),
        reading:{kind:'Sensory comparison',serial:q.serial,revision:q.revision,solver:q.solver,
          baseline:m.saved.n,prior:m.saved.revision,peakDelta:delta.peak,rmsDelta:delta.rms}};
    }
    case 'save':{
      const pending=recipe(s,id,item,m);
      if(pending.controls.source===3&&!pending.signal)return no('No matching clip · change source');
      if(pending.channels.some(c=>c.status==='BRIDGE'))return no('Bridge · independent contacts unsupported');
      l.running[id]={duration:id==='15-10'?2.1:1.45,progress:0,pending};
      m.compare=false;
      return yes('Recording prediction · SAVE again to cancel');
    }
    default:return no('Unknown sensory control');
  }
  remember(s,item,id);
  return yes(result);
}
export function complete(s,id){
  const l=s.lab.sensory,q=l.running[id]?.pending;
  if(!q)return;
  const peak=predict(q).reduce((a,b)=>Math.max(a,Math.abs(b)),0);
  const n=++l.count;
  l.stations[id].saved={...q,n,peak};
  return {kind:'Sensory prediction',id,n,solver:q.solver,serial:q.serial,revision:q.revision,
    mode:instruments[id].name,source:sources[q.controls.source],signal:q.signal,image:q.image,
    terminals:q.channels.map(c=>c.status),peak};
}
export function hint(s,id,held=[]){
  const l=s.lab.sensory,m=l.stations[id],k=loaded(s,id,held);
  if(!k)return held.some(j=>compatible.includes(j))?'Lower the carrier onto the brass table':
    id==='15-14'?'Move SENSE from its tray to the table':'Bring a carrier from 15-14 or Log';
  if(!m.locked)return 'Pull LOCK to engage the contacts';
  if(l.running[id])return 'Capturing prediction · SAVE to stop';
  if(m.source===3&&!input(s,k).link)return 'Clip missing · change SOURCE';
  if(m.compare)return 'Comparing · change one terminal or release LOCK';
  if(!m.saved||m.saved.serial!==identity(s,k).serial)return 'Set the adapter and SAVE a prediction';
  return 'Choose N, MUTE then compare with A/B';
}
