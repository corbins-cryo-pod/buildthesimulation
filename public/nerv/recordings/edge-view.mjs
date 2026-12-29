// One digitized exemplar and two group curves from published eLife figures.
// Coordinate calibration, review decisions and limits are documented in
// scripts/nerv-sources/edges.py and docs/nerv/references.md.
import {fit,clamp,bounds,num,rule,csvLine,download,idText} from '../common.mjs'
import {train,samplePair} from '../population.mjs'
import {edgeScans,edgeMeans} from './sukumar.mjs'

const ink='#1c302e',green='#135c54',rust='#ac4426'
const angles=[-10,-5,5,10]
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:NaN
const signed=(x,d=1)=>(x>0?'+':'')+num(x,d)
const duration=v=>8000/v
const kind=k=>k===0?'FA-I':'SA-I'

// Symmetric 8 mm trace around the modeled receptive-field center in the
// first sweep. Ignore later sweeps. Recompute from the live population.
export function modelScan(p,id,speed,angle,trial){
  const opts={scenario:'edge',digit:2,force:.4,depth:.5,speed,angle,trial,direction:1}
  const x=7.5*p.rx[id]-6*p.ry[id]*Math.tan(angle*Math.PI/180)
  const center=430+(10+x)*1000/speed
  const at=center-duration(speed)/2
  return Array.from(train(p,id,opts)).filter(t=>t>=at&&t<at+duration(speed)).map(t=>t-at)
}
export function edgeTrials(p,speed,angle,k){
  const d=edgeScans.find(c=>c.speed===speed&&c.angle===angle)
  const recorded=d.repeats.map(s=>s.map(x=>(4000+x)/speed))
  const id=p?samplePair(p,2)[k]:-1
  const simulated=id>=0?Array.from({length:15},(_,i)=>modelScan(p,id,speed,angle,i)):[]
  return {speed,angle,id,k,recorded,simulated}
}

// Use a single deterministic pass per line angle and model neuron here.
// Group comparison and the selected example above have different denominators.
export function edgeGroups(p){
  if(!p)return edgeMeans.map(r=>({...r,model:null}))
  const pools=[[],[]]
  for(let i=0;i<p.wristN;i++)if(p.kind[i]<2&&p.region[i]===0&&p.digit[i]===2&&p.nerve[i]===0)pools[p.kind[i]].push(i)
  const r2=i=>p.rx[i]**2+p.ry[i]**2
  for(let k=0;k<2;k++){
    pools[k].sort((a,b)=>r2(a)-r2(b)||a-b)
    pools[k]=pools[k].slice(0,k===0?30:23)
  }
  return edgeMeans.map(r=>{
    const k=r.kind==='FA-I'?0:1,ids=pools[k]
    const counts=[],peaks=[]
    for(const angle of angles)for(const id of ids){
      const t=modelScan(p,id,r.speed,angle,0)
      counts.push(t.length)
      let peak=0
      for(let i=1;i<t.length;i++)peak=Math.max(peak,1000/(t[i]-t[i-1]))
      if(t.length>1)peaks.push(peak)
    }
    return {...r,model:{mean:mean(counts)*r.speed/8,count:mean(counts),peak:mean(peaks),
      passes:counts.length,defined:peaks.length,ids}}
  })
}

function draw(canvas,data,row){
  const ctx=fit(canvas,2)
  if(!ctx)return null
  const {g,w,h}=ctx
  const {recorded,simulated,speed,id,k}=data
  const small=w<600,left=small?45:81,plot=w-left-10,right=left+plot
  const top=28,bottom=h-39,gap=simulated.length?10:0
  const cell=(bottom-top-gap)/(recorded.length+simulated.length)
  const x=t=>left+t*plot/duration(speed)
  const line=(a,b,c,d,color,stroke=1)=>rule(g,a,b,c,d,color,stroke)
  function label(str,px,y,color,align='center'){
    g.fillStyle=color;g.font='10px Arial,sans-serif';g.textAlign=align;g.textBaseline='middle'
    g.fillText(str,px,y)
  }
  g.clearRect(0,0,w,h)
  for(let mm=-4;mm<=4;mm++){
    const px=x((mm+4)*1000/speed)
    line(px,top-4,px,bottom+3,mm===0?'#1c302e75':'#1c302e1d')
    if(mm%2===0){
      label(signed(mm,0),px,11,ink)
      label(num((mm+4)*1000/speed),px,bottom+15,ink)
    }
  }
  label('mm',3,11,ink,'left');label('ms',3,bottom+15,ink,'left')
  const rows=(events,y,color,title)=>{
    if(!events.length)return
    g.fillStyle=color+'13'
    g.fillRect(left,y+row*cell,plot,cell)
    label(title,3,y+cell/2,color,'left')
    if(!small&&color===rust)label(idText(id),3,y+2.3*cell,color,'left')
    events.forEach((ts,j)=>{
      if(j===0||j===14||j===row)label(String(j+1),left-4,y+(j+.5)*cell,color,'right')
      for(let t of ts){
        const px=x(t)
        line(px,y+cell*(j+.07),px,y+cell*(j+.92),color,j===row?2:1.1)
      }
    })
    line(left,y+events.length*cell,right,y+events.length*cell,'#1c302e55')
  }
  rows(recorded,top,green,small?'Fig.':'Fig. 1D')
  rows(simulated,top+15*cell+gap,rust,small?'Sim.':kind(k)+' model')
  label('Nominal travel · 8 mm',left+plot/2,h-6,ink)
  return {left,plot,top,bottom,x,cell,gap}
}

