/** Node.js 24. Run "node verify-graft.mjs [path/to/571654895.swc]". */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseSWC,graft} from './graft.js'

const file=process.argv[2] ?? new URL('../models/cortex/human-eap/571654895.swc',import.meta.url)
const cell=parseSWC(readFileSync(file,'utf8'))
assert.equal(cell.radius,8.1922)
assert.equal(cell.segments.length,18588)
assert.deepEqual(cell.spans.map(x=>x.toFixed(4)),['1165.9531','1210.9926','92.6800'])
const small=parseSWC('# test\r\n 7 3 10   21 30 0.2 4 # proximal\r\n4 1 10 20 30 4 -1')
assert.deepEqual(small,{radius:4,spans:[0,1,0],segments:[[3,[0,0,0],[0,1,0],4,0.2]]})
assert.throws(()=>parseSWC('1 1 0 0 0 2 -1\n2 3 0 0 1 0.2 9'))
assert.throws(()=>graft(cell,'in',-1,3,1),RangeError)

function distance(a,b) {return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])}
function midpoint(a,b){return a.map((v,i)=>(v+b[i])/2)}
let count=0
for(const side of ['in','out']) {
  for(const gap of [80,180,500]) for(const speed of [2,9,18]) for (const seed of [1,3,4,9,17,37]) {
    const result=graft(cell,side,gap,speed,seed)
    const {path,closest,nearDay,fibers}=result
    assert.equal(closest.length,91)
    assert.equal(fibers.length,24)
    assert.equal(path.length+path[0][0],91)
    assert.equal(path.at(-1)[0],90)
    assert(path[0][0]>=1 && path[0][0]<=8)
    assert.equal(nearDay,closest.findIndex(v=>v!=null && v<=8)<0 ? null : closest.findIndex(v=>v!=null && v<=8))
    for(let i=0;i<path[0][0];i++) assert.equal(closest[i],null)
    for(const fiber of fibers) {
      assert.equal(fiber[0][0],gap)
      assert.equal(fiber.at(-1)[0],gap+500)
      for(const [x,y,z] of fiber) assert(x>=gap && x<=gap+500 && Math.hypot(y,z)<70)
    }
    if(side==='in') assert(fibers.some(f=>distance(f[0],path[0].slice(1))===0))
    else assert.deepEqual(path[0].slice(1),[cell.radius,0,0])
    let stopped=false
    for(let j=0;j<path.length;j++) {
      const [day,x,y,z]=path[j]
      assert.equal(day,path[0][0]+j)
      assert([x,y,z,closest[day]].every(Number.isFinite))
      assert(closest[day]>=0)
      assert(x>=-188.861801 && x<=gap+500)
      if(!j) continue
      assert(closest[day]<=closest[day-1])
      const prev=path[j-1].slice(1), d=distance([x,y,z],prev)
      assert((x-prev[0])*(side==='in'?-1:1)>=-1e-10)
      assert(d<=speed+1e-10)
      if(stopped) assert.equal(d,0)
      if(d<speed-1e-10) stopped=true
    }
    count++
  }
}
for(const side of ['in','out']) {
  assert.deepEqual(graft(cell,side,180,9,3),graft(cell,side,180,9,3))
  assert.equal(graft(cell,side,180,9,4).nearDay,null)
  assert.equal(graft(cell,side,180,9,1).nearDay, side==='in'?26:30)
  assert.equal(graft(cell,side,500,2,3).nearDay,null)
}
assert.deepEqual(graft(cell,'in',180,9,1).fibers,graft(cell,'out',180,9,1).fibers)

// Change the target only and test an exact crossing inside a daily step.
// Endpoints are >8 µm away. A vertex-only calculation misses the encounter.
const reference=graft(cell,'in',300,18,16)
const index=7, day=reference.path[index][0]
const previous=reference.path[index-1].slice(1)
const next=reference.path[index].slice(1)
const [x,y,z]=midpoint(previous,next)
const stub=(t,a,b)=>[t,a,b,0.4,0.4]
const custom=(segment)=>({radius:8,segments:[segment,stub(4,[reference.path.at(-1)[1],500,500],[0,500,500])]})
const horizontal=stub(3,[x,y-50,z],[x,y+50,z])
const hit=graft(custom(horizontal),'in',300,18,16)
assert(hit.closest[day-1]>8)
assert(hit.closest[day]<1e-9)
assert.equal(hit.nearDay,day)
assert.deepEqual(hit.path,reference.path)
const point=graft(custom(stub(4,[x,y,z],[x,y,z])),'in',300,18,16)
assert(point.closest[day]<1e-9)
const oldAxon=graft(custom(stub(2,[x,y,z],[x,y,z])),'in',300,18,16)
assert.equal(oldAxon.nearDay,null)
const start=reference.path[0].slice(1)
const atEight=start.map((n,j)=> j===1?n+8:n)
const edge=graft(custom(stub(3,atEight,atEight)),'in',300,18,16)
assert.equal(edge.nearDay,reference.path[0][0])
console.log('OK ·',count,'assays, SWC parsing, chronology, geometric intersections, threshold and deterministic replay')
