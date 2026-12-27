// The eye, specimen, pathway panels and stimulus monitors use one graph, trial,
// time axis and input. Implant trials accept a snapshot of this input.
import './common/eye.js'
import './phys/engine.js'
import './phys/relay.js'
import {get,loader,fragment} from './loader.js'
import {createSpecimen} from './specimen.js'
import {createPathways} from './pathways.js'
import {monitors} from './monitors.js'
import {mediaLibrary} from './media.js'
import {compareRoutes} from './compare.js'
import {interfaces} from './interfaces.js?v=trials-2'
const P=globalThis.PathLab
const url=name=>new URL(name,import.meta.url).href
const views=[
 ['Together','Together','Tissue'],['Eye','Eye','Eye'],['Ray','Pupil rays',1,'Eye'],['Atlas','Atlas','Atlas'],
 ['Mosaic','Mosaic','Mosaic'],['Images','Image map',0,'Mosaic'],['Tissue','Tissue','Tissue'],['Route','3D route',2,'Tissue'],
 ['Circuit','Circuit','Circuit'],['Signals','Signals',3,'Circuit'],['Spikes','Spikes','Spikes'],['Field','Field','Field'],
 ['Axons','Axons',4],['LGN','LGN & V1',5],['Test','Feature test',6],['Scan','Scan & decode',7]
]
const options={Together:['Together','Tissue','Route'],Eye:['Eye','Ray'],Mosaic:['Mosaic','Images'],Tissue:['Tissue','Route','Together'],Circuit:['Circuit','Signals']}
const info={
 F:'The letter spans 122 µm. Each output is placed at the projected location of its input cone.',
 reverse:'The spot appears at 120 ms, changes sign at 500 ms and ends at 880 ms.',
 spot:'A circular patch steps away from the adapting background for 760 ms.',
 field:'All receptors see the same spatial contrast.',ring:'The outer radius is twice the inner radius.',
 edge:'Opposite contrasts on the two sides of a straight edge.',bar:'The center travels 360 µm in 760 ms.',
 grating:'The period controls spatial frequency. Drift is in cycles per second.',
 photo:'The source is resampled in the image plane. Receptors use linear luminance relative to 50% gray.',
 video:'Successive frames change light input. Adaptation and synaptic state carry through time.'
}
const clamp=(a,x,y)=>Math.min(y,Math.max(x,a))
const labels={argus:'Epiretinal',prima:'Photovoltaic',opto:'Optogenetic',hybrid:'Combined',supra:'Suprachoroidal'}
export async function init(el) {
 const $=id=>el.querySelector('#'+id)
 const msg=t=>{$('vl-status').textContent=t}
 const loading=$('vl-process')
 const show=(title,content)=>{
    $('vl-title').textContent=title
    const area=$('vl-content')
    if(typeof content==='string')area.innerHTML=content
    else area.replaceChildren(content)
    if(!$('vl-dialog').open)$('vl-dialog').showModal()
    $('vl-dialog').scrollTop=0
 }
 const close=()=>$('vl-dialog').close()
 $('vl-close').onclick=close
 const error=e=>{
   console.error(e)
   msg(e.message||String(e))
   if(!loading.hidden)loading.querySelector('span').textContent=e.message||String(e)
 }
 const anchor=id=>{
   const target=document.getElementById(id)
   if(target)target.scrollIntoView({block:'start'})
 }
 const jump=name=>{
   if($('workbench').classList.contains('expanded')&&name!=='vision')expand(false)
   anchor(name)
 }
 function expand(force){
    const b=$('workbench'),value=b.classList.toggle('expanded',force??!b.classList.contains('expanded'))
    $('expand-action').textContent=value?'Restore ↙':'Expand ↗'
    if(!value)anchor('vision')
    else b.scrollTop=0
 }
 $('workbench').querySelector('a[href="#rd-lab"]')?.addEventListener('click',event=>{
   if(!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey&&$('workbench').classList.contains('expanded'))expand(false)
 })
 const nav=el.querySelectorAll('.vl-index a')
 const updateIndex=()=>{
   let here='vision'
   // Implant trials sits outside the eye viewer. An unavailable chapter
   // should never prevent the specimen from starting.
   for(const link of nav){
     const section=document.getElementById(link.hash.slice(1))
     if(section && section.getBoundingClientRect().top<window.innerHeight*.38)here=section.id
   }
   for(let a of nav)if(a.hash==='#'+here)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
 }
 window.addEventListener('scroll',updateIndex,{passive:true});updateIndex()
 const load=loader(part=>{loading.querySelector('progress').value=part*95})
 const worker=new Worker(url('phys/worker.js'))
 let job=0, trial, cfg={...P.defaults},lastVisual={...cfg},queued,serialRunning=false
 let lab,path,tiles,device,media,active='Together',stopAtEnd=false,activePanel='specimen',touching=false
 let time=440,running=!matchMedia('(prefers-reduced-motion:reduce)').matches,last=0,repaint=true,onscreen=true,unresolved=true
 let imageTick='',project,projected,focus,scanning=false
 const monitor=document.createElement('canvas')
 monitor.width=270;monitor.height=160
 const rgba=monitor.getContext('2d',{willReadFrequently:true})
 const cached=rgba.createImageData(270,160),tiny=$('tiny-input').getContext('2d')
 const isScene=()=>cfg.stim==='photo'||cfg.stim==='video'
 // The preview holds the chosen target before/after exposure. Actual catches return to baseline.
 function image(){
   const pos=cfg.stim==='video'?P.frameIndex(cfg,time):cfg.stim==='reverse'?+(time>=500):['bar','grating'].includes(cfg.stim)?Math.round(time/8):0
   const stamp=job+':'+pos
   if(imageTick===stamp||!project)return monitor
   imageTick=stamp
   let raw=cfg.stim==='video'?cfg.video.frames[pos]:cfg.stim==='photo'?cfg.photo:null
   const l=cached.data
   for(let j=0;j<43200;j++){
     const x=j%270,y=Math.floor(j/270)
     if(raw&&!cfg.cx&&!cfg.cy){
       l[j*4]=raw[j*4];l[j*4+1]=raw[j*4+1];l[j*4+2]=raw[j*4+2]
     }else{
       const lum=clamp(.5+.5*cfg.contrast*project(x-134.5,y-79.5,time),0,1)
       const q=8+240*lum
       l[j*4]=q;l[j*4+1]=q;l[j*4+2]=q
     }
     l[j*4+3]=255
   }
   rgba.putImageData(cached,0,0);tiny.drawImage(monitor,0,0)
   return monitor
 }
 function sample(x,y){
   if(!projected||x<175||x>=445||y< -80||y>=80)return 0
   return clamp(.5+.5*lastVisual.contrast*projected(x-310,y,time),0,1)
 }
 const seek=(v,freeze=true)=>{time=clamp(v,0,1200);if(freeze)running=false;repaint=true}
 const toggle=()=>{if(lab?.touring)return;running=!running;if(time>=1200){time=0;if(cfg.video?.carry&&!cfg.implant)solve({stim:'video'})};repaint=true}
 const pause=()=>{running=false;repaint=true}
 const openDoc=async tag=>{
   const t=tag==='fields'?'Stimulation models & validation':'Model audit & sources'
   show(t,'<p>Opening methods…</p>')
   try{const d=await get('methods/'+tag+'.html');if($('vl-dialog').open&&$('vl-title').textContent===t)show(t,await d.text())}catch(e){error(e)}
 }
 const query=new URLSearchParams(location.search)
 const parts=interfaces({el,$,show,close,jump,sample,url,openDoc,error,go,choose:selectFrom,seek,
    name:()=>($('vl-source').selectedOptions[0]?.textContent||'Image')+' · '+Math.round(time)+' ms',
    onPulse(pulse,key){pause();time=120;solve({...lastVisual,implant:pulse});go('Together');jump('vision')},
    onFrame:()=>image()
 })
 device=parts
 media=mediaLibrary({el,$,msg,error,url,show,close,commit:applyMedia,onClose:()=>{syncControls();repaint=true}})
 let early=null
 el.addEventListener('click',e=>{
   const act=e.target.closest('[data-vaction]')?.dataset.vaction
   if(!act)return
   e.preventDefault()
   if(!lab||!path||!trial){early=act;msg('Waiting for the first trial…');return}
   action(act)
 })
 const [graph,mesh,arc,axons,sr,pr]=await Promise.all([
   load('graph'),load('mesh'),load('arc'),load('axons'),
   fragment($('specimen'),'specimen'),fragment($('pathways'),'pathways')
 ])
 const z=P.graph(graph),C=graph.cells,n=C.length
 const data={graph,mesh,arc,axons,z}
 loading.querySelector('span').textContent='Calculating receptor and ganglion responses…'
 worker.postMessage({task:'init',g:graph,lean:true})
 function post(q){
   if(q.task==='trace'||q.task==='read'){
     if(serialRunning||!trial)return
     q.ids=[...new Set([q.id,lab?.selected,path?.id,path?.gid].filter(i=>i!=null))]
   }
   worker.postMessage(q)
 }
 function note(s){return s.rgb?'Three equal-power RGB primaries use separate point spread functions. The 543 nm band provides the reference view.':s.implant?'Single implant pulse. Optical signals are held at their adapted baseline.':info[s.stim]}
 const api={...data,load,post,solve,seek,pause,toggle,image,error,note,three:()=>el.loadThree(),
   hasMedia:kind=>media.kind===kind,media:()=>media.open(),audit:()=>openDoc('all'),time:()=>time,
   getScan:async()=>{msg('Reading 1,120 stored trials…');const pair=await Promise.all([load('scan'),load('wide')]);status();return pair},
   needField:()=>tiles?.needField(),touring(v){pause();repaint=true; $('tour-action').textContent=v?'End tour':'Follow light'},
   tourTime(t){seek(t)}
 }
 lab=createSpecimen(sr,{...api,visible:()=>activePanel==='specimen'&&onscreen,
   selected:i=>{if(!touching&&path)syncCell(i)},
   view:k=>{if(!lab||touching)return;if(k==='Tissue'&&active==='Together'&&!lab.touring)return;activate(k)}
 })
 path=createPathways(pr,{...api,visible:()=>activePanel==='pathways'&&onscreen,
   selected:(i,g)=>{if(!touching)syncLab(i,g)},
   view:k=>{if(!touching)activate(views.find(v=>v[2]===k)[0])}
 })
 tiles=monitors(sr,{...data,time:()=>time,trial:()=>trial,id:()=>path.id,gid:()=>path.gid,route:()=>path.route,rows:()=>path.tipOrder,
   enabled:()=>active==='Together',choose:selectFrom,getProbe:()=>lab.probe,probe:lab.requestProbe,camera:()=>lab.camera,image,go,seek})
 function syncLab(i,g){
   touching=true
   try{if(lab.selected!==i)lab.select(i)}finally{touching=false}
   repaint=true;tiles?.reset()
 }
 function syncCell(i){
   const c=C[i]
   if(!c||!trial)return
   let l=i,a=null
   if(P.rgc(c)){const same=z.from(path.id).some(u=>u.route.at(-1)===i);l=same?path.id:z.rows[i].list[0].route[0];a=i}
   else if(!P.sensor(c)){
     if(c.parentCone!=null){l=c.parentCone;a=z.from(l).find(p=>p.route.includes(i))?.route.at(-1)}
     else return
   }
   touching=true
   try{path.choose(l,a,false)}finally{touching=false}
   repaint=true;tiles?.reset()
 }
 function selectFrom(i,a){
    if(!trial||!C[i])return
    if(a!=null)path.choose(i,a)
    else {lab.select(i);repaint=true}
 }
 function status(){
   if(!trial||serialRunning)return
   if(active==='Scan'){msg('Stored daylight sweeps · 432 sites per radius');return}
   msg(trial.stats.spikeCount.toLocaleString()+' spikes  ·  '+z.G.reduce((v,i)=>v+(trial.spikes[i].length>0),0).toLocaleString()+' active axons  ·  '+(cfg.implant?'single pulse':cfg.stim==='video'?'video '+(cfg.video.index+1||1):'1.2 s'))
 }
 function sourceName(){
   return isScene()?media.title:info[cfg.stim]?.split('.')[0]||'Source'
 }
 function syncControls(){
   const s=$('vl-source')
   let opt=s.querySelector('[data-scene]')
   if(opt)opt.remove()
   if(media.kind){
     opt=new Option(media.title,media.kind);opt.dataset.scene='1';s.add(opt,0)
   }
   s.value=cfg.stim;$('vl-day').value=cfg.mode
   $('vl-focus').value=(!cfg.focus&&!cfg.demand?'0':cfg.demand===3&&cfg.focus===0?'1':cfg.demand===3&&cfg.focus===3?'2':'3')
   $('vl-source-name').textContent=isScene()?(cfg.stim==='video'?(cfg.video.index+1||1)+' / '+(cfg.video.windows||1)+' · '+cfg.video.frames.length+' frames':'270 × 160 px')+(cfg.rgb?' · RGB':''):''
   $('vl-source-name').title=sourceName()
   updateClock()
 }
 function begin(){
   serialRunning=true
   const next=queued;queued=null
   post({task:'solve',job:next.job,id:path.id,ids:[lab.selected,path.id,path.gid],s:next.cfg})
 }
 function solve(opts={},continuing=false) {
   const next=P.normalize({...cfg,implant:undefined,...opts})
   if(!opts.implant)delete next.implant
   if(next.stim==='photo'){next.photo=media.photo;if(!next.photo)return media.open()}else delete next.photo
   if(next.stim==='video'){
      next.video=continuing?opts.video:media.segment(0)
      if(!next.video)return media.open()
   }else delete next.video
   if(!next.implant)lastVisual={...next}
   cfg=next;job++;repaint=true
   project=P.stimulus(cfg);projected=project
   imageTick='';image()
   lab.configure(cfg,job);path.configure(cfg,job)
   syncControls();msg(next.implant?'Integrating the pulse…':'Solving 8,701 neurons…')
   queued={cfg,job}
   if(!serialRunning)begin()
 }
 function applyMedia(){
   if(lab.touring)lab.tour()
   time=240;running=true
   solve({stim:media.kind,rgb:media.rgb,cx:0,cy:0,contrast:.8})
   go('Together');jump('vision')
 }
 const restore=()=>{time=440;solve({...lastVisual});go('Together')}
 function driveWindow(p){
   const w=p.settings?.width||1
   return p.mode==='hybrid'?Math.max(8,2*w):['argus','supra'].includes(p.mode)?2*w:w
 }
 function pulseNotice(){
   const q=$('vl-pulse'),s=trial.stats.implant
   q.hidden=!s
   if(!s){q.replaceChildren();return}
   q.innerHTML='<b>'+labels[s.mode]+' · single pulse at 120 ms</b> &nbsp; <button>Restore light</button><button>Compare routes</button><button>View field ↓</button><p>Photoreceptor drive is silenced. Outer cell values are inactive reference states. The model tests changes at bipolar terminals and ganglion somas. It omits direct axon recruitment and cannot predict clinical response.</p>'
   q.querySelector('b').textContent+=' · '+({all:'both populations',direct:'ganglion input',network:'bipolar input'})[cfg.implant.pathway||'all']
   if(s.limited)q.querySelector('p').textContent+=' The ±12 mV numerical bound affected '+s.limited+(s.limited===1?' cell.':' cells.')
   const b=q.querySelectorAll('button');b[0].onclick=restore;b[1].onclick=()=>compareRoutes({graph,trial,cfg,z,id:path.gid,show,close,dialog:$('vl-dialog'),select:i=>{path.choose(i);go('Axons');jump('vision')},url});b[2].onclick=()=>jump('fields')
 }
 worker.onerror=e=>error(Error(e.message))
 worker.onmessage=e=>{
   const d=e.data
   if(d.task==='solve'||d.data||d.error&&d.job===job&&!trial){
     serialRunning=false
     if(queued){begin();return}
   }
   if(d.job!==job)return
   if(d.error){error(Error(d.error));lab.receive(d);path.receive(d);return}
   if(d.data){
     trial=d.data;unresolved=false
     if(cfg.implant)time=120+Math.min(3,driveWindow(cfg.implant)*.5)
   }
   const getTrace=i=>{
     const trace=d.traces?.[i]||(d.trace?.id===i?d.trace:null)
     return trace?P.completeTrace(trial,trace):null
   }
   path.receive({...d,trace:getTrace(path.id)})
   lab.receive({...d,trace:getTrace(lab.selected)})
   if(d.data){
     loading.hidden=true;tiles.reset();pulseNotice();status();repaint=true
     device.ready(data);device.update();updateClock();drawWave()
     if(early){const a=early;early=null;action(a)}
     if(focus){const k=focus;focus=null;go(k)}
   }
   if(d.probe||d.profile)tiles.reset()
   if(d.diff)msg(d.diff.changed+' axons changed spike count · '+d.diff.timing+' timing changes')
 }
 const byName=k=>views.find(a=>a[0]===k)
 function go(k){
   if(unresolved||serialRunning){focus=k;return}
   if(lab.touring)lab.tour()
   if(k==='Scan'&&!path.scansReady&&!scanning){
     scanning=true;api.getScan().then(([a,b])=>{path.readyScans(a,b);scanning=false;go(k)}).catch(e=>{scanning=false;error(e)})
     return
   }
   const row=byName(k);if(!row)return
   activate(k)
   touching=true
   try{
     if(activePanel==='specimen')lab.view(row[2])
     else path.goto(row[2])
   }finally{touching=false}
   controls();mark()
 }
 function mark(){
   if(!lab||!path)return
   if(activePanel==='specimen'){lab.resize();lab.mark()}
   else{path.resize();path.mark()}
   tiles?.reset();repaint=true
 }
 function activate(k){
   active=k
   const group=byName(k)
   activePanel=typeof group[2]==='string'?'specimen':'pathways'
   $('specimen').classList.toggle('rest',activePanel!=='specimen')
   $('pathways').classList.toggle('rest',activePanel!=='pathways')
   $('specimen').classList.toggle('gallery',active==='Together')
   for(const b of $('vl-views').children)b.setAttribute('aria-pressed',String(b.dataset.key===(group[3]||k)))
   $('vl-clock').hidden=k==='Scan'
   if(k==='Scan')pause()
   controls();status()
 }
 function controls(){
   if(!lab||!path)return
   const ext=$('vl-extras'),group=byName(active)[3]||active
   ext.replaceChildren()
   function sub(text,cb,checked,later){
     let b=document.createElement('button');b.textContent=text
     if(checked!==undefined)b.setAttribute('aria-pressed',String(!!checked))
     if(later)b.classList.add('vl-later')
     b.onclick=()=>{cb();controls()}
     ext.append(b)
   }
   const which=options[group]
   if(which)for(let k of which){
     const label=k==='Together'?'Linked plates':k==='Eye'?'Eye section':k==='Ray'?'Pupil rays & transit':byName(k)[1]
     sub(label,()=>go(k),active===k)
   }
   if(active==='Tissue'||active==='Together'){
     if(active==='Together')sub(tiles?.expanded?'Four charts':'All nine charts',()=>{tiles.toggle();mark()},tiles?.expanded)
     for(let [k,l]of [['type','Identity'],['v','Voltage'],['activity','Activity']])sub(l,()=>lab.paint(k),lab.color===k,k==='type')
     sub('One pathway',()=>{lab.extent('path');lab.paint('activity')},lab.extentName==='path')
     sub('All cells',()=>{sr.getElementById('glia').checked=true;lab.extent('full')},lab.extentName==='full')
     sub('Slice',()=>lab.extent('slab'),lab.extentName==='slab')
   }else if(active==='Eye'||active==='Ray'){
     sub('Near object',()=>solve({demand:3,focus:0}),cfg.demand===3&&!cfg.focus,true)
     sub('Match focus',()=>solve({focus:cfg.demand}),cfg.demand===cfg.focus)
   }else if(group==='Mosaic'||group==='Circuit'){
     sub('Go to #366',()=>selectFrom(366,5233),false,true)
     sub('Axon links',()=>path.links())
   }else if(!which){
     const captions={Atlas:'Rotate the cutaway and locate the modeled patch.',Spikes:'Ganglion spike times and recent activity',Field:'The extracellular field from photoreceptor currents',Axons:'Input centers, local fibers and spike times',LGN:'From retina to visual cortex',Test:'Remove a feature and compare every spike train.',Scan:'Fixed trials · independent of live settings'}
     const small=document.createElement('span');small.className='vl-subhead';small.textContent=captions[active]||'';ext.append(small)
     if(active==='Field')sub('Implant fields ↓',()=>jump('fields'),undefined,true)
     else if(active==='Spikes')sub('Spike times ↓',()=>path.save('events'),undefined,true)
     else if(active==='Atlas')sub('Enter tissue',()=>go('Tissue'),undefined,true)
     else if(active==='Scan')sub('Scan protocol',()=>openDoc('scan'),undefined,true)
     else sub('Model audit',()=>openDoc('all'),undefined,true)
   }
 }
 for(let [key,title,mode,group]of views){
   if(group)continue
   const b=document.createElement('button');b.textContent=title;b.dataset.key=key
   b.onclick=()=>go(key);$('vl-views').append(b)
 }
 function settings(){
   const s=cfg,field=[
    ['contrast','Contrast',-1,1,.05,''],['radius','Radius or half-width',1,135,1,'µm'],['cx','Center right',-135,135,.1,'µm'],['cy','Center down',-80,80,.1,'µm'],
    ['angle','Motion or edge angle',-180,180,1,'°'],['period','Grating period',10,160,1,'µm'],['frequency','Drift',0,12,.5,'Hz'],
    ['pupil','Pupil diameter',1,7,.25,'mm'],['demand','Object demand',0,6,.25,'D'],['focus','Accommodation',0,6,.25,'D']]
   const frame=document.createElement('form')
   frame.className='vl-settings'
   frame.innerHTML='<p>'+note(s)+'</p><div class="vl-bounds">'+field.filter(([k])=>
     k==='radius'?['bar','reverse','spot','ring'].includes(s.stim):k==='angle'?['bar','edge','grating'].includes(s.stim):
     ['period','frequency'].includes(k)?s.stim==='grating':true).map(([k,l,a,b,st,u])=>
     '<label>'+l+' '+u+'<input name="'+k+'" type="number" value="'+s[k]+'" min="'+a+'" max="'+b+'" step="any"></label>').join('')+
     '<label>Wavelength<select name="color"><option value="white">White · 543 nm optics</option><option value="blue">Blue · 458 nm</option><option value="green">Green · 543 nm</option><option value="red">Red · 632.8 nm</option></select></label>'+
     '<label>Optical offsets<select name="psfN"><option value="128">128 · standard</option><option value="1024">1,024 · dense</option></select></label></div>'+
     [['surround','Horizontal feedback'],['inhibition','Amacrine inhibition'],['aperture','Integrate across receptor apertures']].map(([k,l])=>'<label class="vl-toggle"><input type="checkbox" name="'+k+'" '+(s[k]?'checked':'')+'>'+l+'</label>').join('')+
     '<p>The denser calculation can take longer, especially for video. Pupil size changes the blur at a fixed adapting light level. A custom trial restarts the time course.</p>'+
     '<button type="submit" class="vl-ink">Run trial</button> <button type="button" id="vl-reset">Restore letter F</button>'
   frame.elements.color.disabled=s.rgb;frame.elements.color.value=s.color;frame.elements.psfN.value=s.psfN
   frame.onsubmit=e=>{
     e.preventDefault()
     const o=Object.fromEntries(new FormData(frame))
     for(let key of Object.keys(o))if(key!=='color')o[key]=Number(o[key])
     for(const key of ['surround','inhibition','aperture'])o[key]=Number(frame.elements[key].checked)
     o.radial=o.psfN===128?3:4;o.sectors=o.psfN===128?8:12
     close();seek(440,false);solve(o)
   }
   frame.querySelector('#vl-reset').onclick=()=>{selectFrom(366,5233);seek(440);close();solve({...P.defaults,radial:3,sectors:8})}
   show('Stimulus & optics',frame)
 }
 function action(k){
   if(k==='gallery')return media.open()
   if(k==='settings')return settings()
   if(k==='tour'){
     if(lab.touring)lab.tour()
     else {go('Eye');lab.tour()}
     jump('vision')
   }
   if(k==='expand')expand()
   if(k==='restart')seek(0)
   if(k==='route'){go('Route');jump('vision')}
   if(k==='apply')device.apply()
   if(k==='guide')lab.guide()
   if(k==='audit')openDoc('all')
   if(k==='field-method')openDoc('fields')
   if(k==='data')lab.openStudies().catch(error)
   if(k==='export')path.exportMenu()
   if(k==='brain'){go('LGN');jump('vision')}
   if(k==='decode'){go('Scan');jump('vision')}
 }
 function drawWave(){
   const a=$('vl-wave'),w=a.clientWidth,h=34
   if(!w||!trial)return
   const d=Math.min(2,devicePixelRatio||1)
   a.width=Math.round(w*d);a.height=h*d
   const c=a.getContext('2d');c.scale(d,d)
   const at=path.gid,start=cfg.implant?120:P.windowFor(cfg)[0],end=cfg.implant?120+driveWindow(cfg.implant):P.windowFor(cfg)[1]
   c.fillStyle='#579a9838';c.fillRect(w*start/1200,0,w*(end-start)/1200,h)
   if(cfg.stim==='reverse'&&!cfg.implant){c.fillStyle='#d386493d';c.fillRect(w*500/1200,0,w*380/1200,h)}
   const light=document.documentElement.dataset.theme!=='dark'
   c.strokeStyle=light?'#16605a':'#9adad3';c.lineWidth=1.3;c.beginPath()
   for(let j=0;j<301;j++)c.lineTo(w*j/300,8+h*clamp((-50-trial.voltages[j*n+at])*.033,0,.68))
   c.stroke()
   c.fillStyle=light?'#953412':'#ffa56a'
   for(const sp of trial.spikes[at])c.fillRect(w*sp/1200,1,1.6,9)
   a.title='Ganglion #'+at+' · membrane potential and spikes'
 }
 let lastAx,lastJob
 function updateClock(){
   if(!path)return
   $('vl-play').textContent=running?'Ⅱ':'▶';$('vl-play').setAttribute('aria-label',running?'Pause trial':'Play trial')
   $('vl-slider').value=time
   $('vl-time').textContent=Math.round(time)+' ms'
   const phase=cfg.implant?(time<120?'Rest':time<=120+driveWindow(cfg.implant)?'Pulse':'Recovery'):P.visible(cfg,time)?cfg.stim==='reverse'&&time>=500?'Reversed':cfg.stim==='video'?'Frame '+(P.frameIndex(cfg,time)+1):'Stimulus':'Baseline'
   $('vl-phase').textContent=phase
   if(path.gid!==lastAx||job!==lastJob){drawWave();lastAx=path.gid;lastJob=job}
   const r=path.route,caption=(C[r[0]].type==='cone'?'Cone ':'Rod ')+r[0]+' → '+path.gid
   if($('vl-route').textContent!==caption)$('vl-route').textContent=caption
   if(project)image()
 }
 $('vl-slider').oninput=e=>seek(+e.target.value)
 $('vl-play').onclick=toggle
 $('vl-day').onchange=e=>solve({mode:e.target.value})
 $('vl-focus').onchange=e=>{const k=+e.target.value;solve({demand:k?3:0,focus:k===2?3:0})}
 $('vl-source').onchange=e=>{
   const k=e.target.value
   if(k==='media'){e.target.value=cfg.stim;return media.open()}
   seek(440,false);solve({stim:k,rgb:media.kind===k&&media.rgb,cx:0,cy:0,radius:k==='bar'?22:30})
 }
 new ResizeObserver(()=>{drawWave();repaint=true}).observe($('vl-clock'))
 new MutationObserver(drawWave).observe(document.documentElement,{attributeFilter:['data-theme']})
 new IntersectionObserver(([a])=>{onscreen=a.isIntersecting;if(onscreen)mark()},{rootMargin:'160px'}).observe($('workbench'))
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&$('workbench').classList.contains('expanded')&&!el.querySelector('dialog[open]')&&!path.blocked&&!lab.blocked)expand(false)
   if(e.defaultPrevented||e.key!==' '||!onscreen||!trial||el.querySelector('dialog[open]')||lab.touring||path.blocked||lab.blocked)return
   if(e.composedPath().some(t=>['SELECT','BUTTON','INPUT','A','TEXTAREA','SUMMARY'].includes(t.tagName)))return
   if($('workbench').getBoundingClientRect().bottom<window.innerHeight*.42)return
   e.preventDefault();toggle()
 })
 function advance(){
   const v=cfg.video
   if(v?.openEnd&&!cfg.implant){
     const next=media.segment(v.index+1)
     if(next){seek(0,false);solve({...cfg,video:next},true);return}
   }
   if(v?.carry){pause();seek(1200);return}
   if(stopAtEnd){seek(1200);return}
   seek(0,false)
 }
 function frame(now){
   requestAnimationFrame(frame)
   const dt=clamp(now-last,0,100);last=now
   if(!onscreen||document.hidden||!trial)return
   const modal=path.blocked||lab.blocked||el.querySelector('dialog[open]')
   if(running&&!modal&&!serialRunning&&!lab.touring&&active!=='Scan'){
     time+=dt*Number($('vl-rate').value)
     if(time>=1200)advance()
     repaint=true
   }
   if(repaint||lab.touring){updateClock();repaint=false}
   if(activePanel==='specimen')lab.loop(now)
   else path.loop(now)
   tiles.frame(now)
 }
 function updateSurface(){if(active==='Together'||active==='Tissue')controls()}
 sr.getElementById('paint').addEventListener('change',updateSurface)
 sr.getElementById('extent').addEventListener('change',updateSurface)
 activate('Together')
 solve({...P.defaults})
 requestAnimationFrame(frame)
 const legacyMode=new Map([['electrical','argus'],['photovoltaic','prima'],['optogenetic','opto'],['hybrid','hybrid']]).get(query.get('technology'))
 if(legacyMode&&!location.hash&&!query.has('interface')){
   device.fields(legacyMode)
   jump('fields')
 }
 if(byName(query.get('view')))focus=query.get('view')
 if(['argus','prima','supra','hybrid','opto'].includes(query.get('interface'))){
    const key=query.get('interface')
    if(location.hash==='#surgery')device.route(key)
    else device.fields(key)
 }
 if(location.hash)requestAnimationFrame(()=>{if(el.querySelector('.vl-index a[href="'+CSS.escape(location.hash)+'"]'))anchor(location.hash.substring(1))})
 el.vision={go,solve,seek,select:selectFrom,lab,path,device,media,tiles,get cfg(){return cfg},get trial(){return trial},get ready(){return !serialRunning&&!!trial},get active(){return active},get time(){return time}}
}
