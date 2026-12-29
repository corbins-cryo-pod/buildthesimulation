import {P,seq,norm,sub,point,face,section,spine} from './ci1032-geometry.mjs';
const banks=new WeakMap();
// Area-weighted surface panels. Sampling groups successive triangles by area.
// A single global conductivity, zero potential at infinity, no image plane.
export function panels(spec,index,n=96){
 if(!banks.has(spec))banks.set(spec,new Map());
 const bank=banks.get(spec),key=index+'-'+n;
 if(bank.has(key))return bank.get(key);
 const terminal=spec.terminals[index],g=spec.parts.find(p=>p.id===terminal.part).shape;
 const [a,b]=terminal.wetIndices,all=[];
 for(let i=a;i<b;i+=3)all.push(face(g,i));
 const area=all.reduce((s,t)=>s+t.area,0);
 // Weighted centroid within spatial bins, preserving total area. Split the
 // longest Cartesian extent at its median until the requested count is met.
 const bins=[];
 function split(ts,m){
   if(m<2||ts.length<2){
     const w=ts.reduce((s,t)=>s+t.area,0);
     bins.push({p:seq(3,j=>ts.reduce((s,t)=>s+t.area*t.center[j],0)/w),w:w/area});return;
   }
   const ranges=seq(3,j=>{let lo=Infinity,hi=-Infinity;for(const t of ts){lo=Math.min(lo,t.center[j]);hi=Math.max(hi,t.center[j])}return hi-lo});
   const k=ranges.indexOf(Math.max(...ranges)),h=Math.floor(ts.length/2);
   ts.sort((t,u)=>t.center[k]-u.center[k]);
   split(ts.slice(0,h),Math.floor(m/2));split(ts.slice(h),Math.ceil(m/2));
 }
 split(all,n);bank.set(key,bins);return bins;
}
export function mutual(spec,i,j,sigma=100/70,n=96){
 if(i===j)return null;
 let sum=0;const a=panels(spec,i,n),b=panels(spec,j,n);
 for(const u of a)for(const v of b){
   const dx=u.p[0]-v.p[0],dy=u.p[1]-v.p[1],dz=u.p[2]-v.p[2];
   sum+=u.w*v.w/Math.sqrt(dx*dx+dy*dy+dz*dz);
 }
 return 1000*sum/(4*Math.PI*sigma);
}
export function four(spec,i,j,k,l,n=96){
 if(new Set([i,j,k,l]).size!==4)throw Error('Use four distinct passive terminals');
 const Z=(a,b)=>mutual(spec,a,b,100/70,n);
 return Z(k,i)-Z(k,j)-Z(l,i)+Z(l,j);
}
export function bench(spec,i=20,r=22,ua=180,width=40,sigma=100/70,n=96){
 if(!spec.sites[i]||![22,23].includes(r)||![ua,width,sigma].every(Number.isFinite)||ua<0||width<=0||sigma<=0)throw Error('Invalid bench condition');
 const ref=r===22?23:22,Z=(x,y)=>mutual(spec,x,y,sigma,n);
 const common=Z(ref,i)-Z(ref,r),values=spec.sites.map((s,k)=>k===i?null:Z(k,i)-Z(k,r)-common);
 const max=Math.max(...values.map(Math.abs)),q=ua*width/1000;
 const phases=[[-ua,width],[0,8],[ua,width]].map(([amp,timeUs])=>({timeUs,sourceUA:amp,returnUA:-amp,chargeNC:amp*timeUs/1000}));
 return {drive:spec.sites[i].id,return:spec.terminals[r].id,reference:spec.terminals[ref].id,mediumSm:sigma,phaseNC:q,residualNC:phases.reduce((s,t)=>s+t.chargeNC,0),phases,
   profile:values.map((x,k)=>({id:spec.sites[k].id,ohm:x,normalized:x===null?null:x/max,firstPhaseMV:x===null?null:-ua*x/1000}))};
}
export function mechanics(spec){
 return spec.sites.map(t=>{
   const [a,b]=section(t.sMm),I=Math.PI*a*b**3/4,k=t.kPerMm;
   return {id:t.id,sMm:t.sMm,kPerMm:k,outerStrain:k*b,I_mm4:I,EI_Nmm2_at_0p5_to_3_MPa:[.5*I,3*I],M_Nmm_at_1MPa:I*k};
 });
}
export function ciPanel(node,s,i){
 node.innerHTML='<div class="row"><h2>Passive transfer</h2><button id="ci-close">Close ×</button></div>'+
 '<p id="ci-name"></p><div class="ci-inputs"><label>Return <select id="ci-ret"><option value="22">MP1 · rod</option><option value="23">MP2 · plate</option></select></label>'+
 '<label>Amplitude <select id="ci-amp"><option>90</option><option selected>180</option><option>270</option></select> µA</label>'+
 '<label>Phase <select id="ci-pw"><option>25</option><option selected>40</option><option>75</option></select> µs</label></div>'+
 '<p id="ci-val"></p><div id="ci-table"></div><p>Uniform bath · 1.429 S/m · 8 µs gap. Transfer is relative to the unused return and normalized by the largest absolute passive value. The driven face has no self term. Negative phase first. Interface, wiring and electronics are excluded. No hearing or safety prediction.</p>';
 const $=k=>node.querySelector('#ci-'+k),t=s.sites[i],M=mechanics(s)[i];
 $('close').onclick=()=>node.close();
 $('name').textContent=t.id+' · '+t.sMm.toFixed(3)+' mm from E01 · '+(t.wetAreaUm2/1e6).toFixed(4)+' mm² wet · '+(t.areaUm2/1e6).toFixed(4)+' mm² projected. Curvature '+M.kPerMm.toFixed(3)+' mm⁻¹ · silicone-only I = '+M.I_mm4.toPrecision(4)+' mm⁴.';
 function refresh(){
  const b=bench(s,i,+$('ret').value,+$('amp').value,+$('pw').value);
  $('val').textContent=b.drive+' / '+b.return+' · reference '+b.reference+' · ±'+b.phaseNC.toFixed(2)+' nC per phase · '+b.residualNC+' nC residual';
  $('table').innerHTML='<table><thead><tr><th>Site</th><th>Normalized</th><th>Ω</th><th>mV · φ1</th></tr></thead><tbody>'+b.profile.map(v=>'<tr><th>'+v.id+'</th>'+(v.ohm===null?'<td colspan="3">Drive</td>':'<td style="background:linear-gradient(90deg,#af783c55 '+(100*Math.abs(v.normalized))+'%,transparent 0)">'+v.normalized.toFixed(4)+'</td><td>'+v.ohm.toFixed(2)+'</td><td>'+v.firstPhaseMV.toFixed(3)+'</td>')+'</tr>').join('')+'</tbody></table>';
 }
 for(const a of node.querySelectorAll('select'))a.onchange=refresh;
 refresh();
}
