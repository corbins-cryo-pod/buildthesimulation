import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {simulate,tip} from '../src/lib/innervation/array-run.js'
import {reconstruct,primaries} from '../src/lib/innervation/array-cell.js'
import {coord,world,inside,layouts,route} from '../src/lib/innervation/array-geometry.js'
import {dist} from '../src/lib/innervation/growth.js'
import {supply} from '../src/lib/innervation/array-support.js'
import {graph} from '../src/lib/innervation/array-signal.js'
const nerve=JSON.parse(readFileSync(new URL('../public/innervation/nerve.json',import.meta.url)))
const seeds=new Set()
test('Shared supply conserves reference uptake and responds to local demand',()=>{
 const solve=supply(layouts.narrow)
 const demand=new Float64Array(64).fill(1)
 const [o,g,l]=solve(demand,1,1)
 const min=Math.min(...o)
 assert.ok(Math.abs(min-159.04977767555584)<1e-8)
 assert.ok(g[10]<5000&&g[10]>4500&&l[10]>0)
 const prev=o[12],signal=l[12]
 demand[10]=0
 solve(demand,0,1)
 assert.ok(o[12]>prev)
 assert.ok(l[12]<signal)
})
for(const [key,n] of [['D30',10000],['wall',10240]])test(key+' grows every address and scores 91 daily states',()=>{
 const r=simulate(nerve,key,{taper:false})
 const {host,state,series,cfg,death}=r,A=cfg.out
 assert.equal(n,r.n);assert.equal(series.length,91)
 assert.equal(new Set(r.types).size,primaries.length)
 assert.equal(host.region.length,26897)
 const positions=new Set(),somas=new Set(),visits=new Uint32Array(91)
 const samples=new Set()
 for(let i=0;i<n;i++){
  assert.ok(!seeds.has(r.seed[i]));seeds.add(r.seed[i])
  positions.add(coord(A,i).join());somas.add(r.somas.slice(4*i,4*i+3).join())
  for(let d=0;d<=90;d++){
   const k=91*i+d
   if(d>=death[i]){
    assert.equal(state[k],0);assert.equal(r.pulse[k],0)
   }else{
    visits[d]++
    assert.ok(state[k]>0)
    if(state[k]>=2)assert.ok(r.entry[i]<=d)
    if(state[k]===6)assert.ok(r.pulse[k]>0)
    if(d>0)assert.ok(r.length[k]>=r.length[k-1])
   }
  }
  if(i%73===0||state[i*91+90]>=5||i===n-1)samples.add(i)
  if(A&&r.entry[i]<91)assert.ok(inside([r.cross[2*i],r.cross[2*i+1]],nerve.outer))
 }
 assert.equal(positions.size,n);assert.equal(somas.size,n)
 assert.equal(visits[0],n)
 for(const q of series){
  assert.equal(q.alive,visits[q.day])
  assert.ok(q.alive>=q.entry&&q.entry>=q.near&&q.near>=q.linked&&q.linked>=q.unique&&q.unique>=q.isolated)
  assert.ok(q.local>=q.nearLocal&&q.near>=q.nearLocal&&q.nearLocal>=q.isolated&&q.isolated>=q.contained)
 }
 for(const i of samples){
  const c=reconstruct(r,i)
  assert.equal(c.winner<0?255:c.winner,r.win[i])
  if(c.winner<0)continue
  const b=c.processes[c.winner]
  assert.ok(dist(world(A,i,[b.x,b.y,b.z]),tip(r,i,death[i]-1))<.09)
  for(const q of c.processes)assert.ok(q.points.every(([t],j)=>j===0||q.points[j-1][0]<=t))
 }
 const pairs=new Set()
 for(const e of host.contacts){
  assert.ok(dist(e.a,e.b)<=8.00001)
  assert.ok(e.day<death[e.i]&&e.day>=r.entry[e.i])
  assert.ok(e.ready>=e.day+14&&e.ready<=e.day+28)
  if(A){
   assert.equal(r.bundle[e.i],host.region[e.j])
   assert.ok(e.a[0]>=495&&e.a[0]===e.b[0])
  }else{
   assert.ok(e.j<1329&&e.branch!==r.win[e.i])
   assert.ok(host.attempts[e.i].some(b=>b.j===e.j&&b.fit&&b.arrived<=e.day))
  }
  pairs.add(e.i*26897+e.j)
 }
 assert.equal(pairs.size,host.contacts.length)
 if(!A){
  assert.equal(host.groupCounts.length,160)
  assert.equal(new Set(host.admitted.map(q=>q.j)).size,host.admitted.length)
  for(const {g,j,dy,dz} of host.admitted){
   const p=route(g,-3000,dy,dz)
   assert.ok(dist(p,[-3000,host.values[2*j]+1200,host.values[2*j+1]+1250])<1e-5)
  }
 }
 const final=series[90]
 assert.ok(final.near>0&&final.alive<n)
 // No assigned pairs must leave proximity, death and direct local drive unchanged.
 for(const e of host.contacts)e.assigned=false
 r.series=[];graph(r)
 assert.equal(r.series[90].near,final.near)
 assert.equal(r.series[90].local,final.local)
 assert.equal(r.series[90].isolated,0);assert.equal(r.series[90].linked,0)
})


