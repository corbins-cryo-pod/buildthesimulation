// The mobile lead is a single two-ended object. Its grips reserve their previous
// sockets until committing a drop. A held end always opens the signal path.
// Source/load and acquisition are ideal, low-frequency educational models.
import {getBncPorts} from '../bnc-port-catalog.js';
import {createBncPatchState, sampleBncTestSignal} from '../bnc-patch-state.js';

export const signalSteps = Object.freeze({
  hz: Object.freeze([100,200,500,1000,2000,5000,10000]),
  vpp: Object.freeze([.1,.2,.5,1,2,4,6,8,10]),
  wave: Object.freeze(['sine','square','triangle']),
  load: Object.freeze([1e6,50]),
  sweep: Object.freeze([.02,.05,.1,.2,.5,1,2]), // ms/div
  scale: Object.freeze([.05,.1,.2,.5,1,2,5]),    // V/div
  trigger: Object.freeze([-4,-2,-1,-.5,-.25,0,.25,.5,1,2,4]),
  slope: Object.freeze(['rising','falling'])
});
const ends = ['plugA','plugB'];
const holders = ['hookA','hookB','parkGen','parkScope'];
const sockets = {
  out1: getBncPorts('09-06').find(p=>p.portId==='out-1'),
  ch1: getBncPorts('09-05').find(p=>p.portId==='ch1'),
  ext: getBncPorts('09-05').find(p=>p.portId==='ext-a')
};
const patchPorts = Object.values(sockets);
const compatible = slot=>typeof slot==='string' && (holders.includes(slot) || (
  Object.hasOwn(sockets,slot) && sockets[slot].routable && sockets[slot].signalKinds.includes('analog')
));
const ok = message=>({ok:true,message});
const no = message=>({ok:false,message});
const label = {
  out1:'OUT 1', ch1:'CH 1', hookA:'Hook A', hookB:'Hook B',
  parkGen:'Generator rest', parkScope:'Scope rest'
};

export function createSignal() {
  return {
    version:1, locations:{plugA:'hookA',plugB:'hookB'},
    output:false, wave:'sine', hz:1000, vpp:2, phase:0,
    load:1e6, sweep:.2, scale:1, trigger:0, slope:'rising'
  };
}

export function restoreSignal(raw) {
  if (!raw || raw.version!==1 || typeof raw.output!=='boolean' ||
      !Number.isFinite(raw.phase) || raw.phase<0 || raw.phase>=1 ||
      Object.entries(signalSteps).some(([k,range])=>!range.includes(raw[k]))) return null;
  const p=raw.locations;
  if (!p || Object.keys(p).length!==2 || p.plugA===p.plugB ||
      !ends.every(id=>Object.hasOwn(p,id) && compatible(p[id]))) return null;
  // Restore only serializable controls and committed placements. In particular
  // a saved readout cannot drive or resurrect a disconnected instrument.
  const restored=createSignal();
  for (const k of Object.keys(restored)) if(k!=='locations') restored[k]=raw[k];
  restored.locations={plugA:p.plugA,plugB:p.plugB};
  return restored;
}

export function atSignal(s,slot,held=[]) {
  return ends.find(id=>s.locations[id]===slot && !held.includes(id)) ?? null;
}
export function canLiftSignal(s,id,held=[]) {
  if (!ends.includes(id)) return no('Select a cable end');
  if (held.includes(id)) return no('That end is already in hand');
  return ok('Cable end ready');
}
export function canSeatSignal(s,id,slot,held=[]) {
  if (!ends.includes(id)) return no('Select a cable end');
  if (slot==='ext') return no('Trigger input only · use CH 1 for this analog lead');
  if (!compatible(slot)) return no('Choose a BNC jack or a cable rest');
  const owner=atSignal(s,slot); // a reserved socket cannot be stolen by another hand
  if (owner && owner!==id) return no(held.includes(owner)?'Socket reserved':'Socket occupied');
  return ok(label[slot]+(holders.includes(slot)?' · parked':' · seated'));
}
export function seatSignal(s,id,slot,held=[]) {
  const result=canSeatSignal(s,id,slot,held);
  if (result.ok) s.locations[id]=slot;
  return result;
}

const display={
  hz:x=>x+' Hz', vpp:x=>x+' Vpp open circuit', wave:x=>x,
  load:x=>x===50?'50 Ω termination':'1 MΩ input',
  sweep:x=>x+' ms/div', scale:x=>x+' V/div', trigger:x=>'Level '+x+' V', slope:x=>x+' edge'
};
export function signalAction(s,action,value=1) {
  if (action==='output') {
    s.output=!s.output;
    return ok(s.output?'OUT 1 enabled':'OUT 1 disabled');
  }
  if (!Object.hasOwn(signalSteps,action) || !Number.isSafeInteger(value))
    return no('Unknown signal control or invalid detent');
  const options=signalSteps[action];
  const index=options.indexOf(s[action]);
  const next=(index+value%options.length+options.length)%options.length;
  s[action]=options[next];
  return ok(display[action](s[action]));
}

export function stepSignal(s,dtSeconds) {
  // A free-running source continues even when the cable is unplugged. The
  // phase matters only for untriggered sweeps, never for count or amplitude.
  if (s.output && Number.isFinite(dtSeconds) && dtSeconds>0)
    s.phase=(s.phase+(dtSeconds%1)*s.hz)%1;
}

