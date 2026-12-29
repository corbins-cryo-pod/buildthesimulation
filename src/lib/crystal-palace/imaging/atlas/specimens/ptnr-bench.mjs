// Bench case. The lead terminates at the bond tab. No connector map is assumed.
export const benchDefaults={sigma:1.6,capNF:30,radiusMM:30,temperatureK:296,ampNV:25,
  bandwidthHz:[10,3000],inputPF:12,frequenciesHz:[100,300,1000,3000]};
export function recording(spec,index,options={}){
  const d=spec.parameters,site=spec.sites[index],opt={...benchDefaults,...options};
  const part=spec.parts.find(p=>p.id===site.part),obj=part.instances.find(o=>o.id===site.instance);
  const lead=spec.terminals.find(t=>t.id===site.terminal);
  if(!obj||site.face!=='top'||!part.exposed.includes(site.face)||lead.instance!==obj.id||lead.role!=='sense')
    throw Error('Recording requires the selected exposed face and terminal');
  const a=part.shape.radius*1e-6,area=Math.PI*a*a;
  const z=obj.at[2]+part.shape.height,depth=opt.depthUm??-z;
  if(depth<0||depth>=d.upper||!(opt.sigma>0&&opt.capNF>0&&opt.radiusMM>0))throw RangeError('Outside bench domain');
  const gold=spec.materials.find(m=>m.id==='Au').electrical.conductivitySm;
  const trace=lead.lengthUm*1e-6/(gold*d.line*2*d.au*1e-12);
  const spread=1/(4*opt.sigma*a),pore=depth*1e-6/(opt.sigma*area),real=trace+spread+pore;
  const terms=opt.frequenciesHz.map(hz=>{
    const X=1/(2*Math.PI*hz*opt.capNF*1e-9),load=1/(2*Math.PI*hz*opt.inputPF*1e-12);
    return {hz,X,phaseDeg:-Math.atan2(X,real)*180/Math.PI,flush:Math.hypot(real-pore,X),magnitude:Math.hypot(real,X),
      ratio:load/Math.hypot(real,load+X)};
  });
  const {impedanceOhm:mean,sdOhm:sd,frequencyHz}=spec.circuit;
  const reference=terms.find(o=>o.hz===frequencyHz);
  const bw=opt.bandwidthHz[1]-opt.bandwidthHz[0];
  const thermal=r=>Math.sqrt(4*1.380649e-23*opt.temperatureK*r*bw)*1e6;
  const noiseUV={medium:thermal(spread+pore),metal:thermal(trace),resistive:thermal(real),
    idealCap:0,actualInterface:null,amplifier:opt.ampNV*Math.sqrt(bw)*1e-3};
  return {site:site.id,terminal:lead.id,centerUm:site.center,depth,areaUm2:area*1e12,leadUm:lead.lengthUm,trace,spread,pore,real,
    terms,noiseUV,mean,sd,deltaOhm:reference.magnitude-mean,interfaceAtMeanOhm:real<=mean?Math.sqrt(mean**2-real**2):null,
    requiredSigma:(1/(4*a)+depth*1e-6/area)/(mean-trace),opt};
}
// Cylindrical bending about Y, neutral plane y-neutral in a homogeneous strip.
// Arc coordinates s and normal offsets q in µm, right-handed at s=0.
export function bend(s,q,R){
  if(!Number.isFinite(R))return [s,q];
  return [(R+q)*Math.sin(s/R),q-2*(R+q)*Math.sin(s/(2*R))**2];
}
export function section(d,Rmm=30,depth=d.depth){
  const metal=2*(d.cr+d.au),total=d.lower+d.upper+metal,R=1e3*Rmm;
  const z=[0,-depth,-d.upper,-d.upper-d.au,-d.upper-d.au-d.cr,-d.upper-2*d.au-d.cr,-d.upper-metal,-total];
  const layers=z.map((v,i)=>{
    const offset=v+total/2,strain=offset/R;
    return {name:['lip','bed','Au II','Cr II','Au I','Cr I','base','back'][i],z:v,offset,strain,
      pitch:d.pitch*(1+strain),xz:bend(d.pitch,offset,R)};
  });
  return {total,residual:total-depth,pt:d.upper-depth,metal,polymer:d.lower+d.upper,layers};
}
export function showBench(spec,index){
  const dialog=document.createElement('dialog');dialog.id='ptBench';
  document.body.append(dialog);
  dialog.innerHTML=`<style>
  #ptBench{width:min(94vw,790px);max-width:none;padding:clamp(13px,2.3vw,26px);font-variant-numeric:tabular-nums}
  #ptBench h2{font:24px var(--serif);margin:0}
  #ptBench h3{font:20px var(--serif);margin:16px 0 5px}#ptBench .row{border-bottom:2px solid var(--ink);padding-bottom:6px}
  #ptBench table{width:100%;border-collapse:collapse;text-align:right;font:13px var(--mono)}
  #ptBench th,#ptBench td{padding:6px 2px;border-bottom:1px solid var(--line)}
  #ptBench td:first-child,#ptBench th:first-child{text-align:left}
  #ptBench tr:nth-child(3){color:var(--action);font-weight:bold}
  #ptBench .knobs{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:13px 0}
  #ptBench p{font:14px/1.42 var(--serif);margin:8px 0}
  #ptBench output{display:block;font:bold 14px var(--mono);color:var(--action)}
  #ptBench svg{width:100%;height:auto;stroke:none;fill:var(--ink);font:13px var(--mono)}
  #ptBench .compare{background:var(--ghost);padding:10px 12px}
  #ptBench .sub{font:12px var(--mono);color:var(--soft);margin:10px 0}
  @media(max-width:520px){#ptBench table{font-size:10px}#ptBench h2{font-size:18px}}
  </style>
  <div class="row"><h2>Section &amp; bench · ${spec.sites[index].id}</h2><button aria-label="Close bench">×</button></div>
  <div class="sub">${spec.sites[index].center.join(' / ')} µm &nbsp; · &nbsp; ${spec.sites[index].terminal} &nbsp; · &nbsp; External Pt reference</div>
  <div class="knobs">${[['sigma','Solution','1.6','1','3.5','.05'],['capNF','Interface','30','8','100','1'],['depthUm','Trial depth','2','0','3','.05'],['radiusMM','Bend radius','30','15','100','1']].map(([name,label,value,min,max,step])=>`<label>${label}<output></output><input aria-label="${label}" name="${name}" type="range" value="${value}" min="${min}" max="${max}" step="${step}"></label>`).join('')}</div>
  <div class="results" aria-live="polite"></div>
  <p>These controls change a hypothetical bench specimen. Microscopy and downloads retain the nominal 2 µm recess. The cap is an ideal capacitor. Neither roughness nor the 1 kHz measurement sets its value.</p>`;
  const inputs=[...dialog.querySelectorAll('input')],out=dialog.querySelector('.results');
  const k=v=>(v/1000).toFixed(2);
  function update(){
    const o={};inputs.forEach((el,i)=>{o[el.name]=+el.value;el.previousElementSibling.textContent=el.value+' '+['S/m','nF','µm','mm'][i]});
    const z=recording(spec,index,o),d=spec.parameters,t=section(d,o.radiusMM,o.depthUm),m=t.metal;
    const r=d.diameter/2,L=d.landingRadius,b=d.upper+m;
    const rect=(x,y,w,h,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
    let arc='';
    for(let i=-16;i<=16;i++){
      const [x,y]=bend(i*1000,0,o.radiusMM*1000);arc+=(i===-16?'M':' L')+(571+x*.006)+','+(65-y*.006);
    }
    out.innerHTML=`<svg viewBox="0 0 700 114" aria-label="True scale section through X and neutral arc">
      <text x="0" y="15">X–Z section · 48 µm</text><text x="467" y="15">32 mm neutral arc</text>
      <g transform="translate(208 29) scale(8.5)">
      ${rect(-24,b,48,d.lower,'#829ca6')}${rect(-24,m,24-L,d.upper,'#b6cacf')}${rect(L,m,24-L,d.upper,'#b6cacf')}
      ${rect(-L,0,L-r,d.upper,'#b6cacf')}${rect(r,0,L-r,d.upper,'#b6cacf')}${rect(-L,d.upper,2*L,m,'#c58930')}${rect(-r,z.depth,2*r,t.pt,'#42464b')}
      </g><path d="${arc}" stroke="currentColor" stroke-width="2" fill="none"/>
      <text x="3" y="108">Parylene C</text><text x="170" y="108">PtNR</text><text x="300" y="108">Cr / Au</text>
      <text x="466" y="108">R = ${o.radiusMM} mm</text></svg>
      <p>${t.total.toFixed(2)} µm over metal · ${t.residual.toFixed(2)} µm below the bed · ${z.areaUm2.toFixed(2)} µm² projected. Surface strain ±${(t.layers[0].strain*100).toFixed(4)}%. Bed pitch ${t.layers[1].pitch.toFixed(4)} µm along the arc. Pure bending about Y with a fixed midplane length.</p>
      <h3>Small-signal recording</h3>
      <p>At ${o.sigma} S/m, spreading adds ${k(z.spread)} kΩ and the well adds ${k(z.pore)} kΩ. The ${k(z.leadUm)} mm reconstructed Au route adds ${k(z.trace)} kΩ. The isolated disk faces a conductive half-space with insulating walls.</p>
      <table><thead><tr><th>Hz</th><th>|Zᵢ| kΩ</th><th>Flush kΩ</th><th>Well kΩ</th><th>Phase</th></tr></thead><tbody>${z.terms.map(v=>`<tr><td>${v.hz}</td><td>${k(v.X)}</td><td>${k(v.flush)}</td><td>${k(v.magnitude)}</td><td>${v.phaseDeg.toFixed(1)}°</td></tr>`).join('')}</tbody></table>
      <p class="compare"><b>Fig. 1F–G · 11 ± 2 kΩ at 1 kHz</b> &nbsp; Trial minus mean ${z.deltaOhm>=0?'+':''}${k(z.deltaOhm)} kΩ. ${z.interfaceAtMeanOhm===null?'The calculated series resistance alone exceeds the published mean. No passive series interface can bring this case down to 11 kΩ.':'An ideal capacitive reactance of '+k(z.interfaceAtMeanOhm)+' kΩ would reproduce the mean. This is a conditional fit.'}</p>
      <p>The table gives simulated magnitudes and total phase before amplifier loading. RHD2164 input model, 12 pF. At 1 kHz the voltage ratio is ${z.terms[2].ratio.toFixed(6)}. Over 10–3,000 Hz the series thermal noise is ${z.noiseUV.resistive.toFixed(2)} µV RMS at 296 K. Assumed amplifier noise is ${z.noiseUV.amplifier.toFixed(2)} µV RMS. Actual interface noise and phase are unknown.</p>`;
  }
  inputs.forEach(i=>i.oninput=update);dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();update();dialog.showModal();
}
