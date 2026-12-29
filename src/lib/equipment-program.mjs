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
  'engineering-accepted':'Engineering accepted',accepted:'Accepted','regression-detected':'Regression detected'
});
const sha=/^[a-f0-9]{40}$/;
const sha256=/^[a-f0-9]{64}$/;
const vector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const isoDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const cameraValid=c=>vector(c?.position)&&vector(c?.target)&&c.position.some((p,i)=>p!==c.target[i])&&['orthographic','perspective'].includes(c.projection)&&Number.isFinite(c.scale)&&c.scale>0&&['m','normalized'].includes(c.units);
const station=/^\d\d-\d\d$/;
const activeStages=new Set(['researching','modeling','implementing-controls','developing-physics','integrating','testing','requires-correction','regression-detected']);
const passStates=new Set(['passed','not-applicable']);
const engineeringStates=new Set(['engineering-accepted','accepted']);
const requiredGates=['visual','dimensions','mechanics','controls','desktop','performance','documentation','regression'];
export const BOUNDED_REVIEW_KINDS=Object.freeze({
  'draft-standard-ci':'Bounded source review; standard draft CI passed (site, Astro, equipment)',
  'isolated-reference-qa':'Isolated reference QA; seven scoped workflows passed (linked standalone run)',
  'targeted-desktop-qa':'Dedicated targeted desktop QA; stage-label run passed'
});
const originalPhaseMembers=Object.freeze([['08-02'],['04-05','13-02'],['11-03','11-05','11-07'],['03-06','03-07','03-11','03-12','04-10','04-12','12-11','13-04','13-10','13-11','13-14','15-08']]);
const identity=s=>String(s??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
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
    need(trim(record.assignment?.owner)&&trim(g.reviewer)&&identity(g.reviewer)!==identity(record.assignment.owner),
      id+' '+key+': independent reviewer required');
    need(trim(g.scope)&&Array.isArray(g.evidence)&&g.evidence.length&&g.evidence.every(trim),
      id+' '+key+': review scope and evidence required');
    if(g.status==='not-applicable')need(id!=='08-02'&&!requiredGates.includes(key)&&trim(g.reason),id+' '+key+': required engineering gate cannot be N/A; optional gate needs explicit reason');
  }
}
function validateExternal(x,id,key,record){
  need(['not-assessed','not-tested','awaiting-evidence','passed','failed','not-applicable'].includes(x.status),
    id+' '+key+': invalid external verification status');
  if(x.status==='passed'||x.status==='failed'||x.status==='not-applicable'){
    need(trim(x.scope)&&Array.isArray(x.evidence)&&x.evidence.length&&x.evidence.every(trim),
      id+' '+key+': external evidence and scope required');
    need(sha.test(record.candidate?.revision??'')&&x.revision===record.candidate.revision,id+' '+key+': external evidence must identify exact current candidate revision');
    need(trim(record.assignment?.owner)&&trim(x.reviewer)&&identity(x.reviewer)!==identity(record.assignment.owner),id+' '+key+': independent external reviewer required');
  }
  if(x.status==='not-applicable'){
    need(id!=='08-02'&&trim(x.reason),id+' '+key+': reference external test is required; other N/A needs explicit reason');
    if(key==='physicalHeadset')need(['controllers','hands'].every(k=>record.gates?.[k]?.status==='not-applicable'),id+': physical headset cannot be N/A with applicable controller or hand tracking');
    if(key==='experimentalValidation')need(record.gates?.science?.status==='not-applicable',id+': missing experimental comparison is pending, not N/A for applicable science');
  }
  if(key==='physicalHeadset'&&['passed','failed'].includes(x.status))need(
    x.verificationMethod==='physical-headset'&&typeof x.hardware==='string'&&/\b(?:Meta\s+)?Quest\s*3\b/i.test(x.hardware)&&
    !/emulat|simulat|virtual|IWER|synthetic/i.test(x.hardware)&&isoDate(x.date),
    id+': physical test must identify actual Quest 3, physical-headset method and ISO date');
  if(key==='experimentalValidation'&&['passed','failed'].includes(x.status))need(
    x.verificationMethod==='experimental-comparison'&&trim(x.measurementSource),id+': experimental verification requires independent comparison to named measurements');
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
  need(originalPhaseMembers.every((members,i)=>JSON.stringify(phases[i].stations)===JSON.stringify(members)),'Approved phases A–D membership or order changed');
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
  const recordMap=new Map(), activeOwners=new Set(),activeIds=new Set(),activeBranches=new Set();
  for(const record of records){
    const {id,status,assignment,candidate}=record;
    need(ids.has(id)&&!recordMap.has(id)&&record.schema==='bts.equipment-program.station.v1','Duplicate or unknown station development record '+id);
    need(Object.hasOwn(STATUSES,status)&&trim(record.updated),id+': invalid development status or updated date');
    for(const [key,g] of Object.entries(record.gates??{})){
      need(Object.hasOwn(GATES,key),id+': unknown gate '+key);validateGate(g,id,key,record);
    }
    for(const key of ['physicalHeadset','experimentalValidation'])validateExternal(external(record,key),id,key,record);
    need((record.sources??[]).every(s=>trim(s.title)&&/^https:\/\//.test(s.url)&&trim(s.scope)),id+': malformed cited source');
    const renderSet=record.renderSet??[];
    need(new Set(renderSet.map(s=>s.pose)).size===renderSet.length&&renderSet.every(s=>RENDER_POSES.includes(s.pose)&&s.revision===candidate?.revision&&sha.test(s.revision??'')&&((s.status==='not-applicable'&&['operator','control','internal','operation'].includes(s.pose)&&trim(s.reason))||(s.status==='captured'&&local(s.href)&&s.href.startsWith('/equipment-prototypes/'+id+'/')&&/\.(webp|png|jpe?g)$/i.test(s.href)&&sha256.test(s.sha256??'')&&cameraValid(s.camera)))),id+': invalid render evidence');
    const captured=renderSet.filter(s=>s.status==='captured');
    need(new Set(captured.map(s=>s.href)).size===captured.length&&new Set(captured.map(s=>s.sha256)).size===captured.length,id+': each captured pose needs a distinct image file and digest');
    const exterior=captured.filter(s=>['front','rear','side','three-quarter'].includes(s.pose));
    const signature=s=>JSON.stringify([s.camera.position,s.camera.target,s.camera.projection,s.camera.scale,s.camera.units]);
    const vectorFromTarget=s=>s.camera.position.map((v,i)=>v-s.camera.target[i]);
    const direction=s=>{const v=vectorFromTarget(s),length=Math.hypot(...v);return v.map(x=>x/length);};
    if(exterior.length>1){
      const first=exterior[0].camera;
      need(exterior.every(s=>JSON.stringify([s.camera.target,s.camera.projection,s.camera.scale,s.camera.units])===
        JSON.stringify([first.target,first.projection,first.scale,first.units])),id+': exterior render poses must share target, projection, scale and units');
      for(let i=0;i<exterior.length;i++)for(let j=i+1;j<exterior.length;j++)
        need(direction(exterior[i]).reduce((sum,x,k)=>sum+x*direction(exterior[j])[k],0)<.99,id+': exterior poses require distinct camera directions');
    }
    const knownCameras=new Map();
    for(const shot of [...captured].sort((a,b)=>RENDER_POSES.indexOf(a.pose)-RENDER_POSES.indexOf(b.pose))){
      const old=knownCameras.get(signature(shot)), match=shot.cameraMatch;
      if(old)need(!exterior.includes(shot)&&match?.withPose===old.pose&&trim(match.reason)&&
        local(match.manifest)&&match.manifest.startsWith('/equipment-prototypes/'+id+'/')&&match.manifest.endsWith('.json')&&
        sha256.test(match.sha256??''),id+': repeat camera needs distinct metadata or a justified matched-view manifest');
      else need(!match,id+': camera match must reference an earlier captured pose with identical camera');
      knownCameras.set(signature(shot),old??shot);
    }
    if(record.gates?.visual?.status==='passed')need(RENDER_POSES.every(p=>renderSet.some(s=>s.pose===p)),id+': visual review needs all standard render poses or scoped N/A');
    if(candidate){
      need(candidate.href==='/equipment-prototypes/'+id+'/current/',id+': candidate must use exact current path; preserve historical prototype URL');
      need(typeof candidate.public==='boolean'&&(candidate.revision==null||sha.test(candidate.revision)),id+': invalid candidate publication or revision');
      need(candidate.public!==true||sha.test(candidate.revision),id+': published candidate must name its revision');
    }
    if(activeStages.has(status)&&!record.dependencyHold)need(assignment?.active===true,id+': active stage requires a claimed assignment');
    if(assignment?.active===true){
      need(activeStages.has(status)&&trim(assignment.id)&&trim(assignment.owner),id+': invalid active assignment');
      need(typeof assignment.branch==='string'&&/^[a-z0-9][a-z0-9/-]*$/.test(assignment.branch)&&assignment.branch.includes('/')&&!assignment.branch.includes('//')&&!assignment.branch.endsWith('/'),id+': active assignment needs a canonical isolated branch');
      need(!activeBranches.has(assignment.branch),id+': duplicate active branch');
      activeBranches.add(assignment.branch);
      need(!activeOwners.has(identity(assignment.owner))&&!activeIds.has(identity(assignment.id)),id+': duplicate active owner or assignment');
      activeOwners.add(identity(assignment.owner));activeIds.add(identity(assignment.id));
    }
    if(engineeringStates.has(status)){
      need(candidate?.public===true&&sha.test(candidate.revision),id+': accepted candidate is not published/revisioned');
      need(Object.keys(GATES).every(k=>passStates.has(record.gates?.[k]?.status)),id+': incomplete independent acceptance gates');
      need((id==='08-02'?Object.keys(GATES):requiredGates).every(k=>record.gates?.[k]?.status==='passed'),id+': mandatory engineering categories require actual independent passes');
      need(record.sources?.length,id+': source-linked reference record is required for engineering acceptance');
      need(['physicalHeadset','experimentalValidation'].every(key=>external(record,key).status!=='failed'),id+': accepted engineering revision conflicts with failed independent external evidence');
      need(!assignment?.active,id+': accepted station still active');
    }
    if(status==='accepted')need(['physicalHeadset','experimentalValidation'].every(key=>passStates.has(external(record,key).status)),id+': overall acceptance needs separate headset and experimental evidence or justified N/A');
    recordMap.set(id,record);
  }
  need(activeIds.size<=ledger.maxActive,'Parallel assignment limit exceeded');
  const phaseDone=phase=>phase.stations.every(id=>engineeringStates.has(recordMap.get(id)?.status));
  // Preparatory scopes are not formal assignments or candidate records. They
  // reserve capacity but never alter the accepted/unstarted states or queue.
  const preparatory=ledger.preparatoryWork===undefined?[]:ledger.preparatoryWork;
  need(Array.isArray(preparatory),'Malformed preparatory work list');
  const preparatoryIds=new Set();
  for(const work of preparatory){
    need(work&&typeof work==='object'&&!Array.isArray(work)&&Object.keys(work).sort().join(',')==='date,id,scope'&&isoDate(work.date)&&work.scope==='isolated pre-prerequisite development','Malformed preparatory work entry');
    need(ids.has(work.id),'Unknown preparatory station '+work.id);
    need(!preparatoryIds.has(work.id),'Duplicate preparatory station '+work.id);
    preparatoryIds.add(work.id);
    const record=recordMap.get(work.id);
    need(!record?.assignment?.active,'Preparatory station collides with formal assignment '+work.id);
    need(!record,'Preparatory station cannot have a formal station record '+work.id);
  }
  need(activeIds.size+preparatoryIds.size<=ledger.maxActive,'Parallel preparatory and formal scope limit exceeded');
  const phaseStates=[];
  for(const phase of phases){
    const earlier=phases.slice(0,phases.indexOf(phase));
    const available=phase.requires.every(id=>phaseStates.some(p=>p.id===id&&p.available&&phaseDone(p)));
    for(const id of phase.stations){
      const record=recordMap.get(id),hold=record?.dependencyHold;
      if(hold){
        const previous=recordMap.get(hold.station);
        const valid=earlier.some(p=>p.stations.includes(hold.station))&&previous?.status==='regression-detected'&&
          sha.test(previous.candidate?.revision??'')&&hold.revision===previous.candidate.revision&&trim(hold.reason)&&
          !record.assignment?.active&&['regression-detected','requires-correction','awaiting-external-evidence'].includes(record.status);
        need(!available&&valid,id+': invalid or resolved dependency regression hold');
      }
      if(!available&&record&&record.status!=='unstarted')need(Boolean(hold),id+': progressed station before prerequisite phase accepted');
      if(preparatoryIds.has(id))need(!available,id+': preparatory station must have locked prerequisites');
    }
    phaseStates.push({...phase,available,engineeringAccepted:phase.stations.filter(id=>engineeringStates.has(recordMap.get(id)?.status)).length,accepted:phase.stations.filter(id=>recordMap.get(id)?.status==='accepted').length});
  }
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
  const engineeringAccepted=rows.filter(r=>engineeringStates.has(r.status)).length;
  const stats={total:rows.length,originalPrototypes:prototypeMap.size,accepted,engineeringAccepted,remaining:rows.length-accepted,remainingEngineering:rows.length-engineeringAccepted,
    active:activeIds.size,corrections:rows.filter(r=>['requires-correction','regression-detected'].includes(r.status)).length,
    awaiting:rows.filter(r=>['testing','awaiting-headset','awaiting-external-evidence','engineering-accepted'].includes(r.status)).length};
  const next=rows.filter(r=>r.phaseAvailable&&r.status==='unstarted').slice(0,Math.max(0,ledger.maxActive-activeIds.size-preparatoryIds.size));
  const preparatoryWork=preparatory.map(work=>({...work,name:byId.get(work.id).name}));
  // Dated review evidence is descriptive only: it never reserves capacity,
  // changes formal station state or qualifies an acceptance gate.
  const historical=ledger.boundedReviewEvidence===undefined?[]:ledger.boundedReviewEvidence;
  need(Array.isArray(historical),'Malformed bounded review evidence list');
  const historicalIds=new Set(),historicalReferences=new Set();
  const boundedReviewEvidence=historical.map(entry=>{
    need(entry&&typeof entry==='object'&&!Array.isArray(entry)&&Object.keys(entry).sort().join(',')==='date,id,kind,reference,revision'&&isoDate(entry.date)&&typeof entry.revision==='string'&&sha.test(entry.revision)&&typeof entry.kind==='string'&&Object.hasOwn(BOUNDED_REVIEW_KINDS,entry.kind)&&Number.isSafeInteger(entry.reference)&&entry.reference>0,'Malformed bounded review evidence entry');
    need(prototypeMap.has(entry.id),'Unknown or non-original bounded review station '+entry.id);
    need(!historicalIds.has(entry.id),'Duplicate bounded review station '+entry.id);
    const ref=(entry.kind==='draft-standard-ci'?'pull/':'actions/runs/')+entry.reference;
    need(!historicalReferences.has(ref),'Duplicate bounded review reference '+ref);
    historicalIds.add(entry.id);historicalReferences.add(ref);
    return {...entry,name:byId.get(entry.id).name,label:BOUNDED_REVIEW_KINDS[entry.kind],href:'https://github.com/corbins-cryo-pod/buildthesimulation/'+ref};
  });
  return {rows,stats,phases:phaseStates,next,preparatoryWork,boundedReviewEvidence};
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
