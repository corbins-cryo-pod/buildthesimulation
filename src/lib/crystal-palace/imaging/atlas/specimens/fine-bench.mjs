import {D} from './fine-data.mjs';
import {solve,charge,section} from './fine-physics.mjs';
const solutions=new Map();
export function fineBench(spec,chosen,dialog,select){
 dialog.style.cssText='width:min(760px,94vw);max-height:93dvh;padding:0;overflow-y:auto';
 dialog.innerHTML=`<style>
 #fb{padding:clamp(15px,3vw,30px);font:14px/1.45 var(--serif);color:var(--ink);background:var(--paper)}
 #fb h2{font-size:30px}#fb .fineRow{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
 #fb .fineRow label{flex:1;min-width:105px;font:12px/1.8 var(--mono)}
 #fb select,#fb input{width:100%;color:inherit;font:14px var(--serif);padding:7px;border:1px solid var(--line);background:var(--paper)}
 #fb hr{border:0;border-top:1px solid var(--line);margin:17px 0}#fb p{margin:9px auto}
 #fb .minor{font:12px/1.5 var(--mono);color:var(--soft)}#fb svg{display:block;width:100%;height:auto;stroke:none}
 #fb table{width:100%;font:12px/1.5 var(--mono);border-collapse:collapse}#fb td{padding:4px;border-block-end:1px solid var(--line);text-align:right}#fb td:first-child{text-align:left}
 #fb button{border:1px solid var(--line);font-size:14px}#fb strong{color:var(--action)}
 </style><section id="fb">
 <div class="fineRow"><span class="kicker">BTSD-PNI-0005 / Simulated bench</span><button id="finish">Close ×</button></div>
 <h2>Inside the cuff</h2>
 <p id="coordinate"></p>
 <div class="fineRow">
 <label>Drive<select id="lead">${spec.sites.map(s=>'<option value="'+s.index+'">'+s.key+' · '+s.id+'</option>').join('')}</select></label>
 <label>Return<select id="sink"><option value="pair">Opposing site</option><option value="bath">Both ends</option></select></label>
 <label>Medium · S/m<select id="sigma"><option>0.5</option><option selected>1</option><option>1.5</option></select></label>
 <label>Current · µA<select id="current"><option>50</option><option selected>100</option><option>200</option></select></label>
 </div>
 <hr><div id="summary" aria-live="polite"></div>
 <p class="minor">Horizontal section across X and Y, upper wall above. The colour scale shows V divided by the largest |V| in the slice. Positive drive sets the sign here. The first cathodic phase reverses it.</p>
 <p>Ideal conducting solution in the closed cuff. The paired test seals both ends and takes the mean potential as zero. Bath mode grounds both end planes. The eight leads remain independent. Six or seven unused sites have zero flux.</p>
 <p class="minor">125 µm cells, uniform aperture flux and 70 µm liquid columns. No electrode polarization, lead drop, amplifier or tissue. The experiment used a remote needle. These bench values cannot establish safety.</p>
 <hr><div class="fineRow"><h2>Opening</h2><label style="max-width:230px">Jaw angle <output id="deg"></output><input id="motion" type="range" value="13" min="0" max="13" step="1"></label></div>
 <div id="profile"></div>
 <p class="minor">Illustrative rotation about the left end. The snap is released. The interpolated web has no assigned modulus or load. Gap excludes the well.</p>
 <button id="go">Inspect this aperture →</button>
 </section>`;
 const $=id=>dialog.querySelector('#'+id);
 $('lead').value=chosen;
 function updateProfile(){
   const i=+$('lead').value,k=+$('motion').value;
   const m=section(spec.sites,k),s=m.rows[i];
   $('deg').textContent=k+'° per face';
   $('profile').innerHTML='<p>Gap at '+spec.sites[i].key+' <strong>'+(s.gapUm/1000).toFixed(3)+' mm</strong> · inward normal ['+s.normal.map(v=>v.toFixed(3)).join(', ')+']</p><p class="minor">Centre in mm ['+s.center.map(v=>(v/1000).toFixed(3)).join(', ')+'] · closed area '+m.areaMm2.toFixed(3)+' mm² · end curvature '+m.curvaturePerMm.toFixed(3)+' mm⁻¹</p>';
 }
 function calculate(){
   updateProfile();
   const index=+$('lead').value,s=spec.sites[index],ends=$('sink').value==='bath';
   const current=+$('current').value,sigma=+$('sigma').value,key=index+'-'+ends;
   $('coordinate').textContent=s.key+' / '+s.terminal+' · '+s.center.map(x=>(x/1000).toFixed(3)).join(', ')+' mm · '+(s.areaUm2/1e6).toFixed(5)+' mm² projected';
   if(!solutions.has(key))solutions.set(key,solve(spec.sites,index,ends));
   const r=solutions.get(key),Q=charge(current,50);
   const pixels=r.normalized.map((v,t)=>{
     if(v===null)return '';
     const a=v<0?[27,84,124]:[179,62,22],fill=a.map((c,j)=>Math.round([243,238,219][j]*(1-Math.abs(v))+c*Math.abs(v)));
     return '<rect x="'+(t%r.nx)+'" y="'+(r.ny-1-Math.floor(t/r.nx))+'" width="1.01" height="1.01" fill="rgb('+fill+')"/>';
   }).join('');
   $('summary').innerHTML=`<div class="fineRow"><b>${r.source} → ${r.sink}</b><span>Z = ${r.sectionZUm/1000} mm</span></div>
   <svg role="img" aria-label="Normalized potential across the fluid" viewBox="0 -1 ${r.nx} ${r.ny+2}" shape-rendering="crispEdges">${pixels}</svg>
   <div class="fineRow minor"><span style="border-bottom:3px solid #28699d">−1</span><span>0</span><span style="border-bottom:3px solid #b33e16">+1</span></div>
   <table><tr><td>Medium incl. wells</td><td>${(r.resistanceOhm/sigma).toFixed(1)} Ω</td></tr>
   <tr><td>Drive to return</td><td>${(current*r.resistanceOhm/sigma/1000).toFixed(2)} mV</td></tr>
   <tr><td>−Z / +Z exit</td><td>${r.endFlux.map(f=>(f*current).toFixed(2)).join(' / ')} µA</td></tr>
   <tr><td>50 µs + 50 µs</td><td>${Q.cathodicNc} / +${Q.anodicNc} nC</td></tr>
   <tr><td>Residual charge</td><td>${Q.residualNc} nC</td></tr></table>`;
 }
 const update=()=>{$('summary').textContent='Solving the lumen field…';setTimeout(calculate,25)};
 for(const id of ['lead','sink','sigma','current'])$(id).onchange=update;
 $('motion').oninput=updateProfile;$('finish').onclick=()=>dialog.close();
 $('go').onclick=()=>{dialog.close();select(+$('lead').value)};
 dialog.showModal();update();
}
