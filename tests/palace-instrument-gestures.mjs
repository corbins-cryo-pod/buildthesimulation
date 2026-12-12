import test from 'node:test';
import assert from 'node:assert/strict';
import {EventDispatcher,Group,Matrix4,PerspectiveCamera,Raycaster,Scene,Vector3} from 'three';
import {createEquipmentGrab} from '../src/lib/crystal-palace/equipment-grab.js';
import {createInstrumentPanel,replayPanelControl} from '../src/lib/crystal-palace/instrument-panel.js';
import {dialDetents,feedbackPulse,startInstrumentGesture} from '../src/lib/crystal-palace/instrument-gesture.js';

function browser(t){
  const doc=new EventTarget();
  const ctx={fillText(){},fillRect(){},strokeRect(){},clearRect(){},measureText:s=>({width:s.length*10})};
  doc.createElement=()=>({getContext:()=>ctx});
  for(const [name,value] of Object.entries({window:new EventTarget(),document:doc})){
    const previous=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{configurable:true,value});
    t.after(()=>{if(previous)Object.defineProperty(globalThis,name,previous);else delete globalThis[name];});
  }
  let captured=null;
  return Object.assign(new EventTarget(),{
    style:{cursor:''},focus(){},getBoundingClientRect:()=>({width:640,height:480,left:0,top:0}),
    setPointerCapture(id){captured=id;},releasePointerCapture(){captured=null;},hasPointerCapture:id=>id===captured
  });
}

function fixture(t,pick){
  const canvas=browser(t),scene=new Scene(),camera=new PerspectiveCamera(70,640/480,.01,10);
  const xr=new EventDispatcher(),controller=new Group(),grip=new Group(),releases=[];
  scene.add(controller,grip);
  const grab=createEquipmentGrab({canvas,camera,scene,renderer:{xr},controllers:[{controller,grip}],
    targets:{pick:(_ray,{instrumentHit})=>instrumentHit,begin(){throw Error('Unexpected cabinet grab');}},
    instruments:{pick,release:(i,cancelled=false)=>releases.push([i,cancelled])}});
  t.after(()=>grab.dispose());
  function event(type,fields={}){
    const e=Object.assign(new Event(type,{cancelable:true}),{clientX:320,clientY:240,pointerId:1,button:0,...fields});
    canvas.dispatchEvent(e);
    return e.defaultPrevented;
  }
  return {canvas,scene,controller,grip,xr,grab,event,releases};
}

test('dial travel accumulates signed increments independently of frame grouping and bounds tracking jumps',()=>{
  const one=dialDetents(.22),many=dialDetents(.22);
  assert.equal(one(.81),3);
  assert.equal(Array.from({length:81},()=>many(.01)).reduce((a,b)=>a+b),3);
  assert.equal(many(.07),1);
  assert.equal(many(-.66),-3);
  assert.equal(many(Number.NaN),0);
  assert.equal(many(100),4);
  assert.equal(many(0),0);
});

test('tracked wrist rolls are independent of finger aiming, including across the signed angle seam',()=>{
  const controller=new Group(),wrist=new Group(),handSpace={visible:true,joints:{wrist}};
  wrist.rotation.z=Math.PI-.1;
  const movement=startInstrumentGesture({controller,handSpace},true);
  controller.rotation.z=.6;
  assert.equal(movement.turn(),0);
  wrist.rotation.z=-Math.PI+.13;
  assert.equal(movement.turn(),-1);
  wrist.rotation.z=Math.PI-.1;
  assert.equal(movement.turn(),1);
  wrist.position.y=-.04;
  assert.equal(movement.pull(true,false),-1);
  wrist.visible=false;
  assert.equal(movement.tracked(),false);
});

test('panel gestures do not move an instrument or enter its reset stack',t=>{
  let panel;
  const f=fixture(t,ray=>({...panel.pick(ray),id:'station',command:true}));
  const doc={querySelectorAll:()=>[],querySelector:()=>null};
  panel=createInstrumentPanel('Instrument',doc,()=>{});
  t.after(()=>panel.dispose());
  f.scene.add(panel.mesh);
  panel.mesh.position.set(.05,-.185,-1);
  panel.mesh.updateMatrixWorld(true);
  const original=panel.mesh.matrix.clone();
  assert.ok(f.event('pointerdown'));
  f.event('pointermove',{clientX:370});
  f.event('keydown',{code:'KeyE'});
  assert.ok(panel.mesh.position.x>.12&&panel.mesh.quaternion.y<0);
  f.event('keydown',{code:'Escape'});
  assert.ok(panel.mesh.matrix.equals(original));
  assert.equal(panel.moving,false);
  assert.ok(f.event('pointerdown'));
  f.event('pointermove',{clientX:342});
  f.event('pointerup',{clientX:342});
  assert.ok(panel.mesh.position.x>.09);
  assert.equal(panel.moving,false);
  f.xr.isPresenting=true;
  const buttons=Array.from({length:6},()=>({pressed:false}));
  f.controller.dispatchEvent({type:'squeezestart',data:{gamepad:{buttons}}});
  assert.ok(panel.moving);
  f.controller.position.x+=.1;
  f.grab.update(100);
  assert.ok(panel.mesh.position.x>.19);
  f.controller.dispatchEvent({type:'squeezeend'});
  buttons[5].pressed=true;
  f.grab.update(200); // No targets.reset implementation. Panels never qualify.
  assert.equal(panel.moving,false);
});

