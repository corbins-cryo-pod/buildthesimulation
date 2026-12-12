import { MODEL_VERSION, simulate } from './research-model.js';

// Fixed positions keep repeated sweeps comparable even when the desk uses a fractional offset.
export const PLACEMENTS = Object.freeze(Array.from({length:21}, (_, i) => i * 2 - 20));
const designNames = {cuff:'Surface cuff', intrafascicular:'Intrafascicular', sieve:'Sieve', microchannel:'Microchannel'};
const originNames = {measurement:'Measurement', simulation:'External simulation', desk:'Desk replay'};
const fields = ['source','design','target','opposing','drive_uA','width_us','conductivity_S_m','angle_deg','offset_um','target_peak_mV'];
const extraFields = ['model','rival','rival_peak_mV','margin_mV','overlap_ids','reference_source','reference_peak_mV','residual_mV'];
const maxBytes = 32768;
const fixed = s => [s.design,s.target,Number(s.opposing),s.drive,s.width,s.conductivity,s.angle??0];
const key = s => fixed(s).join(',');
const settings = ['design','target','return','drive','phase width','conductivity','cuff angle'];
const differences = (a,b) => {
  const x=fixed(a), y=fixed(b);
  return settings.filter((_,i)=>x[i]!==y[i]);
};

export function placementRow(result) {
  const {setup, target, rival, overlaps} = result;
  return {offset:setup.offset, target:target.score, rival:rival.score, rivalId:setup.drive===0?null:rival.id,
    margin:target.score-rival.score, overlaps:[...overlaps]};
}

export function summarizeSweep(rows) {
  const valid=rows.filter(r=>!r.overlaps.length);
  // Equal maxima favor the nominal position, then the smaller signed offset.
  const ranked=[...valid].sort((a,b)=>b.margin-a.margin || Math.abs(a.offset)-Math.abs(b.offset) || a.offset-b.offset);
  return {eligible:valid.length, excluded:rows.length-valid.length, leads:valid.filter(r=>r.margin>0).length,
    widest:ranked[0]??null};
}

export function sweepCsv(setup, rows, reference=null) {
  const csv=[fields.concat(extraFields)];
  for(const r of rows){
    const ref=!r.overlaps.length && reference && key(reference.setup)===key(setup) ? reference.points.get(r.offset) : undefined;
    csv.push(['desk', ...fixed(setup),r.offset,r.target,MODEL_VERSION,r.rivalId,r.rival,r.margin,
      r.overlaps.join('|'),ref===undefined?'':reference.source,ref??'',ref===undefined?'':r.target-ref]);
  }
  return csv.map(line=>line.join(',')).join('\r\n')+'\r\n';
}

export function referenceTemplate(setup) {
  // Require an origin to be chosen for every entered value. An empty origin is never a measurement.
  return [fields, ...PLACEMENTS.map(x=>['', ...fixed(setup), x, ''])].map(line=>line.join(',')).join('\r\n')+'\r\n';
}

function numberCell(value, line) {
  if(!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[Ee][+-]?\d+)?$/.test(value)||!Number.isFinite(Number(value))){
    throw Error(`Line ${line} needs a finite number in each numeric field.`);
  }
  return Number(value);
}

