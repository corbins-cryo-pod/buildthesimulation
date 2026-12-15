// Every layout uses the same local XY convention as the mask drawings.
// The capacity rule is an engineering screen. The solver never models a process yield.
export const budgets=[32,64,128,256];
export const defaults={line:.4,gap:.4,bias:.05,overlay:.3,sheet:.2,modulus:2.5,thick:5,metal:.2,cap:.75};
export function qualify(d,r=defaults){
 const margins=[d.minWidth-r.bias-r.line,d.space-r.bias-r.gap,
   d.enclosure-r.overlay-r.bias/2-.05-.15,d.edge-.1-r.bias/2-1];
 const labels=['Trace width','Trace spacing','Opening enclosure','Polymer edge'];
 return {margins,reasons:labels.filter((k,i)=>margins[i]<-1e-8),ok:margins.every(x=>x>=-1e-8)};
}
export function mechanics(d,r=defaults){
 // Composite section at the neck where every trace is still present.
 // Use the two symmetric conductor layers to keep the neutral plane at mid-thickness.
 const t=r.thick,a=r.metal,b=25,z=t/2-r.cap-a/2,poly=r.modulus;
 if(t<=2*(a+r.cap)||poly<=0)throw RangeError('The selected layers leave no polymer core.');
 const full=d.n*d.nets[0].width;
 const bare=poly*b*t**3/12;
 const metal=2*(78-poly)*full*(a**3/12+a*z*z);
 const EI=bare+metal;
 // 1 GPa µm^4 = 1e-15 N m². Euler load in µN at a 450 µm free length.
 const load=k=>1e3*Math.PI**2*EI/(k*450)**2;
 return {full,core:t-2*(a+r.cap),bare,EI,ratio:EI/bare,rigidity:EI*1e-3,free:load(2),pin:load(.7),strain:100*(z+a/2)/1000};
}
export function lead(d,r=defaults){
 const ohm=Math.max(...d.nets.map(t=>t.squares))*r.sheet;
 return {ohm,drop:ohm*.5/1000,low:Math.min(...d.nets.map(t=>t.squares))*r.sheet};
}
export function connect(raw,routes,old){
 raw.samples.forEach((s,i)=>{
   if(s.seed!==old.cultures[i].seed)throw Error('Mismatched culture geometry');
   const x=atob(old.cultures[i].xyz),v=j=>(x.charCodeAt(j)+x.charCodeAt(j+1)*256)/100;
   s.xyz=Array.from({length:x.length/6},(_,j)=>[v(j*6),v(j*6+2),v(j*6+4)]);
 });
 return {...raw,routes};
}
export function totals(S,k){
 const sets=S.map(s=>s.cases[k]),add=a=>sets.reduce((n,b)=>n+b[a].length,0);
 const masks=sets.flatMap(b=>b.random||[]),w=sets.flatMap(b=>b.together||[]).filter(v=>v.asked.length===16);
 return {all:add('ids'),stable:add('stable'),deep:add('deep'),trials:masks.length,passed:masks.filter(r=>!r[1]&&!r[2]).length,
   attempts:w.length,exact:w.filter(v=>v.exact).length,hits:w.reduce((n,v)=>n+v.hit.length,0),extra:w.reduce((n,v)=>n+v.extra.length,0)};
}
// Allow one pad-side gap per bank. Keep the pad column clear on every
// layer. This optimistic straight-neck bound omits all via capture pads.
export function neck(k,r=defaults,layers=1){
 const lanes=Math.ceil(k/8/(2*layers));
 return 6.5+2*1.25+2*lanes*(r.line+r.gap+2*r.bias);
}
