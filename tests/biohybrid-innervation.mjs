import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sprout,emission,through,dist,local} from '../src/lib/innervation/growth.js'
import {parseSWC,graft} from '../src/lib/innervation/graft.js'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const asset=file=>JSON.parse(read('public/innervation/'+file+'.json'))
const out=asset('out'),incoming=asset('inbound')
const count=(a,x)=>a.filter(y=>y>=x).length
test('All 80,960 well statuses reproduce survival and endpoint counts',()=>{
 for(const d of Object.values(out.designs)){
  assert.equal(d.map.stage.length,10000)
  for(let t=0;t<=90;t++){
   assert.equal(d.alive[t],d.map.death.filter(day=>day>t).length)
   assert.equal(d.outlet[t],d.map.exit.filter((e,j)=>e<=t&&d.map.death[j]>t).length)
  }
  for(const [i,k] of ['alive','outlet','adjusted','peer','robust_peer'].entries())assert.equal(count(d.map.stage,i+1),d.summary[k])
 }
 for(const d of Object.values(incoming.designs)){
  assert.equal(d.states.length,10240)
  for(let t=0;t<=90;t++)assert.equal(d.alive[t],d.dead.filter(day=>day>t).length)
  for(const [n,k] of [[1,'alive'],[4,'viable'],[5,'ready'],[6,'transmit'],[8,'paired'],[9,'contained']])assert.equal(count(d.states,n),d.fixed[k])
 }
})
test('All recorded outlets meet their new extension, all losses end their trajectory',()=>{
 for(const d of Object.values(out.designs))for(const c of d.cells){
  const q=emission(c),ax=sprout(c,c.exit).branches.find(b=>b.kind==='axon')
  assert.ok(dist(ax.p.at(-1),q[0].slice(1))<.02)
  assert.equal(through(q,c.exit-.01).length,0)
  assert.equal(through(q,c.exit).length,1)
  if(c.death!=null)assert.equal(sprout(c,c.death),null)
  assert.equal(c.death==null,!!c.pulse)
 }
})
test('Host approach follows the sampled receiver side and cannot precede onset',()=>{
 for(const c of incoming.cells){
  const h=c.host
  assert.equal(through(h.track,h.start-.01).length,0)
  assert.ok(dist(local(c,through(h.track,90).at(-1)),h.terminal)<.02)
  if(c.death!=null){assert.equal(sprout(c,c.death),null);assert.equal(h.assigned,false)}
  assert.equal(c.stage,incoming.designs[c.design].states[c.well-1])
 }
})
test('Atlas geometry has real dendrites. New growth can hit or miss in either direction',()=>{
 const cell=parseSWC(read('public/models/cortex/human-eap/571654895.swc'))
 assert.equal(cell.segments.length,18588)
 assert.equal(cell.radius,8.1922)
 for(const id of ['out','in']){
  const {closest,nearDay}=graft(cell,id,180,9,1)
  assert.equal(nearDay,id==='out'?30:26)
  assert.equal(closest.length,91)
  assert.equal(graft(cell,id,180,9,4).nearDay,null)
  assert.equal(graft(cell,id,500,2,1).nearDay,null)
 }
})
test('The registered inlet count is anatomical context, not host admission',()=>{
 assert.equal(asset('nerve').fascicles.length,12)
 assert.equal(asset('registration').guides.filter(g=>g.centerRegion!==0).length,105)
 assert.equal(incoming.guides.length,160);assert.equal(incoming.sources.length,213)
 for(const lib of ['growth','graft'])assert.equal(read('src/lib/innervation/'+lib+'.js'),read('public/innervation/'+lib+'.js'))
})
