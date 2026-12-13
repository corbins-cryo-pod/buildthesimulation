// First response times are in steps of 10 µs, with zero reserved for absence.
// Each run stores the before and fitted versions of the same target list.
export function numbers(s,Type=Uint16Array){
 const bytes=Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 if(new Uint8Array(new Uint16Array([1]).buffer)[0]===0)
  for(let i=0;i<bytes.length;i+=Type.BYTES_PER_ELEMENT)bytes.subarray(i,i+Type.BYTES_PER_ELEMENT).reverse();
 return new Type(bytes.buffer);
}
export function unpack(s){
 const a=numbers(s),want=new Uint8Array(10000),probes=new Uint16Array(100000);
 if(a.length%11)throw Error('Incomplete command');
 let last=-1,total=0;
 const ids=[];
 for(let j=0;j<a.length;j+=11){
  const i=a[j]&32767;
  if(i<=last||i>=10000)throw Error('Unexpected cell ID');
  last=i;ids.push(i);want[i]=a[j]>>>15;total+=want[i];
  for(let k=0;k<10;k++){
   const v=a[j+1+k];
   if(v>1500||(v>0&&v<51))throw Error('Bad response time');
   probes[10*i+k]=v;
  }
 }
 if(total!==1000)throw Error('Incorrect group size');
 return {want,probes,ids};
}
export function when(run,i,arm,strict){
 const t=run.probes,j=10*i+5*arm;
 if(!strict)return t[j+1];
 if(run.want[i])return t[j+1]&&t[j+3]&&t[j+4]?Math.max(t[j+1],t[j+3],t[j+4]):0;
 return Math.min(t[j]||2000,t[j+2]||2000,t[j+3]||2000,t[j+4]||2000)%2000;
}
export function evaluate(runs,arm,strict){
 const all=new Uint8Array(10000),series=[];
 let hits=0,extras=0,passes=10000;
 const hit=new Uint8Array(10000),extra=new Uint8Array(10000);
 for(const r of runs){
  const h=hits,x=extras;
  for(const i of r.ids){
   const fired=when(r,i,arm,strict)>0;
   if(r.want[i]&&fired){hits++;hit[i]++;continue}
   if(!r.want[i]&&!fired)continue;
   if(!all[i])passes--;
   all[i]|=r.want[i]?1:2;
   if(!r.want[i]){extras++;extra[i]++}
  }
  series.push({mask:all.slice(),hits,extras,passes,ok:hits-h,off:extras-x});
 }
 return {series,hit,extra};
}
