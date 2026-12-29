// Published specimens and recorded human single-unit trials are kept separate
// from the virtual population. Source files and transforms in docs/nerv/references.md.
import {fit,clamp,num,bounds,escapeHtml as esc,download,csvLine,rule} from './common.mjs'
import {papers,figures} from './plates/index.mjs'
import raw from './recordings/delhaye.mjs'
import {mountSerial} from './plates/serial-view.mjs'
import {bindDistribution} from './recordings/distributions.mjs'
import {mountEdges} from './recordings/edge-view.mjs'

const related=[
  ['Arm','Median serial sections and labels','https://doi.org/10.5683/SP2/UOOWV3'],
  ['Arm','Plexus fascicle organization','https://pubmed.ncbi.nlm.nih.gov/22123540/'],
  ['Arm','Upper limb morphometry','https://pmc.ncbi.nlm.nih.gov/articles/PMC5712902/'],
  ['Wrist','Superficial radial morphology','https://pmc.ncbi.nlm.nih.gov/articles/PMC4783591/'],
  ['Wrist','Posterior interosseous nerve · Fig. 2','https://pmc.ncbi.nlm.nih.gov/articles/PMC7708028/'],
  ['Wrist','Hand sympathetic fibers','https://pubmed.ncbi.nlm.nih.gov/12601602/'],
  ['Spine','Plexus MR neurography','https://pmc.ncbi.nlm.nih.gov/articles/PMC7964914/'],
  ['Spine','Root histology','https://pmc.ncbi.nlm.nih.gov/articles/PMC4612209/'],
  ['Spine','Telocytes and stroma · Figs. 3–6','https://pmc.ncbi.nlm.nih.gov/articles/PMC11913768/'],
  ['Spine','Lumbar ganglion sections','https://pmc.ncbi.nlm.nih.gov/articles/PMC7211131/'],
  ['Spine','Human ganglion single-nucleus atlas','https://discover.pennsieve.io/datasets/480'],
  ['Spine','Human peripheral nervous system atlas','https://pns-atlas.mzhlab.com/'],
  ['Hand','PIEZO2 in digital skin','https://pmc.ncbi.nlm.nih.gov/articles/PMC5696134/'],
  ['Hand','Digital Ruffini endings','https://pmc.ncbi.nlm.nih.gov/articles/PMC7754963/'],
  ['Ultrastructure','Lower limb glia and matrix · Figs. 3–6','https://pmc.ncbi.nlm.nih.gov/articles/PMC12707587/'],
  ['Ultrastructure','Human nodal imaging','https://pubmed.ncbi.nlm.nih.gov/37146836/'],
  ['Signals','Firing during grasp','https://pubmed.ncbi.nlm.nih.gov/3582527/'],
  ['Signals','Key press and spindle responses','https://pmc.ncbi.nlm.nih.gov/articles/PMC2655390/'],
  ['Signals','Sympathetic bursts','https://pmc.ncbi.nlm.nih.gov/articles/PMC7907024/'],
  ['Pathology','Posterior interosseous controls and disease','https://pmc.ncbi.nlm.nih.gov/articles/PMC7708028/'],
  ['Sonography','Surgical anatomy of the ulnar canal','https://pmc.ncbi.nlm.nih.gov/articles/PMC5250657/']
]
const sourceURL=file=>globalThis.__NERV_PLATES__?.[file] || new URL('./plates/'+file,import.meta.url).href
export const plates=figures.map((f,i)=>({
  ...f,number:i+1,...papers[f.pmc],paperTitle:papers[f.pmc].title,title:f.title,
  species:'Homo sapiens',image:sourceURL(f.file)
}))
const plateById=id=>plates.find(p=>p.id===id)
const groups=[...new Set(plates.map(p=>p.group))]
const pad=n=>String(n).padStart(2,'0')
const opt=(value,text,selected)=>`<option value="${esc(value)}"${selected?' selected':''}>${esc(text)}</option>`
const link=(url,text)=>`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(text)} <svg aria-hidden="true" width="9" height="9" viewBox="0 0 10 10"><path d="M1.5 8.5L8.5 1.5M2 1.5H8.5V8" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></a>`
const btn=(key,text,title='',cls='')=>`<button type="button" data-nr="${key}" class="${cls}"${title?` title="${esc(title)}" aria-label="${esc(title)}"`:''}>${text}</button>`
const directions={U:'Ulnar',D:'Distal',R:'Radial',P:'Proximal'}
const phases=['Load','Forward','Reverse','Unload']
const surfaces={glass:'Plain glass',rainoff:'Coated glass'}
const step=20, nBins=345, end=nBins*step
export const recordings=raw

