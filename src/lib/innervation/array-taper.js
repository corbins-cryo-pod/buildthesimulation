import plan from './taper-map.json' with {type:'json'}
import {coord,world,unit,inlet,guideCenter,route,inside} from './array-geometry.js'

export const segments=24, start=78
const stride=segments+1
const leads=Array.from({length:10000},(_,i)=>{
 const n=parseInt(plan.pack.slice(4*i,4*i+4),36)
 return [(Math.floor(n/256)-128)*16,(n%256-128)*16]
})
const stations=Array.from({length:stride},(_,k)=>plan.guides.map(([y,z],g)=>{
 const [a,b]=guideCenter(g),t=k/segments,u=t*t*(3-2*t)
 return [(y+1200)*(1-u)+a*u,(z+1250)*(1-u)+b*u]
}))
for(const [k,g,y,z] of plan.edits)stations[k][g]=[y,z]
export const mouth=(g,fit)=>fit?stations[0][g]:inlet(g)
export function collector(g,x,dy=0,dz=0,fit=false){
 if(!fit)return route(g,x,dy,dz)
 const u=unit((x+3000)/3000)*segments,j=Math.min(segments-1,Math.floor(u)),w=u-j
 const p=stations[j][g],q=stations[j+1][g]
 return [x,p[0]+w*(q[0]-p[0])+dy,p[1]+w*(q[1]-p[1])+dz]
}
export function endFace(cfg,offset=0){
 return cfg.out?[cfg.taper?start+cfg.span:495,offset,0]:[-3000,1200+offset,1250]
}
export const outlet=(cfg,i)=>cfg.taper?cfg.lengths[i]:495
export function emitterPoint(cfg,i,t){
 const [,y,z]=coord(true,i),[u,v]=leads[i],w=t*t*(3-2*t)
 return [start+cfg.span*t,y+(u-y)*w,z+1.5+(v-z-1.5)*w]
}
// The walk advances in longitudinal arclength. All 3D consumers use this same inverse.
export function location(cfg,i,q){
 const [s,y,z]=q
 if(!cfg.out||!cfg.taper||s<=start)return world(cfg.out,i,q)
 const end=cfg.lengths[i]
 if(s>=end)return [start+cfg.span+(s-end),leads[i][0]+y,leads[i][1]+z-1.5]
 const b=i*stride,a=cfg.arc
 let lo=0,hi=segments
 while(hi-lo>1){const m=(lo+hi)>>1;if(a[b+m]<s)lo=m;else hi=m}
 const t=(lo+(s-a[b+lo])/(a[b+hi]-a[b+lo]))/segments
 const p=emitterPoint(cfg,i,t)
 return [p[0],p[1]+y,p[2]+z-1.5]
}
export function fitLayout(base,opt){
 const cfg={...base,taper:opt.taper,span:opt.span}
 if(cfg.taper&&cfg.out){
  cfg.arc=new Float64Array(10000*stride);cfg.lengths=new Float64Array(10000)
  for(let i=0;i<10000;i++){
   let q=emitterPoint(cfg,i,0),s=start
   cfg.arc[i*stride]=s
   for(let j=1;j<=segments;j++){
    const p=emitterPoint(cfg,i,j/segments)
    s+=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])
    cfg.arc[i*stride+j]=s;q=p
   }
   cfg.lengths[i]=s
  }
 }
 return cfg
}
export function facePoint(cfg,i){
 if(!cfg.out)return mouth(i,cfg.taper)
 return cfg.taper?leads[i]:coord(true,i).slice(1)
}
export function profileIds(cfg,nerve,offset){
 const [,y,z]=endFace(cfg,offset)
 return Uint8Array.from({length:cfg.out?10000:160},(_,i)=>{
  const [u,v]=facePoint(cfg,i)
  return nerve.fascicles.find(f=>inside([u-y,v-z],f.points))?.id||0
 })
}
export function bankLookup(fit){
 const bins=new Map(),bin=(y,z)=>Math.floor(y/100)*1000+Math.floor(z/100)
 for(let g=0;g<160;g++){
  const [y,z]=mouth(g,fit)
  for(const a of [-50,50])for(const b of [-50,50]){
   const k=bin(y+a,z+b)
   if(!bins.has(k))bins.set(k,[])
   bins.get(k).push(g)
  }
 }
 return (y,z)=>{
  for(const g of bins.get(bin(y,z))||[]){
   const [a,b]=mouth(g,fit)
   if(Math.abs(y-a)<=49.5&&Math.abs(z-b)<=49.5)return g
  }
  return -1
 }
}

