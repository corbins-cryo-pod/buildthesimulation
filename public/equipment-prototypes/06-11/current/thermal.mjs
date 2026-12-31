// Independent authored graph of normalized positive thermal exchange.
// No measured geometry, airflow, material, time, OEM setting or specimen process.
export const FIXTURE='BTS-OF12G-INDEPENDENT-EXCHANGE-001';
export const STEPS=32, CAPACITIES=Object.freeze([1,4]), MODES=Object.freeze(['weak','strong']);
export const NAMES=Object.freeze(['A','B','C','D','E','F','S']);
export const ZONES=Object.freeze([Object.freeze([0,0]),Object.freeze([1,0]),Object.freeze([2,0]),Object.freeze([0,1]),Object.freeze([1,1]),Object.freeze([2,1]),Object.freeze([3,1])]);
const graph=Object.freeze([[0,1],[1,2],[3,4],[4,5],[0,3],[1,4],[2,5]].map(Object.freeze));
const boundary=Object.freeze([0,3]),need=(q,m)=>{if(!q)throw Error(m)};
export function topology(mode,capacity){
 need(MODES.includes(mode)&&CAPACITIES.includes(capacity),'Unknown independent exchange fixture');
 return {mode,capacity,capacities:[1,1,1,1,1,1,capacity],source:1,links:graph.map(([a,b])=>({a,b,g:mode==='weak'?1/16:1/8})).concat({a:5,b:6,g:1/8}),reservoirLinks:boundary.map(i=>({i,g:1/8}))};
}
export function transient(mode,capacity,step=STEPS){
 need(Number.isInteger(step)&&step>=0&&step<=STEPS,'Unknown normalized step');
 const t=topology(mode,capacity),C=t.capacities,trace=[];let x=Array(7).fill(0),injected=0;
 const snap=n=>{
  const zone=x.slice(0,6),energy=x.reduce((sum,v,i)=>sum+v*C[i],0);
  return {step:n,values:[...x],zoneMean:zone.reduce((a,b)=>a+b,0)/6,zoneSpread:Math.max(...zone)-Math.min(...zone),specimen:x[6],energy,injected,residual:energy-injected};
 };
 trace.push(snap(0));
 for(let n=1;n<=step;n++){
  const delta=Array(7).fill(0);
  for(const {a,b,g}of t.links){const q=g*(x[b]-x[a]);delta[a]+=q;delta[b]-=q}
  for(const {i,g}of t.reservoirLinks){const q=g*(t.source-x[i]);delta[i]+=q;injected+=q}
  x=x.map((v,i)=>v+delta[i]/C[i]);
  need(x.every(v=>Number.isFinite(v)&&v>=0&&v<=1),'Normalized thermal invariant violated');trace.push(snap(n));
 }
 return {mode,capacity,topology:t,trace,current:trace.at(-1)};
}
export function compare(capacity,step){
 return {schema:'bts.synthetic-exchange-comparison.v1',fixture:FIXTURE,scope:'Independent dimensionless network; not an oven simulation, airflow prediction or sample process',physicalClaim:false,units:'normalized energy and dimensionless steps only',step,capacity,comparison:MODES.map(mode=>transient(mode,capacity,step))};
}
