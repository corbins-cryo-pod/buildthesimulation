import {fullArrays,presentArray,arrayLegend} from './array-ui.js'
import {makeScene} from './scenes.js'
import {parseSWC,graft} from './graft.js'
import {names,evidence,reference,csv} from './results.js'

const $=s=>document.querySelector('#inn '+s),all=s=>document.querySelectorAll('#inn '+s)
const fmt=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:1})
const opt=(v,t)=>new Option(t,v)
const get=async url=>{const r=await fetch(url);if(!r.ok)throw Error(url+' · '+r.status);return r}
const json=async f=>(await get('/innervation/'+f+'.json')).json()
const plates=['out','in']
let day=36,playing=false,view='bridge',frame=0,stamp=0,seed=1,request=0
const panels={},cells=new Map()
let data
function describe(s,t){
 const {c,out,design:d}=s,D=Math.floor(t),dead=c.death!=null&&c.death<=t
 if(view==='atlas'){
  const r=s.trial
  if(!r)return ['Loading cell…',[]]
  const distance=r.closest[D],near=distance!=null&&distance<=8
  const event=distance==null?'Waiting for sprouting.':near?'Within 8 µm on day '+r.nearDay+'. Functional transfer is untested.':'No approach within 8 µm yet.'
  return [event,[['Closest so far',distance==null?'—':distance.toFixed(2)+' µm'],['Sprout starts','Day '+r.path[0][0]],['Path seed',seed]]]
 }
 const h=c.host
 const live=out?
  [['Alive',fmt(d.alive[D])],['Through outlet',fmt(d.outlet[D])],['ATP index',dead?'—':c.atp[D]?.toFixed(2)]]:
  [['Alive',fmt(d.alive[D])],['Parents in guides',fmt(d.entered[D])],['Guide',c.guide]]
 let event
 if(dead)event='Cell lost on day '+c.death+'. '+(out?'The axon is no longer counted.':'A later host approach cannot rescue this receiver.')
 else if(out){
  if(c.exit!=null&&t>=c.exit)event='Outlet crossed on day '+c.exit+'. '+(t>=90?(c.adjusted?'Selective pulse passed.':'No selective pulse passed.'):'Yellow shows a proposed path into tissue.')
  else if(t<c.polarizationDay)event='Early neurites compete for growth.'
  else event='Axon reach along the guide axis is '+fmt(c.reach[D])+' µm. The outlet is at 495 µm.'
 }else{
  if(t<h.start)event='Receiver is developing. Host regeneration begins on day '+fmt(h.start)+'.'
  else if(t<h.entry)event='Host axon is traversing the 3 mm collector.'
  else if(t<h.stationDay)event='Parent '+h.parent+' entered guide '+c.guide+'.'
  else if(t<h.arrival)event='A host branch approaches the side window.'
  else if(!h.inside)event='The branch reaches the opening but fails the entry test.'
  else if(!h.near)event='Tip separation is '+h.distance.toFixed(2)+' µm. The limit is 8 µm.'
  else if(t<h.available)event='Tip at the opening. Waiting for a stable dendritic target.'
  else if(t<h.ready)event='Separation '+h.distance.toFixed(2)+' µm. The model allows time for maturation.'
  else if(!h.assigned)event='Close encounter. No functional input was assigned.'
  else if(t<90)event='Input assumed from day '+fmt(h.ready)+'. The receiver is tested on day 90.'
  else event=c.label+'. '+(c.stage>=8?'A receiver process also escaped the well.':'Two-pulse transfer failed.')
 }
 return ['#'+c.well+' · '+event,live]
}
function present(s){
 if(view==='array')return presentArray(s,day)
 const {panel,out,c}=s
 const [event,live]=describe(s,day)
 const tag=view==='atlas'?'Human cell · '+$('#specimen').value:
 view==='nerve'?(out?'Array module · 8 wells':'Collector · 10 × 16 guides'):
 (out?'Port Ø '+s.design.port+' µm · Lane '+c.lane:names[s.key]+' · Guide '+c.guide)
 const edge=view==='atlas'?(out?'New graft process →':'← Host process'):
 view==='nerve'?(out?'Graft → nerve':'Nerve → bank'):
 (out?'Graft → outlet':view==='well'?'← Host branch':'Guide → window')
 const write=(sel,str)=>{let e=panel.querySelector(sel);if(e.textContent!==str)e.textContent=str}
 write('.ib-tag',tag);write('.ib-edge',edge);write('.ib-status',event)
 const el=panel.querySelector('.ib-live'),html=live.map(([t,n])=>'<span><b>'+n+'</b>'+t+'</span>').join('')
 if(el.innerHTML!==html)el.innerHTML=html
 s.scene.update(day)
}
function render(){
 $('#clock').value=day
 $('#day').textContent='Day '+Math.floor(day)
 for(const s of Object.values(panels))present(s)
 for(const l of all('.ib-cursor'))for(const k of ['x1','x2'])l.setAttribute(k,49+425*day/90)
}
function stop(){
 playing=false;$('#play').classList.remove('playing');cancelAnimationFrame(frame);$('#play').textContent='Play'
}
function seek(t){stop();day=+t;render()}
function playback(t){
 if(!playing)return
 if(t-stamp>=32){
  day=Math.min(90,day+Math.min(300,t-stamp)*Number($('#speed').value)/1000)
  stamp=t;render()
  if(day>=90){stop();return}
 }
 frame=requestAnimationFrame(playback)
}
function play(){
 if(playing)return stop()
 if(day>=90)day=0
 playing=true;$('#play').classList.add('playing');stamp=performance.now();$('#play').textContent='Pause'
 frame=requestAnimationFrame(playback)
}
function choose(id,key,index=0){
 const s=panels[id],p=s.panel
 s.key=key;s.design=data[id].designs[key]
 s.items=s.out?s.design.cells:data.in.cells.filter(c=>c.design===key)
 s.c=s.items[index]
 p.querySelector('.ib-design').value=key
 const box=p.querySelector('.ib-case')
 box.replaceChildren(...s.items.map((c,i)=>opt(i,'#'+c.well+' · '+(c.death?'lost day '+c.death:s.out?c.adjusted?'selective':'failed pulse':c.label.toLowerCase()))))
 box.value=index
 evidence(s,d=>{if(view==='array')setView('bridge');seek(d)},choose)
 if(view==='array'){setView('bridge');return}
 if(view==='atlas')setView('bridge')
 else{s.scene.setup(s);present(s);for(const l of all('.ib-cursor'))for(const k of ['x1','x2'])l.setAttribute(k,49+425*day/90)}
}
function legend(){
 if(view==='array')return arrayLegend()
 const items=[['#66d4bb',view==='atlas'?'Human dendrites':'Graft cell'],['#e8a467','Host axon'],...(view==='atlas'?[['#e4d864','Graft sprout']]:[['#d5aa52','Contact'],['#e4d864','New extension']])]
 $('#legend').innerHTML=items.map(([col,t])=>'<span><i style="background:'+col+'"></i>'+t+'</span>').join('')
 $('#scope').textContent={
  bridge:'A stops measuring at the outlet. The yellow continuation tests a possible path. B replays a sampled host approach. Surrounding strands show the bundle for context. Neither picture proves a synapse.',
  well:'The roof is cut away. Switch on the supply layer to see the port above the soma. A follows a graft axon leaving the well. In B, a receiver can grow out while a host branch grows in.',
  nerve:'The same human median-nerve section anchors both views. A shows one eight-well tile at a fascicle. B shows the 160-guide collector and a sample of its wells. The alignment and longitudinal fibers are illustrative.',
  atlas:'This open-tissue experiment measures closest centerline distance through the selected day. The graft grows toward 24 simulated fibers inside traced profile 8 in A. In B, one host fiber approaches the actual reconstructed dendrites. The study counts below stay fixed.'
 }[view]
}
function rebuild(reset=true){
 for(const s of Object.values(panels)){
  s.view=view;s.tissue=$('#host').checked;s.roof=$('#roof').checked
  s.panel.querySelector('.ib-selects').hidden=['array','atlas'].includes(view)
  if(view==='array'){s.array.last=-1;s.array.visual.enter(reset)}
  else s.scene.setup(s,reset)
 }
 render()
}
let batch,signature=''
function abortBatch(){
 batch?.terminate();batch=null
 $('#sweep').disabled=false;$('#batch').hidden=true;$('#downloadBatch').hidden=true
}
function runBatch(){
 const cell=cells.get($('#specimen').value)
 if(!cell)return
 abortBatch()
 const specimen=$('#specimen').value,gap=+$('#gap').value,rate=+$('#rate').value
 const results=[],scores=[0,0],note=$('#batch span')
 $('#batch').hidden=false;$('#sweep').disabled=true
 note.textContent='Comparing both directions across 32 seeds…'
 const fail=()=>{abortBatch();$('#batch').hidden=false;note.textContent='Parallel calculation unavailable. New path still runs one paired trial.'}
 try{
  batch=new Worker(new URL('./assay-worker.js',import.meta.url),{type:'module'})
  batch.onerror=fail
  batch.onmessage=({data:{seed,results:r}})=>{
   results.push([specimen,gap,rate,seed,...r.flat()])
   r.forEach(([d],i)=>scores[i]+=Number(d!=null))
   note.textContent='Within 8 µm by day 90 · A '+scores[0]+' of '+seed+' · B '+scores[1]+' of '+seed+'. '+(seed===32?'Geometry only. The same 32 seeds are used for each setting.':'Testing…')
   if(seed===32){
    batch.terminate();batch=null;$('#sweep').disabled=false;$('#downloadBatch').hidden=false
    $('#downloadBatch').onclick=()=>csv('atlas-'+specimen+'-paths',[['specimen','gap_um','speed_um_per_day','seed','out_day_near','out_closest_um','in_day_near','in_closest_um'],...results])
   }
  }
  batch.postMessage({cell,gap,rate})
 }catch{fail()}
}
function updateAssay(){
 const gap=Number($('#gap').value),rate=Number($('#rate').value)
 $('#gapText').textContent=gap+' µm';$('#rateText').textContent=rate+' µm/day'
 const id=$('#specimen').value,cell=cells.get(id)
 const key=[id,gap,rate].join('/')
 if(signature!==key){abortBatch();signature=key}
 if(!cell||view!=='atlas')return
 const option=$('#specimen').selectedOptions[0]
 $('#atlasnote').innerHTML='Specimen '+id+' · soma radius '+cell.radius.toFixed(2)+' µm · spans '+cell.spans.map(Math.round).join(' × ')+' µm · <a href="'+option.dataset.source+'">Morphology source ↗</a>'
 for(const s of Object.values(panels)){
  s.cell=cell;s.gap=gap;s.trial=graft(cell,s.id,gap,rate,seed)
 }
 rebuild()
}
async function loadCell(){
 const id=$('#specimen').value,req=++request
 abortBatch()
 if(!cells.has(id)){
  for(const s of Object.values(panels)){s.cell=null;s.trial=null}
  rebuild();$('#atlasnote').textContent='Reading the original atlas morphology…'
  try{
   const url='/models/cortex/'+$('#specimen').selectedOptions[0].dataset.set+'/'+id+'.swc'
   cells.set(id,parseSWC(await (await get(url)).text()))
  }catch(e){
   if(req===request){$('#atlasnote').textContent='This reconstruction could not be read. Choose a different atlas cell.';for(const s of Object.values(panels))s.panel.querySelector('.ib-status').textContent='Reconstruction unavailable.'}
   return
  }
 }
 if(req===request)updateAssay()
}
function setView(v){
 if(view==='array'&&v!=='array')for(const s of Object.values(panels))s.array.visual.leave()
 view=v
 for(const el of all('[data-full]'))el.hidden=v!=='array'
 for(const b of all('[data-view]'))b.setAttribute('aria-pressed',b.dataset.view===v)
 $('#assay').hidden=v!=='atlas'
 $('#roof').parentElement.hidden=!['array','bridge','well'].includes(v)
 legend()
 if(v==='atlas')loadCell()
 else {abortBatch();rebuild()}
}
function init(){
 for(const id of plates){
  const panel=$('.ib-panel[data-side='+id+']'),out=id==='out'
  const s=panels[id]={panel,id,out,data,view,tissue:true,roof:false,scene:makeScene(panel)}
  const box=panel.querySelector('.ib-design')
  for(const key of out?['D30','D16','D38','basal']:['wall','flare','slot','narrow'])box.add(opt(key,names[key]))
  box.onchange=()=>choose(id,box.value)
  panel.querySelector('.ib-case').onchange=e=>choose(id,s.key,Number(e.target.value))
  choose(id,out?'D30':'wall')
 }
 reference(data);legend();render()
 $('#histology').ontoggle=()=>{
  const img=$('#histPhoto')
  if($('#histology').open&&!img.src){img.onerror=()=>img.hidden=true;img.src=data.nerve.source.image}
 }
 window.addEventListener('biohybrid:section',event=>{
  if(event.detail!=='growth')stop()
  else if(document.querySelector('#inn').offsetWidth) {
   for(const s of Object.values(panels))s.scene.resize()
   render()
  }
 })
 for(const id of ['arrayData','arraySettings','census']){
  document.getElementById(id)?.addEventListener('biohybrid:reveal',()=>{
   if(view!=='array')setView('array')
   if(id==='arraySettings')$('#arraySettings').open=true
  })
 }
 $('#play').disabled=false;$('#play').onclick=play
 $('#restart').onclick=()=>{seek(0);play()}
 $('#clock').oninput=e=>seek(e.target.value)
 for(const b of all('[data-day]'))b.onclick=()=>seek(b.dataset.day)
 for(const b of all('[data-view]'))b.onclick=()=>setView(b.dataset.view)
 for(const b of all('button[data-layout]'))b.onclick=()=>{
  for(const btn of all('button[data-layout]'))btn.setAttribute('aria-pressed',b===btn)
  $('#plates').dataset.layout=b.dataset.layout
  for(const s of Object.values(panels))s.scene.resize()
  render()
 }
 $('#labels').onchange=e=>{for(const s of Object.values(panels))s.scene.labels(e.target.checked)}
 $('#host').onchange=$('#roof').onchange=()=>rebuild(false)
 $('#tryAtlas').onclick=()=>{setView('atlas');$('#growth').scrollIntoView()}
 $('#specimen').onchange=loadCell
 $('#rate').onchange=$('#gap').onchange=updateAssay
 $('#rate').oninput=e=>$('#rateText').textContent=e.target.value+' µm/day'
 $('#gap').oninput=e=>$('#gapText').textContent=e.target.value+' µm'
 $('#sweep').onclick=runBatch
 $('#resample').onclick=()=>{seed++;updateAssay()}
 $('#fit').onclick=()=>{if(day<Math.max(...Object.values(panels).map(s=>s.trial?.path[0][0]||0)))seek(90);for(const s of Object.values(panels))s.scene.focus(day)}
 $('#load').hidden=true
 $('#assayMethods').innerHTML='<p>In A, the original path is cut at 495 µm. From its first outlet day, a separate seeded walk advances 12 µm per day with correlated changes in direction. It has no homing signal, tissue barrier or synaptic rule. Death removes the path. B interpolates the host path from the collector to the sampled side opening. Background fibers illustrate local bundle density. Only the highlighted approach uses the selected host timing.</p><p>The atlas test leaves the mature soma and dendrites fixed. A new process starts between days 1 and 8. It follows a noisy axis at the chosen speed, without steering toward targets. We measure the smallest segment-to-segment separation reached so far. Test 32 paths varies both bundle positions and growth walks using matched seeds 1 through 32. These fractions describe sensitivity to those assumptions. The fiber bundle is placed at the centroid of traced profile 8. The source axon is omitted so it cannot be mistaken for new growth. Diameters of thin processes are enlarged for visibility. The 8 µm screen does not account for surface radii, cell identity, synaptogenesis or conduction. It does not change survival or electrical results. Neighboring cortical dendrites may already extend into the test bundle at small gaps.</p><p>One section is extended along the nerve axis for both assemblies. Centering its outline on B gives 105 of 160 inlet centers inside the selected profiles. This is an illustrative alignment, independent of simulated guide admission. The receiver model is local to a station. Its processes can continue beyond the modeled guide ends.</p>'
 const p=new URLSearchParams(location.search)
 const replay=fullArrays(panels,{seek,render,stop,day:()=>day})
 setView(p.get('view')==='tile'?'nerve':['atlas','well','bridge'].includes(p.get('view'))?p.get('view'):'array')
 const section=document.getElementById(location.hash.slice(1))
 if(section?.closest('#inn') && !document.getElementById('inn').hidden){
  section.dispatchEvent(new Event('biohybrid:reveal'))
  if(section.id!=='growth')section.scrollIntoView({block:'start'})
 }
 if(p.has('day')&&Number.isFinite(+p.get('day')))seek(Math.min(90,Math.max(0,+p.get('day'))))
 return row=>{
  if(view!=='array')setView('array')
  $('button[data-layout=both]').click()
  replay(row)
  seek(90)
 }
}
export const ready=Promise.all(['out','inbound','nerve','registration'].map(json)).then(([out,incoming,nerve,reg])=>{
 data={out,in:incoming,nerve,reg};return init()
}).catch(e=>{
 console.error(e)
 $('#load').hidden=false
 $('#load').innerHTML='The simulation could not start. <a href="">Reload the study</a> or use the methods and data links below.'
})
