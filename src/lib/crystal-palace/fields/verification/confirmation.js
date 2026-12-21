// Metadata checks cannot authenticate a reviewer, source, or blinding history.
// Keep first-access records and the approved digest with an independent custodian.
const schema='bts.selectivity-confirmation/1';
const endpoint='paired-first-somatic-ap-0-to-12-ms/1';
const roles=['exposed','fit','explore','confirm'];
const minimums=['minDonors','minSites','minPairsPerPreparation'];
const rates=['maxPatternErrorRate','maxTargetMissRate','maxBystanderRate','maxShamRate'];
// Published fits and preselected development preparations from split.json.
const prior=[
  [508378649,504921484],[508417989,504921484],[526734407,526633593],[528038990,527747035],
  [529807751,529678110],[529878215,529678110],[531520637,518229880],[531526539,518229880],
  [541536216,541516760],[541563728,541516760],[548457754,548298531],[569844159,569800644],
  [571500474,571364629],[571654895,571458187],[601927090,601901227],[614651270,567704703],
  [561432315,561414332],[611623402,611526465],[539640410,539522943],[519853636,518641172],
  [643572206,643488707],[545604343,545510854],[558181151,557958365],[637038252,636948822],
  [488386504,486909083]
];
const exact=(o,keys)=>o && typeof o==='object' && !Array.isArray(o) &&
  Object.keys(o).length===keys.length && keys.every(k=>Object.hasOwn(o,k));
const id=s=>typeof s==='string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(s) &&
  !['unknown','na','none','null','pending','tbd'].includes(s);
const hash=s=>typeof s==='string' && /^[a-f0-9]{64}$/.test(s);
const ms=x=>Number.isFinite(x)&&x>=0&&x<=12;
const triple=(a,test)=>Array.isArray(a)&&a.length===3&&[0,1,2].every(i=>test(a[i],i));
const events=a=>triple(a,x=>x===null||ms(x));

function utc(s){
  // Require an actual date with UTC seconds. Reject calendar normalization.
  if(typeof s!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s))return NaN;
  const t=Date.parse(s);
  return t<=Date.now()&&new Date(t).toISOString()===s.slice(0,-1)+'.000Z'?t:NaN;
}

async function fingerprint(design){
  // Strictly validated JSON, sorted object keys, significant array order.
  const json=JSON.stringify({schema,design},(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)
    ?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(json));
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}

function checkCohorts(cohorts,counts,issue){
  const preparations=new Set(),donors=new Map(),sites=new Map(),confirmed=new Set();
  for(const role of roles){
    const entries=cohorts[role];
    if(!Array.isArray(entries)||!entries.length){
      issue('Missing '+role+' cohort records.');
      continue;
    }
    counts[role]=entries.length;
    for(const row of entries){
      if(!exact(row,['preparation','donor','site'])||!Object.values(row).every(id)){
        issue('Resolve every preparation, donor and acquisition site in '+role+'.');
        continue;
      }
      if(preparations.has(row.preparation))issue('A preparation was reused.');
      preparations.add(row.preparation);
      for(const [key,index] of [['donor',donors],['site',sites]]){
        if(index.has(row[key])&&index.get(row[key])!==role)issue('A '+key+' crosses cohorts.');
        index.set(row[key],role);
      }
      if(role==='confirm')confirmed.add(row.preparation);
    }
  }
  if(!Array.isArray(cohorts.exposed)||!prior.every(([p,d])=>
    cohorts.exposed.some(x=>x?.preparation==='allen-'+p&&x?.donor==='allen-'+d)))
    issue('Retain the known Allen specimen and donor assignments.');
  const n=index=>[...index.values()].filter(v=>v==='confirm').length;
  return {confirmed,nDonors:n(donors),nSites:n(sites)};
}

