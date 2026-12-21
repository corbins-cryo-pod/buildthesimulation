import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,CylinderGeometry,Group,Mesh,PerspectiveCamera,PlaneGeometry,Raycaster,Vector3} from 'three';
import {bonders} from '../src/lib/crystal-palace/assembly/bonders.js';
import {initAssembly,operate,tick,lift} from '../src/lib/crystal-palace/assembly/state.js';
import {item,wirePath} from '../src/lib/crystal-palace/assembly/die.js';
import {assemblyView} from '../src/lib/crystal-palace/assembly/layout.js';

import {fixture as roomFixture} from './helpers/palace-workbench.mjs';
import {restore,pilotKey} from '../src/lib/crystal-palace/foundry/model.js';

const ids=['08-01','08-02','08-03','08-06'];
const world=m=>m.getWorldPosition(new Vector3());
function close(a,b,tolerance=.00001){
  assert.ok(a.distanceTo(new Vector3(...b))<tolerance,a.toArray()+' vs '+b);
}

function fixture(){
  const s=initAssembly({locations:{},wafers:{},history:[]});
  const p=s.assembly;
  Object.assign(p,{attached:true,pattern:s.wafers.trainer.pattern,source:'trainer'});
  const stations=Object.fromEntries(ids.map(id=>[id,new Group()]));
  const slots={},targets={},screens={},travel={};
  function target(parent,id,x,y,z,geometry,mode){
    const mesh=targets[id]=new Mesh(geometry);
    mesh.position.set(x,y,z);mesh.name=id;mesh.userData.mode=mode;
    parent.add(mesh);
  }
  const refresh=bonders({stations,travel:id=>travel[id],
    slot(parent,id,label,x,y,z){
      const seat=slots[id]=new Group();
      parent.add(seat);seat.position.set(x,y,z);
      target(seat,id,0,.014,0,new CylinderGeometry(.061,.061,.048,24));
      return seat;
    },
    control(parent,id,label,x,y,z,w,h,d,mode='button'){
      assert.ok(!targets[id]);target(parent,id,x,y,z,new BoxGeometry(w,h,d),mode);
    },
    screen(parent,label,x,y,z,w,h){
      const id=label.slice(0,5);
      target(parent,'screen:'+id,x,y,z,new PlaneGeometry(w,h));
      const text=[];
      const c=new Proxy({fillText:v=>text.push(v)},{get:(o,k)=>o[k]??(()=>{})});
      return {getContext:()=>c,refresh(){screens[id]=text.splice(0).join(' ');}};
    }
  });
  const pkg=item('pkg');
  function frame(sec=0,held=[]){
    tick(s,sec);
    pkg.update(s,held.includes('pkg'),1/72);
    refresh(s,held,1/72);
    for(const g of Object.values(stations))g.updateMatrixWorld(true);
  }
  function seat(id){
    s.locations.pkg=id;slots[id].add(pkg.group);frame();
  }
  function act(...keys){
    for(const key of keys){
      assert.ok(targets[key],key);
      const r=operate(s,key,1,[]);
      assert.ok(r.ok,key+' '+r.message);frame();
    }
  }
  return {s,p,seat,act,frame,stations,targets,slots,screens,travel};
}

test('All four stages, levers, pads, readouts and dials can be targeted from both route eye heights',()=>{
  const {stations,targets,seat}=fixture();
  for(const id of ids){
    seat(id);
    const [ex,ez,tx,ty,tz]=assemblyView(id);
    const controls=Object.values(targets).filter(m=>stations[id].getObjectById(m.id));
    assert.equal(controls.length,({'08-01':14,'08-02':14,'08-03':15,'08-06':6})[id]);
    for(const eye of [.26,.72]){
      const camera=new PerspectiveCamera(66,1.4,.01,10);
      camera.position.set(ex,eye,ez);camera.lookAt(tx,ty,tz);camera.updateMatrixWorld(true);
      for(const control of controls){
        const point=world(control).project(camera);
        assert.ok(Math.max(Math.abs(point.x),Math.abs(point.y))<.98,control.name);
        const ray=new Raycaster();ray.setFromCamera(point,camera);
        const hits=ray.intersectObjects(controls,false);
        assert.equal(hits[0]?.object.name,control.name,control.name+' from '+eye);
      }
    }
    assert.equal(targets['run:'+id].userData.mode,'lever');
  }
});

test('Ball and wedge tools enter the actual die pad, follow the loop, land on the chosen lead and release',()=>{
  const {s,p,seat,act,frame,stations,slots,screens,travel}=fixture();
  for(const id of ids.slice(0,2)){
    seat(id);
    const g=stations[id],tip=g.getObjectByName(id==='08-01'?'Ball capillary':'Wedge foot');
    const rel=()=>world(tip).sub(world(slots[id]));
    const lever=g.getObjectByName('Cycle lever');
    travel['run:'+id]=.75;
    for(let i=0;i<12;i++)frame();
    assert.ok(lever.rotation.x>.65);
    travel['run:'+id]=0;
    act('pad:'+id+':3');
    assert.equal(operate(s,'run:'+id,1,[]).ok,false);
    act('net:'+id+':0','height:'+id,'run:'+id);
    assert.equal(lift(s,'pkg').ok,false);
    frame(.18);assert.ok(slots[id].userData.busy);
    close(rel(),[.020,.0146,.006]);
    frame(.285);assert.ok(rel().y>.021);
    assert.ok(g.getObjectByName('Growing wire P4').visible);
    frame(.30);close(rel(),[-.043,.0103,-.026]);
    frame(.235);assert.ok(!slots[id].userData.busy);
    assert.ok(!g.getObjectByName('Growing wire P4').visible);
    assert.equal(p.bonds[3].net,0);assert.equal(p.bonds[3].height,3);
    assert.match(screens[id],/INTACT\s+1 \/ 4/);
    act('pad:'+id+':3','remove:'+id);assert.equal(p.bonds[3],null);
    frame(0,['pkg']);assert.match(screens[id],/EMPTY/);
  }
});

