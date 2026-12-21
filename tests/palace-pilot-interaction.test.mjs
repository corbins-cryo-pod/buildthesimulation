import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,PerspectiveCamera,Raycaster,Scene,Vector3} from 'three';
import {witnessLoad,surfaceNm} from '../src/lib/crystal-palace/pilot/film.js';
import {readSignal} from '../src/lib/crystal-palace/pilot/signal.js';
import {restore,pilotKey} from '../src/lib/crystal-palace/pilot/bench.js';
import {createCultureRoom} from '../src/lib/crystal-palace/culture/room.js';
import {createApprovedPalaceLayout} from '../src/lib/crystal-palace/table-layout.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';
import layout from '../public/models/crystal-palace-vr/navigation.json' with {type:'json'};
import footprints from '../public/models/crystal-palace-vr/equipment-footprints.json' with {type:'json'};
import saved from '../src/lib/crystal-palace/approved-furniture-layout.json' with {type:'json'};
import controls from '../src/lib/crystal-palace/control-viewpoints.json' with {type:'json'};

// Keep the actual scene graph and ray intersections. Only DOM painting and
// storage are stubbed. A projected ray must reach each movable part from its stop.
function fixture(t,xr=false,height=1.62){
  const noop=()=>{};
  const ctx=new Proxy({},{get:(_,p)=>p==='createLinearGradient'?()=>({addColorStop:noop}):p==='measureText'?s=>({width:s.length*10}):noop});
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
  let feet,note;const controllers=[];
  const room=createCultureRoom({scene,plan,nav,layout,stage,canvas:element(),
    go(p){
      feet=p;camera.position.set(p.x,height,p.z);
      camera.rotation.set(Math.atan2(p.aimHeight-height,p.aimRange),p.yaw,0,'YXZ');camera.updateMatrixWorld();
    },cover:(id,on)=>on?covered.add(id):covered.delete(id),
    announce:t=>{note=t},disposeModel:noop,onRoute:noop,
    view:()=>({xr,eye:camera.position,yaw:feet.yaw,feet,direction:camera.getWorldDirection(new Vector3())})});
  t.after(()=>room.dispose());
  function step(n=6){for(let i=0;i<n;i++){room.update(.2,true,controllers);scene.updateMatrixWorld(true);}}
  function ray(name){
    const obj=scene.getObjectByName(name);assert.ok(obj,name);
    const target=obj;
    const v=target.getWorldPosition(new Vector3()).project(camera);
    assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y))<1,name+' outside field of view');
    const r=new Raycaster();r.setFromCamera(v,camera);return r;
  }
  function click(...names){
    const e={pointerId:1,clientX:100,clientY:100};
    for(const name of names){
      if(['next','back'].includes(name))room.command(name);
      else {
        const hit=ray(name);
        assert.ok(room.pointer('down',e,hit),name+' missed');
        room.pointer('up',e,hit);
      }
      step();
    }
  }
  function state(){
    room.save();const data=restore(JSON.parse(storage.get(pilotKey)));
    assert.ok(data,'invalid run after '+note);return data;
  }
  room.start('pilot');step();
  function hand(){
    const k=new Group();
    controllers.push({controller:k,line:{scale:{},material:{color:{setHex:noop}}}});
    function aim(name){
      const r=ray(name);
      k.position.copy(r.ray.origin);k.lookAt(k.position.clone().sub(r.ray.direction));k.updateMatrixWorld(true);
      return r;
    }
    return {k,aim,grip:name=>room.grip(k,aim(name)),tap:name=>room.select(k,aim(name)),
      drop:name=>{aim(name);room.drop(k,false);step();}};
  }
  return {room,click,step,state,ray,covered,hand,scene,note:()=>note};
}

test('the route map leaves carried parts reserved without covering its controls',t=>{
  const {room,click,step,scene,state}=fixture(t);
  click('Grip · blank');
  const coupon=scene.getObjectByName('Grip · blank').parent;
  room.command('map');step();
  assert.equal(coupon.visible,false);
  assert.equal(room.holding,true);
  room.command(1);step();
  assert.equal(coupon.visible,true);
  click('Socket · chamber');
  assert.equal(state().film.locations.blank,'chamber');
  room.command(4);step();
  click('Grip · plugA');
  const cable=scene.getObjectByName('BNC · flexible cable').parent;
  room.command('map');step();assert.equal(cable.visible,false);
  room.command('close');step();assert.equal(cable.visible,true);
  room.command('cancel');step();assert.equal(room.holding,false);
});

