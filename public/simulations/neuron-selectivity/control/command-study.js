// Preserve simultaneous trials. A condition identifies one preparation and
// state. It must never be pooled across commands, sessions or cell triples.
export const labels=['Neither','A only','B only','Both'];
export const drives=['none','A','B','AB'];
export const targets=['000','100','010','110'];
export const limits={correct:80,off:5,association:5};
export const header='condition,command,trial,A,B,C';
const alphabet=['000','001','010','011','100','101','110','111'];

// Invert the binomial lower tail for the Clopper-Pearson upper limit.
// On p >= k/n, successive terms down from k decrease. Working from the
// log mass at k avoids starting with an underflowed (1-p)^n.
const logFactorial=[0];
function upper(k,n,tail){
  if(k===n)return 1;
  if(!k)return -Math.expm1(Math.log(tail)/n);
  while(logFactorial.length<=n){
    const i=logFactorial.length;
    logFactorial.push(logFactorial[i-1]+Math.log(i));
  }
  const base=logFactorial[n]-logFactorial[n-k]-logFactorial[k];
  let l=k/n,h=1;
  for(let i=0;i<48;i++){
    const p=(l+h)/2;
    let term=Math.exp(base+k*Math.log(p)+(n-k)*Math.log1p(-p)),sum=term;
    for(let j=k;j>0&&sum<=tail&&term>sum*1e-15;j--){
      term*=j/(n-j+1)*((1-p)/p);
      sum+=term;
    }
    if(sum>tail)l=p;else h=p;
  }
  return Math.min(1,h+1e-10);
}
export function exactBand(k,n,comparisons=1,max=k){
  if(![k,n,max,comparisons].every(Number.isInteger)||n<1||n>100000||k<0||max<k||max>n||comparisons<1)
    throw Error('Invalid binomial counts.');
  const tail=.025/comparisons;
  return [1-upper(n-k,n,tail),upper(max,n,tail)];
}
function counts(patterns,test){
  let min=0,max=0;
  for(const [key,n] of Object.entries(patterns)){
    const possible=alphabet.filter(s=>[0,1,2].every(j=>key[j]==='?'||key[j]===s[j]));
    if(possible.every(test))min+=n;
    if(possible.some(test))max+=n;
  }
  return {min,max};
}
function summarize(patterns,n,target,m){
  const metric=fn=>{
    const {min,max}=counts(patterns,fn);
    return {min,max,rate:min===max?min/n:null,band:m?exactBand(min,n,m,max):null};
  };
  const [a,b,c]=[0,1,2].map(j=>metric(s=>s[j]==='1'));
  const [p00,p01,p10,p11]=['00','01','10','11'].map(ab=>metric(s=>s.startsWith(ab)));
  const correct=target?metric(s=>s===target):null;
  // P(AB) - P(A)P(B) = p00*p11 - p10*p01. Simultaneous bands on all
  // four cells yield conservative outer limits even if some labels are ?.
  const delta=[a,b,p11].some(x=>x.rate===null)?null:p11.rate-a.rate*b.rate;
  const band=m?[Math.max(-.25,p00.band[0]*p11.band[0]-p10.band[1]*p01.band[1]),
    Math.min(.25,p00.band[1]*p11.band[1]-p10.band[0]*p01.band[0])]:null;
  const unresolved=Object.entries(patterns).reduce((s,[key,count])=>s+(key.includes('?')?count:0),0);
  return {n,patterns,unresolved,a,b,c,ab:p11,correct,delta,band};
}
function assess(g,t){
  if(!g.correct||!g.band)return 'descriptive';
  const [cl,ch]=g.correct.band,[bl,bh]=g.c.band,[dl,dh]=g.band;
  const c=t.correct/100,b=t.off/100,d=t.association/100;
  if(ch<c||bl>b||dl>d||dh< -d)return 'miss';
  if(cl>=c&&bh<=b&&dl>=-d&&dh<=d)return 'within';
  return 'uncertain';
}
export function parseStudy(text){
  const [h,...rows]=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
  const commands=h===header;
  if((!commands&&h!=='condition,trial,A,B,C')||!rows.length||rows.length>100000)
    throw Error('Expected '+header+' or condition,trial,A,B,C and 1 to 100,000 rows.');
  const seen=new Set(),groups=new Map();
  for(const [i,row] of rows.entries()){
    const parts=row.split(',');
    const condition=parts.shift(),command=commands?parts.shift():'',trial=parts.shift();
    if(![condition,trial].every(x=>typeof x==='string'&&/^[A-Za-z0-9_.-]{1,48}$/.test(x))||
      (commands&&!drives.includes(command))||parts.length!==3||!parts.every(x=>['0','1','?'].includes(x)))
      throw Error('Check row '+(i+2)+'. Use simple IDs, none/A/B/AB commands and 0, 1 or ? events.');
    const key=condition+','+command,id=key+','+trial;
    if(seen.has(id))throw Error('Duplicate trial on row '+(i+2)+'.');
    seen.add(id);
    if(!groups.has(key))groups.set(key,{condition,command,n:0,patterns:{}});
    if(groups.size>100)throw Error('Use at most 100 condition and command groups.');
    const g=groups.get(key),pattern=parts.join('');
    g.patterns[pattern]=(g.patterns[pattern]||0)+1;g.n++;
  }
  return [...groups.values()];
}
export function analyze(groups,t=limits,kind='import'){
  if(!groups.length||groups.length>100)throw Error('Missing or oversized study.');
  if(![t.correct,t.off,t.association].every(Number.isFinite)||
    t.correct<=50||t.correct>100||t.off<0||t.off>=50||t.association<=0||t.association>25)
    throw Error('Choose an exact pattern goal above 50%, a bystander ceiling below 50% and a Δ margin from above 0 to 25 points.');
  // Include A, B, C, all four AB bins and the exact ABC match in a
  // single 95% family. A deterministic model run never receives a CI.
  const comparisons=kind==='model'?0:groups.reduce((s,g)=>s+(g.command?8:7),0);
  const results=groups.map(({condition,command,patterns,n})=>{
    const target=targets[drives.indexOf(command)]||null;
    const g={condition,command,target,...summarize(patterns,n,target,comparisons)};
    return {...g,status:assess(g,t)};
  });
  const conditions=[...new Set(results.map(g=>g.condition))].map(condition=>{
    const rows=results.filter(g=>g.condition===condition);
    const missing=drives.filter(k=>!rows.some(g=>g.command===k));
    const status=!rows[0].target||!comparisons?'descriptive':missing.length?'incomplete':
      rows.some(g=>g.status==='miss')?'miss':rows.every(g=>g.status==='within')?'within':'uncertain';
    return {condition,missing,status};
  });
  return {schema:'palace-command-study/1',kind,limits:{...t},comparisons,conditions,results};
}

