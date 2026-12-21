import test from 'node:test';
import assert from 'node:assert/strict';
import {createBench,operate,place,lift,restore,tick,restartAssembly,pilotKey} from '../src/lib/crystal-palace/foundry/model.js';
import {initLab,resetLab,importFilm,filmSnapshot} from '../src/lib/crystal-palace/interface/state.js';
import {sample} from '../src/lib/crystal-palace/interface/record.js';
import {response} from '../src/lib/crystal-palace/interface/print.js';
import {inventory,makeLogbook} from '../src/lib/crystal-palace/interface/logbook.js';
import {makeBench} from '../src/lib/crystal-palace/culture/bench.js';
import {createFilm} from '../src/lib/crystal-palace/pilot/film.js';
import {fixture} from './helpers/palace-workbench.mjs';

const copy=x=>JSON.parse(JSON.stringify(x));
function run(s){
  const check=r=>assert.ok(r.ok,r.message);
  function act(...commands){for(const id of commands)check(operate(s,id));}
  function put(id,to){check(place(s,id,to));}
  function cycle(id){act('run:'+id);tick(s,4);}
  function enclosed(id){act('door:'+id);cycle(id);act('door:'+id);}
  return {put,act,cycle,enclosed};
}

function patterned(){
  const s=createBench(),{act,put,enclosed}=run(s);
  act('etch','width','review','issue');
  for(const id of ['03-03','02-08','02-03','02-10','04-01','04-05']){
    put('b',id);enclosed(id);
  }
  put('b','05-07');act('leftTip','rightTip','sweep','leftTip','rightTip');
  return restore(copy(s));
}

test('A saved etched wafer crosses the package line, reaches the recorder and returns to rework',()=>{
  const s=initLab(patterned()),{act,put,cycle,enclosed}=run(s);
  s.route='package';
  put('b','04-07');enclosed('04-07');
  put('pkg','08-04');put('die','chip04');cycle('08-04');
  put('pkg','08-03');act('auto:08-03');cycle('08-03');
  put('pkg','08-06');act(...Array(4).fill('force:08-06'));cycle('08-06');
  put('board','08-11');enclosed('08-11');put('board','08-12');
  const mount=()=>{
    put('pkg','08-08');put('lid','cap');enclosed('08-08');
    put('pkg','mount');cycle('08-12');put('board','09-03');
    put('hi','tp1');put('lo','tp2');act('bench:09-03:key');
    assert.equal(place(s,'board','rec-dock').ok,false);
    put('hi','restHI');put('lo','restLO');put('board','rec-dock');
    act('record:10-11:lock');
  };
  mount();s.route='record';
  assert.equal(s.assembly.meters['09-03'].saved.status,'open');
  for(let n=1;n<=4;n++)put('rec-lead'+n,'rec-in'+n);
  assert.equal(lift(s,'board').ok,false);
  assert.equal(place(s,'board','09-03').ok,false);
  assert.equal(place(s,'rec-ref','rec-dock').ok,false);
  const channels=sample(s).channels;
  assert.deepEqual(channels.map(c=>c.live),[false,true,true,true]);
  assert.equal(channels[0].trace.length,0);
  act('record:10-10:take');put('rec-reel','rec-reader');
  const original=copy(s.lab.record.clip);
  act('record:10-11:lock');put('board','08-12');act('remove:08-12');
  put('pkg','08-08');act('unseal:08-08');
  put('pkg','08-01');act('pad:08-01:0','net:08-01:0');cycle('08-01');
  mount();
  assert.ok(s.assembly.meters['09-03'].saved.ohms>s.wafers.b.test.ohms);
  assert.ok(sample(s).channels.every(c=>c.live));
  assert.deepEqual(copy(s.lab.record.clip),original);
  assert.ok(!operate(s,'record:01-05:analyze').ok);
  put('rec-reel','rec-writer');act('record:10-10:take');put('rec-reel','rec-reader');
  act('record:01-05:analyze');
  assert.equal(s.lab.record.clip.serial,s.assembly.serial);
  assert.ok(s.lab.record.clip.revision>original.revision);
  assert.equal(s.lab.record.clip.channels[0].site,s.lab.record.clip.channels[1].site);
  assert.equal(s.lab.record.clip.channels[2].site,s.lab.record.clip.channels[3].site);
  const cached=copy(s);cached.lab.record.clip.channels[0].trace.fill(999);
  assert.deepEqual(copy(restore(cached)),copy(s));
  restartAssembly(s);assert.equal(s.lab.record.locked,false);
  assert.equal(s.locations.board,'stock');assert.equal(s.lab.record.clip.serial,original.serial);
  put('rec-ref','rec-dock');act('record:10-11:lock');
  assert.deepEqual(copy(restore(copy(s))),copy(s));
});

