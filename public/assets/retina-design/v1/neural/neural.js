/** Replays the simulated outputs of the local computer experiment.
 * Stored spike times drive the display directly, with a fixed 16 ms persistence.
 * See ../docs/retina-design/neural/README.md in the repository.
 */
import {mountMovie} from './movie.js'
const dataURL = file => new URL(file,import.meta.url).href
const N = n => n.toLocaleString('en-US')
const fixed = (n,j=1) => n==null?'—':n.toFixed(j)
const label = {onG:'ON midget',offG:'OFF midget',onP:'ON parasol',offP:'OFF parasol'}
const routes = {all:'Both populations',network:'Bipolar only',direct:'Ganglion only',sham:'Dark control'}
const scenes = {motion:'Moving spot',disk:'Fixed spot',single:'Single pixel'}
const on = '#ffbf69', off='#65dada', white='#fff7dc', dim='#8eacb7', grid='#263f49'
const palette = {onP:on,onG:on,offP:off,offG:off}
const FONT = '11px Mono,monospace'
const guide = 'https://github.com/corbins-cryo-pod/buildthesimulation/tree/main/docs/retina-design/neural'
function opts(o){return Object.entries(o).map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}
function stroke(c,x1,y1,x2,y2,color=grid,width=1) {
  c.strokeStyle=color;c.lineWidth=width
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()
}
function spot(c,x,y,r,fill,edge,w=1) {
  c.beginPath();c.arc(x,y,r,0,Math.PI*2)
  if(fill){ c.fillStyle=fill; c.fill() }
  if(edge){ c.lineWidth=w; c.strokeStyle=edge; c.stroke() }
}
function text(c,s,x,y,color=dim,align='left',font=FONT) {
  c.fillStyle=color;c.textAlign=align;c.font=font
  c.fillText(s,x,y)
}
function surface(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight
  const scale=Math.min(devicePixelRatio||1,2)
  if(!w||!h)return null
  if(canvas.width!==Math.round(w*scale))canvas.width=Math.round(w*scale)
  if(canvas.height!==Math.round(h*scale))canvas.height=Math.round(h*scale)
  const c=canvas.getContext('2d')
  c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
  c.fillStyle='#081921';c.fillRect(0,0,w,h)
  return {c,w,h}
}
function csvFile(name,lines) {
  const a=document.createElement('a')
  const text=lines.map(row=>row.join(',')).join('\n')+'\n'
  a.href=URL.createObjectURL(new Blob([text],{type:'text/csv'}))
  a.download=name;a.click()
  window.setTimeout(()=>URL.revokeObjectURL(a.href),4000)
}

