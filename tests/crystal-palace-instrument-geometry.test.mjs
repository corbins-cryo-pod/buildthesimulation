import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry, CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Raycaster, Scene, Vector3} from 'three';
import {createInstrumentHost, createInstrumentMirror} from '../src/lib/crystal-palace/instrument-host.js';

function makeExhibit(id) {
  const frame={contentWindow:{performance}};
  const host=createInstrumentHost(frame,id);
  const renderer=host.renderer({canvas:{}});
  const scene=new Scene(),model=new Group();
  host.model(model);
  scene.add(model);
  renderer.setAnimationLoop(()=>renderer.render(scene));
  return {host,scene,model,mirror:createInstrumentMirror(host)};
}
function mesh(name,geometry,material) {
  const part=new Mesh(geometry,material);
  part.name=name;
  return part;
}

test('room keeps a machine base but omits studio tables, baked display mats and their bounds',()=>{
  const {host,scene,model,mirror}=makeExhibit('15-10');
  const base=mesh('cart_footprint_plinth',new BoxGeometry(2,1,1));
  const mat=mesh('nonfunctional_display_mat',new BoxGeometry(4,.01,4));
  mat.position.x=5;
  model.add(base,mat);
  scene.add(mesh('tabletop',new BoxGeometry(10,.05,8)),mesh('studio floor',new PlaneGeometry(25,25)));
  host.tick();mirror.sync();
  assert.deepEqual(mirror.group.children.map(n=>n.name),[base.name]);
  assert.deepEqual(mirror.modelBounds().getSize(new Vector3()).toArray(),[2,1,1]);
  mirror.dispose();
});

test('studio tablet cannot intercept hover or activation in front of a live physical display',()=>{
  const {host,scene,mirror}=makeExhibit('14-01');
  function screen(name,w,h,z) {
    const map=new CanvasTexture({width:w,height:h});
    const surface=mesh(name,new PlaneGeometry(1,1),new MeshBasicMaterial({map}));
    surface.position.z=z;
    return surface;
  }
  const lcd=screen('load indicator',500,420,0),tablet=screen('legacy menu',1200,470,.5);
  const tile=mesh('invisible native button',new PlaneGeometry(1,1));
  tile.position.z=.7;
  const studio=new Group();
  studio.add(lcd,tablet,tile);scene.add(studio);
  const ray=new Raycaster(new Vector3(0,0,1),new Vector3(0,0,-1));
  const operated=[];
  for(const hand of host.controllers)hand.addEventListener('select',()=>{
    const hit=host.hits(ray.intersectObjects(studio.children))[0];
    if(hit){const label=hit.object.name;host.command(['read'],'read');operated.push(label);}
  });
  host.tick();mirror.sync();
  assert.deepEqual(mirror.group.children.map(n=>n.name),[lcd.name]);
  for(const hand of [0,1]) {
    assert.match(host.input(ray.ray,hand,true).label,/load indicator/);
    host.input(ray.ray,hand,false);
  }
  assert.deepEqual(operated,[lcd.name,lcd.name]);
  lcd.position.x=2;host.tick();
  assert.equal(host.input(ray.ray,0,true),null);
  host.input(ray.ray,0,false);
  assert.equal(operated.length,2);
  mirror.dispose();
});
