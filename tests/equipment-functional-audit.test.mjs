import assert from 'node:assert/strict';
import {test} from 'node:test';
import {existsSync,readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {unpack} from '../scripts/unpack-equipment-revisions.mjs';
import {GET} from '../src/pages/simulations/equipment/model-index.json.js';
import {instrumentDefinition,stationIds} from '../src/lib/crystal-palace/instrument-definitions.js';
import {functionalAudit,roomInventory} from '../src/lib/crystal-palace/register/functional-audit.mjs';
import {lines} from '../public/simulations/foundry/probe-catalog.js';

// CI may run before the Astro hook which materializes the pinned exercises.
if(!existsSync('public/equipment-revised'))await unpack('payloads/equipment-revised','public/equipment-revised');
const {items}=await (await GET()).json();
const sum=key=>items.reduce((n,r)=>n+r.audit[key],0);
const station=id=>items.find(r=>r.id===id);
const stops=items.flatMap(r=>r.visits.filter(v=>v.group==='Foundry').map(v=>({...v,id:r.id})));

test('each actual model, working mesh, grab tier, package and bench log is checked by station ID',()=>{
  assert.equal(items.length,199);
  assert.deepEqual(items.map(r=>r.id),stationIds);
  for(const r of items){
    const a=r.audit,def=instrumentDefinition(r.id);
    assert.equal(r.original.path,'public'+def.original);
    assert.equal(r.installed.path,'public'+def.model);
    assert.equal(r.revision,def.package.sha256);
    assert.equal(r.definition.key,def.key);
    assert.equal(r.definition.assembly,def.assembly);
    assert.equal(a.chassis,def.chassis?true:null);
    if(def.chassis)assert.deepEqual(r.definition.chassis,{limit:def.chassis.limit,required:def.chassis.required});
    assert.deepEqual(r.definition.routes,def.routes);
    assert.match(r.tracking.audit,/^[a-f0-9]{20}$/);
    assert.match(r.tracking.definition,/^[a-f0-9]{20}$/);
    assert.match(r.evidence,/^[ABC]$/);
    assert.match(r.priority,/^P[123]$/);
    assert.ok(r.acceptance);
    for(const key of ['geometryValid','room','placed','packageValid','clock','saveRestore','revisionGuard','conflictGuard'])
      assert.equal(a[key],true,r.id+' · '+key+' · '+a.findings.join(' '));
    assert.equal(a.dispatch,def.package.dispatch.length);
    assert.equal(a.bound,r.installed.nodes);
    assert.equal(a.invalid,0);
    assert.equal(a.joints,r.controls.length);
    assert.equal(a.grips,a.joints);
    assert.equal(a.invalidTargets,0);
    assert.equal(a.controls+a.slots+a.objects+a.screens,Object.values(r.benches).flat().length);
    assert.equal(a.phase,r.definition.routes.length);
    assert.equal(a.commands,r.program.length);
    assert.equal(a.receivers,a.native,r.id);
    assert.equal(a.handoffs+a.reviews+a.incompatible,a.record);
    assert.equal(a.status,a.record?'record':a.fixture?'fixture':
      a.phase||a.native?'linked':'standalone',r.id+' · '+a.findings.join(' '));
  }
  assert.equal(sum('bound'),21493);
  assert.equal(sum('joints'),18);
});

test('all route decisions are attributable, including the Masmanidis aligner, workholder and limits',()=>{
  assert.equal(new Set(stops.map(v=>v.key+'/'+v.stop)).size,stops.length);
  assert.equal(stops.length,lines.reduce((n,line)=>n+line.steps.length,0));
  assert.equal(sum('native')+sum('fixture')+sum('record'),stops.length);
  assert.equal(sum('receivers'),sum('native'));
  assert.ok(sum('adapters')>0&&sum('adapters')<sum('native'));
  const reference=stops.filter(v=>v.key==='03').sort((a,b)=>a.stop-b.stop);
  assert.equal(reference.length,18);
  assert.deepEqual(reference.filter(v=>v.kind==='native').map(v=>[v.stop,v.id]),
    [[2,'03-07'],[5,'03-07'],[6,'02-01'],[14,'08-02'],[17,'05-07']]);
  assert.deepEqual(reference.filter(v=>v.kind==='record').map(v=>v.stop),[1,3,9,13]);
  assert.equal(station('08-02').audit.receivers,1);
  assert.ok(station('03-01').audit.incompatible>0);
  assert.ok(station('01-01').audit.handoffs>0);
  assert.ok(station('01-01').audit.reviews>0);
});

function loadModel(path){
  const data=path.endsWith('.gz')?gunzipSync(readFileSync(path)):readFileSync(path);
  return JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)));
}
const rooms=roomInventory();
const aligner=station('02-01');
const docs=()=>({rooms,originalDoc:loadModel(aligner.original.path),installedDoc:loadModel(aligner.installed.path)});

