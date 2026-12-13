import {release} from './device.js';
import {commandsFor,defaults,designSchema,recipeFor} from './design.js';
import {axonIds} from './propagation.js';
import {DEFAULT_CONFIG} from '../../microfabrication/model.js';

const names=['Neither','A only','B only','Both'];
const goals=['000','100','010','110'];
const labels={single:'Single site',outer:'Outer guard',cross:'Opposing inner',paired:'Local returns'};
const fmt=(x,n=2)=>Number.isFinite(x)?x.toFixed(n):'—';
const sign=x=>x>0?'+'+x:String(x);
const poseLabel=([x,y])=>x?'X '+sign(x)+' µm':y?'Y '+sign(y)+' µm':'Nominal';
const find=(study,id)=>study.rows.find(r=>r.id===id);
const matches=(c,i)=>c.soma[i]===goals[i]&&c.path[i]===goals[i]&&c.outside[i]===0;
const count=c=>goals.filter((_,i)=>matches(c,i)).length;
const options=a=>a.map(v=>'<option>'+v+'</option>').join('');
const act=(id,name,pressed)=>'<button data-design="'+id+'"'+(pressed==null?'':' aria-pressed="'+pressed+'"')+'>'+name+'</button>';

export function designCsv(study){
  return [['id','nominal_rank','pitch_um','opening_um','shift_x_um','shift_y_um','steering','budget_uA','gap_um',
    'limiting_AB','target_mV','unrequested_mV','margin_mV','worst_mV','x_minus5_mV','x_plus5_mV','y_minus5_mV','y_plus5_mV',
    ...['10','01','11'].flatMap(k=>['A','B','C'].map(cell=>k+'_'+cell+'_mV'))],
    ...study.rows.map(r=>[r.id,r.rank,r.pitch,r.opening,r.x,r.y,r.mode,study.settings.drive,study.settings.gap,
      r.command,r.weak,r.spill,r.margin,r.worst,...(r.margins?.slice(1)??Array(4).fill('')),...r.peaks.slice(1).flat()])]
    .map(row=>row.join(',')).join('\n')+'\n';
}

// Plot the mask and cells in the same coordinate frame. No individual
// recentering of the anchors as pitch and translation change.
function diagram(study,row,command){
  const weights=commandsFor(row.mode)[command],drive=study.settings.drive;
  const nominal=study.anchors[0][0]+study.anchors[1][0];
  const diam=study.config.siteDiameterUm;
  const sites=weights.map((v,i)=>{
    const x=nominal/2+(i-1.5)*row.pitch+row.x,y=170+row.y;
    const tint=v>0?'#92e4df':v<0?'#f7bb77':'#759492';
    return '<g transform="translate('+x+' '+y+')"><circle r="'+diam/2+'" fill="#9eccc620" stroke="#88a8a7" stroke-dasharray="2 2"/>'+
      '<circle r="'+row.opening/2+'" fill="'+tint+'" fill-opacity=".29" stroke="'+tint+'" stroke-width="1.3"/>'+
      '<path d="M0 '+(-Math.max(diam,row.opening)/2)+'V'+(91-y)+'" stroke="#6d948e"/>'+
      '<text y="'+(84-y)+'" fill="'+tint+'">E0'+(i+1)+'</text>'+
      '<text y="'+(250-y)+'" fill="'+tint+'">'+sign(+(-drive*v).toFixed(3))+'</text></g>';
  }).join('');
  const cells=study.anchors.map(([x,y],i)=>'<g transform="translate('+x+' '+y+')">'+
    '<circle r="9" stroke="#fff9e6" fill="#102d30"/><text y="4" fill="#fff9e6">'+'ABC'[i]+'</text></g>').join('');
  return '<svg role="img" aria-label="Nominal openings and signed first-phase currents in microamps. Fixed cell anchors A, B and C." viewBox="-20 65 360 216">'+
    '<defs><pattern id="nv-d-grid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#b2ddda" stroke-opacity=".17"/></pattern></defs>'+
    '<rect x="-20" y="93" width="360" height="144" fill="url(#nv-d-grid)"/><path d="M-20 170H340" stroke="#699491" stroke-dasharray="2 3"/>'+
    '<g text-anchor="middle" font-family="monospace" font-size="11">'+sites+cells+'</g>'+
    '<path d="M-5 264v6m0-3h50m0-3v6" stroke="#d7e5d8"/><g font-size="10" fill="#c1d8ce"><text x="51" y="271">50 µm</text>'+
    '<text x="325" y="271" text-anchor="end">First phase · µA</text></g></svg>';
}

