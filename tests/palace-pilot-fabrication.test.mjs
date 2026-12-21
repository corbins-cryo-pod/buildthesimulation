import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {fabrication,coupon} from '../src/lib/crystal-palace/pilot/fabrication.js';
import {createFilm,filmAction,stepFilm,seatFilm} from '../src/lib/crystal-palace/pilot/film.js';

function assembly() {
  const stations={'03-03':new T.Group(),'16-11':new T.Group()};
  const slots={},controls=[],pixels=[];
  const mount=(p,x,y,z)=>{
    const g=new T.Group();
    g.position.set(x,y,z);p.add(g);return g;
  };
  const api={
    stations,
    travel(){return api.pull;},
    slot(p,id,label,x,y,z){return slots[id]=mount(p,x,y,z);},
    control(p,id,label,x,y,z,w,h,d,kind='button'){
      const g=mount(p,x,y,z);
      controls.push({id,label,kind,g});return g;
    },
    screen(p,label){
      const ctx={fillRect(){},fillText(value){pixels.push([label,value]);}};
      return {getContext:()=>ctx,refresh(){}};
    }
  };
  const update=fabrication(api);
  const state=createFilm();
  const step=(dt=1)=>update(state,[],dt);
  step();
  return {api,slots,controls,pixels,state,step,station:stations['03-03']};
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b);
const pos=g=>g.getWorldPosition(new T.Vector3());
const facing=g=>new T.Vector3(0,1,0).applyQuaternion(g.getWorldQuaternion(new T.Quaternion()));

test('physical carrier uses the keyed flat and measurement mask from the detector model',()=>{
  const s=createFilm(), item=coupon('blank');
  const bounds=name=>new T.Box3().setFromObject(item.group.getObjectByName(name));
  const hull=bounds('Keyed underplate');
  close(hull.max.x-hull.min.x,.1);
  close(hull.max.z,.045);
  close(bounds('Conductive film').min.x,-.018);
  const film=item.group.getObjectByName('Conductive film');
  item.update(s,true);
  assert.equal(film.visible,false);
  assert.equal(item.group.getObjectByName('Wafer tweezers').visible,true);
  assert.ok(seatFilm(s,'blank','chamber').ok);
  filmAction(s,'door');filmAction(s,'deposit');
  for(let i=0;i<25;i++)stepFilm(s,.1);
  item.update(s,false);
  assert.equal(film.visible,true);
  assert.equal(item.group.getObjectByName('Bare surface').visible,false);
  assert.equal(item.group.getObjectByName('Wafer tweezers').visible,false);
});

test('chamber retracts before inversion, interlocks the seat and responds to partial travel',()=>{
  const {state,step,station,api,slots,controls,pixels}=assembly();
  assert.deepEqual(Object.keys(slots).sort(),['chamber','rackA','rackB','small']);
  assert.equal(controls.filter(c=>c.kind==='lever'&&c.id==='door').length,2);
  const chuck=slots.chamber,door=station.getObjectByName('Inspection door');
  const open=door.rotation.y;
  close(facing(chuck).y,1);
  close(pos(chuck).z,.52);
  assert.ok(seatFilm(state,'blank','chamber').ok);
  api.pull=.56;step();
  assert.ok(door.rotation.y>open&&door.rotation.y<0);
  assert.ok(chuck.userData.busy);
  api.pull=null;step();
  assert.equal(chuck.userData.busy,false);
  filmAction(state,'door');
  let inverted=false;
  for(let i=0;i<38;i++){
    step(1/60);
    const y=facing(chuck).y;
    if(Math.abs(y)<.99){
      assert.ok(chuck.userData.busy);
      assert.ok(pos(chuck).z<.30);
      inverted=true;
    }
  }
  assert.ok(inverted);
  close(facing(chuck).y,-1);close(door.rotation.y,0);
  assert.equal(chuck.userData.busy,false);
  const dial=station.getObjectByName('Duration selector');
  const angle=dial.rotation.z;
  filmAction(state,'duration');step();assert.notEqual(dial.rotation.z,angle);
  filmAction(state,'deposit');stepFilm(state,.25);step();
  assert.ok(pixels.some(([,s])=>s==='RUNNING'));
  assert.ok(station.getObjectByName('Simulated glow').visible);
  close(station.getObjectByName('Wafer spindle').rotation.y,state.deposition.angle);
  api.pull=1;step();close(door.rotation.y,0);
  api.pull=null;
  filmAction(state,'abort');step();
  assert.equal(station.getObjectByName('Simulated glow').visible,false);
  filmAction(state,'door');step();close(pos(chuck).z,.52);
});
