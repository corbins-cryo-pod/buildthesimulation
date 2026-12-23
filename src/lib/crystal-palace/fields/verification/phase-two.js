import decodedWaveforms from './decoded-waveforms.json' with {type:'json'};
import {calibrate, evaluate, gains, unscaled, repetitions} from './calibration.js';
import {inspectConfirmation} from './confirmation.js';
import {eventsPlot,voltagePlot,clampPlot} from './phase-plots.js';

const base='/simulations/neuron-selectivity/verification/phase-2/';
const number=(v,k=3)=>Number.isFinite(v)?v.toFixed(k):'—';
const sign=(v,k=3)=>(v>0?'+':'')+number(v,k);
const gain=v=>Number(v.toFixed(3))+'×';
const time=v=>v===null?'none':number(v)+' ms';
const delta=(a,b)=>a===null?(b===null?'Both silent':'Extra prediction'):b===null?'Missed spike':sign(b-a)+' ms';
const el=(tag,content,cl='')=>{
  const node=document.createElement(tag);
  if(content!=null)node.textContent=String(content);
  if(cl)node.className=cl;
  return node;
};
function tableRow(body,values,cl=''){
  const row=el('tr',null,cl);
  for(const v of values){
    const cell=el('td');
    cell.append(v instanceof Node?v:String(v));
    row.append(cell);
  }
  body.append(row);
  return row;
}
function button(label,click,pressed){
  const item=el('button',label);
  item.type='button';item.onclick=click;
  if(typeof pressed==='boolean')item.setAttribute('aria-pressed',String(pressed));
  return item;
}
function options(select,items){
  select.replaceChildren(...items.map(([v,label])=>new Option(label,v)));
}
async function read(name){
  const response=await fetch(base+name);
  if(!response.ok)throw Error(name+' unavailable ('+response.status+').');
  return response.json();
}
const cache=new Map();
async function asset(meta){
  if(cache.has(meta.name))return cache.get(meta.name);
  const pending=(async()=>{
    const response=await fetch(base+meta.name);
    if(!response.ok)throw Error('Missing waveform file.');
    const bytes=await response.arrayBuffer();
    const sum=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
    // Some hosts serve .gz assets with Content-Encoding: gzip. Fetch then
    // returns decoded JSON. Check the expected digest for either transport.
    const header=new Uint8Array(bytes,0,2);
    const compressed=header[0]===31&&header[1]===139;
    if(sum!==(compressed?meta.sha256:decodedWaveforms[meta.sha256]))throw Error('Waveform file does not match this study revision.');
    if(!compressed)return new Response(bytes).json();
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  })();
  cache.set(meta.name,pending);
  try{return await pending;}catch(e){cache.delete(meta.name);throw e;}
}
function save(name,object,csv=false){
  const quote=v=>'"'+String(v??'').replaceAll('"','""')+'"';
  const content=csv?object.map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n':JSON.stringify(object,null,2);
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([content],{type:csv?'text/csv;charset=utf-8':'application/json'}));
  link.download=name;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),10000);
}
function sweepCsv(data,report){
  const rows=[['scope','donor','specimen','sweep','nwb_file','rate_hz','bias_status','bias_pA','step_pA','observed_ms','uncorrected_ms','original_ms','fold_gain','predicted_ms','outcome','scenario_zero_ms','scenario_pA_ms','sensitivity_gain','gain_zero_ms','gain_pA_ms','pre_events','measured_median_mV','simulated_median_mV','source_sha256']];
  for(const r of data.records){
    const fit=report.folds.find(f=>f.cell===r.cell);
    for(const s of r.sweeps){
      const role=r.cell===data.split.sameCell.cell?'source only':s.valid?'donor cross-validation':'excluded';
      rows.push([role,r.donor,r.cell,s.sweep,r.fileId,s.rateHz,s.biasStatus,s.holdingPa,s.incrementPa,
        s.observedMs,s.uncorrectedMs,s.predictedMs?.[unscaled],s.valid?fit.gain:null,
        s.valid?s.predictedMs[fit.index]:null,s.valid?delta(s.observedMs,s.predictedMs[fit.index]):s.reason,
        s.scenarios?.zero?.predictedMs[unscaled],s.scenarios?.assumePa?.predictedMs[unscaled],
        s.scenarios?report.final.gain:null,s.scenarios?.zero?.predictedMs[report.final.index],
        s.scenarios?.assumePa?.predictedMs[report.final.index],s.preEvents,s.baselineMv,s.predictedBaselineMv,r.sha256]);
    }
  }
  return rows;
}

