import {loadArbor,readAsset,tracePath} from './propagation.js';
import {arborMap,bundle,csv as probeCsv,describe,matchesDefault} from './axon-view.js';
import {cellAsset} from './cell-asset.js';
import markup from './desk.html?raw';
import './desk.css';
import {modelRegistry} from '../../cortex/model-registry.js';
import {analog,compare,engine,metrics,primary,sweeps} from './experiment.js';
import {release} from './device.js';
import {mountStudy} from './joint-view.js';
import './joint.css';
import {mountDesign} from './design-view.js';
import './design.css';
import {DEFAULT_CONFIG} from '../../microfabrication/model.js';
import {context,anatomy,graph,colors} from './plots.js';
import {createPanel,projectCell} from './xr.js';

const path='/models/cortex/validation/';
const labels=['1050 pA · 3 ms','1000 pA · 3 ms','1200 pA · 3 ms','−30 pA · 1 s','100 pA · 1 s','120 pA · 1 s','120 pA · 1 s','160 pA · 1 s'];
const ids=[primary,601927090,508378649];
const reference={schema:'microfabrication-1',stage:9,config:DEFAULT_CONFIG};
const fmt=(n,d=2)=>Number.isFinite(n)?n.toFixed(d):'—';
const table=(head,rows)=>'<div class="nv-scroll"><table><thead><tr>'+head.map(t=>'<th>'+t+'</th>').join('')+
  '</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
async function json(file){
  const resp=await fetch(path+file+'.json');
  if(!resp.ok)throw Error('Could not load '+file+'. Check the connection and try again.');
  return resp.json();
}
function download(name,content){
  const url=URL.createObjectURL(new Blob([typeof content==='string'?content:JSON.stringify(content)],{type:name.endsWith('csv')?'text/csv':'application/json'}));
  const link=document.createElement('a');link.download=name;link.href=url;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}

