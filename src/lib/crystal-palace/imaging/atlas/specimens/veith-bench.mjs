// An external bath measurement. All mesh terminals are blocking and floating.
export function veithBench(s,{t=s.dimensions.thickness,sigma=1.5,high=.001,low=0,delta=0,E=2e9,nu=.22,sealed=false,index=s.initial}={}){
  if(!(t>0&&sigma>=0&&E>0&&Math.abs(nu)<.5&&Math.abs(delta)<=3&&s.sites[index]))throw Error('Invalid section or medium');
  const {pores,metrics:g}=s.membrane;
  const entry=s.sites[index],terminal=s.terminals.find(q=>q.id===entry.terminal);
  const tab=['P','C'].map(k=>{
    const subset=pores.filter(p=>p.id[0]===k),count=subset.length;
    const areaUm2=subset.reduce((sum,q)=>sum+Math.PI*(q.r+delta)**2,0);
    // Uniform mouth potentials give the exact straight-channel solution.
    const G=sealed?0:sigma*areaUm2*1e-6/t;
    const isolated=sealed?0:subset.reduce((sum,q)=>{
      const a=(q.r+delta)*1e-6;
      return sum+sigma/(t*1e-6/(Math.PI*a*a)+1/(2*a));
    },0);
    return {class:k==='P'?'Small pores':'Clearances',count,areaUm2,G,currentUA:1e6*G*(high-low),isolatedS:isolated};
  });
  const opening=tab.reduce((x,a)=>x+a.areaUm2,0),sumG=tab.reduce((x,a)=>x+a.G,0);
  const plateNm=E*(t*1e-6)**3/(12*(1-nu*nu));
  const [gap,span]=g.section,free=span-gap-2*delta*pores.filter(p=>p.y===0).length;
  const padPerim=2*160*s.dimensions.padR*Math.sin(Math.PI/160);
  return {tab,contact:{id:entry.id,terminal:terminal.id,channel:terminal.channel,centerUm:entry.center,
    projectedUm2:entry.areaUm2,wetIfFullyImmersedUm2:entry.areaUm2+padPerim*s.dimensions.face,
    measuredWetUm2:entry.wetAreaUm2,effectiveUm2:terminal.effectiveAreaUm2},
    t,sigma,high,low,delta,E,nu,sealed,openAreaUm2:opening,outlineUm2:g.boundaryArea,
    geometricFraction:opening/g.boundaryArea,clearFraction:sealed?0:opening/g.boundaryArea,
    poreWebUm:s.dimensions.pitch-2*(pores[0].r+delta),edgeWebUm:g.edgeGap-delta,plateNm,
    sectionFraction:free/span,fullEI_Nm2:E*(t*1e-6)**3*span*1e-6/12,
    netEI_Nm2:E*(t*1e-6)**3*free*1e-6/12,equivalentPlateNm:plateNm*(1-opening/g.boundaryArea),
    G:sumG,inletUA:1e6*(high-low)*sumG,outletUA:1e6*(low-high)*sumG,
    sites:s.sites.length,connected:null,selectedChannels:0,meshReturns:0};
}

