import {bench} from './n1-physics.mjs';
// Optional instrument tray. No pixel or worker receives bench state.
export function n1Bench(spec,api){
  const tray=document.createElement('div'),panel=document.createElement('dialog');
  const css=document.createElement('style');
  css.textContent=`
  #n1tray{display:flex;align-items:center;gap:11px;padding:4px 19px;border-bottom:1px solid var(--line);font:12px var(--mono)}
  #n1tray button{font:600 13px Arial;color:var(--action);padding:4px;min-height:29px}
  #n1tray small{font:14px var(--serif);color:var(--soft);margin-left:auto}
  #n1bench{width:620px;padding:20px}#n1bench [data-close]{font:20px Arial}
  #n1bench h3{font:21px var(--serif);margin:18px 0 5px}#n1bench p{font:14px/1.45 var(--serif);margin:6px 0 10px}
  #n1bench table{font:12px/1.55 var(--mono);border-collapse:collapse;width:100%;text-align:right}
  #n1bench td,#n1bench th{border-bottom:1px solid var(--line);padding:4px 1px}
  #n1bench table :is(td,th):first-child{text-align:left}
  #n1bench output{font:13px var(--mono);color:var(--action)}
  #n1bench button{font:13px Arial;padding:6px 9px;border:1px solid var(--line)}
  #n1bench .rail{height:8px;background:var(--ghost);margin:7px 0 9px}
  #n1bench .rail b{display:block;background:var(--action);height:100%}
  #n1bench .row{gap:6px;flex-wrap:wrap}
  @media(max-width:760px){#n1tray{padding:3px 10px;gap:5px;font-size:10px;justify-content:space-between}#n1tray small{display:none}#n1tray button{font-size:11px}#n1bench{padding:12px}}
  `;
  tray.id='n1tray';panel.id='n1bench';panel.setAttribute('aria-label','Ribbon and recording bench');
  tray.innerHTML='<button id="inspect">Site &amp; circuit</button><span></span><small>Paired marks indicate locations only.</small>';
  panel.innerHTML=`<div class="row"><h2>Recording position</h2><button data-close>Close ×</button></div>
  <output id="n1address"></output><p id="n1xyz"></p>
  <p>The paired marks locate a site on the ribbon. The IrOx footprint, wetted area and electrochemically effective area are unknown. No current flows through the marks.</p>
  <h3>Recording bench</h3>
  <p>One ideal source and a remote reference. Set input resistance in multiples of the series resistance Z₀. The medium, interface and lead contribute 0.20, 0.75 and 0.05 Z₀ in this synthetic example.</p>
  <label class="label" for="loadRatio">Input / Z₀ <output id="ratio"></output></label>
  <input type="range" id="loadRatio" min="-2" max="3" step=".05" value="1">
  <div class="rail"><b></b></div><table><thead><tr><th>Live sites</th><th>Threads</th><th>Selected</th><th>Vout / ΔV</th></tr></thead><tbody id="n1rows"></tbody></table>
  <div class="row" style="margin:10px 0"><button id="fault"></button><button id="map">Address map ↓</button></div>
  <p>Vout / ΔV = Rin / (Rin + Z₀). Disconnecting one thread opens 16 paths. This bench has no patient data, channel map or stimulation drive.</p>
  <h3>Film section</h3><p id="n1section"></p>
  <table><thead><tr><th>EI · N m²</th><th>Lower</th><th>Upper</th></tr></thead><tbody id="n1bounds"></tbody></table>
  <p>Local pure bending with a free neutral line. The bounds use 1–5 GPa for polymer and 60–180 GPa for a hypothetical conductor with 0–100% fill. These are sensitivity assumptions.</p>
  <label class="label" for="curve">Test bend radius <output id="radius"></output></label><input id="curve" type="range" min="2300" max="9200" step="100" value="4600">
  <p id="n1bend"></p>`;
  document.head.append(css);document.querySelector('header').after(tray);document.body.append(panel);
  let fault=null,index=spec.initial,data=api.labInputs(spec),result;
  const get=id=>panel.querySelector('#'+id);
  function refresh(){
    const a=spec.sites[index],R=+get('curve').value,k=10**(+get('loadRatio').value);
    result=bench(data,index,fault,k);
    get('n1address').textContent=a.id+'   /   '+a.terminal+'   /   s = '+a.sUm+' µm';
    get('n1xyz').textContent='Film surface (x, y, z) in µm  ·  '+a.center.map(v=>v.toFixed(3)).join('   /   ');
    get('ratio').textContent=+k.toPrecision(4)+' ×';
    const gain=result.selected.transfer;
    panel.querySelector('.rail b').style.width=(100*gain)+'%';
    get('n1rows').innerHTML='<tr><td>'+result.live+' / 1024</td><td>'+result.connectedThreads+'</td><td>'+result.selectedLive+'</td><td>'+(gain==null?'Open':gain.toFixed(5))+'</td></tr>';
    get('fault').textContent=fault==null?'Disconnect T'+a.thread:'Restore T'+fault;
    get('n1section').textContent=a.widthUm.toFixed(2)+' µm wide here (illustrative taper). The nominal 4.4 µm section through a trace comprises two 2 µm polyimide layers and a 0.4 µm metal stack.';
    get('n1bounds').innerHTML=['easy','hard'].map((axis,j)=>'<tr><td>'+(j?'In plane':'Out of plane')+'</td>'+result.bounds.map(row=>'<td>'+row[axis].toExponential(3)+'</td>').join('')+'</tr>').join('');
    get('radius').textContent=(R/1000).toFixed(1)+' mm';
    get('n1bend').textContent='Independent bend calculation · '+(1000/R).toFixed(3)+' mm⁻¹ curvature. The 3.000 mm neutral arc spans a '+(2*R*Math.sin(1500/R)/1000).toFixed(4)+' mm chord. The illustrated stage stays at R = 4.6 mm.';
    tray.querySelector('span').textContent='T'+a.thread+' / P'+a.contact+'  ·  '+a.widthUm.toFixed(1)+' µm  ·  '+(fault==null?'marks only':result.live+' live');
  }
  tray.querySelector('button').onclick=()=>{refresh();panel.showModal()};
  panel.querySelector('[data-close]').onclick=()=>panel.close();
  get('loadRatio').oninput=get('curve').oninput=refresh;
  get('fault').onclick=()=>{fault=fault==null?spec.sites[index].thread:null;refresh()};
  get('map').onclick=()=>{
    const a=document.createElement('a');a.download='BTSD-0002-bench.json';
    a.href=URL.createObjectURL(new Blob([JSON.stringify({units:'um',revision:spec.revision,fault,inputOverZ0:10**(+get('loadRatio').value),...result})],{type:'application/json'}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
  function changed({detail}){if(index!==detail.chosen){index=detail.chosen;refresh()}}
  window.addEventListener('atlas-selection',changed);refresh();
  return ()=>{window.removeEventListener('atlas-selection',changed);tray.remove();panel.remove();css.remove()};
}
