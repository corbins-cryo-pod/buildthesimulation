import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Group,Raycaster,Scene,Vector3} from 'three';
import {createInstrumentPanel} from '../src/lib/crystal-palace/instrument-panel.js';
import {instrumentDefinition} from '../src/lib/crystal-palace/instrument-definitions.js';
import {createRoomInstruments} from '../src/lib/crystal-palace/instrument-room.js';
import {stepMs} from '../src/lib/crystal-palace/instrument-session.js';

function install(t,globals){
  for(const [name,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{configurable:true,value});
    t.after(()=>{if(old)Object.defineProperty(globalThis,name,old);else delete globalThis[name];});
  }
}
function canvas(){
  return {getContext:()=>({fillText(){},fillRect(){},strokeRect(){}})};
}
function controls(count,log){
  const doc={querySelector:()=>null,defaultView:{PointerEvent:Event,MouseEvent:Event}};
  const buttons=Array.from({length:count},(_,i)=>({
    id:'switch-'+i,textContent:'Switch '+i,tagName:'BUTTON',dataset:{},getClientRects:()=>[{}],
    closest:()=>null,matches:()=>false,hasAttribute:()=>false,getAttribute:()=>null,
    ownerDocument:doc,dispatchEvent:e=>log.push(e.type),click:()=>log.push('click')
  }));
  doc.querySelectorAll=()=>buttons;
  return doc;
}
function rayAt(mesh,x,y,eye){
  const p=mesh.localToWorld(new Vector3((x-420)*.46/840,(380-y)*.46/840,0));
  return new Raycaster(eye,p.sub(eye).normalize(),0,5);
}

test('workflow chooser pages independently, preserves specimen and panel controls, and has no replay keys',t=>{
  install(t,{document:{createElement:canvas}});
  const scene=new Scene(),log=[],chosen=[],doc=controls(9,log);
  const routes=Array.from({length:8},(_,i)=>({key:'lift',group:'Phase II',title:'Workflow',stop:i+1,task:'Task '+i}));
  const panel=createInstrumentPanel('01-01 · Workstation',doc,()=>{},null,
    ()=>({label:'Review specimen',open:()=>log.push('review')}),false,null,{routes,select:v=>chosen.push(v)});
  t.after(()=>panel.dispose());
  scene.add(panel.mesh);panel.mesh.position.z=-1;
  const at=(x,y)=>panel.pick(rayAt(panel.mesh,x,y,new Vector3()));
  assert.equal(at(400,647).label,'Review specimen');
  at(710,640).press(0);
  assert.equal(at(300,112).controlKey,'id/switch-6');
  const menu=at(125,567);
  assert.match(menu.label,/Workflows.*8/);
  assert.equal(menu.controlKey,undefined);
  menu.press(0);
  const first=at(300,112);
  assert.match(first.label,/Task 0/);
  assert.notEqual(at(400,647).label,'Review specimen');
  at(710,640).press(1);
  first.press(0);
  assert.deepEqual(chosen,[]);
  const last=at(300,188);
  assert.equal(last.controlKey,undefined);
  const drag=at(55,44).beginMove();
  last.press(1);
  assert.deepEqual(chosen,[]);
  drag.cancel();last.press(1);
  assert.equal(chosen[0],routes[7]);
  assert.equal(at(125,567).label,'Back to controls');
  at(125,567).press(0);
  last.press(1);
  assert.equal(chosen.length,1);
  assert.equal(at(300,112).controlKey,'id/switch-6');
  assert.equal(at(400,647).label,'Review specimen');
  assert.deepEqual(log,[]);
});

