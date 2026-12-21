import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,PerspectiveCamera,Raycaster,Scene,Vector3} from 'three';
import {createCultureRoom} from '../src/lib/crystal-palace/culture/room.js';
import {createApprovedPalaceLayout} from '../src/lib/crystal-palace/table-layout.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';
import layout from '../public/models/crystal-palace-vr/navigation.json' with {type:'json'};
import footprints from '../public/models/crystal-palace-vr/equipment-footprints.json' with {type:'json'};
import saved from '../src/lib/crystal-palace/approved-furniture-layout.json' with {type:'json'};
import controls from '../src/lib/crystal-palace/control-viewpoints.json' with {type:'json'};

// Keep the actual scene graph and ray intersections. Only DOM painting and
// storage are stubbed. A projected ray must reach each movable part from its stop.
function fixture(t){
  const noop=()=>{};
  const ctx=new Proxy({},{get:(_,p)=>p==='measureText'?s=>({width:s.length*10}):noop});
  const element=()=>({getContext:()=>ctx,remove:noop,querySelector:()=>({}),addEventListener:noop});
  const storage=new Map();
  const globals={document:{createElement:element},localStorage:{
    getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
  for(const [name,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{value,configurable:true});
    t.after(()=>old?Object.defineProperty(globalThis,name,old):delete globalThis[name]);
  }
  const plan=createApprovedPalaceLayout(footprints,layout,controls,saved);
  const nav=navigationFromData(layout,plan.sourceFootprints,plan,plan.revisedFootprints.stations);
  const stage={classList:{add:noop,remove:noop},append:noop};
  const scene=new Scene(),camera=new PerspectiveCamera(66,1.5,.04,80);
  const covered=new Set();
  let feet;
  const room=createCultureRoom({scene,plan,nav,layout,stage,canvas:element(),
    go(p){
      feet=p;camera.position.set(p.x,1.62,p.z);
      camera.rotation.set(Math.atan2(p.aimHeight-1.62,p.aimRange),p.yaw,0,'YXZ');camera.updateMatrixWorld();
    },cover:(id,on)=>on?covered.add(id):covered.delete(id),
    announce:noop,disposeModel:noop,onRoute:noop,
    view:()=>({eye:camera.position,yaw:feet.yaw,feet,direction:camera.getWorldDirection(new Vector3())})});
  t.after(()=>room.dispose());
  function step(n=3){for(let i=0;i<n;i++){room.update(.2,true,[]);scene.updateMatrixWorld(true);}}
  function ray(name){
    const obj=scene.getObjectByName(name);assert.ok(obj,name);
    const target=name.startsWith('Culture ·')?obj.children.find(c=>c.geometry?.type==='CylinderGeometry'):obj;
    const v=target.getWorldPosition(new Vector3()).project(camera);
    assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y))<1,name+' outside field of view');
    const r=new Raycaster();r.setFromCamera(v,camera);return r;
  }
  function click(...names){
    const e={pointerId:1,clientX:100,clientY:100};
    for(const name of names){
      if(name==='next')room.command('next');
      else {
        const hit=ray(name);
        assert.ok(room.pointer('down',e,hit),name+' missed');
        room.pointer('up',e,hit);
      }
      step();
    }
  }
  function state(){room.save();return JSON.parse(storage.get('palace.culture.bench.1'));}
  room.start();step();
  return {room,click,step,state,ray,covered};
}

test('projected desktop clicks complete a full run without a console or scripted state edits',t=>{
  const {room,click,step,state,covered}=fixture(t);
  const vial='Culture · vial',dish='Culture · dish';
  assert.deepEqual([...covered].sort(),['07-01','07-02','07-06','07-13']);
  click('Cryogenic cover',vial,'next','Warming block');
  assert.equal(state().locations.vial,'warm');step(23);
  click(vial,'next','Rotor A','Culture · balance','Rotor B','Close centrifuge lid','Run or stop rotor');
  assert.ok(state().model.rotor.running);step(35);
  assert.ok(state().model.vessels.vial.pelleted>0);
  click('Centrifuge lid',vial,'next','Work pad 1','Mix on pad 01',dish,'Work pad 2',
    'Culture · pipette',vial,dish,'Culture · support',dish,'Pipette stand');
  assert.equal(state().model.vessels.dish.cells,120);
  click(dish,'next','Incubator door','Upper shelf','Close incubator door');
  step(90);click('Incubator door',dish,'next','Microscope · dish');
  const b=state();
  assert.equal(b.locations.dish,'scope');assert.ok(b.model.vessels.dish.attached>0);
  assert.ok(b.model.vessels.dish.growth>.5);
  room.command('cycle');room.command('cycle');
  assert.equal(covered.size,0);
  assert.equal(state().locations.dish,'scope');
});

test('controller grip carries across stops, handles tracking loss and releases into a socket',t=>{
  const {room,ray,step,state}=fixture(t);
  const hand=new Group();
  function aim(name){
    const r=ray(name);
    hand.position.copy(r.ray.origin);hand.lookAt(hand.position.clone().sub(r.ray.direction));
    hand.updateMatrixWorld(true);return r;
  }
  room.grip(hand,aim('Cryogenic cover'));
  hand.position.y+=.25;
  room.drop(hand,false);step();assert.ok(state().flags.cryo);
  room.grip(hand,aim('Culture · vial'));assert.ok(room.blocks(hand));
  room.drop(hand,true);assert.equal(state().locations.vial,'rack');
  room.grip(hand,aim('Culture · vial'));room.command('next');step();
  aim('Warming block');room.drop(hand,false);
  assert.equal(state().locations.vial,'warm');assert.ok(!room.blocks(hand));
});
