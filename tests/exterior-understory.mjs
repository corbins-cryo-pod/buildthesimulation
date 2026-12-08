import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {Box3,Matrix4,Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createExteriorTerrain} from '../src/lib/crystal-palace/exterior-terrain.js';
import {createExteriorUnderstory} from '../src/lib/crystal-palace/exterior-understory.js';

function inspect(group,detailed,sample) {
  const rs=new Map(),area=new Box3(),mid=new Vector3(),m=new Matrix4();
  const stats=group.userData.understoryStats;
  assert.ok(stats.forms.every(n=>n>0),'all four growth forms grow');
  assert.ok(stats.bands.every(n=>n>0),'includes both front drifts and two receding bands');
  assert.ok(stats.octants.every(n=>n>=8),'coverage around all eight octants');
  assert.ok(stats.triangles<(detailed?135000:52000));
  assert.ok(stats.drawCalls<=12);
  for(const mesh of group.children){
    assert.ok(mesh.isInstancedMesh && mesh.receiveShadow && !mesh.castShadow);
    assert.ok(!mesh.material.transparent && !mesh.material.map && mesh.material.vertexColors);
    assert.ok(mesh.geometry.boundingBox && mesh.boundingSphere && Number.isFinite(mesh.boundingSphere.radius));
    for(let j=0;j<mesh.count;j++){
      mesh.getMatrixAt(j,m);mid.setFromMatrixPosition(m);
      // Mesh roots lie on the delivered soil. Runner lies 1 cm above it;
      // vertical plant origins seat 1.6 cm into it.
      assert.ok(Math.abs(mid.y-sample(mid.x,mid.z))<.018);
      assert.ok(Math.hypot(mid.x,mid.z)>18.19);
      if(Math.hypot(mid.x,mid.z)<21.49)assert.ok(Math.min(Math.abs(mid.x),Math.abs(mid.z))>2.64);
      assert.ok(m.elements.every(Number.isFinite));
      const key=mesh.userData.growthForm+':'+mid.x.toFixed(4)+','+mid.z.toFixed(4);
      assert.ok(!rs.has(key));rs.set(key,m.elements.slice());
      area.copy(mesh.geometry.boundingBox).applyMatrix4(m);
      assert.ok(area.max.y<mid.y+2.05,'understory silhouette stays below tall landmarks');
    }
  }
  assert.equal(rs.size,stats.forms.reduce((a,b)=>a+b,0));
  return rs;
}
test('stratified floor is deterministic and keeps retained anchor transforms on a constant substrate',()=>{
  const ground=(x,z)=>-.12*x-.06*z;
  let simple=createExteriorUnderstory({samplePlantableGround:ground});
  let repeat=createExteriorUnderstory({samplePlantableGround:ground});
  let full=createExteriorUnderstory({samplePlantableGround:ground,detailed:true});
  const a=inspect(simple,false,ground),b=inspect(repeat,false,ground),c=inspect(full,true,ground);
  assert.deepEqual(a,b);
  for(const [key,m] of a)assert.deepEqual(m,c.get(key),'fine fill does not move retained growth');
  assert.ok(full.userData.understoryStats.instances>1.25*simple.userData.understoryStats.instances);
  for(let i=0;i<4;i++){
    const mesh=full.children.find(x=>x.userData.growthForm===i);
    assert.ok(mesh.geometry.attributes.position.count>20);
    assert.ok(new Set(mesh.geometry.attributes.color.array).size>=8,'modeled leaves carry several pigment values');
    assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite));
  }
});
test('water, voids, cliffs, and two-tier source terrain govern admission',async()=>{
  assert.equal(createExteriorUnderstory({samplePlantableGround:()=>null}).children.length,0);
  assert.equal(createExteriorUnderstory({samplePlantableGround:(x,z)=>5*x+z}).children.length,0);
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'understory-test-geometry-only',loadTexture:async()=>new Texture()}));
  for(const detailed of [false,true]){
    const readPart=i=>readFile(new URL('../payloads/crystal-palace-forest/forest-detail-part-0'+i+'.bin',import.meta.url));
    const buf=detailed?Buffer.concat(await Promise.all([1,2,3,4,5,6,7].map(readPart))):
      await readFile(new URL('../public/models/crystal-palace-vr/forest.glb',import.meta.url));
    const {scene}=await loader.parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'');
    const terrain=createExteriorTerrain(scene,{detailed});
    const plantable=(x,z)=>{
      const g=terrain.sampleGround(x,z),w=terrain.sampleWater(x,z),r=terrain.sampleRock(x,z);
      return !Number.isFinite(g)||Number.isFinite(w)&&w>=g-.04||Number.isFinite(r)&&r>g+.09?null:g;
    };
    const result=createExteriorUnderstory({samplePlantableGround:plantable,detailed});
    inspect(result,detailed,plantable);
    const stats=result.userData.understoryStats;
    assert.ok(stats.instances>(detailed?450:350));
    assert.ok(stats.shelves.north>=28 && stats.shelves.west>=26 && stats.shelves.east>=8,
      'the actual north, west, and east banks get dense, distinct patches');
    const m=new Matrix4(),p=new Vector3();
    let tested=0,steepNorth=0,steepWest=0;
    for(const mesh of result.children.filter(x=>x.userData.growthForm===2)){
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,m);
        p.setFromMatrixPosition(m);
        // Tilt comes from slope, not only randomized orientation: terrain
        // tangents with this up-vector have slope > 1.30, beyond upright fill.
        const steep=m.elements[5]/Math.hypot(...m.elements.slice(4,7))<.61;
        if(steep&&p.x>-10&&p.x<-3&&p.z<-21)steepNorth++;
        if(steep&&p.x<-22&&p.x>-27&&Math.abs(p.z)<2.3)steepWest++;
        for(const t of [-.43,-.20,.15,.39,.61]){
          p.set(t,.008,0).applyMatrix4(m);
          assert.ok(plantable(p.x,p.z)!==null&&Math.abs(p.y-plantable(p.x,p.z))<.085,'runner nodes rest on dry soil');
        }
        tested++;
      }
    }
    assert.ok(tested>=10,'sample prostrate runners in both release forests');
    assert.ok(steepNorth>=17 && steepWest>=12,
      'the valleys now include cling-form plants on visible steep soil, not standing plants hidden below it');
  }
});
