import * as A from './array.mjs'
import {readFileSync as read} from 'node:fs'
const load=s=>read(new URL('data/'+s,import.meta.url))
const {cases,spec}=JSON.parse(load('index.json'))
let seed=23,random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
let report=[]
for(const m of cases){
 const d=spec.designs.find(d=>d.id===m.id)
 const b=load(m.id+'-'+m.D+'.bin')
 let t=performance.now()
 const op=A.create(d,m,b.buffer.slice(b.byteOffset,b.byteOffset+b.length))
 const spent=Math.round(performance.now()-t)
 const v=Float32Array.from({length:A.N**2},(_,i)=>.42+.27*Math.cos(2*Math.PI*(i%A.N)/29)+.3*random())
 t=performance.now()
 let r
 for(let i=0;i<5;i++)r=op.frame(v)
 const cost=(performance.now()-t)/5
 let err=[],ref=[]
 for(let j=0;j<96;j++){
  let x=random()*240|0,y=random()*240|0
  const v=A.direct(op.sites,op.t.b,r.current,x,y)
  err.push(Math.abs(v-r.output[y*240+x]))
  ref.push(v)
 }
 const l2=a=>Math.sqrt(a.reduce((s,e)=>s+e*e,0)/a.length)
 const entry=[m.id,m.D,l2(err),l2(ref),l2(err)/l2(ref),Math.max(...err)]
 report.push(entry)
 console.error(...entry.map(v=>typeof v==='string'?v:Number(v.toPrecision(4))),'ms',spent,Math.round(cost))
}
console.log('id,D,rmse_mV,rms_mV,relative,max_mV\n'+report.map(r=>r.join(',')).join('\n'))
