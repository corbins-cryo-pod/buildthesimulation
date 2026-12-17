// Retinal layout explorer. SVG coordinates stay separate from physical µm.
// Only the ring setback changes here. The solver and archive use nominal masks.
const SQ3=Math.sqrt(3)
const HALF_TRENCH=.85, SHIFT=.25, GROWTH=.10
const cyan='#58bcaf', gold='#f9ca75', ring='#c97c4b', ink='#10252a', etch='#8ca2a2', pale='#eeeede'
const fmt=(v,n=2)=>v.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n})
const nice=v=>v.toLocaleString('en-US',{maximumFractionDigits:3})
const plus=v=>(v<0?'−':v>0?'+':'')+fmt(Math.abs(v))
const blank=v=>Math.abs(v)<1e-7?0:v
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const unit=d=>d.pitch/2-d.outer

export function addresses(spec,d) {
  const p=d.pitch, half=spec.width/2-spec.edge, rows=[]
  const im=Math.floor(2*half/p-1+1e-8), jm=Math.floor((half-p/SQ3)*2/(SQ3*p)+1e-8)
  for(let j=-jm;j<=jm;j++){
    const y=Math.round(j*p*SQ3*500)/1000
    for(let i=-im;i<=im;i++){
      if((i-j)%2)continue
      rows.push([i*p/2,y])
    }
  }
  return rows
}

export function geometry(spec,d,n,back=unit(d)){
  const outer=d.pitch/2-back, inner=outer-(d.outer-d.inner)
  const r0=d.r+spec.guard, r1=inner-spec.guard
  const light=Math.max(0,Math.PI*(r1**2-r0**2))
  const metal=Math.PI*(outer**2-inner**2)
  const frac=100*light*n/(spec.width*spec.width)
  return {outer,inner,r0,r1,light,metal,frac,
    gap:blank(back-HALF_TRENCH),remaining:blank(back-HALF_TRENCH-SHIFT-GROWTH)}
}

// Read only the stored entries produced by generate.py. No ZIP64, encryption,
// data descriptors, paths to disk or third-party uploads.
function members(buffer) {
  const data=new DataView(buffer), decoder=new TextDecoder(), entries=new Map()
  let a=0
  while(a+30<=data.byteLength && data.getUint32(a,true)===0x04034b50) {
    if(data.getUint16(a+6,true)) throw Error('Unexpected flags')
    const kind=data.getUint16(a+8,true), size=data.getUint32(a+18,true)
    const nameLen=data.getUint16(a+26,true), extra=data.getUint16(a+28,true)
    const name=decoder.decode(new Uint8Array(buffer,a+30,nameLen))
    const start=a+30+nameLen+extra
    if(!kind)entries.set(name,new Uint8Array(buffer,start,size))
    a=start+size
  }
  return key=>{
    const bytes=entries.get('Retinal-layouts/'+key)
    if(!bytes)throw Error('Missing layout file')
    return bytes
  }
}

// A second, narrowly scoped check of array placements in the downloadable GDS.
// Full KLayout region operations and polygon-area comparisons are in verify.py.
function compareGrid(bytes,spec,d){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength), decoder=new TextDecoder()
  const num=i=>v.getInt32(i)
  const text=(i,l)=>decoder.decode(bytes.subarray(i,l)).replace(/\0+$/,'')
  const fail=()=>{throw Error('Unexpected GDS geometry')}
  let parent=false,array=false,child=false,cols=0,count=0,grid=false
  const coords=addresses(spec,d)
  for(let i=0;i<v.byteLength;){
    const len=v.getUint16(i), code=v.getUint8(i+2), a=i+4
    if(len<4||len%2||i+len>v.byteLength)fail()
    if(code===3){
      // GDSII base-16 REAL8 in metres per database unit.
      let mantissa=0
      for(let k=9;k<16;k++)mantissa=256*mantissa+v.getUint8(a+k)
      grid=Math.abs(mantissa*16**(v.getUint8(a+8)-64-14)-1e-9)<1e-20
    }
    if(code===6)parent=text(a,i+len)==='DIE_'+d.id
    if(parent){
      if([10,26,27,28].includes(code))fail()
      if(code===11){array=true; child=false; cols=0}
      if(array && code===18)child=text(a,i+len)==='U_'+d.id
      if(array && code===19){
        cols=v.getUint16(a)
        if(v.getUint16(a+2)!==1)fail()
      }
      if(array && code===16){
        if(!grid||!child||cols<1||len!==28)fail()
        const x=num(a),y=num(a+4),step=(num(a+8)-x)/cols
        if(step!==1000*d.pitch || num(a+12)!==y)fail()
        for(let j=0;j<cols;j++){
          const match=coords[count++]
          if(!match||x+j*step!==Math.round(match[0]*1000)||y!==Math.round(match[1]*1000))fail()
        }
        array=false
      }
    }
    i+=len
  }
  if(count!==coords.length||!count||array)fail()
  return count
}

