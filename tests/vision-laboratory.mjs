// Run with node --test tests/vision-laboratory.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync as read, statSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import '../public/assets/vision-lab/v1/common/eye.js'
import '../public/assets/vision-lab/v1/phys/engine.js'
import '../public/assets/vision-lab/v1/phys/relay.js'
import fields from '../public/assets/vision-lab/v1/fields/fields.js'
const root=new URL('../public/assets/vision-lab/v1/',import.meta.url)
const local=s=>new URL(s,root)
const meta=JSON.parse(read(local('data/manifest.json')))
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
function unpack(key){
 const {file,bytes,chunks,codec}=meta[key]
 const packed=Buffer.concat(Array.from({length:chunks},(_,i)=>read(local('data/'+file+'-'+i+'.bin'))))
 assert.equal(bytes,packed.length);assert.ok(file.endsWith(digest(packed).slice(0,10)))
 const content=gunzipSync(packed)
 return codec==='json'?JSON.parse(content):content
}
const graph=unpack('graph'),axons=unpack('axons')
const {PathLab:P,VisionPhys:V}=globalThis
const z=P.graph(graph)
test('Vision Laboratory · graph and lossless anatomy retain their addresses',()=>{
 assert.equal(graph.cells.length,9939);assert.equal(graph.edges.length,34502)
 assert.equal(z.G.length,1448);assert.equal(z.P.length,3768)
 assert.equal(z.cones.length,641)
 assert.deepEqual(z.from(366).find(e=>e.route.at(-1)===5233).route,[366,5232,5233])
 for(const i of z.G){assert.ok(axons[i].tip.every(Number.isFinite));assert.ok(z.rows[i].list.length)}
 const data=unpack('mesh'),n=data.length/20
 assert.equal(n,1204411)
 let id=0
 for(let j=0;j<n;j++){
   const next=(id+data[j]+256*data[n+j])%65536
   assert.ok(next>=id&&next<graph.cells.length);id=next
 }
 assert.ok(unpack('arc').length>0)
 assert.equal(Object.keys(unpack('scan').events).length,1448)
 assert.equal(Object.keys(unpack('wide').events).length,1448)
})
test('Vision Laboratory · reference specimens and original derived recording summaries',()=>{
 const s=unpack('tracings')
 assert.equal(Object.keys(s.files).length,84)
 assert.equal(s.recordings.units.length,30)
 for(let u of s.recordings.units){
  assert.equal(u.rates.length,200);assert.equal(u.sem.length,200)
  assert.ok(u.sem.every(v=>Number.isFinite(v)&&v>=0))
  assert.equal(u.spikesMs,undefined)
 }
})
test('Vision Laboratory · gallery media, licenses and video timing',()=>{
 const rows=JSON.parse(read(local('stimuli/manifest.json')))
 assert.equal(new Set(rows.map(r=>r.id)).size,50)
 assert.equal(rows.filter(r=>r.kind==='video').length,14)
 for(const item of rows){
  assert.ok(item.credit&&item.source&&item.license)
  for(const href of [item.thumb,item.src,...(item.kind==='video'?[item.webm]:[])])assert.ok(statSync(local('stimuli/'+href)).size>0)
 }
 for(const [index,n] of [27,30,22].entries()){
  const s={stim:'video',video:{frames:Array(n),fps:25,openEnd:index<2,carry:index>0}}
  const [start,stop]=P.windowFor(s)
  assert.equal(stop-start,40*n);assert.equal(P.frameIndex(s,stop-.001),n-1)
  assert.ok(P.visible(s,start));assert.ok(!P.visible(s,stop))
 }
})
test('Vision Laboratory · existing letter and reversal reference trials retain all spike counts',()=>{
 for(let [stim,n] of [['F',45837],['reverse',2832]]){
  const {trial}=P.solve(graph,{stim})
  assert.equal(trial.stats.spikeCount,n)
  assert.equal(z.G.reduce((a,i)=>a+trial.spikes[i].length,0),n)
  const neurons=graph.cells.map(c=>!['muller','rpe'].includes(c.type))
  assert.ok(trial.voltages.every((v,i)=>neurons[i%graph.cells.length]?Number.isFinite(v):Number.isNaN(v)))
 }
})
test('Vision Laboratory · finite fields, true image overlap and the passive PRIMA handoff',()=>{
 const packed=Buffer.concat([0,1,2,3,4].map(i=>read(local('fields/table.bin.'+i))))
 assert.equal(digest(packed),'3ff50636e0b46ed572d66ff50276bfeb8caa09dc70e0d0ed60b0c7c4690e808a')
 assert.deepEqual(fields.install(gunzipSync(packed)),{count:110922,n:3166})
 for(const mode of ['argus','supra','prima','hybrid','opto']){
  const s=fields.solve(graph,{...fields.defaults(mode),pattern:'image',sample:()=>1},axons)
  assert.ok(s.frame(s.peak).every(Number.isFinite))
  assert.equal(s.base.valid.reduce((a,b)=>a+b,0),4933)
  if(mode==='opto')assert.equal(s.contacts.length,0)
  else assert.equal(s.contacts.filter(c=>c.gain>0).length,mode==='prima'?11:1)
 }
 const s=fields.solve(graph,fields.defaults('prima'),axons)
 const pulse=V.pulse(s)
 const result=V.create(graph.cells,graph.edges,{implant:pulse})
 assert.equal(result.stats.spikeCount,393)
 assert.equal(z.G.filter(i=>result.spikes[i].length).length,333)
 assert.equal(result.stats.implant.limited,1)
})
