// Deterministic, paired synthetic cultures. The selection cultures and the
// evaluation cultures are disjoint. No cell is discarded after assignment.
import {writeFileSync} from 'node:fs';
import {population,simulate,summary,schema} from '../public/models/cortex/validation/culture/model.js';
const dir='public/models/cortex/validation/culture/';
const selectionSeeds=Array.from({length:8},(_,i)=>31+i);
const evaluationSeeds=Array.from({length:24},(_,i)=>71+i);
const designs=[35,17.5,13.5,10].flatMap(pitch=>[[5,9],[3,7.5],[9,9]].map(([w,h])=>({pitch,w,h})));
const measures=['reach','stableReach','solo','robust','nearest','commonNear','common'];
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
const stats=a=>({mean:+avg(a).toFixed(3),min:Math.min(...a),max:Math.max(...a)});
const panel=seeds=>seeds.map(s=>population(10000,s));
const train=panel(selectionSeeds);
const test=panel(evaluationSeeds);
const rows=[];
function evaluate(cultures,opts){
  return cultures.map(c=>summary(simulate(c,opts)));
}
// Predeclared objective: the lower isolated count across the optimistic
// and 300 µm passing-axon screens. Use the same normalized drive cap.
const training=designs.map(d=>{
  const ideal=avg(evaluate(train,d).map(s=>s.robust));
  const challenge=avg(evaluate(train,{...d,length:300}).map(s=>s.robust));
  return {...d,ideal,challenge,objective:Math.min(ideal,challenge)};
});
const best=training.slice().sort((x,y)=>y.objective-x.objective)[0];
const pick=designs.find(d=>d.pitch===best.pitch&&d.w===best.w&&d.h===best.h);
const reference={pitch:17.5,w:5,h:9},dense={pitch:13.5,w:3,h:7.5};
console.log('selected',best);
function record(options,group='layout'){
  const results=evaluate(test,options);
  const {pitch,w,h,radius,uncertainty,length,strength,areaLimit,law,sites}=results[0];
  const statsByKey=Object.fromEntries(measures.map(k=>[k,stats(results.map(s=>s[k]))]));
  const row={group,pitch,w,h,radius,uncertainty,length,strength,areaLimit,law,sites,...statsByKey,
    completeReach:results.filter(r=>r.reach===r.n).length,completeRobust:results.filter(r=>r.robust===r.n).length};
  rows.push(row);
  return row;
}
for(const length of [0,300]){
  for(const d of designs)record({...d,length});
  console.log('layouts',length,'done');
}
for(const length of [0,300]){
  for(const d of designs)record({...d,length,law:'linear'},'distance');
}
for(const d of [reference,dense,pick]){
  for(const length of [0,300]){
    for(const radius of [10,17])record({...d,length,radius},'range');
    for(const uncertainty of [.05,.20])record({...d,length,uncertainty},'variation');
    if(d.w*d.h<45)record({...d,length,areaLimit:true},'area');
  }
  for(const strength of [.15,.5])record({...d,length:300,strength},'susceptibility');
  record({...d,length:1000},'length');
  console.log('sensitivity',d.pitch,'done');
}
// Average marginal changes across all 24 acquisition orders of the four
// features. Threshold calibration uses continuous per-cell levels against
// the best common level on a 20-step grid. Site mapping uses all sites
// versus only the one nearest each known AIS.
function contributions(length){
  const values=Array.from({length:16},(_,i)=>{
    const r=rows.find(v=>v.group==='layout'&&v.length===length&&v.pitch===(i&1?pick.pitch:35)&&
      v.w===(i&2?pick.w:5)&&v.h===(i&2?pick.h:9));
    return r[(i&4)?(i&8?'robust':'common'):(i&8?'nearest':'commonNear')].mean;
  });
  const effects=[0,1,2,3].map(j=>{
    let v=0;
    values.forEach((x,i)=>{
      if(i&(1<<j))return;
      const n=i.toString(2).split('1').length-1;
      v+=(values[i|(1<<j)]-x)*[1/4,1/12,1/12,1/4][n];
    });
    return +v.toFixed(3);
  });
  return {length,values,order:['pitch','contact','map','level'],effects};
}
const study={schema,selectionSeeds,evaluationSeeds,count:10000,training,pick,
  contributions:[contributions(0),contributions(300)],rows};
writeFileSync(dir+'study.json',JSON.stringify(study)+'\n');
console.log('complete',study.contributions);
