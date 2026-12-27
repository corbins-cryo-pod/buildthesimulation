import {N,paint,STEP} from './array.mjs'
const media='/assets/vision-lab/v1/stimuli/'
const $=id=>document.getElementById('rd-'+id)
const src=(file)=>new URL(file,import.meta.url)
const wait=(el,ev)=>new Promise((ok,bad)=>{
 const clean=()=>{el.removeEventListener(ev,go);el.removeEventListener('error',fail);clearTimeout(timer)}
 const go=()=>{clean();ok()},fail=()=>{clean();bad(Error('Cannot read this source. Try a different local video, JPEG or PNG.'))}
 const timer=setTimeout(fail,18000)
 el.addEventListener(ev,go,{once:true});el.addEventListener('error',fail,{once:true})
})
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms))
function drawPattern(ctx,id,i) {
 const x=N*(.13+.74*i/74)
 ctx.fillStyle='#000000';ctx.fillRect(0,0,N,N)
 ctx.fillStyle='#fff'
 if(id==='edge')ctx.fillRect(Math.round(x)-8,12,16,N-24)
 if(id==='target'){
  ctx.save();ctx.translate(N/2,N/2);ctx.rotate(Math.floor(i/19)*Math.PI/2)
  for(const [a,b,w] of [[-55,-50,10],[54,-50,18],[-55,50,6],[54,50,12]]){
   ctx.beginPath();ctx.arc(a,b,w*2,0,2*Math.PI)
   ctx.strokeStyle='white';ctx.lineWidth=w;ctx.stroke()
   ctx.fillStyle='#000000';ctx.fillRect(a,b-w/2,w*3,w)
  }
  ctx.restore()
 }
 if(id==='F'){
  ctx.fillRect(61,32,23,176);ctx.fillRect(84,32,101,23);ctx.fillRect(84,104,76,21)
 }
 if(id==='full')ctx.fillRect(0,0,N,N)
}
function source(item,custom){
 const cam=document.createElement('canvas')
 cam.width=cam.height=N
 const c=cam.getContext('2d',{willReadFrequently:true})
 const video=item.kind==='video',pic=item.kind==='image'
 const v=video?document.createElement('video'):pic?new Image():null
 let stop=false
 async function open(){
  if(!v)return
  if(pic){const p=wait(v,'load');v.src=custom||media+item.src;await p;return}
  v.muted=true;v.playsInline=true;v.preload='auto'
  const candidates=custom?[custom]:[media+item.src,media+item.webm]
  for(let i=0;i<candidates.length;i++)try{
   const p=wait(v,'loadeddata');v.src=candidates[i];v.load();await p
   if(!Number.isFinite(v.duration)||v.duration<=0)throw Error('Please select a file with a defined duration.')
   break
  }catch(err){if(stop||i===candidates.length-1)throw err}
 }
 const ready=open()
 return {
  ready,
  count(){return video?Math.max(1,Math.min(75,Math.round(25*v.duration))):item.animate?75:18},
  async read(i){
   if(video){
    const target=Math.max(0,Math.min(v.duration-.001,(i+.5)/25))
    if(Math.abs(v.currentTime-target)>.0005){const p=wait(v,'seeked');v.currentTime=target;await p}
   }
   if(stop)return
   if(v){
    const w=video?v.videoWidth:v.naturalWidth,h=video?v.videoHeight:v.naturalHeight,s=Math.min(w,h)
    c.fillStyle='#000';c.fillRect(0,0,N,N)
    c.drawImage(v,(w-s)/2,(h-s)/2,s,s,0,0,N,N)
   }else drawPattern(c,item.id,i)
   return c.getImageData(0,0,N,N)
  },
  end(){stop=true;if(video){v.pause();v.removeAttribute('src');v.load()}}
 }
}
function heat(){
 const k=$('scale').getContext('2d')
 const s=k.createImageData(401,1)
 paint(Float32Array.from({length:401},(_,i)=>$('palette').value==='mono'?i/400:(i/200-1)),s.data,1,$('palette').value)
 k.putImageData(s,0,0)
}
function numeric(k){return Number($(k).value)}
function unit(v,d=2){return Number(v).toFixed(d)}
function formatStats(info){
 if(!info)return ''
 return '<span>Score <b>'+unit(info.score,3)+'</b></span><span>Mean <b>'+unit(info.mean)+' mV</b></span><span>SD <b>'+unit(info.rms)+' mV</b></span>'
}
function downloads(name,data,type='text/csv'){
 let a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type}))
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
async function binary(m) {
 const r=await fetch(src('data/'+m.id+'-'+m.D+'.bin'))
 if(!r.ok) throw Error('Field table unavailable. Try again.')
 const buf=await r.arrayBuffer()
 if(globalThis.crypto?.subtle){
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',buf))
  if(Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('')!==m.digest)throw Error('Unexpected field data. Refresh the page.')
 }
 return buf
}
export async function setup({spec,cases},state,select){
 const screens=['camera','model','control'].map(k=>$(k).getContext('2d',{alpha:false}))
 const painted=screens[0].createImageData(N,N)
 const videos=await fetch(media+'manifest.json').then(r=>r.json())
 let key=0,slot=null,play=!matchMedia('(prefers-reduced-motion: reduce)').matches
 let pack=[],seq=0,current=0,sourceName='',url='',file=null,focus=null,seen=true,up=0,last=0,pending=true
 const items=[
  ...videos.filter(v=>v.kind==='video'),
  {kind:'pattern',id:'target',title:'Rotating gaps',animate:true},{kind:'pattern',id:'edge',title:'Moving bar',animate:true},
  {kind:'pattern',id:'F',title:'Letter F'},{kind:'pattern',id:'full',title:'White field'},{kind:'pattern',id:'off',title:'Dark control'},
  ...videos.filter(v=>v.kind==='image')
 ]
 const add=(g)=>{const opt=document.createElement('optgroup');opt.label=g;$('source').append(opt);return opt}
 for(const [label,kind] of [['Short films','video'],['Test patterns','pattern'],['Photographs','image']]){
  const list=add(label)
  for(const i of items.filter(v=>v.kind===kind))list.append(new Option(i.title,i.id))
 }
 let saved=''
 const param=new URL(location.href).searchParams.get('scene')
 try{if(param==='laboratory'){ saved=sessionStorage.getItem('bts-vision-still')||'';sessionStorage.removeItem('bts-vision-still')}}catch{}
 function addFrame(image){
  saved=image
  if(!items.some(v=>v.id==='laboratory')){
   items.push({id:'laboratory',title:'Laboratory frame',kind:'image'})
   $('source').append(new Option('Laboratory frame','laboratory'))
  }
  $('source').value='laboratory'
 }
 if(saved.startsWith('data:image/png;base64,'))addFrame(saved)
 $('source').value=items.find(v=>v.id===param)?.id||'surf'
 if($('lab').visionFrame)addFrame($('lab').visionFrame)
 $('lab').addEventListener('vision-frame',()=>{
  addFrame($('lab').visionFrame)
  run().catch(e=>error(e,key))
 })
 const info=$('reader'),timeline=$('timeline')
 function probe(){
  if(!focus||!pack[current])return
  const [x,y]=focus,k=y*N+x,f=pack[current]
  const [a,b]=f.output
  info.textContent='x '+unit((x+.5)*STEP-1000,0)+'  ·  y '+unit((y+.5)*STEP-1000,0)+' µm    /    '+state.id+'  '+unit(a[k],3)+' mV    /    '+$('baseline').value+'  '+unit(b[k],3)+' mV'
 }
 screens.forEach(ctx=>{
  ctx.canvas.addEventListener('pointermove',ev=>{
   const r=ctx.canvas.getBoundingClientRect()
   focus=[Math.max(0,Math.min(N-1,Math.floor((ev.clientX-r.left)/r.width*N))),Math.max(0,Math.min(N-1,Math.floor((ev.clientY-r.top)/r.height*N)))]
   for(const ctx of screens){
    const el=ctx.canvas.parentNode.querySelector('i')
    el.style.left=((focus[0]+.5)*100/N)+'%';el.style.top=((focus[1]+.5)*100/N)+'%';el.hidden=false
   }
   probe()
  })
 })
 $('clear').onclick=()=>{focus=null;for(const ctx of screens)ctx.canvas.parentNode.querySelector('i').hidden=true;info.textContent='Move over a plate to compare the same point on both chips.'}
 function draw(){
  const f=pack[current]
  if(!f)return
  screens[0].putImageData(f.rgb,0,0)
  for(let i=0;i<2;i++){
   paint(f.output[i],painted.data,numeric('range'),$('palette').value)
   screens[i+1].putImageData(painted,0,0)
   $(i?'B-info':'A-info').innerHTML=formatStats(f.scores[i])
  }
  $('clock').textContent=String(current*40).padStart(4,'0')+' ms'
  $('index').textContent=(current+1)+' / '+seq
  timeline.value=current
  $('source-info').textContent='Apertures  '+f.scores.map(q=>unit(q.light,3)+(q.shortfall?' ↓':'')).join(' / ')+' mW'
  $('source-info').title=sourceName+' · power during a flash, first / second chip. ↓ means below the linear budget.'
  probe()
 }
 function toggle(b){play=b;$('play').textContent=play?'Pause':'Play';$('play').setAttribute('aria-pressed',String(play))}
 toggle(play)
 function loop(now){
  if(play&&seen&&pack.length>1&&now-last>=40/numeric('speed')){
   if(current+1<pack.length){current++;draw()}
   else if(!pending){current=0;draw()}
   last=now
  }
  requestAnimationFrame(loop)
 }
 requestAnimationFrame(loop)
 new IntersectionObserver(e=>{seen=e[0].isIntersecting}).observe($('player'))
 function error(e,id){
  if(key!==id)return
  $('status').textContent=e?.message||String(e)
  $('busy').textContent='Could not load trial · choose a different source or reload'
  $('busy').hidden=false;$('retry').hidden=false;slot?.close()
 }
 async function run(){
  const id=++key
  slot?.close()
  current=0;pack=[];pending=true
  $('loaded').style.width='0'
  $('clear').click()
  const encoding=$('encoding').value,firstOnly=$('scope').value==='a'
  $('scope').disabled=encoding==='linear'
  const suffix=encoding==='linear'?'':encoding==='contrast'?' · 2×':encoding==='matched'?' · capped':' · binary'
  $('busy').textContent='Preparing field calculations…';$('busy').hidden=false
  $('status').textContent='Preparing both designs';$('retry').hidden=true
  $('save').disabled=$('play').disabled=timeline.disabled=true
  timeline.value=0
  $('A-info').textContent=$('B-info').textContent=$('source-info').textContent=''
  $('clock').textContent='0000 ms';$('index').textContent='…'
  const code=$('source').value
  const item=code==='file'?file:items.find(v=>v.id===code)
  if(!item)return error(Error('Select a source'),id)
  const ids=[state.id,$('baseline').value],D=state.D
  sourceName=item.title
  const linked=code==='approach'&&['S28','P30','P40'].includes(state.id)&&D===47&&numeric('light')===2&&numeric('blur')===7.5&&encoding!=='contrast'
  $('trace').textContent=linked?'Follow frame ↓':'Spike trials ↓'
  $('trace').onclick=()=>{
   if($('player').classList.contains('rd-expanded'))$('expand').click()
   if(!linked)return
   toggle(false)
   const opts={id:state.id+(encoding==='linear'?'':'-'+encoding),frame:current}
   $('lab').axonFrame=opts
   $('lab').dispatchEvent(new Event('rd-replay'))
  }
  $('credit').hidden=!item.credit
  $('credit').textContent=item.credit?item.credit+' · '+item.license:''
  if(item.source)$('credit').href=item.source
  $('name-A').textContent=ids[0]+suffix;$('name-B').textContent=ids[1]+(firstOnly?'':suffix)
  const op=ids.map((k,i)=>{
   const d=spec.designs.find(q=>q.id===k),m=cases.find(q=>q.id===k&&q.D===D)
   $(i?'label-B':'label-A').textContent=(d.h?'Pillar':'Flat')+' · '+d.pitch+' µm · '+m.n.toLocaleString('en-US')+' sites'
   return {d,m}
  })
  const s=source(item,code==='file'?url:code==='laboratory'?saved:'')
  let worker
  slot={close(){worker?.terminate();s.end()}}
  const level=numeric('light'),blur=numeric('blur')
  try{
   const [tables]=await Promise.all([Promise.all(op.map(o=>binary(o.m))),s.ready])
   if(key!==id)return
   seq=s.count()
   timeline.max=seq-1
   worker=new Worker(src('bench-worker.mjs'),{type:'module'})
   worker.onerror=e=>error(e,id)
   let i=0
   worker.onmessage=async e=>{
    if(key!==id)return
    try{
     const r=e.data
     if(r.error)throw Error(r.error)
     if(!r.ready){
      if(r.frame!==pack.length)throw Error('Unexpected frame order')
      pack.push({rgb:incoming,scores:r.results.map(x=>x.info),output:r.results.map(x=>x.output)})
      $('status').textContent='Computing '+pack.length+' / '+seq
      $('loaded').style.width=100*pack.length/seq+'%'
      if(pack.length===1){draw();$('busy').hidden=true;$('play').disabled=timeline.disabled=false}
      if(pack.length===seq){
       pending=false;slot.close()
       $('status').textContent='Complete · '+seq+' frames'
       $('save').disabled=false
       return
      }
     }
     incoming=await s.read(i)
     if(id!==key)return
     worker.postMessage({frame:i++,data:incoming.data,level,blur,encoding,firstOnly})
    }catch(err){error(err,id)}
   }
   let incoming
   worker.postMessage({start:op.map((o,j)=>({...o,buf:tables[j]}))},tables)
  }catch(e){error(e,id)}
 }
 $('play').onclick=()=>toggle(!play)
 $('prev').onclick=()=>{toggle(false);current=Math.max(0,current-1);draw()}
 $('next').onclick=()=>{toggle(false);current=Math.max(0,Math.min(pack.length-1,current+1));draw()}
 timeline.oninput=()=>{toggle(false);current=Math.max(0,Math.min(pack.length-1,+timeline.value));draw()}
 for(let k of ['palette','range'])$(k).onchange=()=>{heat();draw();$('ends').textContent=($('palette').value==='mono'?'0 to +':'±')+$('range').value+' mV'}
 $('scope').onchange=$('encoding').onchange=$('source').onchange=$('light').onchange=$('blur').onchange=$('baseline').onchange=$('retry').onclick=()=>run().catch(e=>error(e,key))
 $('pick').onchange=()=>{
  const b=$('pick').files[0];if(!b)return
  if(url)URL.revokeObjectURL(url)
  file={title:b.name.slice(0,28),kind:b.type.startsWith('video/')?'video':'image',id:'file'}
  url=URL.createObjectURL(b);$('pick').value=''
  $('source').querySelector('[value=file]')?.remove()
  $('source').append(new Option(file.title,'file'));$('source').value='file';run().catch(e=>error(e,key))
 }
 $('import').onclick=()=>$('pick').click()
 $('save').onclick=()=>{
  const csv=['frame,time_ms,plate,drive,design,gap_um,peak_mW_per_mm2,blur_sigma_um,score,pearson,mean_mV,sd_mV,min_mV,max_mV,absMax_uA,net_flash_nC,open_area_mW,drive_gain,aperture_shortfall']
  pack.forEach((f,k)=>f.scores.forEach((s,i)=>csv.push([k,k*40,i?'B':'A',i&&$('scope').value==='a'?'linear':$('encoding').value,i?$('baseline').value:state.id,state.D,numeric('light'),numeric('blur'),s.score,s.corr,s.mean,s.rms,s.lo,s.hi,s.imax,s.charge,s.light,s.gain,+s.shortfall].join(','))))
  downloads('Retina-'+state.id+'-'+$('baseline').value+'.csv',csv.join('\n')+'\n')
 }
 $('expand').onclick=()=>{
  const x=$('player').classList.toggle('rd-expanded');$('expand').textContent=x?'Exit full view':'Expand ↗'
 }
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('player').classList.contains('rd-expanded'))$('expand').click()})
 heat()
 return {update(){run().catch(e=>error(e,key))}}
}
