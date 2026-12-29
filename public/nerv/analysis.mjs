import {bounds,rng,num,csvLine,idText,download} from './common.mjs'
import * as engine from './population.mjs'
const {KINDS,NERVES,DIGITS,ROOTS,REGIONS}=engine
export function windowStats(p,s,tr,start=0,end=tr.duration){
 const hz=new Float32Array(s.n),peak=new Float32Array(s.n),spikes=new Uint32Array(s.n)
 const has=new Uint8Array(s.n),active=new Uint8Array(s.n)
 for(let i=0;i<s.n;i++){
   const a=bounds(tr.times,start,tr.index[i],tr.index[i+1]),b=bounds(tr.times,end,a,tr.index[i+1])
   has[i]=KINDS[p.kind[s.ids[i]]].group!=='unknown'
   hz[i]=has[i]?(b-a)*1000/(end-start):NaN;spikes[i]=b-a;active[i]=b>a
   let min=Infinity
   for(let j=a+1;j<b;j++)min=Math.min(min,tr.times[j]-tr.times[j-1])
   peak[i]=Number.isFinite(min)&&min>0?1000/min:NaN
 }
 return {start,end,hz,has,active,spikes,peak}
}
export function attr(p,s,metric,i){
 const id=s.ids[i]
 switch(metric){
 case 'class':return KINDS[p.kind[id]].code
 case 'nerve':return NERVES[p.nerve[id]]
 case 'group':return KINDS[p.kind[id]].group
 case 'fascicle':return 'F'+String(s.f[i]+1).padStart(2,'0')
 case 'root':return KINDS[p.kind[id]].group==='sympathetic'?'Chain':ROOTS[p.root[id]]
 case 'digit':return p.digit[id]?DIGITS[p.digit[id]]:REGIONS[p.region[id]]
 case 'region':return REGIONS[p.region[id]]
 case 'myelin':return p.internode[id]?'Myelinated':'Remak'
 }
}
export function value(p,s,tr,st,metric,i){
 const id=s.ids[i]
 switch(metric){
 case 'diameter':return s.r[i]*2
 case 'axon':return s.inner[i]*2
 case 'myelin':return p.internode[id]?s.r[i]-s.inner[i]:NaN
 case 'ratio':return p.internode[id]?s.inner[i]/s.r[i]:NaN
 case 'velocity':return tr.delays[i]>0?s.distance[i]/tr.delays[i]:p.velocity[id]
 case 'delay':return tr.delays[i]
 case 'peak':return st.peak[i]
 case 'rate':return st.hz[i]
 case 'count':return st.has[i]?st.spikes[i]:NaN
 }
}
export function selection(p,s,tr,st,pred=()=>true,by='class'){
 const groups=new Map(),indices=[],mask=new Uint8Array(s.n)
 for(let i=0;i<s.n;i++){
   if(!pred(i))continue
   mask[i]=1;indices.push(i)
   const id=s.ids[i],b=attr(p,s,by,i)
   if(!groups.has(b))groups.set(b,{key:b,parents:0,count:0,rates:[],velocities:[],latencies:[],positive:[],events:0,peak:0,ids:new Set(),active:new Set()})
   const row=groups.get(b)
   row.count++;row.events+=st.spikes[i]
   if(st.active[i])row.active.add(id)
   if(!row.ids.has(id)){
     row.ids.add(id);row.parents++
     if(st.has[i]){
       row.rates.push(st.hz[i]);if(st.active[i])row.positive.push(st.hz[i])
       if(st.peak[i]>row.peak)row.peak=st.peak[i]
     }
     row.velocities.push(value(p,s,tr,st,'velocity',i))
     row.latencies.push(tr.delays[i])
   }
 }
 for(let row of groups.values())for(let a of [row.rates,row.positive,row.velocities,row.latencies])a.sort((a,b)=>a-b)
 return {groups:Array.from(groups.values()),indices,mask,...engine.counts(p,s,tr,st.start,st.end,indices)}
}
export const metrics={
 diameter:['Fiber diameter','µm'],axon:['Axon diameter','µm'],myelin:['Myelin thickness','µm'],ratio:['g-ratio',''],velocity:['Conduction speed','m/s'],delay:['Arrival delay','ms'],rate:['Firing rate','spikes/s'],peak:['Peak reciprocal interval','spikes/s'],count:['Spikes per profile','events'],
 area:['Fascicle area','mm²'],density:['Packing density','profiles/mm²'],occupancy:['Remak occupancy','axons'],soma:['Soma diameter','µm'],isi:['Interspike interval','ms']
}
export function distribution(p,s,tr,st,indices,metric,bins=16){
 let values=[],max=0
 function push(i,x,list){if(x>=0&&Number.isFinite(x)){values.push([i,x,list]);max=Math.max(max,x)}}
 if(metric==='area'||metric==='density'||metric==='occupancy'){
   const map=new Map()
   for(const i of indices){
     const f=metric==='occupancy'?s.remak[i]:s.f[i]
     if(f<0)continue
     if(!map.has(f))map.set(f,[])
     map.get(f).push(i)
   }
   for(const [f,list] of map){
     if(metric==='occupancy'){push(list[0],list.length,list);continue}
     const b=s.bundles[f]
     let area=Math.PI*b.rx*b.ry/1e6
     if(b.shape?.length){let v=0;for(let i=0;i<b.shape.length;i++)v+=b.shape[i]*b.shape[(i+1)%b.shape.length]
       area*=v*Math.sin(2*Math.PI/b.shape.length)/(Math.PI*2)}
     push(list[0],metric==='area'?area:list.length/area,list)
   }
 }else if(metric==='soma'){
   const set=new Set(indices)
   for(const c of s.somas||[])if(set.has(c.profile))push(c.profile,2*c.radius)
 }else if(metric==='isi'){
   for(let i of indices)for(let j=tr.index[i]+1;j<tr.index[i+1];j++){
       if(tr.times[j-1]>=st.start&&tr.times[j]<st.end)push(i,tr.times[j]-tr.times[j-1])
   }
 }else for(const i of indices)push(i,value(p,s,tr,st,metric,i))
 if(!max)max=1
 const width=max/bins,group=Array.from({length:bins},(_,i)=>({lo:i*width,hi:(i+1)*width,n:0,members:[]}))
 let sum=0
 for(const [i,x,list] of values){
   let g=group[Math.min(bins-1,Math.floor(x/width))]
   sum+=x;g.n++
   if(list)for(let k of list)g.members.push(k);else g.members.push(i)
 }
 return {group,n:values.length,mean:sum/values.length,max}
}
export const quant=(a,q=.5)=>a.length?a[Math.floor((a.length-1)*q)]:NaN
export const spread=(a,d=1)=>a.length?num(quant(a),d)+' ('+num(quant(a,.1),d)+'–'+num(quant(a,.9),d)+')':'—'


