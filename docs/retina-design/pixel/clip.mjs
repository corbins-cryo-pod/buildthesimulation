// Use the same sampled irradiances and registration as the interactive player.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const web=fs.existsSync(path.join(root,'build/array.mjs'))?path.join(root,'build'):path.resolve(root,'../../public/assets/retina-design/v1')
const A=await import(pathToFileURL(path.join(web,'array.mjs')))
const [id,clip,D,mode,limit,encoder,peak]=process.argv.slice(2)
const levels=peak?.split(',').map(Number)
const data=file=>fs.readFileSync(path.join(web,'data',file))
const {spec,cases}=JSON.parse(data('index.json'))
const d=spec.designs.find(x=>x.id===id)
const m=cases.find(x=>x.id===id&&x.D===Number(D))
const sites=A.lattice(d)
const b=data(id+'-'+D+'.bin')
const op=A.create(d,m,b.buffer.slice(b.byteOffset,b.byteOffset+b.length))
const rgb=fs.readFileSync(path.join(root,'work',clip+'.rgb'))
const n=Math.min(+limit,rgb.length/(A.N*A.N*3))
let bank, field
if(mode==='contrasts'){
 const u=fs.readFileSync(0)
 bank=new Float32Array(u.buffer,u.byteOffset,u.byteLength/4)
 if(bank.length!==n*sites.length)throw Error('Wrong current count')
 field=A.operator(sites,op.t.b)
}
const result=[]
for(let t=0;t<n;t++){
 const stride=A.N*A.N*3
 const im=A.luminance(rgb.subarray(t*stride,(t+1)*stride),3)
 const raw=encoder==='binary'?im.slice():im
 if(encoder==='binary'){
  for(let i=0;i<im.length;i++)im[i]=im[i]>=1/3?1:0
 }
 const x=op.frame(im,levels?.[t]??spec.peak)
 if(mode==='sample'){
  result.push(Buffer.from(new Float32Array(x.g).buffer))
 }else{
  const currents=bank.subarray(t*sites.length,(t+1)*sites.length)
  const y=field.apply(currents)
  const q=A.report(im,y)
  const extra={}
  if(encoder==='binary'){
   const r1=A.report(raw,x.output),r2=A.report(raw,y)
   Object.assign(extra,{web_original_score:r1.score,coupled_original_score:r2.score,
                 web_original_corr:r1.corr,coupled_original_corr:r2.corr})
  }
  let norm=0,dev=0,sq=0,diff=0
  for(let j=0;j<y.length;j++){
   norm+=x.output[j]**2
   dev+=(y[j]-x.output[j])**2
  }
  for(let j=0;j<currents.length;j++){
   sq+=x.current[j]**2
   diff+=(currents[j]-x.current[j])**2
  }
  result.push({id,clip,D:+D,frame:t,web_score:x.info.score,coupled_score:q.score,
               web_corr:x.info.corr,coupled_corr:q.corr,web_peak_mV:x.info.hi,
               coupled_peak_mV:q.hi,field_delta_L2:Math.sqrt(dev/norm),
               current_delta_L2:Math.sqrt(diff/sq),...extra})
 }
}
process.stdout.write(mode==='sample'?Buffer.concat(result):JSON.stringify(result))
