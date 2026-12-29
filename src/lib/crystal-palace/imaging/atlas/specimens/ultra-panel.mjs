import {bench1110,terminals1110} from './ultra-physics.mjs';
// This optional instrument panel never reads pixels or writes detector settings.
export function ultraPanel({host,spec,centerSite,download,labInputs}){
 const el=document.createElement('section'),dialog=document.createElement('dialog');
 el.id='u-panel';dialog.id='u-bench';
 el.innerHTML=`<style>
 body:has(#u-panel) aside{padding-block:10px;gap:10px}
 body:has(#u-panel) .presets button{min-height:29px;padding-block:4px;font-size:14px}
 body:has(#u-panel) .controls{gap:8px 16px}
 #u-panel{font-size:12px;border-top:1px solid var(--line);padding:8px 0 2px}
 #u-panel label{display:flex;justify-content:space-between;align-items:center;gap:4px}
 #u-panel select,#u-bench select{background:var(--paper);color:var(--ink);font:12px var(--mono);border:1px solid var(--line);padding:5px}
 #u-open{width:100%;background:var(--ink);color:var(--paper);font:15px var(--serif);min-height:34px;justify-content:space-between;padding:5px 10px}
 #u-status{display:block;padding:6px 0;font:11px var(--mono);color:var(--action)}
 #u-bench{width:min(930px,96vw);max-width:96vw;max-height:93dvh;padding:24px}
 #u-bench h2{font-size:30px}#u-bench h3{font:21px var(--serif);margin:0 0 8px}
 #u-bench p{font-size:14px;line-height:1.43;margin:10px 0}
 #u-bench .grid{display:grid;grid-template-columns:1fr 1fr;gap:28px}
 #u-bench .scope{border-block:1px solid var(--ink);font:13px/1.7 var(--mono);margin:14px 0 19px;padding:8px 0;color:var(--action)}
 #u-bench label{display:flex;gap:8px;align-items:center;justify-content:space-between;font-size:13px;margin:11px 0}
 #u-bench input{width:39%;flex:1;min-width:55px}
 #u-bench output{font:12px var(--mono);color:var(--action)}
 #u-bench table{font-size:13px;width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
 #u-bench td,#u-bench th{text-align:right;padding:7px 0;border-bottom:1px solid var(--line)}
 #u-bench td:first-child,#u-bench th:first-child{text-align:left}
 #u-bench .u-buttons{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0 0}
 #u-bench .u-buttons button{font-size:13px;border:1px solid var(--line)}
 #u-bench .u-buttons button:first-child{background:var(--ink);color:var(--paper)}
 #u-bench .small{padding:0;margin:0;color:var(--soft)}
 @media(max-width:888px){
 body:has(#u-panel) main{min-height:774px}
 body:has(#u-panel) .presets{display:grid;grid-template-columns:repeat(5,1fr)}
 body:has(#u-panel) .presets button{flex-direction:row;min-width:0;font:12px Arial;gap:4px}
 body:has(#u-panel) .presets b{font-size:9px}
 #u-panel{display:grid;grid-template-columns:1fr auto;gap:3px 8px}
 #u-status{grid-column:1/-1;grid-row:2;padding:0}
 #u-panel label{justify-content:flex-start}#u-open{font-size:13px}
 }
 @media(max-width:720px){#u-bench .grid{grid-template-columns:1fr;gap:16px}#u-bench{padding:15px}#u-bench h2{font-size:23px}}
 @media(max-width:480px){#u-panel select{width:115px;font-size:11px}#u-panel label{font-size:11px}#u-open{padding:4px 7px}body:has(#u-panel) .presets button{font-size:11px}}
 </style>
 <label>Bank <select id="u-bank" aria-label="Dense recording bank"></select></label>
 <output id="u-status" aria-live="polite"></output>
 <button id="u-open">Recording &amp; bending <span>↗</span></button>`;
 dialog.innerHTML=`<div class="row"><div><div class="small">NP1110 &nbsp; / &nbsp; 6,144 physical sites</div><h2>Recording &amp; bending</h2></div><button id="u-close" aria-label="Close calculations">×</button></div>
 <div class="scope" id="u-location"></div>
 <div class="grid"><section><h3>Recording window</h3>
 <label>384 outputs · 48 × 8 <select aria-label="Select recording bank" id="u-window"></select></label>
 <p>All 24 switch groups use the same bank for A and B. Changing the bank leaves the specimen in place. Indices start at zero.</p>
 <label>Input impedance <input id="u-load" type="range" min="5" max="100" value="27.2" step=".1"><output id="u-value"></output></label>
 <table><thead><tr><th>1 kHz</th><th>|Z|</th><th>Ratio</th><th>Loss*</th></tr></thead><tbody id="u-loss"></tbody></table>
 <p>*Resistive divider estimate. The ratio is |Z<sub>e</sub>| / |Z<sub>in</sub>|. Phase and lead resistance are unknown. Imec reports a PBS value. Ye uses test structures.</p>
 <h3 style="margin-top:18px">Saline noise</h3>
 <table><thead><tr><th>µV RMS</th><th>Site</th><th>Amp</th><th>Combined</th></tr></thead><tbody id="u-noise"></tbody></table>
 <p id="u-measured"></p></section>
 <section><h3>Contact surface</h3>
 <table id="u-area"></table>
 <p>Model area includes the raised wall and blind recess. Grain and porosity do not determine interface impedance. The first center is assumed at 182 µm from the apex.</p>
 <h3 style="margin-top:18px">Shank compliance</h3>
 <label>Transverse force <input type="range" id="u-force" min="0" max="2" step=".05" value="1"><output id="u-f"></output></label>
 <label>Young’s modulus <select id="u-E"><option>169</option><option>130</option></select> GPa</label>
 <table><thead><tr><th>Load</th><th>I (µm⁴)</th><th>N/m</th><th>Travel</th></tr></thead><tbody id="u-beam"></tbody></table>
 <p>Clamp the root. Apply the load at the shoulder, 9.825 mm away. Each row treats the same 70 × 24 µm section as uniform silicon. Crystal orientation is unknown.</p>
 <p>Small-deflection estimate in free space, δ = FL³ / (3EI). The 175 µm taper is unloaded. The manufacturer’s bow limit describes a different condition.</p>
 </section></div>
 <div class="u-buttons"><button id="u-go">View this bank</button><button id="u-csv">Terminal map ↓</button><button id="u-lab">Lab inputs ↓</button><button id="u-zero">Reset bench</button></div>`;
 host.append(el);document.body.append(dialog);
 const $=id=>document.getElementById('u-'+id),n=id=>+$(id).value;
 let current=-1;
 for(let b=0;b<16;b++)for(const id of ['bank','window'])$(id).add(new Option(b+' · rows '+48*b+'–'+(48*b+47),b));
 const row=(...a)=>'<tr>'+a.map(v=>'<td>'+v+'</td>').join('')+'</tr>';
 function refresh(){
  const r=bench1110(spec,current,n('bank'),n('load'),n('force'),n('E')),p=r.loading,noise=r.noiseUV;
  const state=r.channel===null?'Unselected':'CH '+r.channel;
  $('status').textContent=r.site+' · '+state+' · 384 / 6,144';
  $('location').textContent=r.site+'  /  '+r.terminal+'  /  row '+Math.floor(current/8)+' · col '+current%8+'  /  ('+r.centerUm.join(', ')+') µm  /  '+state;
  $('value').textContent=p.loadM.toFixed(1)+' MΩ';
  $('loss').innerHTML=[['imec HD',700,p.imec],['Ye Ultra',500,p.ye],['Ye 1.0',100,p.np1]].map(([label,z,v])=>row(label,z+' kΩ',v.ratioPct.toFixed(2)+'%',v.resistivePct.toFixed(2)+'%')).join('');
  $('area').innerHTML=row('Nominal footprint','25.00 µm²')+row('Projected mesh',r.projectedUm2.toFixed(3)+' µm²')+row('Wetted mesh',r.wetUm2.toFixed(3)+' µm²')+row('Electrochemically effective','Unknown');
  $('noise').innerHTML=row('Ye 1.0',2.7,5.4,noise.original.toFixed(2))+row('Ye Ultra','5.0',5.4,noise.ultra.toFixed(2));
  $('measured').innerHTML='Ye’s independent-noise model gives +'+noise.modelDelta.toFixed(2)+' µV. <b>Measured difference +0.26 µV</b> (95% CI 0.19–0.34, Fig. 1G). REF and GND share a Pt wire. Five 3 s spectra, 300 Hz–10 kHz. Imec lists 5.9 µV typical AP noise separately.';
  $('f').textContent=r.forceUN.toFixed(2)+' µN';
  $('beam').innerHTML=r.beam.map((a,i)=>row(i?'Across':'Normal',Math.round(a.Ium4).toLocaleString('en-US'),a.stiffnessNm.toFixed(4),a.deflectionUm.toFixed(2)+' µm')).join('');
 }
 for(const id of ['bank','window'])$(id).onchange=()=>{$('bank').value=$('window').value=$(id).value;refresh()};
 for(const id of ['load','force','E'])$(id).oninput=refresh;
 $('open').onclick=()=>{refresh();dialog.showModal()};$('close').onclick=()=>dialog.close();
 $('zero').onclick=()=>{$('load').value=27.2;$('force').value=1;$('E').value=169;refresh()};
 $('go').onclick=()=>{dialog.close();window.instrument.locate(n('bank')*384+current%384,'array')};
 $('csv').onclick=()=>download(new Blob([terminals1110(spec)],{type:'text/csv'}),'NP1110-terminals.csv');
 $('lab').onclick=()=>download(new Blob([JSON.stringify({...labInputs(spec),bench:bench1110(spec,current,n('bank'),n('load'),n('force'),n('E'))})],{type:'application/json'}),'NP1110-lab.json');
 return {update(i){if(current!==i){current=i;refresh()}},dispose(){dialog.remove();el.remove()}};
}
