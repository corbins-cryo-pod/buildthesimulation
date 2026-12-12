import {maskDrawing} from './research-mask.js';
import {DESIGN_NAMES} from './research-session.js';
import {specimenIn,stationLabel,origins,drawingKey,checkCaption,exportSpecimen} from './research-traveler.js';
import './research-foundry.css';

const html=v=>String(v??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const button=(key,title,disabled=false,primary=false)=>`<button type="button" data-tr="${key}" ${disabled?'disabled':''} class="${primary?'tr-primary':''}">${html(title)}</button>`;
const route='/simulations/crystal-palace/';
const workspace='/simulations/foundry/specimen/';
const number=n=>String(Number(n.toPrecision(4)));
const asGap=n=>(n>0?'+':'')+number(n)+' µm';
const when=s=>new Date(s).toLocaleString();
const references={cuff:'self-closing-cuff-foundry',intrafascicular:'time-4h-foundry',microchannel:'rolled-microchannels-foundry'};

export function createFoundryView({host,dispatch,canVisit=()=>false,standalone=false,saveFile}){
  const root=document.createElement('div');root.className='tr-shell';host.append(root);
  let view,plate='',stamp='';
  const links=(v,active)=>{
    if(v.warning)return '<span>Your copy is in memory. Export before navigating to another page.</span>';
    return standalone?
      `<a href="${route}?experiment=nerve">${active?'Return to experiment':'Open the workbench'} →</a>`:
      `<a href="${workspace}">Open in Device foundry →</a>`;
  };
  function render(v){
    view=v;
    const active=specimenIn(v),t=v.traveler;
    if(!active){
      root.innerHTML=`<div class="tr-empty"><small>Crystal Palace &nbsp; / &nbsp; Foundry</small>
        <h3>Start a specimen</h3>
        <p>Carry one drawing from mask review to a projected clearance check. Each entry records the placement, time and source.</p>
        <p>${standalone?'Start with the default surface cuff. You can change the design at the workbench.':'Your current design will be saved in the local notebook.'}</p>
        <div class="tr-actions">${button('create',standalone?'Create surface cuff':'Start specimen',false,true)}${links(v,false)}</div></div>`;
      return;
    }
    const s=active.setup,checks=active.checks||[],last=checks.at(-1);
    const drawingStamp=JSON.stringify([active.id,active.name,t.key,s,checks.length,last]);
    if(stamp!==drawingStamp){plate=maskDrawing(active,t);stamp=drawingStamp;}
    const events=root.querySelector('[data-tr-log]')?.open||false;
    const showPlacement=root.querySelector('[data-tr-adjust]')?.open||false;
    const focus=root.contains(document.activeElement)?document.activeElement.dataset.tr:null;
    const ready=canVisit();
    function station(id,description,complete,disabled){
      const here=v.benchStation===id,mask=id==='01-01';
      const action=here?'review-bench':standalone?'review-foundry':'review-desk';
      const where=here?'here':standalone?'in Foundry':'at desk';
      const name=mask?'Record mask':'Record clearance';
      const visit=standalone&&!v.warning?
        `<a href="${route}?location=instrument-${id}&amp;review=bench">Visit ${id} →</a>`:
        ready&&!here?button('visit/'+id,'Visit '+id):'';
      return `<section class="tr-step ${here?'tr-here':''}"><div class="tr-mark">${id}</div><div>
        <h4>${stationLabel(id)} <small>${here?'At bench':complete?'Current':disabled?'Mask required':!mask&&t.inspectionCurrent?'Flagged':'Pending'}</small></h4>
        <p>${html(description)}</p>
        <div class="tr-actions">${button(action+'/'+id,name+' '+where,disabled,here||(!complete&&!disabled))}${visit}</div>
      </div></section>`;
    }
    const status=t.inspected?'Clearance checked':!t.maskCurrent&&checks.length?'Placement changed. Repeat mask review.':
      t.conflict?'Projected overlap · diagnostic only':t.maskCurrent?'Ready for clearance review':'Awaiting mask review';
    const reference=references[s.design];
    const history=checks.map((e,i)=>`<li>
      <div><b>${i+1} &nbsp; ${e.station} · ${origins[e.origin]}</b><time datetime="${e.at}">${html(when(e.at))}</time></div>
      <p>${html(checkCaption(e))}</p>
      <div class="tr-actions"><code>${drawingKey(e.setup)}</code>
      ${button('restore/'+i,'Use placement',e.setup.offset===s.offset&&e.setup.angle===s.angle)}</div></li>`).reverse().join('');
    root.innerHTML=`<div class="tr-bar">
      <label>Specimen <select data-tr="choose">${v.specimens.map(a=>`<option value="${html(a.id)}" ${a.id===active.id?'selected':''}>${html(a.name)} · ${html(a.id.slice(-6))}</option>`).join('')}</select></label>
      <div class="tr-actions">${button('svg','Drawing SVG')}${button('json','Specimen JSON')}${links(v,true)}</div></div>
      <div class="tr-layout">
        <div class="tr-sheet">${plate}<div class="tr-id">${html(active.id)}</div></div>
        <div class="tr-details">
          <small>${html(DESIGN_NAMES[s.design])} &nbsp; / &nbsp; ${active.stage} &nbsp; / &nbsp; ${t.key}</small>
          <h3 class="${t.conflict?'tr-conflict':''}">${status}</h3>
          ${station('01-01','C1 path '+number(t.span)+' µm · width '+number(t.width)+' µm. The first check saves the ideal contact layout.',t.maskCurrent,false)}
          ${station('05-02','Nearest fiber '+t.closestId+' · signed gap '+asGap(t.gap)+'. '+(t.conflict?'A negative gap flags overlap.':'A clear check completes virtual inspection.'),t.inspected,!t.maskCurrent)}
          <details data-tr-adjust ${showPlacement?'open':''}><summary>Adjust placement</summary>
            <div class="tr-actions">
              ${s.design==='cuff'?`<label>Cuff angle ° <input data-tr="angle" type="number" min="-180" max="180" step="any" value="${s.angle}"></label>`:''}
              <label>C1 shift µm <input data-tr="offset" type="number" min="-20" max="20" step="any" value="${s.offset}"></label>
              ${button('update','Apply placement')}</div>
            <p>Positive angles turn both cuff contacts clockwise. Shift moves only C1. The previous checks stay on file.</p>
          </details>
          <details data-tr-log ${events?'open':''}><summary>Review history (${checks.length})</summary>
            ${checks.length?`<ol>${history}</ol>`:'<p>No station checks yet. Earlier workbench steps stay in the notebook.</p>'}
          </details>
          <p class="tr-guide">${v.benchStation?'This review is linked to the visible operator panel.':'To log an in-room review, visit the station and select Review on its operator panel.'}
          This drawing uses synthetic transverse geometry. Checks do not measure equipment output or establish manufacturability.</p>
          ${standalone&&reference?`<p class="tr-guide"><a href="/simulations/${reference}/">Related reference workflow ↗</a> uses a separate design. Your specimen stays here.</p>`:''}
        </div></div>`;
    if(focus){
      const next=Array.from(root.querySelectorAll('[data-tr]')).find(b=>b.dataset.tr===focus);
      next?.focus({preventScroll:true});
    }
  }
  root.addEventListener('change',e=>{
    if(e.target.dataset.tr==='choose')dispatch('select',e.target.value);
  });
  root.addEventListener('click',e=>{
    const b=e.target.closest('button[data-tr]');
    if(!b||b.disabled)return;
    const [action,value]=b.dataset.tr.split('/');
    const active=specimenIn(view);
    if(action==='create')return dispatch('create');
    if(!active)return;
    if(action==='svg')return saveFile(plate,'section-'+view.traveler.key+'.svg','image/svg+xml');
    if(action==='json')return saveFile(exportSpecimen(view),'specimen-'+active.id.slice(-6)+'.json','application/json');
    if(action==='restore'){
      const check=active.checks[Number(value)];
      if(check)dispatch('set',{angle:check.setup.angle,offset:check.setup.offset});
      return;
    }
    if(action==='update'){
      const values={};
      for(const field of root.querySelectorAll('input[data-tr]')){
        if(!field.value||!field.checkValidity()){field.required=true;field.reportValidity();return;}
        values[field.dataset.tr]=field.valueAsNumber;
      }
      return dispatch('set',values);
    }
    if(action==='visit')return dispatch('visit-bench',value);
    dispatch(action,value);
  });
  return {paint:render};
}
