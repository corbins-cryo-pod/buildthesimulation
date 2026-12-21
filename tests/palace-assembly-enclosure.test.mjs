import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3,PerspectiveCamera,Raycaster,Mesh,BoxGeometry,MeshBasicMaterial} from 'three';
import {enclosure} from '../src/lib/crystal-palace/assembly/enclosure.js';
import {assemblyView} from '../src/lib/crystal-palace/assembly/layout.js';
import {consumed,initAssembly,operate,lift,place,tick} from '../src/lib/crystal-palace/assembly/state.js';
import footprints from '../public/models/crystal-palace-vr/equipment-footprints.json' with {type:'json'};

const ids=['08-07','08-08','08-09','08-10','08-11','08-12'];
const point=node=>node.getWorldPosition(new Vector3());
const near=(v,w)=>assert.ok(Math.abs(v-w)<1e-6,v+' differs from '+w);
function fixture(){
  const state=initAssembly({locations:{},history:[],wafers:{}});
  const stations=Object.fromEntries(ids.map(id=>[id,new Group()]));
  const controls={},slots={},screens={},text={},pull={};
  function add(parent,x,y,z,node=new Group()){
    parent.add(node);node.position.set(x,y,z);return node;
  }
  function owner(node){
    while(node.parent)node=node.parent;
    return ids.find(id=>stations[id]===node);
  }
  const update=enclosure({
    stations,travel:id=>pull[id]||0,
    slot(p,id,label,...xyz){
      assert.ok(!slots[id],id);
      return slots[id]=add(p,...xyz);
    },
    control(p,id,label,x,y,z,w,h,d,mode='button'){
      assert.ok(!controls[id],id);
      const target=add(p,x,y,z,new Mesh(new BoxGeometry(w,h,d),new MeshBasicMaterial()));
      target.userData.mode=mode;
      return controls[id]=target;
    },
    screen(p,title,x,y,z){
      const id=owner(p),lines=[];
      screens[id]=add(p,x,y,z);
      const ctx={fillRect(){},fillText(t){lines.push(t);}};
      return {getContext:()=>ctx,refresh(){text[id]=lines.splice(0);}};
    }
  });
  function step(dt=1,held=[]){
    update(state,held,dt);
    for(const station of Object.values(stations))station.updateMatrixWorld(true);
  }
  function action(id,dir=1){
    assert.ok(controls[id],id);
    assert.ok(operate(state,id,dir,[]).ok,id);step();
  }
  function load(item,slot){
    assert.ok(slots[slot],slot);
    assert.ok(place(state,item,slot).ok,item+' at '+slot);step();
  }
  function cycle(id){
    action('run:'+id);tick(state,2);step();
  }
  step();
  return {state,a:state.assembly,stations,controls,slots,screens,text,pull,owner,step,action,load,cycle};
}

test('six enclosure fixtures have distinct targets accessible at seated and standing eye heights',()=>{
  const {stations,controls,slots,screens,owner,action}=fixture();
  assert.deepEqual(Object.keys(slots).sort(),[...ids,'lidPark','cap','stock','mount'].sort());
  for(const id of ids){
    const handles=Object.values(controls).filter(v=>owner(v)===id);
    const sockets=Object.values(slots).filter(v=>owner(v)===id);
    assert.ok(controls['run:'+id]&&controls['abort:'+id]&&screens[id]);
    const gate=controls['door:'+id];
    if(gate)assert.equal(gate.userData.mode,'lever');
    const row=ids.indexOf(id)<2?footprints.stations[id]:[0,0,.31,.23,0,1.64,.9];
    const [x,z,tx,ty,tz]=assemblyView(id,row);
    const camera=new PerspectiveCamera(66,1,.02,20);
    for(const open of gate?[true,false]:[true]){
      if(!open)action('door:'+id);
      for(const y of [1.16,1.62]){
        camera.position.set(x,y-row[6],z);camera.lookAt(tx,ty,tz);camera.updateMatrixWorld();
        for(const node of [...handles,screens[id],...open?sockets:[]]){
          const pt=point(node).project(camera);
          assert.ok(pt.z>0&&pt.z<1&&Math.max(Math.abs(pt.x),Math.abs(pt.y))<1,id+' '+pt.toArray());
          const ray=new Raycaster();
          ray.setFromCamera(pt,camera);
          const hit=ray.intersectObjects(handles,false)[0];
          assert.ok(handles.includes(node)?hit?.object===node:!hit,id+' controls overlap');
        }
      }
    }
    stations[id].traverse(node=>{
      if(!node.isMesh)return;
      node.geometry.computeBoundingSphere();
      assert.ok(Number.isFinite(node.geometry.boundingSphere.radius));
    });
  }
});

