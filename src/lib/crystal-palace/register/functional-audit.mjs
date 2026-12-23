// Node-only publication checks. No renderer, browser storage or live work order.
// A valid address identifies a drawable, not necessarily a movable control.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {Group,PropertyBinding,Vector3} from 'three';
import {createEquipmentTargets} from '../equipment-targets.js';
import {instrumentDefinition} from '../instrument-definitions.js';
import {createBenchSave,createInstrumentClock,stepMs} from '../instrument-session.js';
import {adaptInstrument,originalInstrumentProgram} from '../instrument-package.js';
import {commandsFor} from '../instrument-probe.js';
import viewpoints from '../control-viewpoints.json' with {type:'json'};
import {phaseFixtures} from '../foundry/probe-fixtures.js';
import {lines} from '../../../../public/simulations/foundry/probe-catalog.js';
import {nativeStep,nativeModel,nativePose} from '../../../../public/simulations/foundry/probe-native-map.js';
import {adapterName} from '../../../../public/simulations/foundry/probe-adapter.js';
import {drawerName} from '../../../../public/simulations/foundry/probe-drawer.js';

const finite=(xs,n)=>Array.isArray(xs)&&xs.length===n&&xs.every(Number.isFinite);
const named=s=>typeof s==='string'&&!!s.trim();
const boundsOK=b=>finite(b,6)&&b.slice(0,3).every((x,i)=>x<b[i+3]);
const digest=data=>createHash('sha256').update(data).digest('hex');
const byRoute=new Map(lines.map(line=>[line.key,line]));
const scene=doc=>doc.scenes[doc.scene??0];
function glb(data){
  if(data.toString('ascii',0,4)!=='glTF'||data.readUInt32LE(8)!==data.length)throw Error('Invalid GLB');
  return JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)));
}

// Inspect both streamed grab tiers, independent of the working model. Verify
// that the actual grips contain geometry and carry the same calibrated axes.
export function roomInventory(base='public/models/crystal-palace-vr'){
  const rooms=new Map();
  function read(doc,roots,tier){
    function visit(i,station,part){
      const node=doc.nodes[i],meta=node.extras??{};
      if(meta.equipmentId){
        const id=meta.equipmentId;
        if(!rooms.has(id))rooms.set(id,{});
        const pair=rooms.get(id);
        if(station||pair[tier])throw Error('Duplicate room station '+id+' in '+tier);
        station=pair[tier]={meta,body:false,joints:{}};
      }
      if(meta.equipmentPart){
        if(!station||part||station.joints[meta.equipmentPart])throw Error('Duplicate or unowned grip '+node.name);
        part=station.joints[meta.equipmentPart]={spec:meta.equipmentPartSpec,mesh:false};
      }
      if(station&&node.mesh!=null&&doc.meshes[node.mesh]?.primitives.some(p=>doc.accessors[p.indices]?.count>=3)){
        if(part)part.mesh=true;else station.body=true;
      }
      for(const child of node.children??[])visit(child,station,part);
    }
    for(const i of roots)visit(i);
  }
  const overview=glb(readFileSync(join(base,'machines-grab.glb')));
  for(const i of scene(overview).nodes){
    const cell=overview.nodes[i].extras.equipmentCell;
    read(overview,[i],'overview');
    const detail=glb(readFileSync(join(base,'equipment-grab',cell+'.glb')));
    read(detail,scene(detail).nodes,'detail');
  }
  return rooms;
}

function geometry(doc){
  const reached=new Set();
  function walk(i){
    if(reached.has(i)||!doc.nodes[i])return false;
    reached.add(i);
    return (doc.nodes[i].children??[]).every(walk);
  }
  if(!scene(doc)?.nodes?.every(walk))return false;
  const valid=p=>{
    const pos=doc.accessors[p.attributes?.POSITION];
    const indices=p.indices==null?pos:doc.accessors[p.indices];
    return pos?.type==='VEC3'&&pos.count>0&&indices?.count>0&&indices.count%3===0&&
      (p.mode??4)===4&&!!doc.materials?.[p.material];
  };
  return doc.nodes.some(n=>n.mesh!=null)&&doc.nodes.every((n,i)=>{
    if(n.mesh==null)return true;
    const primitives=doc.meshes[n.mesh]?.primitives;
    return reached.has(i)&&primitives?.length&&primitives.every(valid);
  });
}