test('a pre-build checkout leaves package and native seating unverified',()=>{
  const result=functionalAudit(aligner,{...docs(),exerciseRoot:'public/no-such-exercise-directory'});
  assert.equal(result.status,'unverified');
  assert.equal(result.packageValid,null);
  assert.equal(result.receivers,null);
  assert.equal(result.geometryValid,true);
  assert.equal(result.saveRestore,true);
});

test('the audit flags duplicate live addresses, unattached material, bad bounds and missing grip geometry',()=>{
  const data=docs();
  data.rooms=new Map(rooms);
  const pair=structuredClone(rooms.get(aligner.id));
  pair.detail.joints.transport.mesh=false;
  data.rooms.set(aligner.id,pair);
  const d=data.installedDoc,meshes=d.nodes.filter(n=>n.mesh!=null);
  meshes[1].extras.benchMeshKey=meshes[0].extras.benchMeshKey;
  d.scenes[d.scene??0].extras.equipmentBounds[3]=NaN;
  data.originalDoc.meshes[0].primitives[0].material=-1;
  const result=functionalAudit(aligner,data);
  assert.equal(result.status,'error');
  assert.equal(result.room,false);
  assert.equal(result.invalid,2);
  assert.equal(result.placed,false);
  assert.equal(result.geometryValid,false);
});

test('a bad package revision, invalid phase target and incorrect probe mount cannot pass by count alone',()=>{
  const bad=structuredClone(aligner);
  bad.revision='0'.repeat(64);
  bad.program[0][1]='missing';
  bad.benches['Phase II'][0][1]='';
  bad.visits.find(v=>v.kind==='native').kind='fixture';
  const result=functionalAudit(bad,docs());
  assert.equal(result.status,'error');
  assert.equal(result.packageValid,false);
  assert.equal(result.invalidTargets,1);
  assert.match(result.findings.join(' '),/action sequence/);
  assert.match(result.findings.join(' '),/Mismatched probe route/);
});

test('Vite and Node agree when an authored joint axis has a signed zero',()=>{
  const data=docs();
  data.rooms=new Map(rooms);
  const pair=JSON.parse(JSON.stringify(rooms.get(aligner.id)));
  data.rooms.set(aligner.id,pair);
  assert.equal(functionalAudit(aligner,data).room,true);
  for(const tier of [pair.overview,pair.detail])tier.joints.transport.spec.axis[0]+=.00001;
  assert.equal(functionalAudit(aligner,data).room,false);
});

test('a hybrid station requires all selected chassis landmarks in the installed mesh',()=>{
  const data=docs();
  const name=aligner.definition.chassis.required[0];
  for(const n of data.installedDoc.nodes)if(n.name===name)n.name='other';
  const result=functionalAudit(aligner,data);
  assert.equal(result.status,'error');
  assert.equal(result.chassis,false);
  assert.ok(result.findings.some(message=>message.includes(name)));
});
