// Linear small-signal test fixture. All voltages referred to the same ideal
// bath or to the selected local return. Phasors use exp(+jωt). Units SI.
import {referenceCuff} from './physics-peripheral.js';

const TAU=2*Math.PI, D=180/Math.PI;
const mag=([x,y])=>Math.hypot(x,y);
const power=([x,y])=>x*x+y*y;
const mul=([x,y],[u,v])=>[x*u-y*v,x*v+y*u];
const sub=([x,y],[u,v])=>[x-u,y-v];
const add=([x,y],[u,v])=>[x+u,y+v];
const inv=([x,y])=>{const d=x*x+y*y;return d?[x/d,-y/d]:[0,0];};
// Ideal capacitance has exactly zero real part, including in the noise budget.
const polar=(m,a)=>[Math.abs(a)===Math.PI/2?0:m*Math.cos(a),m*Math.sin(a)];
const ground=[0,0];
export const electrical=c=>!!c&&(!c.kind||c.kind==='electrode');
// Some contacts support only a dry continuity measurement. Symbolic
// addresses and empty channels must never be displayed as a zero-ohm short.
export const dryConductor=c=>!!c&&!['logic','symbolic','duct','groove','lumen'].includes(c.kind)&&
  (c.open||Number.isFinite(c.seriesOhm));
export const loadDefaults={inputMeg:100,inputPf:8,temperatureK:298.15,ampRmsUv:3.2};
export const sweepHz=Array.from({length:25},(_,i)=>10**(1+i/6));

function interfaceZ(c,f){
  if(!electrical(c)||c.open||c.area<=0)return null;
  let z;
  if(c.cuffFactor){
    const ref=referenceCuff(f);
    z=polar(c.cuffFactor*ref.ohms/c.area,ref.deg/D);
  }else if(c.rctOhm>0&&c.cdlNf>0){
    z=inv([c.area/c.rctOhm,c.area*TAU*f*c.cdlNf*1e-9]);
  }else if(c.z1k>0){
    const a=c.alpha??.82;
    z=polar(c.z1k*(1000/f)**a/c.area,-Math.PI*a/2);
  }else return null;
  return [z[0]+(c.seriesOhm||0),z[1]];
}

// A wet metal opening has a specified impedance magnitude at 1 kHz.
// A fixture insulation resistance has no exponent and stays purely ohmic.
function leakage(c,f){
  if(!(c.leakOhm>0))return ground;
  const a=c.leakAlpha??0;
  return polar((f/1000)**a/c.leakOhm,Math.PI*a/2);
}

