// Node only. The public app receives a static index, never a GitHub token or
// a dependency on repository access when opening either current model.
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {workflowIndex,probeCommands} from './workflows.mjs';
import {instrumentDefinition,stationIds} from '../instrument-definitions.js';
import {functionalAudit,roomInventory} from './functional-audit.mjs';

const root=process.cwd();
const json=path=>JSON.parse(readFileSync(join(root,path),'utf8'));
const hash=(value,type='sha256')=>createHash(type).update(value).digest('hex');
const fingerprint=value=>hash(JSON.stringify(value)).slice(0,20);
const gitId=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const validSha=s=>/^[a-f0-9]{40}$/.test(s);

// The checked-in history covers the original release even in a shallow checkout.
// A full checkout adds later commits. In either case the deployed file itself
// always determines the current digest, including uncommitted local edits.
export function extendHistory(ledger,git=(...args)=>execFileSync('git',args,{
  cwd:root,encoding:'utf8',maxBuffer:16*1024*1024,stdio:['ignore','pipe','ignore']
})) {
  const paths=new Map();
  for(const [id,asset] of Object.entries(ledger.assets)){
    paths.set(asset.path,asset.original);
    paths.set('public'+instrumentDefinition(id).model,asset.installed);
  }
  if(!validSha(ledger.through))throw Error('Invalid equipment history base');
  let log;
  try{
    log=git('log','--reverse','--raw','--no-abbrev','--no-renames','--format=@%H %as %s',
      ledger.through+'..HEAD','--','public/equipment','public/equipment-assets',
      'public/models/neuropixels-engineering/models','public/simulations/crystal-palace/working-models/');
  }catch{return false;}
  let meta;
  for(const line of log.split('\n')){
    if(line.startsWith('@')){
      const [sha,date,...subject]=line.slice(1).split(' ');
      meta={sha,date,msg:subject.join(' ').slice(0,180)};
    }else if(line.startsWith(':')&&meta){
      const [change,path]=line.split('\t'),list=paths.get(path);
      const [, , ,blob,op]=change.split(' ');
      if(list&&op!=='D'&&validSha(blob)&&list.at(-1)?.blob!==blob)
        list.push({...meta,blob});
    }
  }
  return true;
}

function assetInfo(path,versions,commit) {
  const file=readFileSync(join(root,path));
  const blob=gitId(file);
  const data=path.endsWith('.gz')?gunzipSync(file):file;
  const doc=JSON.parse(data.toString('ascii',0,4)==='glTF'?
    data.toString('utf8',20,20+data.readUInt32LE(12)):data.toString('utf8'));
  if(!doc.meshes?.length)throw Error('Missing model geometry in '+path);
  const history=[...versions];
  if(history.at(-1)?.blob!==blob)history.push({
    blob,msg:'Model changed in this build',sha:validSha(commit)?commit:null,date:null
  });
  return {doc,info:{path,history,blob,bytes:file.length,sha256:hash(data),meshes:doc.meshes.length,
    materials:doc.materials?.length||0,nodes:doc.nodes?.filter(n=>n.mesh!=null).length||0}};
}

export function catalogue(){
  const ledger=json('src/data/equipment-model-history.json');
  const hasHistory=existsSync(join(root,'.git'))&&extendHistory(ledger);
  const commit=process.env.CF_PAGES_COMMIT_SHA||process.env.GITHUB_SHA;
  const zones=json('src/data/equipment/zones.json');
  const equipment=zones.flatMap(z=>json('src/data/equipment/zones/'+z.id+'.json'));
  const scope=json('src/data/equipment-revisions.generated.json').records;
  const prototypes=json('src/data/equipment-prototypes-2026-11-27.json').devices;
  const updates=json('src/data/crystal-update.json').devices;
  const rooms=roomInventory();
  const routes=workflowIndex();
  const targets=JSON.parse(execFileSync(process.execPath,[
    join(root,'src/lib/crystal-palace/register/targets.mjs')
  ],{encoding:'utf8',maxBuffer:4*1024*1024}));
  const items=equipment.map(r=>{
    const id=r.id,history=ledger.assets[id],def=instrumentDefinition(id),runtime=def?.package;
    if(!history||!runtime)throw Error('Missing equipment history or Palace package for '+id);
    const {info:original,doc:originalDoc}=assetInfo('public'+def.original,history.original,commit);
    const {info:installed,doc:installedDoc}=assetInfo('public'+def.model,history.installed,commit);
    const definition={routes:def.routes,assembly:def.assembly,key:def.key};
    if(def.chassis)definition.chassis={limit:def.chassis.limit,required:def.chassis.required};
    const versions=new Set([...original.history,...installed.history].map(v=>v.blob)).size;
    const visits=routes.get(id)||[];
    const program=probeCommands(id,visits),benches=targets[id]||{};
    const controls=Object.values(def.joints).map(p=>({name:p.label,type:p.type}));
    const preview=scope.find(t=>t.id===id),prototype=prototypes.find(t=>t.id===id);
    const update=updates.find(t=>t.id===id);
    const releases=[];
    if(prototype)releases.push({type:'prototype',label:'Teaching prototype',href:prototype.href,
      scope:prototype.summary,hash:prototype.sha256});
    if(preview?.status==='ready'&&preview.entry)releases.push({type:'preview',
      label:preview.kind==='virtual'?'Revised exercise':'Documentary preview',
      href:'/equipment-revised/'+id+'/'+preview.entry,scope:preview.scope,hash:preview.sha256});
    if(update)releases.push({type:'update',label:'Lab update',href:update.href,scope:update.scope});
    const summary={name:r.name,model:r.model,purpose:r.purpose,geometry:r.geometryStatus,
      simulation:r.simulationStatus,simulator:r.simulator,inputs:r.inputs,outputs:r.outputs};
    const evidence={evidence:r.evidence,priority:r.priority,acceptance:r.acceptance,integration:r.integrationStatus};
    // Keep the original six fingerprints comparable with saved v1 snapshots.
    const tracking={
      original:original.blob,installed:installed.blob,
      releases:fingerprint(releases),controls:fingerprint([runtime,program,controls,benches]),
      workflows:fingerprint(visits),record:fingerprint([summary,def.mass]),
      definition:fingerprint([definition,def.joints,evidence,def.chassis?.select.toString()])
    };
    const item={id,...summary,...evidence,original,installed,versions,controls,program,visits,releases,benches,
      revision:runtime.sha256,mass:def.mass,tracking,definition};
    item.audit=functionalAudit(item,{originalDoc,installedDoc,rooms});
    tracking.audit=fingerprint(item.audit);
    return item;
  }).sort((a,b)=>a.id.localeCompare(b.id));
  const ids=new Set(items.map(t=>t.id));
  if(items.length!==ids.size)throw Error('Duplicate equipment station');
  for(const id of [...stationIds,...Object.keys(ledger.assets),...routes.keys(),...rooms.keys()]){
    if(!ids.has(id))throw Error('Unmatched equipment station '+id);
  }
  return {schema:1,through:ledger.through,hasHistory,releases:ledger.releases,zones,items};
}