export async function verifyArchive(buffer,spec){
  const get=members(buffer), parse=key=>new TextDecoder().decode(get(key))
  const index=new Set(parse('SHA256SUMS').trim().split('\n'))
  const digest=async name=>{
    const content=get(name)
    const sum=new Uint8Array(await crypto.subtle.digest('SHA-256',content))
    const hex=Array.from(sum,x=>x.toString(16).padStart(2,'0')).join('')
    if(!index.has(hex+'  '+name))throw Error('File integrity mismatch')
  }
  await digest('spec.json')
  await digest('checks.csv')
  const saved=JSON.parse(parse('spec.json'))
  const fields=['width','edge','guard','thickness']
  if(fields.some(k=>spec[k]!==saved[k])||saved.designs.length!==spec.designs.length)throw Error('Different revisions')
  const results=new Map()
  const [head,...lines]=parse('checks.csv').trim().split('\n')
  const columns=head.split(',')
  const rows=lines.map(line=>{
    const fields=line.split(',')
    return Object.fromEntries(columns.map((key,n)=>[key,fields[n]]))
  })
  for(const d of spec.designs){
    const archived=saved.designs.find(item=>item.id===d.id)
    if(!archived||['pitch','h','r','inner','outer','shunt'].some(k=>archived[k]!==d[k]))throw Error('Design revision mismatch')
    const name=d.id+'.gds'
    await digest(name)
    const count=compareGrid(get(name),spec,d)
    const row=rows.find(r=>r.design===d.id)
    if(!row||+row.n_sites!==count||+row.trench_holes!==count||row.readback!=='match')throw Error('KLayout report mismatch')
    results.set(d.id,{count,margin:+row.physical_margin_um,low:+row.min_gap_lower_nm,
      high:+row.min_gap_upper_nm,overlap:+row.trial_overlap_um2,err:+row.max_relative_area_error_pct,
      angles:+row.angle_count,intersections:+row.angle_intersections})
  }
  return results
}