export function createValidation({host,standalone=false,scene,viewer,project,openAtrium}){
  const visitAtrium=openAtrium??(url=>{location.href=url;});
  const el=document.createElement(standalone?'section':'dialog');
  el.className='nv';el.setAttribute('aria-label','Neuron validation workstation');
  el.innerHTML=markup;host.append(el);
  const $=q=>el.querySelector(q),all=q=>[...el.querySelectorAll(q)];
  const field=name=>$('[name="'+name+'"]'),button=id=>$('[data-action="'+id+'"]');
  const num=name=>Number(field(name).value);
  const plot=$('.nv-plot'),cell=$('.nv-cell canvas'),status=$('[role=status] span');
  const abort=new AbortController(),listen=(node,type,fn)=>node.addEventListener(type,fn,{signal:abort.signal});
  let page=0,serial=0,panel,alive=true,opened=false,worker,run,protocol,series=[],cursor=0,plotBox;
  let recipe=reference,selected=1,shape,angle=0,hoverX,info;
  let pending=false,loaded=false,prior=null;
  const notify=(msg,error=false)=>{
    status.textContent=msg;status.parentElement.classList.toggle('is-error',error);
    panel?.paint();
  };
  field('sweep').replaceChildren(...sweeps.map((n,i)=>new Option('#'+n+'  /  '+labels[i],n)));
  field('cell').replaceChildren(...modelRegistry.map(m=>new Option(m.specimenId+'  /  '+m.layer+' '+m.class,m.specimenId)));
  button('project').hidden=!project&&!standalone;
  if(standalone){
    button('close').textContent=openAtrium?'Crystal Palace ↗':'Back to lab';
    button('project').textContent='Open cell in the atrium';
  }
  const arborCanvas=$('.nv-arbor canvas'),map=arborMap(arborCanvas);
  let arbors=[],original=null,axonCommand=4,axonAngle=0,anim=0,activeMap=null,handingOff=false;
  const axonSettings=()=>({dx:num('axonDx'),dt:num('arrayDt')/1000,gap:num('gap'),drive:num('drive')});
  button('axonProject').hidden=!project&&!standalone;
  if(standalone)button('axonProject').textContent='Open traced cell in atrium';
  function stopPlayback(){
    cancelAnimationFrame(anim);anim=0;button('play').textContent='Play arrivals';
  }
  function play(){
    if(anim){stopPlayback();button('play').textContent='Resume';return;}
    if(!run||page!==4)return;
    if(button('play').textContent==='Play arrivals'||cursor>=+field('cursor').max)cursor=0;
    const start=performance.now()-cursor*protocol.sampleMs*300;
    button('play').textContent='Pause';
    function next(now){
      if(!opened||!series.length||page!==4)return stopPlayback();
      cursor=Math.min(+field('cursor').max,Math.max(0,Math.floor((now-start)/(300*protocol.sampleMs))));
      field('cursor').value=cursor;draw();
      if(cursor>=+field('cursor').max)return stopPlayback();
      anim=requestAnimationFrame(next);
    }
    anim=requestAnimationFrame(next);
  }
  const specimen=()=>page===0?primary:num('cell');
  function lock(){
    button('cancel').hidden=!worker;
    for(const k of ['export','analog','csv','save'])button(k).disabled=!run||pending;
    button('axonProject').disabled=!activeMap||pending;
    button('axonCsv').disabled=!activeMap||pending;
    button('screenStudy').disabled=!run||pending||![2,4].includes(page);
    for(const k of ['run','array','axonSolve'])button(k).disabled=!!worker||pending;
    button('project').disabled=!shape;
    field('dx').disabled=field('variant').value==='soma';
    $('[data-display]').hidden=page===3||!series.length;
  }
  function cancel(){
    serial++;worker?.terminate();worker=null;pending=false;lock();
  }
  function clear(){
    stopPlayback();activeMap=null;cancel();run=protocol=null;series=[];info=null;
    $('[data-results]').replaceChildren();$('[data-note]').textContent='';
    lock();
  }
  function draw(){
    if(!opened)return;
    if(page<2&&shape&&cell.clientWidth)anatomy(cell,shape,angle);
    if(!series.length||!plot.clientWidth)return;
    if(page===4&&activeMap)map(activeMap.model,activeMap.row,cursor*protocol.sampleMs,axonAngle);
    const {ctx,w,h}=context(plot);
    plotBox=graph(ctx,w,h,series,protocol,cursor);
    $('.nv-cursor').innerHTML='<span>'+fmt(cursor*protocol.sampleMs,2)+' ms</span>'+series.map((s,i)=>
      !s.v||s.off?'':'<span style="color:'+colors[i]+'">'+s.name+' '+fmt(s.v[cursor])+' mV</span>').join('');
  }
  function display(title,subtitle,list,p){
    series=list;protocol=p;
    $('[data-caption]').textContent=title;$('[data-duration]').textContent=subtitle;
    $('.nv-series').innerHTML=list.map((s,i)=>s.v?'<button data-series="'+i+'" style="--trace:'+colors[i]+'" aria-pressed="true">'+s.name+'</button>':'').join('');
    const n=list.find(s=>s.v).v.length;
    cursor=Math.round(p.start/p.sampleMs);
    field('cursor').max=n-1;field('cursor').value=cursor;
    lock();draw();panel?.paint();
  }
  function showCell(){
    const {p,v,somaOnly}=run;
    const offset=page===0?num('offset'):0;
    const {sim,bio,native,measured,nativeRmse,bioRmse}=compare(p,v,offset);
    info={sim,bio,native,nativeRmse,bioRmse};
    const rows=[['count','Somatic events',0],['latency','First latency · ms'],['base','Baseline · mV'],['peak','Peak · mV'],
      ['rate','Step rate · Hz'],['adaptation','Last / first interval'],['resistance','Apparent R · MΩ'],['t63','Time to 63% · ms']];
    const mismatch=bio&&bio.count!==sim.count;
    const changed=run.baseCount!=null&&run.baseCount!==sim.count;
    const matching=!somaOnly&&p.dx===40&&p.dt===.005;
    const result=table(['Measure',...(bio?['Recorded','Native']:[]),'Model'],rows.filter(([k])=>[bio,native,sim].some(m=>m?.[k]!=null)).map(([k,name,d])=>
      [name,...(bio?[fmt(bio[k],d),fmt(native[k],d)]:[]),fmt(sim[k],d)]));
    const text=bio?(mismatch?'Event mismatch. ':'Event counts agree. ')+'Model vs recording, masked RMS '+fmt(bioRmse)+' mV. '+
      (matching?'Model vs NEURON, RMS '+(nativeRmse<.0001?'under 0.0001':fmt(nativeRmse,4))+' mV.':'Native reference uses the branched model, 40 µm mesh and 5 µs step.'):'Custom simulation. No experimental or native trace is assigned.';
    $('[data-results]').innerHTML='<p class="'+(mismatch||changed?'nv-error':'')+'">'+text+
      (changed?' Refinement changes the event count from '+run.baseCount+' to '+sim.count+'.':'')+'</p>'+result;
    $('[data-note]').textContent='Somatic crossings only. A short synthetic axon cannot establish propagation or single-cell selectivity. '+
      (bio?'The model may have been fitted to these recordings.':'No recorded data are inferred from a matching cell ID.');
    display('Cell '+p.specimen+(p.sweep?'  /  Sweep '+p.sweep:''),p.amp+' pA  ·  '+p.duration+' ms  ·  hold '+fmt(p.bias)+' pA',
      [{name:'Recorded',v:measured},{name:'NEURON',v:p.native},{name:somaOnly?'Soma':'Branched',v}],p);
  }
  function showArray(){
    const row=run.cases[selected];
    const success=run.cases.filter(r=>r.pattern===r.command+'0').length;
    const caption=['No drive','A · E02','B · E03','Both'];
    $('[data-results]').innerHTML='<h3>'+success+' of 4 requested patterns matched</h3>'+
      '<p>Select a command to inspect the corresponding traces. A 1 requires a somatic crossing, a nonnegative peak within 3 ms and recovery below −40 mV in this window. “?” means an unresolved crossing.</p>'+
      table(['Drive','Requested ABC','Observed ABC','First local crossing · A / B / C (ms)'],run.cases.map((r,i)=>[
        '<button data-command="'+i+'" aria-pressed="'+(i===selected)+'">'+caption[i]+'</button>',r.command+'0',r.pattern,r.events.map(e=>fmt(e.local,3)).join(' / ')]))+
      table(['Site','Exposed · µm²','Trace · Ω','Cell above'],run.sites.map((s,i)=>['E0'+s.id,s.exposedAreaUm2,fmt(s.resistanceOhm),run.specimens[i-1]||'—']));
    display('Drive  /  '+caption[selected],(selected?run.drive:0)+' µA per site  ·  '+run.gap+' µm gap',
      row.events.map((e,i)=>({name:'ABC'[i]+' · '+run.specimens[i],v:e.voltage})),{sampleMs:.02,start:1,duration:.5,amp:selected?run.drive:0,biphasic:true});
  }
  function showAxon(){
    if(!run||page!==4)return;
    stopPlayback();
    const i=num('axonCell'),model=arbors[i],row=run.cells[i].cases[axonCommand];
    const view=describe(run,i,axonCommand,table,original);
    activeMap={model,row};
    for(const b of all('[data-axon-command]'))b.setAttribute('aria-pressed',String(+b.dataset.axonCommand===axonCommand));
    $('[data-path]').textContent=view.path;
    $('[data-results]').innerHTML=view.html;
    info={description:view.description};
    display(view.title,view.subtitle,view.series,view.protocol);
    // Start midway through the control so that arrived and pending segments
    // are visible together. Playback rewinds on the first press.
    cursor=Math.round((axonCommand===4?9:1.5)/protocol.sampleMs);
    field('cursor').value=cursor;draw();
  }
  function selectCommand(i){
    if(!run)return;
    if(page===4){axonCommand=i;showAxon();}
    else if(page===2){selected=i;showArray();}
  }
  async function getArbors(p){
    if(arbors.length===3&&arbors[0].dx===p.dx)return arbors;
    return Promise.all(ids.map(id=>loadArbor(id,p.dx)));
  }
  function controls(p){
    return matchesDefault(recipe,reference,p)&&p.dt===.005&&p.dx===20
      ?readAsset('/models/cortex/propagation/height.json'):null;
  }
  async function cachedAxons(token){
    const p=axonSettings();
    if(!matchesDefault(recipe,reference,p)||p.dx===10&&p.dt===.0025){
      notify('Custom settings. Recompute all three cells to see the result.');return;
    }
    const [models,results,short,matched]=await Promise.all([getArbors(p),
      Promise.all(ids.map(id=>readAsset('/models/cortex/propagation/replay-'+id+'-'+p.dx+'-'+p.dt+'.json.gz'))),
      p.dt===.005?json('array'):null,controls(p)]);
    if(token!==serial)return;
    const record=bundle(models,results,p,'precomputed',recipe.config,matched);
    arbors=models;original=short;run=record;showAxon();
    notify('Traced axons  /  Precomputed · '+p.dx+' µm mesh · '+p.dt*1000+' µs step');
  }
  const study=mountStudy(el,{load:()=>json('optotagging'),table,download,commit:(result,text)=>{
    if(!alive||page!==3)return;
    run=result;lock();notify(text);
  }});
  const design=mountDesign(el,{
    load:()=>Promise.all(['design','design-best','design-D001','design-sensitivity'].map(json)),
    makeWorker:()=>new Worker(new URL('./design-worker.js',import.meta.url),{type:'module'}),
    table,download,commit:(result,text,error)=>{
      if(!alive||page!==5)return;
      run=result;lock();notify(text,error);
    }
  });
  let modelSerial=0;
  async function loadShape(){
    const token=++modelSerial, id=specimen(),meta=modelRegistry.find(m=>m.specimenId===id);
    shape=null;angle=0;lock();cell.getContext('2d').clearRect(0,0,cell.width,cell.height);
    $('[data-model]').textContent=meta.citation+' · '+meta.scope;
    $('.nv-cell span').textContent='Loading anatomy…';
    try{
      const {loadActiveModel}=await import('../../cortex/model-library.js');
      const model=await loadActiveModel(meta.id,40,cellAsset);
      if(!alive||token!==modelSerial)return;
      shape=model.variants[40];$('.nv-cell span').textContent='Cell '+id+' · drag to rotate';
      draw();lock();
    }catch{if(token===modelSerial)$('.nv-cell span').textContent='Anatomy unavailable';}
  }
  async function refresh(loadSaved=true){
    clear();const token=serial;
    pending=true;lock();notify('Loading experiment…');
    try{
      if(page<2)loadShape();
      if(page===0){
        const n=num('sweep'),somaOnly=field('variant').value==='soma';
        const [p,cache]=await Promise.all([json('sweep-'+n),json('replay-'+n)]);
        if(token!==serial)return;
        const v=cache[field('variant').value];
        if(p.sweep!==n||p.specimen!==primary||cache.sweep!==n||cache.engine!==engine||v.length!==p.raw.length)
          throw Error('Inconsistent replay. Refresh the page.');
        run={p,v,somaOnly,source:'computed replay'};showCell();
        notify('Recorded cell  /  Precomputed replay · 5 µs step · '+(somaOnly?'isolated soma':'40 µm mesh'));
      }else if(page===1)notify('Choose a cell and command, then run the solver.');
      else if(page===4){
        original=null;
        if(!handingOff){
          recipe=reference;field('drive').value=20;field('gap').value=10;
          field('arrayDt').value=5;field('axonDx').value=20;
          $('[data-recipe]').textContent='Reference · 4 sites';
        }
        handingOff=false;
        await cachedAxons(token);
      }else if(page===2){
        recipe=reference;field('drive').value=20;field('gap').value=10;field('arrayDt').value=5;
        $('[data-recipe]').textContent='Reference · 4 sites';
        const a=await json('array');
        if(token!==serial)return;
        if(loadSaved&&new URLSearchParams(location.search).get('source')==='fabrication'){
          importRecipe(JSON.parse(localStorage.getItem('bts-microfabrication-v1')||'{}'));return;
        }
        run=a;showArray();notify('Reference fabrication  /  Precomputed four-command test');
      }else if(page===5)await design.open();
      else await study.open();
    }catch(e){if(token===serial)notify(e.message,true);}
    finally{if(token===serial){pending=false;lock();}}
  }
  function changePage(next,load=true){
    if(page===3)study.leave();
    if(page===5)design.leave();
    if(next===4){
      handingOff=page===2;
      axonCommand=handingOff?selected:4;
      axonAngle=0;
      if(handingOff)field('axonDx').value=20;
    }
    page=next;
    for(const node of all('[data-mode]'))node.hidden=!node.dataset.mode.split(' ').includes(String(page));
    for(const node of all('nav [data-page]'))node.setAttribute('aria-pressed',String(Number(node.dataset.page)===page));
    field('dt').value=5;field('dx').value=40;prior=null;
    if(load)refresh();else clear();
  }
  async function solve(){
    for(const input of all('input[type=number]'))if(!input.closest('[hidden]')&&(!input.value||!input.checkValidity()))
      throw Error('Enter a valid '+input.parentElement.textContent+'.');
    const axon=page===4,array=page===2||axon;
    const somaOnly=field('variant').value==='soma';
    const key=JSON.stringify([page,somaOnly,specimen(),num('sweep'),num('amp'),num('bias'),num('width')]);
    if(page<2&&run&&run.somaOnly===somaOnly)prior={key,n:metrics(run.v,run.p).count};
    clear();pending=true;lock();const token=serial;notify('Preparing model…');
    let p,models,matched;
    try{
      p=axon?axonSettings():array?{drive:num('drive'),gap:num('gap'),dt:num('arrayDt')/1000}:
        page===0?await json('sweep-'+num('sweep')):{specimen:specimen(),amp:num('amp'),duration:num('width'),bias:num('bias'),start:20,tail:30,settle:100,sampleMs:.05};
      if(axon){
        const pair=await Promise.all([getArbors(p),
          matchesDefault(recipe,reference,p)&&p.dt===.005?json('array'):null,controls(p)]);
        if(token!==serial)return;
        [models,original,matched]=pair;
      }
    }catch(e){if(token===serial)throw e;return;}
    if(token!==serial)return;
    if(!array)Object.assign(p,{dt:num('dt')/1000,dx:somaOnly?40:num('dx')});
    worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});
    lock();notify('Computing in background…');
    const fail=msg=>{if(token===serial){cancel();notify(msg,true);}};
    worker.onerror=()=>fail('Solver unavailable. Retry with a fresh page.');
    worker.onmessage=({data})=>{
      if(token!==serial)return;
      if(data.error)return fail(data.error);
      if(data.progress!=null){notify('Computing  /  '+Math.round(data.progress*100)+'%');return;}
      cancel();
      if(axon){
        try{
          run=bundle(models,data.result,p,'live solve',recipe.config,matched);arbors=models;showAxon();
        }catch(e){clear();notify(e.message,true);return;}
      }else if(array){run=data.result;showArray();}
      else{
        run={p,v:data.result,somaOnly,source:'live solve',baseCount:prior?.key===key?prior.n:null};
        showCell();
      }
      notify('Live solve complete  /  '+(p.dt*1000)+' µs step');
    };
    worker.postMessage({p,recipe:array?recipe:null,ids,somaOnly,arbors:models});
  }
  function importRecipe(data){
    const {config}=release(data);
    recipe={config,stage:9,schema:'microfabrication-1',savedAt:data.savedAt};
    clear();$('[data-recipe]').textContent='Released · '+config.pitchUm+' µm pitch';
    notify(page===4?'Fabrication loaded. Recompute all three cells.':'Fabrication loaded. Run four commands to calculate new responses.');
  }
  function save(){
    const name='palace.validation.v1';
    localStorage.setItem(name,JSON.stringify({engine,page,run,offset:num('offset')}));
    notify('Comparison saved on this device.');
  }
  function restore(){
    const data=JSON.parse(localStorage.getItem('palace.validation.v1')||'null');
    if(!data||data.engine!==engine||![0,1].includes(data.page))throw Error('No saved comparison on this device.');
    const {p,v,somaOnly}=data.run;
    const validValues=x=>Array.isArray(x)&&x.length===v.length&&x.every(Number.isFinite);
    if(!Array.isArray(v)||!v.every(Number.isFinite)||!modelRegistry.some(m=>m.specimenId===p.specimen)||v.length>60001||
      ![p.start,p.duration,p.tail,p.sampleMs,p.amp,p.bias,p.dt,p.dx].every(Number.isFinite)||
      ![.005,.0025].includes(p.dt)||![40,20].includes(p.dx)||![0,-14].includes(data.offset)||
      ![.02,.05,.1].includes(p.sampleMs)||p.start<5||p.tail<5||p.duration<1||
      v.length!==Math.round((p.start+p.duration+p.tail)/p.sampleMs)+1||
      (data.page===0&&(!sweeps.includes(p.sweep)||p.specimen!==primary||!validValues(p.raw)||!validValues(p.native)))||
      (data.page===1&&(p.raw||p.native||p.sweep)))throw Error('Incompatible saved result.');
    changePage(data.page,false);
    for(const [k,val] of Object.entries({cell:p.specimen,amp:p.amp,width:p.duration,bias:p.bias,dt:p.dt*1000,dx:p.dx,variant:somaOnly?'soma':'branched',offset:data.offset,sweep:p.sweep??15}))field(k).value=val;
    run=data.run;loadShape();showCell();notify('Restored local comparison · '+p.dt*1000+' µs');
  }
  function onAction(action){
    if(action==='save'&&(!run||page>1))return;
    if(action==='project'&&page>1)return;
    switch(action){
      case 'close': if(standalone)visitAtrium('/simulations/crystal-palace/');else close();break;
      case 'run':case 'array':case 'axonSolve':solve().catch(e=>{cancel();notify(e.message,true);});break;
      case 'cancel':cancel();notify('Run cancelled.');break;
      case 'save':save();break;
      case 'restore':restore();break;
      case 'recipe':field(action).click();break;
      case 'reset':refresh(false);break;
      case 'local':importRecipe(JSON.parse(localStorage.getItem('bts-microfabrication-v1')||'{}'));break;
      case 'designBridge':{
        if(![2,4].includes(page))return;
        const p={drive:num('drive'),gap:num('gap')};
        changePage(5,false);design.attach(recipe,p);break;
      }
      case 'screenStudy':{
        if(!run||pending||![2,4].includes(page))return;
        const snapshot=run;changePage(3,false);study.attach(snapshot);break;
      }
      case 'play':play();break;
      case 'axonCsv':if(page===4&&run)download('axon-'+run.cells[num('axonCell')].id+'-'+axonCommand+'.csv',probeCsv(run.cells[num('axonCell')],axonCommand));break;
      case 'axonProject':{
        if(!activeMap||page!==4||!run)return;
        const {model}=activeMap;
        if(standalone){visitAtrium('/simulations/crystal-palace/?experiment=validation&test=axon&cell='+model.specimenId);return;}
        const live=projectCell(model.nodes,tracePath(model.nodes));
        if(!project(live,model.specimenId,true)){live.dispose();notify('The atrium is still loading. Try again shortly.');return;}
        close();break;
      }
      case 'project':{
        if(!shape){notify('Waiting for cell geometry.');return;}
        if(standalone){visitAtrium('/simulations/crystal-palace/?experiment=validation&cell='+specimen());return;}
        const live=projectCell(shape);
        if(!project(live,specimen())){live.dispose();notify('The atrium is still loading. Try again shortly.');return;}
        close();break;
      }
      case 'export':if(run)download('neuron-validation.json',page<2?{engine,...run,offset:page===0?num('offset'):0,metrics:{...info,measured:undefined}}:run);break;
      case 'analog':if(run)download('soma-digidata.json',analog(run.p,run.v));break;
      case 'csv':{
        if(!run)break;
        const {p,v}=run;
        const lines=['time_ms,total_command_pA,raw_mV,displayed_mV,native_mV,model_mV'];
        v.forEach((x,i)=>{
          const t=i*p.sampleMs;
          lines.push([fmt(t,3),p.bias+(t>=p.start&&t<p.start+p.duration?p.amp:0),p.raw?.[i],info.measured?.[i],p.native?.[i],x].join(','));
        });
        download('soma-traces.csv',lines.join('\n'));break;
      }
    }
  }
  function inputChanged(k){
    if(page===4){
      if(k==='axonCell'){axonAngle=0;showAxon();return;}
      if(k!=='drive'&&matchesDefault(recipe,reference,axonSettings())){
        handingOff=true;refresh(false);return;
      }
      clear();notify('Settings changed. Recompute all three cells.');return;
    }
    if(k==='offset'){if(run)showCell();return;}
    if(k==='sweep'||(page===0&&k==='variant')){
      field('dt').value=5;field('dx').value=40;prior=null;refresh();return;
    }
    if(k==='cell')loadShape();
    if(['dt','dx'].includes(k)&&run)prior={key:JSON.stringify([page,run.somaOnly,specimen(),num('sweep'),num('amp'),num('bias'),num('width')]),n:metrics(run.v,run.p).count};
    if(!['dt','dx'].includes(k))prior=null;
    clear();notify('Settings changed. Run again to update the result.');
  }
  listen(el,'input',e=>{if(page!==3&&page!==5&&e.target.type==='number')inputChanged(e.target.name);});
  listen(el,'change',async e=>{
    const k=e.target.name;if(page===5||!k||k==='cursor'||k.startsWith('study'))return;
    if(k==='recipe'){
      const file=field(k).files[0];if(!file)return;
      field(k).value='';
      cancel();const token=serial;
      try{
        if(file.size>5000000)throw Error('File exceeds 5 MB.');
        const data=await file.text();if(token!==serial)return;
        importRecipe(JSON.parse(data));
      }catch(e){notify('Import failed. '+e.message,true);}
    }else if(e.target.type!=='number')inputChanged(k);
  });
  listen(el,'click',e=>{
    const d=e.target.dataset;
    try{
      if(d.action)onAction(d.action);
      if(d.page!=null&&Number(d.page)!==page)changePage(Number(d.page));
      if(d.command!=null)selectCommand(Number(d.command));
      if(d.axonCommand!=null)selectCommand(Number(d.axonCommand));
      if(d.axonIndex!=null){field('axonCell').value=d.axonIndex;inputChanged('axonCell');}
      if(d.series!=null){const s=series[Number(d.series)];s.off=!s.off;e.target.setAttribute('aria-pressed',String(!s.off));draw();}
    }catch(err){notify(err.message,true);}
  });
  listen(field('cursor'),'input',()=>{stopPlayback();cursor=num('cursor');draw();});
  listen(arborCanvas,'pointerdown',e=>{arborCanvas.setPointerCapture(e.pointerId);hoverX=e.clientX;});
  listen(arborCanvas,'pointermove',e=>{if(arborCanvas.hasPointerCapture(e.pointerId)){axonAngle+=(e.clientX-hoverX)*.015;hoverX=e.clientX;draw();}});
  function point(e){
    if(!plotBox||!series.length)return;
    if(anim&&e.type==='pointermove')return;
    stopPlayback();
    const {left,right,n}=plotBox;
    cursor=Math.round(Math.max(0,Math.min(1,(e.clientX-plot.getBoundingClientRect().left-left)/(right-left)))*(n-1));
    field('cursor').value=cursor;draw();
  }
  listen(plot,'pointermove',point);listen(plot,'pointerdown',point);
  listen(cell,'pointerdown',e=>{cell.setPointerCapture(e.pointerId);hoverX=e.clientX;});
  listen(cell,'pointermove',e=>{if(cell.hasPointerCapture(e.pointerId)){angle+=(e.clientX-hoverX)*.015;hoverX=e.clientX;draw();}});
  const resize=new ResizeObserver(draw);resize.observe(plot);resize.observe(cell);
  listen(el,'cancel',e=>{e.preventDefault();close();});
  for(const event of ['keydown','keyup','pointerdown','wheel'])listen(el,event,e=>e.stopPropagation());
  function close(){
    stopPlayback();opened=false;panel?.close();if(!standalone&&el.open)el.close();
  }
  function open(){
    opened=true;
    const camera=viewer?.();
    if(camera){

      panel??=createPanel(scene,()=>({page,study,design,series,protocol,info,selected:page===4?axonCommand:selected,run,busy:pending,message:status.textContent,
        title:$('[data-caption]').textContent,field,shape,action:id=>{try{onAction(id);}catch(e){notify(e.message,true);}},tab:changePage,change:inputChanged,
        command:selectCommand}));
      panel.open(camera);
    }else if(!standalone&&!el.open)el.showModal();
    if(!loaded){
      const params=new URLSearchParams(location.search);
      const id=Number(params.get('cell'));
      if(modelRegistry.some(m=>m.specimenId===id))field('cell').value=id;
      if(ids.includes(id))field('axonCell').value=ids.indexOf(id);
      changePage(params.get('test')==='design'?5:params.get('test')==='trials'?3:params.get('test')==='axon'?4:params.get('test')==='array'?2:id&&id!==primary&&id===num('cell')?1:0);
      loaded=true;
    }else draw();
  }
  return {open,close,get visible(){return opened;},get panel(){return panel;},
    dispose(){design.leave();study.leave();alive=false;modelSerial++;cancel();close();panel?.dispose();abort.abort();resize.disconnect();el.remove();}};
}
