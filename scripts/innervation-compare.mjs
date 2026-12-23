// Run with Node 22+. No browser or training step. Workers only split by seed.
import {readFileSync,writeFileSync} from 'node:fs'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {simulate} from '../src/lib/innervation/array-run.js'
import {electrical,graph,exclusions} from '../src/lib/innervation/array-signal.js'
const paired=[
 ['D30',false,600],['D30',true,500],['D30',true,500,.12],
 ['wall',false,600],['shelf',true,500]
]
const variants=[
 ['D30',false,400],['D30',true,400],['D30',true,500,0,2],['D30',true,500,.12,2],
 ['wall',true,500],['flare',true,500],['shallow',true,500],
 ['shelf',true,500,0,2],['shallow',true,500,0,2]
]
function study(seed){
 const nerve=JSON.parse(readFileSync(new URL('../public/innervation/nerve.json',import.meta.url)))
 const rows=[],sample=seed<700000?'initial':'repeat'
 for(const [key,compact,span,alignment=0,flow=1] of sample==='initial'?[...paired,...variants]:paired){
  const r=simulate(nerve,key,{seed,compact,span,alignment,flow,centered:false,taper:true})
  const A=r.cfg.out,L=(r.cfg.lengths||r.host.lengths).slice().sort((a,b)=>a-b)
  // Stimulation is a readout here. Pair both geometries on identical growth.
  for(const centered of [false,true]){
   if(centered){
    r.cfg.centered=true;r.pulse.fill(0);r.series=[];electrical(r);graph(r)
   }
   const q=r.series[90],loss=exclusions(r.n,A,q)
   if(Object.values(loss).some(n=>n<0)||Object.values(loss).reduce((a,b)=>a+b)!==r.n)throw Error('Unbalanced losses')
   rows.push({sample,seed,side:A?'A':'B',key,layout:compact?'compact':'prior',
    depth_um:A?span:compact?2000:3000,pad:centered?'centered':'offset',alignment,flow,
    median_um:Math.round((L[L.length/2-1]+L[L.length/2])/2),max_um:Math.round(L.at(-1)),
    seeded:r.n,alive21:r.series[21].alive,...q,shared:loss.shared,drive_fail:loss.drive,
    host_admissions:A?'':r.host.admitted.length})
  }
 }
 return rows
}
if(!isMainThread)parentPort.postMessage(study(workerData))
else{
 const jobs=[621907,621908,621909,621910,621911,728010,728011,728012,728013,728014]
 const results=[]
 async function work(){
  while(jobs.length){
   const seed=jobs.shift()
   const rows=await new Promise((ok,fail)=>{
    const w=new Worker(new URL(import.meta.url),{workerData:seed})
    w.on('message',ok);w.on('error',fail)
    w.on('exit',code=>{if(code)fail(new Error('Worker exit '+code))})
   })
   results.push(...rows);console.log(seed,rows.length)
  }
 }
 await Promise.all(Array.from({length:4},work))
 results.sort((a,b)=>a.seed-b.seed)
 const lines=[Object.keys(results[0]).join(','),...results.map(r=>Object.values(r).join(','))]
 writeFileSync(new URL('../src/lib/innervation/compact-trials.csv',import.meta.url),lines.join('\n')+'\n')
}