function checkPairs(pairs,confirmed,counts,issue){
  const ids=new Set(),activeCommands=new Set(),shams=new Set();
  const repetitions=new Map(Array.from(confirmed,p=>[p,0]));
  if(!Array.isArray(pairs)||!pairs.length){
    issue('No paired target, bystander and sham schedule is frozen.');
    return 0;
  }
  for(const p of pairs){
    if(!exact(p,['preparation','cells','active','sham'])||!confirmed.has(p.preparation)||
       !triple(p.cells,id)||new Set(p.cells).size!==3){
      issue('Each pair needs an independent confirmation preparation and three distinct cells.');
      continue;
    }
    repetitions.set(p.preparation,repetitions.get(p.preparation)+1);
    for(const kind of ['active','sham']){
      const trial=p[kind];
      if(!exact(trial,['id','commandSha256','predictedMs'])||!id(trial.id)||ids.has(trial.id)||
         !hash(trial.commandSha256)||!events(trial.predictedMs)||
         (kind==='sham'&&trial.predictedMs.some(t=>t!==null))){
        issue('Check planned trial IDs, commands, predictions and quiet sham predictions.');
        continue;
      }
      ids.add(trial.id);
      (kind==='sham'?shams:activeCommands).add(trial.commandSha256);
      counts[kind]++;
    }
  }
  if([...shams].some(x=>activeCommands.has(x)))issue('A drive command was also used as a sham.');
  if(!pairs.some(p=>ms(p?.active?.predictedMs?.[0])))issue('No predicted target latency is available.');
  return [...repetitions.values()].reduce((a,b)=>Math.min(a,b),pairs.length);
}

// No outcomes are needed to prepare the digest for external review.
export async function inspectConfirmation(plan){
  const issues=[],counts={exposed:0,fit:0,explore:0,confirm:0,active:0,sham:0};
  const issue=s=>{if(!issues.includes(s))issues.push(s);};
  const blocked={ready:false,issues,counts,digest:null};
  const d=plan?.design;
  if(!exact(plan,['schema','design','review'])||plan.schema!==schema||
     !exact(d,['endpoint','inventoryComplete','numericalScreenPassed','splitUtc','fitStartedUtc',
       'frozenUtc','modelSha256','protocolSha256','cohorts','pairs','limits'])||
     d.endpoint!==endpoint||!exact(d.cohorts,roles)||!exact(d.limits,[...minimums,...rates,'maxTimingErrorMs'])){
    issue('Use the versioned confirmation plan with metadata only.');
    return blocked;
  }
  if(d.inventoryComplete!==true)issue('Prior exposure inventory is incomplete.');
  if(d.numericalScreenPassed!==true)issue('Numerical agreement remains unconfirmed.');
  if(!(utc(d.splitUtc)<utc(d.fitStartedUtc)&&utc(d.fitStartedUtc)<utc(d.frozenUtc)))
    issue('Record the split before fitting and freeze the resulting predictions.');
  if(!hash(d.modelSha256)||!hash(d.protocolSha256))issue('Freeze the model and measurement protocol hashes.');
  const {confirmed,nDonors,nSites}=checkCohorts(d.cohorts,counts,issue);
  const nPairs=checkPairs(d.pairs,confirmed,counts,issue);
  const l=d.limits;
  if(!minimums.every(k=>Number.isSafeInteger(l[k])&&l[k]>0)||
     !rates.every(k=>Number.isFinite(l[k])&&l[k]>=0&&l[k]<=1)||!ms(l.maxTimingErrorMs))
    issue('Agree on sample sizes, error rates and timing limits before outcome access.');
  else if(nDonors<l.minDonors||nSites<l.minSites||nPairs<l.minPairsPerPreparation)
    issue('The planned confirmation sample is too small.');
  const r=plan.review;
  let digest=null;
  if(!issues.length){
    try{digest=await fingerprint(d);}
    catch{issue('Cannot fingerprint the design in this environment.');}
  }
  if(!exact(r,['role','reference','approvedUtc','digest'])||r.role!=='neurophysiologist'||
     !id(r.reference)||!digest||r.digest!==digest||!(utc(r.approvedUtc)>utc(d.frozenUtc)))
    issue('Require recorded neurophysiologist approval of the exact frozen design.');
  return {ready:!issues.length,issues,digest,counts};
}

const confusion=()=>({tp:0,tn:0,fp:0,fn:0});
function tally(){
  return {active:0,sham:0,unresolvedActive:0,unresolvedSham:0,patternErrors:0,targetMisses:0,
    bystanderResponses:0,shamResponses:0,timed:0,maxTimingErrorMs:null,
    targetPrediction:confusion(),bystanderPrediction:confusion()};
}

