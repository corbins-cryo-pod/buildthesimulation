import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './helpers/palace-workbench.mjs';
import {restore,pilotKey} from '../src/lib/crystal-palace/foundry/model.js';
import {readMeter} from '../src/lib/crystal-palace/assembly/network.js';

for(const [xr,height] of [[true,1.16],[true,1.62],[false,1.62]])test('Assembly through board qualification · '+(xr?'XR ':'desktop ')+height+' m',async t=>{
  const {step,hand,room,note,click,state,covered,archives}=fixture(t,xr,height,'package',restore,pilotKey);
  const left=hand(),right=hand();
  function take(id,h=left){
    const name='Grip · '+id;
    if(xr){assert.ok(h.grip(name),name);step();assert.ok(room.blocks(h.k),name+' · '+note());}
    else click(name);
    assert.ok(room.holding,name+' · '+note());
  }
  function put(id,slot,h=left){
    const name='Socket · '+slot;
    if(xr)h.drop(name);else click(name);
    assert.equal(state().locations[id],slot,name+' · '+note());
  }
  function tap(id){
    const name='Control · '+id;
    if(xr){assert.ok(right.tap(name),name+' · '+note());step();}
    else click(name);
  }
  function go(n='next'){room.command(n);step();}
  function run(id,guard=false){
    if(guard)tap('door:'+id);
    tap('run:'+id);step(8);
    assert.equal(state().assembly.tools[id].progress,1,id+' · '+note());
    if(guard)tap('door:'+id);
  }
  assert.equal(covered.size,24);
  take('trainer');put('trainer','04-07');run('04-07',true);
  if(xr){take('die');go();}
  else go();
  take('pkg',right);put('pkg','08-04',right);
  if(!xr){go('back');take('die');go();}
  put('die','chip04');run('08-04');assert.ok(state().assembly.attached,note());
  take('pkg');go();put('pkg','08-01');
  for(let i=0;i<4;i++){
    tap('pad:08-01:'+i);tap('net:08-01:'+i);run('08-01');
    assert.equal(state().assembly.bonds[i]?.net,i,note());
  }
  take('pkg');go();put('pkg','08-06');run('08-06');
  assert.equal(state().assembly.pull.broken,false);
  take('pkg');go();put('pkg','08-08');take('lid');put('lid','cap');run('08-08',true);
  assert.ok(state().assembly.sealed);
  take('pkg');go();put('pkg','08-09');run('08-09');
  assert.equal(state().assembly.leak.failed,false);
  if(xr)take('pkg');
  go();take('board',right);put('board','08-11',right);run('08-11',true);
  take('board',right);go();put('board','08-12',right);
  if(!xr){go(5);take('pkg');go(7);}
  put('pkg','mount');run('08-12');assert.ok(state().assembly.mounted);
  take('board');go('bench');go();put('board','09-03');
  take('hi');put('hi','tp1');take('lo',right);put('lo','tp2',right);
  tap('bench:09-03:key');assert.equal(state().assembly.meters['09-03'].saved?.status,'ok',note());
  for(const id of ['09-02','09-04','09-07','09-08','09-09','09-10','09-11']){
    go();
    if(id==='09-04'){take('scopeProbe');put('scopeProbe','scopeCH1');}
    tap('bench:'+id+':0');tap('bench:'+id+':key');
    const s=state();assert.equal(s.assembly.meters[id].saved?.value,readMeter(s,id).value,id+' · '+note());
  }
  go(1);take('hi');put('hi','restHI');take('lo');put('lo','restLO');
  take('board');go(9);put('board','09-12');
  for(const k of ['we','re','ce','down'])tap('cell:'+k);
  tap('bench:09-12:key');go();tap('bench:09-01:0');tap('bench:09-01:key');
  assert.ok(state().assembly.meters['09-01'].saved?.mag>0,note());
  go('package');go('map');go('reset');
  const previous=state(),oldRaw=localStorage.getItem(pilotKey),pending=room.command('reset');
  assert.equal(room.holding,true);room.command('reset');
  assert.equal(localStorage.getItem(pilotKey),oldRaw);
  assert.equal(await pending,true);step();
  assert.equal(archives.length,1);
  const frozen=restore(JSON.parse(archives[0].raw));
  assert.equal(frozen.assembly.source,previous.assembly.source);
  assert.equal(frozen.assembly.meters['09-01'].saved.mag,previous.assembly.meters['09-01'].saved.mag);
  const s=state();assert.equal(s.assembly.source,null);
  assert.ok(s.assembly.archive[0].meters['09-01'].saved.mag>0);
  go('lift');assert.equal(covered.size,15);go('bond');assert.equal(covered.size,24);
});

test('Carry an etched wafer straight from Phase II to the saw, then recover an interrupted run',t=>{
  const {step,hand,room,note,state,covered}=fixture(t,true,1.62,'etch',restore,pilotKey);
  const h=hand(),go=id=>{room.command(id);step();};
  const tap=id=>{assert.ok(h.tap('Control · '+id),id);step();};
  const take=id=>{assert.ok(h.grip('Grip · '+id));step();assert.ok(room.holding,note());};
  tap('width');tap('review');tap('issue');take('b');
  for(const station of ['03-03','02-08','02-03','02-10','04-01','04-05']){
    go('next');h.drop('Socket · '+station);tap('door:'+station);tap('run:'+station);step(18);tap('door:'+station);take('b');
  }
  const wafer=state().wafers.b;
  go('package');assert.equal(covered.size,24);assert.ok(room.holding);
  h.drop('Socket · 04-07');tap('door:04-07');tap('run:04-07');
  assert.equal(state().assembly.source,null);
  room.end();room.start('package');step(14);
  const p=state().assembly;
  assert.equal(p.wafer,wafer.serial);assert.deepEqual(p.pattern,wafer.pattern);
  assert.equal(p.pattern.design.width,22);
  tap('door:04-07');take('die');go('bond');assert.ok(room.holding);
});
