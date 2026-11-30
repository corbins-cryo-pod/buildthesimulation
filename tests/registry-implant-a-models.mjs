import * as T from 'three';
import assert from 'node:assert/strict';
import test from 'node:test';
import {records,make,makeTissue} from '../src/lib/registry-plate/implant-a.js';

const near=(a,b,t=1e-5)=>assert(Math.abs(a-b)<t,`expected ${b} ± ${t}, received ${a}`);
const part=(g,k)=>g.children.filter(o=>o.userData.registryPart===k);
const size=m=>new T.Box3().setFromObject(m,true).getSize(new T.Vector3()).toArray();
const build=kind=>make(T,Object.values(records).find(r=>r.kind===kind));
const unique=(s)=>[...new Set(s)].sort((a,b)=>a-b);
test('eight cited scientific plates expose every selectable group and finite geometry; anatomical overlays are explicitly schematic',()=>{
 assert.equal(Object.keys(records).length,8);
 for(const r of Object.values(records)){
  assert(r.sources.length>=2&&r.sources.every(s=>new URL(s.url).protocol==='https:'));
  assert(r.documented&&r.assumptions&&r.scope&&r.placement&&r.omitted);
  const g=make(T,r),models=new Set(),keys=new Set(r.parts.map(a=>a[0]));g.traverse(o=>{
   if(!o.isMesh)return;const key=o.userData.registryPart;assert(keys.has(key));models.add(key);
   const p=o.geometry.attributes.position;assert(p.count);for(const v of p.array)assert(Number.isFinite(v));for(const v of o.geometry.index?.array||[])assert(v>=0&&v<p.count);
  });
  assert.deepEqual(models,keys,r.kind);const bounds=size(g);
  const tissue=makeTissue(T,r);assert(tissue.object.children.length&&tissue.point.isVector3);assert.match(tissue.note,/^\*.+\*$/);tissue.dispose();assert.deepEqual(size(g),bounds);
 }
});
test('ActiGait: 23 mm hollow cuff, 4.5 mm lumen, four orthogonal triplets, eight cable conductors and measured case',()=>{
 const g=build('actigait-cuff');const sleeve=part(g,'sleeve')[0],a=sleeve.geometry.attributes.position;
 const x=[],radius=[];for(let i=0;i<a.count;i++){x.push(a.getX(i));radius.push(Math.hypot(a.getY(i)+10,a.getZ(i)));}
 near(Math.max(...x)-Math.min(...x),23);near(Math.min(...radius)*2,4.5);
 const directions=[];for(const k of ['a','b','c','d']){const points=part(g,k);assert.equal(points.length,3);assert.equal(unique(points.map(c=>c.position.x)).length,3);directions.push(new T.Vector2(points[0].position.y+10,points[0].position.z).normalize());}
 directions.forEach((p,i)=>near(p.dot(directions[(i+1)%4]),0));assert.equal(part(g,'wires').length,8);
 size(part(g,'body')[0]).forEach((v,i)=>near(v,[60,30,6.2][i]));
});
test('INBRAIN: 12 composite macrocontacts versus 48 independently depicted microcontacts; 40:1 diameter',()=>{
 const g=build('inbrain-gci'),mac=part(g,'macro'),mic=part(g,'micro');assert.equal(mac.length,12);assert.equal(mic.length,48);
 near(size(mac[0])[0],1);near(size(mic[0])[0],.025);near(size(mac[0])[0]/size(mic[0])[0],40);
 const mosaic=part(g,'mosaic');assert.equal(mosaic.length,1);assert(mosaic[0].geometry.attributes.position.count>700*12);
});
test('WIMAGINE human configuration: exact 64 positions at 4 mm AP × 4.5 mm ML, 2 mm openings, five extra reference sites',()=>{
 const g=build('wimagine-cranial'),display=part(g,'record');assert.equal(display.length,64);assert.equal(part(g,'refs').length,5);
 const xs=unique(display.map(o=>o.position.x)),ys=unique(display.map(o=>o.position.y));assert.equal(xs.length,8);assert.equal(ys.length,8);
 for(let i=1;i<8;i++){near(xs[i]-xs[i-1],4.5);near(ys[i]-ys[i-1],4);}
 near(size(display[0])[0],2);near(size(g)[0],50);near(size(g)[2],12,.01);
});
test('Kennedy: open truncated cone retains both lumen apertures and three distinct internal termini',()=>{
 const g=build('kennedy-cone'),glass=part(g,'glass')[0],p=glass.geometry.attributes.position;
 let radii=[[],[]];for(let i=0;i<p.count;i++)radii[p.getX(i)>0?1:0].push(Math.hypot(p.getY(i),p.getZ(i)));
 near(size(glass)[0],1.75);near(Math.min(...radii[0])*2,.05);near(Math.min(...radii[1])*2,.25);
 assert.equal(part(g,'tips').length,3);assert.equal(part(g,'ins').length,3);
 for(const o of part(g,'tips'))assert(o.position.x>-.875&&o.position.x<.875);
});
test('Transient pressure sensor preserves active die dimensions and physical trench depth rather than a fictitious electrode array',()=>{
 const g=build('pressure-cavity');const dims=size(g);dims.forEach((v,i)=>near(v,[2,1,.08][i],.0004));
 const floor=part(g,'cavity')[0],fl=size(floor);near(fl[0],.8);near(fl[1],.67);
 near(new T.Box3().setFromObject(part(g,'substrate')[0]).max.z-new T.Box3().setFromObject(floor).max.z,.03);
 assert(size(part(g,'gauge')[0])[2]<.001);
});
test('NEO: two four-site epidural strips, 3.2 mm contact diameter, 8 mm pitch, 25 mm wireless housing',()=>{
 const g=build('neo-epidural'),p=part(g,'pads');assert.equal(part(g,'strip').length,2);assert.equal(p.length,8);
 for(const y of unique(p.map(o=>o.position.y))){
  const row=p.filter(o=>o.position.y===y).sort((a,b)=>a.position.x-b.position.x);assert.equal(row.length,4);
  row.forEach((o,i)=>{near(size(o)[0],3.2);if(i)near(o.position.x-row[i-1].position.x,8);});
 }
 near(size(part(g,'pack')[0])[0],25);
});
const partSize=(g,key)=>{let group=new T.Group();part(g,key).forEach(m=>group.add(m.clone()));return size(group);};
test('Borton: 104 physical feedthroughs, 100 cortical elements, 29.2 mm window and case envelope',()=>{
 const g=build('borton-sealed');partSize(g,'body').forEach((v,i)=>near(v,[56,42,9][i]));near(size(part(g,'window')[0])[0],29.2);assert.equal(part(g,'pins').length,104);
 assert.equal(part(g,'mea').filter(m=>m.geometry.type==='ConeGeometry').length,100);assert.equal(part(g,'board').length,2);
 const a=size(part(g,'chips')[0]),d=size(part(g,'chips')[1]);near(a[0],5.2);near(a[1],4.9);near(d[0],2);near(d[1],2);
});
test('Yin: external 52 × 44 × 30 mm headstage above pedestal with separate acquisition and RF boards; no fictional built-in probe',()=>{
 const g=build('yin-headstage');partSize(g,'case').forEach((v,i)=>near(v,[52,44,30][i]));assert.equal(part(g,'mea').length,0);
 assert(part(g,'tx').length&&part(g,'amp').length);assert(part(g,'cell').length);assert(part(g,'socket')[0].position.z>part(g,'pedestal')[0].position.z);
});
