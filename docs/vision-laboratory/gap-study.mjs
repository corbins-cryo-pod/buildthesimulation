// One-factor computational sensitivity experiment. This is not a device calibration.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import '../../public/assets/vision-lab/v1/phys/engine.js'
import fields from '../../public/assets/vision-lab/v1/fields/fields.js'
const root=new URL('../../public/assets/vision-lab/v1/',import.meta.url)
const read=path=>readFileSync(new URL(path,root))
const meta=JSON.parse(read('data/manifest.json'))
function unpack(k){
 const {chunks,file}=meta[k]
 const bytes=Array.from({length:chunks},(_,i)=>read('data/'+file+'-'+i+'.bin'))
 return JSON.parse(gunzipSync(Buffer.concat(bytes)))
}
const graph=unpack('graph'),axons=unpack('axons')
fields.install(gunzipSync(Buffer.concat([0,1,2,3,4].map(i=>read('fields/table.bin.'+i)))))
const cases={prima:[20,30,40,50,60,80,100],argus:[10,20,30,40,60,80,100],supra:[150,200,250,300,350,400,450]}
const ids=graph.cells.filter(c=>/^(on|off)(G|P)$/.test(c.type)).map(c=>c.id)
const rows=['model,gap_um,pathway,clipped_cells,active_axons,spikes,on_spikes,off_spikes,active_axon_jaccard_vs_default,axons_with_count_change_vs_default,axons_with_any_time_change_vs_default']
function run(mode,gap){
 const solver=fields.solve(graph,{...fields.defaults(mode),gap,pattern:'single'},axons)
 const impulse=globalThis.VisionPhys.pulse(solver)
 const {stats,spikes}=globalThis.VisionPhys.create(graph.cells,graph.edges,{implant:impulse,dt:1,mode:'day',surround:1,inhibition:1})
 return {stats,events:ids.map(i=>spikes[i]),active:new Set(ids.filter(i=>spikes[i].length))}
}
for(const [mode,gaps]of Object.entries(cases)){
 const base=fields.defaults(mode).gap,ref=run(mode,base)
 for(const gap of gaps){
    const {active,events,stats}=gap===base?ref:run(mode,gap)
    const union=new Set([...active,...ref.active]).size
    const intersection=[...active].filter(i=>ref.active.has(i)).length
    const changedCounts=events.filter((a,j)=>a.length!==ref.events[j].length).length
    const changedTimes=events.filter((a,j)=>a.length!==ref.events[j].length||a.some((x,i)=>Math.abs(x-ref.events[j][i])>1e-6)).length
    const row=[mode,gap,stats.implant.pathway,stats.implant.limited,active.size,stats.spikeCount,stats.on,stats.off,union?(intersection/union).toFixed(6):'',changedCounts,changedTimes].join(',')
    console.log(row);rows.push(row)
 }
}
writeFileSync(new URL('gap-study.csv',import.meta.url),rows.join('\n')+'\n')
