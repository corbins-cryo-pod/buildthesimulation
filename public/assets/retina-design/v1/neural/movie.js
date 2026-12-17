/* Camera study. Voltage samples and spike events are saved independently.
 * Each 40 ms frame shows the signed peak shift and spikes inside that interval.
 * The same renderers produce the offline 25 Hz video and responsive web plates.
 */
const asset=name=>new URL(name,import.meta.url).href
const fmt=n=>n.toLocaleString('en-US')
const time=f=>((f*40)/1000).toFixed(2)+' s'
const cream='#f9f1d7', dark='#081921', line='#34505b', dim='#b4cbd0', amber='#ffbf69', teal='#65dada'
const nFrames=75
const labels={linear:'Linear',binary:'One-bit',matched:'Matched'}
const sep=(d)=>d.design+' · '+labels[d.mode]
const title=(d)=>d.design+' · '+(d.mode==='matched'?'Matched one-bit':labels[d.mode]+' camera')
function image(name){
 return new Promise((resolve,reject)=>{
  const pic=new Image()
  pic.onload=()=>resolve(pic);pic.onerror=reject;pic.src=asset(name)
 })
}
async function get(name){
 const r=await fetch(asset(name))
 if(!r.ok)throw Error('Replay unavailable')
 return r
}
export async function loadFilm(file=async name=>(await get(name)).json()){
 const [index,study,source,mask]=await Promise.all([file('film.json'),file('study.json'),image('approach.webp'),image('mask.png')])
 return {...index,axons:study.axons,source,mask}
}
export async function loadCase(index,id) {
 const desc=index.movies.find(x=>x.id===id)
 if(!desc)throw Error('Unknown camera condition')
 const [run,packed]=await Promise.all([get(id+'-film.json').then(r=>r.json()),get(id+'-voltage.bin').then(r=>r.arrayBuffer())])
 const cells=index.terminal.length,peak=new Int16Array(packed)
 if(cells!==1718||index.axons.length!==1448||peak.length!==nFrames*cells||run.segments.length!==nFrames)throw Error('Bad frame size')
 if(new Uint8Array(new Uint16Array([1]).buffer)[0]!==1){
   const bytes=new DataView(packed)
   for(let j=0;j<peak.length;j++)peak[j]=bytes.getInt16(j*2,true)
 }
 const counts=Array.from({length:nFrames},()=>new Uint8Array(index.axons.length))
 const rows=Array.from({length:index.axons.length},()=>[])
 for(const [i,...event] of run.events){
  rows[i]=event
  for(const t of event)counts[Math.floor(t/4000)][i]++
 }
 const levels=counts.map((_,f)=>{
  const sample=peak.subarray(f*cells,(f+1)*cells)
  return {sample,max:Math.max(...sample)/1000,min:Math.min(...sample)/1000}
 })
 return {...desc,run,index,levels,counts,rows}
}
function color(x){
 // Separate signed colors with a fixed asinh scale. 0.1 mV is the transition.
 const u=Math.asinh(Math.min(12000,Math.abs(x))/100)/Math.asinh(120)
 const colors=x>=0?[[39,62,74],[25,159,156],[163,235,176],[255,246,127]]:[[39,62,74],[120,109,190],[232,132,197],[255,223,237]]
 const j=Math.min(2,Math.floor(u*3)),v=u*3-j
 return 'rgb('+colors[j].map((a,i)=>Math.round(a*(1-v)+v*colors[j+1][i])).join(',')+')'
}
const lookup=Array.from({length:24001},(_,i)=>color(i-12000))
function ink(x){return lookup[Math.min(24000,Math.max(0,12000+x))]}
function point(c,x,y,r,fill){
 c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
}
function text(c,s,x,y,fill=dim,font='12px monospace',align='left'){
 c.font=font;c.textAlign=align;c.fillStyle=fill;c.fillText(s,x,y)
}
function surface(canvas){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!(w&&h))return
 const k=Math.min(devicePixelRatio||1,2)
 const dw=Math.round(w*k),dh=Math.round(h*k)
 if(canvas.width!==dw)canvas.width=dw
 if(canvas.height!==dh)canvas.height=dh
 const c=canvas.getContext('2d')
 c.setTransform(dw/w,0,0,dh/h,0,0);c.fillStyle=dark;c.fillRect(0,0,w,h)
 return {w,h,c}
}
function camera(p,run,f,mask){
 if(!p)return
 const {c,w,h}=p,s=Math.min(w,h)
 const pic=mask&&run.mode!=='linear'?run.index.mask:run.index.source
 c.imageSmoothingEnabled=pic!==run.index.mask
 c.drawImage(pic,240*(f%15),240*Math.floor(f/15),240,240,(w-s)/2,(h-s)/2,s,s)
 const a=s*270/2000,b=s*160/2000
 c.lineWidth=3;c.strokeStyle='#081921aa';c.strokeRect((w-a)/2,(h-b)/2,a,b)
 c.lineWidth=1.5;c.strokeStyle=cream;c.strokeRect((w-a)/2,(h-b)/2,a,b)
}
function map(p,run,f,neurons,selected=-1){
 if(!p)return
 const {c,w,h}=p
 const k=Math.min((w-8)/270,(h-10)/230)
 c.lineWidth=1;c.strokeStyle=line;c.setLineDash([3,4])
 c.strokeRect(w/2-k*135,h/2-k*80,k*270,k*160);c.setLineDash([])
 const table=neurons?run.index.axons:run.index.terminal
 const colors=run.levels[f].sample
 const counts=run.counts[f]
 for(let i=0;i<table.length;i++){
  const [,x,y]=table[i]
  if(neurons&&counts[i])continue
  point(c,w/2+x*k,h/2-y*k,Math.max(.72,k*(neurons?1.6:2.46)),neurons?'#2e4c59':ink(colors[i]))
 }
 if(!neurons&&selected>=0){
  for(const j of run.index.wiring[selected]){
   const a=table[j]
   c.beginPath();c.strokeStyle=cream;c.lineWidth=1.4
   c.arc(w/2+a[1]*k,h/2-a[2]*k,Math.max(3.4,k*4.45),0,Math.PI*2);c.stroke()
  }
 }
 if(neurons){
  for(let i=0;i<table.length;i++)if(counts[i]){
   const [,x,y,t]=table[i]
   point(c,w/2+x*k,h/2-y*k,Math.max(1.4,k*(2.65+Math.min(2,counts[i]-1)*.65)),t.startsWith('on')?amber:teal)
  }
  if(selected>=0){
   const a=table[selected]
   c.beginPath();c.strokeStyle=cream;c.lineWidth=1.5
   c.arc(w/2+a[1]*k,h/2-a[2]*k,Math.max(5,k*5),0,Math.PI*2);c.stroke()
  }
 }
 return k
}
function raster(p,run,f,selected=-1){
 if(!p)return
 const {c,w,h}=p
 const k=w/nFrames, rows=run.index.axons
 c.fillStyle='#102633';c.fillRect(k*f,0,k,h)
 c.fillStyle=line
 for(let i=1;i<6;i++)c.fillRect(Math.round(w*i/6),0,1,h)
 if(selected>=0){
  c.fillStyle='#dfdac2aa';c.fillRect(0,(selected+.5)*h/rows.length,w,1)
 }
 for(const [i,...spikes] of run.run.events){
  c.fillStyle=rows[i][3].startsWith('on')?amber:teal
  for(const t of spikes)c.fillRect(t*w/300000,i*h/rows.length,Math.max(1,w/900),Math.max(1,h/103))
 }
 if(!run.spikes)text(c,'No spikes in 3 s',w/2,h*.57,cream,'italic '+Math.min(19,h*.25)+'px Georgia,serif','center')
 c.fillStyle=cream;c.fillRect((f+.5)*k-1,0,2,h)
}
function sign(a){return (a>0?'+':'')+a.toFixed(2)}
function range(run,f){const v=run.levels[f];return sign(v.min)+' to '+sign(v.max)+' mV'}
function download(run){
 const header='design,encoder,D_um,id,type,soma_x_um,soma_y_um,count,t_ms'
 const csv=[header]
 for(const [i,row] of run.rows.entries()){
  const from=[run.design,run.mode,47,...run.index.axons[i],row.length]
  if(!row.length)csv.push([...from,''].join(','))
  else for(const t of row)csv.push([...from,t/100].join(','))
 }
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([csv.join('\n')+'\n'],{type:'text/csv'}))
 a.download=run.id+'-47-approach.csv'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}