async function human(q,write){
  const data=await read('development.json');
  const {split,records}=data;
  const report=calibrate(split,records);
  const {folds,calibrated:c,original:b,final,difference:d}=report;
  if(JSON.stringify(data.outcome)!==JSON.stringify(report))throw Error('Saved results do not reproduce.');
  let selected=0,index=0,full=false;
  const donor=q('donor'),range=q('sweep'),label=i=>'Donor '+(i+1);
  const current=()=>folds[index];
  const match=()=>records.find(r=>r.cell===current().cell);
  const sweeps=()=>match().sweeps.filter(s=>s.valid);
  const graph=eventsPlot(q('events'),v=>{selected=v;draw();});
  const vRange=q('v-time'), model=q('voltage-model');
  const tracePlot=clampPlot(q('clamp-chart'),v=>{vRange.value=v;drawVoltage();});
  let showTrace=false,wide=true,windows;
  const traceRow=()=>windows.rows.find(r=>r.cell===current().cell&&r.sweep===sweeps()[selected].sweep);
  function drawVoltage(){
    if(!showTrace||!windows)return;
    const row=traceRow();
    vRange.min=wide?0:180;vRange.max=wide?499:299;
    const k=+vRange.value;
    write('v-clock',number(-20+(k+.5)/10,2)+' ms');
    write('model-caption',model.selectedOptions[0].text);
    q('model-caption').style.color=model.selectedIndex?'#d1baff':'#f4c286';
    write('v-values','Recorded '+number(row.recordedMv[k],2)+' mV · model '+number(row[model.value][k],2)+' mV · no step '+number(row.controlMv[k],2)+' mV');
    vRange.setAttribute('aria-valuetext',q('v-clock').textContent+' · '+q('v-values').textContent);
    tracePlot({row,model:model.value,k,wide});
  }
  async function voltageView(on){
    showTrace=on;
    q('times-view').setAttribute('aria-pressed',String(!on));
    q('voltage-view').setAttribute('aria-pressed',String(on));
    q('event-view').hidden=on;q('voltage-panel').hidden=!on;q('window-note').hidden=!on;
    if(on&&!windows){
      q('v-csv').disabled=true;
      write('v-values','Reading matched voltage traces…');
      try{
        const meta=await read('voltage-index.json');
        const source=await asset(meta);
        if(source.rows.length!==report.calibrated.n||source.schema!=='bts.short-square-voltages/1'||
           !folds.every(f=>records.find(r=>r.cell===f.cell).sweeps.filter(t=>t.valid).every(s=>
             source.rows.some(t=>t.cell===f.cell&&t.sweep===s.sweep&&t.gain===f.gain))))
          throw Error('Voltage file differs from the registered records.');
        windows=source;q('v-csv').disabled=false;
      }catch(e){write('v-values',e.message);return;}
    }
    draw();
  }
  q('times-view').onclick=()=>voltageView(false);
  q('voltage-view').onclick=()=>voltageView(true);
  vRange.oninput=drawVoltage;
  model.onchange=drawVoltage;
  q('v-wide').onclick=()=>{
    wide=!wide;
    q('v-wide').setAttribute('aria-pressed',String(wide));
    write('v-wide',wide?'Zoom to pulse':'Full 50 ms');
    drawVoltage();
  };
  q('v-csv').onclick=()=>{
    if(!windows)return;
    const row=traceRow();
    const header=['source','specimen','sweep','bin_center_ms','recorded_mV_corrected','original_mV','fold_gain','calibrated_mV','model_hold_only_mV','bin_ms'];
    const lines=row.recordedMv.map((v,k)=>['Allen Cell Types Database and BTS models',row.cell,row.sweep,
      number(-20+(k+.5)/10,2),v,row.originalMv[k],row.gain,row.calibratedMv[k],row.controlMv[k],.1]);
    save('voltage-'+row.cell+'-'+row.sweep+'.csv',[header,...lines],true);
  };
  const total=c.hit+c.miss, quiet=c.quiet+c.extra;
  write('matched',c.hit+' / '+total);
  write('extra',c.extra+' / '+quiet);
  write('assessment','Both versions made the same spike or silence prediction on every trial. Calibration increased mean timing error from '+number(b.maeMs,2)+' to '+number(c.maeMs,2)+' ms. '+c.pairedWithin5+' of '+total+' calibrated predictions paired with a recorded spike were within 5 ms.');
  write('overall','One human neuron per donor, '+c.n+' usable pulses. With calibration, the mean absolute timing error was '+number(c.maeMs,2)+' ms for '+c.hit+' paired events. The original fit paired '+b.hit+' at '+number(b.maeMs,2)+' ms. Misses and extra spikes are scored separately.');
  write('interval','Average loss '+number(b.loss)+' → '+number(c.loss)+'. Change '+sign(d.change)+' with a descriptive 95% donor bootstrap interval of '+sign(d.low)+' to '+sign(d.high)+'. '+(d.low<=0&&d.high>=0?'The interval includes zero.':''));
  options(donor,folds.map((f,i)=>[i,label(i)+' · '+f.cell]));
  function largeError(s,i){
    const a=s.observedMs,b=s.predictedMs[i];
    return a==null||b==null?a!==b:Math.abs(a-b)>5;
  }
  function draw(){
    const r=sweeps(),s=r[selected],f=current(),i=f.index;
    range.max=r.length-1;range.value=selected;
    write('sweep-label','Sweep '+s.sweep);
    range.setAttribute('aria-valuetext','Sweep '+s.sweep+' · '+number(s.incrementPa,1)+' pA');
    write('event-note',number(s.incrementPa,1)+' pA · measured '+time(s.observedMs)+' · original '+time(s.predictedMs[unscaled])+' · calibrated '+time(s.predictedMs[i]));
    const far=r.some(x=>Math.max(x.observedMs,x.predictedMs[unscaled],x.predictedMs[i])>6);
    q('window').hidden=far;
    q('window').setAttribute('aria-pressed',String(full));
    write('window',full?'First 6 ms':'Full 20 ms');
    if(showTrace)drawVoltage();else graph({sweeps:r,index:i,selected,full});
    const body=q('pulses');body.replaceChildren();
    r.forEach((row,j)=>{
      const newTime=row.predictedMs[i];
      const tr=tableRow(body,[button(row.sweep,()=>{selected=j;draw();range.focus({preventScroll:true});
        q(showTrace?'clamp-chart':'events').scrollIntoView({block:'center'});},j===selected),
        number(row.holdingPa,2),number(row.incrementPa,1),number(row.observedMs),number(row.predictedMs[unscaled]),number(newTime),
        delta(row.observedMs,newTime)],j===selected?'p-current':'');
      if(largeError(row,i))tr.lastChild.className='p-bad';
    });
    q('next').disabled=!r.some(x=>largeError(x,i));
  }
  function choose(i){
    index=i;donor.value=i;selected=0;
    const f=current();
    write('title',label(i)+' · '+gain(f.gain)+' step');
    write('meta',sweeps().length+' sweeps · 3 ms pulse shaded · time from onset');
    write('fit','For '+label(i).toLowerCase()+', the model used '+gain(f.gain)+' the recorded step. It paired '+f.calibrated.hit+' spikes, missed '+f.calibrated.miss+' and predicted '+f.calibrated.extra+' extra.');
    const table=q('folds');table.replaceChildren();
    folds.forEach((item,j)=>{
      const v=item.calibrated.loss-item.original.loss;
      const tr=tableRow(table,[button(label(j),()=>{choose(j);q('title').scrollIntoView({block:'start'});},j===index),
        item.original.n,gain(item.gain),number(item.original.loss),number(item.calibrated.loss),sign(v)],i===j?'p-current':'');
      tr.lastChild.className=v===0?'':v<0?'p-good':'p-bad';
    });
    write('curve-title','Predicting '+label(i).toLowerCase());
    write('curve-note','Each bar shows mean loss on the other '+f.trainedOn.length+' donors. Select a bar to inspect errors in training. The shortest bar wins. Ties favor the multiplier closest to one, then the smaller value.');
    const bars=q('curve');bars.replaceChildren();
    function training(j){
      const trainingRows=records.filter(r=>f.trainedOn.includes(r.donor)).flatMap(r=>r.sweeps);
      const counts=evaluate(trainingRows,j);
      [...bars.children].forEach((n,k)=>n.setAttribute('aria-pressed',String(j===k)));
      write('training',gain(gains[j])+' on '+counts.n+' training trials · '+counts.miss+' missed · '+counts.extra+' extra · '+number(counts.maeMs,2)+' ms mean error on '+counts.hit+' paired responses.'+(j===f.index?' This is the selected fit.':' This preview leaves the selected fit unchanged.'));
    }
    f.scores.forEach((v,j)=>{
      const bar=button('',()=>training(j));if(j===f.index)bar.className='p-best';
      const bg=el('i'),line=el('b');
      line.style.width=(v*100)+'%';bg.append(line);
      bar.append(el('span',gain(gains[j])),bg,el('span',number(v)));
      if(j===f.index)bar.setAttribute('aria-label','Selected gain '+gains[j]+', loss '+number(v));
      bars.append(bar);
    });
    training(f.index);
    write('gain-note','The final fit using all '+folds.length+' development donors chose '+gain(final.gain)+'. This value is saved for review. Each donor score above uses its own out-of-donor prediction.');
    draw();
  }
  q('window').onclick=()=>{full=!full;draw();};
  range.oninput=()=>{selected=+range.value;draw();};
  donor.onchange=()=>choose(+donor.value);
  q('next').onclick=()=>{
    const r=sweeps();
    for(let i=1;i<=r.length;i++){
      const k=(selected+i)%r.length,s=r[k];
      if(largeError(s,current().index)){selected=k;break;}
    }
    draw();
  };
  q('sweeps').onclick=()=>save('human-short-squares.csv',sweepCsv(data,report),true);
  q('summary').onclick=()=>save('human-development.json',data);
  q('recalculate').onclick=()=>{
    const replay=calibrate(split,records);
    write('recalculated',JSON.stringify(replay)===JSON.stringify(data.outcome)?
      'Reproduced all '+folds.length+' folds and the bootstrap from the saved model predictions.':'Mismatch. Do not use the displayed calibration.');
  };
  const dev=records.filter(r=>r.cell!==split.sameCell.cell);
  const all=dev.flatMap(r=>r.sweeps),n=all.length;
  const cases=all.filter(s=>s.biasStatus==='unit conflict').length;
  write('coverage','Of '+dev.reduce((a,r)=>a+r.eligible,0)+' eligible short pulses in nine development cells, the locked rule selected '+n+'. We could verify the holding current for '+c.n+' pulses across '+c.donors+' donors. The remaining trials stay outside the fit.');
  for(const [v,name,color] of [[c.n,'Usable current commands','#32756a'],[cases,'Conflicting current units','#b87d3f'],[n-c.n-cases,'No usable holding value','#968e80']]){
    const block=el('span'),key=el('div'),swatch=el('i');
    block.style.width=(100*v/n)+'%';block.style.background=swatch.style.background=color;
    q('flow').append(block);key.append(swatch,el('b',v),el('span',name));q('flow-labels').append(key);
  }
  const flips=all.filter(s=>s.valid&&((s.uncorrectedMs===null)!==(s.observedMs===null))).length;
  write('correction','We subtracted 14 mV from raw measured voltages once. Omitting that correction changes the event label on '+flips+' of '+c.n+' scored trials. '+all.filter(s=>s.valid && s.preEvents>0).length+' had pre-pulse events.');
  for(const r of records){
    const a=el('a',r.cell);a.href='https://celltypes.brain-map.org/experiment/electrophysiology/'+r.cell;
    tableRow(q('coverage-rows'),[a,r.eligible,r.sweeps.length,r.sweeps.filter(s=>s.valid).length,
      r.cell===split.sameCell.cell?'Source':'Development']);
  }
  const conflicted=records.filter(r=>r.sweeps.some(s=>s.scenarios?.zero));
  options(q('conflict'),conflicted.map((r,i)=>[i,r.cell+(r.cell===split.sameCell.cell?' · source model':' · development')]));
  function sensitivity(){
    const r=conflicted[+q('conflict').value];
    const rows=r.sweeps.filter(s=>s.scenarios?.zero);
    const body=q('alternatives');body.replaceChildren();
    const cases=[['zero','Zero bias']];
    if(rows.every(s=>s.scenarios.assumePa))cases.push(['assumePa','Assume pA']);
    for(const [k,name] of cases){
      const inputs=rows.map(s=>({...s,...s.scenarios[k],valid:true}));
      for(const i of [unscaled,final.index]){
        const result=evaluate(inputs,i);
        tableRow(body,[name+' · '+gain(gains[i]),result.hit+result.extra,result.miss,result.extra,
          result.maeMs===null?'—':number(result.maeMs,2)+' ms']);
      }
    }
    const summary=cases.length===1?'No holding value was supplied. Only zero bias can be explored. ':
      'The assumed units are unverified. ';
    write('sensitivity',rows.filter(s=>s.observedMs!=null).length+' measured spikes in '+rows.length+' excluded trials. '+
      summary+'The '+gain(final.gain)+' multiplier was fixed on the development data. MAE averages absolute timing error on paired spikes. '+
      (r.cell===split.sameCell.cell?'This cell supplied the published fit. Its training overlap is unknown.':''));
  }
  q('conflict').onchange=sensitivity;sensitivity();
  const repeated=repetitions(dev);
  write('repeat-note',repeated.filter(x=>x.mixed).length+' of '+repeated.length+' repeated commands produced both a recorded spike and a silent response. For example, one neuron fired on four of five 210 pA sweeps. A deterministic prediction based solely on these command settings must miss at least one of those outcomes.');
  for(const r of repeated){
    const tr=tableRow(q('repeat-rows'),[r.cell,number(r.incrementPa,2),number(r.holdingPa,5),r.sweeps.join(', '),r.recorded+' / '+r.events.length,r.predicted+' / '+r.events.length]);
    if(r.mixed)tr.children[4].className='p-bad';
  }
  q('load').hidden=true;q('human').hidden=false;choose(0);
  q('inspect-pre').onclick=async()=>{
    choose(folds.findIndex(f=>f.cell===519853636));
    selected=sweeps().findIndex(s=>s.sweep===7);
    wide=true;vRange.min=0;vRange.value=76;
    q('v-wide').setAttribute('aria-pressed','true');
    write('v-wide','Zoom to pulse');
    await voltageView(true);
    vRange.focus({preventScroll:true});
    q('clamp-chart').scrollIntoView({block:'center'});
  };
  await holds(q,write,data).catch(e=>write('hold-explain','Holding control is unavailable. '+e.message));
  return data;
}