function compare(el,data,row){
  const {speed,recorded,simulated}=data,src=recorded[row],pred=simulated[row]||[]
  const values=t=>[t.length,t.length*speed/8,t[0],t.length>1?t.at(-1)-t[0]:NaN]
  const a=values(src),b=values(pred)
  el.innerHTML=`<table>
    <thead><tr><th>Row ${row+1}</th><th>Digitized</th><th>Model</th><th>Error</th></tr></thead>
    <tbody>${['Spikes','Mean · spikes/s','First tick · ms','First to last · ms'].map((label,i)=>
      `<tr><th>${label}</th><td>${num(a[i],i?1:0)}</td><td>${simulated.length?num(b[i],i?1:0):'—'}</td>
      <td>${simulated.length?signed(b[i]-a[i],i?1:0):'—'}</td></tr>`).join('')}</tbody></table>`
}
function groupTable(el,summaries,k,metric,speed){
  const rows=summaries.filter(r=>r.kind===kind(k))
  const scale=Math.max(...rows.flatMap(r=>[r[metric][0]+r[metric][1],r.model?.[metric]||0]))
  el.innerHTML=`
    <table class="nr-group-table"><thead><tr><th>mm/s</th><th>Fig. 2 ± SEM</th><th>Model</th><th>Error</th><th>Source / model</th></tr></thead>
    <tbody>${rows.map(r=>{
      const [m,e]=r[metric],model=r.model?.[metric]
      const emphasis=r.speed===speed?' class="nr-current"':''
      return `<tr${emphasis}><th>${r.speed}</th><td>${num(m,1)} ± ${num(e,1)}</td><td>${num(model,1)}</td><td>${signed(model-m)}</td>
        <td><i class="nr-bar" style="width:${100*m/scale}%"></i><i class="nr-bar" style="width:${100*(model||0)/scale}%"></i></td></tr>`
    }).join('')}</tbody></table>`
}
function scanCSV(data){
  let csv=csvLine('source','unit','angle_deg','speed_mm_per_s','row','event','relative_ms','relative_mm','force_target_N')
  for(const [src,rows] of [['digitized_eLife_81476_1D',data.recorded],['NERV_model',data.simulated]]){
    rows.forEach((ts,i)=>{
      const head=[src,src==='NERV_model'?idText(data.id):'unclassified exemplar',data.angle,data.speed,i+1]
      if(!ts.length)csv+=csvLine(...head,0,null,null,.4)
      else ts.forEach((t,j)=>{csv+=csvLine(...head,j+1,t.toFixed(2),(t*data.speed/1000-4).toFixed(3),.4)})
    })
  }
  return csv
}
function groupCSV(rows){
  let csv=csvLine('source','class','speed_mm_per_s','measure','digitized_mean','digitized_sem','model_mean','model_passes','model_defined','model_unit_ids')
  for(const row of rows)for(const field of ['mean','peak','count']){
    const sim=row.model
    csv+=csvLine('eLife_81476_Fig2',row.kind,row.speed,field,...row[field],sim?.[field],sim?.passes,
      field==='peak'?sim?.defined:sim?.passes,sim?.ids.map(idText).join(' '))
  }
  return csv
}

