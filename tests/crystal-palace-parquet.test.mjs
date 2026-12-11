import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh,PlaneGeometry,MeshStandardMaterial,Texture} from 'three';
import {applyFloorLighting} from '../src/lib/crystal-palace/floor-lighting.js';
import {applyPalaceParquet} from '../src/lib/crystal-palace/palace-parquet.js';

test('parquet targets the interior walking materials and preserves contact lighting',()=>{
  const root=new Group(),texture=new Texture(),contact=new Texture();
  const names=['Oak parquet','Near / Gallery / Wood','Far / Gallery / Wood','Ground concrete','Near / Gallery / Soffit','Stair wood','Exterior parquet'];
  const mats=names.map(name=>new MeshStandardMaterial({name}));
  mats.forEach(m=>root.add(new Mesh(new PlaneGeometry(),m)));
  applyFloorLighting(root,contact);
  assert.equal(applyPalaceParquet(root,texture,0,9.4),3);
  for(let i=0;i<mats.length;i++){
    const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <color_fragment>\n#include <roughnessmap_fragment>\n#include <metalnessmap_fragment>'};
    mats[i].onBeforeCompile(shader,{});
    assert.equal(shader.uniforms.palaceParquet?.value,i<3?texture:undefined,names[i]);
    if(i<3){
      assert.equal(shader.uniforms.parquetLevel.value,i===0?0:9.4);
      assert.match(shader.vertexShader,/instanceMatrix\*parquetPosition/);
      assert.match(shader.fragmentShader,/parquetWalkingFace/);
    }
    if(i===0){
      assert.equal(shader.uniforms.floorContact.value,contact);
      assert.ok(shader.fragmentShader.indexOf('diffuseColor.rgb=parquetRGB')<shader.fragmentShader.indexOf('diffuseColor.rgb *= texture2D(floorContact'));
    }
  }
});
