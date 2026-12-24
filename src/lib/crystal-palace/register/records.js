const legacyLabels={original:'Original file',installed:'Installed file',releases:'Previews',
  controls:'Controls',workflows:'Workflow stops',record:'Record'};
export const labels={...legacyLabels,audit:'Audit results',definition:'Station definition'};
export const auditLabels={
  error:'Failed checks',unverified:'Exercise unavailable',record:'Record-only steps',
  fixture:'Fixture steps',standalone:'Standalone',linked:'Route linked'
};
export const assemblies={
  hybrid:'Joined assembly',phase:'Phase assembly',installed:'Installed only'
};
const reviewOrder=Object.keys(auditLabels);
export function priorityOrder(a,b){
  const left=a.audit,right=b.audit;
  return reviewOrder.indexOf(left.status)-reviewOrder.indexOf(right.status)||
    right.record-left.record||right.fixture-left.fixture||a.priority?.localeCompare(b.priority)||a.id.localeCompare(b.id);
}
export const baselineKey='bts.instrument-register.snapshot.1';
export const kinds={native:'Original receiver',fixture:'Fixture',record:'Record only',phase:'Phase route',tour:'Camera tour'};
export const normalize=value=>String(value).normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase();
export const routeCount=r=>new Set(r.visits.map(v=>v.key)).size;
export const snapshot=items=>({schema:'bts.instrument-register.1',at:new Date().toISOString(),
  stations:Object.fromEntries(items.map(r=>[r.id,r.tracking]))});
export function readSnapshot(str){
  const s=JSON.parse(str);
  if(s?.schema!=='bts.instrument-register.1'||typeof s.at!=='string'||!Number.isFinite(Date.parse(s.at))
    ||!s.stations||!Object.keys(s.stations).length||Object.entries(s.stations).some(([id,row])=>
      !/^\d\d-\d\d$/.test(id)||Object.keys(labels).some(k=>
        (Object.hasOwn(legacyLabels,k)||Object.hasOwn(row||{},k))&&!/^([a-f0-9]{20}|[a-f0-9]{40})$/.test(row?.[k]))))
    throw Error('Select a valid instrument snapshot.');
  return s;
}
export function changes(r,baseline){
  if(!baseline)return [];
  const prev=baseline.stations[r.id];
  // Snapshots made before the audit contain no evidence for the new fields.
  return prev?Object.keys(labels).filter(k=>Object.hasOwn(prev,k)&&prev[k]!==r.tracking[k]):['added'];
}
export function searchTerms(r){
  return normalize([r.id,r.name,r.model,r.purpose,r.geometry,r.simulation,r.acceptance,r.priority,
    assemblies[r.definition?.assembly],auditLabels[r.audit?.status],...(r.audit?.findings||[]),
    ...r.releases.map(v=>v.label+' '+v.scope),...r.controls.map(c=>c.name),
    ...r.visits.flatMap(v=>[v.key,v.group,v.task,v.title,v.mount,kinds[v.kind]]),
    ...Object.values(r.benches).flat().map(c=>c[1]),...r.program.map(c=>c[1])].join(' '));
}

export function matches(r,f) {
  if(f.show==='phase-ix'&&!r.visits.some(v=>v.receiver))return false;
  if(f.zone&&!r.id.startsWith(f.zone+'-'))return false;
  if(f.route&&!r.visits.some(v=>v.group===f.route||v.key===f.route))return false;
  if(f.show?.startsWith('assembly-')&&r.definition?.assembly!==f.show.slice(9))return false;
  if(f.show?.startsWith('audit-')&&r.audit?.status!==f.show.slice(6))return false;
  if(f.show==='changed'&&!r.changes.length||f.show==='history'&&r.versions<=2||
    f.show==='activity'&&!r.events.length||f.show==='unmapped'&&r.visits.some(v=>v.group!=='Tour'))return false;
  if(f.show in kinds&&!r.visits.some(v=>v.kind===f.show&&(!f.route||v.group===f.route||v.key===f.route)))return false;
  return normalize(f.q||'').trim().split(/\s+/).every(t=>
    /^\d\d-\d\d$/.test(t)?r.id===t:r.terms.includes(t));
}

