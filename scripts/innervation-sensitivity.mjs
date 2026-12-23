// Run from the repository root with Node 22+. No changes to the growth model.
import {readFileSync, writeFileSync} from 'node:fs'
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads'
import assert from 'node:assert/strict'
import {simulate} from '../src/lib/innervation/array-run.js'
import {hash, stream} from '../src/lib/innervation/array-geometry.js'
import {PROFILE_COUNT} from '../src/lib/innervation/array-host.js'
import {graph} from '../src/lib/innervation/array-signal.js'

const arms = [['D30',false], ['D30',true], ['D30',true,.12], ['wall',false], ['shelf',true]]
function run(seed) {
  const nerve = JSON.parse(readFileSync('public/innervation/nerve.json'))
  const rows = []
  for (const [key,compact,alignment=0] of arms) {
    const r = simulate(nerve,key,{seed, compact, alignment, span:compact?500:600, centered:compact})
    const base = r.series.map(row=>({...row}))
    const draws = r.host.contacts.map(e=>{
      // Replay the pair-specific delay and uniform draw from array-host.js.
      const rng = stream(hash((e.i*PROFILE_COUNT+e.j)^seed^0x2ceeaf))
      assert.equal(e.ready, e.day+14+Math.floor(rng()*15))
      const u = rng()
      assert.equal(e.assigned, u<r.opt.conversion)
      return u
    })
    let linked = 0
    for (const p of [0,.05,.1,.25,.5,1]) {
      r.host.contacts.forEach((e,k)=>{ e.assigned = draws[k]<p; delete e.copy })
      r.series = []
      graph(r)
      const q = r.series[90]
      if(p===.25) assert.deepEqual(r.series,base)
      assert.equal(q.alive,base[90].alive)
      assert.equal(q.near,base[90].near)
      assert.ok(q.linked>=linked && q.isolated<=q.unique && q.unique<=q.linked)
      linked = q.linked
      if(!p) assert.equal(q.linked,0)
      // A day-90 edge ready by day 76 persists throughout. If state 6 holds
      // every day, this must be the sole edge on both ends on every day.
      let sustained = 0, fixed = 0, late = 0, competition = 0, drive = 0
      for (const e of r.host.contacts) {
        if(!e.assigned || e.ready>90 || r.death[e.i]<=90) continue
        const k = e.i*91
        if(r.state[k+90]!==6) continue
        if(e.ready>76){ late++; continue }
        // With the final edge already present, a loss of uniqueness means
        // another edge existed. Copy status is fixed for a given pair.
        const states = r.state.subarray(k+76,k+91)
        if(states.includes(4)){ competition++; continue }
        if(states.includes(5)){ drive++; continue }
        assert.ok(states.every(s=>s===6))
        sustained++
        if(r.pulse.subarray(k+76,k+91).every(x=>x===r.pulse[k+90])) fixed++
      }
      assert.equal(late+competition+drive+sustained,q.isolated)
      assert.ok(fixed<=sustained && sustained<=r.series[76].isolated)
      rows.push({seed,side:r.cfg.out?'A':'B',layout:compact?'compact':'prior',key,alignment,
        pad:compact?'centered':'offset',p,seeded:r.n,...Object.fromEntries(
          [7,21,45,60,76].map(d=>['alive'+d,r.series[d].alive])), ...q,
        isolated76:r.series[76].isolated,late_link:late,prior_competition:competition,
        prior_drive_only:drive,sustained76_90:sustained,same_min_pulse76_90:fixed})
    }
  }
  return rows
}
if (!isMainThread) parentPort.postMessage(run(workerData))
else {
  const jobs = [621907,621908,621909,621910,621911,728010,728011,728012,728013,728014]
  const rows = []
  async function work(){
    while(jobs.length){
      const seed = jobs.shift()
      const batch = await new Promise((resolve,reject)=>{
        const worker = new Worker(new URL(import.meta.url),{workerData:seed})
        worker.on('error',reject)
        worker.on('message',resolve)
        worker.on('exit',code=>{if(code)reject(new Error('Worker exit '+code))})
      })
      rows.push(...batch)
      console.log(seed,batch.length)
    }
  }
  await Promise.all(Array.from({length:3},work))
  rows.sort((a,b)=>a.seed-b.seed)
  assert.equal(rows.length,300)
  const lines = [Object.keys(rows[0]).join(','), ...rows.map(r=>Object.values(r).join(','))]
  writeFileSync('public/innervation/paired-sensitivity.csv',lines.join('\n')+'\n')
}
