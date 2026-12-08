import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {groundLightweightNorthTrunk} from '../src/lib/crystal-palace/exterior-legacy-trunk.js';
import {indexExteriorSurfaces} from '../src/lib/crystal-palace/exterior-terrain.js';

const file=path=>readFile(new URL('../'+path,import.meta.url));
async function forest(detailed){
  const bytes=detailed?Buffer.concat(await Promise.all([1,2,3,4,5,6,7].map(i=>file('payloads/crystal-palace-forest/forest-detail-part-0'+i+'.bin')))):
    await file('public/models/crystal-palace-vr/forest.glb');
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'geometry-only-tree-test',loadTexture:async()=>new Texture()}));
  const result=(await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;
  result.updateMatrixWorld(true);
  return result;
}
test('precise lightweight card repair follows the released slope and preserves every other tree',async()=>{
  const f=await forest(false), sampleGround=indexExteriorSurfaces(f).sampleGround;
  const tree=f.getObjectByName('mesh_6'), geo=tree.geometry;
  const before=geo.getAttribute('position'), uv=geo.getAttribute('uv'), index=geo.getIndex();
  const otherMeshes=[];
  f.traverse(m=>{if(m.isMesh&&m!==tree)otherMeshes.push([m,m.geometry,m.visible,m.material,m.geometry.getAttribute('position')]);});
  const oldMaterial=tree.material;
  assert.equal(groundLightweightNorthTrunk(f,{sampleGround:()=>null}),false,'no fabricated ground when the terrain is missing');
  assert.strictEqual(geo.getAttribute('position'),before);
  const was=(i)=>new Vector3().fromBufferAttribute(before,i).applyMatrix4(tree.matrixWorld);
  assert.ok(was(84).clone().lerp(was(85),.4).y - sampleGround(2.62,-26.54)>1.2,'original lip hovered in its midpoint');
  assert.equal(groundLightweightNorthTrunk(f,{sampleGround}),true);
  const after=geo.getAttribute('position'), newUv=geo.getAttribute('uv'), newIndex=geo.getIndex();
  assert.equal(groundLightweightNorthTrunk(f,{sampleGround}),false,'repeat must not duplicate any geometry');
  assert.strictEqual(geo.getAttribute('position'),after);
  assert.notStrictEqual(tree.material,oldMaterial);
  assert.strictEqual(tree.material.map,oldMaterial.map);
  assert.strictEqual(tree.material.color,oldMaterial.color,'existing day/night tint continues to drive the repaired card');
  assert.equal(tree.material.vertexColors,true);
  assert.equal(oldMaterial.vertexColors,false);
  assert.strictEqual(tree.geometry,geo);
  assert.ok(newIndex.count>index.count&&newIndex.count<index.count+3300);
  for(let i=0;i<before.count;i++){
    assert.equal(before.getX(i),after.getX(i));
    assert.equal(before.getY(i),after.getY(i));
    assert.equal(before.getZ(i),after.getZ(i));
    assert.ok(Math.abs(uv.getX(i)-newUv.getX(i))<1e-8);
    assert.ok(Math.abs(uv.getY(i)-newUv.getY(i))<1e-8);
  }
  const unchanged=Array.from(index.array).filter((_,i)=>i<120||i>=132);
  assert.deepEqual(Array.from(newIndex.array).slice(0,unchanged.length),unchanged);
  assert.ok(!newIndex.array.includes(80)&&!newIndex.array.includes(81)&&!newIndex.array.includes(84)&&!newIndex.array.includes(85),
    'the old flat underside is not rendered on top of the repair');
  const pigment=geo.getAttribute('color');
  for(let k=0;k<before.count;k++){
    assert.equal(pigment.getX(k),1);assert.equal(pigment.getY(k),1);assert.equal(pigment.getZ(k),1);
  }
  let samples=0, travel=0;
  const v=i=>new Vector3().fromBufferAttribute(after,i).applyMatrix4(tree.matrixWorld);
  for(let k=unchanged.length;k<newIndex.count;k+=3) {
    const a=newIndex.getX(k),b=newIndex.getX(k+1);
    // A segment's newly lowered bottom still has its original two UVs at the
    // atlas foot. Probe the whole line, not just the newly buried vertices.
    if(Math.abs(newUv.getY(a)-uv.getY(80))>1e-8||Math.abs(newUv.getY(b)-uv.getY(80))>1e-8)continue;
    travel+=v(a).distanceTo(v(b));
    assert.ok(pigment.getX(a)<.35&&pigment.getY(b)<.25,'only the atlas foot has bark pigmentation');
    for(let i=0;i<13;i++){
      const p=v(a).lerp(v(b),i/12);
      assert.ok(p.y<=sampleGround(p.x,p.z)-.40,'legacy alpha edge stays under the actual terrace');
      samples++;
    }
  }
  assert.ok(samples>1000);
  const priorTravel=was(80).distanceTo(was(81))+was(84).distanceTo(was(85));
  assert.ok(travel<.62*priorTravel,'the root does not continue down the whole former card bottom');
  for(const [m,g,visible,mat,attr] of otherMeshes){
    assert.strictEqual(m.geometry,g);
    assert.strictEqual(m.visible,visible);
    assert.strictEqual(m.material,mat);
    assert.strictEqual(g.getAttribute('position'),attr);
  }
});

test('version pin and tier leave the detailed forest and an alternate mesh alone',async()=>{
  const d=await forest(true), before=[];
  d.traverse(m=>{if(m.isMesh)before.push([m,m.geometry,m.geometry.getAttribute('position')]);});
  assert.ok(before.length>0);
  assert.equal(groundLightweightNorthTrunk(d,{detailed:true,sampleGround:()=>{throw Error('must not sample');}}),false);
  assert.equal(groundLightweightNorthTrunk(d,{sampleGround:()=>{throw Error('must not sample');}}),false,'the detailed asset cannot accidentally match the lightweight patch');
  for(const [m,g,attr] of before){assert.strictEqual(m.geometry,g);assert.strictEqual(g.getAttribute('position'),attr);}
  const f=await forest(false), tree=f.getObjectByName('mesh_6');
  tree.position.x+=.2;tree.updateMatrix();
  assert.equal(groundLightweightNorthTrunk(f,{sampleGround:()=>{throw Error('must not sample');}}),false,'looks like the baked tree but migrated');
});
