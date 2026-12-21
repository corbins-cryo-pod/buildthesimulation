import test from 'node:test';
import assert from 'node:assert/strict';
import {
  at, canLift, canReach, canSeat, context, makeBench, operate, restoreBench, seat, tick,
} from '../src/lib/crystal-palace/culture/bench.js';
import {summarize} from '../src/lib/crystal-palace/culture/model.js';

const copy = value => JSON.parse(JSON.stringify(value));
const view = (bench,id) => summarize(bench.model,id);
const pass = result => assert.equal(result.ok,true,result.message);
function blocked(bench,command) {
  const before = copy(bench);
  const result = command();
  assert.equal(result.ok,false,result.message);
  assert.ok(result.message.length);
  assert.deepEqual(bench,before);
}
function stroke(bench,from,to) {
  pass(operate(bench,from,['pipette']));
  assert.equal(view(bench,'pipette').fill,1);
  pass(operate(bench,to,['pipette']));
  assert.equal(view(bench,'pipette').fill,0);
}
function loadedBench() {
  const b = makeBench();
  pass(operate(b,'cryo'));
  pass(seat(b,'vial','warm'));
  pass(operate(b,'cryo'));
  tick(b,4);
  pass(seat(b,'vial','left'));
  pass(seat(b,'balance','right'));
  pass(operate(b,'lid'));
  pass(operate(b,'run'));
  return b;
}

test('one inventory carries the dewar sample through the two dishes and observation seats', () => {
  const b = loadedBench();
  tick(b,6);
  assert.ok(view(b,'vial').pelleted>0);
  pass(operate(b,'lid'));
  pass(seat(b,'vial','work1'));
  pass(operate(b,'mix'));
  assert.equal(view(b,'vial').pelleted,0);
  pass(seat(b,'dish','work2'));
  pass(seat(b,'control','work3'));
  stroke(b,'vial','dish');
  stroke(b,'vial','control');
  stroke(b,'support','dish');
  stroke(b,'matrix','control');
  assert.equal(b.strokes,8);
  assert.equal(view(b,'vial').cells,0);
  assert.equal(view(b,'dish').cells,120);
  assert.equal(view(b,'control').cells,120);
  blocked(b,()=>seat(b,'dish','upper'));
  pass(operate(b,'door'));
  pass(seat(b,'dish','upper'));
  pass(seat(b,'control','lower'));
  tick(b,2);
  assert.equal(view(b,'dish').growth,0);
  pass(operate(b,'door'));
  assert.deepEqual(context(b).incubating,['dish','control']);
  blocked(b,()=>seat(b,'dish','scope'));
  tick(b,7);
  const a = view(b,'dish'), other = view(b,'control');
  assert.ok(a.growth > other.growth && other.growth>0);
  assert.ok(other.attached > a.attached && a.attached>0);
  pass(operate(b,'door'));
  pass(seat(b,'dish','scope'));
  blocked(b,()=>seat(b,'control','scope'));
  assert.deepEqual(view(b,at(b,'scope')),a);
  pass(operate(b,'door'));
  tick(b,3);
  assert.equal(view(b,'dish').growth,a.growth);
  assert.ok(view(b,'control').growth>other.growth);
  for (const slot of ['imager','timeLapse','reader','scope']) {
    pass(seat(b,'dish',slot));
    assert.equal(view(b,at(b,slot)).id,'dish');
  }
  assert.deepEqual(restoreBench(copy(b)),b);
});

test('grips exclude live contacts, reserve their origin and cancel without moving the item', () => {
  const b = makeBench();
  blocked(b,()=>seat(b,'vial','warm'));
  pass(operate(b,'cryo'));
  pass(canLift(b,'vial'));
  const held = ['vial'];
  blocked(b,()=>canLift(b,'vial',held));
  blocked(b,()=>operate(b,'cryo',held));
  assert.equal(at(b,'rack',held),null);
  assert.equal(at(b,'rack'),'vial');
  pass(seat(b,'vial','warm'));
  tick(b,2);
  const before = view(b,'vial');
  tick(b,4,held);
  assert.deepEqual(view(b,'vial'),before);
  blocked(b,()=>operate(b,'sash',held));
  tick(b,2);
  assert.equal(view(b,'vial').thaw,1);
  pass(seat(b,'vial','work1'));
  assert.equal(at(b,'work1',held),null);
  blocked(b,()=>canSeat(b,'dish','work1'));
  blocked(b,()=>operate(b,'mix',held));
  pass(operate(b,'mix'));
  pass(operate(b,'door'));
  pass(seat(b,'dish','upper'));
  blocked(b,()=>operate(b,'door',['dish','pipette']));
  assert.equal(at(b,'upper'),'dish');
  assert.deepEqual(restoreBench(copy(b)),b);
});

