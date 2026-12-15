import {counts,draw,timeAt} from './model.js';
const el=id=>document.getElementById(id);
function table(labels,rows,selected=-1){
  const fields=(r,k)=>r.map(v=>'<'+k+'>'+v+'</'+k+'>').join('');
  return '<table><thead><tr>'+fields(labels,'th')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr'+(i===selected?' class="active"':'')+'>'+fields(r,'td')+'</tr>').join('')+'</tbody></table>';
}
function exact(rows){
  return Object.values(rows).filter(([h,e,b,m])=>!e&&!m).length;
}
export function start(D){
  const cultures=D.cultures,canvas=el('scene'),slider=el('progress'),letters='ABC';
  let index=0,mode=0,phase=0,angle=0,f=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,prev=0,drag=null;
  const controls=[['64 pads','128 pads','256 pads'],['Original','Refitted'],['Original','Refitted'],['Original','Refitted']];
  const limit=()=>controls[mode].length;
  el('loading').hidden=true;
  el('isolated').innerHTML=table(['Culture','64','128','256','Both grids'],cultures.map((c,i)=>[letters[i],...[64,128,256].map(n=>counts(c,n).length),counts(c,256,true).length]));
  el('dense').innerHTML=table(['Culture','Asked','Full','Extra cells'],cultures.map((c,i)=>{
    const [a,b]=c.wide.fine;
    return [letters[i],a.targets.length,a.hits.length+' → '+b.hits.length,a.extra.length+' → '+b.extra.length];
  }));
  el('patterns').innerHTML=table(['Culture','8 cells · fine','8 cells · coarse','24 cells · mixed'],cultures.map((c,i)=>[letters[i],exact(c.masks)+' / '+Object.keys(c.masks).length,exact(c.grid8)+' / 32',exact(c.stretch)+' / 30']));
  el('subset').textContent='All 256 on/off combinations for the eight selected neurons in culture A passed on the fine grid. Cultures B and C passed 30 random patterns plus all-on and silence. The coarse grid replayed these same 32 patterns in each culture.';
  function describe(){
    const c=cultures[index],buttons=el('switch');
    for(const b of el('chapters').querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.dataset.mode===mode));
    if(buttons.dataset.mode!==String(mode)){
      buttons.replaceChildren(...controls[mode].map((label,i)=>{
        const b=document.createElement('button');b.textContent=label;b.onclick=()=>{phase=i;f=playing?0:1;describe();paint()};return b;
      }));
      buttons.dataset.mode=String(mode);
    }
    [...buttons.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===phase)));
    let h,p,rows,note;
    if(mode===0){
      const n=[64,128,256][phase],total=counts(c,n).length;
      h=total+' of 10,000 passed alone';
      p='The physical array stays fixed. More channels make more combinations available for each neuron. The percentage uses every original neuron, including those displaced by the supports.';
      rows=table(['Channels','Candidates','Exact','Both grids'],[64,128,256].map(n=>[n,c.single.filter(v=>v[1]<=n).length,counts(c,n).length,counts(c,n,true).length]),phase);
      note='Green dots combine separate trials. The next view asks whether several of those same settings can work at once.';
    }else if(mode===1){
      const [a,b]=c.wide.fine;
      h=(a.extra.length-b.extra.length)+' fewer extra responders';
      p='I combined individually verified settings that use distinct pads. The refit kept the same '+a.targets.length+' targets and adjusted currents on each shank to reduce missed targets and extras.';
      rows=table(['Command','Full','Missed','Extra','No soma¹'],[a,b].map((v,i)=>[i?'Refit':'Sum',v.hits.length,v.miss.length,v.extra.length,v.hidden.length]),phase);
      note='The total absolute current fell from '+a.current.toFixed(2)+' to '+b.current.toFixed(2)+' model µA. Both commands still produced unwanted responses.';
    }else if(mode===2){
      const x=c.pair,original=x.before;
      h='Keep both targets, lose the extras';
      p='Example '+x.n+' of 30 in this culture. Neurons '+x.ids.join(' and ')+' each worked alone. Summing their settings activated '+Object.keys(original).filter(id=>!x.ids.includes(+id)).length+' other cells. The revised command activated both targets exactly.';
      rows=table(['30 close pairs','Exact','Hits / 60','Extra'],['Sum','Refit'].map((key,i)=>{
        const r=c.scores.pairs.map(pair=>pair[i]);return [key,exact(r),r.reduce((a,v)=>a+v[0],0),r.reduce((a,v)=>a+v[1],0)];
      }),phase);
      note='Across all 90 close pairs, exact patterns rose from 8 to 33. The test deliberately favors pairs with nearby drive locations. Their cell bodies can be far apart.';
    }else{
      const v=c.branch.before;
      h='Watch cell '+c.branch.id;
      p='This neuron was outside the requested group. Its soma never reached 0 mV in the recorded window. Both branch tips did. Refitting the same dense pattern removed these events.';
      const when=t=>t>0?(t/100).toFixed(2):'—';
      rows=table(['Detection · ms','Soma','Tip A','Tip B','Main tip'],[v,c.branch.after].map((v,i)=>[i?'Refit':'Sum',...[0,3,4,2].map(j=>when(v[j]))]),phase);
      note='The shaft probe reached −20 mV at '+when(v[1])+' ms in the original trial. The other detectors use 0 mV. Threshold order alone cannot identify where the response started.';
    }
    el('heading').textContent=h;el('context').textContent=p;el('table').innerHTML=rows;el('reading').textContent=note;
    el('sample').textContent='CULTURE '+letters[index]+'   /   '+c.available.toLocaleString('en-US')+' available   /   '+c.overlap+' overlapping   /   '+c.edges.toLocaleString('en-US')+' synapses';
    el('caption').textContent=mode?'Drag to rotate. Scrub to inspect first detections. The final 12.2 ms play faster.':'Drag to rotate. Scrub to compare channel counts. Each point marks a soma position.';
  }
  function paint(){
    draw(canvas,D,index,mode,phase,f,angle);
    slider.value=Math.round(1000*(phase+f)/limit());
    slider.setAttribute('aria-valuetext',controls[mode][phase]+(mode?', '+(timeAt(f)/100).toFixed(2)+' ms':''));
    el('play').textContent=playing?'Pause':'Play';
  }
  function tick(now){
    if(!playing)return;
    f+=prev?Math.min(100,now-prev)/(mode?7000:4200):0;prev=now;
    if(f>=1){
      if(phase===limit()-1){f=1;playing=false}
      else{phase++;f=0;describe()}
    }
    paint();if(playing)requestAnimationFrame(tick);
  }
  function run(){
    if(playing)return;
    if(f>=1){f=0;if(phase===limit()-1)phase=0;describe()}
    playing=true;prev=0;requestAnimationFrame(tick);
  }
  el('play').onclick=()=>{if(playing)playing=false;else run();paint()};
  slider.oninput=()=>{
    playing=false;const position=+slider.value/1000*limit(),p=Math.min(limit()-1,Math.floor(position));
    f=position-p;if(phase!==p){phase=p;describe()}paint();
  };
  el('culture').onchange=()=>{index=+el('culture').value;angle=0;describe();paint()};
  for(const b of el('chapters').querySelectorAll('button'))b.onclick=()=>{
    mode=+b.dataset.mode;phase=0;angle=0;f=0;describe();paint();run();
  };
  el('reset').onclick=()=>{angle=0;paint()};
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX};
  canvas.onpointermove=e=>{if(drag!==null){angle+=(e.clientX-drag)*.009;drag=e.clientX;paint()}};
  canvas.onlostpointercapture=()=>{drag=null};
  canvas.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();angle+=e.key==='ArrowLeft'?-.12:.12;paint()}};
  if(!playing)f=1;describe();paint();
  if(playing)requestAnimationFrame(tick);
  document.fonts.ready.then(paint);
}
