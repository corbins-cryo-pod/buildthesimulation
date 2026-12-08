import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { Raycaster, Texture, Vector2, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createExteriorEscarpment } from '../src/lib/crystal-palace/exterior-escarpment.js';
import { indexExteriorSurfaces } from '../src/lib/crystal-palace/exterior-terrain.js';
import { admitsExteriorVolume } from '../src/lib/crystal-palace/exterior-sightlines.js';

const source = new URL('../',import.meta.url);
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(()=>({name:'escarpment-geometry-only',loadTexture:async()=>new Texture()}));
async function forest(detailed) {
  const file = path => readFile(new URL(path, source));
  const box = detailed ? Buffer.concat(await Promise.all([1,2,3,4,5,6,7].map(i=>
    file('payloads/crystal-palace-forest/forest-detail-part-0'+i+'.bin')))) : await file('public/models/crystal-palace-vr/forest.glb');
  return (await loader.parseAsync(box.buffer.slice(box.byteOffset,box.byteOffset+box.byteLength),'')).scene;
}

test('no synthetic surrounding ground is created if source dry ground is absent',()=>{
  for(const sampleGround of [undefined,()=>null,()=>NaN]){
    const g=createExteriorEscarpment({sampleGround});
    assert.equal(g.children.length,0);
    assert.equal(g.userData.sampleRelief(-25,0),null);
  }
});

test('bounded dry landforms with real vertical relief and ledges are deterministic',()=>{
  const sampleGround=(x,z)=>.04*x-.25*z, first=createExteriorEscarpment({sampleGround}), second=createExteriorEscarpment({sampleGround});
  const {escarpment,sampleRelief}=first.userData;
  assert.equal(first.children.length,1);
  assert.equal(first.children[0].material.transparent,false);
  assert.equal(first.children[0].castShadow,false);
  assert.ok(escarpment.strataBlocks>=17,'broken structural ledges are modeled geometry');
  assert.ok(escarpment.faces<3800);
  assert.deepEqual(first.children[0].geometry.attributes.position.array,second.children[0].geometry.attributes.position.array);
  for(const c of escarpment.features)assert.ok(c.maxRise>1.9 && c.maxRise<4.3);
  assert.equal(sampleRelief(-4,4),null);
  assert.ok(sampleRelief(-24.5,1.15)>sampleGround(-24.5,1.15)+1.6);
  const [a,b]=[sampleRelief(-5.45,-25.15),sampleRelief(-28.4,-15.1)];
  assert.ok(a>sampleGround(-5.45,-25.15)+2 && b>sampleGround(-28.4,-15.1)+2);
});

for(const detailed of [false,true])test((detailed?'detailed':'lightweight')+' release land gains visible relief without moving or obscuring water',async()=>{
  const scene=await forest(detailed), t=indexExteriorSurfaces(scene);
  function sampleGround(x,z) {
    const g=t.sampleGround(x,z),w=t.sampleWater(x,z);
    return Number.isFinite(g)&&(!Number.isFinite(w)||w<g-.04)?g:null;
  }
  const layer=createExteriorEscarpment({forest:scene,sampleGround,detailed});
  const {sampleRelief,escarpment}=layer.userData;
  assert.ok(escarpment.strataBlocks>=15);
  assert.ok(escarpment.faces<=(detailed?4000:2800));
  for(const [x,z,rise] of [[-23.31,1.57,1],[-4.67,-24.52,1.5],[-28.4,-15.1,3.5]]){
    assert.ok(sampleRelief(x,z)-sampleGround(x,z)>rise,'more hill at '+x+', '+z);
  }
  const mesh=layer.children[0],positions=mesh.geometry.attributes.position;
  const ix=mesh.geometry.index.array,patchUV=mesh.geometry.attributes.uv;
  let sourceSoil,sourceRock;
  scene.traverse(o=>{
    if(o.isMesh && /wrapped ridge soil/i.test(o.material?.name??''))sourceSoil=o;
    if(o.isMesh && /basalt|rubble/i.test(o.material?.name??'') && o.material?.map && !sourceRock)sourceRock=o;
  });
  assert.equal(mesh.material[0].map,sourceSoil.material.map,'no duplicate terrain texture');
  assert.equal(mesh.material[1].map,sourceRock.material.map,'rock seams share baked mineral plate');
  assert.equal(mesh.geometry.groups[0].count+mesh.geometry.groups[1].count,ix.length);
  const uvRay=new Raycaster(),uv=new Vector2();
  scene.updateMatrixWorld(true);
  for(let j=0;j<mesh.geometry.groups[0].count;j+=63){
    const i=ix[j],x=positions.getX(i),z=positions.getZ(i);
    uvRay.set(new Vector3(x,80,z),new Vector3(0,-1,0));
    const hit=uvRay.intersectObject(sourceSoil)[0];
    if(hit?.uv){
      uv.fromBufferAttribute(patchUV,i);
      assert.ok(uv.distanceTo(hit.uv)<.000012,'texture phase follows the original soil triangle');
    }
  }
  for(let i=0;i<ix.length;i++){
    const x=positions.getX(ix[i]),y=positions.getY(ix[i]),z=positions.getZ(ix[i]);
    assert.ok(Number.isFinite(sampleGround(x,z)));
    assert.ok(admitsExteriorVolume(x,y,z,0,0));
    assert.ok(y>=sampleGround(x,z)-.30);
  }
  const ray=new Raycaster(),a=new Vector3(),b=new Vector3(),c=new Vector3(),n=new Vector3();
  const eyes=[new Vector3(-6.5445,11.02,-10.4734),new Vector3(-7.1,5.08,-14.94)];
  let points=0,blocked=0;
  scene.updateMatrixWorld(true);
  layer.updateMatrixWorld(true);
  scene.traverse(o=>{
    if (!o.isMesh || !/forest water|cascade film/i.test(o.material?.name ?? '')) return;
    const p=o.geometry.attributes.position,idx=o.geometry.index;
    const read=(out,i)=>out.fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(o.matrixWorld);
    for(let i=0;i<(idx?.count??p.count)/3;i+=detailed?33:11){
      read(a,3*i); read(b,3*i+1); read(c,3*i+2);
      const m=a.clone().add(b).add(c).multiplyScalar(1/3);
      if (m.x<=-16 || m.x>=-7 || m.z<=-26 || m.z>=-16 || m.y<=1) continue;
      n.crossVectors(b.sub(a),c.sub(a)).normalize();
      if(Math.abs(n.y)>=.6)continue;
      points++;
      for(const eye of eyes){
        const d=m.clone().sub(eye);ray.far=d.length()-.1;ray.set(eye,d.normalize());
        if(ray.intersectObject(mesh).length)blocked++;
      }
    }
  });
  assert.ok(points>50,'sample actual falling water');
  assert.equal(blocked,0,'new geometry leaves both cascade faces open');
});
