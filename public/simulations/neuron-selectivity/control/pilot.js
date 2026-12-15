// Statistical pilot only. A deterministic mask is never an observed trial.
import {analyze,parseStudy,blankSchedule,drives} from './command-study.js';

export const plan = Object.freeze({
  id:'PAIR_01',seed:141226,repeats:2048,
  correct:80,off:5,association:5,spillover:5
});
export const template = blankSchedule(plan.repeats,plan.seed).replaceAll('set1,',plan.id+',')+'\n';
const order = template.trim().split('\n').slice(1).map(line=>line.split(',')[1]);

export function evaluate(raw){
  const text=raw.replace(/^\uFEFF/,'').trim();
  const groups=parseStudy(text);
  if(groups.some(g=>g.condition!==plan.id||!g.command))
    throw Error('Use the unchanged PAIR_01 schedule. Other studies belong in Joint trials.');
  const seen=new Set();
  for(const line of text.split(/\r?\n/).slice(1)){
    const [,command,id]=line.split(',');
    if(!/^[1-9]\d*$/.test(id)||order[Number(id)-1]!==command||seen.has(id))
      throw Error('The trial IDs and commands must match the downloaded schedule exactly.');
    seen.add(id);
  }
  if(seen.size!==order.length)throw Error('The schedule is incomplete. Keep all trials and enter ? for unresolved observations.');
  const report=analyze(groups,{correct:plan.correct,off:plan.off,association:plan.association});
  report.results.sort((a,b)=>drives.indexOf(a.command)-drives.indexOf(b.command));
  // Since all marginal bands are already simultaneous, difference intervals
  // derived from them do not consume another family of comparisons.
  const contrasts=[['A','B',0,1],['A','B',2,3],['B','A',0,2],['B','A',1,3]].map(([toggle,read,i,j])=>{
    const x=report.results[i][read.toLowerCase()].band,y=report.results[j][read.toLowerCase()].band;
    const band=[y[0]-x[1],y[1]-x[0]],d=plan.spillover/100;
    const status=band[0]>d||band[1]<-d?'miss':band[0]>=-d&&band[1]<=d?'within':'uncertain';
    return {toggle,read,from:drives[i],to:drives[j],band,status};
  });
  const states=[report.conditions[0].status,...contrasts.map(x=>x.status)];
  const verdict=states.includes('miss')?'miss':states.every(x=>x==='within')?'within':'uncertain';
  return {plan,verdict,contrasts,report};
}
