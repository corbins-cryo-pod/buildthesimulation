import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,CylinderGeometry,Group,Mesh,PerspectiveCamera,Raycaster,Vector3} from 'three';
import {createBench} from '../src/lib/crystal-palace/foundry/model.js';
import {initAssembly,operate,tick,place,lift,consumed} from '../src/lib/crystal-palace/assembly/state.js';
import {die,item,wirePath} from '../src/lib/crystal-palace/assembly/die.js';

const front={'04-07':.525,'08-04':.235,'08-05':.403};
const world=o=>o.getWorldPosition(new Vector3());
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);
function bench(){
  const stations=Object.fromEntries(Object.keys(front).map(k=>[k,new Group()]));
  stations['08-04'].position.y=.9;
  const slots={},targets=[],views={},drag={};
  function pick(p,k,x,y,z,geometry){
    const m=new Mesh(geometry);
    m.position.set(x,y,z);m.name=k;p.add(m);targets.push(m);
    return m;
  }
  const update=die({stations,travel:k=>drag[k],
    slot(p,k,label,x,y,z){
      const seat=slots[k]=new Group();
      seat.position.set(x,y,z);p.add(seat);
      pick(seat,k,0,.014,0,new CylinderGeometry(.061,.061,.048,24));
      return seat;
    },
    control(p,k,label,x,y,z,w,h,d){return pick(p,k,x,y,z,new BoxGeometry(w,h,d));},
    screen(p,k,x,y,z,w,h,rx){
      pick(p,'screen:'+k,x,y,z,new BoxGeometry(w,h,.0001)).rotation.x=rx;
      const labels=[];
      const ctx=new Proxy({fillText:t=>labels.push(t)},{get:(o,k)=>o[k]??(()=>{})});
      return {getContext:()=>ctx,refresh(){views[k]=labels.splice(0);}};
    }
  });
  const s=initAssembly(createBench());
  function step(dt=.5){
    tick(s,dt);update(s,[],dt);
    for(const g of Object.values(stations))g.updateMatrixWorld(true);
  }
  function act(k){const r=operate(s,k,1,[]);assert.ok(r.ok,k+' '+r.message);}
  function move(id,loc){const r=place(s,id,loc);assert.ok(r.ok,id+' '+r.message);}
  step();
  return {stations,slots,views,targets,drag,s,step,act,move};
}

test('guard moves with the hand, cut follows the rotated wafer and the pickup retracts on abort',()=>{
  const {stations,slots,views,drag,s,step,act,move}=bench();
  const id='04-07',g=stations[id],guard=g.getObjectByName('Interlocked shield');
  const released=g.getObjectByName('Die in transit'),remnant=g.getObjectByName('Singulated carrier');
  const blade=g.getObjectByName('Diamond wheel');
  const open=world(guard).y;
  drag['door:'+id]=.7;step(.1);
  assert.ok(world(guard).y<open&&slots[id].userData.busy&&slots.cut.userData.busy);
  delete drag['door:'+id];step();
  near(world(guard).y,open);
  move('trainer',id);act('turn:'+id);act('x:'+id);act('door:'+id);step();
  assert.equal(slots[id].userData.busy,false);
  assert.ok(views['Registration · '+id].includes('θ     90°'));
  act('run:'+id);step(.2);
  near(world(blade).y,.946+.106+.022);
  near(world(blade).z,world(slots[id]).z-.0325);
  step(1.6);assert.ok(released.visible);
  act('abort:'+id);step();
  assert.ok(!released.visible&&!remnant.visible&&!s.assembly.source);
  act('run:'+id);step(2);
  assert.equal(s.assembly.pattern,s.wafers.trainer.pattern);
  assert.ok(remnant.visible&&!released.visible&&consumed(s,'trainer'));
  assert.ok(!lift(s,'die').ok);
  act('door:'+id);step(.05);assert.ok(slots.cut.userData.busy);
  step();assert.ok(lift(s,'die').ok&&!slots.cut.userData.busy);
});
for(const [station,chip] of [['08-04','chip04'],['08-05','chip05']]){
  test(station+' seats the same die under the vacuum collet and preserves its pin orientation',()=>{
    const {stations,slots,views,s,step,act,move}=bench();
    move('trainer','04-07');act('turn:04-07');act('door:04-07');step();act('run:04-07');step(2);
    act('door:04-07');step();move('pkg',station);move('die',chip);
    assert.equal(operate(s,'run:'+station,1,[]).ok,false);
    act('zero:'+station);step();
    const start=world(slots[chip]),seat=world(slots[station]);
    near(slots[chip].rotation.y-s.assembly.cutTurn*Math.PI/2,-Math.PI*2);
    assert.ok(views['Registration · '+station].includes('θ     0°'));
    act('run:'+station);step(1);
    const mid=world(slots[chip]);
    assert.ok(mid.x<start.x&&mid.x>seat.x&&mid.y>start.y+.05);
    const nozzle=world(stations[station].getObjectByName('Vacuum collet'));
    near(nozzle.x,mid.x);near(nozzle.z,mid.z);near(nozzle.y,mid.y+.004);
    assert.ok(slots[station].userData.busy);
    step(.57);
    const end=world(slots[chip]);
    near(end.x,seat.x);near(end.z,seat.z);near(end.y,seat.y+.010);
    step(.5);
    assert.ok(s.assembly.attached&&consumed(s,'die')&&!slots[station].userData.busy);
    near(world(slots[chip]).x,start.x);
  });
}