test('the rotor interlock survives grips, stopped loads and a checkpoint during motion', () => {
  const b = makeBench();
  pass(operate(b,'cryo'));
  pass(seat(b,'vial','left'));
  blocked(b,()=>operate(b,'run'));
  blocked(b,()=>operate(b,'lid',['vial']));
  pass(operate(b,'lid'));
  blocked(b,()=>operate(b,'run'));
  pass(operate(b,'lid'));
  pass(seat(b,'balance','right'));
  assert.deepEqual(context(b,['balance']).rotor,['vial',null]);
  pass(operate(b,'lid'));
  blocked(b,()=>operate(b,'run'));
  const running = loadedBench();
  tick(running,2.5);
  const restored = restoreBench(copy(running));
  assert.deepEqual(restored,running);
  blocked(restored,()=>operate(restored,'lid'));
  blocked(restored,()=>seat(restored,'balance','weight'));
  pass(operate(restored,'run'));
  blocked(restored,()=>operate(restored,'lid'));
  tick(restored,2);
  pass(operate(restored,'lid'));
  pass(seat(restored,'balance','weight'));
  pass(seat(restored,'vial','counter'));
  assert.equal(at(restored,'counter'),'vial');
  assert.equal(view(restored,'vial').cells,240);
});

test('only accessible cabinet supplies accept the plunger and partial strokes survive saving', () => {
  const b = makeBench();
  const hand = ['pipette'];
  blocked(b,()=>canLift(b,'waste'));
  blocked(b,()=>seat(b,'support','upper'));
  blocked(b,()=>seat(b,'support','constructor'));
  blocked(b,()=>operate(b,'support'));
  blocked(b,()=>operate(b,'support',[...hand,'support']));
  blocked(b,()=>operate(b,'sash',hand));
  pass(operate(b,'sash'));
  blocked(b,()=>canReach(b,'tool'));
  blocked(b,()=>operate(b,'support',hand));
  pass(operate(b,'sash'));
  pass(operate(b,'light'));
  blocked(b,()=>operate(b,'support',hand));
  pass(operate(b,'light'));
  pass(seat(b,'support','cold'));
  blocked(b,()=>operate(b,'support',hand));
  pass(seat(b,'support','work4'));
  pass(operate(b,'support',hand));
  blocked(b,()=>operate(b,'matrix',hand));
  const saved = restoreBench(copy(b));
  assert.equal(saved.strokes,1);
  assert.equal(view(saved,'pipette').fill,1);
  pass(operate(saved,'tube',hand));
  assert.equal(saved.strokes,2);
  assert.equal(view(saved,'tube').fractions.support,1);
  stroke(saved,'tube','waste');
  assert.equal(view(saved,'waste').volume,1);
});

test('invalid seats, duplicate occupancy, malformed controls and mismatched rotor saves are rejected', () => {
  const b = loadedBench();
  for (const change of [
    x => x.version++,
    x => x.strokes = -1,
    x => x.strokes = 1,
    x => x.locations.vial = ['left'],
    x => x.locations.control = 'spare',
    x => x.locations.tube = 'cold',
    x => x.locations.extra = 'work1',
    x => delete x.locations.vial,
    x => x.flags.sash = 1,
    x => x.flags.lid = true,
    x => x.model.rotor.load.reverse(),
    x => x.model.vessels.vial.cells--,
  ]) {
    const invalid = copy(b);
    change(invalid);
    assert.equal(restoreBench(invalid),null);
  }
});
