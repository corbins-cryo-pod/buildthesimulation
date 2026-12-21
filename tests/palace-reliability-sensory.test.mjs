import assert from 'node:assert/strict';
import test from 'node:test';
import {fixture} from './helpers/palace-workbench.mjs';
import {createBench,lift,operate,place,tick,restore,pilotKey} from '../src/lib/crystal-palace/foundry/model.js';
import {initLab,resetLab,resetReliability} from '../src/lib/crystal-palace/interface/state.js';
import {ids,seat} from '../src/lib/crystal-palace/reliability/sensory.js';
import {recipe,predict,difference,contribution,section,spine,fraction,landmark,side} from '../src/lib/crystal-palace/reliability/sensory-model.js';
import {layersAt} from '../src/lib/retina-lab/anatomy.mjs';
import {retinalSurface,retinalToVisual} from '../src/lib/retina-lab/coordinates.mjs';

const clone=x=>JSON.parse(JSON.stringify(x));
const check=r=>assert.ok(r.ok,r.message);
const close=(x,y,eps=1e-9)=>assert.ok(Math.abs(x-y)<eps,x+' vs '+y);
const first='15-14',tile='sense-ref';
const init=()=>{const s=initLab(createBench());s.route='sensory';return s;};
const at=(s,id)=>s.lab.sensory.stations[id];
const dial=(s,id,op,dir=1)=>check(operate(s,'sensory:'+id+':'+op,dir));
function reloaded(s){
  const q=restore(clone(s));assert.ok(q);
  assert.deepEqual(clone(q),clone(s));
  return q;
}
function load(s,id,k=tile){
  check(place(s,k,seat(id)));
  dial(s,id,'lock');
}
function save(s,id){
  dial(s,id,'save');tick(s,3);
  return at(s,id).saved;
}

test('Phase VI carrier reservations, capture interruption, in-flight reload and saved replay',()=>{
  const s=init(),code=op=>'sensory:'+first+':'+op;
  assert.ok(!operate(s,code('lock')).ok);
  assert.ok(!place(s,'img-ref',seat(first)).ok);
  assert.ok(!place(s,tile,'img-12-01').ok);
  check(place(s,tile,seat(first)));
  assert.ok(!operate(s,code('lock'),1,[tile]).ok);
  assert.ok(!operate(s,code('save')).ok);
  dial(s,first,'lock');
  assert.ok(!lift(s,tile).ok);
  assert.ok(!place(s,tile,seat(ids[1])).ok);
  assert.ok(!operate(s,code('compare')).ok);
  assert.ok(!operate(s,code('lock:noise')).ok);
  dial(s,first,'save');tick(s,.26);
  for(const op of ['lock','channel','gap','source','compare','position','turn','mute'])assert.ok(!operate(s,code(op)).ok);
  const q=reloaded(s);tick(s,2);tick(q,2);
  const before=clone(at(s,first).saved);
  assert.deepEqual(clone(q),clone(s));
  dial(s,first,'mute');dial(s,first,'save');tick(s,.26);dial(s,first,'save');tick(s,2);
  assert.deepEqual(clone(at(s,first).saved),before);
  const forged=clone(s);forged.lab.sensory.stations[first].saved.channels[0].level=345;
  assert.deepEqual(clone(restore(forged)),clone(s));
  reloaded(s);
});

test('The retinal adapter samples nine curved Vision Laboratory layers and retains the physical pose across viewers',()=>{
  const s=init();
  load(s,first);
  for(const op of ['turn','position','gap','channel','mute'])dial(s,first,op);
  const a=save(s,first);
  assert.equal(a.points.length,4);
  const p=a.points[1];
  assert.equal(p.x,90);assert.equal(p.y,-30);
  close(p.yDeg,retinalToVisual(90,-30).yDeg);
  close(p.z,retinalSurface(90,-30));close(p.clearance,a.z0-p.z);
  assert.equal(predict(a).length,side*side);
  dial(s,first,'lock');
  load(s,'15-10');
  const b=save(s,'15-10');
  assert.deepEqual(b.points,a.points);assert.deepEqual(b.controls,a.controls);
  const crop=section(b);
  for(const {layers,x,y,surface} of crop){
    assert.equal(x,90);assert.equal(layers.length,9);
    assert.deepEqual(layers,layersAt(x,y));close(surface,retinalSurface(x,y));
  }
  dial(s,'15-10','lock');load(s,'15-13');
  const c=save(s,'15-13');
  assert.equal(c.controls.position,0);
  assert.equal(c.controls.muted,2);
  assert.equal(difference(c,a),null);
  reloaded(s);
});

