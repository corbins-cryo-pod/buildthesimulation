// Open-circuit, ideal high-impedance point-source phantom. Lengths passed to the
// field kernel in mm. Potential in µV. Area-weighted quadrature uses t=(r/a)^2.
export function diskMean(site,radiusMm,source,rotationDeg=0,n=12){
 const [x,y,z]=site.center.map(v=>v*.001),angle=rotationDeg*Math.PI/180;
 const C=Math.cos(angle),S=Math.sin(angle);
 const X=C*x+S*z,Z=C*z-S*x;
 const [nx,,nz]=site.normal,tx=C*nz-S*nx,tz=-C*nx-S*nz;
 let integral=0;
 for(let i=0;i<n;i++){
  const r=radiusMm*Math.sqrt((i+.5)/n);
  for(let j=0;j<4*n;j++){
   const a=2*Math.PI*(j+.5)/(4*n),u=r*Math.cos(a);
   const p=X+tx*u-source[0],q=y+r*Math.sin(a)-source[1],w=Z+tz*u-source[2];
   integral+=1/Math.sqrt(p*p+q*q+w*w);
  }
 }
 return 60*integral/(4*n*n);
}
export function recording(s,{gap=.25,angle=0,offset=0,n=12,short=false,exclude=[],selected=8}={}){
 const ref=s.terminals.findIndex(t=>t.role==='reference');
 const source=[.55,24.25,-(Math.hypot(s.sites[8].center[0],s.sites[8].center[2])*.001+1+gap)];
 const values=s.sites.map((site,i)=>{
  const part=s.parts.find(p=>p.id===site.part);
  if(site.face!=='top'||!part.exposed.includes(site.face)||!part.instances.some(o=>o.id===site.instance)||site.terminal!==s.terminals[i].id)throw Error('Unbound electrode');
  return diskMean(site,part.shape.radius*.001,source,angle,n)+offset;
 });
 // Equal Thevenin weights are only a short-circuit bound. No conductor properties inferred.
 if(short)values.fill(values.reduce((a,b)=>a+b)/values.length);
 const rows=s.sites.map((site,i)=>{
  const j=i^1,disabled=exclude.includes(i)||exclude.includes(ref);
  return {site:site.id,terminal:site.terminal,role:s.terminals[i].role,atUm:site.center,pair:s.sites[j].id,
    potentialUv:values[i],commonUv:disabled?null:values[i]-values[ref],
    pairUv:disabled||exclude.includes(j)?null:values[i]-values[j]};
 });
 return {gapMm:gap,angularPerturbationDeg:angle,sourceMm:source,ref:s.sites[ref].id,short,exclude,rows,selected:rows[selected]};
}
export function section3(s){
 const {width:b,thickness:h}=s.parameters,k=6;
 // Exact rectangular second moment minus the four 45-degree corner triangles.
 const I=b*h**3/12-4*(k*k/2*(h/2-k/3)**2+k**4/36);
 const a=s.sites[8],c=s.sites[9],delta=(c.azimuthDeg-a.azimuthDeg)*Math.PI/180;
 const radius=Math.hypot(a.center[0],a.center[2]);
 return {widthUm:b,thicknessUm:h,areaUm2:b*h-2*k*k,Ium4:I,idealRectangleIum4:b*h**3/12,
  chordUm:Math.hypot(...c.center.map((x,i)=>x-a.center[i])),surfaceAtFaceUm:radius*delta,
  surfaceScaffoldUm:s.parameters.diameter/2*delta,tangentProjectionUm:radius*Math.sin(delta),
  faceRadiusUm:radius,radialInclinationDeg:0,wallClearanceUm:s.parameters.mountBore-s.parameters.disk/2};
}
const fmt=x=>x==null?'—':x.toFixed(3);
let settings={gap:.25,angle:0,short:false,exclude:[]};
export function panel3(el,s,index,select){
 const site=s.sites[index],pair=s.sites[index^1],sec=section3(s);
 el.id='recording3';
 el.innerHTML=`<style>
 #recording3{margin:0 auto;max-width:1240px;padding:30px clamp(15px,4vw,54px) 48px;color:var(--ink);border-top:2px solid var(--ink)}
 #recording3 h2{font-size:clamp(23px,4vw,36px);line-height:1.2;margin:5px 0 12px}
 #recording3 p{font:16px/1.52 var(--serif);max-width:66ch;margin:0 0 14px}
 #recording3 .bench{display:grid;grid-template-columns:1fr 1.1fr;gap:5%;align-items:start}
 #recording3 .inputs{display:grid;gap:11px;margin:22px 0}
 #recording3 table{width:100%;font:13px/1.55 var(--mono);border-collapse:collapse;text-align:right}
 #recording3 td,#recording3 th{border-bottom:1px solid var(--line);padding:4px 1px}
 #recording3 th{font-size:11px;text-transform:uppercase}
 #recording3 tr.current{background:var(--ghost);color:var(--action);font-weight:bold}
 #recording3 button{font:inherit;padding:1px 5px;text-decoration:underline;min-height:26px}
 #recording3 .reading{font:18px var(--mono);color:var(--action);margin:12px 0}
 #recording3 details{margin:16px 0}#recording3 summary{cursor:pointer;margin-bottom:10px}
 #recording3 .coords{font:12px/1.7 var(--mono)}
 @media(max-width:740px){#recording3 .bench{display:block}#recording3 table{font-size:12px}}
 </style>
 <div class="bench"><div>
 <div class="kicker">Recording bench &nbsp; / &nbsp; Simulated · open circuit</div>
 <h2>Disk ${site.index} &nbsp;·&nbsp; ${site.terminal}</h2>
 <p class="coords">XYZ &nbsp; ${site.center.map(x=>(x/1000).toFixed(3)).join(' / ')} mm<br>Ø 500 µm &nbsp;·&nbsp; ${(site.areaUm2/1e6).toFixed(5)} mm² projected<br>${site.azimuthDeg.toFixed(1)}° around the tube &nbsp;·&nbsp; ${s.terminals[index].role}</p>
 <p>Each disk samples a synthetic field. Compare its voltage against the reference disk at site 15 and its neighbor at ${pair.id}. The angular sweep rotates the entire map relative to a fixed source.</p>
 <div class="inputs">
 <label><span class="label">Wall separation <output id="gapText"></output></span><input id="gap3" type="range" min="0" max="2" step=".05" value="${settings.gap}"></label>
 <label><span class="label">Map rotation <output id="twistText"></output></span><input id="twist3" type="range" min="-10" max="10" step=".5" value="${settings.angle}"></label>
 <label><input type="checkbox" id="short3" ${settings.short?'checked':''}> Short all electrodes through the scaffold</label>
 <label><input type="checkbox" id="mask3" ${settings.exclude.includes(index)?'checked':''} ${index===15?'disabled':''}> Exclude selected input from analysis</label></div>
 <div class="reading" id="read3"></div>
 <p id="shift3"></p>
 <details><summary>Field and reference assumptions</summary>
 <p>In an infinite homogeneous ohmic medium, V = 60/r µV with distance r in mm. The prescribed source sits 1 mm beyond the nominal wall, 0.55 mm across and 0.25 mm distal to the datum at disk 8. The reference at infinity sets zero. Wall separation translates the source radially. No wall impedance is assigned.</p>
 <p>Each value averages 576 equal-area samples. Isolated leads feed ideal high-impedance inputs. The short ties all disks to one potential with equal weights. Neither boundary has been confirmed for the manufactured device. Reference identity and ±10° bounds are illustrative. No stimulation, impedance spectrum or measured noise floor is implied.</p>
 </details>
 <details><summary>Dimensions and impedance measurements</summary>
 <p>Paired centers are ${fmt(sec.chordUm/1000)} mm apart by chord and ${fmt(sec.surfaceAtFaceUm/1000)} mm around the face radius. The mount separates the disk edge from nitinol by ${sec.wallClearanceUm} µm. Both dimensions depend on the assumed mount.</p>
 <p>Kacker et al. tested at 100 Hz with 10 nA. Mean reference impedances were 38 ± 1.3 kΩ and 42 ± 1.9 kΩ. The study used 12 and 8 channels respectively. The record includes the reported channel values. No phase or channel-to-site map is assigned.</p></details>
 </div><div><div class="small">16 physical disks &nbsp; / &nbsp; potentials in µV</div>
 <table><thead><tr><th>Disk</th><th>Lead</th><th>Mean</th><th>− Ref</th><th>− Pair</th></tr></thead><tbody id="rows3"></tbody></table></div></div>`;
 const $=id=>el.querySelector('#'+id);
 function update(){
  settings.gap=+$('gap3').value;settings.angle=+$('twist3').value;settings.short=$('short3').checked;
  settings.exclude=settings.exclude.filter(i=>i!==index);
  if($('mask3').checked&&index!==15)settings.exclude.push(index);
  $('gapText').textContent=settings.gap.toFixed(2)+' mm';$('twistText').textContent=settings.angle+'°';
  const r=recording(s,{...settings,selected:index}),v=r.selected;
  const base=recording(s,{...settings,angle:0,selected:index}).selected;
  $('read3').textContent=v.pairUv==null?'Pair excluded':fmt(v.pairUv)+' µV differential';
  $('shift3').textContent=(v.pairUv==null?'':fmt(v.pairUv-base.pairUv)+' µV change from 0°. ')+(15-settings.exclude.length)+' recording inputs and one reference. All 16 disks remain in place.';
  $('rows3').innerHTML=r.rows.map((row,i)=>`<tr class="${i===index?'current':''}"><td><button data-pick="${i}">${i}</button></td><td>${row.terminal}</td><td>${fmt(row.potentialUv)}</td><td>${i===15?'REF':fmt(row.commonUv)}</td><td>${fmt(row.pairUv)}</td></tr>`).join('');
  for(const b of el.querySelectorAll('[data-pick]'))b.onclick=()=>select(+b.dataset.pick);
 }
 for(const input of el.querySelectorAll('input'))input.oninput=update;
 update();
}