function csv(rows){
  const cell=v=>{
    let text=String(v??'');
    if(/^\s*[=+@-]/.test(text))text="'"+text;
    return '"'+text.replaceAll('"','""')+'"';
  };
  return rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
}

export function inventoryCSV(items){
  const header=['Station','Instrument','Model','Model file versions','Current original SHA-256',
    'Current Palace SHA-256','Previews','Phase benches','Phase interaction targets','Distinct routes','Phase stops','Original receiver',
    'Fixture','Record only','Tour stops','Changes','Model viewer','Priority','Evidence grade','Primary finding',
    'Installed mesh nodes','Unique addresses','Valid bounds','Program signature and hooks','Dispatcher hooks',
    'Mesh geometry verified','Room geometry verified','Original receiver matches','Receiver adapters','Outside or unassigned',
    'Reviews','Incompatible fit','Room joints tested successfully','Room grip viewpoints','Phase controls','Phase seats','Phase screens',
    'Phase items','Probe commands','Clock','Save and restore','Revision guard','Save conflict guard','Findings','Acceptance criterion',
    'Control program SHA-256','Assembly','Chassis landmarks verified','Station definition fingerprint','Audit fingerprint'];
  return csv([header,...items.map(r=>{
    const a=r.audit||{};
    return [r.id,r.name,r.model,r.versions,r.original.sha256,r.installed.sha256,
      r.releases.length,Object.keys(r.benches).length,Object.values(r.benches).flat().length,routeCount(r),
      ...['phase','native','fixture','record','tour'].map(k=>r.visits.filter(v=>v.kind===k).length),
      r.changes.map(k=>labels[k]||'Added').join(', '),
      'https://buildthesimulation.com/simulations/equipment/models/?id='+r.id,
      r.priority,r.evidence,auditLabels[a.status],a.parts,a.bound,a.placed,a.packageValid??'Unavailable',a.dispatch,
      a.geometryValid,a.room,a.receivers??'Unavailable',a.adapters,a.handoffs,a.reviews,a.incompatible,
      a.joints,a.grips,a.controls,a.slots,a.screens,a.objects,a.commands,a.clock,a.saveRestore,a.revisionGuard,a.conflictGuard,
      a.findings?.join(' '),r.acceptance,r.revision,assemblies[r.definition?.assembly],a.chassis??'',r.tracking?.definition,r.tracking?.audit];
  })]);
}

// Keep repeated station visits distinct. Probe counts describe stops, not instruments.
// Only route records are included. Local work orders never enter either export.
export function probeStops(items){
  return items.flatMap(r=>r.visits.filter(v=>v.group==='Foundry').map(v=>({...v,id:r.id,name:r.name})))
    .sort((a,b)=>a.key.localeCompare(b.key)||a.stop-b.stop);
}
export function stopsCSV(stops){
  return csv([['Route','Device','Stop','Total stops','Station','Instrument','Task','Interaction','Support or reason','Open route','Model landmark','Article bounds (mm)','Edge margin (mm)','Handling limit'],
    ...stops.map(v=>[v.key,v.title,v.stop,v.total,v.id,v.name,v.task,kinds[v.kind],v.mount,'https://buildthesimulation.com'+v.href,
      v.receiver?.node,v.receiver?.envelopeMm.join(' × '),v.receiver?.clearanceMm,
      v.restricted?'Original model motion disabled':v.receiver?.scope])]);
}

