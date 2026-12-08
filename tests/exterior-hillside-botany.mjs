import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {Matrix4,Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createExteriorTerrain} from '../src/lib/crystal-palace/exterior-terrain.js';
import {createExteriorHillsideBotany} from '../src/lib/crystal-palace/exterior-hillside-botany.js';
import {admitsExteriorVolume} from '../src/lib/crystal-palace/exterior-sightlines.js';

const matrix=new Matrix4(),root=new Vector3(),p=new Vector3();
function inspect(group,ground,detailed){
  const {forms,instances,triangles,drawCalls}=group.userData.hillsideBotany;
  assert.equal(forms.reduce((a,b)=>a+b,0),instances);
  assert.ok(triangles<(detailed?16000:12000));
  assert.equal(drawCalls,4);
  const heights=[],low=[],high=[],transforms=[],verts=[];
  for(const mesh of group.children){
    const {form}=mesh.userData,g=mesh.geometry,positions=g.attributes.position;
    assert.ok(mesh.isInstancedMesh&&!mesh.castShadow&&mesh.receiveShadow);
    assert.ok(mesh.material.vertexColors&&!mesh.material.transparent&&mesh.material.map===null);
    assert.ok(g.attributes.position.count>30&&g.attributes.normal.array.every(Number.isFinite));
    assert.ok(mesh.instanceColor?.count===mesh.count);
    verts.push(positions.count);
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);root.setFromMatrixPosition(matrix);
      const {x,y,z}=root;
      const h=ground(x,z);assert.ok(Number.isFinite(h));
      assert.ok(Math.abs(h-y)<.030,'the anchor is actually planted in dry ground');
      transforms.push([...matrix.elements]);
      let bottom=Infinity,top=-Infinity,r=0;
      for(let j=0;j<positions.count;j++){
        p.fromBufferAttribute(positions,j).applyMatrix4(matrix);
        assert.ok(Number.isFinite(p.lengthSq()));
        bottom=Math.min(bottom,p.y);top=Math.max(top,p.y);r=Math.max(r,Math.hypot(p.x-x,p.z-z));
      }
      assert.ok(admitsExteriorVolume(x,bottom,z,r,top-bottom),'actual mesh envelope misses all protected views');
      if(form===3){
        assert.ok(x>11&&z>14&&y<-.40&&y>-13);
        const localHeight=Math.hypot(...matrix.elements.slice(4,7))*mesh.geometry.boundingSphere.radius;
        (y<-6?low:high).push(localHeight);
        for(const [a,r] of [[0,.45],[.82,.36],[-.72,.36]]){
          p.set(Math.cos(a)*r,.01,Math.sin(a)*r).applyMatrix4(matrix);
          const g=ground(p.x,p.z);assert.ok(Number.isFinite(g)&&Math.abs(p.y-g)<.15,'offspring anchoring rests on the same slope');
        }
      }else{
        assert.ok(x<0&&z<0);
        heights.push([h,top-y]);
      }
    }
  }
  assert.equal(new Set(verts).size,4,'four distinct growth forms, not a recolored single model');
  assert.ok(heights.some(([h,t])=>h>4&&t>1.25),'the north rise supports visible 3D crowns');
  const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
  assert.ok(low.length&&high.length&&avg(low)<avg(high),'downhill fans flatten toward the valley');
  return transforms;
}
test('planting envelopes hold and switching detail tiers does not relocate specimens on the same soil',()=>{
  const ground=(x,z)=>x<0?4+(-z-23)*.36:-.27*(x+z)+6;
  const low=createExteriorHillsideBotany({samplePlantableGround:ground});
  const repeat=createExteriorHillsideBotany({samplePlantableGround:ground});
  const high=createExteriorHillsideBotany({samplePlantableGround:ground,detailed:true});
  const own=inspect(low,ground,false),again=inspect(repeat,ground,false),full=inspect(high,ground,true);
  assert.deepEqual(own,again);assert.deepEqual(own,full);
  assert.ok(high.userData.hillsideBotany.triangles>low.userData.hillsideBotany.triangles);
  assert.equal(createExteriorHillsideBotany({samplePlantableGround:()=>null}).children.length,0);
});
test('north-facing plants and low recumbent fans actually root on both released canyon surveys',async()=>{
  const file=path=>readFile(new URL('../'+path,import.meta.url));
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'hillside-botany-test-dry-ground',loadTexture:async()=>new Texture()}));
  for(const detailed of [false,true]){
    const glb=detailed?Buffer.concat(await Promise.all([1,2,3,4,5,6,7].map(i=>file('payloads/crystal-palace-forest/forest-detail-part-0'+i+'.bin')))):
      await file('public/models/crystal-palace-vr/forest.glb');
    const {scene}=await loader.parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'');
    const t=createExteriorTerrain(scene,{detailed});
    const dirt=(x,z)=>{
      const h=t.sampleGround(x,z),w=t.sampleWater(x,z),r=t.sampleRock(x,z);
      return !Number.isFinite(h)||Number.isFinite(w)&&w>=h-.04||Number.isFinite(r)&&r>h+.09?null:h;
    };
    const group=createExteriorHillsideBotany({samplePlantableGround:dirt,detailed});
    inspect(group,dirt,detailed);
    const [fern,cycad,elephantEar,fans]=group.userData.hillsideBotany.forms;
    assert.ok(fern>=4&&cycad>=4&&elephantEar>=3&&fans>=55);
  }
});
