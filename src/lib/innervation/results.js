const $=s=>document.querySelector('#inn '+s)
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2})
const tag=(x,y,t,anch='start',c='currentColor')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anch+'" fill="'+c+'">'+t+'</text>'
const line=(x,y,X,Y,c='currentColor',w=1)=>'<path d="M'+x+' '+y+'L'+X+' '+Y+'" stroke="'+c+'" stroke-width="'+w+'"/>'
const svg=(h,desc,b)=>'<svg viewBox="0 0 490 '+h+'" role="img" aria-label="'+desc+'">'+b+'</svg>'
const hues=['#344744','#6e9185','#c8bf92','#d8a768','#dc8252','#b63c28','#c83e6a','#795da8','#4d97e6','#02eafa']
export const names={D30:'30 µm port',D16:'16 µm port',D38:'38 µm port',basal:'30 µm · low support',wall:'Wall contact',flare:'Flared entry',slot:'Straight slot',narrow:'Narrow slot'}
const table=(head,items)=>'<table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+items.map(([active,...row])=>'<tr class="'+(active?'active':'')+'">'+row.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
export function csv(name,rows){
 const url=URL.createObjectURL(new Blob([rows.map(a=>a.join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function timeChart(s,seek){
 const {design:d,out}=s
 let b=''
 for(let i=0;i<=2;i++){
  const y=32+i*60
  b+='<g opacity=".24">'+line(49,y,474,y)+'</g>'+tag(40,y+4,['10k','5k','0'][i],'end')
 }
 for(let i=0;i<=90;i+=15)b+=tag(49+425*i/90,173,i,'middle')
 b+=tag(250,193,'Day','middle')
 let curve=(values,c)=>'<polyline points="'+values.map((v,i)=>(49+425*i/90).toFixed(1)+','+(152-120*v/10000).toFixed(1)).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="2.4"/>'
 const c=out?'#239d89':'#dc7646'
 b+=curve(d.alive,'currentColor')+curve(out?d.outlet:d.entered,c)
 b+=line(49,11,64,11,'currentColor',3)+tag(72,16,'Alive')+line(142,11,157,11,c,3)+tag(164,16,out?'Living with outlet crossing':'Parents through collector')
 b+='<line class="ib-cursor" stroke="currentColor" stroke-dasharray="3 3" x1="0" x2="0" y1="25" y2="152"/>'
 const root=$('.ib-results[data-side='+s.id+'] .ib-chart')
 root.innerHTML=svg(201,'Survival and access from day zero through day ninety',b)
 root.onclick=e=>{const rect=root.getBoundingClientRect();seek(Math.round(Math.max(0,Math.min(90,((e.clientX-rect.left)/rect.width*490-49)/425*90))))}
}
function mapPanel(s){
 const {design:d,out,data}=s,root=$('.ib-results[data-side='+s.id+']')
 const states=out?d.map.stage:d.states,dead=out?d.map.death:d.dead
 const labels=out?['Lost','Living','Outlet','Selective','With peer','Robust with peer']:data.in.status
 const w=out?200:160,h=states.length/w
 const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d')
 canvas.width=w;canvas.height=h
 let idx=s.c.well-1
 const draw=i=>{
  idx=Math.min(states.length-1,Math.max(0,i))
  const guide=Math.floor(idx/64)+1,lane=idx%8+1
  root.querySelector('.ib-well').textContent='Well '+(idx+1)+' · '+(out?'lane '+lane:'guide '+guide)+' · '+labels[states[idx]]+(dead[idx]<91?' on day '+dead[idx]:' at day 90')+(out&&d.map.exit[idx]<91?' · crossed day '+d.map.exit[idx]:'')
  states.forEach((v,j)=>{ctx.fillStyle=hues[v];ctx.fillRect(j%w,Math.floor(j/w),1,1)})
  const x=idx%w,y=Math.floor(idx/w)
  ctx.strokeStyle='#fff';ctx.lineWidth=.55;ctx.strokeRect(x-1,y-1,3,3)
 }
 draw(idx)
 canvas.onclick=e=>{const r=canvas.getBoundingClientRect();draw(Math.floor((e.clientY-r.top)/r.height*h)*w+Math.floor((e.clientX-r.left)/r.width*w))}
 canvas.onkeydown=e=>{let k={ArrowLeft:-1,ArrowRight:1,ArrowUp:-w,ArrowDown:w}[e.key];if(k){e.preventDefault();draw(idx+k)}}
 root.querySelector('.ib-key').innerHTML=labels.map((v,j)=>'<span><i style="background:'+hues[j]+'"></i>'+v+'</span>').join('')
 root.querySelector('.ib-export').onclick=()=>csv(s.key+'-wells',[['well','design','first_lost_day','status_day_90',...(out?['outlet_day','template_seed','lane']:['guide','admitted_parents_in_guide'])],...states.map((v,i)=>[i+1,s.key,dead[i]===91?'':dead[i],labels[v],...(out?[d.map.exit[i]===91?'':d.map.exit[i],d.map.seed[i],i%8+1]:[Math.floor(i/64)+1,d.host[Math.floor(i/64)]])])])
 root.querySelector('.ib-days').onclick=()=>csv(s.key+'-timeline',[['day','alive',out?'alive_through_outlet':'parents_entered'],...d.alive.map((v,i)=>[i,v,(out?d.outlet:d.entered)[i]])])
}
function signals(s){
 const {out,c}=s,root=$('.ib-signal[data-side='+s.id+']')
 let b='',note='',end=0
 if(c.death!=null){
  note='Well '+c.well+' was lost on day '+c.death+'. No day 90 test.'
 }else if(out){
  const p=c.pulse,cols=['currentColor','#1b9a83','#d5933e','#cc5847']
  end=(p.V[0].length-1)*p.dt
  for(let i=-80;i<=40;i+=40){
   const y=68-i*.94
   b+='<g opacity=".24">'+line(46,y,476,y)+'</g>'+tag(39,y+5,i,'end')
  }
  p.V.forEach((z,j)=>{
   b+='<polyline points="'+z.map((v,i)=>(46+430*i/(z.length-1)).toFixed(2)+','+(68-v*.94).toFixed(2)).join(' ')+'" fill="none" stroke="'+cols[j]+'" stroke-width="2"/>'
   b+=line(55+j*100,12,71+j*100,12,cols[j],3)+tag(77+j*100,17,['Soma','R1','R2','Outlet'][j])
  })
  note='Well '+c.well+' · '+p.current.toFixed(2)+' µA · '+(c.adjusted?'selective pass':'no selective setting passed')+'. '+(p.out==null?'No outlet spike.':'First outlet spike at '+p.out.toFixed(2)+' ms.')+' Vertical axis in mV.'
 }else{
  end=45
  for(let [i,arr] of [[0,[5]],[1,c.events.single],[2,[5,25]],[3,c.events.pair]]){
   let y=26+i*34
   b+='<g opacity=".23">'+line(46,y,476,y)+'</g>'+tag(40,y+5,i%2?'Cell':'In','end')
   for(let ms of arr){
    const x=46+430*ms/end
    b+=line(x,y-12,x,y+8,i%2?'#24987e':'#db743f',3)+tag(x+5,y-2,ms.toFixed(1))
   }
  }
  note='Well '+c.well+' · '+(c.host.assigned?'Assigned input. '+c.label+'.':'Direct probe test only. This well received no assigned host input.')+' The upper pair of rows tests one input. The lower pair tests two.'
 }
 if(end){
  for(let i=0;i<=5;i++)b+=tag(46+i*86,165,fmt(i*end/5),'middle')
  b+=tag(255,185,'Time (ms)','middle')+'<line class="ib-fast" stroke="currentColor" y1="22" y2="144" x1="46" x2="46" stroke-dasharray="2 2"/>'
 }
 root.querySelector('div').innerHTML=b?svg(194,out?'Voltage over time':'Input and output spike times',b):''
 root.querySelector('p').textContent=note
}
export function evidence(s,seek,choose){
 const {design:d,out,id,key}=s,root=$('.ib-compare[data-side='+id+']')
 const r=out?d.summary:d.fixed
 const list=out?[['Seeded',10000],['Living',r.alive],['Axon through outlet',r.outlet],['One selective setting',r.adjusted],['Also a living neighbor',r.peer],['Also robust to ±10%',r.robust_peer]]:
 [['Seeded',10240],['Living',r.alive],['Living near a host tip',r.viable],['Assumed input',r.transmit],['Copied both tests',r.paired],['Also contained',r.contained]]
 $('.ib-results[data-side='+id+'] .ib-funnel').innerHTML='<p>'+names[key]+' · one simulated array</p>'+list.map(([label,v])=>'<div><i style="width:'+v*100/list[0][1]+'%"></i><span>'+label+'</span><b>'+fmt(v)+'</b></div>').join('')
 const designKeys=out?['basal','D16','D30','D38']:['narrow','slot','flare','wall']
 const rows=designKeys.map(k=>{
  const p=s.data[id].designs[k],r=out?p.summary:p.means
  return [k===key,'<button data-change="'+k+'">'+names[k]+'</button>',...[r.alive,...(out?[r.adjusted,r.robust_peer]:[r.viable,r.transmit,r.paired])].map(fmt)]
 })
 root.querySelector('.ib-table').innerHTML=table(out?['Port','Alive','Selective','Robust + peer']:['Window','Alive','Near','Input','Both'],rows)
 root.querySelectorAll('[data-change]').forEach(b=>b.onclick=()=>choose(id,b.dataset.change))
 root.querySelector('.ib-sub').textContent=out?'Fixed array · '+fmt(r.paired_stable)+' cells passed at ±10% and had a second robustly addressable partner in a separate pulse trial. The 16 µm port led this screen. The small number of growth templates limits that ranking.':'Means over 256 draws · '+names[key]+' copied both tests in '+d.intervals.paired.join('–')+' receivers across the central 95% of draws. No copying receiver kept its axon out of the guide.'
 $('.ib-results[data-side='+id+'] .ib-note').textContent=out?
  'Of '+fmt(r.alive)+' survivors, '+(100*r.robust_peer/r.alive).toFixed(1)+'% passed the amplitude check with a living neighbor. Transmission into host tissue remains unknown.':
  fmt(r.admitted)+' host parents entered the bank. Of '+fmt(r.alive)+' living receivers, '+fmt(r.viable)+' were near an accessible tip. Copying an input does not show independent stimulation.'
 timeChart(s,seek);mapPanel(s);signals(s)
}
export function reference(data){
 const N=data.nerve
 $('#sectionplot').innerHTML='<svg viewBox="-1850 -1920 3700 3980" aria-label="Human nerve cross-section" role="group"><g transform="scale(1 -1)"><polygon points="'+N.outer.join(' ')+'" fill="#b48169" fill-opacity=".4" stroke="currentColor" stroke-width="13"/>'+N.fascicles.map((f,j)=>'<polygon data-id="'+j+'" tabindex="0" role="button" aria-label="Profile '+f.id+'" points="'+f.points.join(' ')+'" fill="#45756e" stroke="#152e2b" stroke-width="15"/><text x="'+f.center[0]+'" y="'+(-f.center[1]+38)+'" transform="scale(1 -1)" font-size="125" text-anchor="middle" fill="white" pointer-events="none">'+f.id+'</text>').join('')+'</g><path d="M-1500 1800h1000" stroke="currentColor" stroke-width="22"/><text x="-400" y="1850" font-size="130" fill="currentColor">1 mm</text></svg>'
 const nodes=document.querySelectorAll('#sectionplot [data-id]')
 const select=i=>{
  const f=N.fascicles[i]
  nodes.forEach((el,j)=>el.classList.toggle('current',i===j))
  $('#profile').textContent='Profile '+f.id+' of '+N.fascicles.length+' traced regions · approximately '+(f.area/1e6).toFixed(2)+' mm² within a '+(N.area/1e6).toFixed(2)+' mm² section. These estimates depend on the traced boundaries.'
 }
 nodes.forEach((el,j)=>{el.onclick=()=>select(j);el.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();select(j)}}})
 select(7)
 $('#density').innerHTML='<p>Adding receivers can put survival over 10,000. Host access and successful transfer still fall far short. Each row uses one source population, shared among parallel banks. Serial sections extend the same guides. Values are means across 32 draws per arrangement. Only the extended 4 × 3 case triples each parent’s branch attempts.</p>'+table(['Parallel × serial','Wells','Living','Near','Assumed inputs','Copied both'],data.in.scale.map(r=>[false,r.parallel+' × '+r.sections+(r.id.endsWith('extended')?' · 3× attempts':''),...[r.N,r.mean_alive,r.mean_viable,r.mean_transmit,r.mean_paired].map(fmt)]))
 let anim
 $('#pulse').onclick=()=>{
  cancelAnimationFrame(anim)
  let start=performance.now()
  const play=t=>{
   let r=Math.min(1,(t-start)/4200)
   for(const l of document.querySelectorAll('.ib-fast'))for(const prop of ['x1','x2'])l.setAttribute(prop,46+r*430)
   if(r<1)anim=requestAnimationFrame(play)
  }
  anim=requestAnimationFrame(play)
 }
}
