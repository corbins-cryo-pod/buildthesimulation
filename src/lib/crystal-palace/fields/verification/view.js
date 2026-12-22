import {baseline,readSetup,settings} from './protocol.js';
import {createScope,csv} from './scope.js';

const number=(x,n=3)=>x==null?'—':x!==0&&Math.abs(x)<.001?x.toExponential(1):x.toFixed(n);
const label=c=>({ap:'AP',local:'Local',quiet:'Quiet',unresolved:'Unknown'})[c.status];
const place=r=>{
  const i=r.deltaUm.findIndex(v=>v!==0);
  return r.control?'Zero control':i<0?'Nominal':'XYZ'[i]+' '+(r.deltaUm[i]<0?'−':'+')+Math.abs(r.deltaUm[i])+' µm';
};
const size=r=>r.meshUm+' µm / '+r.dtMs*1000+' µs';
const button=(name,fn)=>{
  const b=document.createElement('button');b.textContent=name;b.onclick=fn;return b;
};
function line(body,values){
  const tr=body.insertRow();
  for(const v of values){
    const td=tr.insertCell();
    if(v instanceof Node)td.append(v);
    else td.textContent=v;
  }
  return tr;
}
function download(content,extension,mime){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([content],{type:mime}));
  a.download='selectivity-'+extension;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}