// The original spikes were sampled at 1 kHz. Only force, position and rates
// use the coarser 20 ms grid. Never infer event times from the chart.
function dataView(str){
  return new DataView(Uint8Array.from(atob(str),c=>c.charCodeAt(0)).buffer)
}
function decode(row){
  const signal=dataView(row.traces),estimate=dataView(row.curve)
  const seq=fn=>Float64Array.from({length:nBins},(_,i)=>fn(i))
  const trace=k=>seq(i=>signal.getInt16((i+nBins*k)*2,true)/1000)
  const model=seq(i=>estimate.getUint16(i*2,true)/10)
  const bins=seq(i=>bounds(row.spikes,(i+1)*step)-bounds(row.spikes,i*step))
  const mean=arr=>seq(i=>{
    const a=Math.max(0,i-2),b=Math.min(nBins,i+3)
    let sum=0
    for(let j=a;j<b;j++)sum+=arr[j]
    return sum/(b-a)
  })
  // Compare on exactly the same grid with identical display smoothing.
  const rate=mean(bins.map(x=>x*1000/step)),fitted=mean(model)
  return {normal:trace(0),tangent:trace(1),position:trace(2),model,rate,fitted}
}

export function measureTrial(row,series=decode(row)){
  const {spikes,contact,marks}=row,{model}=series
  const observed=(a,b)=>bounds(spikes,b)-bounds(spikes,a)
  function expected(a,b){
    let sum=0
    for(let j=Math.max(0,Math.floor(a/step));j<nBins&&j*step<b;j++){
      sum+=model[j]*(Math.min(b,(j+1)*step)-Math.max(a,j*step))/1000
    }
    return sum
  }
  // Median delay of the fitted inhomogeneous Poisson process given contact.
  let hazard=Math.LN2,latency=NaN
  for(let j=Math.floor(contact/step);j<nBins;j++){
    const start=Math.max(contact,j*step),p=model[j]*((j+1)*step-start)/1000
    if(p>=hazard){latency=start-contact+1000*hazard/model[j];break}
    hazard-=p
  }
  const change=fn=>4*(fn(marks[2]-250,marks[2])-fn(contact,contact+250))
  return [
    [spikes.length,expected(0,end)],
    [spikes[bounds(spikes,contact)]-contact,latency],
    [change(observed),change(expected)]
  ]
}

function trialCSV(row,s){
  let csv=csvLine('unit','class','trial','repeat','direction','surface','time_ms','event_id','spike','normal_N','tangential_N','plate_mm','model_spikes_per_s_20ms','protocol','source')
  let k=0
  for(let t=0;t<end;t++){
    const i=t/step,aligned=t%step===0,event=row.spikes[k]===t
    const id=event?row.unit+'-'+row.number+'-'+(++k):''
    let phase=''
    row.marks.forEach((m,j)=>{if(m===t)phase=phases[j>>1]+(j%2?' end':' start')})
    if(row.contact===t)phase='Contact'
    if(row.release===t)phase='Release'
    csv+=csvLine(row.unit,row.kind,row.number,row.repeat,directions[row.direction],row.surface,t,id,+event,
      aligned?s.normal[i]:null,aligned?s.tangent[i]:null,aligned?s.position[i]:null,aligned?s.model[i]:null,phase,'zenodo.org/records/4818439')
  }
  return csv
}