// Deduplicate reciprocal bridge reports. A broken signal path is independent
// of an unwanted short or a leak on the terminal side of that break.
export function network(rows){
  const edges=new Map(),mutual=new Map();
  for(const r of rows){
    const links=r.bridges?.length?r.bridges:r.bridgeTo?[{to:r.bridgeTo,ohm:r.bridgeOhm}]:[];
    for(const {to,ohm} of links){
      if(!rows[to-1]||to===r.channel)continue;
      const i=Math.min(r.channel,to),j=Math.max(r.channel,to),key=i+'-'+j;
      const g=1/Math.max(.001,ohm??10);
      if(!edges.has(key)||edges.get(key).g<g)edges.set(key,{i,j,g});
    }
    for(const {to,pf} of r.mutual??[]){
      if(!rows[to-1]||to===r.channel||!(pf>0))continue;
      const i=Math.min(r.channel,to),j=Math.max(r.channel,to),key=i+'-'+j;
      if(!mutual.has(key)||mutual.get(key).pf<pf)mutual.set(key,{i,j,pf});
    }
  }
  // Keep DC continuity and defect flags independent of capacitive pickup.
  const adj=rows.map(()=>[]);
  for(const {i,j,g} of edges.values()){
    adj[i-1].push([j,g]);adj[j-1].push([i,g]);
  }
  const branches=mutual.size?adj.map(a=>a.slice()):adj;
  for(const {i,j,pf} of mutual.values()){
    branches[i-1].push([j,0,pf]);branches[j-1].push([i,0,pf]);
  }
  const net={rows,adj,edges:[...edges.values()],branches};
  // Keep the fabricated network intact for terminal-by-terminal stress tests.
  // A crack in the final lead does not remove the original on-die coupling.
  if(rows.some(c=>c.terminalWear))net.fabricated={...net,rows:rows.map(c=>{
    if(!c.terminalWear)return c;
    const {terminalWear:w,...base}=c;
    return {...base,seriesOhm:w.originalOhm,open:w.originalOpen};
  })};
  return net;
}
function closure(net,ch){
 const ids=[ch],byId=new Map([[ch,0]]),links=[];
 for(const id of ids){
   const i=byId.get(id);
   for(const [other,g,pf=0] of net.branches[id-1]){
     if(!byId.has(other)){byId.set(other,ids.length);ids.push(other);}
     const j=byId.get(other);
     if(j>i)links.push({i,j,g,pf});
   }
 }
 return {ids,links};
}
// The parallel shank forms a chain until a short creates a loop. For
// tree components reduce from leaves toward the selected terminal, then
// propagate voltages outward. BFS puts parents before children. This
// avoids repeated sparse matrix allocation during a live spectrum sweep.
function solve(diag,links,omegaPf){
 if(links.length===diag.length-1){
   for(let k=links.length-1;k>=0;k--){
     const {i,j,g,pf}=links[k],y=[g,omegaPf*pf];
     const ratio=mul(y,inv(add(y,diag[j])));
     diag[i]=add(diag[i],mul(ratio,diag[j]));
     diag[j]=ratio;
   }
   diag[0]=inv(diag[0]);
   for(const {i,j} of links)diag[j]=mul(diag[i],diag[j]);
   return diag;
 }
 const off=diag.map(()=>new Map());
 for(const {i,j,g,pf} of links){
   const y=[g,omegaPf*pf];
   diag[i]=add(diag[i],y);diag[j]=add(diag[j],y);
   off[j].set(i,sub(off[j].get(i)||ground,y));
 }
 return column(diag,off);
}
// Solve Yz=e0 using sparse elimination, preserving a single column of the
// symmetric impedance matrix. With reciprocity it also gives each path's
// contribution to the selected recording terminal. DC terms are passive.
function column(diag,off){
 const n=diag.length,rhs=diag.map((_,i)=>i?ground:[1,0]);
 for(let i=n-1;i>0;i--){
   const pivot=inv(diag[i]);
   for(const [j,v] of off[i]){
     const a=mul(v,pivot);
     diag[j]=sub(diag[j],mul(a,v));
     for(const [k,u] of off[i])if(k<j)off[j].set(k,sub(off[j].get(k)||ground,mul(a,u)));
   }
 }
 for(let i=0;i<n;i++){
   let b=rhs[i];for(const [j,v] of off[i])b=sub(b,mul(v,rhs[j]));
   rhs[i]=mul(b,inv(diag[i]));
 }
 return rhs;
}
// The same one-port reduction is used by the Palace meter. Model fatigue
// after the die in the selected lead. Other ports retain their calibration
// terminations. The unloaded driving-point impedance and the original
// loaded transfer determine the change in gain. Noise in the added contact
// is independent of the on-die sources and includes the input divider.
function wornSample(net,comp,f,load,loaded){
 const wear=net.rows[comp.ids[0]-1].terminalWear;
 if(!wear)return sample(net.fabricated,comp,f,load,loaded);
 if(wear.open)return {z:ground,h:ground,gain:0,phaseDeg:0,thermalOhm:0,coupling:0,partner:null,
   budget:{interface:0,series:0,return:0,leakage:0,bridge:0}};
 const base=sample(net.fabricated,comp,f,load,false).z;
 const z=add(base,[wear.addedOhm,0]);
 if(!loaded)return {z};
 const source=sample(net.fabricated,comp,f,load,true);
 const input=[1e-6/load.inputMeg,TAU*f*load.inputPf*1e-12],one=[1,0];
 const divider=inv(add(one,mul(z,input)));
 const correction=mul(add(one,mul(base,input)),divider),scale=power(correction);
 const h=mul(source.h,correction),budget=source.budget;
 for(const k of Object.keys(budget))budget[k]*=scale;
 budget.series+=wear.addedOhm*power(divider);
 return {z:mul(z,divider),h,gain:mag(h),phaseDeg:Math.atan2(h[1],h[0])*D,
   thermalOhm:Object.values(budget).reduce((a,b)=>a+b,0),budget,
   coupling:source.coupling*mag(correction),partner:source.partner};
}
function sample(net,comp,f,load,loaded){
 if(net.fabricated)return wornSample(net,comp,f,load,loaded);
 const {ids,links}=comp,src=[],gIn=loaded?1e-6/load.inputMeg:0;
 const omegaPf=TAU*f*1e-12;
 const diag=ids.map(id=>{
   const c=net.rows[id-1],z=interfaceZ(c,f);
   const other=net.rows[c.returnChannel-1];
   let ret=c.returnChannel&&interfaceZ(other,f);
   if(ret)ret=inv(add(add(inv(ret),leakage(other,f)),[0,omegaPf*(other.parasiticPf??5)]));
   const y=!z||c.detail?.referenceLost||c.returnChannel&&!ret?ground:inv(ret?add(ret,z):z);
   const shunt=leakage(c,f),series=c.seriesOhm||0;
   if(loaded)src.push({y,series,contact:z?z[0]-series:0,ret:ret?ret[0]:0,leak:shunt[0]});
   return [y[0]+gIn+shunt[0],y[1]+shunt[1]+omegaPf*((c.parasiticPf??5)+(loaded?load.inputPf:0))];
 });
 const z=solve(diag,links,omegaPf);
 if(!loaded)return {z:z[0]};
 const h=mul(z[0],src[0].y);
 let worst=0,partner=null;
 // Dissipation for a unit test current at the selected terminal. Each
 // branch contributes |I|² Re(Z) or |ΔV|² Re(Y) to Re(Zth). Summing
 // directly avoids subtracting almost equal terms on floating inputs.
 // The front-end floor accounts for the amplifier, including its load.
 const budget={interface:0,series:0,return:0,leakage:0,bridge:0};
 for(let i=0;i<z.length;i++){
   const s=src[i],current2=power(z[i])*power(s.y);
   budget.interface+=current2*s.contact;
   budget.series+=current2*s.series;
   budget.return+=current2*s.ret;
   budget.leakage+=power(z[i])*s.leak;
   if(!i)continue;
   const cross=Math.sqrt(current2);
   if(cross>worst){worst=cross;partner=ids[i];}
 }
 for(const {i,j,g} of links)if(g)budget.bridge+=power(sub(z[i],z[j]))*g;
 const thermalOhm=Object.values(budget).reduce((sum,r)=>sum+r,0);
 return {z:z[0],h,gain:mag(h),phaseDeg:Math.atan2(h[1],h[0])*D,thermalOhm,budget,coupling:worst,partner};
}