function svg(w,h,label,body,kind='plate'){
  return `<svg class="rl-${kind}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(label)}">${body}</svg>`
}
function rect(x,y,w,h,c){return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`}
function line(x1,y1,x2,y2,c,w=1,dash=''){
  return `<path d="M${x1},${y1}L${x2},${y2}" fill="none" stroke="${c}" stroke-width="${w}" ${dash?'stroke-dasharray="'+dash+'"':''}/>`
}
function txt(x,y,value,size=15,c=pale,align='start',face=''){
  return `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${align}" fill="${c}" class="rl-${face||'code'}">${esc(value)}</text>`
}
function c(x,y,r,col){return `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>`}
function dim(x1,x2,y,label){
  return line(x1,y,x2,y,etch)+line(x1,y-5,x1,y+5,etch)+line(x2,y-5,x2,y+5,etch)+txt((x1+x2)/2,y+20,label,16,pale,'middle')
}
function key(y,color,title,value){
  return rect(296,y-11,11,11,color)+txt(318,y,title,19,pale,'start','prose')+txt(318,y+25,value,16,color)
}
function cellPlate(d,m){
  const x=142,y=145,k=209/d.pitch
  const hex=(w,color)=>{
    const points=Array.from({length:6},(_,i)=>{
      const t=(i+.5)*Math.PI/3
      return [x+w*k/SQ3*Math.cos(t),y+w*k/SQ3*Math.sin(t)].join(',')
    })
    return `<polygon points="${points.join(' ')}" fill="${color}"/>`
  }
  let b=hex(d.pitch+1.7,etch)+hex(d.pitch-1.7,ink)
  b+=c(x,y,k*m.outer,ring)+c(x,y,k*m.inner,ink)
  if(m.light>0)b+=c(x,y,k*m.r1,cyan)+c(x,y,k*m.r0,ink)
  b+=c(x,y,k*d.r,gold)
  const dw=209/2
  if(Math.abs(m.outer-d.outer)>1e-6)
    b+=`<circle cx="${x}" cy="${y}" r="${k*d.outer}" fill="none" stroke="${pale}" stroke-width="1.3" stroke-dasharray="3 4"/>`
  b+=dim(x-dw,x+dw,288,d.pitch+' µm pitch')
  b+=key(42,gold,'Active face','Ø '+nice(2*d.r)+' µm')
  b+=key(109,cyan,'Light collection',fmt(m.light,1)+' µm²')
  b+=key(176,ring,'Local return',fmt(m.metal,1)+' µm²')
  b+=key(243,etch,'Trench width','1.70 µm')
  return svg(480,330,d.id+' mask geometry, top view. Light area '+fmt(m.light,1)+' square micrometers.',b)
}
const originX=143,originY=148,dieSize=246
function diePlate(d,spec,coords,index){
  const k=dieSize/spec.width,e=spec.edge*k,x0=originX-dieSize/2,y0=originY-dieSize/2
  const points=coords.map(([x,y])=>'M'+(originX+k*x).toFixed(2)+' '+(originY-k*y).toFixed(2)+'h.001').join('')
  const [x,y]=coords[index], cx=originX+x*k,cy=originY-y*k
  let b=rect(x0,y0,dieSize,dieSize,etch)+rect(x0+e,y0+e,dieSize-2*e,dieSize-2*e,ink)
  b+=`<path d="${points}" stroke="${cyan}" stroke-width="${k*d.pitch*.58}" stroke-linecap="round" fill="none"/>`
  b+=dim(x0,x0+dieSize,288,nice(spec.width)+' µm')
  b+=line(cx-11,cy,cx+11,cy,pale,1)+line(cx,cy-11,cx,cy+11,pale,1)
  b+=c(cx,cy,6,ink)+c(cx,cy,4,gold)
  b+=key(42,cyan,'Site count',nice(coords.length))
  b+=key(109,gold,'CSV index',String(index))
  b+=key(176,pale,'Horizontal',nice(x)+' µm')
  b+=key(243,pale,'Vertical',nice(y)+' µm')
  return svg(480,330,`${d.id} array. Selected index ${index} at ${nice(x)}, ${nice(y)} micrometers.`,b)
}
function shuntPlate(){
  const k=25,x0=140,y0=109
  const strip=(x,y,w,h,color)=>rect(x0+x*k,y0-(y+h)*k,w*k,h*k,color)
  let b=strip(-.183,-.5,11.683,1,'#c79ce1')
  b+=strip(-3.5,-2,4.567,4,cyan)+strip(10.25,-2,1.5,4,ring)
  for(const x of [-2.5,11]){
    b+=strip(x-.3,1,.6,.6,gold)
    b+=strip(x-.3,-1.6,.6,.6,ink)
  }
  b+=txt(107,36,'Inner metal',18,pale,'middle','prose')
  b+=txt(413,36,'Return',18,pale,'middle','prose')
  b+=txt(282,76,'Shunt',18,'#dec6eb','middle','prose')
  b+=dim(x0+1.067*k,x0+10.25*k,159,'9.183 µm × 1 µm')
  b+=line(36,202,444,202,'#37565b')
  b+=txt(36,232,'Film contribution',18,pale,'start','prose')+txt(444,232,'2.755 MΩ',16,gold,'end')
  b+=txt(36,266,'±0.20 µm corners',18,pale,'start','prose')+txt(444,266,'2.246–3.519 MΩ',16,gold,'end')
  b+=txt(36,300,'Window under film',18,pale,'start','prose')+txt(444,300,'2.124%',16,gold,'end')
  return svg(480,330,'S28 separate shunt test. Two contacts with a strip of amorphous silicon between them.',b)
}

