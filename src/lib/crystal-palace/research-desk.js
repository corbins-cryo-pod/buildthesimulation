import {DESIGN_NAMES} from './research-session.js';
import {createSectionPlate,drawScope} from './research-plate.js';
import {createFoundryView} from './research-foundry.js';
import {runReviewLabel} from './research-traveler.js';
import {createRotation} from './research-rotation.js';
import {createAnalysis} from './research-analysis.js';
import {simulateRefined} from './research-model.js';
import './research-desk.css';
import './research-analysis.css';

const html=v=>String(v??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const fmt=n=>Number(n.toPrecision(4)).toString();
const option=(k,label)=>`<option value="${html(k)}">${html(label)}</option>`;
const action=(id,name,value='',cls='')=>`<button type="button" class="${cls}" data-do="${id}" data-value="${html(value)}">${html(name)}</button>`;
const knobs=[
  ['angle','Cuff rotation','°',-180,180,5],
  ['offset','C1 shift','µm',-20,20,1],
  ['drive','Current','µA',0,100,.1],
  ['width','Pulse width','µs',50,500,10],
  ['conductivity','Conductivity','S/m',.1,1,.01],
];
const caption=s=>`${DESIGN_NAMES[s.design]}${s.opposing?' · C2 return':''} / ${s.target}${s.design==='cuff'?' / '+s.angle+'°':''} / ${s.offset} µm / ${s.drive} µA / ${s.width} µs / ${s.conductivity} S/m`;
const hasSameAnatomy=(a,b)=>a.design===b.design||[a,b].every(s=>['cuff','intrafascicular'].includes(s.design));
function saveFile(text,name,type){
  const url=URL.createObjectURL(new Blob([text],{type})),link=document.createElement('a');
  link.download=name;link.href=url;link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
}

export function createResearchDesk({host,dispatch,serialize,canProject}){
  const el=document.createElement('dialog');
  el.className='research-desk';el.setAttribute('aria-label','Nerve experiment');
  const $=q=>el.querySelector(q);
  const drafts=new Map();
  let tab='bench',view,frame,last=0;
  el.innerHTML=`<div class="rd-head"><div><small>Crystal Palace &nbsp; / &nbsp; Neuroengineering</small>
    <h2>Nerve experiment</h2></div>
    <div class="rd-row">${action('project','Project in atrium','','rd-brass')}${action('close','Close')}</div></div>
    <nav aria-label="Research pages">${[['bench','Workbench'],['analysis','Placement study'],['rotation','Rotation'],['foundry','Foundry'],['book','Notebook'],['guide','Methods']].map(([id,name])=>action('tab',name,id)).join('')}</nav>
    <div class="rd-body">
    <div data-page="bench">
      <div class="rd-layout">
        <section class="rd-settings">
          <h3>Interface</h3>
          <label>Design<select name="design">${Object.entries(DESIGN_NAMES).map(([k,l])=>option(k,l)).join('')}</select></label>
          <label class="rd-check"><input type="checkbox" name="opposing"> Use C2 as local return</label>
          <label>Target fiber<select name="target"></select></label>
          <div class="rd-dials">${knobs.map(([id,name,unit,min,max,step])=>`<label>
            <span>${name} <i>${unit}</i></span>
            <input type="number" name="${id}" min="${min}" max="${max}" step="any" aria-label="${name} in ${unit}">
            <input type="range" aria-label="Adjust ${name}" data-range="${id}" min="${min}" max="${max}" step="${step}"></label>`).join('')}</div>
          <div class="rd-row">${action('zero','Zero drive')}${action('reset','Defaults')}</div>
        </section>
        <section class="rd-field">
          <div class="rd-layers">${['anatomy','field','response'].map((l,i)=>action('layer',['Section','Field','Response'][i],l)).join('')}</div>
          <canvas class="rd-section" aria-label="Nerve cross-section. Select a fiber or drag the gold source horizontally. Equivalent controls are under Interface."></canvas>
          <div class="rd-time">${action('play','Pause')}<input aria-label="Time in milliseconds" type="range" min="0" max="1" step=".001"></div>
          <p class="rd-caption"></p>
        </section>
        <section class="rd-scope">
          <h3>Passive response</h3>
          <div class="rd-results"></div>
          <canvas class="rd-trace" aria-label="Target and strongest other fiber membrane voltage change in millivolts versus time in milliseconds"></canvas>
          <p class="rd-explain"></p>
          <div class="rd-row">${action('pin','Pin reference')}${action('compare','Clear reference')}${action('trace','Export traces')}</div>
          <div class="rd-row rd-send">${action('scope','View on scope 09-05')}${action('scope-clear','Clear scope')}</div>
        </section>
      </div>
      <p class="rd-warning" role="alert"></p>
      <div class="rd-flow"><div><small>Specimen tray</small><strong class="rd-stage"></strong></div>
        <div class="rd-row">${action('tab','Open notebook','book')}${action('advance','Start specimen','','rd-primary')}${action('record','Save run','','rd-primary')}</div></div>
      <p class="rd-history"></p><div class="rd-comparison"></div>
    </div>
    <div data-page="analysis"></div>
    <div data-page="rotation"></div>
    <div data-page="foundry"></div>
    <div data-page="book">
      <div class="rd-row rd-toolbar">
        <label>New specimen name<input name="specimen" maxlength="80" placeholder="Use current design"></label>
        ${action('create','New specimen','','rd-primary')}
        ${action('export','Export notebook')}${action('import','Import notebook')}
        <input hidden type="file" accept=".json,application/json">
      </div>
      <p>Specimens and runs stay in this browser. Use JSON to transfer a notebook between devices. Import merges records and preserves local work.</p>
      <div class="rd-archive">
        <section><h3>Specimens</h3><div class="rd-tray"></div></section>
        <section><h3>Recorded runs</h3><div class="rd-runs"></div></section>
      </div>
    </div>
    <div data-page="guide">
      <article class="rd-guide">
        <small>Technical notes &nbsp; / &nbsp; 01</small>
        <h3>Does moving the contact help A09?</h3>
        <p>Start with a cuff. Pin its response, change the interface or drag the gold contact, and inspect which other fiber has the largest positive voltage change. Use the placement study to vary one parameter. Check the zero-drive control. A larger peak alone cannot establish that an axon fires.</p>
        <h4>Rotate the cuff</h4>
        <p>Pin the default A09 cuff and open Rotation. The study turns both contacts around the nerve in 5° steps, keeping the horizontal C1 shift fixed. Try Largest margin, then Apply angle. At −30° the model reverses the order of A09 and A10. Use Check current settings to repeat with a finer grid. A new target, pulse or contact position can change the result.</p>
        <h4>Geometry and drive</h4>
        <p>The 21 synthetic fibers use the Design Atlas coordinates. The cuff and TIME share anatomy. The sieve and microchannel rearrange the fibers by hypothesis. Repeated IDs across different anatomies are illustrative. A lateral shift translates C1 alone and can produce impossible placements.</p>
        <p>C1 sinks a rectangular current step in an unbounded, uniform conductor. The cuff uses its opposite contact as return. The optional second microchannel contact is assigned as a return only in this experiment. Other returns are at infinity. The field view samples extracellular voltage at the center plane during the step. It uses a signed square-root color scale.</p>
        <h4>What the trace measures</h4>
        <p>Each identical passive cable spans ±1,200 µm with sealed ends, a length constant of 120 µm and a time constant of 0.5 ms. A finite difference calculation solves τ ∂v/∂t = −v + λ² ∂²(v + Vₑ)/∂z². Each trace follows the node with the highest positive ΔVₘ over one millisecond. Shading marks the current step. The animation repeats this interval in four seconds.</p>
        <p>The model omits active channels, stimulation thresholds, tissue boundaries and chronic changes. The synthetic responses cannot establish recruitment, biological selectivity, safety or clinical performance. The separate <a href="/simulations/biohybrid-axon-interface/" target="_blank" rel="noopener">axon-resolution solver</a> uses different anatomy.</p>
        <h4>Resolution check</h4><p>Repeat with half the axial and time steps and finer contact integration. This checks numerical sensitivity, independent of biological validation.</p>
        ${action('refine','Check current settings')}<p class="rd-fine" role="status"></p>
        <h4>Specimen history</h4>
        <p>Fabricate freezes the chosen interface and calculates its ideal contact geometry. Inspection checks planar clearance at the current offset. These synthetic steps do not operate a foundry machine or establish manufacturability. Test settings can change afterward. Save each run to preserve the setup and add a note in the notebook.</p>
        <h4>Carry a drawing to the foundry</h4>
        <p>Start a specimen and choose Foundry. Review its mask at 01-01 and check its projected clearance at 05-02. You can also run both reviews at the desk. Each record names its source. Review the mask again after changing the angle, return or C1 shift. An overlap stays in history and cannot complete the foundry inspection.</p>
        <p>Export a drawing as SVG or one specimen with its runs as JSON. Import that file in Notebook on another device. Offline copies retain their recorded source labels. Those labels are not authenticated measurements.</p>
        <h4>On the scope</h4>
        <p>Send a one-millisecond snapshot to 09-05. The gold target and rose comparison traces use one shared vertical scale. The MODEL display is a simulated overlay, independent of the scope settings. Connecting either BNC input clears it. Return to the workbench for numeric readings or to send updated settings.</p>
        <h4>In the Palace</h4>
        <p>Project the current layer in the atrium. Click a fiber to target it. Drag C1 horizontally to move the contact, drag the model to rotate, Shift-drag to pan, and scroll to scale. In VR, use the trigger to select and the grip to carry. Hold with two hands to resize. Reopen Nerve experiment in the Laboratory Menu to edit the same model. Project a pinned reference alongside it. Brightness scales independently per model. Compare absolute values on the trace display.</p>
      </article>
    </div>
    </div>
    <div class="rd-status" role="status"></div>`;
  host.append(el);
  const plate=createSectionPlate($('.rd-section'),dispatch);
  const foundry=createFoundryView({host:$('[data-page="foundry"]'),dispatch,canVisit:canProject,saveFile});
  const analysis=createAnalysis({host:$('[data-page="analysis"]'),dispatch});
  const rotation=createRotation({host:$('[data-page="rotation"]'),dispatch,saveFile,back:()=>showTab('bench')});
  const animate=ms=>{
    if(!el.open||tab!=='bench'||view.layer!=='response'||view.phase!==null)return;
    if(ms-last>32){last=ms;plate.tick(ms/1000);$('.rd-time input').value=String(ms%4000/4000);}
    frame=requestAnimationFrame(animate);
  };
  function book(v){
    $('.rd-tray').innerHTML=v.specimens.slice().reverse().map(s=>`<article>
      <small>${s.stage}${s.id===v.activeId?' · active':''}</small>
      <h4>${html(s.name)}</h4>
      <p>${caption(s.setup)}</p>
      ${s.history.map(h=>`<p>${html(h.label)}</p>`).join('')}
      ${action('select','Work on specimen',s.id)}</article>`).join('')||'<p>Create a specimen from the current settings to begin.</p>';
    $('.rd-runs').innerHTML=v.runs.slice().reverse().map((r,i)=>`<article>
      <small>Run ${v.runs.length-i} &nbsp; / &nbsp; ${html(new Date(r.createdAt).toLocaleString())}</small>
      <h4>${html(v.specimens.find(s=>s.id===r.specimenId)?.name)}</h4>
      <p>${caption(r.setup)}</p>
      <p>${html(runReviewLabel(v.specimens.find(s=>s.id===r.specimenId),r))}</p>
      <textarea maxlength="1600" data-note="${html(r.id)}" aria-label="Note for run ${v.runs.length-i}" placeholder="Record an observation…">${html(drafts.get(r.id)??r.note)}</textarea>
      <div class="rd-row">${action('annotate','Save note',r.id)}${action('restore','Restore settings',r.id)}${action('compare','Use as reference',r.id)}</div></article>`).join('')||'<p>Inspect a specimen, then save a run from the workbench.</p>';
  }

  function paint(v){
    const changed=view?.result!==v.result;view=v;
    if(!el.open)return;
    cancelAnimationFrame(frame);
    const cuff=v.result.setup.design==='cuff';
    $('[data-do="tab"][data-value="rotation"]').hidden=!cuff;
    if(tab==='rotation'&&!cuff)tab='bench';
    if(tab!=='rotation')rotation.stop();
    for(const p of el.querySelectorAll('[data-page]'))p.hidden=p.dataset.page!==tab;
    for(const b of el.querySelectorAll('[data-do="tab"],[data-do="layer"]')){
      b.setAttribute('aria-pressed',String(b.dataset.value===(b.dataset.do==='tab'?tab:v.layer)));
    }
    const status=$('.rd-status');
    status.textContent=[v.warning,v.message].filter(Boolean).join(' ')||'Synthetic nerve  ·  21 passive cables  ·  No spike prediction';
    status.classList.toggle('rd-alert',!!v.warning||!!v.error);
    $('[data-do="project"]').hidden=!canProject();
    $('.rd-send').hidden=!canProject();
    if(changed)$('.rd-fine').textContent='';
    if(tab==='foundry'){foundry.paint(v);return;}
    if(tab==='rotation'){rotation.paint(v);return;}
    if(tab==='analysis'){analysis.paint(v);return;}
    if(tab==='book'){book(v);return;}
    if(tab==='guide')return;
    const r=v.result,s=r.setup,ref=v.baseline,a=v.specimens.find(item=>item.id===v.activeId);
    const hasDrive=!!s.drive;
    const t=$('[name="target"]');
    if(!t.options.length)t.innerHTML=r.fibers.map(f=>option(f.id,f.id)).join('');
    for(const [k,val] of Object.entries(s)){
      const field=$('[name="'+k+'"]');if(!field)continue;
      if(k==='opposing')field.checked=val;else field.value=String(val);
      const range=$('[data-range="'+k+'"]');if(range)range.value=String(val);
    }
    $('[name=angle]').closest('label').hidden=!cuff;
    $('.rd-check').hidden=s.design!=='microchannel';
    $('.rd-results').innerHTML=[[r.target,'Target'],[r.rival,'Strongest other']].map(([f,title],i)=>
      `<div><small>${title}</small><strong>${i&&!hasDrive?'Tie':f.id}</strong> ${fmt(f.score)} mV<br><span>${i&&!hasDrive?'All fibers at rest':f.distance.toFixed(1)+' µm to C1'}</span></div>`).join('');
    plate.paint(v);
    drawScope($('.rd-trace'),v);
    $('.rd-time').hidden=v.layer!=='response';
    $('.rd-time input').value=String(v.phase??0);
    $('[data-do="play"]').textContent=v.phase===null?'Pause':'Play';
    const assignment=r.contacts[1].remote?'Remote return':r.contacts[1].id+' local return';
    $('.rd-caption').textContent=v.layer==='field'?'Extracellular potential · blue negative, amber positive':v.layer==='response'?'Brightness follows positive ΔVₘ relative to the largest peak.':'Select a fiber or drag C1 horizontally · '+assignment;
    $('.rd-explain').textContent='Peak ΔVₘ at each fiber’s most positive node. '+(hasDrive?'Shading marks the drive.':'Zero-drive control. All traces coincide.');
    $('[data-do="compare"]').hidden=!ref;
    const warning=$('.rd-warning');
    warning.textContent=r.overlaps.length?'C1 overlaps '+r.overlaps.join(', ')+'. The projected geometry conflicts. Treat this run as a diagnostic.':'';
    warning.hidden=!warning.textContent;
    $('.rd-stage').textContent=a?a.name+' · '+a.stage:'Unsaved design';
    const advance=$('[data-do="advance"]');
    const inspected=a?.stage==='inspected';
    advance.hidden=inspected;
    advance.textContent=!a?'Start specimen':a.stage==='design'?'Fabricate':'Inspect';
    $('[data-do="record"]').hidden=!inspected;
    $('.rd-history').textContent=a?.inspection?('At inspection ('+(cuff?a.inspection.angle+'° · ':'')+a.inspection.offset+' µm shift) · '+a.inspection.summary):a?.assembly?.summary||'Fabrication and inspection use ideal geometry. Recording saves the current experiment in this browser.';
    if(v.traveler?.count&&!v.traveler.inspected){
      $('.rd-history').textContent+=' · '+(!v.traveler.maskCurrent?'Placement changed. Review the mask in Foundry.':v.traveler.conflict?'Foundry overlap flagged.':'Foundry clearance pending.');
    }
    const compare=$('.rd-comparison');
    compare.hidden=!ref;
    if(ref){
      const same=ref.setup.target===s.target&&hasSameAnatomy(ref.setup,s);
      const delta=r.target.score-ref.target.score;
      compare.textContent='Dashed reference · '+caption(ref.setup)+' · '+fmt(ref.target.score)+' mV. '+
       (!same?'Different targets or fiber layouts. Direct target comparison unavailable.':ref.overlaps.length||r.overlaps.length?'Overlap in at least one placement.':('Target peak difference '+(delta>0?'+':'')+fmt(delta)+' mV.'));
    }
    frame=requestAnimationFrame(animate);
  }
  function showTab(which){
    tab=which;$('.rd-body').scrollTop=0;paint(view);
  }
  el.addEventListener('click',e=>{
    const b=e.target.closest('[data-do]');if(!b)return;
    const {do:key,value}=b.dataset;
    const r=view.result;
    switch(key){
      case 'tab':return showTab(value);
      case 'play':return dispatch('phase',view.phase===null?Number($('.rd-time input').value):null);
      case 'reset':return dispatch('set',{design:'cuff',target:'A09',opposing:false,angle:0,offset:0,drive:1,width:200,conductivity:.3});
      case 'zero':return dispatch('set',{drive:0});
      case 'create':{
        const name=$('[name="specimen"]');
        if(dispatch(key,name.value)){name.value='';showTab('bench');}return;
      }
      case 'annotate':if(dispatch(key,{id:value,note:b.closest('article').querySelector('textarea').value}))drafts.delete(value);return;
      case 'select':case 'restore':case 'compare':
        if(dispatch(key,value||null))showTab('bench');return;
      case 'export':return saveFile(serialize(),'palace-notebook.json','application/json');
      case 'import':return $('.rd-toolbar input[type="file"]').click();
      case 'trace':{
        const meta=['design','target','opposing','angle','offset','drive','width','conductivity'];
        const rows=['model,design,target,opposing,angle_deg,offset_um,drive_uA,width_us,conductivity_S_per_m,time_ms,'+r.fibers.map(f=>f.id+'_mV').join(',')];
        r.times.forEach((t,i)=>rows.push([r.version,...meta.map(k=>r.setup[k]),t,...r.fibers.map(f=>f.trace[i])].join(',')));
        return saveFile(rows.join('\n'),'palace-traces.csv','text/csv');
      }
      case 'refine':{
        const fine=simulateRefined(r.setup);
        $('.rd-fine').textContent=r.target.id+' peak · '+fmt(r.target.score)+' mV at '+r.grid.dz+' µm spacing, '+fmt(fine.target.score)+' mV at '+fine.grid.dz+' µm. Absolute difference '+fmt(Math.abs(fine.target.score-r.target.score))+' mV.';
        return;
      }
      default:dispatch(key,value||undefined);
    }
  });
  el.addEventListener('change',async e=>{
    const f=e.target;
    if(f.type==='file'&&f.matches('.rd-toolbar input')){
      const file=f.files[0];f.value='';if(!file)return;
      try{
        if(file.size>1048576)throw Error('Notebook exceeds 1 MiB.');
        const contents=await file.text();
        if(el.isConnected)dispatch('import',contents);
      }catch(err){dispatch('error',err.message);}
    }else if(f.closest('.rd-settings')&&f.name){
      if(f.type==='number'&&!f.value){paint(view);return;}
      dispatch('set',{[f.name]:f.type==='checkbox'?f.checked:f.type==='number'?f.valueAsNumber:f.value});
    }
  });
  el.addEventListener('input',e=>{
    if(e.target.dataset.note)drafts.set(e.target.dataset.note,e.target.value);
    if(e.target.dataset.range)dispatch('set',{[e.target.dataset.range]:e.target.valueAsNumber});
    else if(e.target.matches('.rd-time input'))dispatch('phase',e.target.valueAsNumber);
  });
  el.addEventListener('cancel',e=>{e.preventDefault();dispatch('close');});
  const close=()=>{rotation.stop();cancelAnimationFrame(frame);if(el.open)el.close();};
  return {paint,close,get visible(){return el.open;},
    open(v,initial='bench'){if(!el.open)el.showModal();view=v;showTab(initial);},
    dispose(){close();analysis.dispose();el.remove();}};
}
