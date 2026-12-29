import test from 'node:test'
import assert from 'node:assert/strict'
import {buildPopulation,section,insideBundle,internodeAt,obliqueSection,KINDS} from '../public/nerv/population.mjs'
import {hitTube,volumeCamera,localBlock,hitCell,localSegments,pathLimits} from '../public/nerv/volume.mjs'

const simple={style:'block',plane:0,half:0,slope:0,low:-12,high:12,cx:0,cy:0,rx:7,ry:5,xmin:-1e9,xmax:1e9}
const style={style:'block',index:0,anchor:0,scale:'whole',depth:0,thick:20,tilt:0,radius:65,shift:0,cells:true}
const close=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,a+' differs from '+b)

test('A finite shaft keeps its end faces and longitudinal chords',()=>{
  close(hitTube([0,0,25],[0,0,-1],0,0,2,simple),25)
  close(hitTube([1,0,-28],[0,0,1],0,0,2,simple),16)
  close(hitTube([10,1,-6],[-1,0,0],0,0,2,simple),10-Math.sqrt(3))
  assert.equal(hitTube([10,1,-15],[-1,0,0],0,0,2,simple),Infinity)
  const long={...simple,style:'long',xmin:-1,xmax:1}
  close(hitTube([10,0,6],[-1,0,0],0,0,2,long),9)
  assert.equal(hitTube([1.1,0,25],[0,0,-1],0,0,2,long),Infinity)
})

test('Oblique slab intersections from both directions use axial thickness',()=>{
  const slab={...simple,style:'slab',half:1.5,plane:7,slope:.55}
  for(const x of [-2,-.5,0,1,1.99]){
    const above=hitTube([x,0,25],[0,0,-1],0,0,2,slab)
    const below=hitTube([x,0,-25],[0,0,1],0,0,2,slab)
    close(25-above,7+x*.55+1.5)
    close(-25+below,7+x*.55-1.5)
    close(50-below-above,3)
  }
})

test('Orthographic projection and pointer ray agree through orbit, pan and zoom',()=>{
  for(const yaw of [0,.25,-Math.PI*.5,1.9,4.1])for(const pitch of [-1.44,.19,0,1.41]) {
    const cam=volumeCamera(simple,721,390,{yaw,pitch,zoom:2.8,panX:-33,panY:15})
    const point=[2,-1,-4.9]
    const ray=cam.ray(...cam.project(...point))
    const d=ray.map((x,j)=>x-point[j])
    for(let j=0;j<3;j++)close(d[j],Math.hypot(...d)*cam.n[j])
    close(Math.hypot(...cam.n),1)
    assert.ok(Number.isFinite(hitTube(ray,cam.n.map(x=>-x),2,-1,.3,simple)))
  }
})

test('Rotated cell ellipsoids and Remak tubes can be probed through the same plane',()=>{
  const cell={x:0,y:0,z:-6,rx:2,ry:1,rz:3,angle:Math.PI*.5}
  close(hitCell([0,0,10],[0,0,-1],cell,simple),13)
  close(hitCell([10,0,-6],[-1,0,0],cell,simple),9)
  close(hitCell([0,10,-6],[0,-1,0],cell,simple),8)
  assert.equal(hitCell([1.7,0,10],[0,0,-1],cell,simple),Infinity)
  close(hitCell([0,0,10],[0,0,-1],{...cell,isTube:true},simple),10)
})

test('Real median population, class filter, Remak isolation and longitudinal subsets preserve every ID',()=>{
  const p=buildPopulation(),s=section(p,'median')
  const block=localBlock(s,style)
  assert.equal(block.rows.length,s.n)
  assert.equal(block.cells.length,s.cells.length)
  assert.equal(block.shells.length,s.bundles.length)
  const mask=s.f.map(f=>+(f===0))
  const retained=localBlock(s,{...style,filtered:true},mask)
  const group=localBlock(s,{...style,scale:'bundle'})
  const bundle=group.shells[0]
  assert.equal(group.rows.length,bundle.n)
  for(const i of group.rows)assert.ok(insideBundle(bundle,s.x[i],s.y[i]))
  assert.ok(retained.rows.every(i=>s.f[i]===0))
  const anchor=s.remak.findIndex(k=>k>=0)
  const tied=localBlock(s,{...style,scale:'single',anchor})
  assert.ok(tied.rows.length>1)
  assert.ok(tied.rows.every(i=>s.remak[i]===s.remak[anchor]))
  assert.ok(tied.cells.some(c=>c.occupancy===tied.rows.length))
  const strip=localBlock(s,{...style,style:'long',thick:4,anchor})
  for(let i=0;i<s.n;i++)assert.equal(strip.visible[i],+(Math.abs(s.x[i]-s.x[anchor])<=2+s.r[i]))
})

test('The longitudinal nodal gap stays aligned after an oblique cut for both propagation directions',()=>{
  const p=buildPopulation(),s=obliqueSection(p,section(p,'ulnar'),{depth:56,tilt:-.24})
  for(const group of ['sensory','motor']){
    const i=s.ids.findIndex((id,i)=>KINDS[p.kind[id]].group===group&&s.r[i]>s.inner[i])
    assert.ok(i>=0)
    const q=internodeAt(p,s,i,0)
    const dir=group==='motor'?-1:1
    const center=s.axial[i]+dir*(q.start-q.distance*1000)
    const a=localBlock(s,{...style,style:'long',thick:1,anchor:i,scale:'single',depth:center})
    const segments=localSegments(p,s,i,a)
    assert.deepEqual(segments.map(x=>x.domain),['Internode','MYSA','Node','MYSA','Internode'])
    close(segments[2].high-segments[2].low,1)
    close(segments[2].low+.5,center)
    close(segments[2].radius,Math.min(s.inner[i],.33*s.r[i]))
    close(segments[1].high-segments[1].low,3)
    close(segments[3].high-segments[3].low,3)
    close(segments[0].low,a.low)
    close(segments.at(-1).high,a.high)
  }
})

test('Terminal fibers and picking stop at the registered signal origin',()=>{
  const p=buildPopulation(),s=section(p,'tips2')
  const bounds=pathLimits(p,s)
  const i=s.branch.findIndex(b=>b===0)
  close(bounds.lo[i],-350,1e-3)
  const j=s.branch.findIndex(b=>b===1)
  close(bounds.hi[j],3770,1e-3)
  const block=localBlock(s,{...style,anchor:i,style:'long',depth:-650,thick:2,scale:'single'},null,bounds)
  assert.equal(block.rows.length,0)
  const start=[0,0,-1000]
  const ray=[0,0,1]
  const model={...simple,endpoints:bounds,low:-720}
  close(hitTube(start,ray,0,0,.8,model,i),650,1e-3)
})
