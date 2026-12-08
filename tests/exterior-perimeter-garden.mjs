import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {Matrix4, Raycaster, Texture, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createRefinedExterior} from '../src/lib/crystal-palace/exterior-scene.js';
import {PALM_SPECIMENS} from '../src/lib/crystal-palace/exterior-palms.js';
import {inRavineClearing} from '../src/lib/crystal-palace/exterior-clearing.js';

const load = path => readFile(new URL('../'+path,import.meta.url));
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(()=>({name:'perimeter-geometry-test',loadTexture:async()=>new Texture()}));

for (const detailed of [false,true]) test((detailed?'Detailed':'Lightweight')+' exterior has continuous soil and two densely planted boardwalk borders', async()=>{
  const bytes = detailed ? Buffer.concat(await Promise.all([1,2,3,4,5,6,7].map(i=>
    load('payloads/crystal-palace-forest/forest-detail-part-0'+i+'.bin')))) : await load('public/models/crystal-palace-vr/forest.glb');
  const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const errors=[];
  const {group,walk,sampleHeight,perimeterPlanting}=createRefinedExterior(scene,{detailed,walking:true,report:(...e)=>errors.push(e)});
  assert.deepEqual(errors,[]);
  const soil=[];
  scene.traverse(o=>{if (o.geometry?.userData.foundationClosed) soil.push(o);});
  assert.ok(soil.length);
  const ray=new Raycaster(), down=new Vector3(0,-1,0);
  // Use rendered triangles and a ray from above the base. Check the sampling
  // used by plants and paths against those same visible triangles.
  for (const r of [14.95,15.18,15.45,15.95,16.40,16.85]) for (let degree=0;degree<360;degree++) {
    const x=r*Math.cos(degree*Math.PI/180),z=r*Math.sin(degree*Math.PI/180);
    const y=sampleHeight(x,z);
    assert.ok(Number.isFinite(y),'a gap at radius '+r+', angle '+degree);
    if (degree%6===0) {
      ray.set(new Vector3(x,1,z),down);
      const hit=ray.intersectObjects(soil,false)[0];
      assert.ok(hit && Math.abs(hit.point.y-y)<.0001,'rendered soil at the seam');
      if (r<15.19) assert.ok(hit.point.y<0,'the floor stays above the soil');
    }
  }

  const garden=group.children.find(g=>g.userData.perimeterGarden);
  const circuit=walk.group.userData.walkStats.routes.find(r=>r.id==='Garden circuit');
  assert.equal(circuit.closed,true);
  const wedges=Array.from({length:2},()=>Array.from({length:16},()=>({count:0,forms:new Set()})));
  const m=new Matrix4(),p=new Vector3(),root=new Vector3();
  for(const mesh of garden.children){
    assert.ok(mesh.isInstancedMesh && !mesh.castShadow);
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);root.setFromMatrixPosition(m);
      const theta=(Math.atan2(root.z,root.x)+2*Math.PI)%(2*Math.PI);
      const [cx,,cz]=circuit.nodes[Math.round(theta/(2*Math.PI)*circuit.nodes.length)%circuit.nodes.length];
      const side=+(Math.hypot(root.x,root.z)>Math.hypot(cx,cz));
      const wedge=wedges[side][Math.floor(theta/(2*Math.PI)*16)];
      wedge.count++;wedge.forms.add(mesh.name);
      const pos=mesh.geometry.attributes.position;
      for(let k=0;k<pos.count;k++){
        p.fromBufferAttribute(pos,k).applyMatrix4(m);
        assert.ok(!walk.contains(p.x,p.z,.1),'blade crossing a trail: '+mesh.name);
        assert.ok(Math.hypot(p.x,p.z)>15.45,'blade crossing glass');
        if(inRavineClearing(root.x,root.z))assert.ok(p.y-root.y<2.3,'view over the downslope plants');
      }
    }
  }
  for (const row of wedges) for (const w of row) {
    assert.ok(w.count>=5 && w.forms.size>=4,'each 22.5-degree section has a mixed inner and outer bed');
  }
  for (const p of PALM_SPECIMENS) assert.ok(garden.getObjectByName(p.common)?.count>=5);
  const {plants,inner,outer,epiphytes}=garden.userData.perimeterGarden;
  assert.equal(plants,inner+outer+epiphytes);
  assert.ok(inner>200 && outer>450 && epiphytes>20);
  assert.equal(garden.children.length,23);
  for (const placements of Object.values(perimeterPlanting)) assert.ok(placements.length>=45);
  assert.ok(garden.userData.perimeterGarden.triangles < (detailed?260000:170000));
});