// Show one command outcome per deterministic case. The fifth (somatic
// injection) case has no array command and is excluded on both readouts.
export function modelScreen(run,path=false){
  const axon=run.schema==='palace-axon-panel/1';
  if(!axon&&run.schema!=='palace-array/1')throw Error('Run a four-command test first.');
  const patterns=drives.map((d,j)=>{
    if(!axon)return run.cases[j].pattern;
    return run.cells.map(cell=>{
      const r=cell.cases[j];
      const code=path?r.direction:r.readings[0].status;
      return code==='silent'?'0':['outward','inward','event'].includes(code)?'1':'?';
    }).join('');
  });
  const condition=axon?path?'traced-path':'traced-soma':'short-soma';
  return parseStudy([header,...patterns.map((s,i)=>[condition,drives[i],1,...s].join(','))].join('\n'));
}

// Teaching controls. Constructed histograms, never recordings or simulation
// repetitions. Silent and shared-failure cases expose different failure modes.
export function illustration(name){
  const out=[header];
  for(const [i,command] of drives.entries()){
    for(let j=0;j<1000;j++){
      const t=targets[i],invert=x=>x==='0'?'1':'0';
      const pattern=name==='quiet'?'000':name==='coupled'?(j<100?invert(t[0])+invert(t[1])+'0':t):
        (j%20===0?invert(t[0]):t[0])+(Math.floor(j/20)%25===1?invert(t[1]):t[1])+(j%199===2?'1':'0');
      out.push([name,command,j+1,...pattern].join(','));
    }
  }
  return out.join('\n');
}

// Four commands, one condition. With perfect ABC outcomes, every occupied
// bin has lower bound L=(.025/32)^(1/n), every empty bin upper bound 1-L.
// The determinant's largest absolute endpoint is 1-L in this special case.
export function idealRepeats(t){
  const floor=Math.max(t.correct/100,1-t.off/100,1-t.association/100);
  if(!Number.isFinite(floor)||floor>=1)return null;
  const n=Math.ceil(Math.log(.025/32)/Math.log(floor));
  return Number.isSafeInteger(n)?n:null;
}

export function blankSchedule(repeats,seed){
  if(!Number.isInteger(repeats)||repeats<1||repeats>25000||
     !Number.isInteger(seed)||seed<1||seed>2147483646)
    throw Error('Use 1 to 25,000 repeats and a whole seed from 1 to 2,147,483,646.');
  const lines=[header];
  let trial=0;
  for(let block=0;block<repeats;block++){
    const order=drives.slice();
    for(let i=order.length-1;i>0;i--){
      seed=seed*16807%2147483647;
      const j=Math.floor(seed/2147483647*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
    }
    for(const command of order)lines.push('set1,'+command+','+(++trial)+',,,');
  }
  return lines.join('\n');
}
