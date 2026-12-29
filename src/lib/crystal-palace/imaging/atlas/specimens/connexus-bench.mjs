// Physical axes use µm. The bench is a potential sampler, with no injected
// current, extracellular volume solver, estimated impedance or noise source.
export function response(spec,{gradient=[25,0,0],source=[0,0,1500],translation=[0,0,0],
  bias=12,reference=5,ratio=Infinity}={}){
  if(!(ratio>0))throw Error('Positive load ratio required');
  const term=new Map(spec.terminals.map(t=>[t.id,t]));
  const end=spec.parts.find(p=>p.id==='end');
  const gain=ratio===Infinity?1:ratio/(1+ratio);
  if(!spec.circuit.references.includes('CASE')||term.get('CASE').role!=='reference')throw Error('Case reference required');
  // Derive each sample from the actual outer apex of the deinsulated surface.
  const mesh=end.shape;
  let top=mesh.indices[0];
  for(let i=1;i<mesh.topEnd;i++)if(mesh.xyz[3*mesh.indices[i]+2]>mesh.xyz[3*top+2])top=mesh.indices[i];
  const apex=mesh.xyz.slice(top*3,top*3+3);
  return spec.sites.map(s=>{
    const t=term.get(s.terminal),o=end.instances[s.index];
    if(t.instance!==o.id||s.instance!==o.id||s.face!=='top'||!end.exposed.includes(t.face))throw Error('Mask mismatch');
    const xyz=o.at.map((x,j)=>x+apex[j]+translation[j]);
    const local=xyz.reduce((u,x,j)=>u+gradient[j]*(x-source[j])/1000,bias);
    return {site:s.id,terminal:t.id,xyz,openUV:local-reference,loadedUV:gain*(local-reference)};
  });
}
export function beam(spec,diameter=spec.dimensions.wireDiameter,free=spec.dimensions.length){
  const {pitch,wireDiameter,length}=spec.dimensions;
  if(!(diameter>0&&free>0))throw Error('Invalid beam');
  return {diameter,free,clearance:pitch-diameter,secondMomentUm4:Math.PI*diameter**4/64,
    relativeCompliance:(free/length)**3*(wireDiameter/diameter)**4};
}
export function inspectConnexus(spec,idx,el,download){
  const s=spec.sites[idx],d=spec.dimensions;
  el.innerHTML=`<style>
  #readout{width:min(92vw,650px);box-sizing:border-box;padding:22px}
  #readout .byline{color:var(--action);font:12px var(--mono);margin:12px 0}
  #readout .panels{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:18px 0}
  #readout .tables{display:grid;grid-template-columns:1fr 1fr;gap:20px}
  #readout table{width:100%;border-collapse:collapse;font:12px var(--mono)}
  #readout td,#readout th{padding:7px 1px;border-block:1px solid var(--line);text-align:right;font-weight:normal}
  #readout th:first-child,#readout td:first-child{text-align:left}
  #readout tbody tr:first-child{color:var(--action);font-weight:bold}
  #readout p{font-size:14px;margin:10px 0}
  #readout .export{font-size:13px;margin-top:15px}
  #readout output{float:right;color:var(--action);font-family:var(--mono)}
  #readout label{font-size:13px}
  @media(max-width:550px){#readout .panels,#readout .tables{grid-template-columns:1fr}#readout{padding:15px}}
  </style>
  <div class="row"><h2>Microwire bench</h2><button aria-label="Close bench">×</button></div>
  <div class="byline"></div>
  <p>Ideal recording in a prescribed bath. The potential at the center tip is 12 µV. The case is held at 5 µV. A linear gradient acts along X.</p>
  <div class="panels">
    <label>Gradient <output></output><input id="gradient" type="range" min="-60" max="60" step="1" value="25"></label>
    <label>Load / source <output></output><input id="ratio" type="range" min="0" max="4" step="1" value="4"></label>
    <label>Beam diameter <output></output><input id="diam" type="range" min="30" max="50" value="40"></label>
    <label>Free length <output></output><input id="free" type="range" min="900" max="1500" step="25" value="1500"></label>
  </div>
  <div class="tables"><table><thead><tr><th>Tip</th><th>Open µV</th><th>Load µV</th></tr></thead><tbody></tbody></table>
  <table><thead><tr><th>Ø µm</th><th>Gap µm</th><th>C / C₀</th></tr></thead><tbody></tbody></table></div>
  <p id="delta"></p>
  <p>The ratio is a hypothetical resistive divider. No channel map, measured impedance, noise or amplifier loading is assigned. Each tip samples a point because the wetted area is unknown.</p>
  <p>Beam sensitivity uses a fixed root, lateral tip force and equal effective modulus. Compliance varies as L³/d⁴ relative to 40 µm × 1.5 mm. These controls leave the specimen dimensions unchanged.</p>
  <button class="export">Save all 421 readings ↓</button>`;
  const $=q=>el.querySelector(q);
  $('.byline').textContent=s.id+' / '+s.terminal+'   ·   ('+s.center.join(', ')+') µm';
  function update(){
    const g=+$('#gradient').value,r=[1,3,10,100,Infinity][+$('#ratio').value],D=+$('#diam').value,L=+$('#free').value;
    const readings=response(spec,{gradient:[g,0,0],ratio:r});
    const row=items=>'<tr>'+items.map(x=>'<td>'+x+'</td>').join('')+'</tr>';
    const [left,right]=el.querySelectorAll('tbody');
    left.innerHTML=[idx,210,idx===0?420:0].map((i,k)=>{
      const t=readings[i];return row([k===0?'T'+idx:k===1?'Center':'Edge '+i,t.openUV.toFixed(2),t.loadedUV.toFixed(2)]);
    }).join('');
    right.innerHTML=[D,30,50].map(x=>{const t=beam(spec,x,L);return row([x,t.clearance,t.relativeCompliance.toFixed(3)])}).join('');
    el.querySelectorAll('output').forEach((o,i)=>o.textContent=[g+' µV/mm',r===Infinity?'Open':r+'×',D+' µm',L+' µm'][i]);
    $('#delta').textContent='Moving one reconstructed site by one X pitch changes its open reading by '+Math.abs(g*d.pitch/1000).toFixed(2)+' µV. This layout sensitivity is independent of electronic noise.';
    $('.export').onclick=()=>download(new Blob([JSON.stringify({revision:spec.revision,gradientUVmm:[g,0,0],ratio:r===Infinity?'open':r,
      biasUV:12,caseUV:5,coordinates:'um',beam:beam(spec,D,L),readings},null,2)],{type:'application/json'}),'Connexus-bench.json');
  }
  el.querySelectorAll('input').forEach(x=>x.oninput=update);
  $('.row button').onclick=()=>el.close();update();el.showModal();
}
