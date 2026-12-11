import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh,
  MeshStandardMaterial, Texture, Vector3 } from 'three';
import { createPalaceGlazing, isPalaceGlazing, glazingVertex, glazingFragment } from '../src/lib/crystal-palace/palace-glazing.js';

const sky = () => ({
  zenith: {value:new Color(0x598cc0)}, horizon:{value:new Color(0xd1e3e6)},
  sunDirection:{value:new Vector3(1,1,0).normalize()}, cloud:{value:0}, flash:{value:0},
});
function material(name, opacity=.093) {
  return new MeshStandardMaterial({name,transparent:true,opacity});
}

test('only the exported architectural glazing is replaced', () => {
  for (const name of ['Near / Window / Glass','Far / Door / Glass','Fixed / Crown / Glass',
    'Ground & lab • glass','Glass | narrow reeded clerestory',
    'Enclosure | low-iron partition glass','Glass | low-iron curved roof lights']) {
    assert.ok(isPalaceGlazing(material(name)),name);
  }
  for (const name of ['Enclosure | dark glazing gaskets','Equipment glass','Near / Window / Joinery']) {
    assert.equal(isPalaceGlazing(material(name)),false,name);
  }
  assert.equal(isPalaceGlazing(new MeshStandardMaterial({name:'Near / Window / Glass'})),false);
});

test('reuses one lightweight material per source, keeps LOD names, geometry and instance transforms', () => {
  const env=sky(), glazing=createPalaceGlazing(env), root=new Group();
  const source=material('Far / Window / Glass'), solid=new MeshStandardMaterial({name:'Joinery'});
  const geo=new BoxGeometry(1,1,.01);
  const a=new InstancedMesh(geo,source,2), b=new Mesh(geo,[solid,source]);
  a.setMatrixAt(1,new Matrix4().makeRotationY(1.2));
  const before=a.instanceMatrix.array.slice();
  root.add(a,b);
  glazing.prepare(root);
  const m=a.material;
  assert.ok(m.isShaderMaterial);
  assert.equal(b.material[1],m);
  assert.equal(b.material[0],solid);
  assert.equal(a.geometry,geo);
  assert.deepEqual(a.instanceMatrix.array,before);
  assert.equal(a.count,2);
  assert.equal(m.name,source.name);
  assert.equal(m.side,DoubleSide);
  assert.ok(m.transparent && m.depthTest && !m.depthWrite && m.forceSinglePass && m.fog);
  assert.ok(!a.castShadow && !a.receiveShadow);
  assert.equal(m.uniforms.baseAlpha.value,.155);
  assert.equal(m.uniforms.zenith,env.zenith);
  glazing.setDaylight(.2);
  assert.equal(m.uniforms.daylight.value,.2);
  const map=new Texture();
  glazing.setReflectionMap(map);
  assert.equal(m.uniforms.hallReflection.value,map);
  assert.equal(m.uniforms.hasHallReflection.value,1);
  glazing.prepare(root);
  assert.equal(a.material,m);
  assert.match(glazingVertex,/USE_INSTANCING/);
  assert.match(glazingFragment,/reflect\(-v,n\)/);
  assert.match(glazingFragment,/0\.50\*fresnel/);
  assert.match(glazingFragment,/grazing\*grazing;/);
  assert.match(glazingFragment,/pow\(solar,72\.0\)/);
  assert.match(glazingFragment,/pow\(lunar,64\.0\)/);
  assert.match(glazingFragment,/0\.0,0\.68\)/);
  assert.equal((glazingFragment.match(/texture2D\(/g)||[]).length,1);
  assert.doesNotMatch(glazingFragment,/transmission|shadowmap/);
});

test('exterior glazing gets the stronger reflection blend while interior partitions remain clear', () => {
  const glazing=createPalaceGlazing(sky()), root=new Group(), geo=new BoxGeometry(1,1,.01);
  const exterior=new Mesh(geo,material('Near / Window / Glass',.093));
  const partition=new Mesh(geo,material('Enclosure | low-iron partition glass',.093));
  const roof=new Mesh(geo,material('Near / Dome / Glass',.50));
  root.add(exterior,partition,roof);
  glazing.prepare(root);
  assert.equal(exterior.material.uniforms.baseAlpha.value,.155);
  assert.equal(partition.material.uniforms.baseAlpha.value,.12);
  assert.equal(roof.material.uniforms.baseAlpha.value,.21);
  for(const mesh of [exterior,partition,roof]){
    assert.ok(mesh.material.transparent && !mesh.material.depthWrite && mesh.material.forceSinglePass);
    assert.ok(!mesh.castShadow);
  }
});
