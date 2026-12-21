import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Group,Mesh,PerspectiveCamera,Raycaster,Vector3} from 'three';
import {alignment} from '../src/lib/crystal-palace/foundry/alignment.js';
import {createBench,operate,tick} from '../src/lib/crystal-palace/foundry/model.js';

const front={'02-01':.5075,'02-03':.6805};
const world=o=>o.getWorldPosition(new Vector3());
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b);
function bench(){
  const stations={'02-01':new Group(),'02-03':new Group()},slots={},targets=[],views={},drag={};
  const update=alignment({
    stations,
    travel:k=>drag[k],
    slot(p,k,label,x,y,z){
      const a=slots[k]=new Group();a.position.set(x,y,z);p.add(a);
      const pick=new Mesh(new BoxGeometry(.10,.022,.10));
      pick.name=k;a.add(pick);targets.push(pick);
      return a;
    },
    control(p,k,label,x,y,z,w,h,d){
      const pick=new Mesh(new BoxGeometry(w,h,d));
      pick.name=k;pick.position.set(x,y,z);p.add(pick);targets.push(pick);return pick;
    },
    screen(p,k){
      const rows=[];
      const ctx=new Proxy({fillText:t=>rows.push(t)},{get:(o,k)=>o[k]??(()=>{})});
      return {refresh(){views[k]=rows.splice(0);},getContext:()=>ctx};
    }
  });
  const s=createBench();
  s.revision=s.issue=1;s.revisions.push({id:1,design:s.design});
  s.locations.a='02-01';s.locations.mask='frame';s.locations.b='02-03';
  for(const [id,pass] of [['a',1],['b',2]]){
    Object.assign(s.wafers[id],{pass,rev:1,design:s.design,stage:'coated',resist:true,fault:'shift'});
  }
  function step(dt=.6,held=[]){
    tick(s,dt);update(s,held,dt);
    for(const g of Object.values(stations))g.updateMatrixWorld(true);
  }
  function act(id,key){assert.equal(operate(s,key+':'+id).ok,true,key);}
  step();
  return {stations,slots,targets,views,drag,s,step,act};
}

test('contact frame meets wafer after drawer travel, with reversible µm registration and optical focus',()=>{
  const {slots,views,drag,s,step,act,stations}=bench();
  const id='02-01',stage=slots[id],frame=slots.frame;
  const display=()=>views['Contact · split-field view'];
  assert.ok(display().includes('+18')&&display().includes('-12'));
  const start=world(stage);
  step(.1,['mask']);
  assert.ok(display().some(t=>t.includes('square frame')));
  drag['door:'+id]=.63;step(.1);
  assert.ok(stage.userData.busy&&frame.userData.busy);
  assert.ok(world(stage).z<start.z);
  near(world(stage).y,start.y);
  delete drag['door:'+id];step();
  assert.ok(!stage.userData.busy);
  near(world(stage).z,start.z);
  act(id,'door');step();
  near(world(stage).y+.007,world(frame).y);
  near(world(stage).x+18e-6,world(frame).x);
  near(world(stage).z+12e-6,world(frame).z);
  act(id,'focus');step();
  assert.equal(operate(s,'run:'+id).ok,false);
  act(id,'zero');step();
  near(world(stage).x,world(frame).x);
  near(world(stage).z,world(frame).z);
  act(id,'run');step(.2);
  const beam=stations[id].getObjectByName('Projection field');
  assert.ok(beam.visible&&frame.userData.busy);
  act(id,'abort');step(.1);
  assert.equal(beam.visible,false);
  assert.equal(s.wafers.a.pattern,null);
});

test('the maskless hatch closes after the stage retracts, then the write spot follows the serpentine field',()=>{
  const {stations,s,step,act,slots}=bench();
  const id='02-03',stage=slots[id],hatch=stations[id].getObjectByName('Loading window');
  s.locations.mask='printer';
  assert.equal(hatch.visible,false);
  act(id,'door');step(.25);assert.equal(hatch.visible,false);
  step(.4);assert.equal(hatch.visible,true);
  const start=world(stage);
  act(id,'run');step(.04);
  const x1=world(stage).x;
  step(.08);const x2=world(stage).x;
  step(.16);const x3=world(stage).x;
  assert.ok(x2<x1&&x3>x2);
  assert.notEqual(start.z,world(stage).z);
  for(let i=0;i<35;i++)step(.1);
  assert.equal(s.wafers.b.stage,'exposed');
  assert.equal(s.wafers.b.pattern.dx,18);
  assert.equal(stations[id].getObjectByName('Projection field').visible,false);
  near(start.x,world(stage).x);near(start.z,world(stage).z);
  act(id,'door');step();
  assert.equal(hatch.visible,false);
  assert.equal(stage.userData.busy,false);
});

test('the lever, controls and load seats project as distinct targets seated and standing',()=>{
  const {stations,act,step,targets}=bench();
  for(const y of [1.16,1.62])for(const [id,g] of Object.entries(stations)){
    const z=front[id],camera=new PerspectiveCamera(66,1,.035,4);
    camera.position.set(0,y,z+.8);
    camera.lookAt(0,1.18,z-.13);
    camera.updateMatrixWorld();
    const own=targets.filter(t=>g.getObjectById(t.id));
    for(const open of [true,false]){
      for(const t of own){
        if(!open&&!t.name.includes(':'))continue;
        const ndc=world(t).project(camera);
        assert.ok(Math.max(Math.abs(ndc.x),Math.abs(ndc.y))<.95,t.name);
        const ray=new Raycaster();ray.setFromCamera(ndc,camera);
        assert.equal(ray.intersectObjects(own,false)[0]?.object.name,t.name);
      }
      act(id,'door');step();
    }
  }
});
