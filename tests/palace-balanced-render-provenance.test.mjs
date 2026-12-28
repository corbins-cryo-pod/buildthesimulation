import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createBalancedRenderProvenance} from '../src/lib/crystal-palace/balanced-render-provenance.js';

function fixture(){
  const scene=new T.Scene(),g=new T.Group();g.name='actual source fixture';scene.add(g);
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),3);mesh.name='fixture mesh';g.add(mesh);
  const camera=new T.PerspectiveCamera(),root={},calls=[];
  let target=null,t=0;
  const render={calls:0,triangles:0,points:0,lines:0,frame:0};
  const renderer={info:{render,memory:{geometries:1,textures:0},programs:[],update(count,mode,instances){
    assert.equal(this,renderer.info);calls.push(['update',count,mode,instances]);
    render.calls++;render.triangles+=count/3*instances;return 'update result';
  }},getContext:()=>({isContextLost:()=>false}),getRenderTarget:()=>target};
  renderer.renderBufferDirect=function(c,s,geometry,m,o,group){
    assert.equal(this,renderer);calls.push(['direct',c,s,geometry,m,o,group]);
    assert.equal(renderer.info.update(group?.count??geometry.index.count,4,o.count??1),'update result');
    return 'direct result';
  };
  const meta={time:17,profile:'balanced',assets:['palace','machines','forest'],lightingLoaded:true,nearbyDetail:0,
    viewport:[1100,800],drawingBuffer:[1033,566],dpr:1,camera,loaderHiddenBefore:true,documentHiddenBefore:false,canvasConnectedBefore:true};
  const qa=createBalancedRenderProvenance(renderer,scene,root,{limit:6,clock:()=>++t});
  qa.register(g,'source-fixture');
  return {scene,g,mesh,camera,root,calls,renderer,meta,qa,setTarget:t=>target=t};
}
test('opt-in wrapper preserves exact direct and info calls, group range and instances, canvas/shadow/other classification',()=>{
  const f=fixture(),{renderer,mesh,scene,camera,qa,meta}=f;
  const direct=renderer.renderBufferDirect,update=renderer.info.update;
  const ret=qa.capture(()=>{
    assert.equal(renderer.renderBufferDirect(camera,scene,mesh.geometry,mesh.material,mesh,{start:6,count:6,materialIndex:1}),'direct result');
    f.setTarget({width:256,height:256,texture:{id:9}});
    renderer.renderBufferDirect(camera,null,mesh.geometry,mesh.material,mesh,null);
    renderer.renderBufferDirect(camera,scene,mesh.geometry,mesh.material,mesh,null);
    renderer.renderBufferDirect(camera,new T.Scene(),mesh.geometry,mesh.material,mesh,null);
    return 42;
  },meta);
  assert.equal(ret,42);assert.equal(renderer.renderBufferDirect,direct);assert.equal(renderer.info.update,update);
  const v=qa.report.frames[0];assert.equal(v.completed,true);assert.equal(v.observed.length,4);
  assert.equal(v.loaderHiddenBefore,true);assert.equal(v.documentHiddenBefore,false);assert.equal(v.canvasConnectedBefore,true);
  assert.deepEqual(v.observed.map(d=>d.pass),['palace-canvas-color','shadow-or-filter','palace-offscreen-color','other-scene']);
  const first=v.observed[0];assert.equal(first.category,'source-fixture');assert.equal(first.topName,'actual source fixture');
  assert.deepEqual(first.actual,{count:6,mode:4,instances:3});assert.equal(first.geometry.effectiveStart,6);assert.equal(first.geometry.effectiveCount,6);
  assert.equal(f.calls.length,8);assert.equal(v.after.calls,4);assert.equal(v.observerErrors.length,0);
});
test('nested submissions attributed to their own direct stack and no direct assigned to unknown info call',()=>{
  const f=fixture(),{renderer,mesh,scene,camera,qa,meta}=f;
  const original=renderer.renderBufferDirect;let inner=false;
  renderer.renderBufferDirect=function(...args){
    if(!inner){inner=true;renderer.renderBufferDirect(camera,new T.Scene(),mesh.geometry,mesh.material,mesh,null);inner=false;}
    return original.apply(this,args);
  };
  qa.capture(()=>{renderer.renderBufferDirect(camera,scene,mesh.geometry,mesh.material,mesh,null);renderer.info.update(3,4,1);},meta);
  const frame=qa.report.frames[0];assert.deepEqual(frame.observed.map(d=>d.pass),['other-scene','palace-canvas-color']);
  assert.deepEqual(frame.unattributed,[{count:3,mode:4,instances:1}]);
});
test('actual exception propagates unchanged, wrappers restore, bounded capture stops measuring and never triggers another render',()=>{
  const {renderer,qa,meta}=fixture(),direct=renderer.renderBufferDirect,update=renderer.info.update,sentinel=new Error('original render error');
  assert.throws(()=>qa.capture(()=>{throw sentinel;},meta),e=>e===sentinel);
  assert.equal(renderer.renderBufferDirect,direct);assert.equal(renderer.info.update,update);assert.equal(qa.report.frames[0].completed,false);
  let renders=0;for(let i=0;i<8;i++)qa.capture(()=>++renders,meta);
  assert.equal(renders,8);assert.equal(qa.report.frames.length,6);assert.equal(qa.done(),true);
});
test('wireframe/generated and batched offsets are explicitly unresolved, never claimed from source range',()=>{
  const {renderer,mesh,qa,meta,camera,scene}=fixture();mesh.material.wireframe=true;
  qa.capture(()=>renderer.renderBufferDirect(camera,scene,mesh.geometry,mesh.material,mesh,null),meta);
  assert.equal(qa.report.frames[0].observed[0].geometry.effectiveStart,null);
});

