import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {BoxGeometry, Group, Mesh, MeshStandardMaterial, ShaderLib, Texture, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createRefinedExterior} from '../src/lib/crystal-palace/exterior-scene.js';
import {crownAnchors} from '../src/lib/crystal-palace/exterior-crowns.js';
import {finishCrownMargins} from '../src/lib/crystal-palace/exterior-crowns-leaves.js';
import {admitsExteriorVolume} from '../src/lib/crystal-palace/exterior-sightlines.js';

test('only real bark over measured soil can host pendant foliage',()=>{
  const forest = new Group();
  const mesh = new Mesh(new BoxGeometry(),new MeshStandardMaterial({name:'Weathered banyan cortex and fluted bark'}));
  mesh.position.set(26,10,-7);
  forest.add(mesh);
  assert.equal(crownAnchors(forest,()=>null).length,0);
  assert.equal(crownAnchors(forest,()=>9).length,0);
  assert.equal(crownAnchors(forest,()=>0).length,1);
  mesh.visible=false;
  assert.equal(crownAnchors(forest,()=>0).length,0);
});

test('detailed forest adds bounded growth on host bark, shading only isolated blade pairs',async()=>{
  const part=i=>readFile(new URL('../payloads/crystal-palace-forest/forest-detail-part-0'+i+'.bin',import.meta.url));
  const bytes=Buffer.concat(await Promise.all([1,2,3,4,5,6,7].map(part)));
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'geometry-only',loadTexture:async()=>new Texture()}));
  const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const {group,samplePlantableGround}=createRefinedExterior(scene,{detailed:true,walking:true,
    report:(name,error)=>assert.fail(name+' '+error)});
  const twigs=group.getObjectByName('Canopy forks | leaf sprays and pendant climbers');
  const hosts=crownAnchors(scene,samplePlantableGround);
  assert.ok(hosts.length>=20 && hosts.length<=32);
  assert.deepEqual(hosts.map(h=>h.p.toArray()),twigs.userData.hosts);
  for(const {p} of hosts) {
    assert.ok(admitsExteriorVolume(p.x,p.y-3.5,p.z,4.1,6.5));
    assert.ok(p.y>=samplePlantableGround(p.x,p.z)+4.4);
  }
  assert.equal(twigs.castShadow,false);
  assert.equal(twigs.geometry.userData.leafCoordinates,true);
  assert.ok(twigs.geometry.index.count/3<8100);
  const positions=twigs.geometry.attributes.position, point=new Vector3();
  for(let i=0;i<positions.count;i++) {
    point.fromBufferAttribute(positions,i);
    assert.ok(point.y>3.15 && Math.hypot(point.x,point.z)>16.5);
  }
  finishCrownMargins(scene);
  let pairs=0, payload=0;
  scene.traverse(m=>{
    const corners=m.geometry?.attributes.crownCorner;
    if (!corners) return;
    assert.equal(m.material.name,'Authored botanical pigments and ground litter');
    assert.equal(corners.array.byteLength,m.geometry.attributes.position.count);
    payload+=corners.array.byteLength;
    const indices=m.geometry.index.array;
    for (let i=0;i<indices.length;i+=3) {
      const a=corners.getX(indices[i]), b=corners.getX(indices[i+1]), c=corners.getX(indices[i+2]);
      if (!a && !b && !c) continue;
      assert.ok(a===1 && b===2 && c===3);
      assert.equal(indices[i+3],indices[i]);
      assert.equal(indices[i+4],indices[i+2]);
      assert.equal(corners.getX(indices[i+5]),4);
      pairs++; i+=3;
    }
    const shader={...ShaderLib.standard};
    m.material.onBeforeCompile(shader);
    assert.equal(shader.vertexShader.split('attribute float crownCorner;').length,2);
    assert.match(shader.fragmentShader,/crownDetail/);
    assert.match(shader.fragmentShader,/leafTransmission/);
  });
  assert.ok(pairs>95000 && payload<1250000);
});
