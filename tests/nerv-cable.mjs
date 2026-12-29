/** Run node --test tests/nerv-cable.mjs from the project root.
 * Set NERV_STRATA=1 to compare three members of every available population kind.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cableGeometry, nernstMv, runCable, runCableSteps, transductionProbe } from '../public/nerv/cable.mjs'

const thick={diameter:10,axon:6.9,internode:1150}
const thin={diameter:.8,axon:.8}
const almost=(v,goal,tol=1e-7)=>assert.ok(Math.abs(v-goal)<tol, v+' is outside '+goal+' ± '+tol)
const finite=a=>assert.ok(a.every(Number.isFinite))
const maxError=(ys,target)=>ys.reduce((a,y,i)=>Math.max(a,Math.abs(y-(typeof target==='number'?target:target[i]))),0)

test('Nernst sign, valence and concentration ratio',()=>{
  almost(nernstMv(1,10,1),61.54,.02)
  almost(nernstMv(10,1,1),nernstMv(1,10,-1))
  almost(nernstMv(1,10,2),nernstMv(1,10,1)/2)
  assert.throws(()=>nernstMv(0,10,1))
  assert.throws(()=>nernstMv(1,10,0))
  assert.throws(()=>nernstMv(1,Infinity,1))
})

test('Physical spacing and summed lengths survive refinement',()=>{
  for(const refine of [1,2,3,4,6]){
    const m=cableGeometry(thick,{refine}), c=m.elements
    assert.equal(m.wraps,91)
    assert.equal(m.active.length,17)
    assert.equal(c.length,17+16*10*refine)
    almost(c.reduce((n,e)=>n+e.length,0),16*1150+1)
    almost(c[m.far].x-c[m.near].x,9200)
    for(let j=0;j<c.length;j++){
      const d=c[j]
      assert.ok(d.area>0&&d.axial>0&&d.cm>0)
      assert.equal(d.kind,c.at(-j-1).kind)
      if(d.spike)assert.equal(d.gg+d.cg,0)
      else assert.ok(d.cg>0&&d.gg>0)
    }
    const b=cableGeometry(thin,{refine}), a=b.elements
    assert.equal(a.length,120*refine+1)
    assert.equal(a.length,b.active.length)
    assert.equal(b.wraps,0)
    almost(a[b.far].x-a[b.near].x,1200)
    almost(a.at(-1).x-a[0].x,2400)
    assert.ok(a.every(d=>d.spike&&d.periax===0))
  }
})
test('Reject unsupported inputs before simulation',()=>{
  assert.throws(()=>runCable(thick,{refine:5}),RangeError)
  assert.throws(()=>runCable(thick,{temp:NaN}),RangeError)
  assert.throws(()=>runCable(thin,{dt:0}),RangeError)
  assert.throws(()=>runCable(thin,{sodium:-.4}),RangeError)
  assert.throws(()=>runCable({...thin,axon:.9}),RangeError)
  assert.throws(()=>runCable(thick,{wrap:0}),RangeError)
})

for(const [name,f,expected] of [
  ['double cable',thick,{peak:25.25288,arrival:.3957209843,speed:46.04495,drift:.006}],
  ['continuous cable',thin,{peak:15.46593,arrival:4.19708,speed:.437585,drift:1e-6}]
]){
  test(name+' · threshold order, current sign, charge balance and finite gates',()=>{
    const r=runCable(f,{residual:true}), g=r.geom
    assert.ok(r.propagated)
    assert.ok(r.passed[g.drive]<r.passed[g.near]&&r.passed[g.near]<r.passed[g.far])
    almost(r.passed[g.far],expected.arrival,1e-5)
    almost(r.velocity,expected.speed,1e-4)
    almost(r.peak,expected.peak,1e-4)
    almost(r.span/(1000*r.delay),r.velocity)
    almost(r.charge,r.amp*r.width,1e-10)
    assert.ok(r.maxResidual<1e-8)
    for(const a of [r.V,r.Vdrive,r.Vnear,r.Vpc,r.Ina,r.Ik,r.Ileak,r.Icapacitive,r.Ipersistent,r.field])finite(a)
    assert.ok(Math.min(...r.Ina)<0&&Math.max(...r.Ik)>0)
    for(const p of [r.mOpen,r.kOpen,r.slowOpen])assert.ok(p.every(v=>v>=0&&v<=1))
    assert.ok(g.myelinated?Math.min(...r.Ipersistent)<0:Math.min(...r.Ipersistent)===0)
    for(let j=0;j<r.t.length;j+=r.stride){
      almost(r.V[j],r.field[j/r.stride*g.elements.length+g.far],6e-6)
      const fast=g.elements[g.far].area*(g.myelinated?3:.04)*r.mOpen[j]*(r.V[j]-50)
      almost(r.Ina[j],fast+r.Ipersistent[j])
    }
  })
  test(name+' · rest, cooling and loss of excitability',()=>{
    const quiet=runCable(f,{amp:0})
    assert.ok(!quiet.propagated&&maxError(quiet.V,quiet.rest)<expected.drift)
    const block=runCable(f,{sodium:0})
    assert.ok(!block.propagated&&Number.isNaN(block.velocity)&&block.Ina.every(v=>v===0))
    const cool=runCable(f,{temp:24})
    assert.ok(cool.propagated&&cool.velocity<expected.speed)
    if(f.internode)assert.ok(!runCable(f,{wrap:.01}).propagated)
  })
  test(name+' · time and space refinement',()=>{
    const dt=f.internode?.0005:.002,refine=f.internode?6:2
    for(const opts of [{dt},{refine},{dt,refine}]){
      const r=runCable(f,opts)
      const delta=Math.abs(r.velocity/expected.speed-1)
      assert.ok(delta<(opts.refine&&f.internode?.03:.012))
      assert.ok(Math.abs(r.peak-expected.peak)<1.25)
    }
  })
}
test('Cooperative and synchronous solvers use identical arithmetic',()=>{
  const opts={duration:.6,dt:.0031}, iter=runCableSteps(thick,opts)
  let out=iter.next(), last=-1
  while(!out.done){
    assert.ok(last<out.value&&out.value<1)
    last=out.value
    out=iter.next()
  }
  const r=runCable(thick,opts)
  almost(r.charge,r.amp*r.width,1e-10)
  assert.deepEqual(out.value.V,r.V)
})

test('Adapted 10 µm motor benchmark agrees with repository cable when geometry matches',async context=>{
  const reference=new URL(process.env.NERV_MRG||'../src/lib/axon-interface/mrg.mjs',import.meta.url)
  const {existsSync}=await import('node:fs')
  if(!existsSync(reference))return context.skip('Reference module absent in this standalone copy')
  const {simulateCable,createMorphology,clearEquilibriumCache}=await import(reference.href)
  const r=runCable(thick)
  const morphology=createMorphology({nodes:17,passiveSegments:3})
  for(const segment of morphology.compartments)if(segment.kind!=='NODE'){
    segment.myelinCapNf*=120/r.geom.wraps
    segment.myelinGUs*=120/r.geom.wraps
  }
  clearEquilibriumCache()
  const alt=simulateCable({morphology,dtMs:.001,durationMs:2.4,equilibrationMs:3,saveCurrents:false,
    injectedCurrentNa:(t,i)=>t>=.1&&t<.15&&i===morphology.nodeIndices[1]?r.amp:0})
  clearEquilibriumCache()
  assert.ok(maxError(r.V,alt.membraneMv[12])<1e-6)
  almost(r.passed[r.geom.far],alt.nodeEventTimes[12][0],1e-7)
})

if(process.env.NERV_STRATA==='1')test('Velocity comparison on the first three seed 42 parents of every population kind',async()=>{
  const {buildPopulation,describe,KINDS}=await import('../public/nerv/population.mjs')
  const pop=buildPopulation({seed:42}),groups=[[],[]]
  for(let k=0;k<KINDS.length;k++){
    let id=-1
    for(let j=0;j<3;j++){
      id=pop.kind.indexOf(k,id+1)
      assert.ok(id>=0)
      const d=describe(pop,id), r=runCable(d,{residual:true})
      assert.ok(r.propagated&&r.maxResidual<1e-7,d.code+' '+id)
      groups[+!!d.internode].push([d.velocity,r.velocity])
    }
  }
  for(const group of groups){
    const avg=fn=>group.reduce((s,[a,b])=>s+fn(a,b),0)/group.length
    console.log({type:group===groups[0]?'continuous':'myelinated',n:group.length,
      populationMps:avg(a=>a),cableMps:avg((a,b)=>b),meanAbsoluteDifferenceMps:avg((a,b)=>Math.abs(a-b)),
      meanAbsoluteDifferenceMsPer100mm:avg((a,b)=>Math.abs(100/a-100/b))})
  }
})

test('Illustrative local deformation has graded onset and SA-I persistence',()=>{
  const silent=transductionProbe('SA-I',{load:0})
  assert.equal(silent.first,null)
  assert.equal(silent.above,0)
  assert.ok(silent.merkel.every(v=>v===-65)&&silent.terminal.every(v=>v===-70))
  const sustained=transductionProbe('SA-I')
  const fast=transductionProbe('FA-I')
  assert.equal(fast.merkel,null)
  assert.ok(sustained.first>=30&&fast.first>=30)
  assert.ok(sustained.terminal[800]>sustained.threshold)
  assert.ok(fast.terminal[800]<fast.threshold)
  assert.ok(fast.above<sustained.above)
  assert.throws(()=>transductionProbe('C-C'))
})
