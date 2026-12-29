import {solve,section,faces} from './sensight-bench.mjs';
// Separate from the instrument fields. Site selection uses the same controls.
export function leadBench(dialog,spec,selected,choose){
 dialog.innerHTML=`<style>
 #accessory{width:640px;max-width:94vw;padding:20px}#accessory h2{font-size:26px;margin:4px 0 10px}
 #accessory .row{gap:14px}#accessory button{font:13px var(--mono);border:1px solid var(--line)}
 #accessory p{font:14px/1.4 var(--serif);margin:8px 0}
 #accessory select{font:14px var(--mono);background:var(--paper);color:var(--ink);border:1px solid var(--line);padding:6px 10px}
 #accessory .read{font:12px/1.55 var(--mono);padding:10px 0;border-block:1px solid var(--line);margin:10px 0}
 #accessory .curve{width:100%;height:auto;display:block;stroke:none;color:var(--ink)}
 #accessory .legend{font:12px var(--mono);display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px}
 #accessory .em{color:var(--action);font-weight:700}#accessory label{font-size:13px;display:block;flex:1}
 #accessory output{color:var(--action);font:12px var(--mono)}
 </style>
 <div class="row"><div class="kicker">B33005 &nbsp; / &nbsp; Ideal bath · Simulated</div><button id="back">Return to stage</button></div>
 <h2>Potential around the lead</h2>
 <div class="row"><label>Inspect &nbsp;<select id="electrode">${spec.sites.map(t=>'<option value="'+t.index+'">'+t.id+'</option>').join('')}</select></label>
 <label><input id="trio" type="checkbox"> Share across a, b, c</label></div>
 <div class="read" id="summary"></div>
 <div class="legend"><b class="em" id="chosenLead"></b><span id="comparison"></span></div>
 <svg class="curve" viewBox="0 0 530 196" role="img" aria-label="Axial mean potential versus azimuth"></svg>
 <div class="row"><label>Current &nbsp;<output id="ampVal"></output><input type="range" id="amp" min=".1" max="2" step=".1" value="1"></label>
 <label>Read radius &nbsp;<output id="rhoVal"></output><input type="range" id="rho" min="1" max="5.5" step=".1" value="1.5"></label></div>
 <div class="read" id="flux"></div>
 <p>Each trace uses the same total current. The grounded cylinder at 6 mm returns all of it. Shown is the axial mean in a 20 mm bath at 0.2 S/m. Zero degrees faces the 1a–1b seam. Angles increase toward 1b.</p>
 <details><summary>Area, section and pulse assumptions</summary><p id="mechanics"></p>
 <p>Uniform flux over reconstructed faces, insulating ends and inactive surfaces. A 32-mode annular solution omits local edge crowding. The 100 Ω maximum applies to the lead conductor only. Interface impedance, amplifier noise and signal bandwidth remain unspecified. Pulse charge is arithmetic for an ideal pair of opposite rectangular phases, with no interface dynamics. No clinical limits are implied.</p></details>`;
 const el=id=>dialog.querySelector('#'+id);
 const plot=dialog.querySelector('.curve');
 const sec=section(spec);
 el('mechanics').textContent='A smooth ring gives '+sec.idealBandMm2.toFixed(3)+' mm². Wet and electrochemically effective areas are unknown. The filled circular envelope gives I = '+sec.analyticMm4.toFixed(4)+' mm⁴. For a homogeneous shell with half the diameter removed concentrically, EI falls by 6.25%. Real stiffness is unknown.';
 el('electrode').value=selected;
 function redraw(){
  const index=+el('electrode').value,site=spec.sites[index],ring=site.id.length===1;
  el('trio').disabled=ring;
  if(ring)el('trio').checked=false;
  const multi=el('trio').checked,ids=multi?['a','b','c'].map(k=>site.level+k):[site.id];
  const ref=ring?'1a':'0',amplitudeMa=+el('amp').value,radiusMm=+el('rho').value;
  const A=solve(spec,{ids,amplitudeMa,radiusMm}),B=solve(spec,{ids:[ref],amplitudeMa,radiusMm});
  const seq=A.curve.map(t=>t.mV),ext=Math.max(...seq,...B.curve.map(t=>t.mV));
  const height=Math.ceil(ext/4)*4;
  el('summary').innerHTML='<b>'+site.id+' · '+site.terminal+'</b> &nbsp; ['+site.center.map(x=>+x.toFixed(2)).join(', ')+'] µm<br>Mesh area '+faces(spec,index).area.toFixed(3)+' mm² &nbsp;·&nbsp; Mean |J| '+A.drive[0].averageMaPerMm2.toFixed(3)+' mA/mm²';
  el('chosenLead').textContent='— '+ids.join(' + ')+'   '+Math.min(...seq).toFixed(2)+'–'+Math.max(...seq).toFixed(2)+' mV';
  el('comparison').textContent='┄ '+(ring?'Segment ':'Ring ')+ref+'  /  mV';
  el('ampVal').textContent=amplitudeMa.toFixed(1)+' mA';
  el('rhoVal').textContent=radiusMm.toFixed(1)+' mm';
  let svg='';
  for(let i=0;i<=4;i++){
    const x=46+i*115,y=157-i*35;
    svg+='<path d="M46 '+y+'h460 M'+x+' 17v140" fill="none" stroke="var(--line)" stroke-width=".6"/><g font-size="13" font-family="monospace" fill="currentColor"><text x="38" y="'+(y+4)+'" text-anchor="end">'+i*height/4+'</text><text x="'+x+'" y="180" text-anchor="middle">'+i*90+'°</text></g>';
  }
  for(const m of [B,A])svg+='<polyline fill="none" stroke="'+(m===A?'var(--action)':'currentColor')+'" stroke-width="2.5" '+(m===A?'':'stroke-dasharray="6 4"')+' points="'+[...m.curve,m.curve[0]].map((v,i)=>[46+460*i/m.curve.length,157-140*v.mV/height].join(',')).join(' ')+'"/>';
  plot.innerHTML=svg;
  el('flux').textContent='Return '+A.returnMa.toFixed(3)+' mA  ·  |Balance| '+Math.abs(A.balanceMa).toExponential(1)+' mA  ·  60 µs phases ±'+A.phaseNc[0].toFixed(1)+' nC  ·  Residual 0 nC';
 }
 for(const k of ['trio','amp','rho'])el(k).oninput=redraw;
 el('electrode').onchange=()=>{choose(+el('electrode').value);redraw()};
 el('back').onclick=()=>dialog.close();
 redraw();dialog.showModal();
}
