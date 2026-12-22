import {graft} from './graft.js'

// Keep morphology sweeps off the animation thread. Both sides use each seed once.
self.onmessage=({data:{cell,gap,rate}})=>{
 for(let seed=1;seed<=32;seed++){
  const results=['out','in'].map(id=>{
   const trial=graft(cell,id,gap,rate,seed)
   return [trial.nearDay,trial.closest[90]]
  })
  self.postMessage({seed,results})
 }
}
