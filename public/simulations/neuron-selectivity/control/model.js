// Never promote a missing command to a pass.
export const size=m=>m.toString(2).replaceAll('0','').length;
export const pass=(row,m,spare=false)=>row[0]===m&&!row[1].length&&(!spare||!row[3]);
export function groupScore(tests,spare=false){
  if(!tests.length||tests.some(x=>x.rows.length!==256))throw Error('Incomplete command set');
  const ok=Array.from({length:256},(_,m)=>tests.every(t=>pass(t.rows[m],m,spare)));
  const eligible=ok.slice();
  for(let bit=1;bit<=128;bit*=2){
    for(let m=0;m<256;m++)if(m&bit)eligible[m]&&=eligible[m^bit];
  }
  const valid=eligible.flatMap((v,m)=>v?[m]:[]);
  const n=Math.max(-1,...valid.map(size));
  return {n,best:valid.filter(m=>size(m)===n),ok,exact:ok.filter(Boolean).length};
}
export function validate(data){
  if(data.cultures.length!==3||data.matched!==416||data.replays!==4608)throw Error('Study size mismatch');
  for(const c of data.cultures){
    if(c.tests.length!==6||new Set(c.ids).size!==8)throw Error('Missing test');
    for(const mesh of ['2.5','5'])for(const gain of [95,100,105]){
      const test=c.tests.find(t=>t.gain===gain&&t.mesh===mesh);
      if(!test||test.exact!==groupScore([test]).exact)throw Error('Mismatched replay');
    }
    const score=groupScore(c.tests);
    if(score.exact!==c.all.exact||String(score.best)!==String(c.all.best))throw Error('Mismatched group');
  }
  return data;
}

// Count each edge of the command cube once, then read only shared full hits.
export function timingPairs(rows){
  let total=0,shifted=0,max=0,example=null;
  for(let m=0;m<256;m++)for(let i=0;i<8;i++){
    if(m>>i&1)continue;
    const a=rows[m][7],b=rows[m|(1<<i)][7];
    for(let j=0;j<8;j++)if(i!==j&&a[j]&&b[j]){
      total++;
      const delta=Math.abs(a[j]-b[j]);
      if(delta)shifted++;
      if(delta>max){max=delta;example=[m,i]}
    }
  }
  return {total,shifted,max,example};
}