function bindings(doc,errors){
  const placed=boundsOK(scene(doc)?.extras?.equipmentBounds);
  if(!placed)errors.push('Missing or invalid placement bounds.');
  const used=new Set(),indices=new Set(),duplicate=new Set(),collision=new Set();
  const nodes=doc.nodes.filter(node=>node.mesh!=null);
  for(const node of nodes){
    const {benchMeshKey:key,benchMeshIndex:index}=node.extras||{};
    if(used.has(key))duplicate.add(key);
    if(indices.has(index))collision.add(index);
    used.add(key);indices.add(index);
  }
  const bound=nodes.filter(node=>{
    const {benchMeshKey:key,benchMeshIndex:index}=node.extras||{};
    return named(key)&&!duplicate.has(key)&&Number.isSafeInteger(index)&&index>=0&&index<nodes.length&&
      !collision.has(index)&&doc.meshes[node.mesh]?.primitives?.length>0;
  }).length;
  const parts=nodes.length,invalid=parts-bound;
  if(invalid)errors.push(invalid+' installed meshes have missing or conflicting live addresses.');
  return {parts,bound,invalid,placed};
}

// Vite emits +0 for JSON negative zero. Normalize only the signed zeros in
// physical coordinates so that a real pivot or stroke change still fails.
function jointSpec(spec){
  if(!spec)return null;
  const positiveZero=x=>Object.is(x,-0)?0:x;
  return {...spec,axis:spec.axis?.map(positiveZero),pivot:spec.pivot?.map(positiveZero),
    min:positiveZero(spec.min),max:positiveZero(spec.max)};
}

// Exercise the production grip reducer on the authored room joints. A finite
// viewpoint is evidence of a target, not evidence of reach in a headset.
function mechanisms(def,pair,original,errors){
  const {id,joints}=def,specs=Object.entries(joints);
  const detail=pair?.detail,meta=detail?.meta;
  const room=!!detail?.body&&isDeepStrictEqual(detail,pair.overview)&&
    boundsOK(meta.equipmentBounds)&&boundsOK(meta.equipmentLocalBounds)&&finite(meta.equipmentBasis,16)&&
    Object.keys(detail.joints).length===specs.length&&specs.every(([key,def])=>
      detail.joints[key]?.mesh&&isDeepStrictEqual(jointSpec(detail.joints[key].spec),jointSpec({key,...def})));
  if(!room)errors.push('Room geometry or joint metadata disagree between grab tiers and the station definition.');
  if(!room||!specs.length)return {room,joints:0,grips:0};
  const views=viewpoints.find(v=>v.station===id)?.surfaces||[];
  const targets=createEquipmentTargets();
  const root=new Group(),moving=new Map();
  root.userData=meta;
  let passed=0,grips=0;
  for(const [key,def] of specs){
    if(!original.nodes.some(n=>n.name===key&&(n.mesh!=null||n.children?.length))||
      !['slide','hinge'].includes(def.type)||!finite(def.axis,3)||!finite(def.pivot,3)||
      Math.abs(Math.hypot(...def.axis)-1)>1e-4||!finite([def.min,def.max],2)||!(def.min===0&&def.max>0)){
      errors.push('Invalid travel definition or missing source assembly for '+key+'.');
      continue;
    }
    const node=new Group();
    node.userData.equipmentPart=key;root.add(node);moving.set(key,node);
    if(views.some(s=>s.part===key&&finite(s.eye,2)&&finite(s.target,3)))grips++;
    else errors.push('No grip viewpoint for '+def.label+'.');
  }
  try{
    targets.register(root);
    for(const [key,node] of moving){
      const def=joints[key],point=new Vector3().fromArray(def.pivot);
      const session=targets.begin({stationId:id,partId:key,point});
      const neutral=node.matrix.clone();
      session.toggle();session.release();
      const moved=node.matrix.clone(),saved=targets.snapshot();
      targets.reset(id+'/'+key);
      const reset=node.matrix.equals(neutral);
      targets.restore(saved);
      if(reset&&!moved.equals(neutral)&&node.matrix.equals(moved)&&saved[id]?.parts[key]===def.max)passed++;
      else errors.push('Travel or restore failed on '+def.label+'.');
    }
  }catch{errors.push('Room joint exercise could not finish.');}
  finally{targets.dispose();}
  return {room,joints:passed,grips};
}

