// All counts come from the full 22 ms replays. Pool by culture, then by slot order.
export const chapters=['Cell 2','1,000 cells','Incoming signals','Five rotations','Strength','Input count','Release','Placement','Score cutoff','Initial state'];
export const options={base:'Reference',off:'Synapses off',exc:'Excitation only',inh:'Inhibition only',g50:'Half strength',mixed:'E dendrite, I soma'};
export const gains=['g25','g50','g75','g90','base','g110','g125','g200'];
export const levels=[25,50,75,90,100,110,125,200];
export const fan=[10,25,50,100,250,500];
export const baseline={base:'base',off:'off',exc:'exc',inh:'inh',g50:'half',mixed:'mixed'};
export const pct=(n,total,d=1)=>(100*n/total).toFixed(d)+'%';
export const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});
export function sum(a){
 const z={n:1000*a.length,runs:a.length};
 for(const key of ['hit','early','other','axon','full','silent','rescued','lost','extra','extraFull','somaless','total','eBefore','iBefore','both','anyInput','prep','transmissions']){
  z[key]=a.reduce((s,r)=>s+(r[key]??0),0);
 }
 z.slots=Array.from({length:5},(_,j)=>a.reduce((s,r)=>s+r.slots[j],0));
 return z;
}
export function get(rows,key){
 const tags=Array.isArray(key)?key:[key];
 return sum(rows.flatMap(c=>tags.map(k=>c.cases[k])));
}
export function rotation(rows,k){
 return get(rows,[k,...[1,2,3,4].map(j=>baseline[k]+j)]);
}
export function probability(rows,p){
 return p===100?get(rows,'base'):get(rows,[0,1,2].map(j=>'p'+p+'_'+j));
}
export function threshold(rows,k,j,post=0){
 return rows.reduce((n,c)=>n+c.cases[k].thresholds[post][j],0);
}
export function trace(rows,k,t,idx){
 return rows.reduce((n,c)=>n+c.cases[k].trace[t][idx],0)/rows.length;
}
export const timeFor=(mode,f)=>mode===0?Math.round(300+430*f):mode===1?Math.round(750*f):Math.round(900*f);
export function cutoffScore(a,mv){
 const peak=a.peak;
 return peak>=mv&&a.events[1]>0&&a.events[2]>a.events[1];
}
