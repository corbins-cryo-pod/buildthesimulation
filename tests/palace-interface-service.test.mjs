import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './helpers/palace-workbench.mjs';
import {pilotKey,createBench,operate,tick,lift,place,restore} from '../src/lib/crystal-palace/foundry/model.js';
import {initLab} from '../src/lib/crystal-palace/interface/state.js';
import {balance,energy,supply} from '../src/lib/crystal-palace/interface/service.js';

const fresh=()=>Object.assign(initLab(createBench()),{route:'service'});
const copy=s=>JSON.parse(JSON.stringify(s));
const pass=q=>{assert.ok(q.ok,q.message);return q.reading;};
const seat=(s,id,slot)=>pass(place(s,'svc-'+id,'svc-'+slot));
const press=(s,cmd,held=[],dir=1)=>operate(s,'service:16-'+cmd,dir,held);
const run=(s,...args)=>pass(press(s,...args));
function roundTrip(s){
  const out=restore(copy(s));
  assert.deepEqual(copy(out),copy(s));
  return out;
}

test('Archive, contact jaws and external fit slide lock only their own dry carriers',()=>{
  const s=fresh();
  const d=s.lab.service;
  assert.ok(!press(s,'15:drawer',['svc-puck']).ok);
  run(s,'15:drawer');run(s,'15:lamp');
  assert.equal(d.lamp,false);
  assert.ok(!lift(s,'svc-tray').ok);
  assert.ok(!place(s,'svc-tray','svc-gauge').ok);
  run(s,'15:drawer');
  seat(s,'tray','gauge');
  assert.ok(!press(s,'03:jaw',['svc-tray']).ok);
  assert.ok(!press(s,'03:mark').ok);
  for(let i=0;i<6;i++)run(s,'03:jaw');
  assert.equal(d.gap,108);
  assert.ok(!press(s,'03:jaw').ok);
  assert.deepEqual(run(s,'03:mark'),{part:'svc-tray',width:108});
  assert.ok(!lift(s,'svc-tray').ok);
  run(s,'03:open');
  assert.ok(!place(s,'svc-puck','svc-rail').ok);
  seat(s,'tray','rail');
  assert.equal(d.fit,null);
  assert.ok(!press(s,'05:slide',['svc-tray']).ok);
  assert.equal(run(s,'05:slide').aperture,118);
  assert.ok(!lift(s,'svc-tray').ok);
  run(s,'05:slide');seat(s,'tray','file-a');
  assert.ok(!d.checked);
  seat(s,'puck','gauge');
  for(let i=0;i<18;i++)run(s,'03:jaw');
  assert.deepEqual(run(s,'03:mark'),{part:'svc-puck',width:84});
  roundTrip(s);
});

test('Balance excludes hand-held loads and tests the gross capacity even after tare',()=>{
  const s=fresh();
  seat(s,'tray','pan');
  run(s,'06:tare');
  assert.equal(balance(s,['svc-tray']).net,-12345);
  seat(s,'ref','check');
  assert.equal(run(s,'06:log',['svc-ref']).net,0);
  assert.equal(run(s,'06:log').net,10000);
  assert.ok(!place(s,'svc-puck','svc-pan').ok);
  seat(s,'tray','file-a');seat(s,'puck','pan');
  assert.equal(balance(s).net,92655);
  assert.ok(balance(s).over);
  assert.ok(!press(s,'06:log').ok);
  assert.ok(!press(s,'06:tare').ok);
  assert.equal(s.lab.service.weight.net,10000);
  seat(s,'ref','cradle');run(s,'06:clear');
  assert.equal(run(s,'06:log').net,95000);
  roundTrip(s);
});

test('One physical jumper gates the lot ledger, service cage and the remote regulator',()=>{
  const s=fresh(),d=s.lab.service;
  const regulator=(held=[])=>operate(s,'print:06-08:run',1,held);
  seat(s,'card','scan');seat(s,'tray','cage');run(s,'10:cage');
  assert.ok(!supply(s,['svc-link']));
  assert.ok(!press(s,'04:token',['svc-link']).ok);
  assert.ok(!press(s,'04:token',['svc-card']).ok);
  assert.ok(!regulator(['svc-link']).ok);
  seat(s,'link','park');
  assert.equal(s.lab.links.service,false);
  assert.ok(!regulator().ok);
  assert.ok(!press(s,'10:read').ok);
  seat(s,'link','bus');pass(regulator());
  assert.ok(!press(s,'14:switch').ok);
  assert.ok(!lift(s,'svc-link').ok);
  tick(s,3);
  for(let i=0;i<8;i++)run(s,'04:token');
  assert.equal(d.credits,8);
  assert.ok(!press(s,'04:token').ok);
  run(s,'04:refund');
  assert.equal(d.bank+d.credits,16);
  run(s,'10:read');tick(s,.85);
  assert.ok(!lift(s,'svc-link').ok);
  assert.ok(!press(s,'10:cage').ok);
  run(s,'14:switch');
  tick(s,3);
  assert.equal(d.report.state,'Interrupted');
  assert.equal(d.report.clearance,null);
  run(s,'14:switch');run(s,'10:read');tick(s,2.6);
  assert.deepEqual(d.report,{part:'svc-tray',state:'Complete',clearance:5});
  assert.ok(!lift(s,'svc-tray').ok);
  run(s,'10:cage');seat(s,'tray','file-a');seat(s,'puck','cage');run(s,'10:cage');
  run(s,'10:read');tick(s,2.6);
  assert.equal(d.report.clearance,17);
  roundTrip(s);
});

