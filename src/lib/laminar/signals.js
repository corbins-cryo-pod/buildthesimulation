import { samplesPerMs as S, spikeTemplate, tree } from './circuit.js';
import { SUBTYPES } from './population.js';
import { contactNodes, contactField } from '../stimulation/field.js';
import { createRng } from '../stimulation/ongoing.js';

export const HISTORY = 2000;
const capacity = (HISTORY + 30) * S;
const sigma = [0.3, 0.3, 0.3];
const templates = new Map();
export function template(type) {
  if (!templates.has(type)) templates.set(type, spikeTemplate(type < 2, SUBTYPES[type].diameter));
  return templates.get(type);
}

export function leadAt(pop,id,contact) {
  const type = pop.subtype[id], shape = template(type);
  // The population frame has Y depth. The disk quadrature library uses Z depth.
  const {nodes} = tree(!!pop.inhibitory[id], SUBTYPES[type].diameter, id*2.39996323);
  const lead = nodes.map(({position:[x,y,z]}) => contactField(
    [pop.x[id]+x,pop.z[id]+z,pop.y[id]+y], contact, sigma));
  const wave = Float32Array.from(shape.currents, currents=>{
    let v = 0;
    for (let j=1; j<lead.length; j++) v += (lead[j]-lead[0]) * currents[j];
    return v;
  });
  return {wave,crossing:shape.crossing};
}

export function crossings(samples,threshold) {
  const indices = [];
  for (let i=1;i<samples.length;i++) {
    if (samples[i-1]>threshold && samples[i]<=threshold) {
      indices.push(i);
      i+=S-1; // 1 ms holdoff
    }
  }
  return indices;
}

export function createSignals(pop) {
  const probes = [];
  // Keep unpinned cells too. Monotonic indices prevent wrapped links.
  const size = 1 << 20, mask = size-1;
  const times = new Float64Array(size), prev = new Float64Array(size);
  const heads = new Float64Array(pop.count).fill(-1);
  const links = new Map();
  let index=0;
  const end = () => Math.floor((pop.time-1)*S); // pre-crossing portion
  function event(id, when) {
    const pos = index & mask;
    prev[pos]=heads[id]; times[pos]=when; heads[id]=index++;
    const linked = links.get(id);
    if (!linked) return;
    for (const {probe, wave, crossing} of linked) {
      const offset = Math.round(when*S)-crossing;
      for (let j=Math.max(0,probe.first-offset); j<wave.length; j++)
        probe.samples[(offset+j)%capacity]+=wave[j];
    }
  }
  function events(id,startMs,stopMs) {
    const result=[];
    for (let n=heads[id]; n>=0 && n>=index-size; n=prev[n&mask]) {
      const t = times[n&mask];
      if (t<startMs) break;
      if (t<=stopMs) result.push(t);
    }
    return result.reverse();
  }
  function detach(probe) {
    for (const id of probe.ids ?? []) {
      const left = links.get(id).filter(row=>row.probe!==probe);
      if (left.length) links.set(id,left); else links.delete(id);
    }
    const i=probes.indexOf(probe);
    if (i>=0) probes.splice(i,1);
  }
  function position(probe) {
    const slot = probes.indexOf(probe);
    detach(probe);
    probes.splice(slot<0?probes.length:slot,0,probe);
    probe.first = Math.max(0,Math.floor(pop.time*S));
    probe.placedMs=pop.time;
    probe.samples = new Float32Array(capacity);
    probe.rng = createRng(9271+probe.number);
    probe.ids = pop.near(probe.x,probe.y,probe.z,155);
    const disk = contactNodes({shape:'disk', diameter:20, tilt:0, x:probe.x,y:probe.z,z:probe.y},48);
    for (const id of probe.ids) {
      if (!links.has(id)) links.set(id,[]);
      links.get(id).push({probe,...leadAt(pop,id,disk)});
    }
  }
  function advance(until) {
    while (pop.time<until) {
      const t=Math.min(until,pop.time+16);
      const first=Math.floor(pop.time*S)+10*S, last=Math.floor(t*S)+10*S;
      for (const p of probes) {
        for (let i=first;i<last;i++) p.samples[i%capacity]=0;
        for (let i=Math.floor(pop.time*S);i<Math.floor(t*S);i++)
          p.samples[i%capacity]+=3*(p.rng()+p.rng()+p.rng()+p.rng()-2);
      }
      pop.advance(t,event);
    }
  }
  function read(probe,ms) {
    const stop=end(), start=stop-Math.round(ms*S);
    const samples=new Float32Array(stop-start);
    for (let i=start;i<stop;i++) samples[i-start]=i<probe.first?NaN:probe.samples[i%capacity];
    return {startMs:start/S,samples,indices:crossings(samples,probe.threshold)};
  }
  // Recreate the selected source from the identical kernel and spike times.
  // A null result denotes a cell outside the finite recording neighborhood.
  function contribution(probe,id,ms) {
    const link=links.get(id)?.find(entry=>entry.probe===probe);
    if(!link)return null;
    const {wave,crossing}=link, stop=end(),start=stop-Math.round(ms*S);
    const samples=new Float32Array(stop-start);
    samples.fill(NaN,0,Math.max(0,probe.first-start));
    for(const t of events(id,Math.max(probe.placedMs,(start-wave.length)/S),pop.time)) {
      const offset=Math.round(t*S)-crossing-start;
      for(let k=Math.max(0,-offset); k<wave.length && offset+k<samples.length; k++)
        samples[offset+k]+=wave[k];
    }
    return samples;
  }
  return {probes,position,detach,advance,read,events,event,contribution,endMs:()=>end()/S};
}
