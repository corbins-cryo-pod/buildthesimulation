import {methods,names,focusOrder,focalStats,paint,remoteTrial,stepAt} from './model.js';
import {header,scoreTrials} from './trials.js';
const el=id=>document.getElementById(id),sum=a=>a.reduce((s,v)=>s+v,0);
function table(labels,rows,selected=-1){
 const fields=(r,k)=>r.map(v=>'<'+k+'>'+v+'</'+k+'>').join('');
 return '<table><thead><tr>'+fields(labels,'th')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr'+(i===selected?' class="active"':'')+'>'+fields(r,'td')+'</tr>').join('')+'</tbody></table>';
}
function reports(D){
 const C=D.cultures,A=C[0],V=A.designs.virtual;
 const total=(m,k)=>sum(C.map(c=>c.designs[m][k].length));
 el('coverage').innerHTML=table(['Layout','A','B','C','Total','Both grids'],methods.map(m=>[names[m],...C.map(c=>c.designs[m].fine.length),total(m,'fine'),total(m,'shared')]));
 const median=values=>{const a=values.slice().sort((x,y)=>x-y);return ((a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2).toFixed(1)};
 el('depth').innerHTML=table(['Layout','Depth µm','≥100 µm','Soma µm','Axon µm'],methods.map(k=>{
   const v=C.flatMap(c=>c.designs[k].anatomy);
   return [names[k],median(v.map(r=>r[1])),v.filter(r=>r[1]>=100).length,...[2,3].map(j=>median(v.map(r=>r[j])))];
 }));
 el('rescue').innerHTML=table(['Layout','Retests','Extra IDs','A / B / C','Total'],methods.map(k=>{
    const counts=C.map(c=>c.designs[k].fine.length+c.designs[k].added.length);
    return [names[k],sum(C.map(c=>c.designs[k].alternatives)),total(k,'added'),counts.join(' / '),sum(counts)];
 }));
 el('control').textContent='In A, '+A.designs.shank.fine.length+' neurons passed with shanks. Keeping the same displaced anatomy and removing only the solid supports and sheath left '+A.designs.fixed.fine.length+'. Restoring the original cells and axon paths brought that to '+V.fine.length+'. Each layout was recalibrated.';
 el('intersect').textContent='Of '+total('virtual','fine')+' successes with floating contacts, '+total('virtual','intersect')+' used a patch crossing at least one soma. In the floating lattice, '+total('lattice','intersect')+' of '+total('lattice','fine')+' did. Even a vanishingly thin contact could interfere with tissue.';
 el('refinement').textContent='Culture A · Floating contacts. The same '+V.proposed+' settings produced '+V.coarse.length+' isolated targets at 5 µm, '+V.fine.length+' at 2.5 µm and '+V.refined.length+' at 1.25 µm. Only '+V.shared.filter(id=>V.refined.includes(id)).length+' passed on all three grids. The finest grid was tested only for this layout and culture. Two-grid agreement is a sensitivity check, and does not establish convergence.';
 el('focal').innerHTML=table(['Width','Shift','Full targets','Extras','Exact'],[4,3,2,0,1].map(j=>{
  const z=focalStats(C,j);return [[6,6,15,30,60][j]+' µm',(j===1?10:0)+' µm',z.hit+' / '+z.n,z.extra,z.clean+' / '+z.n];
 }));
 el('external').innerHTML=table(['V/m','Electric','Induction'],[75,200,400].map(x=>[x,...['electric','induction'].map(k=>{
  const v=D.remote.filter(s=>s.kind===k&&Math.abs(s.level)===x).map(s=>s.any);
  return Math.min(...v)===Math.max(...v)?v[0]:Math.min(...v)+'–'+Math.max(...v);
 })]));
 el('threshold').innerHTML=table(['Field','−1%','Onset','+1%'],['Electric x','Induced z'].map((n,i)=>[n,...D.near.slice(3*i,3*i+3).map(t=>t.any)]));
 el('thresholdText').textContent='At the estimated onset, the electric field isolated cell '+D.near[1].ids[0]+' and the induced field isolated cell '+D.near[4].ids[0]+'. The search made no request for a particular ID. A single responder alone cannot establish independent targeting.';
 const B=D.benchmark,ranges=v=>[...new Set(v.predictions.map(p=>p[0]))].join(', ');
 el('clamp').innerHTML=table(['Sweep','Measured','Original','Revised'],Object.entries(B.sweeps).map(([s,x])=>[s,x.recorded,ranges(x),ranges(B.alternative[s])]));
 el('velocity').textContent='The original model’s voltage peak traveled at '+B.gains[0].mean.toFixed(3)+' m/s in a short segment but fell below 0 mV along the trunk. We compared eight gains. Raising distal sodium conductance 2.5-fold gave '+B.gains.find(x=>x.gain===2.5).mean.toFixed(3)+' m/s and preserved 0 mV crossings. The goal was a published mean of 0.41 m/s. This is a fit to a related measure, not independent validation.';
 const fast=D.sensitivity;
 el('sensitivity').textContent='After recalibration in A, shanks changed from '+A.designs.shank.fine.length+' to '+fast.shank.fine.length+' isolated targets. Floating contacts changed from '+V.fine.length+' to '+fast.virtual.fine.length+'. With exact 6 µm focus, '+focalStats([A],0).clean+' of 32 initially passed and '+focalStats([{focus:D.repeat}],0).clean+' passed in the revised model. Neither family reproduced sustained firing in sweeps 51, 54 and 58.';
 el('human').innerHTML=table(['Specimen','Tips','Soma events','Most tips active','Soma control'],D.human.map(h=>[h.spec,h.terminals,h.tests.slice(2).filter(x=>x.soma).length+' / 8',Math.max(...h.tests.slice(2).map(x=>x.tips)),h.tests[1].soma?'Pass':'Miss']));
}
function trialUI(){
 const box=el('input'),state=el('trialState'),out=el('trialResult');
 function clean(){state.textContent='';out.innerHTML=''}
 function display(){
  clean();
  try{
   const scores=scoreTrials(box.value);
   const keys=[...new Set(scores.map(v=>v.culture))];
   const rows=[];
   for(const c of keys)for(const sham of [false,true]){
    const v=scores.filter(r=>r.culture===c&&r.sham===sham);if(!v.length)continue;
    rows.push([c+(sham?' · sham':''),v[0].n,v.filter(z=>z.exact).length+' / '+v.length,sham?'—':sum(v.map(z=>z.hits))+' / '+sum(v.map(z=>z.asked)),sum(v.map(z=>z.extra)),sum(v.map(z=>z.hidden))]);
   }
   state.textContent=scores.length+' rows scored · '+(keys.every(c=>scores.some(z=>z.culture===c&&z.sham))?'Shams included':'Some cultures lack shams');
   out.innerHTML=table(['Culture','Monitored','Exact','Hits','Extras','No soma'],rows);
  }catch(e){state.textContent=e.message}
 }
 el('score').onclick=display;
 box.oninput=clean;
 el('demo').onclick=()=>{
   box.value=[header,'SYNTHETIC,1,A,1,1|2|3,1,1,1','SYNTHETIC,2,A,1,1|2|3,1,1,1|3','SYNTHETIC,3,sham,-,1|2|3,-,-,-'].join('\n');display();
 };
 el('clear').onclick=()=>{clean();box.value='';el('file').value=''};
 el('template').onclick=()=>{const a=document.createElement('a');a.href='data:text/csv;charset=utf-8,'+encodeURIComponent(header+'\n');a.download='field-trials.csv';a.click()};
 el('file').onchange=async e=>{
   const file=e.target.files?.[0];if(!file)return;
   clean();box.value='';
   if(file.size>10000000){state.textContent='Split the log into files of at most 10 MB.';return}
   try{box.value=await file.text();display()}catch{state.textContent='Could not read this file.'}
 };
}
export function start(D){
 const canvas=el('scene'),slider=el('progress'),culture=el('culture');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let mode=0,phase=0,idx=0,angle=0,f=reduced?1:0,playing=false,prev=0,drag=null,frame=0;
 const choices=[['Surface','Shanks','Floating','Lattice'],['60 µm','30 µm','15 µm','6 µm','Shifted'],['E · 75','E · 200','E · 400','B · 75','B · 200','B · 400']];
 const size=()=>choices[mode].length;
 function describe(){
  const c=D.cultures[mode===2?0:idx],box=el('switch');
  culture.disabled=mode===2;culture.value=String(mode===2?0:idx);
  for(const b of el('chapters').querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.dataset.mode===mode));
  if(box.dataset.mode!==String(mode)){
    box.replaceChildren(...choices[mode].map((name,i)=>{
      const b=document.createElement('button');b.textContent=name;b.onclick=()=>{phase=i;f=playing?0:1;describe();draw()};return b;
    }));
    box.dataset.mode=String(mode);
  }
  [...box.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===phase)));
  let title,body,rows,call,caption;
  if(mode===0){
    const m=methods[phase],z=c.designs[m];
    title=z.fine.length+' of 10,000 isolated';
    body=[
     'Eight surface rows place all current sources outside the tissue volume. Each row has 32 contacts at 10 µm pitch. The rows are 60 µm apart.',
     'Each shank carries 32 contacts measuring 5 × 9 µm. The model removes overlapping somas and redirects axons around the supports.',
     'Keep every contact at its original location. Let current escape from both faces and restore the intact culture. The internal sources have no solid body.',
     'Distribute 256 zero-volume contacts in an 8 × 8 × 4 lattice. Each layer is 125 µm from the next. These sources have no physical route to a driver.'
    ][phase];
    rows=table(['Design','Isolated','Both grids'],methods.map(k=>[names[k],c.designs[k].fine.length,c.designs[k].shared.length]),phase);
    call=phase<2?'Each mark represents a separate command. '+z.shared.length+' neurons passed with unchanged settings at both 2.5 and 5 µm resolution.':z.intersect.length+' of these '+z.fine.length+' successful commands used a contact intersecting a cell body. This layout is a computational control.';
    caption='Rotate by dragging. Each point marks a soma. The map combines separate trials.';
  }else if(mode===1){
    const j=focusOrder[phase],r=c.focus.examples[j],tot=focalStats(D.cultures,j);
    title=tot.clean+' of 96 exact trials';
    body=r.offset?'Keep the narrow setting and shift the center by 10 µm in a random direction. No recalibration follows the shift.':'Target a different axon initial segment in each trial. The ideal Gaussian potential has a standard deviation of '+r.sigma+' µm. A local screen chooses the lowest tested magnitude producing a full response.';
    rows=table(['Width','Hits','Extras','Exact'],focusOrder.map((k,i)=>{const u=focalStats(D.cultures,k);return [choices[1][i],u.hit,u.extra,u.clean]}),phase);
    call='Shown here · Cell '+r.target+(r.hit?' responded fully. ':' missed the full-response criterion. ')+r.extra.length+' extra cells responded across the 3D culture. The counters include cells outside the zoomed view.';
    caption='First detections persist. The camera shows a 116 µm neighborhood. Playback accelerates after 3 ms.';
  }else{
    const r=remoteTrial(D,phase);
    title=r.any.toLocaleString('en-US')+' cells responded';
    body=phase<3?'One ideal uniform electric field passes through culture A. The arrows show the field direction for the positive setting.':'An ideal change in magnetic field creates a circulating electric field. Each axonal and dendritic segment experiences a different voltage integral.';
    rows=table(['Field · V/m','Any','Full'],choices[2].map((label,i)=>{const z=remoteTrial(D,i);return [label,z.any,z.full]}),phase);
    call='Near the first-response threshold, one cell responded alone. We did not choose that cell in advance. The complete experiment includes both signs on all three axes.';
    caption='Final responses in A. E shows a uniform electric field. B shows the induced electric field. Values are reference magnitudes in V/m.';
  }
  el('heading').textContent=title;el('context').textContent=body;el('table').innerHTML=rows;el('reading').textContent=call;el('caption').textContent=caption;
  el('sample').textContent=mode===1?'96 INDIVIDUAL TESTS   /   32 PER CULTURE':'CULTURE '+(mode===2?'A':'ABC'[idx])+'   /   500 µm CUBE   /   15 ms READOUT';
 }
 function draw(){
   paint(canvas,D,idx,mode,phase,f,angle);
   slider.value=Math.round(1000*(phase+f)/size());slider.setAttribute('aria-valuetext',choices[mode][phase]+(mode===1?' at '+(stepAt(f)/100).toFixed(2)+' ms':''));
   el('play').textContent=playing?'Pause':'Play';
 }
 function stop(){playing=false;cancelAnimationFrame(frame)}
 function tick(now){
   if(!playing)return;
   f+=prev?Math.min(90,now-prev)/(mode===1?5600:4100):0;prev=now;
   if(f>=1){
     if(phase===size()-1){f=1;stop()}
     else{phase++;f=0;describe()}
   }
   draw();if(playing)frame=requestAnimationFrame(tick);
 }
 function run(){stop();playing=true;prev=0;if(f>=1){f=0;if(phase===size()-1)phase=0;describe()}frame=requestAnimationFrame(tick)}
 el('play').onclick=()=>{if(playing)stop();else run();draw()};
 slider.oninput=()=>{stop();const pos=+slider.value*size()/1000;phase=Math.min(size()-1,Math.floor(pos));f=pos-phase;describe();draw()};
 culture.onchange=()=>{idx=+culture.value;angle=0;describe();draw()};
 for(const b of el('chapters').querySelectorAll('button'))b.onclick=()=>{mode=+b.dataset.mode;phase=0;angle=0;f=reduced?1:0;stop();if(!reduced)run();describe();draw()};
 el('reset').onclick=()=>{angle=0;draw()};
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX};
 canvas.onpointermove=e=>{if(drag!==null){angle+=(e.clientX-drag)*.01;drag=e.clientX;draw()}};
 canvas.onlostpointercapture=()=>{drag=null};
 canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();angle+=e.key==='ArrowLeft'?-.14:.14;draw()}};
 reports(D);trialUI();el('loading').hidden=true;describe();if(!reduced)run();draw();document.fonts.ready.then(draw);
}
export function attach(D,R){
 D.shanks=R.layout;
 D.cultures.forEach((c,i)=>{
   if(c.seed!==R.cultures[i].seed)throw Error('Mismatched cell positions');
   c.xyz=R.cultures[i].xyz;c.omitted=R.cultures[i].omitted;
 });
 return D;
}