function accumulate(m,kind,expected,observed){
  m[kind]++;
  if(!observed){
    m[kind==='active'?'unresolvedActive':'unresolvedSham']++;
    return;
  }
  if(kind==='sham'){
    if(observed.some(ms))m.shamResponses++;
    return;
  }
  for(let i=0;i<3;i++){
    const predicted=ms(expected[i]),measured=ms(observed[i]);
    const counts=i===0?m.targetPrediction:m.bystanderPrediction;
    counts[predicted?(measured?'tp':'fp'):(measured?'fn':'tn')]++;
  }
  if(observed.some((t,i)=>ms(t)!==ms(expected[i])))m.patternErrors++;
  if(observed[0]===null)m.targetMisses++;
  if(observed[1]!==null||observed[2]!==null)m.bystanderResponses++;
  if(ms(expected[0])&&ms(observed[0])){
    m.timed++;
    m.maxTimingErrorMs=Math.max(m.maxTimingErrorMs??0,Math.abs(expected[0]-observed[0]));
  }
}

function worstCase(m){
  // Missing observations are counted as adverse only in the worst-case rates.
  return {
    maxPatternErrorRate:(m.patternErrors+m.unresolvedActive)/m.active,
    maxTargetMissRate:(m.targetMisses+m.unresolvedActive)/m.active,
    maxBystanderRate:(m.bystanderResponses+m.unresolvedActive)/m.active,
    maxShamRate:(m.shamResponses+m.unresolvedSham)/m.sham
  };
}

// Explicitly check the design and access receipt before reading any labels.
export async function scoreConfirmation(plan,packet){
  const snapshot=structuredClone(plan);
  const {ready,issues,digest}=await inspectConfirmation(snapshot);
  const blocked={status:'blocked',meetsLimits:false,issues,digest,metrics:null};
  if(!ready)return blocked;
  if(!exact(packet,['digest','firstAccessUtc','observations'])||packet.digest!==digest||
     !(utc(packet.firstAccessUtc)>utc(snapshot.review.approvedUtc))){
    issues.push('Require the approved digest and first access strictly after review.');
    return blocked;
  }
  const {pairs,limits}=snapshot.design;
  const expected=new Set(pairs.flatMap(p=>[p.active.id,p.sham.id]));
  const rows=new Map(),sources=new Map();
  const observations=packet.observations;
  if(Array.isArray(observations))for(const row of observations){
    if(!expected.has(row?.id)){
      if(!issues.length)issues.push('Unexpected observation outside the frozen schedule.');
      continue;
    }
    const source=row.recordSha256;
    const duplicate=rows.has(row.id)||sources.has(source);
    if(sources.has(source))rows.set(sources.get(source),null);
    sources.set(source,row.id);
    rows.set(row.id,duplicate?null:row);
  }
  const all=tally(),groups=new Map(),unresolved=[];
  for(const p of pairs){
    if(!groups.has(p.preparation))groups.set(p.preparation,tally());
    for(const kind of ['active','sham']){
      const t=p[kind],o=rows.get(t.id);
      const valid=exact(o,['id','preparation','cells','commandSha256','recordSha256','qcPassed','firstMs'])&&
        o.preparation===p.preparation&&triple(o.cells,(x,i)=>x===p.cells[i])&&
        o.commandSha256===t.commandSha256&&hash(o.recordSha256)&&o.qcPassed===true&&events(o.firstMs);
      if(!valid)unresolved.push(t.id);
      for(const m of [all,groups.get(p.preparation)])accumulate(m,kind,t.predictedMs,valid?o.firstMs:null);
    }
  }
  if(unresolved.length)issues.push('Missing, duplicated or unresolved trials prevent agreement.');
  if(!all.timed)issues.push('No matched target latency is available.');
  const incomplete=issues.length>0;
  const adverse=worstCase(all);
  for(const key of rates)if(adverse[key]>limits[key])issues.push(key+' exceeded.');
  if(all.timed&&all.maxTimingErrorMs>limits.maxTimingErrorMs+12*Number.EPSILON)
    issues.push('The maximum matched target timing error exceeded the limit.');
  return {
    status:incomplete?'incomplete':issues.length?'outside-limits':'within-limits',
    meetsLimits:!issues.length,digest,issues,unresolved,
    metrics:{...all,worstCase:adverse},byPreparation:Object.fromEntries(groups)
  };
}