function witnesses(){
  const fixed=11,moved=10.89,mid=143
  // Simulate a positive 0.25 um offset on the 4.95 um scale.
  const delta=fixed*.25/5
  let a=''
  for(let i=-10;i<=10;i++){
    const h=i%5===0?39:23
    const color=i===5?gold:etch
    a+=rect(mid+fixed*i-2,88-h,4,h,color)
    a+=rect(mid+delta+moved*i-2,92,4,h,i===5?gold:cyan)
  }
  a+=txt(mid,39,'0',15,pale,'middle')+txt(mid+5*fixed,39,'+5',15,gold,'middle')
  a+=txt(mid,153,'0',15,pale,'middle')+txt(mid+5*fixed,153,'+5',15,gold,'middle')
  a+=txt(292,53,'Vernier',21,pale,'start','prose')+txt(292,84,'5.00 / 4.95 µm',16,etch)+txt(292,116,'+0.25 µm shift',16,gold)
  a+=line(28,175,452,175,'#39565d')
  a+=rect(89,199,8,102,cyan)+rect(189,199,8,102,gold)
  a+=rect(38,218,58,62,cyan)+rect(190,218,58,62,gold)
  for(let i=0;i<14;i++)a+=rect(i%2?106:89,204+i*6.7,91,5,i%2?gold:cyan)
  a+=txt(292,222,'Isolation comb',21,pale,'start','prose')+txt(292,251,'13 slots',16,etch)+txt(292,282,'1.30 – 2.10 µm',16,cyan)
  return svg(480,330,'Vernier overlay marks and interleaved isolation comb.',a)
}
function curve(spec,d,n,back,m){
  const N=44, max=2.5,min=.85
  const x=v=>43+(v-min)/(max-min)*391
  const level=v=>geometry(spec,d,n,v).frac
  const top=5*Math.ceil(level(min)/5)
  const y=v=>102-84*v/top
  const points=Array.from({length:N+1},(_,i)=>{
    const q=min+(max-min)*i/N
    return [x(q),y(level(q))].join(',')
  })
  const tone='var(--rd-muted)',accent='var(--rd-accent)',gray='var(--rd-line)'
  let body=`<rect x="43" y="18" width="${x(1.2)-43}" height="84" fill="var(--rd-red)" opacity=".12"/>`
  for(const v of [0,top/2,top])
    body+=line(43,y(v),434,y(v),gray)+txt(37,y(v)+4,nice(v),13,tone,'end')
  for(const v of [1,1.5,2,2.5])
    body+=txt(x(v),121,fmt(v,1),13,tone,'middle')
  body+=line(x(1.2),17,x(1.2),102,'var(--rd-red)',1,'3 3')
  body+=line(x(unit(d)),12,x(unit(d)),103,'currentColor',1.5,'3 4')
  body+=`<polyline points="${points.join(' ')}" fill="none" stroke="${accent}" stroke-width="2.25"/>`
  body+=line(x(back),y(m.frac),x(back),103,accent,1.5)
  body+=c(x(back),y(m.frac),5.2,accent)
  return svg(452,129,'Optical share of the die versus ring setback. Shaded area marks projected overlap.',body,'curve')
}