// Three-point Gauss–Legendre quadrature in eight sub-bands. Panels are
// logarithmically spaced, weights integrate in Hz, including the Jacobian.
const band=[];
for(let i=0;i<8;i++){
 const left=300*(7000/300)**(i/8),right=300*(7000/300)**((i+1)/8);
 const mid=(left+right)/2,half=(right-left)/2,offset=half*Math.sqrt(.6);
 band.push([mid-offset,half*5/9],[mid,half*8/9],[mid+offset,half*5/9]);
}
export function readout(net,ch,hz=1000,fixture={}){
 const c=net.rows[ch-1];
 if(!electrical(c))return null;
 const load={...loadDefaults,...fixture},comp=closure(net,ch);
 if(![hz,load.inputMeg].every(x=>Number.isFinite(x)&&x>0)||
   ![load.inputPf,load.ampRmsUv,load.temperatureK].every(x=>Number.isFinite(x)&&x>=0))
   throw new RangeError('Invalid frequency or test fixture');
 const at=f=>response(net,comp,f,load);
 const curve=sweepHz.map(at),point=curve.find(x=>x.hz===hz)||at(hz);
 const integrals={};
 for(const [f,weight] of band){
   const {budget}=sample(net,comp,f,load,true);
   for(const [key,value] of Object.entries(budget))integrals[key]=(integrals[key]??0)+weight*value;
 }
 const noiseBudgetUv={};
 for(const [key,value] of Object.entries(integrals))
   noiseBudgetUv[key]=Math.sqrt(4*1.380649e-23*load.temperatureK*value)*1e6;
 const noiseUv=Math.hypot(...Object.values(noiseBudgetUv));
 noiseBudgetUv.amplifier=load.ampRmsUv;
 const totalUv=Math.hypot(noiseUv,load.ampRmsUv);
 return {point,curve,noiseUv,totalUv,noiseBudgetUv,load,component:comp.ids,transferUv:100*point.gain,
   ...(c.noiseReference?{noiseReference:{...c.noiseReference,residualUv:totalUv-c.noiseReference.meanUv}}:{}),
   snrDb:point.gain>0&&totalUv>0?20*Math.log10(100*point.gain/totalUv):null};
}
export const gain1k=(net,ch)=>sample(net,closure(net,ch),1000,loadDefaults,true).gain;

function response(net,comp,f,load){
   const {z}=sample(net,comp,f,load,false),v=sample(net,comp,f,load,true);
   return {hz:f,impedanceOhm:mag(z)||null,phaseDeg:Math.atan2(z[1],z[0])*D,
     gain:v.gain,lagDeg:v.phaseDeg,coupling:v.coupling,partner:v.partner,thermalOhm:v.thermalOhm};
}
export function terminal(net,ch,hz=1000,inputMeg=loadDefaults.inputMeg){
 if(!electrical(net.rows[ch-1]))return null;
 if(![hz,inputMeg].every(x=>Number.isFinite(x)&&x>0))throw new RangeError('Invalid frequency or test fixture');
 return response(net,closure(net,ch),hz,{...loadDefaults,inputMeg});
}
