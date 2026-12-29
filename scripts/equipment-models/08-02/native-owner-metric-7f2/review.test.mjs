// Pure prospective observer protocol regression; no browser claim.
import assert from 'node:assert/strict';
import test from 'node:test';
import {pathToFileURL} from 'node:url';
import {createNativeMetricReview,POSES,SOURCE_FRAME} from './review.mjs';
import {assertExactBytes} from './source-basis.mjs';
import {createHash} from 'node:crypto';
const T=await import(pathToFileURL(process.env.BTS_PRODUCT_ROOT+'/node_modules/three/build/three.module.js').href);
function fixture(){
 const win=new EventTarget(),rect={left:100,top:100,width:1600,height:1200,x:100,y:100};
 const canvas={width:1600,height:1200,clientWidth:1600,clientHeight:1200,getBoundingClientRect:()=>rect};
 const gl={drawingBufferWidth:1600,drawingBufferHeight:1200,isContextLost:()=>false};
 Object.assign(globalThis,{window:win,document:{hidden:false,elementFromPoint:()=>canvas},innerWidth:2200,innerHeight:1600,devicePixelRatio:1});
 const records=new Map([['bts.instrument.08-02.session.v2','exact fixture'],['palace.foundry.1','bench']]);Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>records.get(k)??null},configurable:true,writable:true});
 const scene=new T.Scene(),anchor=new T.Group(),group=new T.Group(),installed=new T.Group();scene.add(anchor,installed);anchor.add(group);
 anchor.matrixAutoUpdate=false;anchor.matrix.fromArray(SOURCE_FRAME.matrix);
 const mesh=new T.Mesh(new T.BoxGeometry(.68,.53,.7),new T.MeshBasicMaterial());mesh.name='source';group.add(mesh);scene.updateMatrixWorld(true);
 let calls=0,callbacks=0,eligible=true,owner={owner:Symbol(),claim:{},session:{},lease:{},journal:{},installed,group,anchor,source:SOURCE_FRAME.source,placement:SOURCE_FRAME.placement,matrix:group.matrixWorld.elements.slice(),revision:1,accepted:1,bankRevision:1};
 const original=function(){callbacks++};mesh.onAfterRender=original;
 const normal=new T.PerspectiveCamera(60,4/3,.01,100);normal.position.set(5,2,5);normal.lookAt(0,0,0);normal.updateMatrixWorld(true);normal.updateProjectionMatrix();
 const renderer={domElement:canvas,getContext:()=>gl,info:{render:{frame:0}}};
 const q=createNativeMetricReview({T,renderer,scene,canvas,enabled:true,owner:()=>owner,eligible:()=>eligible});
 const render=c=>{calls++;renderer.info.render.frame++;mesh.onAfterRender(renderer,scene,c,mesh.geometry,mesh.material,null);};
 return {q,normal,mesh,original,records,get calls(){return calls},get callbacks(){return callbacks},draw:()=>q.draw(normal,render),set eligible(v){eligible=v},set owner(v){owner=v},get owner(){return owner},win};
}
test('ordinary plus each metric uses one natural render: camera changes only, source callback restored, raw/owner exact',()=>{
 const f=fixture();f.eligible=false;f.draw();assert.equal(f.q.read().status,'idle');f.eligible=true;f.draw();const normal=f.q.read().ordinary.camera;
 for(const name of Object.keys(POSES)){
  assert.equal(f.q.request(name),true);const prev=f.calls;f.draw();assert.equal(f.calls,prev+1);assert.equal(f.mesh.onAfterRender,f.original);
  const q=f.q.read();assert.equal(q.status,'active');assert.equal(q.last.pose,name);assert.equal(q.last.draws[0].uuid,f.mesh.uuid);assert.deepEqual(q.last.raw,['exact fixture','bench']);assert.deepEqual(q.last.normal,normal);
  assert.equal(f.q.release(),true);f.draw();assert.equal(f.q.read().status,'idle');assert.deepEqual(f.q.read().ordinary.camera,normal);
 }assert.equal(f.calls,f.callbacks);f.q.dispose();
});
test('changed raw before paint is refused without source callback left installed or secondary render',()=>{
 const f=fixture();f.draw();assert(f.q.request('front'));f.records.set('bts.instrument.08-02.session.v2','peer drift');const prev=f.calls;f.draw();assert.equal(f.calls,prev+1);assert.equal(f.mesh.onAfterRender,f.original);assert.equal(f.q.read().last,null);assert.equal(f.q.read().status,'restoring');f.draw();assert.equal(f.q.read().status,'failed');assert.equal(f.q.request('rear'),false);f.q.dispose();
});
test('prior unparked eligibility, mutated owner, wrong pose, technical input refuse without product action',()=>{
 const f=fixture();f.draw();const ordinary=f.q.read().ordinary;assert.equal(f.q.request('fit'),false);assert.equal(f.q.read().status,'idle');f.eligible=false;assert.equal(f.q.request('rear'),false);
 assert.equal(f.q.read().status,'restoring');assert.equal(f.q.read().error,'Owner/raw no longer current');assert.equal(f.q.read().last,null);f.eligible=true;assert.equal(f.q.request('side'),false);
 const prev=f.calls;f.draw();assert.equal(f.calls,prev+1);assert.equal(f.mesh.onAfterRender,f.original);assert.equal(f.q.read().status,'failed');assert.equal(f.q.read().last,null);assert.deepEqual(f.q.read().ordinary.camera,ordinary.camera);assert.deepEqual(f.q.read().ordinary.raw,ordinary.raw);assert.deepEqual(f.q.read().ordinary.raw,['exact fixture','bench']);assert.equal(f.q.request('side'),false);f.q.dispose();
 const h=fixture();h.draw();assert(h.q.request('side'));const e=new Event('pointerdown',{cancelable:true});assert.equal(h.win.dispatchEvent(e),false);assert.equal(h.q.read().blocked.length,1);h.draw();assert.equal(h.q.read().status,'failed');assert.equal(h.q.read().last,null);h.q.dispose();
 const g=fixture();g.draw();assert(g.q.request('rear'));g.owner={...g.owner,owner:Symbol()};g.draw();assert.equal(g.q.read().last,null);g.q.dispose();
});

