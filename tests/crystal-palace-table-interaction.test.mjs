import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh,MeshBasicMaterial,BoxGeometry,Raycaster,Vector3,Matrix4} from 'three';
import {createTableInteraction} from '../src/lib/crystal-palace/table-interaction.js';

const v=(x,y,z)=>new Vector3(x,y,z);
const ray=(x,y)=>new Raycaster(v(x,y,3),v(0,0,-1),0,4);
function mesh(x,y,z,width=.12) {
  const m=new Mesh(new BoxGeometry(width,width,width),new MeshBasicMaterial());
  m.position.set(x,y,z);return m;
}
function setup() {
  const root=new Group(),stationId='prop-table-01';
  const drawer=new Group(),lamp=new Group(),head=new Group();
  root.add(drawer,lamp);lamp.add(head);
  drawer.position.x=-.6;lamp.position.x=.6;head.position.y=.5;
  drawer.add(mesh(0,0,0));lamp.add(mesh(.25,0,0));head.add(mesh(.25,0,0));
  const model={controls:[
    {object:drawer,stationId,partId:'drawer',label:'Drawer',type:'slide',axis:[0,0,1],min:0,max:.35},
    {object:lamp,stationId,partId:'lamp',label:'Lamp arm',type:'hinge',axis:[0,0,1],min:-1,max:1},
    {object:head,stationId,partId:'head',label:'Lamp shade',type:'hinge',axis:[0,0,1],min:-.5,max:.5},
  ],occluders:[]};
  let data={},commits=0;
  const equipment={pick:()=>null,reset:()=>true,begin:()=>null,restore:d=>{data=d;},snapshot:()=>structuredClone(data),dispose(){}};
  const targets=createTableInteraction({equipment,onCommit:()=>commits++});
  return {targets,model,drawer,lamp,head,equipment,commits:()=>commits};
}
test('drawer shares desktop and XR world-space contact contract and checkpoints only released poses',()=>{
  const {targets,model,drawer,commits}=setup();targets.attachTables(model);
  const hit=targets.pick(ray(-.6,0));
  assert.equal(hit.id,'prop-table-01/drawer');
  const action=targets.begin(hit);
  assert.equal(targets.begin(hit),null);
  action.update(new Matrix4().makeTranslation(0,0,.8).multiply(drawer.matrixWorld),hit.point.clone().add(v(0,0,.8)));
  assert.equal(drawer.position.z,.35);assert.deepEqual(targets.snapshot(),{});
  assert.equal(commits(),0);assert.equal(action.release(),true);assert.equal(action.release(),false);
  assert.equal(commits(),1);
  assert.deepEqual(targets.snapshot(),{'prop-table-01':{parts:{drawer:.35}}});
  const again=targets.begin(targets.pick(ray(-.6,0),{wholeStation:true}));
  again.update(new Matrix4().makeTranslation(0,0,-1).multiply(drawer.matrixWorld));again.cancel();
  assert.equal(drawer.position.z,.35);assert.equal(commits(),1);
  targets.reset(hit.id);assert.equal(drawer.position.z,0);assert.deepEqual(targets.snapshot(),{});
});
test('nested lamp pivots rotate about their hinges and restore after tables load',()=>{
  const {targets,model,head,lamp}=setup();
  const equipmentPose={'01-02':{pose:[1,0,0,.4]}};
  targets.restore({...equipmentPose,'prop-table-01':{parts:{lamp:.45}}});targets.attachTables(model);
  assert.ok(Math.abs(lamp.rotation.z-.45)<1e-7);
  const p=head.children[0].getWorldPosition(v()),hit=targets.pick(ray(p.x,p.y));
  assert.equal(hit.partId,'head');
  const grip=targets.begin(hit);
  const pivot=head.getWorldPosition(v());
  grip.update(head.matrixWorld.clone(),hit.point.clone().sub(pivot).applyAxisAngle(v(0,0,1),1.4).add(pivot));
  assert.ok(Math.abs(head.rotation.z-.5)<1e-6);grip.release();
  assert.deepEqual(targets.snapshot(),{...equipmentPose,'prop-table-01':{parts:{lamp:.45,head:.5}}});
});
test('fixed table bodies block picks in both modes and foreground equipment blocks table controls',()=>{
  const {targets,model,equipment}=setup();
  const tabletop=mesh(-.6,0,.25,.2);model.occluders.push(tabletop);targets.attachTables(model);
  assert.equal(targets.pick(ray(-.6,0)),null);assert.equal(targets.pick(ray(-.6,0),{wholeStation:true}),null);
  const behind={stationId:'01-01',id:'01-01',distance:3.1};
  equipment.pick=()=>behind;assert.equal(targets.pick(ray(-.6,0)),null);
  const near={...behind,distance:1.4};equipment.pick=()=>near;
  assert.equal(targets.pick(ray(-.6,0)),near);
  model.occluders=[];targets.attachTables(model);equipment.pick=(_,mode)=>mode.wholeStation ? near : null;
  assert.equal(targets.pick(ray(-.6,0)),null);
  const blocked=createTableInteraction({equipment:{...equipment,pick:()=>null},tableOccluded:()=>true});
  blocked.attachTables(model);assert.equal(blocked.pick(ray(-.6,0)),null);
});

test('every modeled drawer, shelf and lamp handle has an exposed pickup surface',async()=>{
  const [{createTableLayout},{createTableModel},{readFile}]=await Promise.all([
    import('../src/lib/crystal-palace/table-layout.js'),import('../src/lib/crystal-palace/table-model.js'),import('node:fs/promises')
  ]);
  async function data(name) {
    const url=new URL('../public/models/crystal-palace-vr/'+name+'.json',import.meta.url);
    return JSON.parse(await readFile(url,'utf8'));
  }
  const [footprints,nav]=await Promise.all([data('equipment-footprints'),data('navigation')]);
  const {cupFootprint,cupId,cupView}=await import('../src/lib/crystal-palace/coffee-cup.js');
  footprints.stations[cupId]=cupFootprint;
  const viewURL=new URL('../src/lib/crystal-palace/control-viewpoints.json',import.meta.url);
  const controlViews=JSON.parse(await readFile(viewURL,'utf8'));
  const model=createTableModel(createTableLayout(footprints,nav,[...controlViews,cupView]));
  const targets=createTableInteraction({equipment:{pick:()=>null,dispose(){}}});
  targets.attachTables(model);
  try {
    const types=new Set();
    for (const control of model.controls) {
      types.add(control.type);
      const front=v(0,0,1).transformDirection(control.object.matrixWorld);
      const angles=[front,v(1,.3,0).normalize(),v(-1,.3,0).normalize(),v(0,.3,-1).normalize()];
      const found=control.object.children.filter(mesh=>mesh.isMesh).some(mesh=>{
        const center=mesh.geometry.boundingBox.getCenter(v()).applyMatrix4(mesh.matrixWorld);
        return angles.some(direction=>{
          const raycaster=new Raycaster(center.clone().addScaledVector(direction,.6),direction.clone().negate(),0,1);
          const hit=targets.pick(raycaster);
          return hit?.partId===control.partId && hit.stationId===control.stationId;
        });
      });
      assert.ok(found,'No exposed grip on '+control.label);
    }
    assert.deepEqual(types,new Set(['slide','hinge']));
  } finally {targets.dispose();model.dispose();}
});