export function mount(root){
  const el=key=>root.querySelector('[data-'+key+']');
  const put=(key,value)=>{el(key).textContent=value;};
  const status=s=>put('status',s);
  const form=el('form'),fieldset=form.querySelector('fieldset'),select=el('select');
  const plot=createScope(root);
  let result,row,worker,replay;
  function inspect(index,pair=null,scroll=false){
    const {rows}=result;
    row=rows[index];
    select.value=index;
    put('trial',place(row)+' · '+size(row));
    put('meta',row.ampUa+' µA   /   '+row.sigmaSm+' S/m   /   '+row.nodes+' nodes per cell'+
      (pair?'   /   dashed '+size(rows[pair.coarse]):''));
    put('response',place(row)+' · cells');
    put('verdict',!row.valid?'This trial is inconclusive.':row.control?'All cells remained quiet.':
      row.targetOnly?'Only the target met the somatic AP criterion.':row.cells[0].fired?'A neighbor also fired.':
      'The target did not meet the somatic AP criterion.');
    el('cells').replaceChildren();
    for(const [i,c] of row.cells.entries()){
      line(el('cells'),[['Target','+150 µm','−150 µm'][i],label(c)+(c.duringDrive?' *':''),number(c.somaPeakMv,2),
        number(c.firstLocalMs),number(c.apCrossingMs)]);
    }
    const control=rows[row.controlId];
    el('control').replaceChildren(button(row.control?'Inspect pulse':'Inspect zero control',
      ()=>inspect(row.control?index+1:row.controlId,null,true)),document.createTextNode('  '+size(control)+' · '+(control.valid?'Quiet':'Failed')));
    put('reason',[...row.issues,...(row.cells.some(c=>c.duringDrive)?['* Crossing during stimulation can reflect direct forcing.']:[])].join(' '));
    for(const b of root.querySelectorAll('[data-row]'))b.setAttribute('aria-pressed',String(+b.dataset.row===index&&!pair));
    if(result.summary.matrix.length) {
      const position=result.summary.matrix.findIndex(indices=>indices.includes(index));
      if(position>=0&&el('position').value!==String(position)){
        el('position').value=position;
        renderPairs();
      }
    }
    for(const b of root.querySelectorAll('[data-pair]'))b.setAttribute('aria-pressed',String(+b.dataset.pair===pair?.coarse));
    put('fail',pair?pair.issues.join(' '):'');
    el('csv').disabled=!row.valid;
    plot(row,pair?rows[pair.coarse]:null);
    if(scroll)root.querySelector('.v-scope').scrollIntoView({block:'start'});
  }
  function display(record,kind){
    const {rows,inputs,summary:s}=record;
    result=record;
    el('results').hidden=false;
    put('kind',kind+' · simulation');
    el('save').disabled=select.disabled=false;
    el('open').href='/simulations/crystal-palace/fields/?'+new URLSearchParams({mode:'selectivity',amp:inputs.ampUa,sigma:inputs.sigmaSm});
    put('hits',s.targetOnly+' / '+s.positions);
    const passed=s.comparisons.filter(c=>c.pass).length;
    put('check',s.agreement===null?'Not run':passed+' / '+s.comparisons.length+' passed');
    el('check').classList.toggle('v-warn',s.agreement===false);
    const base=rows[1];
    const hitText=!base.valid?'Nominal trial unresolved.':base.targetOnly?'The nominal pulse isolates the target soma.':'The nominal pulse does not isolate the target soma.';
    const shifted=rows.filter(r=>!r.control&&r.meshUm===10&&r.dtMs===.005&&r.deltaUm.some(Boolean));
    const changes=shifted.filter(r=>r.valid&&r.targetOnly!==base.targetOnly);
    const shifts=shifted.length&&base.valid?(changes.length?' The outcome changes at '+changes.map(place).join(', ')+'.':' No resolved shift changes that verdict.'):'';
    put('finding',hitText+shifts+(s.invalid?' '+s.invalid+' unresolved position(s).':'')+
      (s.agreement===false?' Numerical agreement failed.':s.agreement===null?' Run the full study to check numerical agreement.':''));
    put('positions',(shifted.length?'The probe moves along one axis at a time. All seven trials below use a 10 µm mesh and 5 µs steps.':'This study tests nominal placement only.')+
      (s.latencyRangeMs&&s.latencyRangeMs[0]!==s.latencyRangeMs[1]?' Target AP times span '+s.latencyRangeMs.map(v=>number(v)).join('–')+' ms.':''));
    select.replaceChildren();el('placements').replaceChildren();el('comparisons').replaceChildren();
    for(const [i,r] of rows.entries()){
      select.add(new Option(place(r)+' · '+size(r),i));
      if(r.control||r.meshUm!==10||r.dtMs!==.005)continue;
      const b=button(place(r),()=>inspect(i,null,true));b.dataset.row=i;
      line(el('placements'),[b,r.valid?label(r.cells[0]):'Unresolved',
        r.valid?r.cells.slice(1).filter(c=>c.fired).length+' / 2':'—',
        r.valid?number(r.cells[0].apCrossingMs):'—',number(r.peakUv)]);
    }
    el('checktable').hidden=el('comparenote').hidden=!s.comparisons.length;
    const steady=s.comparisons.every(c=>rows[c.coarse].valid&&rows[c.fine].valid&&
      rows[c.coarse].cells.every((cell,i)=>cell.status===rows[c.fine].cells[i].status));
    put('conclusion',s.agreement===null?'Choose “Shifts + refinement checks” to test mesh and time step.':
      s.agreement?'All pairs meet the numerical limits. Agreement over this range cannot establish biological accuracy.':
      (steady?'All cell labels agree, but the waveforms do not meet every limit. ':'At least one cell changed response or remained unresolved. ')+
      'Treat these estimates as numerically unresolved.');
    el('grid').hidden=!s.matrix.length;
    el('matrix').replaceChildren();el('position').replaceChildren();
    if(s.matrix.length){
      const consistent=s.matrix.filter(indices=>indices.every(i=>rows[i].targetOnly)).length;
      const flipped=s.matrix.filter(indices=>new Set(indices.filter(i=>rows[i].valid).map(i=>rows[i].targetOnly)).size>1);
      put('stable',consistent+' of 7 positions give a target-only response at every resolution.'+
        (flipped.length?' The verdict changes with resolution at '+flipped.map(indices=>place(rows[indices[0]])).join(', ')+'.':'')+
        (record.status!=='complete'?' Unresolved trials are excluded from consistent hits.':''));
      for(const [pos,indices] of s.matrix.entries())el('position').add(new Option(place(rows[indices[0]]),pos));
      for(let j=0;j<s.matrix[0].length;j++){
        const indices=s.matrix.map(seq=>seq[j]);
        const buttons=indices.map(i=>{
          const r=rows[i];
          const code=!r.valid?'Unknown':r.targetOnly?number(r.cells[0].apCrossingMs)+(r.cells[0].duringDrive?'*':''):
            r.cells.slice(1).some(c=>c.fired)?(r.cells[0].fired?'Shared':'Off target'):
            r.cells.some(c=>c.status==='local')?'Local':'Quiet';
          const b=button(code,()=>inspect(i,null,true));
          b.dataset.row=i;b.classList.toggle('v-hit',!!r.targetOnly);
          b.setAttribute('aria-label',place(r)+', '+size(r)+', '+(r.targetOnly?'target only at '+code+' ms':code));
          return b;
        });
        line(el('matrix'),[size(rows[indices[0]]),...buttons,indices.filter(i=>rows[i].targetOnly).length+' / 7']);
      }
      renderPairs();
    }
    inspect(1);
  }
  function renderPairs(){
    const {rows,summary:s}=result;
    el('comparisons').replaceChildren();put('fail','');
    for(const c of s.comparisons.filter(c=>c.position===+el('position').value)){
      const a=rows[c.coarse],b=rows[c.fine];
      const name=c.kind==='mesh'?'Mesh '+a.meshUm+' → '+b.meshUm+' µm':'Step '+a.dtMs*1000+' → '+b.dtMs*1000+' µs';
      const btn=button(name,()=>inspect(c.fine,c,true));btn.dataset.pair=c.coarse;
      const tr=line(el('comparisons'),[btn,c.pass?'Pass':!a.valid||!b.valid?'Unknown':'Fail',
        number(c.maxTimingMs),number(c.maxRmsMv),number(c.maxErrorMv),number(c.neuralRmsUv)+' / '+number(c.neuralLimitUv)]);
      if(!c.pass)tr.cells[1].className='v-warn';
      for(const [j,v,limit] of [[2,c.maxTimingMs,.1],[3,c.maxRmsMv,1],[4,c.maxErrorMv,5],[5,c.neuralRmsUv,c.neuralLimitUv]])
        if(v>limit)tr.cells[j].className='v-warn';
    }
  }
  el('position').onchange=renderPairs;
  select.onchange=()=>inspect(+select.value);
  function setup(input){
    for(const [key,val] of Object.entries(input))form.elements.namedItem(key).value=val;
  }
  function busy(on){
    fieldset.disabled=el('import').disabled=on;
    el('running').hidden=!on;
    if(on)root.querySelector('progress').value=0;
  }
  function stop(message){
    worker?.terminate();worker=null;busy(false);status(message);
  }
  const retained=()=>result?' The previous record remains displayed.':' No result was saved.';
  form.oninput=()=>status('New inputs are pending. Displayed values and downloads still refer to the last run.');
  form.onsubmit=e=>{
    e.preventDefault();
    if(worker)return;
    try{
      const cfg=settings({ampUa:form.elements.ampUa.valueAsNumber,sigmaSm:form.elements.sigmaSm.valueAsNumber,study:form.elements.study.value});
      busy(true);status('Starting solver…'+retained());
      const job=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});
      worker=job;
      job.onmessageerror=()=>{if(job===worker)stop('Unreadable solver response.'+retained());};
      job.onmessage=({data})=>{
        if(job!==worker)return;
        if(data.error){stop('Solve failed. '+data.error+retained());return;}
        if(data.result){
          display(data.result,'Live solve');
          stop(data.result.status==='complete'?(data.result.inputs.study==='full'?'Run complete. Check numerical agreement below.':'Run complete. Refinement checks were not requested.'):'Run ended with unresolved trials. Inspect their causes below.');
          return;
        }
        root.querySelector('progress').value=data.fraction;
        status(Math.round(data.fraction*100)+'% · '+data.label+(result?' Previous run shown.':''));
      };
      job.onerror=()=>{if(job===worker)stop('Worker failed. Reload the page and retry.'+retained());};
      job.postMessage(cfg);
    }catch(error){stop(error.message+retained());}
  };
  el('cancel').onclick=()=>stop('Cancelled. No partial results were saved.'+retained());
  el('save').onclick=()=>download(JSON.stringify(result)+'\n','run.json','application/json');
  el('csv').onclick=()=>download(csv(row),'trial.csv','text/csv');
  el('import').onclick=()=>el('file').click();
  el('file').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';
    if(!file)return;
    try{
      if(file.size>8000000)throw Error('Choose a run file under 8 MB.');
      const cfg=readSetup(JSON.parse(await file.text()));
      if(worker)return;
      setup(cfg);status('Setup loaded. Run to recompute it. Imported outputs are ignored.'+retained());
    }catch(error){status('Could not load setup. '+error.message);}
  };
  async function reset(){
    busy(true);el('running').hidden=true;
    try{
      if(!replay){
        const res=await fetch('/simulations/neuron-selectivity/verification/baseline.json.gz',{signal:AbortSignal.timeout(20000)});
        if(!res.ok)throw Error('HTTP '+res.status);
        const bytes=await res.arrayBuffer();
        const payload=new Uint8Array(bytes)[0]===31
          ?new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')):bytes;
        const record=await new Response(payload).json();readSetup(record);
        replay=record;
      }
      setup(baseline);display(replay,'Saved baseline');
      status('Saved simulation loaded. A full rerun can take several minutes.');
    }catch(error){status('Baseline unavailable. '+error.message+' You can still run a study.');}
    finally{busy(false);}
  }
  el('base').onclick=reset;
  reset();
}
