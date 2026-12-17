import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const root=path.dirname(fileURLToPath(import.meta.url))
const web=fs.existsSync(path.join(root,'build/array.mjs'))?path.join(root,'build'):path.resolve(root,'../../public/assets/retina-design/v1')
const A=await import(pathToFileURL(path.join(web,'array.mjs')))
const {compensate}=await import(pathToFileURL(path.join(web,'drive.mjs')))
const data=name=>fs.readFileSync(path.join(web,'data',name))
const input=name=>fs.readFileSync(path.join(root,'work',name))
const {spec,cases}=JSON.parse(data('index.json')),clips=JSON.parse(input('manifest.json')).filter(r=>r.kind==='video')
const stride=A.N**2*3,selected=process.argv.slice(2)
for(const d of spec.designs){
 if(selected.length&&!selected.includes(d.id))continue
 const b=data(d.id+'-47.bin'),m=cases.find(r=>r.id===d.id&&r.D===47)
 const op=A.create(d,m,b.buffer.slice(b.byteOffset,b.byteOffset+b.length))
 const rows=['id,clip,score,raw,meanAbsoluteOpticalError,clipFraction,absCurrent_uA']
 const raw=fs.readFileSync(path.join(root,'results','scenes-'+d.id+'-47.csv'),'utf8').split('\n').map(s=>s.split(','))
 for(const q of clips){
  op.clear()
  const data=input(q.id+'.rgb')
  let err=0,clip=0,score=0,cc=0
  for(let i=0;i<q.frames;i++){
   const src=A.luminance(data.subarray(i*stride,(i+1)*stride),3), opt=compensate(src)
   let e=0,c=0
   for(let k=0;k<src.length;k++){e+=opt[k]-src[k];c+=opt[k]===0||opt[k]===1?1:0}
   err+=Math.abs(e)/src.length/q.frames
   clip+=c/src.length/q.frames
   const response=op.frame(opt)
   score+=A.report(src,response.output).score/q.frames
   cc+=response.info.abs/q.frames
  }
  rows.push([d.id,q.id,score,raw.find(r=>r[2]===q.id)[5],err,clip,cc].join(','))
 }
 fs.writeFileSync(path.join(root,'results','drive-'+d.id+'.csv'),rows.join('\n')+'\n')
 console.log(d.id,'complete',new Date().toISOString())
}