// Exact return and short-circuit semantics of the passive metric tracer.
import {makeMetricTrace,metricTrace,metricTraceData,metricTraceObservation} from './review.mjs';
test('deep trace preserves values, short-circuit calls and nested scope on exception',()=>{
 const tr=makeMetricTrace(),obj={id:7};let calls=0;
 const val=tr.sample('owner',()=>metricTrace('first',false)&&metricTrace('not evaluated',++calls));
 assert.equal(val,false);assert.equal(calls,0);
 assert.equal(tr.sample('owner',()=>metricTrace('object',obj)),obj);
 assert.equal(tr.sample('owner',()=>metricTrace('undefined',undefined)),undefined);
 const circular={};circular.self=circular;
 assert.equal(tr.sample('owner',()=>metricTraceData('bad evidence',circular)),circular);
 const exact={valid:false,reason:'actual refusal'};
 assert.equal(tr.sample('owner',()=>metricTraceObservation('receipt',exact)),exact);
 assert.throws(()=>tr.sample('owner',()=>{metricTrace('before exception',true);throw Error('original');}),/original/);
 assert.equal(metricTrace('outside',obj),obj);
 const before=tr.read();assert.equal(before.stages.owner,6);assert.equal(before.first.steps.length,1);
 assert.deepEqual(before.first.steps,[['first',false]]);assert.equal(before.latest.steps[0][0],'before exception');
 for(let i=0;i<20;i++)tr.sample('owner',()=>metricTrace('value',i));
 const after=tr.read();assert.equal(after.changed.length,12);assert.ok(after.dropped>0);assert.equal(after.latest.steps[0][1],19);
 assert.equal(after.stages.owner,26);
 // Getter and toJSON never invoked by diagnostic instrumentation.
 let getterCalls=0;const tricky={get value(){getterCalls++;return 1},toJSON(){getterCalls++;return 2}};
 assert.equal(tr.sample('owner',()=>metricTraceData('tricky',tricky)),tricky);assert.equal(getterCalls,0);
});
test('actual observer trace has exact short-circuit/null stages and one normal draw per attempt',()=>{
 const f=fixture();f.eligible=false;f.draw();
 let q=f.q.traceRead();assert.equal(f.calls,1);assert.equal(q.routes['normal-complete'],1);
 assert.deepEqual(q.latest.operandValues['healthy.eligible'],[false]);assert.equal(q.latest.operandValues['sample.owner'],null);
 f.eligible=true;const good=f.owner;f.owner={...good,matrix:[1,2,3]};f.draw();
 q=f.q.traceRead();assert.equal(f.calls,2);assert.deepEqual(q.latest.operandValues['rigid.badLength'],[true]);assert.equal(q.latest.operandValues['sample.worldMatrixNear'],null);
 f.owner=good;f.draw();q=f.q.traceRead();assert.equal(f.calls,3);assert.equal(q.routes['draw-entry'],3);assert.equal(q.stages.ordinary,3);
 assert.deepEqual(q.latest.operandValues['sample.worldMatrixNear'],[true]);assert.ok(f.q.read().ordinary);
 assert.equal(f.calls,f.callbacks);f.q.dispose();
});

