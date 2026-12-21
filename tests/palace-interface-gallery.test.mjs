import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,PerspectiveCamera,Raycaster,Vector3} from 'three';
import {createBench,operate,tick,lift,place,restore,pilotKey} from '../src/lib/crystal-palace/foundry/model.js';
import {initLab} from '../src/lib/crystal-palace/interface/state.js';
import {items,ids,dock,viewers,read,frames} from '../src/lib/crystal-palace/interface/gallery.js';
import {item,build} from '../src/lib/crystal-palace/interface/gallery-scene.js';
import {interfaceView} from '../src/lib/crystal-palace/interface/layout.js';

import {fixture} from './helpers/palace-workbench.mjs';

const blue='gal-blue',gold='gal-gold',blank='gal-blank';
const copy=s=>JSON.parse(JSON.stringify(s));
const fresh=()=>Object.assign(initLab(createBench()),{route:'gallery'});
const control=(s,id,op,dir=1,held=[])=>operate(s,'gallery:'+id+':'+op,dir,held);
const good=result=>assert.ok(result.ok,result.message);

test('The archive keeps two independent tapes, rejects the blank and guards every occupied drawer',()=>{
  const s=fresh(),rack='16-12';
  const saved=copy(s);
  assert.equal(control(s,rack,'tray',1,[gold]).ok,false);
  for(const id of viewers){
    assert.equal(place(s,blank,dock(id)).ok,false);
    assert.equal(control(s,id,'play').ok,false);
    assert.equal(read(s,id),null);
  }
  assert.deepEqual(copy(s),saved);
  good(control(s,rack,'tray'));
  assert.equal(lift(s,blue).ok,false);
  assert.equal(place(s,blue,dock(viewers[0])).ok,false);
  good(control(s,rack,'tray'));
  for(const [i,key] of [gold,blue].entries()){
    const id=viewers[i];
    good(place(s,key,dock(id)));
    assert.equal(control(s,id,'latch',1,[key]).ok,false);
    good(control(s,id,'latch'));good(control(s,id,'play'));
    assert.equal(read(s,id,[key]),null);
    assert.equal(lift(s,key).ok,false);
    assert.equal(place(s,key,items[key][1]).ok,false);
    assert.equal(control(s,id,'latch').ok,false);
    assert.equal(control(s,id,'mark').ok,false);
  }
  tick(s,1.25);
  assert.equal(read(s,viewers[0]).frame,5);
  good(control(s,viewers[0],'play'));
  const restored=restore(copy(s));
  assert.deepEqual(copy(restored),copy(s));
  tick(restored,5);
  assert.equal(read(restored,viewers[0]).frame,0);
  assert.equal(read(restored,viewers[1]).frame,frames-1);
  assert.equal(restored.history.filter(e=>e.kind==='interface'&&e.op==='complete').length,1);
});

test('Seven read heads scrub in both directions and mark only the recorded artwork',()=>{
  const s=fresh(),before=copy(s.assembly),g=s.lab.gallery;
  const expected=[[40,60],[76,72],[34,91],[20,67],[32,28],[48,17],[13,66]];
  for(const key of [blue,gold]){
    for(const [i,id] of viewers.entries()){
      good(place(s,key,dock(id)));good(control(s,id,'latch'));
      good(control(s,id,'head',-1));assert.equal(read(s,id).frame,11);
      good(control(s,id,'frame'));assert.equal(read(s,id).frame,0);
      for(let j=0;j<5;j++)good(control(s,id,'head'));
      const {reading}=control(s,id,'mark');
      assert.equal(reading.kind,'synthetic replay');
      assert.equal(reading.frame,6);
      if(key===blue)assert.deepEqual([reading.x,reading.y],expected[i]);
      else assert.notDeepEqual([reading.x,reading.y],expected[i]);
      good(control(s,id,'latch'));assert.equal(read(s,id),null);
      good(place(s,key,items[key][1]));
    }
  }
  for(const id of viewers)assert.deepEqual(Object.keys(g.memory[id]),['A','B']);
  good(control(s,'16-12','index',-1));assert.equal(g.index,6);
  assert.deepEqual(copy(s.assembly),before);
  const raw=copy(s);raw.lab.gallery.memory['07-08'].A.frame=77;
  assert.deepEqual(copy(restore(raw)),copy(s));
});

