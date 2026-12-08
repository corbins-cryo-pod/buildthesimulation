import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Box3, Matrix4, Raycaster, Vector3} from 'three';
import {createApprovedPalaceLayout, createRevisedPalaceLayout} from '../src/lib/crystal-palace/table-layout.js';
import {createTableModel} from '../src/lib/crystal-palace/table-model.js';
import {createTableInteraction} from '../src/lib/crystal-palace/table-interaction.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';

const json=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const n=json('../public/models/crystal-palace-vr/navigation.json'), f=json('../public/models/crystal-palace-vr/equipment-footprints.json');
const controls=json('../src/lib/crystal-palace/control-viewpoints.json'),saved=json('../src/lib/crystal-palace/approved-furniture-layout.json');
const p=createApprovedPalaceLayout(f,n,controls,saved),nav=navigationFromData(n,p.sourceFootprints,p,p.revisedFootprints.stations);
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z);
const shapeChecks=[
  ['custom:7','crescent','cabinet'],['custom:12','clipped','bridge'],['custom:13','round','pedestal'],
  ['custom:18','taper','cabinet'],['custom:25','clipped','trestle'],['custom:33','asymmetric','rail'],
];
test('derived furniture uses distinct profiles without moving the owner placements or clearing equipment from tops',()=>{
  const t=new Map(p.tables.map(v=>[v.id,v]));
  const base=new Map(createRevisedPalaceLayout(f,n,controls).tables.map(v=>[v.id,v]));
  assert.equal(p.audit.tables,14);
  for(const r of saved.tables.filter(r=>r.kind!=='device')){
    const fit=t.get(r.id);
    assert.equal(fit.row[0],r.x);assert.equal(fit.row[1],r.z);
    assert.equal(fit.row[4],r.yaw+(r.kind==='custom'?0:base.get(r.id).row[4]));
    assert.ok(fit.profile.trim>0&&fit.polygon.length>=4,r.id+' material contour fit');
    assert.ok(fit.modules.some(m=>Object.keys(m.storageAccess).length));
  }
  assert.equal(new Set(p.tables.flatMap(t=>t.profile?.style??[])).size,6);
  for(const [id,cut,style] of shapeChecks){
    assert.equal(t.get(id).profile.cut,cut);assert.equal(t.get(id).profile.style,style);
  }
  for(const r of saved.tables.filter(r=>r.kind==='device'&&r.source!=='atrium-workstation')){
    const row=p.revisedFootprints.stations[r.source];
    assert.deepEqual([row[0],row[1],row[6]], [r.x,r.z,r.y]);
  }
  const both=p.tables.flatMap(t=>t.modules).filter(m=>m.storageAccess?.front&&m.storageAccess?.rear);
  assert.ok(both.length>=18);
  assert.ok(p.extensions.length<210,'inward profile fits do not flood navigation/physics with new collision cells');
});

function station(){
  let restored={};
  const equipment={pick:()=>null,begin:()=>null,reset:()=>false,restore:s=>{restored=s;},snapshot:()=>restored,dispose(){}};
  const targets=createTableInteraction({equipment,tableOccluded:nav.blocksGrab});
  const model=createTableModel(p);targets.attachTables(model);
  const slides=model.controls.filter(c=>c.type==='slide');
  const key=c=>c.stationId+'/'+c.partId;
  function find(c,{standingOnly=false}={}){
    const grip=V(...c.object.userData.grip).applyMatrix4(c.object.matrixWorld);
    const d=V(0,0,1).transformDirection(c.object.matrixWorld),side=V(-d.z,0,d.x);
    for(const y of standingOnly?[1.62]:[1.62,1.18,.78,.60])for(const reach of [.45,.56,.68,.79,.89,.98])for(const u of [0,.14,-.14,.24,-.24]){
      const from=grip.clone().addScaledVector(d,reach).addScaledVector(side,u);from.y=y;
      if(nav.floorAt(from.x,from.z,0)===null)continue;
      const ray=new Raycaster(from,grip.clone().sub(from).normalize(),.001,2);
      const hit=targets.pick(ray);
      if(hit?.id===key(c))return hit;
    }
    return null;
  }
  return {targets,model,slides,key,find};
}
test('every fitted drawer is reachable from a real aisle with a desktop or controller ray',()=>{
  const {targets,model,slides,find}=station();
  try{
    const rear=slides.filter(c=>c.object.userData.face==='rear');
    assert.ok(rear.length>=55);
    assert.ok(slides.length>=195);
    for(const c of slides)assert.ok(find(c),'unreachable '+c.label+' '+c.partId);
    for(const c of rear)assert.ok(c.max>=.09,'visible drawer is not a dummy');
  }finally{targets.dispose();model.dispose();}
});
test('opposing physical drawers have disjoint boxes, travel outward independently, and round-trip saved state',()=>{
  const {targets,model,slides,find,key}=station();
  try{
    const rear=slides.find(c=>c.object.parent.userData.tableId==='custom:25'&&c.partId==='drawerRear1');
    const front=slides.find(c=>c.stationId===rear.stationId&&c.partId==='drawer1');
    assert.ok(front);
    const frontAxis=V(0,0,1).transformDirection(front.object.matrixWorld);
    const rearAxis=V(0,0,1).transformDirection(rear.object.matrixWorld);
    assert.ok(frontAxis.dot(rearAxis)<-.999);
    const homes=[front,rear].map(c=>c.object.getWorldPosition(V()));
    for(const [i,c] of [front,rear].entries()){
      const axis=i?rearAxis:frontAxis,hit=find(c);
      assert.ok(hit);
      const held=targets.begin(hit),d=axis.clone().multiplyScalar(1);
      if(i===0)held.update(c.object.matrixWorld.clone(),hit.point.clone().add(d)); // desktop contact drag
      else held.update(new Matrix4().makeTranslation(...d).multiply(c.object.matrixWorld)); // XR controller motion
      assert.equal(held.release(),true);
      assert.ok(Math.abs(c.object.getWorldPosition(V()).sub(homes[i]).dot(axis)-c.max)<1e-6);
    }
    assert.ok(!new Box3().setFromObject(front.object).intersectsBox(new Box3().setFromObject(rear.object)));
    const saved=targets.snapshot(),parts=saved[rear.stationId].parts;
    assert.equal(parts[front.partId],front.max);assert.equal(parts[rear.partId],rear.max);
    assert.ok(targets.reset(key(front)));
    assert.equal(targets.snapshot()[rear.stationId].parts[rear.partId],rear.max);
    targets.restore(JSON.parse(JSON.stringify(saved)));
    assert.deepEqual(targets.snapshot(),saved);
    assert.ok(front.object.getWorldPosition(V()).distanceTo(homes[0])>0.12);
    model.updateLights(); // the same path uploads articulated hardware matrices to GPU batches
  }finally{targets.dispose();model.dispose();}
});
