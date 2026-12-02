import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Box3, Matrix4, Raycaster, Vector3 } from 'three';
import { createPalacePhysics } from '../src/lib/crystal-palace/palace-physics.js';
import { createEquipmentTargets } from '../src/lib/crystal-palace/equipment-targets.js';
import { createCoffeeCup, cupFootprint, cupId, cupView } from '../src/lib/crystal-palace/coffee-cup.js';
import { getEquipmentMass } from '../src/lib/crystal-palace/equipment-masses.js';
import { looseMassKg } from '../src/lib/crystal-palace/palace-loose-items.js';

const kgPerPound = 0.45359237;
const layout = {
  groundRadius:15.182, groundY:0, balconyY:9.4, balconyInner:11.105, balconyOuter:13.486,
  doorHalfWidth:.68, padOuter:17.222, padHalfWidth:1.177, walls:[], roofPanels:[],
};
const translate = (x,y,z) => new Matrix4().makeTranslation(x,y,z);

test('every modeled instrument and loose item has a positive weight with a disclosed basis', async () => {
  const url = new URL('../src/data/equipment-revisions.generated.json',import.meta.url);
  const {records} = JSON.parse(await readFile(url,'utf8'));
  const ids = [...records.map(record => record.id),cupId,...Object.keys(looseMassKg)];
  for (const id of ids) {
    const mass = getEquipmentMass(id);
    assert.ok(mass && Number.isFinite(mass.kg) && mass.kg>0,id);
    assert.ok(['estimated','documented','design'].includes(mass.basis),id);
    if (mass.basis === 'documented') assert.match(mass.source,/^https?:\/\//,id);
  }
  for (const pounds of [45,90,135]) {
    assert.equal(getEquipmentMass('prop-ballast-'+pounds).kg,pounds*kgPerPound);
  }
  assert.equal(getEquipmentMass('unregistered-body'),null);
});

function scenario(t, benches=[]) {
  const poses = new Map(), bounds = new Map(), settled = new Set();
  const engine = createPalacePhysics({
    layout, footprints:{ benches, stations:{} },
    onPose(id, delta, resting) {
      poses.set(id,delta.clone());
      if (resting) settled.add(id);
    },
  });
  t.after(() => engine.dispose());
  function box(id, native, pounds) {
    bounds.set(id,new Box3(new Vector3(...native.slice(0,3)),new Vector3(...native.slice(3))));
    poses.set(id,new Matrix4());
    engine.register(id,native,pounds*kgPerPound);
  }
  return {
    engine, box, settled,
    bounds(id) { return bounds.get(id).clone().applyMatrix4(poses.get(id)); },
    advance(frames) { for (let i=0; i<frames; i++) engine.update(1/60); },
    hold(id,matrix) { assert.ok(engine.begin(id)); engine.move(id,matrix); },
    drop(id) { assert.ok(engine.begin(id)); engine.release(id); },
  };
}

test('45 lb is readily liftable, 90 lb follows more slowly, and anything heavier can only be pushed', t => {
  const s = scenario(t);
  const examples = [['easy',45,-4],['limit',90,0],['heavy',90.001,4]];
  for (const [id,pounds,x] of examples) {
    s.box(id,[x-.3,0,-.25,x+.3,.58,.25],pounds);
    s.hold(id,translate(0,1.5,0));
  }
  s.advance(12);
  assert.ok(s.bounds('easy').min.y > s.bounds('limit').min.y+.025,'moderate load should follow a raised hand faster');
  s.advance(240);
  assert.ok(s.bounds('limit').min.y>1.15,'the inclusive maximum must reach the hand');
  const start = s.bounds('heavy');
  const turn = new Matrix4().makeRotationX(Math.PI/2).setPosition(.8,3,0);
  s.engine.move('heavy',turn);
  s.advance(240);
  const pushed = s.bounds('heavy');
  assert.ok(Math.abs(pushed.min.y) < .035, 'a vertical or twisting pull cannot lift a heavy cabinet');
  assert.ok(Math.abs(pushed.max.y-.58) < .04, 'the cabinet stays upright');
  assert.ok(pushed.min.x > start.min.x+.1,'the grounded cabinet can still move horizontally');
});

test('an unsupported object falls over successive frames and rests on the ground or gallery at its actual elevation', t => {
  const s = scenario(t);
  for (const [id,x,y] of [['ground',0,0],['gallery',12.2,layout.balconyY]]) {
    s.box(id,[x-.15,y+2,-.15,x+.15,y+2.3,.15],1);
    s.drop(id);
  }
  s.advance(6);
  assert.ok(s.bounds('ground').min.y < 1.99 && s.bounds('ground').min.y > 1.5,'release should produce a fall, not a snap to the floor');
  s.advance(300);
  for (const [id,height] of [['ground',0],['gallery',layout.balconyY]]) {
    assert.ok(Math.abs(s.bounds(id).min.y-height) < .025, id+' resting elevation');
    assert.ok(s.settled.has(id),id+' reports a settled pose for saving');
  }
});

test('heavier grounded objects take longer to push across the same floor', t => {
  const s = scenario(t);
  s.box('weight',[-2.2,0,-.2,-1.8,.3,.2],135);
  s.box('equipment',[1.8,0,-.2,2.2,.3,.2],540);
  const before = ['weight','equipment'].map(id => s.bounds(id).min.z);
  for (const id of ['weight','equipment']) s.hold(id,translate(0,0,2));
  s.advance(60);
  const movement = ['weight','equipment'].map((id,i) => s.bounds(id).min.z-before[i]);
  assert.ok(movement[1]>.01,'heavy freestanding equipment responds to a sustained push');
  assert.ok(movement[0]>movement[1]+.025,'at the same reach and elapsed time, the lighter load slides farther');
});

test('a heavy cabinet stops at the visitor and can be pushed onward when the visitor steps aside', t => {
  const s = scenario(t);
  s.box('cabinet',[-1.2,0,-.2,-.8,1.4,.2],135);
  s.engine.setPlayerPosition(new Vector3(0,0,0));
  s.hold('cabinet',translate(2,0,0));
  s.advance(360);
  const leadingFace = s.bounds('cabinet').max.x;
  assert.ok(leadingFace > -.50 && leadingFace < -.20,'the cabinet approaches without overlapping the visitor');
  s.engine.setPlayerPosition(new Vector3(0,0,2));
  s.advance(360);
  assert.ok(s.bounds('cabinet').min.x > .4,'the cabinet can pass the now-vacant location');
});

test('a load can land on another object on a bench and falls again when its support is removed', t => {
  const s = scenario(t,[[0,0,1.8,.8,0,.90,0]]);
  s.box('support',[-.34,.90,-.34,.34,1.50,.34],65);
  s.box('parcel',[-.14,2.4,-.14,.14,2.7,.14],2);
  s.drop('parcel');
  s.advance(300);
  assert.ok(Math.abs(s.bounds('parcel').min.y-1.50) < .035,'the parcel lands on the support, above the bench');
  // Remove the lower body instantaneously as an owner reset/restore would.
  // This exercises a sleeping stack; no direct action is taken on the parcel.
  s.engine.setPose('support',translate(1.2,0,0));
  s.advance(300);
  assert.ok(Math.abs(s.bounds('parcel').min.y-.90) < .035,'upper body must wake and settle onto the exposed bench');
});

test('the real loose cup only commits a settled drop and reloads at that pose, with cancellation and reset intact', t => {
  function makeScene() {
    const [cx,cz] = cupFootprint;
    const targets = createEquipmentTargets();
    const engine = createPalacePhysics({
      layout, footprints:{benches:[[cx,cz,.6,.5,0,.90,0]],stations:{[cupId]:cupFootprint}},
      onPose: (id,delta,settled) => targets.applyPhysicsPose(id,delta,settled),
    });
    targets.setPhysics(engine);
    const cup = createCoffeeCup();
    targets.register(cup);
    t.after(() => { targets.dispose(); engine.dispose(); });
    return {cup,targets,engine};
  }
  const {cup,targets,engine} = makeScene();
  const eye = new Vector3(cupView.x,1.62,cupView.z);
  const direction = new Vector3(cupFootprint[0],.95,cupFootprint[1]).sub(eye).normalize();
  const hit = targets.pick(new Raycaster(eye,direction,0,4));
  assert.equal(hit?.stationId,cupId,'ordinary operate-mode grip can pick up the loose cup');
  const grip = targets.begin(hit), start = grip.object.matrixWorld.clone();
  function reach(dx,dy) {
    grip.update(translate(dx,dy,0).multiply(start));
    for (let i=0;i<120;i++) engine.update(1/60);
  }
  reach(0,.7);
  reach(1.3,.7);
  assert.deepEqual(targets.snapshot(),{});
  assert.ok(grip.release());
  for (let i=0;i<360;i++) engine.update(1/60);
  const saved = targets.snapshot();
  assert.ok(saved[cupId]?.pose,'a settled object must be included in the next owner checkpoint');
  const finalMatrix = cup.children[0].matrix.clone();
  assert.ok(finalMatrix.elements[13] < .08 && finalMatrix.elements[13] > -.02,'cup comes to rest on the floor beside the bench');
  const reopened = makeScene();
  reopened.targets.restore(saved);
  assert.ok(finalMatrix.elements.every((n,i)=>Math.abs(n-reopened.cup.children[0].matrix.elements[i])<.002),'restored scene reproduces the saved pose');
  const again = reopened.targets.begin({stationId:cupId,wholeStation:true,point:new Vector3().setFromMatrixPosition(finalMatrix)});
  assert.ok(again);
  again.update(translate(0,.6,0).multiply(again.object.matrixWorld));
  for (let i=0;i<20;i++) reopened.engine.update(1/60);
  again.cancel();
  assert.deepEqual(reopened.targets.snapshot(),saved);
  assert.ok(reopened.targets.reset(cupId));
  assert.deepEqual(reopened.targets.snapshot(),{});
});
