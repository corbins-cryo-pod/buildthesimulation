const $=s=>document.getElementById('rd-'+s)
const svg=(t,h=270)=>'<svg class="rd-plot" viewBox="0 0 510 '+h+'" role="img">'+t+'</svg>'
const text=(x,y,t,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+t+'</text>'
const line=(a,b,c,d)=>'<line class="rd-line" x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'"/>'
const dot=(x,y,f,r,t)=>'<circle cx="'+x+'" cy="'+y+'" fill="'+f+'" r="'+r+'"><title>'+t+'</title></circle>'
const num=(x,n=3)=>(+x).toFixed(n)
const color={S28:'#1c9f95',P30:'#d0733a',P40:'#5288b6',P60:'#987abb',P20:'#9d8b40',F40:'#89948c',F100:'#ba5c74'}
export function ratings({spec,cases,summary},extra,state,select){
 const {media,labels,paired,tests,search}=extra
 const sort=$('sort'),scenes=$('scenelist')
 for(const [id,t] of Object.entries(labels))scenes.append(new Option(t,id))
 const drives=[...extra.drives].sort((a,b)=>b.score-a.score)
 $('inputs').innerHTML='<div class="rd-cols"><div><h3>A second experiment</h3><p>At a fixed 47 µm spacing we replayed all 14 videos with 2× contrast, keeping the original mean luminance of each frame before blur. Every score compares the output with the unmodified camera image.</p></div><div><h3>What it costs</h3><p>'+num(drives[0].clipFraction*100,1)+'% of the input samples ended up fully dark or fully bright. Subtle differences at those extremes disappear. Chip apertures may receive a different share of the light.</p></div><div><h3>Try it</h3><p>Select a row to compare the same implant with both settings at 47 µm. The replay uses your chosen scene. This test was added after examining the first results. It needs fresh scenes and a neural readout.</p></div></div><div class="rd-table-wrap"><table class="rd-table"><thead><tr><th>Compare encoders</th><th>Linear</th><th>2× contrast</th><th>Difference</th><th>Clips improved</th></tr></thead><tbody>'+drives.map(r=>'<tr data-id="'+r.id+'"><td><button aria-label="Try both camera settings on '+r.id+'">'+r.id+' ↗</button></td><td>'+num(r.raw)+'</td><td>'+num(r.score)+'</td><td>'+(r.score>=r.raw?'+':'')+num(r.score-r.raw)+'</td><td>'+r.wins+' / 14</td></tr>').join('')+'</tbody></table></div>'
 $('inputs').querySelectorAll('tr[data-id]').forEach(row=>row.onclick=()=>{
   $('scope').value='a';$('encoding').value='contrast';$('baseline').value=row.dataset.id
   $('light').value='2';$('blur').value='7.5'
   const changed=state.id!==row.dataset.id||state.D!==47
   select(row.dataset.id,47)
   if(!changed)$('encoding').dispatchEvent(new Event('change'))
   location.hash='bench'
 })
 const film=r=>scenes.value==='all'?r.movie:r.clips[scenes.value]
 const get=(id,D)=>media.find(m=>m.id===id&&m.D===D)
 function trends(){
  let s='<title>Mean video score at each base to retina distance</title>'
  const x=D=>52+(D-37)*13,y=z=>225-211*z/.50
  for(let i=0;i<=5;i++)s+=line(42,y(i*.1),490,y(i*.1))+text(34,y(i*.1)+4,num(i*.1,1),'end')
  s+=line(x(state.D),14,x(state.D),225)
  for(const D of spec.gaps)s+=text(x(D),244,D+' µm')
  for(const id of Object.keys(color)){
   const p=spec.gaps.map(D=>[x(D),y(get(id,D).movie)])
   const a=id===state.id
   s+='<g data-id="'+id+'"><polyline fill="none" stroke="'+color[id]+'" stroke-width="'+(a?4:2)+'" opacity="'+(a?1:.78)+'" points="'+p.map(t=>t.join(',')).join(' ')+'"/>'
   p.forEach(([xx,yy],i)=>s+=dot(xx,yy,color[id],a?5:3,id+' · '+spec.gaps[i]+' µm · '+num(get(id,spec.gaps[i]).movie)))
   s+='</g>'
  }
  $('trends').innerHTML=svg(s,256)+'<div class="rd-legend">'+Object.keys(color).map(id=>'<span><i style="--dot:'+color[id]+'"></i>'+id+'</span>').join('')+'</div><p>Mean video score, all clips. The horizontal axis measures the distance from silicon to the inner nuclear layer. At 37 µm a 35 µm pillar ends only 2 µm below that layer. A strong, narrow field can leave gaps between neighboring outputs.</p>'
  $('trends').querySelectorAll('[data-id]').forEach(el=>el.onclick=()=>select(el.dataset.id))
 }
 function scatter(){
  let s='<title>Grating score versus pitch for all 307 search combinations</title>'
  const x=p=>52+(p-26)*9.45,y=z=>225-z*330
  for(let i=0;i<=6;i++)s+=line(40,y(i*.1),495,y(i*.1))+text(33,y(i*.1)+4,num(i*.1,1),'end')
  for(const p of [26,36,48,60,72])s+=text(x(p),244,p+' µm')
  for(const [p,z,pass,a,w,rs] of [...search].reverse())s+=dot(x(p),y(z),pass?'var(--rd-accent)':'#b88772',2.8,p+' µm pitch, '+a+' µm radius, '+w+' µm ring, '+rs+' kΩ · '+num(z))
  s+=dot(x(28),y(search[0][1]),'var(--rd-ink)',4,'S28')+text(x(28)+9,y(search[0][1])-7,'S28','start')
  $('search').innerHTML=svg(s,256)+'<div class="rd-legend"><span><i style="--dot:var(--rd-accent)"></i>232 passed</span><span><i style="--dot:#b88772"></i>75 outside screens</span></div><p>Each dot is one geometry and shunt combination. In the search table the S number groups designs by pitch. The search varied pitch, tip radius, ring width and shunt resistance. The ten highest scoring eligible layouts were tested again with a finer mesh. S28 has a 10 µm tip, a 2 µm ring and a 2.755 MΩ shunt.</p>'
 }
 function update(){
  const D=state.D
  const rows=summary.map(d=>{
   const q=get(d.id,D),t=cases.find(m=>m.id===d.id&&m.D===D)
   return {...d,movie:film(q),photo:q.photo,score:t.score,gain:t.gain,nfl:t.nfl}
  })
  rows.sort((a,b)=>b.movie-a.movie)
  const u=paired.find(q=>q.gap===D)
  const label=scenes.value==='all'?'14 videos':labels[scenes.value]
  $('winner').innerHTML='At '+D+' µm, <b>'+rows[0].id+'</b> scored '+num(rows[0].movie)+' on '+label+', followed by <b>'+rows[1].id+'</b> at '+num(rows[1].movie)+'. '+(scenes.value==='all'?'Their difference was '+num(u.mean_diff)+'. Resampling whole clips gives a 95% interval of '+num(u.lower)+' to '+num(u.upper)+'.':'These are results for one scene.')
  rows.sort((a,b)=>b[sort.value]-a[sort.value])
  const scale=sort.value==='n'?10301:sort.value==='gain'?Math.max(...rows.map(d=>d.gain)):1
  const names=['Chip','Pitch','Sites','Film','Photos','Grating','Signal','Across gaps','Charge¹','Carry¹']
  $('ranking').innerHTML='<div class="rd-table-wrap" tabindex="0"><table class="rd-table"><thead><tr>'+names.map((s,i)=>'<th>'+(i===0?'Chip &amp; relative bar':s)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(d=>{
   return '<tr data-id="'+d.id+'" aria-selected="'+(d.id===state.id)+'"><td><button aria-label="Inspect '+d.id+'">'+d.id+'</button><span class="rd-bar"><i style="width:'+Math.max(.4,d[sort.value]*100/scale)+'%"></i></span></td><td>'+d.pitch+' µm</td><td>'+d.n.toLocaleString('en-US')+'</td>'+[d.movie,d.photo,d.score].map(z=>'<td>'+num(z)+'</td>').join('')+'<td>'+num(d.gain,2)+' mV</td><td>'+num(d.robust)+'</td><td class="'+(d.flash_density>2?'rd-warn':'')+'">'+num(d.flash_density,2)+'</td><td class="'+(d.carry>.10?'rd-warn':'')+'">'+num(100*d.carry,1)+'%</td></tr>'
  }).join('')+'</tbody></table></div><p class="rd-caption">Bar shows '+sort.selectedOptions[0].text.toLowerCase()+'. Signal is the mean in-phase grating amplitude. ¹ Highest first-flash charge density (mC/cm²) and fraction of interface voltage left at the next frame, over gaps 37–57 µm.</p>'
  const wrap=$('ranking').firstElementChild
  wrap.querySelectorAll('tr[data-id]').forEach(r=>r.onclick=()=>select(r.dataset.id))
  trends()
 }
 sort.onchange=update
 scenes.onchange=()=>{sort.value='movie';update()}
 scatter()
 $('sensitivity').innerHTML='<div class="rd-cols"><div><h3>What earns a point?</h3><p>A score of 1 would mean perfect positive linear tracking with negligible uncertainty. Take squared positive correlation times output variance divided by that variance plus 1 mV². The 1 mV error allowance is an assumption. The metric ignores absolute brightness, favors large structures and measures neither recognition nor visual acuity.</p></div><div><h3>How S28 was chosen</h3><p>Average across 12 sinusoidal gratings at each of three spacings. Weight the mean and worst gap equally. Require first-flash density ≤2 mC/cm² at both contacts and ≤10% residual voltage. These filters are for design screening. They cannot establish clinical exposure limits. The 70 µm stress case and all real images were withheld from the search.</p></div><div><h3>What could reverse it?</h3><p>S28 scored 0.569 versus 0.564 for P30. With a modeled 5° incidence angle, pillar shadows reversed that order. A 32-scenario test also varied optical blur, dimensions, shunt and tissue conductivity on different frequencies. The table shows its range. Scenarios have no assigned probability in a patient population.</p></div></div><div class="rd-table-wrap"><table class="rd-table"><thead><tr><th>Chip</th><th>First out of 32</th><th>Low</th><th>Median</th><th>High</th><th>Passes</th></tr></thead><tbody>'+tests.map(r=>'<tr><td>'+r.id+'</td><td>'+r.first+'</td><td>'+num(r.low)+'</td><td>'+num(r.median)+'</td><td>'+num(r.high)+'</td><td>'+r.passed+'</td></tr>').join('')+'</tbody></table></div><p>The 14 short films each contribute 75 samples. The 36 photos were measured on their first flash. Clip resampling compares a fixed pair over 10,000 draws. It does not correct for choosing the top pair or uncertainty in optical alignment and the tissue model. The data tables are linked under <a href="#data">Evidence</a>.</p>'
 return {update}
}
