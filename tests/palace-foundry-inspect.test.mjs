import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry, Group, Mesh, PerspectiveCamera, PlaneGeometry, Raycaster, Vector3} from 'three';
import {inspect} from '../src/lib/crystal-palace/foundry/inspect.js';
import {createBench, lift, operate} from '../src/lib/crystal-palace/foundry/model.js';
import {defaultDesign, makePattern} from '../src/lib/crystal-palace/foundry/pattern.js';
import {foundryView} from '../src/lib/crystal-palace/foundry/layout.js';

function fixture(){
  const s=createBench();
  const stations={'05-02':new Group(),'05-07':new Group()};
  const slots={},screens={},targets=[];
  const target=(m,parent,x,y,z,id)=>{
    m.position.set(x,y,z);parent.add(m);targets.push({m,id});return m;
  };
  const update=inspect({stations,
    slot(parent,id,label,x,y,z){
      const anchor=slots[id]=new Group();
      parent.add(anchor);anchor.position.set(x,y,z);
      target(new Mesh(new BoxGeometry(.10,.017,.10)),anchor,0,.009,0,id);
      return anchor;
    },
    control(parent,id,label,x,y,z,w,h,d){
      return target(new Mesh(new BoxGeometry(w,h,d)),parent,x,y,z,id);
    },
    screen(parent,label,x,y,z,w,h){
      target(new Mesh(new PlaneGeometry(w,h)),parent,x,y,z,label);
      const words=[];
      const c=new Proxy({fillText:t=>words.push(t)},{get:(o,k)=>o[k]??(()=>{})});
      return {getContext:()=>c,refresh(){screens[label]=words.splice(0);}};
    }
  });
  function put(id,slot,pattern={}){
    Object.assign(s.wafers[id],{rev:1,stage:'finished',nm:200,pattern:makePattern(defaultDesign(),pattern)});
    s.locations[id]=slot;
  }
  function run(n=55,held=[]){
    for(let i=0;i<n;i++)update(s,held,1/72);
    for(const g of Object.values(stations))g.updateMatrixWorld(true);
  }
  function act(...names){
    for(const name of names)assert.ok(operate(s,name).ok,name);
  }
  return {s,act,put,run,slots,stations,targets,screens};
}
const world=m=>m.getWorldPosition(new Vector3());
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b);

test('optical movement, failed focus, signed displacement, saved data and empty-stage reset',()=>{
  const {s,act,put,run,slots,screens,stations}=fixture();
  const stage=slots['05-02'];
  put('a','05-02',{dx:18,dy:-12});
  run(2);assert.ok(stage.userData.busy);
  run();near(world(stage).z,.077);assert.ok(!stage.userData.busy);
  act('focus','overlay','stage');run();
  near(world(stage).x,-.287);
  near(stations['05-02'].getObjectByName('Objective changer').rotation.y,Math.PI);
  assert.equal(operate(s,'measure').ok,false);
  assert.ok(operate(s,'focus',-1).ok);run();
  act('measure');run();
  const image=()=>screens['Optical profile'].join(' ');
  assert.match(image(),/ΔX\s+\+18 µm/);assert.match(image(),/ΔY\s+-12 µm/);
  assert.match(image(),/20.0 µm/);
  run(55,['a']);near(world(stage).z,.166);
  assert.doesNotMatch(image(),/20.0 µm/);
  assert.equal(s.wafers.a.optical.dx,18);
});