test('activation, welded lid transfer and rework preserve one carrier and one lid',()=>{
  const {state,a,slots,step,action,load,cycle,pull,text}=fixture();
  a.attached=true;
  load('pkg','08-07');cycle('08-07');assert.ok(a.activated);
  const id='08-08';
  load('pkg',id);load('lid','cap');
  assert.ok(!operate(state,'run:'+id,1,[]).ok);
  const open=point(slots.cap);
  assert.ok(point(slots[id]).x-open.x>.12);
  pull['door:'+id]=.5;step();
  assert.ok(slots[id].userData.busy&&slots.cap.userData.busy);
  pull['door:'+id]=0;action('door:'+id);
  assert.ok(!slots[id].userData.busy&&!slots.cap.userData.busy);
  const cap=point(slots.cap),pkg=point(slots[id]);
  near(cap.x,pkg.x);near(cap.y,pkg.y+.010);near(cap.z,pkg.z);
  assert.ok(pkg.z<open.z&&!lift(state,'lid').ok);
  action('run:'+id);tick(state,.7);step();
  assert.ok(text[id].includes('WELDING'));
  action('abort:'+id);assert.ok(!a.sealed);
  cycle(id);assert.ok(a.sealed&&consumed(state,'lid'));
  action('door:'+id);action('unseal:'+id);
  assert.ok(!consumed(state,'lid')&&lift(state,'lid').ok);
  near(point(slots.cap).distanceTo(open),0);
});

test('the moving sniffer reports only sampled edges and resets its readings after a repair',()=>{
  const {state,a,slots,stations,text,load,action,cycle,step}=fixture();
  const weld='08-08',id='08-09';
  a.attached=true;load('pkg',weld);load('lid','cap');
  action('fault:'+weld);action('fault:'+weld);
  action('door:'+weld);cycle(weld);action('door:'+weld);
  load('pkg',id);
  const arm=stations[id].getObjectByName('Sniffer witness');
  for(const [i,side] of ['N','E','S','W'].entries()){
    assert.ok(!text[id].join(' ').includes('1.0e-'));
    const pos=point(arm).sub(point(slots[id]));
    near(pos.x,Math.sin(i*Math.PI/2)*.047*(i%2?1.21:1));
    near(pos.z,-Math.cos(i*Math.PI/2)*.047);
    cycle(id);
    assert.ok(text[id].some(t=>t.includes((i===1?'LEAK':'PASS')+'  /  '+side)));
    assert.ok(text[id].includes(i===1?'1.0e-6':'1.0e-10'));
    assert.ok(operate(state,'side:'+id,1,[]).ok);
    step(.016);assert.ok(slots[id].userData.busy);
    step();assert.ok(!slots[id].userData.busy);
  }
  assert.ok(a.checks[1].failed&&a.checks.length===4);
  load('pkg',weld);action('door:'+weld);cycle(weld);action('door:'+weld);
  load('pkg',id);
  assert.ok(!a.checks.length&&!a.leak&&!text[id].includes('1.0e-6'));
  action('side:'+id);cycle(id);assert.ok(!a.leak.failed);
  load('pkg','08-10');cycle('08-10');assert.ok(a.coated);
});

test('PCB milling and package placement retract on abort and hand off at the board surface',()=>{
  const {state,a,stations,slots,text,step,action,load,cycle}=fixture();
  const mill='08-11',id='08-12';
  a.attached=a.sealed=true;
  assert.ok(!place(state,'board',id).ok);
  load('board',mill);action('door:'+mill);action('run:'+mill);
  tick(state,.8);step();
  const trace=stations[mill].getObjectByName('Trace 1');
  assert.ok(trace.visible&&slots[mill].userData.busy);
  action('abort:'+mill);assert.ok(!trace.visible&&!a.routed);
  cycle(mill);action('door:'+mill);
  load('board',id);load('pkg','mount');
  action('turn:'+id);action('x:'+id);action('y:'+id);
  assert.ok(!operate(state,'run:'+id,1,[]).ok&&text[id].includes('OFFSET'));
  action('zero:'+id);
  const start=point(slots.mount),board=point(slots[id]);
  action('run:'+id);tick(state,1);step();
  assert.ok(point(slots.mount).x>start.x&&point(slots.mount).y>board.y+.05);
  action('abort:'+id);near(point(slots.mount).distanceTo(start),0);
  action('run:'+id);tick(state,1.7);step();
  near(point(slots.mount).distanceTo(board.clone().add(new Vector3(0,.005,0))),0);
  tick(state,.3);step();
  assert.ok(a.mounted&&consumed(state,'pkg')&&lift(state,'board').ok);
  action('remove:'+id);
  assert.ok(!a.mounted&&lift(state,'pkg').ok);
  near(point(slots.mount).distanceTo(start),0);
});
