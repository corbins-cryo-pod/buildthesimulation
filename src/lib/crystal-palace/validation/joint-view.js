import {analyze,parseStudy,illustration,modelScreen,idealRepeats,blankSchedule,limits,labels,targets,drives} from './command-study.js';

const pct=x=>x==null?'?':(100*x).toFixed(1)+'%';
const interval=b=>b?b.map(pct).join(' to '):'—';
const delta=x=>x==null?'?':(Math.abs(x)<.00005?'0.00':(x*100).toFixed(2));
const pairNames=['AB','AC','BC'];
const verdict={within:'Within limits',miss:'Outside limits',uncertain:'Inconclusive',descriptive:'Descriptive only',incomplete:'Missing commands'};
const tones=['#ffbc76','#7aebd1','#c9b6ff'];
const csvHeader='condition,trial,A,B,C';
const source='https://allensdk.readthedocs.io/en/stable/_static/examples/nb/ecephys_optotagging.html';
const side=`
<small>Joint trials / Evidence</small>
<label>Data source<select name="studySource">
  <option value="recording">Allen · recorded pulses</option>
  <option value="quiet">Example · silent cells</option>
  <option value="coupled">Example · shared errors</option>
  <option value="independent">Example · separate errors</option>
</select></label>
<div data-record-settings>
  <label>Analyze pair<select name="studyPair"><option>AB</option><option>AC</option><option>BC</option></select></label>
  <button data-study="pulseFile">Download pulse CSV ↓</button>
  <p>Three recorded units on distinct probes. Unit C is a comparison unit. These labels are separate from the simulated human cells.</p>
</div>
<div data-model-settings hidden><label>Response rule<select name="studyReadout"><option value="soma">Somatic event</option><option value="path">Ordered axon sequence</option></select></label></div>
<div data-condition-settings hidden><label>Condition<select name="studyCondition"></select></label></div>
<div data-goals hidden>
  <small>Decision limits</small>
  <label>Minimum correct pattern · %<input name="studyCorrect" type="number" min="51" max="100" value="80" step="any"></label>
  <label>Maximum C events · %<input name="studyOff" type="number" min="0" max="49" step="any" value="5"></label>
  <label>Allowed |Δ| · percentage points<input name="studyDelta" type="number" min="0.01" max="25" step="any" value="5"></label>
  <button data-study="defaults">Reset limits</button>
  <p>Illustrative limits. Set these before viewing your own data. Changing them after inspection is exploratory.</p>
</div>
<small>Analyze your experiment</small>
<details data-planner><summary>Plan trial counts</summary>
<p data-needed></p>
<p>One fixed condition with four commands and no errors. This best case is a lower limit for that design, not a power calculation. Actual errors or additional groups can require more trials.</p>
<label>Repeats per command<input type="number" min="1" max="25000" value="140" name="studyN"></label>
<label>Shuffle seed<input type="number" min="1" max="2147483646" value="17" name="studySeed"></label>
<button data-study="sheet">Blank trial worksheet ↓</button>
<p>Each block has all four commands in a seeded random order. Fill in the three responses before import. Keep ? for unknowns. This sheet records observations and cannot operate a device.</p></details>
<button class="nv-primary" data-study="load">Import trial CSV</button>
<input type="file" name="studyFile" accept=".csv,text/csv" hidden>
<button data-study="sample">Command example ↓</button>
<details><summary>CSV format</summary>
<p>Use one simultaneous observation per row. Keep preparation, units, state and settings fixed within a condition.</p>
<code>condition,command,trial,A,B,C<br>set1,A,1,1,0,0</code>
<p>Commands are none, A, B or AB. Mark events with 1, no event with 0 and unresolved responses with ?. Use a unique trial ID per command and condition. IDs use letters, numbers, periods, underscores and dashes.</p>
<p>For observational data omit the command column. Up to 5 MB, 100,000 rows and 100 groups. Files stay in this browser.</p></details>
<div data-study-error role="alert" hidden></div>`;