test('size and transparency stay bounded, panel gaps intercept triggers, and dragging has a single owner',t=>{
  browser(t);
  const scene=new Scene(),panel=createInstrumentPanel('Scope',{querySelectorAll:()=>[],querySelector:()=>null},()=>{});
  t.after(()=>panel.dispose());
  scene.add(panel.mesh);panel.mesh.position.z=-1;panel.mesh.updateMatrixWorld(true);
  function at(x,y){
    const p=panel.mesh.localToWorld(new Vector3((x-420)*.46/840,(380-y)*.46/840,0));
    return panel.pick(new Raycaster(new Vector3(),p.normalize(),0,4));
  }
  assert.equal(at(400,180).label,'Scope');
  for(let i=0;i<6;i++)at(170,704).press(0);
  assert.equal(panel.mesh.scale.x,1.75);
  for(let i=0;i<8;i++)at(70,704).press(0);
  assert.equal(panel.mesh.scale.x,.75);
  at(710,707).press(0);assert.ok(panel.mesh.material.transparent);
  at(710,707).press(0);assert.equal(panel.mesh.material.opacity,1);
  const drag=at(47,36).beginMove;
  const tx=drag();
  assert.equal(drag(),null);
  tx.update(new Matrix4().makeTranslation(0,.3,-1).scale(panel.mesh.scale));
  assert.equal(panel.mesh.position.y,.3);
  assert.equal(at(418,704).label,'Moving panel');
  tx.cancel();
  assert.equal(panel.mesh.position.y,0);
  assert.equal(panel.mesh.scale.x,.75);
});

test('standalone camera controls no longer fill the operator menu, while existing saves retain their replay keys',t=>{
  browser(t);
  let clicked='',pressed=false;
  const doc={querySelector:()=>null,defaultView:{PointerEvent:Event,MouseEvent:Event}};
  function button(id,textContent,studio=false){
    return {id,textContent,tagName:'BUTTON',getClientRects:()=>[{}],closest:s=>s.includes('#cameras')&&studio,
      matches:()=>false,hasAttribute:()=>false,getAttribute:key=>key==='aria-pressed'&&pressed?'true':null,
      ownerDocument:doc,dispatchEvent(){},click(){clicked=id;}};
  }
  const buttons=[button('v-front','Front view'),button('camera','Rear view',true),button('v-cut','Inspection cutaway'),button('load','Load specimen')];
  doc.querySelectorAll=()=>buttons;
  const panel=createInstrumentPanel('02-03 · Example',doc,()=>{});
  t.after(()=>panel.dispose());
  panel.mesh.position.z=-1;panel.mesh.updateMatrixWorld(true);
  const ray=new Raycaster(new Vector3(),new Vector3(0,(380-116)*.46/840,-1).normalize(),0,4);
  assert.equal(panel.pick(ray).controlKey,'id/v-cut');
  const texture=panel.mesh.material.map;
  const version=texture.version;
  panel.render();assert.equal(texture.version,version);
  pressed=true;panel.render();assert.equal(texture.version,version+1);
  replayPanelControl(doc,'id/v-front',0)(false);
  assert.equal(clicked,'v-front');
});

test('precision reverse, signed multi-step drag, missed input cancellation, controller roll and haptics',t=>{
  const presses=[],pulses=[];
  const f=fixture(t,ray=>({id:'test',physical:true,command:true,motion:'turn',label:'Level',
    distance:1,point:ray.ray.at(1,new Vector3()),press:(index,reverse)=>{presses.push([index,reverse]);return 'Adjusted';}}));
  f.event('pointerdown',{shiftKey:true});f.event('pointerup');
  f.event('pointerdown');f.event('pointermove',{clientX:390});f.grab.update(20);f.event('pointerup');
  assert.deepEqual(presses,[[0,true],[0,false],[0,false],[0,false]]);
  f.event('pointerdown');f.event('keydown',{code:'Escape'});f.event('pointerup');
  assert.equal(presses.length,4);
  assert.equal(f.canvas.hasPointerCapture(1),false);
  f.xr.isPresenting=true;
  const source={gamepad:{hapticActuators:[{pulse:(...args)=>pulses.push(args)}]}};
  f.controller.dispatchEvent({type:'squeezestart',data:source});
  f.controller.rotation.z=.35;f.grab.update(40);
  assert.equal(presses.length,4);
  f.grip.rotation.z=.5;f.grab.update(60);
  assert.deepEqual(presses.slice(4),[[0,true],[0,true]]);
  assert.equal(pulses.length,1);
  f.grip.visible=false;f.grab.update(80);
  assert.equal(f.grab.isHolding(f.controller),false);
  assert.deepEqual(f.releases.at(-1),[0,true]);
  assert.doesNotThrow(()=>feedbackPulse({gamepad:{hapticActuators:[{pulse(){throw Error('Unavailable');}}]}}));
});