test('Automatic sequence skips fitted wires and abandons transient loops on STOP',()=>{
  const {p,seat,act,frame,stations,slots}=fixture(),id='08-03';
  const g=stations[id];
  seat('08-02');act('pad:08-02:1','net:08-02:1','run:08-02');frame(1);
  const first=p.bonds[1];
  seat(id);act('auto:08-03','run:08-03');
  frame(.5);
  assert.ok(g.getObjectByName('Growing wire P1').visible);
  assert.ok(!g.getObjectByName('Growing wire P2').visible);
  assert.ok(g.getObjectByName('Growing wire P3').visible);
  act('abort:08-03');
  assert.ok(!g.getObjectByName('Growing wire P1').visible);
  assert.ok(!slots[id].userData.busy);
  assert.deepEqual(p.bonds,[null,first,null,null]);
  act('run:08-03');frame(1);
  assert.equal(p.bonds[1],first);
  assert.deepEqual(p.bonds.map(b=>b.net),[0,1,2,3]);
});

test('Pull hook centres beneath the selected loop, loads it, reports failure and allows repair',()=>{
  const {s,p,seat,act,frame,stations,slots,screens}=fixture(),id='08-06';
  seat('08-01');act('pad:08-01:1','net:08-01:2','run:08-01');frame(1);
  seat(id);
  assert.equal(operate(s,'run:08-06',1,[]).ok,false);
  act('wire:08-06','run:08-06');frame(.32);
  const hook=stations[id].getObjectByName('Under-wire hook');
  const loop=wirePath(p.bonds[1]);
  const [x,y,z]=loop[Math.floor(loop.length/2)];
  close(world(hook).sub(world(slots[id])),[x,y-.00115,z]);
  frame(.45);
  close(world(hook).sub(world(slots[id])),[x,y-.00115+.0008,z]);
  assert.match(screens[id],/2.0 gf/);
  frame(.23);assert.match(screens[id],/INTACT/);
  act('force:08-06','force:08-06','force:08-06','run:08-06');frame(1);
  assert.equal(p.pull.broken,true);assert.equal(p.bonds[1].broken,true);
  assert.match(screens[id],/6.0 gf BROKEN/);
  act('wire:08-06');assert.doesNotMatch(screens[id],/BROKEN/);
  seat('08-03');act('auto:08-03','run:08-03');frame(1);
  assert.ok(!p.bonds[1].broken);assert.equal(p.bonds[1].net,1);
  assert.equal(p.pull,null);
});

test('Seated VR can carry a package from optical attachment to wedge, automatic fill, pull and back for rework',t=>{
  const {hand,step,state,room,note}=roomFixture(t,true,1.16,'bond',restore,pilotKey);
  const left=hand(),right=hand();
  const carry=(part,h=left)=>{
    assert.ok(h.grip('Grip · '+part));step();
    assert.ok(room.blocks(h.k),note());
  };
  const drop=(part,seat,h=left)=>{
    h.drop('Socket · '+seat);
    assert.equal(state().locations[part],seat,note());
  };
  function go(where='next'){room.command(where);step();}
  function tap(...controls){
    for(const id of controls){
      assert.ok(right.tap('Control · '+id),id);
      step(id.startsWith('run:')?12:3);
    }
  }
  carry('trainer');drop('trainer','04-07');
  tap('door:04-07','run:04-07','door:04-07');
  carry('die');go();carry('pkg',right);go();
  drop('pkg','08-05',right);drop('die','chip05');
  tap('run:08-05');
  assert.ok(state().assembly.attached,note());
  carry('pkg');go();drop('pkg','08-02');
  tap('pad:08-02:1','net:08-02:1','height:08-02','run:08-02');
  assert.equal(state().assembly.bonds[1]?.type,'08-02',note());
  carry('pkg');go();drop('pkg','08-03');
  tap('auto:08-03','run:08-03');
  assert.deepEqual(state().assembly.bonds.map(b=>b?.type),['08-03','08-02','08-03','08-03']);
  carry('pkg');go();drop('pkg','08-06');
  tap('wire:08-06','run:08-06');
  assert.equal(state().assembly.pull?.wire,1,note());
  assert.ok(!state().assembly.pull.broken);
  tap('force:08-06','force:08-06','force:08-06','run:08-06');
  assert.ok(state().assembly.bonds[1].broken,note());
  carry('pkg');go('back');drop('pkg','08-03');
  tap('run:08-03');
  assert.ok(state().assembly.bonds.every(b=>!b.broken&&b.type==='08-03'));
  carry('pkg');go('package');
  assert.ok(room.blocks(left.k),note());
  go(2);drop('pkg','08-01');
  tap('pad:08-01:2','remove:08-01','net:08-01:2','run:08-01');
  assert.equal(state().assembly.bonds[2]?.type,'08-01',note());
});