const explanation=`<details class="jt-info"><summary>How the decision works</summary>
<p>A command succeeds only if the entire ABC pattern is correct, including no event at C. All four commands must meet the pattern goal, the ceiling on C and the allowed association margin in the same condition. Missing commands prevent a complete decision. A single deterministic simulation receives no probability estimate.</p>
<p>Δ is the observed joint probability minus the product of the two marginal probabilities. The bounds use the equivalent binary determinant p₀₀ p₁₁ − p₀₁ p₁₀. A zero estimate can occur if either unit always responds or never responds. An interval crossing zero alone cannot establish practical independence.</p>
<p>Clopper–Pearson limits with a Bonferroni adjustment cover the individual rates, four pair outcomes and any exact pattern scores simultaneously at 95% across the analysis. Bounds widen to cover all possible labels for ?. They assume independent, identically distributed repetitions within each group. Serial dependence, unit drift and post hoc condition selection can invalidate this interpretation.</p>
<p>“Within limits” refers only to the chosen tolerances. These pairwise checks cannot establish three-way independence. Intervals for constructed examples demonstrate the calculation only.</p></details>`;

export function recordings(data){
  if(data.schema!=='palace-optotagging/1'||data.session!==829720705||data.pulses.length!==75||
    data.units.length!==3||new Set(data.units.map(u=>u.probe)).size!==3||
    data.pulses.some(p=>!Number.isInteger(p.id)||!/^([01]{3})$/.test(p.pre)||!/^([01]{3})$/.test(p.post)||
      ![1.3,1.7,2].includes(p.level)||p.spikesUs.length!==3||!p.spikesUs.every(s=>s.every(Number.isFinite))))
    throw Error('The Allen recording does not match the expected session.');
  const later=data.pulses.filter(p=>!p.selection),groups=[];
  const levels=[1.3,1.7,2];
  for(const level of levels){
    const trials=later.filter(p=>p.level===level);
    if(trials.length!==13)throw Error('Missing held-out pulse.');
    for(const pair of pairNames)for(const w of ['pre','post']){
      const order=pair+'ABC'.replace(pair[0],'').replace(pair[1],'');
      const patterns={};
      for(const p of trials){
        const k=[...order].map(letter=>p[w]['ABC'.indexOf(letter)]).join('');
        patterns[k]=(patterns[k]||0)+1;
      }
      groups.push({condition:[level,pair,w].join('-'),command:'',patterns,n:trials.length});
    }
  }
  const report=analyze(groups,limits,'recording');
  report.source={session:data.session,sha256:data.sha256,nwb:data.source,units:data.units,
    heldOutIds:later.map(p=>p.id),windowsMs:[[-10,-2],[1,9]],order:'first two letters are the chosen pair, remaining unit is third'};
  const csv=[csvHeader,...later.flatMap(p=>['pre','post'].map(w=>['level'+p.level+'-'+w,p.id,...p[w]].join(',')))].join('\n');
  return {report,levels,later,csv};
}

function raster(unit,j,trials,at){
  let svg='<svg viewBox="0 0 246 222" role="img" aria-label="Spike times for unit '+unit.id+' in 13 held-out trials">';
  const x=t=>12+(t+12)*8.5;
  svg+='<rect width="246" height="222" fill="#102d30"/>';
  for(const [lo,hi,color] of [[-10,-2,'#23454a'],[0,10,'#544330'],[1,9,'#1c554f']])
    svg+='<rect x="'+x(lo)+'" y="32" width="'+(hi-lo)*8.5+'" height="156" fill="'+color+'"/>';
  svg+='<text x="11" y="20" fill="'+tones[j]+'">'+'ABC'[j]+' · '+unit.area+'</text><text x="235" text-anchor="end" y="20" fill="#c3d6cd">'+unit.id+'</text>';
  trials.forEach((p,k)=>{
    const y=32+k*12;
    if(k===at)svg+='<rect x="4" y="'+y+'" width="238" height="12" fill="#ffffff1a" stroke="#d1e6da" stroke-width=".7"/>';
    for(const t of p.spikesUs[j])svg+='<rect x="'+(x(t/1000)-1.1)+'" y="'+(y+1.5)+'" width="2.2" height="9" fill="'+tones[j]+'"/>';
  });
  for(const t of [-10,0,10]){
    svg+='<path d="M'+x(t)+' 29v163" stroke="#bbd3c945" stroke-width=".9"/><text x="'+x(t)+'" text-anchor="middle" y="207" fill="#e5ece6">'+t+'</text>';
  }
  return svg+'<text x="236" y="207" text-anchor="end" fill="#e5ece6">ms</text></svg>';
}
const counts=g=>[g.a,g.b,g.c].map(q=>q.min+' / '+g.n);
function bandText(g){return g.band?delta(g.band[0])+' to '+delta(g.band[1]):'—';}
function jointDetails(rows,table){
  return '<details class="jt-info"><summary>All simultaneous outcomes and intervals</summary>'+
    table(['Group','000','001','010','011','100','101','110','111','Unresolved'],rows.map(g=>[
      g.command||g.condition,...Array.from({length:8},(_,k)=>g.patterns[k.toString(2).padStart(3,'0')]||0),g.unresolved]))+
    table(['Group','P(A)','P(B)','P(C)','P(AB)','Δ · pp','95% bounds · pp'],rows.map(g=>[
      g.command||g.condition,...[g.a,g.b,g.c,g.ab].map(q=>pct(q.rate)),delta(g.delta),bandText(g)]))+
    '<p>Counts use ABC order. A question mark indicates that unresolved labels could change the rate. The JSON export preserves partial patterns and bounds.</p></details>';
}

