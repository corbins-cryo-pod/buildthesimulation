import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';
import { Matrix4, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { BNC_CONNECTOR_AUDIT as audit, BNC_PORT_CATALOG as catalog, BNC_AUDIT_COUNTS as counts,
  getBncPorts, getBncAudit } from '../src/lib/crystal-palace/bnc-port-catalog.js';
import { prepareReconstructedOptics } from '../src/lib/crystal-palace/bnc-reconstructed-optics.js';
import { prepareHekaRoomBnc } from '../src/lib/crystal-palace/bnc-heka-room.js';

const read=p=>readFile(new URL('../'+p,import.meta.url));
test('register screen is complete, but never equates unresolved or another type with a verified BNC',async()=>{
  const zoneRoot=new URL('../src/data/equipment/zones/',import.meta.url);
  const groups=await Promise.all((await readdir(zoneRoot)).filter(f=>f.endsWith('.json')).map(async f=>
    JSON.parse(await readFile(new URL(f,zoneRoot),'utf8'))));
  assert.deepEqual(Object.keys(audit),groups.flat().map(x=>x.id).sort());
  assert.equal(counts.total,199);
  assert.equal(counts.verified+counts.other+counts.unknown+counts.virtual,counts.total);
  assert.ok(counts.verified>=20&&counts.unknown>0,'this first-pass screen acknowledges unverified equipment');
  assert.equal(getBncAudit('09-03').status,'verified-other'); // triax/banana
  assert.equal(getBncAudit('11-05').status,'verified-other'); // native SMA
  assert.equal(getBncAudit('11-08').status,'verified-other'); // native SMA and Camera Link
  assert.equal(getBncAudit('09-08').status,'verified-bnc'); // rear control only, not front RF
  assert.equal(getBncAudit('16-13').status,'virtual');
  assert.equal(getBncAudit('99-99'),null);
  for(const row of Object.values(audit)){
    if(row.status==='verified-bnc'||row.status==='verified-other')assert.match(row.source,/^https:\/\//);
    if(row.status==='unresolved'||row.status==='verified-other')assert.equal(getBncPorts(row.deviceId).length,0);
  }
});

test('identity, role and signal constraints distinguish BNC fit from a functional passive-bench patch',()=>{
  const ports=Object.values(catalog).flat(), ids=new Set();
  assert.equal(ports.length,counts.knownConnectorCoordinates);
  assert.equal(ports.filter(p=>p.stationPosition).length,counts.portsWithPositions);
  assert.equal(ports.filter(p=>p.stationPosition&&p.routable).length,counts.routedCandidatePorts);
  for(const p of ports){
    assert.equal(p.id,p.portId);assert.ok(p.deviceName&&p.label&&p.modelNode&&p.source);
    assert.ok(['analog','trigger','reference','specialized'].includes(p.signal));
    assert.ok(['input','output','bidirectional'].includes(p.direction));
    assert.deepEqual(p.signalKinds,[p.signal]);
    assert.ok(['equipment-detail-asset','palace-equipment-basis'].includes(p.coordinateSpace));
    assert.equal(p.connector,'BNC');assert.equal(p.gender,'female');
    assert.equal(p.position.length,3);assert.ok(p.position.every(Number.isFinite));
    assert.ok(p.stationPosition===null||p.stationPosition.length===3&&p.stationPosition.every(Number.isFinite));
    assert.deepEqual(p.normal,[0,0,Math.sign(p.position[2])]);
    if(p.signal==='specialized'||p.signal==='reference')assert.equal(p.routable,false);
    const key=p.deviceId+':'+p.portId;assert.ok(!ids.has(key));ids.add(key);
  }
  const get=(device,id)=>getBncPorts(device).find(p=>p.portId===id);
  assert.equal(get('09-06','out-1').direction,'output');assert.equal(get('09-05','ch1').direction,'input');
  assert.equal(get('09-06','sync').signal,'trigger');assert.equal(get('09-05','ext-a').signal,'trigger');
  assert.equal(get('09-06','ext-trigger').direction,'bidirectional');
  assert.ok(['lcur','lpot','hpot','hcur'].every(id=>!get('09-07',id).routable));
  assert.equal(get('09-10','blank').routable,false);
  assert.equal(get('10-02','telegraph-0').routable,false);
  assert.equal(get('16-13','PANEL-BNC-OUT-01').stationPosition,null);
  assert.ok(!get('09-04','ch1'),'TekVPI stays outside generic patch scope');
});

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(()=>({name:'bnc-geometry-only',loadTexture:async()=>new Texture()}));
const loaded=new Map();
async function load(path){
  if(!loaded.has(path))loaded.set(path,(async()=>{
    const b=await read(path);
    const {scene}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
    scene.updateMatrixWorld(true);
    return scene;
  })());
  return loaded.get(path);
}
function geometry(root,into=null){
  const result=[];const v=new Vector3(),matrix=new Matrix4();
  root.traverse(o=>{
    if(!o.isMesh)return;
    matrix.copy(o.matrixWorld);if(into)matrix.premultiply(into);
    const attr=o.geometry.attributes.position;
    for(let i=0;i<attr.count;i++)result.push(v.fromBufferAttribute(attr,i).applyMatrix4(matrix).clone());
  });
  return result;
}
function shellNear(verts,xyz){
  const pivot=new Vector3().fromArray(xyz);
  let nearest=Infinity, near=0;
  for(const v of verts){
    const dist=v.distanceToSquared(pivot);nearest=Math.min(nearest,dist);
    if((v.x-pivot.x)**2+(v.y-pivot.y)**2<=.008**2&&Math.abs(v.z-pivot.z)<.0048)near++;
  }
  return {nearest:Math.sqrt(nearest),near};
}

test('standalone socket placements and room coordinates line up with the actual metric hardware geometry',async()=>{
  for(const [id,ports] of Object.entries(catalog)){
    const native=ports.find(port=>port.coordinateSpace==='equipment-detail-asset');
    const standalone=native ? geometry(await load('public'+native.modelPath)) : null;
    const mapped=ports.filter(p=>p.stationPosition);
    let stationed=null;
    if(mapped.length){
      const tile=await load('public/models/crystal-palace-vr/equipment-grab/'+mapped[0].stationCell+'.glb');
      if(id==='11-03')assert.equal(prepareReconstructedOptics(tile).applied,true);
      if(id==='10-04')assert.equal(prepareHekaRoomBnc(tile).applied,true);
      let station; tile.traverse(n=>{if(n.userData.equipmentId===id)station=n;});
      assert.ok(station?.userData?.equipmentBasis,'actual room fixture '+id);
      stationed=geometry(station,new Matrix4().fromArray(station.userData.equipmentBasis).invert());
    }
    for(const port of ports){
      const where=id+':'+port.portId;
      if(port.coordinateSpace==='equipment-detail-asset'){
        const asset=shellNear(standalone,port.position);
        assert.ok(asset.nearest<.0064&&asset.near>=8,where+' standalone connector mouth '+JSON.stringify(asset));
      }else assert.deepEqual(port.position,port.stationPosition);
      if(!port.stationPosition)continue;
      const floor=shellNear(stationed,port.stationPosition);
      assert.ok(floor.nearest<.0064&&floor.near>=8,where+' actual room connector mouth '+JSON.stringify(floor));
      if(id==='09-05'||id==='09-06'||id==='09-10')assert.ok(floor.nearest<.0019,where+' first-pass passive fixture alignment');
    }
  }
});

test('first passive-bench outlets align with the lightweight Palace equipment overview, not a floated alternate panel',async()=>{
  const overview=await load('public/models/crystal-palace-vr/machines-grab.glb');
  for(const id of ['09-05','09-06','09-10']){
    let station;overview.traverse(n=>{if(n.userData.equipmentId===id)station=n;});
    assert.ok(station?.userData?.equipmentBasis);
    const target=geometry(station,new Matrix4().fromArray(station.userData.equipmentBasis).invert());
    for(const p of getBncPorts(id).filter(p=>p.supportedFixture)){
      assert.ok(shellNear(target,p.stationPosition).nearest<.006, id+':'+p.portId);
    }
  }
});
