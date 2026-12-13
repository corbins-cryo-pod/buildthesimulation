// Units are ms, mV and pA throughout the experiment. The active solver takes nA.
import {createActiveCable,stepActiveCable} from '../../cortex/active-cable.js';

export const sweeps=[15,14,12,68,41,51,54,58];
export const primary=571654895;
export const engine='palace-clamp/1';
export const modelKey=id=>'allen-human-'+id+'/1';
export const round=x=>Math.round(x*1e4)/1e4;
export function runClamp(model,p,somaOnly=false,progress=()=>{}){
  const {dt,dx,sampleMs,start,duration,tail,amp,bias,settle}=p;
  if(model.specimenId!==p.specimen || ![.005,.0025].includes(dt) ||
    ![20,40].includes(dx)||![.1,.02,.05].includes(sampleMs)||
    ![start,duration,tail,amp,bias,settle].every(Number.isFinite) ||
    ![start,duration,tail,settle].every(Number.isInteger)||
    start<5||tail<5||settle!==100||duration<1||start+duration+tail>1200||
    Math.abs(amp)>2000||Math.abs(bias)>300||!Number.isInteger(sampleMs/dt))
    throw Error('Unsupported protocol or specimen.');
  let nodes=model.variants[dx];
  if(somaOnly){
    const areaUm2=nodes.reduce((s,n)=>s+(n.sectionType==='soma'?n.areaUm2:0),0);
    nodes=[{areaUm2,sectionType:'soma',edgeUs:0,parent:-1}];
  }
  const c=createActiveCable(nodes,model.fit,{kv2TauGuard:model.kv2TauGuard!==false});
  const injectionNa=new Float64Array(c.n), options={injectionNa};
  const stride=Math.round(sampleMs/dt), total=Math.round((settle+start+duration+tail)/dt);
  const mv=[];
  let step=0;
  for(const [span,inc] of [[settle,0],[start,0],[duration,amp],[tail,0]]){
    injectionNa[0]=(bias+inc)/1000;
    const n=Math.round(span/dt);
    for(let k=1;k<=n;k++){
      stepActiveCable(c,dt,options);
      if(++step%1000===0)progress(step/total);
      if(k%stride===0&&step>=Math.round(settle/dt))mv.push(round(c.voltageMv[0]));
    }
  }
  return mv;
}
export function metrics(v,p){
  const {start,duration,sampleMs:dt}=p;
  const a=Math.round(start/dt),b=Math.round((start+duration)/dt), times=[];
  const mean=(l,r)=>v.slice(l,r).reduce((s,x)=>s+x,0)/(r-l);
  const base=mean(Math.max(0,a-Math.round(20/dt)),a);
  const end=mean(b-Math.min(Math.round(50/dt),Math.floor((b-a)/3)),b);
  for(let i=1;i<v.length;i++)if(v[i-1]<-25&&v[i]>=-25){
    const t=dt*(i-1+(-25-v[i-1])/(v[i]-v[i-1]));
    if(t>=start&&t<start+duration+Math.min(10,p.tail)&&(!times.length||t-times.at(-1)>=2))times.push(t);
  }
  const during=times.filter(t=>t<start+duration);
  const passive=p.amp<0&&duration>=200&&!times.length&&end<base;
  const i63=passive?v.findIndex((x,i)=>i>=a&&i<b&&x<=base+(end-base)*(1-Math.exp(-1))):-1;
  return {base,count:times.length,times,peak:Math.max(...v),latency:times.length?times[0]-start:null,
    rate:during.length*1000/duration,
    adaptation:during.length>=3?(during.at(-1)-during.at(-2))/(during[1]-during[0]):null,
    resistance:passive?1000*(end-base)/p.amp:null,t63:i63>=0?(i63-a)*dt:null};
}
export function rms(a,b,mask){
  if(a.length!==b.length)throw Error('Unaligned traces.');
  let n=0,s=0;
  for(let i=0;i<a.length;i++)if(!mask||!mask[i]){n++;s+=(a[i]-b[i])**2;}
  return n?Math.sqrt(s/n):null;
}
export function compare(p,trace,offset=p.offset){
  const v=p.raw?.map(x=>x+offset),sim=metrics(trace,p);
  const bio=v&&metrics(v,p),native=p.native&&metrics(p.native,p);
  const mask=new Uint8Array(trace.length);
  for(const t of [...sim.times,...(bio?.times||[])])
    mask.fill(1,Math.max(0,Math.floor((t-2)/p.sampleMs)),Math.ceil((t+5)/p.sampleMs)+1);
  return {sim,bio,native,measured:v,nativeRmse:native?rms(trace,p.native):null,bioRmse:bio?rms(trace,v,mask):null};
}
export function analog(p,v){
  return {schema:'bts.analog-waveform.v1',sampleId:'Cortex-'+p.specimen+'-'+(p.sweep??'custom'),revision:1,
    dtS:p.sampleMs/1000,t0S:0,channels:[{id:'soma-ideal',unit:'V',samples:v.map(x=>x/1000)}],
    provenance:{source:engine,type:'simulated',scale:'1 V/V, ideal soma signal without amplifier or electrode artifacts',
      specimen:p.specimen,sweep:p.sweep??null}};
}
