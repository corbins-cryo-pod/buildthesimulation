import {names,plot,unroll,windowFor} from './plot.js';
const $=id=>document.getElementById(id);
const base='/models/cortex/validation/',folder='culture/excitability/';
async function json(path){
  if(window.offline)return window.offline[path];
  const response=await fetch(base+path);
  if(!response.ok)throw Error('Could not load sweep data');
  return response.json();
}
const explanations={
  58:['Sustained firing','The strongest long step tests whether the model extrapolates beyond the 120 pA training example. Look at the first spike, then watch the traces drift apart.'],
  54:['A second 120 pA trial','The human cell fired twice here and three times on training sweep 51. The holding current differed by about 1.39 pA.'],
  14:['A silent brief step','The original cable fired when the cell remained silent. This lower pulse tests the boundary just below the 1,050 pA training pulse.'],
  12:['A stronger brief step','The cell fired before the 3 ms pulse ended. The fitted cable followed closely. Use the first-spike window to compare waveforms.'],
  51:['The long delay','The model learned this 120 pA response. Switch the third trace to adaptation only to see a much earlier first spike. The precise count here is sensitive to numerical choices.'],
  41:['A sustained silent step','The cell depolarized for a second without firing. The fit used the first 300 ms of the step and the replay includes the full second.'],
  68:['Passive response','The negative current moved the membrane away from firing. Compare each model’s baseline voltage with the human recording.'],
  15:['A spike after the step','This brief training pulse ended just before the recorded spike. We included a further 10 ms in the count window.']
};
const canvas=$('plot'),ctx=canvas.getContext('2d');
let data,row,traces,frame=0,runId=0,frac=1,start=0;
const digits=x=>x===undefined?'—':x.toFixed(2);
const num=(r,k)=>r.scores[k].events.length;
function draw(){
  if(!traces)return;
  const W=canvas.clientWidth,H=canvas.clientHeight;
  if(!W||!H)return;
  const s=Math.min(2,window.devicePixelRatio||1);
  if(canvas.width!==Math.round(W*s)||canvas.height!==Math.round(H*s)){
    canvas.width=Math.round(W*s);canvas.height=Math.round(H*s);
  }
  ctx.setTransform(s,0,0,s,0,0);
  const mode=$('mode').value,[a,b]=windowFor(row,mode);
  plot(ctx,W,H,row,traces,$('model').value,a+frac*(b-a),mode);
  $('time').value=Math.round(frac*10000);
  $('time').setAttribute('aria-valuetext',(a+frac*(b-a)).toFixed(2)+' milliseconds');
}
function stop(){cancelAnimationFrame(frame);frame=0;$('toggle').textContent=frac===1?'Replay':'Play'}
function advance(now){
  frac=Math.min(1,(now-start)/8000);
  draw();if(frac===1)stop();else frame=requestAnimationFrame(advance);
}
function play(){
  if(!traces)return;
  if(frame){stop();return}
  if(frac===1)frac=0;
  start=performance.now()-frac*8000;frame=requestAnimationFrame(advance);$('toggle').textContent='Pause';
}
function meta(){
  if(!row)return;
  const key=$('model').value,model=row.scores[key],human=row.scores.recording;
  $('details').innerHTML=['recording','original',key].map(k=>{
    const s=row.scores[k];
    return '<tr><td>'+names[k]+'</td><td>'+s.events.length+'</td><td>'+digits(s.events[0])+'</td><td>'+(k==='recording'?'—':s.matches)+'</td></tr>';
  }).join('');
  const lat=model.events[0]-human.events[0];
  $('match').textContent=human.events.length?model.matches+' of '+human.events.length+' recorded spikes matched':(model.events.length?'False positive':'Both stayed silent');
  $('latency').textContent=(Number.isFinite(lat)?'First spike '+Math.abs(lat).toFixed(2)+' ms '+(lat>0?'late':'early')+'. ':'')+'Peak voltage was '+model.peak.toFixed(1)+' mV in the model and '+human.peak.toFixed(1)+' mV in the recording.';
  draw();
}
function error(e){
  console.error(e);$('status').textContent='Unable to load the replay. Reload this page to retry.';
}
async function pick(){
  const request=++runId;
  frac=1;stop();traces=null;
  row=data.sweeps.find(r=>r.sweep===+$('sweep').value);
  $('toggle').disabled=$('export').disabled=$('time').disabled=$('reset').disabled=true;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  $('status').textContent='Loading voltage traces…';
  $('tag').textContent=(row.split==='test'?'RESERVED TEST':'TRAINING')+'   /   SWEEP '+row.sweep;
  [$('heading').textContent,$('comment').textContent]=explanations[row.sweep];
  for(const el of document.querySelectorAll('#all button')){
    const selected=+el.value===row.sweep;
    el.setAttribute('aria-pressed',String(selected));el.closest('tr').classList.toggle('active',selected);
  }
  meta();
  try{
    const [d,w]=await Promise.all([json('sweep-'+row.sweep+'.json'),json(folder+'wave-'+row.sweep+'.json')]);
    if(runId!==request)return;
    traces=unroll(row,d,w);
    $('status').textContent='Holding current '+row.bias.toFixed(3)+' pA  ·  Sample interval '+row.sampleMs+' ms';
    $('toggle').disabled=$('export').disabled=$('time').disabled=$('reset').disabled=false;
    draw();
  }catch(e){if(request===runId)error(e)}
}
function table(){
  for(const r of data.sweeps){
    const opt=document.createElement('option');
    opt.value=r.sweep;opt.textContent=(r.split==='test'?'Test ':'Fit ')+r.sweep+' · '+r.amp+' pA';
    $('sweep').appendChild(opt);
    const tr=document.createElement('tr');
    tr.innerHTML='<td><button value="'+r.sweep+'" aria-label="Show sweep '+r.sweep+'">'+r.sweep+'</button></td><td>'+r.split+'</td><td>'+r.amp+'</td><td>'+r.duration+'</td>'+
      ['recording','original','adapt','delay','native'].map(k=>'<td>'+num(r,k)+'</td>').join('')+'<td>'+r.scores.delay.matches+'</td>';
    tr.querySelector('button').onclick=()=>{$('sweep').value=r.sweep;pick();$('sweep').focus({preventScroll:true});$('sweep').scrollIntoView({block:'center'})};
    $('all').appendChild(tr);
  }
  $('ablate').innerHTML=[['step10','Fitted cable'],['noTransient','Remove transient'],['noAfter','Remove post-spike']].map(([key,name])=>{
    const x=data.controls[key];
    return '<tr><td>'+name+'</td><td>'+digits(x[1].events[0])+'</td><td>'+x[0].events.length+'</td></tr>';
  }).join('');
  $('audit').innerHTML=[10,5,2.5,1.25,.625].map(h=>{
    const [n,l]=data.convergence.filter(r=>r.sweep===51&&r.step_us===h);
    return '<tr><td>'+h+'</td><td>'+n.count+'</td><td>'+l.count+'</td><td>'+digits(l.times[0])+'</td></tr>';
  }).join('');
}
$('toggle').onclick=play;
$('reset').onclick=()=>{frac=0;stop();draw()};
$('time').oninput=()=>{frac=+$('time').value/10000;stop();draw()};
$('mode').onchange=()=>{frac=1;stop();draw()};
$('model').onchange=meta;
$('sweep').onchange=pick;
$('export').onclick=()=>{
  if(!traces)return;
  const keys=Object.keys(traces),lines=['time_ms,'+keys.map(k=>k+'_mV').join(',')];
  for(let i=0;i<traces.recording.length;i++)lines.push([(i*row.sampleMs-row.start).toFixed(3),...keys.map(k=>traces[k][i].toFixed(5))].join(','));
  const a=document.createElement('a');
  a.download='Cell-571654895-Sweep-'+row.sweep+'.csv';
  a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/csv'}));a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
};
window.addEventListener('resize',draw);
if(document.fonts)document.fonts.ready.then(draw);
json(folder+'results.json').then(d=>{data=d;table();return pick()}).catch(error);
