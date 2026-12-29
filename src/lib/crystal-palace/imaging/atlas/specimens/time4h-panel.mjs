import {solve,bend} from './time4h-physics.mjs';
export function inspectTime({host,spec,centerSite:select}){
  const root=document.createElement('div');
  root.id='inspection';
  host.querySelector('.controls').before(root);
  document.body.classList.add('hasInspector');
  const p=spec.parameters;
  root.innerHTML=`<div class="pick"><select aria-label="Inspect terminal" id="terminal"></select>
  <span id="area"></span><button id="saline">Bench ↗</button></div><div class="point" id="point"></div>
  <dialog id="circuit"><div class="row"><h2>Saline bench</h2><button id="shut">Close</button></div>
  <p id="pair"></p><label>Phase amplitude &nbsp; <output id="amps"></output><input type="range" min="0" max="300" step="5" value="100" id="amp"></label>
  <table><tbody id="numbers"></tbody></table>
  <p>One active opening and one connected return. The opposite ground is open. The medium is a uniform 1.5 S/m half-space. Each row reports the first phase. A 100 µs gap and an equal, opposite phase follow.</p>
  <p>Separate 1 kHz measurements in PBS gave 5.7 kΩ at −9.8° for an active site and 0.5 kΩ at −1.1° for a return. The calculation excludes interfaces, leads and electronics.</p>
  <label>Neutral radius &nbsp; <output id="radius"></output><input type="range" id="bend" min="75" max="300" step="5" value="100"></label>
  <p id="strain"></p><p>Pure bending of the polyimide loop. The slider changes the calculation only. The displayed pose uses 100 µm. This model supplies no tissue response or operating limits.</p></dialog>`;
  const q=id=>root.querySelector('#'+id);
  for(const t of spec.terminals)q('terminal').add(new Option(t.id,t.id));
  let index=-1;
  function read(){
    const a=+q('amp').value,b=solve(spec,index,{currentUA:a}),r=+q('bend').value,e=bend(r,p);
    q('amps').textContent=a+' µA';
    q('radius').textContent=r+' µm';
    q('strain').textContent='Neutral plane '+e.neutralUm.toFixed(3)+' µm from the inner face. Outer strain '+(e.outer*100).toFixed(2)+'%. Clear gap '+e.freeUm.toFixed(2)+' µm.';
    q('pair').textContent=b.source+' → '+b.return+'  ·  1 of 14 active sites, 109 return openings. 20 µs per phase.';
    const rows=[['Area · active',b.activeUm2.toFixed(1)+' µm²'],['Area · return',(b.groundUm2*1e-6).toFixed(4)+' mm²'],['Mean J · active',b.activeA_m2.toFixed(1)+' A/m²'],['Mean J · return',b.groundA_m2.toFixed(2)+' A/m²'],['Return sum',b.returns.reduce((v,d)=>v+d.currentUA,0).toFixed(3)+' µA'],['Medium',b.mediumOhm.toFixed(1)+' Ω'],['Voltage drop',b.mediumMV.toFixed(2)+' mV'],['Charge per phase','±'+b.phaseNC[0].toFixed(2)+' nC'],['Residual charge',b.residualNC+' nC']];
    q('numbers').innerHTML=rows.map(([k,v])=>'<tr><td>'+k+'</td><td>'+v+'</td></tr>').join('');
  }
  q('terminal').onchange=()=>select(spec.sites.findIndex(s=>s.terminal===q('terminal').value));
  q('saline').onclick=()=>{read();q('circuit').showModal()};
  q('shut').onclick=()=>q('circuit').close();
  q('amp').oninput=q('bend').oninput=read;
  return {dispose(){root.remove();document.body.classList.remove('hasInspector')},update(i){
    if(index===i)return;
    index=i;const a=spec.sites[i];
    q('terminal').value=a.terminal;
    q('area').textContent=a.role==='drive'?'5,027 µm²':'0.548 mm²';
    q('point').textContent=a.center.map(n=>+n.toFixed(3)).join('  /  ')+' µm';
  }};
}
