import {activity,assemblies,auditLabels,baselineKey,changes,inventoryCSV,kinds,labels,matches,
  priorityOrder,probeStops,readSnapshot,routeCount,searchTerms,snapshot,stopsCSV} from './records.js';

const repo='corbins-cryo-pod/buildthesimulation';
const git='https://github.com/'+repo;
const types={original:'Original',installed:'Installed'};
const descriptions={native:'The workpiece uses the instrument receiver.',fixture:'Shared or attached workpiece fixture.',
  record:'Review, external work or a fit limitation. No machine cycle.',phase:'Phase workstation',tour:'Camera stop only'};
const eventNames={...labels,added:'New station'};
const format=n=>Number(n).toLocaleString('en-US');
const shortDate=d=>d?new Date(d+'T00:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'}):'This build';
function tag(type,value,cls){
  const el=document.createElement(type);
  if(value!=null)el.textContent=value;
  if(cls)el.className=cls;
  return el;
}
function button(text,act,cls){
  const b=tag('button',text,cls);
  b.type='button';b.addEventListener('click',act);
  return b;
}
function link(title,href,cls){
  const a=tag('a',title,cls);a.href=href;
  if(href.startsWith('https:')){a.rel='noopener noreferrer';a.target='_blank';}
  return a;
}
function field(title,value){
  const row=tag('div',null,'ia-field');row.append(tag('b',title),tag('span',value));return row;
}
function file(name,body,type){
  const url=URL.createObjectURL(new Blob([body],{type})),a=link(name,url);
  a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function itemURL(asset,version){
  if(!version||version.blob===asset.blob)return asset.path.slice(6)+'?v='+asset.blob.slice(0,12);
  return 'https://raw.githubusercontent.com/'+repo+'/'+version.sha+'/'+asset.path;
}
function groupVisits(visits){
  const out=new Map();
  for(const v of visits){
    if(!out.has(v.key))out.set(v.key,[]);
    out.get(v.key).push(v);
  }
  return out;
}
const assemblyNotes={
  hybrid:'The installed chassis carries the phase workbench’s simulated controls and mechanisms. The exercise adds these parts for training.',
  phase:'The station uses its authored workbench assembly during phase routes.',
  installed:'This station has an installed model and no phase workbench.'
};
function targetCounts(a){
  return [['controls','control'],['slots','seat'],['screens','screen'],['objects','item']]
    .map(([key,label])=>a[key]+' '+label+(a[key]===1?'':'s')).join(' · ');
}
function stopCounts(stops){
  const count=kind=>stops.filter(v=>v.kind===kind).length;
  return 'Original receiver '+count('native')+' · Fixture '+count('fixture')+' · Record only '+count('record');
}
function auditLedger(el,items,route,choose,urlState){
  const ledger=el('ledger'),select=el('probe'),steps=el('steps');
  const stops=probeStops(items),groups=groupVisits(stops);
  const sum=key=>format(items.reduce((n,r)=>n+r.audit[key],0));
  const checked=items.filter(r=>r.audit.packageValid===true).length;
  const skipped=items.reduce((n,r)=>n+(r.audit.receivers==null?r.audit.native:0),0);
  const count=assembly=>items.filter(r=>r.definition?.assembly===assembly).length;
  el('overview').textContent=checked+' / '+items.length+' program checks passed · '+stops.length+' Foundry stops · '+stopCounts(stops);
  el('checks').append(field('Assemblies',count('hybrid')+' joined · '+count('phase')+' phase specific · '+count('installed')+' installed only'),
    field('Mesh addresses',sum('bound')+' of '+sum('parts')+' unique'),
    field('Room motion',sum('joints')+' of '+items.reduce((n,r)=>n+r.controls.length,0)+' joints passed travel and restore'),
    field('Phase targets',sum('controls')+' controls · '+sum('slots')+' seats · '+sum('screens')+' screens · '+sum('objects')+' items'),
    field('Bench state',items.filter(({audit:a})=>a.clock&&a.saveRestore&&a.revisionGuard&&a.conflictGuard).length+' of '+items.length+' passed clock, save, revision and conflict checks'),
    field('Receivers',sum('receivers')+' of '+sum('native')+' stops matched model landmarks and seating paths. '+
      (skipped?skipped+' unchecked. ':'')+sum('adapters')+' use an adapter.'),
    field('Record only',sum('handoffs')+' outside or unassigned · '+sum('reviews')+' review · '+sum('incompatible')+' incompatible'));
  const options=(name,labels,kind,match)=>{
    const group=tag('optgroup');group.label=name;
    for(const [key,label] of Object.entries(labels)){
      const n=items.filter(r=>match(r)===key).length;
      const value=kind+'-'+key;
      if(kind==='audit'){
        const b=button(label,()=>choose({show:value,sort:'review'}));
        b.append(tag('b',n));b.disabled=!n;el('priorities').append(b);
      }
      if(n)group.append(new Option(label+' ('+n+')',value));
    }
    el('show').append(group);
  };
  options('Primary finding',auditLabels,'audit',r=>r.audit.status);
  options('Station assembly',assemblies,'assembly',r=>r.definition?.assembly);
  for(const [key,[v]] of groups)select.add(new Option(v.title,key));
  select.value=groups.has(route)?route:groups.has('03')?'03':select.options[0].value;
  function draw(){
    const entries=groups.get(select.value);
    el('breakdown').textContent=entries.length+' stops · '+stopCounts(entries);
    steps.replaceChildren();steps.scrollTop=0;
    for(const v of entries){
      const row=button('',()=>choose({route:v.key,id:v.id}));
      row.append(tag('span',v.stop,'ia-mono'),tag('b',v.id),tag('span',v.task),
        tag('span',kinds[v.kind],'ia-'+v.kind),tag('small',v.mount||v.name));
      steps.append(row);
    }
    el('resume').href=entries[0].href;
  }
  const download=(name,list)=>file('foundry-'+name+'.csv','\uFEFF'+stopsCSV(list),'text/csv;charset=utf-8');
  el('reference').onclick=()=>{
    ledger.open=true;select.value='03';draw();urlState();select.focus({preventScroll:true});
    (window.innerWidth<=1000?select:ledger).scrollIntoView({block:'start'});
  };
  el('steps-csv').onclick=()=>download(select.value,groups.get(select.value));
  el('all-csv').onclick=()=>download('all-stops',stops);
  select.onchange=()=>{draw();urlState();};
  ledger.ontoggle=urlState;draw();ledger.hidden=false;
}
function renderAudit(r,pane,inspect,open){
  const a=r.audit,d=r.definition;
  const verdict=v=>v==null?'Unavailable':v?'Passed':'Failed';
  const hasPhase=Object.keys(r.benches).length>0;
  const title=tag('div',null,'ia-audit-title');
  title.append(tag('h3',auditLabels[a.status],a.status==='error'?'ia-alert':''),
    tag('span',[r.priority,r.evidence&&'Evidence grade '+r.evidence].filter(Boolean).join(' · '),'ia-code'));
  pane.append(title);
  const seats=r.visits.filter(v=>v.receiver);
  if(seats.length){
    const demo=seats.find(v=>v.key==='03')||seats.slice().sort((a,b)=>a.stop-b.stop)[0];
    const card=tag('article',null,'ia-route');
    card.append(tag('div','Phase IX · '+seats.length+' original receiver stops','ia-code'),
      tag('h3',demo.receiver.support),tag('p',demo.receiver.scope),
      link('Open workbench · '+demo.key+' / '+demo.task+' at stop '+demo.stop+' ↗',
        '/simulations/foundry/bench/?probe='+encodeURIComponent(demo.key),'ia-under'),
      tag('p','AUTO runs the route from your saved position. ONE advances a single stop. Local activity shows filed operations on this browser.','ia-note'));
    pane.append(card);
  }
  if(a.findings.length){
    const list=tag('ul',null,'ia-findings');
    for(const line of a.findings)list.append(tag('li',line));
    pane.append(list);
  }
  const actions=tag('div',null,'ia-inline');
  if(hasPhase)actions.append(button('Locate phase controls',()=>inspect('phase',null),'ia-under'));
  if(r.visits.length)actions.append(button('Inspect workflow stops',()=>open('workflows'),'ia-under'));
  actions.append(button('Compare model files',()=>inspect('compare',null),'ia-under'));
  pane.append(actions);
  const pair=tag('div',null,'ia-pair'),station=tag('div',null,'ia-card'),checks=tag('div',null,'ia-card');
  pair.append(station,checks);pane.append(pair);
  station.append(tag('h3',assemblies[d?.assembly]||'Station'));
  if(d)station.append(tag('p',assemblyNotes[d.assembly]));
  station.append(field('Geometry',format(a.bound)+' of '+format(a.parts)+' mesh addresses unique · '+r.installed.materials+' installed materials'),
    field('Phase I–VI',hasPhase?targetCounts(a):'No phase targets'),
    field('Foundry',a.native+a.fixture+a.record?stopCounts(r.visits):'No probe stops'),
    field('Panel',a.commands?a.commands+' mapped probe commands':'No mapped probe commands'));
  if(d?.chassis)station.append(field('Chassis',d.chassis.required.length+' required landmarks · '+verdict(a.chassis)));
  if(a.native)station.append(field('Receivers',a.receivers==null?'Unavailable':a.receivers+' of '+a.native+' matched · '+a.adapters+' with an adapter'));
  checks.append(tag('h3','Build checks'),
    field('Program checks',verdict(a.packageValid)+' · '+a.dispatch+' command '+(a.dispatch===1?'hook':'hooks')),
    field('Geometry','Meshes · '+verdict(a.geometryValid)+' / Room · '+verdict(a.room)+' / Placement · '+verdict(a.placed)),
    field('Motion',r.controls.length?a.joints+' of '+r.controls.length+' joints passed · '+a.grips+' grip viewpoints':'No room joints specified'),
    field('Session','Clock · '+verdict(a.clock)+' / Restore · '+verdict(a.saveRestore)+' / Revision guard · '+verdict(a.revisionGuard)+' / Save conflict · '+verdict(a.conflictGuard)));
  pane.append(tag('p','Checks cover model structure, program identity, control registration and simulated state recovery. Physical accuracy, headset reach and real instrument behavior require separate validation.','ia-note'));
  if(r.simulation)pane.append(field('Original simulator',r.simulation));
  if(r.acceptance)pane.append(field('Proposed acceptance test',r.acceptance));
}
function renderVersions(r,data,pane,inspect){
  const n=Object.keys(r.benches).length;
  const text=tag('p',r.versions+' model file versions · '+n+' phase '+(n===1?'bench':'benches')+' · '+Object.values(r.benches).flat().length+' phase interaction targets · '+r.releases.length+' published previews','ia-note');
  pane.append(text);
  const phases=[...groupVisits(r.visits.filter(v=>v.kind==='phase')).values()];
  if(phases.length)pane.append(button('Inspect the working bench · '+[...new Set(phases.map(g=>g[0].group))].join(', '),()=>inspect('phase',null),'ia-under'));
  const grid=tag('div',null,'ia-pair');pane.append(grid);
  for(const [key,label] of Object.entries(types)){
    const a=r[key],card=tag('div',null,'ia-card');
    card.append(tag('h3',label+' model'),tag('div',a.path.split('/').pop(),'ia-mono'),
      tag('p',format(a.nodes)+' mesh nodes · '+a.materials+' materials · '+format(Math.ceil(a.bytes/1024))+' KiB','ia-note'));
    for(const [i,v] of [...a.history.entries()].reverse()){
      const current=i===a.history.length-1;
      const entry=tag('div',null,'ia-entry');
      entry.append(tag('div','R'+(i+1)+' · '+shortDate(v.date)+(current?' · current':''),'ia-code'),tag('p',v.msg));
      const links=tag('div',null,'ia-inline');
      links.append(button(current?'View 3D':'Compare with current',()=>inspect(key,current?null:v),'ia-under'));
      if(v.sha)links.append(link('Commit '+v.sha.slice(0,7)+' ↗',git+'/commit/'+v.sha));
      links.append(link('File ↗',v.sha?git+'/blob/'+v.sha+'/'+a.path:itemURL(a)));
      entry.append(links);card.append(entry);
    }
    grid.append(card);
  }
  pane.append(tag('h3','Published previews · '+r.releases.length));
  for(const rel of r.releases){
    const entry=tag('div',null,'ia-preview'),meta=data.releases[rel.type];
    entry.append(link(rel.label+' ↗',rel.href),tag('p',rel.scope),link(shortDate(meta.date),git+'/commit/'+meta.sha,'ia-note'));
    pane.append(entry);
  }
  pane.append(tag('p','Versions count distinct Git files at the tracked paths. A file change can include packaging or material edits. Phase benches are built in code and counted separately. Earlier files load from their public GitHub commit on request.','ia-note'));
}
function renderWorkflows(r,pane,route){
  if(!r.visits.length){
    pane.append(tag('p','No phase, probe or tour stop is currently mapped to this station. Use the simulator or open it in the lab above.'));return;
  }
  const counts=tag('div',null,'ia-tally');
  for(const [kind,label] of Object.entries(kinds)){
    const n=r.visits.filter(s=>s.kind===kind).length;
    if(n)counts.append(tag('span',n+' '+label.toLowerCase()+(n>1?' stops':' stop')));
  }
  pane.append(counts,tag('p','Phase and tour links open at the selected stop. A probe link resumes its work order or starts at the first stop.','ia-note'));
  const groups=[...groupVisits(r.visits).values()];
  const chosen=g=>g[0].key===route||g[0].group===route;
  groups.sort((a,b)=>Number(chosen(b))-Number(chosen(a)));
  for(const visits of groups){
    const v=visits[0],card=tag('article',null,'ia-route');
    card.append(tag('div',v.group+' / '+v.key,'ia-code'),tag('h3',v.title));
    for(const s of visits){
      const row=tag('div',null,'ia-stop'),info=tag('div');
      info.append(tag('b',s.task),tag('small',kinds[s.kind]+(s.mount?' · '+s.mount:' · '+descriptions[s.kind]),'ia-'+s.kind));
      if(s.detail)info.append(tag('p',s.detail));
      if(s.receiver){
        const seat=s.receiver;
        info.append(tag('p',seat.envelopeMm.join(' × ')+' mm article envelope (width × depth × height) · '+
          seat.clearanceMm+' mm minimum plan margin on support','ia-note'),
          link('Open focused workbench ↗','/simulations/foundry/bench/?probe='+encodeURIComponent(s.key),'ia-under'));
      }else if(s.restricted)info.append(tag('p','The route disables motion on the original model for this article.','ia-note'));
      row.append(tag('span',s.stop+' / '+s.total,'ia-mono'),info,link(s.group==='Foundry'?'Open route ↗':'Visit stop ↗',s.href));
      card.append(row);
    }
    pane.append(card);
  }
}
function renderActivity(r,pane,status){
  pane.append(tag('p','This browser only. These entries come from retained bench events and saved work orders. Actions without a station ID or a clear match are excluded.','ia-note'));
  if(status.unavailable)pane.append(tag('p','Browser storage is unavailable.'));
  if(status.invalid)pane.append(tag('p','Unreadable saves skipped · '+status.invalid));
  const history=tag('section');
  const load=button('Show previous runs',async()=>{
    load.disabled=true;
    try{
      const {previousRuns}=await import('../instrument-history.js');
      const runs=await previousRuns(r.id);
      if(!history.isConnected)return;
      history.replaceChildren(tag('h3','Previous runs · '+runs.length));
      if(!runs.length)history.append(tag('p','No previous runs saved for this station.','ia-note'));
      for(const run of runs){
        const card=tag('div',null,'ia-entry');
        const title=r.visits.find(v=>v.key===run.route)?.title||run.route||'Instrument bench';
        card.append(tag('strong',[title,run.serial].filter(Boolean).join(' · ')),
          tag('div',new Date(run.at).toLocaleString()+' · '+run.events+(run.events===1?' event':' events'),'ia-code'),
          button('Download run JSON ↓',()=>file('run-'+r.id+'-'+run.at.replace(/[^0-9T-]/g,'')+'.json',
            JSON.stringify(run.snapshot,null,2),'application/json'),'ia-under'));
        history.append(card);
      }
    }catch{
      load.disabled=false;
      history.replaceChildren(load,tag('p','Previous runs are unavailable. Check browser storage and try again.','ia-alert'));
    }
  },'ia-under');
  history.append(load);
  pane.append(history,tag('h3','Current saves'));
  if(!r.events.length)pane.append(tag('p','No current interactions found for this station.'));
  for(const e of r.events){
    const div=tag('div',null,'ia-entry');
    div.append(tag('strong',e.title),tag('div',[e.serial,e.note].filter(Boolean).join(' · '),'ia-code'));
    if(e.lines?.length){
      const d=tag('details'),list=tag('ol');
      d.append(tag('summary',e.count+' inputs'+(e.count>e.lines.length?' · latest 30 shown':'')+' · inspect log'));
      for(const line of e.lines)list.append(tag('li',line));
      d.append(list);div.append(d);
    }
    pane.append(div);
  }
}
function renderFiles(r,pane){
  for(const [key,label] of [['geometry','Original geometry'],['simulation','Simulator scope'],['inputs','Inputs'],['outputs','Outputs']]){
    if(r[key])pane.append(field(label,r[key]));
  }
  if(r.mass)pane.append(field('Lab mass',r.mass.kg+' kg · '+r.mass.note));
  if(r.controls.length)pane.append(field('Movable parts',r.controls.map(c=>c.name+' ('+c.type+')').join(' · ')));
  for(const [group,targets] of Object.entries(r.benches)){
    pane.append(tag('h3',group+' · '+targets.length+' targets'));
    for(const [kind,label] of Object.entries({control:'Controls',slot:'Seats',screen:'Screens',item:'Movable items'})){
      const names=targets.filter(([type])=>type===kind).map(([,name])=>name);
      if(names.length)pane.append(field(label,names.join(' · ')));
    }
  }
  if(r.program.length){
    pane.append(tag('h3','Mapped panel commands'));
    for(const phase of new Set(r.program.map(c=>c[0]))){
      pane.append(field(phase,r.program.filter(c=>c[0]===phase).map(c=>c[1]).join(' → ')));
    }
  }
  for(const [key,label] of Object.entries(types)){
    const a=r[key];
    pane.append(tag('h3',label),field('Source',a.path),field('Uncompressed SHA-256',a.sha256));
    const links=tag('div',null,'ia-inline'),download=link('Download '+a.path.split('.').at(-1).toUpperCase(),itemURL(a));
    download.download=a.path.split('/').pop();
    links.append(download,link('Git history ↗',git+'/commits/main/'+a.path));
    pane.append(links);
  }
  pane.append(field('Room package SHA-256',r.revision));
  if(r.definition?.chassis)pane.append(field('Required chassis parts',r.definition.chassis.required.join(' · ')),
    field('Support height limit',format(1000*r.definition.chassis.limit)+' mm'));
  if(r.definition)pane.append(field('Station assembly',assemblies[r.definition.assembly]),
    field('Bench save key',r.definition.key),field('Station fingerprint',r.tracking.definition));
}

export async function start(root){
  const el=id=>root.querySelector('#ia-'+id);
  const all=sel=>[...root.querySelectorAll(sel)];
  const params=new URL(location.href).searchParams;
  const dialog=el('dialog'),list=el('list'),pane=el('pane'),view=el('view');
  let data,storage,baseline,imported=false,viewer,renderToken=0;
  const viewerModule=import('./viewer.js').catch(()=>null);
  try{
    const reply=await fetch('/simulations/equipment/model-index.json');
    if(!reply.ok)throw Error();
    data=await reply.json();
    if(data.schema!==1||!data.items?.length)throw Error();
  }catch{
    el('loading').replaceChildren('The equipment index could not load. ',button('Retry',()=>location.reload()));
    el('tracking').disabled=true;
    return;
  }
  try{storage=window.localStorage;baseline=readSnapshot(storage.getItem(baselineKey));}catch{}
  const items=data.items,byId=new Map(items.map(r=>[r.id,r]));
  const audited=items.every(r=>r.audit);
  let id=byId.has(params.get('id'))?params.get('id'):'02-01';
  let mode=['original','installed','compare','phase'].includes(params.get('view'))?params.get('view'):params.has('revision')?'original':'installed';
  let tab=['versions','workflows','files','activity'].includes(params.get('tab'))?params.get('tab'):audited?'audit':'versions';
  // During a rolling deployment the previous static index can still be cached.
  root.querySelector('[data-tab="audit"]').hidden=!audited;
  el('sort').querySelector('[value="review"]').disabled=!audited;
  let benchKey=params.get('bench');
  el('overlay').checked=params.get('pair')==='1';
  let archive=null,shown=[],recent,selected,loaded='',wire=false;
  const filters=['q','zone','route','show','sort'];
  for(const r of items)r.terms=searchTerms(r);
  function refreshActivity(){
    recent=activity(items,storage);
    for(const r of items)r.events=recent.indexed.get(r.id);
  }
  refreshActivity();
  function compare(){
    for(const r of items)r.changes=changes(r,baseline);
    const n=items.filter(r=>r.changes.length).length;
    el('tracking').textContent=baseline?'Changes · '+n:'Track changes';
    el('show').querySelector('[value="changed"]').disabled=!baseline;
  }
  compare();
  const visits=items.flatMap(r=>r.visits),routes=groupVisits(visits);
  for(const [n,title] of [[items.length,'Instruments'],[items.reduce((n,r)=>n+r.versions,0),'File versions'],[routes.size,'Routes']]){
    const block=tag('div');block.append(tag('b',n),tag('span',title));el('stats').append(block);
  }
  for(const z of data.zones)el('zone').add(new Option(z.id+' · '+z.name,z.id));
  for(const group of ['Phase I','Phase II','Phase III','Phase IV','Phase V','Phase VI','Foundry','Tour']){
    const g=tag('optgroup');g.label=group;
    g.append(new Option('All · '+group,group));
    for(const [key,[v]] of routes)if(v.group===group)g.append(new Option(v.title,key));
    el('route').append(g);
  }
  el('priority').hidden=!items.some(r=>r.visits.some(v=>v.receiver));
  el('priority').onclick=()=>{
    el('ledger').open=false;
    for(const key of filters)el(key).value=key==='show'?'phase-ix':key==='sort'?'id':'';
    id='04-06';tab='audit';mode='installed';archive=null;
    update(true);browse(true);
  };
  el('reference').hidden=!audited;
  if(audited)auditLedger(el,items,params.get('audit')||params.get('route'),choice=>{
    el('ledger').open=false;
    for(const key of filters)el(key).value=choice[key]||(key==='sort'?'id':'');
    tab=choice.route?'workflows':'audit';mode='installed';archive=null;id=choice.id||'';
    update(true);browse(false);
    el('detail').scrollIntoView({block:'start'});
    el('detail').focus({preventScroll:true});
  },urlState);
  if(audited&&el('probe').value===params.get('audit'))el('ledger').open=true;
  for(const k of filters){
    const field=el(k),p=params.get(k);
    if(p&&(k==='q'||Array.from(field.options).some(o=>!o.disabled&&o.value===p)))field.value=p;
    field.addEventListener(k==='q'?'input':'change',()=>{
      if(k==='route'&&field.value){tab='workflows';benchKey=field.value;}
      if((k==='show'&&/^(audit|assembly)-/.test(field.value))||(k==='sort'&&field.value==='review'))tab='audit';
      if(k==='show'&&field.value==='phase-ix')tab='audit';
      if(k==='show'&&field.value==='activity')tab='activity';
      if(k==='show'&&['native','fixture','record','phase','tour'].includes(field.value))tab='workflows';
      update(true);
    });
  }
  function urlState(){
    const u=new URL(location.href);
    u.search='';
    if(id)u.searchParams.set('id',id);
    if(el('ledger').open)u.searchParams.set('audit',el('probe').value);
    if(mode!=='installed'||archive)u.searchParams.set('view',mode);
    if(tab!=='audit')u.searchParams.set('tab',tab);
    if(archive)u.searchParams.set('revision',archive.sha);
    if(mode==='phase'){
      u.searchParams.set('bench',benchKey);
      if(el('overlay').checked)u.searchParams.set('pair','1');
    }
    for(const k of filters)if(el(k).value&&!(k==='sort'&&el(k).value==='id'))u.searchParams.set(k,el(k).value);
    history.replaceState(null,'',u);
  }
  function reset(){
    for(const k of filters)el(k).value=k==='sort'?'id':'';
    update(true);
  }
  function inspect(key,v){
    mode=key;archive=v;render();
    if(view.getBoundingClientRect().top<0)view.scrollIntoView({block:'start'});
  }
  if(mode in types&&params.has('revision'))archive=byId.get(id)?.[mode].history.slice(0,-1).find(v=>v.sha===params.get('revision'));
  function phaseControls(entries,highlight){
    const target=el('targets');
    const notes=tag('div',entries.length+' interaction targets · select a name to locate it','ia-code');
    target.append(notes);
    for(const [kind,label] of [['control','Controls'],['screen','Screens'],['slot','Seats'],['item','Items']]){
      const group=entries.filter(e=>e.kind===kind);
      if(!group.length)continue;
      const row=tag('div',null,'ia-control-row');
      row.append(tag('span',label));
      for(const entry of group)row.append(button(entry.label,event=>{
        for(const b of target.querySelectorAll('button'))b.removeAttribute('aria-pressed');
        event.currentTarget.setAttribute('aria-pressed','true');
        highlight(entry);
        if(view.getBoundingClientRect().top<0)view.scrollIntoView({block:'start'});
      }));
      target.append(row);
    }
    target.hidden=false;
  }
  async function display(r){
    const key=r.id+mode+(archive?.sha||'')+(mode==='phase'?benchKey+el('overlay').checked:'');
    if(loaded===key)return;
    loaded=key;
    const token=++renderToken;
    el('targets').replaceChildren();el('targets').hidden=true;
    const visit=r.visits.find(v=>v.key===benchKey&&v.kind==='phase');
    const list=mode==='phase'?[
      ...(el('overlay').checked?[{title:'Installed',url:itemURL(r.installed)}]:[]),
      {title:visit.group+' / bench',id:r.id,visit,ready:phaseControls}
    ]:archive?[
      {title:types[mode]+' / '+shortDate(archive.date),url:itemURL(r[mode],archive)},
      {title:types[mode]+' / current',url:itemURL(r[mode])}
    ]:(mode==='compare'?Object.keys(types):[mode]).map(k=>({title:types[k],url:itemURL(r[k])}));
    view.classList.toggle('ia-compare',list.length===2);
    const mod=await viewerModule;
    if(token!==renderToken)return;
    try{
      viewer??=mod.createViewer(view.querySelector('canvas'),el('plates'),el('pick'));
      viewer.display(list);
    }catch{
      el('fallback').hidden=false;
      for(const b of view.querySelectorAll('button'))b.disabled=true;
    }
  }
  function render(){
    const r=byId.get(id);
    if(!r)return;
    const phases=[...groupVisits(r.visits.filter(v=>v.kind==='phase')).values()].map(g=>g[0]);
    root.querySelector('[data-mode="phase"]').hidden=!phases.length;
    if(!phases.length&&mode==='phase')mode='installed';
    el('fixturebar').hidden=mode!=='phase';
    if(phases.length){
      const active=phases.find(v=>v.key===benchKey)||phases.find(v=>v.key===el('route').value||v.group===el('route').value)||phases[0];
      benchKey=active.key;
      el('fixture').replaceChildren(...phases.map(v=>new Option(v.group+' · '+v.title,v.key)));
      el('fixture').value=benchKey;
      el('operate').href=active.href;
    }
    el('scale').textContent=mode==='phase'?'Read-only view of the working assembly. Use Visit in lab to operate it.':
      'Model bounds in width × height × depth. Views are fitted independently.';
    urlState();
    const idx=shown.indexOf(r);
    el('prev').disabled=idx<=0;el('next').disabled=idx===shown.length-1;
    el('code').textContent=r.id+'   /   '+data.zones.find(z=>r.id.startsWith(z.id)).name;
    el('name').textContent=r.name;el('model').textContent=r.model;
    el('links').replaceChildren(
      link('Operate in lab ↗','/simulations/crystal-palace/?location=instrument-'+r.id,'ia-primary'),
      link('Original simulator ↗',r.simulator),
      link('Instrument record','/simulations/equipment/'+r.id+'/'),
      link('Foundry atlas','/simulations/foundry/atlas/#equipment='+r.id)
    );
    const tabs={audit:'Audit',versions:'Versions '+r.versions,workflows:'Workflows '+routeCount(r),
      activity:'Local activity '+r.events.length,files:'File details'};
    for(const b of all('[data-tab]')){
      b.textContent=tabs[b.dataset.tab];b.setAttribute('aria-pressed',String(b.dataset.tab===tab));
    }
    for(const b of all('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode&&!archive));
    display(r);
    pane.replaceChildren();
    if(r.changes.length)pane.append(tag('p','Since snapshot · '+r.changes.map(k=>eventNames[k]).join(', '),'ia-alert'));
    if(tab==='audit')renderAudit(r,pane,inspect,next=>{tab=next;render();});
    if(tab==='versions')renderVersions(r,data,pane,inspect);
    if(tab==='workflows')renderWorkflows(r,pane,el('route').value);
    if(tab==='activity')renderActivity(r,pane,recent);
    if(tab==='files')renderFiles(r,pane);
  }
  function browse(open){
    el('browse').parentElement.classList.toggle('is-open',open);
    el('browse').setAttribute('aria-expanded',String(open));
    el('browse').textContent=open?'Hide instrument list ↑':'Search and browse · '+shown.length+' instruments ↓';
    if(open){
      selected?.scrollIntoView({block:'nearest'});
      el('q').focus({preventScroll:true});
    }
  }
  el('browse').onclick=()=>browse(!el('browse').parentElement.classList.contains('is-open'));
  function select(r,scroll){
    if(!r)return;
    if(id!==r.id)archive=null;
    id=r.id;
    selected?.removeAttribute('aria-current');
    selected=list.querySelector('[data-id="'+id+'"]');
    selected?.setAttribute('aria-current','true');
    if(selected){
      const top=selected.offsetTop,bottom=top+selected.offsetHeight;
      if(top<list.scrollTop||bottom>list.scrollTop+list.clientHeight)list.scrollTop=Math.max(0,top-list.clientHeight*.36);
    }
    render();
    if(scroll&&window.innerWidth<=780){browse(false);el('browse').scrollIntoView({block:'start'});}
  }
  function update(resetScroll=false){
    const f=Object.fromEntries(filters.map(k=>[k,el(k).value]));
    shown=items.filter(r=>matches(r,f));
    if(f.sort==='review')shown.sort(priorityOrder);
    if(f.sort==='name')shown.sort((a,b)=>a.name.localeCompare(b.name));
    if(f.sort==='versions')shown.sort((a,b)=>b.versions-a.versions);
    if(f.sort==='visits')shown.sort((a,b)=>b.visits.length-a.visits.length);
    el('count').textContent=shown.length+' / '+items.length;
    if(el('browse').getAttribute('aria-expanded')==='false')browse(false);
    el('detail').hidden=!shown.length;el('empty').hidden=!!shown.length;el('csv').disabled=!shown.length;
    list.replaceChildren();
    for(const r of shown){
      const b=button('',()=>select(r,true));b.dataset.id=r.id;
      const name=tag('span',r.name);name.append(tag('small',r.model));
      if(audited)name.append(tag('small',auditLabels[r.audit.status],'ia-mark ia-'+r.audit.status));
      b.append(tag('b',r.id),name,tag('em',r.versions));
      b.setAttribute('aria-label',r.id+' '+r.name+', '+r.versions+' model versions'+(audited?', '+auditLabels[r.audit.status]:''));
      if(r.changes.length){b.classList.add('ia-changed');b.title='Changed since snapshot';}
      list.append(b);
    }
    if(resetScroll)list.scrollTop=0;
    if(shown.length)select(shown.find(r=>r.id===id)||shown[0]);
    else{loaded='';++renderToken;viewer?.clear();urlState();}
  }
  function showBaseline(){
    const rows=items.filter(r=>r.changes.length);
    const removed=Object.keys(baseline?.stations||{}).filter(k=>!byId.has(k));
    el('baseline').textContent=baseline?[
      imported?'Imported':'Saved here',new Date(baseline.at).toLocaleString(),rows.length+' stations changed',
      removed.length?removed.length+' removed':'',
      audited&&Object.values(baseline.stations).some(s=>!s.audit)?'Earlier snapshot · no audit comparison for untracked entries':''
    ].filter(Boolean).join(' · '):'No reference saved yet.';
    el('save').textContent=baseline?'Replace saved snapshot':'Save snapshot';
    el('diff').replaceChildren();
    for(const r of rows){
      const b=button(r.id+' · '+r.name,()=>{
        id=r.id;archive=null;tab=audited&&r.changes.some(k=>['audit','definition'].includes(k))?'audit':'versions';dialog.close();reset();
        el('detail').scrollIntoView({block:'start'});
      },'ia-under');
      const card=tag('div',null,'ia-entry');card.append(b);
      for(const k of r.changes){
        const before=baseline.stations[r.id]?.[k];
        card.append(field(eventNames[k],before?before.slice(0,10)+' → '+(r.tracking[k]?.slice(0,10)||'Untracked'):'Added'));
      }
      el('diff').append(card);
    }
    for(const old of removed)el('diff').append(field(old,'Removed'));
  }
  el('tracking').onclick=()=>{el('response').textContent='';showBaseline();dialog.showModal();};
  el('save').onclick=()=>{
    try{
      if(storage.getItem(baselineKey)&&!window.confirm('Replace the reference saved in this browser with the current register?'))return;
      const b=snapshot(items);storage.setItem(baselineKey,JSON.stringify(b));baseline=b;
      imported=false;compare();showBaseline();el('response').textContent='Snapshot saved in this browser.';
      if(el('show').value==='changed')el('show').value='';
      update();
    }catch{el('response').textContent='Storage unavailable. Use Download JSON to keep a reference.';}
  };
  el('export').onclick=()=>file('instrument-snapshot-'+new Date().toISOString().slice(0,10)+'.json',
    JSON.stringify(snapshot(items),null,2),'application/json');
  el('import').onclick=()=>el('file').click();
  el('file').onchange=async()=>{
    const f=el('file').files[0];if(!f)return;
    try{
      if(f.size>2_000_000)throw Error('Size limit');
      baseline=readSnapshot(await f.text());imported=true;
      compare();showBaseline();update();el('response').textContent='Comparison loaded for this visit.';
    }catch{el('response').textContent='Choose an instrument snapshot JSON file under 2 MB.';}
    el('file').value='';
  };
  el('csv').onclick=()=>file('equipment-register.csv','\uFEFF'+inventoryCSV(shown),'text/csv;charset=utf-8');
  el('reset').onclick=el('clear').onclick=reset;
  el('prev').onclick=()=>select(shown[shown.findIndex(r=>r.id===id)-1]);
  el('next').onclick=()=>select(shown[shown.findIndex(r=>r.id===id)+1]);
  for(const b of all('[data-mode]'))b.onclick=()=>inspect(b.dataset.mode,null);
  for(const b of all('[data-tab]'))b.onclick=()=>{tab=b.dataset.tab;render();};
  for(const b of all('[data-pose]'))b.onclick=()=>viewer?.pose(b.dataset.pose);
  el('fixture').onchange=()=>{benchKey=el('fixture').value;render();};
  el('overlay').onchange=render;
  el('plus').onclick=()=>viewer?.zoom(1.25);el('minus').onclick=()=>viewer?.zoom(.8);
  el('wire').onclick=()=>{
    wire=!wire;el('wire').setAttribute('aria-pressed',String(wire));viewer?.wire(wire);
  };
  function expand(enable){
    view.classList.toggle('ia-expanded',enable);document.body.classList.toggle('ia-locked',enable);
    el('expand').setAttribute('aria-pressed',String(enable));
    el('expand').textContent=enable?'Close ×':'Expand ↗';
    for(const c of document.querySelectorAll('body > *, main > *, #instrument-archive > *, #ia-app > *, #ia-detail > *')){
      if(c===view||c.contains(view)||!c.matches('header,footer,aside,nav,section,div,article,main'))continue;
      if(enable&&!c.inert){c.inert=true;c.dataset.iaInert='';}
      if(!enable&&c.hasAttribute('data-ia-inert')){c.inert=false;delete c.dataset.iaInert;}
    }
  }
  el('expand').onclick=()=>expand(!view.classList.contains('ia-expanded'));
  view.addEventListener('keydown',e=>{if(e.key==='Escape')expand(false);});
  window.addEventListener('storage',e=>{
    if(e.key===baselineKey&&!imported){
      try{baseline=readSnapshot(e.newValue);}catch{baseline=null;}
      compare();showBaseline();
    }else if(e.key&&!e.key.startsWith('palace.'))return;
    refreshActivity();update();
  });
  window.addEventListener('pageshow',e=>{if(e.persisted){refreshActivity();update();}});
  window.addEventListener('pagehide',e=>{if(!e.persisted)viewer?.dispose();});
  el('app').hidden=false;el('loading').hidden=true;update();
}
