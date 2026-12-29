// Usage from the repository root
// node scripts/nerv-census.mjs > docs/nerv/reference-census.csv
import {buildPopulation, SECTIONS, section, trial, DEFAULTS, counts, soma} from '../public/nerv/population.mjs'
import {csvLine,idText} from '../public/nerv/common.mjs'
import {quant,windowStats} from '../public/nerv/analysis.mjs'
const p=buildPopulation({seed:42}),ref=soma(p,p.fa)
const emit=(...v)=>process.stdout.write(csvLine(...v))
emit('station','description','ganglion_center_um','profiles','parents','active_parents','unresolved','events','unique_spikes','active_parent_mean_Hz','median_delay_ms','p10_delay_ms','p90_delay_ms','index_FA_I','FA_I_arrival_ms','index_SA_I','SA_I_arrival_ms','somata_in_slab','support_records','model_hash')
const fmt=x=>Number.isFinite(x)?Number(x.toFixed(4)):null
function plane(key,follow=false){
 const z=follow?ref.z:0,s=section(p,key,{z,thickness:80}),tr=trial(p,s,DEFAULTS)
 const a=counts(p,s,tr),delays=tr.delays.slice().sort(),i=s.ids.indexOf(p.fa),j=s.ids.indexOf(p.sa)
 const delay=ar=>fmt(quant(delays,ar))
 const url='#station='+key+'&id='+(i<0?s.ids[0]:p.fa)+(key.startsWith('drg')&&!follow?'&offset=0.001':'')+'&t=2650&pause=1'
 emit(follow?'drgC7-linked':key,SECTIONS[key]+(follow?' · selected soma':''),key.startsWith('drg')?fmt(z):null,
  a.profiles,a.parents,a.active,a.unknown,a.events,a.uniqueEvents,fmt(a.uniqueEvents/(a.active*6)),delay(.5),delay(.1),delay(.9),
  i<0?'':idText(p.fa),fmt(tr.delays[i]),j<0?'':idText(p.sa),fmt(tr.delays[j]),s.somas.length,s.cells.length,url)
 if(key==='median'){
   for(let k of [i,j]){
     const id=s.ids[k],first=tr.index[k],last=tr.index[k+1]
     let spans=[[0,6000],[2100,2500],[2500,2900],[2510,2765],[3060,3460]]
     for(let [start,end]of spans){
       const st=windowStats(p,s,tr,start,end)
       console.error(idText(id),start,end,st.spikes[k],st.hz[k],st.peak[k],tr.times[first],tr.times[last-1])
     }
   }
 }
}
plane('drgC7',true)
for(const k of Object.keys(SECTIONS))plane(k)