test('frozen source Gram accepted, unrelated matrix/identity deflections rejected without altering ordinary rendering',()=>{
 const f=fixture();f.draw();assert.ok(f.q.read().ordinary);assert.equal(f.calls,1);f.q.dispose();
 const cases=[
  ['unrelated rotation',o=>{o.matrix[0]+=1e-7;o.matrix[10]+=1e-7;}],
  ['translation',o=>{o.matrix[12]+=1e-7;}],
  ['two-nanometre translation outside strict bound',o=>{o.matrix[12]+=2e-9;}],
  ['sub-1e-9 matrix-element scale but excessive Gram',o=>{o.matrix[0]*=1+0.75e-9;o.matrix[2]*=1+0.75e-9;}],
  ['additional scale',o=>{o.matrix[0]*=1.000001;o.matrix[2]*=1.000001;}],
  ['shear',o=>{o.matrix[4]=1e-7;}],
  ['reflection',o=>{o.matrix[0]*=-1;o.matrix[2]*=-1;}],
  ['source identity',o=>{o.source='different';}],
  ['placement identity',o=>{o.placement={...o.placement,tableId:'other'};}],
 ];
 for(const [label,change] of cases){
  const q=fixture(),o={...q.owner,matrix:q.owner.matrix.slice()};change(o);q.owner=o;q.draw();
  assert.equal(q.q.read().ordinary,null,label);assert.equal(q.calls,1,label);assert.equal(q.callbacks,1,label);q.q.dispose();
 }
 const q=fixture(),o={...q.owner,matrix:q.owner.matrix.slice()};q.owner=o;
 q.owner.group.matrixWorld.elements[12]+=1e-7;q.draw();
 assert.equal(q.q.read().ordinary,null,'live world comparison still strict');assert.deepEqual(q.q.traceRead().latest.operandValues['sample.worldMatrixNear'],[false]);q.q.dispose();
 const bytes=Buffer.from('known'),sha256=createHash('sha256').update(bytes).digest('hex'),git=createHash('sha1').update(Buffer.concat([Buffer.from('blob 5\0'),bytes])).digest('hex');
 assert.equal(assertExactBytes(bytes,{bytes:5,sha256,git}),bytes);
 assert.throws(()=>assertExactBytes(bytes,null),/missing exact frozen pin/);
 assert.throws(()=>assertExactBytes(Buffer.from('other'),{bytes:5,sha256,git}),/source SHA256/);
});
