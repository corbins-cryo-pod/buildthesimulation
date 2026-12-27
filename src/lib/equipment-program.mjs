// Equipment development ledger. Existing register + earlier releases remain the
// source of identity, routes, model files and historical exercises. Nothing in
// an old release automatically satisfies the new program's acceptance gates.
export const GATES = Object.freeze({
  visual:'Visual fidelity', dimensions:'Dimensional accuracy',
  mechanics:'Mechanical functionality', controls:'Control completeness',
  science:'Scientific credibility', workpiece:'Workpiece integration',
  desktop:'Desktop usability', controllers:'VR controller usability',
  hands:'Hand-tracking usability', performance:'Performance',
  documentation:'Documentation', regression:'Regression testing'
});
export const GATE_STATES = Object.freeze({
  'not-assessed':'Not assessed', 'in-progress':'In progress',
  'review-ready':'Ready for independent review', 'awaiting-evidence':'Awaiting evidence',
  passed:'Independently passed', failed:'Requires correction', 'not-applicable':'Not applicable'
});
export const STATUSES=Object.freeze({
  unstarted:'Unstarted', researching:'Researching', modeling:'Modeling',
  'implementing-controls':'Implementing controls','developing-physics':'Developing physical behavior',
  integrating:'Integrating',testing:'Testing','requires-correction':'Requires correction',
  'awaiting-external-evidence':'Awaiting external evidence','awaiting-headset':'Awaiting physical headset verification',
  accepted:'Accepted','regression-detected':'Regression detected'
});
const sha=/^[a-f0-9]{40}$/;
const station=/^\d\d-\d\d$/;
const activeStages=new Set(['researching','modeling','implementing-controls','developing-physics','integrating','testing','requires-correction','regression-detected']);
const passStates=new Set(['passed','not-applicable']);
export const RENDER_POSES=Object.freeze(['front','rear','side','three-quarter','operator','control','internal','operation']);
const need=(value,message)=>{if(!value)throw Error(message);};
const trim=s=>typeof s==='string'&&Boolean(s.trim());
const local=s=>typeof s==='string'&&s.startsWith('/')&&!s.startsWith('//')&&!s.includes('..')&&!s.includes('\\');
const exactIds=(ids,expected,label)=>{
  need(Array.isArray(ids)&&ids.every(id=>station.test(id)),label+' malformed station IDs');
  need(new Set(ids).size===ids.length,label+' duplicate station IDs');
  need(ids.length===expected.size&&ids.every(id=>expected.has(id)),label+' station set differs from register');
};
function validateGate(g,id,key,record){
  need(Object.hasOwn(GATE_STATES,g.status),id+' '+key+': invalid evidence status');
  if(passStates.has(g.status)){
    need(sha.test(record.candidate?.revision??'')&&g.revision===record.candidate.revision,
      id+' '+key+': review must name exact candidate revision');
    need(trim(record.assignment?.owner)&&trim(g.reviewer)&&g.reviewer!==record.assignment.owner,
      id+' '+key+': independent reviewer required');
    need(trim(g.scope)&&Array.isArray(g.evidence)&&g.evidence.length&&g.evidence.every(trim),
      id+' '+key+': review scope and evidence required');
    if(g.status==='not-applicable')need(trim(g.reason),id+' '+key+': N/A needs explicit reason');
  }
}
function validateExternal(x,id,key){
  need(['not-assessed','not-tested','awaiting-evidence','passed','failed','not-applicable'].includes(x.status),
    id+' '+key+': invalid external verification status');
  if(x.status==='passed'||x.status==='failed'||x.status==='not-applicable'){
    need(trim(x.scope)&&Array.isArray(x.evidence)&&x.evidence.length&&x.evidence.every(trim),
      id+' '+key+': external evidence and scope required');
  }
  if(key==='physicalHeadset'&&x.status==='passed')need(trim(x.hardware)&&trim(x.date),id+': physical test must identify headset and date');
}
const external=(record,key)=>record?.[key]??{status:'not-assessed'};
export const norm=value=>String(value??'').normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase();
function functionState(gates){
  const gs=['mechanics','controls','science','workpiece'].map(k=>gates[k].status);
  return gs.every(s=>passStates.has(s))?'independently-reviewed':gs.every(s=>s==='not-assessed')?'not-assessed':'partial';
}
export function buildEquipmentProgram({equipment,zones,prototypes,revisions,history,packages,ledger,records=[],workflows=new Map()}){
  const byId=new Map(equipment.map(r=>[r.id,r]));
  const ids=new Set(byId.keys());
  need(ids.size===equipment.length,'Duplicate station in authoritative register');
  need(ledger.schema==='bts.equipment-program.v1'&&sha.test(ledger.baseline)&&sha.test(ledger.originalPrototypeRelease),'Invalid program ledger');
  need(Number.isInteger(ledger.maxActive)&&ledger.maxActive>=1&&ledger.maxActive<=4,'Invalid maximum parallel assignments');
  const phases=ledger.phases;
  need(phases.map(p=>p.id).join(',')==='A,B,C,D,E','Missing or reordered program phase');
  need(phases.every((p,i)=>JSON.stringify(p.requires)===JSON.stringify(i?[phases[i-1].id]:[])),'Phase prerequisites must preserve the approved sequence');
  exactIds(phases.flatMap(p=>p.stations),ids,'Program queue');
  exactIds(Object.keys(history.assets),ids,'Model history');
  exactIds(Object.keys(packages),ids,'Instrument package index');
  const zoneMap=new Map(zones.map(z=>[z.id,z.name]));
  need(equipment.every(r=>zoneMap.has(r.id.slice(0,2))),'Unmatched equipment zone');
  const prototypeMap=new Map(prototypes.devices.map(p=>[p.id,p]));
  exactIds(phases.slice(0,4).flatMap(p=>p.stations),new Set(prototypeMap.keys()),'Original prototype phases');
  need(prototypeMap.size===prototypes.devices.length&&prototypeMap.size===18,'Original 18-prototype release mismatch');
  need(phases[0].stations.join()==='08-02','Reference station must begin with 08-02');
  const revisionMap=new Map(revisions.map(r=>[r.id,r]));
  exactIds(revisions.map(r=>r.id),ids,'Revised package index');
  const recordMap=new Map(), activeOwners=new Set(),activeIds=new Set();
  for(const record of records){
    const {id,status,assignment,candidate}=record;
    need(ids.has(id)&&!recordMap.has(id)&&record.schema==='bts.equipment-program.station.v1','Duplicate or unknown station development record '+id);
    need(Object.hasOwn(STATUSES,status)&&trim(record.updated),id+': invalid development status or updated date');
    for(const [key,g] of Object.entries(record.gates??{})){
      need(Object.hasOwn(GATES,key),id+': unknown gate '+key);validateGate(g,id,key,record);
    }
    for(const key of ['physicalHeadset','experimentalValidation'])validateExternal(external(record,key),id,key);
    need((record.sources??[]).every(s=>trim(s.title)&&/^https:\/\//.test(s.url)&&trim(s.scope)),id+': malformed cited source');
    const renderSet=record.renderSet??[];
    need(new Set(renderSet.map(s=>s.pose)).size===renderSet.length&&renderSet.every(s=>RENDER_POSES.includes(s.pose)&&s.revision===candidate?.revision&&sha.test(s.revision??'')&&((s.status==='not-applicable'&&['operator','control','internal','operation'].includes(s.pose)&&trim(s.reason))||(s.status==='captured'&&local(s.href)&&s.href.startsWith('/equipment-prototypes/'+id+'/')&&/\.(webp|png|jpe?g)$/i.test(s.href)))),id+': invalid render evidence');
    if(record.gates?.visual?.status==='passed')need(RENDER_POSES.every(p=>renderSet.some(s=>s.pose===p)),id+': visual review needs all standard render poses or scoped N/A');
    if(candidate){
      need(local(candidate.href)&&candidate.href.startsWith('/equipment-prototypes/'+id+'/'),id+': candidate path must use permanent station ID');
      need(typeof candidate.public==='boolean'&&(candidate.revision==null||sha.test(candidate.revision)),id+': invalid candidate publication or revision');
      need(candidate.public!==true||sha.test(candidate.revision),id+': published candidate must name its revision');
    }
    if(activeStages.has(status))need(assignment?.active===true,id+': active stage requires a claimed assignment');
    if(assignment?.active===true){
      need(activeStages.has(status)&&trim(assignment.id)&&trim(assignment.owner),id+': invalid active assignment');
      need(!activeOwners.has(assignment.owner)&&!activeIds.has(assignment.id),id+': duplicate active owner or assignment');
      activeOwners.add(assignment.owner);activeIds.add(assignment.id);
    }
    if(status==='accepted'){
      need(candidate?.public===true&&sha.test(candidate.revision),id+': accepted candidate is not published/revisioned');
      need(Object.keys(GATES).every(k=>passStates.has(record.gates?.[k]?.status)),id+': incomplete independent acceptance gates');
      need(!assignment?.active,id+': accepted station still active');
    }
    recordMap.set(id,record);
  }
  need(activeIds.size<=ledger.maxActive,'Parallel assignment limit exceeded');
  const phaseDone=phase=>phase.stations.every(id=>recordMap.get(id)?.status==='accepted');
  const phaseStates=phases.map(phase=>{
    need(Array.isArray(phase.requires)&&phase.requires.every(id=>phases.slice(0,phases.indexOf(phase)).some(p=>p.id===id)),'Invalid phase prerequisite '+phase.id);
    const available=phase.requires.every(id=>phaseDone(phases.find(p=>p.id===id)));
    if(!available)need(!phase.stations.some(id=>recordMap.get(id)?.assignment?.active),'Assignment opened before prerequisite phase accepted: '+phase.id);
    return {...phase,available,accepted:phase.stations.filter(id=>recordMap.get(id)?.status==='accepted').length};
  });
  let sequence=0;
  const rows=phaseStates.flatMap(phase=>phase.stations.map(id=>{
    const station=byId.get(id), record=recordMap.get(id), prototype=prototypeMap.get(id), revision=revisionMap.get(id), asset=history.assets[id];
    const gates=Object.fromEntries(Object.keys(GATES).map(k=>[k,record?.gates?.[k]??{status:'not-assessed'}]));
    const visits=workflows.get(id)??[];
    const routes=[...new Map(visits.map(v=>[v.group+' / '+v.key,{group:v.group,title:v.title,key:v.key,href:v.href}])).values()];
    const counts=Object.fromEntries(['native','fixture','record','phase','tour'].map(kind=>[kind,visits.filter(v=>v.kind===kind).length]));
    return {id,sequence:++sequence,phase:phase.id,phaseAvailable:phase.available,name:station.name,model:station.model,
      zone:id.slice(0,2),zoneName:zoneMap.get(id.slice(0,2)),priority:station.priority,grade:station.evidence,
      description:station.purpose,geometry:station.geometryStatus,simulation:station.simulationStatus,integration:station.integrationStatus,
      acceptance:station.acceptance,simulator:station.simulator,prototype,revision,
      originalURL:asset.path.slice('public'.length),installedURL:'/simulations/crystal-palace/working-models/'+id+'.glb.gz',
      historicalVersions:new Set([...asset.original,...asset.installed].map(v=>v.blob)).size,
      historyThrough:history.through,record,gates,status:record?.status??'unstarted',active:record?.assignment?.active===true,
      physicalHeadset:external(record,'physicalHeadset'),experimentalValidation:external(record,'experimentalValidation'),
      reviewedGates:Object.values(gates).filter(g=>passStates.has(g.status)).length,functionState:functionState(gates),routes,counts};
  }));
  const accepted=rows.filter(r=>r.status==='accepted').length;
  const stats={total:rows.length,originalPrototypes:prototypeMap.size,accepted,remaining:rows.length-accepted,
    active:activeIds.size,corrections:rows.filter(r=>['requires-correction','regression-detected'].includes(r.status)).length,
    awaiting:rows.filter(r=>['testing','awaiting-headset','awaiting-external-evidence'].includes(r.status)).length};
  const next=rows.filter(r=>r.phaseAvailable&&r.status==='unstarted').slice(0,Math.max(0,ledger.maxActive-activeIds.size));
  return {rows,stats,phases:phaseStates,next};
}
export function matchesEquipment(row,filter={}){
  const id=norm(row.id);
  const tokens=norm(filter.q).split(/\s+/).filter(Boolean);
  const search=norm([row.id,row.name,row.model,row.zoneName,row.description,...row.routes.map(v=>v.title)].join(' '));
  return tokens.every(t=>station.test(t)?t===id:search.includes(t))
    &&(!filter.manufacturer||norm(row.model).includes(norm(filter.manufacturer).trim()))
    &&(!filter.zone||filter.zone===row.zone)&&(!filter.phase||filter.phase===row.phase)
    &&(!filter.status||filter.status===row.status)&&(!filter.visual||filter.visual===row.gates.visual.status)
    &&(!filter.functional||filter.functional===row.functionState)&&(!filter.hands||filter.hands===row.gates.hands.status)
    &&(!filter.scope||(filter.scope==='prototype'?Boolean(row.prototype):filter.scope===row.revision?.kind))
    &&(!filter.workflow||(filter.workflow==='all'?row.routes.some(v=>v.group!=='Tour'):row.routes.some(v=>v.group===filter.workflow)));
}
