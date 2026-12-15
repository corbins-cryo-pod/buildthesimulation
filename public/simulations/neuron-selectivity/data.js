import {survey,decode} from '../../models/cortex/validation/culture/volume/geometry.js';
import {classify,trial,verify,targets} from '../../models/cortex/validation/culture/address/model.js';
import {population} from '../../models/cortex/validation/culture/model.js';
import {evaluate,unpack,numbers} from '../../models/cortex/validation/culture/optimization/events.js';
import {readCulture} from '../../models/cortex/validation/culture/timing/model.js';
import {rotation} from '../../models/cortex/validation/culture/sensitivity/model.js';
import {unroll} from '../../models/cortex/validation/culture/excitability/plot.js';
const cache=new Map();
export async function request(path){
 const key='/models/cortex/validation/'+path+'.json';
 if(!cache.has(key))cache.set(key,(async()=>{
  const r=await fetch(key);if(!r.ok)throw Error('Missing '+path);return r.json();
 })().catch(e=>{cache.delete(key);throw e}));
 return cache.get(key);
}
const get=p=>request('culture/'+p);
async function compressed(file){
 const r=await fetch('/models/cortex/propagation/'+file+'.json.gz');
 if(!r.ok)throw Error('Missing morphology');
 const bytes=new Uint8Array(await r.arrayBuffer());
 if(bytes[0]!==31)return JSON.parse(new TextDecoder().decode(bytes));
 return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
}
export const fmt=n=>n.toLocaleString('en-US');
const layouts=['plate','narrow','broad','quad'];
export function volume(raw){
 const xyz=decode(raw.xyz,Float32Array),drop=decode(raw.drop);
 return {xyz,layouts:layouts.map(key=>{
  const g={...raw.models[key],depth:450,shell:20,loss:true};
  return {...g,...survey(xyz,drop,g)};
 })};
}
export function commands(raw){
 verify(raw);
 const all=raw.results.map((_,i)=>classify(trial(raw,i)));
 const boards=[raw.results,raw.subset.subthick,raw.subset.adapt].map(results=>Object.keys(raw.subset.adapt).map(Number).map(code=>({code,ok:classify({...results[code],ask:targets(raw,code)}).exact})));
 return {ids:raw.ids,all,boards};
}
export function tree(m,r){
 let j=0;
 const nodes=m.nodes.filter(n=>n.areaUm2).map(n=>{
  const ax=n.sectionType==='axon',i=ax?j++:-1;
  return {path:n.pathUm,ax,arrival:ax?[r.cases[4].arrivals[i],r.cases[1].arrivals[i]]:[],diameter:n.diameterUm};
 });
 if(j!==r.cases[4].arrivals.length)throw Error('Axon data mismatch');
 return nodes;
}
export function sheet(a){
 const alphabet='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
 return population().map(({x,y},i)=>[x/3850,y/2100,alphabet.indexOf(a.primary[i*3])%4]);
}
export function network(study,rounds){
 const trials=rounds.flat().map(unpack);
 return {xy:numbers(study.xy),modes:[[0,false],[1,false],[1,true]].map(([arm,strict])=>evaluate(trials,arm,strict).series)};
}
export function synapses(d){
 return ['base','g50','mixed','off'].map(k=>({rows:d.example.pulses[k],xyz:d.example.positions.flat().map(x=>x/10),stat:rotation(d.rows,k)}));
}
export function timing(raw){
 const ds=raw.map(readCulture);
 return ['fixed_1000_1_100','fixed_1000_4_100','guard_1000_4_100'].map(key=>{
  const cases=ds.map(d=>d.byKey[key]);
  return {xyz:Float32Array.from(ds[0].coords,x=>x/100),m:cases[0],hit:cases.reduce((v,c)=>v+c.hit,0),extra:cases.reduce((v,c)=>v+c.extra,0)};
 });
}
const prep={
 volume:async()=>volume(await get('volume/culture')),
 commands:async()=>commands(await get('address/study')),
 raster:async()=> (await request('optotagging')).pulses.filter(x=>!x.selection),
 arbor:async()=>tree(...await Promise.all(['arbor-571654895-20','replay-571654895-20-0.005'].map(compressed))),
 design:async()=> (await request('design')).rows,
 sheet:async()=>sheet(await get('active')),
 network:async()=>network(await get('optimization/study'),await Promise.all([1,2,3,4].map(i=>get('optimization/round-'+i)))),
 timing:async()=>timing(await Promise.all(['A','B','C'].map(k=>get('timing/'+k)))),
 synapses:async()=>synapses(await get('sensitivity/results')),
 traces:async()=>{const study=await get('excitability/results');
  return Promise.all(study.sweeps.slice(0,4).map(async r=>({r,v:unroll(r,...await Promise.all([request('sweep-'+r.sweep),get('excitability/wave-'+r.sweep)]))})))}
};
export async function prepare(key){
 if(key==='matrix')key='commands';
 if(!prep[key])return {};
 if(!cache.has(key))cache.set(key,prep[key]().catch(e=>{cache.delete(key);throw e}));
 return cache.get(key);
}
// Scalar series are transcribed from the linked study tables. Tests compare them to the source reports.
export const summaries={
 compare:[[241,271,296,170],[215,240,207,62]],
 ribbon:[[32,1.879,39,80],[64,.936,85,40],[128,.461,192,20],[256,.216,256,10]],
 order:[[70,41,36],[77,36,25],[92,10,2]],
 slots:[[14883,14714,14541,14219,5144],[14866,14714,14559,14404,14247]]
};
export function result(c,d,i){
 switch(c.visual){
  case 'volume':return c.id==='one'?c.metric:fmt(10000-d.layouts[i].available);
  case 'matrix':return String(d.boards[i].filter(a=>a.ok).length);
  case 'ribbon':return summaries.ribbon[i][1].toFixed(3)+' µm';
  case 'network':return fmt(d.modes[i].at(-1).passes);
  case 'order':return String(summaries.order[i][0]);
  case 'timing':return fmt(d[i].hit);
  case 'slots':return fmt(summaries.slots[i][4]);
  case 'synapses':return (100*d[i].stat.hit/d[i].stat.n).toFixed(2)+'%';
  default:return c.metric;
 }
}
