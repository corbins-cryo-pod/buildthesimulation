import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import * as A from '../public/assets/retina-design/v1/array.mjs'
import {compare} from '../public/assets/retina-design/v1/choice.mjs'
import {compensate} from '../public/assets/retina-design/v1/drive.mjs'

const root=new URL('../public/assets/retina-design/v1/',import.meta.url)
const docs=new URL('../docs/retina-design/',import.meta.url)
const read=(f,base=root)=>readFileSync(new URL(f,base))
const json=(...a)=>JSON.parse(read(...a))
const sha=b=>createHash('sha256').update(b).digest('hex')
const model=json('data/index.json'),summary=json('data/results.json')
const close=(v,x,tol=1e-7)=>assert.ok(Math.abs(v-x)<tol, v+' vs '+x)
const bytes=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length)
const {spec,cases}=model

test('Photovoltaic study · mask addresses, search, mesh files and 252 transient traces',()=>{
 assert.deepEqual(spec,json('spec.json',docs))
 assert.deepEqual(spec.designs.at(-1),json('results/selection.json',docs))
 assert.equal(summary.search.length,307)
 assert.equal(summary.search.filter(d=>d[2]).length,232)
 assert.equal(cases.length,28)
 assert.equal(spec.designs.reduce((s,d)=>s+A.lattice(d).length,0),26245)
 for(const d of spec.designs)for(const D of spec.gaps){
  const m=cases.find(v=>v.id===d.id&&v.D===D)
  const name='data/'+m.id+'-'+m.D
  assert.equal(A.lattice(d).length,m.n)
  assert.ok(m.kcl<1e-10&&m.access>0)
  const main=read(name+'.bin'),section=read(name+'-section.bin')
  assert.equal(sha(main),m.digest)
  assert.equal(sha(section),m.section)
  assert.equal(section.length,m.x*m.z*6)
  const table=A.decode(bytes(main),m)
  for(const v of Object.values(table))assert.ok(v.every(Number.isFinite))
  close(table.b[0],m.response,1e-4)
  close(1/m.C,1/m.Ca+1/m.Cr)
  const cycles=json(name+'-trace.json')
  assert.equal(cycles.length,3)
  for(const group of cycles){
   assert.deepEqual(group.map(e=>e.index),[1,2,18])
   close(group[1].initial,group[0].next)
   for(const tr of group){
    assert.equal(tr.currentTrace.length,402)
    assert.ok(tr.currentTrace[98]>0&&tr.currentTrace[99]<0)
    assert.ok(tr.top>tr.next&&tr.next>0)
    close(tr.charge,tr.mean*9.8)
    close(tr.charge,(tr.top-tr.initial)*m.C*.001,2e-6)
    close(tr.storedTrace[98],tr.storedTrace[99],1e-6)
    close(tr.storedTrace.at(-1),tr.next,1e-6)
   }
  }
 }
})

test('Photovoltaic study · dark control, recovery, optical budget and direct field',()=>{
 const blank=new Float32Array(A.N**2),white=blank.map(()=>1)
 const image=blank.map((_,i)=>.44+.39*Math.cos(i%A.N/7.5))
 const sum=x=>x.reduce((v,t)=>v+t,0)
 const boosted=compensate(image)
 close(sum(image)/image.length,sum(boosted)/image.length,1e-6)
 assert.ok(boosted.every(v=>v>=0&&v<=1))
 assert.deepEqual(compensate(blank),blank)
 assert.deepEqual(compensate(white),white)
 for(const id of ['S28','F100']){
  const d=spec.designs.find(d=>d.id===id),m=cases.find(m=>m.id===id&&m.D===47)
  const op=A.create(d,m,bytes(read('data/'+id+'-47.bin')))
  assert.ok(op.frame(blank).output.every(v=>v===0))
  const nominal=op.frame(image)
  let ref=0,error=0
  for(const j of [18,62,90,121,185,210])for(const i of [23,86,95,123,146,177,209]){
   const val=A.direct(op.sites,op.t.b,nominal.current,i,j)
   ref+=val**2
   error+=(val-nominal.output[j*A.N+i])**2
  }
  assert.ok(Math.sqrt(error/ref)<.03)
  assert.ok(op.frame(blank).info.charge<0)
  op.clear()
  assert.equal(op.frame(blank).info.charge,0)
  const matched=op.frame(white,2,7.5,image)
  close(matched.info.light,nominal.info.light,1e-6)
  assert.equal(matched.info.shortfall,false)
  assert.equal(op.frame(blank,2,7.5,image).info.shortfall,true)
 }
})