test('Normalized adapter uses the same OpenEar display path and interpolates by sampled arc distance',()=>{
  for(const [i,p] of spine.displayPoints.entries()){
    const xyz=landmark(fraction(i));
    p.forEach((x,j)=>close(xyz[j],x,1e-5));
    if(i){
      const mid=landmark((fraction(i)+fraction(i-1))*.5);
      p.forEach((x,j)=>close(mid[j],.5*(x+spine.displayPoints[i-1][j]),1e-5));
    }
  }
  const s=init();
  load(s,'15-13');
  const a=save(s,'15-13');
  dial(s,'15-13','position');dial(s,'15-13','gap');
  const b=save(s,'15-13');
  close(b.points[1].place-a.points[1].place,.045);
  assert.ok(b.peak<a.peak);
  const chart=predict(b);
  assert.equal(chart.length,spine.arcMm.length);
  assert.ok(difference(b,a).peak>0);
  assert.notDeepEqual(a.points[1].point,b.points[1].point);
});

test('One mute removes only its supported path on five instruments, for simultaneous and sequential inputs',()=>{
  for(const id of ids)for(const source of [0,1]){
    const s=init();load(s,id);
    if(source)dial(s,id,'source');
    const baseline=save(s,id),a=predict(baseline);
    for(let n=0;n<4;n++){
      dial(s,id,'mute');
      const q=recipe(s,id,tile,at(s,id)),live=predict(q),removed=contribution(baseline,n);
      assert.equal(q.channels[n].level,0);
      assert.ok(removed.some(v=>Math.abs(v)>.1));
      for(const c of q.channels)if(c.n!==n)assert.deepEqual(c,baseline.channels[c.n]);
      for(let i=0;i<a.length;i++)close(a[i]-live[i],removed[i]);
      dial(s,id,'compare');
      close(s.history.at(-1).reading.peakDelta,difference(baseline,q).peak);
      dial(s,id,'compare');dial(s,id,'mute');dial(s,id,'channel');
    }
    assert.deepEqual(at(s,id).saved,baseline);
    for(let n=0;n<4;n++){dial(s,id,'mute');dial(s,id,'channel');}
    assert.ok(predict(recipe(s,id,tile,at(s,id))).every(v=>v===0));
  }
  const s=init();load(s,'15-11');const a=save(s,'15-11');dial(s,'15-11','lock');
  load(s,'15-12');const b=save(s,'15-12');
  assert.notDeepEqual(predict(a),predict(b));
});

test('Seeded FLEX damage silences N2 and preserves N1, N3 and N4. Earlier response stays frozen',()=>{
  const s=init(),k='dur-ref';
  load(s,first,k);
  const a=save(s,first),previous=clone(a);
  assert.deepEqual(a.channels.map(c=>c.site),[0,0,1,1]);
  dial(s,first,'lock');check(place(s,k,'img-14-10'));
  for(const op of ['lock','mode','run'])check(operate(s,'durability:14-10:'+op));
  tick(s,5);check(operate(s,'durability:14-10:lock'));
  load(s,first,k);dial(s,first,'compare');
  const b=recipe(s,first,k,at(s,first));
  assert.equal(b.serial,a.serial);assert.ok(b.revision>a.revision);
  assert.deepEqual(b.channels.map(c=>c.status),['OK','OPEN','OK','OK']);
  assert.equal(b.channels[1].level,0);assert.ok(b.channels[0].level>0);
  for(const n of [2,3])assert.deepEqual(b.channels[n],a.channels[n]);
  assert.ok(s.history.at(-1).reading.peakDelta>0);
  assert.deepEqual(clone(a),previous);
  dial(s,first,'lock');check(place(s,k,'dur-home'));
  load(s,first);
  assert.ok(!operate(s,'sensory:15-14:compare').ok);
  resetReliability(s);reloaded(s);
});

