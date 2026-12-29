// Scores use the full time window. Timed replay only changes the display.
const get=id=>document.getElementById(id);
const pairs=rows=>[0,1].map(i=>rows.filter(row=>row[i].ok).length);
const pct=(n,d)=>(100*n/d).toFixed(1)+'%';
const list=xs=>xs.map(n=>'#'+n).join(', ');
const labels={fine:'Connected · 2.5 µm',coarse:'Connected · 5 µm',off:'Synapses off · 2.5 µm'};
const change=pair=>pair[0].ok?(pair[1].ok?0:3):(pair[1].ok?1:2);
const marks=['✓','↑','×','↓'];
const meaning=['exact both ways','repaired','still failed','lost exactness'];

export function totals(trials,condition){
  const sets=trials.map(t=>t[condition]);
  const sum=f=>trials.reduce((a,t)=>a+f(t),0);
  const requested=sum(t=>t.targets.length);
  const stats=[0,1].map(i=>{
    const missed=sum(t=>t[condition][i].miss.length);
    return {missed,hits:requested-missed,extras:sum(t=>t[condition][i].extra.length),
      both:sum(t=>t[condition][i].both),drive:sum(t=>t.drive[i])};
  });
  return {requested,stats,exact:pairs(sets),repaired:sets.filter(p=>change(p)===1).length,
    lost:sets.filter(p=>change(p)===3).length};
}

