import * as P from './population.mjs'
import {template,names,controlNames} from './workspace.mjs'
import {SectionView} from './section-view.mjs'
import {tasks} from './worker-core.mjs'
import {num,idText,escapeHtml as esc,clamp,download,bounds,encodeMask,decodeMask} from './common.mjs'
import {Strip,propagation,detailTrace,makeTraces,handDrawing} from './signals.mjs'
import {windowStats,selection} from './analysis.mjs'
import {populationPanel} from './population-panel.mjs'
import {methods} from './methods.mjs'
const {KINDS,SECTIONS,ROOTS,DIGITS}=P
const sectionNames=Object.keys(SECTIONS)
function jobs(workerURL){
 let worker,seq=0,queue=new Map(),fallback=null
 function rejected(e){
   worker?.terminate();worker=null
   for(let [seq,o] of queue){queue.delete(seq);o.reject(new Error(e.message||'Worker startup failed'))}
 }
 try{
   worker=new Worker(workerURL,{type:'module'})
   worker.onmessage=({data})=>{
     const task=queue.get(data.seq)
     if(task){queue.delete(data.seq);data.error?task.reject(new Error(data.error)):task.resolve(data.payload)}
   }
   worker.onerror=rejected
 }catch{}
 return async (action,params)=>{
   if(!worker){fallback??=tasks();await new Promise(r=>setTimeout(r,5));return fallback({action,params})}
   return new Promise((resolve,reject)=>{
     seq++;queue.set(seq,{resolve,reject});worker.postMessage({seq,action,params})
   })
 }
}
const readNumber=(val,def,lo,hi)=>val===null||val===''||!Number.isFinite(+val)?def:clamp(+val,lo,hi)
export function mountLab(host,{css='',workerURL=new URL('./worker.mjs',import.meta.url),loadThree,loadScaffold}={}){
 const ui=host.attachShadow({mode:'open'});ui.innerHTML='<style>'+css+'</style>'+template()
 const $=id=>ui.getElementById(id),all=q=>Array.from(ui.querySelectorAll(q))
 const txt=(id,val)=>{$(id).textContent=val}
 const on=(id,fn,event='click')=>$(id).addEventListener(event,fn)
 const started=performance.now(),perf={frames:[],start:started,first:null,paired:null}
 const run=jobs(workerURL),query=new URLSearchParams(location.hash.slice(1))
 let opts={...P.DEFAULTS,x:0,y:0,angle:0,surface:query.get('surface')==='dorsal'?'dorsal':'palmar',scenario:Object.hasOwn(names,query.get('trial'))?query.get('trial'):'grip',
 digit:Math.round(readNumber(query.get('digit'),2,1,5)),direction:query.get('direction')==='-1'?-1:1,
 trial:Math.floor(readNumber(query.get('repeat'),0,0,99999))}
 for(const [k,[label,unit,min,max]] of Object.entries(controlNames))opts[k]=readNumber(query.get(k),opts[k]??(opts.scenario==='vibration'?225:30),min,max)
 let anatomy={seed:42,scenario:query.get('population')==='limb'?'limb':'drg',variant:['bifid','communication'].includes(query.get('variant'))?query.get('variant'):'typical'}
 const app={
   t:readNumber(query.get('t'),450,0,5999.99),speed:[1,.1,.01,.001].includes(+query.get('rate'))?+query.get('rate'):1,playing:!matchMedia('(prefers-reduced-motion: reduce)').matches&&query.get('pause')!=='1',
   view:'lab',id:null,secondary:null,profile:-1,p:null,s:null,tr:null,pair:null,st:null,sel:null,
   window:[0,6000],by:'class',filter:null,opts,anatomy,perf,stamp:0,plate:null,
   pairAuto:!sectionNames.includes(query.get('pair')),routeMode:query.get('path')==='volume'?'volume':'limb',
   key:sectionNames.includes(query.get('station'))?query.get('station'):'median',
   otherKey:query.get('pair')||'drgC7',cut:{tilt:readNumber(query.get('tilt'),0,-1.15,1.15),offset:readNumber(query.get('offset'),0,-2500,2500),thickness:readNumber(query.get('thick'),80,1,400)}
 }
 let noticeTimer,focus,session=0,pairSession=0,tickId=0,handCoords=[],handle,viewToken=0,lastRender=0,prevMs=0,selectedCell=null,refControl,frameCost=0
 const notice=(message,timeout=3200)=>{
   clearTimeout(noticeTimer);txt('feedback',message);$('feedback').hidden=false
   noticeTimer=setTimeout(()=>$('feedback').hidden=true,timeout)
 }
 function error(e){console.error(e);notice(e.message?.split('\n')[0]||String(e),9000)}
 const main=new SectionView($('field'),{
   pick,onmove:null,lasso:inds=>{
     if(inds.length){applySet(inds,'Lasso');notice(num(inds.length)+' profiles selected. Open Population to inspect them.')}
     else notice('The lasso did not enclose any profiles.')
   },
   move:([x,y])=>txt('coord',num(x,1)+' / '+num(y,1)+' µm'),
   orbit:o=>{app.cut.tilt=o.tilt;syncPlane();load(app.key,false)},
   miss:()=>{closePeers();main.cell=null;selectedCell=null;refreshFiber()}
 })
 const paired=new SectionView($('paired'),{pick,lasso:null},true)
 const strip=new Strip($('chart'),t=>seek(t),id=>selectId(id))
 const state=()=>({app,run,notice,applySet,clear,selectId,go,load,rebuild,filter,chart:strip,ref:compare,downloadState})
 function setPlaying(value){app.stamp++;main.lastPaint=null;paired.lastPaint=null;app.playing=value;txt('play',value?'Ⅱ':'▷');$('play').setAttribute('aria-label',value?'Pause trial':'Play trial');prevMs=0}
 function seek(t,stop=true){if(stop)setPlaying(false);app.t=clamp(t,0,5999.99);lastRender=0}
 function chosenTimes(){
   const {profile:i,tr}=app
   return tr&&i>=0?tr.times.subarray(tr.index[i],tr.index[i+1]):[]
 }
 function step(dir){
   let a=chosenTimes(),x=bounds(a,app.t+dir*.0005)
   if(!a.length){notice('No recorded events on this fiber in the modeled interval.');return}
   if(dir<0)x--
   seek(a[(x+a.length)%a.length])
 }
 function updateFields(){
   $('scenario').value=opts.scenario;$('digit').value=opts.digit;$('direction').value=opts.direction;$('surface').value=opts.surface
   $('speed').value=app.speed
   for(let el of all('[data-tune]')){
     el.value=opts[el.dataset.tune]
     txt('val'+el.dataset.tune,el.value+' '+controlNames[el.dataset.tune][1])
   }
 }
 function syncPlane(){
   $('tilt').value=app.cut.tilt*180/Math.PI;$('offset').value=app.cut.offset;$('rotation').value=main.o.angle*180/Math.PI;$('thick').value=app.cut.thickness
   txt('cutDisplay',num(+$('rotation').value)+'° · '+num(+$('tilt').value)+'° · '+num(app.cut.offset)+' µm · '+app.cut.thickness+' µm')
 }
 function otherFor(){
   const {p,id,s}=app,g=KINDS[p.kind[id]].group
   if(/^(drg|dorsal[CT]|ventral|mixed)/.test(s.key))return P.stationOf(p,id)
   if(g==='sympathetic')return ['lateral','medial','posterior'][p.cord[id]]
   return (g==='motor'?'ventral':'drg')+ROOTS[p.root[id]]
 }
 function updatePairInfo(){
   const {id,pair,profile,tr,p}=app
   const j=paired.loc?.[id]??-1
   let lag=pair&&j>=0&&profile>=0?Math.abs(pair.tr.delays[j]-tr.delays[profile]):null
   txt('latency',lag==null?'—':num(lag,2)+' ms')
   const n=pair?.s.n??0
   txt('pairStatus',pair?num(n)+' profiles'+(j<0?' · parent absent':pair.s.somas.length?' · '+num(pair.s.somas.length)+' somata':' · '+num(pair.s.bundles.length)+' fascicles'):'')
   txt('relink',app.pairAuto?'Linked':'Follow')
 }

 async function loadPair(forced=false){
   if(!app.s||app.id==null)return
   const key=app.pairAuto?otherFor():app.otherKey
   app.otherKey=key;$('pair').value=key
   if(!forced&&app.pair?.s.key===key&&app.pair.opts===opts&&(!key.startsWith('drg')||!app.pairAuto||app.pair.s.somas.some(c=>c.id===app.id))){
     updatePairInfo();return
   }
   const tag=++pairSession
   $('pairBusy').hidden=false;txt('pairBusy','Locating section…')
   app.pair=null;updatePairInfo()
   try{
     const result=await run('pair',{key,opts,follow:app.pairAuto?app.id:null,z:0,thickness:app.cut.thickness})
     if(tag!==pairSession)return
     app.pair={...result,opts}
     paired.bind(app.p,result.s,result.tr);paired.set({mask:null});paired.reset()
     paired.o.stain=main.o.stain
     if(app.filter)maskPair()
     $('pairBusy').hidden=true;updatePairInfo()
     perf.paired??=performance.now()-started
     if(app.view==='methods')methods($('methods'),state())
   }catch(e){if(tag===pairSession){txt('pairBusy','Could not load this plane');error(e)}}
 }
 function maskPair(){
   if(!app.pair)return
   if(!app.filter){paired.set({mask:null});return}
   let active=new Uint8Array(app.p.n)
   for(let i of app.sel.indices)active[app.s.ids[i]]=1
   let s=app.pair.s;paired.set({mask:Uint8Array.from(s.ids,id=>active[id])})
 }
 function refreshFiber(){
   const {id,profile:i,p,s,tr,secondary,st,sel}=app
   if(i<0||!s)return
   let m=P.describe(p,id),times=chosenTimes()
   const d={...m,getSoma:()=>P.soma(p,id),velocity:m.velocity*1.3**((opts.temperature-37)/10),times:Array.from(times),companions:[],onSelect:selectId}
   if(s.remak[i]>=0)for(let j=0;j<s.n;j++)if(i!==j&&s.remak[j]===s.remak[i])d.companions.push({id:s.ids[j],axon:2*s.inner[j]})
   if(s.branch[i]&&s.r[i]===s.inner[i]){d.diameter=s.r[i]*2;d.axon=d.diameter;d.internode=0;d.gRatio=null}
   app.d=d;app.reference=P.describe(p,secondary);app.originTrain=P.train(p,id,opts)
   const f=s.f[i],t=tr.delays[i],em=selectedCell?' · '+esc(selectedCell.type):''
   $('identity').innerHTML=`<b>${idText(id)}</b> ${esc(d.name)} <em>F${f+1} · ${d.conduction} · ${d.group}${em}</em>`
   txt('cond',num(d.velocity,1)+' m/s')
   if(!st.has[i])txt('rateStats','Response unresolved. A missing measurement is distinct from silence.')
   else txt('rateStats',num(st.spikes[i])+' spikes   ·   '+num(st.hz[i],2)+' spikes/s   ·   Peak '+num(st.peak[i],1)+' spikes/s')
   const fields={
     'Parent':idText(id),'Local profile':'#'+(i+1)+(s.branch[i]?' · branch '+s.branch[i]:''),
     'Terminal fields':d.subfields||'—','Target':d.target,'Ending':d.endpoint,'Response':d.adaptation,
     'Modality':d.modality,'Origin':d.origin,'Direction':d.direction,'Level':d.root,
     'Outer Ø':num(s.r[i]*2,2)+' µm','Inner Ø':num(s.inner[i]*2,2)+' µm',
     'g-ratio':d.gRatio?num(s.inner[i]/s.r[i],3):'Unmyelinated','Internode':d.internode?num(d.internode)+' µm':'Continuous',
     'Remak bundle':s.remak[i]>=0?'#'+s.remak[i]+' · '+(1+d.companions.length)+' fibers':'—',
     'Path to section':num(s.distance[i],2)+' mm','Arrival':num(t,3)+' ms','Assignment':d.confidence
   }
   $('inspector').innerHTML=`<div class="band"><h2>${esc(d.name)}</h2><button data-go="micro">Magnify →</button></div>
   <div class="numbers">${Object.entries(fields).map(([key,value])=>`<div><b>${key}</b>${esc(value)}</div>`).join('')}</div>
   <p class="fine">${d.probabilities.length?'Modeled segment weights · '+d.probabilities.map((v,i)=>ROOTS[i]+' '+num(100*v)+'%').join(' · '):'No segment weighting available for this assignment.'} <button data-go="methods">Evidence</button></p>`
   $('routeList').innerHTML=d.stations.map(a=>`<button data-station="${a.key}" class="${a.key===s.key?'isHere':''}">${a.name} <span>${num(a.delay*1.3**((37-opts.temperature)/10),2)} ms</span></button>`).join('')
   strip.set(makeTraces(p,s,tr,sel.indices,[id,secondary],opts,i))
   updatePairInfo()
   if(app.view==='micro'&&handle?.update)handle.update(d)
 }
 function updateCounts(){
   const {sel,st,s}=app
   for(let [out,cmp]of Object.entries({nProfile:sel.profiles,nParent:sel.parents,nActive:sel.active,nEvent:sel.events}))txt(out,num(cmp))
   txt('win',num((st.end-st.start)/1000,st.end-st.start===6000?0:2)+' s')
   $('clearMask').hidden=!app.filter
   txt('subtitle',(s.key==='wrist'?'Palmar ↑ · radial ← · ':'')+s.bundles.length+' fascicles · '+(s.somas.length?num(s.somas.length)+' somata':'simulated')+(app.filter?' · '+app.filter.label:''))
   txt('note',app.filter?'Highlighted '+num(sel.profiles)+' profiles at this plane. Paired view follows their parents.':'Each tick is one modeled spike. Drag the cursor to replay. Select a row by its label. Shift-drag on tissue to select an area.')
 }
 function recompute(){
   const {p,s,tr,window:w}=app
   app.st=windowStats(p,s,tr,...w)
   app.sel=selection(p,s,tr,app.st,app.filter?.predicate,app.by)
   main.set({mask:app.filter?app.sel.mask:null});maskPair()
   if(!app.sel.mask[app.profile]&&app.sel.profiles>0&&app.filter){
     app.profile=app.sel.indices[0];app.id=s.ids[app.profile]
   }
   refreshFiber();updateCounts()
 }
 function filter(predicate,label,by=app.by){
   app.by=by;app.filter=predicate?{predicate,label}:null
   recompute();loadPair();if(app.view==='pop')renderPop()
 }
 function applySet(indices,label='Selection'){
   const sub=new Set(indices);filter(i=>sub.has(i),label)
 }
 function clear(){filter(null)}

 function closePeers(){$('peers').hidden=true}
 function selectId(id,index,zoom){
   if(!app.p||!Number.isInteger(id)||id<0||id>=app.p.n)return
   let i=index??main.loc[id]
   if(i<0||app.s.ids[i]!==id){app.id=id;return load(P.stationOf(app.p,id))}
   const start=performance.now()
   selectedCell=null;main.cell=null;app.id=id;app.profile=i;closePeers()
   if(app.filter&&!app.sel.mask[i]){app.filter=null;recompute()}else refreshFiber()
   if(zoom)main.place(id,zoom,i)
   loadPair();perf.pick=performance.now()-start
 }
 function pick(hit,view){
   const pair=view===paired,s=view.s
   $('layer').hidden=true;closePeers()
   if(hit.station){load(hit.station);return}
   if(hit.cell){
     let c=hit.cell
     selectedCell=c;view.cell=c;app.stamp++
     const support=c.parent>=0&&c.parent<app.p.n
     $('peers').innerHTML=`<div class="row"><b>${esc(c.type)}</b><button data-close>×</button></div>
       <p class="fine">${esc(c.id)} · ${num(c.rx*2,1)} × ${num(c.ry*2,1)} µm<br>${c.f>=0?'Fascicle '+(c.f+1):c.tissue?'Wrist landmark':'Outside fascicles'} · modeled</p>
       ${c.occupancy?'Contains '+c.occupancy+' axons. ':''}${support?`<button data-pick="${c.parent}">Follow ${idText(c.parent)}</button>`:''} <button data-go="refs">Compare microscopy</button>`
     $('peers').hidden=false;return
   }
   if(pair&&main.loc[hit.parent]<0){app.id=hit.parent;swap();return}
   selectId(hit.parent,pair?null:hit.profile)
   if(hit.crowded){
     view.place(hit.parent,Math.max(view.o.zoom*2,Math.min(4000,view.o.zoom*12/view.pose.sc)),hit.profile)
     $('peers').innerHTML=`<div class="row"><b>${num(hit.crowded.length)} nearby profiles</b><button data-close>×</button></div>
       <div class="choices">${hit.crowded.map(i=>`<button data-pick="${s.ids[i]}" ${pair?'':'data-profile="'+i+'"'}>${idText(s.ids[i])} · ${KINDS[app.p.kind[s.ids[i]]].code}</button>`).join('')}</div>`
     $('peers').hidden=false
   }
 }
 function swap(){
   if(!app.pair)return
   let key=app.key;app.pairAuto=false
   const next=app.otherKey;app.otherKey=key;load(next)
 }
 async function load(key=app.key,reset=true){
   if(!app.p||!SECTIONS[key])return
   const tag=++session
   pairSession++
   app.key=key;app.loading=true;closePeers()
   main.cell=null;selectedCell=null
   if(reset){
     app.cut.offset=0;app.cut.tilt=0;main.reset();app.filter=null;syncPlane()
   }
   $('station').value=key;$('busy').hidden=false;txt('busy','Preparing '+SECTIONS[key].toLowerCase()+'…')
   try{
     let out=await run('main',{key,opts,...app.cut,follow:key.startsWith('drg')&&app.cut.offset===0?app.id:null,
        z:key.startsWith('drg')?app.cut.offset:0,offset:key.startsWith('drg')?0:app.cut.offset})
     if(tag!==session)return
     const {s,tr}=out,p=app.p
     app.s=s;app.tr=tr
     main.bind(p,s,tr);main.o.tilt=app.cut.tilt
     let i=main.loc[app.id]
     if(i<0){
       i=s.ids.findIndex((id,j)=>p.digit[id]===opts.digit&&tr.index[j+1]>tr.index[j])
       if(i<0)i=s.ids.findIndex((id,j)=>tr.index[j+1]>tr.index[j])
       if(i<0)i=0
       app.id=s.ids[i];notice('Previous parent absent here. Selected '+idText(app.id)+'.')
     }
     if(app.restore){
       const row=Number(query.get('profile')??-1)
       if(Number.isInteger(row)&&s.ids[row]===app.id)i=row
       const lo=readNumber(query.get('start'),0,0,5999),hi=readNumber(query.get('end'),6000,1,6000)
       if(hi>lo)app.window=[lo,hi]
       const mask=decodeMask(query.get('mask'),s.n)
       if(mask)app.filter={label:'Saved selection',predicate:i=>!!mask[i]}
       if(['class','group','root','fascicle','nerve','digit','region','myelin'].includes(query.get('by')))app.by=query.get('by')
     }
     app.profile=i;app.pair=null
     recompute();app.loading=false
     $('busy').hidden=true
     txt('total',num(p.n)+' parents · '+P.VERSION+' · seed '+p.seed)
     prevMs=0;loadPair(true)
     if(app.view==='pop')renderPop()
     if(['micro','route'].includes(app.view))go(app.view)
     if(app.restore){main.set(app.restore);app.restore=null;syncPlane()}
   }catch(e){
     if(tag!==session)return
     if(app.cut.tilt||app.cut.offset){notice('This plane leaves the local segment. Returning to the transverse cut.');app.cut.tilt=0;app.cut.offset=0;syncPlane();return load(key,false)}
     app.loading=false;txt('busy','Could not open this section. Choose another level.');error(e)
   }
 }
 async function rebuild(input={}){
   Object.assign(anatomy,input);setPlaying(false);go('lab')
   app.p=null;app.d=null;app.s=null;app.pair=null;app.filter=null;app.loading=true
   session++;pairSession++
   $('busy').hidden=false;txt('busy','Rebuilding the population…')
   app.p=await run('init',anatomy)
   ;[app.id,app.secondary]=P.samplePair(app.p,opts.digit)
   return load(P.stationOf(app.p,app.id))
 }
 function renderPop(){populationPanel($('pop'),state())}
 function compare(plate){
   if(!app.p)return
   app.plate=plate
   const target=plate.focus
   const newPlane=SECTIONS[target]?target:target==='drg'?'drg'+ROOTS[app.p.root[app.id]]:null
   go('lab')
   if(newPlane&&newPlane!==app.key)load(newPlane)
   $('comparePanel').innerHTML=`<div class="band"><b>${esc(plate.title)} · source image</b><button id="dismissPlate">Close</button></div>
     <div class="split"><img src="${esc(plate.image)}" alt="${esc(plate.title)}"><div><p>${esc(plate.note)}</p>
     <p class="desc">${esc(plate.authors)} · ${esc(plate.year)} · ${esc(plate.panel)} · ${esc(plate.scale)}. Independent magnification.</p><a target="_blank" rel="noopener" href="${esc(plate.url)}">Original paper ↗</a></div></div>`
   $('comparePanel').hidden=false;on('dismissPlate',()=>{$('comparePanel').hidden=true})
   $('comparePanel').scrollIntoView({block:'nearest'})
 }

 async function go(view){
   if(!$(''+view)?.hasAttribute('data-page'))return
   if(!app.d&&view!=='lab'){notice('Preparing the first section…');return}
   app.stamp++;prevMs=0;const stamp=++viewToken
   handle?.destroy?.();handle=null
   for(const el of all('[data-page]'))el.hidden=el.id!==view
   for(const btn of all('#tabs button')){btn.classList.toggle('current',btn.dataset.go===view);btn.setAttribute('aria-current',btn.dataset.go===view?'page':'false')}
   $('trialbar').hidden=['refs','methods'].includes(view)
   $('settings').hidden=true;app.view=view
   if(host.getBoundingClientRect().top< -100)host.scrollIntoView({block:'start'})
   if(host.hasAttribute('expanded'))host.scrollTop=0
   try{
     if(view==='pop')renderPop()
     if(view==='methods')methods($('methods'),state())
     if(view==='refs'){
       const {mountRefs}=await import('./refs.mjs')
       if(stamp!==viewToken)return
       handle=mountRefs($('refs'),{onCompare:compare,population:app.p,onFiber:id=>{go("lab");selectId(id)},plateId:app.plate?.id??query.get('plate')??(app.key==='ulnar'?'ulnar-section':app.key==='radial'?'radial-section':app.key.startsWith('drg')?'satellites':'median-myelin')})
     }
     if(view==='micro'){
       const {mountMicro}=await import('./micro.mjs')
       if(stamp===viewToken)handle=mountMicro($('micro'),app.d)
     }
     if(view==='route'){
       const volume=app.routeMode==='volume'
       $('route').innerHTML=`<div class="band"><div class="group">
         <button data-3d="limb" aria-pressed="${!volume}">Hand to cord</button>
         <button data-3d="volume" aria-pressed="${volume}">Local nerve</button></div>
         <button data-go="lab">Back to sections</button></div><div id="threeBody">Preparing the 3D view…</div>`
       const T=await loadThree()
       if(stamp!==viewToken)return
       const mount=volume?(await import('./volume.mjs')).mountVolume:(await import('./atlas.mjs')).mountAtlas
       if(stamp!==viewToken)return
       const el=$('threeBody');el.innerHTML=''
       handle=await mount(el,{T,p:app.p,s:app.s,tr:app.tr,id:app.id,index:app.profile,companion:app.secondary,mask:app.filter?app.sel.mask:null,
         loadScaffold,viewState:query.get('camera'),d:app.d,train:app.originTrain,openStation:k=>{go('lab');load(k)},onPick:i=>selectId(app.s.ids[i],i),
         onPlane:({depth,tilt,thickness})=>{app.cut={offset:depth,tilt,thickness};go('lab');syncPlane();load(app.key,false)},onBack:()=>go('lab')})
       if(stamp!==viewToken){handle?.destroy();handle=null}
     }
   }catch(e){error(e);if(view!=='lab')$(view).innerHTML='<p>View unavailable. '+esc(e.message)+'</p><button data-go="lab">Back to sections</button>'}
 }
 function attachControl(id,fn){on(id,()=>fn($(id).value),'change')}
 function trialChange(reselect){
   if(!app.p)return
   opts={...opts,scenario:$('scenario').value,digit:+$('digit').value}
   if(reselect){
     ;[app.id,app.secondary]=P.samplePair(app.p,opts.digit);app.pairAuto=true;app.filter=null
   }
   app.opts=opts
   seek(opts.scenario==='grip'?450:1400,false)
   if(reselect&&opts.surface==='dorsal'){
      let id=app.p.kind.findIndex((k,i)=>app.p.digit[i]===opts.digit&&app.p.region[i]===1&&k===4)
      if(id>=0){app.id=id;app.secondary=app.p.kind.findIndex((k,i)=>i!==id&&app.p.digit[i]===opts.digit&&app.p.region[i]===1&&k===5)
        if(app.secondary<0)app.secondary=id}
   }
   const key=reselect&&app.key!=='wrist'?P.stationOf(app.p,app.id):app.key
   load(key,reselect&&app.key!==key)
 }
 function listeners(){
   ui.addEventListener('click',e=>{
     let b=e.target.closest('button')
     if(!b)return
     if(b.hasAttribute('data-3d')){app.routeMode=b.getAttribute('data-3d');go('route')}
     if(b.dataset.go)go(b.dataset.go)
     if(b.dataset.station)load(b.dataset.station)
     if(b.hasAttribute('data-close'))closePeers()
     if(b.dataset.pick)selectId(+b.dataset.pick,b.hasAttribute('data-profile')?+b.dataset.profile:null)
   })
   attachControl('station',k=>load(k))
   attachControl('pair',k=>{app.otherKey=k;app.pairAuto=false;loadPair(true)})
   on('swap',swap);on('relink',()=>{app.pairAuto=true;loadPair(true)})
   on('play',()=>setPlaying(!app.playing))
   on('resetTime',()=>seek(0,false));on('clock',()=>seek(+$('clock').value),'input')
   attachControl('span',()=>app.stamp++);on('prev',()=>step(-1));on('next',()=>step(1))
   attachControl('speed',v=>app.speed=+v)
   attachControl('scenario',v=>{
     if(v==='flutter'||v==='vibration')opts.freq=v==='flutter'?30:225
     trialChange(false);updateFields()
   })
   attachControl('digit',()=>trialChange(true))
   on('trialSettings',()=>{$('settings').hidden=!$('settings').hidden})
   $('settings').onsubmit=e=>e.preventDefault()
   for(let el of all('[data-tune]'))el.oninput=()=>txt('val'+el.dataset.tune,el.value+' '+controlNames[el.dataset.tune][1])
   function submit(){
     for(let el of all('[data-tune]'))opts[el.dataset.tune]=+el.value
     const change=opts.surface!==$('surface').value;opts.direction=+$('direction').value;opts.surface=$('surface').value;$('settings').hidden=true;trialChange(change)
   }
   on('defaults',()=>{opts={...P.DEFAULTS,freq:30,x:0,y:0,angle:0,surface:'palmar'};updateFields();trialChange(true)})
   on('again',()=>{opts.trial++;submit();notice('Trial repeat '+opts.trial)})
   on('apply',submit)
   on('hand',e=>{
     const b=$('hand').getBoundingClientRect()
     let i=0,d=25
     for(let j=1;j<handCoords.length;j++){
       const [x,y]=handCoords[j],r=Math.hypot(e.clientX-b.left-x,e.clientY-b.top-y)
       if(r<d){i=j;d=r}
     }
     if(i){$('digit').value=i;trialChange(true)}
   })
   on('inspect',()=>go('micro'))
   on('pin',()=>{app.secondary=app.id;refreshFiber();notice('Pinned '+idText(app.id)+'. Select another fiber to compare.')})
   on('delayFocus',()=>$('traceRow').scrollIntoView({block:'center'}))
   on('activeFilter',()=>{let m=app.sel.mask;filter(i=>m[i]&&!!app.st.active[i],'Active fibers')})
   on('readPopulation',()=>go('pop'));on('clearMask',clear)
   on('routeOpen',()=>{app.routeMode='limb';go('route')})
   on('follow',()=>{
     const a=chosenTimes()
     if(!a.length){notice('This fiber has no crossing in the trial.');return}
     const k=bounds(a,app.t)%a.length
     const t=a[k]-app.tr.delays[app.profile]
     app.speed=.001;$('speed').value=.001;seek(t-.2,false);setPlaying(true)
     $('traceRow').scrollIntoView({block:'center'});notice('Following spike '+(k+1)+' at 1/1,000 speed')
   })

   on('controls',()=>{closePeers();$('layer').hidden=!$('layer').hidden})
   on('closeLayer',()=>$('layer').hidden=true)
   on('plus',()=>main.zoom(1.65));on('minus',()=>main.zoom(.62))
   on('home',()=>{const was=app.cut.tilt||app.cut.offset;main.reset();app.cut.tilt=0;app.cut.offset=0;syncPlane();closePeers();if(was)load(app.key,false)})
   on('find',()=>main.place(app.id,main.o.zoom>6?main.o.zoom:24,app.profile))
   attachControl('style',stain=>{main.set({stain});paired.set({stain})})
   attachControl('orientation',mode=>{
     if(mode==='long'){app.routeMode='volume';go('route');$('orientation').value=main.o.mode}
     else main.set({mode})
   })
   attachControl('tool',tool=>{main.o.tool=tool;$('layer').hidden=true;notice(tool==='measure'?'Drag between two points.':tool==='lasso'?'Draw around the profiles to select.':tool==='orbit'?'Drag to rotate the plane.':'Drag to pan or click to inspect.')})
   for(let key of ['outer','peri','cells'])on(key,()=>main.set({[key]:$(key).checked}),'change')
   on('rotation',()=>{main.set({angle:+$('rotation').value*Math.PI/180});syncPlane()},'input')
   on('defocus',()=>main.set({blur:+$('defocus').value}),'input')
   for(let key of ['tilt','offset','thick']){
     on(key,()=>{app.cut.tilt=+$('tilt').value*Math.PI/180;app.cut.offset=+$('offset').value;app.cut.thickness=+$('thick').value;syncPlane()},'input')
     on(key,()=>load(app.key,false),'change')
   }
   attachControl('ink',color=>main.set({color}))
   attachControl('activity',activity=>{app.stamp++;main.o.activity=paired.o.activity=activity})
   const glowLabel=()=>{app.stamp++;main.o.persist=paired.o.persist=+$('tail').value;txt('tailLabel',$('tail').value+' ms · display only')}
   on('tail',glowLabel,'input');glowLabel()
   on('expand',()=>{
     host.toggleAttribute('expanded');$('expand').setAttribute('aria-pressed',host.hasAttribute('expanded'))
     txt('expand',host.hasAttribute('expanded')?'×':'⤢')
   })
   on('copy',async()=>{
     const url=location.href.split('#')[0]+'#'+stateParams()
     history.replaceState(null,'',url)
     try{await navigator.clipboard.writeText(url);notice('View link copied')}
     catch{notice('View saved in the address bar. Copy the URL to share it.')}
   })
   host.addEventListener('keydown',e=>{
     if(e.key==='Escape'){if(!$('layer').hidden)$('layer').hidden=true
       else if(!$('peers').hidden)closePeers()
       else if(host.hasAttribute('expanded'))$('expand').click()}
     if(e.code==='Space'&&!['INPUT','SELECT','BUTTON'].includes(ui.activeElement?.tagName)){e.preventDefault();setPlaying(!app.playing)}
   })
 }

 function stateParams(){
   const values={view:app.view,station:app.key,id:app.id,pin:app.secondary,path:app.routeMode,...opts,repeat:opts.trial,trial:opts.scenario,
     t:app.t.toFixed(3),pause:app.playing?0:1,rate:app.speed,...app.cut,thick:app.cut.thickness,population:anatomy.scenario,variant:anatomy.variant}
   values.profile=app.profile;values.start=app.window[0];values.end=app.window[1];values.by=app.by
   if(app.filter)values.mask=encodeMask(app.sel.mask)
   values.rotation=main.o.angle
   for(let k of ['zoom','dx','dy','mode','stain','activity','persist','color','blur'])values[k]=main.o[k]
   if(!app.pairAuto)values.pair=app.otherKey
   for(let k of ['cells','outer','peri'])if(!main.o[k])values[k]=0
   if(app.view==='route'&&app.routeMode==='limb'&&handle?.state)values.camera=handle.state()
   if(app.view==='refs'){
     const item=$('refs').querySelector('.nr-nav [aria-pressed=true]')
     if(item)values.gallery=item.dataset.nr
     const plate=$('refs').querySelector('[data-plate][aria-pressed=true]')
     if(plate)values.plate=plate.dataset.plate
   }
   if(app.view==='micro'&&handle?.state)values.mi=handle.state()
   return new URLSearchParams(values).toString()
 }
 function downloadState(){
   download('NERV-trial.json',JSON.stringify({model:P.VERSION,hash:stateParams(),anatomy,opts,clock:app.t,cut:app.cut,station:app.key,other:app.otherKey,parent:app.id,window:app.window,selected:app.filter?app.sel.indices:'all',provenance:'Seeded reconstruction. Individual routes and firing are inferred.'},null,2),'application/json')
 }
 function draw(now){
   tickId=requestAnimationFrame(draw)
   const delta=prevMs?now-prevMs:0;prevMs=now
   if(!app.d||app.loading||document.hidden)return
   const dt=app.playing?delta*app.speed:0
   if(app.playing)app.t=(app.t+dt)%6000
   const t=app.t
   if(!app.playing&&app.view==='lab'&&!main.dirty&&!paired.dirty&&!main.drag&&!paired.drag&&
      !strip.dirty&&app.t===app.lastTick&&lastRender!==0&&frameCost===app.stamp&&
      main.pose?.w===$('field').clientWidth&&main.pose?.h===$('field').clientHeight)return
   app.lastTick=t;frameCost=app.stamp
   $('clock').value=t;txt('ms',t.toFixed(2)+' ms')
   if(app.view==='lab'){
     main.draw(t,app.id,app.secondary,dt)
     if(app.pair)paired.draw(t,app.id,app.secondary,dt)
     strip.draw(t)
     if(now-lastRender>30||!app.playing||!lastRender){
       handCoords=handDrawing($('hand'),t,opts,app.d,app.reference)
       detailTrace($('trace'),app.d,chosenTimes(),t,+$('span').value)
       lastRender=now
       let times=chosenTimes(),m=bounds(times,t+.0001),lo=bounds(times,Math.max(0,t-200)),isi=m>=2?times[m-1]-times[m-2]:NaN
       if(app.st.has[app.profile])txt('rateStats',num(times.length)+' spikes · '+num(times.length/6,1)+' Hz mean · '+num((m-lo)*1000/Math.min(t||1,200),1)+' Hz recent · '+num(isi,2)+' ms last interval')
     }
     propagation($('distance'),app.d,app.originTrain,t,app.tr.delays[app.profile],app.pair?.tr.delays[paired.loc?.[app.id]])
     perf.first??=performance.now()-started
     if(delta>0&&app.playing&&perf.frames.length<4000)perf.frames.push(delta)
   }else handle?.tick?.(t,Math.max(dt,main.o.persist))
 }
 document.addEventListener('visibilitychange',()=>prevMs=0)

 async function boot(){
   setPlaying(app.playing);updateFields();syncPlane()
   txt('pairBusy','Locating a sensory neuron…')
   $('legend').innerHTML=[['#ffa83a','FA-I'],['#66f3ea','SA-I'],['#f5d028','FA-II'],['#d8a6ff','SA-II / SS'],['#ff7975','Motor'],['#8ee75e','Other']].map(([c,t])=>`<b><i style="background:${c}"></i>${t}</b>`).join('')
   go('lab')
   for(let el of all('button,select,input'))el.disabled=true
   try{app.p=await run('init',anatomy)}catch{app.p=await run('init',anatomy)}
   let [fa,sa]=P.samplePair(app.p,opts.digit)
   app.id=Math.round(readNumber(query.get('id'),fa,0,app.p.n-1));app.secondary=Math.round(readNumber(query.get('pin'),sa,0,app.p.n-1))
   app.restore={zoom:readNumber(query.get('zoom'),1,.72,9000),angle:readNumber(query.get('rotation'),0,-6.29,6.29),blur:readNumber(query.get('blur'),0,0,3.5),
     dx:readNumber(query.get('dx'),0,-30000,30000),dy:readNumber(query.get('dy'),0,-30000,30000),
     persist:readNumber(query.get('persist'),44,2,130),tilt:app.cut.tilt}
   for(let [key,tag]of [['stain','style'],['activity','activity'],['mode','orientation'],['color','ink']]){
     if(Array.from($(tag).options).some(a=>a.value===query.get(key)))$(tag).value=app.restore[key]=query.get(key)
   }
   for(let key of ['outer','peri','cells'])$(key).checked=app.restore[key]=query.get(key)!=='0'
   $('defocus').value=app.restore.blur;$('tail').value=app.restore.persist;txt('tailLabel',app.restore.persist+' ms · display only')
   paired.o.activity=app.restore.activity||'flash';paired.o.persist=app.restore.persist
   await load(app.key,false)
   for(let el of all('button,select,input'))el.disabled=false
   listeners();draw(performance.now())
   if(['pop','micro','refs','route','methods'].includes(query.get('view')))await go(query.get('view'))
   if(app.view==='refs'&&['edges','trials','serial'].includes(query.get('gallery')))$('refs').querySelector('[data-nr="'+query.get('gallery')+'"]')?.click()
 }
 boot().catch(e=>{error(e);txt('busy','Unable to initialize the population.')})
 return {app,main,paired,go,load,selectId,filter,seek,setPlaying,stateParams,destroy(){cancelAnimationFrame(tickId);handle?.destroy?.()}}
}