// Hold the network request open and install a tiny exhibit through the real
// frame API. The room, native picker, panel, clock and save code are unmodified.
function laboratory(t,id='01-01'){
  const frames=[],runs=[],replacements=[],visits=[],keys=new Map(),log=[],ticks=[],commands=[];
  const scene=new Scene(),eye=new Vector3(0,1,2),doc=controls(2,log);
  const hit={stationId:id,label:'02-01 · Deliberately mismatched display title',distance:2,object:new Group()};
  const ray=new Raycaster(eye,new Vector3(0,0,-1),0,5);
  let time=1000,draws=0,resets=0;
  const detail={bounds:new Box3(new Vector3(-.5,.5,-.5),new Vector3(.5,1.5,.5)),
    group:new Group(),anchor:new Group(),setLive(){draws++;},reset(){resets++;},clearLive(){}};
  const stations={request:async()=>detail,get:()=>detail,pick:()=>hit,replace:(...args)=>replacements.push(args)};
  install(t,{
    document:{createElement(type){
      if(type==='canvas')return canvas();
      assert.equal(type,'iframe');
      const frame={style:{},dataset:{},setAttribute(){},remove(){},contentWindow:{
        performance:{},document:doc,ArrayBuffer:class {},addEventListener(){},setTimeout,clearTimeout,setInterval,clearInterval}};
      frames.push(frame);return frame;
    }},
    window:globalThis,performance:{now:()=>time},location:{origin:'https://example.invalid'},
    DOMParser:class {},fetch:()=>new Promise(()=>{}),
    localStorage:{getItem:key=>keys.get(key)??null,setItem:(key,value)=>keys.set(key,value)}
  });
  const room=createRoomInstruments({scene,targets:{},container:{},announce(){},blocked:()=>false,
    getDetail:()=>stations,onRunningChange:(...args)=>runs.push(args),
    visitStation:visit=>{visits.push(visit);room.cover(id,true);}});
  t.after(()=>room.dispose());
  function advance(steps=1){time+=steps*stepMs;room.update(time,eye);}
  async function load(){
    await Promise.resolve();
    const frame=frames.at(-1),host=frame.palaceBench,source=new Scene(),model=new Group();
    host.bindWindow(frame.contentWindow);
    source.add(model);host.model(model);
    host.controllers.forEach((controller,index)=>controller.addEventListener('select',()=>{
      host.hits([{object:model,point:new Vector3(0,1,0)}]);
      host.command(['switch-0'],'dispatch');
      commands.push(index);
    }));
    const renderer=host.renderer({canvas:{}});
    renderer.setAnimationLoop(ms=>{ticks.push(ms);renderer.render(source);});
    advance();
  }
  const at=(x,y)=>room.pick(rayAt(scene.children[0],x,y,eye));
  const saved=()=>JSON.parse(keys.get(instrumentDefinition(id).key)??'null');
  return {id,room,hit,ray,load,advance,at,saved,ticks,log,visits,frames,scene,commands,runs,replacements,
    get draws(){return draws;},get resets(){return resets;}};
}

test('a station offers its own exact visits and only switches while visible with both controls released',async t=>{
  const f=laboratory(t),{room,id}=f;
  room.open(f.hit);await f.load();
  assert.ok(room.readyAt(id));
  const visits=instrumentDefinition(id).routes;
  assert.ok(visits.length>=2&&visits[0].key===visits[1].key&&visits[0].stop!==visits[1].stop);
  const stale=f.at(300,188);
  f.at(300,112).press(0);
  f.at(120,565).press(1);
  stale.press(1);
  assert.deepEqual(f.log,['pointerdown','mousedown']);
  const choice=f.at(300,188);
  assert.ok(choice.label.includes(visits[1].task));
  choice.press(1);
  assert.deepEqual(f.visits,[]);
  room.release(0);
  f.scene.visible=false;choice.press(1);
  assert.deepEqual(f.visits,[]);
  f.scene.visible=true;choice.press(1);
  assert.equal(f.visits[0],visits[1]);
  assert.equal(room.active,undefined);
  choice.press(1);
  assert.equal(f.visits.length,1);
  assert.deepEqual(f.saved().events.map(e=>e[1]),['panel','release']);
});

test('cover cancels both held inputs, parks the live station once and resumes without a second host or catch-up ticks',async t=>{
  const f=laboratory(t),{room,id}=f;
  room.open(f.hit);await f.load();f.advance();
  f.at(300,112).press(0);
  room.pick(f.ray).press(1);
  assert.deepEqual(f.commands,[1]);
  const tick=f.ticks.length,draw=f.draws;
  room.cover(id,true);room.cover(id,true);
  room.release(0);room.release(1);
  assert.equal(f.scene.children.length,0);
  assert.ok(!room.isRunning(id)&&!room.readyAt(id));
  assert.deepEqual(f.log,['pointerdown','mousedown','pointercancel','mouseup']);
  assert.deepEqual(f.saved().events.map(e=>e.slice(1,3)),[['panel',0],['part',1],['release',0],['release',1]]);
  assert.ok(f.saved().events.slice(-2).every(e=>e[3]===true));
  assert.equal(f.resets,1);
  assert.equal(room.pick(f.ray),null);
  assert.equal(room.offer(f.hit),null);
  room.open(f.hit);f.advance(1000);
  assert.equal(room.active,undefined);
  assert.equal(f.ticks.length,tick);
  assert.equal(f.draws,draw);
  room.cover(id,false);room.cover(id,false);
  assert.ok(room.isRunning(id));
  f.advance();
  assert.equal(f.ticks.length,tick+1);
  assert.equal(f.draws,draw+1);
  room.open(f.hit);f.advance();
  assert.equal(f.frames.length,1);
  assert.ok(room.readyAt(id));
  assert.deepEqual(f.replacements,[[id,true],[id,false]]);
  assert.deepEqual(f.runs.slice(0,3),[[id,true],[id,false],[id,true]]);
});

test('cover during loading cancels a queued trigger before its source can become ready',async t=>{
  const f=laboratory(t),{room,id}=f;
  room.pick(f.ray).press(1);room.release(1);
  room.cover(id,true);
  await f.load();
  assert.deepEqual(f.ticks,[]);
  room.cover(id,false);f.advance();f.advance();
  assert.deepEqual(f.commands,[]);
  assert.equal(f.saved(),null);
  assert.equal(room.active,undefined);
});

