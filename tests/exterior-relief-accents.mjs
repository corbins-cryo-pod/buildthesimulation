import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createExteriorTerrain } from '../src/lib/crystal-palace/exterior-terrain.js';
import { createExteriorReliefAccents } from '../src/lib/crystal-palace/exterior-relief-accents.js';

test('relief accents require real sampling and preserve absent terrain',()=>{
  const noTerrain=createExteriorReliefAccents();
  assert.equal(noTerrain.children.length,0);
  assert.equal(noTerrain.userData.reliefStats.triangles,0);
  const absent=createExteriorReliefAccents({sampleGround:()=>null,detailed:true});
  assert.equal(absent.children.length,0);
  const limited=createExteriorReliefAccents({sampleGround:(x,z)=>x>60&&z<70&&z>17 ? -23 : null});
  assert.equal(limited.userData.reliefStats.emergents.length,2,'omit unsupported trunks, not the uphill side');
  assert.ok(limited.userData.reliefStats.strata.length>=1);
  assert.ok(limited.userData.reliefStats.strata.length<=2);
});

async function loadTerrain(detailed) {
  const b=detailed?Buffer.concat(await Promise.all([1,2,3,4,5,6,7].map(i=>readFile(new URL(
    '../payloads/crystal-palace-forest/forest-detail-part-0'+i+'.bin',import.meta.url))))):
    await readFile(new URL('../public/models/crystal-palace-vr/forest.glb',import.meta.url));
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'relief-test-geometry',loadTexture:async()=>new Texture()}));
  const {scene}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
  return createExteriorTerrain(scene,{detailed});
}
const dry=(s,x,z)=>{
  const y=s.sampleGround(x,z), water=s.sampleWater(x,z), rock=s.sampleRock(x,z);
  return Number.isFinite(y) && !(Number.isFinite(water)&&water>=y-.04) &&
    !(Number.isFinite(rock)&&rock>y+.09) ? y : null;
};

for(const detailed of [false,true])test('deep relief follows '+(detailed?'detailed':'lightweight')+
' released soil, leaves the central drop open and stays in two opaque draws',async()=>{
  const terrain=await loadTerrain(detailed),sampleGround=(x,z)=>dry(terrain,x,z);
  const g=createExteriorReliefAccents({sampleGround,detailed});
  const common=createExteriorReliefAccents({sampleGround,detailed:false});
  const s=g.userData.reliefStats;
  assert.equal(s.batches,2);
  assert.equal(s.strata.length,detailed?4:3);
  assert.equal(s.emergents.length,detailed?5:4);
  assert.deepEqual(s.emergents.slice(0,4),common.userData.reliefStats.emergents,
    'common visible roots/crown envelopes stay fixed across modes');
  assert.ok(s.triangles>2000 && s.triangles< (detailed?5600:2800));
  for(const {x,y,z,top} of s.emergents){
    assert.equal(y,sampleGround(x,z));
    assert.ok(x>0&&z>0&&Math.hypot(x,z)>=78);
    assert.ok(top>=2&&top<11,'only the shoulders get tall landmark silhouettes, below the standing balcony eye');
  }
  for (const seam of s.strata) {
    assert.ok(seam.segments>=5);
    assert.ok(seam.segments<(detailed?26:13),'fractures and notches break any horizontal wall');
    assert.ok(seam.maxY-seam.minY>1.5);
  }
  let buried=0, exposed=0, triangleCount=0;
  for(const [j,m] of g.children.entries()){
    const geo=m.geometry,p=geo.attributes.position,n=geo.attributes.normal;
    triangleCount+=geo.index.count/3;
    assert.equal(m.castShadow,false);assert.equal(m.material.transparent,false);
    assert.equal(m.material.fog,true);assert.equal(m.frustumCulled,true);
    assert.equal(m.material.emissive.getHex(),0);
    const normal=new Vector3();
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const r=Math.hypot(x,z),a=Math.atan2(z,x)*180/Math.PI;
      assert.ok(r>70 && r<158,'no geometry in the foreground or on the sky surround');
      assert.ok(!(r<97&&a>35&&a<58),'the central steep run stays open');
      assert.ok(Number.isFinite(x+y+z)&&normal.fromBufferAttribute(n,i).length()>.98);
      if(j===0){
        const ground=sampleGround(x,z);
        assert.ok(Number.isFinite(ground));
        if(y<ground-.05)buried++;
        if(y>ground+.05)exposed++;
      }
    }
  }
  assert.ok(buried>=88 && exposed>=220,'both foot and visible strata follow the actual soil');
  assert.equal(triangleCount,s.triangles);
});
