import {DIGITS,KINDS,NERVES,ROOTS,REGIONS,SECTIONS,describe} from './population.mjs'
import {num,escapeHtml as esc,idText,clamp,download,csvLine} from './common.mjs'
import {distribution,exportTable,attr,metrics,spread} from './analysis.mjs'
import {options} from './workspace.mjs'
const groups={'class':'Fiber class',group:'Function',fascicle:'Fascicle',root:'Spinal level',nerve:'Nerve',digit:'Digit or target',region:'Target region',myelin:'Myelination'}
const list=(arr,index)=>Object.fromEntries(arr.map((e,i)=>[i,index?e[index]:e]))
const table=(head,rows)=>`<div class="scroller"><table><thead><tr>${head.map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
export function populationPanel(el,{app,run,notice,filter,selectId,go,applySet,clear,rebuild,downloadState}){
 const {p,s,tr,st,sel,window:interval}=app,$=key=>el.querySelector('#'+key)
 const picker=(id,title,arr,k='')=>`<select id="${id}" aria-label="${title}"><option value="">${title}</option>${options(arr,k)}</select>`
 const no=sel.indices.length
 el.innerHTML=`
 <div class="row"><h2>${SECTIONS[s.key]} · ${num(no)} profiles</h2><div class="group"><button data-go="lab">View section</button><button id="resetFilters">Clear filters</button></div></div>
 <div class="rulebar">
  <label>Group by <select id="groupBy">${options(groups,app.by)}</select></label>
  ${picker('class','All classes',list(KINDS,'code'))}${picker('territory','All regions',list(REGIONS))}
  ${picker('finger','All digits',list(DIGITS))}${picker('status','All states',{active:'Active',quiet:'Silent',unknown:'Unresolved'})}
  <label>From <input type="number" id="startT" min="0" max="5999" value="${interval[0]}" step="1" style="width:76px"> to
  <input type="number" id="endT" min="1" max="6000" value="${interval[1]}" step="1" style="width:76px"> ms</label>
  <button class="solid" id="cutFilter">Apply</button>
 </div>
 <p id="popNote">${esc(app.filter?.label||'All profiles')} · ${num(sel.parents)} unique parents · ${num(sel.active)} active · ${num(sel.events)} crossings · ${num(sel.uniqueEvents)} distinct spikes · ${num(sel.unknown)} unresolved parents. Select a row to isolate it.</p>
 <div class="section">
 ${table([groups[app.by],'Profiles','Parents','Assigned','Active','All Hz','Active Hz','Peak Hz','Speed, m/s','Delay, ms'],
  sel.groups.map((a,j)=>[`<button data-row="${j}">${esc(a.key)}</button>`,num(a.count),num(a.parents),num(a.rates.length),num(a.active.size),spread(a.rates),spread(a.positive),a.peak?num(a.peak,1):'—',spread(a.velocities),spread(a.latencies,2)]))}
 <small>Median (10th–90th percentile) by parent. All Hz includes observed zeros in the simulation. Peak Hz is the largest reciprocal interspike interval. For sibling profiles, the first profile sets timing in parent summaries. Missing rates are excluded.</small>
 </div>
 <div class="section split">
 <article><div class="row"><h2>Distribution</h2><select id="hist" aria-label="Histogram variable">${options(Object.fromEntries(Object.entries(metrics).map(([k,v])=>[k,v[0]])),app.metric||'diameter')}</select></div>
 <div id="histPlot"></div><div class="fine" id="histLegend"></div><p id="bins" class="desc"></p><button id="exportBins">Export bins</button></article>
 <article><h2>Independent signals</h2><p class="desc">How many patterns account for the shared variation in spike counts? Estimate the participation ratio of the covariance across eight seeded repeats.</p>
 <div class="group"><select id="binTime" aria-label="Time bin">${options({10:'10 ms',25:'25 ms',50:'50 ms',100:'100 ms'},50)}</select><button id="rank" class="solid">Calculate</button></div>
 <div id="rankInfo"></div>
 <small>Raw centered counts pooled over time and repeats. Up to 96 unique parents sampled without replacement. Device contacts, separately recorded units and selectively addressable neurons remain unmeasured.</small></article>
 </div>

 <div class="section">
  <div class="row"><h2>Individual profiles</h2><div class="group"><input type="search" id="findId" placeholder="Parent ID or target" aria-label="Find a profile"><button id="goId">Find</button></div></div>
  <div id="populationRows"></div>
  <div class="row"><div class="group"><button id="pgBack">← Back</button><button id="pgNext">Next →</button><span id="pgNum"></span></div>
   <div class="group"><button id="csv">Profiles CSV</button><button id="events">Spikes CSV</button><button id="save">Trial JSON</button></div></div>
 </div>
 <div class="section">
 <h2>Compare anatomical assumptions</h2>
 <p class="desc">The two populations use different human studies as anchors. A communication changes which branch carries a subset of fibers. Rebuilding resets your selection.</p>
 <div class="group">
 <select id="model" aria-label="Population scenario">${options({drg:'DRG sensory count',limb:'Upper-limb axon count'},p.scenario)}</select>
 <select id="variant" aria-label="Anatomical variant">${options({typical:'Reference',bifid:'Bifid median',communication:'Median–ulnar communication'},p.variant)}</select>
 <button id="rebuild">Rebuild</button></div></div>`
 const choose=(e,k)=>e===''||+e===k
 $('cutFilter').onclick=()=>{
   const a=+$('startT').value,b=+$('endT').value
   if(!(a>=0&&a<b&&b<=6000)){notice('Enter increasing times from 0 to 6000 ms.');return}
   app.window=[a,b]
   const m=$('class').value,r=$('territory').value,u=$('finger').value,act=$('status').value
   const label=[m!==''&&KINDS[m].code,r!==''&&REGIONS[r],u!==''&&DIGITS[u],act].filter(Boolean).join(' · ')
   filter(label?i=>{
     const id=s.ids[i]
     return choose(m,p.kind[id])&&choose(r,p.region[id])&&choose(u,p.digit[id])&&
       (!act||act==='active'&&app.st.active[i]||act==='quiet'&&app.st.has[i]&&!app.st.active[i]||act==='unknown'&&!app.st.has[i])
   }:null,label,$('groupBy').value)
 }
 $('groupBy').onchange=()=>filter(app.filter?.predicate,app.filter?.label,$('groupBy').value)
 $('resetFilters').onclick=()=>{app.window=[0,6000];clear()}
 for(let elem of el.querySelectorAll('[data-row]'))elem.onclick=()=>{
   const key=sel.groups[elem.dataset.row].key,by=app.by
   applySet(sel.indices.filter(i=>attr(p,s,by,i)===key),groups[by]+' · '+key);go('lab')
 }
 let hist
 function plot(){
   app.metric=$('hist').value
   hist=distribution(p,s,tr,st,sel.indices,app.metric)
   const nmax=Math.max(...hist.group.map(g=>g.n),1),unit=metrics[app.metric][1]
   const reveal=(i)=>{let g=hist.group[i];$('bins').textContent=num(g.lo,3)+' to '+num(g.hi,3)+' '+unit+' · '+num(g.n)+' observations. Select to inspect associated profiles.'}
   $('histPlot').innerHTML=hist.group.map((g,i)=>`<button data-bin="${i}" title="${g.n} items from ${num(g.lo,3)} to ${num(g.hi,3)}"><b style="height:${g.n/nmax*100}%"></b></button>`).join('')
   $('histLegend').innerHTML=`<span>0</span><span>Model mean ${num(hist.mean,3)} ${unit} · n = ${num(hist.n)}</span><span>${num(hist.max,2)}</span>`
   for(let a of el.querySelectorAll('[data-bin]')){
      a.onmouseenter=a.onfocus=()=>reveal(a.dataset.bin)
      a.onclick=()=>{let g=hist.group[a.dataset.bin];if(g.n){applySet(g.members,metrics[app.metric][0]+' · bin '+(+a.dataset.bin+1));go('lab')}}
   }
   $('bins').textContent=!hist.n?'No observations in this slice. For somata, open a ganglion.':'Equal-width bins. Select a bar to highlight its profiles in both sections.'
 }
 $('hist').onchange=plot;plot()


 $('exportBins').onclick=()=>{
   const k=app.metric
   download('Nerve-'+s.key+'-'+k+'.csv',csvLine('modeled','units','lo','hi','count','start_ms','end_ms')+
     hist.group.map(g=>csvLine(k,metrics[k][1],g.lo,g.hi,g.n,st.start,st.end)).join(''),'text/csv')
 }
 let listNow=sel.indices,page=0,size=20
 function rows(){
   const subset=listNow.slice(page*size,(page+1)*size)
   $('populationRows').innerHTML=table(['Parent','Branch','Target','Class','Nerve','Level','Bundle','Ø µm','Spikes','Hz','Delay ms'],subset.map(i=>{
     let id=s.ids[i],d=describe(p,id)
     return [`<button data-focus="${i}">${idText(id)}</button>`,s.branch[i]||'—',esc(d.target),d.code,d.nerve,d.root,
       'F'+(s.f[i]+1),num(s.r[i]*2,2),st.has[i]?num(st.spikes[i]):'—',num(st.hz[i],2),num(tr.delays[i],3)]
   }))
   for(let b of el.querySelectorAll('[data-focus]'))b.onclick=()=>{
     let i=+b.dataset.focus;go('lab');selectId(s.ids[i],i,22)
   }
   $('pgBack').disabled=!page;$('pgNext').disabled=(page+1)*size>=listNow.length
   $('pgNum').textContent=listNow.length?num(page*size+1)+'–'+num(page*size+subset.length)+' of '+num(listNow.length):'No matching profiles'
 }
 $('pgBack').onclick=()=>{page--;rows()}
 $('pgNext').onclick=()=>{page++;rows()}
 $('findId').onkeydown=e=>{if(e.key==='Enter')$('goId').click()}
 $('goId').onclick=()=>{
   let q=$('findId').value.trim().toLowerCase()
   const number=/^n?\d+$/.test(q)?Number(q.replace(/^n/,''))-1:null
   listNow=!q?sel.indices:sel.indices.filter(i=>{
     const id=s.ids[i]
     if(number!==null)return number===id
     return (KINDS[p.kind[id]].code+' '+NERVES[p.nerve[id]]+' '+describe(p,id).target).toLowerCase().includes(q)
   });page=0;rows()
   if(!listNow.length&&number!==null&&number>=0&&number<p.n){
     const btn=document.createElement('button')
     btn.textContent='Locate '+idText(number)+' in another section'
     btn.onclick=()=>{go('lab');selectId(number)}
     $('populationRows').append(btn)
   }
 }
 rows()
 for(let key of ['csv','events'])$(''+key).onclick=async e=>{
   const b=e.currentTarget,orig=b.textContent
   b.disabled=true
   try{
     await exportTable(p,s,tr,st,sel.indices,key==='csv'?'profiles':'events',v=>b.textContent=num(100*v)+'%')
     notice('Export includes the full filtered selection.')
   }catch(e){notice(e.message)}finally{b.textContent=orig;b.disabled=false}
 }
 $('save').onclick=downloadState
 $('rank').onclick=async()=>{
   $('rank').disabled=true
   const result=$('rankInfo'),button=$('rank'),bin=+$('binTime').value
   result.textContent='Replaying eight inputs…'
   try{
     let out=await run('rank',{indices:sel.indices,opts:app.opts,start:st.start,end:st.end,bin})
     if(!out){result.textContent='Insufficient variation. Choose a larger group or a longer time window.';return}
     result.innerHTML=`<h2>${num(out.rank,2)} effective dimensions</h2>
     <p class="desc">${out.variable} variable units of ${out.sample} sampled · ${bin} ms bins · mean absolute correlation ${num(out.r,3)}. Leaving out one trial at a time gives ${num(out.lo,2)}–${num(out.hi,2)} dimensions.</p>
     <button id="showRanks">Show sampled parents</button>`
     result.querySelector('button').onclick=()=>{
       let ids=new Set(out.ids)
       applySet(sel.indices.filter(i=>ids.has(s.ids[i])),'Covariance sample')
       go('lab')
     }
   }catch(e){result.textContent=e.message}finally{button.disabled=false}
 }
 $('rebuild').onclick=()=>rebuild({scenario:$('model').value,variant:$('variant').value})
}