function plateView(el,p,onCompare,showTrial){
  const reading=related.filter(([topic])=>topic===p.group)
  const cc=p.license.split('/').at(-2)
  el.innerHTML=`
    <header class="nr-head">
      <div><div class="nr-over">Plate ${pad(p.number)} · ${esc(p.group)} · Human</div>
      <h2>${esc(p.title)}</h2></div>
      <div class="nr-actions">
        ${p.pmc===8169108?btn('record','Replay trial'):p.pmc===9642991?btn('record','Edge scans'):p.pmc===7224505?btn('record','Follow sections'):''}
        ${onCompare?btn('compare','Beside model','','nr-fill'):''}
      </div>
    </header>
    <div class="nr-lens" tabindex="0" role="group" aria-label="Inspect full figure. Use plus and minus to zoom, arrow keys to pan, zero to reset.">
      <img draggable="false" src="${esc(p.image)}" width="${p.width}" height="${p.height}" alt="${esc(p.panel+' · '+p.title+'. '+p.note)}">
    </div>
    <div class="nr-tools">
      <span>${esc(p.scale)}</span>
      <div class="nr-actions">
        ${btn('minus','−','Zoom out')}${btn('fit','Fit','Fit entire figure')}${btn('plus','+','Zoom in')}
        ${btn('native','1:1','One source pixel per CSS pixel')}
      </div>
    </div>
    <section class="nr-notes">
      <div>
        <div class="nr-method">${esc(p.method)}</div>
        <p>${esc(p.note)}</p>
        <div class="nr-source">${esc(p.sample)}</div>
      </div>
      <div class="nr-credit">
        <div class="nr-over">${esc(p.panel)} · ${esc(p.year)}</div>
        <div>${esc(p.authors)}.</div>
        <cite>${link(p.url,p.paperTitle)}</cite>
        <div>${esc(p.journal)} · ${link(p.license,'CC BY '+cc)}</div>
        <div>${link(p.original,'Original JPEG')} · ${p.width} × ${p.height} px · Unchanged</div>
      </div>
    </section>
    <details class="nr-more">
      <summary>Preparation, rights and related studies</summary>
      <p>${esc(p.site)}. ${esc(p.preparation)} ${esc(p.orientation)}</p>
      ${p.specimen?`<p>${esc(p.specimen)}</p>`:''}
      <div>${esc(p.copyright)} · ${link(p.license,'CC BY '+cc)} · ${link(p.url,p.doi)}</div>
      <div>Reuse and adaptation require attribution, license and change notices. This viewer changes magnification only.</div>
      <div class="nr-more-links">${reading.map(([,label,url])=>link(url,label)).join('')}</div>
    </details>`
  const $=key=>el.querySelector(`[data-nr="${key}"]`)
  $('compare')?.addEventListener('click',()=>onCompare(p))
  $('record')?.addEventListener('click',()=>showTrial(p.pmc===9642991?'edges':p.pmc===7224505?'serial':'trials'))
  const details=el.querySelector('.nr-more')
  details.ontoggle=()=>{if(details.open)el.scrollTop=el.scrollHeight}
  const lens=el.querySelector('.nr-lens'),img=lens.querySelector('img')
  let dx=0,dy=0,scale=1,drag=null
  const fitScale=()=>Math.max(0.01,Math.min((lens.clientWidth-14)/p.width,(lens.clientHeight-14)/p.height))
  function paint(){
    const k=fitScale()*scale
    const spaceX=Math.max(0,(p.width*k-lens.clientWidth+14)/2)
    const spaceY=Math.max(0,(p.height*k-lens.clientHeight+14)/2)
    dx=clamp(dx,-spaceX,spaceX)
    dy=clamp(dy,-spaceY,spaceY)
    img.style.transform=`translate(-50%, -50%) translate(${dx}px,${dy}px) scale(${k})`
    $('fit').textContent=Math.abs(scale-1)<0.001?'Fit':Math.round(k*100)+'%'
    $('minus').disabled=scale<=1
    $('plus').disabled=scale>=12
    lens.classList.toggle('nr-grab',spaceX>0||spaceY>0)
  }
  function zoom(next,x=0,y=0,allowSmall=false){
    const s=clamp(next,allowSmall ? 0.1 : 1,12)
    dx=x+(dx-x)*s/scale
    dy=y+(dy-y)*s/scale
    scale=s
    paint()
  }
  $('minus').onclick=()=>zoom(scale/1.45)
  $('plus').onclick=()=>zoom(scale*1.45)
  $('fit').onclick=()=>zoom(1)
  $('native').onclick=()=>zoom(1/fitScale(),0,0,true)
  lens.ondblclick=()=>zoom(scale===1?2:1)
  lens.onkeydown=e=>{
    const keys={'+':()=>zoom(scale*1.45),'=':()=>zoom(scale*1.45),'-':()=>zoom(scale/1.45),'0':()=>zoom(1),
      ArrowLeft:()=>{dx+=40},ArrowRight:()=>{dx-=40},ArrowUp:()=>{dy+=40},ArrowDown:()=>{dy-=40}}
    if(Object.hasOwn(keys,e.key)){e.preventDefault();e.stopPropagation();keys[e.key]();paint()}
  }
  lens.addEventListener('wheel',e=>{
    if(!e.ctrlKey&&scale===1&&e.deltaY>0)return
    e.preventDefault()
    const a=lens.getBoundingClientRect()
    zoom(scale*Math.exp(-e.deltaY*.002),e.clientX-a.left-a.width/2,e.clientY-a.top-a.height/2)
  },{passive:false})
  lens.onpointerdown=e=>{
    if(!lens.classList.contains('nr-grab'))return
    lens.setPointerCapture(e.pointerId)
    drag=[e.clientX-dx,e.clientY-dy]
  }
  lens.onpointermove=e=>{
    if(drag){dx=e.clientX-drag[0];dy=e.clientY-drag[1];paint()}
  }
  lens.onlostpointercapture=()=>{drag=null}
  const ro=new ResizeObserver(paint)
  ro.observe(lens)
  paint()
  return ()=>ro.disconnect()
}

