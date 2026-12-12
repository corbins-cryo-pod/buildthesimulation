import {normalizeSetup,simulate} from './research-model.js';
import {createNotebook} from './research-notebook.js';
import {travelerFor,origins,stationLabel} from './research-traveler.js';

export const DESIGN_NAMES = {
  cuff:'Surface cuff', intrafascicular:'Intrafascicular · TIME',
  microchannel:'Microchannel', sieve:'Regenerative sieve',
};
const activeIn = state => state.specimens.find(item => item.id === state.activeId);
const structureChanged = (a,b) => a.design !== b.design || a.opposing !== b.opposing;

// A single experiment powers the panel, desk and room. Results are regenerated
// from settings, so a file can never substitute its own voltages or rankings.
export function createResearchSession({notebook=createNotebook(),onChange=()=>{},currentBench=()=>null}={}) {
  let result=simulate(activeIn(notebook.get())?.setup ?? normalizeSetup());
  let baseline=null,baselineId=null,layer='anatomy',phase=null,message='',error=false;
  const view=()=>{
    const book=notebook.get(),specimen=activeIn(book);
    return {...book,result,layer,phase,baseline,baselineId,message,error,
      traveler:travelerFor(specimen),benchStation:currentBench(specimen)};
  };
  function create(name,setup) {
    const n=notebook.get().specimens.length+1;
    return notebook.create(name?.trim()||DESIGN_NAMES[setup.design]+' '+String(n).padStart(2,'0'),setup);
  }
  function change(action,value) {
    const state=notebook.get(), active=activeIn(state);
    const run=id=>{
      const row=state.runs.find(r=>r.id===id);
      if(!row)throw Error('This run is unavailable.');
      return row;
    };
    const setup=result.setup;
    message='';error=false;
    try {
      switch(action){
        case 'set':{
          const next=normalizeSetup({...setup,...value});
          if(active && active.stage!=='design' && structureChanged(active.setup,next)){
            create('',next);
            message='New design started. Your previous specimen is still in the tray.';
          }else if(active)notebook.update(next);
          result=simulate(next);break;
        }
        case 'atlas':{
          const next=normalizeSetup({design:value.design,target:value.target,opposing:value.opposing});
          create(value.name?.slice(0,80),next);result=simulate(next);
          layer='anatomy';phase=null;baseline=baselineId=null;
          message='Atlas geometry loaded. Review the assigned return before recording.';
          break;
        }
        case 'create':
          create(value,setup);message='Design saved in the specimen tray.';break;
        case 'select':
          result=simulate(notebook.select(value).setup);
          message='Working settings restored.';break;
        case 'review-desk':
        case 'review-foundry':
        case 'review-bench':{
          const origin=action.slice(7);
          if(!active)throw Error('Create or choose a specimen first.');
          if(origin==='bench' && (!value || currentBench(active)!==value))
            throw Error('Reopen this specimen on the matching instrument panel before recording a bench check.');
          const updated=notebook.review(value,origin,active.id);
          const t=travelerFor(updated);
          message=stationLabel(value)+' saved · '+origins[origin]+' · '+t.key+
            (value==='05-02' && t.conflict?' · Overlap flagged. Revise the placement and review it again.':'');
          break;
        }
        case 'advance':{
          const next=active?notebook.advance():create('',setup);
          message=next.history.at(-1)?.label||'Specimen updated.';break;
        }
        case 'record':
          notebook.record(setup,value??'');message='Run saved with its settings and specimen ID.';break;
        case 'annotate':
          notebook.annotate(value.id,value.note);message='Notebook entry updated.';break;
        case 'restore':{
          const saved=run(value);
          notebook.select(saved.specimenId);notebook.update(saved.setup);
          result=simulate(saved.setup);phase=null;
          message='Settings restored. The saved run is unchanged.';break;
        }
        case 'compare':
          baseline=value?simulate(run(value).setup):null;baselineId=value||null;
          message=baseline?'Reference pinned for comparison.':'Reference cleared.';break;
        case 'pin':
          baseline=simulate(setup);baselineId=null;message='Current settings pinned for comparison.';break;
        case 'layer':
          if(['field','anatomy','response'].includes(value))layer=value;
          break;
        case 'phase':
          phase=Number.isFinite(value)?Math.min(1,Math.max(0,value)):null;break;
        case 'import':{
          const counts=notebook.importText(value);
          const item=activeIn(notebook.get());
          if(item)result=simulate(item.setup);
          message='Imported '+counts.specimens+' specimens and '+counts.runs+' runs. Skipped '+counts.skipped+'.';
          break;
        }
        case 'notice':message=String(value);break;
        case 'error':throw Error(value);
        default:throw Error('Unknown research command.');
      }
    }catch(e){error=true;message=e.message;}
    onChange(view(),action);
    return !error;
  }
  function resume(){
    if(!notebook.resume())return;
    const book=notebook.get();
    if(book.warning)return change('error','Export this copy before leaving.');
    result=simulate(activeIn(book)?.setup ?? normalizeSetup());
    phase=null;
    if(baselineId){
      const run=book.runs.find(r=>r.id===baselineId);
      baseline=run?simulate(run.setup):null;
      if(!run)baselineId=null;
    }
    change('notice','Notebook refreshed. Review the current placement before continuing.');
  }
  return {view,change,resume,serialize:()=>notebook.serialize()};
}
