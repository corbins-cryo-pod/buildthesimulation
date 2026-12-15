// Every comparison refers to the original trial IDs. One row in a rotation
// diagram always represents the same neurons, irrespective of ordinal position.
export const series=['gap50','on0','gap150'];
export const methods=['all','cycle','apart'];
export const methodsText=['Together','Round robin','Spread out'];
export const loads=[[64,16],[128,16],[128,32]];
export const stages=['With connections','Connections off','Pulse spacing','Last pulse','One source off','Ribbons','Axon vs soma','Contact map','Random groups'];
export const count=(rows,field)=>rows.reduce((n,row)=>n+row[field],0);
export const num=n=>n.toLocaleString('en-US');
export const pct=(value,n,digits=1)=>(100*value/n).toFixed(digits)+'%';
export function slot(rows,mode,group,position,field='hits'){
 const rotation=(group+5-position)%5;
 return rows.reduce((a,c)=>a+c.cases[mode+rotation].slots[position][field],0);
}
export function byPosition(rows,mode,pos,field='hits'){
 return [0,1,2,3,4].reduce((a,g)=>a+slot(rows,mode,g,pos,field),0);
}
export function aggregate(rows,key){
 const all=rows.map(c=>c.cases[key]),t={};
 for(const field of ['n','hits','extra','extraFull','early','otherMiss','full','hidden','prompt'])t[field]=count(all,field);
 t.slots=Array.from({length:5},(_,i)=>Object.fromEntries(['hits','early','otherMiss','full','silent','axonOnly'].map(f=>[f,count(all.map(r=>r.slots[i]),f)])));
 if(all[0].hist){
  let total=0;
  t.cumulative=[0,...all[0].hist.map((_,i)=>(total+=all.reduce((n,r)=>n+r.hist[i],0)))];
 }
 return t;
}
export function ribbons(rows,budget,n,method){
 const all=rows.flatMap(c=>c.ribbons).filter(x=>x.budget===budget&&x.n===n&&x.method===method);
 const result={budget,n:n*all.length,method,total:all.length,exact:all.filter(x=>x.hits===n&&!x.extra).length};
 for(const field of ['hits','early','otherMiss','extra','extraFull','hidden','prompt'])result[field]=count(all,field);
 return result;
}
export function omitted(rows,n,connected=true){
 const a=rows.flatMap(c=>c[connected?'single':'disabled'].filter(x=>x.load===n));
 return {a,total:a.length,original:count(a,'onHit'),silent:a.filter(r=>r.onHit&&!r.offAny).length,
  retained:a.filter(r=>r.onHit&&r.offHit).length,other:a.filter(r=>r.lost+r.gained+r.extraLost+r.extraGained>0).length,
  flips:a.map(r=>r.lost+r.gained+r.extraLost+r.extraGained)};
}

export function shuffled(rows){
 const a=rows.flatMap(c=>c.ribbons.filter(v=>v.method.startsWith('shuffle')));
 const avg=key=>count(a,key)/a.length;
 const limits=key=>[Math.min(...a.map(v=>v[key])),Math.max(...a.map(v=>v[key]))];
 return {n:a.length,hits:avg('hits'),extra:avg('extra'),full:avg('extraFull'),hitRange:limits('hits'),extraRange:limits('extra'),exact:a.filter(v=>v.hits===32&&v.extra===0).length};
}
