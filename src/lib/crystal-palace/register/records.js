export const labels={original:'Original file',installed:'Installed file',releases:'Previews',
  controls:'Controls',workflows:'Workflow stops',record:'Record'};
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
      !/^\d\d-\d\d$/.test(id)||Object.keys(labels).some(k=>!/^([a-f0-9]{20}|[a-f0-9]{40})$/.test(row?.[k]))))
    throw Error('Select a valid instrument snapshot.');
  return s;
}
export function changes(r,baseline){
  if(!baseline)return [];
  const prev=baseline.stations[r.id];
  return prev?Object.keys(labels).filter(k=>prev[k]!==r.tracking[k]):['added'];
}
export function searchTerms(r){
  return normalize([r.id,r.name,r.model,r.purpose,r.geometry,r.simulation,
    ...r.releases.map(v=>v.label+' '+v.scope),...r.controls.map(c=>c.name),
    ...r.visits.flatMap(v=>[v.key,v.group,v.task,v.title,v.mount,kinds[v.kind]]),
    ...Object.values(r.benches).flat().map(c=>c[1]),...r.program.map(c=>c[1])].join(' '));
}

export function matches(r,f) {
  if(f.zone&&!r.id.startsWith(f.zone+'-'))return false;
  if(f.route&&!r.visits.some(v=>v.group===f.route||v.key===f.route))return false;
  if(f.show==='changed'&&!r.changes.length||f.show==='history'&&r.versions<=2||
    f.show==='activity'&&!r.events.length||f.show==='unmapped'&&r.visits.some(v=>v.group!=='Tour'))return false;
  if(f.show in kinds&&!r.visits.some(v=>v.kind===f.show&&(!f.route||v.group===f.route||v.key===f.route)))return false;
  return normalize(f.q||'').trim().split(/\s+/).every(t=>
    /^\d\d-\d\d$/.test(t)?r.id===t:r.terms.includes(t));
}

export function inventoryCSV(items){
  const cell=v=>{
    let text=String(v??'');
    if(/^\s*[=+@-]/.test(text))text="'"+text;
    return '"'+text.replaceAll('"','""')+'"';
  };
  const header=['Station','Instrument','Model','Model file versions','Current original SHA-256',
    'Current Palace SHA-256','Previews','Phase benches','Phase interaction targets','Distinct routes','Phase stops','Original receiver',
    'Fixture','Record only','Tour stops','Changes','Model viewer'];
  return [header,...items.map(r=>[r.id,r.name,r.model,r.versions,r.original.sha256,r.installed.sha256,
    r.releases.length,Object.keys(r.benches).length,Object.values(r.benches).flat().length,routeCount(r),...['phase','native','fixture','record','tour'].map(k=>r.visits.filter(v=>v.kind===k).length),
    r.changes.map(k=>labels[k]||'Added').join(', '),
    'https://buildthesimulation.com/simulations/equipment/models/?id='+r.id])]
    .map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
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
    const bench=read('palace.bench.v1.'+row.id);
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
