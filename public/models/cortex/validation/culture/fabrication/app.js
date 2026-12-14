import {defaults,qualify,mechanics,lead,budgets,neck,totals} from './model.js';
import {scenes,paint} from './view.js';
export function start(D){
 const $=id=>document.getElementById(id);
 const state={k:128,scene:0,index:0,f:.1,pick:-1,spin:0,rules:{...defaults}};
 const canvas=$('scene'),r=state.rules;
 let play=!matchMedia('(prefers-reduced-motion: reduce)').matches,prev=null,frame=0,origin=null;
 function make(tag,text){const el=document.createElement(tag);el.textContent=text;return el}
 function button(text,action){const e=make('button',text);e.onclick=action;return e}
 function choice(id,items,action){$(id).replaceChildren(...items.map((name,i)=>button(name,()=>action(i))))}
 function mark(id,i){Array.from($(id).children).forEach((v,j)=>v.setAttribute('aria-pressed',String(j===i)))}
 function table(labels,rows){return '<table><thead><tr>'+labels.map(n=>'<th scope="col">'+n+'</th>').join('')+'</tr></thead><tbody>'+rows.map(v=>'<tr class="'+(v[0]===state.k?'active':'')+'">'+v.map(n=>'<td>'+n+'</td>').join('')+'</tr>').join('')+'</tbody></table>'}
 const selected=()=>D.routes.find(v=>v.budget===state.k);
 function draw(){paint(canvas,D,state);$('progress').value=Math.round(state.f*1000)}
 function tick(t){
  if(!play)return;
  state.f=(state.f+(prev===null?0:Math.min(100,t-prev))/9500)%1;prev=t;
  draw();frame=requestAnimationFrame(tick);
 }
 function setPlay(v){
  play=v;prev=null;cancelAnimationFrame(frame);
  $('play').textContent=play?'Pause':'Play';
  if(play)frame=requestAnimationFrame(tick);
 }
 const specs=[
  ['line','Minimum line',.1,2.5,.01,'µm'],['gap','Minimum gap',.1,2.5,.01,'µm'],
  ['bias','Full-width error',0,.4,.01,'µm'],['overlay','Opening overlay',0,1,.01,'µm'],
  ['sheet','Sheet resistance',.05,2,.05,'Ω/□'],['modulus','Polymer modulus',.1,5,.1,'GPa'],
  ['thick','Film thickness',2.5,12,.25,'µm'],['yieldRate','Single lead pass rate',98,100,.01,'%']
 ];
 const controls={};r.yieldRate=99.9;
 for(const [id,label,min,max,step,unit]of specs){
   const el=make('label',label),out=make('output',''),input=make('input','');
   Object.assign(input,{min,max,step,type:'range',id});input.setAttribute('aria-label',label);
   input.oninput=()=>{r[id]=Number(input.value);update()};
   el.replaceChildren(make('span',label),out,input);
   controls[id]={out,input,unit,step};$('parameters').appendChild(el);
 }
 choice('presets',['1.50 µm','0.80 µm','0.40 µm','0.20 µm','Reset all'],i=>{
   if(i===4)Object.assign(r,defaults,{yieldRate:99.9});
   else r.line=r.gap=[1.5,.8,.4,.2][i];
   update();
 });
 function update(){
  const {k,scene,index}=state,d=selected(),s=D.samples[index],z=s.cases[k],q=qualify(d,r),m=mechanics(d,r),e=lead(d,r);
  for(const [id,{out,input,unit,step}]of Object.entries(controls)){
   input.value=r[id];out.textContent=r[id].toFixed(step===.1?1:2)+' '+unit;
  }
  mark('pick',budgets.indexOf(k));mark('modes',scene);
  const tight=q.margins.indexOf(Math.min(...q.margins)),limit=['line width','trace spacing','opening enclosure','polymer edge'][tight];
  $('status').className=q.ok?'':'fail';
  $('status').innerHTML='<h2>'+k+' sites '+(q.ok?'fit these rules':'fail these rules')+'</h2><p>'+d.n+' leads per face × 2 faces × 4 shanks. '+(q.ok?'Smallest margin is '+q.margins[tight].toFixed(3)+' µm for '+limit+'.':'Check '+q.reasons.join(' and ').toLowerCase()+'. Largest deficit is '+(-q.margins[tight]).toFixed(3)+' µm.')+'</p>';
  $('scores').innerHTML=[[d.minWidth.toFixed(3)+' µm','Narrowest metal path'],[d.space.toFixed(3)+' µm','Closest lead spacing'],[z.ids.length+' / 10,000','Isolated individually · '+'ABC'[index]],[z.stable.length+' / '+z.ids.length,'Retained at 90% drive']].map(([n,label])=>'<div class="card"><b>'+n+'</b><span>'+label+'</span></div>').join('');
  $('live').innerHTML='<p><strong>'+m.ratio.toFixed(2)+'× the rigidity of bare film</strong> at this thickness. Estimated bending stiffness is '+m.rigidity.toFixed(3)+' × 10⁻¹² N·m². At a 1 mm bend radius the outer metal strain is '+m.strain.toFixed(3)+'%.</p><p><strong>'+Math.round(e.low)+'–'+Math.round(e.ohm)+' Ω</strong> of trace resistance per lead. If each lead independently passes '+r.yieldRate.toFixed(2)+'% of the time, '+(100*Math.pow(r.yieldRate/100,k)).toFixed(1)+'% of arrays would have every lead intact. This illustration ignores common defects.</p><small>Neural results always use 5 µm ribbons. Sliders update the engineering estimates only.</small>';
  $('compare').innerHTML=table(['Sites','Pitch µm','Leads / face','Path µm','Gap µm','Worst R Ω','Tail mm','Rules'],D.routes.map(a=>{
   const test=qualify(a,r);
   return [a.budget,a.pitch,a.n,a.minWidth.toFixed(3),a.space.toFixed(3),Math.round(lead(a,r).ohm),(a.landingWidth/1000).toFixed(2),test.ok?'<span class="pass">Pass</span>':'<span class="fail">Fail</span>'];
  }));
  $('packing').innerHTML='At '+k+' sites, the straight neck needs at least <strong>'+neck(k,r).toFixed(1)+' µm</strong> with one routing layer per face or <strong>'+neck(k,r,2).toFixed(1)+' µm</strong> with two. The drawn ribbon is 25 µm wide. This estimate allows the selected line and gap limits plus error on each.';
  $('tail').innerHTML='One ribbon widens to <strong>'+(d.landingWidth/1000).toFixed(2)+' mm</strong> at its terminal row. Four laid side by side span '+(4*d.landingWidth/1000).toFixed(2)+' mm before clearances. The simulated volume is only 0.50 mm wide.';
  const bank=Math.min(Number($('drivers').value),d.n);
  for(const option of $('drivers').children)option.disabled=Number(option.textContent)>d.n;
  if(Number($('drivers').value)>d.n)$('drivers').value=String(d.n);
  $('driverUse').innerHTML='The '+z.ids.length+' individual settings for culture '+'ABC'[index]+' collectively used <strong>'+z.used.length+' of '+k+' contacts</strong>. The useful sites were identified after calibration. Simultaneous demand depends on the requested group.';
  $('switches').innerHTML='Eight independent switch matrices would require <strong>'+bank*8+' drivers and '+bank*k+' switch positions</strong> for full connectivity within each face. All '+k+' shank traces remain.';
  $('demand').innerHTML=z.together?table(['Targets','Active leads','Peak / face','Fits bank'],z.together.map(o=>{
    const maximum=Math.max(...o.drivers);
    return [o.asked.length,o.drivers.reduce((a,b)=>a+b,0),maximum,maximum<=bank?'<span class="pass">Yes</span>':'<span class="fail">No</span>'];
  })):'<p>There were no group replays at this density.</p>';
  $('neural').innerHTML=table(['Sites','Isolated / 30,000','Reach','Depth ≥100 µm','At 90% drive','8-cell subsets','16-cell groups'],budgets.map(n=>{
    const t=totals(D.samples,n);
    return [n,t.all,(t.all/300).toFixed(3)+'%',t.deep,t.stable,t.trials?t.passed+' / '+t.trials:'—',t.attempts?t.exact+' / '+t.attempts:'—'];
  }));
  $('groupTitle').textContent='Culture '+'ABC'[index]+' · '+k+' sites';
  $('group').innerHTML=z.together?
    table(['Asked','Hits','Missed','Extras','No soma¹'],z.together.map(o=>[o.asked.length,o.hit.length,o.miss.length,o.extra.length,o.hidden.length]))+'<p>¹ Unintended cells with a compartment event and no soma event. They are included in extras.</p>':
    '<p>At 32 sites the trial set covered individual commands only.</p>';
  const instructions=['Follow the highlighted conductor on the front face. Select a lead to center its window. The 5 × 7 µm exposure leaves a 0.75 µm metal border inside each pad.','The highlighted lead flares toward one terminal. The number of squares includes the projected width through the fan. Select a lead to hold the highlight.','The two metal layers are symmetric about the neutral plane. Drag sideways or use arrow keys to change the view. The animation separates layers for inspection.','Each dot shows the soma of a cell in the model. Green marks individual successes retained at 90% drive. Orange marks losses. Drag or use arrow keys to turn the volume.'];
  $('context').textContent=instructions[scene];
  $('lead').disabled=scene>=2;canvas.className=scene>=2?'turn':'';
  canvas.setAttribute('aria-label',scenes[scene]+'. '+instructions[scene]);
  draw();
 }
 function options(){
  const items=['Auto scan',...selected().nets.map(v=>'Lead '+v.id+' · '+v.z+' µm')];
  $('lead').replaceChildren(...items.map((t,i)=>{const o=make('option',t);o.value=String(i-1);return o}));
  $('lead').value=String(state.pick);
 }
 choice('pick',budgets,i=>{state.k=budgets[i];state.pick=-1;options();update()});
 choice('modes',scenes,i=>{state.scene=i;state.spin=0;state.f=i===2?.5:.1;update()});
 $('drivers').onchange=update;
 $('culture').onchange=e=>{state.index=Number(e.target.value);update()};
 $('lead').onchange=e=>{state.pick=Number(e.target.value);if(state.pick!==-1)setPlay(false);draw()};
 $('progress').oninput=()=>{setPlay(false);state.f=Number($('progress').value)/1000;if(state.scene<2){state.pick=-1;options()}draw()};
 $('play').onclick=()=>{if(!play&&state.scene<2){state.pick=-1;options()}setPlay(!play)};
 $('reset').onclick=()=>{state.f=state.scene===2?.5:.1;state.spin=0;state.pick=-1;options();draw()};
 canvas.onpointerdown=e=>{if(state.scene<2)return;origin=e.clientX;canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(origin!==null){state.spin+=(e.clientX-origin)/130;origin=e.clientX;draw()}};
 canvas.onlostpointercapture=()=>{origin=null};
 canvas.onkeydown=e=>{if(state.scene>=2&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();state.spin+=e.key==='ArrowLeft'?-.12:.12;draw()}};
 options();update();setPlay(play);document.fonts.ready.then(draw);
}