test('wire pull flexes the span, leaves its bonded ends in place and transfers the correct package to the PCB',()=>{
  const s=initAssembly(createBench()),p=s.assembly;
  const pkg=item('pkg'),board=item('board'),lid=item('lid');
  const b={pad:0,net:3,height:2,strength:7,type:'08-01',broken:false};
  p.source='trainer';p.pattern=s.wafers.trainer.pattern;p.attached=true;p.bonds[0]=b;
  assert.deepEqual(wirePath(b).at(-1),[.043,.0103,.026]);
  pkg.update(s,false);board.update(s,false);lid.update(s,true);
  assert.ok(lid.group.getObjectByName('Spring pickup').visible);
  const bridge=pkg.group.getObjectByName('Bridge to N4');
  const verts=bridge.geometry.attributes.position;
  const rest=verts.array.slice();
  Object.assign(p.tools['08-06'],{running:true,progress:.77,wire:0,force:6});
  pkg.update(s,false);
  near(verts.getY(0),rest[1]);near(verts.getY(verts.count-1),rest.at(-2));
  near(verts.getY(72),rest[72*3+1]+.0024);
  b.broken=true;pkg.update(s,false);
  assert.ok(!bridge.parent&&pkg.group.getObjectByName('Pulled tail'));
  p.sealed=true;p.seam=1;p.routed=true;p.mounted=true;
  board.update(s,false);
  assert.ok(board.group.getObjectByName('Welded window').visible);
  assert.ok(!board.group.getObjectByName('Defective seam').visible);
  p.checks[1]={failed:true};board.update(s,false);
  const fault=board.group.getObjectByName('Defective seam');
  assert.ok(fault.visible);near(fault.position.x,.048);
});

test('all open seats, handles, displays and controls can be targeted seated or standing',()=>{
  const {stations,targets,step,act}=bench();
  for(const [id,g] of Object.entries(stations)){
    const own=targets.filter(t=>g.getObjectById(t.id));
    const camera=new PerspectiveCamera(66,1,.035,4);
    for(const open of [true,false]){
      if(!open){
        if(id!=='04-07')continue;
        act('door:'+id);step();
      }
      for(const y of [1.16,1.62]){
        camera.position.set(0,y,front[id]+.80);
        camera.lookAt(0,1.18,front[id]-.13);camera.updateMatrixWorld();
        for(const t of own){
          if(!open&&!t.name.includes(':'))continue;
          const ndc=world(t).project(camera);
          assert.ok(Math.max(Math.abs(ndc.x),Math.abs(ndc.y))<.95,t.name);
          const ray=new Raycaster();ray.setFromCamera(ndc,camera);
          assert.equal(ray.intersectObjects(own,false)[0]?.object.name,t.name,id+' '+y+' '+t.name);
        }
      }
    }
  }
});

test('all four highest cross-bonds clear the lid window on each terminal assignment',()=>{
  const s=initAssembly(createBench()),p=s.assembly,pkg=item('pkg');
  p.source='trainer';p.pattern=s.wafers.trainer.pattern;p.attached=true;p.sealed=true;
  for(let k=0;k<4;k++){
    p.bonds=[0,1,2,3].map(pad=>({pad,net:(pad+k)%4,height:3,strength:7,type:'08-02'}));
    pkg.update(s,false);
    for(const b of p.bonds){
      const m=pkg.group.getObjectByName('Bridge to N'+(b.net+1));
      m.geometry.computeBoundingBox();
      assert.ok(m.geometry.boundingBox.max.y<.0233,'clearance on pad '+b.pad+' to net '+b.net);
    }
  }
});
