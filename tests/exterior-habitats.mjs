import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createExteriorHabitats} from '../src/lib/crystal-palace/exterior-habitats.js';

const ground=(x,z)=>-.035*(x+z);
function makeHosts(){
  const group=new THREE.Group(),piece=new THREE.BoxGeometry(1.1,.25,.8);
  for(const [x,z] of [[20,6],[23,5],[20,10],[24,9]]) {
    const branch=new THREE.Mesh(piece,new THREE.MeshBasicMaterial({name:'Forest timber, lianas and moss'}));
    branch.position.set(x,ground(x,z)+2.5,z);group.add(branch);
  }
  return group;
}
test('ground gardens and epiphytes are bounded geometry, opaque, and static',()=>{
  const forest=makeHosts();
  const {children,userData}=createExteriorHabitats({forest,sampleGround:ground});
  assert.equal(children.length,3);assert.equal(userData.habitatStats.epiphytes,4);
  for(const c of children){
    assert.equal(c.castShadow,false);assert.equal(c.material.transparent,false);
    const pos=c.geometry.attributes.position, n=c.geometry.attributes.normal;
    for(let i=0;i<pos.count;i++){
      assert.ok(Math.hypot(pos.getX(i),pos.getZ(i))>17.65 && Math.abs(pos.getX(i))>2.15 && Math.abs(pos.getZ(i))>2.15);
      assert.ok(Number.isFinite(pos.getY(i))&&Number.isFinite(n.getZ(i)));
    }
  }
  for(const [x,y,z] of userData.epiphyteAnchors){
    // Top of original unscaled box, not an invented host axis.
    assert.ok(forest.children.some(m=>Math.abs(m.position.y+.125-y)<1e-6 && Math.abs(m.position.x-x)<=.55&&Math.abs(m.position.z-z)<=.4));
  }
  const stats=userData.habitatStats;assert.ok(stats.triangles<20000 && stats.ferns>0 && stats.begonias>0);
});
test('absent soil, wet soil or absent woody hosts do not seed floating or drowned plants',()=>{
  const forest=makeHosts();assert.equal(createExteriorHabitats({forest,sampleGround:()=>null}).children.length,0);
  assert.equal(createExteriorHabitats({forest,sampleGround:ground,sampleWater:()=>10}).children.length,0);
  // Epiphytes require actual supporting geometry; no substitute trunk is fabricated.
  assert.equal(createExteriorHabitats({sampleGround:ground}).userData.habitatStats.epiphytes,0);
});
test('tiers are repeatable, lower triangle cost in lightweight; resources release',()=>{
  const input={forest:makeHosts(),sampleGround:ground};
  const a=createExteriorHabitats(input),b=createExteriorHabitats(input),c=createExteriorHabitats({...input,detail:'lightweight'});
  assert.deepEqual(a.userData.epiphyteAnchors,b.userData.epiphyteAnchors);
  assert.deepEqual(a.children[0].geometry.attributes.position.array,b.children[0].geometry.attributes.position.array);
  assert.ok(c.userData.habitatStats.triangles<a.userData.habitatStats.triangles*.5);
  assert.equal(c.userData.habitatStats.epiphytes,2);
  let geo=0,materials=0;a.children.forEach(m=>m.geometry.addEventListener('dispose',()=>geo++));a.children[0].material.addEventListener('dispose',()=>materials++);
  a.userData.dispose();assert.equal(geo,3);assert.equal(materials,1);assert.equal(a.children.length,0);
});