const archiveURL=new URL('release.zip',import.meta.url).href
const captions={
  shunt:'Separate S28 witness at 300 kΩ per square. The range varies film length and width by ±0.20 µm. The 0.60 µm contact openings require process qualification. The die layout remains unrouted.',
  die:'Select a site. The die uses +y up. Video rows increase downward. Each site averages light over an annulus.',
  coupon:'The fifth marks line up for the illustrated offset. The coupon also includes a film meander and 19-site blocks for every design. The drawings above use separate scales.',
  cell:'Top view of one pixel. The trench follows the six tile edges. Ring and active areas assume fully exposed faces.'
}
function controls(){
  return `<div class="rl-wrap">
    <header class="rl-head">
      <h3>Layout &amp; metrology</h3>
      <button class="rl-download" type="button" data-rl="save">Save nominal GDSII ↓</button>
    </header>
    <div class="rl-main">
      <div class="rl-left">
        <div class="rl-strip"><span data-rl-design></span>
          <div class="rl-tabs" role="group" aria-label="Layout views">
            <button type="button" data-rl="cell" aria-pressed="true">Pixel</button>
            <button type="button" data-rl="die" aria-pressed="false">Die</button>
            <button type="button" data-rl="shunt" aria-pressed="false" hidden>Shunt</button>
            <button type="button" data-rl="coupon" aria-pressed="false">Coupon</button>
          </div>
        </div>
        <div class="rl-board"></div>
        <div class="rl-index" hidden>
          <label><span>Site index</span><input type="range" min="0" max="0" step="1" data-rl-index></label>
          <button type="button" data-rl="center">Center</button>
        </div>
        <p class="rl-note" data-rl-caption></p>
      </div>
      <div class="rl-right">
        <h4>How much area does clearance cost?</h4>
        <p>Move the return ring inward while holding its width fixed. This increases the distance to the isolation trench and shrinks the light collection area.</p>
        <div class="rl-range">
          <label><span>Tile edge to outer ring <output></output></span><input type="range" min="0.85" max="2.50" step="0.05" data-rl-back></label>
          <button type="button" data-rl="reset">Reset</button>
        </div>
        <div class="rl-chart-label">Light collection on the full die (%)</div>
        <div data-rl-chart></div>
        <p class="rl-axis">Ring setback (µm)</p>
        <div class="rl-stats"></div>
        <p class="rl-note" data-rl-risk aria-live="polite"></p>
      </div>
    </div>
    <div class="rl-foot">
      <div>
        <h4>Check the archived masks</h4>
        <p>Read the GDSII row addresses in this browser and compare them with the simulated grids. KLayout checked the individual polygons and merged trench network during the build.</p>
        <button type="button" data-rl="verify">Verify layouts</button>
      </div>
      <div class="rl-verify" role="status"></div>
    </div>
    <p class="rl-note rl-limit">The slider affects only this drawing and its geometry checks. The archive and electrical study keep the nominal dimensions. The die files omit electrical routing, doping masks and process corrections. They cannot be sent directly to a foundry.</p>
  </div>`
}

