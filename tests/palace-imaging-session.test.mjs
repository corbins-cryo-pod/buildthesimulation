import assert from 'node:assert/strict';
import test from 'node:test';
import {Raycaster,Vector3} from 'three';
import {fixture} from './helpers/palace-workbench.mjs';
import {createBench,restore,pilotKey,place,operate,tick,restartAssembly,lift} from '../src/lib/crystal-palace/foundry/model.js';
import {initLab,importFilm,resetLab,resetImaging,newItem} from '../src/lib/crystal-palace/interface/state.js';
import {frames} from '../src/lib/crystal-palace/imaging/session.js';
const copy=s=>JSON.parse(JSON.stringify(s));
const check=r=>assert.ok(r.ok,r.message);
function resume(s){
  const next=restore(copy(s));assert.ok(next);
  assert.deepEqual(copy(next),copy(s));return next;
}
test('Legacy recording runs add homes once. Glass seats reject unfinished or consumed carriers even in preview',()=>{
  const old=initLab(createBench());
  old.route='record';check(place(old,'rec-ref','rec-dock'));check(operate(old,'record:10-11:lock'));
  check(place(old,'rec-lead1','rec-in1'));check(operate(old,'record:10-10:take'));
  for(const id of Object.keys(old.locations))if(newItem(id))delete old.locations[id];
  for(const k of ['imaging','micro','volume','optics','archive'])delete old.lab[k];
  const s=restore(copy(old));
  assert.ok(s.lab.record.locked);assert.equal(s.locations['img-ref'],'img-refhome');
  for(const id of ['a','b','img-film','pr-plate','board','die','pkg','rec-ref','img-data']){
    for(const commit of [true,false])assert.ok(!place(s,id,'img-12-01',[],commit).ok,id);
  }
  assert.ok(!place(s,'img-ref','img-01-04').ok);
  check(place(s,'trainer','04-07'));
  check(operate(s,'door:04-07'));check(operate(s,'run:04-07'));tick(s,5);check(operate(s,'door:04-07'));
  assert.ok(!lift(s,'trainer').ok);
  assert.ok(!place(s,'trainer','img-12-01').ok);
  check(place(s,'die','img-12-01'));resume(s);
});
test('An upstream reset releases only its own stage. Captures, the data drive and other locks survive',()=>{
  const s=initLab(createBench());
  check(place(s,'trainer','img-12-01'));check(operate(s,'micro:12-01:lock'));
  check(operate(s,'micro:12-01:scan'));tick(s,2);
  check(place(s,'rec-ref','img-13-02'));check(operate(s,'volume:13-02:lock'));
  check(operate(s,'volume:13-02:scan'));tick(s,.5);
  check(operate(s,'archive:01-06:latch'));check(operate(s,'archive:01-06:write'));
  resetLab(s);tick(s,3);
  assert.equal(s.lab.volume.stations['13-02'].locked,false);
  assert.equal(s.lab.micro.scopes['12-01'].locked,true);
  assert.equal(frames(s).length,1);
  assert.equal(s.lab.archive.saved[0].sample.serial,'TRAIN');
  restartAssembly(s);
  assert.equal(s.lab.micro.scopes['12-01'].locked,false);
  check(place(s,'rec-ref','img-12-01'));
  check(operate(s,'micro:12-01:lock'));
  resume(s);resetImaging(s);
  assert.equal(s.locations['rec-ref'],'img-12-01');
  assert.ok(lift(s,'rec-ref').ok);
  assert.equal(s.lab.archive.saved.length,0);
  check(place(s,'rec-ref','rec-home'));resume(s);
});
test('Film witness is pinned on the stage and archived images retain their original geometry across subsequent runs',()=>{
  const s=initLab(createBench()),film={serial:'C–01',revision:1,nm:200,height:200,sheet:.5};
  assert.ok(importFilm(s,film));check(place(s,'img-film','img-12-02'));
  check(operate(s,'micro:12-02:lock'));check(operate(s,'micro:12-02:scan'));
  tick(s,.35);assert.equal(importFilm(s,null),false);
  const mid=resume(s);tick(mid,2);
  check(operate(mid,'micro:12-02:lock'));check(place(mid,'img-film','img-filmhome'));
  assert.ok(importFilm(mid,{...film,revision:2,nm:300}));
  assert.equal(frames(mid)[0].sample.nm,200);
  const tampered=copy(mid);tampered.lab.imaging.frames[0].sample.nm=600;
  assert.equal(frames(restore(tampered))[0].sample.nm,200);
  resume(mid);
});
for(const height of [1.16,1.62])test('Enlarged XR reticle, left/right layers, objective and locator at '+height+' m',t=>{
  const {step,room,hand,scene,state,note}=fixture(t,true,height,'micro',restore,pilotKey);
  const left=hand(),right=hand();
  left.grip('Grip · img-ref');left.drop('Socket · img-12-01');step();
  right.tap('Control · micro:12-01:lock');step();
  right.tap('12-01 · Stereo zoom');step();
  assert.ok(room.mapOpen,note());
  for(const [i,key] of ['left','right'].entries()){
    const eye=scene.getObjectByName('Stereo · '+key);
    assert.ok(eye?.visible);assert.equal(eye.layers.mask,2<<i);
    assert.ok(eye.material.map.version>1);
  }
  const tap=(name,u,v)=>{
    const node=scene.getObjectByName(name),w=node.geometry.parameters.width,h=node.geometry.parameters.height;
    const target=node.localToWorld(new Vector3((u-.5)*w,(.5-v)*h,0));
    const from=right.k.position.clone();
    const ray=new Raycaster(from,target.sub(from).normalize());
    room.select(right.k,ray);step();
  };
  tap('Enlarged instrument display',290.5/768,213.5/432);
  tap('Display controls',.375,.5);
  tap('Display controls',.625,.5);
  const q=state().lab.micro.scopes['12-01'];
  assert.equal(q.x,150,note());assert.equal(q.y,0);assert.equal(q.lens,1);
  assert.deepEqual(q.marks,[[150,0]]);
  tap('Display controls',.875,.5);
  assert.ok(!room.mapOpen);
  room.command('volume');step();room.command('log');step();right.aim('Enlarged instrument display');
  tap('Enlarged instrument display',.5,207/576);
  assert.equal(state().route,'micro',note());
  assert.equal(state().locations['img-ref'],'img-12-01');
});