function validateTransfer(data){
  if(data.schema!=='shank-transfer/1'||data.cultures.length!==3||new Set(data.masks).size!==30)
    throw Error('Unexpected transfer study');
  for(const c of data.cultures){
    if(c.trials.length!==30||new Set(c.ids).size!==24)throw Error('Incomplete culture');
    for(const [j,t] of c.trials.entries()){
      if(t.mask!==data.masks[j]||String(t.targets)!==String(c.ids.filter((x,i)=>t.mask>>i&1))
        ||t.drive[1]>t.drive[0])throw Error('Request changed');
      for(const cond of Object.keys(labels)){
        if(t[cond].length!==2)throw Error('Missing comparison');
        for(const r of t[cond]){
          if(r.ok!==(!r.miss.length&&!r.extra.length)||r.complete.length!==t.targets.length
             ||r.first.length!==r.extra.length)throw Error('Missing outcome');
        }
      }
    }
  }
  return data;
}
function line(tag,txt){
  const node=document.createElement(tag);
  node.textContent=txt;
  return node;
}
function summary(data){
  const trials=data.cultures.flatMap(c=>c.trials);
  const {exact,stats:[a,b],requested,repaired,lost}=totals(trials,'fine');
  get('leadFinding').textContent='Exact commands rose from '+exact[0]+' to '+exact[1]+' of 90 in a test of 24 selected cells per culture. Repeated control in living tissue is still open.';
  for(const cond of Object.keys(labels)){
    const result=totals(trials,cond),tr=document.createElement('tr');
    [labels[cond],...result.exact,result.repaired,result.lost].forEach((v,i)=>{
      const cell=line('td',v);
      if(i)cell.dataset.label=['','Original','Refitted','Repaired','New failures'][i];
      tr.append(cell);
    });
    get('overview').append(tr);
  }
  const facts=[
    ['Exact commands',pct(exact[0],90)+' → '+pct(exact[1],90),repaired+' failures repaired. '+lost+' previously exact commands lost.'],
    ['Missed targets',a.missed+' → '+b.missed,'Across '+requested.toLocaleString('en-US')+' target requests on the fine grid.'],
    ['Unwanted responses',a.extras+' → '+b.extras,'The same cell can count again on another command.']
  ];
  for(const [title,value,note] of facts){
    const tile=document.createElement('div');tile.append(line('b',title),line('strong',value),line('p',note));get('fineStats').append(tile);
  }
  const robust=[0,1].map(i=>trials.filter(t=>t.fine[i].ok&&t.coarse[i].ok).length);
  const newErrors=key=>trials.reduce((sum,t)=>sum+t.fine[1][key].filter(x=>!t.fine[0][key].includes(x)).length,0);
  get('robust').textContent='The number of commands passing on both grids rose from '+robust[0]+' to '+robust[1]+' of 90 after refitting. No previously exact fine-grid command was lost. Within commands that already failed, the new settings introduced '+newErrors('miss')+' new target misses and '+newErrors('extra')+' new unwanted responses.';
  const follow=data.challenge.rows;
  for(const key of ['fine','coarse']){
    const cases=follow.map(x=>x[key]);
    const count=f=>[0,1].map(i=>cases.reduce((s,r)=>s+f(r[i]),0)).join(' → ');
    const row=line('tr','');
    [key==='fine'?'2.5 µm':'5 µm',count(r=>+r.extra.includes(4795)),
      count(r=>r.miss.filter(x=>[2753,5439].includes(x)).length),
      count(r=>r.extra.length),pairs(cases).join(' → ')].forEach((v,i)=>{
        const cell=line('td',v);
        if(i)cell.dataset.label=['','4795 recruited','Local misses','All extras','Exact commands'][i];
        row.append(cell);
    });
    get('challenge').append(row);
  }
  const survives=[0,1].map(i=>follow.filter(t=>t.fine[i].ok&&t.coarse[i].ok).length);
  get('challengeNote').textContent='Requiring both grids to pass gives '+survives[0]+' of 16 at the original setting and '+survives[1]+' of 16 after the reduction.';
  const accuracy=[0,1].map(i=>data.cultures.reduce((count,c)=>count+c.trials.filter(t=>
    t.parts.every(k=>c.local[k][i?'after':'before'].ok)===t.fine[i].ok).length,0));
  get('forecast').textContent='With individual settings, the local tests correctly classified '+accuracy[0]+' of 90 combined commands. After refitting, every local combination passed. That would predict 90 exact commands. Only '+accuracy[1]+' passed when combined. The refit reduced total absolute drive across these commands by '+pct(a.drive-b.drive,a.drive)+'.';
  const all=data.cultures.map(c=>c.name+' ('+c.allOn['2.5'].map(r=>24-r.miss.length+' hits, '+r.extra.length+' extras').join(' → ')+')');
  get('allOn').textContent='We also requested all 24 together, separately from the 90 mixed commands. Fine-grid results before and after refitting were '+all.join(', ')+'.';
  const differs=(t,c)=>[0,1].some(i=>['miss','extra'].some(k=>String(t.fine[i][k])!==String(t[c][i][k])));
  get('offNote').textContent='Switching off recurrent connections changed the list of missed or extra cells in '+trials.filter(t=>differs(t,'off')).length+' of 90 comparisons. Changing the grid changed it in '+trials.filter(t=>differs(t,'coarse')).length+'. Both results start from rest. Both modeled collateral branches crossed threshold on '+b.both.toLocaleString('en-US')+' of '+b.hits.toLocaleString('en-US')+' full hits after refitting on the connected fine grid.';
  get('blocked').textContent='For the 90 new requests, '+trials.filter(t=>t.lost.length).length+' would ask for at least one cell removed by that same mask.';
  for(const c of data.cultures){
    const w=c.witness,first=w.tests.add1,second=w.tests.add2;
    const r=document.createElement('div');
    r.append(line('h3','Culture '+c.name+' · #'+w.cell));
    const tested=first.triggered.length+' of '+first.checked+' single additions reproduced the miss.';
    r.append(line('p',tested+(second?' Adding two together reproduced it in '+second.triggered.length+' of '+second.checked+' cases.':'')));
    if(w.example){
      const sub=(second||first).parts.find(p=>p.tag===w.example);
      const same=key=>w[key][1].miss.includes(w.cell)&&!w[key][0].miss.includes(w.cell);
      r.append(line('p','Example with shanks '+sub.shanks.join(' + ')+'. The change '+(same('reduced-off')?'persisted':'did not persist')+' without synapses and '+(same('reduced-grid')?'persisted':'disappeared')+' on the 5 µm grid.'));
    }
    const open=line('button','View request '+w.index+' →');
    open.onclick=()=>{
      get('mixCulture').value=String(data.cultures.indexOf(c));get('condition').value='fine';
      get('strip').children[w.index-1].click();
      get('caseName').scrollIntoView({block:'start'});
    };
    r.append(open);get('examples').append(r);
  }
}

