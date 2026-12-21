import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './helpers/palace-workbench.mjs';
import {readSignal} from '../src/lib/crystal-palace/pilot/signal.js';
import {restore,pilotKey,deviceLoad,home} from '../src/lib/crystal-palace/foundry/model.js';

for(const [xr,height] of [[true,1.16],[true,1.62],[false,1.62]])test('Both wafer routes · '+(xr?'XR ':'desktop ')+height+' m',t=>{
  const {step,hand,room,note,click,state,covered}=fixture(t,xr,height,'lift',restore,pilotKey);
  assert.equal(covered.size,15);
  const left=hand(),right=hand();
  function pick(id,controller=left){
    const name='Grip · '+id;
    if(xr){assert.ok(controller.grip(name),name);step();assert.ok(room.blocks(controller.k),note());}
    else click(name);
    assert.ok(room.holding,name+' · '+note());
  }
  function seat(id,slot,controller=left){
    const name='Socket · '+slot;
    if(xr)controller.drop(name);else click(name);
    assert.equal(home(state(),id),slot,name+' · '+note());
  }
  function tap(id,controller=left){
    const name='Control · '+id;
    if(xr){assert.ok(controller.tap(name),name+' · '+note());step();}
    else click(name);
  }
  function go(n='next'){room.command(n);step();}
  function process(k,id){
    seat(k,id);tap('door:'+id);
    assert.equal(state().tools[id].open,false,id+' · '+note());
    tap('run:'+id);
    assert.ok(state().tools[id].running,id+' · '+note());
    step(16);
    tap('door:'+id);pick(k);go();
  }
  function inspect(id){
    seat(id,'05-02');tap('measure',right);
    assert.ok(state().wafers[id].optical,note());
    pick(id);go();seat(id,'05-07');
    tap('leftTip');tap('rightTip',right);tap('sweep');
    assert.equal(state().wafers[id].test?.status,'ok',note());
    tap('leftTip');tap('rightTip',right);pick(id);go();seat(id,'nest'+id.toUpperCase());
  }
  tap('width');tap('review',right);tap('issue',right);
  assert.equal(state().issue,1,note());
  if(xr){
    pick('a');pick('mask',right);
    right.k.visible=false;step();right.k.visible=true;
    assert.equal(state().locations.mask,'printer');pick('mask',right);
  }else{
    pick('mask');go('map');go(2);seat('mask','frame');go(0);pick('a');
  }
  go();process('a','02-08');
  if(xr)seat('mask','frame',right);
  for(const id of ['02-01','02-10','03-01','04-06'])process('a',id);
  inspect('a');tap('etch');tap('fault');pick('b');go();
  for(const id of ['03-03','02-08','02-03','02-10','04-01','04-05'])process('b',id);
  inspect('b');
  const {a,b,ref}=state().wafers;
  assert.equal(a.rev,b.rev);assert.equal(a.optical.width,22);assert.equal(a.optical.dx,0);
  assert.equal(b.optical.dx,18);assert.equal(b.optical.dy,-12);
  assert.equal(ref.stage,'blank');
  pick('b');go(12);seat('b','shunt');
  go(10);pick('plugA');go();seat('plugA','out1');tap('ac-output');
  go(10);pick('plugB',right);go(12);seat('plugB','ch1',right);tap('ac-sweep');assert.equal(state().signal.sweep,.5);
  const saved=state(),load=deviceLoad(saved);
  assert.equal(load.ohms,b.test.ohms);
  const trace=readSignal(saved.signal,[],load);
  assert.ok(trace.live&&Math.abs(trace.vpp-2*load.ohms/(50+load.ohms))<.001);
  pick('b');go(0);seat('b','nestB');
  room.start('pilot');step();assert.equal(covered.size,7);
  room.start('lift');step();assert.deepEqual(state().wafers.b,b);
  room.end();assert.equal(covered.size,0);
});

test('a near handoff transfers one carrier and disconnecting its first owner cannot steal it back',t=>{
  const {room,scene,hand,step,state}=fixture(t,true,1.62,'lift',restore,pilotKey);
  const a=hand(),b=hand();
  a.tap('Control · review');a.tap('Control · issue');step();
  a.grip('Grip · a');step();
  const ray=b.aim('Control · width');
  scene.getObjectByName('Grip · a').getWorldPosition(ray.ray.origin);
  b.k.position.copy(ray.ray.origin);b.k.updateMatrixWorld(true);
  assert.ok(room.grip(b.k,ray));
  assert.equal(room.blocks(a.k),false);assert.equal(room.blocks(b.k),true);
  room.drop(a.k,true);step();
  assert.equal(room.holding,true);
  room.command('next');step();b.drop('Socket · 02-08');
  assert.equal(state().locations.a,'02-08');
  assert.equal(state().history.filter(e=>e.kind==='place').length,1);
});
