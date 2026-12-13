import {population,presets,simulate,summary} from './model.js';
import {mountMap} from './map.js';

const el=id=>document.getElementById(id);
const int=n=>Math.round(n).toLocaleString('en-US');
const pct=(a,n)=>a===n?'100%':a/n>.999?'&gt;99.9%':(100*a/n).toFixed(1)+'%';
const labels=['Beyond reach','Reachable only','Isolated at nominal threshold','Isolated with drift'];
const dims={3:7.5,5:9,9:9};
let data,lastKey,cells,focus=-1,study;
function download(name,data){
  const csv=name.endsWith('.csv');
  const file=new Blob([csv?data:JSON.stringify(data,null,2)],{type:csv?'text/csv':'application/json'});
  const link=document.createElement('a');
  link.href=URL.createObjectURL(file);link.download=name;link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
function inspect(i){
  focus=i;
  if(i<0){
    el('detail').textContent='Tap a dot to inspect its nearest or selected contact. Tap again to return. Each dot marks a modeled initiation site.';
    return;
  }
  const k=data.selected[i],t=data.bestT[i],r=data.rivals[i],u=data.uncertainty;
  el('detail').textContent='Cell '+(i+1)+' · '+labels[data.status[i]]+' · '+(k<0?'Nearest site exceeds the cap.':
    'Contact '+(k+1)+' · Target threshold '+t.toFixed(3)+' · Rival '+(isFinite(r)?r.toFixed(3):'above search limit')+
    (data.status[i]===3?' · Drive window from '+(t*(1+u)).toFixed(4)+' to '+Math.min(data.cap,r*(1-u)).toFixed(4):''));
}
const update=mountMap(el('map'),inspect);
const selections=[...document.querySelectorAll('select')];
const choices=[...document.querySelectorAll('[data-preset]')];
function render(){
  const n=+el('count').value,seed=+el('seed').value,w=+el('contact').value;
  const key=n+'|'+seed;
  if(key!==lastKey){cells=population(n,seed);lastKey=key;focus=-1;}
  const opts={law:el('law').value,pitch:+el('pitch').value,w,h:dims[w],areaLimit:el('area').value==='scaled'};
  for(const name of ['radius','uncertainty','length','strength'])opts[name]=+el(name).value;
  data=simulate(cells,opts);
  const {pitch,h,cols,rows,reach,stableReach,solo,robust,nearest,commonNear,common,length,uncertainty,cap}=data;
  choices.forEach((button,i)=>button.setAttribute('aria-pressed',String(pitch===presets[i].pitch&&w===presets[i].w)));
  el('strength').disabled=!length;
  el('toggle').textContent=length?'Remove passing axons':'Add 300 µm axons';
  el('meta').textContent=int(cols*rows)+' sites  /  '+pitch+' µm pitch  /  '+w+' × '+h+' µm  /  '+int(n)+' cells';
  el('stats').innerHTML=[['Within reach',reach],['Isolated',solo],['With ±'+Math.round(100*uncertainty)+'% drift',robust]]
    .map(([name,v])=>'<div>'+name+'<b>'+int(v)+'</b><span>'+pct(v,n)+'</span></div>').join('');
  el('legend').innerHTML=['Out of range','Shared','Nominal only','With drift'].map((name,i)=>
    '<span>'+name+' &nbsp;'+int([n-reach,reach-solo,solo-robust,robust][i])+'</span>').join('');
  el('strategy').innerHTML=[['Nearest site · one level',commonNear],['Pick site · one level',common],['Nearest site · tune level',nearest],['Pick site and tune level',robust]].map(([name,v])=>
    '<div class="bar"><span>'+name+'</span><div><i style="width:'+100*v/n+'%"></i></div><strong>'+int(v)+'</strong></div>').join('');
  el('caps').textContent='Counts above require isolation after drift. If coactivation is allowed, '+int(stableReach)+' of '+int(n)+' targets remain reachable after drift. The normalized drive cap is '+cap.toFixed(2)+'.';
  update(data);inspect(focus);
}
function preset(i){
  const {pitch,w}=presets[i];
  el('pitch').value=pitch;el('contact').value=w;render();
}
function showBenchmark(){
  const table=(head,rows)=>'<table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  const layout=(p,length)=>study.rows.find(r=>r.group==='layout'&&r.pitch===p.pitch&&r.w===p.w&&r.length===length);
  el('comparison').innerHTML=table(['Pitch','Contact','Sites','Full reach¹','Isolated²','With axons²'],presets.map(p=>{
    const a=layout(p,0),b=layout(p,300);
    return [p.pitch+' µm',p.w+' × '+p.h+' µm',int(a.sites),a.completeReach+' / 24',int(a.robust.mean),int(b.robust.mean)];
  }))+'<p>¹ Cultures with all 10,000 targets within nominal reach. &nbsp; ² Mean isolated counts with ±10% drift, without and with the 300 µm axon challenge. None achieved full isolation.</p>';
  const contacts=study.rows.filter(r=>r.pitch===10&&r.group==='layout'&&r.length===300);
  el('laws').innerHTML=table(['Contact','Squared distance','Distance'],contacts.map(r=>{
    const alt=study.rows.find(a=>a.pitch===r.pitch&&a.w===r.w&&a.length===300&&a.group==='distance');
    return [r.w+' × '+r.h+' µm',int(r.robust.mean),int(alt.robust.mean)];
  }));
  const sign=v=>(v>=0?'+':'−')+int(Math.abs(v));
  el('gains').innerHTML=table(['Change','No extra axon','300 µm axon'],['Pitch · 35 to 10 µm','Contact · 5 × 9 to 9 × 9 µm','Map additional contacts','Tune each target’s level'].map((s,i)=>[s,...study.contributions.map(v=>sign(v.effects[i]))]));
}
el('export').onclick=()=>{
  const lines=['seed,cell_id,ais_x_um,ais_y_um,threshold_factor,z_um,angle_rad,pitch_um,contact_w_um,contact_h_um,drive_cap,distance_law,range_um,drift,axon_um,relative_sensitivity,contact_id,status,target_threshold,rival_threshold'];
  cells.forEach((c,i)=>lines.push([el('seed').value,i+1,c.x,c.y,c.q,c.z,c.angle,data.pitch,data.w,data.h,data.cap,data.law,data.radius,data.uncertainty,data.length,data.strength,
    data.selected[i]<0?'':data.selected[i]+1,labels[data.status[i]],data.bestT[i],
    isFinite(data.rivals[i])?data.rivals[i]:(data.selected[i]<0?'not evaluated':'above search limit')].join(',')));
  download('culture-cells.csv',lines.join('\n')+'\n');
};
el('summary').onclick=()=>download('culture-study.json',{...study,currentSheet:{...summary(data),seed:+el('seed').value}});
el('toggle').onclick=()=>{el('length').value=data.length?0:300;render();};
el('reset').onclick=()=>{
  for(const s of selections)s.selectedIndex=Math.max(0,[...s.options].findIndex(o=>o.defaultSelected));
  update.reset();preset(3);
};
for(let i=71;i<=94;i++)el('seed').add(new Option(i,i));
selections.forEach(s=>s.onchange=render);
choices.forEach((b,i)=>b.onclick=()=>preset(i));
render();
el('summary').disabled=true;
async function start(){
  const embedded=el('study');
  if(embedded)study=JSON.parse(embedded.textContent);
  else{
    const response=await fetch('/models/cortex/validation/culture/study.json');
    if(!response.ok)throw Error('Missing study.');
    study=await response.json();
  }
  showBenchmark();el('summary').disabled=false;
}
start().catch(()=>{el('comparison').textContent='Could not load the benchmark. The local simulator is still available.';});
