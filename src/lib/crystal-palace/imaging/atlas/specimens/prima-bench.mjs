import {buildTransferModel,advanceCircuit,returnCurrentsA,surfaceGreenOhm} from '../../../../prima/physics.mjs';

const cache=new WeakMap();
function network(s,nq){
 let byResolution=cache.get(s);
 if(!byResolution){byResolution=new Map();cache.set(s,byResolution)}
 if(byResolution.has(nq))return byResolution.get(nq);
 const c=s.circuit,g=s.geometry;
 // Use the explicit low-level interface, so the old lab's 2–6 µm slider
 // cannot truncate the reconstructed band or replace the clinical coordinates.
 const m=buildTransferModel(g,{conductivitySm:c.mediumSm,returnSubdivisions:nq});
 m.activeCapacitanceF=c.capacitanceFm2*s.sites[0].areaUm2*1e-12;
 m.returnCapacitanceF=c.capacitanceFm2*s.terminals.find(t=>t.id==='RET').areaUm2*1e-12;
 byResolution.set(nq,m);return m;
}
function fieldWeights(m,s,site,z){
 const [x,y]=site.center;
 const active=[],mesh=[];
 for(const [u,v] of s.sites.map(q=>q.center)){
  active.push(surfaceGreenOhm(x-u,y-v,z,m.activeWidthUm,m.conductivitySm));
  let R=0;
  for(const d of m.offsets)R+=d.weight*surfaceGreenOhm(x-u-d.xUm,y-v-d.yUm,z,m.returnWidthUm,m.conductivitySm);
  mesh.push(R);
 }
 return {active,mesh};
}
function sum(a){return a.reduce((v,q)=>v+q,0)}
function dot(a,b){let v=0;for(let i=0;i<a.length;i++)v+=a[i]*b[i];return v}
export function tracePrima(s,{index=s.initial,pattern='single',irradiance=1,gap=45,dt=.1,nq=8}={}){
 if(!s.sites[index]||!['dark','single','cluster'].includes(pattern)||!(gap>=0&&gap<=500&&irradiance>=0&&irradiance<=3&&dt>=.005&&dt<=1))throw Error('Invalid bench input');
 const site=s.sites[index],c=s.circuit,g=s.geometry,m=network(s,nq);
 const ids=[],on=Float64Array.from(s.sites,q=>{
  const light=pattern==='single'?q.id===site.id:pattern==='cluster'&&Math.hypot(q.center[0]-site.center[0],q.center[1]-site.center[1])<g.pitchUm+.0001;
  if(light)ids.push(q.id);
  return light?irradiance*g.photosensitiveAreaPerDiodeUm2*1e-9*c.responsivityAW:0;
 });
 const dark=new Float64Array(m.n),cfg={...c,shuntMohm:c.shuntOhm/1e6};
 const w=fieldWeights(m,s,site,gap);
 const history=[];let state={chargeC:dark.slice()},kcl=0,net=0,balance=0,chargeOn=0;
 function next(time,h,photo,phase){
  const prev=state.chargeC;
  state=advanceCircuit(m,cfg,state,photo,h*.001);
  const i=state.currentA,r=returnCurrentsA(m,i),v=state.voltageV[index];
  kcl=Math.max(kcl,state.residualA);net=Math.max(net,Math.abs(sum(i)+sum(r)));
  const totalQ=sum(state.chargeC);
  balance=Math.max(balance,Math.abs(sum(prev)-totalQ-h*.001*sum(r)));
  const Iphoto=photo[index]*1e6,measured=i[index]*1e6;
  history.push({timeMs:time,phase,photoUa:Iphoto,terminalV:v,currentUa:measured,diodeUa:1e-3*c.diodeSaturationNa*Math.expm1(v/(2*c.diodeIdeality*8.617333262145e-5*c.temperatureK)),
   shuntUa:1e6*v/c.shuntOhm,storedNC:state.chargeC[index]*1e9,storedReturnNC:-totalQ*1e9,
   allActiveUa:sum(i)*1e6,returnUa:sum(r)*1e6,probeMv:(dot(w.active,i)+dot(w.mesh,r))*1000});
 }
 next(0,0,dark,'rest');
 for(const [a,b,src,label] of [[0,5,on,'pulse'],[5,100,dark,'recovery']]){
  const n=Math.ceil((b-a)/dt),h=(b-a)/n;
  for(let j=0;j<=n;j++)next(a+h*j,j?h:0,src,label);
  if(label==='pulse')chargeOn=history.at(-1).storedNC;
 }
 const last=history.at(-1);
 return {site:site.id,center:site.center,terminal:site.terminal,pattern,ids,irradiance:pattern==='dark'?0:irradiance,gapUm:gap,dtMs:dt,nq,
  activeF:m.activeCapacitanceF,returnF:m.returnCapacitanceF,mediumSelfOhm:m.impedanceOhm[index*m.n+index],
  maxKclA:kcl,maxPortA:net,maxChargeErrorC:balance,onNC:chargeOn,recoveryNC:last.storedNC-chargeOn,residualNC:last.storedNC,
  peakMv:Math.max(...history.map(x=>x.probeMv)),history};
}
export function sectionPrima(s,E=s.materials.find(m=>m.id==='si').mechanics.youngPa,F=1e-6){
 const thickness=s.parts.find(p=>p.id==='die').shape.height*1e-6;
 const span=s.dimensions.width*1e-6,width=100e-6;
 const I=width*thickness**3/12,k=48*E*I/span**3;
 return {E,F,span,width,thickness,I,k,deflectionM:F/k};
}
