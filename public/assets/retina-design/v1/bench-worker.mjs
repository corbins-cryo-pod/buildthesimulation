import {luminance,create,report} from './array.mjs'
import {compensate} from './drive.mjs'
let batch=[]
self.onmessage=e=>{
 try{
  const args=e.data
  if(args.start){
   batch=args.start.map(({d,m,buf})=>create(d,m,buf))
   self.postMessage({ready:true})
  } else {
   const input=luminance(args.data)
   const drive=args.encoding==='contrast'?compensate(input):['binary','matched'].includes(args.encoding)?Float32Array.from(input,x=>x>=1/3?1:0):input
   const results=batch.map((op,i)=>{
    const projected=i===1&&args.firstOnly?input:drive
    const {output,info}=op.frame(projected,args.level,args.blur,projected!==input&&args.encoding==='matched'?input:null)
    if(projected!==input)Object.assign(info,report(input,output))
    return {info,output:output.slice()}
   })
   self.postMessage({frame:args.frame,results},results.map(r=>r.output.buffer))
  }
 }catch(e){self.postMessage({error:String(e)})}
}