test('Rotary response survives resuming mid-sweep, abort and passive recovery',()=>{
  const s=fresh();
  assert.ok(!press(s,'09:start').ok);
  assert.ok(!place(s,'svc-tray','svc-disc').ok);
  seat(s,'puck','disc');
  run(s,'09:start');tick(s,1.5);
  const q=roundTrip(s),d=q.lab.service;
  assert.ok(Math.abs(energy(d)-.5*(1-Math.exp(-1)))<1e-12);
  assert.ok(!lift(q,'svc-puck').ok);
  assert.ok(!press(q,'09:level').ok);
  tick(q,1.5);tick(s,1);tick(s,.5);
  assert.equal(d.heat,s.lab.service.heat);
  run(q,'09:level',[],-1);run(q,'09:level',[],-1);
  run(q,'09:start');tick(q,1);run(q,'09:stop');
  assert.equal(d.heat,s.lab.service.heat);
  run(q,'09:start');tick(q,3);
  assert.ok(d.heat>0&&d.heat<s.lab.service.heat);
  assert.ok(lift(q,'svc-puck').ok);
  roundTrip(q);
});

for(const height of [1.16,1.62])test('Two XR hands tare a carrier, add the standard, repatch the line and scan at '+height+' m',t=>{
  const {room,step,state,note,hand}=fixture(t,true,height,'service',restore,pilotKey);
  const left=hand(),right=hand();
  const go=i=>{room.command(i);step();};
  const take=(h,id)=>{
    assert.ok(h.grip('Grip · svc-'+id),id);step();assert.ok(room.blocks(h.k),note());
  };
  const drop=(h,id,slot)=>{
    h.drop('Socket · svc-'+slot);
    assert.equal(state().locations['svc-'+id],'svc-'+slot,note());
  };
  const tap=(h,cmd)=>{assert.ok(h.tap('Control · service:16-'+cmd),cmd);step();};
  take(left,'tray');go(2);drop(left,'tray','pan');tap(right,'06:tare');
  take(right,'ref');drop(right,'ref','check');tap(left,'06:log');
  assert.equal(state().lab.service.weight.net,10000);
  take(left,'tray');go(3);take(right,'link');drop(right,'link','park');
  assert.equal(state().lab.links.service,false);
  take(right,'link');drop(right,'link','bus');
  assert.equal(state().lab.links.service,true);
  go(7);drop(left,'tray','cage');tap(right,'10:cage');tap(left,'10:read');step(14);
  assert.equal(state().lab.service.report.clearance,5);
});

for(const height of [1.16,1.62])test('XR wrist detents, cancelled drawer stroke, slide and card transfer at '+height+' m',t=>{
  const {room,step,state,note,hand,scene}=fixture(t,true,height,'service',restore,pilotKey);
  const h=hand(),snapshot=()=>state().lab.service;
  const go=i=>{room.command(i);step();};
  const control=cmd=>'Control · service:16-'+cmd;
  const tap=cmd=>{assert.ok(h.tap(control(cmd)),cmd);step();};
  const take=id=>{assert.ok(h.grip('Grip · svc-'+id));step();assert.ok(room.blocks(h.k),note());};
  const drop=(id,slot)=>{
    h.drop('Socket · svc-'+slot);assert.equal(state().locations['svc-'+id],'svc-'+slot,note());
  };
  const drawer=scene.getObjectByName('Archive drawer');
  const start=drawer.position.z;
  assert.ok(h.grip(control('15:drawer')));h.k.position.y-=.095;step(3);
  assert.ok(drawer.position.z<start);
  assert.ok(snapshot().drawer);
  room.drop(h.k,true);step();
  assert.equal(drawer.position.z,start);
  take('tray');go(1);drop('tray','gauge');
  // Two comfortable turns of three detents each produce 12 mm of closure.
  for(let j=0;j<2;j++){
    assert.ok(h.grip(control('03:jaw')));h.k.rotateZ(-.96);step(3);
    room.drop(h.k,false);step();
  }
  tap('03:mark');
  assert.equal(snapshot().fit.width,108);
  tap('03:open');take('tray');go(5);drop('tray','rail');
  tap('05:slide');assert.ok(snapshot().checked);tap('05:slide');
  go(4);take('card');drop('card','scan');tap('04:token');
  assert.equal(snapshot().credits,1);
  go(0);take('puck');go(6);drop('puck','disc');
  tap('09:level');tap('09:start');step(16);
  assert.ok(snapshot().heat>.6);
});

test('Desktop shortcuts preserve a held load across stops and reject a mismatched nest',t=>{
  const {room,step,state,click,note}=fixture(t,false,1.62,'service',restore,pilotKey);
  click('Grip · svc-puck');room.command(5);step();
  click('Socket · svc-rail');
  assert.equal(state().locations['svc-puck'],'svc-file-b',note());
  room.command(0);step();click('Grip · svc-tray');room.command(2);step();
  click('Socket · svc-pan','Control · service:16-06:log');
  assert.equal(state().lab.service.weight.net,12345,note());
});