test('one desktop run carries a blank, measures it twice, then patches the bench',t=>{
  const {room,click,step,state,note,covered}=fixture(t);
  assert.equal(covered.size,7);
  click('Grip · blank','next','Socket · chamber');
  assert.equal(state().film.locations.blank,'chamber',note());
  click('Control · door','Control · duration','Control · deposit');
  assert.ok(state().film.deposition.running,note());
  step(24);
  assert.equal(state().film.coupons.blank.nm,200);
  click('Control · door','Grip · blank','next','Socket · stylus','Control · scan');
  assert.ok(state().film.scan.running,note());
  step(24);
  assert.equal(state().film.coupons.blank.lastScan.heightNm,200);
  click('Grip · blank','next','Socket · probe','Control · tips');
  assert.ok(state().film.probe.down,note());
  assert.ok(Math.abs(state().film.coupons.blank.lastProbe.sheetOhms-.5)<1e-8);
  click('Control · polarity','Control · contact');
  assert.equal(state().film.probe.polarity,-1);assert.equal(state().film.probe.lifted,true);
  click('Control · tips','next','Grip · plugA','next','Socket · out1','Control · output');
  assert.equal(state().signal.locations.plugA,'out1',note());
  assert.ok(state().signal.output);
  click('back','Grip · plugB','next','next','Socket · ch1');
  assert.ok(readSignal(state().signal).live,note());
  click('Control · load');assert.equal(state().signal.load,50);
  click('Grip · plugB','Socket · parkScope');
  assert.equal(state().signal.locations.plugB,'parkScope',note());
  assert.equal(readSignal(state().signal).live,false);
  room.command('map');step();room.command('close');
  room.end();assert.equal(covered.size,0);
  room.start('signal',2);step();
  click('Grip · plugB','Socket · ch1');
  assert.ok(readSignal(state().signal).live);
});

for(const height of [1.16,1.62])test('tracked grips, twist, drop and loss at '+height+' m',t=>{
  const {room,step,state,note,hand}=fixture(t,true,height);
  const left=hand(),right=hand();
  assert.ok(left.grip('Grip · blank'));
  left.k.visible=false;step();left.k.visible=true;
  assert.equal(state().film.locations.blank,'rackB');
  assert.ok(!room.holding);assert.ok(left.grip('Grip · blank'));
  room.command('next');step();
  left.drop('Socket · chamber');assert.equal(state().film.locations.blank,'chamber',note());
  right.tap('Control · door');step();
  right.tap('Control · deposit');step(14);
  assert.equal(state().film.coupons.blank.nm,100,note());
  right.tap('Control · door');step();
  left.grip('Grip · blank');room.command('next');step();
  left.drop('Socket · stylus');right.tap('Control · scan');step(24);
  assert.equal(state().film.scan.heightNm,100,note());
  left.grip('Grip · blank');room.command('next');step();left.drop('Socket · probe');
  right.tap('Control · tips');step();
  assert.ok(state().film.probe.down,note());
  room.command('next');step();
  left.grip('Grip · plugA');right.grip('Grip · plugB');step();
  assert.ok(room.blocks(left.k)&&room.blocks(right.k));
  room.command('next');step();left.drop('Socket · out1');
  left.tap('Control · output');step();
  assert.ok(left.grip('Control · hz'));left.k.rotateZ(-.35);step();
  room.drop(left.k,false);assert.equal(state().signal.hz,2000,note());
  room.command('next');step();right.drop('Socket · ch1');
  const reading=readSignal(state().signal);
  assert.ok(reading.live,note());assert.ok(Math.abs(reading.hz-2000)<2);
  right.tap('Control · slope');step();
  room.command(3);step();
  right.tap('Control · tips');step();
  assert.ok(left.grip('Grip · blank'));
  room.command(6);step();left.drop('Socket · shunt');
  const coupled=state(),strip=witnessLoad(coupled.film);
  assert.equal(coupled.film.locations.blank,'shunt',note());
  assert.ok(Math.abs(strip.ohms-10)<1e-8);
  assert.ok(Math.abs(readSignal(coupled.signal,[],strip).vpp-1/3)<.001);
  room.start('culture');step();assert.equal(room.pilotActive,false);
});

test('the isolated coupon changes the scope load without reading cached metrology',t=>{
  const {room,click,step,state,note}=fixture(t);
  click('Grip · blank','next','Socket · chamber','Control · door','Control · duration','Control · deposit');
  step(24);click('Control · door','Grip · blank');
  room.command(6);step();click('Socket · shunt');
  const f=state().film;
  assert.equal(f.locations.blank,'shunt',note());
  assert.equal(f.coupons.blank.lastScan,null);
  assert.equal(f.coupons.blank.lastProbe,null);
  assert.equal(surfaceNm(f.coupons.blank,.5,.62),200);
  assert.equal(surfaceNm(f.coupons.blank,.5,.635),0);
  const strip=witnessLoad(f);
  assert.ok(Math.abs(strip.ohms-5)<1e-9);
  assert.equal(witnessLoad(f,['blank']),null);
  room.command(4);step();
  click('Grip · plugA','next','Socket · out1','Control · output','back','Grip · plugB','next','next','Socket · ch1');
  const sig=state().signal;
  const loaded=readSignal(sig,[],strip);
  assert.ok(loaded.live&&Math.abs(loaded.vpp-2/11)<.001);
  assert.ok(Math.abs(readSignal(sig).vpp-2)<.001);
  assert.equal(readSignal(sig,['plugB'],strip).live,false);
  click('Grip · blank');room.command('cancel');step();
  assert.ok(Math.abs(witnessLoad(state().film).ohms-5)<1e-9);
  room.command('map');step();room.command('reset');step();room.command('reset');step();
  assert.equal(state().film.locations.blank,'rackB');
  assert.equal(state().signal.output,false);
});
