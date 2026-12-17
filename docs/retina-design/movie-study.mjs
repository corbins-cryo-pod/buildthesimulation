// Deterministic study. Reads RGB sequences from clips.py. No browser rendering.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {gzipSync} from 'node:zlib'
const root=path.dirname(fileURLToPath(import.meta.url))
const web=fs.existsSync(path.join(root,'build/array.mjs'))?path.join(root,'build'):path.resolve(root,'../../public/assets/retina-design/v1')
const A=await import(pathToFileURL(path.join(web,'array.mjs')))
const data=name=>fs.readFileSync(path.join(web,'data',name))
const input=name=>fs.readFileSync(path.join(root,'work',name))
const {spec,cases}=JSON.parse(data('index.json')), clips=JSON.parse(input('manifest.json'))
const keys=['score','corr','mean','rms','lo','hi','imax','charge','light']
const selected=process.argv.slice(2), report=[], stride=A.N**2*3
const csv=r=>Object.values(r).map(x=>typeof x==='number'?Number(x.toPrecision(7)):x).join(',')
const save=(name,rows,gz=false)=>{
 const s=Object.keys(rows[0]).join(',')+'\n'+rows.map(csv).join('\n')+'\n'
 fs.writeFileSync(path.join(root,'results',name),gz?gzipSync(s,{level:9}):s)
}
for(const d of spec.designs) {
 if(selected.length&&!selected.includes(d.id)) continue
 let frames=[]
 for(const D of [47,70,37,57]){
  const b=data(d.id+'-'+D+'.bin'),m=cases.find(r=>r.id===d.id&&r.D===D)
  const op=A.create(d,m,b.buffer.slice(b.byteOffset,b.byteOffset+b.length))
  const group=[]
  for(const clip of clips){
   const inp=input(clip.id+'.rgb'), q={design:d.id,gap:D,stimulus:clip.id,kind:clip.kind,n:clip.frames}
   op.clear()
   for(const k of keys)q[k]=0
   for(let i=0;i<clip.frames;i++){
    const src=A.luminance(inp.subarray(i*stride,(i+1)*stride),3)
    const {info}=op.frame(src)
    const item={design:d.id,gap:D,stimulus:clip.id,frame:i}
    for(const k of keys){
      if(!Number.isFinite(info[k]))throw Error('Nonfinite '+k)
      q[k]+=info[k]/clip.frames;item[k]=info[k]
    }
    frames.push(item)
   }
   group.push(q)
  }
  save('scenes-'+d.id+'-'+D+'.csv',group)
  const v=group.filter(s=>s.kind==='video')
  console.log(new Date().toISOString(),d.id,D,'video',v.reduce((a,b)=>a+b.score/v.length,0).toFixed(4),'total',frames.length)
 }
 save('frames-'+d.id+'.csv.gz',frames,true)
}
