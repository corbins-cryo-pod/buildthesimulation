import test from 'node:test';
import assert from 'node:assert/strict';
import {createBench,restore,operate,tick,place,pilotKey} from '../src/lib/crystal-palace/foundry/model.js';
import {initLab} from '../src/lib/crystal-palace/interface/state.js';
import {makePattern,defaultDesign} from '../src/lib/crystal-palace/foundry/pattern.js';
import {specimen} from '../src/lib/crystal-palace/imaging/specimen.js';
import {measure,initial} from '../src/lib/crystal-palace/imaging/micro.js';
import {traceChange,tracePair,compare,solver,complete,nas} from '../src/lib/crystal-palace/imaging/archive.js';
import {fixture} from './helpers/palace-workbench.mjs';

const copy=x=>JSON.parse(JSON.stringify(x));
const good=r=>assert.ok(r.ok,r.message);
function capture(revision,fault,lens=0,view={}){
  const pattern=makePattern({...defaultDesign(),width:22,bend:10,offset:-6},{fault,dx:18,dy:12});
  const sample=specimen({assembly:{serial:'PKG-06',mounted:true,wafer:'B-06',drawing:2,
    attach:{x:4,y:-2},source:'b',pattern,rev:revision,bonds:[],coated:false}},'board');
  const id='12-01',m=initial().scopes[id];m.lens=lens;
  const r=measure(sample,id,m);
  return {n:revision*2,item:'board',solver,version:1,id,sample,view:{...r.view,...view}};
}

test('Detector shoulders localize a fracture at the attached trace, even after stage shift and quarter turn',()=>{
  const first=capture(9,'none'),last=capture(10,'open',1,{x:50,y:10,turn:1});
  const result=traceChange(first,last);
  assert.equal(result.error,undefined);
  assert.deepEqual([result.registration.dx,result.registration.dy],[50,10]);
  assert.ok(compare(first,last).error);
  const {before,after,delta,y}=result.trace;
  assert.equal(before.gap,0);assert.equal(y,104);
  assert.ok(before.ohms>0);assert.equal(after.ohms,null);
  assert.ok(Math.abs(delta-32)<=after.pitch);
  // Ground truth from the drawn trace is displaced by the mask and die offsets.
  assert.ok(Math.abs(after.edges[0]-126)<=after.pitch);
  assert.ok(Math.abs(after.edges[1]-158)<=after.pitch);
  assert.equal(traceChange(first,capture(11,'none')).trace.delta,0);
  assert.ok(traceChange(last,first).error);
  assert.ok(traceChange(first,first).error);
});

test('A blank detector never stands in for a gap. Reworks and out-of-field scans cannot supply a result',()=>{
  const a=capture(7,'none'),b=capture(8,'open');
  for(const f of [
    capture(8,'open',1,{gain:0}),capture(8,'open',0,{parallax:.1}),
    capture(8,'open',4,{x:-200}),capture(8,'open',0,{fov:3900}),
    {...b,volume:{index:9,missing:9}}, {...b,solver:'future'}, {...b,version:99},
    ...[{serial:'PKG-07'},{wafer:'A-06'},{item:'pkg'},{item:'dur-ref'},
      {drawing:3},{source:'trainer'},{attach:{x:4,y:2}},{coated:true},{bonds:[null]},
      {pattern:{...b.sample.pattern,bias:1}}].map(extra=>({...b,sample:{...b.sample,...extra}}))
  ])assert.ok(traceChange(a,f).error);
  assert.ok(compare(a,b).error);
  assert.equal(tracePair({a:0,b:1,saved:[a,a]}),null);
});

test('Writes suggest a prior revision across unrelated images, while VIEW respects manual choices',()=>{
  const s=initLab(createBench()),a=s.lab.archive;
  function write(pending){
    a.running[nas]={pending};complete(s,nas);delete a.running[nas];
  }
  const before=capture(7,'none'),after=capture(8,'open');
  write(before);
  write({...before,n:15,sample:{...before.sample,serial:'PKG-07'}});
  write(after);
  assert.deepEqual(tracePair(a),[0,2]);
  a.b=1;
  assert.equal(tracePair(a),null);
  write({...after,n:17});
  assert.deepEqual([a.a,a.b],[3,2]);
  assert.equal(tracePair(a),null);
});

