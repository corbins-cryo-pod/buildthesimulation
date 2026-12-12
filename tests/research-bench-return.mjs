import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Group,Raycaster,Scene,Vector3} from 'three';
import {createInstrumentPanel} from '../src/lib/crystal-palace/instrument-panel.js';
import {createRoomInstruments} from '../src/lib/crystal-palace/instrument-room.js';

function environment(t) {
  const ctx={fillRect(){},strokeRect(){},fillText(){}},frames=[],writes=[];
  const doc={querySelector:()=>null,querySelectorAll:()=>[],
    createElement(tag){
      if(tag==='canvas')return {getContext:()=>ctx};
      assert.equal(tag,'iframe');
      const frame={style:{},dataset:{},setAttribute(){},remove(){}};
      frames.push(frame);
      return frame;
    }};
  const globals={document:doc,window:globalThis,DOMParser:class {},location:{origin:'http://localhost'},
    localStorage:{getItem:()=>null,setItem:(key,value)=>writes.push([key,value])},
    // Supply a host scene below in lieu of downloading and executing an exhibit.
    fetch:(_url,{signal})=>new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason)))};
  for(const [name,value] of Object.entries(globals)){
    const previous=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{configurable:true,value});
    t.after(()=>{if(previous)Object.defineProperty(globalThis,name,previous);else delete globalThis[name];});
  }
  return {doc,frames,writes};
}

function aim(mesh,x,y) {
  const point=mesh.localToWorld(new Vector3((x-420)*.46/840,(380-y)*.46/840,0));
  const direction=new Vector3(0,0,-1).applyQuaternion(mesh.quaternion);
  return new Raycaster(point.addScaledVector(direction,-.01),direction,0,.02);
}

test('specimen shortcut stays on every page without stealing instrument, fixture or movement controls',t=>{
  const {doc}=environment(t);
  doc.querySelectorAll=()=>Array.from({length:12},(_,i)=>({
    id:'b'+i,textContent:'Action '+i,tagName:'BUTTON',getClientRects:()=>[{}],closest:()=>null,
    matches:()=>false,hasAttribute:()=>false,getAttribute:()=>null
  }));
  const scene=new Scene(),opened=[];
  let action=null,fixture=false;
  const panel=createInstrumentPanel('01-01 · Mask console',doc,()=>{},{
    available:()=>true,visible:()=>fixture,toggle:()=>{fixture=!fixture;}
  },()=>action);
  t.after(()=>panel.dispose());
  scene.add(panel.mesh);
  const hit=(x,y)=>panel.pick(aim(panel.mesh,x,y));
  const shortcut=()=>hit(420,650);
  assert.equal(shortcut().label,'01-01 · Mask console');
  action={label:'Review cuff · B72',open:()=>opened.push('B72')};
  panel.render();
  assert.equal(shortcut().label,action.label);
  assert.equal(shortcut().controlKey,undefined);
  const version=panel.mesh.material.map.version;
  shortcut().press(0);
  assert.deepEqual(opened,['B72']);
  assert.equal(panel.mesh.material.map.version,version);
  assert.equal(hit(420,496).controlKey,'id/b5');
  hit(700,650).press(0);
  assert.equal(hit(420,116).controlKey,'id/b6');
  assert.equal(hit(420,496).controlKey,'id/b11');
  assert.equal(shortcut().label,action.label);
  hit(420,710).press(0);
  assert.ok(fixture);
  hit(50,650).press(0);
  assert.equal(hit(420,116).controlKey,'id/b0');
  const drag=hit(40,45).beginMove();
  assert.equal(shortcut().label,'Moving panel');
  drag.release();
  const stale=shortcut();
  action={label:'Review cuff · D74',open:()=>opened.push('D74')};
  stale.press(1);
  assert.deepEqual(opened,['B72']);
  assert.equal(shortcut().label,action.label);
  shortcut().press(1);
  assert.deepEqual(opened,['B72','D74']);
  action=null;panel.render();
  assert.equal(shortcut().label,'01-01 · Mask console');
});

test('actual station ID, active model and mounted panel gate the shortcut, which never records bench events',async t=>{
  const {doc,frames,writes}=environment(t),scene=new Scene(),eye=new Vector3(0,1.5,1.2);
  const detail={anchor:new Group(),group:new Group(),bounds:new Box3(new Vector3(-.3,.8,-.3),new Vector3(.3,1.4,.3)),
    setLive(){},clearLive(){}};
  scene.add(detail.anchor);
  const opened=[],requested=[];
  const lab=createRoomInstruments({scene,targets:{},container:{},announce(){},blocked:()=>false,
    getDetail:()=>({request:()=>detail,pick:()=>null}),
    getSpecimenAction:id=>{
      requested.push(id);
      return {label:'Review '+id,open:()=>opened.push(id)};
    }});
  t.after(()=>lab.dispose());
  const advance=()=>lab.update(performance.now(),eye);
  for(const id of ['01-01','05-02','02-03']){
    // Deliberately misleading title to check eligibility uses the registered ID.
    lab.open({stationId:id,label:'01-01 · Mask console'});
    assert.equal(lab.readyAt(id),false);
    await Promise.resolve();
    const host=frames.at(-1).palaceBench;
    const win={document:doc,ArrayBuffer:class {},addEventListener(){},performance:{},
      setTimeout,clearTimeout,setInterval,clearInterval};
    host.bindWindow(win);
    const source=new Scene(),model=new Group();
    source.add(model);host.model(model);
    host.renderer({canvas:{}}).render(source);
    advance();advance();
    const panel=scene.getObjectByName('01-01 · Mask console · Operator panel');
    assert.ok(panel);
    assert.ok(lab.readyAt(id));
    assert.equal(lab.readyAt('09-05'),false);
    const hit=lab.pick(aim(panel,420,650));
    if(id!=='02-03'){
      assert.equal(hit.label,'Review '+id);
      hit.press(0);lab.release(0);
      assert.equal(opened.at(-1),id);
      const original=panel.position.clone();
      panel.position.x+=2;
      lab.open({stationId:id});
      advance();
      assert.equal(panel.position.x,original.x+2);
      lab.open({stationId:id,recall:true});
      advance();
      assert.equal(panel.position.distanceTo(original),0);
      assert.equal(scene.getObjectByName(panel.name),panel);
      panel.visible=false;
      assert.equal(lab.readyAt(id),false);
      panel.visible=true;
      detail.anchor.visible=false;
      assert.equal(lab.readyAt(id),false);
      detail.anchor.visible=true;
      panel.removeFromParent();
      assert.equal(lab.readyAt(id),false);
      scene.add(panel);
    }else{
      assert.ok(!requested.includes(id));
      assert.equal(hit.label,'01-01 · Mask console');
    }
    lab.close();
    assert.equal(lab.readyAt(id),false);
    hit.press(1);
  }
  lab.checkpoint();
  assert.deepEqual(opened,['01-01','05-02']);
  assert.deepEqual(writes,[]);
});
