import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {lines,resolve,solidSpec} from '../public/simulations/foundry/probe-catalog.js';
import {artwork64D} from '../public/simulations/foundry/cleanroom-64d-artwork.js';
import {makeProbeSolid} from '../public/simulations/foundry/probe-solids.js';

function witness(id,i){
  const line=resolve(id);
  assert.equal(line.key,id);
  return makeProbeSolid(T,solidSpec(line,i??line.total));
}
test('Every Foundry witness fits the same physical carrier before and after each stop',()=>{
  for(const line of lines)for(let i=0;i<=line.total;i++){
    const group=makeProbeSolid(T,solidSpec(line,i));
    const b=new T.Box3().setFromObject(group),s=b.getSize(new T.Vector3()),m=b.getCenter(new T.Vector3());
    const label=line.key+' at '+i;
    assert.ok(s.x>0&&s.y>0&&s.z>0&&s.x<.143&&s.y<.075&&s.z<.095,label);
    assert.ok(Math.abs(b.min.y)<1e-6&&Math.hypot(m.x,m.z)<1e-6,label);
    assert.ok(group.userData.source&&group.userData.fidelity&&group.userData.limitations,label);
    if(!i)assert.equal(group.userData.features.physicalArticle,false,label);
    if(i===line.total)assert.notEqual(group.userData.fidelity,'design-only',label);
  }
});

test('All 64 extracted reticle positions hit the finished probe through real passivation windows',()=>{
  const article=witness('03'),part=article.children[0],ray=new T.Raycaster();
  const coat=part.getObjectByName('Passivation · translucent routing view');
  const faces=part.getObjectByName('64 site faces · 10 µm squares');
  const paths=part.getObjectByName('64 independent metal polygons · source layout');
  const hit=mesh=>ray.intersectObject(mesh,false).length>0;
  for(const [x,z] of artwork64D.sitesUm){
    ray.set(part.localToWorld(new T.Vector3(z,400,-x)),new T.Vector3(0,-1,0));
    assert.ok(hit(faces)&&hit(paths));
    assert.equal(hit(coat),false);
  }
  assert.equal(witness('03',3).getObjectByName(paths.name),undefined);
  assert.equal(witness('03',6).getObjectByName(faces.name),undefined);
  assert.ok(witness('03',7).getObjectByName(faces.name));
  assert.equal(part.getObjectByName('64 die-to-board wire loops').count,640);
});

test('Branch choices alter the physical witnesses and do not imply extra outputs',()=>{
  assert.equal(witness('05-28').userData.features.senseSiteCount,28);
  assert.equal(witness('07').userData.features.returnNetCount,2);
  assert.equal(witness('09-np2m').userData.features.channels,384);
  assert.equal(witness('11-16').getObjectByName('Platinum faces').count,16);
  assert.equal(witness('11-16').getObjectByName('32-position receiver').count,32);
  assert.equal(witness('12-open50').userData.features.enclosedLumenCount,0);
  assert.equal(witness('12-g100').userData.features.enclosedLumenCount,84);
  assert.equal(witness('12-g100').userData.features.installedWireCount,0);
  assert.equal(witness('12-counter84').userData.features.installedWireCount,8);
  assert.equal(witness('13-70').userData.features.centerDiameterUm,20);
  assert.equal(witness('13-280').userData.features.centerDiameterUm,80);
  assert.equal(witness('15-passive').getObjectByName('16 × 16 recording sites').count,256);
  assert.equal(witness('15-oect').getObjectByName('16 × 16 recording sites'),undefined);
  assert.equal(witness('17-clear').getObjectByName('Carbon path').count,4);
  assert.equal(witness('17-delft').getObjectByName('Carbon path').count,1);
});
