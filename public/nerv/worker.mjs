import {tasks} from './worker-core.mjs'
const job=tasks()
self.onmessage=({data})=>{
 try{
   const payload=job(data)
   let transfers=payload.tr?Object.values(payload.tr).filter(ArrayBuffer.isView).map(a=>a.buffer):[]
   self.postMessage({seq:data.seq,payload},transfers)
 } catch(e){self.postMessage({seq:data.seq,error:String(e?.stack||e)})}
}
