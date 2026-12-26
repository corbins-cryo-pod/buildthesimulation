// These published exports contain only numbers and enumerations, with
// unique keys per seed and condition. Never treat a second pad as a new seed.
export function parseTrials(text, expected) {
  const [columns,...body]=text.trim().split(/\r?\n/).map(row=>row.split(','));
  if (body.length!==expected || body.some(row=>row.length!==columns.length))
    throw Error('The paired study export is incomplete.');
  return body.map(row=>Object.fromEntries(columns.map((k,i)=>[k,row[i]])));
}

export function condition(row) {
  if(row.early_injury_multiplier) {
    if(row.layout==='prior') return row.side==='A'?'Tall · offset':'Wall · offset';
    if(+row.early_injury_multiplier!==1) return 'Compact · 25% less early injury';
    if(+row.damage_multiplier!==1) return 'Compact · 25% less damage';
    return 'Compact · reference';
  }
  const a=row.side==='A', compact=row.layout==='compact';
  const design=a?(compact?'Compact':'Tall')+' '+(row.depth_um||(compact?500:600))+' µm':
    ({shelf:'Recess',shallow:'Shallow',wall:'Wall',flare:'Flare'})[row.key]+' '+(compact?'2':'3')+' mm';
  return [design, row.pad, ...(+row.alignment?['cue']:[]),...(+row.flow===2?['2× flow']:[]),
          ...(row.p!==undefined?[Math.round(+row.p*100)+'% link']:[])].join(' · ');
}

export function byCondition(rows, side) {
  const bins=new Map();
  for(const row of rows.filter(row=>row.side===side)) {
    const label=condition(row);
    if(!bins.has(label)) bins.set(label,new Map());
    const seeds=bins.get(label);
    if(seeds.has(row.seed))throw Error('Repeated seed in one condition.');
    seeds.set(row.seed,row);
  }
  return bins;
}

export function matchPairs(bins, ref, alt) {
  const pairs=[];
  for(const [seed,first] of bins.get(ref)) {
    const second=bins.get(alt).get(seed);
    if(second) pairs.push({seed,first,second});
  }
  return pairs;
}

export function summary(pairs,metric) {
  const diffs=pairs.map(({first,second})=>+second[metric]-first[metric]);
  const base=pairs.reduce((n,p)=>n+(+p.first[metric]),0)/pairs.length;
  const delta=diffs.reduce((v,d)=>v+d,0)/pairs.length;
  return {base,next:base+delta,delta,up:diffs.filter(x=>x>0).length,
    down:diffs.filter(x=>x<0).length,ties:diffs.filter(x=>x===0).length};
}

export function replayInputs(row) {
  if (row.early_injury_multiplier) throw Error('The archived loss audit uses a separate hazard model.');
  const out=row.side==='A', compact=row.layout==='compact';
  return {
    emitter:out?row.key:'D30', receiver:out?(compact?'shelf':'wall'):row.key,
    options:{
      compact,centered:row.pad==='centered',alignment:+row.alignment,taper:true,
      span:out&&row.depth_um?+row.depth_um:compact?500:600, seed:+row.seed,
      flow:+(row.flow||1),conversion:row.p === undefined ? .25 : +row.p
    }
  };
}

export function checkReplay(run,row) {
  const measured=run.series[90];
  const keys=['alive','entry','near','linked','unique','local','isolated','copied','contained','multiple','uniqueCopy'];
  const failed=keys.filter(k=>measured[k]!==Number(row[k]));
  return {failed,checked:keys.length,actual:measured.isolated,expected:+row.isolated};
}