export function mountStudy(root,{load,table,download,commit}){
  const aside=root.querySelector('[data-study-side]'),main=root.querySelector('[data-study-main]');
  aside.innerHTML=side;
  const find=q=>aside.querySelector(q),input=k=>find('[name="study'+k+'"]');
  const sourceField=input('Source'),alert=find('[data-study-error]');
  let archive,record,kind='recording',report,groups,example,model,selected=0,at=0,serial=0;
  const active=()=>sourceField.value;
  function msg(error){
    alert.hidden=!error;
    alert.textContent=error?.message||'';
  }
  const number=k=>input(k).valueAsNumber;
  function planning(){
    const t=getLimits(),n=idealRepeats(t);
    find('[data-needed]').textContent='For ≥'+t.correct+'% correct, C ≤'+t.off+'% and |Δ| ≤'+t.association+' pp, '+
      (n?'a perfect result needs '+n.toLocaleString('en-US')+' repeats per command ('+(4*n).toLocaleString('en-US')+' total).':
        'no finite count can certify these limits.')+' Adjust the limits on a command example.';
  }
  function getLimits(){return {correct:number('Correct'),off:number('Off'),association:number('Delta')};}
  function update(state,text){
    report=state;
    if(state)planning();
    commit(state,text);
  }
  function modes(){
    const commands=!!groups?.[0]?.command;
    find('[data-record-settings]').hidden=kind!=='recording';
    find('[data-model-settings]').hidden=kind!=='model'||!model?.path;
    find('[data-goals]').hidden=!commands||kind==='model';
    find('[data-condition-settings]').hidden=kind==='recording'||!commands||input('Condition').length<=1;
  }
  function recorded(){
    const pair=input('Pair').value,level=record.levels[selected];
    const rows=record.later.filter(p=>p.level===level),p=rows[at];
    const lookup=(v,w,pairId=pair)=>record.report.results.find(g=>g.condition===[v,pairId,w].join('-'));
    const observed=lookup(level,'post');
    const fixed=[observed.a,observed.b].some(q=>q.min===0||q.min===rows.length);
    const abc=r=>['A','B','C'].map((l,j)=>l+' '+r[j]).join(' · ');
    main.innerHTML='<small>Mouse visual cortex   /   Allen Brain Observatory   /   829720705</small>'+
      '<h3>Which units fired together?</h3><p>These three units were recorded simultaneously during the same light pulses. Each row follows one held-out pulse across the three probes.</p>'+
      '<div class="nv-commands">'+record.levels.map((v,j)=>'<button data-level="'+j+'" aria-pressed="'+(selected===j)+'">Level '+v.toFixed(1)+'</button>').join('')+'</div>'+
      '<div class="jt-raster">'+archive.units.map((u,j)=>raster(u,j,rows,at)).join('')+'</div>'+
      '<div class="jt-scrub"><span>Trial '+(at+1)+' / '+rows.length+'</span><input type="range" aria-label="Inspect held-out trial" min="0" max="12" value="'+at+'" data-inspect><span>Pulse '+p.id+'</span></div>'+
      '<p class="jt-selected">Before &nbsp; '+abc(p.pre)+' &nbsp; → &nbsp; After &nbsp; '+abc(p.post)+'</p>'+
      '<p>Each tick is a spike. Blue marks −10 to −2 ms. Green marks 1 to 9 ms from light onset. The pulse lasts 10 ms. Move the slider to inspect another row.</p>'+
      table(['Window','Unit A','Unit B','Unit C',pair+' together','Δ · pp','95% bounds · pp'],['pre','post'].map(w=>{
        const g=lookup(level,w);return [w==='pre'?'Before':'After',...counts(lookup(level,w,'AB')),g.ab.min+' / '+g.n,delta(g.delta),bandText(g)];
      }))+
      '<p class="nv-error">'+(fixed?'One of the selected units never varies in the response window. A zero Δ cannot distinguish dependence in these trials. ':'Thirteen repeats give a wide range of plausible associations. ')+
      'A shared optical pulse cannot test whether either unit can be commanded separately.</p>'+
      '<details class="jt-info"><summary>Compare all levels and pairs</summary>'+
      table(['Level','Pair','Window','n','Pair events','Δ · pp','95% bounds · pp'],record.report.results.map(g=>{
        const [v,k,w]=g.condition.split('-');return [Number(v).toFixed(1),k,w,g.n,g.ab.min,delta(g.delta),bandText(g)];
      }))+'</details>'+
      '<details class="jt-info"><summary>Recording, unit selection and reuse</summary>'+
      '<p>Allen Institute, Allen Brain Observatory, Visual Coding Neuropixels. One Pvalb-Cre mouse, session 829720705. The level labels come from the source data. The first 12 of 25 pulses at each level ranked units. Only the remaining 13 at each level contribute to the displayed statistics.</p>'+
      '<p>Among '+archive.eligible+' screened visual units, A and B had the largest increases in event count on different probes. C had the highest pre-pulse count on a third probe. A spike in the half-open window counts once. A spike need not be caused by the light. Pre and post are paired observations. Do not pool windows, stimulus levels or trial IDs.</p>'+
      '<p><a href="'+source+'" target="_blank" rel="noopener">AllenSDK optotagging protocol</a> · <a href="'+archive.source+'">Original NWB · 1.68 GB</a> · <a href="https://alleninstitute.org/legal/terms-use/" target="_blank" rel="noopener">Allen terms</a></p></details>'+explanation;
    update({...record.report,view:{pair,level,trial:p.id}},'Measured spikes  /  39 held-out pulses  /  3 levels');
  }
  function summarize(){
    const commanded=!!groups[0].command;
    const r=analyze(groups,commanded&&kind!=='model'?getLimits():limits,kind);
    const condition=input('Condition').value;
    const rows=commanded?r.results.filter(g=>g.condition===condition).sort((a,b)=>drives.indexOf(a.command)-drives.indexOf(b.command)):r.results;
    const modelOnly=kind==='model';
    const state=r.conditions.find(g=>g.condition===condition);
    if(r.comparisons&&commanded)r.idealRepeatsForOneCondition=idealRepeats(r.limits);
    const name=kind==='synthetic'?'Constructed example · '+({quiet:'silent cells',coupled:'shared errors',independent:'separate errors'})[example]:modelOnly?'Deterministic model · '+condition:'Imported CSV · unverified';
    if(modelOnly)r.model=model.meta;
    if(!commanded){
      main.innerHTML='<small>Observations grouped by condition</small><h3>Do A and B respond independently?</h3>'+
        '<p>Command labels are absent. Compare residual association within each condition. No target or bystander goal is scored.</p>'+
        table(['Condition','n','A','B','C','AB','Δ · pp','95% bounds · pp'],rows.map(g=>[g.condition,g.n,...[g.a,g.b,g.c,g.ab].map(q=>pct(q.rate)),delta(g.delta),bandText(g)]))+
        jointDetails(rows,table)+explanation;
    }else{
      const matched=rows.filter(g=>g.correct.min===g.n).length;
      const issues=new Set();
      if(!modelOnly)for(const g of rows){
        if(g.correct.band[1]<r.limits.correct/100)issues.add('correct pattern rate');
        if(g.c.band[0]>r.limits.off/100)issues.add('unit C event rate');
        if(g.band[0]>r.limits.association/100||g.band[1]<-r.limits.association/100)issues.add('residual association');
      }
      const heading=modelOnly?matched+' of 4 command patterns matched':verdict[state.status];
      let note=modelOnly?'One deterministic outcome per command. Replaying a model cannot estimate trial-to-trial dependence.':
        state.missing.length?'Supply the missing commands for this condition · '+state.missing.join(', '):
        rows.every(g=>g.patterns['000']===g.n)?'Both targets stayed silent. Zero association alone would miss the failure of all active commands.':
        state.status==='within'?'All four commands meet the chosen limits for correct patterns, C and residual association. This is a practical tolerance check.':
        state.status==='miss'?'At least one command misses the limit for '+[...issues].join(' and ')+'. Inspect the intervals below.':
        'The data do not resolve every limit. A range crossing zero is insufficient evidence of practical independence.';
      if(modelOnly&&condition==='traced-path')note+=' Either direction of ordered propagation is 1. Unresolved paths remain ?. This readout covers the monitored path only.';
      if(rows.some(g=>g.unresolved))note+=' Unresolved trials are retained. Bounds include the possible outcomes.';
      main.innerHTML='<small>'+name+'</small><h3>'+heading+'</h3><p>'+note+'</p>'+
        '<div class="jt-matrix"><div class="jt-key"><span>ABC outcome</span><span>Requested</span><span>Other</span></div>'+
        '<div class="jt-grid"><b>Drive</b>'+Array.from({length:8},(_,j)=>'<b>'+j.toString(2).padStart(3,'0')+'</b>').join('')+'<b>?</b>'+
        drives.map((d,i)=>{
          const g=rows.find(g=>g.command===d);
          return '<b>'+labels[i]+'</b>'+Array.from({length:9},(_,j)=>{
            const code=j.toString(2).padStart(3,'0'),hit=code===targets[i];
            const n=g?j===8?g.unresolved:g.patterns[code]||0:0;
            return '<span class="'+(hit?'jt-hit':'')+'" style="--fill:'+(g?n/g.n:0)+'" title="'+(g?n+' of '+g.n:'Missing')+'">'+(g?n:'–')+'</span>';
          }).join('');
        }).join('')+'</div></div>'+
        '<p>Counts are simultaneous ABC responses. For A only, the requested pattern is 100. Question marks group partially resolved outcomes.</p>'+
        (modelOnly?table(['Command','Requested','Observed','Result'],rows.map(g=>[labels[drives.indexOf(g.command)],g.target,Object.keys(g.patterns)[0],g.correct.min?'Match':g.correct.max?'Unresolved':'Miss'])):
        table(['Command','n','Exact ABC','95% exact','95% C','95% Δ · pp','Result'],rows.map(g=>[
          labels[drives.indexOf(g.command)],g.n,pct(g.correct.rate),interval(g.correct.band),interval(g.c.band),bandText(g),verdict[g.status]]))+
        '<p>Δ measures joint A and B events above or below the rate expected under independence, in percentage points (pp). Limits apply to whole intervals.</p>'+jointDetails(rows,table))+
        (kind==='synthetic'?'<p class="nv-error">Synthetic teaching example. These counts were constructed to test the analysis. They are not evidence from cells or hardware.</p>':'')+explanation;
    }
    update({...r,selected:commanded?condition:null},name+'  /  '+r.conditions.length+(r.conditions.length===1?' condition':' conditions'));
  }
  function accept(data,type){
    groups=data;kind=type;
    input('Condition').replaceChildren(...[...new Set(groups.map(g=>g.condition))].map(k=>new Option(k,k)));
    modes();summarize();
  }
  function choose(value,label){
    if(![...sourceField.options].some(o=>o.value===value))sourceField.add(new Option(label,value));
    sourceField.value=value;
  }
  function resetLimits(){input('Correct').value=limits.correct;input('Off').value=limits.off;input('Delta').value=limits.association;}
  let imported;
  async function open(value=active()){
    const token=++serial;
    msg(null);
    try{
      sourceField.value=value;
      if(value==='recording'){
        kind='recording';modes();
        if(!archive){
          main.textContent='Loading the recorded pulse windows…';update(null,'Loading recording…');
          const a=await load();if(token!==serial)return;
          record=recordings(a);archive=a;
        }
        recorded();
      }else if(value==='import')accept(imported,'import');
      else if(value==='model')accept(input('Readout').value==='path'&&model.path?model.path:model.soma,'model');
      else{
        example=value;accept(parseStudy(illustration(example)),'synthetic');
      }
    }catch(e){if(token===serial)fail(e);}
  }
  function fail(e){
    msg(e);find('[data-needed]').textContent='Select valid settings to calculate the required repeats.';main.textContent='Analysis unavailable. Correct the input or choose another source.';
    update(null,'No active trial result');
  }
  function attach(run){
    const traced=run.schema==='palace-axon-panel/1';
    model={soma:modelScreen(run),path:traced?modelScreen(run,true):null,
      meta:traced?{protocol:run.protocol,config:run.cells[0].config,ids:run.cells.map(c=>c.id),source:run.source}:
        {protocol:{drive:run.drive,gap:run.gap,dx:run.dx,dt:run.dt},config:run.config,ids:run.specimens}};
    choose('model','Last array screen');input('Readout').value=traced?'path':'soma';open('model');
  }
  function setTrial(n){
    at=n;
    const p=record.later.filter(p=>p.level===record.levels[selected])[at];
    main.querySelectorAll('.jt-scrub span')[0].textContent='Trial '+(at+1)+' / 13';
    main.querySelectorAll('.jt-scrub span')[1].textContent='Pulse '+p.id;
    const abc=r=>['A','B','C'].map((l,j)=>l+' '+r[j]).join(' · ');
    main.querySelector('.jt-selected').textContent='Before   '+abc(p.pre)+'   →   After   '+abc(p.post);
    main.querySelectorAll('.jt-raster svg').forEach(svg=>svg.querySelector('[stroke="#d1e6da"]').setAttribute('y',32+at*12));
    report.view.trial=p.id;
  }
  main.addEventListener('input',e=>{if(e.target.hasAttribute('data-inspect'))setTrial(+e.target.value);});
  main.addEventListener('click',e=>{
    const k=e.target.dataset.level;
    if(k!=null){selected=+k;at=0;recorded();}
  });
  aside.addEventListener('click',e=>{
    const a=e.target.dataset.study;
    if(a==='sheet'){
      try{
        msg(null);
        download('trial-worksheet-'+number('N')+'-seed-'+number('Seed')+'.csv',blankSchedule(number('N'),number('Seed')));
      }catch(e){msg(e);}
    }
    if(a==='load')input('File').click();
    if(a==='sample')download('example-commands.csv',illustration('coupled'));
    if(a==='pulseFile'&&record)download('allen-829720705-held-out.csv',record.csv);
    if(a==='defaults'){resetLimits();open();}
  });
  aside.addEventListener('input',e=>{
    if(e.target.type!=='number'||e.target.closest('[data-planner]'))return;
    try{msg(null);summarize();}catch(err){fail(err);}
  });
  aside.addEventListener('change',async e=>{
    const f=e.target;
    if(f.type==='number')return;
    if(f===input('File')){
      const file=f.files[0];f.value='';if(!file)return;
      const token=++serial;
      try{
        if(file.size>5000000)throw Error('File exceeds 5 MB.');
        const text=await file.text();if(token!==serial)return;
        imported=parseStudy(text);choose('import','Imported trial CSV');open('import');
      }catch(err){if(token===serial)fail(err);}
    }else if(f===input('Condition')){
      try{msg(null);summarize();}catch(err){fail(err);}
    }else open();
  });
  return {open,attach,leave(){serial++;},state:()=>({kind,report,level:selected,
    rows:kind==='recording'&&record?record.later.filter(p=>p.level===record.levels[selected]):[]}),
    level(i){selected=i;at=0;open('recording');}};
}
