import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MEDIA, createCulture, mix, stepCulture, summarize, toggleRotor, transfer, validateCulture,
} from '../src/lib/crystal-palace/culture/model.js';

const rotor = {rotor:['vial','balance'], lidClosed:true};
const chamber = {incubating:['dish','control']};
const copy = s => JSON.parse(JSON.stringify(s));

function thawed() {
  const s = createCulture();
  stepCulture(s,4,{warming:'vial'});
  return s;
}

function stroke(s,from,to) {
  for (const pair of [[from,'pipette'],['pipette',to]]) {
    const result = transfer(s,...pair);
    assert.equal(result.ok,true,result.message);
    assert.equal(validateCulture(s),true);
  }
}

test('thaw follows bath contact and frozen or invalid operations leave the inventory unchanged', () => {
  const s = createCulture();
  const start = copy(s);
  for (const result of [
    transfer(s,'vial','pipette'), transfer(s,'support','dish'), transfer(s,'pipette','tube'),
    transfer(s,'missing','pipette'), mix(s,'vial'), toggleRotor(s,rotor),
  ]) assert.equal(result.ok,false);
  assert.deepEqual(s,start);
  stepCulture(s,2,{warming:'vial'});
  const half = summarize(s,'vial');
  assert.ok(Math.abs(half.thaw-.5) < 1e-7);
  stepCulture(s,7);
  assert.deepEqual(summarize(s,'vial'),half);
  stepCulture(s,2,{warming:'vial'});
  assert.equal(summarize(s,'vial').thaw,1);
  assert.notEqual(half.color,summarize(s,'vial').color);
  assert.equal(transfer(s,'vial','pipette').ok,true);
  const loaded = copy(s);
  for (const id of ['support','balance','pipette']) assert.equal(transfer(s,'pipette',id).ok,false);
  assert.equal(transfer(s,'vial','pipette').ok,false);
  assert.deepEqual(s,loaded);
  assert.equal(transfer(s,'pipette','waste').ok,true);
  assert.equal(transfer(s,'waste','pipette').ok,false);
  assert.equal(validateCulture(s),true);
  assert.equal(summarize(s,'waste').cells,120);
});

test('opposing load, mass and lid interlocks hold through acceleration and braking', () => {
  const s = thawed();
  assert.equal(toggleRotor(s,{...rotor,lidClosed:false}).ok,false);
  assert.equal(toggleRotor(s,{...rotor,rotor:['vial',null]}).ok,false);
  assert.equal(toggleRotor(s,{...rotor,rotor:['vial','vial']}).ok,false);
  stroke(s,'vial','tube');
  assert.match(toggleRotor(s,rotor).message,/imbalance/);
  const matched = {...rotor,rotor:['vial','tube']};
  assert.equal(toggleRotor(s,matched).ok,true);
  stepCulture(s,.6,matched);
  assert.ok(Math.abs(s.rotor.speed-.5)<1e-8 && s.rotor.angle>0);
  assert.equal(transfer(s,'tube','pipette').ok,false);
  assert.equal(toggleRotor(s,matched).ok,true);
  stepCulture(s,.25,matched);
  assert.equal(s.rotor.phase,'braking');
  assert.equal(mix(s,'vial').ok,false);
  stepCulture(s,1,matched);
  assert.equal(s.rotor.phase,'idle');
  assert.equal(s.rotor.speed,0);
  assert.equal(toggleRotor(s,matched).ok,true);
  stepCulture(s,2,matched);
  assert.equal(s.rotor.phase,'spinning');
  stepCulture(s,.1,{...matched,lidClosed:false});
  assert.equal(s.rotor.phase,'braking');
  stepCulture(s,2,matched);
  assert.equal(s.rotor.running,false);
  assert.equal(validateCulture(s),true);
});

