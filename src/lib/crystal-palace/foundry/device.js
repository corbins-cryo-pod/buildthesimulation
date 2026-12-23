// The probe route owns the as-built geometry and electrical forecast. A
// Palace visit adds a location, a selector position and irreversible wear.
// One pinned input per serial is retained in the event stream, including
// when the user later switches configurations and returns to this part.
export const probeItem='rec-probe';
const ok=message=>({ok:true,message}),no=message=>({ok:false,message});
const text=(s,n=128)=>typeof s==='string'&&s.length<=n;
const list=(a,n)=>Array.isArray(a)&&a.length<=n&&a.every(v=>text(v,320));
const finite=(v,limit)=>Number.isFinite(v)&&Math.abs(v)<=limit;
const positive=(v,limit=1e18)=>v==null||v>=0&&finite(v,limit);
const point=p=>Array.isArray(p)&&p.length===2&&p.every(v=>finite(v,1e6));
const polygon=p=>Array.isArray(p)&&p.length>=3&&p.length<=512&&p.every(point);
function valid(p){
  if(!p?.finished||!p.key||!p.serial||![p.key,p.serial,p.label].every(k=>text(k))||
    !Number.isSafeInteger(p.revision)||p.revision<0||!Number.isInteger(p.channel)||
    !list(p.materials,48)||!list(p.defects,32)||!Array.isArray(p.contacts)||
    !p.contacts.length||p.contacts.length>5120||p.channel<1||p.channel>p.contacts.length)return false;
  if(!p.contacts.every((q,i)=>q?.id===i+1&&typeof q.open==='boolean'&&text(q.kind)&&
    (q.xUm==null||finite(q.xUm,1e6))&&(q.yUm==null||finite(q.yUm,1e6))&&
    positive(q.gain,1e6)&&positive(q.widthUm,1e6)&&positive(q.thicknessNm,1e7)&&positive(q.areaUm2)&&positive(q.seriesOhm)&&positive(q.impedanceOhm)&&
    (q.phaseDeg==null||finite(q.phaseDeg,360))&&list(q.flags??[],64)))return false;
  const g=p.geometry;
  if(!g||!positive(g.widthUm,1e6)||!positive(g.thicknessNm,1e7))return false;
  if(g.outlineUm&&!polygon(g.outlineUm))return false;
  if(g.metalPolysUm&&(!g.outlineUm||!Array.isArray(g.metalPolysUm)||
     g.metalPolysUm.length!==p.contacts.length||!g.metalPolysUm.every(polygon)||
     !point(g.siteOpeningUm)||!point(g.offsetUm)))return false;
  const w=p.wear;
  return !!w&&w.revision===p.revision&&Array.isArray(w.contacts)&&
    w.contacts.length<=p.contacts.length&&w.contacts.every(c=>Number.isInteger(c?.id)&&
     c.id>=1&&c.id<=p.contacts.length&&typeof c.open==='boolean'&&
     c.addedOhm>=0&&finite(c.addedOhm,1e12))&&new Set(w.contacts.map(c=>c.id)).size===w.contacts.length;
}
const onboard=(s,serial)=>s.lab.probe?.serial===serial?s.lab.probe:s.lab.stowed?.find(p=>p.serial===serial);
export function registerProbe(s,packet,recall){
  const l=s.lab,serial=packet?.serial??recall?.serial;
  const known=onboard(s,serial),source=known?s.history[known.entry].packet:packet;
  if(!known&&(!valid(packet)||!packet.materials.length))return no('Finish a supported physical probe before transfer');
  if(known&&packet&&packet.key!==known.key)return no('Serial conflict · check the work order');
  const here=s.locations[probeItem],dock='rec-dock';
  if(known&&known===l.probe&&(here!==dock||l.record.locked))return {
    ...ok(known.serial+' · '+here),station:here===dock?'10-11':here.replace(/^img-/,'')
  };
  if(l.probe&&here!==dock)return no('Return '+l.probe.serial+' to 10-11 before changing probes');
  if(l.record.locked||['rec-ref','board'].some(id=>s.locations[id]===dock))
    return no('Release and empty the carrier dock at 10-11');
  const channel=packet?.channel??recall?.channel;
  if(!Number.isInteger(channel)||channel<1||channel>source.contacts.length)return no('Missing physical path');
  const item=known??{
    entry:s.history.length,key:source.key,serial:source.serial,rev:source.revision,
    label:source.label,wear:structuredClone(source.wear),
    widthUm:source.geometry.widthUm,thicknessNm:source.geometry.thicknessNm
  };
  if(item!==l.probe||item.channel!==channel){
    if(l.probe&&l.probe!==item)(l.stowed??=[]).push(l.probe);
    if(l.stowed)l.stowed=l.stowed.filter(x=>x!==item);
    l.probe=item;
    s.locations[probeItem]=dock;
    s.history.push({seq:s.history.length+1,kind:'handoff',serial,rev:item.rev,channel,
      ...(!known?{packet:structuredClone(source)}:{})});
    setChannel(s,channel);
  }
  return {...ok(serial+' · at 10-11 · clamp or grip to carry'),station:'10-11'};
}
// Returning to the workbench is a transfer. A returned serial is remembered
// in the event log but cannot also occupy a clamp or be picked up at 10-11.
export function returnProbe(s,serial){
  const l=s.lab,p=l?.probe;
  if(!p||serial!==p.serial)return no('Different probe at the dock');
  const here=s.locations[probeItem];
  if(here!=='rec-dock'||l.record.locked)return {
    ...no('Release '+serial+' and return it to the unlocked dock at 10-11'),
    station:here==='rec-dock'?'10-11':here.replace(/^img-/,'')
  };
  (l.stowed??=[]).push(p);
  delete l.probe;
  s.locations[probeItem]='probe-stock';
  s.history.push({seq:s.history.length+1,kind:'return-probe',serial,rev:p.rev,channel:p.channel});
  return {...ok(serial+' · returned to workbench'),channel:p.channel};
}
export function origin(s){return s.history[s.lab.probe.entry].packet;}
export function selected(s,delta=0){
  const p=s.lab.probe;
  const path=origin(s).contacts[p.channel-1+delta];
  if(!path)return null;
  const find=w=>w.contacts.find(c=>c.id===path.id);
  const wear=find(p.wear);
  if(!wear)return path;
  const added=wear.addedOhm-(find(origin(s).wear)?.addedOhm??0);
  const q={...path,open:path.open||wear.open};
  if(q.open){q.gain=0;q.seriesOhm=null;q.impedanceOhm=null;return q;}
  if(q.seriesOhm!=null)q.seriesOhm+=added;
  if(q.impedanceOhm!=null&&q.phaseDeg!=null){
    const a=q.phaseDeg*Math.PI/180,x=q.impedanceOhm*Math.cos(a)+added,y=q.impedanceOhm*Math.sin(a);
    // Preserve the source network's 1 kHz loaded transfer and only
    // add the newly damaged lead in series with the same 100 MΩ / 8 pF load.
    const g=1e-8,b=2*Math.PI*1e3*8e-12,scale=g*g+b*b;
    const re=x+g/scale,im=y-b/scale;
    if(Number.isFinite(q.gain))q.gain*=Math.hypot(re-added,im)/Math.hypot(re,im);
    q.impedanceOhm=Math.hypot(x,y);q.phaseDeg=Math.atan2(y,x)*180/Math.PI;
  }
  return q;
}
export const located=q=>!!q&&Number.isFinite(q.xUm)&&Number.isFinite(q.yUm);
export const visibleSite=q=>located(q)&&q.areaUm2!=null;
export const resistance=q=>q&&!q.open&&q.kind==='electrode'?q.seriesOhm??null:null;
function setChannel(s,channel){
  const p=s.lab.probe;
  if(p.channel===channel)return;
  if(p.durability)(p.perPath??={})[p.channel]=p.durability;
  p.channel=channel;
  const contact=origin(s).contacts[channel-1];
  p.widthUm=contact.widthUm??origin(s).geometry.widthUm;
  p.thicknessNm=contact.thicknessNm??origin(s).geometry.thicknessNm;
  p.durability=p.perPath?.[channel]??null;
  if(p.perPath)delete p.perPath[channel];
}
export function choose(s,dir){
  const p=s.lab.probe,n=origin(s).contacts.length;
  setChannel(s,1+(p.channel-1+n+dir)%n);
  return ok('Path '+p.channel+' of '+n+' · N1');
}
export function condition(s){
  const p=s.lab.probe;
  return {revision:p.rev,pair:[0,1],ohms:resistance(selected(s)),
    other:{pair:[2,3],ohms:resistance(selected(s,1))}};
}
// The virtual fixture concentrates fatigue on one selected route. The
// seeded damage fraction represents loss of conducting section. Its
// original series resistance is preserved on the source build record.
export function wearPath(s,damage){
  const p=s.lab.probe,c=selected(s);
  const w=p.wear,previous=w.contacts.find(a=>a.id===p.channel);
  const base=Math.max(0,c.seriesOhm-(previous?.addedOhm??0));
  const addedOhm=Math.min(1e12,base*damage/Math.max(.000001,1-damage));
  const result={id:p.channel,addedOhm:Math.max(previous?.addedOhm??0,addedOhm),open:previous?.open||damage>=1};
  if(previous)Object.assign(previous,result);else w.contacts.push(result);
  w.revision=++p.rev;
}