function gallery(el,state,onCompare,showTrial){
  el.innerHTML=`
    <aside class="nr-index" aria-label="Find a reference plate">
      <div class="nr-find">
        <input type="search" aria-label="Search references" placeholder="Search plates" value="${esc(state.q)}">
        <select aria-label="Filter references by topic">
          ${opt('','All subjects',!state.group)}
          ${groups.map(g=>opt(g,g,g===state.group)).join('')}
        </select>
        ${btn('prev','‹','Previous matching figure')}
        ${btn('next','›','Next matching figure')}
        <output aria-live="polite"></output>
      </div>
      <div class="nr-list"></div>
    </aside>
    <article class="nr-plate"></article>`
  const $=s=>el.querySelector(s)
  const q=$('input'),topic=$('select'),list=$('.nr-list'),article=$('.nr-plate')
  let matches=[],clear=()=>{}
  function reveal(){
    const item=list.querySelector('[aria-pressed="true"]')
    if(!item)return
    if(list.scrollWidth>list.clientWidth+5)list.scrollLeft=item.offsetLeft-(list.clientWidth-item.offsetWidth)/2
    else list.scrollTop=item.offsetTop-(list.clientHeight-item.offsetHeight)/2
  }
  const ro=new ResizeObserver(reveal)
  ro.observe(list)
  const norm=s=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  function select(p,ensure=false){
    clear()
    if(!p){
      article.innerHTML='<p class="nr-no">No matching plates. '+btn('reset','Show all')+'</p>'
      $('[data-nr="reset"]').onclick=()=>{q.value=topic.value='';filter()}
      return
    }
    state.plateId=p.id
    for(const b of list.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.plate===p.id))
    clear=plateView(article,p,onCompare,showTrial)
    article.scrollTop=0
    if(ensure)reveal()
  }
  function filter(){
    state.q=q.value;state.group=topic.value
    const words=norm(state.q.trim()).split(/\s+/)
    matches=plates.filter(p=>{
      if(state.group&&p.group!==state.group)return false
      const terms=norm([p.title,p.note,p.method,p.group,p.focus,p.panel,p.id,p.paperTitle,p.authors,p.year,p.doi,p.sample].join(' '))
      return words.every(w=>terms.includes(w))
    })
    $('output').textContent=matches.length+' / '+plates.length
    $('[data-nr="prev"]').disabled=$('[data-nr="next"]').disabled=matches.length<2
    list.innerHTML=matches.map(p=>`<button type="button" data-plate="${p.id}">
      <img loading="lazy" alt="" width="68" height="52" src="${esc(p.image)}">
      <span><small>${pad(p.number)} · ${p.group}</small>${esc(p.title)}</span></button>`).join('')
    select(matches.find(p=>p.id===state.plateId)||matches[0],true)
  }
  const move=delta=>{
    if(matches.length)select(matches[(matches.findIndex(p=>p.id===state.plateId)+delta+matches.length)%matches.length],true)
  }
  q.oninput=topic.onchange=filter
  list.onclick=e=>{const id=e.target.closest('[data-plate]')?.dataset.plate;if(id)select(plateById(id))}
  list.onkeydown=e=>{
    if(['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();e.stopPropagation()
      move(e.key==='ArrowDown'||e.key==='ArrowRight'?1:-1)
      list.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true})
    }
  }
  $('[data-nr="prev"]').onclick=()=>move(-1)
  $('[data-nr="next"]').onclick=()=>move(1)
  filter()
  return ()=>{ro.disconnect();clear()}
}

