// All time codes map to the requested order. A high bit marks a silent soma
// in an extra responder. Target success is timestamped at full completion.
export const sizes=[10,100,1000,5000,9000,10000];
export const names={base:'5 µm · synapses on',close:'3.5 µm · synapses on',rotated:'5 µm · rotated',off:'5 µm · synapses off',closeOff:'3.5 µm · synapses off'};
export const views=['Population','Source position','Placement error','Scaling'];
export function decode(str){
 const bytes=atob(str);
 return Uint16Array.from({length:bytes.length/2},(_,i)=>bytes.charCodeAt(2*i)+256*bytes.charCodeAt(2*i+1));
}
export function readCulture(c){
 c.ids=decode(c.order);c.coords=decode(c.xyz);
 for(const m of Object.values(c.movies))m.events=decode(m.t);
 return c;
}
export function aggregate(D,key,n){
 const obj={};for(const k of ['n','hit','extra','hidden','drive','body','any','tx'])obj[k]=D.reduce((a,c)=>a+c.movies[key+n][k],0);
 return obj;
}
export function sumVector(rows){return rows[0].map((x,i)=>rows.reduce((s,a)=>s+a[i],0))}
export function phase(f){
 // Half of the animated replay is spent in the first 3 ms.
 const t=Math.min(1,Math.max(0,f*1.15));return Math.round(t<=.5?600*t:300+2400*(t-.5));
}
export function scoreAt(m,step){
 let hit=0,extra=0,hidden=0;
 for(let i=0;i<m.events.length;i++){
  const v=m.events[i];if(!v||(v&32767)>step)continue;
  if(i<m.n)hit++;else {extra++;if(v>=32768)hidden++}
 }
 return {hit,extra,hidden};
}
export function potential(x,y,example,shift){
 const [dx,dy,dz]=example.direction;
 x-=shift*dx;y-=5+shift*dy;
 const term=u=>1/Math.sqrt(Math.max(9,u*u+y*y+(shift*dz)**2));
 return example.level*.05*3000/(4*Math.PI)*(term(x)-.5*(term(x-15)+term(x+15)));
}
