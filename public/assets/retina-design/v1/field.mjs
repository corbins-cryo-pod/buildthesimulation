import {paint} from './array.mjs'
const $=k=>document.getElementById('rd-'+k)
const num=(x,d=2)=>Number(x).toFixed(d)
const fmt=x=>Math.abs(x)<.001?'0':Math.abs(x)<.1?num(x,3):Math.abs(x)<10?num(x):num(x,1)
const url=k=>new URL('data/'+k,import.meta.url)
function table(...pairs){return '<dl class="rd-electrical">'+pairs.map(([name,val])=>'<div><dt>'+name+'</dt><dd>'+val+'</dd></div>').join('')+'</dl>'}
const cdata=['Debris','Inner nuclear','Inner plexiform','Ganglion cells','Nerve fibers','Vitreous']
const sigma=[.1,.025,1/11,1/34,1/34,1.5]
const colors=['#735b43','#835848','#26575d','#52485a','#40687c','#335568']
const layers=D=>[0,D,D+59.1,D+94.3,D+151,D+162.1,D+170]
const times=Array.from({length:402},(_,i)=>Math.min(i,i<99?i:i-1)/10)
function sectionBuffer(buf,m){
 const len=m.x*m.z,t=new Int16Array(buf)
 if(t.length!==3*len)throw Error('Incomplete field solution')
 const arrays=[0,1,2].map((c)=>Float32Array.from(t.subarray(c*len,(c+1)*len),z=>Math.sinh(z/1500)*(c?.01:.001)))
 return arrays
}
function makeSection(el,d,m,fields){
 const D=m.D,axis=layers(D),len=m.x*m.z
 const ctx=el.getContext('2d')
 const width=el.width,height=el.height
 const L=38,T=40,W=558,depth=D+170,scale=2.79,H=depth*scale,R=L+W
 const X=x=>L+(100+x)*scale,Y=z=>T+H-z*scale
 const plate=document.createElement('canvas')
 plate.width=m.x*2-1;plate.height=m.z
 const c=plate.getContext('2d'),im=c.createImageData(plate.width,plate.height)
 const val=new Float32Array(plate.width*plate.height), key=new Float32Array(201)
 const e=new Float32Array(len),s=new Float32Array(m.z)
 for(let i=0;i<len;i++)e[i]=Math.hypot(fields[1][i],fields[2][i])
 function layer(z){return Math.max(0,axis.findLastIndex(a=>a<=z&&a<depth))}
 for(let i=0;i<s.length;i++)s[i]=sigma[layer(i)]
 function sample(x,z,amps){
  if(Math.abs(x)>100||z<0||z>depth||z<d.h&&Math.abs(x)<d.r)return
  const j=Math.min(m.z-1,Math.round(z)),i=Math.min(m.x-1,Math.round(2*Math.abs(x)))+m.x*j
  return {v:fields[0][i]*amps,ex:(x<0?-1:1)*fields[1][i]*amps,ez:fields[2][i]*amps,
          e:e[i]*Math.abs(amps),j:e[i]*Math.abs(amps)*s[j]}
 }
 const label=(x,y,msg,color='#dedfdc',size=15,anchor='left')=>{
  ctx.textAlign=anchor;ctx.fillStyle=color;ctx.font=size+'px RDMono, monospace';ctx.fillText(msg,x,y)
 }
 function line(x,y,u,v,col,w=1){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()}
 function arrow(x,z,b){
  const norm=Math.hypot(b.ex,b.ez)
  if(norm<.008)return
  const size=4+Math.min(8,Math.log1p(norm)),vx=b.ex/norm,vy=-b.ez/norm
  const a=X(x)-vx*size*.48,l=Y(z)-vy*size*.48
  const q=a+vx*size,o=l+vy*size
  ctx.strokeStyle='rgba(250,245,215,.73)';ctx.lineWidth=1
  ctx.beginPath();ctx.moveTo(a,l);ctx.lineTo(q,o)
  ctx.lineTo(q-3.3*vx+2.3*vy,o-3.3*vy-2.3*vx)
  ctx.moveTo(q,o);ctx.lineTo(q-3.3*vx-2.3*vy,o-3.3*vy+2.3*vx);ctx.stroke()
 }
 const thermal=paint(Float32Array.from({length:201},(_,i)=>(i-100)/100),new Uint8ClampedArray(201*4),1)
 function draw(amps,mode,probe){
  const v=mode==='potential',j=mode==='density'
  const max=v?100:j?160:4000,k=v?.06:j?.02:.8
  const g=1/Math.asinh(max/k)
  let pos=0
  for(let row=m.z-1;row>=0;row--){
   for(let col=1-m.x;col<m.x;col++){
    const i=row*m.x+Math.abs(col)
    val[pos++]=Math.asinh((v?fields[0][i]*amps:e[i]*Math.abs(amps)*(j?s[row]:1))/k)*g
   }
  }
  paint(val,im.data,1);c.putImageData(im,0,0)
  ctx.fillStyle='#0a1820';ctx.fillRect(0,0,width,height)
  ctx.drawImage(plate,L,T,W,H)
  for(let i=0;i<6;i++){
   let start=Y(axis[i+1]),end=Y(axis[i])
   ctx.fillStyle=colors[i];ctx.fillRect(R+1,start,6,end-start)
   line(L,start,R,start,'#bee9e744')
   label(R+18,(end+start)*.5+5,cdata[i],'#ecf0db',16)
   if(end-start>52)label(R+18,(end+start)*.5+29,num(sigma[i],4)+' S/m','#a2bec8',14)
  }
  label(L,25,'AXIAL SECTION   /   µm','#acccd5')
  label(R,25,'Toward vitreous ↑','#d6e8e8',15,'right')
  for(let u=-100;u<=100;u+=50){line(X(u),Y(0)+5,X(u),Y(0)+12,'#9fbbc2');label(X(u),Y(0)+33,String(u),'#aecbd3',15,'center')}
  ctx.save();ctx.beginPath();ctx.rect(L,T,W,H);ctx.clip()
  if($('vectors').checked)for(let z=6;z<depth;z+=10)for(let x=-95;x<=95;x+=10){
   const b=sample(x,z,amps);if(b)arrow(x,z,b)
  }
  for(const s of [-1,1]){
   const x=X(s<0?-d.outer:d.inner)
   ctx.fillStyle='#6ccaf7';ctx.fillRect(x,Y(0)-5,scale*(d.outer-d.inner),5)
  }
  ctx.fillStyle='#272b29';ctx.fillRect(X(-d.r),Y(d.h),d.r*2*scale,d.h*scale)
  ctx.strokeStyle='#e3c684';ctx.lineWidth=1.7;ctx.strokeRect(X(-d.r),Y(d.h),d.r*2*scale,d.h*scale)
  ctx.fillStyle='#ffdf86';ctx.fillRect(X(-d.r),Y(d.h)-2,d.r*2*scale,4)
  const guide=sample(probe.x,probe.z,amps)
  if(guide){
   line(X(probe.x)-14,Y(probe.z),X(probe.x)+14,Y(probe.z),'#fff')
   line(X(probe.x),Y(probe.z)-14,X(probe.x),Y(probe.z)+14,'#fff')
   ctx.beginPath();ctx.arc(X(probe.x),Y(probe.z),8,0,2*Math.PI)
   ctx.strokeStyle='#fff';ctx.stroke()
  }
  ctx.restore()
  line(L,Y(0)+2,R,Y(0)+2,'#909990',2)
  label(32,Y(D)+6,String(D),'#ccdedb',14,'right')
  label(R+18,Y(0)+23,'z = 0  ·  silicon','#adbec5')
  const gy=height-44
  for(let i=0;i<201;i++){
   const q=(v?i:100+Math.round(i/2))*4
   ctx.fillStyle='rgb('+thermal[q]+','+thermal[q+1]+','+thermal[q+2]+')'
   ctx.fillRect(L+i*1.6,gy,2.2,11)
  }
  label(L,gy+31,v?'−100':'0','#cedbda')
  label(L+160,gy+31,v?'0':(j?'1.26':'40'),'#cedbda',14,'center')
  label(L+321,gy+31,(v?'+100 mV':j?'160 A/m²':'4000 V/m'),'#cedbda',14,'right')
  label(410,gy+11,'Inverse sinh scale','#afc5cd',15)
  label(410,gy+33,'Active tip','#f3cc71')
  label(554,gy+33,'Return','#6ccaf7')
  return guide
 }
 function lookup(e){
  const rect=el.getBoundingClientRect(),x=(e.clientX-rect.left)*width/rect.width,z=(e.clientY-rect.top)*height/rect.height
  return {x:Math.round((x-L)*2/scale)/2-100,z:Math.round((T+H-z)/scale)}
 }
 return {draw,lookup,sample}
}
function wave(tr,idx) {
 const canvas=$('wave'),ctx=canvas.getContext('2d')
 const X=t=>74+616*t/40
 ctx.clearRect(0,0,720,302)
 const skin=getComputedStyle($('lab'))
 const ink=skin.color,teal=skin.getPropertyValue('--rd-accent'),red=skin.getPropertyValue('--rd-red')
 ctx.fillStyle=teal;ctx.globalAlpha=.08;ctx.fillRect(74,28,X(9.8)-74,248);ctx.globalAlpha=1
 function rule(x,y,u,v){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=ink;ctx.lineWidth=1;ctx.stroke()
 }
 for(const [row,arr,unit,color] of [[0,tr.currentTrace,'Current in µA',teal],[1,tr.storedTrace,'Interface in mV',red]]){
  const ymax=Math.max(...arr),ymin=Math.min(...arr,0)
  const top=34+row*138,toY=v=>top+94*(1-(v-ymin)/(ymax-ymin||1))
  ctx.font='16px RDMono, monospace';ctx.fillStyle=ink
  ctx.textAlign='right';ctx.fillText(fmt(ymax),66,top+5);ctx.fillText(fmt(ymin),66,top+97)
  ctx.textAlign='left';ctx.fillText(unit,74,top-12)
  ctx.globalAlpha=.25;rule(74,toY(0),690,toY(0));ctx.globalAlpha=1
  ctx.beginPath();arr.forEach((v,i)=>ctx.lineTo(X(times[i]),toY(v)))
  ctx.strokeStyle=color;ctx.lineWidth=2.8;ctx.stroke()
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(X(times[idx]),toY(arr[idx]),5,0,Math.PI*2);ctx.fill()
 }
 ctx.fillStyle=ink;ctx.textAlign='center';for(const t of [0,9.8,20,30,40])ctx.fillText(t+' ms',X(t),292)
 ctx.globalAlpha=.6;rule(X(times[idx]),28,X(times[idx]),276);ctx.globalAlpha=1
}
function thermal(heat,level){
 const heatrows=heat.filter(r=>+r.level_mW_mm2===level&&+r.absorbed===+($('absorb').value))
 const x=heatrows.at(-1)
 $('heat').innerHTML=table(['Peak input',4*level+' mW'],['Time average',num(x.avg_power_mW)+' mW'],['Mean at equilibrium',num(x.mean_steady_K,3)+' K'],
 ['First flash end',num(heatrows[0].at_flash_end_K,3)+' K'],['After 3 s¹',num(heatrows[2].at_flash_end_K,3)+' K'],['After 100 s¹',num(x.at_flash_end_K,3)+' K'])+
 '<p>¹ Center temperature rise at the end of the last flash. This separate calculation spreads heat from an illuminated square into a homogeneous medium with retinal thermal properties. It omits the silicon heat spreader, perfusion, real ocular geometry and local hot spots. Absorption is a sensitivity setting. These values cannot establish safe exposure.</p>'
}
export function physics(model,extra,state){
 const el=$('physics')
 el.innerHTML=`<div class="rd-controls rd-strip">
 <label>Section <select id="rd-plotmode"><option value="potential">Potential</option><option value="field">Field magnitude</option><option value="density">Current density</option></select></label>
 <label>Flash <select id="rd-cycle"><option value="0">First</option><option value="1">Second</option><option value="2">18th</option></select></label>
 <label>Peak <select id="rd-bright"><option value="1">1 mW/mm²</option><option value="2" selected>2 mW/mm²</option><option value="3">3 mW/mm²</option></select></label>
 <label><input type="checkbox" id="rd-vectors" checked>Field vectors</label>
 <div class="rd-options"><button id="rd-animate">Play flash</button><button id="rd-on">Onset</button><button id="rd-off">Recovery</button><button id="rd-measure">At INL</button></div></div>
 <div class="rd-inspect">
 <figure class="rd-figure"><canvas id="rd-section" width="805" height="814" aria-label="Electric field with modeled layer depths, tissue above the array"></canvas><figcaption id="rd-point"></figcaption></figure>
 <div class="rd-profile">
 <h3 id="rd-phase"></h3><div class="rd-read" id="rd-live"></div>
 <input id="rd-flash" class="rd-flash" type="range" min="0" max="401" value="14" aria-label="Flash time" />
 <canvas class="rd-wave" id="rd-wave" width="720" height="302" aria-label="Current through the contact pair and stored interface voltage with time"></canvas>
 <div id="rd-doses"></div><p class="rd-caption">The axial drop is the mean extracellular difference from z = D to D + 70 µm, directly over the active center. The display shows an instantaneous solution. The arrows give direction. Color shows the selected quantity.</p>
 </div></div>
 <details class="rd-fold"><summary>How much heat could the light generate?</summary>
 <div class="rd-controls rd-strip"><label>Fraction absorbed <select id="rd-absorb"><option>0.25</option><option selected>0.50</option><option>0.75</option><option>1</option></select></label><i>Uniform white field on the full 2 × 2 mm chip</i></div>
 <div id="rd-heat"></div></details>
 <details class="rd-fold"><summary>How the field and circuit are solved</summary>
 <div class="rd-cols"><div><h3>Current path</h3><p>A silicon photodiode, shunt and two electrode capacitors drive a resistive load. The contacts have equal and opposite current. After 9.8 ms the light switches off and the interfaces discharge for 30.2 ms. The remaining voltage sets up the next flash.</p></div>
 <div><h3>Volume conductor</h3><p>Each geometry has an axisymmetric finite-volume solution of ∇·(σ∇φ) = 0. The shaft and substrate insulate the surrounding fluid. The active disk injects uniform current and the annular electrode draws it back. The field is E = −∇φ and current density J = σE. The idealized edges exaggerate local peaks.</p></div>
 <div><h3>What the video uses</h3><p>Each frame combines signed unit fields from every pixel. Neighboring current affects extracellular voltage. Each photodiode uses its own isolated load in the browser. The offline checks solve mutual loading and examine how neighboring shafts alter the result. <a href="#data">Review the checks</a>.</p></div></div></details>`
 let viewer,d,m,pack,epoch=0,probe={x:0,z:state.D},anim=0,seen=true
 const idx=()=>+$('flash').value
 function paintFrame(){
  if(!viewer)return
  const t=idx(),time=times[t],tr=pack[+$('bright').value-1][+$('cycle').value]
  const cur=tr.currentTrace[t]
  $('phase').textContent=d.id+'  /  '+(t<99?'Light on':'Recovery')+'  ·  '+num(time,1)+' ms'
  $('live').innerHTML='<span>'+fmt(1000*cur)+' nA</span><span>'+fmt(tr.storedTrace[t])+' mV stored</span><span>'+fmt(m.response*cur)+' mV axial</span>'
  const b=viewer.draw(cur,$('plotmode').value,probe)
  if(b)$('point').textContent='x '+probe.x+' · z '+probe.z+' µm     /    '+fmt(b.v)+' mV    /    '+fmt(b.e)+' V/m    /    '+fmt(b.j)+' A/m²'
  wave(tr,t)
 }
 function properties(){
  if(!viewer)return
  const tr=pack[+$('bright').value-1][+$('cycle').value]
  $('doses').innerHTML=table(['Charge per flash',num(tr.charge,3)+' nC'],['Densest contact',num(tr.density,3)+' mC/cm²'],['Axial drop',num(tr.onAxis)+' mV'],['Stored at 40 ms',num(tr.next)+' mV'],['Electrolyte',num(m.access,1)+' kΩ'],['Shunt',num(d.shunt/1000,3)+' MΩ'],['Tip capacitor',num(m.Ca)+' nF'],['Ring capacitor',num(m.Cr)+' nF'],['Mesh nodes',m.nodes.toLocaleString('en-US')])
  thermal(extra.heat,+$('bright').value)
  paintFrame()
 }
 function stop(){cancelAnimationFrame(anim);anim=0;$('animate').textContent='Play flash'}
 function set(i){$('flash').value=i;paintFrame()}
 function toggle(){
  if(anim)return stop()
  const start=performance.now()-idx()*18
  $('animate').textContent='Pause'
  const tick=now=>{
   set(Math.floor((now-start)/18)%402);anim=requestAnimationFrame(tick)
  }
  anim=requestAnimationFrame(tick)
 }
 new IntersectionObserver(e=>{if(!e[0].isIntersecting&&anim)stop()}).observe($('section'))
 $('animate').onclick=toggle
 $('on').onclick=()=>{stop();set(0)}
 $('off').onclick=()=>{stop();set(99)}
 $('measure').onclick=()=>{probe={x:0,z:state.D};paintFrame()}
 $('flash').oninput=()=>{stop();paintFrame()}
 $('wave').onclick=e=>{
  const r=e.currentTarget.getBoundingClientRect()
  const t=Math.round(Math.min(1,Math.max(0,((e.clientX-r.left)*720/r.width-74)/616))*400)
  stop();set(t+(t>=98?1:0))
 }
 $('section').onpointermove=$('section').onclick=e=>{
  if(!viewer)return
  const p=viewer.lookup(e)
  if(viewer.sample(p.x,p.z,1)){probe=p;paintFrame()}
 }
 $('cycle').onchange=$('bright').onchange=$('absorb').onchange=properties
 $('vectors').onchange=$('plotmode').onchange=paintFrame
 new MutationObserver(paintFrame).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
 async function update(){
  const stamp=++epoch;stop();viewer=null
  const base=state.id+'-'+state.D
  probe={x:0,z:state.D}
  $('phase').textContent='Reading the '+state.id+' field…'
  el.querySelector('.rd-inspect').style.opacity='.56'
  try{
   const [q,r]=await Promise.all(['-section.bin','-trace.json'].map(s=>fetch(url(base+s))))
   const [bin,tr]=await Promise.all([q.arrayBuffer(),r.json()])
   if(stamp!==epoch)return
   d=model.spec.designs.find(item=>item.id===state.id)
   m=model.cases.find(item=>item.id===state.id&&item.D===state.D)
   pack=tr
   viewer=makeSection($('section'),d,m,sectionBuffer(bin,m))
   properties()
   el.querySelector('.rd-inspect').style.opacity='1'
  }catch(err){if(stamp===epoch)$('phase').textContent='Unable to open this field. '+err}
 }
 return {update}
}
