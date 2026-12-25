/* Cutaneous Aβ teaching model. Every waveform and event in this model is synthetic.
   Units: milliseconds, millimeters of conduction path, m/s, normalized skin coordinates.
   Parameter choices below illustrate class behavior. No human recordings were fitted. */
(function (host) {
  'use strict';
  const types = {
    SA1: {name:'Slowly adapting I', ending:'Merkel cell–neurite complex', color:'#a04126',
      description:'A small field responds at contact, then fires unevenly while pressure persists.'},
    FA1: {name:'Fast adapting I', ending:'Meissner corpuscle', color:'#17655f',
      description:'A small field signals changes in contact, moving edges and low-frequency flutter.'},
    SA2: {name:'Slowly adapting II', ending:'Stretch-sensitive ending', color:'#776021',
      description:'A broad field responds to sustained stretch with a directional preference. Its link to Ruffini endings is uncertain.'},
    FA2: {name:'Fast adapting II', ending:'Pacinian corpuscle', color:'#565387',
      description:'A broad field responds to transients and rapid vibration, even at a distance from the contact.'}
  };
  const stimuli = [
    {id:'press',name:'Press & hold',description:'Compare the first contact, steady pressure and release.'},
    {id:'edge',name:'Moving edge',description:'Follow a raised edge as it crosses successive receptive fields.'},
    {id:'stretch',name:'Skin stretch',description:'Compare the sustained responses of differently oriented stretch-sensitive fibers.'},
    {id:'flutter',name:'Flutter',description:'Slow vibration favors the Meissner pathway. Watch for spikes in step with the cycles.'},
    {id:'vibration',name:'Vibration',description:'Fast vibration favors the Pacinian pathway. A fiber can skip cycles.'}
  ];
  const sources = [
    {title:'Johansson, 1978 · Human receptive fields and adaptation',url:'https://pubmed.ncbi.nlm.nih.gov/702358/'},
    {title:'Knibestöl, 1975 · Directional responses to skin stretch',url:'https://pubmed.ncbi.nlm.nih.gov/1127614/'},
    {title:'Kakuda, 1992 · Hand afferent conduction velocities',url:'https://pubmed.ncbi.nlm.nih.gov/1336831/'},
    {title:'Toma & Nakajima, 1995 · Vibratory tuning in the human hand',url:'https://pubmed.ncbi.nlm.nih.gov/7478256/'},
    {title:'Paré et al., 2003 · Uncertain identity of SA2 endings',url:'https://pubmed.ncbi.nlm.nih.gov/12528190/'},
    {title:'Human edge scanning, 2022 · Subfields and spike sequence',url:'https://doi.org/10.7554/eLife.81476'}
  ];
  const params = {duration:1200, onset:120, release:880, ramp:70, edgeCenter:500,
    edgeSpeed:2.8, refractory:2.4, flutter:30, vibration:200};
  const keys = Object.keys(types);
  const {onset,release,duration,refractory} = params;
  const TAU = Math.PI*2;
  const clamp = (n,lo=0,hi=1) => Math.min(hi,Math.max(lo,n));
  const smooth = x => (x=clamp(x),x*x*(3-2*x));
  function randomSequence(seed) {
    let s = seed | 0;
    return () => {
      s = (Math.imul(s,1664525)+1013904223) | 0;
      return (s >>> 0)/4294967296;
    };
  }
  function anatomy(id,seed,distance) {
    const i = (id-1)%4, type = keys[i];
    const rand = randomSequence(seed ^ Math.imul(id,0x9e3779b1));
    const first = id<=4;
    const x = first ? [.50,.48,.54,.42][i] : .06 + rand()*.88;
    const y = first ? [.50,.55,.44,.48][i] : .06 + rand()*.88;
    const radius = [.12,.128,.298,.37][i]*(.82+.36*rand());
    const preferred = first ? 0 : rand()*TAU;
    // Overlapping distributions, limited to the extrema in Kakuda's sample.
    // The outer diameter is an illustrative correlate, not a measured morphometry.
    const z = (rand()+rand()+rand()+rand()-2)*Math.sqrt(3);
    const velocity = Math.round(10*clamp([60.5,56,60.5,58][i]+7.35*z,36,73))/10;
    const diameter = Math.round((velocity/6 + rand()-.5)*10)/10;
    const subfields = [{x,y}];
    if (i<2) {
      const n = 4 + Math.floor(rand()*4);
      for (let k=1;k<n;k++) {
        const r = radius*.9*Math.sqrt(rand()), a=rand()*TAU;
        subfields.push({x:clamp(x+r*Math.cos(a)),y:clamp(y+r*Math.sin(a))});
      }
    }
    return {id,type,x,y,radius,diameter,velocity,delay:distance/velocity,
      preferred,subfields,gain:first?1.16:.68+.66*rand(),emitted:[],spikes:[],rate:0};
  }

  function run(options={}) {
    const num = (name,d,lo,hi) => Number.isFinite(+options[name]) ? clamp(+options[name],lo,hi) : d;
    const count = Math.round(num('count',128,1,16384));
    const seed = Math.trunc(num('seed',42,-2147483648,4294967295));
    const stimulus = stimuli.some(s=>s.id===options.stimulus) ? options.stimulus : 'press';
    const amplitude = num('amplitude',1,0,1.5), speed = num('speed',1,.5,1.5);
    const cx = num('cx',.5,0,1), cy = num('cy',.5,0,1), distance = num('distance',200,0,2000);
    const angle = num('angle',0,-360,360), radians = angle*Math.PI/180;
    const frequency = (stimulus==='flutter'||stimulus==='vibration') ? params[stimulus]*speed : null;
    const edge = stimulus==='edge', stretch = stimulus==='stretch';
    const radius = edge?.038:stretch?.25:frequency?.108:.143;
    const nx = Math.cos(radians), ny = Math.sin(radians);
    const edgeSpeed = params.edgeSpeed*speed/1000;
    const ramp = frequency ? 18 : edge ? 36 : params.ramp/speed;
    const end = release+ramp;
    const envelopeAt = t => amplitude*smooth((t-onset)/ramp)*smooth((end-t)/ramp);
    const edgeAt = t => (t-params.edgeCenter)*edgeSpeed;
    function stimulusAt(t) {
      const envelope = envelopeAt(t), p = edge ? edgeAt(t) : 0;
      return {x:cx+p*nx,y:cy+p*ny,radius,angle:radians,envelope,
        value:frequency ? envelope*Math.sin(TAU*frequency*(t-onset)/1000) : envelope};
    }

    function fire(f,t) {
      if (t<0 || t+f.delay>=duration || t-(f.emitted[f.emitted.length-1]??-Infinity)<refractory) return;
      f.emitted.push(t);
      f.spikes.push(t+f.delay);
    }
    // Soft footprint, normalized to one directly beneath the contact center.
    function weight(f) {
      const width = Math.hypot(radius,f.radius*.73);
      let total = 0;
      for(const p of f.subfields) {
        total += Math.exp(-.5*((p.x-cx)**2+(p.y-cy)**2)/(width*width));
      }
      return f.gain*total/f.subfields.length;
    }

    // Half-wave cycle triggers with a class-dependent tuning curve.
    // One candidate per cycle with phase jitter and missed cycles, no claim of
    // reliable one-spike control. Broad fields reflect transmission through tissue.
    function cycles(f,rand) {
      const gain = weight(f), h = frequency;
      const tuning = f.type==='FA1' ? 1.65*Math.exp(-.5*(Math.log(h/34)/.63)**2) :
        f.type==='FA2' ? 1.3/(1+(75/h)**2.4) :
        (f.type==='SA1'?.97:.44)/(1+(h/14)**2.6);
      const period = 1000/h, phase = .13+rand()*.16;
      for (let k=0;;k++) {
        const t = onset+(k+phase)*period;
        if (t>=end) break;
        const p = clamp((gain*envelopeAt(t)*tuning-.043)*1.03,0,.992);
        const draw=rand(),jitter=(rand()+rand()-1)*Math.min(.065*period,1.7);
        if (draw<p) fire(f,t+jitter);
      }
    }

    // Smooth edge footprint at the projected location of each terminal subfield.
    // Subfields always pool into ONE parent train. Type II pooling is broader.
    function edgeProfile(f) {
      const width = radius + (f.type==='SA2'?.145:f.type==='FA2'?.110:0);
      const centers = f.subfields.map(p=>(p.x-cx)*nx+(p.y-cy)*ny);
      let lateral = Math.abs((f.x-cx)*ny-(f.y-cy)*nx);
      const gain = f.gain*Math.exp(-.5*(lateral/.42)**2);
      const lo=Math.min(...centers)-3.6*width, hi=Math.max(...centers)+3.6*width;
      return t => {
        const s=edgeAt(t);
        if(s<lo||s>hi) return 0;
        let sum=0;
        for (let j=0;j<centers.length;j++) {
          const u=(s-centers[j])/width;
          sum += Math.exp(-.5*u*u);
        }
        return gain*sum/centers.length;
      };
    }

    // Integrate class-dependent drive at 1 ms, interpolate threshold crossings.
    // Random thresholds create interval variability. No spontaneous discharge.
    function ramps(f,rand) {
      const small=f.type==='SA1', broad=f.type==='SA2';
      const sensitivity=stretch ? (broad?.13+.87*(.5+.5*Math.cos(f.preferred-radians))**2:
        small?.022:.16) : 1;
      const contact=weight(f)*sensitivity;
      const profile=edge?edgeProfile(f):null;
      const spread=small?.74:broad?.12:.32;
      let threshold=.2+.62*rand(), integrated=0, previous=0;
      for (let t=onset+1;t<=Math.ceil(end);t++) {
        const u = envelopeAt(t)*(edge?profile(t):contact);
        const change = u-previous;
        previous=u;
        let drive;
        if (small) {
          const steady = 28+21*Math.exp(-(t-onset)/200);
          drive=steady*Math.max(0,u-.13)+5.6e3*Math.max(0,change-.0008);
        } else if (broad) {
          drive=(stretch?31:10)*Math.max(0,u-.12)+850*Math.max(0,change-.001);
        } else if (f.type==='FA1') {
          drive=5.1e3*Math.max(0,Math.abs(change)-.0017);
        } else {
          drive=2.8e3*Math.max(0,Math.abs(change)-.0034);
        }
        if(drive<=0) {integrated*=.96;continue;}
        const increment=Math.min(300,drive)/1000;
        integrated+=increment;
        if (integrated>=threshold) {
          const excess=integrated-threshold;
          fire(f,t-excess/increment);
          integrated=excess;
          threshold=1+spread*(rand()*2-1);
        }
      }
    }
    const fibers=[];
    for(let id=1;id<=count;id++) {
      const f=anatomy(id,seed,distance);
      const rand=randomSequence(Math.imul(id,0x85ebca6b)^Math.imul(seed,0xc2b2ae35));
      if (amplitude>0) (frequency ? cycles : ramps)(f,rand);
      f.rate=f.spikes.length*1000/duration;
      fibers.push(f);
    }
    return {fibers,duration,stimulusAt,stimulus,count,seed,amplitude,speed,frequency,distance,cx,cy,angle};
  }
  host.NerveModel={types,stimuli,params,sources,run};
})(typeof window!=='undefined'?window:globalThis);