// Rebuild a typed patch only when its topology or source changes. This uses
// the same direction, routing and electrical role checks as the room cables.
// The separate pilot inventory never edits a user's existing patch notebook.
const cache=new WeakMap();
function patchFor(s,held) {
  const a=held.includes('plugA')?null:s.locations.plugA;
  const b=held.includes('plugB')?null:s.locations.plugB;
  const key=[a,b,s.output,s.wave,s.hz,s.vpp].join('/');
  let entry=cache.get(s);
  if (entry?.key===key) return entry;
  const patch=createBncPatchState(patchPorts,{maxCables:1});
  if (s.output) patch.setSource(sockets.out1,{
    kind:'analog', waveform:s.wave, amplitudeV:s.vpp/2, frequencyHz:s.hz
  });
  const {id}=patch.startCable();
  if (sockets[a]) patch.attachEnd(id,0,sockets[a]);
  if (sockets[b]) patch.attachEnd(id,1,sockets[b]);
  const signal=patch.describeCable(id).signal;
  entry={key,patch,signal};
  cache.set(s,entry);
  return entry;
}

// Interoperable with the Palace BNC patch reader. The profile is the unloaded
// source definition. The teaching scope models its own termination below.
export function signalPatchSnapshot(s,held=[]) {
  return patchFor(s,held).patch.snapshot();
}

const sourceResistance=50;
const divisions=10, samplesPerDiv=50;
const sampleCount=divisions*samplesPerDiv+1;
// Find the requested comparator edge in a period, then refine the timestamp.
// A square-wave step has a crossing even if no sample equals the level.
function triggerTime(profile,level,slope) {
  if (Math.abs(level)>=profile.amplitudeV) return null;
  const rising=slope==='rising';
  const passed=t=>rising ? sampleBncTestSignal(profile,t)>=level : sampleBncTestSignal(profile,t)<=level;
  const delta=1/(64*profile.frequencyHz);
  let lo=-delta, prev=passed(lo);
  for (let i=0;i<=64;i++) {
    let hi=i*delta;
    const next=passed(hi);
    if (!prev && next) {
      for (let j=0;j<32;j++) {
        const mid=(lo+hi)/2;
        if (passed(mid)) hi=mid;
        else lo=mid;
      }
      return hi;
    }
    prev=next;
    lo=hi;
  }
  return null;
}

// The counter uses only sampled voltages and the time base. A short window
// must not silently quote the generator dial. For the live scope, resample
// around the observed peaks inside that same window. This avoids missing the
// narrow tip of a triangle wave between two pixels at a slow sweep.
export function measureTrace(trace,secondsPerSample,sampleAt=null) {
  let low=0,high=0;
  const rise=[],fall=[];
  for (let i=0;i<trace.length;i++) {
    const v=trace[i];
    if (v<trace[low]) low=i;
    if (v>trace[high]) high=i;
    if (!i) continue;
    const u=trace[i-1];
    if (u<0 && v>=0) rise.push(i-1-u/(v-u));
    if (u>0 && v<=0) fall.push(i-1-u/(v-u));
  }
  const edges=rise.length>=fall.length?rise:fall;
  if (edges.length<2) return {hz:null,vpp:null};
  const period=(edges[edges.length-1]-edges[0])*secondsPerSample/(edges.length-1);
  let min=trace[low],max=trace[high];
  if (sampleAt) for (let i=-32;i<=32;i++) {
    const a=low+i/32,b=high+i/32;
    if (a>=0 && a<=trace.length-1) min=Math.min(min,sampleAt(a*secondsPerSample));
    if (b>=0 && b<=trace.length-1) max=Math.max(max,sampleAt(b*secondsPerSample));
  }
  return {hz:1/period,vpp:max-min};
}

export function readSignal(s,held=[],strip=null) {
  const entry=patchFor(s,held);
  const {signal}=entry;
  const connected=signal.status==='active' || signal.status==='ready';
  const live=signal.status==='active';
  const load=strip?.ohms>0?1/(1/s.load+1/strip.ohms):s.load;
  const key=[s.sweep,s.scale,s.trigger,s.slope,s.load,strip?.id,strip?.revision,load].join('/');
  if (entry.settings===key &&
      (!live || entry.reading.locked || entry.phase===s.phase)) return entry.reading;
  const trace=new Float64Array(connected?sampleCount:0);
  const result={connected,live,load,strip,locked:false,clipped:false,undersampled:false,
    hz:null,vpp:null,trace,status:connected?'OUTPUT OFF':'UNPATCHED'};
  if (live) {
    // Ideal Thevenin divider. 50 Ω denotes an effective termination fixture.
    const profile={...signal.profile};
    profile.amplitudeV*=load/(sourceResistance+load);
    const dt=s.sweep*.001/samplesPerDiv;
    const trigger=triggerTime(profile,s.trigger,s.slope);
    result.locked=trigger!==null;
    const start=trigger ?? s.phase/profile.frequencyHz;
    for (let i=0;i<trace.length;i++) {
      const v=sampleBncTestSignal(profile,start+dt*i);
      trace[i]=v;
      if (Math.abs(v)>4*s.scale) result.clipped=true;
    }
    // Fewer than eight samples per cycle gives an unreliable on-screen
    // amplitude. Retain the plotted samples but suppress misleading numbers.
    result.undersampled=dt*profile.frequencyHz>1/8;
    if (!result.undersampled) {
      const m=measureTrace(trace,dt,t=>sampleBncTestSignal(profile,start+t));
      result.hz=m.hz;
      if (!result.clipped) result.vpp=m.vpp;
    }
    result.status=result.undersampled?'UNDERSAMPLED':result.clipped?'CLIPPED':
      !result.locked?'NO TRIGGER':result.hz===null?'SHORT SWEEP':'LIVE';
  }
  entry.settings=key;
  entry.phase=s.phase;
  entry.reading=result;
  return result;
}
