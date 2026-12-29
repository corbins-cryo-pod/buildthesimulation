// From project root run node scripts/nerv-sources/check.mjs. No network required.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {plates,recordings,measureTrial} from '../../public/nerv/refs.mjs'
import {papers} from '../../public/nerv/plates/index.mjs'
import {blocks} from '../../public/nerv/plates/fascicles.mjs'
import {decodeMask,splitCounts} from '../../public/nerv/plates/serial-view.mjs'
import {distribution} from '../../public/nerv/recordings/distributions.mjs'
import {edgeScans,edgeMeans} from '../../public/nerv/recordings/sukumar.mjs'
import {edgeGroups,edgeTrials} from '../../public/nerv/recordings/edge-view.mjs'
import {buildPopulation} from '../../public/nerv/population.mjs'

const lock=JSON.parse(readFileSync(new URL('plate-lock.json',import.meta.url),'utf8'))
const sha256=data=>createHash('sha256').update(data).digest('hex')
const round=(v,k=4)=>Number(v.toFixed(k))
const average=a=>a.reduce((s,v)=>s+v,0)/a.length
const increasing=a=>a.every((v,i)=>!i||v>a[i-1])
const report={}
let byteCount=0
assert.equal(Object.keys(papers).length,19)
assert.equal(new Set(plates.map(p=>p.sha256)).size,44)
assert.equal(plates.length,44)
for(const p of plates){
  const bytes=readFileSync(new URL(p.image))
  byteCount+=bytes.length
  assert.deepEqual([...bytes.subarray(0,3)],[255,216,255])
  assert(bytes.length<400_000)
  assert.equal(p.sha256,sha256(bytes))
  assert.deepEqual(lock[p.id],[p.original.split('/').pop(),p.sha256])
  assert.match(p.license,/^https:\/\/creativecommons\.org\/licenses\/by\/(4|2)\.0\/$/)
  assert.equal(p.species,'Homo sapiens')
  for(const key of ['id','file','note','authors','doi','copyright','scale','title','panel','sample','method','preparation','site','orientation'])assert(p[key]?.length,p.id+' lacks '+key)
}
report.images={articles:Object.keys(papers).length,figures:plates.length,jpegBytes:byteCount}
assert.equal(recordings.length,78)
for(const unit of ['U115-04','U110-06']){
  const rs=recordings.filter(r=>r.unit===unit)
  assert.equal(rs.length,39)
  assert.deepEqual(rs.map(r=>r.number),Array.from({length:40},(_,i)=>i+1).filter(n=>n!==21))
  for(const r of rs){
    assert(r.spikes.length&&increasing(r.spikes))
    assert(r.spikes.every(t=>Number.isInteger(t)&&t>=0&&t<6900))
    assert(increasing(r.marks))
    assert(r.contact>r.marks[0]&&r.release<r.marks[7])
    const t=Buffer.from(r.traces,'base64'),p=Buffer.from(r.curve,'base64')
    assert.equal(t.length,2*345*3)
    assert.equal(p.length,2*345)
    const rates=Array.from({length:345},(_,i)=>p.readUInt16LE(2*i)/10)
    const isi=distribution(r,rates,'isi'),rate=distribution(r,rates,'rate')
    const mass=rates.reduce((s,v)=>s+.02*v,0)
    assert.equal(isi.flatMap(g=>g.observed).length,r.spikes.length-1)
    assert(Math.abs(isi.reduce((s,g)=>s+g.model,0)-(mass-1+Math.exp(-mass)))<.001)
    assert.equal(rate.flatMap(g=>g.observed).length,69)
    assert.equal(rate.reduce((s,g)=>s+g.model,0),69)
    for(let i=0;i<345;i++){
      const f=t.readInt16LE(i*2),shear=t.readInt16LE((345+i)*2),pos=t.readInt16LE((690+i)*2)
      assert(f>-500&&f<=5000&&shear>=0&&shear<=5000&&Math.abs(pos)<8000)
    }
  }
  const measured=rs.map(r=>measureTrial(r))
  const maE=[0,1,2].map(i=>round(average(measured.map(a=>Math.abs(a[i][0]-a[i][1])))))
  const spikes=rs.reduce((s,r)=>s+r.spikes.length,0)
  assert.equal(spikes,unit==='U115-04'?779:5061)
  assert.deepEqual(maE,unit==='U115-04'?[3.5656,3.1945,10.2182]:[6.832,16.4311,8.9603])
  report[unit]={spikes,validTrials:rs.length,maeCountLatencyAdaptation:maE}
}
const ref=recordings.find(r=>r.unit==='U115-04'&&r.number===6)
assert.deepEqual(ref.spikes.slice(0,7),[341,347,352,356,361,368,374])
assert.equal(ref.spikes.length,31)
assert.deepEqual(measureTrial(ref).map(a=>a[0]),[31,27,-28])