export function mount(el,spec,selectId) {
  const idList=spec.designs.map(d=>d.id)
  const list=new Map(spec.designs.map(d=>[d.id,d]))
  let id=list.has(selectId)?selectId:idList[0], D=spec.gap
  let scene='motion', route='all', cursor=89, active=5233, trail=true
  let meta, trial, counts, pending=0, index=0, raster, map
  const cached=new Map()
  const url=path=>dataURL(path)
  function file(name) {
    if(!cached.has(name))cached.set(name,fetch(url(name)).then(r=>{
      if(!r.ok)throw new Error('HTTP '+r.status)
      return r.json()
    }).catch(e=>{cached.delete(name);throw e}))
    return cached.get(name)
  }
  const options=rows=>rows.map(s=>`<option value="${s}">${s}</option>`).join('')
  el.innerHTML=`
  <div class="rn-study">
    <div data-rn="film"></div>
    <h3 class="rn-subhead">Isolate a single stimulus</h3>
    <div class="rn-intro">
      <p>Track a moving spot through 1,448 modeled ganglion cells. Compare the response when voltage is applied to bipolar terminals, ganglion somas or both.</p>
      <a href="${guide}" target="_blank" rel="noopener">Experiment notes</a>
    </div>
    <div class="rn-tools">
      <label>Design <select data-rn="design">${options(idList)}</select></label>
      <label>Base to INL <select data-rn="gap">${spec.gaps.map(d=>`<option value="${d}">${d} µm</option>`).join('')}</select></label>
      <label>Input <select data-rn="scene">${opts(scenes)}</select></label>
      <label>Drive <select data-rn="route">${opts(routes)}</select></label>
      <div class="rn-export"><button data-rn="csv" type="button" disabled>Axon events ↓</button><button data-rn="movie" type="button" hidden disabled>Make video</button></div>
    </div>
    <div class="rn-movie" data-rn="movieState" role="status" hidden></div>
    <p class="rn-state" data-rn="state" role="status">Reading spike times…</p>
    <div data-rn="work" hidden>
      <div class="rn-grid">
        <div class="rn-plate">
          <div class="rn-cap"><span>Ganglion somas</span><span class="rn-small"><b class="rn-on">● ON</b> &nbsp;<b class="rn-off">● OFF</b></span></div>
          <canvas data-rn="map" role="img" aria-label="Ganglion soma positions and projected stimulus. Use the axon ID field to inspect a specific cell."></canvas>
          <div class="rn-note"><span data-rn="sitecount"></span><button data-rn="trail" type="button"></button></div>
        </div>
        <div class="rn-plate">
          <div class="rn-cap"><span>Spike times</span><span class="rn-small">Rows by soma x</span></div>
          <canvas data-rn="raster" role="img" aria-label="Each mark is a modeled ganglion spike. Rows run from leftmost soma to rightmost soma."></canvas>
          <div class="rn-note"><span data-rn="explain"></span></div>
        </div>
      </div>
      <div class="rn-player">
        <button type="button" data-rn="play" aria-label="Play spike replay">▷ Play</button>
        <span data-rn="time"></span>
        <input type="range" data-rn="timebar" min="0" max="200" step=".1" value="89" aria-label="Time since first flash in milliseconds">
        <select aria-label="Playback speed relative to actual time" data-rn="speed"><option value=".01">1/100 ×</option><option value=".025" selected>1/40 ×</option><option value=".1">1/10 ×</option><option value="1">1 ×</option></select>
      </div>
      <div class="rn-select">
        <label>Axon ID <input type="number" data-rn="id" min="0" max="9938" step="1" inputmode="numeric" value="5233" aria-label="Ganglion cell ID"></label>
        <button type="button" data-rn="next">Next active →</button>
        <span data-rn="target" aria-live="polite"></span>
      </div>
      <div class="rn-summary" data-rn="totals"></div>
      <p class="rn-study-text" data-rn="note"></p>
      <details class="rn-appendix" data-rn="appendix">
        <summary>Compare every design on this input</summary>
        <div class="rn-data"><table data-rn="table"></table></div>
        <p data-rn="paired"></p>
        <div class="rn-audit">
          <div><h3>Where the signal enters</h3><p data-rn="source"></p></div>
          <div><h3>Numerical checks</h3><p data-rn="quality"></p></div>
        </div>
        <a href="${url('recruitment.csv')}" download>All recruitment trials (.csv) ↓</a>
      </details>
      <details class="rn-appendix rn-letter" data-rn="letters">
        <summary>What changes when the opening in a letter C moves?</summary>
        <div data-rn="lettercase">
          <div class="rn-letter-title">
            <h3 data-rn="which"></h3>
            <label>Second opening <select data-rn="direction"><option value="left">Left</option><option value="up">Up</option><option value="down">Down</option></select></label>
          </div>
          <p>Two independent flashes present a Landolt C at the same position. The gap and stroke are 24 µm wide. The optical blur has a 7.5 µm standard deviation. Both cell populations receive the simulated voltage.</p>
          <div class="rn-marks" role="group" aria-label="Activity by opening direction">
            <div><canvas data-rn="right" role="img" aria-label="Ganglion cells responding to a rightward gap"></canvas><p data-rn="aNum"></p></div>
            <div><canvas data-rn="other" role="img" aria-label="Ganglion cells responding to the second gap direction"></canvas><p data-rn="bNum"></p></div>
            <div><canvas data-rn="change" role="img" aria-label="Difference in spike count at each ganglion cell"></canvas><p data-rn="delta"></p></div>
          </div>
          <p data-rn="interpret"></p>
          <a href="${url('letters.csv')}" download>Opening comparisons (.csv) ↓</a>
        </div>
        <p data-rn="letterstate" role="status" hidden></p>
      </details>
    </div>
  </div>`
  const $=Object.fromEntries([...el.querySelectorAll('[data-rn]')].map(e=>[e.dataset.rn,e]))
  const film=mountMovie($.film,file)
  let tick=0, playFrom=0, origin=0
  let dead=false, letters, movieLink, movieJob
  const key=(design=id)=>[design,D,scene].join('-')
  function select(which){
    if(!list.has(which)||dead)return
    const same=which===id
    id=which
    $.design.value=id
    if(!same)load()
  }
  function gap(which){
    if(!spec.gaps.includes(+which)||dead)return
    const same=+which===D
    D=+which
    $.gap.value=String(D)
    if(!same)load()
  }
  function requestID(value){
    select(value)
    el.dispatchEvent(new CustomEvent('rd-design',{detail:value}))
  }
  $.design.onchange=()=>requestID($.design.value)
  $.gap.onchange=()=>{gap($.gap.value);el.dispatchEvent(new CustomEvent('rd-gap',{detail:D}))}
  $.scene.onchange=()=>{
    scene=$.scene.value
    cursor=scene==='motion'?89:10
    load()
  }
  $.route.onchange=()=>{route=$.route.value;load()}
  $.design.value=id
  $.gap.value=String(D)
  function stop(){
    cancelAnimationFrame(tick);tick=0
    $.play.textContent='▷ Play'
    $.play.setAttribute('aria-label','Play spike replay')
  }
  function animate(at) {
    if(dead||!trial){stop();return}
    cursor=Math.min(trial.T,playFrom+(at-origin)*Number($.speed.value))
    draw()
    if(cursor>=trial.T)stop()
    else tick=requestAnimationFrame(animate)
  }
  $.play.onclick=()=>{
    if(tick){stop();return}
    if(!trial)return
    playFrom=cursor>=trial.T?0:cursor
    origin=performance.now()
    $.play.textContent='Ⅱ Pause'
    $.play.setAttribute('aria-label','Pause spike replay')
    tick=requestAnimationFrame(animate)
  }
  $.speed.onchange=()=>{playFrom=cursor;origin=performance.now()}
  $.timebar.oninput=()=>{stop();cursor=+$.timebar.value;draw()}
  $.trail.onclick=()=>{trail=!trail;draw()}
  $.id.onchange=()=>{if(!pick(+$.id.value)){
    $.target.textContent='Unknown ganglion ID. Select a soma or choose the next active axon.'
    $.id.value=String(active)
  }}
  $.id.onkeydown=e=>{if(e.key==='Enter')$.id.blur()}
  $.next.onclick=()=>{
    if(!trial)return
    for(let j=1;j<=meta.axons.length;j++){
      const k=(index+j)%meta.axons.length
      if(trial.rows[k].length){pick(meta.axons[k][0],trial.rows[k][0]);break}
    }
  }
  $.table.onclick=e=>{const b=e.target.closest('button[data-switch]');if(b)requestID(b.dataset.switch)}
  $.csv.onclick=()=>{
    if(!trial)return
    const lines=[['design','base_to_inl_um','pattern','route','axon_id','type','soma_x_relative_um','soma_y_um','count','event_time_from_first_flash_ms']]
    for(const [i,a] of meta.axons.entries()){
      const row=trial.rows[i]
      for(const t of (row.length?row:['']))lines.push([id,D,scene,route,a[0],a[3],a[1],a[2],row.length,t])
    }
    csvFile(key()+'-'+route+'-axons.csv',lines)
  }
  const canRecord=typeof window.MediaRecorder==='function'&&typeof HTMLCanvasElement.prototype.captureStream==='function'&&
    typeof window.MediaRecorder.isTypeSupported==='function'
  const videoType=canRecord&&['video/mp4;codecs=avc1.42E01E','video/webm;codecs=vp8','video/webm','video/mp4']
    .find(mime=>MediaRecorder.isTypeSupported(mime))
  $.movie.hidden=!videoType
  $.movie.onclick=()=>{
    if(movieJob){movieJob.cancel();return}
    if(!trial||!videoType)return
    clearMovie()
    stop()
    try{record()}catch(err){
      movieJob?.cancel()
      $.movieState.textContent='This browser could not record a clip. The replay and event export are still available.'
      $.movieState.hidden=false
    }
  }
  function clearMovie(){
    movieJob?.cancel()
    if(movieLink)URL.revokeObjectURL(movieLink)
    movieLink=null
    $.movieState.hidden=true
    $.movieState.textContent=''
  }
  function record(){
    const canvas=document.createElement('canvas')
    canvas.width=1280;canvas.height=720
    const c=canvas.getContext('2d')
    const stream=canvas.captureStream(25)
    const close=()=>stream.getTracks().forEach(t=>t.stop())
    let recorder
    try{recorder=new MediaRecorder(stream,{mimeType:videoType,videoBitsPerSecond:4500000})}
    catch(e){close();throw e}
    const frames=[]
    const atIndex=index,atID=active
    const scale=trial.T>100?40:100
    const duration=trial.T*scale
    const lead=350, total=lead+duration+800
    const name=key()+'-'+route+'-'+atID
    let raf=0, stopped=false
    const started=performance.now()
    function end(cancel){
      if(stopped&& !cancel)return
      stopped=true
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange',background)
      if(cancel){
        movieJob=null
        $.movieState.hidden=true
        $.movie.textContent='Make video'
      }
      if(recorder.state!=='inactive')recorder.stop()
      close()
    }
    const job={cancel:()=>end(true)}
    const background=()=>{if(document.hidden)end(true)}
    const fail=()=>{
      if(job!==movieJob)return
      end(true)
      $.movieState.hidden=false
      $.movieState.textContent='Recording stopped. The replay and event export are still available.'
    }
    movieJob=job
    document.addEventListener('visibilitychange',background)
    $.movieState.hidden=false
    $.movieState.textContent='Preparing clip…'
    $.movie.textContent='Cancel video'
    recorder.ondataavailable=e=>{if(e.data&&e.data.size)frames.push(e.data)}
    recorder.onerror=fail
    recorder.onstop=()=>{
      if(job!==movieJob||dead)return
      if(!frames.length){fail();return}
      const type=frames[0].type||recorder.mimeType||videoType
      const ext=type.includes('mp4')?'mp4':'webm'
      movieLink=URL.createObjectURL(new Blob(frames,{type}))
      movieJob=null
      $.movie.textContent='Make video'
      $.movieState.textContent=''
      const a=document.createElement('a')
      a.href=movieLink;a.download=name+'.'+ext;a.textContent='Save '+id+' replay (.'+ext+') ↓'
      $.movieState.append(a)
    }
    recorder.start()
    function plate(x,y,w,h,action){
      c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip()
      c.fillStyle='#081921';c.fillRect(0,0,w,h)
      action({c,w,h})
      c.restore()
    }
    function paint(ms){
      const old=[cursor,trail,index]
      cursor=ms;trail=true;index=atIndex
      try{
        c.fillStyle='#f6f2e6';c.fillRect(0,0,1280,720)
        const ink='#1d211f'
        text(c,'Vision Laboratory',32,54,ink,'left','36px Georgia,serif')
        text(c,id+'  /  '+D+' µm gap  /  '+scenes[scene]+'  /  '+routes[route],1248,52,ink,'right','20px Mono,monospace')
        c.fillStyle='#081921';c.fillRect(24,81,1232,480)
        text(c,'Ganglion somas',45,121,white,'left','italic 27px Georgia,serif')
        text(c,'● ON',426,121,on,'left','18px Mono,monospace')
        text(c,'● OFF',505,121,off,'left','18px Mono,monospace')
        text(c,'Spike times',641,121,white,'left','italic 27px Georgia,serif')
        text(c,'ms after first flash',1229,121,dim,'right','16px Mono,monospace')
        const k=Math.min(trial.steps.length-1,Math.floor(ms/40))
        const lit=route!=='sham'&&ms-k*40<spec.flash
        plate(35,139,565,395,p=>drawMap(k,lit,p))
        plate(623,139,617,395,p=>drawRaster(p))
        stroke(c,613,82,613,560,'#354e55')
        stroke(c,24,566,24+1232*cursor/trial.T,566,'#006657',7)
        text(c,fixed(ms)+' ms  /  1/'+scale+' ×',35,610,ink,'left','21px Mono,monospace')
        text(c,'Axon '+atID+'  ·  '+label[meta.axons[atIndex][3]],1243,610,ink,'right','21px Mono,monospace')
        text(c,N(counts.active)+' of 1,448 axons active   ·   '+N(counts.spikes)+' simulated spikes   ·   '+N(counts.clipped)+' cells bounded',35,651,ink,'left','23px Georgia,serif')
        text(c,'Modeled retinal activity. Visual perception remains unknown.',35,693,ink,'left','italic 20px Georgia,serif')
        text(c,'buildthesimulation.com',1243,693,ink,'right','18px Mono,monospace')
      }finally{[cursor,trail,index]=old}
    }
    function render(now){
      if(dead||stopped||job!==movieJob)return
      const elapsed=now-started
      const progress=Math.min(1,Math.max(0,(elapsed-lead)/duration))
      try{paint(trial.T*progress)}catch(e){fail();return}
      $.movieState.textContent='Recording '+Math.round(100*progress)+'% · Keep this tab visible.'
      if(elapsed>=total)end(false)
      else raf=requestAnimationFrame(render)
    }
    render(started)
  }
  async function load(){
    const token=++pending
    stop()
    clearMovie()
    $.movie.disabled=true
    $.state.hidden=false; $.state.textContent='Reading spike times…'
    $.csv.disabled=true
    trial=null
    try {
      const [m,data]=await Promise.all([file('study.json'),file(id+'.json')])
      if(token!==pending||dead)return
      meta=m
      const s=meta.study[key()]
      const entries=route==='sham'?[]:data[key()][route]
      const rows=meta.axons.map(()=>[])
      for(const [i,...times] of entries)rows[i]=times.map(t=>t/100)
      counts=route==='sham'?meta.dark[scene]:s.summary[route]
      const steps=meta.steps[scene]
      const T=Math.max(40*steps.length,Math.ceil((counts.last||0)+1))
      trial={s,rows,steps,T}
      cursor=Math.min(cursor,T)
      $.timebar.max=String(T)
      $.state.hidden=true;$.work.hidden=false;$.csv.disabled=false;$.movie.disabled=false
      $.next.disabled=!counts.active
      report()
      pick(active)
      if($.letters.open)loadLetters()
    }catch(err){
      if(token!==pending||dead)return
      $.work.hidden=true
      $.state.hidden=false
      $.state.textContent='Could not load this replay. '
      const b=document.createElement('button');b.type='button';b.textContent='Retry';b.onclick=load;$.state.append(b)
    }
  }
  function pick(n,t) {
    if(!trial)return false
    const i=meta.axons.findIndex(a=>a[0]===n)
    if(i<0)return false
    index=i;active=n;$.id.value=String(n)
    if(t!=null){stop();cursor=t}
    const [,x,y,type]=meta.axons[i], row=trial.rows[i]
    const events=row.length?row.map(t=>t.toFixed(2)).join(', ')+' ms':'No spikes'
    $.target.textContent=`${label[type]} · (${fixed(x)}, ${fixed(y)}) µm · ${events}`
    draw()
    return true
  }
  function choose(canvas,nearest){
    canvas.addEventListener('click',e=>{
      if(!trial)return
      const r=canvas.getBoundingClientRect()
      nearest(e.clientX-r.left,e.clientY-r.top)
    })
  }
  choose($.map,(x,y)=>{
    if(!map)return
    let best=Infinity,i=index
    meta.axons.forEach((a,k)=>{
      const u=map.x(a[1])-x,v=map.y(a[2])-y
      if(u*u+v*v<best){best=u*u+v*v;i=k}
    })
    if(best<=225)pick(meta.axons[i][0])
  })
  choose($.raster,(x,y)=>{
    if(!raster)return
    let best=Infinity,i=index,when
    trial.rows.forEach((times,k)=>times.forEach(t=>{
      const u=raster.x(t)-x,v=raster.y(k)-y
      if(u*u+v*v<best){best=u*u+v*v;i=k;when=t}
    }))
    if(best<=324)pick(meta.axons[i][0],when)
    else {stop();cursor=Math.max(0,Math.min(trial.T,raster.t(x)));draw()}
  })
  function draw(){
    if(!trial||dead)return
    $.timebar.value=String(cursor)
    $.timebar.setAttribute('aria-valuetext',fixed(cursor)+' ms')
    $.time.textContent=fixed(cursor)+' ms'
    const k=Math.max(0,Math.min(trial.steps.length-1,Math.floor(cursor/40)))
    const lit=route!=='sham'&&cursor-40*k<spec.flash
    $.trail.textContent=trail?'Show full trial':'Show recent'
    $.sitecount.textContent=route==='sham'?'No illumination':`Frame ${k+1}/${trial.steps.length} · ${lit?'Flash':'Recovery'}`
    map=drawMap(k,lit);raster=drawRaster()
  }
  function drawMap(k,lit,p=surface($.map)){
    if(!p)return
    const {c,w,h}=p
    const u=Math.min((w-14)/383,(h-35)/236)
    const x=t=>w/2+u*t,y=t=>(h-15)/2-u*t
    for(let i=-150;i<=150;i+=50)stroke(c,x(i),y(-110),x(i),y(110),'#17303a',.7)
    for(let i=-100;i<=100;i+=50)stroke(c,x(-180),y(i),x(180),y(i),'#17303a',.7)
    c.save();c.beginPath();c.rect(0,0,w,h-24);c.clip()
    if(route!=='sham') {
      const d=list.get(id)
      for(const a of trial.s.sources){
        const alpha=a[2+k]
        if(alpha<=0)continue
        const v=x(a[0]),z=y(a[1])
        c.globalAlpha=(lit?.28:.095)*Math.sqrt(alpha)
        spot(c,v,z,u*d.outer,'#bacccc')
        c.globalAlpha=lit?.82:.42
        spot(c,v,z,u*d.outer,null,'#c2e4d4',.75)
        spot(c,v,z,u*d.r,lit?'#f1e6ad':'#638489')
        c.globalAlpha=1
      }
      if(scene!=='single'){
        c.setLineDash([4,3])
        spot(c,x(trial.steps[k]),y(0),u*meta.radius,null,lit?white:'#9fb0aa',1.3)
        c.setLineDash([])
      }
    }
    // Color persists after a spike to make 1–2 ms activity readable at low refresh rates.
    let shown=0
    for(let pass=0;pass<2;pass++)for(const [i,a] of meta.axons.entries()){
      const ts=trial.rows[i]
      let dt=Infinity
      if(!trail&&ts.length)dt=0
      else for(let j=ts.length-1;j>=0;j--)if(cursor>=ts[j]){dt=cursor-ts[j];break}
      const hot=dt<16
      if(hot!==!!pass)continue
      c.globalAlpha=hot?.28+.72*(1-dt/16):.64
      const r=hot?Math.max(1.65,1.55*u):Math.min(1.22,Math.max(.65,.8*u))
      spot(c,x(a[1]),y(a[2]),r,hot?palette[a[3]]:'#4a6672')
      if(hot)shown++
    }
    c.globalAlpha=1
    const cell=meta.axons[index],v=x(cell[1]),z=y(cell[2])
    spot(c,v,z,6,null,white,1.25)
    stroke(c,v-10,z,v-5,z,white);stroke(c,v+5,z,v+10,z,white)
    c.restore()
    stroke(c,12,h-13,12+50*u,h-13,white,1.5)
    text(c,'50 µm',19+50*u,h-9)
    text(c,N(shown)+(trail?' in last 16 ms':' in full trial'),w-11,h-9,dim,'right')
    return {x,y}
  }
  function drawRaster(p=surface($.raster)){
    if(!p)return
    const {c,w,h}=p
    const W=w-36,H=h-37,U=trial.T
    const x=t=>18+W*t/U,t=x=>(x-18)*U/W,y=i=>11+H*(i+.5)/meta.axons.length
    for(let i=0;i<trial.steps.length;i++)if(route!=='sham'){
      c.fillStyle='#1d3742'; c.fillRect(x(i*40),10,spec.flash*W/U,H+2)
    }
    const major=scene==='motion'?40:10
    for(let i=0;i<=U;i+=major){
      stroke(c,x(i),10,x(i),H+12,grid,.85)
      text(c,String(i),x(i),h-8,dim,'center')
    }
    for(let i=0;i<=4;i++)stroke(c,18,11+i*H/4,w-18,11+i*H/4,grid,.85)
    const ew=Math.max(1,Math.min(2,.28*W/U))
    c.globalAlpha=.86
    for(const [i,ts] of trial.rows.entries()){
      c.fillStyle=palette[meta.axons[i][3]]
      for(const tm of ts)c.fillRect(x(tm)-ew/2,y(i)-.85,ew,1.7)
    }
    c.globalAlpha=1
    c.setLineDash([3,4]);stroke(c,18,y(index),w-18,y(index),'#c4d2c188',.85);c.setLineDash([])
    for(const tm of trial.rows[index])spot(c,x(tm),y(index),3,white,'#071922',1)
    stroke(c,x(cursor),7,x(cursor),H+15,white,1.25)
    if(!counts.active)text(c,'No spikes in this trial',w/2,h/2,white,'center','14px Mono,monospace')
    return {x,y,t}
  }
  function report(){
    const q=counts,s=trial.s
    const b=q.byType
    $.explain.textContent=route==='sham'?'No stimulus · ms from control onset':'Shaded intervals show flashes · ms from onset'
    $.totals.innerHTML=[
      ['Active axons',N(q.active)+' / 1,448'],
      ['Spikes',N(q.spikes)],
      ['ON · OFF',N(b.onG+b.onP)+' · '+N(b.offG+b.offP)],
      ['First spike',q.first==null?'—':fixed(q.first,2)+' ms'],
      ['Bounded cells',N(q.clipped)]
    ].map(([k,v])=>`<div><span>${k}</span><strong>${v}</strong></div>`).join('')
    $.note.textContent=(route==='sham'?'The dark control holds every pixel at zero. ':scene==='single'?'Only the central collector receives light. Its size changes with pitch. ':scene==='disk'?'A 120 µm light spot is fixed over the center. ':'A 120 µm spot advances 50 µm every 40 ms. The circuit retains its history. ')+
      'Select a soma or spike to trace one axon. This separate test uses a patch of the modeled retina and ideal flashes. It does not replay the scene above.'+
      (q.clipped?' The ±12 mV model bound truncated '+N(q.clipped)+' cell response'+(q.clipped===1?'':'s')+'.':'')
    $.table.innerHTML=`<thead><tr><th scope="col">Design</th><th scope="col">Axons</th><th scope="col">Spikes</th><th scope="col">First (ms)</th><th scope="col">Bounded</th><th scope="col">RMS offset (µm)</th></tr></thead>
    <tbody>${idList.map(i=>{
      const r=route==='sham'?meta.dark[scene]:meta.study[key(i)].summary[route]
      return `<tr${id===i?' class="rn-focus"':''}><th scope="row"><button type="button" data-switch="${i}" aria-pressed="${id===i}">${i}</button></th><td>${N(r.active)}</td><td>${N(r.spikes)}</td><td>${fixed(r.first,2)}</td><td>${N(r.clipped)}</td><td>${fixed(r.rmsOffset,1)}</td></tr>`
    }).join('')}</tbody>`
    $.source.textContent=`At ${D} µm, ${id} produces ${N(s.summary.network.spikes)} spikes with voltage imposed on bipolar terminals, ${N(s.summary.direct.spikes)} at ganglion somas alone and ${N(s.summary.all.spikes)} with both. ${N(s.nonadditive)} axons have a combined spike count different from the sum of those controls. RMS offset measures soma distance from the spot center, weighted by spikes in the 40 ms frame windows. It includes anatomical displacement and latency.`
    $.paired.hidden=true
    if(s.island&&route==='all'){
      const p=s.island
      $.paired.hidden=false
      $.paired.textContent=`Neighbor check · These replays use independent pixel circuits. Coupling ${p.sites} pixels through tissue changed the simulated response from ${N(q.active)} to ${N(p.active)} active axons and from ${N(q.spikes)} to ${N(p.spikes)} spikes. ${N(p.changed)} axons changed their count.`
    }
    $.quality.textContent=`The passive peak across both populations is ${fixed(s.peak,2)} mV before the ±12 mV bound. The simulations use 0.5 ms steps with extra samples around each flash. `+
      (s.refinement?`At 0.25 ms, ${N(s.refinement.changed)} axons change their spike count in the combined test. `:'Step refinement was performed at 47 µm. ')+
      'Receptor signals are held at baseline. Direct initiation along an axon, remodeling and perceptual vision are outside this model.'
  }
  function compareGaps(){
    if(!letters||!meta||!trial||!$.letters.open||dead)return
    const which=$.direction.value, c=letters.cases[id+'-'+D]
    if(!c)return
    const a=c.right, b=c[which], A=new Map(a.rows), B=new Map(b.rows)
    const cells=new Set([...A.keys(),...B.keys()])
    $.which.textContent=`${id} · ${D} µm · Combined response`
    const taller='#ffd184', lower='#62dcce'
    const w1=[...cells].filter(i=>(A.get(i)||0)>(B.get(i)||0)).length
    const w2=[...cells].filter(i=>(A.get(i)||0)<(B.get(i)||0)).length
    function paint(canvas,mode){
      const p=surface(canvas);if(!p)return
      const {c,w,h}=p
      const top=w<200?32:42
      const u=Math.min((w-9)/270,(h-top-9)/230)
      const x=v=>w/2+v*u,y=v=>(h+top)/2-v*u
      const direction=mode==='a'?'right':which
      if(mode==='change'){
        text(c,'More for first',12,17,taller)
        text(c,'More for second',w-12,top-5,lower,'right')
      }else{
        const angle={right:0,up:-Math.PI/2,left:Math.PI,down:Math.PI/2}[direction]
        c.save();c.translate(8+top*.45,top*.5+1);c.rotate(angle)
        c.beginPath();c.arc(0,0,top*.31,.27,2*Math.PI-.27)
        c.strokeStyle=white;c.lineWidth=top*.155;c.stroke();c.restore()
        text(c,direction.slice(0,1).toUpperCase()+direction.slice(1)+' gap',top+9,top*.5+5,white)
      }
      for(let pass=0;pass<2;pass++)for(const [i,a] of meta.axons.entries()){
        const v=A.get(i)||0,m=B.get(i)||0
        const z=mode==='change'?v-m:mode==='a'?v:m
        if(Boolean(z)!==Boolean(pass))continue
        const color=z?(mode==='change'?(z>0?taller:lower):palette[a[3]]):'#385462'
        spot(c,x(a[1]),y(a[2]),z?Math.max(u*1.3,1.04):Math.max(u*.70,.55),color)
      }
    }
    paint($.right,'a');paint($.other,'b');paint($.change,'change')
    $.aNum.textContent=N(a.active)+' active'
    $.bNum.textContent=N(b.active)+' active'
    $.delta.textContent=N(w1+w2)+' changed count'
    const shared=A.size+B.size-cells.size
    const desc=cells.size?`Across the two inputs, ${N(shared)} of ${N(cells.size)} responsive axons fired for both. ${N(w1)} fired more for the first and ${N(w2)} more for the second.`:'Neither input produced a spike.'
    const warning=(a.clipped||b.clipped)?` The model bounded ${N(a.clipped)} and ${N(b.clipped)} cell responses respectively.`:''
    $.interpret.textContent=desc+warning+' The first two maps use ON and OFF colors. These deterministic differences do not establish letter recognition or human acuity.'
  }
  async function loadLetters(){
    if(!meta||!$.letters.open||!trial||dead)return
    if(!letters){
      $.letterstate.hidden=false;$.letterstate.textContent='Reading responses…';$.lettercase.hidden=true
      try {letters=await file('letters.json')}
      catch(err){$.letterstate.textContent='Open this panel again to retry the response comparison.';return}
    }
    $.letterstate.hidden=true;$.lettercase.hidden=false
    compareGaps()
  }
  $.letters.ontoggle=loadLetters
  $.direction.onchange=compareGaps
  const ro=new ResizeObserver(()=>{draw();compareGaps()})
  ro.observe($.right)
  ro.observe($.map);ro.observe($.raster)
  const io=new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)stop()})
  io.observe(el)
  load()
  return {select,gap,destroy(){stop();clearMovie();film.destroy();dead=true;ro.disconnect();io.disconnect()}}
}
