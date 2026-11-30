import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {make,records} from '../src/lib/registry-plate/implant-e.js';
const V=()=>new T.Vector3();
const model=id=>make(T,records['BTSD-'+id]);
const parts=(g,id)=>g.children.filter(m=>m.userData.registryPart===id);
const extent=m=>new T.Box3().setFromObject(m).getSize(V());
const near=(n,w,tol=1e-7)=>assert.ok(Math.abs(n-w)<tol,`${n} != ${w}`);
test('source records define all and only rendered part groups; materials and vertices finite',()=>{
 for(const r of Object.values(records)){
  const g=make(T,r);
  assert.ok(r.sources.every(s=>s.url.startsWith('https://')));
  assert.deepEqual(new Set(g.children.map(c=>c.userData.registryPart)),new Set(r.parts.map(x=>x[0])));
  for(const m of g.children){assert.ok(m.isMesh);for(const v of m.geometry.attributes.position.array)assert.ok(Number.isFinite(v));}
 }
});
test('ME-BIT direct: distinct measured bilayer, die footprint, and 2 tissue-facing square electrodes',()=>{
 const g=model('ACAD-0071'),pads=parts(g,'electrodes');assert.equal(pads.length,2);
 for(const p of pads){near(extent(p).x,1);near(extent(p).y,1);assert.ok(p.position.z>0);}
 near(Math.abs(pads[0].position.y-pads[1].position.y),2); // explicitly illustrative spacing convention
 for(const [k,thick] of [['metglas',.023],['pzt',.127]]){
  const [m]=parts(g,k);near(extent(m).x,4);near(extent(m).y,3);near(extent(m).z,thick);assert.ok(m.position.z<0);
 }
 const [a]=parts(g,'asic');near(extent(a).x,1);near(extent(a).y,.8);
});
test('2025 pig SCS: 16 bands, 2 consecutive connected, 14 not connected, 15 inter-contact gaps',()=>{
 const g=model('ACAD-0072'),a=parts(g,'connected'),unused=parts(g,'unused'),ins=parts(g,'insulation');
 assert.equal(a.length,2);assert.equal(unused.length,14);assert.equal(ins.length,15);
 const contacts=[...a,...unused].sort((i,j)=>i.position.z-j.position.z);
 for(let i=0;i<16;i++){const m=contacts[i];near(extent(m).z,3);near(extent(m).x,1.3);if(i)near(m.position.z-contacts[i-1].position.z,4);}
 near(extent(g).z,63);assert.ok(contacts.slice(0,2).every(x=>x.userData.registryPart==='connected'));
 assert.ok(ins.every(m=>Math.abs(extent(m).z-1)<1e-7));
});
test('128 rat STN has 600 µm inter-center pitch on both axes and four nominal 75 µm wires',()=>{
 const g=model('ACAD-0078');assert.equal(g.children.length,4);
 for(const m of g.children){near(extent(m).x,.075);near(extent(m).y,.075);near(extent(m).z,1);}
 const axes=['x','y'].map(key=>[...new Set(g.children.map(m=>m.position[key]))]);for(const a of axes){assert.equal(a.length,2);near(Math.abs(a[0]-a[1]),.6);}
});
test('MEND cutaway uses nm-to-mm scale, reported core and final ensemble dimensions, no virtual contacts',()=>{
 const g=model('ACAD-0080'),core=parts(g,'core')[0];near(extent(core).x,231e-6,1e-11);near(extent(core).z,31e-6,1e-11);
 near(extent(g).x,250e-6,1e-10);near(extent(g).z,50e-6,1e-11);
 assert.deepEqual(new Set(g.children.map(x=>x.userData.registryPart)),new Set(['core','ferrite','titanate']));
});
test('SenTiva: M1000 total envelope; 302-20 two electrical helices and separate passive tether',()=>{
 const g=model('FDA-0008'),can=new T.Box3();for(const k of ['case','header'])for(const item of parts(g,k))can.union(new T.Box3().setFromObject(item));
 const envelope=can.getSize(V());near(envelope.x,45);near(envelope.y,32);near(envelope.z,6.9,3e-7);
 for(const k of ['negative','positive','anchor'])assert.equal(parts(g,k).length,1);
 const centers=['negative','positive','anchor'].map(k=>new T.Box3().setFromObject(parts(g,k)[0]).getCenter(V()).y);near(centers[0]-centers[1],8,1e-6);near(centers[1]-centers[2],8,1e-6);
 for(const key of ['negative','positive']){const a=parts(g,key)[0].geometry.attributes.position;
 let smallest=Infinity;for(let i=0;i<a.count;i++)smallest=Math.min(smallest,Math.hypot(a.getX(i)-28,a.getZ(i)));near(smallest,1,2e-6);}
});
test('PZT MFB: two different, source-matched film footprints; 9 mm bipolar stereotrode',()=>{
 const g=model('ACAD-0079');
 for(const [k,l] of [['short',4.3],['long',5.4]]){const d=extent(parts(g,k)[0]);near(d.x,2);near(d.y,l,3e-7);}
 assert.equal(parts(g,'poles').length,2);for(const pole of parts(g,'poles'))near(extent(pole).y,9);
});
