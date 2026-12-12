import {createView} from './view.js';
import {probes,placement,defaultPose} from './geometry.js';
import {patterns} from './patterns.js';
import {cortical,defaults,parseSetup,population,shifted,intersections,designFor,timing} from './selectivity-model.js';
import {drawPlot,fmt,renderRows,summary,titles,detail,cellName,nameOf} from './selectivity-report.js';
import example from './selectivity-example.json' with {type:'json'};

export function mountSelectivity(host){
  const abort=new AbortController(),{signal}=abort;
  const $=sel=>host.querySelector(sel),all=sel=>[...host.querySelectorAll(sel)];
  const el=k=>$('[data-'+k+']'),input=k=>$('[name="'+k+'"]');
  const put=(k,v)=>{el(k).textContent=v;};
  const listen=(node,type,fn)=>node.addEventListener(type,fn,{signal});
  const options=(k,list)=>input(k).replaceChildren(...list.map(([id,name])=>new Option(name,id)));
  const tags=all('.ef-tag'),plot=el('plot');
  let state=parseSetup(location.search),group,view,worker,revision=0,busy=false,ready=false;
  let rows=[],selected,mode='compare',phase=0,exampleMode=false,finished=false;
  const observer=new ResizeObserver(()=>drawPlot(plot,selected));
  observer.observe(plot);

  function project(points,bar){
    const scale=$('.ef-scale');
    scale.style.width=bar.width+'px';scale.textContent=bar.label;
    tags.forEach((tag,i)=>{
      const [x,y]=points[i]??[NaN,NaN];
      tag.hidden=!Number.isFinite(x+y)||(i===1&&state.target<=0);
      if(tag.hidden)return;
      const dx=i===0?-13-tag.offsetWidth:i===2?14:-tag.offsetWidth/2;
      const dy=i===0?10:i===1?12:i===2?-22:-36;
      tag.style.transform='translate('+Math.round(x+dx)+'px,'+Math.round(y+dy)+'px)';
    });
  }
  try{
    view=createView(el('scene'),signal,{project,
      move:pose=>change(pose),pad:site=>change({site}),
      cell:target=>change({target}),
      preview:pose=>{
        for(const k of ['x','y','z'])input(k).value=pose[k];
        put('status','Release to update the field');
      }});
  }catch{put('status','3D requires WebGL 2. Trials and placement controls are available.');}
  const list=cortical.map(c=>[c.id,c.name]);
  options('cell',list);options('other',[['copy','Copy target morphology'],...list]);
  options('device',probes.map(p=>[p.id,p.name]));
  options('pattern',patterns.map(p=>[p.id,p.label]));

  function controls(){
    const probe=probes.find(p=>p.id===state.device);
    if(input('site').dataset.id!==probe.id){
      const sites=probe.sites.map((s,i)=>[i,s.id]);
      options('site',sites);options('ref',[[-1,'Distant'],...sites]);
      input('site').dataset.id=probe.id;
    }
    for(const f of all('[name]'))f.value=String(state[f.name]);
    input('ref').disabled=['switch','split'].includes(state.pattern);
    if(!ready)return;
    const cell=group[0].cell,n=cell.nodes[state.target<0?cell.focus:state.target];
    put('aim','Aim · '+n.kind+' '+(state.target<0?cell.focus:state.target));
    put('specimen',group.length+' cells');
    put('charge',fmt(state.amp*state.phase/1000)+' nC lead');
    el('source').href=cell.info.source;el('other-source').href=group[1].cell.info.source;
    el('device-source').href='/devices/'+probe.model.slug+'/';
    const href=path=>location.protocol==='file:'?'https://buildthesimulation.com'+path:path;
    const passive={...state,drive:Math.min(state.amp,20),neighbor:state.spacing};
    el('passive').href=href('/simulations/crystal-palace/fields/?'+new URLSearchParams(passive));
    el('passive').title='Open this geometry with the passive desk’s standard waveform, one neighbor on +X and a maximum of 20 µA.';
    if(location.protocol!=='file:')history.replaceState(history.state,'','?'+new URLSearchParams(state));
  }

  function preview(reset=false){
    const row=selected, amp=row?.amp??state.amp;
    const id=row?.design.id??state.pattern;
    const shown=row?shifted(state,row.delta):state;
    const placed=placement(shown);
    const design=designFor(state,group,id,row?.delta);
    const p=design.phases[phase]??design.phases[0],cell=group[0].cell;
    const target=state.target<0?cell.focus:state.target;
    const currents=new Map(design.contacts.map((c,i)=>[c.index,p.weights[i]*amp]));
    const sources=design.contacts.flatMap(c=>c.samples.map(s=>({...s,weight:s.weight*currents.get(c.index)*1000})));
    const run={target,population:group,currents,fieldSources:()=>sources};
    const range=view?.update(cell,shown,placed,run,0,reset);
    const mag=state.layer==='field';
    $('.ef-legend').hidden=!view||state.layer==='off';
    $('.ef-legend').classList.toggle('magnitude',mag);
    put('map',mag?'|E|':'Ve');
    put('max',mag?'0 – '+fmt(range)+' V/m':'±'+fmt(range/1000)+' mV');
    const names=[placed.probe.sites[state.site].id,'Aim','Return',...group.map((_,i)=>cellName(i))];
    tags.forEach((t,i)=>t.textContent=names[i]??'');
    put('design',amp?design.label:'Zero-current control');
    put('preview',fmt(amp)+' µA'+(row&&((mode==='jitter'&&amp)||mode==='check')?' · '+nameOf(row,mode):''));
    put('currents',design.contacts.map(c=>c.id+' '+(currents.get(c.index)>0?'+':'')+fmt(currents.get(c.index))+' µA').join('   /   '));
    el('phases').replaceChildren(...design.phases.map((step,i)=>{
      const b=document.createElement('button');
      b.textContent=(i+1)+' · '+step.durationUs+' µs';
      b.style.flexGrow=String(step.durationUs);
      b.setAttribute('aria-pressed',String(i===phase));
      b.onclick=()=>{phase=i;preview();el('phases').children[i].focus({preventScroll:true});};
      return b;
    }));
    put('description',amp?design.description:'Control from the conditioned cell with no applied field.');
    const s=design.surrogate;
    put('surrogate',s&&amp?'Passive screen of '+s.candidates+' allocations. Best nominal difference '+fmt(s.marginMvPerUa)+' mV/µA.':'');
    const overlap=intersections(group,placed);
    put('conflict',overlap.length?'Possible probe intersection with '+overlap.map(cellName).join(', ')+'. Reposition before interpreting results.':'');
    const d=Math.hypot(...cell.nodes[target].centerUm.map((v,k)=>v-placed.site.center[k]));
    put('distance',fmt(d)+' µm to aim');
    if(view)put('status','');
  }

  function report(refresh=true,reset=false){
    put('results',!rows.length&&!busy?'Trial record':(exampleMode?'Example · ':'')+titles[mode]);
    put('summary',finished?summary(rows,mode):rows.length?'Partial results. Wait for the full run before comparing trials.':'');
    el('empty').hidden=!!rows.length;
    el('export').disabled=!rows.length||busy;
    renderRows(el('rows'),rows,mode,selected,row=>{
      selected=row;phase=0;report();
      const bounds=el('plot').getBoundingClientRect();
      if(bounds.top<0||bounds.bottom>innerHeight)el('plot').scrollIntoView({block:'center'});
    });
    detail(host,selected,group);
    drawPlot(plot,selected);
    if(refresh)preview(reset);
  }
  function buttons(){
    for(const b of all('[data-run]'))b.disabled=busy||!ready;
    el('cancel').hidden=!busy;
    el('export').disabled=busy||!rows.length;
  }
  function stop(message){
    worker?.terminate();worker=null;busy=false;
    buttons();
    if(message)put('progress',message);
  }
  function resetRecord(){
    if(busy)stop();
    selected=null;rows=[];exampleMode=false;finished=false;phase=0;
    put('progress','Ready · Drive sets the sweep ceiling.');
  }

  async function change(patch,reset=false,replay=false){
    if(patch.device&&patch.device!==state.device&&!replay)
      Object.assign(patch,defaultPose(probes.find(p=>p.id===patch.device)));
    if(patch.cell&&!replay)patch.target=-1;
    const next=parseSetup(new URLSearchParams({...state,...patch}));
    const viewOnly=ready&&!replay&&Object.keys(patch).every(k=>['slice','layer'].includes(k));
    const reload=!ready||['cell','other','spacing','angle','count'].some(k=>state[k]!==next[k]);
    state=next;
    if(viewOnly){controls();preview();return;}
    resetRecord();
    const token=++revision;
    try{
      if(reload){
        ready=false;buttons();controls();
        put('status','Loading cortical models…');
        put('progress','Loading cells…');
        el('rows').replaceChildren();el('cells').replaceChildren();put('summary','');
        if(group){detail(host,null,group);drawPlot(plot,null);}
        const loaded=await population(state);
        if(token!==revision||signal.aborted)return;
        group=loaded;
      }
      ready=true;
      if(!group[0].cell.nodes[state.target]?.areaUm2)state.target=-1;
      if(replay){
        mode='compare';exampleMode=true;rows=example.rows;selected=rows[1];finished=true;
        put('progress','Saved simulation · Select a trial below.');
      }else put('progress','Ready · Drive sets the sweep ceiling.');
      if(!view)put('status','3D requires WebGL 2. Trials and placement controls are available.');
      controls();buttons();report(true,reset||reload);
    }catch(e){
      if(token!==revision)return;
      ready=false;buttons();
      put('status',e.message);put('progress','Could not load this setup. Choose a different specimen or reload the example.');
    }
  }

  function start(kind){
    if(busy||!ready)return;
    resetRecord();busy=true;mode=kind;
    buttons();report();
    put('progress','Preparing fitted cells…');
    const max={single:2,compare:6,jitter:8,sweep:17,check:4}[mode];
    try{
      worker??=new Worker(new URL('./selectivity-worker.js',import.meta.url),{type:'module'});
      const live=worker;
      live.onerror=e=>{if(live===worker)stop(e.message||'Worker could not load. Try reloading this page.');};
      live.onmessage=({data})=>{
        if(live!==worker||!busy)return;
        if(data.error){stop(data.error);return;}
        if(data.conditioning){
          put('progress',data.conditioning+' · '+data.dtMs*1000+' µs · Conditioning '+Math.round(data.f*100)+'%');
        }else if(data.row){
          rows.push(data.row);
          const follow=!selected||!selected.amp;
          if(follow)selected=data.row;
          put('progress',rows.length+(kind==='sweep'?' of up to ':' / ')+max+' trials complete');
          report(follow);
        }else if(data.done){
          busy=false;finished=true;buttons();report(false);
          put('progress','Complete · '+rows.length+' trials including control. Inspect results below.');
        }
      };
      live.postMessage({state,mode});
    }catch(e){stop(e.message);}
  }

  const axon=()=>group[0].cell.nodes.findIndex(n=>n.kind==='axon'&&n.areaUm2>0);
  for(const f of all('[name]'))listen(f,'change',()=>{
    const v=f.type==='number'?Math.max(+f.min,Math.min(+f.max,f.value===''?state[f.name]:+f.value)):f.value;
    change({[f.name]:v},f.name==='device');
  });
  for(const b of all('[data-run]'))listen(b,'click',()=>start(b.dataset.run));
  for(const b of all('[data-focus]'))listen(b,'click',()=>view?.focus(b.dataset.focus));
  listen(el('soma'),'click',()=>change({target:-1}));
  listen(el('axon'),'click',()=>{if(ready)change({target:axon()});});
  listen(el('cancel'),'click',()=>stop('Canceled · Partial trials retained.'));
  listen(el('reset'),'click',()=>change({...example.state},true,true));
  for(const b of all('[data-idea]'))listen(b,'click',()=>{
    if(!ready)return;
    const ideas={close:{count:2,spacing:80,other:'copy'},steer:{pattern:'steer',target:axon()},switch:{pattern:'switch'}};
    change(ideas[b.dataset.idea],true);
    host.scrollIntoView();
  });
  listen(el('export'),'click',()=>{
    const payload={format:'palace-selectivity-v1',mode,finished,example:exampleMode,state,
      timing:{...timing,dtMs:state.dt,sampleMs:exampleMode ? .05 : timing.sampleMs},
      population:group.map(p=>({id:p.cell.info.id,source:p.cell.info.source,offsetUm:p.offset})),
      summary:finished?summary(rows,mode):'Incomplete run',rows};
    const json=JSON.stringify(payload,(_,v)=>ArrayBuffer.isView(v)?Array.from(v):v);
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));
    a.download='selectivity-'+state.cell+'-'+mode+'.json';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  });
  listen(window,'pagehide',e=>{
    if(!e.persisted){abort.abort();observer.disconnect();worker?.terminate();}
  });
  const match=Object.entries(example.state).every(([k,v])=>state[k]===v);
  change({},true,match);
}
