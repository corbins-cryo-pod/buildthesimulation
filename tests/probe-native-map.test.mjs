import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BoxGeometry,Group,Mesh} from 'three';
import {lines,resolve} from '../public/simulations/foundry/probe-catalog.js';
import {nativeModel,nativePose,nativeStep,nativeTarget} from '../public/simulations/foundry/probe-native-map.js';

const packages=JSON.parse(readFileSync(new URL('../src/lib/crystal-palace/instrument-packages.json',import.meta.url)));
const steps=lines.flatMap(l=>l.steps);
const root=(...names)=>({getObjectByName:name=>names.includes(name)?{name}:undefined});
const vector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);

test('All Foundry branches resolve to registered instruments or explicit records',()=>{
  assert.equal(lines.length,29);
  assert.equal(steps.length,346);
  const counts={native:0,staged:0,record:0},cues=new Set();
  for(const step of steps){
    const info=nativeStep(step);
    counts[info.kind]++;
    assert.equal(info.id,step.station);
    assert.equal(info.requestedId,step.equipmentId||null);
    assert.ok(packages[info.id]?.entry,info.id);
    assert.ok(info.reason&&info.title&&info.role);
    if(!step.equipmentId||step.nonphysical||step.mode==='external')assert.equal(info.kind,'record');
    else assert.equal(info.id,step.equipmentId);
    if(info.target){
      assert.equal(info.kind,'staged');
      assert.ok(vector(info.target)&&info.targetNode&&info.targetLabel);
      const matching=root(info.targetNode);
      assert.equal(nativeModel(step,[root('irrelevant'),matching]),matching);
      assert.equal(nativeModel(step,[root('irrelevant')]),null);
      cues.add(info.id);
    }
    if(info.kind!=='native'){
      assert.equal(nativePose(step,.5),null);
      assert.deepEqual(info.hideNodes,[]);
      continue;
    }
    assert.equal(step.fit.status,'match');
    assert.equal(info.sizeMm,step.sizeMm);
    assert.ok(info.thicknessMm>0);
    assert.equal(info.shape,'round');
    for(let i=0;i<=40;i++){
      const pose=nativePose(step,i/40);
      assert.ok(vector(pose.position)&&vector(pose.rotation)&&pose.visible&&pose.phase);
      assert.equal(pose.fit.defaultWitness,false);
      for(const op of pose.nodeOps)assert.ok(op.name&&(vector(op.position)||vector(op.rotation)||typeof op.visible==='boolean'));
    }
    assert.equal(nativePose(step,0).seated,false);
    assert.equal(nativePose(step,1).seated,true);
    assert.deepEqual(nativePose(step,-1),nativePose(step,0));
    assert.deepEqual(nativePose(step,2),nativePose(step,1));
  }
  assert.deepEqual(counts,{native:8,staged:273,record:65});
  assert.equal(cues.size,36);
});

test('A route diversion never borrows the destination instrument or its controls',()=>{
  for(const step of steps){
    const station=step.station==='05-07'?'05-02':'05-07';
    const info=nativeStep(step,station);
    assert.equal(info.kind,'record');
    assert.equal(info.id,station);
    assert.equal(info.relay,true);
    assert.equal(info.target,undefined);
    assert.equal(nativeModel(step,[],station),null);
    assert.equal(nativePose(step,.3,station),null);
  }
});

function child(parent,name,...position){
  const node=new Group();
  node.name=name;
  if(position.length)node.position.set(...position);
  parent.add(node);return node;
}
function near(actual,expected){
  assert.ok(vector(actual)&&actual.every((x,i)=>Math.abs(x-expected[i])<1e-8),actual+' vs '+expected);
}

test('64D follows the moving alignment drawer and leaves the sealed Cobra cabinet empty',()=>{
  const at=n=>resolve('03').steps[n-1];
  assert.deepEqual(nativeStep(at(1)).target,[.229,.771,.272]);
  assert.equal(nativeStep(at(2)).targetNode,'Raised_main_blue_shell');
  assert.match(nativeStep(at(3)).reason,/100 mm/);
  const align=at(6),etch=at(8);
  const model=new Group();
  model.position.set(3,2,1);model.rotation.y=.81;
  const drawer=child(model,'transport',0,1.045,.27);
  const wafer=child(drawer,'wafer',0,.0388,0);
  for(const mark of ['h-20','v-20','h20','v20'])child(drawer,'wafer_mark_'+mark);
  assert.equal(nativeModel(align,[model]),model);
  for(const z of [.27,.2,.11]){
    drawer.position.z=z;
    const pose=nativePose(align,1,'02-01',model);
    near(pose.position,[0,1.0838,z]);
    assert.deepEqual(pose.nodeOps,[]); // do not overwrite the live mechanism
  }
  wafer.rotation.y=.012;
  near(nativePose(align,1,'02-01',model).rotation,[0,.012,0]);
  assert.equal(etch.fit.status,'match'); // The old register view had a seat.
  assert.equal(nativeStep(etch).kind,'staged');
  assert.equal(nativePose(etch,1),null);
  const gauge=root('Independent_gauge_surface');
  const cabinet=root('Nonoperational_outer_lid_handhold');
  assert.equal(nativeModel(etch,[gauge,cabinet]),cabinet);
  assert.equal(nativeStep(at(10)).kind,'staged');
  assert.equal(nativeStep(at(13)).kind,'record');
  assert.deepEqual([14,15,16,17,18].map(i=>nativeStep(at(i)).targetNode),
    ['tool_lifter_grip','Pedal_raised_rubber_ridge','port_WE','rollout_handle','RUN_KEY']);
});

