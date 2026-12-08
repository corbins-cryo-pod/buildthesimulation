import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BufferGeometry,DoubleSide,Float32BufferAttribute,Group,Mesh,MeshBasicMaterial,Raycaster,Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createExteriorTerrain,indexExteriorSurfaces} from '../src/lib/crystal-palace/exterior-terrain.js';

function tri(name, vertices, indexed=true) {
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(vertices,3));
  if(indexed)g.setIndex([0,1,2]);
  const m=new MeshBasicMaterial({side:DoubleSide});m.name=name;return new Mesh(g,m);
}
test('triangle sampler returns real transformed height, highest overlapping surface, and null outside; no invented water',()=>{
  const root=new Group();root.position.set(20,4,-23);root.scale.set(2,.5,3);
  root.add(tri('Wrapped ridge soil and forest floor',[0,0,0,4,4,0,0,0,4]));
  root.add(tri('Forest floor',[0,10,0,1,10,0,0,10,1],false));
  root.add(tri('forest water',[0,6,0,1,6,0,0,6,1],false));
  const p=indexExteriorSurfaces(root);
  assert.equal(p.soilTriangles,2);assert.equal(p.waterTriangles,1);
  assert.equal(p.sampleGround(20.2,-22.7),9);assert.equal(p.sampleWater(20.2,-22.7),7);
  assert.equal(p.sampleGround(24,-22),5);assert.equal(p.sampleWater(24,-22),null);
  for(const [x,z] of [[27,-12],[Infinity,0],[NaN,2]])assert.equal(p.sampleGround(x,z),null);
  const empty=createExteriorTerrain(new Group(),{detailed:true});
  assert.equal(empty.sampleRock(5,5),null);assert.equal(empty.group.children.length,0);assert.equal(empty.sampleGround(5,5),null);
});
test('geometry groups respect their material: no leaves or canopy treated as soil or water',()=>{
  const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute([
    0,0,0,2,0,0,0,0,2,  3,2,0,5,2,0,3,2,2,  6,8,0,8,8,0,6,8,2
  ],3));geo.addGroup(0,3,0);geo.addGroup(3,3,1);geo.addGroup(6,3,2);
  const mats=['forest floor','forest water','canopy'].map(name=>Object.assign(new MeshBasicMaterial(),{name}));
  const s=indexExteriorSurfaces(new Group().add(new Mesh(geo,mats)));
  assert.equal(s.sampleGround(.3,.4),0);assert.equal(s.sampleWater(3.2,.4),2);
  assert.equal(s.sampleGround(3.2,.4),null);assert.equal(s.sampleGround(6.2,.4),null);
});
test('real lightweight forest: grid equals direct soil and water intersections; basalt stays grounded, dry, and outside door corridors',async()=>{
  const bytes=await readFile(new URL('../public/models/crystal-palace-vr/forest.glb',import.meta.url));
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'terrain-test-geometry-only',loadTexture:async()=>new Texture()}));
  const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const before=scene.children.length, simple=createExteriorTerrain(scene,{detailed:false}), detail=createExteriorTerrain(scene,{detailed:true});
  let ground=[],water=[];
  scene.traverse(o=>{if(o.isMesh){if(/wrapped ridge soil|forest floor/i.test(o.material?.name))ground.push(o);if(/forest water|cascade film/i.test(o.material?.name))water.push(o);}});
  const down=new Vector3(0,-1,0);
  let directWaterCount=0;
  for(const a of [-165,-145,-135,-125,-122,-119,-95,-50,0,45,65,90,125,180])for(const r of [18.6,21,23.5,24.5,27,32,45]){
    const x=Math.cos(a*Math.PI/180)*r,z=Math.sin(a*Math.PI/180)*r;
    const ray=new Raycaster(new Vector3(x,100,z),down);
    for(const [fn,meshes] of [[simple.sampleGround,ground],[simple.sampleWater,water]]) {
      const y=ray.intersectObjects(meshes,false)[0]?.point.y??null,h=fn(x,z);
      if(y===null)assert.equal(h,null);else assert.ok(Math.abs(h-y)<1e-4,'grid agrees with original triangles');
      if(meshes===water&&y!==null)directWaterCount++;
    }
  }
  assert.ok(directWaterCount>0,'sample actual watercourse');
  assert.equal(scene.children.length,before);
  assert.ok(simple.soilTriangles>9000);
  const d=25/Math.SQRT2;
  assert.ok(simple.sampleGround(-d,-d)>8.5);assert.ok(simple.sampleGround(d,d)<-1.4);
  const mesh=simple.group.children[0], high=detail.group.children[0];
  assert.equal(simple.group.children.length,1,'one opaque draw per tier');
  assert.ok(high.geometry.attributes.position.count>mesh.geometry.attributes.position.count);
  const pos=mesh.geometry.attributes.position,hpos=high.geometry.attributes.position;
  assert.deepEqual(hpos.array.subarray(0,pos.array.length),pos.array,'near ledges remain visually stable between detail modes');
  const detailedPos=high.geometry.attributes.position;
  let buried=0,exposed=0,touchesWater=0;
  for(let i=0;i<detailedPos.count;i++){
    const x=detailedPos.getX(i),y=detailedPos.getY(i),z=detailedPos.getZ(i);
    assert.ok(Math.hypot(x,z)>17.65 && Math.abs(x)>2.15 && Math.abs(z)>2.15);
    const base=detail.sampleGround(x,z),w=detail.sampleWater(x,z);assert.notEqual(base,null);
    if(y<base-.07)buried++;if(y>base+.07)exposed++;
    if(w!==null&&w>=base-.04)touchesWater++;
  }
  assert.equal(detail.sampleRock(0,0),null);
  // A terrestrial plant can reject exposed rock while an epiphyte can choose
  // its true support. Neither query is an inferred change to the ground level.
  const b=high.geometry.attributes.position, x=(b.getX(12)+b.getX(13)+b.getX(14))/3,z=(b.getZ(12)+b.getZ(13)+b.getZ(14))/3;
  assert.ok(detail.sampleRock(x,z)>detail.sampleGround(x,z)+.02);
  assert.ok(buried>0&&exposed>0);assert.equal(touchesWater,0);assert.equal(high.castShadow,false);
});
