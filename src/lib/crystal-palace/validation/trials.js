// One row per simultaneous observation, grouped ONLY by fixed stimulus and state.
export function pairedTrials(text){
  const [header,...rows]=text.trim().split(/\r?\n/);
  if(header!=='condition,trial,A,B,C'||!rows.length||rows.length>100000)
    throw Error('Expected condition,trial,A,B,C and 1 to 100,000 rows.');
  const groups=new Map(),seen=new Set();
  for(const [i,row] of rows.entries()){
    if(!/^[A-Za-z0-9_.-]{1,48},[A-Za-z0-9_.-]{1,48},[01],[01],[01]$/.test(row))throw Error('Check row '+(i+2)+'. Use unique IDs and 0 or 1 for each event.');
    const [condition,trial,a,b,c]=row.split(',');
    const key=condition+','+trial;
    if(seen.has(key))throw Error('Duplicate trial in row '+(i+2)+'.');
    seen.add(key);
    if(!groups.has(condition))groups.set(condition,{condition,n:0,hist:Array(8).fill(0)});
    const g=groups.get(condition);
    g.hist[4*a+2*b+Number(c)]++;g.n++;
    if(groups.size>100)throw Error('Use at most 100 distinct conditions.');
  }
  return [...groups.values()].map(g=>{
    const prob=mask=>g.hist.reduce((s,h,i)=>s+((i&mask)===mask?h:0),0)/g.n;
    const a=prob(4),b=prob(2),ab=prob(6),c=prob(1);
    // Simultaneous Hoeffding bounds on three probabilities within one condition.
    const e=Math.sqrt(Math.log(6/.05)/(2*g.n));
    const low=Math.max(0,ab-e)-Math.min(1,a+e)*Math.min(1,b+e);
    const high=Math.min(1,ab+e)-Math.max(0,a-e)*Math.max(0,b-e);
    return {...g,a,b,c,ab,delta:ab-a*b,low,high};
  });
}
