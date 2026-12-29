import {bounds,num,csvLine,download} from '../common.mjs'

// Displayed rates are piecewise constant in 20 ms bins. For an inhomogeneous
// Poisson process, E[adjacent pairs with interval >= d] equals the integral of
// λ(t) [P(no event before t+d | t) - P(no further event | t)] dt. Shorten
// the remaining interval at the observation boundary. The 1 ms midpoint rule
// gives fractional expected counts, without inventing an event realization.
function expectedIntervals(rates,edges){
  const mass=[0]
  for(const lambda of rates)mass.push(mass.at(-1)+lambda*.02)
  const duration=rates.length*20
  function cumulative(t){
    if(t>=duration)return mass.at(-1)
    const i=Math.floor(t/20)
    return mass[i]+rates[i]*(t-i*20)/1000
  }
  const tails=edges.map(delta=>{
    let sum=0
    for(let t=.5;t<duration-delta;t++){
      const lambda=rates[Math.floor(t/20)]/1000
      if(lambda===0)continue
      const from=cumulative(t)
      sum+=lambda*(Math.exp(from-cumulative(t+delta))-Math.exp(from-mass.at(-1)))
    }
    return sum
  })
  return tails.map((v,i)=>v-(tails[i+1]||0))
}

export function distribution(row,rates,mode){
  const interval=mode==='isi'
  const edges=Array.from({length:11},(_,i)=>10*i)
  const units=interval?'ms':'spikes/s'
  const groups=edges.map((lo,i)=>({lo,hi:edges[i+1],units,observed:[],model:0}))
  const index=value=>Math.min(Math.floor(value/10),10)
  if(interval){
    for(let j=1;j<row.spikes.length;j++){
      const t=row.spikes[j]
      groups[index(t-row.spikes[j-1])].observed.push(t)
    }
    expectedIntervals(rates,edges).forEach((v,i)=>groups[i].model=v)
  }else{
    for(let t=0;t<6900;t+=100){
      const count=bounds(row.spikes,t+100)-bounds(row.spikes,t)
      groups[index(count*10)].observed.push(t)
      let model=0
      for(let j=0;j<5;j++)model+=rates[t/20+j]
      groups[index(model/5)].model++
    }
  }
  return groups
}

function label(g){
  return (g.hi==null?'≥'+g.lo:g.lo+'–'+g.hi)+' '+g.units
}
function csv(row,groups,mode){
  let data=csvLine('unit','trial','metric','lower_inclusive','upper_exclusive','unit_of_measure','measured_count','model_count','event_end_or_window_start_ms')
  for(const g of groups)data+=csvLine(row.unit,row.number,mode,g.lo,g.hi,g.units,g.observed.length,g.model,g.observed.join(' '))
  return data
}

export function bindDistribution(el,btn,seek){
  let mode='isi',groups,selected=-1,index=-1,row,series
  el.innerHTML=`
    <div class="nr-pickers nr-edge-group">
      <label>Trial distribution<select name="distribution">
        <option value="isi">Interspike intervals · ms</option>
        <option value="rate">Firing rate · spikes/s</option>
      </select></label>
      ${btn('nextevent','Next match')}${btn('histcsv','Bin CSV')}
    </div>
    <div class="nr-stats">
      <section>
        <div class="nr-area nr-dist" data-dist="bars"></div>
        <div class="nr-binkey"><span>0</span><span>20</span><span>40</span><span>60</span><span>80</span><span>≥100</span></div>
        <div class="nr-legend"><span class="nr-green">Recorded</span><span class="nr-model">Model</span></div>
      </section>
      <section>
        <div class="nr-over" data-dist="title"></div>
        <p data-dist="method"></p>
        <output class="nr-hist-result" aria-live="polite"></output>
      </section>
    </div>`
  const $=s=>el.querySelector(s),bars=$('[data-dist="bars"]'),note=$('output'),next=$('[data-nr="nextevent"]')
  function info(g){
    return label(g)+' · '+g.observed.length+' measured · '+num(g.model,mode==='isi'?2:0)+' modeled'
  }
  function pick(i){
    const group=groups[i]
    if(!group)return
    index=i===selected&&group.observed.length?(index+1)%group.observed.length:0
    selected=i
    for(const b of bars.children)b.setAttribute('aria-pressed',String(+b.dataset.bin===i))
    next.disabled=group.observed.length<2
    let msg=info(group)
    if(group.observed.length){
      const t=group.observed[index]
      msg+=' · '+(index+1)+'/'+group.observed.length+' at '+num(t)+' ms'
      seek(t)
    }
    note.textContent=msg
  }
  function render(){
    groups=distribution(row,series.model,mode)
    index=selected=-1
    next.disabled=true
    const max=Math.max(1,...groups.flatMap(g=>[g.model,g.observed.length]))
    bars.innerHTML=groups.map((g,i)=>`<button type="button" data-bin="${i}" aria-pressed="false" aria-label="${info(g)}" title="${info(g)}">
      <i style="height:${100*g.observed.length/max}%"><small>${g.observed.length||''}</small></i>
      <i style="height:${100*g.model/max}%"></i>
    </button>`).join('')
    const isi=mode==='isi'
    $('[data-dist="title"]').textContent=isi?(row.spikes.length-1)+' observed intervals':'69 windows · 100 ms each'
    $('[data-dist="method"]').textContent=isi?
      'Bars count intervals in 10 ms bins. Model values are expected counts from the fitted Poisson process. It has no refractory limit and may predict too many short intervals.':
      'Bars count fixed 100 ms windows by recorded rate or mean fitted rate. Each bin spans 10 spikes/s. The final bin includes all higher rates.'
    note.textContent='Select a bin to seek to its first recorded '+(isi?'interval end.':'window start.')
  }
  $('select').onchange=e=>{mode=e.target.value;render()}
  bars.onclick=e=>{const b=e.target.closest('[data-bin]');if(b)pick(+b.dataset.bin)}
  next.onclick=()=>pick(selected)
  $('[data-nr="histcsv"]').onclick=()=>download(row.unit+'-'+row.number+'-'+mode+'.csv',csv(row,groups,mode),'text/csv')
  return (r,s)=>{row=r;series=s;render()}
}
