import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {records, make} from '../src/lib/registry-plate/sensory.js';

const get=(id)=>make(T,records[id]);
const near=(a,b,t=1e-5)=>assert.ok(Math.abs(a-b)<t,`expected ${a} ≈ ${b}`);
const size=(m)=>new T.Box3().setFromObject(m).getSize(new T.Vector3()).toArray();

test('each sensory record maps all declared selectable geometry and cites source/limits',()=>{
 for (const r of Object.values(records)){
  const m=make(T,r);const used=new Set(m.children.map(n=>n.userData.registryPart));assert.deepEqual(used,new Set(r.parts.map(p=>p[0])));
  assert.ok(r.scope && r.assumptions && r.omitted && r.placement && r.sources.length>=2);
  assert.ok(size(m).every(x=>Number.isFinite(x)&&x>0));
 }
});
test('Orion uses 60 clustered sites on ten rows with original macro-site spacings',()=>{
 const g=get('BTSD-FDA-0017'),m=g.getObjectByName('contacts');assert.equal(m.userData.featureCount,2220);assert.equal(m.userData.groupCount,60);
 const pos=m.geometry.attributes.position;const rows=new Map();const nodes=[];
 for(let i=0;i<60;i++){// Each microcontact comprises a center plus 16 perimeter vertices.
  let x=0,y=0;for(let j=0;j<37;j++){const k=(i*37+j)*17;x+=pos.getX(k);y+=pos.getY(k);}
  x/=37;y/=37;const key=Math.round(y*1e4);rows.set(key,[...(rows.get(key)||[]),x]);nodes.push([x,y]);
 }
 assert.equal(rows.size,10);let min=Infinity;for(let i=0;i<60;i++)for(let j=i+1;j<60;j++)min=Math.min(min,Math.hypot(nodes[i][0]-nodes[j][0],nodes[i][1]-nodes[j][1]));near(min,3);
 for(const xs of rows.values()){xs.sort((a,b)=>a-b);for(let i=1;i<xs.length;i++)near(xs[i]-xs[i-1],4.2);}
 near(pos.getX(1)-pos.getX(0),.1); // circle radius 0.1 mm = 200 µm diameter
});
test('NeuroCam preserves pad dimensions, full pitch and the <30 µm stack bound',()=>{
 const g=get('BTSD-ACAD-0094'),m=g.getObjectByName('contacts');assert.equal(m.userData.featureCount,4096);const a=m.geometry.attributes.position;near(a.getX(1)-a.getX(0),.070);near(a.getY(2)-a.getY(0),.135);near(a.getX(4)-a.getX(0),.15);near(a.getY(64*4)-a.getY(0),.15);
 assert.equal(g.getObjectByName('rows').userData.featureCount,64);assert.equal(g.getObjectByName('columns').userData.featureCount,64);
 const [w,h,d]=size(g);near(w,9.6);near(h,9.6);assert.ok(d>.025 && d<.030);
});
test('ABI uses source-scoped enclosures and does not register unverified disk coordinates on carrier',()=>{
 const g=get('BTSD-ACAD-0034');const [w,h,d]=size(g.getObjectByName('carrier'));near(w,9.9);near(h,3.5);near(d,.7);const [a,b,c]=size(g.getObjectByName('case'));near(a,23.5);near(b,22);near(c,3.9);const m=g.getObjectByName('contacts');assert.equal(m.userData.featureCount,21);const pos=m.geometry.attributes.position;near(pos.getX(1)-pos.getX(0),.35);
 const carrierBounds=new T.Box3().setFromObject(g.getObjectByName('carrier')),contactBounds=new T.Box3().setFromObject(m);assert.ok(!carrierBounds.intersectsBox(contactBounds));
});
test('MNIS preserves oxide, pitch and active-cell geometry without exposed contacts',()=>{
 const g=get('BTSD-ACAD-0100'),nodes=g.children.filter(n=>n.name==='nodes');assert.equal(nodes.length,16);near(nodes[1].position.x-nodes[0].position.x,1.02);near(nodes[4].position.y-nodes[0].position.y,1.02);
 const [a,b,c]=size(nodes[0]);near(a,.220);near(b,.300);near(c,.000220,1e-8);
 const gate=g.getObjectByName('gates');near(size(gate)[1],.2);near(size(gate)[2],.00005,1e-8);
 const barrier=g.getObjectByName('barrier');near(size(barrier)[0],3.28);near(size(barrier)[1],3.36);near(size(barrier)[2],.0003,1e-8);assert.ok(new T.Box3().setFromObject(barrier).min.z>=new T.Box3().setFromObject(gate).max.z);
});
test('MERF has true-scale 20 mm shanks, tip eyes and 64 sites on each distal edge',()=>{
 const g=get('BTSD-ACAD-0087');near(size(g)[1],20);assert.equal(g.children.filter(n=>n.name==='eyes').length,2);for(const n of g.children.filter(n=>n.name==='eyes')){assert.equal(n.geometry.parameters.shapes.holes.length,1);near(n.userData.holeDiameter,.020);}
 const m=g.getObjectByName('contacts');assert.equal(m.userData.featureCount,128);const a=m.geometry.attributes.position;
 near(a.getY(63*33)-a.getY(0),1.89);near(a.getY(33)-a.getY(0),.030);near(a.getX(1)-a.getX(0),.0125);near(a.getY(64*33),a.getY(0));assert.ok(a.getY(63*33)<-8);
});
test('Nurotron manufacturer dimensions stay separate from other ABI models',()=>{
 const g=get('BTSD-ACAD-0092'),p=g.getObjectByName('carrier'),m=g.getObjectByName('contacts');near(size(p)[0],5.5);near(size(p)[1],3.5);assert.equal(m.userData.featureCount,16);const v=m.geometry.attributes.position;near(v.getX(1)-v.getX(0),.275);assert.ok(!new T.Box3().setFromObject(p).intersectsBox(new T.Box3().setFromObject(m)));
});