export function mount(el,spec,selectId){
  let d,coords,nominal,index,back,mode='cell',report,failed=false,busy=false
  el.innerHTML=controls()
  const find=s=>el.querySelector(s)
  const board=find('.rl-board'),address=find('[data-rl-index]'),slider=find('[data-rl-back]')
  const save=find('[data-rl="save"]'), verify=find('[data-rl="verify"]'),tabs=[...el.querySelectorAll('.rl-tabs button')]
  function draw(m){
    board.innerHTML=mode==='cell'?cellPlate(d,m):mode==='die'?diePlate(d,spec,coords,index):mode==='shunt'?shuntPlate():witnesses()
    board.dataset.view=mode
    find('.rl-index').hidden=mode!=='die'
    address.value=index
    let caption=captions[mode]
    if(mode==='cell'&&back!==unit(d))caption+=' The dashed circle marks the original outer edge.'
    if(mode==='die'){
      const [x,y]=coords[index]
      const source=v=>fmt(240*(.5+v/spec.width)-.5)
      caption='240 × 240 input center at column '+source(x)+', row '+source(y)+' (zero-based). '+caption
    }
    find('[data-rl-caption]').textContent=caption
  }
  function validate(){
    const panel=find('.rl-verify')
    verify.disabled=save.disabled=busy
    if(busy){panel.textContent='Reading the layout archive…';return}
    if(failed){
      panel.innerHTML=`The browser could not verify the package. <a href="${archiveURL}" download>Download the archive</a> and run verify.py with KLayout.`
      return
    }
    if(!report){
      panel.innerHTML=`<strong>Inside the archive</strong><p>One die and coordinate table per design, a metrology coupon, the S28 shunt witness, SVG plates, layer definitions, checksums and Python sources. <a href="${archiveURL}" download>Download the archive ↓</a></p>`
      return
    }
    const info=report.get(d.id)
    panel.innerHTML=`<strong>${report.size} arrays match · ${esc(d.id)} has ${nice(info.count)} sites</strong>
     <p>KLayout measured ${info.low}–${info.high} nm between the return and trench. The shifted return overlapped the trench in ${info.intersections} of ${info.angles} directions at the assumed shift and edge error. The outer trench leaves ${fmt(info.margin,3)} µm to the die edge.</p>
     <p class="rl-note">The browser checked die digests and all site positions. This verifies file consistency only.</p>`
  }
  function update(){
    const m=geometry(spec,d,coords.length,back)
    draw(m)
    find('.rl-range output').textContent=fmt(back)+' µm'
    find('[data-rl-chart]').innerHTML=curve(spec,d,coords.length,back,m)
    const label=back===unit(d)?'Nominal':plus(m.frac-nominal.frac)+' points'
    find('.rl-stats').innerHTML=`
      <div><span>Optical share</span><b>${fmt(m.frac,1)}%</b><small>${label}</small></div>
      <div><span>Trench gap</span><b>${fmt(m.gap)} µm</b><small>Before error</small></div>
      <div class="${m.remaining<=0?'rl-caution':''}"><span>${m.remaining<0?'Overlap':'Clearance'}</span><b>${fmt(Math.abs(m.remaining))} µm</b><small>After error</small></div>`
    find('[data-rl-risk]').textContent=(m.light<=0?'The optical window is closed. ':'')+
      'The vertical dashed line at '+fmt(unit(d))+' µm marks the nominal setback. Shading marks overlap after a 0.25 µm mask shift and 0.10 µm outward edge error. Overlap alone cannot establish an electrical short.'
  }
  function select(id){
    const next=spec.designs.find(v=>v.id===id)||spec.designs[0]
    if(next===d)return
    d=next
    find('[data-rl="shunt"]').hidden=d.id!=='S28'
    if(mode==='shunt' && d.id!=='S28'){
      mode='cell'
      tabs.forEach(tab=>tab.setAttribute('aria-pressed',String(tab.dataset.rl===mode)))
    }
    coords=addresses(spec,d)
    back=unit(d)
    nominal=geometry(spec,d,coords.length,back)
    slider.value=back
    index=(coords.length-1)/2
    address.max=coords.length-1
    find('[data-rl-design]').textContent=d.id
    save.textContent='Save '+d.id+'.gds ↓'
    update()
    validate()
  }
  for(const b of tabs)b.onclick=()=>{
    mode=b.dataset.rl
    tabs.forEach(tab=>tab.setAttribute('aria-pressed',String(tab===b)))
    draw(geometry(spec,d,coords.length,back))
  }
  slider.oninput=()=>{back=+slider.value;update()}
  address.oninput=()=>{index=+address.value;draw(nominal)}
  find('[data-rl="reset"]').onclick=()=>{slider.value=back=unit(d);update()}
  find('[data-rl="center"]').onclick=()=>{index=(coords.length-1)/2;draw(nominal)}
  board.onclick=e=>{
    if(mode!=='die')return
    const plate=board.querySelector('svg')
    const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(plate.getScreenCTM().inverse())
    const x=(point.x-originX)*spec.width/dieSize,y=(originY-point.y)*spec.width/dieSize
    if(Math.max(Math.abs(x),Math.abs(y))>spec.width/2)return
    let min=Infinity
    coords.forEach(([a,b],i)=>{
      const dist=(a-x)**2+(b-y)**2
      if(dist<min){min=dist;index=i}
    })
    draw(nominal)
  }
  async function readArchive(file){
    if(busy)return
    busy=true;failed=false;validate()
    try{
      const res=await fetch(archiveURL,{cache:'no-cache'})
      if(!res.ok)throw Error('Missing ZIP')
      const buffer=await res.arrayBuffer()
      report=await verifyArchive(buffer,spec)
      if(file){
        const link=document.createElement('a')
        const url=URL.createObjectURL(new Blob([members(buffer)(file)],{type:'application/octet-stream'}))
        link.href=url
        link.download=file
        link.click()
        setTimeout(()=>URL.revokeObjectURL(url),20000)
      }
    }catch(err){failed=true}
    finally{busy=false;validate()}
  }
  verify.onclick=()=>readArchive()
  save.onclick=()=>readArchive(d.id+'.gds')
  select(selectId)
  return {select}
}
