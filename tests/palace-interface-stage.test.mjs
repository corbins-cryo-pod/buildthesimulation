import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,CylinderGeometry,Group,Mesh,PerspectiveCamera,PlaneGeometry,Raycaster,Vector3} from 'three';
import {fixture} from './helpers/palace-workbench.mjs';
import {pilotKey,createBench,operate,tick,lift,place,restore} from '../src/lib/crystal-palace/foundry/model.js';
import {initLab,importFilm} from '../src/lib/crystal-palace/interface/state.js';
import {amplifiers,contact,ids,items,readStage} from '../src/lib/crystal-palace/interface/stage.js';
import {item,build} from '../src/lib/crystal-palace/interface/stage-scene.js';
import {interfaceView} from '../src/lib/crystal-palace/interface/layout.js';

const fresh=()=>Object.assign(initLab(createBench()),{route:'stage'});
const copy=obj=>JSON.parse(JSON.stringify(obj));
const check=r=>assert.ok(r.ok,r.message);
const act=(s,id,key,dir=1,held=[])=>operate(s,'stage:'+id+':'+key,dir,held);
const control=(s,...args)=>check(act(s,...args));
const load=(s,part,slot)=>check(place(s,'stg-'+part,'stg-'+slot));
function make(s){
  control(s,'10-16','run');control(s,'10-06','run');tick(s,3);
  load(s,'tip','bevel');control(s,'10-08','run');tick(s,3);
  load(s,'target','scope');control(s,'10-05','lock');
  load(s,'tip','head');control(s,'10-07','lower');
}
test('A dry two-part line preserves a registered target, the witness and a finished probe through abort and reload',()=>{
  const s=fresh();
  const film={serial:'C–01',nm:150,revision:3,height:null,sheet:null};
  assert.ok(importFilm(s,film));
  assert.equal(place(s,'stg-tip','stg-scope').ok,false);
  assert.equal(place(s,'stg-target','stg-scope').ok,false);
  assert.equal(place(s,'stg-tip','stg-head').ok,false);
  assert.equal(act(s,'10-06','run',1,['stg-tip']).ok,false);
  control(s,'10-16','run');control(s,'10-06','run');
  assert.equal(lift(s,'stg-tip').ok,false);
  assert.equal(act(s,'10-16','slice').ok,false);
  control(s,'10-06','abort');
  assert.equal(s.lab.stage.formed,null);
  assert.ok(importFilm(s,{...film,nm:225,revision:4}));
  tick(s,.81);
  const next=restore(copy(s));
  assert.deepEqual(copy(next),copy(s));
  tick(next,1);
  assert.equal(next.lab.stage.film.nm,150);
  assert.equal(next.lab.links.film.nm,225);
  load(next,'target','scope');control(next,'10-05','focus');
  assert.equal(act(next,'10-05','lock').ok,false);
  control(next,'10-05','focus',-1);control(next,'10-05','lock');
  assert.equal(lift(next,'stg-target').ok,false);
  assert.equal(act(next,'10-05','dx').ok,false);
  assert.equal(act(next,'10-07','lower').ok,false);
  control(next,'10-06','run');tick(next,3);
  load(next,'tip','bevel');control(next,'10-08','run');tick(next,3);
  load(next,'tip','head');control(next,'10-07','lower');
  assert.equal(lift(next,'stg-tip').ok,false);
  assert.equal(act(next,'10-05','lock').ok,false);
  assert.equal(contact(next).quality,1);
  assert.deepEqual(copy(restore(copy(next))),copy(next));
});
test('Reversing coarse and fine moves recovers exactly the same trace, including the response to shielding and isolation',()=>{
  const s=fresh(),m=s.lab.stage;
  make(s);control(s,'10-01','mode');
  const baseline=readStage(s,'10-01');
  assert.equal(baseline.quality,1);
  assert.equal(act(s,'10-07','x').ok,false);
  control(s,'10-07','lower');control(s,'10-07','x');control(s,'10-07','fine');
  control(s,'10-07','x');control(s,'10-07','x');control(s,'10-07','lower');
  assert.ok(!readStage(s,'10-01').valid);assert.equal(contact(s).error,6);
  control(s,'10-07','lower');control(s,'10-07','x',-1);control(s,'10-07','x',-1);
  control(s,'10-07','fine');control(s,'10-07','x',-1);control(s,'10-07','lower');
  assert.deepEqual(readStage(s,'10-01'),baseline);
  control(s,'10-07','z');assert.ok(s.lab.links.probe<1);
  control(s,'10-07','z',-1);
  assert.equal(act(s,'16-01','float').ok,false);
  control(s,'16-01','roll');control(s,'16-01','pitch',-1);control(s,'16-01','float');
  assert.ok(s.lab.links.isolated);assert.equal(act(s,'16-01','pitch',-1).ok,false);
  control(s,'16-02','door');assert.equal(s.lab.links.shield,false);
  control(s,'16-02','bond');assert.ok(s.lab.links.shield);
  assert.notDeepEqual(readStage(s,'10-01').samples,baseline.samples);
  control(s,'16-01','float');control(s,'16-02','door');
  assert.deepEqual(readStage(s,'10-01'),baseline);
  control(s,'10-07','lower');
  check(operate(s,'record:10-11:source'));control(s,'10-07','home');
  assert.equal(m.x,16);assert.equal(contact(s).site,1);
  assert.deepEqual(copy(restore(copy(s))),copy(s));
});
test('Independent internal reference, keyed amplifier path, quantized capture and open-circuit isolation',()=>{
  const s=fresh(),adc='10-02';
  assert.equal(act(s,adc,'save').ok,false);
  const read=()=>readStage(s,adc);
  for(const amp of amplifiers){
    const r=readStage(s,amp);
    assert.ok(Math.abs(r.rms-Math.SQRT1_2*.5)<1e-10);
    assert.ok(Math.abs(r.samples[16]-(amp==='10-04'?-.5:.5))<1e-10);
    load(s,'key',amp);
    assert.equal(read().input,amp);assert.equal(read().samples.length,64);
    assert.ok(read().samples.every(n=>Number.isInteger(n*127)&&Math.abs(n)<=1));
    assert.ok(!readStage(s,adc,['stg-key']).valid);
    control(s,adc,'save');const saved=copy(s.lab.stage.capture);
    assert.equal(saved.value,saved.rms.toFixed(3)+' FS rms');
    load(s,'key','park');assert.ok(!read().valid);assert.deepEqual(copy(s.lab.stage.capture),saved);
  }
  load(s,'key','10-04');control(s,'10-04','mode');
  assert.ok(!read().valid);
  make(s);
  for(let i=0;i<3;i++){
    control(s,adc,'trigger');
    for(let j=0;j<4;j++){
      control(s,adc,'rate');assert.ok(read().valid);assert.ok(read().samples.every(Number.isFinite));
    }
  }
  control(s,'10-04','mode');control(s,adc,'trigger');assert.ok(!read().valid);
  assert.deepEqual(copy(restore(copy(s))),copy(s));
});