export function mountEdges(el,state,{population,onFiber,selectPlate,btn,link,opt}){
  const options=(vs,selected,fn=v=>v)=>vs.map(v=>opt(v,fn(v),v===selected)).join('')
  const {edge}=state
  let data,layout,frame=0,start=0,initial=0,playing=false
  el.innerHTML=`
    <div class="nr-record">
      <div class="nr-pickers">
        <label>Scan speed<select name="scan">${options([30,60,90],edge.scan,v=>v+' mm/s')}</select></label>
        <label>Line angle<select name="angle">${options(angles,edge.angle,v=>signed(v,0)+'°')}</select></label>
        <label>Raster row<select name="row">${options(Array.from({length:15},(_,i)=>i),edge.row,v=>v+1)}</select></label>
        <label>Model afferent<select name="kind">${options([0,1],edge.kind,kind)}</select></label>
        ${btn('figure','Figure 1')}${btn('csv','Scan CSV')}
      </div>
      <div class="nr-recordhead">
        <div class="nr-over">Raised edge · Digitized human spike rasters</div>
        <div class="nr-legend"><span class="nr-green">Published exemplar</span><span class="nr-model">Modeled index finger</span></div>
      </div>
      <div class="nr-chart">
        <canvas aria-label="Individual published sweeps above matched-speed simulated sweeps. Click any row to inspect a sweep."></canvas>
        <i class="nr-cursor" aria-hidden="true"></i>
      </div>
      <input class="nr-time" type="range" min="0" max="10000" step="1" aria-label="Position within the nominal 8 mm scan">
      <div class="nr-control">
        <div class="nr-actions">
          ${btn('play','Play','','nr-fill')}${btn('rewind','Reset','Rewind')}
          ${btn('back','‹','Previous digitized spike')}${btn('forward','›','Next digitized spike')}
          <select name="rate" aria-label="Playback speed">${options([1,.1,.01,.001],edge.rate,v=>v+'×')}</select>
        </div>
        <output class="nr-clock"></output>
        ${population&&onFiber?btn('fiber','Inspect fiber'):''}
      </div>
      <div class="nr-stats">
        <section>
          <div class="nr-over">Matched speed and angle</div>
          <div data-nr="measure"></div>
          <p data-nr="precision"></p>
        </section>
        <section>
          <div class="nr-over">Human · Right median nerve · Individual sweeps</div>
          <p>The upper rows are 15 presentations to one afferent. Its class and digit are unspecified in the figure. The lower rows simulate a different afferent at the same speed and angle. Select a row to compare counts and timing.</p>
          <p>Each sweep uses an 8 mm window centered on the plot. Position assumes constant speed. The study targeted 0.4 N. The published raster omits the measured force and drum encoder traces.</p>
          <div class="nr-credit">Sukumar, Johansson &amp; Pruszynski (2022) · ${link('https://doi.org/10.7554/eLife.81476','eLife')} · ${link('https://doi.org/10.5061/dryad.r7sqv9sgf','Dryad · sign-in required')} · ${link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')}</div>
        </section>
      </div>
      <div class="nr-pickers nr-edge-group">
        <label>Published group · Figure 2<select name="metric">
          ${opt('mean','Mean rate · spikes/s',edge.metric==='mean')}
          ${opt('peak','Peak rate · spikes/s',edge.metric==='peak')}
          ${opt('count','Spikes per pass',edge.metric==='count')}
        </select></label>
        ${btn('groupfigure','Figure 2')}${btn('summarycsv','Group CSV')}
      </div>
      <div class="nr-stats">
        <section data-nr="groups"></section>
        <section>
          <div class="nr-over" data-nr="groupname"></div>
          <p>Group values average across angles. The vertical error bars in the article indicate standard error of the mean. Reading the graph adds about ±1 spike/s to mean rate, ±2 spikes/s to peak rate or ±0.2 spikes per pass.</p>
          <p>The model uses the nearest central palmar afferents on digit II, with one pass per angle and fiber. The peak uses the shortest interval among at least two spikes. The group CSV lists denominators and model IDs.</p>
          <p>Errors are model minus figure. The plot gives slightly higher counts than multiplying its mean rates by an 8 mm transit time would predict. Each measure was digitized separately.</p>
        </section>
      </div>
      <details>
        <summary>How the edge comparison was made</summary>
        <p>Figure 1D contains one illustrated afferent at 30, 60 and 90 mm/s. The 15 rows per condition run top to bottom. Each tick was read from the full-resolution publication. We checked it against the time rasters in Figure 1C. At 60 mm/s, −10°, row 12, three ticks merge in the time panel but can be separated in the spatial one.</p>
        <p>The spatial scale printed in the figure is 3 mm. Its text caption says 2 mm. The independent 100 ms time bar at 30 mm/s confirms the printed 3 mm. We estimate about ±0.05 mm reading uncertainty. Plot-relative times exclude unknown recording and conduction offsets. The raw MATLAB file on Dryad requires login and was unavailable here.</p>
        <p>For the model, the 0.5 mm height of the raised line is used as an assumed indentation. This is an uncertain proxy. The first pass of the laboratory’s edge trial supplies spikes at their modeled source. For the row comparison, repeats 0–14 vary the random seed on a single modeled fiber. Each group includes all four angles and the same number of afferents as the paper. The population is simulated and its units have no known one-to-one match to the human sample.</p>
      </details>
    </div>`
  const $=s=>el.querySelector(s),get=k=>$('[data-nr="'+k+'"]'),select=k=>$('[name="'+k+'"]')
  const canvas=$('canvas'),cursor=$('.nr-cursor'),range=$('.nr-time'),clock=$('.nr-clock')
  const summaries=state.edgeSummary??(state.edgeSummary=edgeGroups(population))
  function group(){
    get('groupname').textContent=kind(edge.kind)+' · '+(edge.kind===0?30:23)+' afferents · 4 angles'
    groupTable(get('groups'),summaries,edge.kind,edge.metric,edge.scan)
  }
  function seek(t){
    const width=duration(data.speed),events=data.recorded[edge.row]
    const time=edge.time=clamp(t,0,width)
    range.value=Math.round(10000*time/width)
    range.setAttribute('aria-valuetext',num(time,1)+' ms')
    if(layout){
      cursor.style.left=layout.x(time)+'px';cursor.style.top=layout.top+'px';cursor.style.height=layout.bottom-layout.top+'px'
    }
    const n=bounds(events,time+.00001),x=time*data.speed/1000-4
    clock.textContent=num(time,1)+' ms · '+signed(x,2)+' mm · '+n+'/'+events.length+' digitized spikes'
    get('back').disabled=time<=events[0]
    get('forward').disabled=n>=events.length
  }
  function refresh(){
    layout=draw(canvas,data,edge.row)
    if(layout){
      range.style.marginLeft=(layout.left-7)+'px';range.style.width=(layout.plot+14)+'px'
    }
    compare(get('measure'),data,edge.row)
    seek(edge.time)
  }
  function stop(){
    playing=false;cancelAnimationFrame(frame);get('play').textContent='Play'
  }
  function update(){
    stop()
    data=edgeTrials(population,edge.scan,edge.angle,edge.kind)
    if(get('fiber'))get('fiber').textContent='Inspect '+idText(data.id)
    get('precision').textContent='Approximate tick positions within ±0.05 mm, or about ±'+num(50/edge.scan,1)+' ms at this speed. Time zero is the left edge of the window. See measurement notes below.'
    group();refresh()
  }
  function step(now){
    if(!playing)return
    seek(initial+Math.max(0,now-start)*edge.rate)
    if(edge.time>=duration(edge.scan))stop()
    else frame=requestAnimationFrame(step)
  }
  function play(){
    if(edge.time>=duration(edge.scan))seek(0)
    playing=true;initial=edge.time;start=performance.now();get('play').textContent='Pause'
    frame=requestAnimationFrame(step)
  }
  get('play').onclick=()=>playing?stop():play()
  get('rewind').onclick=()=>{stop();seek(0)}
  get('forward').onclick=()=>{
    stop();const a=data.recorded[edge.row];seek(a[bounds(a,edge.time+.00001)]??duration(edge.scan))
  }
  get('back').onclick=()=>{
    stop();const a=data.recorded[edge.row];seek(a[bounds(a,edge.time-.00001)-1]??0)
  }
  for(const key of ['scan','angle','kind','row'])select(key).onchange=()=>{
    edge[key]=+select(key).value;edge.time=0;update()
  }
  select('rate').onchange=()=>{const resume=playing;stop();edge.rate=+select('rate').value;if(resume)play()}
  select('metric').onchange=()=>{edge.metric=select('metric').value;group()}
  get('figure').onclick=()=>selectPlate('edges')
  get('groupfigure').onclick=()=>selectPlate('edge-speed')
  get('csv').onclick=()=>download('edge-'+edge.scan+'mm-s-'+edge.angle+'deg.csv',scanCSV(data),'text/csv')
  get('summarycsv').onclick=()=>download('edge-groups.csv',groupCSV(summaries),'text/csv')
  if(get('fiber'))get('fiber').onclick=()=>onFiber(data.id)
  range.oninput=()=>{stop();seek(+range.value*duration(edge.scan)/10000)}
  function scrub(e,change=false){
    if(!layout)return
    const box=canvas.getBoundingClientRect()
    if(change){
      let y=e.clientY-box.top-layout.top
      if(y>=15*layout.cell)y-=15*layout.cell+layout.gap
      edge.row=clamp(Math.floor(y/layout.cell),0,14)
      select('row').value=edge.row;refresh()
    }
    seek((e.clientX-box.left-layout.left)*duration(edge.scan)/layout.plot)
  }
  canvas.onpointerdown=e=>{stop();canvas.setPointerCapture(e.pointerId);scrub(e,true)}
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))scrub(e)}
  update()
  const ro=new ResizeObserver(refresh)
  ro.observe(canvas)
  return ()=>{stop();ro.disconnect()}
}