// All supported fields are identifiers or numbers. Accept plain and quoted cells, no free text.
export function parseReference(text) {
  if(typeof text!=='string' || text.length>maxBytes) throw Error('Choose a CSV of 32 KiB or less.');
  const lines=text.replace(/^\uFEFF/,'').trim().split(/\r\n?|\n/);
  const cells=line=>line.split(',').map(x=>x.trim().replace(/^"([^"]*)"$/,'$1').trim());
  const head=cells(lines[0]);
  // Older desk exports predate cuff rotation, so a missing angle column means 0°.
  // An explicitly blank angle in the new format is ambiguous and must fail.
  if(!fields.every(x=>x==='angle_deg'||head.includes(x)) || new Set(head).size!==head.length ||
     head.some(x=>!fields.includes(x)&&!extraFields.includes(x))) {
    throw Error('Use the template headers and units, with commas between fields.');
  }
  const points=new Map();
  let setup,source;
  for(let i=1;i<lines.length;i++){
    if(!lines[i].trim()) continue;
    const line=i+1, row=cells(lines[i]);
    if(row.length!==head.length) throw Error(`Line ${line} has the wrong number of fields.`);
    const get=k=>row[head.indexOf(k)];
    if(!get('target_peak_mV')) continue;
    const num=k=>numberCell(get(k),line);
    const origin=get('source');
    if(!Object.hasOwn(originNames,origin) || (origin==='desk'&&get('model')!==MODEL_VERSION)){
      throw Error(`Line ${line} needs “measurement” or “simulation” as its source, or an export from this desk model.`);
    }
    const s={design:get('design'), target:get('target'), opposing:get('opposing')==='1',
      drive:num('drive_uA'),width:num('width_us'),conductivity:num('conductivity_S_m'),
      angle:head.includes('angle_deg')?num('angle_deg'):0};
    const x=num('offset_um'), y=num('target_peak_mV');
    if(!Object.hasOwn(designNames,s.design) || !/^A(?:0[1-9]|1\d|2[01])$/.test(s.target) ||
       !['0','1'].includes(get('opposing')) || (s.opposing&&s.design!=='microchannel') ||
       Math.abs(s.angle)>180 || (s.design!=='cuff'&&s.angle!==0) ||
       s.drive<0 || s.drive>100 || s.width<50 || s.width>500 || s.conductivity<.1 || s.conductivity>1){
      throw Error(`Line ${line} has unsupported setup values. Start with a new template.`);
    }
    if(y<0 || y>1e6) throw Error(`Line ${line} needs a nonnegative peak in mV. Check units.`);
    if(!PLACEMENTS.includes(x)) throw Error(`Line ${line} needs an offset on the 2 µm grid from −20 to +20 µm.`);
    if(points.has(x)) throw Error(`Line ${line} repeats an offset. Supply one peak per position.`);
    if(setup && (key(setup)!==key(s)||source!==origin)) throw Error('Each file must describe one setup and one source.');
    setup=s;source=origin;points.set(x,y);
  }
  if(!points.size) throw Error('Enter at least one target peak in mV and its source in the template.');
  return {setup,source,points};
}

export function compareReference(setup, rows, reference) {
  if(!reference) return null;
  const mismatch=differences(setup, reference.setup);
  const pairs=new Map();
  let sum=0, squared=0;
  if(!mismatch.length) for(const r of rows){
    if(r.overlaps.length || !reference.points.has(r.offset)) continue;
    const peak=reference.points.get(r.offset), residual=r.target-peak;
    pairs.set(r.offset,{peak,residual});
    sum+=Math.abs(residual);squared+=residual*residual;
  }
  const n=pairs.size;
  return {pairs, mismatch, mae:n?sum/n:null, rmse:n?Math.sqrt(squared/n):null};
}

const pretty = v => {
  if(!Number.isFinite(v))return '—';
  if(v===0)return '0';
  return (Math.abs(v)<.001||Math.abs(v)>=10000?v.toExponential(2):String(+v.toPrecision(4))).replaceAll('-','−');
};
const signed = v => (v>0?'+':'')+pretty(v);
const distance = x => signed(x)+' µm';
const between = (x,a,b) => Math.max(a,Math.min(b,x));