async function holds(q,write,data){
  const control=await read('hold-control.json');
  const median=values=>{
    const v=values.slice().sort((a,b)=>a-b);
    return (v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2;
  };
  let n=0,extra=0;
  const pre=control.rows.filter(s=>s.prePeakMv>=0);
  const measured=data.records.flatMap(r=>r.sweeps).filter(s=>s.valid&&s.preEvents>0);
  for(const [i,f] of data.outcome.folds.entries()){
    const sweeps=data.records.find(r=>r.cell===f.cell).sweeps.filter(s=>s.valid);
    const sham=control.rows.filter(r=>r.cell===f.cell);
    if(sham.length!==sweeps.length)throw Error('Inconsistent control count.');
    const hits=sham.filter(s=>s.predictedMs!==null);
    n+=hits.length;
    extra+=hits.filter(h=>{
      const s=sweeps.find(s=>s.sweep===h.sweep);
      return s.observedMs===null && s.predictedMs[f.index]!==null;
    }).length;
    tableRow(q('hold-rows'),['Donor '+(i+1),...['holdingPa','baselineMv','predictedBaselineMv'].map(k=>number(median(sweeps.map(s=>s[k])),2)),
      f.calibrated.extra+' / '+(f.calibrated.extra+f.calibrated.quiet),hits.length+' / '+sweeps.length]);
  }
  write('hold-explain','Keeping the holding current and removing the 3 ms step produced a modeled spike in '+n+' of '+control.rows.length+' trials. '+extra+' of the '+data.outcome.calibrated.extra+' false alarms also had a spike in this control. No matching human sham recording was used.');
  write('pre-activity','Before the step, the model reached 0 mV in '+pre.length+' windows across '+
    new Set(pre.map(s=>s.cell)).size+' donor. The recordings had '+measured.length+
    ' windows with a qualifying pre-pulse event.');
}

async function clamp(q,write){
  const {rows,summary}=await read('clamp.json');
  const count=summary.crossSolver,ref=summary.refinement.neuron;
  write('clamp-note','We replayed the lowest and highest usable step per donor. The two solvers agreed within the numerical limits on '+count.passed+' of '+count.total+' same-step comparisons. Refining NEURON from 5 to 1.25 µs passed '+ref.passed+' of '+ref.total+'. The table compares both solvers at 5 µs, followed by the finer NEURON event time. A dash means no qualifying spike.');
  for(const r of rows.filter(t=>t.dtMs===.005)){
    const finer=rows.find(t=>t.id===r.id&&t.dtMs===.00125);
    const tr=tableRow(q('clamp'),[r.cell+' / '+r.sweep,number(r.incrementPa,1),number(r.jsMs),number(r.neuronMs),
      r.rmsMv.toExponential(2),r.maxMv.toExponential(2),number(finer.neuronMs)]);
    if(!r.pass)tr.className='p-bad';
  }
}

const places=['Center','−X','+X','−Y','+Y','−Z','+Z'];
const place=p=>p<0?'Zero control':places[p];
const mesh=([m,t])=>m+' µm / '+t+' µs';
function groupName(g){
  const [a,b,c]=g.from,[x,y,z]=g.to;
  switch(g.kind){
    case 'solver':return mesh(g.from);
    case 'mesh':return g.engine+' · '+a+' → '+x+' µm at '+b+' µs';
    case 'pad':return 'JS · '+c+'×'+c+' → '+z+'×'+z+' at '+mesh(g.from);
    default:return g.engine+' · '+b+' → '+y+' µs at '+a+' µm';
  }
}
const pairLabels=(g)=>{
  if(g.kind==='solver')return ['JavaScript','NEURON'];
  if(g.kind==='mesh')return [g.from[0]+' µm',g.to[0]+' µm'];
  if(g.kind==='pad')return [g.from[2]+'×'+g.from[2],g.to[2]+'×'+g.to[2]];
  return [g.from[1]+' µs',g.to[1]+' µs'];
};
function comparisonCsv(report){
  const rows=[['evidence','comparison','solver_A','solver_B','position','drive_uA','mesh_A_um','mesh_B_um',
    'dt_A_us','dt_B_us','pad_A','pad_B','labels_A','labels_B','target_A_ms','target_B_ms','max_shift_ms',
    'max_rms_mV','max_error_mV','recording_rms_uV','recording_limit_uV','current_residual_nA','pass','issues']];
  for(const g of report.groups)for(const p of [...g.pairs,g.control]){
    const a=report.trials[p.a],b=report.trials[p.b];
    rows.push(['Simulation',g.kind,a.engine,b.engine,place(p.position),a.ampUa,a.meshUm,b.meshUm,
      a.dtUs,b.dtUs,a.grid,b.grid,a.labels.join('/'),b.labels.join('/'),a.apMs[0],b.apMs[0],
      p.maxTimingMs,p.maxRmsMv,p.maxErrorMv,p.neuralRmsUv,p.neuralLimitUv,
      Math.max(a.maxResidualNa,b.maxResidualNa),p.pass,p.issues.join(' ')]);
  }
  return rows;
}

async function numerical(q,write){
  const report=await read('numerics.json');
  const {groups,trials,signals,limits}=report;
  const error=v=>v==null?'—':v<.001&&v!==0?v.toExponential(2):number(v,5);
  const matched=groups.filter(g=>g.kind==='solver').flatMap(g=>g.pairs);
  const solverPass=matched.filter(p=>p.pass).length;
  const achieved=groups.filter(g=>g.kind==='nominal').at(-1)?.pairs[0];
  const finest=achieved?' At the center, the last two steps differ by '+number(achieved.maxTimingMs,4)+' ms in spike time and '+number(achieved.maxErrorMv,2)+' mV at worst. This pair '+(achieved.pass?'passes':'fails')+' the original checks.':'';
  write('narrative',solverPass+' of '+matched.length+' driven comparisons passed when JavaScript and NEURON used identical settings. Refining one setting at a time tests another question. Does the answer change with resolution?'+finest);
  const kind=q('kind'),pair=q('pair'),position=q('position'),signal=q('signal'),range=q('time'),zoom=q('time-zoom');
  const chart=voltagePlot(q('signal-chart'),k=>{range.value=k;draw();});
  const config=()=>groups[+pair.value];
  const entry=()=>[...config().pairs,config().control].find(p=>p.position===+position.value);
  let ticket=0,curves=null,short=false;
  function draw(){
    if(!curves)return;
    const recording=signal.selectedIndex===3;
    const labels=pairLabels(config());
    const units=recording?' µV':' mV';
    range.min=recording?1:0;range.max=short?160:480;
    const k=+range.value,idx=k-Number(recording);
    const [a,b]=curves.map(v=>v[idx]);
    chart({curves,cursor:k,max:+range.max,recording});
    write('clock',number(k*.025)+' ms');
    range.setAttribute('aria-valuetext',q('clock').textContent+' · '+number(a,4)+units+' and '+number(b,4)+units);
    write('point',labels[0]+' '+number(a,4)+units+' · '+labels[1]+' '+number(b,4)+units+' · |Δ| '+Math.abs(a-b).toPrecision(3)+units);
  }
  const trace=async id=>{
    const meta=signals.find(m=>m.a<=id&&m.b>id);
    const block=await asset(meta);
    const r=block[id-meta.a];
    if(r.id!==id)throw Error('Unexpected waveform index.');
    return r;
  };
  function metric(title,value,pass){
    const line=el('div');
    line.append(el('span',title),el('strong',value+(pass?'':' · fail'),pass?'p-good':'p-bad'));
    q('metrics').append(line);
  }
  async function render(){
    const id=++ticket, g=config(),p=entry(),a=trials[p.a],b=trials[p.b];
    const [left,right]=pairLabels(g);
    write('left',left);write('right',right);
    write('pair-title',place(p.position)+' · '+signal.selectedOptions[0].text);
    const event=t=>t.apMs[0]==null?(t.labels[0]==='local'?'local crossing':'quiet'):time(t.apMs[0])+(t.duringDrive[0]?' during drive':'');
    write('pair-info','Target '+event(a)+' → '+event(b)+' · '+a.nodes+' / '+b.nodes+' nodes');
    write('verdict',p.pass?'Pass':'Outside limits');
    q('verdict').className=p.pass?'p-good':'p-bad';
    q('metrics').replaceChildren();
    const same=a.labels.every((s,i)=>s===b.labels[i]);
    metric('Cell labels',same?'All match':'Changed',same);
    metric('Time ≤ '+limits.eventTimeMs+' ms',p.maxTimingMs==null?'No pair':error(p.maxTimingMs),p.maxTimingMs==null||p.maxTimingMs<=limits.eventTimeMs+1e-14);
    metric('RMS ≤ 1 mV',error(p.maxRmsMv),p.maxRmsMv<=limits.voltageRmsMv);
    metric('Max ≤ 5 mV',error(p.maxErrorMv),p.maxErrorMv<=limits.voltageMaximumMv);
    metric('Recording (µV)',error(p.neuralRmsUv)+' / '+error(p.neuralLimitUv),p.neuralRmsUv<=p.neuralLimitUv+1e-14);
    const residual=Math.max(a.maxResidualNa,b.maxResidualNa);
    metric('Residual ≤ 10⁻⁸ nA',residual.toExponential(2),residual<=limits.currentResidualNa);
    write('rule',g.passed+' of '+g.total+' driven positions passed this comparison. RMS and peak error use the worst cell. Recording RMS is shown against its limit.');
    curves=null;q('trial-csv').disabled=true;
    write('point','Reading full-resolution samples…');
    q('signal-chart').style.visibility='hidden';
    try{
      const source=await Promise.all([trace(p.a),trace(p.b)]);
      if(id!==ticket)return;
      const s=signal.selectedIndex;
      curves=source.map(r=>s===3?r.neuralUv:r.somaMv[s]);
      q('signal-chart').style.visibility='visible';
      q('trial-csv').disabled=false;
      draw();
    }catch(e){if(id===ticket)write('point',e.message);}
  }
  function selectPair(){
    const last=+position.value,g=config();
    options(position,[...g.pairs,g.control].map(p=>[p.position,place(p.position)+(p.pass?' · pass':' · fail')]));
    if([...g.pairs,g.control].some(p=>p.position===last))position.value=last;
    render();
  }
  function selectKind(groupIndex){
    options(pair,groups.flatMap((g,i)=>g.kind===kind.value?[[i,groupName(g)]]:[]));
    if(groupIndex!=null)pair.value=groupIndex;
    selectPair();
  }
  kind.onchange=()=>selectKind();pair.onchange=selectPair;
  position.onchange=signal.onchange=render;
  range.oninput=draw;
  zoom.onclick=()=>{short=!short;zoom.setAttribute('aria-pressed',String(short));zoom.textContent=short?'Full 12 ms':'First 4 ms';draw();};
  q('trial-csv').onclick=()=>{
    if(!curves)return;
    const p=entry(),labels=pairLabels(config()),offset=signal.selectedIndex===3?1:0;
    const rows=[['evidence','settings','position','signal','time_ms',...labels,'unit']];
    curves[0].forEach((v,i)=>rows.push(['Simulation',groupName(config()),place(p.position),signal.selectedOptions[0].text,(i+offset)*.025,v,curves[1][i],offset?'µV':'mV']));
    save('matched-simulation-traces.csv',rows,true);
  };
  q('comparison-csv').onclick=()=>save('numerical-comparisons.csv',comparisonCsv(report),true);
  q('numeric-json').onclick=()=>save('numerical-comparisons.json',report);
  const grid=q('comparisons');
  groups.forEach((g,i)=>{
    const t=g.pairs.map(p=>p.maxTimingMs).filter(Number.isFinite);
    const title=(g.kind==='solver'?'JS vs NEURON · ':'')+groupName(g);
    const jump=button(title,()=>{kind.value=g.kind;selectKind(i);q('numeric').scrollIntoView({block:'start'});});
    const row=tableRow(grid,[jump,g.passed+' / '+g.total,t.length?error(Math.max(...t)):'—',
      error(Math.max(...g.pairs.map(p=>p.maxRmsMv))),error(Math.max(...g.pairs.map(p=>p.maxErrorMv))),g.control.pass?'Pass':'Fail']);
    row.children[1].className=g.passed===g.total?'p-good':'p-bad';
  });
  if(!achieved)kind.querySelector('[value=nominal]').remove();
  q('numeric').hidden=false;
  selectKind();
  const curves3=await asset(report.diagnosticAsset);
  const controls=voltagePlot(q('control-chart'));
  const diagPos=q('diag-pos'),diagMesh=q('diag-mesh');
  const up=curves3.filter(r=>r.meshUm===2.5&&r.deltaUm[2]===5);
  write('mechanism','On the finer mesh the soma peaked at '+number(up[0].peakMv,2)+' mV with normal channels and '+number(up[1].peakMv,2)+' mV with sodium conductance disabled. The model needs sodium activity for this crossing. It occurs before the stimulus ends.');
  function diagnostic(){
    const mode=diagPos.value;
    const rows=curves3.filter(r=>r.meshUm===(diagMesh.value==='fine'?2.5:10)&&
      (mode==='off'?r.ampUa===0:r.ampUa===25&&r.deltaUm[2]===(mode==='up'?5:0)));
    const body=q('control-rows');body.replaceChildren();
    rows.forEach((r,i)=>tableRow(body,[['Active','No sodium','Fixed gates'][i],number(r.peakMv,2),number(r.somaCrossingMs,4)]));
    const x=rows[0];
    write('control-note',(x.somaCrossingMs==null?'No active threshold crossing.':'Active crossing at '+time(x.somaCrossingMs)+', '+(x.somaCrossingMs<1.2?'during':'after')+' stimulation.')+
      (x.postCrossingMs==null?' No new upward crossing after 1.2 ms.':' Post-drive crossing at '+time(x.postCrossingMs)+'.'));
    controls({curves:rows.map(r=>r.somaMv),max:160});
  }
  diagPos.onchange=diagMesh.onchange=diagnostic;
  q('sodium').hidden=false;diagnostic();
}

async function confirmation(q,write){
  const input=q('plan-file');
  let serial=0;
  async function check(file){
    const ticket=++serial;
    const issues=q('issues');issues.replaceChildren();
    write('plan-status','Checking metadata…');
    try{
      if(file?.size>2e6)throw Error('Choose a JSON plan up to 2 MB.');
      const plan=file?JSON.parse(await file.text()):await read('confirmation-plan.json');
      const result=await inspectConfirmation(plan);
      if(ticket!==serial)return;
      const prefix=file?'Local plan':'Study template';
      const verdict=result.ready?'Metadata checks passed. A custodian must verify the approval and blinding record.':'Blocked · '+result.issues.length+' checks outstanding.';
      write('plan-status',prefix+' · '+verdict+(result.digest?' Design SHA-256 '+result.digest:''));
      for(const issue of result.issues)issues.append(el('li',issue));
    }catch(e){if(ticket===serial)write('plan-status','Cannot check plan. '+e.message);}
  }
  q('inspect').onclick=()=>input.click();
  input.onchange=()=>{if(input.files[0])check(input.files[0]);input.value='';};
  q('example').onclick=()=>check(null);
  await check(null);
}

export function mount(root){
  const q=k=>root.querySelector('[data-'+k+']');
  const write=(k,v)=>{q(k).textContent=v;};
  const run=(fn,label)=>fn(q,write).catch(e=>{
    const node=q(label);node.hidden=false;node.setAttribute('role','alert');node.textContent='This section could not be verified. '+e.message;
  });
  return Promise.all([run(human,'load'),run(numerical,'narrative'),run(confirmation,'plan-status'),run(clamp,'clamp-note')]);
}
