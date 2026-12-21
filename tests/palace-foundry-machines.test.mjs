import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3,PerspectiveCamera} from 'three';
import {machines} from '../src/lib/crystal-palace/foundry/machines.js';
import {createBench,operate,tick,place} from '../src/lib/crystal-palace/foundry/model.js';
import {foundryView} from '../src/lib/crystal-palace/foundry/layout.js';
import footprints from '../public/models/crystal-palace-vr/equipment-footprints.json' with {type:'json'};

const ids=['02-08','02-10','03-01','03-03','04-01','04-05','04-06'];
const point=part=>part.getWorldPosition(new Vector3());
const normal=part=>new Vector3(0,1,0).transformDirection(part.matrixWorld);
function mount(parent,x,y,z){
  const part=new Group();parent.add(part);part.position.set(x,y,z);
  return part;
}
function fixture(){
  const state=createBench(),seats={},controls={},screens={},readout={},pull={};
  const stations=Object.fromEntries(ids.map(id=>[id,new Group()]));
  function station(p){
    while(p.parent)p=p.parent;
    return ids.find(id=>stations[id]===p);
  }
  const update=machines({
    stations,travel:key=>pull[key],
    slot(p,id,title,...xyz){return seats[id]=mount(p,...xyz);},
    control(p,id,title,x,y,z,w,h,d,mode='button'){
      const handle=mount(p,x,y,z);handle.userData.mode=mode;
      (controls[id]??=[]).push(handle);return handle;
    },
    screen(p,title,x,y,z){
      const id=station(p),lines=[];
      screens[id]=mount(p,x,y,z);
      const ctx={fillRect(){},fillText(t){lines.push(t);}};
      return {getContext:()=>ctx,refresh(){readout[id]=lines.splice(0);}};
    }
  });
  function step(dt=.8,held=[]){
    update(state,held,dt);
    for(const id of ids)stations[id].updateMatrixWorld(true);
  }
  step();
  return {state,seats,controls,screens,readout,stations,pull,step};
}

test('all seven loaders, physical controls and displays stay in view at both Palace eye heights',()=>{
  const {seats,controls,screens,state,step}=fixture();
  assert.deepEqual(Object.keys(seats).sort(),ids);
  for(const id of ids){
    const handles=controls['door:'+id];
    assert.ok(handles.every(g=>g.userData.mode==='lever'));
    const controlsAt=[...handles,...controls['run:'+id],...controls['abort:'+id],screens[id]];
    if(id.startsWith('03')){
      assert.equal(controls['nm:'+id][0].userData.mode,'dial');
      controlsAt.push(controls['nm:'+id][0]);
    }
    const row=footprints.stations[id];
    const [ex,ez,tx,ty,tz]=foundryView(id,row);
    const camera=new PerspectiveCamera(66,1,.02,20);
    for(const open of [true,false]){
      state.tools[id].open=open;step();
      assert.equal(seats[id].userData.busy,false);
      for(const y of [1.16,1.62]){
        camera.position.set(ex,y-row[6],ez);camera.lookAt(tx,ty,tz);
        camera.updateMatrixWorld();
        for(const node of open?[...controlsAt,seats[id]]:controlsAt){
          const p=point(node).project(camera);
          assert.ok(p.z>0&&p.z<1&&Math.max(Math.abs(p.x),Math.abs(p.y))<1,id+' '+y+' '+p.toArray());
        }
      }
    }
  }
});

test('a shared chuck spins, translates to the hot plate, then releases the coated part',()=>{
  const {seats,state,step,pull,readout}=fixture(),id='02-08',chuck=seats[id];
  const action=id=>assert.ok(operate(state,id).ok,id);
  action('review');action('issue');
  assert.ok(place(state,'a',id).ok);step();
  const start=point(chuck);
  assert.ok(start.x>.15);
  pull['door:'+id]=.72;step();
  assert.equal(chuck.userData.busy,true);
  pull['door:'+id]=0;action('door:'+id);step();
  assert.equal(chuck.userData.busy,false);
  action('run:'+id);tick(state,.8);step();
  assert.ok(readout[id].includes('SPINNING'));
  assert.ok(point(chuck).distanceTo(start)<.001);
  tick(state,1.03);step();
  assert.ok(Math.abs(point(chuck).x)<.01);
  assert.ok(point(chuck).y>start.y+.018);
  assert.ok(readout[id].includes('TRANSFER'));
  tick(state,1.17);step();
  assert.equal(state.wafers.a.resist,true);
  assert.ok(point(chuck).x<-.15);
  assert.ok(readout[id].includes('Resist'));
  action('door:'+id);step();
  step(.1,['a']);assert.ok(readout[id].includes('EMPTY'));
});

test('deposition carriers retract before inversion and each discharge stops on abort',()=>{
  const {seats,state,step,stations,pull}=fixture();
  for(const id of ['03-01','03-03']){
    const t=state.tools[id],chuck=seats[id],z=point(chuck).z;
    const selector=stations[id].getObjectByName('Thickness selector');
    const plasma=stations[id].getObjectByName('Active discharge');
    const old=selector.rotation.z;
    assert.ok(operate(state,'nm:'+id).ok);step();
    assert.notEqual(old,selector.rotation.z);
    t.open=false;
    let inverted=false;
    for(let i=0;i<40;i++){
      step(1/60);
      if(Math.abs(normal(chuck).y)<.98){
        inverted=true;
        assert.ok(chuck.userData.busy);
        assert.ok(point(chuck).z<z-.2);
      }
    }
    assert.ok(inverted);assert.ok(normal(chuck).y<-.999);
    t.running=true;pull['door:'+id]=1;step();
    assert.ok(plasma.visible);assert.equal(chuck.userData.busy,false);
    assert.ok(operate(state,'abort:'+id).ok);step();
    assert.equal(plasma.visible,false);
  }
});
