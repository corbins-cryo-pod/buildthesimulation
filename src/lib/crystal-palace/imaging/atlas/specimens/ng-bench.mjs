// S1d. Log axes, main filled series. Values are rounded readings, not a fit.
export const bench={medium:'PBS',reference:'external tungsten wire',acquisitionHz:20000,bits:16,
  magnitudeHzOhm:[[20,760000],[100,190000],[1000,24000],[10000,15000]],phaseDeg:null,
  configuration:'Study level. Channel count for this spectrum is unspecified.',
  input:'infinite impedance in the test field',amplifierNoise:null,electrodeNoise:null,conductorOhm:null,
  postmortemRmsUv:{spike:3,wide:8},recordingHz:[.1,7500],sortingHz:[250,2500],
  example:{wavelengthUm:32,amplitudeUv:50,commonUv:20,referenceUv:20,diameterUm:100,wrapDeg:120}};
export function windowFace(spec,i){
  const s=spec.sites[i],p=spec.parts.find(p=>p.id===s.part),o=p.instances.find(o=>o.id===s.instance);
  const t=spec.terminals.find(t=>t.id===s.terminal);
  if(!t||t.instance!==o.id||t.role!=='sense'||!p.exposed.includes('top')||s.face!=='top'||p.faces.all!=='P')throw Error('Invalid sampling face');
  const {xy,height}=p.shape,x=xy.map(a=>a[0]),y=xy.map(a=>a[1]);
  const w=Math.max(...x)-Math.min(...x),h=Math.max(...y)-Math.min(...y);
  let area=0;
  xy.forEach(([x,y],j)=>{const [u,v]=xy[(j+1)%xy.length];area+=(x*v-y*u)/2});
  const center=[o.at[0],o.at[1],o.at[2]+height];
  if(Math.abs(area-s.areaUm2)>1e-8||w*h!==area||center.some((a,j)=>Math.abs(a-s.center[j])>1e-8))throw Error('Unregistered window');
  return {w,h,area,center,terminal:t.id,id:s.id};
}
// Prescribed cylindrical contact over a finite arc and tangent extensions.
// z=0 is the front film, cylinder contacts the back. offset is neutral depth from back.
export function bend(spec,diameter=100,offset=spec.dimensions.thickness/2,wrap=120){
  const t=spec.dimensions.thickness;
  if(!(diameter>0&&offset>=0&&offset<=t&&wrap>0&&wrap<=180))throw Error('Invalid pose');
  const R=diameter/2+offset,z0=offset-t,limit=wrap*Math.PI/360;
  function locate(x,y,z){
    const theta=Math.max(-limit,Math.min(limit,x/R)),a=x-R*theta,s=Math.sin(theta),c=Math.cos(theta);
    return {point:[(R+z-z0)*s+a*c,y,z0+(R+z-z0)*c-R-a*s],normal:[s,0,c],
      stretch:Math.abs(x)<R*limit?1+(z-z0)/R:1};
  }
  const strain=z=>(z-z0)/R;
  return {R,z0,curvature:1/R,locate,strain,limit};
}
export function potential(face,pose,period=32,n=128,common=20,reference=20,amp=50){
  if(!(period>0&&Number.isInteger(n)&&n>0))throw Error('Invalid spatial sampling');
  const [x,y,z]=face.center;
  const k=2*Math.PI/period;
  const volts=([x,y,z])=>common+amp*Math.cos(k*(x+.35*z));
  let sum=0,weight=0;
  // The test field is constant along y. Integrate exactly in y. Split at the tangent joins.
  const lo=x-face.w/2,hi=x+face.w/2;
  const cuts=[lo,hi];
  if(pose)for(const u of [-pose.R*pose.limit,pose.R*pose.limit])if(lo<u&&u<hi)cuts.push(u);
  cuts.sort((a,b)=>a-b);
  for(let j=1;j<cuts.length;j++){
    const dx=(cuts[j]-cuts[j-1])/n;
    for(let i=0;i<n;i++){
      const u=cuts[j-1]+(i+.5)*dx;
      const v=pose?pose.locate(u,y,z):{point:[u,y,z],stretch:1},dA=dx*face.h*v.stretch;
      sum+=dA*volts(v.point);weight+=dA;
    }
  }
  const position=pose?pose.locate(x,y,z).point:face.center,point=volts(position);
  return {position,point,mean:sum/weight,reading:sum/weight-reference,area:weight,flatGain:Math.sin(k*face.w/2)/(k*face.w/2)};
}
export function ngReadout(spec,i){
  const face=windowFace(spec,i),route=spec.routes[i],d=spec.parameters;
  const dialog=document.createElement('dialog');dialog.id='ng-readout';
  dialog.style.cssText='width:min(740px,96vw);max-width:96vw;padding:20px;overflow:auto';
  dialog.innerHTML=`<style>
  #ng-readout .nghead{display:flex;align-items:center;justify-content:space-between}
  #ng-readout .mark{font:12px var(--mono);letter-spacing:.04em;color:var(--action)}
  #ng-readout h2{margin:3px 0;font:24px var(--serif)}
  #ng-readout h3{font:19px var(--serif);margin:12px 0 5px}
  #ng-readout .ngrow{border-top:1px solid var(--line);display:grid;grid-template-columns:1fr 1fr;gap:20px;padding-top:8px}
  #ng-readout p{margin:5px 0 12px;font:14px/1.4 var(--serif)}
  #ng-readout svg{width:100%;display:block;background:var(--ghost);color:var(--ink);stroke:none}#ng-readout text{stroke:none}
  #ng-readout table{font:12px var(--mono);width:100%;border-collapse:collapse}
  #ng-readout td{border-bottom:1px solid var(--line);text-align:right;padding:5px 0}
  #ng-readout td:first-child{text-align:left}
  #ng-readout label,#ng-readout output{font:12px var(--mono);color:var(--action)}
  #ng-readout input{width:100%}
  @media(max-width:610px){#ng-readout .ngrow{display:block}}
  </style>
  <div class="nghead"><span class="mark">K15.3 &nbsp; / &nbsp; SIMULATED BENCH</span><button aria-label="Close calculation">×</button></div>
  <h2>${face.id} &nbsp;·&nbsp; ${face.terminal}</h2>
  <p>Window center (${face.center.join(', ')}) µm. The ${face.area} µm² PEDOT:PSS face samples the field. Its insulated lead runs ${(route.length/1000).toFixed(3)} mm to the crop in this routing example. Acquisition channel unknown.</p>
  <div class="ngrow"><section><h3>Spatial averaging</h3>
  <label>Wavelength &nbsp;<output id="ng-lambda"></output><input type="range" min="8" max="240" value="32" aria-label="Spatial wavelength"></label>
  <svg id="ng-wave" viewBox="0 0 320 142" aria-label="Field through window center, flat face"></svg>
  <table id="ng-result"></table></section>
  <section><h3>Conforming film</h3>
  <label>Cylinder diameter &nbsp;<output id="ng-diam"></output><input type="range" min="100" max="1200" value="100" step="10" aria-label="Support diameter"></label>
  <svg id="ng-curve" viewBox="0 0 320 142" aria-label="Section across a row, cylinder support"></svg>
  <table id="ng-mech"></table></section></div>
  <p>Ideal open circuit in a prescribed PBS field. V = 20 + 50 cos[2π(x + 0.35z)/λ] µV. The external reference reads 20 µV. The shaded strip spans the selected window. Its area average uses 128 midpoints per smooth interval.</p>
  <p>Illustrative 120° wrap with free tangent arms. The backing touches the support. The neutral plane lies halfway through the film. The published 100 µm cylinder carried a 64-channel grid. The model transfers that geometry to the 256-site film.</p>
  <div class="ngrow"><section><h3>Impedance in PBS</h3><table>${bench.magnitudeHzOhm.map(([f,z])=>'<tr><td>'+f+' Hz</td><td>≈ '+z/1000+' kΩ</td></tr>').join('')}</table>
  <p>Graphical readings from Fig. S1d, tungsten reference. Phase and device serial unknown.</p></section>
  <section><h3>Route to the crop</h3><svg id="ng-net" viewBox="-2500 -580 5000 5600" style="height:155px" aria-label="Inferred insulated path"></svg>
  <p>Illustrative path in red. No exposed gold, return or assigned amplifier pin.</p></section></div>
  <p>20 ksample/s, 16 bits. Postmortem RMS was 8 µV across 0.1–7500 Hz and 3 µV in the spike band. Separate electrode and amplifier terms remain unknown.</p>`;
  document.body.append(dialog);
  dialog.onclose=()=>dialog.remove();dialog.querySelector('button').onclick=()=>dialog.close();
  const el=id=>dialog.querySelector('#ng-'+id),[period,diameter]=dialog.querySelectorAll('input');
  const points=a=>a.map(p=>p.join(',')).join(' ');
  const table=rows=>rows.map(([a,b])=>'<tr><td>'+a+'</td><td>'+b+'</td></tr>').join('');
  const net=p=>points(p.map(([x,y])=>[x,-y]));
  el('net').innerHTML='<path d="M-960 -460H960V3200H2300V4880H-2300V3200H-960Z" fill="none" stroke="currentColor" stroke-width="28"/>'+spec.routes.map(r=>'<polyline points="'+net(r.points)+'" stroke="currentColor" stroke-opacity=".2" stroke-width="5" fill="none"/>').join('')+'<polyline points="'+net(route.points)+'" fill="none" stroke="var(--action)" stroke-width="65"/><circle cx="'+face.center[0]+'" cy="'+(-face.center[1])+'" r="110" fill="var(--action)"/>';
  function draw(){
    const L=+period.value,D=+diameter.value,B=bend(spec,D),u=potential(face,null,L),v=potential(face,B,L);
    const fmt=n=>n.toFixed(3)+' µV';
    el('lambda').textContent=L+' µm';el('diam').textContent=D+' µm';
    el('result').innerHTML=table([['Point · flat',fmt(u.point-20)],['Mean · flat',fmt(u.reading)],['Mean · bent',fmt(v.reading)],['Flat gain',u.flatGain.toFixed(4)]]);
    el('mech').innerHTML=table([['Neutral radius',B.R.toFixed(1)+' µm'],['Curvature',(1000/B.R).toFixed(3)+' mm⁻¹'],['Outer strain',(100*B.strain(0)).toFixed(3)+'%'],['Bent area',v.area.toFixed(2)+' µm²']]);
    const line=(p,color='currentColor',width=1.5)=>'<polyline fill="none" stroke="'+color+'" stroke-width="'+width+'" points="'+points(p)+'"/>';
    const label=(s,x=10,y=135)=>'<text x="'+x+'" y="'+y+'" font-size="11" fill="currentColor">'+s+'</text>';
    el('wave').innerHTML='<rect x="120" width="80" height="122" fill="var(--action)" opacity=".15"/>'+line([[0,61],[320,61]],'currentColor',.4)+line(Array.from({length:321},(_,j)=>[j,61-49*Math.cos(2*Math.PI*(face.center[0]+(j-160)/8+.35*face.center[2])/L)]))+line([[120,61-.98*u.reading],[200,61-.98*u.reading]],'var(--action)',3)+label('−20 µm')+label('10 µm',144)+label('+20 µm',265);
    const scale=125/B.R,screen=([x,y,z])=>[160+x*scale,22-z*scale];
    const arc=z=>Array.from({length:301},(_,j)=>screen(B.locate(B.R*(j-150)/110,0,z).point));
    el('curve').innerHTML=line(arc(-d.thickness),'currentColor',1)+line(arc(0),'currentColor',1)+
      spec.sites.filter(s=>s.row===spec.sites[i].row).map(s=>line(Array.from({length:13},(_,j)=>screen(B.locate(s.center[0]+face.w*(j/12-.5),0,s.center[2]).point)),s.id===face.id?'var(--action)':'currentColor',s.id===face.id?5:2.5)).join('')+label('Support Ø '+D+' µm',110,111)+label('Section through row '+spec.sites[i].row,110,128);
  }
  period.oninput=diameter.oninput=draw;draw();dialog.showModal();
}
