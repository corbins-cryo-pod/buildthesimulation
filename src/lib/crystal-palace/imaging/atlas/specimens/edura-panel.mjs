import {P,eis,readout,section} from './edura-physics.mjs';
import {labInputs} from '../schema.mjs';
// This extension only changes stage and bench inputs. The shared worker draws every frame.
export function attachEdura({spec,choose,select,schedule,download,getField,getChosen}){
 const strip=document.createElement('div'),dialog=document.createElement('dialog'),css=document.createElement('style');
 strip.id='edura-read';dialog.id='edura-bench';
 css.textContent=`
 #edura-read{border-top:1px solid var(--line);display:flex;align-items:center;gap:12px;padding:5px 17px;font:12px var(--mono)}
 #edura-read .info{flex:1;line-height:1.55}#edura-read button,#edura-bench .run{background:var(--ink);color:var(--paper);padding:6px 14px;font:13px Arial}
 #edura-read select,#edura-bench select{font:inherit;background:var(--paper);color:var(--ink);border:1px solid var(--line);padding:6px}
 #edura-bench{width:min(800px,96vw);max-width:96vw}
 #edura-bench h3{font:21px var(--serif);margin:22px 0 6px;border-top:1px solid var(--ink);padding-top:10px}
 #edura-bench table{border-collapse:collapse;width:100%;font:13px var(--mono);font-variant-numeric:tabular-nums}
 #edura-bench td,#edura-bench th{border-bottom:1px solid var(--line);text-align:right;padding:6px 3px}
 #edura-bench td:first-child,#edura-bench th:first-child{text-align:left}
 #edura-bench tr.picked{background:var(--ghost);color:var(--action)}
 #edura-bench .assist{font:13px/1.5 Arial;color:var(--soft);margin:9px 0}
 #edura-bench .tools{display:flex;flex-wrap:wrap;align-items:center;gap:9px;font:13px Arial;margin:12px 0}
 #edura-bench .scroll{overflow-x:auto}#edura-bench .values{font:14px/1.5 var(--mono)}
 @media(max-width:888px){#edura-read{padding:5px 9px;gap:6px;font-size:10px;flex-wrap:wrap}#edura-read .info{flex-basis:100%;line-height:1.2}#edura-read select{padding:4px}#edura-read button{font-size:11px;padding:4px 9px;margin-left:auto;min-height:26px}#edura-bench{padding:12px}#edura-bench table{font-size:11px}main:has(#edura-read){min-height:765px}}
 `;
 const options=spec.sites.map(a=>'<option value="'+a.index+'">'+a.id+' · '+a.terminal+'</option>').join('');
 strip.innerHTML='<span class="info"></span><select aria-label="Inspect feature">'+options+'<option value="F1">F1 · fluid</option></select><label>Pose <select aria-label="Kinematic pose"><option value="0">Relaxed</option><option value="20">+20%</option><option value="40">+40%</option><option value="45">+45%</option></select></label><button>Bench</button>';
 dialog.innerHTML=`<div class="row"><h2>Spinal strip · Bench</h2><button aria-label="Close bench">×</button></div>
 <p class="assist">Seven physical contacts and seven connected leads. One working site at a time, six floating. The counter and reference are external. F1 is fluid only.</p>
 <div class="tools"><select aria-label="Working site">${options}</select><span class="xyz"></span></div>
 <div class="scroll"><table><thead><tr><th>Site</th><th>Lead</th><th>Path mm</th><th>Ideal Ω</th><th>Drop mV</th></tr></thead><tbody class="paths"></tbody></table></div>
 <p class="assist">Relaxed geometry. Uniform uncracked Au strip at 24.4 nΩ m. Width, routes and connector order are inferred. Wire, joint, medium and interface drops are excluded.</p>
 <h3>Balanced biphasic pulse</h3>
 <div class="tools">Amplitude <input aria-label="Pulse amplitude" type="range" min="0" max="150" step="5" value="100"><output></output> · 200 µs per phase · 40 Hz</div>
 <div class="values"></div>
 <p class="assist">Cathodic first into an ideal Pt counter. A projected disk of 0.07069 mm² sets the denominator. Wetted and electrochemically effective areas are unknown. Only 100 µA represents the endurance waveform. No safety limit is predicted.</p>
 <h3>Measured path impedance</h3>
 <div class="tools"><select aria-label="EIS frequency">${eis.map(([f])=>'<option value="'+f+'">'+f+' Hz</option>').join('')}</select>Fig. 3A · representative electrode · graph estimates</div>
 <div class="scroll"><table><thead><tr><th>Strain</th><th>|Z| kΩ</th><th>Phase °</th><th>Real kΩ</th><th>Imag kΩ</th></tr></thead><tbody class="spectra"></tbody></table></div>
 <p class="assist">PBS pH 7.4 at room temperature, 7 mV AC at open circuit, SCE reference, Pt counter. Read uncertainty about ±0.5 kΩ and ±3°. The separate 28-site mean is 5.2 ± 0.8 kΩ at 1 kHz. The lead, electrolyte and interface cannot be uniquely separated. The paper attributes the reversible rise to the lead. No noise spectrum was measured here.</p>
 <h3>F1 · Section normal to flow</h3>
 <div class="scroll"><table><thead><tr><th>Pose</th><th>Film</th><th>Local</th><th>Roof</th><th>Width × gap</th><th>kPa*</th></tr></thead><tbody class="section"></tbody></table></div>
 <p class="assist">All dimensions in µm. Prescribed longitudinal stretch, equal transverse contraction and constant volume. This illustrative transform also moves the cropped attachments. No joint or collapse mechanics. *Calculated pressure drop per 1 µL/s, straight channel only, waterlike fluid, no slip. The catheter and inlet add losses.</p>
 <div class="tools"><button class="run">Save lab inputs ↓</button><span>Exports relaxed coordinates and component IDs.</span></div>`;
 document.head.append(css);document.body.append(dialog);document.querySelector('footer').before(strip);
 const [feature,pose]=strip.querySelectorAll('select'),[working,hz]=dialog.querySelectorAll('select');
 const amp=dialog.querySelector('input'),q=k=>dialog.querySelector(k),t=k=>strip.querySelector(k);
 let last,prev;
 hz.value='1000';
 function calc(){
  const id=+working.value,A=+amp.value,a=readout(spec,id,A);
  const tr=(columns,sel=false)=>'<tr class="'+(sel?'picked':'')+'">'+columns.map(v=>'<td>'+v+'</td>').join('')+'</tr>';
  q('.xyz').textContent='Relaxed xyz · '+a.center.map(v=>+v.toFixed(3)).join(', ')+' µm';
  q('.paths').innerHTML=spec.sites.map((b,i)=>{const v=readout(spec,i,A);return tr([b.id,b.terminal,(v.routeUm/1000).toFixed(3),v.idealLeadOhm.toFixed(2),v.idealLeadDropMV.toFixed(2)],id===i)}).join('');
  q('output').textContent=A+' µA';q('.values').textContent=a.site+'   '+a.cathodicNC+' / +'+a.anodicNC+' nC   ·   '+a.phaseUCcm2.toFixed(2)+' µC/cm² per phase   ·   '+a.residualNC+' nC residual';
  const row=eis.find(e=>e[0]===+hz.value);
  q('.spectra').innerHTML=['0%','45%','Recovered'].map((k,i)=>{const mag=row[i*2+1]/1000,phase=row[i*2+2],r=phase*Math.PI/180;return tr([k,mag.toFixed(1),phase,(mag*Math.cos(r)).toFixed(2),(mag*Math.sin(r)).toFixed(2)])}).join('');
  q('.section').innerHTML=[0,20,40,45].map(e=>{const c=section(e/100);return tr([e+'%',...['main','local','roof'].map(k=>c[k].toFixed(1)),c.width.toFixed(1)+' × '+c.clear.toFixed(1),c.kPaPerUlS.toFixed(2)],e===+pose.value)}).join('');
 }
 amp.oninput=hz.onchange=calc;
 working.onchange=()=>{choose(+working.value);select('contact');calc()};
 feature.onchange=()=>{if(feature.value==='F1')select('outlet');else{choose(+feature.value);select('contact')}};
 pose.onchange=()=>select(getField());
 t('button').onclick=()=>{working.value=getChosen();calc();dialog.showModal()};
 q('button').onclick=()=>dialog.close();
 q('.run').onclick=()=>download(new Blob([JSON.stringify(labInputs(spec),null,2)],{type:'application/json'}),spec.id+'-lab.json');
 const titles={section:'Au · passivation removed for this section · inferred fissures',trace:'T4 · Au under 20 µm PDMS · intact cover',outlet:'F1 · open mouth · no electrode',roof:'F1 · top at 0 focus · inner wall at −55',end:'F1 · transverse section · looking into lumen',full:'Spinal strip · reconstructed · cropped leads',group:'Caudal row · E3 / E4 / E6'};
 return {dispose(){strip.remove();css.remove();dialog.remove()},update({chosen,field,stage,focus}){
  const c=section(+pose.value/100),site=spec.sites[chosen],fluid=['end','roof','outlet'].includes(field);
  feature.value=fluid?'F1':chosen;
  if(last!==stage||prev!==chosen){
   stage.stretch=[c.t,c.L,c.t];
   stage.cx*=c.t;stage.cy*=c.L;stage.focus*=c.t;
   last=stage;prev=chosen;
  }
  const scale=c.t;
  const detail=site.id+' → '+site.terminal+'   ·   '+(field==='grain'?'inferred particle relief':'Pt–silicone')+'   ·   '+(P.diameter*scale).toFixed(1)+' × '+(P.diameter*c.L).toFixed(1)+' µm';
  t('.info').textContent=(titles[field]||detail)+(fluid?'   ·   '+c.width.toFixed(1)+' × '+c.clear.toFixed(1)+' µm':'')+(c.strain?'   ·   kinematic':'');
  if(field==='roof')t('.info').textContent='F1 · focus '+(stage.focus+.55*focus).toFixed(1)+' µm · exterior '+(P.extra*c.t).toFixed(1)+' / lumen '+c.clear.toFixed(1)+' µm';
  document.getElementById('distance').textContent=fluid?'F1 · fluid':site.id+' / '+site.terminal;
 }};
}