export function veithPanel({state},Atlas){
  const d=document,id='BTSD-PNI-0009-01';
  const panel=d.createElement('dialog'),button=d.createElement('button');
  panel.id='v-report';
  panel.setAttribute('aria-label','Veith specimen and bath test');
  panel.innerHTML=`<style>
  #v-report {max-height:88dvh;width:min(670px,96vw);box-sizing:border-box;overflow:auto;font-size:14px}
  #v-report h2{margin:0;font:24px var(--serif)}#v-report h3{font:19px var(--serif);margin:20px 0 6px}
  #v-report .row {gap:8px;flex-wrap:wrap} #v-report label{display:flex;align-items:center;gap:8px}
  #v-report input[type=range]{width:115px} #v-report table{font:13px var(--mono);width:100%;text-align:right;border-collapse:collapse}
  #v-report td,#v-report th{padding:7px 3px;border-bottom:1px solid var(--line)}
  #v-report tr>*:first-child{text-align:left}
  #v-report .reading{color:var(--action);font:14px var(--mono);margin:8px 0}
  #v-report .minor{color:var(--soft);font-size:13px}#v-report select{font:inherit;background:var(--paper);color:inherit}
  #v-launch{color:var(--action);font-weight:bold;border:1px solid var(--line)}
  @media(max-width:550px){#v-report table{font-size:11px}#v-report{padding:13px}#v-launch{font-size:12px;padding:3px}body:has(#v-launch:not([hidden])) #stamp{font-size:10px;letter-spacing:0}}
  </style><div class="row"><h2>Membrane section</h2><button id="v-close">Close ×</button></div>
  <div class="row"><label>Gold site <select id="v-id"></select></label><span id="v-point" class="reading"></span></div>
  <div id="v-pad"></div><p class="minor">The top disk, via and land are continuous in the model. The external pin, active area and impedance are unknown. All 84 contacts float.</p>
  <h3>Through-pore current</h3>
  <div class="row"><label>Bath <input id="v-sigma" type="range" min="0" max="3" step=".05" value="1.5"><output id="v-conduct"></output></label><label><input id="v-seal" type="checkbox"> Seal pores</label></div>
  <div class="row"><label>Film <input id="v-height" type="range" min=".8" max="1" step=".01" value=".9"><output id="v-t"></output></label>
  <label>Radius offset <input id="v-offset" type="range" min="-3" max="3" step=".5" value="0"><output id="v-r"></output></label></div>
  <p class="minor">Ideal electrolyte at 1 mV across the pore mouths. Opposite face at 0 V. Insulating walls and margin. The last column adds isolated-hole access on both sides.</p>
  <table><thead><tr><th>Path</th><th>mm²</th><th>mA</th><th>With access<br>µA</th></tr></thead><tbody id="v-flow"></tbody></table>
  <div class="reading" id="v-ratio"></div>
  <h3>Bending at the central row</h3><div id="v-flex"></div>
  <p class="minor">Pure bending, uniform curvature. SU-8 only, E = 2 GPa, ν = 0.22. Radius and thickness sliders test sensitivity. They leave the calibrated specimen unchanged. Conductance excludes electrode reactions, reservoir coupling and electronics.</p>`;
  const $=n=>panel.querySelector('#v-'+n);
  d.body.append(panel);button.id='v-launch';button.textContent='Bench';button.hidden=true;
  const footer=d.querySelector('footer');footer.insertBefore(button,d.getElementById('theme'));
  const sync=()=>{button.hidden=state().id!==id;if(button.hidden)panel.close()};

  sync();
  const fmt=(v,n=2)=>v.toFixed(n);
  function refresh(){
    const s=Atlas.loadSpecimen(id),index=+$('id').value;
    const b=veithBench(s,{index,t:+$('height').value,sigma:+$('sigma').value,delta:+$('offset').value,sealed:$('seal').checked});
    const p=b.contact;
    $('point').textContent=p.terminal+' · ('+p.centerUm.join(', ')+') µm';
    $('pad').textContent=fmt(p.projectedUm2,1)+' µm² projected · '+fmt(p.wetIfFullyImmersedUm2,1)+' µm² if fully wetted. '+s.sites[index].positionSource+'.';
    $('conduct').textContent=fmt(b.sigma)+' S/m';$('t').textContent=fmt(b.t)+' µm';$('r').textContent=fmt(b.delta,1)+' µm';
    const row=(label,a,u,z)=>'<tr><td>'+label+'</td><td>'+fmt(a*1e-6,4)+'</td><td>'+fmt(u/1000,3)+'</td><td>'+fmt(z*1000,2)+'</td></tr>';
    $('flow').innerHTML=b.tab.map(r=>row(r.count+' '+r.class,r.areaUm2,r.currentUA,r.isolatedS)).join('')+row('Total',b.openAreaUm2,b.inletUA,b.tab.reduce((a,r)=>a+r.isolatedS,0));
    $('ratio').textContent=fmt(b.clearFraction*100)+'% open to current · '+fmt(b.poreWebUm,1)+' µm pore web · '+fmt(b.edgeWebUm,1)+' µm to nearest cut';
    $('flex').textContent='Solid section EI '+fmt(b.fullEI_Nm2*1e15,2)+' fN·m². Perforated section '+fmt(b.netEI_Nm2*1e15,2)+' fN·m² ('+fmt(100*b.sectionFraction,1)+'%). Solid plate D '+fmt(b.plateNm*1e12,1)+' pN·m.';
  }
  button.onclick=()=>{
    const s=Atlas.loadSpecimen(id);
    if(!$('id').length)for(const site of s.sites)$('id').add(new Option(site.id,site.index));
    $('id').value=state().chosen;refresh();panel.showModal();
  };
  $('close').onclick=()=>panel.close();
  panel.oninput=refresh;
  $('id').onchange=()=>{
    const st=d.getElementById('station');st.value=$('id').value;
    st.dispatchEvent(new Event('change'));refresh();
  };
  return ()=>{panel.remove();button.remove()};
}
