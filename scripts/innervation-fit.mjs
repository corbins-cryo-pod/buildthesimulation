// Offline layout generation from the frozen histological contours. No cell outcomes as inputs.
import {readFileSync, writeFileSync} from 'node:fs'
import {inside,bounds,coord,guideCenter} from '../src/lib/innervation/array-geometry.js'
const nerve=JSON.parse(readFileSync(new URL('../public/innervation/nerve.json',import.meta.url)))
function clearance(y,z,p){
 let d=Infinity
 for(let j=0;j<p.length;j++){
  const [u,v]=p[j],[a,b]=p[(j+1)%p.length],dy=a-u,dz=b-v
  const w=Math.max(0,Math.min(1,((y-u)*dy+(z-v)*dz)/(dy*dy+dz*dz||1)))
  d=Math.min(d,Math.hypot(y-u-w*dy,z-v-w*dz))
 }
 return d
}
function sites(pitch,deltaY,deltaZ){
 const all=[]
 for(const f of nerve.fascicles){
  const p=f.points,[a,b,c,d]=bounds(p)
  for(let i=Math.ceil((a-deltaY)/pitch);i<=(c-deltaY)/pitch;i++)
   for(let j=Math.ceil((b-deltaZ)/pitch);j<=(d-deltaZ)/pitch;j++){
    const y=i*pitch+deltaY,z=j*pitch+deltaZ
    if(inside([y,z],p))all.push([y,z,clearance(y,z,p),f.id])
   }
 }
 return all.sort((a,b)=>b[2]-a[2])
}
// Recursive spatial match followed by strict pair improvements to squared travel.
// At convergence (s1-s2)·(t1-t2) >= 0 for every pair. All openings move
// at the same smoothstep fraction, so their centers cannot exchange positions.
function match(A,sites,n,compact=false){
 const src=Array.from({length:n},(_,i)=>{
  const [y,z]=A?coord({out:true,compact},i).slice(1):guideCenter(i)
  return A?[y,z+1.5,i]:[y-1200,z-1250,i]
 })
 const dst=Array(n)
 function split(s,t,axis){
  if(s.length===1){dst[s[0][2]]=t[0];return}
  const k=s.length>>1
  for(const a of [s,t])a.sort((a,b)=>a[axis]-b[axis])
  split(s.slice(0,k),t.slice(0,k),1-axis);split(s.slice(k),t.slice(k),1-axis)
 }
 split(src.slice(),sites.slice(0,n),1)
 const x=Float64Array.from(src,q=>q[0]),y=Float64Array.from(src,q=>q[1])
 const u=Float64Array.from(dst,q=>q[0]),v=Float64Array.from(dst,q=>q[1])
 for(let k=0;;k++){
  let swaps=0
  for(let i=0;i<n;i++)for(let j=0;j<i;j++){
   if((x[i]-x[j])*(u[i]-u[j])+(y[i]-y[j])*(v[i]-v[j])>=0)continue
   const a=u[i],b=v[i],c=dst[i];u[i]=u[j];v[i]=v[j];dst[i]=dst[j];u[j]=a;v[j]=b;dst[j]=c
   swaps++
  }
  if(!swaps)break
 }
 if(!A){
  let gap=Infinity
  for(let i=0;i<n;i++)for(let j=0;j<i;j++){
   const a=x[i]-x[j],b=y[i]-y[j],c=u[i]-u[j]-a,d=v[i]-v[j]-b
   for(const t of [0,1,-a/c,-b/d,(b-a)/(c-d),(-b-a)/(c+d)])if(t>=0&&t<=1)
    gap=Math.min(gap,Math.max(Math.abs(a+t*c),Math.abs(b+t*d)))
  }
  console.log('B min square pitch before correction',gap)
 }
 console.log('Clearance',sites[n-1][2],'regions',new Set(dst.map(q=>q[3])).size)
 return dst.map(([y,z])=>[y,z])
}
const b=sites(108,0,20)
const guides=match(false,b,160)
// A separating axis on both ends of a linear segment certifies that interval.
// Move interior guide stations only. Keep inlet and bank fixed.
const knots=24
const centers=Array.from({length:knots+1},(_,k)=>guides.map(([a,b],g)=>{
 const t=k/knots,v=t*t*(3-2*t),[y,z]=guideCenter(g)
 return [(a+1200)*(1-v)+y*v,(b+1250)*(1-v)+z*v]
}))
for(let iter=0;;iter++){
 let moved=0
 for(let k=0;k<knots;k++)for(let i=0;i<160;i++)for(let j=0;j<i;j++){
  const p=centers[k],q=centers[k+1]
  let best=-Infinity,axis,sign
  for(let a=0;a<2;a++)for(const s of [-1,1]){
   const value=Math.min(s*(p[i][a]-p[j][a]),s*(q[i][a]-q[j][a]))
   if(value>best){best=value;axis=a;sign=s}
  }
  if(best>=104)continue
  for(const row of [p,q]){
   const step=(104.2-sign*(row[i][axis]-row[j][axis]))*.5
   if(step<=0)continue
   if(row===centers[0]||row===centers[knots])throw Error('Boundary collision')
   row[i][axis]+=sign*step;row[j][axis]-=sign*step;moved++
  }
 }
 if(!moved)break
 if(iter>160)throw Error('Clearance did not converge')
}
const edits=[]
for(let k=1;k<knots;k++)for(let g=0;g<160;g++){
 const t=k/knots,v=t*t*(3-2*t),[y,z]=guideCenter(g),[a,b]=guides[g],p=centers[k][g]
 if(Math.abs(p[0]-((a+1200)*(1-v)+y*v))+Math.abs(p[1]-((b+1250)*(1-v)+z*v))>.001)
 edits.push([k,g,...p.map(a=>+a.toFixed(3))])
}
console.log('adjustments',edits.length)
const grid=sites(16,0,0)
const wells=match(true,grid,10000)
const encode=wells=>wells.map(([y,z])=>((y/16+128)*256+z/16+128).toString(36).padStart(4,'0')).join('')
writeFileSync(new URL('../src/lib/innervation/taper-map.json',import.meta.url),JSON.stringify({guides,edits,pack:encode(wells),compact:encode(match(true,grid,10000,true))})+'\n')
