// Export only our simulation inputs and local initiation times to the Python harness.
// Each count comes from an individual probe placement at one receptive center.
import {buildPopulation, DURATION, KINDS, stimulus, train, VERSION} from '../public/nerv/population.mjs'
import {strict as assert} from 'node:assert'

const seed = 42
const p = buildPopulation({seed})
const fs = 5000
const protocols = [
  ['rest', 0, 0, 0, [['Silence', 0, 6000]]],
  ['pressure', .5, .10, 0, [['Loading', 250, 550], ['Hold', 1500, 3500], ['Release', 4300, 4700]]],
  ['tap', .5, .10, 0, [['Tap 1', 360, 560]]],
  ['flutter', .5, .10, 30, [['30 Hz', 1500, 3500]]],
  ['vibration', .5, .10, 225, [['225 Hz', 1500, 3500]]],
  // Symmetric half/double checks. No output of either model is used to set a weight.
  ['pressure', .25, .05, 0, [['Hold 0.25 mm', 1500, 3500]]],
  ['pressure', 1, .20, 0, [['Hold 1 mm', 1500, 3500]]],
  ['flutter', .5, .10, 30, [['30 Hz 12.5 µm', 1500, 3500]], .1],
  ['flutter', .5, .10, 30, [['30 Hz 50 µm', 1500, 3500]], .4],
  ['vibration', .5, .10, 225, [['225 Hz 12.5 µm', 1500, 3500]], .1],
  ['vibration', .5, .10, 225, [['225 Hz 50 µm', 1500, 3500]], .4]
]
const names = ['FA-I','SA-I','FA-II']
const sets = Object.fromEntries(names.map(k=>[k,[]]))
for(let id=0;id<p.wristN;id++){
  const label=KINDS[p.kind[id]].code
  if(p.nerve[id]===0&&p.region[id]===0&&p.digit[id]===2&&sets[label])sets[label].push(id)
}
for(const k of names)assert(sets[k].length>0)
const trials=[]
for(const [scenario,depth,force,freq,windows,texture=.2] of protocols) {
  const opts={scenario,digit:2,surface:'palmar',depth,force,freq,texture,temperature:37,trial:0}
  // The displacement is independent of x,y and therefore identical for all placements.
  const samples=Array.from({length:Math.round(DURATION*fs/1000)},(_,i)=>stimulus(i*1000/fs,opts))
  const trace=samples.map(x=>x.depth)
  const forceTrace=samples.map(x=>x.force)
  const events={}
  for(const k of names){
    events[k]=sets[k].map(id=>Array.from(train(p,id,{...opts,x:p.rx[id],y:p.ry[id]})))
  }
  trials.push({opts,windows,trace,forceTrace,events})
}
process.stdout.write(JSON.stringify({seed,version:VERSION,fs,duration:DURATION,trials}))
