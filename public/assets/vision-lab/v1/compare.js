import {names} from './common/constants.js'
const conditions=['all','direct','network','sham']
const title={all:'Both inputs',direct:'Ganglion input',network:'Bipolar input',sham:'Zero drive'}
const colors=['#ffe19c','#8cd6ff','#7ee3be','#eea396']
const coord=c=>[c.sx??c.x,c.sy??c.y]
export function compareRoutes({graph,trial,cfg,z,id,show,close,dialog,select,url}){
 const box=document.createElement('div')
 const pulse=cfg.implant,cache={},entries=z.G.map(i=>({i,c:graph.cells[i],center:z.rows[i],events:{}}))
 let chosen=entries.find(a=>a.i===id),hits=[],count=0
 box.className='vl-comparison'
 box.innerHTML=`
 <p>Keep the pulse fixed. Remove its input at ganglion somas or bipolar terminals and recalculate all 1,448 output trains. The zero-drive trial keeps photoreceptors silent and uses the same voltage sample times.</p>
 <div class="vl-floatbar"><span role="status">Starting…</span><button data-save disabled>Export all axons ↓</button></div>
 <div class="vl-hscroll"><table><thead><tr><th>Applied drive</th><th>Spikes</th><th>Active axons</th><th>Peak count</th><th>Bounded cells</th></tr></thead><tbody></tbody></table></div>
 <div class="vl-floatbar"><select aria-label="Map position"><option value="soma">Ganglion somas</option><option value="input">Projected input centers</option></select>
 <select aria-label="Cell class"><option value="">All ganglion cells</option><option value="onG">ON midget</option><option value="offG">OFF midget</option><option value="onP">ON parasol</option><option value="offP">OFF parasol</option></select>
 <button data-max>Strongest output</button><button data-open>Follow this axon →</button></div>
 <canvas aria-label="Four simultaneous maps of spikes and the selected ganglion cell's four spike trains"></canvas>
 <div class="vl-floatbar"><label>Ganglion ID <input type="number" min="0" step="1"></label><button data-find>Find</button><b></b></div>
 <div class="vl-hscroll"><table><thead><tr><th>Selected axon</th><th>Spikes</th><th>First after onset</th><th>Final spike</th></tr></thead><tbody></tbody></table></div>
 <p class="vl-note"></p>
 <small>Counts cover 1.2 s. Each marker is one model axon. Coincident input centers can occlude one another. Responses need not add because the circuit has inhibition, refractoriness and a spike threshold. Direct axon activation and clinical percepts remain unresolved.</small>`
 show('Which axons respond?',box)
 const $=s=>box.querySelector(s),map=$('canvas'),ctx=map.getContext('2d',{willReadFrequently:true}),selected=$('input'),info=$('span'),pick=$('select'),filter=$('select+select')
 const row=values=>'<tr>'+values.map(x=>'<td>'+x+'</td>').join('')+'</tr>'
 const subset=()=>entries.filter(e=>!filter.value||e.c.type===filter.value)
 const project=e=>pick.value==='input'?[e.center.x,e.center.y]:coord(e.c)
 function paint(){
   if(!map.clientWidth)return
   const visible=subset(),W=map.clientWidth,D=Math.min(2,devicePixelRatio),cols=W<705?2:4,tw=W/cols,ht=tw*.68+36,top=ht*4/cols,h=top+153
   map.width=Math.round(W*D);map.height=Math.round(h*D);map.style.height=h+'px'
   ctx.setTransform(D,0,0,D,0,0);ctx.fillStyle='#071820';ctx.fillRect(0,0,W,h)
   const text=(x,y,t,color='#d2e2df',align='left',size=12)=>{ctx.font=size+'px Mono';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(t,x,y)}
   let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,peak=1,extent=80
   for(const e of entries){
     const [x,y]=project(e);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
     for(const a of Object.values(e.events)){peak=Math.max(peak,a.length);if(a.length)extent=Math.max(extent,a.at(-1)-pulse.at+5)}
   }
   const f=Math.min((tw-26)/(x1-x0),(ht-49)/(y1-y0))
   hits=[]
   for(let [k,condition]of conditions.entries()){
     const u=(k%cols)*tw,v=Math.floor(k/cols)*ht,color=colors[k]
     text(u+tw/2,v+21,title[condition],color,'center',tw<160?10:12)
     const center=e=>{const [x,y]=project(e);return [u+tw*.5+(x-(x1+x0)/2)*f,v+ht*.5+7+(y-(y1+y0)/2)*f*(pick.value==='soma'?-1:1)]}
     const dot=(x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
     ctx.fillStyle='#28434c'
     for(const e of visible){const [x,y]=center(e);dot(x,y,Math.max(.7,Math.min(1.8,f*2)));hits.push([x,y,e])}
     ctx.fillStyle=color
     for(const e of visible){
       const n=e.events[condition]?.length
       if(n){ctx.globalAlpha=.48+.52*Math.sqrt(n/peak);dot(...center(e),1+Math.sqrt(n/peak)*2.2)}
     }
     ctx.globalAlpha=1
     const [x,y]=center(chosen)
     ctx.strokeStyle='#fff';ctx.beginPath();ctx.arc(x,y,6,0,7);ctx.stroke()
     const t=top+36+k*24,ax=tw<165?93:124,dw=W-ax-14
     text(10,t+3,title[condition],color,'left',tw<165?9:11)
     ctx.fillStyle='#16313b';ctx.fillRect(ax,t-9,dw,18)
     ctx.fillStyle=color
     for(let a of chosen.events[condition]||[])ctx.fillRect(ax+dw*(a-pulse.at)/extent,t-9,1.6,18)
   }
   text(10,top+9,'#'+chosen.i+'   0–'+Math.ceil(extent)+' ms after onset')
   text(12,h-12,'Dot size   1–'+peak+' spikes', '#afc7cb','left',11)
   $('b').textContent=names[chosen.c.type]+' #'+chosen.i
   box.querySelectorAll('tbody')[1].innerHTML=conditions.map(k=>{
    const e=chosen.events[k],ms=t=>t===undefined?'—':(t-pulse.at).toFixed(3)+' ms'
    return row([title[k],e?e.length:'…',ms(e?.[0]),ms(e?.at(-1))])
   }).join('')
 }
 function summarize(){
   const rows=[]
   for(let k of conditions){
     const q=cache[k]
     if(!q)continue
     const list=q.events
     rows.push(row([title[k],list.reduce((s,b)=>s+b.length,0).toLocaleString(),list.filter(b=>b.length).length,Math.max(...list.map(b=>b.length)),q.stats.implant.limited]))
   }
   $('tbody').innerHTML=rows.join('')
   if(count===4){
     let any=0,onlyCombined=0,off=0,nonadd=0
     for(const e of entries){
       const [a,b,c,d]=conditions.map(k=>e.events[k].length)
       if(a!==d)any++
       if(a>d&&b===d&&c===d)onlyCombined++
       if(a===d&&(b>d||c>d))off++
       if(a-d!==b+c-2*d)nonadd++
     }
     const tested=entries.every(e=>{
       const q=e.events[pulse.pathway||'all'],r=trial.spikes[e.i]
       return q.length===r.length&&q.every((t,k)=>t===r[k])
     })
     $('.vl-note').textContent='Both inputs changed the spike count of '+any+' axons versus zero drive. '+onlyCombined+' responded only when both populations received drive. '+off+' lost a response seen with one input alone. Counts failed to add linearly in '+nonadd+' axons. '+(tested?'The matching trial reproduced every original spike time.':'The matching trial differed from the original. Interpret this comparison with caution.')
     $('[data-save]').disabled=false
   }
 }
 const use=e=>{if(!e)return;chosen=e;selected.value=e.i;paint()}
 const find=()=>{const e=entries.find(a=>a.i===+selected.value);if(e){filter.value='';use(e)}else $('b').textContent='Enter a modeled ganglion cell ID.'}
 selected.onkeydown=e=>{if(e.key==='Enter')find()}
 $('[data-find]').onclick=find
 pick.onchange=paint
 filter.onchange=()=>use(subset()[0])
 map.onclick=e=>{
   let best=14,next
   for(let [x,y,item]of hits){
     const d=Math.hypot(x-e.offsetX,y-e.offsetY)
     if(d<best){next=item;best=d}
   }
   use(next)
 }
 $('[data-max]').onclick=()=>use(subset().sort((a,b)=>(b.events.all?.length||0)-(a.events.all?.length||0))[0])
 $('[data-open]').onclick=()=>{close();select(chosen.i)}
 $('[data-save]').onclick=()=>{
   const cols=['id','class','soma_x_um','soma_y_um','input_x_um','input_y_um','condition','spike_count','spikes_ms_after_onset','device','model','onset_ms','guard_mV']
   const lines=entries.flatMap(e=>conditions.map(k=>[e.i,e.c.type,...coord(e.c),e.center.x,e.center.y,k,e.events[k].length,Array.from(e.events[k],v=>v-pulse.at).join(' '),pulse.mode,pulse.model,pulse.at,pulse.bound].join(',')))
   const a=document.createElement('a');a.download='Retinal-axon-responses-'+pulse.mode+'.csv'
   a.href=URL.createObjectURL(new Blob([[cols.join(','),...lines].join('\n')],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
 }
 use(chosen)
 const obs=new ResizeObserver(()=>paint());obs.observe(box)
 const worker=new Worker(url('phys/routes-worker.js'))
 dialog.addEventListener('close',()=>{worker.terminate();obs.disconnect()},{once:true})
 worker.onmessage=({data:q})=>{
   if(q.error){info.textContent=q.error;worker.terminate();return}
   cache[q.route]=q;count++
   entries.forEach((e,j)=>e.events[q.route]=q.events[j])
   info.textContent=count===4?'Four matched trials · 1,448 axons':'Solved '+count+' of four trials…'
   summarize();paint()
   if(count===4)worker.terminate()
 }
 worker.onerror=()=>{info.textContent='Comparison worker failed. Please retry.'}
 const {dt=1,mode,surround,inhibition}=cfg
 worker.postMessage({g:graph,pulse,settings:{dt,mode,surround,inhibition},ids:z.G})
}
