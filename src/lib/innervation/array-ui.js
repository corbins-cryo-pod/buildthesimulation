import {replayInputs,checkReplay} from './trial-pairs.js'
import {updateCensus} from './census-ui.js'
import {facePoint,location as routePosition,outlet,endFace} from './array-taper.js'
import {baseline,presets} from './array-run.js'
import {makeArrayView,palette} from './array-visual.js'
import {columns,layers,coord,guideCenter,layerOf} from './array-geometry.js'
import {primaries,reconstruct} from './array-cell.js'
import {exclusions,currents} from './array-signal.js'
import {dist} from './growth.js'
import {csv,names as archived} from './results.js'
const $=q=>document.querySelector('#inn '+q)
const fmt=n=>Number(n).toLocaleString('en-US'),txt=(el,t)=>{if(el.textContent!==t)el.textContent=t}
const names={...archived,shelf:'Recess · 64 × 32 µm',shallow:'Recess · 48 × 20 µm'}
function showLosses(box,r){
 const A=r.cfg.out,q=r.series[90],loss=exclusions(r.n,A,q)
 const labels={lost:'Cell loss',unreached:A?'Did not enter tissue':'No host arrival',distant:A?'No nearby host shaft':'No nearby dendrite',unassigned:'No mature assumed link',multiple:'Multiple partners',shared:'Host shared with another cell',transfer:'Failed input tests',drive:'Failed local drive',pass:'Passed all screens'}
 const row=([key,count])=>'<div class="ib-loss '+key+'"><span>'+labels[key]+'</span><i><b style="width:'+100*count/r.n+'%"></b></i><strong>'+fmt(count)+'</strong></div>'
 box.innerHTML=Object.entries(loss).filter(([key])=>key!=='transfer'||!A).map(row).join('')+
 '<p>'+fmt(r.n-r.series[21].alive)+' lost by day 21. '+fmt(r.series[21].alive-q.alive)+' more lost by day 90.'+(A?'':' Of the final passes, '+fmt(q.contained)+' retained their own axon.')+'</p>'
}
const states=['Lost','Alive','Entry','Within 8 µm','Assumed link','One-to-one','All screens']
const ink={alive:'#237a6a',entry:'#548ac0',near:'#c86838',local:'#9162a1',isolated:'#833f31'}
const at=(r,i,d)=>r.state[91*i+d]
const realDay=d=>d<91?d:''
function match(r,i,filter){
 const state=at(r,i,90)
 return {all:true,alive:state>0,near:state>=3,linked:state>=4,pulse:r.pulse[91*i+90]>0,
  isolated:state===6,miss:state>0&&state<3,lost:state===0}[filter]
}
function example(r){
 // Explicit positive examples on load. All failures remain selectable.
 for(const level of [6,5,4,3,2,1])for(let i=0;i<r.n;i++)if(at(r,i,90)===level)return i
 return 0
}
function plot(box,r){
 let html='<svg viewBox="0 0 490 196" role="img" aria-label="Ninety days of survival, entry, near encounters and local selectivity">'
 for(let j=0;j<=4;j++){
  const y=14+38*j
  html+='<path d="M49 '+y+'H474" stroke="currentColor" opacity=".17"/><text x="42" y="'+(y+4)+'" text-anchor="end">'+fmt(Math.round(r.n*(4-j)/4))+'</text>'
 }
 for(let d=0;d<=90;d+=15)html+='<text x="'+(49+425*d/90)+'" y="186" text-anchor="middle">'+(d===0?'Day 0':d)+'</text>'
 for(const id of ['alive','local','entry','near']){
  const points=r.series.map(e=>(49+425*e.day/90)+','+(166-152*e[id]/r.n)).join(' ')
  html+='<polyline fill="none" stroke="'+ink[id]+'" stroke-width="2" points="'+points+'"/>'
 }
 box.innerHTML=html+'<line class="ib-cursor" x1="49" x2="49" y1="10" y2="166" stroke="currentColor" stroke-dasharray="3 2"/></svg>'
}
function counts(box,r,d){
 const A=r.cfg.out,rows=[['alive','Alive'],['local','Selective local drive'],...(A?[['exit','Through outlet'],['entry','Inside tissue outline']]:[['entry','Host at receiver'],['exit','Receiver axon in guide']]),
 ['near','Within 8 µm'],['nearLocal','Within 8 µm + local drive'],['linked','Assumed link'],['unique','One-to-one link'],...(!A?[['copied','Copied both input tests']]:[]),['isolated','All screens'],...(!A?[['contained','Also retained in well']]:[])]
 const row=(k,t)=>'<tr><td><i style="background:'+(ink[k]||'transparent')+'"></i>'+t+'</td><td>'+fmt(r.series[d][k])+'</td><td>'+fmt(r.series[90][k])+'</td></tr>'
 box.innerHTML='<table><thead><tr><th>Living cells</th><th>Now · D'+d+'</th><th>Final · D90</th></tr></thead><tbody>'+rows.map(q=>row(...q)).join('')+'</tbody></table><p>'+
  (A?'The last row requires a single assumed partner on each side and a selective local pulse. Axon proximity alone cannot establish transmission.':
  fmt(r.host.entry[d])+' parent axons in the receiver bank by day '+d+'. '+fmt(r.host.eligible)+' eligible motor sources admitted over the run. All screens includes both input tests. The final row additionally excludes receivers whose own axon left the well. The modeled signal travels toward the graft.')+'</p>'
}
function download(r,i,kind){
 const params=['design',...Object.keys(r.opt)],values=[r.key,...Object.values(r.opt)]
 const rows=[],A=r.cfg.out
 if(kind==='routes'){
  rows.push([A?'well':'guide','device_x_um','device_y_um','device_z_um','face_x_um','face_y_um','face_z_um','center_profile','route_um','first_crossing_day',...params])
  for(let j=0;j<r.profiles.length;j++){
   const day=A?r.exit[j]:Math.ceil(r.host.admitted.reduce((d,p)=>p.g===j?Math.min(p.entered,d):d,91))
   rows.push([j+1,...(A?coord(r.cfg,j):[0,...guideCenter(j)]),endFace(r.cfg)[0],...facePoint(r.cfg,j),r.profiles[j]||'',A?outlet(r.cfg,j):r.host.lengths[j],realDay(day),...values])
  }
 }else if(kind==='wells'){
  rows.push(['well','layer','x_um','y_um','z_um','seed','specimen','soma_radius_um','polarized_day','axon_primary','death_day','axon_exit_day',A?'tissue_entry_day':'host_arrival_day','fascicle_or_guide','first_encounter_day','day90_state','day90_selective_uA','day90_axon_um',...params])
  const first=new Map()
  for(const e of r.host.contacts)if(!first.has(e.i))first.set(e.i,e.day)
  for(let j=0;j<r.n;j++){
   const k=j*91+90
   rows.push([j+1,layerOf(r.cfg,j)+1,...coord(r.cfg,j),r.seed[j],primaries[r.types[j]].id,r.somas[4*j+2],r.win[j]===255?'':r.polar[j],r.win[j]===255?'':r.win[j]+1,realDay(r.death[j]),realDay(r.exit[j]),realDay(r.entry[j]),A?r.bundle[j]||'':(j>>6)+1,first.get(j)??'',states[r.state[k]],currents[r.pulse[k]-1]??'',r.state[k]?r.axlen[k]/10:'',...values])
  }
 }else if(kind==='days'){
  rows.push([...Object.keys(r.series[0]),'parents_in_bank','selected_well','state','oxygen_uM','glucose_uM','support','ATP_index','damage','total_um','axon_um','selective_uA',...params])
  for(const e of r.series){
   const k=i*91+e.day
   const metrics=r.state[k]?[r.oxygen[k],5000-r.glucose[k],r.ligand[k]/255,r.energy[k]*1.4/255,r.damage[k]*2/255,r.length[k]/10,r.axlen[k]/10,currents[r.pulse[k]-1]??'']:Array(8).fill('')
   rows.push([...Object.values(e),A?'':r.host.entry[e.day],i+1,states[r.state[k]],...metrics,...values])
  }
 }else if(kind==='paths'){
  const c=reconstruct(r,i)
  rows.push(['well','primary','eventual_role','time_day','x_um','y_um','z_um','death_day',...params])
  c.processes.forEach((b,j)=>{for(const [d,...p] of b.points)if(d<r.death[i]&&d<=90)rows.push([i+1,j+1,c.winner<0?'unresolved':j===c.winner?'axon':'dendrite',d,...routePosition(r.cfg,i,p),realDay(r.death[i]),...values])})
 }else{
  rows.push(['well','host','day','gap_um','graft_x','graft_y','graft_z','host_x','host_y','host_z','conversion_draw','ready_day','ever_linked','active_day90','copy_pass',...params])
  for(const e of r.host.contacts){
   const linked=e.assigned&&e.ready<r.death[e.i]
   rows.push([e.i+1,e.j+1,e.day,dist(e.a,e.b),...e.a,...e.b,e.assigned,e.ready,linked,linked&&r.death[e.i]>90,e.copy??'',...values])
  }
 }
 csv('array-'+(r.opt.taper?(r.opt.compact?'compact-':'fit-')+r.opt.span:'original')+'-'+r.key+'-'+r.opt.seed+'-'+kind+(['days','paths'].includes(kind)?'-'+(i+1):''),rows)
}
function details(box,r,i,t,e){
 const d=Math.floor(t),k=i*91+d,A=r.cfg.out,alive=!!r.state[k]
 const pairs=[['Atlas specimen',primaries[r.types[i]].id],['Cell seed',r.seed[i]],['Soma radius',r.somas[i*4+2].toFixed(2)+' µm'],['Primary processes',primaries[r.types[i]].angles.length],
 ['Axon identity',r.win[i]!==255&&d>=r.polar[i]?'Branch '+(r.win[i]+1)+' · day '+r.polar[i]:'Unresolved'],
 ['Local pulse',r.pulse[k]?currents[r.pulse[k]-1]+' µA':d&&alive?'No pass':'—']]
 const route=A?i:i>>6
 pairs.push(['Center profile',r.profiles[route]||'Outside profiles'],[A?'Guide length':'Collector length',fmt(Math.round(A?outlet(r.cfg,i):r.host.lengths[route]))+' µm'])
 if(alive)pairs.push(['Axon length',fmt(r.axlen[k]/10)+' µm'],['All processes',fmt(r.length[k]/10)+' µm'],['Oxygen',r.oxygen[k]+' µM'],['Glucose',fmt(5000-r.glucose[k])+' µM'],['Astrocyte tracer',(r.ligand[k]/255).toFixed(3)],['ATP index',(1.4*r.energy[k]/255).toFixed(3)],['Injury index',(2*r.damage[k]/255).toFixed(3)],['Layer',layerOf(r.cfg,i)+1])
 if(A&&r.exit[i]<=d)pairs.push(['Outlet','Day '+r.exit[i]],['Traced profile',r.bundle[i]||'Outside profiles'])
 if(!A)pairs.push(['Guide',(i>>6)+1],['Host arrival',r.entry[i]<=d?'Day '+r.entry[i]:'—'])
 if(e&&e.day<=d){
  pairs.push(['Inspected host','#'+(e.j+1)],['Encounter',dist(e.a,e.b).toFixed(2)+' µm · day '+e.day])
  if(e.ready<=d&&e.assigned&&alive)pairs.push(['Link assumed','Day '+e.ready],['Direction',A?'Graft to host':e.copy?'Both inputs copied':'Input test failed'])
 }
 box.innerHTML=pairs.map(([t,x])=>'<span><b>'+t+'</b>'+x+'</span>').join('')+'<p>Current day, selected cell. The local pulse screens nearby living somas. White wells meet every modeled screen for their design.</p>'
}
function explain(r,i,t,e){
 const A=r.cfg.out,d=Math.floor(t),st=at(r,i,d)
 const prefix='#'+(i+1)+' · '
 if(!st)return prefix+'Cell lost on day '+r.death[i]+'. Rewind to see its last living state.'
 if(d<r.polar[i])return prefix+'Primary processes compete. Axon identity is unresolved.'
 if(st>=3){
  const text=st===6?'All screens pass.':st===5?'One-to-one link assumed.':st===4?'Link assumed.':'Proximity only.'
  return prefix+text+' '+(!e||e.day>d?'An earlier encounter is visible.':'Host #'+(e.j+1)+' came within '+dist(e.a,e.b).toFixed(2)+' µm on day '+e.day+'.')
 }
 if(A)return prefix+(r.entry[i]<=d?'Inside the nerve outline. No close encounter yet.':r.exit[i]<=d?'Outlet lies outside the nerve outline.':'Axon length '+fmt(r.axlen[i*91+d]/10)+' µm. Outlet path '+fmt(Math.round(outlet(r.cfg,i)))+' µm.')
 return prefix+(st===2?'Host branch at the window. No dendrite within 8 µm.':'No eligible host branch at this receiver yet. '+fmt(r.host.entry[d])+' parents in the bank.')
}

