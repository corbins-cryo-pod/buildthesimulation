import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,loadSpecimen,releaseSpecimen,modelGLB,rasterAtlas,viewSpecimen,preset,project,unproject} from '../src/lib/crystal-palace/imaging/atlas/loader.mjs';

const records=[
  ['BTSD-0006',232,16],['BTSD-FDA-0016',60,61],['BTSD-FDA-0002',8,8],
  ['BTSD-ACAD-0050',65536,65539],['BTSD-FDA-0012',22,24],
  ['BTSD-PNI-0005',8,8],['BTSD-PNI-0004',1,1],['BTSD-ACAD-0003',256,256],
  ['BTSD-STUP-0004',378,379],['BTSD-PNI-0009-01',84,84],['BTSD-ACAD-0007',7,7]
];
for(const [id,count,terminals] of records)test('One physical specimen: '+id,async()=>{
  const entries=catalog.filter(e=>e.device&&e.id===id);
  assert.equal(entries.length,1);
  const [entry]=entries,s=loadSpecimen(id);
  try{
    assert.equal(s.sites.length,count);
    assert.equal(s.terminals.length,terminals);
    assert.equal(new Set(s.sites.map(x=>x.id)).size,count);
    assert.ok(s.fields.some(f=>f.id===entry.field));
    assert.ok(s.fields.some(f=>f.id===entry.overview));
    for(const mode of ['light','sem','3d']){
      const field=mode==='3d'?entry.overview:entry.field;
      const pixels=rasterAtlas(s,144,96,{field,mode});
      assert.equal(pixels.length,144*96*4);
      const channel=pixels.filter((_,i)=>i%4===0);
      assert.ok(Math.max(...channel)-Math.min(...channel)>15,mode+' empty view');
    }
    const last=count-1;
    const p={...preset(s,entry.siteField??entry.field,'sem',last),w:240,h:180};
    const point=s.sites[last].center;
    const q=unproject(...project(point,p),p);
    assert.ok(q.every((x,k)=>Math.abs(x-point[k])<1e-6));
    if(s.axialStage)assert.equal(preset(s,'contact','sem',last).spin,-s.sites[last].deg);
    if(entry.cuffBench){
      for(const i of [0,last]){
        const cut=viewSpecimen(s,'contact',i);
        assert.equal(cut.hiddenSide,-s.sites[i].side);
        assert.equal(s.hiddenSide,undefined);
      }
    }
    if(entry.owned){
      assert.equal(s.circuit.maxChannels,1024);
      const fast=entry.create('raster');
      assert.equal(fast.sites.length,0);
      assert.equal(fast.parts.filter(p=>p.lattice).length,5);
    }
    if(entry.install)assert.ok(s.terminals.some(t=>t.external&&t.role==='return'&&t.instance===null));
    for(const detail of [true,false]){
      const blob=modelGLB(s,detail,detail?last:s.initial);
      const bytes=new DataView(await blob.arrayBuffer());
      assert.equal(bytes.getUint32(0,true),0x46546c67);
      assert.equal(bytes.getUint32(8,true),blob.size);
      const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes.buffer,20,bytes.getUint32(12,true))));
      assert.equal(gltf.nodes[0].extras.id,id);
      assert.deepEqual(gltf.nodes[0].scale,[1e-6,1e-6,1e-6]);
      assert.ok(gltf.meshes.length>0);
      if(entry.owned&&!detail){
        assert.ok(gltf.extensionsRequired.includes('EXT_mesh_gpu_instancing'));
        assert.equal(gltf.nodes.reduce((n,o)=>n+(o.extras?.sites?.length??0),0),count);
      }
    }
  }finally{releaseSpecimen(id)}
});
