// All distances in micrometres. Integer visits are retained without time warping.
export const mix=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u)
export const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
export const plus=(a,b)=>a.map((x,i)=>x+b[i])
export const rand=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export const local=(c,[x,y,z])=>[(y-c.origin[1])*(c.side==='a'?1:-1),x-c.origin[0],z-c.origin[2]]
export function through(track,day){
 const p=[]
 for(let i=0;i<track.length;i++){
  const [d,...q]=track[i]
  if(d<=day) p.push(q)
  else {if(i&&day>track[i-1][0])p.push(mix(p.at(-1),q,(day-track[i-1][0])/(d-track[i-1][0])));break}
 }
 return p
}
export function emission(c){
 if(c.exit==null||!c.exitPoint)return []
 const rng=rand(c.seed+13), path=[[c.exit,...c.exitPoint]]
 let y=0,z=0
 for(let d=c.exit+1;d<=90;d++){
  y=y*.81+.34*(rng()-.5);z=z*.81+.34*(rng()-.5)
  const step=12/Math.hypot(1,y,z)
  path.push([d,...plus(path.at(-1).slice(1),[step,step*y,step*z])])
 }
 return path
}
function length(p){let t=0;for(let i=1;i<p.length;i++)t+=dist(p[i-1],p[i]);return t}
function cut(p,max,x=Infinity){
 if(!p.length||max<=0)return []
 const pts=[p[0]]
 for(let i=1;i<p.length;i++){
  const a=p[i-1],b=p[i],l=dist(a,b)
  if(b[0]>=x||l>max){
   const u=Math.min(1,l>0?max/l:1,b[0]>a[0]?(x-a[0])/(b[0]-a[0]):1)
   if(u>0)pts.push(mix(a,b,u))
   break
  }
  max-=l;pts.push(b)
 }
 return pts
}
export function sprout(c,t){
 if(c.death!=null && c.death<=t)return null
 const f=c.frames
 let n=f.findIndex(r=>r.day>=t)
 if(n<0)n=f.length-1
 const b=f[n],a=f[Math.max(0,n-1)],u=b.day===a.day?1:Math.min(1,(t-a.day)/(b.day-a.day))
 const soma=mix(a.soma,b.soma,u),branches=[]
 for(const br of b.branches){
  const last=a.branches.find(old=>old.id===br.id)
  const p=br.p||br.points,prev=last?.p||last?.points||[]
  let v=u
  const series=c.lengths,ax=br.kind==='axon'
  if(series&&b.day>a.day){
   const at=d=>series[d]?.[br.id]||0
   const start=at(a.day),end=at(b.day)
   const now=at(Math.floor(t))*(1-t%1)+at(Math.ceil(t))*(t%1)
   if(end>start)v=Math.max(0,Math.min(1,(now-start)/(end-start)))
  }else if(ax&&c.reach&&b.day>a.day){
   const R=c.reach,x=R[a.day],dx=R[b.day]-x
   if(dx>0)v=Math.max(0,Math.min(1,(R[Math.floor(t)]*(1-t%1)+R[Math.ceil(t)]*(t%1)-x)/dx))
  }
  const L=length(prev),cap=c.reach?495:Infinity
  let pts=cut(p,L+(length(p)-L)*v,cap)
  if(v===0)pts=cut(prev,Infinity,cap)
  if(pts.length>1)branches.push({id:br.id,kind:br.kind,p:pts})
 }
 return {soma,branches}
}
export function hostPath(data,guide,entry,speed,t){
 // Guide centreline interpolation for context. Measured host track is drawn separately.
 const g=data.guides[guide-1],v=speed*1000,start=entry-g.length/v
 const pts=[]
 for(let j=0;j<=12;j++){
  let u=j/12
  pts.push([start+(entry-start)*u,...mix(g.inlet,g.exit,u*u*(3-2*u)).map((x,i)=>i===0?-3000*(1-u):x)])
 }
 return through([...pts,[entry+3000/v,...g.end]],t)
}
