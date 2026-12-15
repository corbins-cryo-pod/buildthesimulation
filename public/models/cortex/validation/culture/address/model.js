export function targets(D,m){return D.ids.filter((id,i)=>m&(1<<i))}
export function trial(D,m,tune=false){
 const r=(tune&&D.revised[m])||D.results[m];
 const ask=targets(D,m);
 const v=r.weights||Array.from({length:32},(_,p)=>D.bank.reduce((a,c,i)=>a+((m>>i&1)?c.weights[p]:0),0));
 return {...r,m,ask,v,changed:!!r.weights};
}
export function classify(r,step=1500){
 const seen=new Map(),full=[],extra=[];
 for(const [id,s,x,t,a,b] of r.events){
  const first=Math.min(...[s,t,a,b].filter(n=>n>0&&n<=step));
  if(!Number.isFinite(first))continue;
  const hit=s>0&&s<=step&&x>0&&t>x&&t<=step;
  if(hit)full.push(id);
  if(!r.ask.includes(id))extra.push(id);
  seen.set(id,{hit,at:hit?Math.max(s,t):first});
 }
 const missed=r.ask.filter(i=>!full.includes(i));
 return {full,extra,seen,missed,exact:!missed.length&&!extra.length};
}
export function verify(D){
 if(D.results.length!==256||D.ids.length!==8)throw Error('Study size mismatch');
 let clean=0,pairs=0,held=0;
 for(let m=0;m<256;m++){
  const t=trial(D,m);
  if(classify(t).exact){clean++;if(t.ask.length>1)held++}
  if(t.ask.length===2&&classify(trial(D,m,true)).exact)pairs++;
 }
 if(clean!==D.summary.all.exact||held!==D.summary.held.exact||pairs!==D.summary.after)throw Error('Summary mismatch');
 return true;
}
