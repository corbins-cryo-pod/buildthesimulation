// Run the canonical trial engine on a single 3 s input. Extend only buffer
// timing and knot limits. Stop counting at the final frame boundary.
'use strict'
const path = require('node:path')
const fs = require('node:fs')
const {gunzipSync} = require('node:zlib')
const {createHash} = require('node:crypto')
const [folder,request,result]=process.argv.slice(2)
const read=file=>fs.readFileSync(path.join(folder,file))
const {file,chunks}=JSON.parse(read('data/manifest.json')).graph
const graph=JSON.parse(gunzipSync(Buffer.concat(Array.from({length:chunks},(_,i)=>read('data/'+file+'-'+i+'.bin')))))
const e=read('phys/engine.js')
if(createHash('sha256').update(e).digest('hex')!=='97c784aba739b82bd3b4665cd259f98dbbcdddf95938e2579cf14f5c78f179f1')throw Error('Recheck the archived engine version')
let src=e.toString()
for(const [from,to] of [
  ['const duration=1200','const duration=3200'],
  ['onset=120, offset=880','onset=120, offset=3160'],
  ['S.duration>300','S.duration>3000'],
  ['sorted.length>500','sorted.length>5800'],
  ['p.samples.length>501','p.samples.length>5801']
]){
  if(src.split(from).length!==2)throw Error('Trial duration mismatch')
  src=src.replace(from,to)
}
// Run a local, hash-checked copy in this Node process. No browser source changes.
const E=require('node:vm').runInThisContext('(function(){const module={exports:{}};\n'+src+'\nreturn module.exports;})()')
const cmd=JSON.parse(fs.readFileSync(request))
const bin=fs.readFileSync(cmd.file)
const raw=new Float32Array(bin.buffer,bin.byteOffset,bin.byteLength/4)
const n=graph.cells.length,m=cmd.ids.length
if(raw.length!==cmd.ticks.length*m)throw Error('Invalid drive size')
const ix=new Map(cmd.ticks.map((v,k)=>[v,k]))
const buf=new Float32Array(n)
const drive=E.pulse({
  mode:'camera',duration:3000,breakpoints:cmd.breaks,frame(t){
    const q=Math.round(t*80),i=ix.get(q)
    if(i==null||Math.abs(q/80-t)>1e-7)throw Error('Pulse time mismatch')
    for(let j=0;j<m;j++)buf[cmd.ids[j]]=raw[i*m+j]
    return buf
  }
})
if(drive.times.length!==cmd.ticks.length+1)throw Error('Invalid knot count')
const trial=E.create(graph.cells,graph.edges,{implant:drive,dt:cmd.dt})
const axons=graph.cells.filter(c=>/^(on|off)(G|P)$/.test(c.type)).sort((a,b)=>a.x-b.x)
const segments=Array.from({length:75},()=>[0,0,0])
const events=[]
let omitted=0
for(const [i,c] of axons.entries()){
  let prev=-1
  const row=[i]
  for(const t of trial.spikes[c.id]){
    const tm=t-E.onset
    if(tm<0)throw Error('Unexpected spontaneous spike')
    if(tm>=3000){omitted++;continue}
    const k=Math.floor(tm/40)
    const tick=Math.min(Math.round(tm*100),4000*(k+1)-1)
    row.push(tick)
    segments[k][c.type.startsWith('on')?0:1]++
    if(k!==prev)segments[k][2]++
    prev=k
  }
  if(row.length>1)events.push(row)
}
const out={dt:cmd.dt,events,segments,clipped:drive.limited,peak:drive.peakAbs,
  tail:drive.tailAbs,knots:drive.times.length,spikes:trial.stats.spikeCount-omitted,
  active:events.length,omitted}
if(out.spikes!==segments.reduce((s,x)=>s+x[0]+x[1],0))throw Error('Inconsistent spike counts')
fs.writeFileSync(result,JSON.stringify(out)+'\n')
console.log(cmd.id,out.dt,out.spikes,out.active,out.clipped,out.peak,omitted)