function plot(study,row,command){
  const values=row.peaks[command],max=Math.max(...row.peaks.flat(),.001);
  const bars=values.map((v,i)=>{
    const on=goals[command][i]==='1';
    return '<div class="ds-bar"><span>'+'ABC'[i]+'</span><div><i style="width:'+100*v/max+'%;background:'+(on?'#92e4df':'#f7bb77')+'"></i></div><b>'+fmt(v)+'</b></div>';
  }).join('');
  const limit=goals.indexOf(row.command+'0');
  return '<div class="ds-plot"><div><small>Mask &amp; cell anchors · XY</small>'+diagram(study,row,command)+'</div>'+
    '<div><small>Passive peak change · mV</small><div class="ds-buttons">'+names.map((t,i)=>act('drive'+i,t,command===i)).join('')+
    '</div>'+bars+'<div class="ds-key">Requested &nbsp; / &nbsp; <span>Unrequested</span></div>'+
    '<div class="ds-limit">Limiting command &nbsp; '+names[limit]+'<br>'+fmt(row.weak)+' − '+fmt(row.spill)+' = '+fmt(row.margin)+' mV</div></div></div>';
}

function assessment(table,active,pose,live){
  const c=active?.checks[pose];
  if(!c)return '<h3>Active model</h3><p class="nv-error">Passive screen only. '+(live?
    'Run an active check to see which cells respond.':'Active checks in this replay cover the offset leader and baseline.')+'</p>';
  const controls=active.checks.map((check,i)=>act('pose'+i,poseLabel(check.pose),i===pose)).join('');
  const enough=active.checks.filter(v=>count(v)===4).length;
  return '<div class="ds-line"><h3>Active model · '+count(c)+' / 4 commands matched</h3><div class="nv-row">'+controls+'</div></div>'+
    table(['Command','Goal ABC','Soma','Axon path','Outside','Match'],names.map((name,i)=>[name,goals[i],c.soma[i],c.path[i],c.outside[i]??'!',
      matches(c,i)?'<strong>Yes</strong>':'<span class="ds-fail">'+(c.soma[i].includes('!')||c.path[i].includes('!')?'Failed':'No')+'</span>']))+
    '<p><b>'+enough+' of '+active.checks.length+' placements matched all four commands.</b> A match requires both patterns and zero outside segments. Outside counts qualified or unresolved axonal events in unrequested cells. “?” is unresolved and “!” indicates a failed solve.</p>'+
    (c.errors.length?'<p class="nv-error">'+c.errors.length+' numerical failures at this placement. See the run export for details.</p>':'');
}

function sensitivity(table,s){
  if(!s)return '';
  return '<details><summary>How much does cell placement matter? · Reference study</summary>'+
    '<p>Each column assigns the original three cells to the left, middle and right anchors. The first two positions stay targets. Each entry is the nominal passive margin in mV. The same two designs are tested at four gaps, with no new optimization.</p>'+
    table(['Design','Gap · µm',...s.orders],s.gaps.flatMap((g,j)=>s.designs.map(d=>[d.id,g,...d.margins[j].map(v=>fmt(v))])))+
    '<p>This tests sensitivity to the three cell models and their spatial assignment. It does not estimate population variability.</p></details>';
}

