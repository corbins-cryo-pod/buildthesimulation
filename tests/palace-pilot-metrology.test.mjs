import assert from 'node:assert/strict';
import test from 'node:test';
import {Group, PerspectiveCamera, Raycaster, Mesh, BoxGeometry, Vector3} from 'three';
import {metrology} from '../src/lib/crystal-palace/pilot/metrology.js';
import {createFilm,seatFilm,scanX,filmAction,stepFilm} from '../src/lib/crystal-palace/pilot/film.js';

function rig(){
  const stations={'05-01':new Group(),'05-06':new Group()},slots={},screens={},controls=[];
  const s=createFilm();
  const update=metrology({stations,
    slot(p,id,label,x,y,z){
      const anchor=slots[id]=new Group();
      anchor.position.set(x,y,z);p.add(anchor);
      return anchor;
    },
    control(parent,id,label,x,y,z,w,h,d,mode){
      const mesh=new Mesh(new BoxGeometry(w,h,d));
      mesh.position.set(x,y,z);parent.add(mesh);
      controls.push({mesh,id,mode});return mesh;
    },
    screen(p,label){
      const words=[];
      const ctx=new Proxy({fillText:value=>words.push(String(value))},{get:(o,k)=>o[k]??(()=>{})});
      return {refresh(){screens[label]=words.splice(0);},getContext:()=>ctx};
    }
  });
  function animate(frames,held=[]){
    for(let i=0;i<frames;i++){
      stepFilm(s,1/72,held);update(s,held,1/72);
    }
    for(const g of Object.values(stations))g.updateMatrixWorld(true);
  }
  const action=id=>assert.equal(filmAction(s,id).ok,true,id);
  const location=(id,name)=>stations[id].getObjectByName(name);
  animate(2);
  return {action,animate,controls,slots,stations,s,screens,location};
}
const world=m=>m.getWorldPosition(new Vector3());
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b);

test('the physical stylus stays on its measured line and retracts before the carrier returns',()=>{
  const {s,animate,action,location,slots,screens}=rig();
  assert.ok(seatFilm(s,'reference','stylus').ok);
  const tip=location('05-01','stylus_tower');
  for(const reverse of [false,true]){
    if(reverse)action('reverse');
    animate(30);
    action('scan');
    for(let i=0;i<6;i++){
      animate(40);
      const arm=world(tip),carrier=world(slots.stylus);
      near(arm.x-carrier.x,.1*(scanX(s)-.5));
      near(arm.z+.010,carrier.z);
      near(arm.y-.080,carrier.y+.005);
    }
    animate(49);
    assert.equal(slots.stylus.userData.busy,true);
    assert.ok(screens['Stylus profile'].includes('100.0 nm'));
    animate(30);
    assert.equal(slots.stylus.userData.busy,false);
    assert.ok(world(tip).y-.080>world(slots.stylus).y+.04);
  }
});

test('mapping head seats at X = 18 mm, detects a lifted sense pin and clears its reading on removal',()=>{
  const {s,animate,action,location,slots,screens}=rig();
  assert.ok(seatFilm(s,'reference','probe').ok);
  action('tips');animate(30);
  const head=world(location('05-06','Four-point head')),carrier=world(slots.probe);
  near(head.x-carrier.x,.018);near(head.z,carrier.z);near(head.y,carrier.y+.005);
  const live=()=>screens['Four-point readout'];
  assert.ok(live().includes('1.0000 Ω/□'));
  action('polarity');animate(3);
  assert.ok(live().includes('−0.2206 mV'));
  action('contact');animate(6);
  assert.ok(world(location('05-06','V+ sprung contact')).y>head.y+.002);
  assert.ok(live().includes('V+ OPEN'));
  assert.ok(!live().includes('1.0000 Ω/□'));
  action('tips');animate(2);
  assert.ok(slots.probe.userData.busy);
  animate(30,['reference']);
  assert.ok(!slots.probe.userData.busy);
  assert.ok(live().includes('NO SAMPLE'));
});

test('each detector control has a clear projected target at seated and standing eye heights',()=>{
  const {controls,stations,animate,action}=rig();
  for(const open of [true,false]){
    if(!open){action('hood');action('shield');animate(40);}
    for(const y of [.38,.72]){
      const reached=new Set();
      for(const id of Object.keys(stations)){
        const cam=new PerspectiveCamera(66,1.5,.03,3),stylus=id==='05-01';
        cam.position.set(0,y,stylus?1.05:.91);
        cam.lookAt(0,stylus?.25:.205,stylus?.08:.09);
        cam.updateMatrixWorld(true);
        const eligible=controls.filter(({mesh})=>{
          for(let m=mesh;m;m=m.parent){
            if(!m.visible)return false;
            if(m===stations[id])return true;
          }
          return false;
        });
        for(const {mesh,id} of eligible){
          const ndc=world(mesh).project(cam);
          if(Math.max(Math.abs(ndc.x),Math.abs(ndc.y))>.98)continue;
          const ray=new Raycaster();ray.setFromCamera(ndc,cam);
          if(ray.intersectObjects(eligible.map(t=>t.mesh),false)[0]?.object===mesh)reached.add(id);
        }
      }
      assert.deepEqual(reached,new Set(['position','scan','reverse','hood','shield','tips','contact','current','polarity']));
    }
  }
});
