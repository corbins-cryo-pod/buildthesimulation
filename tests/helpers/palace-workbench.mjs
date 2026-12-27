import assert from 'node:assert/strict';
import {Group,PerspectiveCamera,Raycaster,Scene,Vector3} from 'three';
import {createCultureRoom} from '../../src/lib/crystal-palace/culture/room.js';
import {createApprovedPalaceLayout} from '../../src/lib/crystal-palace/table-layout.js';
import {navigationFromData} from '../../src/lib/crystal-palace/palace-navigation.js';
import layout from '../../public/models/crystal-palace-vr/navigation.json' with {type:'json'};
import footprints from '../../public/models/crystal-palace-vr/equipment-footprints.json' with {type:'json'};
import saved from '../../src/lib/crystal-palace/approved-furniture-layout.json' with {type:'json'};
import controls from '../../src/lib/crystal-palace/control-viewpoints.json' with {type:'json'};

// Keep the actual scene graph and ray intersections. Only DOM painting and
// storage are stubbed. A projected ray must reach each movable part from its stop.
export function fixture(t,xr=false,height=1.62,initial='pilot',decode,storageKey,native,archiveRun){
  const noop=()=>{};
  const ctx=new Proxy({},{get:(_,p)=>p==='createLinearGradient'?()=>({addColorStop:noop}):p==='measureText'?s=>({width:s.length*10}):noop});
  const element=()=>({getContext:()=>ctx,remove:noop,querySelector:()=>({}),addEventListener:noop});
  const storage=new Map(),archives=[];
  archiveRun??=async(raw,route,stations)=>archives.push({raw,route,stations});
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
  const room=createCultureRoom({native,archiveRun,scene,plan,nav,layout,stage,canvas:element(),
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
    room.save();const data=decode(JSON.parse(storage.get(storageKey)));
    assert.ok(data,'invalid run after '+note);return data;
  }
  room.start(initial);step();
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
  return {room,click,step,state,ray,covered,hand,scene,archives,note:()=>note};
}

