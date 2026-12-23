import {createScope,csv} from './verification/scope.js';
import {asTrial,candidateSetup,rank,goals} from './engine.js';
import {snapshot,download} from './notebook.js';
import {recordingPair} from './verification/setup.js';
import {placement} from './geometry.js';
import {shifted,intersections,designFor,describeDesign,timing} from './selectivity-model.js';
import {drawPlot,fmt,renderRows,summary,titles,detail,cellName,nameOf} from './selectivity-report.js';

// Trial results belong to the nominal setup. A selected row can temporarily
// display a different pattern, amplitude or placement without editing it.
export function createTrials({host,signal,el,put,all,listen,render,createWorker,book,adopt,session={}}){
  const plot=el('plot');
  let state,group,worker,busy=false,replay,detailRow;
  let rows=[],selected,mode='compare',phase=0,exampleMode=false,finished=false;
  let review,record,goal,designCache;
  const scope=createScope(el('clock-panel').parentElement,signal,t=>{
    const steps=displayDesign().phases;
    let end=timing.onsetMs;
    const next=t<=end?-1:steps.findIndex(p=>t<=(end+=p.durationUs/1000)+1e-9);
    if(next!==phase){phase=next;preview();}
    session.onTime?.(t);
  },session.onPlaying);
  const current=()=>review?.row??selected;
  const setup=()=>current()?.plan?candidateSetup(state,current().plan):state;
  function displayDesign(){
    const row=current(),model=setup();
    const id=row?.design.id??model.pattern;
    if(!designCache||designCache.row!==row)
      designCache={row,design:designFor(model,group,id,row?.delta)};
    return designCache.design;
  }
  function preview(reset=false){
    const row=current(),amp=row?.amp??state.amp;
    const shown=row?shifted(setup(),row.delta):state;
    const placed=placement(shown);
    const design=displayDesign();
    const p=design.phases[phase],cell=group[0].cell;
    const target=state.target<0?cell.focus:state.target;
    const currents=new Map(design.contacts.map((c,i)=>[c.index,p?p.weights[i]*amp:0]));
    const sources=!amp||!p?[]:design.contacts.flatMap(c=>c.samples.map(s=>({...s,weight:s.weight*currents.get(c.index)*1000})));
    const offset=row?.delta.some(Boolean)||row?.plan?.delta.some(Boolean);
    const run={target,population:group,currents,fieldSources:()=>sources,nominal:offset?placement(state):null};
    render(shown,placed,run,0,reset);
    session.onFrame?.(row===detailRow?replay:null);
    put('design',amp?design.label:'Zero-current control');
    put('preview',fmt(amp)+' µA'+(phase<0?' · idle':'')+(row&&((mode==='jitter'&&amp)||mode==='check')?' · '+nameOf(row,mode):''));
    put('currents',design.contacts.map(c=>c.id+' '+(currents.get(c.index)>0?'+':'')+fmt(currents.get(c.index))+' µA').join('   /   '));
    el('phases').replaceChildren(...design.phases.map((step,i)=>{
      const b=document.createElement('button');
      b.textContent=(i+1)+' · '+step.durationUs+' µs';
      b.style.flexGrow=String(step.durationUs);
      b.setAttribute('aria-pressed',String(i===phase));
      b.onclick=()=>{
        const start=design.phases.slice(0,i).reduce((t,p)=>t+p.durationUs/1000,timing.onsetMs);
        scope.setTime(start+step.durationUs/2000);
        phase=i;preview();el('phases').children[i].focus({preventScroll:true});};
      return b;
    }));
    put('description',amp?design.description:'Control from the conditioned cell with no applied field.');
    const s=design.surrogate;
    put('surrogate',s&&amp?'Passive screen of '+s.candidates+' allocations. Best nominal difference '+fmt(s.marginMvPerUa)+' mV/µA.':'');
    const overlap=intersections(group,placed);
    put('conflict',overlap.length?'Possible probe intersection with '+overlap.map(cellName).join(', ')+'. Reposition before interpreting results.':'');
  }

  function summaryText(){
    if(mode!=='optimize')return summary(rows,mode);
    const best=rank(rows,goal)[0];
    return goals[goal]+' · '+(rows.length-1)+' candidates. '+(best?
      'Best sampled target AP · '+nameOf(best,mode)+' at '+fmt(best.amp)+' µA.':'No resolved target AP.');
  }
  function trace(){
    const row=current();
    const comparison=review?.compare??(mode==='jitter'&&row?.delta.some(Boolean)?rows[1]:book.baseline());
    const overlay=row?.valid&&comparison?.valid&&comparison!==row?comparison:null;
    put('overlay',review?.label??(row?nameOf(row,mode):''));
    if(overlay)el('overlay').textContent+=' · Red dashes show '+(review?.compare?'reference':comparison===book.baseline()?'pinned target & recording':'nominal placement');
    if(row?.delta.some(Boolean)||row?.plan?.delta.some(Boolean))el('overlay').textContent+=' · Ghost shows original probe';
    el('overlay').hidden=!row;
    el('clock-panel').classList.toggle('has-recording',!!row?.valid);
    el('trace-csv').disabled=!row?.valid;
    put('trace',row?.valid?'Synchronized signals':'Somatic voltage · mV');
    scope.show(row?.valid?row:null,overlay);
    if(row?.valid){
      phase=0;
      scope.setTime(timing.onsetMs+row.design.phases[0].durationUs/2000);
    }
    else drawPlot(plot,row);
  }
  function report(refresh=true,reset=false){
    const row=current();
    put('results',!rows.length&&!busy?'Trial record':(exampleMode?'Example · ':'')+titles[mode]);
    put('summary',finished?summaryText():rows.length?'Incomplete run. Only completed trials are shown.':'');
    el('empty').hidden=!!rows.length;
    el('export').disabled=!rows.length||busy;
    renderRows(el('rows'),rows,mode,review?null:selected,r=>{
      selected=r;review=null;phase=0;report();
      el('plot').scrollIntoView({block:'center'});
    });
    if(!refresh)return;
    el('apply').hidden=busy||!row?.plan;
    el('resume').hidden=!review;
    put('resume',rows.length?'Return to live trials':'Return to preview');
    el('verify').hidden=busy||!!review||!row||row.amp<.01||row.delta.some(Boolean)||
      (mode==='check'&&row.dtMs!==state.dt);
    detail(host,row,group);
    put('kind',review?'Study':exampleMode?'Archive':row?'Simulation':'Preview');
    put('neural',row?.peakUv==null?'—':fmt(row.peakUv)+' µV');
    if(row?.issues?.length)el('reason').textContent+=' '+row.issues.join(' ');
    const pair=recordingPair(state);
    put('sensor','Differential · pads '+pair.senseSite+' − '+pair.referenceSite+
      (exampleMode&&!review?' · Run for recording':' · ideal neural signal'));
    book.update(snapshot(state,row,record));
    trace();
    const captured=row===detailRow?replay:null;
    const trial=!captured&&row?.valid?{
      row,group,setup:{...shifted(setup(),row.delta),amp:row.ampUa,sigma:row.sigmaSm,dt:row.dtMs,pattern:row.design.id}
    }:null;
    session.onResult?.(captured,trial);
    preview(reset);
  }
  function inspect(result,row,compare,label,scroll){
    record=result;
    if(!state)return;
    if(!record){
      if(review){review=null;phase=0;report();}
      else book.update(snapshot(state,selected));
      return;
    }
    const design=result.design??describeDesign(designFor(state,group,state.pattern));
    review={row:asTrial(row,design,row.controlId),compare,label};
    phase=0;report();
    if(scroll)el('plot').scrollIntoView({block:'center'});
  }
  function buttons(){
    session.onBusy?.(busy);
    for(const b of all('[data-run]'))b.disabled=busy||!state;
    el('cancel').hidden=!busy;
    el('export').disabled=busy||!rows.length;
  }
  function stop(message){
    worker?.terminate();worker=null;busy=false;
    buttons();
    if(message)put('progress',message);
    if(rows.length&&!finished)put('summary','Incomplete run. Only completed trials are shown.');
  }
  function clearRows(){
    detailRow=replay=null;session.onResult?.(null);
    selected=null;rows=[];exampleMode=false;finished=false;phase=0;
  }
  function resetRecord(){
    if(busy)stop();
    record=review=designCache=null;scope.show(null);
    state=null;group=null;
    clearRows();buttons();
    put('progress','Ready · Drive sets the sweep ceiling.');
  }

  function start(kind){
    if(busy||!state)return;
    clearRows();review=null;busy=true;mode=kind;goal=el('goal').value;
    buttons();report();
    put('progress','Preparing fitted cells…');
    const max={single:2,compare:6,jitter:8,sweep:17,check:4}[mode];
    try{
      worker??=createWorker();
      const live=worker;
      live.onmessageerror=()=>{if(live===worker)stop('Unreadable solver response.');};
      live.onerror=e=>{if(live===worker)stop(e.message||'Worker could not load. Try reloading this page.');};
      live.onmessage=({data})=>{
        if(live!==worker||!busy)return;
        if(data.error){stop(data.error);return;}
        if(data.conditioning){
          put('progress',data.conditioning+' · '+data.dtMs*1000+' µs · Conditioning '+Math.round(data.f*100)+'%');
        }else if(data.label){
          put('progress',data.label);
        }else if(data.row){
          rows.push(data.row);
          const follow=!review&&(!selected||!selected.amp);
          if(follow)selected=data.row;
          if(max)put('progress',rows.length+(kind==='sweep'?' of up to ':' / ')+max+' trials complete');
          report(follow);
        }else if(data.done){
          busy=false;finished=true;
          if(data.replay){replay=data.replay;detailRow=rows[1];}
          if(mode==='optimize'){
            const ranked=rank(rows,goal);
            rows=[rows[0],...ranked,...rows.slice(1).filter(r=>!ranked.includes(r))];
            if(!review)selected=rows[1]??rows[0];
          }
          buttons();report();
          put('progress','Complete · '+rows.length+' trials including control. Inspect results below.');
        }
      };
      live.postMessage({state,mode,goal});
    }catch(e){stop(e.message);}
  }

  for(const b of all('[data-run]'))listen(b,'click',()=>start(b.dataset.run));
  listen(el('cancel'),'click',()=>stop('Canceled · Partial trials retained.'));
  function payload(){
    return {format:'palace-selectivity-v1',mode,finished,example:exampleMode,state,
      ...(mode==='optimize'?{goal}:{}),
      timing:{...timing,dtMs:state.dt,sampleMs:exampleMode ? .05 : timing.sampleMs},
      population:group.map(p=>({id:p.cell.info.id,source:p.cell.info.source,offsetUm:p.offset})),
      summary:finished?summaryText():'Incomplete run',rows};
  }
  function selectedPulse(){
    const {x,y,z,site}=setup();
    return {x,y,z,site,amp:selected.amp,pattern:selected.design.id};
  }
  el('goal').replaceChildren(...Object.entries(goals).map(([id,title])=>new Option(title,id)));
  const hint=()=>put('search',el('goal').value==='robust'?'Test six offsets on up to five finalists.':'Rank resolved target APs across patterns, drives, pads and positions.');
  listen(el('goal'),'change',hint);hint();
  listen(el('apply'),'click',()=>adopt(selectedPulse()));
  listen(el('resume'),'click',()=>{review=null;phase=0;report();});
  listen(el('trace-csv'),'click',()=>download(csv(current()),'neural-signals.csv','text/csv'));
  listen(el('export'),'click',()=>download(payload(),'selectivity-'+state.cell+'-'+mode+'.json'));

  signal.addEventListener('abort',()=>worker?.terminate());
  return {
    reset:resetRecord,
    selectedPulse,inspect,start,
    stop:()=>stop('Canceled · Partial trials retained.'),
    pause:scope.pause,
    seek(t){scope.setTime(t);scope.seek();},
    observe(){scope.pause();phase=-1;preview();},
    resume(){phase=0;report();},
    signals(){trace();preview();},
    focus:i=>scope.select(i),
    report:()=>({trials:payload(),verification:record}),
    leave(){scope.show(null);if(worker)stop(busy?'Canceled · Partial trials retained.':null);},
    draw(){if(!current()?.valid)drawPlot(plot,current());},
    show(setup,cells,reset,example){
      state=setup;group=cells;
      if(example){
        mode='compare';exampleMode=true;rows=example.rows;selected=rows[1];finished=true;
        put('progress','Saved simulation · Select a trial below.');
      }
      buttons();report(true,reset);
    }
  };
}
