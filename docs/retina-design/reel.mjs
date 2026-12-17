// Render the material for the comparison reel using exactly the browser engine.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const root=path.dirname(fileURLToPath(import.meta.url))
const web=fs.existsSync(path.join(root,'build/array.mjs'))?path.join(root,'build'):path.resolve(root,'../../public/assets/retina-design/v1')
const A=await import(pathToFileURL(path.join(web,'array.mjs')))
const data=name=>fs.readFileSync(path.join(web,'data',name))
const input=name=>fs.readFileSync(path.join(root,'work',name))
const {spec,cases}=JSON.parse(data('index.json'))
const list=['approach','clockwork','train','kitten','rush-hour']
const design=['F100','P30','S28']
const stride=A.N*A.N*3, limit=9
const ops=design.map(id=>{
 const b=data(id+'-47.bin')
 return A.create(spec.designs.find(d=>d.id===id),cases.find(c=>c.id===id&&c.D===47),b.buffer.slice(b.byteOffset,b.byteOffset+b.length))
})
const gradient=new Float32Array(512)
for(let i=0;i<512;i++)gradient[i]=(i/511*2-1)*limit
fs.writeFileSync(path.join(root,'work/key.rgba'),A.paint(gradient,new Uint8ClampedArray(512*4),limit))
for(let name of list){
 const f=fs.openSync(path.join(root,'work/'+name+'.reel'),'w'),inp=input(name+'.rgb')
 const rows=[]
 for(let op of ops) op.clear()
 for(let i=0;i<Math.min(75,inp.length/stride);i++){
  const rgb=inp.subarray(i*stride,(i+1)*stride), light=A.luminance(rgb,3), row=[]
  fs.writeSync(f,rgb)
  for(const op of ops){
   const r=op.frame(light)
   fs.writeSync(f,A.paint(r.output,new Uint8ClampedArray(A.N*A.N*4),limit))
   row.push(r.info)
  }
  rows.push(row)
 }
 fs.closeSync(f)
 fs.writeFileSync(path.join(root,'work/'+name+'.json'),JSON.stringify(rows))
 console.log(name,'ready',rows.length)
}