test('a cached uninitialized hit cannot prepare or queue a covered station',t=>{
  const f=laboratory(t),{room,id}=f;
  const hit=room.pick(f.ray);
  room.cover(id,true);
  hit.prepare();hit.press(0);
  assert.equal(f.frames.length,0);
});

test('a delayed physical press cannot operate the covered station',async t=>{
  const f=laboratory(t),{room,id}=f;
  room.open(f.hit);await f.load();
  const action=room.pick(f.ray);
  room.cover(id,true);
  action.press(0);
  assert.deepEqual(f.commands,[]);
  assert.equal(f.saved(),null);
});

test('a standalone bench or a probe visit cannot navigate into a second workflow',async t=>{
  const f=laboratory(t,'02-02');
  assert.equal(instrumentDefinition(f.id).routes.length,0);
  f.room.open(f.hit);await f.load();
  assert.ok(f.room.readyAt(f.id));
  assert.doesNotMatch(f.at(120,565).label,/Workflows/);
  f.room.close();
  f.room.probe.attach('02-01','Aligner',{kind:'native'});
  assert.ok(f.room.probe.panel());
  await f.load();
  assert.ok(f.room.readyAt('02-01'));
  assert.doesNotMatch(f.at(120,565).label,/Workflows/);
  assert.equal(f.at(380,716).label,'Operate by hand');
  f.at(380,716).press(1);
  assert.ok(f.room.probe.status().byHand);
  assert.deepEqual(f.visits,[]);
});

test('an installed view avoids gaps through adjacent frames, checks detailed meshes and retains a tight fallback',()=>{
  function station(w,h,d,x,y,z){
    const node=new Group();
    node.position.set(x,y,z);
    node.userData={equipmentLocalBounds:[-w,0,-d,w,h,d],equipmentBasis:node.matrix.toArray()};
    return node;
  }
  const frames={'09-06':station(.15,.16,.16,0,.9,0),'09-05':station(.14,1,.11,0,.88,.51)};
  const targets={portFrame:id=>frames[id]};
  let blocked=false;
  const detail={get(){},pick(ray,id){assert.equal(id,'09-06');return blocked;}};
  const lab=createRoomInstruments({scene:new Scene(),targets,getDetail:()=>detail,announce(){}});
  const floor={floorAt:()=>0};
  const clear=()=>false;
  const stop=lab.approach('09-06',floor,clear);
  assert.ok(stop&&Math.abs(stop.x)>.29,'avoid the neighboring frame even if a ray fits between its posts');
  const tight=lab.approach('09-06',{floorAt:(x,z)=>Math.abs(x)<.001&&z>0?0:null},clear);
  assert.ok(tight&&Math.abs(tight.x)<.001,'recessed station retained');
  blocked=true;
  assert.equal(lab.approach('09-06',floor,clear),null);
  blocked=false;
  assert.equal(lab.approach('09-06',floor,()=>true),null);
  delete frames['09-05'];
  const aisle=lab.approach('09-06',floor,clear);
  assert.equal(aisle.x,0);
  lab.dispose();
});

test('desktop inspection renders the installed object in place and restores the room even on failure',async()=>{
  const {createInstrumentInspection}=await import('../src/lib/crystal-palace/instrument-inspection.js');
  const inspect=createInstrumentInspection();
  const scene=new Scene(),neighbor=new Group(),anchor=new Group(),group=new Group(),parked=new Group();
  const background=scene.background={test:'sky'},fog=scene.fog={test:'fog'};
  parked.visible=false;
  scene.add(neighbor,anchor,parked);anchor.add(group);
  group.userData.equipmentBounds=[-.18,0,-.2,.18,.12,.2];
  const bounds=new Box3(new Vector3(-.18,0,-.2),new Vector3(.18,.12,.2));
  const handle={anchor,group,bounds};
  let renders=0;
  const renderer={render(s,camera){
    renders++;assert.equal(s,scene);assert.equal(anchor.visible,true);
    assert.equal(group.parent,anchor);
    assert.equal(neighbor.visible,false);assert.equal(parked.visible,false);
    assert.equal(s.fog,null);
    const target=bounds.getCenter(new Vector3()).project(camera);
    if(camera.aspect>1)assert.ok(target.x<-.2&&target.x>-.5);
    else assert.ok(target.y>.25&&target.y<.45);
    assert.ok(camera.position.z>0);
    if(renders===2)throw Error('interrupted frame');
  }};
  assert.equal(inspect(renderer,scene,null,1000,550),false);
  assert.equal(inspect(renderer,scene,handle,1000,550),true);
  assert.throws(()=>inspect(renderer,scene,handle,390,600),/interrupted frame/);
  assert.deepEqual(scene.children,[neighbor,anchor,parked]);
  assert.equal(neighbor.visible,true);assert.equal(parked.visible,false);
  assert.equal(scene.background,background);assert.equal(scene.fog,fog);
  assert.equal(inspect(renderer,scene,handle,390,600),true);
  assert.equal(renders,3);
});
