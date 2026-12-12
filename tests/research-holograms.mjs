import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3, BoxGeometry, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Scene, Vector3} from 'three';
import {createPalaceHologram} from '../src/lib/crystal-palace/palace-hologram.js';
import {projectorHome,projectorView} from '../src/lib/crystal-palace/hologram-station.js';
import {createResearchProjection} from '../src/lib/crystal-palace/research-projection.js';
import {simulate} from '../src/lib/crystal-palace/research-model.js';

test('the working and pinned nerves share the projector, remain in view and release independently',async()=>{
  const scene=new Scene(),room=new Group(),part=new Mesh(new BoxGeometry(2,1,2),new MeshBasicMaterial());
  room.add(part);
  const disposed=[];
  const h=createPalaceHologram({scene,makeRoom:()=>({root:room,detachSharedMeshes(){}}),
    disposeModel:()=>{part.geometry.dispose();part.material.dispose();disposed.push('room');}});
  assert.ok(await h.show('room'));
  const map=h.selected;
  const a=createResearchProjection(simulate({}),{layer:'field'});
  const b=createResearchProjection(simulate({target:'A10'}),{layer:'field'});
  const working=h.addLive('nerve','Working',a,()=>disposed.push('working'));
  const reference=h.addLive('nerve-reference','Reference',b,()=>disposed.push('reference'));
  const mapPosition=map.root.position.clone();
  const center=h.focusLive(a,b);
  assert.equal(h.selected,working);
  assert.ok(center.distanceTo(projectorHome)<1e-6);
  assert.ok(h.projecting);
  assert.ok(mapPosition.equals(map.root.position));
  const bounds=o=>o.bounds.clone().applyMatrix4(o.root.matrixWorld);
  assert.ok(!bounds(working).intersectsBox(bounds(reference)));
  const camera=new PerspectiveCamera(66,1,.045,420);
  camera.position.set(0,1.62,projectorView.z);
  camera.rotation.x=projectorView.pitch;
  camera.updateMatrixWorld();
  for(const o of [working,reference]){
    const box=bounds(o);
    assert.ok(!box.intersectsBox(bounds(map)));
    for(const p of [box.max,box.min]){
      const clip=p.clone().project(camera);
      assert.ok(Math.abs(clip.x)<1 && Math.abs(clip.y)<1);
    }
    const dir=new Vector3().subVectors(o.root.position,camera.position).normalize();
    assert.equal(h.pick(new Raycaster(camera.position,dir,0,4)).item,o);
  }
  h.dismissLive(b);
  h.dismissLive(b);
  assert.deepEqual(disposed,['reference']);
  h.focusLive(a);
  assert.ok(h.root.position.equals(projectorHome));
  h.hide();
  assert.equal(h.selected,map);
  h.dispose();
  assert.deepEqual(disposed,['reference','working','room']);
  assert.equal(scene.children.length,0);
});
