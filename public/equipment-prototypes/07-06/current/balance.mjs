const need=(x,s)=>{if(!x)throw Error(s)},int=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
export const SLOTS=Object.freeze(['E','N','W','S']),RADII=Object.freeze([1,2,3]),MAX_TOKEN=6;
export const POOL=Object.freeze({ochre:12,slate:8}),FIXTURE='BTS-FOUR-POINT-MOMENT+TWO-TRAY-COUNTS-A';
export function balance(masses,radius){
 need(Array.isArray(masses)&&masses.length===4&&RADII.includes(radius),'Invalid authored point-mass parameters');
 // Capture each own dense integer data slot exactly once; sparse, inherited
 // or accessor entries are not typed point masses.
 const counts=SLOTS.map((_,i)=>{const d=Object.getOwnPropertyDescriptor(masses,i);need(d&&Object.hasOwn(d,'value')&&int(d.value,0,MAX_TOKEN),'Invalid authored point-mass slot');return d.value});
 const positions=[[radius,0],[0,radius],[-radius,0],[0,-radius]],points=SLOTS.map((slot,i)=>({slot,mass:counts[i],position:positions[i],moment:positions[i].map(x=>x*counts[i]||0)}));
 const total=counts.reduce((a,b)=>a+b,0),vector=points.reduce(([x,y],p)=>[x+p.moment[0],y+p.moment[1]],[0,0]),normSquared=vector[0]**2+vector[1]**2;
 return {radius,points,total,vector,normSquared,zeroVector:normSquared===0,centroid:total?{numerator:vector,denominator:total}:null}
}
export function fractions(ochre,slate){
 need(int(ochre,0,POOL.ochre)&&int(slate,0,POOL.slate),'Invalid arbitrary token allocation');
 const tray=(id,a,b)=>({id,ochre:a,slate:b,total:a+b,ochreShare:a+b?{numerator:a,denominator:a+b}:null});
 const trays=[tray('A',ochre,slate),tray('B',POOL.ochre-ochre,POOL.slate-slate)];
 return {pool:{...POOL},trays,residual:{ochre:POOL.ochre-trays.reduce((s,t)=>s+t.ochre,0),slate:POOL.slate-trays.reduce((s,t)=>s+t.slate,0),total:POOL.ochre+POOL.slate-trays.reduce((s,t)=>s+t.total,0)}}
}
