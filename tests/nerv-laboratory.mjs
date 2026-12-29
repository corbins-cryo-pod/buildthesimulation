import { test } from 'node:test'
import assert from 'node:assert/strict'
import { temporalIndex, replay, decodeMask, encodeMask } from '../public/nerv/common.mjs'
import { covarianceSummary, effectiveRank, windowStats, selection, distribution, repeated } from '../public/nerv/analysis.mjs'
import { makePose } from '../public/nerv/section-view.mjs'
import { stationPoint, routeFor } from '../public/nerv/atlas.mjs'
import { buildPopulation, describe, SECTIONS, KINDS, section, trial, train, counts, DEFAULTS } from '../public/nerv/population.mjs'
import {tasks} from '../public/nerv/worker-core.mjs'
const close=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<=tol,'Expected '+a+' ≈ '+b)
const p=buildPopulation({seed:42}),s=section(p,'median'),tr=trial(p,s)
test('Optical chart is invertible after simultaneous zoom, pan and tilt',()=>{
 for(let tilt of [-.9,0,1])for(let angle of [-2,0,.131]){
   let v=makePose(s,{w:812,h:516,zoom:145.32,dx:110,dy:-65,tilt,angle})
   for(let i=0;i<s.n;i+=101){
     const [x,y]=v.inv(...v.xy(s.x[i],s.y[i]))
     close(x,s.x[i]);close(y,s.y[i])
   }
 }
})
test('Display buckets preserve 200 Hz through frame drops, slowing and wraps',()=>{
 const times=Float32Array.from({length:200},(_,i)=>i*5+1.25)
 const index=temporalIndex({index:[0,200],times,duration:1000})
 for(const fps of [30,60,120])for(const factor of [1,.1,.01,.001]){
   const ids=[];let prev=0,f=0
   while(prev<1000){
     let dt=Math.min(1000-prev,(f%9===3?7:1)*1000*factor/fps)
     const end=prev+dt
     replay(index,end%1000,dt,1000,(i,gap,k)=>{assert.equal(i,0);ids.push(k)})
     prev=end;f++
   }
   assert.deepEqual(ids.sort((a,b)=>a-b),Array.from(times.keys()))
 }
 const ids=[]
 replay(index,12,25,1000,(i,dt,k)=>ids.push(k))
 assert.deepEqual(ids.sort((a,b)=>a-b),[0,1,2,198,199])
})
test('At exact frame boundaries each crossing is included once',()=>{
 const times=Float32Array.of(0,5,10,15,20,25)
 const index=temporalIndex({index:[0,6],times,duration:30}),a=[]
 for(let t=5;t<=30;t+=5)replay(index,t%30,5,30,(i,dt,k)=>a.push(k))
 assert.deepEqual(a,[1,2,3,4,5,0])
})
test('Selection masks round-trip down to the final partial byte',()=>{
 const bytes=Uint8Array.from({length:124789},(_,i)=>i%5<2||i===124788?1:0)
 assert.deepEqual(decodeMask(encodeMask(bytes),bytes.length),bytes)
 assert.equal(decodeMask('**',12),null)
 assert.equal(decodeMask(encodeMask(bytes),10),null)
})
test('A 400 ms index-pad selection matches a direct event recount',()=>{
 const st=windowStats(p,s,tr,2500,2900)
 const subset=selection(p,s,tr,st,i=>p.digit[s.ids[i]]===2&&p.kind[s.ids[i]]===0)
 let events=0
 for(let i of subset.indices)for(let j=tr.index[i];j<tr.index[i+1];j++)events+=Number(tr.times[j]>=2500&&tr.times[j]<2900)
 assert.equal(events,7389)
 assert.equal(subset.profiles,1199)
 assert.equal(subset.active,1008)
 assert.equal(subset.events,events)
 assert.equal(distribution(p,s,tr,st,subset.indices,'isi').n,events-subset.active)
 for(let k of ['diameter','axon','velocity','myelin','ratio','delay','rate','count']){
   const x=distribution(p,s,tr,st,subset.indices,k)
   assert.equal(x.group.reduce((sum,g)=>sum+g.n,0),subset.profiles)
   assert.equal(new Set(x.group.flatMap(g=>g.members)).size,subset.profiles)
 }
})
test('Zero and unavailable responses have different histogram denominators',()=>{
 const st=windowStats(p,s,tr)
 const set=selection(p,s,tr,st)
 assert.equal(set.unknown,863)
 assert.equal(set.active,17314)
 assert.equal(set.events,355707)
 const rates=distribution(p,s,tr,st,set.indices,'rate')
 assert.equal(rates.n,set.profiles-set.unknown)
 for(let i of set.indices)if(!st.has[i])assert.ok(Number.isNaN(st.hz[i]))
})

test('Covariance participation ratio distinguishes redundant signals from independent variation',()=>{
 const x=[0,0,1,1],y=[0,1,0,1],z=[0,0,0,0]
 close(effectiveRank([covarianceSummary([x,x,z])]).rank,1)
 close(effectiveRank([covarianceSummary([x,y])]).rank,2)
 assert.equal(effectiveRank([covarianceSummary([z,z])]),null)
 const state=repeated(p,s,Array.from(s.ids.keys()),DEFAULTS,0,6000)
 assert.equal(state.sample,96);assert.equal(new Set(state.ids).size,96)
 assert.ok(state.rank>=1&&state.rank<=state.variable)
})
test('Landmarks exist for every station and all represented classes have traceable routes',()=>{
 for(let key of Object.keys(SECTIONS)){
   if(key==='wrist')continue // Composite uses the selected constituent
   const pos=stationPoint(key)
   assert.ok(pos?.length===3&&pos.every(Number.isFinite),key)
 }
 const kinds=new Set()
 for(let i=0;i<p.n;i++){
   if(i%43&&kinds.has(p.kind[i]))continue
   const d=describe(p,i),line=routeFor(p,d)
   kinds.add(p.kind[i])
   assert.ok(line.every(a=>a.pos?.length===3&&a.pos.every(Number.isFinite)),d.name)
   assert.ok(line.every((a,j)=>!j||a.delay>=line[j-1].delay),d.name)
   if(d.group==='motor')assert.ok(!line.some(a=>a.key?.startsWith('drg')))
   if(d.group==='sympathetic')assert.ok(!line.some(a=>/^(mixed|ventral|dorsal[CT]|drg)/.test(a.key)))
 }
 assert.equal(kinds.size,KINDS.length)
})
test('Linked ganglion targets the soma slab, keeping the afferent event identity',()=>{
 const run=tasks(),opts=DEFAULTS,sp=run({action:'init',params:{seed:42}})
 const pair=run({action:'pair',params:{key:'drgC7',opts,follow:sp.fa,z:0,thickness:80}})
 const i=s.ids.indexOf(p.fa),j=pair.s.ids.indexOf(p.fa)
 const lag=pair.tr.delays[j]-tr.delays[i]
 close(lag,10.39509,.0001)
 const origin=train(p,p.fa,opts)
 assert.equal(origin.length,74)
 for(let a=0;a<origin.length;a++){
   close(pair.tr.times[pair.tr.index[j]+a]-tr.times[tr.index[i]+a],lag,.001)
 }
 const totals=counts(sp,pair.s,pair.tr)
 assert.equal(totals.profiles,107466)
 assert.ok(pair.s.somas.some(a=>a.id===p.fa))
})

