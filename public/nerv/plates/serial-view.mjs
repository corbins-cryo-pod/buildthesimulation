// Exact run-length-encoded manual labels from Borealis 10.5683/SP2/UOOWV3.
// Numeric measurements only. No source micrograph is painted into these masks.
import {blocks} from './fascicles.mjs'
import {section} from '../population.mjs'
import {fit,num,csvLine,download,rule,idText} from '../common.mjs'

const pitch=25.4/5183  // approximate mm/px at the study's stated export resolution
const hue=['#0d675c','#b34829'],mm2=pitch*pitch
const labels=['Proximal · H&E','Distal · neurofilament']
const pct=v=>num(100*v,1)+'%'
const count=m=>m.filter(x=>x[0]>=32).length
const mean=(a,k)=>a.reduce((s,o)=>s+o[k],0)/a.length
const band=a=>Math.min(8,Math.floor(a/.05))

export function decodeMask(mask,width){
  return mask.map(([n,str],id)=>{
    const buf=atob(str),runs=[]
    let ptr=0,cursor=0,xmin=Infinity,xmax=0,ymin=Infinity,ymax=0
    function read(){
      let shift=0,out=0,b
      do{
        if(ptr>=buf.length)throw Error('Truncated mask data')
        b=buf.charCodeAt(ptr++);out|=(b&127)<<shift;shift+=7
      }while(b&128)
      return out
    }
    let seen=0
    while(ptr<buf.length){
      cursor+=read()
      const x=cursor%width,y=Math.floor(cursor/width),len=read()
      runs.push([x,y,len])
      xmin=Math.min(xmin,x);xmax=Math.max(xmax,x+len)
      ymin=Math.min(ymin,y);ymax=Math.max(ymax,y+1)
      cursor+=len;seen+=len
    }
    if(seen!==n)throw Error('Mask size differs from source')
    return {runs,n,id,area:n*mm2,xmin,xmax,ymin,ymax}
  })
}

export function splitCounts(links){
  const sides=[new Map(),new Map()]
  for(let i=0;i<2;i++)for(const pair of links)sides[i].set(pair[i],(sides[i].get(pair[i])||0)+1)
  return sides.map(m=>[...m.values()].filter(n=>n>=2).length)
}

function modelAreas(p){
  if(!p)return []
  const s=section(p,'foreMedian')
  return s.bundles.map((b,i)=>{
    let product=0
    const n=b.shape.length
    for(let j=0;j<n;j++)product+=b.shape[j]*b.shape[(j+1)%n]
    const area=b.rx*b.ry*product*Math.sin(2*Math.PI/n)/2e6
    const member=s.f.indexOf(i)
    return {i,area,id:s.ids[member]}
  })
}
function summaryCSV(){
  let csv=csvLine('source','block','slice_A','slice_B','A_components_ge32','B_components_ge32','raw_IoU','fitted_IoU','reference_IoU','split_candidates','merge_candidates','reference_splits','reference_merges','cos_angle','sin_angle','shift_x_px','shift_y_px','A_to_B_overlap_px')
  for(const b of blocks)b.pairs.forEach((p,i)=>{
    csv+=csvLine('10.5683/SP2/UOOWV3',b.name,i+13,i+14,count(b.masks[i]),count(b.masks[i+1]),p.raw,p.rigid,p.reference,...splitCounts(p.links),...p.manual,...p.xf,
      p.links.map(([a,b,m])=>'A'+(a+1)+'-B'+(b+1)+'='+m).join(' '))
  })
  return csv
}
function areaCSV(block,i,model){
  let csv=csvLine('source','block','section','component','px','approx_mm2','included','representative_model_unit')
  for(let k=0;k<2;k++)block.masks[i+k].forEach(([n],j)=>{
    csv+=csvLine('10.5683/SP2/UOOWV3',block.name,i+k+13,(k?'B':'A')+(j+1),n,n*mm2,n>=32,null)
  })
  model.forEach(({i,area,id})=>{csv+=csvLine('Nerve','foreMedian',null,'F'+(i+1),null,area,true,idText(id))})
  return csv
}
function transformed(x,y,xf){
  const [c,s,tx,ty]=xf
  return [x*c-y*s+tx,x*s+y*c+ty]
}
function inverse(x,y,xf){
  const [c,s,tx,ty]=xf
  return [(x-tx)*c+(y-ty)*s,(y-ty)*c-(x-tx)*s]
}

