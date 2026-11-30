import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {records,make} from '../src/lib/registry-plate/implant-b.js';
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<t,`${a} differs from expected ${b}`);
const size=m=>new T.Box3().setFromObject(m).getSize(new T.Vector3()).toArray();
test('all research B plates have published scope and selectable geometry for every clinical or teaching part',()=>{
 for(const r of Object.values(records)){
  const mesh=make(T,r);assert.deepEqual(new Set(mesh.children.map(c=>c.userData.registryPart)),new Set(r.parts.map(p=>p[0])));assert(r.documented&&r.assumptions&&r.omitted&&r.placement&&r.sources.length>=2);
  for(const m of mesh.children){assert(m.isMesh);assert(m.geometry.attributes.position.count>0);for(const x of m.geometry.attributes.position.array)assert(Number.isFinite(x));}
 }
});
test('A1x16 model preserves full shank, sixteen circular sites, registered distal offset and distinct center/edge spans',()=>{
 const g=make(T,records['BTSD-ACAD-0112']);const sites=g.getObjectByName('contacts'),a=sites.geometry.attributes.position;
 assert.equal(sites.userData.featureCount,16);near(a.getY(0),.05);near(a.getY(33),.15);near(a.getY(15*33)-a.getY(0),1.5);near(a.getX(1)-a.getX(0),.0075);
 const sz=size(g);near(sz[0],.123);near(sz[2],3);near(sz[1],.015023);assert.equal(g.getObjectByName('routes').userData.featureCount,16);
});
test('Type I NET contains 128 nominal pads over a 900 µm × 1.05 mm center lattice, separate from eight removable wires',()=>{
 const g=make(T,records['BTSD-ACAD-0049']);const sites=g.getObjectByName('contacts'),a=sites.geometry.attributes.position;assert.equal(sites.userData.featureCount,128);near(a.getX(1)-a.getX(0),.025);near(a.getY(2)-a.getY(0),.025);near(a.getY(4)-a.getY(0),.060);
 near(a.getY(15*4)-a.getY(0),.9);near(a.getX(16*4)-a.getX(0),.15);near(a.getX(7*16*4)-a.getX(0),1.05);
 assert.equal(g.children.filter(x=>x.name==='shuttles').length,8);assert.equal(g.children.filter(x=>x.name==='carrier').length,8);
});
test('MOTE bounds, unequal exposed contacts and relative differential spacing follow the 2025 version',()=>{
 const g=make(T,records['BTSD-ACAD-0081']),sz=size(g);near(sz[0],.370);near(sz[1],.020);near(sz[2],.070);
 const pts=['large','small'].map(k=>g.getObjectByName(k).userData.featureSamples[0]);near(pts[1].point[0]-pts[0].point[0],.29425);
 near(pts[0].size[0]*pts[0].size[1]*1e6,869.25);near(pts[1].size[0]*pts[1].size[1]*1e6,287.5);
 assert.equal(g.children.filter(c=>c.name==='pvled').length,1);
});