test('PCB uses its bonded terminal assignment, interrupted bonds, fabricated shape and offset. Bridges refuse capture',()=>{
  const s=init(),id='15-13';
  s.assembly=structuredClone(s.lab.durability.reference);
  s.assembly.serial='PKG-97';s.assembly.pattern.design.shape='square';s.assembly.pattern.dy=15;
  s.assembly.bonds[0].net=3;s.assembly.bonds[3].net=0;
  s.assembly.bonds[1].broken=true;
  const q=recipe(s,id,'board',at(s,id));
  assert.deepEqual(q.channels.map(c=>c.site),[1,null,1,0]);
  assert.equal(q.shape,'square');assert.equal(q.channels[1].level,0);
  assert.equal(q.channels[1].status,'NO BOND');assert.equal(q.points[0].y,105);
  s.assembly.pattern.fault='short';s.locations.board=seat(id);
  dial(s,id,'lock');
  assert.ok(!operate(s,'sensory:'+id+':save').ok);
  assert.ok(!s.lab.sensory.running[id]);
});

test('A repatched Phase IV channel survives archived replay. Other terminals never borrow its waveform',()=>{
  const s=init(),k='rec-ref',id='15-12';
  check(place(s,k,'rec-dock'));check(place(s,'rec-lead1','rec-in4'));
  check(operate(s,'record:10-11:lock'));check(operate(s,'record:10-10:take'));
  check(operate(s,'record:10-11:lock'));
  check(place(s,k,'img-12-01'));
  check(operate(s,'micro:12-01:lock'));check(operate(s,'micro:12-01:scan'));
  tick(s,4);check(operate(s,'micro:12-01:lock'));
  check(operate(s,'archive:01-06:latch'));check(operate(s,'archive:01-06:write'));tick(s,3);
  load(s,id,k);dial(s,id,'source',-1);
  const a=save(s,id);
  assert.equal(a.signal.origin,'IV');assert.equal(a.image.n,1);
  assert.equal(a.channels[0].input,3);assert.ok(a.channels[0].level>0);
  assert.ok(a.channels.slice(1).every(c=>!c.level&&c.status==='NO INPUT'));
  resetLab(s);
  load(s,id,k);dial(s,id,'source',-1);
  const b=save(s,id);
  assert.equal(b.signal.origin,'V');
  assert.deepEqual(predict(b),predict(a));
  reloaded(s);
  s.lab.archive.saved[0].sample.revision++;
  assert.equal(recipe(s,id,k,at(s,id)).signal,null);
  assert.ok(!operate(s,'sensory:'+id+':save').ok);
});

for(const y of [1.16,1.62])test('XR handoff, index, capture, mute and compare without releasing a locked carrier at '+y+' m',t=>{
  const {room,state,step,hand,note}=fixture(t,true,y,'sensory',restore,pilotKey);
  const left=hand(),right=hand(),tap=op=>{
    assert.ok(right.tap('Control · sensory:'+first+':'+op),op);step();
  };
  left.grip('Grip · sense-ref');left.drop('Socket · img-15-14');
  assert.equal(state().locations[tile],seat(first),note());
  for(const op of ['lock','turn','channel','position','gap','save'])tap(op);
  step(12);
  tap('mute');tap('compare');
  const q=state(),m=at(q,first);
  assert.ok(m.saved,note());assert.equal(m.turn,1);assert.equal(m.channel,1);
  assert.equal(m.muted,2);assert.ok(m.compare,note());
  assert.ok(q.history.at(-1).reading.peakDelta>0);
  tap('lock');left.grip('Grip · sense-ref');room.command('next');step();
  left.drop('Socket · img-15-10');
  assert.equal(state().locations[tile],seat('15-10'),note());
  assert.equal(at(state(),'15-10').muted,2);
});
