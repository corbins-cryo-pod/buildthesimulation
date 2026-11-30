// Run from repository root: node tests/registry-peripheral-assemblies.mjs
import assert from 'node:assert/strict';
import * as T from 'three';
import {records,make} from '../src/lib/registry-plate/implant-c.js';
import {getPlateRecord} from '../src/lib/registry-plate/records.js';
import {loadPlateGeometry} from '../src/lib/registry-plate/geometry.js';
const near=(a,b,err=1e-6)=>assert.ok(Math.abs(a-b)<err,a+' ≠ '+b);
const parts=(r,k)=>r.children.filter(o=>o.userData.registryPart===k);
const raw=id=>{const rec=getPlateRecord(id);assert.equal(rec.kind,records[id].kind);const g=make(T,rec);g.updateMatrixWorld(true);return g;};
const box=g=>new T.Box3().setFromObject(g);
function hitsOnFace(mesh,x,y){
 const ray=new T.Raycaster(new T.Vector3(x,y,4),new T.Vector3(0,0,-1));return ray.intersectObject(mesh,false).length;
}
for(const [id,rec] of Object.entries(records)){
 const r=raw(id);
 assert.deepEqual([...new Set(r.children.map(m=>m.userData.registryPart))].sort(),rec.parts.map(p=>p[0]).sort(),id+' structural group map');
 for(const m of r.children){assert.ok(m.isMesh);assert.ok(m.geometry.getAttribute('position').array.every(Number.isFinite));}
 const view=await loadPlateGeometry(getPlateRecord(id));
 for(const p of view.parts){assert.ok(p.samples.length);assert.ok(!p.bounds.isEmpty());for(const s of p.samples){assert.ok(s.p.toArray().every(Number.isFinite));assert.ok(!s.bounds.isEmpty());}}
 assert.equal(view.parts.length,rec.parts.length);view.dispose();
}
{
 const g=raw('BTSD-IMBCI-0013');
 assert.equal(parts(g,'carriers').length,4);assert.equal(parts(g,'leads').length,4);assert.equal(parts(g,'tips').length,256);
 const seen=new Set();let prev;
 for(const tip of parts(g,'tips')){const{arrayOrdinal:a,row,col}=tip.userData;seen.add([a,row,col].join('.'));near(box(tip).max.z,1.5);if(col>0){near(tip.position.x-prev.position.x,.4);}prev=tip;}
 assert.equal(seen.size,256);for(const shank of parts(g,'shanks'))near(box(shank).min.z,0);
}
{
 const g=raw('BTSD-PNI-0009-02'),plate=parts(g,'wafer')[0];
 assert.equal(parts(g,'inner').length,4);assert.equal(parts(g,'outer').length,4);assert.equal(plate.geometry.parameters.shapes.holes.length,9);
 assert.equal(hitsOnFace(plate,0,0),0,'No solid membrane inside central transit zone');
 for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;assert.equal(hitsOnFace(plate,.7*Math.cos(a),.7*Math.sin(a)),0);}
 assert.ok(hitsOnFace(plate,.65,0)>0,'A spoke must separate adjoining zones');
 for(const sleeve of parts(g,'sleeves'))near(box(sleeve).max.z-box(sleeve).min.z,3);
}
{
 const g=raw('BTSD-IMBCI-00SCBH-01'),wel=parts(g,'walls');assert.equal(wel.length,37);
 for(const w of wel){const b=box(w);near(b.max.x-b.min.x,.010);near(b.max.z-b.min.z,.015);}
 const z=wel.filter(w=>Math.abs(w.position.y)<1e-6).sort((a,b)=>a.position.x-b.position.x);
 near(z[1].position.x-z[0].position.x,.015);
 const surface=parts(g,'field')[0];const data=surface.material.alphaMap.image.data;assert.equal(data[0],0,'Aperture is centered at integer UV');assert.equal(data[4*48],255,'Non-hole lattice between apertures');
 near(box(parts(g,'window')[0]).getSize(new T.Vector3()).x,7);near(box(parts(g,'die')[0]).getSize(new T.Vector3()).x,5);
}
{
 const one=raw('BTSD-PNI-0001');assert.equal(parts(one,'foil').length,1);near(box(parts(one,'outerWrap')[0]).getSize(new T.Vector3()).z,20);
 const four=raw('BTSD-PNI-0003');assert.equal(parts(four,'radialSites').length,4);
}
{
 const g=raw('BTSD-PNI-0009-01'),mesh=parts(g,'mesh')[0];assert.equal(parts(g,'gold').length,84);near(box(mesh).getSize(new T.Vector3()).z,.0009);
 for(const X of [-.25,.25])for(const Y of [-.25,.25])assert.equal(hitsOnFace(mesh,X,Y),0);assert.equal(hitsOnFace(mesh,0,0),0);
}
{
 const g=raw('BTSD-PNI-0010');const bands=parts(g,'pair').map(box).sort((a,b)=>a.min.x-b.min.x);assert.equal(bands.length,2);
 near(bands[0].max.x-bands[0].min.x,5);near(bands[1].max.x-bands[1].min.x,5);near(bands[1].min.x-bands[0].max.x,10);
}
console.log('PASS: '+Object.keys(records).length+' curated 3D assemblies, all interactive component mappings, reported dimensions, true open pores and unique contact topology.');
