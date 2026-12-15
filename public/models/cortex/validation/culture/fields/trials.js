// Offline reader. Each row is one already-scored, held-out experimental trial.
// Identifiers and ID lists are intentionally restricted to avoid ambiguous CSV parsing.
export const header='culture,trial,command,targets,monitored,full,soma,axon';
export function scoreTrials(input){
 const lines=input.trim().split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 if(lines.shift()!==header||!lines.length)throw Error('Use the template header and include at least one scored trial.');
 const trials=new Set(),byCulture=new Map(),byCommand=new Map();
 const results=[];
 for(const [i,line]of lines.entries()){
  const fail=s=>{throw Error('Row '+(i+2)+' · '+s)};
  const fields=line.split(',').map(x=>x.trim());
  if(fields.length!==8)fail('Use eight comma-separated fields. Separate cell IDs with |.');
  const [culture,trial,command]=fields;
  if(!fields.slice(0,3).every(x=>/^[a-zA-Z0-9_-]{1,45}$/.test(x)))fail('Use letters, digits, _ or - for culture, trial and command.');
  const uid=culture+':'+trial;
  if(trials.has(uid))fail('Repeated trial ID in one culture.');
  trials.add(uid);
  function ids(str){
   if(str==='-')return new Set();
   const a=str.split('|');
   if(a.some(x=>!(/^[1-9][0-9]{0,9}$/).test(x))||a.length!==new Set(a).size)fail('Use distinct positive cell IDs or a dash for an observed empty set.');
   return new Set(a);
  }
  const [targets,monitored,full,soma,axon]=fields.slice(3).map(ids);
  if(!monitored.size)fail('A monitored population is required.');
  const sorted=s=>[...s].sort().join('|');
  const signature=sorted(monitored);
  if(byCulture.has(culture)&&byCulture.get(culture)!==signature)fail('Use a distinct culture label when coverage changes.');
  byCulture.set(culture,signature);
  const key=culture+':'+command;
  if(byCommand.has(key)&&byCommand.get(key)!==sorted(targets))fail('One command must keep the same target list.');
  byCommand.set(key,sorted(targets));
  const sham=command.toLowerCase()==='sham';
  if(sham!==!targets.size)fail('Only sham trials should have an empty target list.');
  for(const set of [targets,full,soma,axon])for(const id of set)if(!monitored.has(id))fail('Each cell must belong to the monitored population.');
  for(const id of full)if(!soma.has(id)||!axon.has(id))fail('A full response must include both a soma and an axon event.');
  const observed=new Set([...soma,...axon]),others=[...observed].filter(x=>!targets.has(x));
  const hits=[...targets].filter(x=>full.has(x)).length;
  results.push({culture,trial,command,sham,n:monitored.size,asked:targets.size,hits,extra:others.length,
    hidden:others.filter(x=>!soma.has(x)).length,exact:hits===targets.size&&!others.length});
 }
 return results;
}
