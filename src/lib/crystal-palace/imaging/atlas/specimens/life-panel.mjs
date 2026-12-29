import {calculateLife} from './life-bench.mjs';
export function lifePanel(host,spec,{move,lab,select}){
  const site=lab.sites[0],half=spec.dimensions.activeLength/2;
  host.innerHTML=`<style>
    #extension .travel{display:grid;gap:5px}
    #extension .wireNote{color:var(--soft);font:13px/1.27 var(--serif);min-height:46px}
    #extension .benchLink{display:flex;width:100%;font:14px var(--serif);border-block:1px solid var(--line);color:var(--action);justify-content:space-between}
    .lifeBench{width:min(600px,94vw);padding:clamp(14px,3vw,25px)}
    .lifeBench table{width:100%;font:12px var(--mono);text-align:right;border-collapse:collapse;margin-top:10px}
    .lifeBench th,.lifeBench td{border-bottom:1px solid var(--line);padding:5px 2px;font-weight:400}
    .lifeBench th{color:var(--soft)}.lifeBench tr>*:first-child{text-align:left}
    .lifeBench summary{padding-block:12px 5px;color:var(--action);cursor:pointer}
    .lifeBench .inputs{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-block:16px 10px}
    .lifeBench .answer{font:13px/1.5 var(--mono);padding-block:8px}
    .lifeBench p{font-size:14px;line-height:1.36;margin-top:9px}
    body:has(.lifeBench) .sitebox{display:none}
    @media(max-width:888px){#extension .travel{grid-template-columns:1fr 1fr;gap:6px 20px}
      #extension .wireNote{min-height:0;font:12px/1.18 var(--serif)}
      #extension .benchLink{padding:3px;font-size:13px}
      #extension .travel label{grid-row:1}}
    @media(min-width:889px){body:has(.lifeBench) .presets button{font-size:15px}}
  </style>
  <div class="travel">
    <p class="wireNote" id="wireNote"></p>
    <label><span class="label">Along wire <output id="travelVal"></output></span><input type="range" id="travel" min="-${half}" max="${half}" step="1"></label>
    <label><span class="label">Axial rotation <output id="spinVal"></output></span><input type="range" id="spin" min="-180" max="180" value="0"></label>
    <button class="benchLink" id="benchLink">Site &amp; calculations <span>↗</span></button>
  </div>
  <dialog class="lifeBench" id="lifeBench" aria-label="Single wire calculations">
    <div class="row"><h2>One exposed wire</h2><button aria-label="Close calculations" id="benchClose">×</button></div>
    <p class="small" id="assignment"></p>
    <p id="areas"></p>
    <p><strong>Ideal bench model.</strong> Uniform current along the exposed length in an infinite, isotropic bath. A remote return sets zero potential at infinity. Distances are radial, measured from the midpoint of the axis.</p>
    <div class="inputs">
      <label><span class="label">Current <output id="iOut"></output></span><input type="range" min="1" max="50" id="benchI" value="10"></label>
      <label><span class="label">Bath <output id="sOut"></output></span><input type="range" min=".2" max="2" step=".1" id="benchS" value="1.5"></label>
    </div>
    <table><thead><tr><th>r · mm</th><th>Line · µV</th><th>Point · µV</th><th>Line / point</th></tr></thead><tbody id="wireRows"></tbody></table>
    <div id="benchOhm" class="answer"></div>
    <details><summary>Charge, interface and recording noise</summary>
      <p id="charge"></p><p>No measured impedance spectrum was found for this wire. This example assumes 0.20 F/m² in parallel with an area-specific resistance of 0.01 Ω m².</p>
      <table><thead><tr><th>Hz</th><th>Interface |Z| · Ω</th><th>Phase · °</th></tr></thead><tbody id="wireZ"></tbody></table>
      <p id="noise"></p>
    </details>
    <details><summary>Bending rigidity and assumptions</summary><p id="rigidity"></p>
      <p>Assume perfect bonding, small curvature and a common neutral axis. Use the sum of Eπ(D⁴ − d⁴)/64 for the concentric sections. The straight pose is unloaded. No shoulder stresses or polymer creep are predicted.</p></details>
    <p>Model estimates only. The example supplies no clinical operating limits.</p>
  </dialog>`;
  const get=k=>host.querySelector('#'+k);
  get('assignment').textContent=site.id+'  /  '+site.terminal+'  /  ['+site.center.join(', ')+'] µm  /  bench CH 0';
  function compute(){
    const v=calculateLife(spec,{currentUA:+get('benchI').value,mediumSm:+get('benchS').value});
    const {wall,mechanical:m,noiseUvRms:n,pulse:q,inputs:s}=v;
    get('areas').textContent='Broadside projection '+(wall.projectedUm2/1e6).toFixed(4)+' mm². Ideal wetted sidewall '+(wall.wetUm2/1e6).toFixed(5)+' mm². Effective area and hardware channel are unknown.';
    get('iOut').textContent=s.currentUA+' µA';get('sOut').textContent=s.mediumSm.toFixed(1)+' S/m';
    get('wireRows').innerHTML=v.rows.map(r=>'<tr><td>'+r.rMm+'</td><td>'+r.lineUv.toFixed(2)+'</td><td>'+r.pointUv.toFixed(2)+'</td><td>'+r.ratio.toFixed(5)+'</td></tr>').join('');
    get('benchOhm').textContent='10 mm feed '+v.coreOhm.toFixed(2)+' Ω   /   bath access ≈ '+v.accessOhm.toFixed(1)+' Ω';
    get('charge').textContent='Equal 100 µs phases with a 50 µs gap. '+q.positiveNc.toFixed(2)+' nC out, '+Math.abs(q.negativeNc).toFixed(2)+' nC back. Residual '+q.residualNc+' nC. The table shows the positive phase.';
    get('wireZ').innerHTML=v.illustrativeRC.impedance.map(z=>'<tr><td>'+z.hz+'</td><td>'+z.magOhm.toFixed(1)+'</td><td>'+z.phaseDeg.toFixed(2)+'</td></tr>').join('');
    get('noise').textContent='Separate open-circuit example, 300–3000 Hz at 293.15 K. Input noise in µV RMS from core '+n.core.toFixed(3)+', bath '+n.medium.toFixed(3)+', interface '+n.interface.toFixed(3)+' and a 5 nV/√Hz amplifier '+n.amplifier.toFixed(3)+'.';
    get('rigidity').textContent='Assumed Pt10Ir at 202 GPa and PTFE at 496 MPa give EI of '+(m.bareNm2*1e9).toFixed(3)+' bare and '+(m.coveredNm2*1e9).toFixed(3)+' covered, in 10⁻⁹ N m². The coating adds '+((m.ratio-1)*100).toFixed(2)+'%. The feed uses 2.45 × 10⁻⁷ Ω m over 10 mm independently of the crop.';
  }
  get('benchI').oninput=get('benchS').oninput=compute;compute();
  get('benchLink').onclick=()=>get('lifeBench').showModal();
  get('benchClose').onclick=()=>get('lifeBench').close();
  get('travel').oninput=e=>{
    const cx=+e.target.value;
    if(get('travel').dataset.change==='yes')select('contact');
    move({cx,cy:0});
  };
  get('spin').oninput=e=>move({spinX:+e.target.value});
  return {dispose(){get('lifeBench').close()},update({field,stage}){
    const x=Math.round(stage.cx),spin=stage.spinX||0;
    get('travel').value=x;get('travel').dataset.change=['section','full'].includes(field)?'yes':'no';
    get('travelVal').textContent=(x>0?'+':'')+x+' µm';
    get('spin').value=spin;get('spinVal').textContent=spin+'°';
    const region=spec.fields.find(f=>f.id===field);
    const actual=['section','full'].includes(field)?region:spec.fields.find(f=>f.id===(Math.abs(x+half)<4?'first':Math.abs(x-half)<4?'second':'contact'));
    get('wireNote').textContent=Math.abs(x)>half+4&&!['section','full'].includes(field)?'Insulated continuation. This part of the wire has no active surface.':actual.readout;
  }};
}