function download(name,text) {
  const url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');
  a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

// Redraw text to actual CSS-pixel dimensions so labels also fit on a narrow phone.
function drawChart(svg,rows,comparison,marked) {
  const width=Math.max(224,svg.clientWidth), h=244;
  const points=comparison?.pairs;
  const peak=Math.max(0,...rows.filter(r=>!r.overlaps.length).flatMap(r=>[r.target,r.rival,points?.get(r.offset)?.peak??0]));
  const step=peak>0?Math.max(Number.MIN_VALUE,10**Math.floor(Math.log10(peak/4))):0.25;
  const ceiling=peak>0?4*step*Math.ceil(peak/(4*step)):1;
  const ticks=Array.from({length:5},(_,i)=>pretty(i*ceiling/4));
  const left=12+Math.max(...ticks.map(t=>t.length))*7.9, right=width-20;
  const x=v=>left+(v+20)*(right-left)/40;
  const y=v=>h-36-(h-56)*v/ceiling;
  const dx=(right-left)/20;
  let html='';
  for(let i=0;i<=4;i++){
    const sy=y(i*ceiling/4);
    html+=`<path stroke="#55564d" d="M${left} ${sy}H${right}"/>
      <text x="${left-9}" y="${sy+4}" text-anchor="end">${ticks[i]}</text>`;
  }
  for(const v of [-20,-10,0,10,20]){
    html+=`<path stroke="#44463f" d="M${x(v)} 20V${y(0)}"/>
      <text x="${x(v)}" y="${h-12}" text-anchor="middle">${signed(v)}</text>`;
  }
  for(const r of rows) if(r.overlaps.length){
    const sx=x(r.offset);
    html+=`<rect x="${sx-dx/2}" y="20" width="${dx}" height="${h-56}" fill="#d19f7b" opacity=".13"/>
     <path stroke="#d1baa3" d="M${sx-2.5} ${y(0)-12}l5 5m0 -5l-5 5"/>`;
  }
  html+=`<path stroke="#f6f1e6" stroke-dasharray="3 4" d="M${x(marked)} 8V${y(0)}"/>
    <path d="M${x(marked)-5} 6h10l-5 7z" fill="#f6f1e6"/>`;
  for(const [field,color] of [['rival','#ff9b90'],['target','#f7ce75']]){
    let line='',dots='',pen='M';
    for(const r of rows) {
      if(r.overlaps.length){pen='M';continue;}
      const sx=x(r.offset),sy=y(r[field]);
      line+=`${pen}${sx} ${sy}`;pen='L';
      dots+=`<circle cx="${sx}" cy="${sy}" r="${r.offset===marked?5:2.4}" fill="${color}" stroke="#24241f"/>`;
    }
    if(line)html+=`<path d="${line}" fill="none" stroke="${color}" stroke-width="2" ${field==='rival'?'stroke-dasharray="6 4"':''}/>`+dots;
  }
  for(const [pos,ref] of points??[]){
    html+=`<path d="M${x(pos)} ${y(ref.peak)-5}l5 5-5 5-5-5z" fill="#24241f" stroke="#a2e1d8" stroke-width="2"/>`;
  }
  svg.setAttribute('viewBox',`0 0 ${width} ${h}`);
  svg.innerHTML=html;
  return clientX=>{
    const box=svg.getBoundingClientRect();
    return between(Math.round(((clientX-box.left)*width/box.width-left)/dx),0,20);
  };
}

const markup=`
  <div class="ra-head">
    <div><h3>Placement sensitivity</h3><p data-ra="setup"></p></div>
    <button type="button" data-ra="export" disabled>Export sweep ↓</button>
  </div>
  <div class="ra-grid">
    <div class="ra-chart">
      <div class="ra-legend"><span>Peak positive ΔVₘ · mV</span><span class="ra-gold" data-ra="target"></span><span class="ra-rose">╌ Strongest other</span><span class="ra-mint" data-ra="refkey" hidden>◇ Reference</span><span>× Overlap</span></div>
      <svg role="img" data-ra="plot" aria-label="Peak passive polarization versus lateral placement. Exact values in the placement table."></svg>
      <div class="ra-caption">Lateral offset of C1 (µm)</div>
    </div>
    <div class="ra-inspector">
      <div class="ra-line"><label>Inspect offset <output data-ra="position"></output>
        <input type="range" min="0" max="20" step="1" value="10" aria-label="Inspect offset" data-ra="cursor">
      </label></div>
      <div aria-live="polite" data-ra="readout"></div>
      <button type="button" class="ra-primary" data-ra="apply" disabled>Use placement</button>
      <div data-ra="active"></div>
    </div>
  </div>
  <div class="ra-note"><p role="status" data-ra="summary"></p><button type="button" data-ra="widest" hidden>Inspect largest margin</button><button type="button" data-ra="retarget" hidden></button></div>
  <p data-ra="baseline" hidden></p>
  <details class="ra-section" data-ra="details">
    <summary>Placement table</summary>
    <div class="ra-scroll" tabindex="0" role="region" aria-label="Placements, scroll for additional columns">
      <table><thead><tr><th>Offset<br>µm</th><th>Target<br>mV</th><th>Rival</th><th>Rival<br>mV</th><th>Margin<br>mV</th><th>Reference<br>mV</th><th>Residual<br>mV</th><th>Overlap</th></tr></thead><tbody data-ra="rows"></tbody></table>
    </div>
  </details>
  <div class="ra-section">
    <div class="ra-head"><h4>Reference data</h4><div class="ra-buttons">
      <button type="button" data-ra="template">CSV template ↓</button>
      <button type="button" data-ra="load">Open CSV</button>
      <button type="button" data-ra="remove" hidden>Remove</button>
      <input type="file" data-ra="file" hidden accept=".csv,text/csv" aria-label="Open reference CSV">
    </div></div>
    <p role="status" data-ra="reference"></p>
    <p role="alert" data-ra="error" hidden></p>
    <details><summary>Matching rules and units</summary>
      <p>Use the template for this setup. Peak means the largest positive membrane polarization across the target cable and all sampled times. For each measured or computed peak enter <code>measurement</code> or <code>simulation</code> in <code>source</code> and a nonnegative value in <code>target_peak_mV</code>. Leave unknown peaks blank. Keep one source per file. Maximum size 32 KiB.</p>
      <p>The <code>angle_deg</code> column records the cuff rotation from −180° to +180°, positive clockwise. Other designs use 0°. Files without this column use 0°.</p>
      <p>Only compare peaks with a matching definition, observation window, fiber mapping and contact placement. The observation window is 0–1 ms. The desk checks declared settings and exact grid offsets. It cannot verify anatomy, acquisition method or provenance. Residuals equal modeled minus reference peaks. The file stays in this tab.</p>
    </details>
  </div>
  <div class="ra-section ra-method">
    <h4>Reading the sweep</h4>
    <p>At a fixed orientation, the source moves along x while the return stays fixed. For cuffs, both contacts rotate before this sweep. The margin subtracts the largest peak among the 20 other fibers from the target peak. Peaks may occur at different positions and times. The strongest other fiber can change between placements.</p>
    <p>Contact overlaps are excluded from curves, ranking and reference statistics. The table and export retain those flagged calculations. Passive voltage alone cannot establish firing or selective activation.</p>
  </div>`;

export function createAnalysis({host,dispatch}) {
  const root=document.createElement('section');
  root.className='r-analysis';
  root.innerHTML=markup;
  host.append(root);
  const el=Object.fromEntries([...root.querySelectorAll('[data-ra]')].map(node=>[node.dataset.ra,node]));
  let result,source,filename='',rows=[],comparison,summary,index=10,locate,job,upload=0,disposed=false;
  let lastKey='',lastBaseline;
  const listen=(node,event,fn)=>node.addEventListener(event,fn);
  const showError=msg=>{el.error.textContent=msg;el.error.hidden=!msg;};
  function redraw(){
    if(!disposed&&result)locate=drawChart(el.plot,rows,comparison,PLACEMENTS[index]);
  }
  const resize=typeof ResizeObserver==='undefined'?null:new ResizeObserver(redraw);
  resize?.observe(el.plot);

  function inspect(next) {
    index=next;
    const position=PLACEMENTS[index], row=rows[index], pair=comparison?.pairs.get(position);
    el.position.textContent=distance(position);
    el.cursor.value=index;
    el.cursor.setAttribute('aria-valuetext',distance(position));
    el.apply.disabled=!row || !!row.overlaps.length || result.setup.offset===position;
    el.apply.textContent=result.setup.offset===position?'Current placement':'Use '+distance(position);
    el.active.textContent='Desk offset '+distance(result.setup.offset);
    const metric=(label,v)=>`<div><span>${label}</span><strong>${pretty(v)} mV</strong></div>`;
    el.readout.innerHTML=!row?'Calculating…':row.overlaps.length?
      `<p>Contact overlaps ${row.overlaps.join(', ')}. Choose an unshaded position.</p>`:
      metric(result.target.id+' · target',row.target)+metric(row.rivalId?row.rivalId+' · rival':'All tied',row.rival)+metric('Margin',row.margin)+
      (pair?metric('Residual',pair.residual):'');
    redraw();
  }

  function updateReference() {
    comparison=compareReference(result.setup,rows,source);
    el.remove.hidden=!source;
    el.refkey.hidden=!comparison?.pairs.size;
    if(!source){
      el.reference.textContent='Overlay local target peaks at matched positions. Download the template to start.';
      return;
    }
    const label=originNames[source.source]+' · '+filename+' · ';
    if(comparison.mismatch.length) {
      el.reference.textContent=label+'Overlay hidden. Different '+comparison.mismatch.join(', ')+'.';
    }else if(rows.length!==PLACEMENTS.length){
      el.reference.textContent=label+'Waiting for the sweep.';
    }else{
      const n=comparison.pairs.size;
      el.reference.textContent=label+`${n} of ${source.points.size} paired`+
        (n?` · Mean absolute error ${pretty(comparison.mae)} mV · Root mean square error ${pretty(comparison.rmse)} mV.`:
          '. Contact overlap excludes every supplied point.')+
        (source.source==='desk'?' This file contains the desk’s own model output.':'');
    }
  }
  function updateTable(){
    el.rows.innerHTML=rows.map((r,i)=>{
      const ref=comparison?.pairs.get(r.offset);
      return `<tr><td><button type="button" data-offset="${i}" aria-label="Inspect ${distance(r.offset)}">${signed(r.offset)}</button></td>
      <td>${pretty(r.target)}</td><td>${r.rivalId??'Tie'}</td><td>${pretty(r.rival)}</td><td>${pretty(r.margin)}</td>
      <td>${pretty(ref?.peak)}</td><td>${pretty(ref?.residual)}</td><td>${r.overlaps.join(', ')||'—'}</td></tr>`;
    }).join('');
  }
  function refresh() {
    updateReference();
    updateTable();
    inspect(index);
  }
  function complete() {
    summary=summarizeSweep(rows);
    const {eligible,leads,excluded,widest}=summary;
    const deficit=widest?.margin<0;
    const target=result.setup.target;
    const oneRival=deficit && rows.every(r=>r.overlaps.length || r.rivalId===widest.rivalId);
    el.retarget.hidden=!oneRival;
    if(oneRival)el.retarget.textContent='Retarget '+widest.rivalId;
    el.summary.textContent=eligible?
      (result.setup.drive===0?'Zero drive gives zero polarization.':`${target} has the highest peak at ${leads} of ${eligible} eligible positions.`)+
      (oneRival?` ${widest.rivalId} leads throughout.`:'')+
      (excluded?` Contact overlap excludes ${excluded} of ${PLACEMENTS.length}.`:'')+
      (widest?.margin>0?` Largest margin ${pretty(widest.margin)} mV at ${distance(widest.offset)}.`:''):
      'All sampled positions overlap a fiber. Try the surface cuff for unobstructed placements.';
    el.widest.hidden=!widest || result.setup.drive===0;
    el.widest.textContent=deficit?'Inspect smallest deficit':'Inspect largest margin';
    el.export.disabled=false;
    el.cursor.disabled=false;
    refresh();
  }
  function start() {
    clearTimeout(job);
    rows=[];summary=null;el.widest.hidden=true;el.retarget.hidden=true;el.export.disabled=true;el.cursor.disabled=true;
    el.summary.textContent='Calculating 21 placements…';
    refresh();
    const setup=result.setup;
    // Yield between batches so closing or switching the desk never has to wait for 21 solves.
    function advance(){
      if(disposed)return;
      try{
        const deadline=performance.now()+8;
        do{
          const offset=PLACEMENTS[rows.length];
          const run=offset===result.setup.offset?result:simulate({...setup,offset});
          rows.push(placementRow(run));
        }while(rows.length<PLACEMENTS.length && performance.now()<deadline);
        if(rows.length===PLACEMENTS.length){complete();return;}
        job=setTimeout(advance,0);
      }catch{
        rows=[];lastKey='';
        el.summary.textContent='Calculation interrupted. Reopen this tab to retry.';
        refresh();
      }
    }
    job=setTimeout(advance,0);
  }
  function paint(view) {
    if(disposed)return;
    const before=result?.setup.offset, runChanged=result!==view.result;
    result=view.result;
    const s=result.setup, current=key(s);
    if(current!==lastKey || before!==s.offset){
      index=between(Math.round((s.offset+20)/2),0,20);
      el.setup.textContent=[designNames[s.design]+(s.design==='cuff'?' · '+signed(s.angle)+'°':s.opposing?' · opposing return':''),s.target,
        pretty(s.drive)+' µA',pretty(s.width)+' µs',pretty(s.conductivity)+' S/m'].join('  ·  ');
      el.target.textContent='━ '+s.target;
      if(current!==lastKey){lastKey=current;start();}
      else inspect(index);
    }
    if(lastBaseline!==view.baseline || (lastBaseline && runChanged)){
      lastBaseline=view.baseline;
      el.baseline.hidden=!lastBaseline;
      if(lastBaseline){
        const diff=differences(s,lastBaseline.setup);
        el.baseline.textContent=diff.length?'Baseline differs in '+diff.join(', ')+'. A placement-only comparison is unavailable.':
          (lastBaseline.overlaps.length||result.overlaps.length)?'Contact overlap prevents direct comparison with the baseline.':
          `Target peak at the desk minus baseline (${distance(lastBaseline.setup.offset)}) = ${signed(result.target.score-lastBaseline.target.score)} mV.`;
      }
    }
  }

  listen(el.cursor,'input',()=>inspect(Number(el.cursor.value)));
  listen(el.plot,'click',e=>{if(locate&&summary)inspect(locate(e.clientX));});
  listen(el.retarget,'click',()=>{
    if(!el.retarget.hidden&&summary?.widest?.rivalId)dispatch('set',{target:summary.widest.rivalId});
  });
  listen(el.widest,'click',()=>{if(summary?.widest)inspect(PLACEMENTS.indexOf(summary.widest.offset));});
  listen(el.rows,'click',e=>{
    const b=e.target.closest('button[data-offset]');
    if(b){inspect(Number(b.dataset.offset));el.cursor.focus();}
  });
  listen(el.apply,'click',()=>{if(!el.apply.disabled)dispatch('set',{offset:PLACEMENTS[index]});});
  listen(el.template,'click',()=>download('placement-reference-'+result.setup.target+'.csv',referenceTemplate(result.setup)));
  listen(el.export,'click',()=>download('placement-sweep-'+result.setup.target+'.csv',sweepCsv(result.setup,rows,source)));
  listen(el.load,'click',()=>el.file.click());
  listen(el.remove,'click',()=>{upload++;source=null;filename='';showError('');refresh();});
  listen(el.file,'change',async()=>{
    const file=el.file.files[0];el.file.value='';
    if(!file)return;
    const token=++upload;
    try{
      if(file.size>maxBytes)throw Error('Choose a CSV of 32 KiB or less.');
      const text=await file.text();
      if(disposed||upload!==token)return;
      source=parseReference(text);
      filename=file.name;
      showError('');refresh();
    }catch(error){
      if(!disposed && token===upload)showError(error.message+(source?' Previous reference retained.':''));
    }
  });
  return {paint,dispose(){
    disposed=true;upload++;clearTimeout(job);resize?.disconnect();
    root.remove();source=null;rows=[];
  }};
}
