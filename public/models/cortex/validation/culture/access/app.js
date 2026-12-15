import {views,names,sizes,aggregate,sumVector,phase} from './model.js';
import {paint} from './view.js';
export function start(D){
 const $=id=>document.getElementById(id),canvas=$('scene'),fmt=n=>n.toLocaleString('en-US');
 let c=D[0],frame,prev=null,drag=null,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const state={n:1000,kind:'base',scene:0,f:playing?0:1,letter:'A',spin:0};
 const pct=(n,m)=>m?(100*n/m).toFixed(1)+'%':'—';
 function table(headers,rows,index=-1){
   return '<table><thead><tr>'+headers.map(v=>'<th scope="col">'+v+'</th>').join('')+'</tr></thead><tbody>'+rows.map((v,i)=>'<tr class="'+(index===i?'active':'')+'">'+v.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 }
 function pick(select,choices,active){
   select.replaceChildren(...choices.map(([value,text])=>{const el=document.createElement('option');el.value=String(value);el.textContent=text;return el}));
   select.value=String(active);
 }
 function draw(){
   paint(canvas,c,state);$('progress').value=Math.round(state.f*1000);
   $('time').textContent=state.scene===0?(phase(state.f)/100).toFixed(2)+' ms':Math.round(state.f*100)+'%';
 }
 function tick(t){
   if(!playing)return;
   if(prev!==null)state.f=(state.f+Math.min(150,t-prev)/10000)%1;
   prev=t;draw();frame=requestAnimationFrame(tick);
 }
 function play(on){
   playing=on;cancelAnimationFrame(frame);prev=null;$('play').textContent=on?'Pause':'Play';
   if(on){if(state.f>=.999)state.f=0;frame=requestAnimationFrame(tick)}
 }
 function details(){
   const {scene,n,kind}=state,m=c.movies[kind+n];
   const label=['Population replay','Source position','Placement sensitivity','Population scaling'][scene];
   $('status').textContent=label;canvas.setAttribute('aria-label',label+' in culture '+state.letter);
   canvas.className=scene===0?'turn':'';
   Array.from($('views').children).forEach((v,i)=>v.setAttribute('aria-pressed',String(i===scene)));
   $('count').disabled=$('case').disabled=scene!==0;
   $('hint').textContent=['Drag to rotate or use ← and →','Five simulated positions','Exact isolated responses','Six simultaneous requests'][scene];
   $('explain').textContent=[
    'Dots are projected soma positions. Green marks a complete response to a request. Coral reports an unintended event, including those confined to a neurite. Timing is slowed for the early response.',
    'This example is the first sampled neuron isolated at baseline that failed after a 5 µm shift. All three virtual contacts move together. Yellow and blue indicate opposite signs of extracellular potential on the original plane.',
    'Both bars use the same target list and displacement directions. The fixed command keeps its original amplitude. Recalibration can fail to find any command within the search range.',
    'The two fractions use different denominators. The first asks how many targets responded fully. The second asks how many other cells had any detected event.'][scene];
   const card=(number,label,color='accent')=>'<div class="card"><b class="'+color+'">'+number+'</b><span>'+label+'</span></div>';
   let cards='',copy='',detail='';
   if(scene===0){
    cards=card(fmt(m.hit)+' / '+fmt(n),'Full target responses')+card(fmt(n-m.hit),'Targets short of full','amber')+card(n===10000?'—':fmt(m.extra),'Unintended cells','bad')+card(n===10000?'—':fmt(m.hidden),'Extras with no soma event','bad');
    copy='<p><strong>'+pct(m.hit,n)+' of targets responded fully.</strong> '+(n<10000?pct(m.extra,10000-n)+' of the other '+fmt(10000-n)+' cells had an event.':'Every neuron was requested. There is no off-target test in this command.')+'</p><p>'+fmt(m.drive)+' targets had fitted commands. '+fmt(m.body)+' requested cells had a soma event. '+fmt(m.tx)+' synaptic transmissions were delivered.</p>';
    const available=Object.keys(names).filter(k=>c.movies[k+n]);
    detail=table(['Same targets','Full','Extra','No soma'],available.map(k=>{const z=c.movies[k+n];return [names[k],fmt(z.hit),n===10000?'—':fmt(z.extra),n===10000?'—':fmt(z.hidden)]}),available.indexOf(kind));
   }else if(scene===1){
    const z=c.example;
    cards=card(z.cell,'Example neuron')+card((z.level*.05).toFixed(2)+' µA','Synthetic central current','amber');
    copy='<p><strong>One central source, two returns.</strong> Each return carries half the opposite current. Each return sits 15 µm from the center. The source starts 5 µm from the sampled initial segment.</p>';
    detail=table(['Shift','Full target','Extra','Exact'],z.frozen.map((v,i)=>[[0,2,5,10,20][i]+' µm',v[2]?'Yes':'No',v[3],v[2]&&!v[3]?'Yes':'No']));
   }else if(scene===2){
    const b=c.methods.base,q=c.shift[1];
    cards=card(b[6]+' / 32','Exact before translation')+card(q[1][6]+' / 32','Exact at 5 µm shift','amber');
    copy='<p>At a 5 µm shift, refitting found commands on '+q[2][1]+' targets and isolated '+q[2][6]+'. Recalibration is target-only. The full connected network decides which commands pass.</p>';
    detail=table(['Shift','Fixed','Refit','Unfitted'],c.shift.map(([d,f,r])=>[d+' µm',f[6],r[6],32-r[1]]));
   }else{
    const q=c.movies.base5000;
    cards=card(fmt(q.hit),'Of 5,000 requested cells')+card(fmt(q.extra),'Of 5,000 unrequested cells','bad');
    copy='<p>Each larger command includes the earlier targets. At 10,000 targets every cell has been requested, so a high response rate cannot demonstrate selectivity.</p>';
    detail=table(['Asked','Full','Extra','No soma'],sizes.map(n=>{const q=c.movies['base'+n];return [fmt(n),fmt(q.hit),n===10000?'—':fmt(q.extra),n===10000?'—':fmt(q.hidden)]}));
   }
   $('numbers').innerHTML=cards;$('live').innerHTML=copy;$('match').innerHTML=detail;
   $('compare').textContent=scene===0?'Compare all cultures ↓':'Return to population';
 }
 function change(){
   const available=Object.entries(names).filter(([key])=>c.movies[key+state.n]);
   if(!c.movies[state.kind+state.n])state.kind='base';
   pick($('case'),available,state.kind);state.f=playing?0:1;details();draw();
 }
 $('views').replaceChildren(...views.map((name,i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>{state.scene=i;change()};return b}));
 pick($('count'),sizes.map(v=>[v,fmt(v)]),state.n);
 $('case').onchange=e=>{state.kind=e.target.value;change()};
 $('count').onchange=e=>{state.n=Number(e.target.value);change()};
 $('culture').onchange=e=>{c=D[Number(e.target.value)];state.letter='ABC'[Number(e.target.value)];change()};
 $('play').onclick=()=>play(!playing);
 $('progress').oninput=()=>{play(false);state.f=Number($('progress').value)/1000;draw()};
 $('reset').onclick=()=>{state.spin=0;state.f=0;draw()};
 $('compare').onclick=()=>{if(!state.scene)$('groups').scrollIntoView({block:'center'});else{state.scene=0;change()}};
 canvas.onpointerdown=e=>{if(state.scene!==0)return;drag=e.clientX;canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(drag!==null){state.spin+=(e.clientX-drag)/150;drag=e.clientX;draw()}};
 canvas.onlostpointercapture=()=>{drag=null};
 canvas.onkeydown=e=>{if(state.scene===0&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();state.spin+=e.key==='ArrowLeft'?-.12:.12;draw()}};
 const groups=[];
 for(const n of sizes)for(const [k,label]of Object.entries(names)){
   if(!D[0].movies[k+n])continue;
   const a=aggregate(D,k,n),other=30000-a.n;
   groups.push([fmt(n),label,fmt(a.hit)+' / '+fmt(a.n),pct(a.hit,a.n),other?fmt(a.extra)+' / '+fmt(other):'—',other?pct(a.extra,other):'—',other?fmt(a.hidden):'—']);
 }
 $('groups').innerHTML=table(['Asked per culture','Condition','Full targets','Hit rate','Unintended','Extra rate','No soma'],groups);
 const a=aggregate(D,'base',1000),b=aggregate(D,'close',1000),z=aggregate(D,'closeOff',1000);
 $('contrast').textContent='At 1,000 targets per culture, moving closer added '+(b.hit-a.hit)+' full responses and reduced extras by '+(a.extra-b.extra)+' across the three cultures. With synapses disabled at 3.5 µm, '+z.extra+' extra cells still responded.';
 const rows=[['single','Single source · 5 µm'],['base','Local returns · 5 µm'],['weak','5 µm · 90% current'],['rotated','5 µm · rotated'],['close','Local returns · 3.5 µm']];
 $('trials').innerHTML=table(['Design','Full / 96','Extra cells','No soma','Exact / 96','Exact rate'],rows.map(([key,label])=>{
   const u=sumVector(D.map(c=>c.methods[key]));return [label,u[2],u[3],u[4],u[6],pct(u[6],u[0])];
 }));
 const fit=sumVector(D.map(c=>c.picks.base)),near=sumVector(D.map(c=>c.picks.close));
 $('fits').textContent='Target-only fits succeeded for '+fmt(fit[0])+' of 30,000 cells at 5 µm and '+fmt(near[0])+' at 3.5 µm. Only the 96 sampled cells were tested individually against their full networks. The fitting stage cannot measure off-target responses. At the earlier 0.50 µA cap, the same search found a passing level for '+fmt(fit[1])+' at 5 µm and '+fmt(near[1])+' at 3.5 µm with local returns.';
 $('errors').innerHTML=table(['Shift','Fixed','Refit','No fit'],D[0].shift.map(([d],i)=>{
   const a=sumVector(D.map(c=>c.shift[i][1])),r=sumVector(D.map(c=>c.shift[i][2]));return [d+' µm',a[6],r[6],r[0]-r[1]];
 }));
 $('masks').innerHTML=table(['Culture','5 µm','3.5 µm'],D.map((c,i)=>['ABC'[i],c.masks[6]+' / 30',c.nearMasks[6]+' / 30']));
 $('nearShift').innerHTML=table(['Shift','Fixed','Refit','No fit'],D[0].nearShift.map(([d],i)=>{
   const a=sumVector(D.map(c=>c.nearShift[i][1])),r=sumVector(D.map(c=>c.nearShift[i][2]));return [d+' µm',a[6],r[6],r[0]-r[1]];
 }));
 const count=D.reduce((s,c)=>s+c.overlap.base.tissue,0);
 $('geometry').textContent='If each 3 µm radius source and both returns occupied solid space, '+fmt(count)+' of 30,000 three-contact units at 5 µm would intersect at least one modeled soma or a different neuron’s axon. An overlap count cannot predict injury.';
 change();play(playing);document.fonts.ready.then(draw);
}