test('Both eye heights reach every archive control, tape, reader, mechanism and magnifier',()=>{
  const stations=Object.fromEntries(ids.map(id=>[id,new Group()]));
  const targets=[],slots={},sheets={},travel={},material=new MeshBasicMaterial();
  function add(parent,name,x,y,z,w,h,d){
    const node=new Mesh(new BoxGeometry(w,h,d),material);
    node.name=name;node.position.set(x,y,z);parent.add(node);targets.push(node);
    return node;
  }
  const update=build({
    stations,travel:id=>travel[id]??0,
    slot(p,id,label,x,y,z){
      const anchor=new Group();anchor.position.set(x,y,z);p.add(anchor);
      slots[id]=anchor;add(anchor,id,0,.014,0,.122,.048,.093);
      return anchor;
    },
    control(p,id,label,x,y,z,w,h,d){return add(p,id,x,y,z,w,h,d);},
    screen(p,label,x,y,z,w,h){
      add(p,label,x,y,z,w,h,.001);
      const lines=[],ctx={fillText:t=>lines.push(t),fillRect(){}};
      return {getContext:()=>ctx,refresh(){sheets[label.slice(0,5)]=lines.splice(0);}};
    }
  });
  const s=fresh();
  const cartridges=Object.fromEntries(Object.keys(items).map(key=>[key,item(key)]));
  function step(dt=1){
    for(const [key,card] of Object.entries(cartridges)){
      slots[s.locations[key]].add(card.group);card.update(s,false,dt);
    }
    update(s,[],dt);
    for(const p of Object.values(stations))p.updateMatrixWorld(true);
  }
  step();
  assert.equal(targets.length,55);
  const ray=new Raycaster(),camera=new PerspectiveCamera(66,1,.01,10),vec=new Vector3();
  function check(id){
    const [x,z,u,y,v]=interfaceView(id);
    const all=targets.filter(node=>stations[id].getObjectById(node.id));
    for(const height of [1.16,1.62])for(const eye of [-.033,.033]){
      camera.position.set(x+eye,height-.9,z);camera.lookAt(u,y,v);camera.updateMatrixWorld(true);
      for(const q of all){
        q.getWorldPosition(vec).project(camera);
        assert.ok(vec.z<1&&Math.max(Math.abs(vec.x),Math.abs(vec.y))<1,q.name);
        ray.setFromCamera(vec,camera);
        const hit=ray.intersectObjects(all,false)[0];
        assert.equal(hit?.object.name,q.name,id+' · '+height+' m');
      }
    }
    assert.ok(sheets[id].includes('DEMO REPLAY'));
  }
  for(const id of ids)check(id);
  const rackSlot=slots[items[blue][1]],z=rackSlot.parent.position.z;
  travel['gallery:16-12:tray']=.7;step(.10);
  assert.ok(rackSlot.userData.busy&&rackSlot.parent.position.z<z);
  travel['gallery:16-12:tray']=0;step();assert.equal(rackSlot.userData.busy,false);
  for(const id of viewers){
    const slot=slots[dock(id)],before=slot.parent.position.z;
    good(place(s,blue,dock(id)));step();
    good(control(s,id,'latch'));step(.08);
    assert.ok(slot.userData.busy&&slot.parent.position.z<before);
    good(control(s,id,'play'));tick(s,1.5);step();
    check(id);assert.ok(sheets[id].includes('F 07 / 12'));
    tick(s,2);good(control(s,id,'latch'));step();
    assert.equal(slot.userData.busy,false);
    assert.equal(slot.parent.position.z,before);
    good(place(s,blue,items[blue][1]));step();
  }
});

for(const height of [1.16,1.62])test('Both hands can carry, index and replay A and B, then restore the archive at '+height+' m',t=>{
  const {step,room,state,hand,note}=fixture(t,true,height,'gallery',restore,pilotKey);
  const left=hand(),right=hand();
  function go(id){room.command(id);step();}
  function tap(id,op){
    const name='Control · gallery:'+id+':'+op;
    assert.ok(left.tap(name),name+' · '+note());step();
  }
  function take(h,key){
    assert.ok(h.grip('Grip · '+key),note());step();
    assert.ok(room.blocks(h.k),note());
  }
  function drop(h,key,seat){
    h.drop('Socket · '+seat);
    assert.equal(state().locations[key],seat,note());
  }
  tap('16-12','tray');assert.equal(state().lab.gallery.open,false);
  tap('16-12','tray');assert.equal(state().lab.gallery.open,true);
  take(left,blue);take(right,gold);
  go(1);drop(left,blue,dock('16-07'));
  go(2);drop(right,gold,dock('16-08'));
  tap('16-08','latch');tap('16-08','head');tap('16-08','mark');
  assert.equal(state().lab.gallery.memory['16-08'].B.frame,2);
  go(1);take(left,blue);
  for(let i=3;i<ids.length;i++){
    const id=ids[i];go(i);drop(left,blue,dock(id));
    tap(id,'latch');tap(id,'play');step(11);tap(id,'frame');tap(id,'mark');
    assert.equal(state().lab.gallery.memory[id].A.frame,1,note());
    tap(id,'latch');take(left,blue);
  }
  go(0);drop(left,blue,items[blue][1]);
  tap('16-12','index');assert.equal(state().lab.gallery.index,1);
  assert.equal(state().locations[gold],dock('16-08'));
});

test('Real grip travel engages the latch and winding transfers tape between the two reels',t=>{
  const {step,room,state,hand,scene}=fixture(t,true,1.62,'gallery',restore,pilotKey);
  const h=hand(),id='07-08',prefix='Control · gallery:'+id+':';
  assert.ok(h.grip('Grip · '+blue));step();
  room.command(3);step();h.drop('Socket · '+dock(id));
  const snap=()=>state().lab.gallery.decks[id];
  const handle=scene.getObjectByName(prefix+'latch');
  const level=()=>handle.getWorldPosition(new Vector3()).y;
  const start=level();
  assert.ok(h.grip(handle.name));
  h.k.position.y+=.095;step(2);
  assert.ok(level()>start);assert.equal(snap().closed,false);
  room.drop(h.k,false);step();assert.equal(snap().closed,true);
  const card=scene.getObjectByName('Grip · '+blue).parent;
  const layers=['Supply spool','Take-up spool'].map(k=>card.getObjectByName(k).getObjectByName('Wound tape'));
  const area=()=>layers.reduce((a,m)=>a+m.scale.x**2,0);
  const initialArea=area(),initial=layers.map(layer=>layer.scale.x);
  assert.ok(h.grip(prefix+'head'));h.k.rotateZ(-.63);step(3);
  room.drop(h.k,false);step();
  assert.equal(snap().frame,2);
  assert.ok(layers[0].scale.x<initial[0]&&layers[1].scale.x>initial[1]);
  assert.ok(Math.abs(area()-initialArea)<1e-9);
  assert.notEqual(layers[0].parent.rotation.y,layers[1].parent.rotation.y);
});