const ink='#1c302e',forest='#135c54',rust='#b3492c',ochre='#946010',muted='#62736b'
function drawTrial(canvas,row,s){
  const scene=fit(canvas,2)
  if(!scene)return null
  const {g,w,h}=scene,small=w<580,left=small?46:77,right=w-12,plot=right-left
  const bottom=h-23,top=24,body=bottom-top,tx=t=>left+plot*t/end
  const label=(value,x,y,color=muted,align='left',mono=false)=>{
    g.fillStyle=color;g.textAlign=align;g.textBaseline='middle'
    g.font=mono?'10px ui-monospace, monospace':(small?'10':'11')+'px Arial, sans-serif'
    g.fillText(value,x,y)
  }
  const line=(x1,y1,x2,y2,c,l=1)=>rule(g,x1,y1,x2,y2,c,l)
  g.clearRect(0,0,w,h)
  for(let i=0;i<4;i++){
    const a=tx(row.marks[2*i]),b=tx(row.marks[2*i+1]+1)
    g.fillStyle=i===1?'#135c5410':i===2?'#b3492c0a':'#9162160d'
    g.fillRect(a,top,b-a,body)
    g.fillStyle=i===1?forest:i===2?rust:ochre
    g.fillRect(a,top-1,b-a,2)
    label(small?['L','Out','Back','U'][i]:phases[i],(a+b)*.5,11,ink,'center')
  }
  for(let t=0;t<end;t+=1000){
    line(tx(t),top,tx(t),bottom,'#1c302e19')
    label(t/1000+' s',tx(t),bottom+13,muted,'center',true)
  }
  for(let t of [row.contact,row.release]){
    g.setLineDash([2,3]);line(tx(t),top,tx(t),bottom,'#94601099');g.setLineDash([])
  }
  const force=body*.31,position=body*.24,raster=body*.14
  function trace(y,h,lo,hi,name,series,zero=false){
    const yv=v=>y+8+(h-16)*(hi-v)/(hi-lo)
    line(left,y+h,right,y+h,'#1c302e42')
    if(zero)line(left,yv(0),right,yv(0),'#77786655')
    label(name,3,y+h/2,ink)
    label(String(hi),left-6,y+8,muted,'right',true)
    label(String(lo),left-6,y+h-8,muted,'right',true)
    for(let [arr,color,dash,offset] of series){
      g.beginPath();g.setLineDash(dash?[5,3]:[]);g.lineJoin='round'
      for(let i=0;i<nBins;i++)g[i?'lineTo':'moveTo'](tx(i*step+offset),yv(arr[i]))
      g.lineWidth=dash?1.65:1.45;g.strokeStyle=color;g.stroke();g.setLineDash([])
    }
  }
  trace(top,force,-.5,5,small?'N':'Force · N',[[s.normal,ink,false,0],[s.tangent,ochre,false,0]],true)
  trace(top+force,position,-8,8,small?'mm':'Plate · mm',[[s.position,ink,false,0]],true)
  const y=top+force+position
  label(small?'Spikes':'Spikes · '+row.spikes.length,3,y+raster/2,ink)
  line(left,y+raster,right,y+raster,'#1c302e42')
  for(let t of row.spikes)line(tx(t),y+6,tx(t),y+raster-6,forest,1.25)
  const maxRate=Math.max(40,Math.ceil(Math.max(...s.rate,...s.fitted)/20)*20)
  trace(y+raster,bottom-y-raster,0,maxRate,small?'s⁻¹':'Spikes/s',
    [[s.rate,forest,false,10],[s.fitted,rust,true,10]])
  return {left,plot,top,bottom,tx}
}

function trialStats(row,s){
  const scores=measureTrial(row,s)
  const held=raw.filter(r=>r.unit===row.unit).map(r=>measureTrial(r))
  const labels=['Total spikes','First spike · ms','Adaptation · spikes/s']
  const signed=n=>(n>0?'+':'')+num(n,1)
  return `<table>
    <thead><tr><th>${esc(row.kind)} · ${esc(row.unit)}</th><th>Recorded</th><th>Model</th><th>Error</th><th title="Mean absolute error across 39 held-out trials">MAE · 39</th></tr></thead>
    <tbody>${scores.map(([obs,est],i)=>{
      const mae=held.reduce((a,m)=>a+Math.abs(m[i][0]-m[i][1]),0)/held.length
      return `<tr><th>${labels[i]}</th><td>${num(obs)}</td><td>${num(est,1)}</td><td>${signed(est-obs)}</td><td>${num(mae,1)}</td></tr>`
    }).join('')}</tbody></table>`
}

