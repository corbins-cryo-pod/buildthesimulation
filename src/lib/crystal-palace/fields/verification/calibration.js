// The nine donors are development data. Never load a reserved voltage or use
// a validation limit for choosing a gain. This score has no clinical meaning.
export const gains = Object.freeze(Array.from({length:9}, (_,i)=>.5+i/8));
const mean = x => x.length ? x.reduce((s,v)=>s+v,0)/x.length : null;
const event = x => x===null || (Number.isFinite(x) && x>=0 && x<20);
export const unscaled = gains.indexOf(1);

export function loss(a,b) {
  if (!event(a) || !event(b)) throw Error('Expected an event time in [0,20) ms or explicit silence.');
  if (a===null || b===null) return a===b ? 0 : 1;
  return Math.min(1,Math.abs(a-b)/5);
}

export function auditSplit(split, records) {
  const {development,reservedDonors,sameCell,exposure} = split;
  const prior = Object.values(exposure), seen = new Set([...prior,...reservedDonors]);
  if(sameCell.cell!==601927090 || exposure[sameCell.cell]!==sameCell.donor ||
      prior.length!==16 || new Set(prior).size!==12 || development.length!==9 ||
      reservedDonors.length!==4 || seen.size!==16 ||
      new Set(development.map(x=>x.donor)).size!==9 ||
      development.some(x=>seen.has(x.donor) || Object.hasOwn(exposure,x.cell)))
    throw Error('Donor overlap or unexpected allocation.');
  const members = [sameCell,...development];
  if(records.length!==members.length || new Set(records.map(r=>r.cell)).size!==members.length ||
      !members.every(m=>records.some(r=>m.cell===r.cell && m.donor===r.donor)))
    throw Error('The records do not match the frozen allocation.');
  for (const r of records) {
    if(!Number.isSafeInteger(r.donor) || !Number.isSafeInteger(r.cell) ||
       r.sweeps.length>12 || new Set(r.sweeps.map(t=>t.sweep)).size!==r.sweeps.length)
      throw Error('Invalid or duplicate sweep identifier.');
    for(const s of r.sweeps){
      if(typeof s.valid!=='boolean' || !Number.isInteger(s.sweep) || (s.holdingPa!==null && (!Number.isFinite(s.holdingPa)||Math.abs(s.holdingPa)>2000)) ||
          (s.valid && (s.holdingPa===null || s.biasStatus!=='reported')) ||
          !Number.isFinite(s.incrementPa) || s.incrementPa<=0 ||
          !Number.isFinite(s.durationMs) || Math.abs(s.durationMs-3)>.050001 ||
          (s.valid && (!event(s.observedMs) || !event(s.uncorrectedMs))) ||
          (!s.valid && !s.reason))
        throw Error('The measured sweep is incomplete.');
    }
  }
}

export function evaluate(sweeps, index, key='observedMs') {
  if(!Number.isInteger(index)||!gains[index])throw Error('Unexpected calibration index.');
  const pairs=[], costs=[];
  let hit=0,miss=0,extra=0,quiet=0;
  for(const s of sweeps) {
    if(!s.valid) continue;
    if(s.predictedMs?.length!==gains.length || !s.predictedMs.every(event))
      throw Error('Expected a finite simulation or explicit silence at each gain.');
    const x=s[key], y=s.predictedMs[index];
    costs.push(loss(x,y));
    if (x!==null && y!==null) {hit++; pairs.push(Math.abs(x-y));}
    else if(x!==null) miss++;
    else if(y!==null) extra++;
    else quiet++;
  }
  if(!costs.length) throw Error('No paired commands for this donor.');
  return {n:costs.length, hit,miss,extra,quiet,loss:mean(costs),maeMs:mean(pairs),
    pairedWithin5:pairs.filter(v=>v<=5).length};
}

export function choose(train) {
  if(!train.length || new Set(train.map(r=>r.donor)).size!==train.length)
    throw Error('Expected distinct training donors.');
  const scores=gains.map((gain,i)=>mean(train.map(r=>evaluate(r.sweeps,i).loss)));
  const index=gains.map((_,i)=>i).sort((a,b)=>scores[a]-scores[b] ||
    Math.abs(gains[a]-1)-Math.abs(gains[b]-1) || a-b)[0];
  return {index,gain:gains[index],scores};
}

function summarize(rows) {
  const sum = k=>rows.reduce((n,r)=>n+r[k],0);
  const hit=sum('hit');
  return {donors:rows.length,n:sum('n'),hit,miss:sum('miss'),extra:sum('extra'),
    quiet:sum('quiet'),pairedWithin5:sum('pairedWithin5'),loss:mean(rows.map(d=>d.loss)),
    maeMs:hit?rows.reduce((n,r)=>n+(r.maeMs??0)*r.hit,0)/hit:null};
}

export function pairedInterval(values) {
  if(values.length<2||!values.every(Number.isFinite)) throw Error('Need two or more finite donor contrasts.');
  let state=601927090;
  const draw=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const sample=Array.from({length:10000},()=>mean(values.map(()=>values[Math.floor(draw()*values.length)])));
  sample.sort((a,b)=>a-b);
  return {change:mean(values),low:sample[249],high:sample[9749],seed:601927090,repeats:sample.length};
}

// Every test prediction uses a gain chosen without that donor's measurements.
// The final all-development fit is descriptive and is never substituted in a fold.
export function calibrate(split, records) {
  auditSplit(split,records);
  const data=records.filter(r=>r.cell!==split.sameCell.cell && r.sweeps.some(s=>s.valid));
  if(data.length<2)throw Error('Insufficient distinct development donors.');
  const folds=data.map(held=>{
    const training=data.filter(r=>r.donor!==held.donor);
    const fit=choose(training);
    return {donor:held.donor,cell:held.cell,trainedOn:training.map(r=>r.donor),...fit,
      original:evaluate(held.sweeps,unscaled),calibrated:evaluate(held.sweeps,fit.index),
      withoutCorrection:evaluate(held.sweeps,fit.index,'uncorrectedMs')};
  });
  return {folds,original:summarize(folds.map(f=>f.original)),calibrated:summarize(folds.map(f=>f.calibrated)),
    withoutCorrection:summarize(folds.map(f=>f.withoutCorrection)),
    difference:pairedInterval(folds.map(f=>f.calibrated.loss-f.original.loss)),final:choose(data)};
}

// A post hoc diagnostic of the available inputs. Group strictly by recorded
// specimen, duration and the two command values at extraction precision.
// Do not merge nearby amplitudes, assume exchangeability or refit a model.
export function repetitions(records) {
  const groups=new Map();
  for(const r of records)for(const t of r.sweeps)if(t.valid){
    const key=JSON.stringify([r.cell,t.durationMs,t.holdingPa,t.incrementPa]);
    if(!groups.has(key))groups.set(key,{cell:r.cell,holdingPa:t.holdingPa,incrementPa:t.incrementPa,
      durationMs:t.durationMs,sweeps:[],events:[],predictions:[]});
    const g=groups.get(key);
    g.sweeps.push(t.sweep);
    g.events.push(t.observedMs);
    g.predictions.push(t.predictedMs[unscaled]);
  }
  return Array.from(groups.values()).filter(g=>g.sweeps.length>1).map(g=>{
    const recorded=g.events.filter(t=>t!==null).length, predicted=g.predictions.filter(t=>t!==null).length;
    return {...g,recorded,predicted,mixed:recorded>0&&recorded<g.events.length};
  });
}