// Read existing logs without starting a renderer, replaying an event or writing
// to any lab save. Only explicit IDs or unambiguous action names are attributed.
const list=v=>Array.isArray(v)?v:[];
const text=v=>typeof v==='string'?v.slice(0,200):'';
export function activity(items,storage){
  const indexed=new Map(items.map(r=>[r.id,[]]));
  let unavailable=!storage,invalid=0;
  function read(key){
    let raw;
    try{raw=storage?.getItem(key);}catch{unavailable=true;return;}
    if(!raw)return;
    try{return JSON.parse(raw);}catch{invalid++;}
  }
  const kits=new Map(),owners=new Map();
  for(const row of items){
    for(const [kind,label,key] of Object.values(row.benches).flat()){
      if(kind!=='control'||!key)continue;
      if(!owners.has(key))owners.set(key,{id:row.id,label});
      else if(owners.get(key)?.id!==row.id)owners.set(key,null);
    }
    const bench=read(row.definition?.key??'palace.bench.v1.'+row.id);
    const actions=list(bench?.events).filter(e=>Array.isArray(e)&&['part','panel'].includes(e[1]));
    if(actions.length){
      indexed.get(row.id).push({title:'Instrument bench',note:bench.revision===row.revision?'Current control package':'Different control package',
        count:actions.length,lines:actions.slice(-30).map(e=>e[1]==='part'?'Part selection':text(e[3])||'Panel')});
    }
    for(const visit of row.visits)if(visit.group==='Foundry')kits.set(visit.key,visit.title);
  }
  for(const [key,title] of kits){
    const order=read('palace.probe.1.'+key);
    if(!order||order.key!==key||order.version!==1)continue;
    for(const step of list(order.history)){
      const inst=step?.instrument;
      const id=inst?.station??step?.id;
      if(!indexed.has(id)||!step?.serial||step.serial!==order.serial)continue;
      const cmds=list(inst?.actions);
      const lines=cmds.map(a=>[text(a?.phase),text(a?.caption)||text(a?.command),text(a?.input)].filter(Boolean).join(' · '));
      const result=inst?.reading;
      if(inst?.receiver&&inst.seated)lines.push(text(inst.receiver.support)+' · '+text(inst.receiver.node));
      const sweep=inst?.sweep;
      if(sweep?.sampleId===order.serial+'-CH'+result?.channel&&list(sweep.rows).length)
        lines.push('Two-pad adapter · '+text(sweep.topology)+' · '+sweep.rows.length+' voltage points · '+
          sweep.rows.filter(p=>p.compliance).length+' limited');
      for(const layer of list(inst?.process?.added))lines.push('Added · '+text(layer));
      for(const layer of list(inst?.process?.removed))lines.push('Removed · '+text(layer));
      if(result?.station===id&&result.serial===order.serial&&Number.isFinite(result.channel)){
        const metric=(v,unit)=>Number.isFinite(v)?Number(v.toPrecision(5))+' '+unit:null;
        lines.push(['Model estimate','CH '+result.channel,result.open?'Open circuit':metric(result.seriesOhm,'Ω series'),
          metric(result.impedanceOhm,'Ω impedance'),metric(result.hz,'Hz')].filter(Boolean).join(' · '));
      }
      indexed.get(id).push({title:title+' / '+text(step.title),serial:text(order.serial),
        note:[text(step.recordedBy),text(inst?.exercise),inst?.seated?'Seated':inst?.kind==='record'?'Review':'No seating logged'].filter(Boolean).join(' · '),
        count:cmds.length,lines});
    }
  }
  const film={start:'03-03',abort:'03-03',deposit:'03-03',scan:'05-01',stop:'05-01',probe:'05-06',open:'05-06'};
  for(const e of list(read('palace.pilot.1')?.film?.history)){
    indexed.get(film[e?.kind])?.push({title:'Thin film',note:text(e.kind),serial:text(e.tag)});
  }
  for(const e of list(read('palace.foundry.1')?.history)){
    if(!e)continue;
    const control=text(e.control);
    const id=e.kind==='handoff'?'10-11':indexed.has(e.id)?e.id:
      owners.get(control)?.id??control.split(':').find(t=>indexed.has(t));
    if(!indexed.has(id))continue;
    indexed.get(id).push({title:text(e.kind)+' · '+(text(e.op)||control||text(e.stage)||'Station event'),
      note:[owners.get(control)?.label||((control&&e.op)?control:''),Number.isInteger(e.seq)?'Event '+e.seq:''].filter(Boolean).join(' · '),
      serial:text(e.serial)});
  }
  return {indexed,unavailable,invalid};
}
