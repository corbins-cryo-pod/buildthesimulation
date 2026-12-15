import {method,schedule,rows} from './model.js';
import {paint} from './view.js';
export function start(D){
 const el=id=>document.getElementById(id),num=x=>x.toLocaleString('en-US'),pct=(n,d)=>(100*n/d).toFixed(2)+'%';
 const all=rows(D),by=Object.fromEntries(all.map(m=>[m.key,m])),A='guard_1000_4_100',B='guard_5000_5_100';
 const base='fixed_1000_1_100',split='fixed_1000_4_100',raw='joint_1000_4_100',matched='equal_1000_4_100';
 const featured=[['All at once',base],['Timing only',split],['Field fit',raw],['Active check',A],['5,000 targets',B],['Synapses off','off'+B]];
 let index=0,key=A,view=0,f=1,spin=0,drag=null,frame=null,last=null;
 const selected=()=>D[index].byKey[key];
 const command=m=>m.n===5000?'dense':m.offset?'second':'first';
 function options(id,list,active){
  const box=el(id);
  box.replaceChildren(...list.map(([id,title])=>{
   const opt=document.createElement('option');opt.value=String(id);opt.textContent=title;return opt;
  }));
  box.value=String(active);
 }
 function buttons(id,labels,fn){
  el(id).replaceChildren(...labels.map((text,i)=>{
   const b=document.createElement('button');b.textContent=text;b.onclick=()=>fn(i);return b;
  }));
 }
 function draw(){
  paint(el('scene'),D[index],{key,view,spin,f,letter:'ABC'[index]});
  el('progress').value=Math.round(f*2200);el('time').textContent=(f*22).toFixed(2)+' / 22 ms';
 }
 function stop(){
  if(frame!==null)cancelAnimationFrame(frame);
  frame=null;last=null;el('play').textContent='Play';
 }
 function tick(ms){
  if(last!==null)f=Math.min(1,(Math.pow(f,1/1.65)+Math.min(100,ms-last)/9200)**1.65);
  last=ms;draw();
  if(f>=1)stop();else frame=requestAnimationFrame(tick);
 }
 function play(){
  if(frame!==null){stop();return}
  if(f>=1)f=0;
  el('play').textContent='Pause';frame=requestAnimationFrame(tick);
 }
 function table(records,clickable){
  let s='<table><thead><tr><th>Schedule</th><th>Current</th><th>Hits</th><th>≤3.5 ms</th><th>Early</th><th>Extras</th><th>Full extras</th><th>p95 ms</th></tr></thead><tbody>';
  let previous;
  for(const r of records){
   if(clickable&&command(r)!==previous){
    previous=command(r);
    s+='<tr><td colspan="8" class="note">'+(r.offset?'Set 2 · ':r.n===5000?'Dense · ':'Set 1 · ')+num(3*r.n)+' requested across three cultures</td></tr>';
   }
   const title=r.k===1?'Together':r.k+' groups · '+r.gap/100+' ms';
   s+='<tr'+(r.key===key?' class="active"':'')+'><td>'+(clickable?'<button data-key="'+r.key+'">'+title+'</button>':title)+'</td><td>'+method(r)+'</td>';
   for(const v of [r.hit,r.prompt,r.early,r.extra,r.extraFull])s+='<td>'+num(v)+'</td>';
   s+='<td>'+r.p95.toFixed(2)+'</td></tr>';
  }
  return s+'</tbody></table>';
 }
 function muteSummary(id){
  const trials=D.flatMap(c=>c.byKey[id].omit);
  const total=k=>trials.reduce((s,r)=>s+r[k],0);
  const n=total('n'),any=total('any'),full=total('full'),hits=total('hit'),silent=total('silent');
  return '<div><h3>'+num(n/3)+' targets per culture</h3><b>'+pct(any,n)+'</b> with an event when muted'+
   '<div class="track"><i style="width:'+pct(full,n)+'"></i><i style="width:'+pct(any-full,n)+'"></i></div>'+
   '<p><span class="bad">'+num(full)+' full</span> and <span class="amber">'+num(any-full)+' partial</span> among '+num(n)+' muted cells.</p>'+
   '<p>Of '+num(hits)+' original hits, '+num(silent)+' went entirely quiet when their group was omitted.</p>'+
   '<button data-key="'+id+'">Watch omissions ↑</button></div>';
 }
 function reports(){
  const r=by[A],s=by[split],b=by[base],e=by[matched],c=by['guardcheck_1000_4_100'];
  el('conclusion').innerHTML='Splitting the original command into four groups lowered unintended responses from <strong>'+num(b.extra)+' to '+s.extra+'</strong>. The joint fit with an active check brought them down to <strong>'+r.extra+'</strong> while '+num(r.hit)+' of 3,000 requested cells met the timing and propagation criteria. That is '+pct(r.hit,3000)+' target coverage. All three cultures still had unintended responses.';
  el('controlResult').textContent='At the same total current per group, the corrected fit delivered '+(r.hit-e.hit)+' more hits and '+(e.extra-r.extra)+' fewer unintended responses than uniform scaling. In set 2, the corrected fit produced '+num(c.hit)+' hits and '+c.extra+' unintended responses. Experiments with 2 ms spacing had fewer extra cells overall, yet more full unintended responses.';
  el('muted').innerHTML=muteSummary(A)+muteSummary(B);
  el('causal').textContent='A muted group can still receive stimulation from the other groups and synaptic input. Each row in the omission replay represents a separate run from rest. This comparison cannot tell which member of a group caused a response.';
  const on=by[B],off=by['off'+B];
  const groups=id=>Array.from({length:5},(_,j)=>D.reduce((s,c)=>s+c.byKey[id].per[j],0));
  const connected=groups(B),muted=groups('off'+B);
  el('byGroup').innerHTML='<table><thead><tr><th>Of 3,000 targets per group</th>'+connected.map((_,j)=>'<th>'+j+' ms</th>').join('')+'</tr></thead><tbody>'+
    [['Connected',connected],['Synapses off',muted]].map(([name,series])=>'<tr><td>'+name+'</td>'+series.map((v,j)=>'<td class="'+(j===4?'note':'')+'">'+num(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  el('lastGroup').textContent='In the fifth group, only '+pct(connected[4],3000)+' of targets met the criteria with synapses active. Disabling transmission raised that to '+pct(muted[4],3000)+' with exactly the same currents.';
  el('dense').textContent='At 5,000 targets per culture the corrected five-group fit reached '+pct(on.hit,15000)+' of targets, and '+pct(on.extra,15000)+' of the other cells registered an event. Disabling transmission while keeping those exact currents reduced unintended events to '+pct(off.extra,15000)+'. This is the net effect of the modeled network.';
 }
 function select(next,which=view){
  stop();key=next;f=1;
  const m=selected(),mode=command(m);view=which===3&&!m.omit?0:which;
  el('count').value=mode;
  const sorted=[...all].sort((a,b)=>a.offset-b.offset||a.n-b.n||a.k-b.k||a.gap-b.gap||b.on-a.on);
  options('case',sorted.filter(t=>command(t)===mode).map(t=>[t.key,schedule(t)+'  /  '+method(t)]),key);
  for(const [i,b] of Array.from(el('views').children).entries())b.setAttribute('aria-pressed',String(i===view));
  for(const [i,b] of Array.from(el('presets').children).entries())b.setAttribute('aria-pressed',String(featured[i][1]===key));
  el('hint').textContent=['Drag to turn the culture','Horizontal axis in milliseconds','One column per group','Set 1 or dense · active check · 1 ms spacing'][view];
  el('explain').textContent=['Each dot locates a soma. The first event in any part of an unintended cell turns its dot coral.','Blue bands mark pulse windows. Mint marks completion and coral marks first unintended events.','The gray marks show the original current. Color shows the outcome for the selected fit.','The left column shows qualifying hits with all groups driven. The right shows any detected response when that row alone is muted.'][view];
  el('scene').className=view===0?'turn':'';
  el('status').textContent='CULTURE '+'ABC'[index]+'  /  SEED '+D[index].seed+'  /  '+(m.on?'CONNECTED':'SYNAPSES OFF');
  el('context').textContent=method(m)+' · '+(view===3?'omission test':'final counts');
  const card=(x,name,tone='')=>'<div class="card"><b class="'+tone+'">'+x+'</b><span>'+name+'</span></div>';
  el('numbers').innerHTML=card(pct(m.hit,m.n),num(m.hit)+' qualifying hits','accent')+card(num(m.extra),'extras among '+num(10000-m.n),'bad')+card(m.early,'targets responding early','amber')+card(m.p95.toFixed(2)+' ms','95% of hits complete');
  el('live').innerHTML='<p><strong>'+num(m.prompt)+'</strong> hits completed within 3.5 ms of their own onset. Of the extras, '+num(m.extraFull)+' passed the full test and '+num(m.hidden)+' had no detected soma event.</p><p>'+num(m.pulseExtra)+' extras first registered during a later pulse window. The largest group used '+m.peak.toFixed(2)+' model µA summed across its central sources.</p>';
  const pair=key.startsWith('offguard')?key.slice(3):key.startsWith('offjoint')?key.slice(3):key.startsWith('off_')?key.replace('off_','fixed_'):key.startsWith('fixed_')?key.replace('fixed_','off_'):'off'+key;
  const reference=(m.offset?'checkfixed':'fixed')+'_'+m.n+'_'+m.k+'_'+m.gap;
  const dest=by[pair]?pair:reference!==key?reference:(m.offset?'checkfixed':'fixed')+'_'+m.n+(m.k===1?'_4_100':'_1_100');
  el('control').textContent=by[pair]?(m.on?'Disable synapses':'Enable synapses'):reference===key?(m.k===1?'Four groups':'All at once'):'Use calibration';
  el('control').onclick=()=>select(dest);
  el('groups').innerHTML=table([base,split,raw,matched,A,'guard_1000_4_200','guard_1000_8_100','off'+A].map(k=>by[k]),false);
  el('trials').innerHTML=table(sorted,true);draw();
 }
 function follow(ev,omission){
  if(!ev.target.dataset?.key)return;
  select(ev.target.dataset.key,omission?3:0);el('views').scrollIntoView({block:'start'});play();
 }
 el('muted').onclick=e=>follow(e,true);el('trials').onclick=e=>follow(e,false);
 options('culture',D.map((c,i)=>[i,'ABC'[i]]),0);
 options('count',[['first','1,000 · Set 1'],['second','1,000 · Set 2'],['dense','5,000 · Dense']],'first');
 el('culture').onchange=e=>{index=Number(e.target.value);select(key)};
 el('case').onchange=e=>select(e.target.value);
 el('count').onchange=e=>select(({first:A,dense:B,second:'guardcheck_1000_4_100'})[e.target.value]);
 buttons('presets',featured.map(x=>x[0]),i=>{select(featured[i][1],0);play()});
 buttons('views',['3D culture','Event timing','Currents','Omit a group'],i=>{
  if(i===3&&!selected().omit){select(selected().n===5000?B:A,3);return}
  const pos=f;select(key,i);f=pos;draw();
 });
 el('play').onclick=play;
 el('reset').onclick=()=>{stop();f=0;spin=0;draw()};
 el('progress').oninput=()=>{stop();f=+el('progress').value/2200;draw()};
 el('compare').onclick=()=>el('trialSection').scrollIntoView({block:'start'});
 const canvas=el('scene');
 canvas.onpointerdown=e=>{if(!view){canvas.setPointerCapture(e.pointerId);drag=e.clientX}};
 canvas.onpointermove=e=>{if(drag!==null){spin+=(e.clientX-drag)/110;drag=e.clientX;draw()}};
 canvas.onlostpointercapture=()=>{drag=null};
 canvas.onkeydown=e=>{if(!view&&['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();spin+=e.key==='ArrowRight'?.16:-.16;draw()}};
 reports();select(A);
 document.fonts?.ready.then(draw);
}
