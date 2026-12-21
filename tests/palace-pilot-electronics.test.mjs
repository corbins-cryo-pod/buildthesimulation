import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,BoxGeometry,CylinderGeometry,Mesh,PerspectiveCamera,Raycaster,Vector3} from 'three';
import {electronics,plug} from '../src/lib/crystal-palace/pilot/electronics.js';
import {createSignal,seatSignal,signalAction,stepSignal} from '../src/lib/crystal-palace/pilot/signal.js';

function exercise(){
  const stations=Object.fromEntries(['09-05','09-06','16-13'].map(id=>[id,new Group()]));
  const s=createSignal(),slots={},surfaces=[],displays={};
  const update=electronics({
    stations,
    control(p,id,label,x,y,z,w,h,d){
      const mesh=new Mesh(new BoxGeometry(w,h,d));
      mesh.position.set(x,y,z);p.add(mesh);surfaces.push({mesh,id});return mesh;
    },
    slot(p,id,label,x,y,z){
      const anchor=slots[id]=new Group();
      anchor.position.set(x,y,z);p.add(anchor);
      const mesh=new Mesh(new CylinderGeometry(.015,.015,.03,24));
      mesh.rotation.x=Math.PI/2;mesh.position.z=.013;anchor.add(mesh);
      surfaces.push({mesh,id});return anchor;
    },
    screen(p,label,x,y,z,w,h,rx){
      const mesh=new Mesh(new BoxGeometry(w,h,.001));
      mesh.position.set(x,y,z);mesh.rotation.x=rx;p.add(mesh);surfaces.push({mesh,id:label});
      const lines=[],words=[];
      const c=new Proxy({
        lineTo:(x,y)=>lines.push([x,y]),
        fillText:v=>words.push(v)
      },{get:(o,k)=>o[k]??(()=>{})});
      return {refresh(){
        displays[label]={lines:lines.splice(0),words:words.splice(0)};
      },getContext:()=>c};
    }
  });
  function run(held=[],n=1){
    for(let i=0;i<n;i++){stepSignal(s,1/72);update(s,held,1/72);}
    for(const g of Object.values(stations))g.updateMatrixWorld(true);
  }
  run();
  return {s,slots,run,stations,surfaces,displays};
}

test('both live screens recover two periods and two vertical divisions, then reflect a matched load and a lifted end',()=>{
  const {s,run,displays}=exercise();
  assert.equal(seatSignal(s,'plugA','out1').ok,true);
  assert.equal(seatSignal(s,'plugB','ch1').ok,true);
  assert.equal(signalAction(s,'output').ok,true);
  run();
  const span=label=>{
    // Source trace of 501 consecutive samples across 10 x 8 divisions.
    const p=displays[label].lines;
    const i=p.findIndex(([x],n)=>x===18&&Math.abs(p[n+1]?.[0]-18-395/500)<1e-6);
    assert.ok(i>=0);
    const samples=p.slice(i,i+501).map(([,y])=>(226-y)/(316/8));
    assert.ok(Math.abs(samples[0])<1e-6);
    assert.ok(samples[62]>0&&samples[187]<0);
    assert.ok(Math.abs(samples[250])<1e-6);
    for(let j=0;j<=250;j++)assert.ok(Math.abs(samples[j]-samples[j+250])<1e-6);
    assert.ok(Math.abs(samples[500])<1e-6);
    return Math.max(...samples)-Math.min(...samples);
  };
  for(const label of ['GENERATOR','OSCILLOSCOPE']){
    assert.ok(displays[label].words.includes('1 kHz'));
    assert.ok(Math.abs(span(label)-2)<.001);
  }
  signalAction(s,'load');run();
  assert.ok(Math.abs(span('OSCILLOSCOPE')-1)<.001);
  const last=displays.GENERATOR;run([],16);
  assert.equal(displays.GENERATOR,last);
  run(['plugA']);
  for(const panel of Object.values(displays))assert.ok(panel.words.includes('UNPATCHED'));
  assert.ok(displays.OSCILLOSCOPE.lines.length<501);
});

test('detented source dial and bayonet locking collar follow real control state',()=>{
  const {stations,s,slots,run}=exercise();
  const dial=stations['09-06'].getObjectByName('Frequency');
  const before=dial.rotation.z;
  signalAction(s,'hz',1);run([],30);
  assert.ok(dial.rotation.z<before);
  const a=plug('plugA'),collar=a.group.getObjectByName('Bayonet locking collar');
  slots.out1.add(a.group);seatSignal(s,'plugA','out1');
  a.update(s,false,.5);
  assert.ok(Math.abs(collar.rotation.z+Math.PI/2)<.001);
  a.update(s,true,.5);assert.ok(Math.abs(collar.rotation.z)<.001);
});

test('every electronics dial, jack and display has its own accessible projected target',()=>{
  const {stations,surfaces}=exercise();
  const ray=new Raycaster();
  for(const h of [.38,.72]){
    for(const [id,z,aim,depth] of [['16-13',.71,.265,.08],['09-06',.77,.269,.14],['09-05',.84,.284,.20]]){
      const camera=new PerspectiveCamera(66,1.5,.03,4);
      camera.position.set(0,h,z);camera.lookAt(0,aim,depth);camera.updateMatrixWorld();
      const targets=surfaces.filter(t=>stations[id].getObjectById(t.mesh.id));
      assert.ok(targets.length);
      for(const t of targets){
        const p=t.mesh.getWorldPosition(new Vector3()).project(camera);
        assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1,t.id);
        ray.setFromCamera(p,camera);
        const hit=ray.intersectObjects(targets.map(t=>t.mesh),false)[0];
        assert.equal(hit?.object.id,t.mesh.id,t.id);
      }
    }
  }
});
