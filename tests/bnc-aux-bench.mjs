import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {Matrix4,Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {BNC_AUX_BENCH_PORTS as ports,BNC_AUX_REGISTRATIONS as align,BNC_AUX_BENCH_BLOCKERS as blocked}
  from '../src/lib/crystal-palace/bnc-aux-bench.js';

const base='public/models/crystal-palace-vr/';
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(()=>({name:'geometry-only-bnc-aux',loadTexture:async()=>new Texture()}));
async function scene(path){
  const b=await readFile(new URL('../'+path,import.meta.url));
  const {scene}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
  scene.updateMatrixWorld(true);
  return scene;
}
function nodesInside(group, into=null) {
  const result=[];
  group.traverse(o=>{
    if(!o.isMesh)return;
    const a=o.geometry.getAttribute('position');
    const matrix=new Matrix4().copy(o.matrixWorld);
    if(into)matrix.premultiply(into);
    for(let i=0;i<a.count;i++)result.push(new Vector3().fromBufferAttribute(a,i).applyMatrix4(matrix));
  });
  return result;
}
function station(scene,id){
  let root;scene.traverse(o=>{if(o.userData.equipmentId===id)root=o;});
  assert.ok(root?.userData.equipmentBasis,id+' has a genuine installed station');
  return nodesInside(root,new Matrix4().fromArray(root.userData.equipmentBasis).invert());
}
function evidence(vertices,where){
  const mouth=new Vector3().fromArray(where);
  const points=new Map();let nearest=Infinity;
  for(const v of vertices){
    const d=mouth.distanceToSquared(v);
    nearest=Math.min(nearest,d);
    if(Math.abs(v.z-mouth.z)<.0013&&(v.x-mouth.x)**2+(v.y-mouth.y)**2<.0052**2) {
      const key=v.toArray().map(x=>Math.round(x*30000)).join(',');
      points.set(key,v);
    }
  }
  return {nearest:Math.sqrt(nearest),points:[...points.values()]};
}

test('supplement retains model identity and direction with no new passive signal paths or inferred ports',()=>{
  assert.deepEqual(Object.keys(ports),['09-01','09-08']);
  assert.equal(ports['09-01'].length,5);
  assert.equal(ports['09-08'].length,6);
  const ids=new Set();
  for(const [id,rows] of Object.entries(ports))for(const p of rows) {
    assert.equal(p.deviceId,id);assert.equal(p.id,p.portId);
    assert.equal(p.connector,'BNC');assert.equal(p.gender,'female');
    assert.deepEqual(p.normal,[0,0,-1]);
    assert.equal(p.detailOnly,true);assert.equal(p.routable,false);assert.equal(p.supportedFixture,null);
    assert.match(p.source,/^https:\/\//);
    assert.deepEqual(p.stationPosition,p.position.map((x,i)=>x+align[id].offset[i]));
    assert.ok(!ids.has(id+p.id));ids.add(id+p.id);
  }
  assert.deepEqual(ports['09-08'].map(p=>p.signal),['reference','reference','trigger','trigger','specialized','specialized']);
  assert.deepEqual(ports['09-08'].map(p=>p.direction),['input','output','input','output','input','input']);
  assert.ok(!ports['09-08'].some(p=>/^AUX|^port_/.test(p.modelNode)),'unlabeled AUX and non-BNC front test ports excluded');
  assert.deepEqual(Object.keys(blocked),['10-15','15-12','16-13']);
  for(const [id,x] of Object.entries(blocked)){
    assert.equal(x.deviceId,id);assert.equal(x.stationPosition,null);assert.equal(x.position,null);
    assert.ok(x.functions.length>0&&x.reason.length>65);
    assert.equal(ports[id],undefined,'unproven origins cannot leak into the target list');
  }
});

test('actual detailed rooms preserve the modeled port rings; lightweight overview omits them',async()=>{
  const light=await scene(base+'machines-grab.glb');
  for(const [id,rows] of Object.entries(ports)){
    const detail=station(await scene(base+'equipment-grab/'+rows[0].stationCell+'.glb'),id);
    const overview=station(light,id);
    const model=await scene('public'+rows[0].modelPath);
    for(const p of rows){
      const label=id+':'+p.id;
      const node=model.getObjectByName(p.modelNode);
      assert.ok(node,label+' is named in the authored asset');
      const stand=evidence(nodesInside(node),p.position);
      assert.ok(stand.points.length>=16&&stand.nearest<.0026,label+' authored mouth');
      const measured=evidence(detail,p.stationPosition);
      assert.ok(measured.points.length>=16&&measured.nearest<.0026,label+' measured detailed room aperture');
      const x=measured.points.map(v=>v.x),y=measured.points.map(v=>v.y);
      assert.ok(Math.max(...x)-Math.min(...x)>.004&&Math.max(...y)-Math.min(...y)>.004,label+' ring is not a single face hit');
      const low=evidence(overview,p.stationPosition);
      assert.ok(low.nearest>.014&&low.points.length===0,label+' omitted physical ring in Lightweight');
    }
  }
});
