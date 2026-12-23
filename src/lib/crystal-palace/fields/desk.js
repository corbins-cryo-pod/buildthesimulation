import {notebook} from './notebook.js';
import {loadCell} from './cells.js';
import {defaultPose,placement,probes,intersectsDevice} from './geometry.js';
import {simulate,fieldAt,frames,dt} from './solve.js';
import {createView} from './view.js';
import {lengthLabel} from '../anatomy/catalog.js';
import {patterns} from './patterns.js';
import {cortical,arrangePopulation} from './selectivity-model.js';
import {fmt,cellName} from './selectivity-report.js';
import {drawTrace,exportTrace,time} from './passive-report.js';
import {createVerification} from './verification/view.js';
import {createTrials} from './selectivity.js';
import {activeSetup,passiveSetup,experimentQuery,readExperiment,updateExperiment,
  supportsTrials,passiveLimit,trialKey} from './experiment.js';
import example from './selectivity-example.json' with {type:'json'};

const clip=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
const cellOptions=list=>list.map(s=>[s.id,s.name]);

export function mountFields(host,session={}){
  const abort=new AbortController(),{signal}=abort;
  const $=sel=>host.querySelector(sel),all=sel=>[...host.querySelectorAll(sel)];
  const el=k=>$('[data-'+k+']'),input=k=>$('[name="'+k+'"]');
  const put=(k,v)=>{el(k).textContent=v;};
  const listen=(node,type,fn)=>node.addEventListener(type,fn,{signal});
  const options=(k,list)=>input(k).replaceChildren(...list.map(([id,name])=>new Option(name,id)));
  const tags=all('.ef-tag'),plot=el('plot');
  const defaults=readExperiment('');
  const landing=![...new URLSearchParams(location.search).keys()].some(k=>
    Object.hasOwn(defaults,k)||k==='anatomy'||k==='drive');
  let state=session.initial??readExperiment(landing?'mode=selectivity':location.search),cell,neighbor,placed,view,active=false;
  let visible=true, observing=false, replay, index=0, tip=null;
  function paint(){
    if(!view||!visible||observing)return;
    view.sample(replay?.cells,index,tip);
    el('active-key').hidden=!replay;
  }
  const events={
    onBusy:session.onBusy,onPlaying:session.onPlaying,
    onResult(value,trial){
      replay=value;
      index=+el('cursor').value-1;
      session.onResult?.(value,index,trial);
    },
    onFrame(value){replay=value;index=+el('cursor').value-1;paint();if(value)session.onFrame?.(index);},
    onTime(t){index=Math.max(0,Math.round(t/.025)-1);paint();session.onFrame?.(index);}
  };
  let passiveKey,run,other,frame,animation,generation=0,task=0,saveTime=0;
  const createWorker=()=>new Worker(new URL('./selectivity-worker.js',import.meta.url),{type:'module'});
  const book=notebook({el,listen,put,
    restore:(setup,choice)=>{
      if(['full','placement','pulse'].includes(choice))study=choice;
      human=false;
      apply({...setup},true,false,{imported:true});
    },
    redraw:()=>{if(active)trials.signals();},
    report:()=>({state,study,evidence:active?el('evidence').textContent:null,
      ...(active?trials.report():{trace:run.trace,neighbor:other?.trace,dtMs:dt})})
  });
  const trials=createTrials({host,signal,el,put,all,listen,render,createWorker,book,session:events,
    adopt:async patch=>{await change(patch);trials.start('single');}
  });
  const requested=new URLSearchParams(location.search).get('study');
  let study=['pulse','placement','full'].includes(requested)?requested:'full';
  const studies=host.parentElement.querySelector('[data-verification]');
  const placementPanel=studies.querySelector('[data-phase1]'),humanPanel=studies.querySelector('[data-phase2]');
  const stages=studies.querySelectorAll('[data-stage]');
  let human=state.mode==='verification'&&new URLSearchParams(location.search).get('stage')==='2';
  let humanStudy,placementStarted=false;
  const verification=createVerification(placementPanel,{
    signal,createWorker,restore,
    edit:()=>host.scrollIntoView(),
    review(result,...args){
      const s=result?.summary;
      put('reliability',s?s.targetOnly+' / '+s.positions+' target only · '+
        (s.agreement===null?'Refinement untested':s.agreement?'Refinement passed':'Refinement failed'):'No checks for this setup');
      trials.inspect(result,...args);
    },
    update({study:choice}){
      study=choice;
      save();
      return activeSetup(state);
    }
  });
  // Keep both panels mounted. Switching studies preserves the selected trial,
  // running solver, donor, comparison and locally loaded confirmation plan.
  function displayStudy(second,options){
    session.onStage?.(second);
    human=second;
    for(const button of stages)button.setAttribute('aria-pressed',String((button.dataset.stage==='2')===human));
    humanPanel.hidden=!human;
    placementPanel.hidden=human;
    if(human){
      const anchor=location.hash;
      humanStudy??=import('./verification/phase-two.js').then(({mount})=>mount(humanPanel));
      humanStudy.then(()=>{
        if(!studies.hidden&&human&&anchor&&location.hash===anchor)
          humanPanel.querySelectorAll('[id]').forEach(node=>{if('#'+node.id===anchor)node.scrollIntoView();});
      }).catch(()=>{
        humanPanel.querySelector('[data-load]').textContent='Unable to load the human study. Reload the page to retry.';
      });
    }else if(!placementStarted||options){
      placementStarted=true;
      verification.show(activeSetup(state),study,options);
    }
    save();
  }
  for(const button of stages)listen(button,'click',()=>{
    const second=button.dataset.stage==='2';
    if(second!==human)displayStudy(second);
  });
  function restore(record){
    const params=new URLSearchParams({mode:'verification',...record?.setup});
    study=record?.inputs.study??'full';
    if(record){
      params.set('amp',record.inputs.ampUa);
      params.set('sigma',record.inputs.sigmaSm);
    }
    human=false;
    apply(readExperiment(params),true,false,{imported:!!record,reset:!record,scroll:true});
  }
  function inspect(second,patch={}){
    human=second;
    apply(updateExperiment(state,{...patch,mode:'verification'}),false,false,{scroll:true});
  }

  function project(points,bar){
    const scale=$('.ef-scale');
    scale.style.width=bar.width+'px';scale.textContent=bar.label;
    tags.forEach((tag,i)=>{
      const [x,y]=points[i]??[NaN,NaN];
      tag.hidden=!Number.isFinite(x+y)||!tag.textContent;
      if(tag.hidden)return;
      const dx=i===0?-13-tag.offsetWidth:i===2?14:-tag.offsetWidth/2;
      const dy=i===0?10:i===1?12:i===2?-22:-36;
      tag.style.transform='translate('+Math.round(x+dx)+'px,'+Math.round(y+dy)+'px)';
    });
  }
  try{
    view=createView(el('scene'),signal,{project,inspect:i=>trials.focus(i),
      move:pose=>change(pose),pad:site=>change({site}),cell:target=>{if(!active||!session.pick?.(target))change({target});},
      preview:pose=>{
        for(const k of ['x','y','z'])input(k).value=pose[k];
        put('status','Release to update the field');
      }});
  }catch{put('status','WebGL 2 unavailable. Traces and controls are active.');}

  // The same camera, markers and scale serve a time sample or a trial phase.
  function render(shown,pose,result,index,reset){
    const {layer}=shown,mag=layer==='field',stim=shown.mode==='stim';
    const max=view?.update(cell,shown,pose,result,index,reset)??0;
    const node=cell.nodes[result.target];
    const distance=Math.hypot(...node.centerUm.map((v,k)=>v-pose.site.center[k]));
    const label=distance===0?'0 µm':lengthLabel(distance);
    put('distance',label+' to target');put('separation',label);
    const names=[pose.probe.sites[pose.site.index].id,
      active?(result.target===cell.focus?'':'Aim'):node.kind+' '+result.target,
      pose.ref?(stim?'Return':'Reference'):'',
      ...(result.population??[]).map((_,i)=>cellName(i))];
    tags.forEach((t,i)=>t.textContent=names[i]??'');
    $('.ef-legend').hidden=!view||layer==='off';
    $('.ef-legend').classList.toggle('magnitude',mag);
    put('map',layer==='membrane'?'ΔVm':mag?'|E|':'Ve');
    put('max',layer==='membrane'?'±'+fmt(max)+' mV':mag?'0 – '+fmt(max)+' V/m':
      '±'+fmt(max/(stim?1000:1))+(stim?' mV':' µV'));
    if(view)put('status','');
  }

  options('other',[['copy','Copy target morphology'],...cellOptions(cortical)]);
  options('device',probes.map(p=>[p.id,p.name]));
  options('pattern',patterns.map(p=>[p.id,p.label]));
  // The archived current-clamp study tests transfer of one particular fit.
  // A matching donor ID alone does not mean that donor's fit was tested.
  function evidence(){
    const text=state.cell==='601927090'?'Source fit · six donor comparisons':
      'Reference fit only · no validation of this fit';
    put('evidence',text);
    studies.querySelector('[data-context]').textContent='Target '+state.cell+' · '+text+
      '. Current clamp does not validate electrode placement, recording amplitude or stimulation thresholds.';
  }
  function controls(setup){
    const {probe}=placed,record=state.mode==='record';
    const supported=supportsTrials(state.cell);
    for(const item of all('[data-active]'))item.hidden=!active;
    for(const item of all('[data-passive]'))item.hidden=active;
    host.classList.toggle('is-active',active);
    el('unavailable').hidden=supported;
    evidence();
    if(input('site').dataset.id!==probe.id){
      const sites=probe.sites.map((s,i)=>[i,s.id]);
      options('site',sites);options('ref',[[-1,'Distant'],...sites]);
      input('site').dataset.id=probe.id;
    }
    for(const opt of input('ref').options)opt.disabled=Number(opt.value)===state.site;
    input('ref').disabled=active&&['switch','split'].includes(state.pattern);
    if(![...input('neighbor').options].some(o=>Number(o.value)===state.neighbor))
      input('neighbor').add(new Option(state.neighbor+' µm',state.neighbor));
    input('layer').querySelector('[value="membrane"]').disabled=active;
    for(const f of all('aside [name]'))f.value=state[f.name];
    input('layer').value=setup.layer;
    Object.assign(input('amp'),{min:active ? .01 : 0,max:active?100:passiveLimit,value:active?setup.amp:setup.drive});
    for(const k of ['amp','phase','input'])input(k).parentElement.hidden=k==='input'?!record:record;
    const target=state.target<0?cell.focus:state.target;
    put('aim','Aim · '+cell.nodes[target].kind+' '+target);
    put('soma',active?'Soma':'Reset target');
    put('specimen',active?(state.count+1)+' active cells':'Passive model');
    put('return',record?'Reference':'Return');
    put('experiment','03   '+(active?'Pulse design':record?'Inward current':'Biphasic pulse'));
    put('charge',record?'':fmt((active?setup.amp:setup.drive)*state.phase/1000)+' nC lead');
    put('dim',probe.sites.length.toLocaleString('en-US')+' sites · '+(probe.circle?'Ø ':'')+
      fmt(probe.size)+' µm '+(probe.circle?'disk':'square')+' · Anchor '+probe.sites[probe.anchor].id);
    put('tip',active?(state.amp<.01?'Active trials use a minimum drive of 0.01 µA. The lower passive drive is saved.':
      'Test the target soma and its neighbors. The aim guides the steered return.'):
      record?'Pick a branch to place the current source. Pick a pad to record.':
      'The passive pulse uses the selected return and a negative first phase.'+
      (state.amp>passiveLimit?' Passive drive is limited to 20 µA. Selectivity retains '+fmt(state.amp)+' µA.':''));
    put('cell-note',cell.info.note);put('device-note',probe.model.notes);
    for(const link of all('[data-cell-source]'))link.href=cell.info.source;
    for(const link of all('[data-device-source]'))link.href='/devices/'+probe.model.slug+'/';
    el('atlas').href='/simulations/crystal-palace/anatomy/?anatomy='+cell.info.tissue;
    if(active)el('other-source').href=neighbor.info.source;
    plot.setAttribute('aria-label',active?'Applied current, extracellular potential, soma voltages and evoked differential recording over twelve milliseconds.':
      'Time response over three milliseconds. Use the time slider to inspect a sample.');
  }

  function save(scrubbing=false){
    if(!visible)return;
    clearTimeout(saveTime);
    if(!active)el('room').href='/simulations/crystal-palace/?experiment=fields&'+new URLSearchParams(passiveSetup(state));
    if(location.protocol==='file:')return;
    const write=()=>{
      if(!visible)return;
      const params=experimentQuery(state);
      if(study!=='full')params.set('study',study);
      if(state.mode==='verification'){
        if(human)params.set('stage','2');
        for(const [key,value] of new URLSearchParams(location.search))
          if(!params.has(key)&&!['stage','study','anatomy'].includes(key))params.append(key,value);
      }
      let hash=location.hash;
      if(hash==='#protocol'&&(state.mode!=='verification'||human))hash='';
      if(['#donors','#numerical','#sodium','#confirmation'].includes(hash)&&!params.has('stage'))hash='';
      history.replaceState(history.state,'','/cortex/?'+params+hash);
    };
    if(scrubbing)saveTime=setTimeout(write,160);
    else write();
  }
  function showFrame(reset=false){
    frame=state.frame<0?run.peak:state.frame;
    const stim=state.mode==='stim';
    render(passiveSetup(state),placed,run,frame,reset);
    const point=stim?cell.nodes[run.target].centerUm:placed.site.center;
    const [,x,y,z]=fieldAt(point,run.fieldSources(frame),state.sigma);
    put('field',fmt(Math.hypot(x,y,z))+' V/m');
    put('reading',fmt(run.trace[frame])+(stim?' mV':' µV'));
    input('frame').value=frame;
    put('time',time(frame)+' ms');
    drawTrace(plot,run,other,frame);
    session.onFrame?.(frame);
  }
  function passive(setup,reset){
    const stim=setup.mode==='stim';
    const {layer,slice,frame:sample,...physics}=setup;
    const key=JSON.stringify(physics);
    if(!run||passiveKey!==key){
      run=simulate(cell,placed,setup);
      other=setup.neighbor?simulate(cell,placed,setup,setup.neighbor):null;
      passiveKey=key;
    }
    put('field-title',stim?'Field at target':'Field at pad center');
    put('metric',stim?'Membrane ΔV':'Contact voltage');
    put('trace',stim?'Membrane change · mV':'Recording · µV');
    const unit=stim?' mV':' µV';
    put('peak','Peak '+fmt(run.trace[run.peak])+unit+(other?'  /  Neighbor '+fmt(other.trace[other.peak])+unit:''));
    const hits=[intersectsDevice(cell,placed)&&'cell',other&&intersectsDevice(cell,placed,setup.neighbor)&&'neighbor'].filter(Boolean);
    put('conflict',hits.length?'Possible overlap with '+hits.join(' and ')+'. Adjust placement before interpreting the trace.':'');
    put('caption',(stim?'Gold marks the driven pad. Mint marks the membrane sample.':'Mint marks the inward current source. Gold marks the sensing pad.')+
      (other?' Violet shows an independent trial on a translated copy.':'')+(state.layer==='membrane'?' Blue shows negative membrane changes and orange shows positive changes.':state.layer==='off'?'':' Arrows show the XY field direction.')+' Colors rescale at each time point. Passive model only.');
    session.onPassive?.(run,setup,dt);
    showFrame(reset);
  }

  async function apply(next,reset=false,replay=false,options={}){
    pause();
    const job=++generation;
    session.loading?.(true);
    if(!options.imported)put('notice','');
    const isActive=next.mode==='selectivity'||next.mode==='verification';
    const otherId=isActive&&next.other!=='copy'?next.other:next.cell;
    const resolve=id=>[cell,neighbor].find(c=>c?.info.id===id)??loadCell(id);
    try{
      if(cell?.info.id!==next.cell||isActive&&neighbor?.info.id!==otherId)put('status','Loading neurons…');
      const primary=resolve(next.cell);
      const loaded=await Promise.all([primary,otherId===next.cell?primary:resolve(otherId)]);
      if(job!==generation||signal.aborted)return;
      cancelAnimationFrame(task);task=0;
      [cell,neighbor]=loaded;
      if(!cell.nodes[next.target]?.areaUm2)next.target=-1;
      const changed=!placed||replay||options.imported||options.reset||trialKey(state)!==trialKey(next);
      if(changed||!isActive){
        verification.leave();
        placementStarted=false;
        put('reliability','No checks for this setup');
      }
      if(changed)trials.reset();
      else if(active&&!isActive)trials.leave();
      studies.hidden=next.mode!=='verification';
      if(studies.hidden)human=false;
      state=next;active=isActive;
      const setup=active?activeSetup(state):passiveSetup(state);
      placed=placement(setup);
      controls(setup);
      const group=active?arrangePopulation(setup,cell,neighbor):null;
      session.onState?.({...state},group);
      if(active){
        run=other=null;
        put('trace','Somatic voltage · mV');
        trials.show(setup,group,reset,replay?example:null);
        if(observing)trials.observe();
        if(!studies.hidden){
          displayStudy(human,options.imported||options.reset?options:undefined);
          if(options.scroll)studies.scrollIntoView({block:'start'});
        }
      }else{
        events.onResult(null);
        el('active-key').hidden=true;
        el('overlay').hidden=true;
        passive(setup,reset);
        put('kind','Passive');
        const stim=state.mode==='stim';
        book.update({state:{...state},metrics:[state.cell,stim?setup.drive+' µA':setup.input+' nA','Passive','—',
          fmt(run.trace[run.peak])+(stim?' mV':' µV'),'—']});
      }
      if(!view)put('status','WebGL 2 unavailable. Traces and controls are active.');
      save();
    }catch(error){
      if(job!==generation||signal.aborted)return;
      console.warn('Neural laboratory',error);
      put('status','Could not open this setup. Choose another neuron or reload.');
      if(placed)controls(active?activeSetup(state):passiveSetup(state));
      session.onError?.(error.message);
    }finally{if(job===generation&&!signal.aborted)session.loading?.(false);}
  }
  function change(patch,reset=false){
    return apply(updateExperiment(state,patch),reset);
  }
  const axon=()=>cell.nodes.findIndex(n=>n.kind==='axon'&&n.areaUm2>0);
  for(const f of all('aside [name]'))listen(f,'change',()=>{
    if(f.value===''||!f.checkValidity()){
      f.reportValidity();
      f.value=f.name==='amp'?(active?activeSetup(state).amp:passiveSetup(state).drive):state[f.name];
      return;
    }
    const value=f.type==='number'||f.name==='neighbor'?Number(f.value):f.value;
    change({[f.name]:value},['device','spacing','angle','other'].includes(f.name));
  });
  for(const b of all('[data-focus]'))listen(b,'click',()=>view?.focus(b.dataset.focus));
  for(const b of all('[data-inspect]'))listen(b,'click',()=>inspect(b.dataset.inspect==='2'));
  listen(el('baseline'),'click',event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();restore();
  });
  listen(el('verify'),'click',()=>inspect(false,trials.selectedPulse()));
  for(const b of all('[data-example]'))listen(b,'click',()=>{
    const saved={...example.state,mode:'selectivity',neighbor:example.state.spacing};
    apply(readExperiment(experimentQuery(saved)),true,true);
  });
  listen(el('optimize-setup'),'click',()=>session.onOptimize?.());
  for(const b of all('[data-idea]'))listen(b,'click',()=>{
    const ideas={close:{count:2,spacing:80,other:'copy'},steer:{pattern:'steer',target:axon()},switch:{pattern:'switch'}};
    change(ideas[b.dataset.idea],true);
    host.scrollIntoView();
  });
  listen(el('soma'),'click',()=>change(active?{target:-1}:{target:-1,slice:0},!active));
  listen(el('axon'),'click',()=>change({target:axon()}));
  listen(el('reset'),'click',()=>{if(placed)change({...defaultPose(placed.probe),slice:0,target:-1,frame:-1},true);});
  listen(el('center'),'click',()=>{
    if(!placed)return;
    const p=cell.nodes[state.target<0?cell.focus:state.target].centerUm;
    const delta=p.map((x,j)=>x-placed.site.center[j]);
    const [x,y,z]=[state.x+delta[0],state.y+delta[1],state.z+delta[2]+defaultPose(placed.probe).z]
      .map(x=>clip(Math.round(x),-40000,40000));
    change({x,y,z,slice:Math.round(p[2])},true);
  });
  function pause(){
    if(!animation)return;
    cancelAnimationFrame(animation);
    animation=null;
    session.onPlaying?.(false);
    save(true);
  }
  function play(){
    if(active)return el('play').click();
    if(animation)return pause();
    const from=frame===frames-1?0:frame;
    const start=performance.now();
    const tick=now=>{
      const next=Math.min(frames-1,from+Math.floor((now-start)/20));
      if(next!==frame){state.frame=next;showFrame();}
      if(next===frames-1)pause();
      else animation=requestAnimationFrame(tick);
    };
    session.onPlaying?.(true);
    animation=requestAnimationFrame(tick);
  }
  function scrub(i){
    pause();
    if(active||!run)return;
    state.frame=i;
    if(!task)task=requestAnimationFrame(()=>{task=0;showFrame();save(true);});
  }
  listen(input('frame'),'input',e=>scrub(Number(e.target.value)));
  listen(el('peak-button'),'click',()=>scrub(-1));
  listen(plot,'pointerdown',e=>scrub(clip(Math.round((e.offsetX-52)*(frames-1)/(plot.clientWidth-64)),0,frames-1)));
  listen(el('csv'),'click',()=>{if(run)exportTrace(passiveSetup(state),cell,placed,run,other);});
  const observer=new ResizeObserver(()=>{
    active?trials.draw():drawTrace(plot,run,other,frame);
  });
  observer.observe(plot);
  function dispose(){
    visible=false;pause();generation++;
    abort.abort();observer.disconnect();cancelAnimationFrame(task);clearTimeout(saveTime);
  }
  listen(window,'pagehide',e=>{if(!e.persisted)dispose();});
  apply(state,true,false,{scroll:state.mode==='verification'&&!location.hash}).then(()=>{
    if(visible&&active&&generation===1&&state.mode==='selectivity'&&session.autorun!==false)trials.start('single');
  });
  return {
    dispose,
    change,
    show(next){
      visible=true;
      return apply(next,true);
    },
    hide(){
      visible=false;observing=false;pause();generation++;
      clearTimeout(saveTime);cancelAnimationFrame(task);task=0;
      trials.leave();verification.leave();placementStarted=false;
    },
    run(){if(active)trials.start('single');else scrub(-1);},
    cancel:trials.stop,
    seek(t){if(active)trials.seek(t);else scrub(clip(Math.round(t/dt),0,frames-1));},
    play,
    pause(){if(active)trials.pause();else pause();},
    verify:inspect,
    tip(position){tip=position;paint();},
    monitor(enabled){
      observing=enabled;
      if(!active||!visible)return;
      if(enabled){trials.observe();view?.sample(null,0,tip,true);el('active-key').hidden=true;}
      else trials.resume();
    },
    setFrame(chunk,i,selected,opts){
      if(!observing||!visible)return;
      el('active-key').hidden=!chunk;
      view?.sample(chunk?[chunk]:null,i,opts.electrode,true);
    }
  };
}
