// Map a subset's consecutive switch bits back to the bank's sparse bit positions.
export function chosen(a,m){return a.bank.filter((_,j)=>m>>j&1)}
export function subsetMask(group,q){
 let i=0,m=0;
 for(let j=0;group>>j;j++)if(group>>j&1)m|=(q>>(i++)&1)<<j;
 return m;
}
export function weights(a,m){
 const w=Array(32).fill(0);
 for(const entry of chosen(a,m))entry.weights.forEach((v,j)=>w[j]+=v);
 return w;
}
export function total(w){return w.reduce((s,v)=>s+Math.abs(v),0)}
export function source(d,config,mask,restored=null){
 const bank=chosen(config,mask),records=[];
 for(let q=0;q<(1<<bank.length);q++){
  const m=subsetMask(mask,q);
  const row=restored?restored.records[m]:[1,...d.records[config.scores[m]]];
  if(!row)throw Error('Missing network output');
  records.push(row);
 }
 return {bank,records,stage:restored?'sheath':d.stage,links:restored?restored.links:d.links,grid:2.5};
}
export function trial(a,m){
 const [pass,tx,events]=a.records[m],ids=chosen(a,m).map(e=>e.cell);
 const full=events.filter(r=>r[7]).map(r=>r[0]);
 const missed=ids.filter(i=>!full.includes(i));
 const extra=events.filter(([i,s,x,t,u,v])=>Math.max(s,t,u,v)>0&&!ids.includes(i)).map(e=>e[0]);
 const exact=missed.length===0&&extra.length===0;
 if(exact!==!!pass)throw Error('Detector flag mismatch');
 return {ids,events,tx,missed,extra,full,exact,w:weights(a,m)};
}
export function lookup(d,mode,n){return d.configs[(n===32?'spaced':mode)+n]}
export function peakCost(a,m){
 let maxCost=0;
 for(let i=m;;i=(i-1)&m){maxCost=Math.max(maxCost,total(weights(a,i)));if(!i)return maxCost}
}
export function common(a,b,cap){
 const all=c=>c.valid.filter(i=>!cap||peakCost(c,i)<=2.00000001).map(i=>chosen(c,i).map(e=>e.cell).sort((x,y)=>x-y));
 const other=new Set(all(b).map(r=>r.join(',')));
 return all(a).filter(ids=>other.has(ids.join(','))).sort((x,y)=>y.length-x.length)[0];
}
// The original sparse network is identical on both sides of this comparison.
// Map requests for 1765 and 873 into the old and recalibrated bank orders.
export function pairTest(D,reversed){
 const d=D.models.quad,c=d.configs.spaced32;
 const bank=reversed?D.tests.back.bank:c.bank;
 const mask=bank.reduce((v,e,i)=>[1765,873].includes(e.cell)?v|(1<<i):v,0);
 const records=Array.from({length:4},(_,q)=>{
  const m=subsetMask(mask,q);
  if(reversed)return D.tests.back.records[m];
  return [Number(c.valid.includes(m)),...d.records[c.scores[m]]];
 });
 return {bank:chosen({bank},mask),records,links:d.links,stage:d.stage,grid:2.5};
}
