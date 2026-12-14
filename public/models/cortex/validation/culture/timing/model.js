// Timestamps in hundredths of a millisecond. Each neuron appears at most once.
export const methodNames={fixed:'Individual calibration',joint:'Joint field fit',guard:'Joint fit + active check',scale:'Matched to field fit',equal:'Matched to active fit',off:'Individual · synapses off',offjoint:'Field fit · synapses off',offguard:'Active fit · synapses off'};
export function method(m){return methodNames[m.key.split('_')[0].replace('check','')]}
export function schedule(m){return m.k===1?'All at once':m.k+' groups · '+m.gap/100+' ms apart'}
export function unpack(raw){
 const text=atob(raw),a=new Uint16Array(text.length/2);
 for(let i=0;i<a.length;i++)a[i]=text.charCodeAt(i*2)+256*text.charCodeAt(i*2+1);
 return a;
}
export function readCulture(c){
 c.coords=unpack(c.coords);c.order=unpack(c.order);c.byKey={};
 for(const m of c.trials){
  for(const key of ['targets','others','current'])m[key]=unpack(m[key]);
  for(const p of m.omit||[]){p.first=unpack(p.first);p.complete=unpack(p.complete)}
  c.byKey[m.key]=m;
 }
 return c;
}
export function atTime(m,tick){
 let hit=0,early=0,extra=0,hidden=0;
 for(const code of m.targets){
  if((code&4095)>tick)continue;
  if(code<4096)hit++;else if(code<8192)early++;
 }
 for(let i=1;i<m.others.length;i+=2){
  if((m.others[i]&4095)>tick)continue;
  extra++;if(m.others[i]&4096)hidden++;
 }
 return {hit,early,extra,hidden};
}
export function rows(D){
 return D[0].trials.map(m=>{
  const all=D.map(c=>c.byKey[m.key]),result={...m};
  for(const key of ['hit','full','prompt','early','extra','hidden','extraFull','pulseExtra','amps'])result[key]=all.reduce((s,x)=>s+x[key],0);
  result.p95=all.reduce((s,x)=>s+x.p95,0)/D.length;
  return result;
 });
}