test('Every dry instrument dial, handle, display and seat is independently hittable from both eye heights',()=>{
  const stations=Object.fromEntries(ids.map(id=>[id,new Group()]));
  const seats={},targets=[],s=fresh(),displays=[];
  const target=(p,id,x,y,z,shape)=>{
    const m=new Mesh(shape);targets.push(m);m.name=id;m.position.set(x,y,z);p.add(m);return m;
  };
  const refresh=build({stations,travel:()=>null,
    control(p,id,label,x,y,z,w,h,d){target(p,id,x,y,z,new BoxGeometry(w,h,d));},
    screen(p,id,x,y,z,w,h){
      target(p,id,x,y,z,new PlaneGeometry(w,h));
      const c=new Proxy({},{get:()=>()=>{}});
      return {getContext:()=>c,refresh(){displays.push(id);}};
    },
    slot(p,id,label,x,y,z){
      const anchor=seats[id]=new Group();
      anchor.position.set(x,y,z);p.add(anchor);
      target(anchor,id,0,.014,0,new CylinderGeometry(.061,.061,.048,24));
      return anchor;
    }
  });
  const props=Object.keys(items).map(id=>{
    const o=item(id);seats[s.locations[id]].add(o.group);return [id,o];
  });
  const update=()=>{
    for(const [id,o] of props){seats[s.locations[id]].add(o.group);o.update(s,false,.3);}
    refresh(s,[],1);refresh(s,[],1);
    for(const g of Object.values(stations))g.updateMatrixWorld(true);
  };
  update();assert.equal(displays.length,ids.length);
  assert.equal(Object.keys(seats).length,9);
  for(const id of ids){
    const [ex,ez,tx,ty,tz]=interfaceView(id);
    const controls=targets.filter(o=>stations[id].getObjectById(o.id));
    assert.ok(controls.length>=3,id);
    for(const height of [.26,.72]){
      const camera=new PerspectiveCamera(66,1.5,.01,10);
      camera.position.set(ex,height,ez);camera.lookAt(tx,ty,tz);camera.updateMatrixWorld();
      for(const obj of controls){
        const v=obj.getWorldPosition(new Vector3()).project(camera);
        const ray=new Raycaster();ray.setFromCamera(v,camera);
        assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y))<.98,obj.name);
        const hit=ray.intersectObjects(controls,false)[0];
        assert.ok(hit?.object===obj,id+' / '+height+' m · '+obj.name+' blocked by '+hit?.object.name);
      }
    }
  }
  const tip=seats['stg-head'],start=tip.getWorldPosition(new Vector3());
  make(s);update();
  assert.ok(tip.userData.busy);assert.ok(tip.getWorldPosition(new Vector3()).y<start.y-.04);
  assert.ok(tip.getWorldPosition(new Vector3()).distanceTo(new Vector3(-.185,.257,.036))<1e-8);
  control(s,'10-07','lower');update();assert.ok(!tip.userData.busy);
  assert.ok(tip.getWorldPosition(new Vector3()).distanceTo(start)<1e-8);
});
for(const height of [1.16,1.62])test('Two grips move the phantom and tip through the rig, digitize and retain one physical history at '+height+' m',t=>{
  const {room,hand,step,state,note}=fixture(t,true,height,'stage',restore,pilotKey);
  const left=hand(),right=hand();
  const go=i=>{room.command(i);step();};
  const take=(h,id)=>{
    assert.ok(h.grip('Grip · stg-'+id));step();assert.ok(room.blocks(h.k),note());
  };
  const put=(h,id,slot)=>{
    h.drop('Socket · stg-'+slot);assert.equal(state().locations['stg-'+id],'stg-'+slot,note());
  };
  const tap=(h,id,k)=>{assert.ok(h.tap('Control · stage:'+id+':'+k),id+' '+k);step(10);};
  go(1);tap(left,'16-02','door');tap(right,'16-02','bond');assert.ok(state().lab.links.shield);
  go(2);tap(left,'10-16','run');take(left,'target');
  go(3);tap(right,'10-06','run');take(right,'tip');
  go(4);put(right,'tip','bevel');tap(right,'10-08','run');take(right,'tip');
  go(5);put(left,'target','scope');tap(left,'10-05','lock');
  go(6);put(right,'tip','head');tap(right,'10-07','lower');
  assert.equal(state().lab.links.probe,1);
  go(7);take(right,'key');put(right,'key','10-01');tap(left,'10-01','mode');
  go(10);tap(left,'10-02','save');
  assert.equal(state().lab.stage.capture.mode,'PROBE');
  assert.equal(state().lab.stage.capture.site,0);
});
