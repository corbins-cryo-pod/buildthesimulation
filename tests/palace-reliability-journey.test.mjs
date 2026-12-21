import assert from 'node:assert/strict';
import test from 'node:test';
import {createBench,restore,operate,place,tick,restartAssembly,lift} from '../src/lib/crystal-palace/foundry/model.js';
import {initLab,importFilm,resetReliability,resetImaging,resetLab,reliabilityGroup,owner} from '../src/lib/crystal-palace/interface/state.js';
import {evidence,testsPage,kitPage} from '../src/lib/crystal-palace/reliability/journal.js';
import {terminalPair} from '../src/lib/crystal-palace/assembly/network.js';
import {sample} from '../src/lib/crystal-palace/interface/record.js';
import {traceChange} from '../src/lib/crystal-palace/imaging/archive.js';

const copy=x=>JSON.parse(JSON.stringify(x));
const check=x=>assert.ok(x.ok,x.message);
const act=(s,...ops)=>ops.forEach(k=>typeof k==='number'?tick(s,k):Array.isArray(k)?check(place(s,...k)):check(operate(s,k)));
function resume(s){
  const q=restore(copy(s));
  assert.ok(q,'could not restore last action '+JSON.stringify(s.history.at(-1)).slice(0,125));
  assert.deepEqual(copy(q),copy(s));
  return q;
}
function board(){
  const s=initLab(createBench());
  importFilm(s,{serial:'C–01',nm:200,revision:2,sheet:1.2,height:200});
  const run=id=>act(s,'run:'+id,4);
  const enclosed=id=>act(s,'door:'+id,'run:'+id,4,'door:'+id);
  act(s,'etch','width','review','issue');
  for(const id of ['03-03','02-08','02-03','02-10','04-01','04-05','04-07']){
    act(s,['b',id]);enclosed(id);
  }
  act(s,['pkg','08-04'],['die','chip04']);run('08-04');
  act(s,['pkg','08-03'],'auto:08-03');run('08-03');
  act(s,['board','08-11']);enclosed('08-11');
  act(s,['board','08-12'],['pkg','08-08'],['lid','cap']);enclosed('08-08');
  act(s,['pkg','mount']);run('08-12');
  return s;
}
function meter(s,a=1,b=2){
  act(s,['board','09-03'],['hi','tp'+a],['lo','tp'+b],'bench:09-03:key');
  assert.equal(place(s,'board','img-14-10').ok,false);
  act(s,['hi','restHI'],['lo','restLO']);
  return s.assembly.meters['09-03'].saved;
}
function image(s,item='board'){
  act(s,[item,'img-12-01'],'micro:12-01:lock','micro:12-01:scan',3,'micro:12-01:lock');
  return s.lab.imaging.frames.at(-1);
}
const lock='durability:14-10:lock',seed='durability:14-10:mode',run='durability:14-10:run';
test('Instrument readings remain attributable through stress, visual localization, remounting and a physical retest',()=>{
  const s=board(),original=meter(s),donor=copy(s.wafers.b),control=terminalPair(s.assembly,2,3);
  assert.ok(original.ohms>0);
  act(s,['board','rec-dock'],'record:10-11:lock');
  for(let n=1;n<=4;n++)act(s,['rec-lead'+n,'rec-in'+n]);
  act(s,'record:10-10:take','record:10-11:lock');
  const clip=copy(s.lab.record.clip),a=image(s);
  act(s,['board','img-15-14'],'sensory:15-14:lock','sensory:15-14:save',3,'sensory:15-14:lock');
  const baseline=copy(s.lab.sensory.stations['15-14'].saved);
  act(s,['board','img-14-10'],lock,seed,run,.75);
  const q=resume(s);
  assert.equal(place(q,'board','09-03').ok,false);
  act(q,5,lock);
  const b=image(q);
  assert.equal(b.sample.serial,a.sample.serial);
  assert.equal(b.sample.revision,original.revision+1);
  assert.equal(traceChange({...a,solver:'CP-IMG/1'},{...b,solver:'CP-IMG/1'}).trace.after.ohms,null);
  const report=evidence(q);
  assert.equal(report.prior.n,a.n);assert.equal(report.current.n,b.n);
  assert.equal(report.first.evidence.bench,original.ohms);
  assert.equal(report.first.evidence.capture,clip.n);
  assert.equal(report.first.evidence.witness.nm,200);
  assert.equal(report.retest,null);assert.equal(report.clip,null);
  assert.equal(meter(q,3,4).ohms,control.ohms);
  assert.equal(evidence(q).retest,null);
  assert.equal(meter(q,2,1).status,'open');
  assert.equal(evidence(q).retest.ohms,null);
  // Rechecking an undamaged second trace shouldn't erase a valid retest.
  assert.equal(meter(q,3,4).ohms,control.ohms);
  assert.equal(evidence(q).baseline.ohms,original.ohms);
  assert.equal(evidence(q).retest.status,'open');
  assert.equal(testsPage(q)[1][5][1],'OPEN');
  act(q,['board','rec-dock'],'record:10-11:lock');
  assert.deepEqual(sample(q).channels.map(c=>c.live),[true,false,true,true]);
  act(q,'record:10-11:lock',['board','img-15-14'],'sensory:15-14:lock','sensory:15-14:compare');
  assert.ok(q.history.at(-1).reading.peakDelta>0);
  assert.deepEqual(copy(q.lab.sensory.stations['15-14'].saved),baseline);
  assert.deepEqual(copy(q.lab.record.clip),clip);
  assert.deepEqual(copy(q.wafers.b),donor);
  resume(q);
  resetReliability(q);
  assert.equal(terminalPair(q.assembly,0,1).ohms,null);
  assert.ok(lift(q,'board').ok);
  restartAssembly(q);
  assert.equal(evidence(q).first,undefined);
  assert.equal(q.assembly.archive[0].durability.failed,true);
  resume(q);
});