test('probe tips meet all four physical landing centres and a lift opens only the live meter',()=>{
  const {s,act,put,run,slots,stations,screens}=fixture();
  const stage=slots['05-07'],parent=stations['05-07'];
  const plus=parent.getObjectByName('Probe HI · contact'),minus=parent.getObjectByName('Probe LO · contact');
  put('a','05-07');
  const live=()=>screens['Live DC probes'].join(' ');
  const report=()=>screens['Paired device report'].join(' ');
  run();act('leftTip','rightTip');run(3);
  assert.ok(stage.userData.busy);
  assert.ok(world(plus).y>world(stage).y+.02);
  assert.match(live(),/MOVING/);
  run();assert.equal(lift(s,'a').ok,false);
  assert.ok(!stage.userData.busy);
  assert.equal(operate(s,'leftPad').ok,false);
  function centres(z){
    for(const [tip,x] of [[plus,-.020],[minus,.020]]){
      const p=world(tip).sub(world(stage));
      near(p.x,x);near(p.y,.007);near(p.z,z);
    }
  }
  centres(-.006);
  act('sweep');run();
  const value=s.wafers.a.test.ohms.toFixed(2)+' Ω';
  assert.ok(live().includes(value));assert.ok(report().includes(value));
  act('leftTip');run();
  assert.ok(world(plus).y>world(minus).y+.02);
  assert.match(live(),/OPEN/);assert.ok(!live().includes(value));assert.ok(report().includes(value));
  act('leftPad','leftTip');run();
  assert.match(live(),/OPEN/);
  act('rightTip','rightPad','rightTip');run();
  centres(.006);
  act('sweep');run();
  assert.match(live(),/P3–P4/);assert.match(report(),/P3–P4/);
  act('leftTip','rightTip');run(2);near(world(stage).z,.024);
  run();near(world(stage).z,.143);assert.ok(lift(s,'a').ok);
});

test('matched optical and electrical results remain separated for a defective B wafer',()=>{
  const {s,act,put,run,screens}=fixture();
  for(const id of ['a','b']){
    put(id,'05-02',id==='b'?{fault:'open',dx:18,dy:-12}:{});
    act('measure');s.locations[id]='05-07';
    act('leftTip','rightTip','sweep');run();
    act('leftTip','rightTip');run();
    s.locations[id]=id==='a'?'nestA':'nestB';
  }
  run();
  const lines=screens['Paired device report'];
  assert.ok(lines.includes('+18  /  -12'));assert.ok(lines.includes('OPEN'));
  assert.ok(lines.includes(s.wafers.a.test.ohms.toFixed(2)+' Ω'));
  assert.equal(s.wafers.b.test.ma,0);
});

test('all control, display and carrier targets are distinct from sitting and standing viewpoints',()=>{
  const {act,put,run,targets,stations}=fixture();
  put('a','05-02');put('b','05-07');
  for(const engaged of [false,true]){
    if(engaged)act('leftTip','rightTip','overlay');
    run();
    for(const [id,g] of Object.entries(stations)){
      const group=targets.filter(({m})=>g.getObjectById(m.id));
      for(const h of [.26,.72]){
        const cam=new PerspectiveCamera(66,1.5,.03,3);
        const [x,z,a,b,c]=foundryView(id,[]);
        cam.position.set(x,h,z);cam.lookAt(a,b,c);cam.updateMatrixWorld(true);
        for(const {m,id:name} of group){
          const ndc=world(m).project(cam);
          assert.ok(Math.max(Math.abs(ndc.x),Math.abs(ndc.y))<.99,name);
          const ray=new Raycaster();ray.setFromCamera(ndc,cam);
          const first=ray.intersectObjects(group.map(t=>t.m),false)[0]?.object;
          assert.ok(first===m,name+' blocked at '+h+' m');
        }
      }
    }
  }
});

test('a blank gives a flat recorded I–V while a bridged circuit stays visibly flagged',()=>{
  const {s,act,run,put,screens}=fixture();
  s.locations.ref='05-07';act('leftTip','rightTip');run();
  act('sweep');run();
  const live=()=>screens['Live DC probes'].join(' ');
  assert.match(live(),/OPEN/);
  assert.match(live(),/SAVED/);
  assert.equal(s.wafers.ref.test.curve.length,7);
  assert.ok(s.wafers.ref.test.curve.every(p=>p.ma===0));
  act('leftTip','rightTip');run();s.locations.ref='nestR';
  put('a','05-07',{fault:'short'});act('leftTip','rightTip');run();
  assert.doesNotMatch(live(),/SHORT/);
  act('rightTip','rightPad','rightTip');run();
  assert.match(live(),/SHORT/);
  act('sweep');run();
  assert.match(screens['Paired device report'].join(' '),/SHORT/);
});