test('spin separates cells, the plunger samples mobile cells only, and mixing restores suspension', () => {
  const s = thawed();
  assert.equal(toggleRotor(s,rotor).ok,true);
  stepCulture(s,6,rotor);
  assert.equal(s.rotor.running,false);
  const spun = summarize(s,'vial');
  assert.ok(spun.pellet>.5 && spun.pellet<1);
  stroke(s,'vial','tube');
  const decanted = summarize(s,'vial');
  assert.equal(decanted.pelleted,spun.pelleted);
  assert.equal(decanted.cells + summarize(s,'tube').cells,spun.cells);
  assert.equal(mix(s,'vial').ok,true);
  assert.equal(summarize(s,'vial').suspended,decanted.cells);
  assert.equal(summarize(s,'vial').pellet,0);
  stepCulture(s,5);
  const clusters = summarize(s,'vial').clumps;
  assert.ok(clusters > 0);
  mix(s,'vial');
  assert.ok(summarize(s,'vial').clumps < clusters);
});

test('same load in a more viscous blend settles more slowly', () => {
  const run = medium => {
    const s = thawed();
    stroke(s,'vial','tube');
    stroke(s,medium,'tube');
    stroke(s,'balance','waste');
    stroke(s,medium,'balance');
    const c = {rotor:['tube','balance'],lidClosed:true};
    assert.equal(toggleRotor(s,c).ok,true);
    stepCulture(s,6,c);
    return summarize(s,'tube');
  };
  const thin = run('carrier'), thick = run('matrix');
  assert.equal(thin.cells,thick.cells);
  assert.ok(thin.viscosity<thick.viscosity && thin.pellet>thick.pellet);
});

test('matched dishes diverge by blend, growth pauses on removal and bound cells stay in place', () => {
  const s = thawed();
  stroke(s,'vial','dish');
  stroke(s,'vial','control');
  stroke(s,'support','dish');
  stroke(s,'matrix','control');
  stepCulture(s,6,chamber);
  const a = summarize(s,'dish'), b = summarize(s,'control');
  assert.equal(a.cells,b.cells);
  assert.equal(a.fill,1/3);
  assert.equal(a.support,MEDIA.support.support/2);
  assert.notEqual(a.color,b.color);
  assert.ok(a.attached>0 && a.attached<b.attached && a.growth>b.growth && b.growth>0);
  stepCulture(s,6,{incubating:['control']});
  assert.equal(summarize(s,'dish').growth,a.growth);
  assert.ok(summarize(s,'control').growth>b.growth);
  const before = summarize(s,'dish');
  stroke(s,'dish','waste');
  stroke(s,'dish','waste');
  assert.deepEqual(summarize(s,'waste').fractions,before.fractions);
  const dry = summarize(s,'dish');
  assert.equal(dry.volume,0);
  assert.equal(dry.cells,before.attached);
  assert.equal(mix(s,'dish').ok,false);
});

test('fixed simulation ticks survive different headset rates and a JSON checkpoint during a spin', () => {
  const s = thawed();
  toggleRotor(s,rotor);
  stepCulture(s,.375,rotor);
  const restored = copy(s);
  assert.equal(validateCulture(restored),true);
  stepCulture(s,8,rotor);
  for (let i=0; i<72*8; i++) stepCulture(restored,1/72,rotor);
  assert.deepEqual(restored.rotor,s.rotor);
  assert.deepEqual(restored.vessels,s.vessels);
  assert.equal(validateCulture(restored),true);
});

test('restoration rejects broken mixture totals, impossible populations and malformed rotor states', () => {
  const s = thawed();
  for (const mutate of [
    x => x.vessels.vial.fluid.carrier--,
    x => x.vessels.vial.cells--,
    x => x.vessels.tube.attached++,
    x => x.vessels.vial.clumps = 241,
    x => x.vessels.vial.thaw = NaN,
    x => x.vessels.matrix.capacity = 999,
    x => x.rotor.speed = 1,
    x => x.rotor.load = ['vial'],
    x => x.rotor = null,
  ]) {
    const candidate = copy(s);
    mutate(candidate);
    assert.equal(validateCulture(candidate),false);
  }
});