function trials(el,state,selectPlate){
  let row=raw.find(r=>r.unit===state.unit&&r.number===state.number)||raw[5]
  let series,layout,frame=0,playing=false,from=0,start=0
  el.innerHTML=`
    <div class="nr-record">
      <div class="nr-pickers">
        <label>Afferent<select name="unit">
          ${opt('U115-04','FA-I · U115-04',row.kind==='FA-I')}
          ${opt('U110-06','SA-I · U110-06',row.kind==='SA-I')}
        </select></label>
        <label>Forward travel<select name="direction">${Object.entries(directions).map(([v,t])=>opt(v,t,v===row.direction)).join('')}</select></label>
        <label>Surface<select name="surface">${Object.entries(surfaces).map(([v,t])=>opt(v,t,v===row.surface)).join('')}</select></label>
        <label>Repeat<select name="repeat"></select></label>
        ${btn('figurepreset','Figure settings')}${btn('slip','Source figure')}${btn('csv','Trial CSV')}
      </div>
      <div class="nr-recordhead">
        <div class="nr-over" data-nr="trial"></div>
        <div class="nr-legend">
          <span>Normal force</span><span class="nr-gold">Tangential force</span>
          <span class="nr-green">Recorded</span><span class="nr-red">Model</span>
        </div>
      </div>
      <div class="nr-chart">
        <canvas aria-label="Aligned force, plate position, exact single-unit event raster and recorded versus modeled firing rate. Use the timeline to inspect time points."></canvas>
        <i class="nr-cursor" aria-hidden="true"></i>
      </div>
      <input class="nr-time" type="range" min="0" max="${end-1}" step="1" value="${state.time}" aria-label="Time in milliseconds">
      <div class="nr-control">
        <div class="nr-actions">
          ${btn('play','Play','','nr-fill')}${btn('rewind','<svg aria-hidden="true" width="12" height="10" viewBox="0 0 12 10"><path d="M1 0V10M11 1L4 5L11 9Z" fill="currentColor" stroke="currentColor"/></svg>','Rewind')}
          ${btn('back','‹','Previous spike')}${btn('forward','›','Next spike')}
          <select name="speed" aria-label="Playback speed">${[1,.1,.01,.001].map(v=>opt(v,v+'×',v===state.speed)).join('')}</select>
        </div>
        <output class="nr-clock"></output>
        <output class="nr-values"></output>
      </div>
      <div class="nr-stats">
        <section>
          <div class="nr-over">Same input · Held-out response</div>
          <div data-nr="metrics"></div>
          <p>Latency starts at contact. Adaptation is the mean rate in the 250 ms before travel minus the first 250 ms of contact. MAE is the mean absolute error across this unit’s 39 trials.</p>
        </section>
        <section>
          <div class="nr-over">Human · Right median nerve · Digit III</div>
          <p data-nr="context"></p>
          <p>The two units were recorded separately about 10 cm above the elbow. Ticks mark spikes at 1 ms resolution. Force and plate position are sampled every 20 ms. Rate uses a centered 100 ms average, clipped at the ends.</p>
          <div class="nr-credit">Delhaye, Jarocka, Barrea, Thonnard, Edin &amp; Lefèvre (2021) · ${link('https://doi.org/10.7554/eLife.64679','eLife')} · ${link('https://zenodo.org/records/4818439','Zenodo 4818439')} · ${link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')}</div>
        </section>
      </div>
      <div data-nr="histogram"></div>
      <details>
        <summary>Measurement and model details</summary>
        <p>The study acquired neural signals at 12.8 kHz. Each replay covers the first 6,900 samples of the deposited 1 kHz event table, starting at the first exported sample. The CSV keeps each 1 ms spike marker and the original trial number. Empty force and position cells indicate unsampled times. The raster is an event log. The publication shows an inset of extracellular waveforms, while this data table contains event times. The figure preset loads the first of five repeated sweeps in its panel.</p>
        <p>Plain glass had higher friction. The coated plate used RainOFF. Travel followed a 4 N normal force target. Shaded phases follow the authors’ annotations. The vertical dotted lines indicate contact and release. The short initial excursion of the plate can precede contact.</p>
        <p>The dashed line is an offline Poisson rate model trained separately on each unit’s other repeats. It uses measured forces, position derivatives and recent history. Every trial in the selected repeat was withheld across directions and coatings. Expected counts integrate the model over 20 ms bins. Model latency is the median time to a spike after contact. Errors are prediction minus measurement.</p>
        <p>Only two of the 22 analyzed afferents are included here. Each has 39 valid trials from 40 source columns. The authors marked column 21 invalid. This comparison tests repeats for the same unit. It cannot establish performance in another donor, a population response or the arrival time at the wrist.</p>
      </details>
    </div>`
  const $=s=>el.querySelector(s),get=k=>$('[data-nr="'+k+'"]'),sel=k=>$('[name="'+k+'"]')
  const canvas=$('canvas'),range=$('.nr-time'),cursor=$('.nr-cursor')
  const clock=$('.nr-clock'),values=$('.nr-values')
  function drawAt(t){
    t=state.time=clamp(Math.floor(t),0,end-1)
    range.value=t
    const n=bounds(row.spikes,t+1)
    const isi=n>1?row.spikes[n-1]-row.spikes[n-2]:null
    if(layout){
      cursor.style.left=layout.tx(t)+'px'
      cursor.style.top=layout.top+'px'
      cursor.style.height=layout.bottom-layout.top+'px'
    }
    const i=Math.floor(t/step)
    clock.textContent=num(t,0)+' ms · '+n+'/'+row.spikes.length+' spikes · ISI '+(isi==null?'—':isi+' ms')
    values.textContent=num(series.normal[i],2)+' N normal · '+num(series.tangent[i],2)+' N shear · '+num(series.position[i],2)+' mm · '+num(series.rate[i],1)+' spikes/s'
    get('back').disabled=t<=row.spikes[0]
    get('forward').disabled=t>=row.spikes.at(-1)
  }
  function redraw(){
    layout=drawTrial(canvas,row,series)
    if(layout){
      range.style.marginLeft=(layout.left-7)+'px'
      range.style.width=(layout.plot+14)+'px'
    }
    drawAt(state.time)
  }
  function stop(){
    cancelAnimationFrame(frame);playing=false;get('play').textContent='Play'
  }
  function tick(now){
    if(!playing)return
    const t=from+Math.max(0,now-start)*state.speed
    drawAt(t)
    if(t>=end-1){stop();return}
    frame=requestAnimationFrame(tick)
  }
  function play(){
    if(state.time>=end-1)drawAt(0)
    playing=true;from=state.time;start=performance.now()
    get('play').textContent='Pause'
    frame=requestAnimationFrame(tick)
  }
  const histogram=bindDistribution(get('histogram'),btn,t=>{stop();drawAt(t)})
  function choose(reset=true){
    stop()
    const valid=raw.filter(r=>r.unit===sel('unit').value&&r.direction===sel('direction').value&&r.surface===sel('surface').value)
    row=valid.find(r=>r.repeat===+sel('repeat').value)||valid.find(r=>r.repeat===row.repeat)||valid[0]
    sel('repeat').innerHTML=valid.map(r=>opt(r.repeat,r.repeat+' · #'+r.number,r===row)).join('')
    if(reset)state.time=0
    state.unit=row.unit;state.number=row.number
    series=decode(row)
    get('figurepreset').textContent=row.kind==='FA-I'?'Load Fig. 2A':'Load Fig. 2C'
    get('trial').textContent='Trial '+pad(row.number)+' · '+row.unit+' · 6.90 s'
    get('context').textContent=(row.kind==='FA-I'?
      'This fast-adapting afferent had a receptive field within the contact region.':
      'This slowly adapting afferent had a receptive field at the edge of contact.')+
      ' The plate moved '+directions[row.direction].toLowerCase()+'ly, then reversed.'
    get('metrics').innerHTML=trialStats(row,series)
    histogram(row,series)
    redraw()
  }
  for(const k of ['unit','direction','surface','repeat'])sel(k).onchange=()=>choose()
  sel('speed').onchange=()=>{
    const resume=playing
    stop();state.speed=+sel('speed').value
    if(resume)play()
  }
  get('play').onclick=()=>playing?stop():play()
  get('rewind').onclick=()=>{stop();drawAt(0)}
  get('forward').onclick=()=>{stop();drawAt(row.spikes[bounds(row.spikes,state.time+1)]??end-1)}
  get('back').onclick=()=>{stop();drawAt(row.spikes[bounds(row.spikes,state.time)-1]??0)}
  range.oninput=()=>{stop();drawAt(+range.value)}
  get('figurepreset').onclick=()=>{
    sel('direction').value=row.kind==='FA-I'?'D':'R'
    sel('surface').value='glass'
    sel('repeat').innerHTML=opt(1,'1',true)
    choose()
  }
  get('slip').onclick=()=>selectPlate('slip')
  get('csv').onclick=()=>download(row.unit+'-trial-'+pad(row.number)+'.csv',trialCSV(row,series),'text/csv')
  function scrub(e){
    if(!layout)return
    drawAt(Math.round((e.clientX-canvas.getBoundingClientRect().left-layout.left)*end/layout.plot))
  }
  canvas.onpointerdown=e=>{stop();canvas.setPointerCapture(e.pointerId);scrub(e)}
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))scrub(e)}
  const ro=new ResizeObserver(redraw)
  choose(false);ro.observe(canvas)
  return ()=>{stop();ro.disconnect()}
}

