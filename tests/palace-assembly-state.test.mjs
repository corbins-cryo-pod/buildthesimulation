import test from 'node:test';
import assert from 'node:assert/strict';
import {createBench,operate,place,lift,restore,tick,restartAssembly} from '../src/lib/crystal-palace/foundry/model.js';
import {initAssembly,consumed} from '../src/lib/crystal-palace/assembly/state.js';
import {readMeter} from '../src/lib/crystal-palace/assembly/network.js';
import {electrical} from '../src/lib/crystal-palace/foundry/pattern.js';
const copy=v=>JSON.parse(JSON.stringify(v));
function tools(s){
  function check(q){assert.ok(q.ok,q.message);}
  function doIt(...list){for(const control of list)check(operate(s,control));}
  function put(id,to){check(place(s,id,to));}
  function run(id){doIt('run:'+id);tick(s,5);}
  function closed(id){doIt('door:'+id);run(id);doIt('door:'+id);}
  return {put,doIt,run,closed};
}
function wafer(id){
  const s=createBench(),{doIt,put,closed}=tools(s);
  doIt('width','width','mode','review','issue');
  if(id==='a')put('mask','frame');else doIt('etch');
  for(const tool of id==='a'?['02-08','02-01','02-10','03-01','04-06']:['03-03','02-08','02-03','02-10','04-01','04-05']){
    put(id,tool);closed(tool);
  }
  put(id,'05-07');doIt('leftTip','rightTip','sweep');
  return restore(copy(s));
}
for(const source of ['a','b'])test('Phase II '+source+' · conserve patterned die and measured network through destructive pull, repair, archive and refresh',()=>{
  // Start with a saved Phase II run, as an existing visitor would.
  const s=initAssembly(wafer(source)),p=s.assembly,{put,doIt,run,closed}=tools(s);
  s.route='package';
  assert.ok(s.wafers[source].test.ohms);
  assert.equal(place(s,source,'04-07').ok,false);
  doIt('leftTip','rightTip');put(source,'04-07');
  doIt('turn:04-07','door:04-07','run:04-07');
  tick(s,1);assert.equal(p.source,null);assert.equal(lift(s,'die').ok,false);
  const saved=restore(copy(s));assert.equal(saved.assembly.tools['04-07'].progress,.5);
  tick(saved,5);tick(s,1);
  assert.deepEqual(copy(saved),copy(s));
  assert.equal(p.source,source);assert.deepEqual(p.pattern,s.wafers[source].pattern);
  assert.equal(p.pattern.bias,source==='a'?2:-2);
  assert.ok(consumed(s,source));assert.equal(lift(s,source).ok,false);
  assert.equal(lift(s,'die').ok,false);
  doIt('door:04-07');assert.ok(lift(s,'die').ok);
  assert.equal(place(s,'trainer','04-07').ok,false);
  put('pkg','08-05');put('die','chip05');
  assert.equal(operate(s,'run:08-05').ok,false);
  doIt('zero:08-05');run('08-05');assert.equal(lift(s,'die').ok,false);
  put('pkg','08-03');doIt('auto:08-03');run('08-03');
  put('pkg','08-06');doIt(...Array(4).fill('force:08-06'));run('08-06');
  assert.ok(p.bonds[0].broken);assert.ok(!p.bonds[2].broken);
  put('board','08-11');closed('08-11');
  put('board','08-12');
  function measure(){
    put('pkg','08-08');put('lid','cap');closed('08-08');
    put('pkg','mount');run('08-12');
    assert.ok(consumed(s,'pkg'));assert.ok(consumed(s,'lid'));
    put('board','09-03');put('hi','tp1');put('lo','tp2');
    assert.equal(lift(s,'board').ok,false);
    assert.equal(readMeter(s,'09-03',['hi']).status,'invalid');
    doIt('bench:09-03:key');return p.meters['09-03'].saved;
  }
  const bad=measure();assert.equal(bad.status,'open');assert.equal(bad.ohms,null);
  put('hi','tp3');put('lo','tp4');assert.equal(readMeter(s,'09-03').status,'ok');
  put('hi','restHI');put('lo','restLO');
  put('board','08-12');doIt('remove:08-12');put('pkg','08-08');doIt('unseal:08-08');
  put('pkg','08-02');doIt('pad:08-02:0','net:08-02:0');run('08-02');
  const good=measure(),original=electrical(p.pattern,0,1).ohms;
  assert.ok(good.ohms>original&&good.ohms-original<1);
  assert.equal(good.status,'ok');assert.equal(good.serial,bad.serial);
  assert.equal(s.wafers[source].test.ohms,original);
  assert.deepEqual(s.history.filter(e=>e.control==='bench:09-03:key').map(e=>e.reading.status),['open','ok']);
  const altered=copy(s);altered.assembly.meters['09-03'].saved.ohms=-99;
  assert.deepEqual(copy(restore(altered)),copy(s));
  restartAssembly(s);assert.equal(s.archive[0].id,source);
  assert.equal(s.wafers[source].stage,'blank');assert.equal(s.revisions[0].design.width,24);
  assert.equal(s.assembly.archive[0].meters['09-03'].saved.ohms,good.ohms);
  assert.deepEqual(copy(restore(copy(s))),copy(s));
});
test('Dropped parts, interrupted cycles, rejected states and physical standards',()=>{
  const s=initAssembly(createBench()),{doIt,put}=tools(s);
  s.route='bench';
  assert.equal(place(s,'a','04-07').ok,false);
  put('trainer','04-07');assert.equal(operate(s,'door:04-07',1,['trainer']).ok,false);
  doIt('door:04-07','run:04-07');tick(s,.4);doIt('abort:04-07');tick(s,5);
  assert.equal(s.assembly.source,null);assert.equal(lift(s,'die').ok,false);
  assert.equal(place(s,'hi','tp1').ok,false);
  put('hi','load1');assert.equal(place(s,'lo','load1').ok,false);
  put('lo','load2');doIt('bench:09-03:key');
  assert.equal(s.assembly.meters['09-03'].saved.ohms,1000);
  const data=copy(s);data.locations.lo='load1';assert.equal(restore(data),null);
  const outOfOrder=copy(s);outOfOrder.history.splice(1,1);
  assert.equal(restore(outOfOrder),null);
});