let pixels=0
for(const block of blocks){
  assert.equal(block.masks.length,12)
  assert.equal(block.pairs.length,11)
  const masks=block.masks.map(m=>{
    const runs=decodeMask(m,block.width)
    const points=new Uint16Array(block.width*block.height)
    for(const component of runs)for(const [x,y,n] of component.runs){
      assert(x>=0&&y>=0&&x+n<=block.width&&y<block.height)
      for(let i=0;i<n;i++){
        const at=y*block.width+x+i
        assert.equal(points[at],0)
        points[at]=component.id+1;pixels++
      }
    }
    return points
  })
  const {width:w,height:h}=block
  block.pairs.forEach((pair,index)=>{
    const [c,s,tx,ty]=pair.xf
    const a=masks[index],b=masks[index+1]
    assert(Math.abs(c*c+s*s-1)<2e-7)
    let total=0,intersection=0,rigid=0
    for(let i=0;i<a.length;i++){
      total+=Number(!!a[i])+Number(!!b[i])
      if(!a[i])continue
      if(b[i])intersection++
      const x=(i%w)-tx,y=Math.floor(i/w)-ty
      const u=Math.round(x*c+y*s),v=Math.round(y*c-x*s)
      if(u>=0&&u<w&&v>=0&&v<h&&b[v*w+u])rigid++
    }
    assert(Math.abs(intersection/(total-intersection)-pair.raw)<.00001)
    assert(Math.abs(rigid/(total-rigid)-pair.rigid)<.0001)
    for(const [i,j,n] of pair.links){
      assert(n>=32)
      assert(n>=.5*Math.min(block.masks[index][i][0],block.masks[index+1][j][0]))
    }
  })
}
const comparisons=blocks.flatMap(b=>b.pairs)
const match=comparisons.filter(p=>splitCounts(p.links).every((x,i)=>x===p.manual[i])).length
assert.equal(match,17)
report.serial={pixels,masks:24,pairs:comparisons.length,splitMergeCountAgreement:match,
  meanIoU:Object.fromEntries(['raw','rigid','reference'].map(key=>[key,round(average(comparisons.map(p=>p[key])))]))}

const pop=buildPopulation({seed:42})
assert.equal(edgeScans.length,12)
assert.equal(edgeMeans.length,16)
let count=0
for(const set of edgeScans){
  const series=edgeTrials(pop,set.speed,set.angle,0)
  assert.equal(series.recorded.length,15)
  assert.equal(series.simulated.length,15)
  for(const r of [...series.recorded,...series.simulated])assert(increasing(r)&&r.every(v=>v>=0&&v<8000/set.speed))
  count+=set.repeats.reduce((s,r)=>s+r.length,0)
}
assert.equal(count,2658)
const groups=edgeGroups(pop)
for(const r of groups){
  assert.equal(r.model.ids.length,r.kind==='FA-I'?30:23)
  assert.equal(r.model.passes,r.model.ids.length*4)
  assert(r.model.defined<=r.model.passes)
}
report.edge={digitizedTicks:count,rasters:180,modelGroupPasses:groups.reduce((n,r)=>n+r.model.passes,0),
  meanAbsoluteGroupDifferences:Object.fromEntries(['FA-I','SA-I'].map(k=>[k,
    ['mean','peak','count'].map(f=>round(average(groups.filter(r=>r.kind===k).map(r=>Math.abs(r[f][0]-r.model[f])))))]))}
console.log(JSON.stringify(report,null,2))