export function mountRefs(el,{onCompare,population,onFiber,plateId='median-myelin'}={}){
  const state={serial:{block:0,pair:0,fit:true},edge:{row:0,scan:30,angle:-10,kind:0,rate:.1,metric:'mean',time:0},plateId,q:'',group:'',unit:'U115-04',number:6,time:0,speed:1}
  let clear=()=>{}
  el.innerHTML=`
    <div class="nr-root">
      <div class="nr-nav">
        ${btn('plates','Plates <small>'+plates.length+'</small>')}
        ${btn('serial','Serial sections <small>24</small>')}
        ${btn('trials','Slip trials <small>'+raw.length+'</small>')}
        ${btn('edges','Edge scans <small>180</small>')}
        <span>${Object.keys(papers).length} publications</span>
        ${btn('manifest','Sources ↓','Download figure references and licenses as JSON')}
      </div>
      <div class="nr-view"></div>
    </div>`
  const get=k=>el.querySelector('[data-nr="'+k+'"]'),view=el.querySelector('.nr-view')
  function selectPlate(id){
    const p=typeof id==='number'?plates[id]:plateById(id)
    if(!p)return false
    state.q=state.group=''
    state.plateId=p.id
    show('plates')
    return true
  }
  function show(mode){
    clear()
    for(const key of ['plates','trials','edges','serial'])get(key).setAttribute('aria-pressed',String(mode===key))
    view.classList.toggle('nr-gallery',mode==='plates')
    if(mode==='plates')clear=gallery(view,state,onCompare,show)
    else if(mode==='serial')clear=mountSerial(view,state,{population,onFiber,selectPlate,btn,link,opt})
    else if(mode==='edges')clear=mountEdges(view,state,{population,onFiber,selectPlate,btn,link,opt})
    else clear=trials(view,state,selectPlate)
    view.scrollTop=0
  }
  get('plates').onclick=()=>show('plates')
  get('trials').onclick=()=>show('trials')
  get('edges').onclick=()=>show('edges')
  get('serial').onclick=()=>show('serial')
  get('manifest').onclick=()=>download('nerv-figure-sources.json',JSON.stringify({
    figures,papers,externalReading:related.map(([subject,title,url])=>({subject,title,url})),species:'Homo sapiens',changes:'Original JPEG bytes from PMC. Inspection zoom only.',
    license:'Creative Commons Attribution permits sharing and adaptation with credit, license and change notices.',
    recordings:'https://zenodo.org/records/4818439',recordingLicense:papers[8169108].license,
    edgeDigitization:'Sukumar et al., eLife 81476, Figs. 1C–D and 2. Approximate tick locations and group results.',
    edgeSource:papers[9642991].url,edgeLicense:papers[9642991].license,
    serialLabels:'Tovbis (2020), Image Data and Neural Networks, Borealis. CC0 1.0. Proximal2HE and Distal2IHC masks, sections 13–24.',
    serialSource:'https://doi.org/10.5683/SP2/UOOWV3',serialLicense:'https://creativecommons.org/publicdomain/zero/1.0/'
  },null,2),'application/json')
  show('plates')
  return {
    selectPlate,
    selectTrial(unit='U115-04',number=6){
      if(!raw.some(r=>r.unit===unit&&r.number===number))return false
      Object.assign(state,{unit,number,time:0});show('trials');return true
    },
    destroy(){clear();el.replaceChildren()}
  }
}