test('A partial asset or invalid input cannot become a receiver',()=>{
  const step=resolve('03').steps[5];
  assert.equal(nativeModel(step,[root('wafer','transport')]),null);
  for(const override of [{sizeMm:undefined},{sizeMm:100},{workpieceShape:undefined},{workpieceShape:'square'},
    {thicknessMm:0},{allowModelMotion:false},{nativeHold:'reference only'},{mode:'external'},{nonphysical:true}]){
    // Existing catalog fit may be stale if the incoming part changed.
    assert.equal(nativePose({...step,...override},1),null);
  }
});

test('Inspection cues follow a hinged mesh relative to its own model root',()=>{
  const info=nativeStep(resolve('03').steps[7]);
  const cabinet=new Group();
  cabinet.position.set(1,1,2);cabinet.rotation.y=.2;
  const hinge=child(cabinet,'hinge',0,1,.1);
  const handle=new Mesh(new BoxGeometry(.03,.03,.03).translate(0,0,.4));
  handle.geometry.computeBoundingBox();
  handle.name=info.targetNode;hinge.add(handle);
  near(nativeTarget(info,cabinet),[0,1,.5]);
  hinge.rotation.x=-Math.PI/2;
  near(nativeTarget(info,cabinet),[0,1.4,.1]);
});

test('The revised PVD holder carries the inverted face and excludes an oversized wafer',()=>{
  const part=key=>resolve(key).steps.find(s=>s.station==='03-03');
  const rigid=part('04-rigid');
  assert.equal(nativeStep(part('02')).kind,'staged'); // 200 mm in a 112 mm pocket
  assert.equal(nativeStep(rigid).thicknessMm,.38);
  assert.equal(nativeStep(part('04-poly')).thicknessMm,.38);
  assert.equal(nativeStep(part('17-delft')).thicknessMm,.525);
  assert.equal(nativePose({...rigid,thicknessMm:4.01},1),null);
  assert.equal(nativePose({...rigid,sizeMm:112.1},1),null);
  const machine=new Group();
  child(machine,'Dry_door_pivot');
  const holder=child(machine,'Dry_holder_carriage',-.31,1.33,.646);
  child(holder,'Dry_witness_face',0,-.01019,0);
  const legacy=root('door_pivot','sample_wafer');
  assert.equal(nativeModel(rigid,[legacy]),null);
  assert.equal(nativeModel(rigid,[legacy,machine]),machine);
  for(const z of [.646,.42,.261]){
    holder.position.z=z;
    holder.rotation.y=.25;
    const pose=nativePose(rigid,1,'03-03',machine);
    near(pose.rotation,[Math.PI,-.25,0]);
    near(pose.position,[-.31,1.31981,z]);
    assert.deepEqual(pose.nodeOps,[]);
    assert.equal(pose.seated,true);
  }
});

test('A spinning wafer follows the live millimetre-scale rotor on its bench',()=>{
  const step=resolve('04-rigid').steps[2];
  const machine=new Group();
  const bowl=child(machine,'laurell_23NPPB_mm',-.09,.886,-.7);
  bowl.scale.setScalar(.001);
  const rotor=child(bowl,'rotor',0,199,0);
  const wafer=child(rotor,'wafer',0,46,0);
  child(bowl,'lid_pivot');child(wafer,'wafer_orientation_mark');child(wafer,'resist_film_visual');
  assert.equal(nativeModel(step,[machine]),machine);
  rotor.rotation.y=1.1;
  const pose=nativePose(step,1,'02-07',machine);
  near(pose.position,[-.09,1.131,-.7]);
  near(pose.rotation,[0,1.1,0]);
  assert.deepEqual(pose.nodeOps,[]);
});
