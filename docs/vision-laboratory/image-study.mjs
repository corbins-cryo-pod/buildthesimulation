// Evaluate all built-in stills at the same scale, framing, exposure and neural settings.
// The sensor score uses projected cone centers. It is not an image-recognition metric.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import sharp from 'sharp'
import '../../public/assets/vision-lab/v1/common/eye.js'
import '../../public/assets/vision-lab/v1/phys/engine.js'
import '../../public/assets/vision-lab/v1/phys/relay.js'
import fields from '../../public/assets/vision-lab/v1/fields/fields.js'
const root=new URL('../../public/assets/vision-lab/v1/',import.meta.url)
const read=path=>readFileSync(new URL(path,root))
const {file,chunks}=JSON.parse(read('data/manifest.json')).graph
const graph=JSON.parse(gunzipSync(Buffer.concat(Array.from({length:chunks},(_,i)=>read('data/'+file+'-'+i+'.bin')))))
const P=globalThis.PathLab,z=P.graph(graph)
const cases=[null,...JSON.parse(read('stimuli/manifest.json')).filter(s=>s.kind==='image')]
let out=[]
for(const s of cases){
 const cfg={...P.defaults,stim:s?'photo':'F'}
 if(s)cfg.photo=await sharp(read('stimuli/'+s.src)).resize(270,160,{fit:'cover',position:'centre'}).ensureAlpha().raw().toBuffer()
 const src=P.stimulus(cfg)
 const sample=(x,y)=>Math.max(0,Math.min(1,.5+.5*cfg.contrast*src(x-310,y)))
 const {trial}=P.solve(graph,cfg)
 const output={id:s?s.id:'letter-F',spikes:trial.stats.spikeCount,active_axons:z.G.filter(i=>trial.spikes[i].length).length,
   source_vs_paired_counts_r:P.score(z,cfg,trial)?.toFixed(6)}
 // Only the optical aperture weights are used here. These depend on the input and
 // the placement and have no dependence on a neural population or cable table.
 for(const mode of ['argus','prima']){
   const geometry=fields.solve({cells:[]},{...fields.defaults(mode),sample,pattern:'image'})
   for(const c of geometry.contacts.filter(c=>c.gain>0)){
     output[mode+'_gain_x'+c.x.toFixed(0)+'_y'+c.y.toFixed(2)]=c.gain.toFixed(6)
   }
 }
 if(!out.length)out.push(Object.keys(output))
 if(out[0].length!==Object.keys(output).length)throw Error('Unexpected aperture count')
 out.push(Object.values(output))
 console.log(output.id,output.source_vs_paired_counts_r)
}
writeFileSync(new URL('image-study.csv',import.meta.url),out.map(row=>row.join(',')).join('\n')+'\n')