export function mountMovie(el,file){
 el.className='rn-film'
 el.innerHTML=`
 <div class="rn-intro">
   <p>Follow one fish through 75 flashes. The white box marks a 270 × 160 µm window on the 2 mm array. Compare the voltage in 1,718 bipolar cells with the spikes from 1,448 ganglion cells.</p>
   <a href="${asset('film.csv')}" download>Frame counts (.csv) ↓</a>
 </div>
 <p class="rn-state" role="status" data-mv="loading">Loading camera trials…</p>
 <div data-mv="stage" hidden>
  <div class="rn-tools">
   <label>Camera trial <select data-mv="which"></select></label>
   <span class="rn-constants">47 µm to INL · 25 Hz · 9.8 ms flash</span>
   <div class="rn-export">
    <a data-mv="decode" href="#decoder">Decode this frame ↓</a>
    <button type="button" data-mv="events">Axon events ↓</button>
    <a data-mv="clip" download>Video (.mp4) ↓</a>
   </div>
  </div>
  <div class="rn-triptych">
   <div class="rn-plate">
    <div class="rn-cap"><span data-mv="cameraTitle">Camera</span><span class="rn-small" data-mv="frame"></span></div>
    <canvas data-mv="source" role="img" aria-label="Approaching fish with the retinal window marked in white"></canvas>
    <div class="rn-note"><span>2 × 2 mm</span><button type="button" data-mv="mask" hidden>Show mask</button></div>
   </div>
   <div class="rn-plate">
    <div class="rn-cap"><span>Bipolar terminals</span><span class="rn-small">Signed peak</span></div>
    <canvas data-mv="bipolar" role="img" aria-label="Peak imposed terminal voltage by bipolar cell. Pink is negative and green is positive."></canvas>
    <div class="rn-note"><span class="rn-volts" aria-hidden="true"></span><span data-mv="voltage"></span></div>
   </div>
   <div class="rn-plate">
    <div class="rn-cap"><span>Ganglion spikes</span><span class="rn-small"><b class="rn-on">● ON</b> <b class="rn-off">● OFF</b></span></div>
    <canvas data-mv="map" role="img" aria-label="Ganglion somas in this 40 millisecond interval. Select a soma to inspect its spikes."></canvas>
    <div class="rn-note"><span data-mv="active"></span><span data-mv="onoff"></span></div>
   </div>
  </div>
  <div class="rn-film-raster">
   <canvas data-mv="raster" role="img" aria-label="Three-second raster by increasing soma x-coordinate. Select any time to seek."></canvas>
   <div><span>0 s</span><span>1 s</span><span>2 s</span><span>3 s</span></div>
  </div>
  <div class="rn-player">
    <button type="button" data-mv="play" aria-label="Play camera replay">▷ Play</button>
    <span data-mv="clock"></span>
    <input type="range" data-mv="seek" min="0" max="74" step="1" value="0" aria-label="Camera frame, zero through seventy-four">
    <select data-mv="speed" aria-label="Camera playback rate"><option value=".1">1/10 ×</option><option value=".25">1/4 ×</option><option value=".5" selected>1/2 ×</option><option value="1">1 ×</option></select>
  </div>
  <div class="rn-select">
   <label>Axon ID <input type="number" data-mv="id" step="1" min="0" max="9938" aria-label="Camera trial ganglion cell ID"></label>
   <button type="button" data-mv="next">Next active →</button>
   <button type="button" data-mv="clear" hidden>Clear</button>
   <span data-mv="lookup"></span>
  </div>
  <p class="rn-study-text" data-mv="result" role="status"></p>
  <details class="rn-appendix">
   <summary>Compare camera encoders and devices</summary>
   <div class="rn-data"><table data-mv="compare"></table></div>
   <p>The full array is 2 mm wide. Each of these trials keeps a fixed 47 µm base-to-INL distance, a 2 mW/mm² irradiance ceiling and 9.8 ms illumination in each 40 ms interval. The design selector below controls a separate spot experiment.</p>
   <p>The linear camera preserves brightness gradients. After seeing its weak response, we tested a one-bit encoder. It switches on at one third of maximum linear luminance. For S28 this raises mean aperture irradiance from 0.568 to 0.783 mW/mm². Both contrast and total light exposure change.</p>
   <p>In the matched test the bright pixels of the one-bit pattern are dimmed together. This keeps total light collected across all apertures equal to that of the linear run in every frame for the same device. Within the small retinal window, exposure can still differ. The table averages aperture irradiance across pixels and flashes.</p>
   <p>The input passes through a Gaussian blur with σ = 7.5 µm, then a coupled circuit model for the full array. Each movie carries electrode charge, passive polarization and network state across all 75 frames. The dashed box is a registration guide. The ganglion somas can extend beyond it.</p>
   <p>Each terminal dot marks the mean position of its outgoing contacts. Its color shows the signed voltage shift of largest magnitude during that frame, on a fixed nonlinear scale from −12 to +12 mV. Each soma lights for a spike within that same 40 ms interval. The raster orders cells by increasing soma x. An empty raster records a modeled threshold result. None of these views estimates visual perception.</p>
   <p>Selecting an axon outlines all its direct bipolar inputs. These graph connections do not establish which synapses caused an individual spike. They exclude amacrine contacts. <a href="${asset('contacts.csv')}" download>Direct bipolar connections (.csv) ↓</a></p>
   <p>Source footage from <a href="https://commons.wikimedia.org/wiki/File:Ex1402-dive11_fish.webm" target="_blank" rel="noopener">NOAA Okeanos Explorer</a> · CC0.</p>
  </details>
 </div>`
 const $=Object.fromEntries([...el.querySelectorAll('[data-mv]')].map(e=>[e.dataset.mv,e]))
 let index,run,serial=0,dead=false,frame=0,selected=-1,mask=false,k=1
 let tick=0,start=0,origin=0
 const cache=new Map()
 function stop(){
  cancelAnimationFrame(tick);tick=0
  $.play.textContent='▷ Play';$.play.setAttribute('aria-label','Play camera replay')
 }
 function draw(){
  if(!run||dead)return
  camera(surface($.source),run,frame,mask)
  map(surface($.bipolar),run,frame,false,selected)
  k=map(surface($.map),run,frame,true,selected)||k
  raster(surface($.raster),run,frame,selected)
  $.seek.value=String(frame);$.clock.textContent=time(frame)
  $.seek.setAttribute('aria-valuetext','Frame '+(frame+1)+' of 75, '+time(frame))
  $.frame.textContent=String(frame+1).padStart(2,'0')+' / 75'
  $.voltage.textContent=range(run,frame)
  const [a,b,n]=run.run.segments[frame]
  $.active.textContent=fmt(n)+' active'
  $.onoff.textContent=fmt(a)+' ON · '+fmt(b)+' OFF'
  $.clear.hidden=selected<0
  if(selected<0){
   $.lookup.textContent='Select a ganglion soma to inspect its spikes and direct bipolar inputs.'
   return
  }
  const cell=index.axons[selected]
  const events=run.rows[selected]
  const times=events.filter(t=>Math.floor(t/4000)===frame).map(t=>(t/100).toFixed(2))
  const type=(cell[3].startsWith('on')?'ON':'OFF')+(cell[3].endsWith('G')?' midget':' parasol')
  const inputs=index.wiring[selected]
  const volts=inputs.map(i=>run.levels[frame].sample[i]/1000)
  const summary=inputs.length===1?'Bipolar '+index.terminal[inputs[0]][0]+' at '+sign(volts[0])+' mV':
     inputs.length+' bipolar inputs from '+sign(Math.min(...volts))+' to '+sign(Math.max(...volts))+' mV'
  $.lookup.textContent=type+' · '+events.length+' in 3 s · '+(times.length?times.join(', ')+' ms':'Silent this frame')+' · '+summary
 }
 function setFrame(t){
  const nf=Math.max(0,Math.min(74,Math.floor(t)))
  if(nf===frame)return
  frame=nf;draw()
 }
 function animate(now){
  if(dead||!run){stop();return}
  const at=origin+Math.max(0,now-start)*Number($.speed.value)/40
  setFrame(at)
  if(at>=75)stop();else tick=requestAnimationFrame(animate)
 }
 $.play.onclick=()=>{
  if(tick){stop();return}
  if(!run)return
  origin=frame===74?0:frame;start=performance.now()
  $.play.textContent='Ⅱ Pause';$.play.setAttribute('aria-label','Pause camera replay')
  tick=requestAnimationFrame(animate)
 }
 $.speed.onchange=()=>{origin=frame;start=performance.now()}
 $.seek.oninput=()=>{stop();setFrame(+$.seek.value)}
 $.raster.onclick=e=>{if(run){stop();setFrame(e.offsetX*75/$.raster.clientWidth)}}
 $.events.onclick=()=>{if(run)download(run)}
 $.mask.onclick=()=>{mask=!mask;updateMask();draw()}
 function updateMask(){
  $.mask.hidden=run.mode==='linear'
  $.mask.textContent=mask?'Show camera':'Show mask'
  $.cameraTitle.textContent=mask?'Before blur':'Camera'
  $.source.setAttribute('aria-label',mask?'One-bit mask before blur with the retinal window marked in white':'Approaching fish with the retinal window marked in white')
 }
 function pick(i,seek){
  if(!run||i<0)return
  selected=i;$.id.value=String(index.axons[i][0])
  if(seek&&run.rows[i].length){stop();frame=Math.floor(run.rows[i][0]/4000)}
  draw()
 }
 $.map.onclick=e=>{
  if(!run)return
  const x=(e.offsetX-$.map.clientWidth/2)/k,y=($.map.clientHeight/2-e.offsetY)/k
  let best=Infinity,j=0
  index.axons.forEach((a,i)=>{const d=(a[1]-x)**2+(a[2]-y)**2;if(d<best){best=d;j=i}})
  pick(j,false)
 }
 $.id.onchange=()=>{
  if(!run)return
  const i=index.axons.findIndex(a=>a[0]===Number($.id.value))
  if(i>=0)pick(i,true)
  else{selected=-1;draw();$.id.value='';$.lookup.textContent='Unknown ganglion ID. Select a soma from the map.'}
 }
 $.id.onkeydown=e=>{if(e.key==='Enter')$.id.blur()}
 $.clear.onclick=()=>{selected=-1;$.id.value='';draw()}
 $.next.onclick=()=>{
  if(!run)return
  for(let t=1;t<=run.rows.length;t++){
   const i=(selected+t)%run.rows.length
   if(run.rows[i].length){pick(i,true);break}
  }
 }
 const lab=document.getElementById('rd-lab')
 $.decode.onclick=()=>{
  if(!lab||!run)return
  stop()
  lab.decoderFrame={id:run.id,frame}
  lab.dispatchEvent(new Event('rd-decode'))
 }
 function resume(){
  const req=lab?.axonFrame
  if(index&&req&&index.movies.some(d=>d.id===req.id))return choose(req.id,req.frame)
 }
 lab?.addEventListener('rd-replay',resume)
 async function choose(id,at){
  const token=++serial
  stop();$.which.value=id
  $.loading.textContent='Loading '+id+'…';$.loading.hidden=false
  if(!cache.has(id))cache.set(id,loadCase(index,id))
  let data
  try{data=await cache.get(id)}
  catch{
   cache.delete(id)
   if(token!==serial||dead)return
   $.loading.textContent='The camera trial could not be loaded.'
   if(run)$.which.value=run.id
   return
  }
  if(token!==serial||dead)return
  run=data;mask=false;updateMask()
  if(at!==undefined)frame=at
  $.loading.hidden=true;$.stage.hidden=false
  $.next.disabled=!run.active
  $.clip.href=asset(id+'-approach.mp4')
  $.clip.download=id+'-approach.mp4'
  $.result.textContent=title(run)+' · '+fmt(run.sites)+' pixels. '+(run.active?'In three seconds, '+fmt(run.active)+' of 1,448 modeled axons fired '+fmt(run.spikes)+' spikes. ':'No spikes occurred in any of the 1,448 modeled axons over three seconds. ')+'The largest imposed voltage shift was '+run.peak.toFixed(2)+' mV in magnitude. '+(run.clipped?fmt(run.clipped)+' cells reached the numerical limit. ':'')+(run.mode==='binary'?'The one-bit test changes total light exposure as well as contrast.':run.mode==='matched'?'Each frame matches the linear camera’s total light across the array.':'')
  for(const tr of $.compare.querySelectorAll('[data-case]'))tr.classList.toggle('rn-focus',tr.dataset.case===id)
  draw()
 }
 $.which.onchange=()=>choose($.which.value)
 $.compare.onclick=e=>{const tr=e.target.closest('tr[data-case]');if(tr&&e.target.closest('button'))choose(tr.dataset.case)}
 const io=new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)stop()})
 const resize=new ResizeObserver(draw)
 io.observe(el);resize.observe($.source);resize.observe($.raster)
 loadFilm(file).then(data=>{
  if(dead)return
  index=data
  $.which.innerHTML=index.movies.map(d=>'<option value="'+d.id+'">'+sep(d)+'</option>').join('')
  $.compare.innerHTML='<thead><tr><th>Camera trial</th><th>Pixels</th><th>Mean mW/mm²</th><th>Peak |ΔV|</th><th>Active axons</th><th>Spikes</th><th>Bounded cells</th></tr></thead><tbody>'+index.movies.map(d=>'<tr data-case="'+d.id+'"><th><button type="button">'+sep(d)+'</button></th><td>'+fmt(d.sites)+'</td><td>'+d.dose.toFixed(3)+'</td><td>'+d.peak.toFixed(2)+' mV</td><td>'+fmt(d.active)+'</td><td>'+fmt(d.spikes)+'</td><td>'+fmt(d.clipped)+'</td></tr>').join('')+'</tbody>'
  const first=index.movies.find(x=>x.id==='P40-matched'&&x.spikes)||index.movies.find(x=>x.spikes)||index.movies[0]
  return resume()||choose(first.id)
 }).catch(()=>{$.loading.textContent='The camera comparison is unavailable.'})
 return {destroy(){lab?.removeEventListener('rd-replay',resume);dead=true;stop();io.disconnect();resize.disconnect()}}
}

