import test from 'node:test';
import assert from 'node:assert/strict';
import {createBench,operate,tick,lift,place,restore,deviceLoad,inventory} from '../src/lib/crystal-palace/foundry/model.js';

const copy=value=>JSON.parse(JSON.stringify(value));
function rig(s=createBench()){
  const check=r=>assert.ok(r.ok,r.message);
  function run(...list){
    for(const id of list)check(operate(s,id));
  }
  function move(id,slot){check(place(s,id,slot));}
  function cycle(id,tool,config=[]){
    move(id,tool);run(...config,'door:'+tool,'run:'+tool);
    tick(s,4);run('door:'+tool);
  }
  function complete(id,offset=false){
    if(id==='a'){
      move('mask','frame');
      cycle('a','02-08');cycle('a','02-01',offset?['zero:02-01']:[]);
      for(const tool of ['02-10','03-01','04-06'])cycle(id,tool);
    }else{
      run('etch');
      for(const tool of ['03-03','02-08','02-03','02-10','04-01','04-05'])cycle(id,tool);
    }
    return s.wafers[id];
  }
  return {s,move,run,cycle,complete};
}

test('one issue binds both flows, archive, reblank and recall preserve immutable revision records',()=>{
  const {s,move,run,complete}=rig();
  run('review','issue','mode');
  const a=complete('a');
  move('a','05-02');run('measure');move('a','nestA');
  run('width');assert.equal(s.revision,null);
  assert.equal(place(s,'b','03-03').ok,false);
  run('review');assert.equal(s.revision,2);assert.equal(a.design.width,20);
  assert.equal(operate(s,'issue').ok,false); // plate still on aligner
  run('revision');assert.equal(s.revision,1);assert.equal(s.design.width,20);
  const b=complete('b');
  move('b','05-02');run('measure');move('b','nestB');
  assert.deepEqual(a.design,b.design);assert.equal(a.optical.width,22);assert.equal(b.optical.width,18);
  run('replace');tick(s,5);run('replace');assert.equal(s.wafers.b.serial,b.serial);
  run('replace');assert.equal(s.archive[0].serial,b.serial);assert.equal(s.wafers.b.serial,'B–02');
  assert.deepEqual(copy(restore(copy(s))),copy(s));
});

test('rejects invalid handoffs, interlocks and non-sequential history, restores interrupted cycles exactly once',()=>{
  const {s,move,run}=rig();
  run('review','issue');
  for(const [k,slot] of [['a','03-03'],['b','02-08'],['ref','02-08'],['mask','02-01'],['a','shunt']])
    assert.equal(place(s,k,slot).ok,false);
  move('a','02-08');
  assert.equal(operate(s,'run:02-08').ok,false);
  assert.equal(operate(s,'door:02-08',1,['a']).ok,false);
  run('door:02-08','run:02-08');tick(s,1);
  assert.equal(lift(s,'a').ok,false);
  assert.equal(operate(s,'door:02-08').ok,false);
  const next=restore(copy(s));assert.ok(next.tools['02-08'].running);
  run('abort:02-08');assert.equal(s.wafers.a.pass,0);assert.equal(s.wafers.a.resist,false);
  tick(next,2.1);tick(next,4);assert.equal(next.wafers.a.pass,1);
  assert.equal(next.history.filter(e=>e.kind==='complete').length,1);
  const duplicate=copy(next);duplicate.history.push(duplicate.history.at(-1));
  assert.equal(restore(duplicate),null);
  const lost=copy(next);lost.locations.b=lost.locations.a;assert.equal(restore(lost),null);
  assert.ok(inventory(next,['mask']).includes('MASK HAND'));
});

test('open, short and misregistration are independent of optical records, with probe isolation and live scope loading',()=>{
  for(const [n,kind] of [[1,'shift'],[2,'open'],[3,'short']]){
    const {s,move,run,complete}=rig();run('review','issue');
    for(let i=0;i<n;i++)run('fault');
    const w=complete('a',true);
    assert.equal(w.fault,kind);
    move('a','05-07');run('leftTip','rightTip','sweep');
    assert.equal(w.optical,null);
    assert.equal(w.test.status,kind==='open'?'open':'ok');
    assert.equal(operate(s,'rightPad').ok,false);
    assert.equal(lift(s,'a').ok,false);
    run('rightTip','rightPad','rightTip','sweep');
    assert.equal(w.test.status,kind==='short'?'short':'open');
    assert.ok(w.test.curve.every(p=>Math.abs(p.ma)<=10));
    run('leftTip','rightTip');move('a','shunt');
    assert.equal(deviceLoad(s).ohms,w.tests['0-1'].ohms);
    assert.equal(deviceLoad(s,['a']),null);
    move('a','05-02');run('focus');assert.equal(operate(s,'measure').ok,false);
    checkReverse(s);run('measure');
    assert.equal(w.optical.dx,0);assert.equal(w.optical.dy,0);
    assert.equal(w.optical.fault,kind==='shift'?'none':kind);
    const saved=copy(s);saved.wafers.a.test.ohms=9999;
    assert.deepEqual(restore(saved).wafers.a.test,w.test);
  }
  function checkReverse(s){assert.ok(operate(s,'focus',-1).ok);}
});

test('matched routes leave identical geometry and resistance, reference remains a blank',()=>{
  const {s,move,run,complete}=rig();run('review','issue');
  const a=complete('a');move('a','05-07');run('rightTip','leftTip','sweep','leftTip','rightTip');move('a','nestA');
  const b=complete('b');move('b','05-07');run('rightTip','leftTip','sweep','leftTip','rightTip');move('b','nestB');
  assert.deepEqual(a.pattern,b.pattern);assert.deepEqual(a.test,b.test);
  assert.equal(a.layers.join(','),'substrate,landing pads,patterned metal');
  assert.ok(Math.abs(a.test.ohms-16.886)<.001);
  move('ref','05-07');run('leftTip','rightTip','sweep');
  assert.equal(s.wafers.ref.test.status,'open');
  assert.equal(s.wafers.ref.rev,null);
  assert.deepEqual(copy(restore(copy(s))),copy(s));
});
