import {placement} from './geometry.js';
import {shifted,intersections,designFor,timing} from './selectivity-model.js';
import {drawPlot,fmt,renderRows,summary,titles,detail,cellName,nameOf} from './selectivity-report.js';

// Trial results belong to the nominal setup. A selected row can temporarily
// display a different pattern, amplitude or placement without editing it.
export function createTrials({host,signal,el,put,all,listen,render,createWorker}){
  const plot=el('plot');
  let state,group,worker,busy=false;
  let rows=[],selected,mode='compare',phase=0,exampleMode=false,finished=false;
  function preview(reset=false){
    const row=selected, amp=row?.amp??state.amp;
    const id=row?.design.id??state.pattern;
    const shown=row?shifted(state,row.delta):state;
    const placed=placement(shown);
    const design=designFor(state,group,id,row?.delta);
    const p=design.phases[phase]??design.phases[0],cell=group[0].cell;
    const target=state.target<0?cell.focus:state.target;
    const currents=new Map(design.contacts.map((c,i)=>[c.index,p.weights[i]*amp]));
    const sources=design.contacts.flatMap(c=>c.samples.map(s=>({...s,weight:s.weight*currents.get(c.index)*1000})));
    const run={target,population:group,currents,fieldSources:()=>sources};
    render(shown,placed,run,0,reset);
    put('design',amp?design.label:'Zero-current control');
    put('preview',fmt(amp)+' µA'+(row&&((mode==='jitter'&&amp)||mode==='check')?' · '+nameOf(row,mode):''));
    put('currents',design.contacts.map(c=>c.id+' '+(currents.get(c.index)>0?'+':'')+fmt(currents.get(c.index))+' µA').join('   /   '));
    el('phases').replaceChildren(...design.phases.map((step,i)=>{
      const b=document.createElement('button');
      b.textContent=(i+1)+' · '+step.durationUs+' µs';
      b.style.flexGrow=String(step.durationUs);
      b.setAttribute('aria-pressed',String(i===phase));
      b.onclick=()=>{phase=i;preview();el('phases').children[i].focus({preventScroll:true});};
      return b;
    }));
    put('description',amp?design.description:'Control from the conditioned cell with no applied field.');
    const s=design.surrogate;
    put('surrogate',s&&amp?'Passive screen of '+s.candidates+' allocations. Best nominal difference '+fmt(s.marginMvPerUa)+' mV/µA.':'');
    const overlap=intersections(group,placed);
    put('conflict',overlap.length?'Possible probe intersection with '+overlap.map(cellName).join(', ')+'. Reposition before interpreting results.':'');
  }

  function report(refresh=true,reset=false){
    put('results',!rows.length&&!busy?'Trial record':(exampleMode?'Example · ':'')+titles[mode]);
    put('summary',finished?summary(rows,mode):rows.length?'Incomplete run. Only completed trials are shown.':'');
    el('empty').hidden=!!rows.length;
    el('export').disabled=!rows.length||busy;
    renderRows(el('rows'),rows,mode,selected,row=>{
      selected=row;phase=0;report();
      const bounds=el('plot').getBoundingClientRect();
      if(bounds.top<0||bounds.bottom>innerHeight)el('plot').scrollIntoView({block:'center'});
    });
    // A shifted row is a perturbation of the nominal design. Re-centering a
    // steered return on it would silently change the optimized currents.
    el('verify').hidden=busy||!selected||selected.amp<.01||selected.delta.some(Boolean)||
      (mode==='check'&&selected.dtMs!==state.dt);
    detail(host,selected,group);
    drawPlot(plot,selected);
    if(refresh)preview(reset);
  }
  function buttons(){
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
    selected=null;rows=[];exampleMode=false;finished=false;phase=0;
  }
  function resetRecord(){
    if(busy)stop();
    state=null;group=null;
    clearRows();buttons();
    put('progress','Ready · Drive sets the sweep ceiling.');
  }

  function start(kind){
    if(busy||!state)return;
    clearRows();busy=true;mode=kind;
    buttons();report();
    put('progress','Preparing fitted cells…');
    const max={single:2,compare:6,jitter:8,sweep:17,check:4}[mode];
    try{
      worker??=createWorker();
      const live=worker;
      live.onerror=e=>{if(live===worker)stop(e.message||'Worker could not load. Try reloading this page.');};
      live.onmessage=({data})=>{
        if(live!==worker||!busy)return;
        if(data.error){stop(data.error);return;}
        if(data.conditioning){
          put('progress',data.conditioning+' · '+data.dtMs*1000+' µs · Conditioning '+Math.round(data.f*100)+'%');
        }else if(data.row){
          rows.push(data.row);
          const follow=!selected||!selected.amp;
          if(follow)selected=data.row;
          put('progress',rows.length+(kind==='sweep'?' of up to ':' / ')+max+' trials complete');
          report(follow);
        }else if(data.done){
          busy=false;finished=true;buttons();report(false);
          put('progress','Complete · '+rows.length+' trials including control. Inspect results below.');
        }
      };
      live.postMessage({state,mode});
    }catch(e){stop(e.message);}
  }

  for(const b of all('[data-run]'))listen(b,'click',()=>start(b.dataset.run));
  listen(el('cancel'),'click',()=>stop('Canceled · Partial trials retained.'));
  listen(el('export'),'click',()=>{
    const payload={format:'palace-selectivity-v1',mode,finished,example:exampleMode,state,
      timing:{...timing,dtMs:state.dt,sampleMs:exampleMode ? .05 : timing.sampleMs},
      population:group.map(p=>({id:p.cell.info.id,source:p.cell.info.source,offsetUm:p.offset})),
      summary:finished?summary(rows,mode):'Incomplete run',rows};
    const json=JSON.stringify(payload,(_,v)=>ArrayBuffer.isView(v)?Array.from(v):v);
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));
    a.download='selectivity-'+state.cell+'-'+mode+'.json';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  });

  signal.addEventListener('abort',()=>worker?.terminate());
  return {
    reset:resetRecord,
    selectedPulse:()=>({amp:selected.amp,pattern:selected.design.id}),
    leave(){if(worker)stop(busy?'Canceled · Partial trials retained.':null);},
    draw(){drawPlot(plot,selected);},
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