function experiment(item){
  const s=Object.assign(initLab(createBench()),{route:'archive'});
  const act=(...ops)=>ops.forEach(op=>good(operate(s,op)));
  const put=(k,slot)=>good(place(s,k,slot));
  const run=id=>{act('run:'+id);tick(s,4);};
  const enclosed=id=>{act('door:'+id);run(id);act('door:'+id);};
  const scan=()=>{
    put(item,'img-12-01');act('micro:12-01:lock','micro:12-01:scan');tick(s,2);
    act('micro:12-01:lock');
  };
  const write=()=>{act('archive:01-06:write');tick(s,2);};
  if(item==='board'){
    act('etch','width','review','issue');
    for(const id of ['03-03','02-08','02-03','02-10','04-01','04-05','04-07']){
      put('b',id);enclosed(id);
    }
    put('pkg','08-04');put('die','chip04');run('08-04');
    put('pkg','08-03');act('auto:08-03');run('08-03');
    put('board','08-11');enclosed('08-11');put('board','08-12');
    put('pkg','08-08');put('lid','cap');enclosed('08-08');
    put('pkg','mount');run('08-12');
  }
  scan();
  put(item,'img-14-10');act('durability:14-10:lock','durability:14-10:mode','durability:14-10:run');
  tick(s,6);act('durability:14-10:lock');scan();
  act('archive:01-06:latch');
  write(); // newest first
  act('archive:01-06:source');write();
  act('archive:01-06:latch');put('img-data','data-01-03');
  act('archive:01-03:latch');
  return {s,act,put};
}
for(const item of ['board','dur-ref'])test(item+' before and after a seeded bend, from two microscope captures to a replayable bookmark',()=>{
  const {s,act,put}=experiment(item);
  const a=s.lab.archive,saved=copy(a.saved);
  assert.equal(a.saved[0].sample.pattern.fault,'open');
  assert.equal(a.saved[1].sample.pattern.fault,'none');
  act('archive:01-03:view','archive:01-03:split','archive:01-03:mark');
  assert.equal(a.display,3);
  const c=a.comparison;
  assert.equal(c.mode,'Before / after');
  assert.deepEqual([c.a,c.b],[1,2]);
  assert.equal(c.trace.before.revision+1,c.trace.after.revision);
  assert.ok(Math.abs(c.trace.delta-32)<4);
  assert.equal(c.trace.after.ohms,null);
  assert.deepEqual(copy(a.saved),saved);
  // Normal registration, saved signals and the physical match plate stay strict.
  act('archive:01-03:view');
  assert.equal(a.display,1);
  assert.equal(operate(s,'archive:01-03:mark').ok,false);
  act('archive:01-03:latch');put('img-data','data-01-02');act('archive:01-02:latch');
  put(item,'img-01-02');
  assert.equal(operate(s,'archive:01-02:solve').ok,false);
  assert.deepEqual(copy(a.saved),saved);
  const poisoned=copy(s);poisoned.lab.archive.comparison.trace.delta=50;
  assert.deepEqual(copy(restore(poisoned)),copy(s));
});

for(const height of [1.16,1.62])test('Hand-carry FLEX and its image cartridge through the complete before/after test at '+height+' m',t=>{
  const {hand,step,state,note,room,scene}=fixture(t,true,height,'durability',restore,pilotKey);
  const left=hand(),right=hand();
  function tap(k,n=10){
    assert.ok(right.tap('Control · '+k),k+' '+note());step(n);
  }
  function carry(item,route,slot){
    assert.ok(left.grip('Grip · '+item),note());step();
    assert.ok(room.blocks(left.k),note());
    room.command(route);step();left.drop('Socket · '+slot);
    assert.equal(state().locations[item],slot,note());
  }
  function scan(){
    carry('dur-ref','micro','img-12-01');
    tap('micro:12-01:lock');tap('micro:12-01:scan');tap('micro:12-01:lock');
  }
  scan();carry('dur-ref','durability','img-14-10');
  tap('durability:14-10:lock');tap('durability:14-10:mode');
  tap('durability:14-10:run',25);tap('durability:14-10:lock');scan();
  room.command('archive');step();
  tap('archive:01-06:latch');tap('archive:01-06:write');tap('archive:01-06:source');
  tap('archive:01-06:write');tap('archive:01-06:latch');
  carry('img-data','next','data-01-03');
  tap('archive:01-03:latch');tap('archive:01-03:view');
  tap('archive:01-03:split');tap('archive:01-03:mark');
  const reading=state().lab.archive.comparison;
  assert.ok(reading.trace.delta>28&&reading.trace.delta<36);
  const lamps=[];
  scene.traverse(o=>{if(o.name==='Trace lamp')lamps.push(o.visible);});
  assert.deepEqual(lamps,[true,false,false,true]);
  tap('archive:01-03:latch');
  scene.traverse(o=>{if(o.name==='Trace lamp')assert.equal(o.visible,false);});
});