function results(study,row,active,command,pose,table,live,s){
  const {drive,gap}=study.settings,base=find(study,study.baselineId);
  const lookup=study.finalists.map(id=>find(study,id));
  const candidates=lookup.map((r,i)=>[act(r.id,r.id,r===row)+(r===base?' · Base':''),r.rank,r.pitch+' / '+r.opening,
    sign(r.x)+', '+sign(r.y),labels[r.mode],fmt(r.margin),'<b>'+fmt(r.worst)+'</b>']);
  const delta=row.worst-base.worst;
  return '<div class="ds-line"><h3>'+row.id+' · '+labels[row.mode]+'</h3><div class="nv-row">'+
    act('first','Offset leader',row.id===study.bestId)+act('base','Baseline',row===base)+'</div></div>'+
    '<p>Pitch '+row.pitch+' µm &nbsp; / &nbsp; Opening '+row.opening+' µm &nbsp; / &nbsp; Shift ('+sign(row.x)+', '+sign(row.y)+') µm &nbsp; / &nbsp; '+drive+' µA per target &nbsp; / &nbsp; '+gap+' µm gap</p>'+
    plot(study,row,command)+
    '<div class="ds-stats"><div>Nominal rank<b>'+row.rank+' / '+study.rows.length+'</b></div><div>Worst of 5 poses<b>'+fmt(row.worst)+(row.margins?' mV':'')+'</b></div><div>Gain over baseline<b>'+(delta>0?'+':'')+fmt(delta)+(row.margins?' mV':'')+'</b></div></div>'+
    '<p>'+(row.margins?'Five margins in mV (center, −X, +X, −Y, +Y) &nbsp; '+row.margins.map(v=>fmt(v)).join(' &nbsp; / &nbsp; '):'Only the shortlist and baseline have offset scores.')+'</p>'+
    assessment(table,active,pose,live)+
    (live?'<div class="nv-row ds-checks">'+act('active','Check nominal placement')+act('stress','Check all 5 placements')+'<p>Active checks can take several minutes.</p></div>':'')+
    '<h3>Shortlist by worst margin</h3><p>Top eight at center plus the baseline, re-ranked by their lowest contrast across five placements. Higher is better. Negative values mean a neighbor exceeds a target in at least one command.</p>'+
    table(['Design','Center rank','Pitch / Ø · µm','Shift · µm','Steering','Center · mV','Worst · mV'],candidates)+
    sensitivity(table,s)+
    '<details><summary>Model, units and limitations</summary><p>Fixed cell anchors A, B and C use Allen specimens '+study.sources.map(v=>v.id).join(', ')+
    '. Only the array moves. The nominal mask drawing omits lithographic bias. Exposed areas are '+row.areas.join(', ')+' µm² using 2 µm raster cells. Current divides uniformly across each exposed site. A homogeneous 0.3 S/m conductor uses a remote return for residual net current.</p>'+
    '<p>Each single command has an equal sum of absolute site currents. Both adds the two vectors. The second phase reverses the first (200 / 100 / 200 µs). The screen uses the peak positive voltage change anywhere on soma or axon over 0.8 ms. Contrast is the weakest requested peak minus the largest unrequested peak. The lowest contrast among A, B and Both sets the score.</p>'+
    '<p>Active checks use a 20 µm mesh, 5 µs time steps and 24 ms windows following a 100 ms settle. The path check uses ordered crossings on one long axon branch. Fits were transferred onto traced arbors. These deterministic models omit synapses, tissue boundaries and electrode impedance. They cannot demonstrate statistical independence or certify a physical device.</p></details>'+
    (study.rejected.length?'<details><summary>Excluded masks · '+study.rejected.length+'</summary>'+table(['Pitch','Opening','Reason'],study.rejected.map(r=>[r.pitch,r.opening,r.reason]))+'</details>':'');
}