test('first ready pre-overlay submission is recorded separately without changing either visibility or render cadence',()=>{
  const {qa,meta}=fixture();let calls=0;
  qa.capture(()=>++calls,{...meta,loaderHiddenBefore:false});
  for(let i=0;i<5;i++)qa.capture(()=>++calls,meta);
  assert.equal(calls,6);assert.equal(qa.report.frames[0].loaderHiddenBefore,false);
  assert.equal(qa.report.frames.slice(1).filter(f=>f.loaderHiddenBefore===true&&f.documentHiddenBefore===false&&f.canvasConnectedBefore===true).length,5);
});

test('bounded shadow evidence uses same actual capture and caster submission, no extra draws, flags or geometry writes',()=>{
  const f=fixture(),{renderer,mesh,camera,qa,meta}=f;
  f.setTarget({width:2048,height:2048,texture:{id:53}});
  mesh.position.set(1,2,3);mesh.updateMatrixWorld(true);
  const old=Array.from(mesh.instanceMatrix.array),readShadow=()=>({globalNeedsUpdate:true,lightNeedsUpdate:true});
  qa.noteShadow('invalidate',{reason:'fixture-owner',wasDirty:false});
  qa.noteShadow('schedule',{requested:true,dirty:true,deltaSquared:0});
  qa.capture(()=>renderer.renderBufferDirect(camera,null,mesh.geometry,mesh.material,mesh,null),{...meta,readShadow,environment:{hour:14.5,targetHour:14.5,clock:true}});
  const r=qa.report.frames[0],w=r.observed[0].shadowWitness;
  assert.deepEqual(w.objectWorld,mesh.matrixWorld.elements);assert.deepEqual(w.cameraWorld,camera.matrixWorld.elements);
  assert.deepEqual(w.instanceMatrix.prefix,old);assert.equal(w.instanceMatrix.completeActivePrefix,true);
  assert.equal(w.index.rawSample.length,12);assert.equal(w.position.rawSample.length,12);
  assert.equal(w.sourceMaterials[0].id,mesh.material.id);assert.equal(w.depthMaterial.id,mesh.material.id);
  assert.deepEqual(r.shadowBefore,r.shadowAfter);assert.equal(r.shadowEnvironment.clock,true);
  assert.equal(qa.report.shadow.events.length,2);assert.equal(qa.report.shadow.events[1].nextOrdinal,1);
  assert.deepEqual(Array.from(mesh.instanceMatrix.array),old);assert.equal(f.calls.length,2);
  for(let i=0;i<5;i++)qa.capture(()=>null,meta);
  assert.equal(qa.noteShadow.active(),false);qa.noteShadow('invalidate',{reason:'later'});assert.equal(qa.report.shadow.events.length,2);
});
test('daylight actual stock schedule trace retains dirty/direction policy and records flags without changing ordinary path',async()=>{
  const {createPalaceDaylight}=await import('../src/lib/crystal-palace/palace-daylight.js');
  const mk=()=>({shadowMap:{enabled:false,autoUpdate:true,needsUpdate:false},xr:{isPresenting:false}});
  const events=[],trace=(kind,fields)=>events.push({kind,...fields});trace.active=()=>true;
  const a=mk(),b=mk(),sceneA=new T.Scene(),sceneB=new T.Scene();
  const traced=createPalaceDaylight({scene:sceneA,renderer:a,detailed:true,shadowEvidence:trace});
  const normal=createPalaceDaylight({scene:sceneB,renderer:b,detailed:true});
  assert.equal(normal.shadowState,null);assert.equal(a.shadowMap.needsUpdate,b.shadowMap.needsUpdate);
  assert.equal(traced.sun.shadow.needsUpdate,normal.sun.shadow.needsUpdate);
  assert.ok(events.some(e=>e.kind==='schedule'&&e.requested&&e.dirty));
  a.shadowMap.needsUpdate=b.shadowMap.needsUpdate=false;traced.sun.shadow.needsUpdate=normal.sun.shadow.needsUpdate=false;
  traced.invalidateShadows('fixture-same-owner');normal.invalidateShadows();
  await new Promise(r=>setTimeout(r,160));traced.update(14.5,0,0);normal.update(14.5,0,0);
  assert.ok(events.some(e=>e.kind==='invalidate'&&e.reason==='fixture-same-owner'));
  assert.equal(a.shadowMap.needsUpdate,b.shadowMap.needsUpdate);assert.equal(traced.sun.shadow.needsUpdate,normal.sun.shadow.needsUpdate);
  assert.equal(traced.shadowState().dirty,false);
  assert.ok(events.some(e=>e.kind==='schedule'&&e.requested&&e.dirty&&e.elapsed>=140));
  a.shadowMap.needsUpdate=b.shadowMap.needsUpdate=false;traced.sun.shadow.needsUpdate=normal.sun.shadow.needsUpdate=false;
  await new Promise(r=>setTimeout(r,160));traced.update(15,0,0);normal.update(15,0,0);
  assert.ok(events.some(e=>e.kind==='schedule'&&e.requested&&e.dirty===false&&e.deltaSquared>1e-6&&e.elapsed>=140));
  assert.equal(a.shadowMap.needsUpdate,b.shadowMap.needsUpdate);assert.equal(traced.sun.shadow.needsUpdate,normal.sun.shadow.needsUpdate);
  traced.dispose();normal.dispose();
});
