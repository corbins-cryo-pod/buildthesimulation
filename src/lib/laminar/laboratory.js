import { createPopulation, LAYERS, SUBTYPES } from './population.js';
import { createSignals } from './signals.js';
import { createVolume } from './volume.js';
import { pigments } from './particles.js';
import { recordingPanel } from './scope.js';
import { samplesPerMs } from './circuit.js';
import { localCells } from './pulse.js';
import { loadMap } from './fieldmap.js';
import { mountVerification } from './verification.js';

const $=key=>document.getElementById('ll-'+key);
const fmt=n=>n.toLocaleString('en-US');
function value(key) {
  const el=$(key);
  const v=Math.max(+el.min, Math.min(+el.max,Math.round(Number(el.value))));
  el.value=String(v);return v;
}
function download(name,body,type) {
  const el=document.createElement('a');
  el.href=URL.createObjectURL(new Blob([body],{type}));
  el.download=name;el.click();
  setTimeout(()=>URL.revokeObjectURL(el.href),30000);
}
const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));

async function start() {
  await nextFrame();
  const pop=createPopulation();
  const signals=createSignals(pop);
  const pad={x:0,y:1020,z:0};
  let active,number=0,paused=false,atlas=null,field,check,trial,worker;
  let onset=-Infinity,ids=[],id,frame=0,priorSweep,dirty=true;
  const probes=signals.probes;
  const volume=createVolume(document.querySelector('.ll-stage'),pop,select);
  const drawScope=recordingPanel($('scope'),pop,signals,select,chooseProbe);
  const pulse=()=>({amplitudeUa:value('ua'),phaseUs:value('phase'),gapUs:value('gap')});
  function coordinate(i) {return {id:i,x:pop.x[i]-pad.x,y:pop.y[i]-pad.y,z:pop.z[i]-pad.z};}
  function nearest(x,y,z,n) {
    const distance=i=>(pop.x[i]-x)**2+(pop.y[i]-y)**2+(pop.z[i]-z)**2;
    for (let r=45;r<=720;r*=2) {
      const list=pop.near(x,y,z,r);
      if(list.length>=n)return list.sort((a,b)=>distance(a)-distance(b)).slice(0,n);
    }
    throw Error('Unable to locate neighboring cells.');
  }
  function getScene() {
    return {...pulse(),cells:nearest(pop.x[id],pop.y[id],pop.z[id],3).map(coordinate)};
  }
  function refresh() {
    if(worker) {worker.terminate();worker=null;$('finding').textContent=$('run').textContent='Pulse cancelled after settings changed.';}
    const {amplitudeUa,phaseUs}=pulse();
    $('fire').textContent='Pulse '+amplitudeUa+' µA';
    $('disk').textContent='S · 25 µm radius at ('+[pad.x,pad.y,pad.z].join(', ')+') µm. '+(amplitudeUa*phaseUs/1000).toFixed(2)+' nC per phase.';
    $('fire').disabled=$('pulse').disabled=!field;
    field?.(coordinate(id),amplitudeUa);
    check?.refresh();
  }
  function select(i) {
    if(!ids.includes(i))ids[0]=i;
    id=i;volume.focus(id);
    $('id').value=id;
    $('selected').textContent='#'+id+'  ·  Layer '+LAYERS[pop.layer[id]].name+'  ·  '+SUBTYPES[pop.subtype[id]].name+'  ·  '+pop.rate[id].toFixed(2)+' Hz';
    $('detail').textContent='Diameter '+pop.diameter[id].toFixed(1)+' µm. Position ('+[pop.x[id],pop.y[id],pop.z[id]].map(v=>v.toFixed(1)).join(', ')+') µm.';
    refresh();
  }
  function across() {
    const list=[];
    let base=0;
    for(let k=0;k<6;k++) {
      const n=[2,4,5,7,8,6][k];
      for(let j=0;j<n;j++) {
        let i=base+Math.floor(pop.counts[k]*(j+.5)/n);
        const inhibitory=j%4===0;
        while(i<base+pop.counts[k]-1 && !!pop.inhibitory[i]!==inhibitory)i++;
        if(!list.includes(i)) list.push(i);
      }
      base+=pop.counts[k];
    }
    ids=list;
    if(!ids.includes(id))ids[ids.findIndex(i=>pop.layer[i]===pop.layer[id])]=id;
    ids.sort((a,b)=>pop.y[a]-pop.y[b]);
  }
  function chooseProbe(p) {
    active=p;
    $('probes').replaceChildren(...probes.map(p=>new Option('E'+p.number,p.number)));
    $('probes').value=String(p.number);
    for(const k of ['x','y','z'])$(k).value=String(p[k]);
    $('threshold').value=String(p.threshold);
    $('threshold-value').textContent=p.threshold+' µV';
    $('remove').disabled=probes.length<=1;
    $('add').disabled=probes.length>=6;
    $('probe-count').textContent=probes.length+(probes.length===1?' electrode':' electrodes');
  }
  function add(x,y,z) {
    const probe={x,y,z,number:++number,threshold:-12};
    signals.position(probe);chooseProbe(probe);
  }
  function beside() {
    const side=pop.x[id]>735?-1:1;
    return [Math.round(pop.x[id])+side*22,Math.round(pop.y[id]),Math.round(pop.z[id])];
  }
  function moveRecording() {
    for(const k of ['x','y','z'])active[k]=value(k);
    signals.position(active);
  }
  $('count').textContent=fmt(pop.count)+' somas · 1.973 mm';
  id=nearest(0,pad.y+154,0,1)[0];
  across();select(id);
  volume.draw({id,pad,probes,active});
  $('loading').textContent='Building the electrode traces…';
  await nextFrame();
  add(-294,740,45);add(25,1175,0);add(328,1600,-10);
  chooseProbe(probes[1]);
  signals.advance(2010);
  $('loading').hidden=true;
  $('id').max=pop.count-1;
  $('pause').onclick=()=>{
    paused=!paused;
    if(!paused && priorSweep) {$('window').value=priorSweep;priorSweep=null;}
    $('pause').textContent=paused?'Resume':'Pause';
  };
  $('window').onchange=()=>{priorSweep=null;};
  function inspect(factor=5) {
    if(!$('slice').selectedIndex) {$('slice').value='60';volume.setSlice(60);}
    volume.inspect(factor);
  }
  $('minus').onclick=()=>volume.magnify(1/1.5);
  $('plus').onclick=()=>volume.magnify(1.5);
  $('center').onclick=()=>inspect();
  $('home').onclick=()=>{volume.reset();volume.setSlice(0);$('slice').value='0';};
  $('slice').onchange=()=>{volume.setSlice(+$('slice').value);if(+$('slice').value)volume.inspect(3);else volume.reset();};
  $('locate').onclick=()=>{select(value('id'));inspect();};
  $('id').onchange=()=>select(value('id'));
  $('next').onclick=()=>select((id+1)%pop.count);
  $('neighbors').onclick=()=>{ids=nearest(pop.x[id],pop.y[id],pop.z[id],32);inspect(6);};
  $('layers').onclick=()=>{across();$('home').click();};
  $('probes').onchange=()=>chooseProbe(probes.find(p=>p.number===+$('probes').value));
  $('threshold').oninput=()=>{active.threshold=+$('threshold').value;$('threshold-value').textContent=active.threshold+' µV';};
  $('add').onclick=()=>{
    const coords=beside();
    while(probes.some(p=>p.x===coords[0]&&p.y===coords[1]&&p.z===coords[2]))
      coords[2]+=pop.z[id]>0?-25:25;
    add(...coords);
  };
  $('remove').onclick=()=>{signals.detach(active);chooseProbe(probes[0]);};
  for (const k of ['x','y','z'])$(k).onchange=moveRecording;
  $('place').onclick=()=>{
    const xyz=beside();
    ['x','y','z'].forEach((k,j)=>$(k).value=xyz[j]);moveRecording();
  };
  $('csv').onclick=()=>{
    const traces=probes.map(p=>signals.read(p,+$('window').value));
    const unit=signals.contribution(active,id,+$('window').value);
    const rows=['time_ms,'+probes.map(p=>'E'+p.number+'_uV').join(',')+(unit?',E'+active.number+'_soma_'+id+'_uV':'')];
    for(let j=0;j<traces[0].samples.length;j++)
      rows.push([(traces[0].startMs+j/samplesPerMs).toFixed(4),...traces.map(t=>Number.isFinite(t.samples[j])?t.samples[j]:''),...(unit?[Number.isFinite(unit[j])?unit[j]:'']:[])].join(','));
    download('cortical-recording.csv',rows.join('\n'),'text/csv');
  };
  $('move').onclick=()=>{
    Object.assign(pad,{x:Math.round(pop.x[id]),y:Math.max(0,Math.round(pop.y[id])-154),z:Math.round(pop.z[id])});
    $('domain').checked=true;refresh();volume.inspect(3);
  };
  for (const k of ['ua','phase','gap'])$(k).onchange=refresh;
  let revision=0;
  $('atlas').onchange=async()=>{
    const which=$('atlas').value, token=++revision;
    atlas=null;
    if(!which){$('model').textContent='Population only.';volume.reset();return;}
    $('model').textContent='Loading Allen '+which+'…';
    try{
      const [{loadActiveModel},{makeActiveMorphology}]=await Promise.all([import('../cortex/browser-models.js'),import('../cortex/active-morphology.js')]);
      const modelId='allen-human-'+which+'/1';
      await loadActiveModel(modelId,40);
      if(token!==revision)return;
      atlas=makeActiveMorphology({neuron:{modelId,segmentLengthUm:40,rotationDeg:[0,0,0],somaUm:[0,0,0]}});
      $('model').textContent='Allen '+atlas.specimenId+' · '+atlas.membraneCompartments+' compartments. Human overlay only. The rat cell keeps its own activity.';
      volume.setSlice(60);$('slice').value='60';volume.inspect(which==='601927090'?5.5:1.8);dirty=true;
    } catch(e) {if(token===revision)$('model').textContent=e.message;}
  };

  let base=0;
  for (const [k,layer] of LAYERS.entries()) {
    let rate=0;const n=pop.counts[k];
    for(let j=base;j<base+n;j++) rate+=pop.rate[j];
    const row=document.createElement('tr');
    row.innerHTML='<td><button style="--mark:'+pigments[k]+'">'+layer.name+'</button></td>'+
      '<td>'+layer.top+'–'+layer.bottom+'</td><td>'+fmt(n)+'</td><td>'+fmt(layer.density)+'</td><td>'+(rate/n).toFixed(2)+'</td>';
    const candidate=base+Math.floor(n/2);
    row.querySelector('button').onclick=()=>{select(candidate);inspect(4);$('center').scrollIntoView({block:'center'});};
    $('profile').appendChild(row);base+=n;
  }
  function fire() {
    if(worker||!field)return;
    const cells=localCells(pop,pad), settings=pulse();
    $('fire').disabled=$('pulse').disabled=true;
    $('run').textContent=$('finding').textContent='Checking '+fmt(cells.length)+' nearby somas…';
    const finish=msg=>{
      worker?.terminate();worker=null;
      $('fire').disabled=$('pulse').disabled=false;
      $('run').textContent=$('finding').textContent=msg;
    };
    try {
      const task=new Worker(new URL('./pulse-worker.js',import.meta.url),{type:'module'});
      worker=task;
      task.onerror=e=>{if(task===worker)finish(e.message||'Unable to start the pulse solver.');};
      task.onmessage=({data})=>{
        if(task!==worker)return;
        if(data.error){finish(data.error);return;}
        const fired=[],refractory=[];
        onset=pop.time;
        for (const r of data.responses) {
          signals.advance(onset+r.ms);
          if(pop.evoke(r.id,signals.event))fired.push(r);
          else refractory.push(r.id);
        }
        signals.advance(onset+11);
        if($('hold').checked) {
          priorSweep ??= $('window').value;
          $('window').value='20';
          paused=true;$('pause').textContent='Resume';
        }
        dirty=true;
        const target=fired.some(r=>r.id===id)?'fired':refractory.includes(id)?'refractory':
          data.invalid.includes(id)?'voltage excluded':data.ids.includes(id)?'no crossing':'outside supported geometry';
        const off=fired.filter(r=>r.id!==id).length;
        trial={protocol:'laminar-screen/1',seed:pop.seed,onsetMs:onset,pad:{...pad},pulse:settings,
          targetId:id,target,others:off,...data,fired,refractory,
          model:'Isolated reduced cable, 8 ms. A somatic crossing is not a verified action potential.'};
        $('export').disabled=false;
        finish('Reduced model · #'+id+' '+target+' · '+fmt(off)+' other somas fired.');
        $('finding').textContent+=' '+fmt(data.ids.length-data.invalid.length)+' valid, '+fmt(data.excluded)+
          ' geometry exclusions, '+data.invalid.length+' voltage exclusions, '+refractory.length+' refractory.';
      };
      task.postMessage({cells,pulse:settings});
    } catch(e){finish(e.message);}
  }
  $('pulse').onclick=$('fire').onclick=fire;
  $('export').onclick=()=>download('cortical-pulse.json',JSON.stringify(trial),'application/json');
  check=mountVerification($('check'),getScene);
  loadMap($('field'),$('voltage')).then(draw=>{field=draw;refresh();}).catch(e=>{
    $('run').textContent=$('voltage').textContent='Stimulation unavailable. '+e.message;
  });
  const methods=document.getElementById('laminar-methods');
  function showMethods(){if(location.hash==='#laminar-methods')methods.open=true;}
  showMethods();window.addEventListener('hashchange',showMethods);
  const mode=new URLSearchParams(location.search).get('mode');
  if(mode==='stim')$('domain').checked=true;
  if(mode==='evoked')$('window').value='100';
  let before=performance.now(),lastDraw=0;
  for(const type of ['click','pointermove','change','input','wheel','keydown','pointerup'])
    document.getElementById('cortical-lab').addEventListener(type,()=>{dirty=true;},{passive:true});
  new ResizeObserver(()=>{dirty=true;}).observe($('scope'));
  function animate(now) {
    if(!document.hidden && (!paused||dirty) && now-lastDraw>=24) {
      dirty=false;
      if(!paused)signals.advance(pop.time+Math.min(100,Math.max(0,now-before))*Number($('speed').value));
      before=now;lastDraw=now;
      const ms=+$('window').value;
      const evoked=pop.time-onset<750?trial?.fired:null;
      volume.draw({id,pad,probes,active,atlas,evoked,showField:$('domain').checked});
      drawScope({ids,id,ms,active,onset,isolate:$('unit').checked});
      $('clock').textContent=(pop.time/1000).toFixed(3)+' s';
      if(paused||frame++%5===0) {
        const {indices}=signals.read(active,ms);
        $('hits').textContent='E'+active.number+' · '+fmt(active.ids.length)+' nearby sources. '+indices.length+' downward crossing'+(indices.length===1?'':'s')+' in '+ms+' ms.';
        if($('unit').checked) {
          const unit=signals.contribution(active,id,ms);
          let peak=0;
          if(unit)for(const v of unit)if(Math.abs(v)>peak)peak=Math.abs(v);
          $('hits').textContent+=unit?' Target peak magnitude '+peak.toFixed(2)+' µV.':' Target outside the recording radius.';
        }
      }
    }
    if(paused)before=now;
    requestAnimationFrame(animate);
  }
  document.addEventListener('visibilitychange',()=>{before=performance.now();});
  requestAnimationFrame(animate);
}
start().catch(error=>{
  $('loading').hidden=false;$('loading').textContent='Unable to start the laboratory. '+error.message;
  console.error(error);
});