export function mountDesign(root,{load,table,download,commit,makeWorker}){
  const side=root.querySelector('[data-design-side]'),main=root.querySelector('[data-design-main]');
  const live=!!makeWorker,reference={schema:'microfabrication-1',stage:9,config:DEFAULT_CONFIG};
  const $=name=>side.querySelector('[data-ds="'+name+'"]');
  let study,row,cache,sensitivityData,recipe=reference,checks={},worker,loading=false,serial=0;
  let pose=0,command=1,message='',origin='Reference';
  const busy=()=>loading||!!worker;
  const active=()=>checks[row?.id];
  const state=()=>({study,row,active:active(),busy:busy(),message});
  function notify(text,error=false){
    message=text;
    commit(row&&!busy()?{...study,selection:row.id,validations:Object.values(checks),sensitivity:sensitivityData}:null,text,error);
  }
  side.innerHTML='<small>Electrode design search</small><p>Move the array over three fixed cells. Rank layouts by voltage contrast, then test all four commands for spikes.</p>'+
    '<div data-ds="browse"><label>Browse by nominal rank<select data-ds="pick"></select></label>'+
    '<div class="nv-row">'+act('prev','‹ Previous')+act('next','Next ›')+'</div></div>'+
    (live?'<small>Starting mask</small><p data-ds="source"></p><div class="nv-row">'+act('reset','Reference')+act('local','Saved array')+'</div>'+
      act('import','Import released mask…')+'<input hidden type="file" data-ds="file" accept=".json,application/json">'+
      '<div class="nv-cols"><label>Budget · µA<input type="number" data-ds="drive" value="20" step="any" min="0.001" max="100"></label>'+
      '<label>Gap · µm<select data-ds="gap">'+options([5,10,20,40,80])+'</select></label></div>'+
      '<label>XY search step · µm<select data-ds="range">'+options([10,20,30])+'</select></label>'+
      '<button class="nv-primary" data-design="search">Run search</button><button data-design="cancel" hidden>Cancel calculation</button>'+
      '<p>Pitch ±8 µm · opening ±12 µm · nine placements · four steering patterns. Each mask goes through the fabrication checks.</p>':
      '<p>Offline replay · Use Design search in the lab to calculate a new array.</p>')+
    '<div data-ds="files"><small>Export</small>'+act('csv','All rankings ↓ CSV')+act('mask','Selected mask ↓ JSON')+
      '<p>The mask carries only the fabrication recipe. Export the run to keep placements, drive patterns and active checks.</p></div>';
  function lock(){
    for(const b of root.querySelectorAll('[data-design],[data-ds]:is(input,select)')){
      const stop=b.dataset.design==='cancel';
      if(stop)b.hidden=!worker;
      b.disabled=!stop&&busy();
    }
  }
  function render(){
    $('browse').hidden=$('files').hidden=!row;
    if(live)$('source').textContent=origin+' · '+recipe.config.pitchUm+' µm pitch · '+recipe.config.openingDiameterUm+' µm opening';
    if(row){
      $('pick').value=row.id;
      main.innerHTML=results(study,row,active(),command,pose,table,live,sensitivityData);
    }else main.innerHTML=busy()?'<p>Calculating designs…</p>':'<h3>Ready to search</h3><p>Run the search to calculate the new rankings. The original cell anchors stay fixed for this run.</p>';
    lock();
  }
  function leave(){serial++;worker?.terminate();worker=null;loading=false;}
  function invalidate(){study=row=sensitivityData=null;checks={};pose=0;render();}
  function choose(key){
    if(busy()||!study)return;
    const {rows,bestId,baselineId}=study;
    const index=row?row.rank-1:0;
    const target=key==='prev'||key==='next'?rows[(index+rows.length+(key==='next'?1:-1))%rows.length]:
      find(study,key==='first'?bestId:key==='base'?baselineId:key);
    if(!target)return;
    row=target;pose=0;command=goals.indexOf(row.command+'0');
    render();
    notify(rows.length+' designs  /  '+study.rejected.length+' masks excluded  /  '+(active()?'Active checks available':'Passive screen only'));
  }
  function install(data,validations=[],s){
    if(data.schema!==designSchema||!data.rows.length||!find(data,data.bestId)||!find(data,data.baselineId)||
      !axonIds.every((id,i)=>data.sources[i].id===id)||validations.some((v,i)=>
        v.id!==(i===0?data.bestId:data.baselineId)||!v.checks.length||
        !['dx','dt','drive','gap'].every(k=>v[k]===data.settings[k])||!axonIds.every((id,j)=>v.specimens[j]===id))||
      s&&(s.designs[1].id!==data.bestId||s.designs[0].id!==data.baselineId||s.drive!==data.settings.drive))
      throw Error('Incompatible design results. Refresh and retry.');
    study=data;checks=Object.fromEntries(validations.map(v=>[v.id,v]));sensitivityData=s;
    $('pick').replaceChildren(...study.rows.map(r=>new Option(r.rank+' · '+r.id+' · '+labels[r.mode],r.id)));
    choose('first');
  }
  function setInputs(settings){
    if(live)for(const k of ['drive','gap','range'])$(k).value=settings[k];
  }
  async function reset(){
    leave();const token=serial;
    recipe=reference;origin='Reference';setInputs(defaults);
    loading=true;invalidate();notify('Loading reference study…');
    try{
      const [data,best,base,s]=cache??await load();
      if(token!==serial)return;
      loading=false;install(data,[best,base],s);cache=[data,best,base,s];
    }catch(e){if(token===serial){loading=false;invalidate();notify(e.message,true);}}
  }
  function attach(data,p={},name='Imported mask'){
    const {config}=release(data);
    leave();recipe={schema:'microfabrication-1',stage:9,config};origin=name;
    setInputs({...defaults,...p});invalidate();notify('Mask accepted. Run search to rank layouts.');
  }
  function start(type){
    if(!live||busy()||type!=='search'&&!row)return;
    const settings={...defaults,drive:+$('drive').value,gap:+$('gap').value,range:+$('range').value};
    if(!$('drive').value||!$('drive').checkValidity())throw Error('Use a positive budget from 0.001 to 100 µA.');
    const job=makeWorker(),token=++serial;worker=job;
    const title=type==='search'?'Screening masks':type==='active'?'Active check':'Five active checks';
    const fail=msg=>{leave();render();notify(msg,true);};
    job.onerror=()=>{if(token===serial)fail('Solver unavailable. Refresh and try again.');};
    job.onmessage=({data})=>{
      if(token!==serial)return;
      if(data.error)return fail(data.error);
      if(data.progress!=null){notify(title+'  /  '+data.progress+'%');return;}
      leave();
      try{
        if(type==='search')install(data.result);
        else{
          const previous=active();
          checks[row.id]=previous?.checks.length>1&&type==='active'?
            {...data.result,checks:[data.result.checks[0],...previous.checks.slice(1)]}:data.result;
          pose=0;render();notify('Active check complete  /  '+row.id+' · 20 µm mesh · 5 µs step');
        }
      }catch(e){fail(e.message);}
    };
    lock();notify(title+'  /  Loading traced cells…');
    try{job.postMessage(type==='search'?{type,recipe,settings}:{type,study,row});}
    catch(e){fail(e.message);}
  }
  function action(key){
    if(busy()&&key!=='cancel')return;
    try{
      if(key==='cancel'){leave();render();notify('Calculation cancelled.');}
      else if(key==='reset')reset();
      else if(key==='local')attach(JSON.parse(localStorage.getItem('bts-microfabrication-v1')||'{}'),{},'Saved mask');
      else if(key==='import')$('file').click();
      else if(key==='csv')download('design-search.csv',designCsv(study));
      else if(key==='mask')download(row.id+'-mask.json',recipeFor(study,row));
      else if(['search','active','stress'].includes(key))start(key);
      else if(key.startsWith('drive')){command=+key.slice(5);render();}
      else if(key.startsWith('pose')){pose=+key.slice(4);render();}
      else choose(key);
    }catch(e){notify(e.message,true);}
  }
  for(const node of [main,side])node.addEventListener('click',e=>{
    const key=e.target.dataset.design;
    if(key)action(key);
  });
  $('pick').onchange=e=>choose(e.target.value);
  if(live){
    $('file').onchange=async e=>{
      const file=e.target.files[0];if(!file)return;
      e.target.value='';const token=++serial;
      try{
        if(file.size>5000000)throw Error('File exceeds 5 MB.');
        const data=await file.text();if(token===serial)attach(JSON.parse(data));
      }catch(e){if(token===serial)notify('Import failed. '+e.message,true);}
    };
    for(const k of ['drive','gap','range'])$(k).oninput=()=>{
      invalidate();notify('Settings changed. Run search to compare designs.');
    };
  }
  return {state,choose,action,attach,leave,open:()=>{if(study){render();notify('Restored search · '+study.rows.length+' designs');}else return reset();}};
}
