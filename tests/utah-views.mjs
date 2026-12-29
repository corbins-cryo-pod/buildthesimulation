import assert from 'node:assert/strict';
import test from 'node:test';
import {getPlateRecord} from '../src/lib/registry-plate/records.js';
import {loadPlateGeometry} from '../src/lib/registry-plate/geometry.js';
import {buildDeviceMesh} from '../src/lib/devices/geometry.js';
import {getDeviceModel,getContactGeometry} from '../src/lib/devices/catalog.js';
import {loadSpecimen,labInputs,assembly,project,preset,surfaceBuffer} from '../src/lib/crystal-palace/imaging/atlas/loader.mjs';
import {getCortexContacts,getCortexImplantModel} from '../src/lib/cortex/implants.js';
import {Box3,Vector3,Matrix4} from 'three';
const id='BTSD-0001',spec=loadSpecimen(id),lab=labInputs(spec),m=getDeviceModel(id);
test('Registry and conventional views agree with atlas, lab inputs and Cortex r1',async()=>{
  const mesh=buildDeviceMesh(m),plate=await loadPlateGeometry(getPlateRecord(id));
  const catalog=getContactGeometry(m),cortex=getCortexContacts(getCortexImplantModel(id));
  const c=plate.parts.find(g=>g.id==='contacts'),tips=c.group.children[0];
  assert.equal(plate.parts.length,6);assert.equal(c.count,100);
  const box=new Box3().setFromObject(plate.root);
  assert(Math.abs(box.min.z+.20134)<1e-6);assert(Math.abs(box.max.z-1.5)<1e-6);
  for(const a of lab.sites){
    const i=a.index,t=mesh.contacts.children[i],M=new Matrix4();
    assert.equal(t.name,a.id);assert.equal(t.userData.terminal,a.terminal);
    assert.equal(catalog[i].id,a.id);assert.equal(cortex[i].id,a.id);assert.equal(cortex[i].channel,null);
    tips.getMatrixAt(i,M);assert.equal(tips.userData.instanceSites[i],a.id);
    const hi=t.geometry.attributes.position;
    let k=0;for(let j=1;j<hi.count;j++)if(hi.getZ(j)>hi.getZ(k))k=j;
    const v=new Vector3().fromBufferAttribute(hi,k);
    const reg=v.clone().applyMatrix4(M).toArray(),live=v.clone().add(t.position).toArray();
    for(const loc of [catalog[i].positionMm,cortex[i].positionMm,reg,live])
      a.center.forEach((n,l)=>assert(Math.abs(n-loc[l]*1000)<.001));
  }
  console.log(plate.parts.map(v=>[v.title,v.count]),'mm',box.min.toArray(),box.max.toArray());
  plate.dispose();
});
test('Apex is visible at startup, same instance and focus path through five fields',()=>{
  for(const [w,h] of [[791,559],[390,417]]){
    const p={...preset(spec,'corner','sem',0,w/h),w,h,sem:true};
    const [x,y]=project(spec.sites[0].center,p);
    assert(y/h>=2/3&&y/h<1);
    const read=surfaceBuffer(spec,p);
    const row=new Set();
    for(const code of new Set(read.hit))if(code>=0)row.add(read.items[Math.floor(code/3)].obj.siteId);
    assert(row.has('r1-c0'));assert(row.has('r0-c0'));
    console.log('corner',w,h,[x,y],y/h);
    for(const field of ['corner','row','edge','tip','root']){
      const stage={...preset(spec,field,'sem',0,w/h),w,h};
      const b=surfaceBuffer(spec,stage);
      const ids=new Set(Array.from(new Set(b.hit)).filter(c=>c>=0).map(c=>b.items[Math.floor(c/3)].obj.siteId));
      assert(ids.has('r0-c0'),field);
      if(field==='row')assert(ids.has('r0-c1')&&ids.has('r0-c2'));
    }
  }
});
