import {population} from './model.js';
import {spacedPopulation} from './spacing.js';
import {mountMap} from './map.js';
import {decodeRun,groups,score,collisions,design,observed} from './network-data.js';

const $=id=>document.getElementById(id);
const fmt=n=>n.toLocaleString('en-US');
const textTime=t=>t?(t/100).toFixed(2)+' ms':'none';
const metric=(label,v)=>'<div><b>'+fmt(v)+'</b>'+label+'</div>';
const table=(fields,rows,here=-1)=>'<table><thead><tr>'+fields.map(f=>'<th>'+f+'</th>').join('')+
  '</tr></thead><tbody>'+rows.map((r,i)=>'<tr'+(i===here?' class="here"':'')+'>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
const ruleNames={full:'Soma + main axon',soma:'Soma only',strict:'All tips + strict veto'};
const rules={
  full:'The soma must respond and the shaft must cross its threshold before the main tip. Both conditions apply to hits and errors.',
  soma:'Count only somas that reach 0 mV after the pulse. A tip event can occur even if the soma stays below that threshold.',
  strict:'Require soma, ordered main axon and both side tips on target. Any soma or tip event elsewhere counts against the cell.'
};
const label=seed=>seed>9200||seed===9131?'Coverage group '+(groups.indexOf(seed)+1)+' · '+seed:
  (seed<9000?'Original':'Spaced')+' sheet · '+seed;
const siteMap=new Int32Array(10000).fill(-1);
function download(filename,rows){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([rows.join('\r\n')+'\r\n'],{type:'text/csv'}));
  a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function start([primary,more]){
  const runs=[...primary,...more].map(decodeRun);
  const bySeed=new Map(runs.map(run=>[run.seed,run]));
  const coverage=groups.map(seed=>bySeed.get(seed));
  const original=population(),spaced=spacedPopulation();
  let on=1,multi=true,focus=-1,paired,run,labels,status,cut,rule;
  const time=$('time'),play=$('play'),speed=$('speed'),end=Number(time.max);
  // A score can only change on a recorded event. Between events, move the
  // clock without repainting 10,000 unchanged markers, especially on mobile.
  const events=new Uint8Array(end+1);
  for(const r of runs)for(const t of r.times)if(t)events[t]=1;
  const finalEvent=events.lastIndexOf(1);
  const groupButtons=coverage.map(trial=>{
    const b=document.createElement('button');
    b.onclick=()=>openPattern(focus,trial.seed);
    $('history').append(b);
    return b;
  });
  let frame=null,anchor,origin;
  function showTime(){
    $('clock').textContent=(cut/100).toFixed(2)+' ms';
    time.setAttribute('aria-valuetext',$('clock').textContent);
    const phase=cut<=50?'Pulse in progress. Scoring begins at 0.51 ms.':
      cut>=finalEvent&&cut<end?'No further first events in the saved trials.':'Scoring starts after the 0.50 ms pulse.';
    if($('phase').textContent!==phase)$('phase').textContent=phase;
  }
  function playing(active){
    play.textContent=active?'Pause':'Play';
    play.classList.toggle('playing',active);
    for(const id of ['stats','detail'])$(id).setAttribute('aria-busy',String(active));
  }
  function pause(){
    if(frame===null)return;
    cancelAnimationFrame(frame);
    frame=null;
    playing(false);
  }
  function tick(now){
    if(document.hidden){pause();return;}
    // Cutoffs are in 0.01 ms steps, speed is simulated ms per real second.
    const next=Math.min(end,origin+Math.floor((now-anchor)*Number(speed.value)/10));
    if(next>cut){
      time.value=next;
      const event=events.indexOf(1,cut+1);
      if(next===end||(event>=0&&event<=next))change();
      else{
        cut=next;
        showTime();
        if(multi&&focus>=0)details(focus);
      }
    }
    if(next===end)pause();
    else frame=requestAnimationFrame(tick);
  }
  function resume(restart){
    pause();
    playing(true);
    if(restart||cut===end){time.value=0;change();}
    origin=cut;
    anchor=performance.now();
    frame=requestAnimationFrame(tick);
  }
  function details(i){
    focus=i;
    $('jump').hidden=i<0||!multi;
    $('history').hidden=i<0||!multi;
    if(i<0){
      $('detail').textContent=multi?'Inspect a cell to see its assignment and any off-target groups.':'Inspect a cell to compare event times with the same currents and synapses off or on.';
      $('pattern').textContent='';
      return;
    }
    if(document.activeElement!==$('number'))$('number').value=i+1;
    const result=paired[on],seed=multi?result.assigned[i]:run.seed;
    let message='Cell '+fmt(i+1)+' · '+labels[status[i]]+' · ';
    if(multi){
      message+='Assigned group '+(groups.indexOf(seed)+1)+' · '+(result.hits[i]?'Hit on cue':cut<end?'Awaiting hit':'Missed on cue')+' · Responded in '+result.extras[i]+' other group'+(result.extras[i]===1?'':'s')+' by '+$('clock').textContent+'.';
      $('pattern').textContent='Mask '+seed;
      for(const [index,trial] of coverage.entries()){
        const requested=trial.wanted[i],active=observed(trial,i,on,rule,cut);
        const key=requested?(active?'Hit':cut<end?'Wait':'Miss'):(active?'Extra':'Quiet');
        const button=groupButtons[index];
        if(button.textContent===String(index+1)+' '+key)continue;
        button.textContent=String(index+1)+' '+key;
        button.className=requested?'asked'+(active?'':' missed'):active?'error':'';
        button.setAttribute('aria-label','Open group '+(index+1)+', '+key);
      }
    }else{
      const show=k=>['soma','full','main tip','side A','side B'].map((n,j)=>n+' '+textTime(run.times[10*i+5*k+j])).join(', ');
      message+='First events through 15 ms. Off — '+show(0)+'. On — '+show(1)+'.';
      $('pattern').textContent=run.wanted[i]?'Target':'Unrequested';
    }
    $('detail').textContent=message;
  }
  const map=mountMap($('map'),details);
  function change(){
    run=bySeed.get(Number($('run').value));cut=Number($('time').value);rule=$('rule').value;
    const chosen=multi?coverage:[run];
    showTime();
    $('run').hidden=multi;
    $('scope').textContent=multi?'Ten disjoint groups · Spaced somas':'1,000 targets · '+(run.seed>=9000?'Spaced somas':'Original sheet');
    $('meaning').textContent=rules[rule];
    document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(multi===(b.dataset.view==='coverage'))));
    document.querySelectorAll('[data-on]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.on)===on)));
    paired=[0,1].map(k=>score(chosen,k,rule,cut));
    const [off,net]=paired,result=paired[on];
    let gained=0,lost=0;
    status=new Uint8Array(10000);
    for(let i=0;i<10000;i++){
      const added=!!net.extras[i]&&!off.extras[i];
      if(added)gained++;
      if(off.extras[i]&&!net.extras[i])lost++;
      status[i]=result.extras[i]?(on&&added?4:1):result.hits[i]?3:result.assigned[i]?2:0;
    }
    labels=multi?['','Responded off cue',cut<end?'No hit yet':'Miss only','Passed','Off cue only with synapses']:
      ['No response','Unintended',cut<end?'No hit yet':'Missed target','Target hit','Unintended only with synapses'];
    $('legend').innerHTML=labels.map((s,i)=>'<span>'+(status.includes(i)?s:'')+'</span>').join('');
    $('stats').innerHTML=multi?
      metric('Hit when asked',result.fired)+metric('Ever off cue',result.wrong)+metric('Passed both tests',result.pass):
      metric('Hits of 1,000',result.fired)+metric(cut<end?'No hit yet':'Missed targets',1000-result.fired)+metric('Unintended cells',result.wrong);
    $('pair').innerHTML=table(multi?['Links','Hits','Off cue','Pass']:['Links','Hits','Miss','Extra'],
      paired.map((v,k)=>[k?'On':'Off',fmt(v.fired),fmt(multi?v.wrong:v.n-v.fired),fmt(multi?v.pass:v.wrong)]),on);
    $('delta').textContent='With links on, '+fmt(gained)+' cells gained an off-cue response and '+fmt(lost)+' lost all off-cue responses.'+
      (multi?' '+fmt(result.both)+' cells responded both when asked and off cue in this view.':'');
    $('miss').disabled=result.n===result.fired;
    $('extra').disabled=!result.wrong;
    map({cells:multi||run.seed>=9000?spaced:original,status,cols:385,rows:210,w:5,h:9,pitch:10,ox:5,oy:5,selected:siteMap,contrast:true});
    details(focus);
  }
  $('run').innerHTML='<optgroup label="Complete coverage">'+groups.map(k=>'<option value="'+k+'">'+label(k)+'</option>').join('')+
    '</optgroup><optgroup label="Other earlier patterns">'+primary.filter(r=>r.seed!==9131).map(r=>'<option value="'+r.seed+'">'+label(r.seed)+'</option>').join('')+'</optgroup>';
  play.disabled=$('replay').disabled=false;
  play.onclick=()=>frame===null?resume(false):pause();
  $('replay').onclick=()=>resume(true);
  speed.onchange=()=>{origin=cut;anchor=performance.now();};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  window.addEventListener('pagehide',pause);
  // Freeze the displayed cutoff while inspecting, comparing or exporting.
  for(const id of ['time','map','history','search','run','rule']){
    $(id).addEventListener('pointerdown',pause);
    $(id).addEventListener('keydown',pause);
  }
  $('history').addEventListener('focusin',pause);
  $('run').onchange=()=>{pause();map.reset();change();};
  $('rule').onchange=()=>{pause();change();};
  time.oninput=()=>{pause();change();};
  document.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>{pause();time.value=b.dataset.stop;change();});
  document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{
    pause();
    if(run.seed<9000)map.reset();
    multi=b.dataset.view==='coverage';change();
  });
  document.querySelectorAll('[data-on]').forEach(b=>b.onclick=()=>{pause();on=Number(b.dataset.on);change();});
  function next(extra){
    pause();
    for(let j=1;j<=10000;j++){
      const i=(focus+j)%10000,r=paired[on];
      if(extra?r.extras[i]:r.assigned[i]&&!r.hits[i]){map.inspect(i);break;}
    }
  }
  $('extra').onclick=()=>next(true);$('miss').onclick=()=>next(false);$('reset').onclick=map.reset;
  $('search').onsubmit=e=>{e.preventDefault();map.inspect(Number($('number').value)-1);};
  function openPattern(i,seed){
    pause();
    $('run').value=String(seed);multi=false;change();map.inspect(i);
  }
  $('jump').onclick=()=>openPattern(focus,paired[on].assigned[focus]);
  $('export').onclick=()=>{
    pause();
    const fields=['cell_id','view','pattern_id','requested','rule','cutoff_ms','on_display'];
    for(const name of ['off','on']){
      fields.push(name+'_hit',name+'_extras',name+'_pass');
      if(!multi)for(const probe of ['soma','full','main_tip','side_a','side_b'])fields.push(name+'_'+probe+'_first_ms_through_15ms');
    }
    const rows=[fields.join(',')];
    for(let i=0;i<10000;i++){
      const values=[i+1,multi?'coverage':'single',multi?paired[0].assigned[i]:run.seed,multi?1:run.wanted[i],rule,cut/100,on];
      for(const k of [0,1]){
        const r=paired[k];values.push(r.hits[i],r.extras[i],r.assigned[i]?Number(r.hits[i]&&!r.extras[i]):'');
        if(!multi)for(let j=0;j<5;j++){
          const t=run.times[10*i+5*k+j];values.push(t?t/100:'');
        }
      }
      rows.push(values.join(','));
    }
    download('culture-'+(multi?'coverage':run.seed)+'-'+rule+'-'+cut+'-steps.csv',rows);
  };
  const similarity=collisions(runs.filter(r=>r.seed>9000));
  $('pairs').textContent='Across the ten groups, 4,995,000 cell pairs always receive the same instruction. Even including the three additional spaced-sheet patterns leaves '+fmt(similarity.pairs)+' pairs with identical commands. Only '+fmt(similarity.single)+' individual cells have a unique command history across those 13 patterns.';
  $('design').onclick=()=>{
    const ids=design(coverage);
    const rows=['spaced_cell_id,observed_group,proposed_round_2_group,proposed_round_3_group,proposed_round_4_group'];
    for(let i=0;i<10000;i++)rows.push([i+1,...ids.subarray(i*4,i*4+4)].join(','));
    download('proposed-group-assignments.csv',rows);
  };
  const all=score(coverage,1,'full',1500);
  $('summary').textContent=fmt(all.pass)+' of 10,000 cells passed with synapses on using the soma and main axon rule. '+
    fmt(10000-all.fired)+' missed their assigned group and '+fmt(all.both)+' responded on cue but also in other groups.';
  $('coverageTable').innerHTML=table(['Rule','Links','On cue','Ever off cue','Passed both','Passed / 10,000'],
    Object.entries(ruleNames).flatMap(([criterion,name])=>[0,1].map(k=>{
      const r=score(coverage,k,criterion,1500);
      return [name,k?'On':'Off',fmt(r.fired),fmt(r.wrong),fmt(r.pass),(r.pass/100).toFixed(2)+'%'];
    })),1);
  function sum(key,end,field){return primary.reduce((v,r)=>v+r.summary[key][end][field],0);}
  const models={straight:'Original trunk',branches:'Two branches',ais:'Branches + AIS variation',weak:'Same cells, 0.5× links',network:'Same cells, 1× links',strong:'Same cells, 2× links',fragile:'Shaft stress, links off'};
  $('arms').innerHTML=table(['Model','Full hits · 5 ms','Full extras · 5 ms','Soma hits · 15 ms','Soma extras · 15 ms'],
    Object.entries(models).map(([key,name])=>[name,fmt(sum(key,500,'full_hits')),fmt(sum(key,500,'full_extras')),
      ...['soma_hits','soma_extras'].map(field=>primary[0].summary[key][1500]?fmt(sum(key,1500,field)):'—')]),4);
  $('note').textContent='A dash means the replay ended at 5 ms. The shaft stress test independently varied sodium conductance in the axon shaft and side branches. A control exposed strong propagation sensitivity at 90% of the original shaft density, so the main comparison retains the original density. The axon initial segment (AIS) still varies between cells.';
  change();
}
async function load(name){
  if($(name))return JSON.parse($(name).textContent);
  const response=await fetch('/models/cortex/validation/culture/'+name+'.json');
  if(!response.ok)throw Error('Unavailable network results');
  return response.json();
}
Promise.all(['network','network-coverage'].map(load)).then(start).catch(error=>{
  console.error(error);$('stats').textContent='Cannot read recorded trials. Reload to retry.';
});