// Native seats use landmarks in the full exercise models. The resting GLB
// may have flattened these parents or removed the training coupon entirely.
// Reconstruct the authored transforms only, keeping separate GLBs separate.
function receiverModels(html,source,dir){
  const models=Array.from(html.matchAll(/Z2xURgIA[A-Za-z0-9+/=]+/g),m=>Buffer.from(m[0],'base64'));
  for(const [,file] of source.matchAll(/\.load\(["']([a-zA-Z0-9_-]+\.glb)["']/g))
    models.push(readFileSync(join(dir,file)));
  return models.map(bytes=>{
    const doc=glb(bytes);
    function build(i){
      const node=doc.nodes[i],obj=new Group();
      obj.name=PropertyBinding.sanitizeNodeName(node.name||'');
      if(node.matrix)obj.matrix.fromArray(node.matrix).decompose(obj.position,obj.quaternion,obj.scale);
      else{
        if(node.translation)obj.position.fromArray(node.translation);
        if(node.rotation)obj.quaternion.fromArray(node.rotation);
        if(node.scale)obj.scale.fromArray(node.scale);
      }
      for(const child of node.children??[])obj.add(build(child));
      return obj;
    }
    const root=new Group();
    for(const i of scene(doc).nodes)root.add(build(i));
    root.updateMatrixWorld(true);
    return root;
  });
}
function hasSeat(step,models){
  const model=nativeModel(step,models);
  return !!model&&[0,.25,.5,.75,1].every(t=>{
    const pose=nativePose(step,t,step.station,model);
    // The spin chuck seats before its lid finishes closing.
    return pose?.visible&&(t!==0||!pose.seated)&&(t!==1||pose.seated)&&
      finite(pose.position,3)&&finite(pose.rotation,3)&&
      pose.fit?.defaultWitness===false&&pose.nodeOps.every(op=>model.getObjectByName(op.name));
  });
}

function probeChecks(item,errors){
  const {id,visits,program}=item,nativeSteps=[];
  let handoffs=0,incompatible=0,reviews=0,adapters=0,fixture=0,record=0;
  for(const v of visits.filter(v=>v.group==='Foundry')){
    const line=byRoute.get(v.key),step=line?.steps[v.stop-1];
    const info=step&&nativeStep(step);
    if(info?.id!==id||info.kind!==v.kind||v.total!==line.steps.length||step.title!==v.task){
      errors.push('Mismatched probe route '+v.key+' at stop '+v.stop+'.');
      continue;
    }
    if(v.kind==='native'){
      nativeSteps.push(step);
      if(info.adapter)adapters++;
    }else if(v.kind==='fixture'){
      fixture++;
      const mount=phaseFixtures.has(id)?phaseFixtures.label(id):drawerName(id)||adapterName(id);
      if(!mount||v.mount!==mount)errors.push('Unregistered fixture at '+v.key+' stop '+v.stop+'.');
    }else{
      // Classify once. A size limit on an external handoff does not constitute
      // another missed machine operation.
      record++;
      if(step.mode==='external'||!step.equipmentId)handoffs++;
      else if(step.nonphysical||step.mode==='review')reviews++;
      else if(step.fit.status==='incompatible')incompatible++;
      else errors.push('Missing handoff reason at '+v.key+' stop '+v.stop+'.');
    }
  }
  const expected=commandsFor(id).map(({phase,command})=>[phase,command]);
  const commands=program.filter(([phase,key])=>named(phase)&&named(key)).length;
  if((nativeSteps.length&&!commands)||commands!==program.length||commands&&!isDeepStrictEqual(program,expected))
    errors.push('Probe action sequence disagrees with the operator controls.');
  return {native:nativeSteps.length,nativeSteps,adapters,fixture,record,handoffs,reviews,incompatible,commands};
}

// The site build materializes the revision payload before this step. A raw
// checkout, such as a pre-build unit test, may not have done so yet.
function checkPackage(item,spec,nativeSteps,base,errors){
  const dispatch=spec.dispatch?.length||0;
  const preview=item.releases.find(r=>r.type==='preview');
  const result={packageValid:false,dispatch,receivers:nativeSteps.length?null:0};
  if(!dispatch||spec.sha256!==item.revision||!preview){
    errors.push('No matching operator package for this revision.');
    return result;
  }
  try{
    const bytes=readFileSync(join(base,item.id,spec.entry));
    if(digest(bytes)!==preview.hash)throw Error('entry digest');
    const html=bytes.toString().replace(/\r\n?/g,'\n');
    const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/ig)];
    const script=scripts.find(([,tag,text])=>spec.script?
      tag.match(/\bsrc\s*=\s*["']?([^\s"'?>]+)/i)?.[1]===spec.script:
      text.includes('Multiple instances of Three.js'));
    if(!script)throw Error('entry');
    const published=spec.script?readFileSync(join(base,item.id,spec.script),'utf8').replace(/\r\n?/g,'\n'):script[2];
    const source=originalInstrumentProgram(item.id,published);
    if(digest(source)!==spec.sha256)throw Error('script digest');
    const adapted=adaptInstrument(source,spec);
    for(const [key,n] of Object.entries({command:dispatch,hits:2,model:1,renderer:1})){
      if(adapted.split('window.palaceBench.'+key+'(').length!==n+1)throw Error('adapter hook');
    }
    result.packageValid=true;
    if(nativeSteps.length){
      const models=receiverModels(html,source,join(base,item.id));
      result.receivers=nativeSteps.filter(step=>hasSeat(step,models)).length;
      if(result.receivers!==nativeSteps.length)errors.push('Missing native receiver landmarks or invalid seating path.');
    }
  }catch(error){
    if(error.code==='ENOENT')result.packageValid=null;
    else errors.push(result.packageValid?'Receiver model could not be inspected.':'Exercise revision or room adapter mismatch.');
  }
  return result;
}

function sessionChecks({id,revision},key,errors){
  const memory=new Map(),store={getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,value)};
  const win={performance:{},setTimeout,clearTimeout,setInterval,clearInterval};
  const timer=createInstrumentClock();
  timer.install(win);timer.start();
  const before=win.performance.now();
  let calls=0;
  win.setTimeout(()=>calls++,2*stepMs);
  timer.advance();
  const waiting=calls===0;
  timer.advance();
  const clock=waiting&&calls===1&&win.performance.now()-before===2*stepMs;
  const live=createBenchSave(id,revision,store),stale=createBenchSave(id,revision,store);
  live.events.push([1,'part',1,0,0,1,0,0,-1,false,true],[2,'release',1,false]);
  const written=live.save(timer.step);
  const resumed=createBenchSave(id,revision,store);
  const saveRestore=written&&memory.has(key)&&resumed.end===2&&isDeepStrictEqual(resumed.events,live.events);
  const other=createBenchSave(id,revision+'-other',store);
  const revisionGuard=saveRestore&&other.end===0&&other.events.length===0;
  stale.events.push([1,'panel',0,'test']);
  const current=memory.get(key);
  const conflictGuard=saveRestore&&!stale.save(1)&&memory.get(key)===current;
  if(!clock)errors.push('The simulation clock missed its scheduled event.');
  if(!saveRestore)errors.push('A two-event bench log failed to round trip.');
  if(!revisionGuard)errors.push('Isolation between bench revisions failed.');
  if(!conflictGuard)errors.push('A stale bench could overwrite a newer save.');
  return {clock,saveRestore,revisionGuard,conflictGuard};
}

export function functionalAudit(item,{originalDoc,installedDoc,rooms,exerciseRoot='public/equipment-revised'}){
  const {id,visits,benches}=item,errors=[],def=instrumentDefinition(id);
  const rows=Object.values(benches).flat();
  const count=kind=>rows.filter(([type])=>type===kind).length;
  const invalidTargets=rows.filter(([type,label,key])=>!['control','slot','item','screen'].includes(type)||
    !named(label)||(type!=='screen'&&!named(key))).length;
  const phase=visits.filter(v=>v.kind==='phase'),tours=visits.filter(v=>v.kind==='tour').length;
  if(invalidTargets)errors.push(invalidTargets+' phase targets need labels or action keys.');
  if(!isDeepStrictEqual(phase,def.routes)||phase.some(v=>!benches[v.group]?.length)||
      Object.keys(benches).some(g=>!phase.some(v=>v.group===g)))
    errors.push('Phase registrations disagree with the station routes.');
  // Check names in the installed model. The scene loader also checks the
  // vertical limits at run time before replacing the temporary support.
  let chassis=null;
  if(def.chassis){
    const {required,select,limit}=def.chassis;
    const names=new Set(installedDoc.nodes.filter(n=>n.mesh!=null)
      .map(n=>PropertyBinding.sanitizeNodeName(n.name||'')).filter(name=>select.test(name)));
    const missing=required.filter(name=>!names.has(name));
    chassis=Number.isFinite(limit)&&limit>0&&required.length>0&&!missing.length;
    if(!chassis)errors.push(missing.length?'Missing installed chassis members · '+missing.join(', ')+'.':
      'Invalid chassis selection or height limit.');
  }
  const geometryValid=geometry(originalDoc)&&geometry(installedDoc);
  if(!geometryValid)errors.push('A model has detached meshes, invalid triangles or missing materials.');
  if(!Number.isFinite(def.mass.kg)||def.mass.kg<=0)errors.push('No positive room mass.');
  const {nativeSteps,...probe}=probeChecks(item,errors);
  const checks={
    geometryValid,chassis,...bindings(installedDoc,errors),...mechanisms(def,rooms.get(id),originalDoc,errors),
    ...checkPackage(item,def.package,nativeSteps,exerciseRoot,errors),...sessionChecks(item,def.key,errors),
    controls:count('control'),slots:count('slot'),screens:count('screen'),objects:count('item'),
    invalidTargets,phase:phase.length,tours,...probe
  };
  const {native,fixture,record,handoffs,reviews,incompatible}=probe;
  const standalone=!phase.length&&!native&&!fixture&&!record;
  const findings=[...errors];
  if(checks.packageValid===null)findings.push('Exercise files unavailable for this build.');
  if(standalone)findings.push('No phase or probe route references this station.');
  if(record)findings.push('Record only · '+[
    handoffs&&handoffs+' outside or unassigned',reviews&&reviews+' for review',incompatible&&incompatible+' incompatible'
  ].filter(Boolean).join(', ')+'.');
  if(fixture)findings.push(fixture+' probe '+(fixture===1?'stop uses a fixture.':'stops use fixtures.'));
  const status=errors.length?'error':checks.packageValid===null?'unverified':
    record?'record':fixture?'fixture':standalone?'standalone':'linked';
  return {...checks,status,findings};
}