export function fullArrays(panels,clock){
 const params=new URLSearchParams(window.location.search)
 const form=$('#arrayForm'),items=Object.values(panels),work=$('#arrayWork')
 const span=$('#arraySpan'),routeButtons=document.querySelectorAll('#inn [data-routing]')
 const pad=$('#arrayPad'),cue=$('#arrayCue')
 const preset=Object.hasOwn(presets,params.get('routing'))?params.get('routing'):'compact'
 const configuration=id=>{const {receiver,...options}=presets[id];return options}
 const check=$('#ib-reproduced')
 let opt={...baseline,...configuration(preset)}
 if([...span.options].some(o=>o.value===params.get('span')))opt.span=+params.get('span')
 function routing(){
  for(const b of routeButtons)b.setAttribute('aria-pressed',b.dataset.routing===(opt.compact?'compact':opt.taper?'fit':'original'))
  span.disabled=!opt.taper;span.value=opt.span
  pad.value=opt.centered?'center':'offset';cue.value=String(opt.alignment)
  $('#inspectFaces').disabled=items.some(s=>!s.array.run)
  $('#arrayInputs').textContent=(opt.taper?(opt.compact?'Compact · 100 layers · B 2 mm':'Tall · 125 layers · B 3 mm')+' · A '+opt.span+' µm':'Original layout')+' · '+(opt.centered?'Centered pair':'Offset pair')+(opt.alignment?' · Assumed axial cue':'')+' · '+names[items[1].array.ui.design.value]+' · '+$('#arrayInputs').dataset.settings
 }
 function progress(){
  const label=s=>s.array.error?'Run failed':s.array.run?fmt(s.array.run.n)+' wells':'Growing · '+s.array.pct+'%'
  txt(work,'A   '+label(items[0])+'    /    B   '+label(items[1])+'    ·    '+(items.every(s=>s.array.run)?'90 days simulated':'Independent runs'))
 }
 function inspect(s,i,mode){
  const layout=$('#plates').dataset.layout
  if(layout!=='both'&&layout!==s.id)$('button[data-layout=both]').click()
  s.array.ui.filter.value='all'
  select(s,i,null)
  dive(s,mode)
 }
 function runPanel(s,keep=false){
  check.hidden=true
  const a=s.array,{visual,ui,plotBox,countBox,downloads}=a
  a.verify=null
  a.worker?.terminate();a.worker=null;a.run=null;a.pct=0;a.error='';a.last=-1
  updateCensus(s,items,clock,inspect)
  s.arrayCompact=opt.compact;s.arrayOffset=opt.offset;s.arrayTaper=opt.taper;s.arraySpan=opt.span
  if(a.runMode==null&&a.hasRun)a.runMode=visual.mode
  ui.fit.textContent='Calculating route lengths and alignment…'
  $('#inspectFaces').disabled=true
  visual.assign(null,0);progress()
  ui.number.disabled=ui.next.disabled=ui.filter.disabled=true
  ui.layerNav.hidden=true
  ui.focus.forEach(b=>b.disabled=true)
  plotBox.replaceChildren();countBox.replaceChildren();ui.loss.textContent='Calculating exclusions…'
  downloads.forEach(b=>b.disabled=true)
  ui.info.replaceChildren()
  const fail=e=>{
   a.error=e?.message||'Worker unavailable';a.worker?.terminate()
   progress();clock.render()
  }
  try{
   const w=a.worker=new Worker(new URL('./array-worker.js',import.meta.url),{type:'module'})
   w.onerror=fail
   w.onmessage=({data})=>{
    if(a.worker!==w)return
    if(data.error){fail(Error(data.error));return}
    if(data.run){
     const r=a.run=data.run
     const initial=!a.hasRun
     const id=Number(params.get(s.out?'wellA':'wellB'))
     a.i=initial&&Number.isInteger(id)&&id>=1&&id<=r.n?id-1:keep?a.i:example(r);a.pct=100
     a.hasRun=true
     visual.assign(r,a.i)
     ui.number.value=a.i+1
     ui.number.disabled=ui.next.disabled=ui.filter.disabled=false
     if(!keep)ui.filter.value='all'
     ui.focus.forEach(b=>b.disabled=false)
     downloads.forEach(b=>{b.disabled=false;b.onclick=()=>download(r,a.i,b.dataset.result)})
     plot(plotBox,r);showLosses(ui.loss,r)
     if(s.out){
      ui.plane.max=layers(r.cfg)
      txt(ui.layerNav.querySelector('.ib-plane-count'),layers(r.cfg))
      txt(ui.layerNav.querySelector('.ib-plane-size'),columns(r.cfg)+' emitters')
     }
     const routes=r.profiles.filter(Boolean).length
     const lengths=s.out?(r.cfg.lengths||[495]):r.host.lengths
     ui.fit.innerHTML='<span><b>'+fmt(routes)+' / '+fmt(r.profiles.length)+'</b> '+(s.out?'outlets':'inlets')+' aligned</span><span>'+fmt(Math.round(Math.min(...lengths)))+(Math.max(...lengths)>Math.min(...lengths)?'–'+fmt(Math.round(Math.max(...lengths))):'')+' µm path</span>'
     routing()
     const focus=initial?params.get('focus'):a.runMode
     a.runMode=null
     if(s.view==='array'&&['well','contact','path','layer','face'].includes(focus)){
      // A deep link preserves the requested day in both panels.
      visual.update(clock.day());visual.focus(focus)
     }
     w.terminate();a.worker=null
     updateCensus(s,items,clock,inspect)
     if(a.verify){
      const row=a.verify,result=checkReplay(r,row)
      const verdict=result.failed.length?'Mismatch in '+result.failed.join(', '):
       'All '+result.checked+' day-90 counts match the saved trial.'
      check.dataset.check=result.failed.length?'failed':'passed'
      check.querySelector('span').textContent=row.side+' · Seed '+row.seed+' · '+result.actual+' passed. '+verdict
      check.hidden=false
      a.verify=null
     }
    }else a.pct=data.progress
    progress();clock.render()
   }
   w.postMessage({nerve:s.data.nerve,opt,key:ui.design.value})
  }catch(e){fail(e)}
 }
 function start(keep){
  clock.stop()
  const source=opt.specimen?'atlas '+opt.specimen:'16 atlas cells'
  $('#arrayInputs').dataset.settings='Run '+opt.seed+' · '+source+' · '+opt.flow+'× flow · '+Math.round(100*opt.glia)+'% support · '+opt.offset+' µm shift · '+Math.round(100*opt.conversion)+'% conversion · B regeneration '+Math.round(100*opt.regen)+'% · B patency '+Math.round(100*opt.patency)+'%'
  routing()
  for(const s of items)runPanel(s,keep)
  clock.render()
 }
 function select(s,i,m){
  const a=s.array
  if(!a.run)return
  a.i=i;a.last=-1;a.ui.number.value=i+1
  a.visual.select(i,m)
  a.locate?.(i)
  clock.render()
 }
 function dive(s,m){
  const a=s.array,r=a.run,i=a.i,e=a.visual.choice
  if(!r)return
  if(m==='contact'){
   if(!$('#host').checked){$('#host').checked=true;$('#host').dispatchEvent(new Event('change'))}
   if(e&&(clock.day()<e.day||clock.day()>=r.death[i]))clock.seek(e.day)
   if(!e&&clock.day()>=r.death[i])clock.seek(r.death[i]-1)
  }
  a.visual.focus(m);clock.render()
 }
 for(const s of items){
  const find=q=>s.panel.querySelector(q),box=$('.ib-series[data-side='+s.id+']')
  const ui={fit:find('.ib-fit'),design:find('.ib-geometry'),number:find('.ib-number'),filter:find('.ib-outcome'),next:find('.ib-next'),
   focus:s.panel.querySelectorAll('[data-focus]'),info:find('.ib-cellinfo div'),status:find('.ib-status'),
   edge:find('.ib-edge'),live:find('.ib-live'),tag:find('.ib-tag'),contact:find('[data-focus=contact]')}
  ui.loss=$('.ib-cuts [data-side='+s.id+'] .ib-losses')
  ui.layerNav=find('.ib-layer-nav');ui.plane=find('.ib-layer-number')
  function moveLayer(l){
   const span=s.out?columns(a.run.cfg):640
   const dest=Math.max(1,Math.min(+ui.plane.max,Math.round(l)||1))
   ui.filter.value='all'
   select(s,(dest-1)*span+a.i%span,'layer')
  }
  ui.plane.onchange=()=>moveLayer(+ui.plane.value)
  for(const b of ui.layerNav.querySelectorAll('button'))b.onclick=()=>moveLayer(+ui.plane.value+(+b.dataset.plane))
  for(const b of s.panel.querySelectorAll('[data-cmd=home],[data-cmd=top]'))b.addEventListener('click',()=>{
   if(s.view==='array')clock.render()
  })
  const visual=makeArrayView(s,(i,m)=>{ui.filter.value='all';select(s,i,m)})
  const a=s.array={i:0,ui,visual,plotBox:box.querySelector('.ib-plot'),countBox:box.querySelector('.ib-counts'),downloads:box.querySelectorAll('[data-result]')}
  for(const key of s.out?['D30','D16','D38','basal']:['shelf','shallow','wall','flare','slot','narrow'])ui.design.add(new Option(names[key],key))
  if(!s.out)ui.design.value=presets[preset].receiver
  ui.design.onchange=()=>{clock.stop();runPanel(s,true);clock.render()}
  ui.focus.forEach(b=>b.onclick=()=>dive(s,b.dataset.focus))
  ui.number.onchange=()=>{
   const j=+ui.number.value
   if(!Number.isInteger(j)||j<1||j>a.run.n){ui.number.value=a.i+1;return}
   ui.filter.value='all';select(s,j-1,visual.mode==='device'?null:visual.mode)
  }
  ui.number.onkeydown=e=>{if(e.key==='Enter')ui.number.blur()}
  ui.filter.onchange=ui.next.onclick=()=>{
   if(!a.run)return
   for(let k=1;k<=a.run.n;k++){
    const i=(k+a.i)%a.run.n
    if(match(a.run,i,ui.filter.value)){
     select(s,i,null)
     dive(s,['near','linked','isolated'].includes(ui.filter.value)?'contact':visual.mode==='device'?'well':visual.mode)
     return
    }
   }
   txt(ui.status,'No wells match this outcome on day 90. Choose a different outcome.')
  }
 }
 for(const b of routeButtons)b.onclick=()=>{
  const id=b.dataset.routing
  items[0].array.ui.design.value='D30'
  items[1].array.ui.design.value=presets[id].receiver
  opt={...opt,...configuration(id)};start(true)
 }
 pad.onchange=()=>{opt={...opt,centered:pad.value==='center'};start(true)}
 cue.onchange=()=>{opt={...opt,alignment:+cue.value};start(true)}
 span.onchange=()=>{
  clock.stop();opt={...opt,span:+span.value}
  runPanel(items[0],true);routing();clock.render()
 }
 $('#inspectFaces').onclick=()=>{for(const s of items)dive(s,'face')}
 form.onsubmit=e=>{
  e.preventDefault()
  const next=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,+v]))
  for(const k of ['conversion','glia','regen','patency'])next[k]/=100
  opt={...opt,...next};start(true);$('#growth').scrollIntoView()
 }
 form.onreset=()=>{
  for(const s of items)s.array.ui.design.selectedIndex=0
  opt={...baseline,...configuration('compact')};start(false)
 }
 $('#backArrays').onclick=()=>$('#growth').scrollIntoView()
 $('#arrayMap').onchange=e=>{
  for(const s of items)s.array.visual.color(e.target.value)
  arrayLegend()
 }
 start(false)
 return row=>{
  const {options,emitter,receiver}=replayInputs(row)
  opt={...baseline,...options}
  for(const field of form.elements){
   if(field.name&&Object.hasOwn(opt,field.name)){
    field.value=String(opt[field.name]*(['glia','conversion','regen','patency'].includes(field.name)?100:1))
   }
  }
  items[0].array.ui.design.value=emitter
  items[1].array.ui.design.value=receiver
  start(false)
  const side=items[row.side==='A'?0:1]
  side.array.verify=row
  check.dataset.check='pending'
  check.querySelector('span').textContent='Checking '+row.side+' against seed '+row.seed+'…'
  check.hidden=false
 }
}
export function arrayLegend(){
 const mode=$('#arrayMap').value
 const items=mode==='state'?states.map((t,i)=>[palette[i],t]):mode==='pulse'?
  [[palette[0],'Lost'],['#5fa29e','No local pass'],['#fff1a1','Selective pulse']]:
  [[palette[0],'Lost'],['#e7896d','ATP < 0.89'],['#e9c069','0.89–1.09'],['#65efbc','≥ 1.10']]
 $('#legend').innerHTML=items.map(([c,t])=>'<span><i style="background:'+c+'"></i>'+t+'</span>').join('')
 $('#scope').textContent='Presets reset ports, depth, cue and electrodes. Choose Face to inspect alignment, then Path to trace a route. The optional axial cue changes growth after exit and remains unvalidated. Alignment counts opening centers in nerve profiles, independent of survival. Initial examples favor day 90 successes. A tests a graft axon against host shafts. B tests host tips against receiver dendrites. The 8 µm screen measures proximity. Links and signal transfer are assumptions. Full arrays uses a separate model from the archived studies.'
}
export function presentArray(s,t){
 const a=s.array
 if(!a)return
 const {ui,run:r,i,visual}=a,A=s.out,d=Math.floor(t)
 visual.update(t)
 const size=A?'10,000 wells':'10,240 wells'
 if(!r){
  txt(ui.tag,size+' · '+names[ui.design.value]);txt(ui.edge,A?'Graft → nerve':'Nerve → receiver')
  txt(ui.status,a.error?'Could not run this model. Retry with Run both arrays. '+a.error:'Computing 91 daily states per neuron · '+a.pct+'%')
  ui.live.replaceChildren();return
 }
 if(d===a.last&&a.lastMode===visual.mode)return
 a.last=d;a.lastMode=visual.mode
 const e=visual.choice,layer=layerOf(r.cfg,i)+1
 ui.layerNav.hidden=visual.mode!=='layer'
 if(document.activeElement!==ui.plane)ui.plane.value=layer
 txt(ui.contact,e?'Contact':'Tip')
 txt(ui.tag,visual.mode==='device'?size+' · '+(A?layers(r.cfg)+' layers':'160 guides'):'Layer '+layer+' · #'+(i+1)+' · '+states[at(r,i,d)])
 txt(ui.edge,visual.mode==='face'?(A?'Gold · reached outlet':'Gold · entered guide'):visual.mode==='contact'&&e&&e.day<=t&&r.death[i]>t?'Approach · '+dist(e.a,e.b).toFixed(2)+' µm':A?'Graft → nerve':'Nerve → receiver')
 txt(ui.status,visual.mode==='face'?(A?'Outlet #'+(i+1):'Guide #'+((i>>6)+1))+' · '+(r.profiles[A?i:i>>6]?'Profile '+r.profiles[A?i:i>>6]:'Outside profiles')+'. Mint marks aligned centers. Red marks misses.':explain(r,i,t,e))
 const row=r.series[d]
 ui.live.innerHTML=[['Alive',row.alive],['Local drive',row.local],[A?'In tissue':'Host arrival',row.entry],['≤ 8 µm',row.near],['All screens',row.isolated]].map(([label,n])=>'<span><b>'+fmt(n)+'</b>'+label+'</span>').join('')
 details(ui.info,r,i,t,e);counts(a.countBox,r,d)
}