function render(canvas,sets,xf,active){
  const scene=fit(canvas,2)
  if(!scene)return null
  const {g,w,h}=scene
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
  for(const [side,components] of sets.entries())for(const comp of components){
    for(const x of [comp.xmin,comp.xmax])for(const y of [comp.ymin,comp.ymax]){
      const [u,v]=side?transformed(x,y,xf):[x,y]
      x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v)
    }
  }
  const k=Math.min((w-24)/(x1-x0),(h-44)/(y1-y0)),left=(w-k*(x0+x1))/2,top=(h-21-k*(y0+y1))/2
  g.clearRect(0,0,w,h)
  g.save();g.translate(left,top);g.scale(k,k)
  for(const [side,components] of sets.entries()){
    g.save()
    if(side){
      const [c,s,x,y]=xf
      g.translate(.5,.5);g.transform(c,s,-s,c,x,y);g.translate(-.5,-.5)
    }
    for(const comp of components){
      const selected=active[side].has(comp.id)
      g.fillStyle=hue[side]
      g.globalAlpha=selected ? .87 : (active.filtered||active[0].size+active[1].size ? .18 : .58)
      // Fill all runs in one path to preserve smooth coverage at small scales.
      g.beginPath()
      for(const [x,y,n] of comp.runs)g.rect(x,y,n,1)
      g.fill()
      if(selected&&active[side].size===1){
        g.globalAlpha=.85;g.lineWidth=1/k;g.strokeStyle=hue[side]
        g.strokeRect(comp.xmin-4,comp.ymin-4,comp.xmax-comp.xmin+8,comp.ymax-comp.ymin+8)
      }
    }
    g.restore()
  }
  g.restore()
  const scale=k/pitch
  rule(g,13,h-12,13+scale,h-12,'#1c302e',2)
  g.fillStyle='#1c302e';g.font='11px Arial';g.fillText('≈ 1 mm',20+scale,h-8)
  return (px,py)=>{
    const x=(px-left)/k,y=(py-top)/k
    const hits=[]
    for(const [side,components] of sets.entries()){
      const [u,v]=side?inverse(x-.5,y-.5,xf).map(q=>q+.5):[x,y]
      for(const c of components){
        if(u<c.xmin||u>=c.xmax||v<c.ymin||v>=c.ymax)continue
        if(c.runs.some(([a,b,n])=>v>=b&&v<b+1&&u>=a&&u<a+n))hits.push([side,c.id])
      }
    }
    return hits
  }
}