test('Photovoltaic study · objective sensitivity and complete motion results',()=>{
 const all=new Float32Array(bytes(read('data/frame-scores.bin')))
 assert.equal(all.length,29400*2)
 const rank=(...args)=>compare(model,all,...args)
 const gs=rank('grating')
 assert.equal(gs[0].id,'S28')
 assert.equal(rank('grating',1,0)[0].id,'P30')
 assert.equal(rank('grating',1,.5,true)[0].id,'P30')
 assert.equal(rank('movie')[0].id,'P30')
 for(const row of gs)close(row.combined,model.summary.find(s=>s.id===row.id).robust)
 for(const row of rank('movie',1,.5,true)){
  const raw=gunzipSync(read('results/frames-'+row.id+'.csv.gz',docs))
  assert.equal(raw.toString().trim().split('\n').length,4345)
  for(const [i,D] of spec.gaps.entries()){
   const stored=summary.media.find(q=>q.D===D&&q.id===row.id)
   close(row.scores[i],stored.movie,1e-6)
   assert.equal(Object.keys(stored.clips).length,14)
   if(D===47)close(summary.drives.find(v=>v.id===row.id).raw,stored.movie)
  }
 }
 assert.equal(summary.tests.reduce((s,r)=>s+Number(r.first),0),32)
 for(const name of ['decoder','comparison','scenes','field-video-check','paired','drive','tolerance','gratings']){
  const file='results/'+name+'.csv'
  assert.equal(sha(read(file)),sha(read(file,docs)))
 }
})

test('Photovoltaic study · camera, cell identities and withheld frame predictions agree',()=>{
 const film=json('neural/film.json')
 const decoder=json('data/decoder.json')
 const cells=json('neural/study.json').axons
 assert.equal(new Set(cells.map(c=>c[0])).size,1448)
 assert.equal(film.terminal.length,1718)
 assert.equal(film.movies.length,9)
 assert.equal(decoder.cases.length,9)
 for(const m of film.movies){
  const run=json('neural/'+m.id+'-film.json')
  assert.equal(run.events.length,m.active)
  assert.equal(run.events.reduce((s,r)=>s+r.length-1,0),m.spikes)
  assert.equal(read('neural/'+m.id+'-voltage.bin').length,75*1718*2)
  assert.equal(read('neural/'+m.id+'-approach.mp4').toString('ascii',4,8),'ftyp')
  for(const [idx,...times] of run.events){
   assert.ok(cells[idx])
   assert.ok(times.every((v,i)=>v>=0&&v<300000&&(!i||v>=times[i-1])))
  }
  const result=decoder.cases.find(d=>d.id===m.id)
  assert.equal(result.frames.length,75)
  assert.ok(result.frames.every(f=>f.length===60&&f.every(Number.isFinite)))
  assert.equal(result.spikes,m.spikes)
  if(m.spikes===0)assert.deepEqual(result.frames,decoder.baseline)
  if(m.mode==='matched')close(m.dose,film.movies.find(v=>v.id===m.design).dose,1e-6)
 }
})

test('Photovoltaic study · held-out scenes, optical shortfall and decoded events',()=>{
 const checks=json('data/transfer.json')
 const local='results/transfer/'
 assert.deepEqual(checks,json(local+'transfer.json',docs))
 assert.deepEqual(checks.map(s=>s.scene),['clockwork','kitten','rush-hour'])
 for(const row of checks){
  const run=json(local+'P40-'+row.scene+'-film.json',docs)
  const raw=read(local+row.scene+'-field.csv',docs).toString().trim().split('\n')
  const fields=raw.shift().split(',')
  const frames=raw.map(v=>Object.fromEntries(v.split(',').map((c,i)=>[fields[i],c])))
  assert.equal(frames.length,75)
  assert.equal(row.active,run.events.length)
  assert.equal(row.spikes,run.events.reduce((n,r)=>n+r.length-1,0))
  assert.equal(row.shortfall_frames,frames.filter(f=>+f.clipped).length)
  assert.ok(row.test_detail<0&&row.cells_at_bound===0)
  assert.equal(run.meta.sites,2465)
  assert.equal(run.refine.dt,.25)
  for(const f of frames){
   assert.ok(+f.peak_mW_mm2<=2&&+f.peak_mW_mm2>=0)
   if(+f.clipped)assert.ok(+f.mean_input_mW_mm2<+f.linear_input_mW_mm2)
   else close(+f.mean_input_mW_mm2,+f.linear_input_mW_mm2)
  }
 }
 assert.equal(read('results/decoder-sensitivity.csv',docs).toString().trim().split('\n').length,244)
 for(const file of ['Retina-Design-Trials.mp4','Retina-Decoder-Test.mp4']){
  const movie=read(file)
  assert.equal(movie.toString('ascii',4,8),'ftyp')
  assert.ok(movie.length>1e6&&movie.length<25e6)
 }
})