test('An activity resumed mid-travel retains the actual transient at the time of STORE',()=>{
  const s=initLab(createBench()),{put,act}=run(s);s.route='flow';
  put('pr-in','pr-inlet');put('pr-out','pr-outlet');
  act('print:06-07:source','print:06-08:target','print:06-08:run');
  tick(s,.35);
  const actual=response(s);
  act('print:06-07:store');
  tick(s,.52);
  const saved=restore(copy(s));
  assert.deepEqual(saved.lab.print.stored['06-07'],actual);
  assert.equal(saved.lab.print.running['06-08'].progress,.435);
  assert.equal(lift(saved,'svc-link').ok,false);
  const corrupt=copy(s);
  corrupt.lab.print.running['06-08'].progress=0;
  assert.equal(restore(corrupt),null);
  tick(saved,3);assert.ok(place(saved,'svc-link','svc-park').ok);
  assert.equal(response(saved).ready,false);assert.equal(response(saved).total,0);
  assert.ok(operate(saved,'print:06-07:source').ok);
  assert.ok(response(saved).total>0);
  assert.deepEqual(copy(restore(copy(saved))),copy(saved));
});

test('Phase I witness is copied once and Phase IV reset preserves it, the PCB and recorded history',()=>{
  const s=initLab(patterned()),film=createFilm();
  assert.equal(filmSnapshot(film),null);
  Object.assign(film.coupons.blank,{nm:300,revision:1,lastScan:{heightNm:300},lastProbe:{sheetOhms:1/3}});
  assert.ok(importFilm(s,filmSnapshot(film)));
  assert.equal(importFilm(s,filmSnapshot(film)),false);
  assert.ok(operate(s,'stage:10-16:run').ok);tick(s,2);
  assert.equal(s.lab.stage.film.nm,300);
  film.coupons.blank.nm=400;
  assert.equal(s.lab.links.film.nm,300);
  const before=copy(s.wafers.b);
  resetLab(s);assert.equal(s.lab.links.film.nm,300);
  assert.deepEqual(copy(s.wafers.b),before);
  assert.deepEqual(copy(restore(copy(s))),copy(s));
});

test('The VR log can be inspected and turned without rewriting a capture or zone inventory',t=>{
  const {step,room,state,click}=fixture(t,false,1.62,'record',restore,pilotKey);
  click('Grip · rec-ref','Socket · rec-dock','Control · record:10-11:lock','next',
    'Grip · rec-lead1','Socket · rec-in1','next','Control · record:10-10:take');
  const s=state(),history=copy(s.history),clip=copy(s.lab.record.clip);
  assert.equal(clip.channels[0].live,true);
  room.command('log');step();assert.ok(room.mapOpen);
  for(let i=0;i<8;i++){room.command('nextPage');step(1);}
  room.command('close');assert.ok(!room.mapOpen);
  assert.deepEqual(copy(state().history),history);assert.deepEqual(copy(state().lab.record.clip),clip);
  const zone=makeBench(),old=copy(zone),totals=inventory(zone);
  assert.equal(totals.items.length,Object.keys(zone.model.vessels).length);
  assert.ok(totals.count>0&&totals.volume>0);
  const book=makeLogbook();book.open(s,null,zone,'gallery');book.turn(1);book.dispose();
  assert.deepEqual(copy(zone),old);
  zone.model.vessels.vial.cells++;
  assert.equal(inventory(zone),null);
});

test('Route shortcuts keep the same patch state across all six work aisles and after return to free movement',t=>{
  const {step,room,state,hand,note}=fixture(t,true,1.16,'record',restore,pilotKey),left=hand();
  const go=id=>{room.command(id);step();};
  assert.ok(left.grip('Grip · rec-ref'));left.drop('Socket · rec-dock');
  left.tap('Control · record:10-11:lock');step();go(1);
  assert.ok(left.grip('Grip · rec-lead1'));left.drop('Socket · rec-in1');
  for(const route of ['gallery','stage','print','flow','service','lift','bond','bench','record']){
    go(route);assert.equal(state().route,route,note());
  }
  assert.equal(state().locations['rec-lead1'],'rec-in1');
  const prior=sample(state()).channels[0];assert.ok(prior.live);
  room.end();room.start('record');step();
  assert.deepEqual(sample(state()).channels[0],prior);
});
