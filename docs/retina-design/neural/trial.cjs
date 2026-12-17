// Replay a computed polarization history in the unmodified Vision Laboratory.
// JSON requests on stdin name a short-lived data block of Float32 mV.
// Paths and hashes are checked by run.py. Node >=20.
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const {gunzipSync} = require('node:zlib')
const {createInterface} = require('node:readline')
const asset = file => path.resolve(process.argv[2],file)
const loaded = require(asset('phys/engine.js'))
const E = globalThis.VisionPhys || loaded
const {file,chunks} = JSON.parse(fs.readFileSync(asset('data/manifest.json'))).graph
const {cells,edges} = JSON.parse(gunzipSync(Buffer.concat(
  Array.from({length:chunks},(_,i)=>fs.readFileSync(asset('data/'+file+'-'+i+'.bin'))))))
const axons=cells.filter(c=>/^(on|off)(G|P)$/.test(c.type)).sort((a,b)=>a.x-b.x)
const send=value=>console.log(JSON.stringify(value))
const rnd=(v,n=5)=>Number(v.toFixed(n))
const countDelta=(a,b)=>a.filter((v,i)=>v!==b[i]).length

function calculate(cmd) {
  const n=cells.length, data=cmd.path?fs.readFileSync(cmd.path):null
  const F=data?new Float32Array(data.buffer,data.byteOffset,data.byteLength/4):null
  const knots=new Map(cmd.ticks.map((tick,i)=>[tick,i]))
  const s = E.pulse({
    mode:'design',model:'16 passive modes',duration:cmd.end,breakpoints:cmd.breaks,
    options:{mode:'design'},frame(t){
      const tick=Math.round(t*80), k=knots.get(tick)
      if(k==null||Math.abs(t-tick/80)>1e-8)throw Error('Unexpected pulse knot at '+t)
      return F ? F.subarray(n*k,n*k+n) : new Float32Array(n)
    }
  })
  if((F&&F.length!==cmd.ticks.length*n)||s.samples.length!==knots.size+1) throw Error('Pulse dimensions')
  function solve(pathway,dt) {
    const trial=E.create(cells,edges,{implant:{...s,pathway},dt})
    const rows=[], counts=[], st=trial.stats
    let first=Infinity, last=0, e=0, timing=0, error=0, sx=0, sy=0
    for(const [idx,c] of axons.entries()) {
      const a=trial.spikes[c.id]
      counts.push(a.length)
      if(!a.length)continue
      const row=[idx]
      for(const tm of a){
        const t=tm-E.onset
        if(!Number.isFinite(t)||t<0)throw Error('Unexpected spike time')
        first=Math.min(first,t)
        last=Math.max(last,t)
        row.push(Math.round(t*100))
        // A frame index bins output, without assuming which flash caused it.
        const k=Math.floor(t/40)
        if(k<cmd.centers.length) {
          const x=c.x-310-cmd.centers[k], y=c.y
          sx+=x
          sy+=y
          error+=x*x+y*y
          timing++
        }
        e++
      }
      rows.push(row)
    }
    if(e!==st.spikeCount||e!==st.on+st.off)throw Error('Spike total mismatch')
    return {rows, counts, summary:{spikes:e,active:rows.length,clipped:st.implant.limited,
      first:e?rnd(first,4):null,last:e?rnd(last,4):null, byType:st.byType,
      inWindow:timing, rmsOffset:timing?rnd(Math.sqrt(error/timing),3):null,
      meanX:timing?rnd(sx/timing,3):null, meanY:timing?rnd(sy/timing,3):null}}
  }
  const output={summary:{},events:{},peak:rnd(s.peakAbs,6),tail:rnd(s.tailAbs,8),knots:s.samples.length}
  const runs={}
  for(const p of cmd.paths){
    const r=runs[p]=solve(p,cmd.dt)
    output.summary[p]=r.summary
    output.events[p]=r.rows
  }
  const a=runs.all
  if(a&&runs.network&&runs.direct) {
    output.nonadditive=countDelta(a.counts,runs.network.counts.map((v,i)=>v+runs.direct.counts[i]))
    output.withoutDirect=countDelta(a.counts,runs.network.counts)
  }
  if(a&&cmd.refine){
    const b=solve('all',cmd.dt/2)
    output.refinement={dt:cmd.dt/2,spikes:b.summary.spikes,active:b.summary.active,
      changed:countDelta(a.counts,b.counts)}
  }
  return output
}
send({axons:axons.map(c=>[c.id,rnd(c.x-310,4),c.y,c.type])})
createInterface({input:process.stdin}).on('line',line=>{
  const cmd=JSON.parse(line)
  send(calculate(cmd))
})
