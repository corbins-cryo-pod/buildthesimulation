import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,PerspectiveCamera,Raycaster,Vector3} from 'three';
import {build} from '../src/lib/crystal-palace/imaging/volume-scene.js';
import {ids,initial,recipe,consoleId} from '../src/lib/crystal-palace/imaging/volume.js';
import {specimen} from '../src/lib/crystal-palace/imaging/specimen.js';

test('Two eye heights can reach every volume latch, socket, display and axis in the actual scene graph',()=>{
  const stations=Object.fromEntries(ids.map(id=>[id,new Group()]));
  const slots={},targets=[],material=new MeshBasicMaterial(),travel={};
  const add=(p,name,x,y,z,w,h,d)=>{
    const mesh=new Mesh(new BoxGeometry(w,h,d),material);
    mesh.position.set(x,y,z);mesh.name=name;p.add(mesh);targets.push(mesh);return mesh;
  };
  const update=build({
    stations,travel:id=>travel[id]??0,
    slot(p,id,label,x,y,z){
      const anchor=new Group();anchor.position.set(x,y,z);p.add(anchor);slots[id]=anchor;
      add(anchor,id,0,.014,0,.122,.048,.122);return anchor;
    },
    control(p,id,label,x,y,z,w,h,d){return add(p,id,x,y,z,w,h,d);},
    screen(p,label,x,y,z,w,h){
      add(p,label,x,y,z,w,h,.001);
      const ctx={fillRect(){},fillText(){}};
      return {getContext:()=>ctx,refresh(){}};
    }
  });
  const s={lab:{volume:initial()},locations:{}};
  function step(dt=1){
    update(s,[],dt);
    for(const p of Object.values(stations))p.updateMatrixWorld(true);
  }
  step();
  const ray=new Raycaster(),camera=new PerspectiveCamera(66,1,.01,10),vec=new Vector3();
  function check(id){
    const all=targets.filter(node=>stations[id].getObjectById(node.id));
    assert.ok(all.length>=7);
    for(const height of [1.16,1.62])for(const eye of [-.033,.033]){
      camera.position.set(eye,height-.9,1.02);camera.lookAt(0,.26,.11);camera.updateMatrixWorld(true);
      for(const q of all){
        q.getWorldPosition(vec).project(camera);
        assert.ok(vec.z<1&&Math.max(Math.abs(vec.x),Math.abs(vec.y))<1,q.name);
        ray.setFromCamera(vec,camera);
        const hit=ray.intersectObjects(all,false)[0];
        assert.equal(hit?.object.name,q.name,id+' · '+height+' m');
      }
    }
  }
  for(const id of ids)check(id);
  for(const id of ids.slice(0,-1)){
    const slot=slots['img-'+id],start=slot.getWorldPosition(vec).z;
    const key='volume:'+id+':lock';
    travel[key]=.6;step(.1);
    assert.ok(slot.userData.busy);
    assert.ok(slot.getWorldPosition(vec).z<start);
    travel[key]=0;
    s.lab.volume.stations[id].locked=true;step();
    assert.ok(!slot.userData.busy);
    check(id);
    s.lab.volume.stations[id].locked=false;step();
    assert.equal(slot.getWorldPosition(vec).z,start);
  }
  const q=s.lab.volume,ref=specimen(s,'img-ref'),id='13-02';
  const v=recipe(id,ref,q.stations[id]);
  q.stack={n:1,volume:v,sample:ref};
  step();
  const p=stations[consoleId],points=p.getObjectByName('Acquired voxels'),layer=p.getObjectByName('Selected plane');
  const total=points.geometry.drawRange.count,y=layer.position.y;
  assert.ok(total>0);
  assert.equal(p.getObjectByName('Absent plane · no data').visible,false);
  q.stack={n:2,volume:{...v,missing:9},sample:ref};q.cursor.index=9;step();
  assert.ok(points.geometry.drawRange.count<total);
  const lost=p.getObjectByName('Absent plane · no data');
  assert.equal(lost.visible,true);assert.equal(lost.position.y,layer.position.y);
  assert.ok(layer.position.y>y);
  const a=layer.parent.rotation.y;
  q.cursor.angle++;step();
  assert.ok(layer.parent.rotation.y>a);
});