export function mountSerial(el,state,{population,onFiber,selectPlate,btn,link,opt}){
  const pos=state.serial
  const rows=blocks.flatMap(b=>b.pairs)
  const model=state.modelAreas??(state.modelAreas=modelAreas(population))
  let sets=[],active,hit,block,pair
  el.innerHTML=`
    <div class="nr-record">
      <div class="nr-pickers">
        <label>Median nerve block<select name="block">${labels.map((n,i)=>opt(i,n,i===pos.block)).join('')}</select></label>
        <label>Slice pair<select name="pair">${Array.from({length:11},(_,i)=>opt(i,(i+13)+' to '+(i+14),pos.pair===i)).join('')}</select></label>
        <label>Alignment<select name="align">
          ${opt(1,'Rigid fit',pos.fit)}${opt(0,'Original coordinates',!pos.fit)}
        </select></label>
        ${btn('forearm','Stained sections')}${btn('pairs','Pair CSV')}
      </div>
      <div class="nr-recordhead">
        <div class="nr-over">Human forearm · Traced fascicle masks · <span class="nr-physical">250 µm</span> spacing</div>
        <div class="nr-legend">
          <span class="nr-green" data-nr="a"></span><span class="nr-model" data-nr="b"></span>
        </div>
      </div>
      <div class="nr-serial">
        <canvas aria-label="Two adjacent sets of manually segmented human median nerve fascicle profiles. Select a component by touching a region or using the component list."></canvas>
      </div>
      <div class="nr-control">
        <div class="nr-actions">
          ${btn('prev','‹','Previous slice pair')}${btn('next','›','Next slice pair')}
          <select name="component" aria-label="Inspect connected component"></select>
          ${btn('reset','All')}
        </div>
        <output data-nr="selected" class="nr-clock" aria-live="polite"></output>
      </div>
      <div class="nr-stats">
        <section>
          <div class="nr-over">Area distribution · <span class="nr-physical">mm²</span></div>
          <div data-nr="bins" class="nr-area"></div>
          <div class="nr-binkey"><span>0</span><span>0.10</span><span>0.20</span><span>0.30</span><span>≥0.40</span></div>
          <div class="nr-legend"><span class="nr-green">Slice A</span><span class="nr-model">Slice B</span><span>Model</span></div>
          <p data-nr="sizes"></p>
          <div class="nr-actions">${btn('area','Area CSV')}<div data-nr="members" class="nr-actions"></div></div>
        </section>
        <section>
          <div class="nr-over">Overlap across neighboring sections</div>
          <div data-nr="metrics"></div>
          <p data-nr="branch"></p>
          <p>More than one match can reflect a branch, local distortion, touching labels or an incomplete mask. These candidates cannot establish continuity of individual axons.</p>
        </section>
      </div>
      <details>
        <summary>How the sections were compared</summary>
        <p>The dataset includes manual binary fascicle labels for two blocks of a median nerve from one human donor. Side was unspecified. The investigators screened for visible pathology and prior operations. Slices 13–24 were taken around separate branch regions. In each block the sections are 5 µm thick at 250 µm intervals. The export resolution of about 5,183 pixels per inch implies about 4.90 µm per pixel. Area estimates include any tissue shrinkage.</p>
        <p>The overlays use original segmentation pixels stored as contiguous runs. The displayed colors distinguish the two sections. The H&amp;E and immunolabeled images in the reference plates show the preparations. Pair numbers refer to the archive and do not imply a direction of conduction.</p>
        <p>We superimpose the next mask on the first by translation and rotation only. A search over coarse orientations and positions precedes a robust nearest-boundary fit. Intersection over union is the shared foreground area divided by the combined foreground area. The independent benchmark is the authors’ alignment of the same masks. No axon or fascicle labels from the simulated nerve entered this fit.</p>
        <p>We count connected regions of 32 or more pixels using four-neighbor connectivity. Smaller fragments are retained in the display and export. A proposed correspondence requires at least 32 pixels in common and at least half the area of the smaller region. A split has several matches from one region of A. A merge has several matches into one region of B. The same rule is applied to the manually registered masks.</p>
        <p>Each histogram counts areas in bins 0.05 mm² wide with an open final bin. The modeled distal forearm has its own site and scale. It is a structural comparison, with no donor registration. Select a bin to see both sets of measured profiles and inspect a representative modeled neuron per matching fascicle.</p>
      </details>
      <div class="nr-credit">Daniel Tovbis (2020) · Image Data and Neural Networks · ${link('https://doi.org/10.5683/SP2/UOOWV3','Borealis')} · ${link('https://creativecommons.org/publicdomain/zero/1.0/','CC0 1.0')} · ${link('https://doi.org/10.1371/journal.pone.0233028','Tovbis et al., PLOS ONE')}</div>
    </div>`
  const $=s=>el.querySelector(s),get=k=>$('[data-nr="'+k+'"]'),select=k=>$('[name="'+k+'"]')
  const canvas=$('canvas')
  function paint(){hit=render(canvas,sets,pos.fit?pair.xf:[1,0,0,0],active)}
  function clearPick(){
    active=[new Set(),new Set()]
    get('members').replaceChildren()
    select('component').value=''
    get('selected').textContent='Choose a component or an area bin.'
    for(const b of get('bins').querySelectorAll('button'))b.setAttribute('aria-pressed','false')
  }
  const names=(side,i)=>(side?'B':'A')+(i+1)
  function pick(side,id){
    clearPick()
    if(side===undefined){paint();return}
    active[side].add(id)
    if(pos.fit)for(const link of pair.links)if(link[side]===id)active[1-side].add(link[1-side])
    const matches=Array.from(active[1-side],i=>names(1-side,i)).join(', ')
    const c=sets[side][id]
    const related=pos.fit?(matches||'No strong match'):'Unregistered'
    select('component').value=side+'-'+id
    get('selected').textContent=names(side,id)+' · '+num(c.n)+' px · '+num(c.area,4)+' mm² · '+related
    paint()
  }
  const range=i=>i===8?'≥0.40 mm²':num(i*.05,2)+'–'+num(i*.05+.05,2)+' mm²'
  function pickBin(i){
    clearPick()
    active.filtered=true
    for(const [side,comps] of sets.entries())for(const c of comps)if(c.n>=32&&band(c.area)===i)active[side].add(c.id)
    get('bins').children[i].setAttribute('aria-pressed','true')
    const selected=model.filter(f=>band(f.area)===i)
    get('selected').textContent=range(i)+' · A '+active[0].size+' · B '+active[1].size+' · Model '+selected.length
    if(onFiber)get('members').innerHTML=selected.map(f=>btn('unit-'+f.id,'F'+(f.i+1),'Inspect '+idText(f.id)+' in modeled fascicle '+(f.i+1))).join('')
    paint()
  }
  function bins(){
    const groups=[...sets.map(cs=>cs.filter(c=>c.n>=32)),model]
    const table=Array.from({length:9},(_,i)=>groups.map(cs=>cs.filter(c=>band(c.area)===i).length))
    const peak=Math.max(...table.flat(),1)
    get('bins').innerHTML=table.map((row,i)=>{
      const text=range(i)+' · A '+row[0]+' · B '+row[1]+' · Model '+row[2]
      return `<button type="button" title="${text}" aria-label="${text}" data-bin="${i}">
        ${row.map(n=>`<i style="height:${100*n/peak}%"><small>${n||''}</small></i>`).join('')}</button>`
    }).join('')
    get('sizes').textContent='Counts per 0.05 mm². Slice A contains '+groups[0].length+' regions, B '+groups[1].length+' and the modeled distal forearm '+model.length+' fascicles.'
  }
  function update(){
    const i=pos.pair
    block=blocks[pos.block]
    pair=block.pairs[i]
    sets=block.masks.slice(i,i+2).map(m=>decodeMask(m,block.width))
    get('prev').disabled=i===0;get('next').disabled=i===10
    get('a').textContent='A · Slice '+(13+i);get('b').textContent='B · Slice '+(14+i)
    select('pair').value=i
    select('component').innerHTML=opt('','All components',true)+sets.map((set,s)=>set.map((c,j)=>
      opt(s+'-'+j,names(s,j)+' · '+num(c.area,4)+' mm²'+(c.n<32?' · fragment':''))).join('')).join('')
    const [sp,mg]=splitCounts(pair.links)
    get('metrics').innerHTML=`<table>
      <thead><tr><th>Shared area / union</th><th>Pair</th><th>Mean · 22 pairs</th></tr></thead>
      <tbody>${[['Original','raw'],['Rigid fit','rigid'],['Authors’ manual fit','reference']].map(([label,k])=>
        `<tr><th>${label}</th><td>${pct(pair[k])}</td><td>${pct(mean(rows,k))}</td></tr>`).join('')}</tbody></table>`
    get('branch').textContent='The rigid fit suggests '+sp+' potential splits and '+mg+' potential merges. The same test on the authors’ alignment gives '+pair.manual[0]+' and '+pair.manual[1]+', respectively.'
    bins();clearPick();paint()
  }
  select('block').onchange=()=>{pos.block=+select('block').value;update()}
  select('pair').onchange=()=>{pos.pair=+select('pair').value;update()}
  select('align').onchange=()=>{pos.fit=+select('align').value===1;update()}
  select('component').onchange=e=>e.target.value?pick(...e.target.value.split('-').map(Number)):pick()
  get('prev').onclick=()=>{if(pos.pair>0){pos.pair--;update()}}
  get('next').onclick=()=>{if(pos.pair<10){pos.pair++;update()}}
  get('forearm').onclick=()=>selectPlate('forearm')
  get('reset').onclick=()=>pick()
  get('pairs').onclick=()=>download('median-registration.csv',summaryCSV(),'text/csv')
  get('area').onclick=()=>download(block.name+'-areas-'+(13+pos.pair)+'.csv',areaCSV(block,pos.pair,model),'text/csv')
  get('bins').onclick=e=>{const b=e.target.closest('[data-bin]');if(b)pickBin(+b.dataset.bin)}
  get('members').onclick=e=>{const b=e.target.closest('button');if(b)onFiber(+b.dataset.nr.split('-')[1])}
  canvas.onclick=e=>{
    const rect=canvas.getBoundingClientRect()
    const hits=hit?.(e.clientX-rect.left,e.clientY-rect.top)||[]
    const current=select('component').value
    const next=hits.find(([s,i])=>s+'-'+i!==current)||hits[0]
    if(next)pick(...next);else pick()
  }
  update()
  const ro=new ResizeObserver(paint)
  ro.observe(canvas)
  return ()=>ro.disconnect()
}