// The downloadable clips use the same maps and frame intervals as the player.
export function renderFrame(canvas,run,f){
 if(canvas.width!==1280)canvas.width=1280
 if(canvas.height!==720)canvas.height=720
 const c=canvas.getContext('2d')
 const paper='#f4f0e5',ink='#18231f'
 const serif=(size,italic=false)=>(italic?'italic ':'')+size+'px Georgia,serif'
 const mono=size=>size+'px monospace'
 const panel=(x,y,w,h,paint)=>{
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip()
  c.fillStyle=dark;c.fillRect(0,0,w,h);paint({c,w,h});c.restore()
 }
 c.fillStyle=paper;c.fillRect(0,0,1280,720)
 text(c,'Vision Laboratory',25,54,ink,serif(41))
 text(c,'From light to ganglion spikes',350,52,ink,serif(27,true))
 text(c,title(run)+'  /  47 µm',1253,49,ink,mono(22),'right')
 c.fillStyle=dark;c.fillRect(22,76,1236,500)
 text(c,'Camera',43,111,cream,serif(26,true))
 text(c,'2 × 2 mm',383,110,dim,mono(17),'right')
 text(c,'Bipolar terminals',425,111,cream,serif(26,true))
 text(c,'1,718',807,110,dim,mono(17),'right')
 text(c,'Ganglion spikes',849,111,cream,serif(26,true))
 text(c,'1,448',1234,110,dim,mono(17),'right')
 panel(31,128,362,306,p=>camera(p,run,f,false))
 panel(413,128,408,306,p=>map(p,run,f,false))
 panel(839,128,408,306,p=>map(p,run,f,true))
 if(run.mode!=='linear'){
   c.strokeStyle=cream;c.lineWidth=1;c.strokeRect(59,128,82,82)
   panel(60,129,80,80,p=>camera(p,run,f,true))
 }
 text(c,'Window 270 × 160 µm',211,464,dim,mono(17),'center')
 text(c,'Peak '+range(run,f),617,464,dim,mono(17),'center')
 const [a,b,n]=run.run.segments[f]
 text(c,a+' ON',857,464,amber,mono(18))
 text(c,b+' OFF',974,464,teal,mono(18))
 text(c,n+' active',1236,464,cream,mono(18),'right')
 c.fillStyle=line;c.fillRect(403,76,1,404);c.fillRect(829,76,1,404);c.fillRect(22,483,1236,1)
 panel(39,491,1200,76,p=>raster(p,run,f))
 c.fillStyle='#137568';c.fillRect(22,577,1236*(f+1)/75,5)
 text(c,time(f)+'   '+String(f+1).padStart(2,'0')+' / 75',26,620,ink,mono(20))
 text(c,fmt(run.active)+' active axons  ·  '+fmt(run.spikes)+' spikes in 3 s',1253,620,ink,serif(24),'right')
 text(c,'Modeled retinal activity. Dots show voltage extrema and spikes in each 40 ms interval.',26,659,ink,serif(23,true))
 text(c,'NOAA Okeanos Explorer   /   CC0',26,698,ink,mono(16))
 text(c,'buildthesimulation.com',1253,698,ink,mono(17),'right')
}