test('Load pre-VI saves, protect occupied stages, preserve reference serials and discard stale playback fields',()=>{
  const raw=initLab(createBench());
  image(raw,'img-ref');
  for(const k of Object.keys(raw.locations))if(reliabilityGroup(owner(k)))delete raw.locations[k];
  for(const name of ['durability','materials','register','sensory'])delete raw.lab[name];
  const s=restore(copy(raw));
  assert.ok(s);assert.equal(s.lab.imaging.frames.length,1);
  for(const k of ['dur-ref','sense-ref','reg-phantom','mat-strip','mat-disc','mat-pan'])assert.ok(s.locations[k]);
  assert.ok(kitPage(s)[1].every(r=>/^\d\d-\d\d$/.test(r[3])));
  act(s,['img-ref','img-refhome'],['dur-ref','img-14-10'],lock);
  assert.ok(!place(s,'dur-ref','img-15-14').ok);
  assert.ok(!place(s,'mat-strip','img-14-10').ok);
  act(s,seed,run,5,lock);
  const img=image(s,'dur-ref');
  assert.equal(img.sample.pattern.fault,'open');
  act(s,'micro:12-01:lock','micro:12-01:scan',.2);
  resetReliability(s);
  assert.ok(!s.lab.micro.running['12-01']);
  assert.ok(!s.lab.micro.scopes['12-01'].locked);
  assert.notEqual(s.lab.durability.reference.serial,img.sample.serial);
  act(s,['dur-ref','img-15-14'],'sensory:15-14:lock');
  resetLab(s);resetImaging(s);
  assert.ok(!lift(s,'dur-ref').ok);
  const forged=copy(s);
  forged.lab.durability.reference.pattern.fault='open';
  assert.equal(restore(forged).lab.durability.reference.pattern.fault,'none');
  resume(s);
});
test('New packages and new record runs withdraw only their own items without leaving an orphaned clamp',()=>{
  const s=board();
  act(s,['board','img-14-10'],lock,seed,run,1,['rec-ref','img-15-13'],'sensory:15-13:lock','sensory:15-13:save',.1);
  resetLab(s);
  assert.ok(!s.lab.sensory.stations['15-13'].locked);
  assert.equal(s.lab.sensory.running['15-13'],undefined);
  assert.ok(!lift(s,'board').ok);
  restartAssembly(s);
  assert.ok(!s.lab.durability.stations['14-10'].locked);
  assert.equal(s.lab.durability.running['14-10'],undefined);
  act(s,['dur-ref','img-14-10'],lock,run,5);
  assert.equal(s.assembly.durability,undefined);
  resume(s);
});
test('A fixture reset cannot erase a partial seeded exposure on a fabricated device',()=>{
  const s=board();
  act(s,['board','img-14-10'],lock,seed,run,1);
  resetReliability(s);
  assert.equal(s.assembly.durability.bend,250);
  assert.equal(s.assembly.durability.last.stopped,true);
  assert.ok(lift(s,'board').ok);
  resume(s);
});