function interactive(data){
  const racks=[get('v0'),get('v1')],dots=[],range=get('frame');
  let index=0,culture,condition,test,views,handle=0;
  function stop(){
    cancelAnimationFrame(handle);handle=0;get('animate').textContent='Replay pulse';
  }
  function show(tick){
    range.value=String(tick);
    range.setAttribute('aria-valuetext',(tick/100).toFixed(2)+' milliseconds');
    get('instant').textContent=(tick/100).toFixed(2)+' ms';
    for(const [i,view] of views.entries()){
      const r=test[condition][i];let hits=0;
      for(const x of view.cells){
        const status=x.extra>0&&x.extra<=tick?'extra':x.idle?'idle':
          x.time&&x.time<=tick?'hit':tick===1500?'miss':'wait';
        if(status==='hit')hits++;
        if(x.node.className!==status){
          x.node.className=status;
          x.node.textContent=({hit:'●',miss:'×',wait:'·',idle:'○',extra:'!'})[status];
          x.node.title='Neuron '+x.id+' · '+({hit:'full hit',miss:'missed',wait:'waiting',idle:'unrequested',extra:'unwanted response'})[status];
        }
      }
      const extra=r.extra.filter((id,j)=>r.first[j]<=tick);
      view.tally.className='tally '+(tick<1500?'':r.ok?'ok':'miss');
      view.tally.textContent=(tick<1500?'Replaying':r.ok?'Exact':'Failed')+' · '+hits+'/'+test.targets.length+' hits · '+extra.length+' extra';
      view.info.textContent=[tick===1500&&r.miss.length?'Missed '+list(r.miss):'',extra.length?'Extra '+list(extra):''].filter(Boolean).join(' · ')||
        (tick===1500?'All requested cells responded.':'Waiting for the full 15 ms window.');
    }
  }
  function choose(next){
    stop();index=next;
    culture=data.cultures[Number(get('mixCulture').value)];
    condition=get('condition').value;
    test=culture.trials[index];
    get('caseName').textContent='Request '+(index+1)+' of 30 · '+test.targets.length+' targets';
    get('mixCount').textContent=pairs(culture.trials.map(t=>t[condition])).join(' → ')+' of 30';
    for(const [i,dot] of dots.entries()){
      const state=change(culture.trials[i][condition]);
      dot.className='state'+state;dot.setAttribute('aria-pressed',String(index===i));
      dot.setAttribute('aria-label','Request '+(i+1)+', '+meaning[state]);
      dot.replaceChildren(line('span',String(i+1)),line('b',marks[state]));
    }
    get('fixed').disabled=!culture.trials.some(t=>change(t[condition])===1);
    get('remains').disabled=!culture.trials.some(t=>!t[condition][1].ok);
    views=racks.map((rack,i)=>{
      const grid=rack.querySelector('.rack'),cells=[],r=test[condition][i];
      grid.replaceChildren();
      for(let s=0;s<8;s++){
        const col=document.createElement('div');
        col.className='pin'+(i&&test.changed.includes(s+1)?' revised':'');
        col.append(line('b',String(s+1)));
        for(let row=0;row<3;row++){
          const id=culture.ids[8*row+s],j=test.targets.indexOf(id),node=line('span','·');
          cells.push({node,id,idle:j<0,time:r.complete[j],extra:r.first[r.extra.indexOf(id)]});
          col.append(node);
        }
        grid.append(col);
      }
      return {cells,tally:rack.querySelector('.tally'),info:rack.querySelector('p')};
    });
    const changed=test.changed.length?'Changed shank'+(test.changed.length>1?'s ':' ')+test.changed.join(', ')+'.':'The settings were identical for this request.';
    get('caseText').textContent=changed+' Sum of absolute model currents '+test.drive.map(x=>x.toFixed(3)).join(' → ')+' µA.';
    show(1500);
  }
  for(let i=0;i<30;i++){
    const button=document.createElement('button');
    button.onclick=()=>choose(i);
    dots.push(button);get('strip').append(button);
  }
  for(const id of ['condition','mixCulture'])get(id).onchange=()=>choose(index);
  function jump(match){
    for(let i=1;i<=30;i++){
      const n=(index+i)%30;
      if(match(culture.trials[n][condition])){choose(n);return}
    }
  }
  get('fixed').onclick=()=>jump(r=>change(r)===1);
  get('remains').onclick=()=>jump(r=>!r[1].ok);
  range.oninput=()=>{stop();show(Number(range.value))};
  get('animate').onclick=()=>{
    if(handle){stop();return}
    const begin=performance.now();get('animate').textContent='Pause';
    const start=Number(range.value)===1500?50:Number(range.value);
    const step=now=>{
      // Slow the first 3 ms, where most recorded events occur.
      const time=(now-begin)/10;
      const tick=Math.floor(start+Math.min(time,Math.max(0,300-start))+
                            Math.max(0,time-Math.max(0,300-start))*8);
      show(Math.min(tick,1500));
      if(tick>=1500)stop();else handle=requestAnimationFrame(step);
    };
    handle=requestAnimationFrame(step);
  };
  const first=data.cultures[0].trials.findIndex(t=>change(t.fine)===1);
  choose(Math.max(0,first));
}
export async function startTransfer(){
  const loss=get('loss');
  loss.oninput=()=>{
    const p=Number(loss.value)/100;
    get('chance').textContent=loss.value+'%';
    document.querySelectorAll('.survive').forEach((row,i)=>{
      const v=100*(1-p)**[8,24][i];
      row.querySelector('i').style.width=v+'%';
      row.querySelector('b').textContent=(v<.1?v.toFixed(2):v.toFixed(1))+'%';
    });
  };
  loss.oninput();
  try{
    const response=await fetch(new URL('./transfer.json', import.meta.url));
    if(!response.ok)throw Error('Study unavailable');
    const data=validateTransfer(await response.json());
    interactive(data);summary(data);
    get('mix').hidden=false;get('mixLoad').hidden=true;
  }catch(e){get('mixLoad').textContent='The comparison could not be verified. Please reload.';console.error(e)}
}
