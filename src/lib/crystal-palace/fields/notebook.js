import {readExperiment,experimentQuery} from './experiment.js';
import {candidateSetup} from './engine.js';
import {fmt} from './selectivity-report.js';

const format='neural-interface/1';
export function download(value,name,type='application/json'){
  const content=typeof value==='string'?value:JSON.stringify(value,(_,v)=>ArrayBuffer.isView(v)?Array.from(v):v);
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([content],{type}));
  a.download=name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}

// Only replay validated physical settings. No imported trace, fit or check
// is treated as a newly computed result.
export function readNotebook(record){
  if(![format,'palace-selectivity-v1'].includes(record?.format)||!record.state)throw Error('Choose an experiment or trials JSON.');
  const state=readExperiment(record.format===format?record.state:{...record.state,mode:'selectivity'});
  if(Object.keys(state).some(k=>state[k]!==record.state[k]&&
    !(record.format==='palace-selectivity-v1'&&k==='mode')))throw Error('Invalid experiment settings.');
  return state;
}

export function snapshot(state,row,record){
  if(!row)return;
  const summary=record?.summary;
  const trial=row.plan?candidateSetup(state,row.plan):state;
  const candidate={...trial,mode:'selectivity',pattern:row.design.id,amp:row.amp>=.01?row.amp:trial.amp};
  const pulse=readExperiment(experimentQuery(candidate));
  const same=summary&&record.inputs.ampUa===row.amp&&state.pattern===row.design.id&&!row.plan;
  return {state:pulse,row,metrics:[
    state.cell,fmt(row.amp)+' µA',row.valid===false?'Inconclusive':row.cells[0].status,
    row.cells.slice(1).some(c=>c.fired==null)?'—':row.cells.slice(1).filter(c=>c.fired).length+' / '+(row.cells.length-1),
    row.peakUv==null?'—':fmt(row.peakUv)+' µV',row.hits!=null?row.hits+' / 7':same?summary.targetOnly+' / '+summary.positions:'—'
  ]};
}

export function notebook({el,listen,put,restore,redraw,report}){
  let pinned,current;
  function update(next){
    current=next;
    el('pin').disabled=!current;
    el('report').disabled=false;
    el('comparison').hidden=!pinned;
    el('vs').replaceChildren();
    if(!pinned)return;
    for(const [label,data] of [['Pinned',pinned],['Displayed',current]]){
      if(!data)continue;
      const tr=el('vs').insertRow();
      const shift=data.row?.delta;
      const title=shift?.some(Boolean)?label+' · Δ '+shift.join(',')+' µm':label;
      for(const value of [title,...data.metrics])tr.insertCell().textContent=value;
    }
  }
  listen(el('pin'),'click',()=>{pinned=current;update(current);redraw();el('comparison').scrollIntoView({block:'nearest'});});
  listen(el('unpin'),'click',()=>{pinned=null;update(current);redraw();});
  listen(el('restore-pin'),'click',()=>restore(pinned.state));
  listen(el('report'),'click',()=>{
    const record=report();
    download({format,...record,displayed:current,pinned},'neural-interface-'+record.state.cell+'.json');
  });
  const file=el('setup-file');
  listen(el('load-setup'),'click',()=>file.click());
  listen(file,'change',async()=>{
    const selected=file.files[0];file.value='';
    if(!selected)return;
    try{
      if(selected.size>64000000)throw Error('Choose a JSON file under 64 MB.');
      const record=JSON.parse(await selected.text());
      restore(readNotebook(record),record.study);
      put('notice','Setup restored. Saved outputs are ignored. Run to recompute.');
    }catch(error){put('notice','Could not open setup. '+error.message);}
  });
  return {update,baseline:()=>pinned?.row};
}
