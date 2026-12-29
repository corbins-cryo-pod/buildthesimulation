import {tracePrima,sectionPrima} from './prima-bench.mjs';

export function openPrima(s,index,source){
 const d=document.createElement('dialog'),site=s.sites[index],g=s.geometry;
 d.id='prima-bench';d.setAttribute('aria-label','Pixel bench');
 d.innerHTML=`<style>
 #prima-bench{width:min(95vw,740px);max-width:95vw;padding:clamp(14px,3vw,27px)}
 #prima-bench .lineup{display:flex;gap:12px;flex-wrap:wrap;padding:14px 0;border-block:1px solid var(--line);margin-top:14px}
 #prima-bench select,#prima-bench button{background:var(--paper);color:var(--ink);font:14px var(--mono);border:1px solid var(--line);padding:5px 9px}
 #prima-bench .lineup label{flex:auto;display:grid;gap:5px;font-size:13px}
 #prima-bench .caption{font:12px/1.6 var(--mono);color:var(--soft);margin:8px 0;letter-spacing:0}
 #prima-bench table{width:100%;border-collapse:collapse;font:clamp(10px,1.9vw,13px)/1.52 var(--mono);text-align:right}
 #prima-bench th,#prima-bench td{padding:4px 1px;border-bottom:1px solid var(--line)}
 #prima-bench th:first-child,#prima-bench td:first-child{text-align:left}
 #prima-bench output{color:var(--action)}
 #prima-bench svg{display:block;width:100%;height:auto;stroke:none;margin:8px 0}
 #prima-bench summary{cursor:pointer;margin-top:16px;color:var(--action)}
 #prima-bench small{display:block;font-size:13px;margin-top:9px}
 </style>
 <div class="row"><span class="small">PRIMA &nbsp; / &nbsp; Idealized bench</span><button id="pb-close">Close ×</button></div>
 <h2>${site.id} &nbsp;·&nbsp; Active disk</h2>
 <div class="caption">${site.terminal} → RET &nbsp; / &nbsp; xyz (${site.center.map(x=>x.toFixed(2)).join(', ')}) µm<br>
 Ø 28 µm &nbsp; / &nbsp; top ${site.areaUm2.toFixed(1)} µm² &nbsp; / &nbsp; wet ${site.wetAreaUm2.toFixed(1)} µm² &nbsp; / &nbsp; effective area unknown</div>
 <div class="lineup">
 <label>880 nm pulse · 5 ms<select id="pb-pattern"><option value="single">Selected pixel</option><option value="cluster">With neighbors</option><option value="dark">Dark</option></select></label>
 <label>Irradiance, mW/mm²<select id="pb-drive"><option>0.5</option><option selected>1</option><option>2</option><option>3</option></select></label>
 <label>Probe gap, µm<select id="pb-gap"><option>10</option><option>25</option><option selected>45</option><option>70</option><option>100</option></select></label>
 </div>
 <small>Only the 880 nm input drives the pixel. The probe measures potential above the selected disk in a homogeneous bath.</small>
 <div id="pb-results" aria-live="polite"></div>
 <details><summary>Pixel geometry and bench assumptions</summary>
 <p>Each pixel has two series diodes. The estimated sensitive fraction is ${(200*g.photosensitiveAreaPerDiodeUm2/g.pixelAreaUm2).toFixed(1)}% of one hexagon and ${(100*g.fractions.photo).toFixed(1)}% of the die. The 378 active faces share a continuous SIROF return of ${(g.returnAreaUm2/1e6).toFixed(3)} mm². No external leads.</p>
 <p>The model starts discharged. One rectangular pulse ends at 5 ms, followed by 95 ms in darkness. Positive current flows into a 0.152 S/m half-space. Terminal voltage is relative to the return metal. Probe potential is relative to infinity. Changing the gap moves only the probe.</p>
 <p>The shunt is 720 kΩ. The assumed interface capacitance is 60 F/m² of projected area. Electrode impedance spectra and routing resistance are unknown. This calculation cannot establish a clinical operating limit.</p>
 <p>A simply supported 100 µm strip of the rigid die would deflect ${(sectionPrima(s).deflectionM*1e9).toFixed(2)} nm under a 1 µN midpoint load at 130 GPa. The viewer applies no deformation.</p></details>`;
 document.body.append(d);d.showModal();
 const el=k=>d.querySelector('#pb-'+k);
 el('close').onclick=()=>d.close();
 const uri=URL.createObjectURL(new Blob([source,';const s=Atlas.loadSpecimen("BTSD-STUP-0004");onmessage=e=>{const row=Atlas.catalog.find(q=>q.id===s.id);postMessage(row.trace(s,e.data))}'],{type:'text/javascript'}));
 let w,run=0;
 function present(r){
  const f=(x,n=3)=>x.toFixed(n),a=r.history,rows=[a[1],a.findLast(q=>q.phase==='pulse'),a.find(q=>q.phase==='recovery'),a.at(-1)];
  const peak=Math.max(.1,...a.map(q=>Math.abs(q.currentUa))),y=q=>113-87*q/peak;
  const pts=a.map(q=>f(57+5.62*q.timeMs,2)+','+f(y(q.currentUa),2)).join(' ');
  el('results').innerHTML=`
  <div class="caption">${r.ids.length} addressed &nbsp; / &nbsp; peak probe ${f(r.peakMv)} mV &nbsp; / &nbsp; signed disk current (µA)</div>
  <svg viewBox="0 0 648 192" aria-label="Simulated current over 100 milliseconds" role="img">
   <rect x="57" width="28.1" y="12" height="144" fill="var(--ghost)"/>
   <path d="M57 11V156M57 113H619" stroke="var(--soft)" stroke-width="1"/>
   <g font-size="14" font-family="monospace" fill="var(--ink)">
    <text x="48" y="32" text-anchor="end">${f(peak,2)}</text><text x="48" y="118" text-anchor="end">0</text>
    ${[0,5,25,50,75,100].map(x=>'<text y="178" x="'+(57+x*5.62)+'" text-anchor="middle">'+x+'</text>').join('')}
    <text x="535" y="24">Time (ms)</text></g>
   <polyline points="${pts}" stroke="var(--action)" stroke-width="2.4" fill="none"/>
  </svg>
  <table><thead><tr><th>ms</th><th>Photo µA</th><th>Disk µA</th><th>V</th><th>Q nC</th><th>mV</th></tr></thead><tbody>
  ${rows.map((q,i)=>'<tr><td>'+['0+','5−','5+','100'][i]+'</td>'+[q.photoUa,q.currentUa,q.terminalV,q.storedNC,q.probeMv].map(x=>'<td>'+f(x)+'</td>').join('')+'</tr>').join('')}
  </tbody></table>
  <div class="caption">Charge (nC) &nbsp; pulse ${f(r.onNC)} · recovery ${f(r.recoveryNC)} · residual ${f(r.residualNC)}<br>
  Peak node imbalance ${f(r.maxKclA*1e12)} pA · net bath current ≤ ${r.maxPortA.toExponential(2)} A</div>
  <button id="pb-csv">Trace CSV ↓</button>`;
  el('csv').onclick=()=>{
   const a=document.createElement('a'),keys=Object.keys(r.history[0]);
   a.download=r.site+'-'+r.pattern+'-'+r.gapUm+'um.csv';a.href=URL.createObjectURL(new Blob([[keys.join(','),...r.history.map(t=>keys.map(k=>t[k]).join(','))].join('\n')],{type:'text/csv'}));
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  };
 }
 function solve(){
  el('drive').disabled=el('pattern').value==='dark';
  const cfg={index,pattern:el('pattern').value,irradiance:+el('drive').value,gap:+el('gap').value},job=++run;
  el('results').innerHTML='<p>Solving the 378-pixel network…</p>';
  if(w){w.terminate();w=null}
  function local(){if(job===run)setTimeout(()=>{if(job===run)present(tracePrima(s,cfg))},10)}
  try{w=new Worker(uri);w.onmessage=e=>{if(job===run)present(e.data)};w.onerror=e=>{e.preventDefault();local()};w.postMessage(cfg)}
  catch{local()}
 }
 for(const t of d.querySelectorAll('select'))t.onchange=solve;
 d.onclose=()=>{run++;w?.terminate();URL.revokeObjectURL(uri);d.remove()};
 solve();
}