// Sufficient statistics for count covariance and leave-one-repeat-out sensitivity.
export function covarianceSummary(rows){
 const m=rows.length,n=rows[0]?.length||0,sums=new Float64Array(m),outer=new Float64Array(m*m)
 for(let i=0;i<m;i++){
   for(let a of rows[i])sums[i]+=a
   for(let j=i;j<m;j++){
     let acc=0;for(let a=0;a<n;a++)acc+=rows[i][a]*rows[j][a]
     outer[i*m+j]=acc
   }
 }
 return {sums,outer,n,m}
}
export function effectiveRank(stats){
 if(!stats.length)return null
 let m=stats[0].m,n=stats.reduce((a,b)=>a+b.n,0)
 if(m<2||n<3)return null
 let tr=0,tr2=0,pairs=0,abs=0,diag=new Float64Array(m),matrix=new Float64Array(m*m),variable=0
 const sums=Float64Array.from(diag,(_,i)=>stats.reduce((r,b)=>r+b.sums[i],0))
 for(let i=0;i<m;i++)for(let j=i;j<m;j++){
   let x=stats.reduce((a,b)=>a+b.outer[i*m+j],0)-sums[i]*sums[j]/n
   matrix[i*m+j]=x
   if(i===j){tr+=x;diag[i]=x;if(x>1e-8)variable++}
   tr2+=(i===j?1:2)*x*x
 }
 if(variable<2||tr2<1e-9)return null
 for(let i=0;i<m;i++)if(diag[i]>1e-8)for(let j=i+1;j<m;j++)if(diag[j]>1e-8){
   abs+=Math.abs(matrix[i*m+j]/Math.sqrt(diag[i]*diag[j]));pairs++
 }
 return {rank:tr*tr/tr2,r:abs/pairs,variable,bins:n}
}
export function repeated(p,s,indices,opts,start,end,bin=50,nTrials=8){
 const rand=rng(431),ids=new Set(),profiles=[]
 let n=0,limit=96
 for(let i of indices){
   const id=s.ids[i]
   if(ids.has(id)||KINDS[p.kind[id]].group==='unknown')continue
   ids.add(id);n++
   if(profiles.length<limit)profiles.push(i)
   else{let j=Math.floor(rand()*n);if(j<limit)profiles[j]=i}
 }
 const nb=Math.floor((end-start)/bin)
 if(nb<2||n<2)return null
 const stats=[]
 for(let k=0;k<nTrials;k++){
   const o={...opts,trial:opts.trial+k}
   const rows=profiles.map(i=>{
    let row=new Float64Array(nb),v=s.delay[i]*1.3**((37-o.temperature)/10)
    for(let t of engine.train(p,s.ids[i],o)){
      let b=Math.floor((t+v-start)/bin);if(b>=0&&b<nb)row[b]++
    }
    return row
   })
   stats.push(covarianceSummary(rows))
 }
 const full=effectiveRank(stats)
 if(!full)return null
 const ranks=stats.map((_,i)=>effectiveRank(stats.filter((a,j)=>i!==j))?.rank).filter(Number.isFinite)
 return {...full,n,bin,nTrials,sample:profiles.length,lo:Math.min(...ranks),hi:Math.max(...ranks),ids:profiles.map(i=>s.ids[i])}
}
export async function exportTable(p,s,tr,st,indices,mode,progress){
 const parts=[]
 let row=mode==='events'?csvLine('event_key','parent','branch','plane','initiation_ms','crossing_ms','delay_ms','source'):csvLine('plane','profile','parent','branch','class','group','nerve','digit','target','region','root','fascicle','remak_group','x_um','y_um','outer_um','inner_um','internode_um','velocity_m_s','distance_mm','delay_ms','window_start_ms','window_end_ms','spikes','rate_spikes_s','assignment')
 let k=0
 for(let i of indices){
   const id=s.ids[i],start=tr.index[i],parent=idText(id)
   if(mode==='events'){
     for(let j=start;j<tr.index[i+1];j++){
       if(tr.times[j]<st.start||tr.times[j]>=st.end)continue
       const init=tr.times[j]-tr.delays[i]
       row+=csvLine(parent+'-'+(j-start+1),parent,s.branch[i],s.key,init.toFixed(4),tr.times[j].toFixed(4),tr.delays[i].toFixed(4),'modeled')
     }
   } else{
     const d=engine.describe(p,id)
     row+=csvLine(s.key,i+1,parent,s.branch[i],d.code,d.group,d.nerve,d.digit,d.target,d.region,d.root,s.f[i]+1,s.remak[i]<0?null:s.remak[i],s.x[i],s.y[i],s.r[i]*2,s.inner[i]*2,d.internode,tr.delays[i]?s.distance[i]/tr.delays[i]:d.velocity,s.distance[i],tr.delays[i],st.start,st.end,st.has[i]?st.spikes[i]:null,st.has[i]?st.hz[i]:null,d.confidence)
   }
   k++
   if(row.length>=350000||k%2500===0){
     parts.push(new Blob([row]));row=''
     progress?.(k/indices.length);await new Promise(r=>setTimeout(r,0))
   }
 }
 parts.push(row);download('Nerve-'+s.key+'-'+mode+'.csv',parts,'text/csv')
}
