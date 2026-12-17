// Re-score each pattern/frame before any averaging over pictures or gap.
export function compare(model,raw,task,floor=1,worstWeight=.5,stress=false){
 const gaps=stress?model.spec.gaps:model.spec.gaps.slice(0,3)
 const result=model.summary.map(d=>{
  const scores=gaps.map(D=>{
   const k=model.cases.findIndex(m=>m.D===D&&m.id===d.id)
   const m=model.cases[k]
   const weighted=(score,rms)=>score*(rms*rms+1)/(rms*rms+floor*floor)
   if(task==='grating'){
    const p=m.spectrum.flat(),r=m.rms.flat()
    return p.reduce((s,q,i)=>s+weighted(q,r[i]),0)/p.length
   }
   const start=k*2100,end=start+2100
   let total=0
   for(let j=start;j<end;j+=2)total+=weighted(raw[j],raw[j+1])
   return total/1050
  })
  const mean=scores.reduce((s,v)=>s+v,0)/scores.length,minimum=Math.min(...scores)
  return {id:d.id,mean,minimum,scores,combined:mean*(1-worstWeight)+worstWeight*minimum,pass:d.passed}
 })
 return result.sort((a,b)=>b.pass-a.pass||b.combined-a.combined)
}

export async function inspect(model,root){
 const res=await fetch(new URL('data/frame-scores.bin',import.meta.url))
 if(!res.ok)throw Error('Cannot load individual frame scores.')
 const raw=new Float32Array(await res.arrayBuffer())
 if(raw.length!==2100*model.cases.length)throw Error('Incomplete trial data.')
 root.innerHTML=`<div class="rd-controls rd-strip">
  <label>Stimulus <select id="rd-objective"><option value="grating">Gratings</option><option value="movie">14 videos</option></select></label>
  <label>Noise allowance <input type="range" id="rd-floor" min="0.25" max="3" step="0.01" value="1"/><output id="rd-sigma"></output></label>
  <label>Worst gap weight <input type="range" id="rd-weight" min="0" max="100" value="50"/><output id="rd-fraction"></output></label>
  <label><input type="checkbox" id="rd-stress"/>Include 70 µm</label>
  <div class="rd-options"><button id="rd-defaults">Reset</button></div>
 </div>
 <p id="rd-top"></p><div class="rd-table-wrap" tabindex="0"><table class="rd-table"><thead></thead><tbody></tbody></table></div>
 <p class="rd-caption">This comparison uses all seven arrays and the original linear camera. The two engineering screens are fixed at the three design spacings. A fourth gap adds a stress case to the score only. The browser reweights individual frame or grating scores at the chosen noise allowance.</p>`
 const $=id=>document.getElementById('rd-'+id)
 function draw(){
  const noise=+$('floor').value,w=+$('weight').value/100,stress=$('stress').checked
  const order=compare(model,raw,$('objective').value,noise,w,stress)
  $('sigma').textContent=noise.toFixed(2)+' mV'
  $('fraction').textContent=Math.round(w*100)+'%'
  const [a,b]=order
  $('top').innerHTML='<b>'+a.id+'</b> leads <b>'+b.id+'</b> by '+(a.combined-b.combined).toFixed(4)+'. The score gives '+Math.round(100-100*w)+'% weight to the average and '+Math.round(100*w)+'% to the weakest result.'
  root.querySelector('thead').innerHTML='<tr><th>Chip</th><th>Score</th><th>Average</th><th>Weakest</th><th>37 µm</th><th>47 µm</th><th>57 µm</th>'+(stress?'<th>70 µm</th>':'')+'<th>Screen</th></tr>'
  root.querySelector('tbody').innerHTML=order.map((v,i)=>'<tr aria-selected="'+(i===0)+'"><td>'+v.id+'</td>'+[v.combined,v.mean,v.minimum,...v.scores].map(x=>'<td>'+x.toFixed(4)+'</td>').join('')+'<td>'+(v.pass?'Pass':'Outside')+'</td></tr>').join('')
 }
 root.addEventListener('input',draw)
 $('defaults').onclick=()=>{$('objective').value='grating';$('floor').value=1;$('weight').value=50;$('stress').checked=false;draw()}
 draw()
}
