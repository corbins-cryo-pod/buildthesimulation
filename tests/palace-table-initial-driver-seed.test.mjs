import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {createApprovedPalaceLayout} from '../src/lib/crystal-palace/table-layout.js';
import {createTableModel} from '../src/lib/crystal-palace/table-model.js';
import {cupId,cupFootprint,cupView} from '../src/lib/crystal-palace/coffee-cup.js';
import {looseFootprints,handlingView} from '../src/lib/crystal-palace/palace-loose-items.js';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const f=read('../public/models/crystal-palace-vr/equipment-footprints.json'),nav=read('../public/models/crystal-palace-vr/navigation.json'),views=read('../src/lib/crystal-palace/control-viewpoints.json'),saved=read('../src/lib/crystal-palace/approved-furniture-layout.json');
const plan=createApprovedPalaceLayout({...f,stations:{...f.stations,[cupId]:cupFootprint,...looseFootprints}},nav,[...views,cupView,handlingView],saved);
const row=(m,i)=>Array.from(m.instanceMatrix.array.slice(i*16,i*16+16));
const eq=(a,b)=>a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
const stamp=ms=>ms.map(m=>({rows:new Float32Array(m.instanceMatrix.array),version:m.instanceMatrix.version,ranges:m.instanceMatrix.updateRanges.map(r=>[r.start,r.count])}));
function make(t){
 const scene=new T.Scene(),table=createTableModel(plan);scene.add(table.group);scene.updateMatrixWorld(true);
 const ms=table.group.children.filter(n=>n.isInstancedMesh);
 assert.equal(ms.length,15);assert.equal(ms.reduce((a,m)=>a+m.count,0),3782);
 t.after(()=>table.dispose());
 return {scene,table,ms};
}
function rowDigest(ms){const h=createHash('sha256');for(const m of ms){const a=m.instanceMatrix.array;h.update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength));}return h.digest('hex');}
function measure({ms}){
 const s=stamp(ms);return {ranges:s.reduce((a,x)=>a+x.ranges.length,0),versionSum:s.reduce((a,x)=>a+x.version,0)};
}
function movingRows({table,ms},controlObjects){
 // Independent exact row matching using each actual original hit-proxy
 // geometry/parent world + authored local proxy matrix, not source internals.
 const records=[];
 for(const control of table.controls.filter(c=>controlObjects.includes(c.object))){
  for(const proxy of control.object.children.filter(n=>n.isMesh)){
   const want=[...new Float32Array(new T.Matrix4().multiplyMatrices(control.object.matrixWorld,proxy.matrix).elements)];
   const matches=[];
   for(const [mi,m] of ms.entries())if(m.geometry===proxy.geometry)
    for(let i=0;i<m.count;i++)if(eq(row(m,i),want))matches.push({mi,i});
   assert.equal(matches.length,1,'actual proxy maps to exactly one source row: '+control.label);
   records.push({...matches[0],object:control.object,proxy});
  }
 }
 assert.equal(new Set(records.map(r=>r.mi+':'+r.i)).size,records.length);
 return records;
}
function assertMovement(q,before,affected,changed){
 const expect=new Map(affected.map(r=>[r.mi+':'+r.i,[...new Float32Array(new T.Matrix4().multiplyMatrices(r.object.matrixWorld,r.proxy.matrix).elements)]]));
 const after=stamp(q.ms);let touched=0;
 for(const [mi,m] of q.ms.entries()){
  const actual=after[mi],previous=before[mi],rangeNew=actual.ranges.slice(previous.ranges.length),expectedRanges=[];
  for(let i=0;i<m.count;i++){
   const target=expect.get(mi+':'+i),old=Array.from(previous.rows.slice(i*16,i*16+16)),value=row(m,i);
   if(target){assert.ok(eq(value,target));assert.ok(!eq(value,old),'actual selected source pose changed');expectedRanges.push([i*16,16]);touched++;}
   else assert.ok(eq(value,old),'unaffected instance row changed');
  }
  assert.deepEqual(rangeNew.slice().sort((a,b)=>a[0]-b[0]),expectedRanges);
  assert.deepEqual(actual.ranges.slice(0,previous.ranges.length),previous.ranges);
  assert.equal(actual.version-previous.version,expectedRanges.length);
 }
 assert.equal(touched,affected.length);assert.ok(touched>0);console.log(changed,JSON.stringify({rows:touched,...measure(q)}));
 return after;
}
function descendants(table,node){
 return table.controls.filter(c=>{for(let x=c.object;x;x=x.parent)if(x===node)return true;return false;}).map(c=>c.object);
}
test('actual initial authored table row bytes unchanged, first and second normal no-move update adds no ranges or version',t=>{
 const q=make(t),initial=stamp(q.ms);
 // Independently observed exact unchanged old dcf3 corpus before and
 // after the redundant initial normal update, not a GPU/renderer digest.
 assert.equal(rowDigest(q.ms),'b902de844847aa00b8c3b97cf2c546759e5de4f79c5f2bc8d3af8a54051664a6');
 assert.deepEqual(measure(q),{ranges:0,versionSum:0});q.table.updateLights();const first=stamp(q.ms);
 console.log('initial unchanged actual source rows',JSON.stringify(measure(q)));
 assert.deepEqual(first,initial);q.table.updateLights();assert.deepEqual(stamp(q.ms),initial);
});
test('actual pre-first drawer move and later lamp swivel still write exact affected source rows and no other range',t=>{
 const q=make(t),drawer=q.table.controls.find(c=>c.label.includes('16-05')&&c.type==='slide'),lamp=q.table.controls.find(c=>c.partId==='lampTurn');
 assert.ok(drawer&&lamp);let initial=stamp(q.ms),affected=movingRows(q,[drawer.object]);
 drawer.object.position.z+=Math.min(.04,drawer.max/2);q.scene.updateMatrixWorld(true);q.table.updateLights();
 let after=assertMovement(q,initial,affected,'pre-first actual 16-05 drawer');
 q.table.updateLights();assert.deepEqual(stamp(q.ms),after);
 affected=movingRows(q,descendants(q.table,lamp.object));initial=after;
 lamp.object.rotation.y+=.15;q.scene.updateMatrixWorld(true);q.table.updateLights();
 after=assertMovement(q,initial,affected,'later actual lamp swivel with nested arms');q.table.updateLights();assert.deepEqual(stamp(q.ms),after);
});
test('actual driver parent translation before first update remains an actual changed-world row update',t=>{
 const q=make(t),drawer=q.table.controls.find(c=>c.label.includes('16-05')&&c.type==='slide'),parent=drawer.object.parent;
 const affected=movingRows(q,descendants(q.table,parent)),initial=stamp(q.ms);
 parent.position.x+=.02;q.scene.updateMatrixWorld(true);q.table.updateLights();
 const after=assertMovement(q,initial,affected,'actual 16-05 driver parent movement');q.table.updateLights();assert.deepEqual(stamp(q.ms),after);
});
