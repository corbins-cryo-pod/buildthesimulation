// Cell indices in the map are zero-based. All displays and exports add one.
// Each record contains ID, target flag and paired times at 10 µs resolution.
const alphabet='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
export const groups=[9131,9202,9203,9204,9205,9206,9207,9208,9209,9210];
export function decodeRun(record){
  const {seed,events,summary}=record;
  if(events.length%24)throw Error('Truncated event data');
  const wanted=new Uint8Array(10000),times=new Uint16Array(100000);
  let last=-1;
  const number=i=>{
    const code=alphabet.indexOf(events[i]);
    if(code<0)throw Error('Invalid event digit');
    return code;
  };
  for(let p=0;p<events.length;p+=24){
    const id=4096*number(p)+64*number(p+1)+number(p+2);
    if(id<=last||id>=10000||number(p+3)>1)throw Error('Invalid cell record');
    wanted[id]=number(p+3);
    for(let k=0;k<10;k++){
      const t=number(p+4+k*2)*64+number(p+5+k*2);
      if(t>1500||t>0&&t<51)throw Error('Time outside window');
      times[10*id+k]=t;
    }
    last=id;
  }
  if(wanted.reduce((a,b)=>a+b)!==1000)throw Error('Incomplete mask');
  return {seed,summary,wanted,times};
}
// The strict rule requires all endpoints for a hit but rejects even one
// positive soma or terminal on an unrequested cell.
export function observed(run,i,on,rule,cut){
  const a=run.times,k=10*i+5*on;
  if(rule==='strict'){
    if(run.wanted[i])return !!(a[k+1]&&a[k+1]<=cut&&a[k+3]&&a[k+3]<=cut&&a[k+4]&&a[k+4]<=cut);
    for(let j=0;j<5;j++)if(a[k+j]&&a[k+j]<=cut)return true;
    return false;
  }
  const t=a[k+(rule==='full'?1:0)];
  return t>0&&t<=cut;
}
export function score(runs,on,rule,cut){
  const hits=new Uint8Array(10000),extras=new Uint8Array(10000),assigned=new Uint16Array(10000);
  let n=0,fired=0,extra=0,wrong=0,both=0,pass=0;
  for(const run of runs)for(let i=0;i<10000;i++){
    const event=observed(run,i,on,rule,cut);
    if(run.wanted[i]){
      if(assigned[i])throw Error('Overlapping coverage groups');
      assigned[i]=run.seed;n++;
      if(event){hits[i]=1;fired++;}
    }else if(event){extras[i]++;extra++;}
  }
  for(let i=0;i<10000;i++){
    if(extras[i])wrong++;
    if(hits[i]&&extras[i])both++;
    if(hits[i]&&!extras[i])pass++;
  }
  return {hits,extras,assigned,n,fired,extra,wrong,both,pass};
}

// A pair is indistinguishable by commands when both cells have exactly the
// same binary membership across the input masks. This is a design check only.
export function collisions(runs){
  const seen=new Map();
  for(let i=0;i<10000;i++){
    const signature=runs.map(r=>r.wanted[i]).join('');
    seen.set(signature,1+(seen.get(signature)||0));
  }
  const sizes=[...seen.values()];
  return {pairs:sizes.reduce((s,n)=>s+n*(n-1)/2,0),single:sizes.filter(n=>n===1).length};
}

// Keep the ten completed groups as digit one of a four-digit label. Shuffle
// within each group independently. The other three digits define 30 additional
// groups of exactly 1,000. The schedule contains IDs only, no contact currents.
export function design(coverage){
  const labels=new Uint8Array(40000);
  let x=20319;
  const next=()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return x>>>0;};
  coverage.forEach((run,index)=>{
    const ids=[];
    for(let i=0;i<10000;i++)if(run.wanted[i])ids.push(i);
    for(let j=ids.length-1;j>0;j--){
      const k=next()%(j+1);
      [ids[j],ids[k]]=[ids[k],ids[j]];
    }
    ids.forEach((id,j)=>{
      labels[4*id]=1+index;
      labels[4*id+1]=1+Math.floor(j/100);
      labels[4*id+2]=1+Math.floor(j/10)%10;
      labels[4*id+3]=1+j%10;
    });
  });
  return labels;
}
