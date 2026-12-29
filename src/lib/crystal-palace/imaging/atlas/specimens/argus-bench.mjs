import {flux,pulse,spread,mechanics,bentSpecimen} from './argus-physics.mjs';
// This panel is outside the scanner and never paints to a detector canvas.
export function argusBench({spec:s,state,position,showPose}){
  const bar=document.createElement('div'),dialog=document.createElement('dialog');
  bar.className='argus-tools';
  bar.innerHTML='<button id="argus-launch">Current &amp; gap</button><button id="curve">Curve · 3D</button>';
  dialog.id='argus-bench';
  dialog.innerHTML=`<style>
  .argus-tools{display:flex;gap:6px;justify-content:space-between;order:4}
  .argus-tools button,#argus-bench button{font:12px var(--mono);border:1px solid var(--line);padding:6px 8px;min-height:30px}
  .argus-tools button:first-child{background:var(--ink);color:var(--paper);flex:auto}
  #argus-bench{width:min(680px,96vw);max-width:96vw;padding:clamp(13px,3.2vw,27px)}
  #argus-bench .small{margin:14px 0 5px;color:var(--action)}
  #argus-bench .row{gap:8px;flex-wrap:wrap}#argus-bench table{width:100%;border-collapse:collapse;font:12px var(--mono)}
  #argus-bench td,#argus-bench th{text-align:right;border-bottom:1px solid var(--line);padding:7px 2px}
  #argus-bench td:first-child,#argus-bench th:first-child{text-align:left}
  #argus-bench p{margin:8px 0 12px;font-size:15px}#argus-bench select{background:var(--paper);color:var(--ink);padding:4px;font:14px var(--mono)}
  #argus-bench svg{display:block;width:100%;height:auto;stroke:none;overflow:visible;margin-block:5px}
  #argus-bench label{font:13px var(--mono)}#argus-bench output{color:var(--action)}
  @media(max-width:888px){.argus-tools{width:100%;gap:9px}.argus-tools button{flex:1;min-height:25px;padding:4px}#argus-bench table{font-size:11px}}
  </style>
  <div class="row"><h2>Argus II &nbsp; / &nbsp; Bench</h2><button id="exit">Close ×</button></div>
  <div class="small">01 &nbsp; Contact &amp; terminal</div>
  <div class="row"><select id="which" aria-label="Selected contact"></select><label><input type="checkbox" id="mask"> Disable in test mask</label><button id="findSite">Inspect disk ↗</button></div>
  <p id="read"></p>
  <div class="small">02 &nbsp; Normal current density · flat array</div>
  <div class="row"><label for="gap">Disk to plane &nbsp; <output id="gapVal"></output></label><span>50 µA &nbsp; / &nbsp; 0.45 ms per phase</span></div>
  <input id="gap" type="range" min="50" max="500" step="10" value="100">
  <svg id="plot" viewBox="0 0 510 137" role="img" aria-label="Normalized normal current density versus radial distance in micrometres"></svg>
  <table><thead><tr><th>Site</th><th>Peak A/m²</th><th>At 525 µm</th><th>In window</th></tr></thead><tbody id="metrics"></tbody></table>
  <p>Each row drives one disk alone. The normalized profile is identical at the center and edge in an infinite medium. The last column counts current through the 5.25 × 3.15 mm observation window.</p>
  <div class="small">03 &nbsp; Imposed cylindrical pose</div>
  <div class="row"><label for="rad">Radius &nbsp; <output id="radVal"></output></label><button id="showBend">Inspect curve ↗</button></div>
  <input id="rad" type="range" min="10" max="16" step="1" value="12">
  <p id="shape"></p>
  <details><summary>Boundary conditions and limits</summary>
  <p>Ideal current source, uniform flux over the projected disk, insulated surroundings, homogeneous conducting half-space and remote case return at infinity. Outside the window the plane remains conductive. Neither layer impedance nor electrode roughness enters this estimate.</p>
  <p>Zero interphase delay, cathodic first, 20 Hz for 250 ms. The amplitude is synthetic. The study used twice each threshold. All sixty disks remain present. The FDA example has 55 enabled. Subject maps are unknown.</p>
  <p>Pose bends the nominal disk plane without stretching its arc. The plane above the central tangent stays fixed. The curved model is a geometric sensitivity check. It does not change the flat electrical calculation or predict percept size.</p></details>`;
  document.querySelector('aside').append(bar);document.body.append(dialog);
  const $=id=>document.getElementById(id);
  for(const a of s.sites)$('which').add(new Option(a.id,a.index));
  const disabled=new Set();
  const radius=()=>1000*Number($('rad').value);
  const f=x=>x.toFixed(2);
  function shape(){
    const k=+$('which').value,m=mechanics(s,k,radius(),+$('gap').value);
    $('radVal').value=radius()/1000+' mm';
    $('shape').textContent=m.id+'  ·  '+f(m.angleDeg)+'° tilt  ·  '+f(m.carrierVerticalGapUm)+' µm vertical carrier clearance. The 525 µm arc spans a '+m.chordPitchUm.toFixed(3)+' µm chord. The field edge drops '+f(m.sagUm)+' µm.';
  }
  function update(){
    const k=+$('which').value,g=+$('gap').value,site=s.sites[k],off=[...disabled],q=pulse(s,k,off);
    $('mask').checked=disabled.has(site.terminal);
    $('read').textContent=site.terminal+'   /   ('+site.center.join(', ')+') µm   /   '+q.projectedMm2.toFixed(5)+' mm² projected. '+q.phasesNc.join(' and ')+' nC per phase. Residual '+q.residualNc+' nC over '+q.pulses+' pulses.';
    $('gapVal').value=g+' µm';
    $('metrics').innerHTML=[...new Set([24,0,k])].map(j=>{
      const b=spread(s,j,g,off);
      return '<tr><td>'+b.id+(k===j?' *':'')+'</td><td>'+f(b.peakAm2)+'</td><td>'+f(100*b.byPitch[2])+'%</td><td>'+f(100*b.windowFraction)+'%</td></tr>';
    }).join('');
    const a=s.dimensions.radius,peak=(1-g/Math.hypot(g,a))/(Math.PI*a*a),points=[];
    for(let i=0;i<=108;i++)points.push((34+i*4)+','+(107-96*(q.driveUa[1]?flux(s,k,g,1050*i/108,0,22)/peak:0)));
    $('plot').innerHTML='<path stroke="var(--line)" fill="none" d="M34 11H466M34 59H466M34 107H466M34 11V107M250 11V107M466 11V107"/><polyline fill="none" stroke="var(--action)" stroke-width="2.5" points="'+points.join(' ')+'"/><g fill="currentColor" font-family="monospace" font-size="12"><text x="4" y="15">1.0</text><text x="4" y="63">0.5</text><text x="18" y="111">0</text><text x="34" y="126">0</text><text x="231" y="126">525</text><text x="431" y="126">1050 µm</text><text x="321" y="28">'+site.id+' · Jz / peak</text></g>';
    shape();
  }
  $('argus-launch').onclick=()=>{$('which').value=state().chosen;update();dialog.showModal();dialog.scrollTop=0};
  $('exit').onclick=()=>dialog.close();
  $('which').onchange=()=>{position(+$('which').value);update()};
  $('findSite').onclick=()=>{dialog.close();position(+$('which').value,'contact')};
  $('mask').onchange=()=>{const key=s.sites[+$('which').value].terminal;if($('mask').checked)disabled.add(key);else disabled.delete(key);update()};
  $('gap').oninput=update;$('rad').oninput=shape;
  function curve(){showPose(bentSpecimen(s,radius()),'full',49,5)}
  $('showBend').onclick=()=>{dialog.close();curve()};
  $('curve').onclick=()=>state().pose?showPose(null,'full',15,0):curve();
  function reflect(){$('curve').textContent=state().pose?'Flatten · R'+state().pose/1000:'Curve · 3D'}
  window.addEventListener('atlas-site',reflect);
  return ()=>{window.removeEventListener('atlas-site',reflect);dialog.remove();bar.remove()};
}
