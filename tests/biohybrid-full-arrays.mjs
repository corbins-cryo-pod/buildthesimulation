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
 const r=simulate(nerve,key)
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

