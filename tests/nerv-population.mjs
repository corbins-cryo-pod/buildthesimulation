/**
 * node --test tests/nerv-population.mjs
 * NERV_FULL=1 performs slower exhaustive geometry/topology checks at every section.
 * NERV_MILLION=1 also runs a separate single-million-profile engineering load.
 */
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {buildPopulation,section,trial,train,stimulus,path,describe,soma,counts,delayMs,samplePair,
  obliqueSection,intersectPolyline,bundlePoint,insideBundle,internodeAt,lowerBound,endings,
  DURATION,ROOTS,SECTIONS,KINDS} from '../public/nerv/population.mjs'
const approx=(x,y,eps=1e-5)=>assert.ok(Math.abs(x-y)<eps,x+' vs '+y)
const p=buildPopulation(),w=section(p,'wrist'),tr=trial(p,w)
const idWith=(n,code)=>p.nerve.findIndex((nerve,i)=>n===nerve&&KINDS[p.kind[i]].code===code)
const rootOf=id=>ROOTS[p.root[id]]
function eventSet(t,i){return t.times.slice(t.index[i],t.index[i+1])}
function selectCount(a,predicate) { let c=0; for(let j=0;j<a.length;j++) if(predicate(a[j],j))c++;return c }
function recount(s) {
  let total=0
  // Reconstruction from endpoints of a folded or straight tube, independent of section counters.
  const ids=new Set()
  for(let i=0;i<s.n;i++){
    const a=intersectPolyline([[s.x[i],s.y[i],-100],[s.x[i],s.y[i],0],[s.x[i],s.y[i],100]])
    assert.equal(a.length,1)
    assert.equal(a[0].indeterminate,undefined)
    const [x,y]=a[0].point
    assert.ok(insideBundle(s.bundles[s.f[i]],x,y))
    total+=a.length;ids.add(s.ids[i])
  }
  return [total,ids.size]
}
function clearances(s) {
  // Independent broad-phase hash. Every pair of touching circles would share
  // a one-cell neighborhood at this pitch, larger than the maximum diameter.
  const bins=new Map(),pitch=22
  let clearance=Infinity
  for(let i=0;i<s.n;i++) {
    const x=s.x[i],y=s.y[i],r=s.r[i]
    assert.ok(r>0 && r<=pitch/2 && s.inner[i]<=r && s.inner[i]>0)
    const a=Math.floor(x/pitch),b=Math.floor(y/pitch)
    const key=a+b*10000
    for(let q=key-10000;q<=key+10000;q+=10000)for(let z=q-1;z<=q+1;z++) {
      const others=bins.get(z)
      if(others)for(const j of others) clearance=Math.min(clearance,Math.hypot(x-s.x[j],y-s.y[j])-s.r[j]-r)
    }
    if(!bins.has(key)) bins.set(key,[])
    bins.get(key).push(i)
  }
  assert.ok(clearance>=-.003,s.key+' · interprofile clearance '+clearance)
  return clearance
}
test('Default axon counts and group conservation across distal and proximal levels',()=>{
  assert.equal(p.n,425409+35027+30700)
  assert.equal(w.n,99083)
  const k=counts(p,w,tr)
  assert.equal(k.profiles,k.parents)
  assert.equal(k.motor,1700)
  assert.equal(k.sensory+k.motor+k.sympathetic+k.unknown,k.parents)
  assert.equal(selectCount(w.ids,id=>p.nerve[id]===0),42811)
  assert.equal(selectCount(w.ids,id=>p.nerve[id]===1),26610)
  assert.equal(selectCount(w.ids,id=>p.nerve[id]===2&&p.internode[id]),6495)
  assert.equal(selectCount(w.ids,id=>p.kind[id]<4),17000)
  assert.equal(selectCount(p.internode.subarray(p.palmarStart,p.palmarStart+2657),v=>v===0),2037)
  assert.equal(selectCount(w.ids,id=>p.region[id]===4),0)
  assert.equal(selectCount(p.kind,(k,id)=>KINDS[k].group==='motor'&&rootOf(id)==='C7'),8467)
  assert.equal(k.events,tr.times.length)
  assert.equal(k.active,new Set(w.ids.filter((_,i)=>tr.index[i+1]>tr.index[i])).size)
  assert.ok(k.active>0&&k.active<k.parents)
})
test('Persistent identities and common geometry across wrist composite and single-nerve cuts',()=>{
  const m=section(p,'median'),part=w.parts.find(x=>x.key==='median')
  assert.deepEqual(recount(w),[w.n,w.n])
  for(let j=0;j<m.n;j++){
    const i=part.start+j
    assert.equal(w.ids[i],m.ids[j])
    approx(w.x[i],m.x[j]+part.x,.002);approx(w.y[i],m.y[j]+part.y,.002)
    assert.equal(m.delay[j],w.delay[i])
  }
  for(const b of w.bundles) {
    const point=bundlePoint(b,1.2,.88)
    assert.ok(insideBundle(b,point.x,point.y))
  }
  const gap=clearances(w)
  assert.ok(gap>0)
  const remak=w.cells.find(c=>c.type==='Remak Schwann cell'&&c.occupancy>2)
  const members=w.ids.filter((_,i)=>w.remak[i]===remak.profile)
  assert.equal(members.length,remak.occupancy)
  assert.equal(new Set(members).size,members.length)
  assert.ok(members.every(id=>p.internode[id]===0))
  const idx=w.ids.indexOf(members[1])
  assert.equal(internodeAt(p,w,idx).cell,remak.id)
  assert.ok(w.cells.some(c=>c.type==='Vasa nervorum'))
  assert.ok(w.cells.some(c=>c.type==='Capillary'))
  const a=w.ids.indexOf(p.fa)
  const node=internodeAt(p,w,a)
  assert.equal(internodeAt(p,w,a,p.internode[p.fa]*1.01).node,node.node+1)
})
test('Distal arbor profile multiplicity retains a single parent index and event key',()=>{
  const tips=section(p,'tips2'),ii=tips.ids.findIndex(id=>p.ends[id]===3&&p.kind[id]<2)
  assert.ok(ii>=0)
  const id=tips.ids[ii],t=trial(p,tips),q=counts(p,tips,t,0,DURATION,[ii,ii+1,ii+2])
  assert.deepEqual([...tips.ids.slice(ii,ii+3)],[id,id,id])
  assert.deepEqual([...tips.branch.slice(ii,ii+3)],[0,1,2])
  assert.deepEqual([q.parents,q.axons,q.profiles],[1,1,3])
  assert.equal(endings(p,id).length,3)
  assert.equal(q.uniqueEvents,train(p,id).length)
  const summary=counts(p,tips,t)
  assert.deepEqual(recount(tips),[summary.profiles,summary.parents])
  assert.ok(summary.profiles>summary.parents)
  assert.ok(summary.events>=summary.uniqueEvents)
  clearances(tips)
})
test('Pseudounipolar, motor, sympathetic and unresolved paths have appropriate origins',()=>{
  const [little]=samplePair(p,5),radial=idWith(2,'HA')
  const motorId=idWith(1,'α'),sweat=idWith(0,'SS'),fore=idWith(7,'α')
  for(const id of [p.fa,p.sa,little,radial,motorId,sweat,fore,idWith(1,'U')]){
    assert.ok(id>=0)
    const d=describe(p,id),way=path(p,id),keys=way.map(v=>v.key)
    assert.ok(way.every(({key})=>SECTIONS[key]))
    for(let i=1;i<way.length;i++){
      assert.ok(way[i].delay>=way[i-1].delay,keys.join(' → '))
      assert.ok(way[i].distance>=way[i-1].distance)
    }
    if(d.group==='motor'||d.group==='sympathetic'){
      assert.equal(soma(p,id),null)
      assert.equal(keys.some(k=>k.startsWith('drg')),false)
      assert.equal(keys.some(k=>k.startsWith('ventral')),d.group==='motor')
    }else assert.ok(keys.includes('drg'+rootOf(id)))
    if(id===fore)assert.ok(keys.includes('armMedian')&&!keys.includes('median'))
    if(id===little)assert.ok(keys.includes('ulnar')&&!keys.includes('median'))
    if(id===radial)assert.ok(keys.includes('radial')&&!keys.includes('median'))
    if(id===sweat)assert.equal(d.origin,'Sympathetic chain')
  }
})
test('Ganglion soma, dorsal and ventral crossings and timings remain linked to one neuron',()=>{
  const id=p.fa,level=rootOf(id),cell=soma(p,id)
  const drg=section(p,'drg'+level,{z:cell.z,thickness:5})
  const found=drg.somas.find(c=>c.id===id)
  assert.equal(cell.id,id)
  assert.ok(found)
  approx(found.r,cell.r)
  assert.equal(drg.ids[found.profile],id)
  assert.ok(drg.cells.some(c=>c.type==='Satellite glial cell'&&c.parent===id))
  const t=trial(p,drg),i=w.ids.indexOf(id),j=drg.ids.indexOf(id)
  const here=eventSet(tr,i),there=eventSet(t,j)
  assert.deepEqual(here.length,there.length)
  for(let k=0;k<here.length;k++)approx(there[k]-here[k],(drg.distance[j]-w.distance[i])/p.velocity[id],.001)
  assert.ok(drg.ids.every(j=>!['motor','sympathetic'].includes(KINDS[p.kind[j]].group)))
  assert.ok(section(p,'ventral'+level).ids.every(j=>KINDS[p.kind[j]].group==='motor'))
})
test('Exact event conservation across display rates, jitter, dropping frames and replay',()=>{
  assert.equal(delayMs(600,60),10)
  const x=Float32Array.from({length:200},(_,j)=>5*j+10)
  for(const fps of [30,60,120,240])for(const speed of [1,.1,.01,.001]){
    let t=0,previous=0,n=0
    const copy=[]
    while(t<=1010) {
      t+=1000/fps*speed*((++n)%11===0?7:1)
      const next=lowerBound(x,previous,x.length,t)
      for(let j=previous;j<next;j++)copy.push(x[j])
      previous=next
    }
    assert.deepEqual(copy,[...x])
  }
  const fake={index:Uint32Array.of(0,200),times:x,duration:1010}
  const v=counts(p,{ids:[p.fa],key:'median',n:1},fake,10,15)
  assert.equal(v.events,1)
})
test('Oblique sweep preserves IDs, changes latency with direction and counts a fold twice',()=>{
  const q=intersectPolyline([[5,0,-1],[5,0,0],[5,0,1],[7,0,-1]])
  assert.deepEqual(q.map(v=>v.point),[[5,0,0],[6,0,0]])
  assert.deepEqual(q.map(v=>v.direction),[1,-1])
  assert.deepEqual(intersectPolyline([[0,0,1],[1,0,0],[2,0,1]]),[])
  assert.equal(intersectPolyline([[0,0,1],[1,0,0],[2,0,0],[3,0,-1]])[0].indeterminate,true)
  const s=section(p,'median'),tilt=.19,offset=15
  const ob=obliqueSection(p,s,{tilt,depth:offset})
  for(let i=0;i<s.n;i+=41) {
    const path=[[s.x[i],s.y[i],-800],[s.x[i],s.y[i],800]]
    const h=intersectPolyline(path,[-Math.sin(tilt),0,Math.cos(tilt)],offset*Math.cos(tilt))
    assert.equal(h.length,1)
    approx(h[0].point[2],ob.axial[i],.0001)
    assert.equal(ob.ids[i],s.ids[i])
    const sign=['motor','sympathetic'].includes(KINDS[p.kind[s.ids[i]]].group)?-1:1
    approx(sign*(ob.distance[i]-s.distance[i]),ob.axial[i]/1000,.0001)
  }
})
test('Task controls cause physiological, trial-dependent spike changes without a render loop',()=>{
  const first=train(p,p.fa),other=train(p,p.sa)
  assert.deepEqual(first,train(p,p.fa))
  assert.notDeepEqual(first,train(p,p.fa,{trial:1}))
  assert.notDeepEqual(first,other)
  assert.equal(train(p,p.fa,{scenario:'rest'}).length,0)
  assert.equal(train(p,p.fa,{digit:5}).length,0)
  assert.equal(train(p,p.fa,{force:0}).length,0)
  assert.ok(first.filter(t=>t>2500&&t<2820).length>6)
  assert.equal(train(p,p.fa,{slip:0}).filter(t=>t>2500&&t<2820).length,0)
  const hold=q=>q.filter(t=>t>1350&&t<2300).length
  assert.ok(hold(first)<2&&hold(other)>5)
  assert.ok(stimulus(2650).slip>.9)
  assert.ok(stimulus(5200).force===0)
  for(const scenario of ['edge','tap','pressure','warm','cool','stretch','flutter','vibration','grip']){
    const t=train(p,p.fa,{scenario})
    assert.ok(t.length>0)
    for(let i=1;i<t.length;i++) assert.ok(t[i]-t[i-1]>=2.49)
  }
  assert.ok(train(p,idWith(0,'C-W'),{scenario:'warm'}).length>=train(p,idWith(0,'C-W'),{scenario:'cool'}).length)
  assert.equal(train(p,idWith(0,'U')).length,0)
  const tCold=trial(p,{n:1,ids:[p.fa],delay:[10]},{temperature:27})
  approx(tCold.delays[0],13)
  assert.deepEqual(tCold.times,Float32Array.from(first,x=>x+13))
})
if(process.env.NERV_FULL==='1') test('Every station and every parent route, including the alternate population and variant',()=>{
  const total={}
  for(const key of Object.keys(SECTIONS)) {
    const s=section(p,key)
    const [n,parents]=recount(s)
    assert.equal(n,s.n)
    assert.ok(parents>0)
    clearances(s)
    total[key]=s.n
  }
  for(const root of ROOTS) {
    assert.equal(total['drg'+root],total['dorsal'+root])
    assert.equal(total['mixed'+root],total['dorsal'+root]+total['ventral'+root])
  }
  for(let i=0;i<p.n;i++){
    const v=path(p,i)
    for(let j=1;j<v.length;j++)if(v[j].delay<v[j-1].delay)assert.fail('Delayed route out of order at parent '+i)
  }
  assert.equal(total.medial+total.lateral+total.posterior,p.n)
  assert.equal(total.upper+total.middle+total.lower,p.n)
  assert.equal(total.deepUlnar+total.superficialUlnar,total.ulnar)
  assert.equal(total.branchRadial1+total.branchRadial2+total.branchRadial3,total.radial)
  const alternative=buildPopulation({scenario:'limb',variant:'communication'})
  assert.equal(alternative.n,380700)
  assert.ok(alternative.cross.some(v=>v===1))
  assert.deepEqual(alternative.kind.subarray(0,p.wristN),p.kind.subarray(0,p.wristN))
  console.log('All stations passed',total)
})
if(process.env.NERV_MILLION==='1') test('Million-profile capacity run, deliberately separate from all anatomical planes',()=>{
  const start=performance.now(),big=buildPopulation({scenario:'capacity'})
  const built=performance.now(),s=section(big,'capacity'),packed=performance.now()
  const t=trial(big,s)
  const q=counts(big,s,t)
  assert.equal(q.parents,1000000)
  assert.equal(q.profiles,1000000)
  assert.ok(q.active>0&&q.events>=q.active)
  const end=performance.now()
  console.log('Capacity only',q,{generation_ms:built-start,packing_ms:packed-built,trial_ms:end-packed,peak_rss_KiB:process.resourceUsage().maxRSS})
})
