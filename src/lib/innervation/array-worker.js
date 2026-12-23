import {simulate} from './array-run.js'
self.onmessage=({data:{nerve,key,opt}})=>{
 try{
  const run=simulate(nerve,key,opt,progress=>self.postMessage({progress}))
  const buffers=[...Object.values(run),...Object.values(run.host),...Object.values(run.cfg)].filter(ArrayBuffer.isView).map(v=>v.buffer)
  self.postMessage({run},buffers)
 }catch(e){self.postMessage({error:e.message})}
}
