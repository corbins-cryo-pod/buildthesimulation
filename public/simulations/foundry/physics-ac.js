// Linear small-signal test fixture. All voltages referred to the same ideal
// bath or to the selected local return. Phasors use exp(+jωt). Units SI.
import {referenceCuff} from './physics-peripheral.js';

const TAU=2*Math.PI, D=180/Math.PI;
const mag=([x,y])=>Math.hypot(x,y);
const mul=([x,y],[u,v])=>[x*u-y*v,x*v+y*u];
const sub=([x,y],[u,v])=>[x-u,y-v];
const add=([x,y],[u,v])=>[x+u,y+v];
const inv=([x,y])=>{const d=x*x+y*y;return d?[x/d,-y/d]:[0,0];};
const polar=(m,a)=>[m*Math.cos(a),m*Math.sin(a)];
const ground=[0,0];
export const electrical=c=>!!c&&(!c.kind||c.kind==='electrode');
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

// Deduplicate reciprocal bridge reports. A broken signal path is independent
// of an unwanted short or a leak on the terminal side of that break.
export function network(rows){
  const edges=new Map();
  for(const r of rows){
    const links=r.bridges?.length?r.bridges:r.bridgeTo?[{to:r.bridgeTo,ohm:r.bridgeOhm}]:[];
    for(const {to,ohm} of links){
      if(!rows[to-1]||to===r.channel)continue;
      const i=Math.min(r.channel,to),j=Math.max(r.channel,to),key=i+'-'+j;
      const g=1/Math.max(.001,ohm??10);
      if(!edges.has(key)||edges.get(key).g<g)edges.set(key,{i,j,g});
    }
  }
  const adj=rows.map(()=>[]);
  for(const {i,j,g} of edges.values()){
    adj[i-1].push([j,g]);adj[j-1].push([i,g]);
  }
  return {rows,adj,edges:[...edges.values()]};
}
function closure(net,ch){
 const ids=[ch], byId=new Map([[ch,0]]);
 for(const i of ids)for(const [j] of net.adj[i-1])if(!byId.has(j)){byId.set(j,ids.length);ids.push(j);}
 return {ids,byId};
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
function sample(net,comp,f,load,loaded){
 const {ids,byId}=comp,src=[],off=ids.map(()=>new Map()),gIn=loaded?1e-6/load.inputMeg:0;
 const diag=ids.map((id,i)=>{
   const c=net.rows[id-1],z=interfaceZ(c,f);
   const other=net.rows[c.returnChannel-1];
   let ret=c.returnChannel&&interfaceZ(other,f);
   if(ret)ret=inv(add(inv(ret),[other.leakOhm>0?1/other.leakOhm:0,TAU*f*(other.parasiticPf??5)*1e-12]));
   const y=!z||c.detail?.referenceLost||c.returnChannel&&!ret?ground:inv(ret?add(ret,z):z);
   src.push(y);
   const a=[y[0]+gIn+(c.leakOhm>0?1/c.leakOhm:0),y[1]+TAU*f*1e-12*((c.parasiticPf??5)+(loaded?load.inputPf:0))];
   for(const [j,g] of net.adj[id-1]){
     a[0]+=g;
     const k=byId.get(j);if(k<i)off[i].set(k,[-g,0]);
   }
   return a;
 });
 const z=column(diag,off),h=mul(z[0],src[0]);
 let worst=0,partner=null,thermal=z[0][0];
 for(let i=0;i<z.length;i++){
   thermal-=mag(z[i])**2*gIn;
   if(!i)continue;
   const cross=mag(mul(z[i],src[i]));
   if(cross>worst){worst=cross;partner=ids[i];}
 }
 return {z:z[0],h,gain:mag(h),phaseDeg:Math.atan2(h[1],h[0])*D,thermalOhm:Math.max(0,thermal),coupling:worst,partner};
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
 // Log-spaced trapezoids integrate Re(Z_th) excluding amplifier input-R
 // noise, then add independent front-end floor in quadrature.
 let integral=0,last;
 for(let i=0;i<=24;i++){
   const f=300*(7000/300)**(i/24);
   const value=sample(net,comp,f,load,true).thermalOhm;
   if(last)integral+=(f-last.f)*(last.value+value)/2;
   last={f,value};
 }
 const noiseUv=Math.sqrt(4*1.380649e-23*load.temperatureK*integral)*1e6;
 const totalUv=Math.hypot(noiseUv,load.ampRmsUv);
 return {point,curve,noiseUv,totalUv,load,component:comp.ids,transferUv:100*point.gain,
   snrDb:point.gain>0&&totalUv>0?20*Math.log10(100*point.gain/totalUv):null};
}
export const gain1k=(net,ch)=>sample(net,closure(net,ch),1000,loadDefaults,true).gain;

function response(net,comp,f,load){
   const {z}=sample(net,comp,f,load,false),v=sample(net,comp,f,load,true);
   return {hz:f,impedanceOhm:mag(z)||null,phaseDeg:Math.atan2(z[1],z[0])*D,
     gain:v.gain,lagDeg:v.phaseDeg,coupling:v.coupling,partner:v.partner,thermalOhm:v.thermalOhm};
}
export function terminal(net,ch,hz,inputMeg){
 return electrical(net.rows[ch-1])?response(net,closure(net,ch),hz,{...loadDefaults,inputMeg}):null;
}