import {fitLayout,profileIds,facePoint,collector,segments,location,outlet,emitterPoint,bankLookup} from '../src/lib/innervation/array-taper.js'
import {baseline} from '../src/lib/innervation/array-run.js'
test('Nominal fit preserves distinct channels through the entire taper',()=>{
 const a=fitLayout(layouts.D30,baseline),b=fitLayout(layouts.wall,baseline)
 for(const cfg of [a,b]){
  const p=profileIds(cfg,nerve,0)
  assert.equal(p.filter(Boolean).length,cfg.out?10000:160)
  assert.equal(profileIds({...cfg,taper:false},nerve,0).filter(Boolean).length,cfg.out?954:105)
  assert.ok(profileIds(cfg,nerve,500).filter(Boolean).length<p.length)
  const margin=cfg.out?42:74
  for(let i=0;i<p.length;i++){
   const [y,z]=facePoint(cfg,i),poly=nerve.fascicles.find(f=>f.id===p[i]).points
   for(let k=0;k<poly.length;k++){
    const [u,v]=poly[k],[x,w]=poly[(k+1)%poly.length],dx=x-u,dz=w-v
    const t=Math.min(1,Math.max(0,((y-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)))
    assert.ok((y-u-t*dx)**2+(z-v-t*dz)**2>margin**2)
   }
  }
 }
 // Nonnegative dot products make the squared center gap at any common
 // blend fraction t at least (60(1-t))²+(16t)², above a 10 × 3 slit diagonal.
 const ends=new Set(),U=[],V=[],x=[],y=[]
 for(let i=0;i<10000;i++){
  const [,u,v]=coord(true,i),[m,n]=facePoint(a,i)
  assert.ok(m%16===0&&n%16===0)
  ends.add(m+','+n)
  U.push(u);V.push(v);x.push(m);y.push(n)
  for(let j=0;j<i;j++)if((u-U[j])*(m-x[j])+(v-V[j])*(n-y[j])<0)assert.fail('crossed routes')
  assert.deepEqual(location(a,i,[outlet(a,i),0,1.5]),[78+a.span,m,n])
  assert.ok(dist(location(a,i,[78,0,1.5]),emitterPoint(a,i,0))<1e-7)
 }
 assert.equal(ends.size,10000)
 const lookup=bankLookup(true)
 for(let g=0;g<160;g++)assert.equal(lookup(...facePoint(b,g)),g)
 for(let k=0;k<segments;k++){
  const at=t=>Array.from({length:160},(_,g)=>collector(g,-3000+3000*t/segments,0,0,true))
  const p=at(k),q=at(k+1)
  for(let i=0;i<160;i++)for(let j=0;j<i;j++){
   assert.ok([1,2].some(axis=>{
    const x=p[i][axis]-p[j][axis],y=q[i][axis]-q[j][axis]
    return x*y>0&&Math.min(Math.abs(x),Math.abs(y))>103.99
   }))
  }
 }
})
for(const key of ['D30','wall'])test(key+' uses the same routes for anatomy, growth and encounters',()=>{
 const r=simulate(nerve,key),A=r.cfg.out
 assert.equal(r.profiles.filter(Boolean).length,A?10000:160)
 assert.ok(r.series[90].near>0)
 if(A){
  assert.ok(r.series[90].exit<r.series[90].alive)
  for(let i=0;i<r.n;i++){
   if(r.exit[i]<=90){
    assert.equal(r.bundle[i],r.profiles[i])
    assert.ok(r.axlen[i*91+r.exit[i]]/10>=outlet(r.cfg,i)-25)
   }
   if(i%113)continue
   const c=reconstruct(r,i),b=c.processes[c.winner]
   if(b)assert.ok(dist(location(r.cfg,i,[b.x,b.y,b.z]),tip(r,i,r.death[i]-1))<.09)
  }
 }else{
  for(const a of r.host.admitted){
   const expected=[-3000,r.host.values[2*a.j]+1200,r.host.values[2*a.j+1]+1250]
   assert.ok(dist(collector(a.g,-3000,a.dy,a.dz,true),expected)<1e-5)
   assert.ok(Math.abs(a.entered-a.start-r.host.lengths[a.g]/a.speed)<1e-7)
  }
 }
 for(const e of r.host.contacts){
  assert.ok(dist(e.a,e.b)<=8.00001)
  assert.ok(e.day>=r.entry[e.i]&&e.day<r.death[e.i])
  if(A)assert.ok(e.a[0]>=78+r.cfg.span&&r.profiles[e.i]===r.host.region[e.j])
 }
})


import {presets} from '../src/lib/innervation/array-run.js'
import {columns,layers,railSize,layerOf} from '../src/lib/innervation/array-geometry.js'
import {exclusions,electrical} from '../src/lib/innervation/array-signal.js'
import {collectorX,collectorDepth,endFace,blend} from '../src/lib/innervation/array-taper.js'

test('Compact grid covers 10,000 distinct outlet routes with transverse clearance',()=>{
 const a=fitLayout(layouts.D30,presets.compact)
 assert.equal(layers(a)*columns(a),10000)
 assert.equal(columns(a)%railSize(a),0)
 assert.equal(layerOf(a,9999),99)
 assert.equal(endFace(a)[0],578)
 assert.equal(profileIds(a,nerve,0).filter(Boolean).length,10000)
 const old=fitLayout(layouts.D30,baseline)
 const endpoints=c=>new Set(Array.from({length:10000},(_,i)=>facePoint(c,i).join()))
 assert.deepEqual(endpoints(a),endpoints(old))
 assert.ok(Math.max(...a.lengths)<2210)
 const sorted=a.lengths.slice().sort()
 assert.ok(sorted[5000]<1150)
 const x=[],y=[],u=[],v=[]
 for(let i=0;i<10000;i++){
  const [,p,q]=coord(a,i),[r,s]=facePoint(a,i)
  for(let j=0;j<i;j++)if((p-x[j])*(r-u[j])+(q-y[j])*(s-v[j])<0)assert.fail('route overlap')
  x.push(p);y.push(q);u.push(r);v.push(s)
  assert.deepEqual(location(a,i,[a.lengths[i],0,1.5]),[578,r,s])
 }
 for(let j=1;j<=1000;j++){
  const slope=1000*(blend(j/1000)-blend((j-1)/1000))
  assert.ok(slope>0&&slope<1.143)
 }
})
for(const key of ['D30','shelf'])test('Compact '+key+' keeps growth, exclusions and electrode readout separate',()=>{
 const r=simulate(nerve,key,presets.compact),A=r.cfg.out
 assert.equal(r.series[90].isolated,A?235:4)
 assert.equal(r.profiles.filter(Boolean).length,A?10000:160)
 for(const q of r.series){
  const counts=Object.values(exclusions(r.n,A,q))
  assert.ok(counts.every(x=>Number.isInteger(x)&&x>=0))
  assert.equal(counts.reduce((s,v)=>s+v,0),r.n)
  let passes=0;for(let i=0;i<r.n;i++)if(r.state[91*i+q.day]===6)passes++
  assert.equal(q.isolated,passes)
 }
 if(!A){
  const depth=collectorDepth(r.cfg)
  assert.equal(depth,2000)
  for(const p of r.host.admitted){
   const expected=[-depth,r.host.values[2*p.j]+1200,r.host.values[2*p.j+1]+1250]
   assert.ok(dist(collector(p.g,-depth,p.dy,p.dz,true,depth),expected)<1e-5)
  }
  for(const list of r.host.attempts)for(const t of list)if(t.fit){
   const [x,y,z]=t.end
   assert.ok(x===24&&Math.abs(y)<=31.5&&z>=.5&&z<=31.5)
  }
 }
 for(const t of r.host.contacts)assert.ok(dist(t.a,t.b)<=8.00001)
 for(let i=13;i<r.n;i+=167){
  const c=reconstruct(r,i),b=c.processes[c.winner]
  if(b)assert.ok(dist(location(r.cfg,i,[b.x,b.y,b.z]),tip(r,i,r.death[i]-1))<.09)
 }
 const old=r.series
 r.series=[];r.cfg.centered=false;r.pulse.fill(0);electrical(r);graph(r)
 for(let d=0;d<=90;d++)for(const k of ['alive','entry','near','linked','multiple','unique','uniqueCopy'])
  assert.equal(r.series[d][k],old[d][k])
 assert.ok(r.series[90].local<old[90].local)
})

test('Compact B stays below the older peak slope and preserves every transverse segment',()=>{
 assert.equal(collectorX(2000,0),-2000)
 assert.equal(collectorX(2000,segments),0)
 for(let i=0;i<160;i++)for(let k=0;k<segments;k++){
  const x=collectorX(2000,k),X=collectorX(2000,k+1)
  const [,y,z]=collector(i,x,0,0,true,2000),[,Y,Z]=collector(i,X,0,0,true,2000)
  assert.ok(X>x&&Math.hypot(Y-y,Z-z)/(X-x)<.5)
  for(const f of [0,.5,1]){
   const [,u,v]=collector(i,x+(X-x)*f,0,0,true,2000)
   const [,a,b]=collector(i,-3000+125*(k+f),0,0,true)
   assert.ok(Math.hypot(u-a,v-b)<1e-7)
  }
 }
})
