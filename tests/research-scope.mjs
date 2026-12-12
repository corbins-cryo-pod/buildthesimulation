import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Matrix4,Vector3} from 'three';
import {createBncPatchState} from '../src/lib/crystal-palace/bnc-patch-state.js';
import {getBncPorts} from '../src/lib/crystal-palace/bnc-port-catalog.js';
import {createBncScopePreview} from '../src/lib/crystal-palace/bnc-scope-preview.js';
import {simulate,sampleAt} from '../src/lib/crystal-palace/research-model.js';

const channels=[1,2].map(n=>({deviceId:'09-05',portId:'ch'+n}));
const sources=[1,2].map(n=>({deviceId:'09-06',portId:'out-'+n}));
function fixture(){
  const parent=new Group(),station=new Group();
  parent.add(station);
  station.userData.equipmentBasis=new Matrix4().toArray();
  const state=createBncPatchState([...getBncPorts('09-05'),...getBncPorts('09-06')]);
  const scope=createBncScopePreview({parent,state,targets:{portFrame:id=>id==='09-05'?station:null}});
  const [grid,...traces]=scope.group.children;
  return {parent,station,state,scope,grid,traces};
}

// Read the centers of the actual CRT triangle strips in display coordinates.
function read(mesh){
  const a=mesh.geometry.getAttribute('position');
  assert.ok(mesh.visible&&mesh.geometry.drawRange.count>0);
  return Array.from({length:a.count/2},(_,i)=>((a.getY(2*i)+a.getY(2*i+1))/2+.0055)/(.041*.43));
}

test('09-05 draws target then rival from a solver run on one shared scale, interpolating on physical time',()=>{
  const {scope,state,traces,grid}=fixture(),before=state.exportJSON();
  const result=simulate({target:'A09',drive:1,width:137});
  assert.ok(scope.showSnapshot(result));
  scope.update(0);
  assert.equal(scope.snapshot,result);
  assert.ok(scope.group.visible);
  assert.match(grid.name,/MODEL/);
  const fibers=[result.target,result.rival];
  const span=Math.max(...fibers.flatMap(f=>f.trace.map(Math.abs)));
  assert.ok(span>0);
  for(const [n,fiber] of fibers.entries()){
    const samples=read(traces[n]);
    for(const [i,y] of samples.entries()){
      const index=sampleAt(result.times,i/(samples.length-1));
      const j=Math.floor(index),f=index-j;
      const expected=(fiber.trace[j]*(1-f)+fiber.trace[Math.ceil(index)]*f)/span;
      assert.ok(Math.abs(y-expected)<1e-6,'channel '+(n+1)+' sample '+i);
    }
  }
  assert.deepEqual(traces.map(t=>t.material.color.getHex()),[0xffc871,0xff9581]);
  scope.update(180,new Vector3(20,0,0));
  assert.equal(scope.group.visible,false);
  scope.update(380,new Vector3());
  assert.ok(scope.group.visible);
  assert.equal(state.exportJSON(),before);
  scope.dispose();
});

test('a zero-drive snapshot replaces the old traces, clears cleanly and requires a mounted scope',()=>{
  const {scope,station,grid,traces}=fixture();
  const basis=station.userData.equipmentBasis,zero=simulate({drive:0});
  delete station.userData.equipmentBasis;
  assert.equal(scope.showSnapshot(zero),false);
  station.userData.equipmentBasis=basis;
  assert.ok(scope.showSnapshot(simulate({drive:1})));
  scope.update(0);
  assert.ok(scope.showSnapshot(zero));
  scope.update(5);
  for(const mesh of traces)assert.ok(read(mesh).every(y=>Math.abs(y)<1e-6));
  scope.clearSnapshot();scope.clearSnapshot();scope.update(10);
  assert.equal(scope.snapshot,null);
  assert.equal(scope.group.visible,false);
  assert.match(grid.name,/VIRTUAL DEMO/);
  assert.deepEqual(traces.map(t=>t.material.color.getHex()),[0x92f5a5,0xf5bf6f]);
  scope.dispose();
});

for(const [n,ch] of channels.entries()){
  test('CH'+(n+1)+' overrides both model channels, even for an idle or dangling cable',()=>{
    const {scope,state,grid,traces}=fixture(),result=simulate({width:225});
    assert.ok(scope.showSnapshot(result));scope.update(0);
    const cable=state.connect(sources[n],ch);
    assert.ok(cable.ok);
    scope.update(150);
    assert.equal(scope.snapshot,null);
    assert.equal(scope.group.visible,false);
    assert.match(grid.name,/VIRTUAL DEMO/);
    assert.equal(scope.showSnapshot(result),false);
    assert.ok(state.setSource(sources[n],{kind:'analog',waveform:'dc',frequencyHz:0,amplitudeV:0,offsetV:.1}).ok);
    const patched=state.exportJSON();
    scope.update(300);
    assert.ok(scope.group.visible);
    assert.equal(traces[1-n].visible,false);
    assert.ok(read(traces[n]).every(y=>Math.abs(y-.5)<1e-6));
    assert.equal(scope.showSnapshot(result),false);
    scope.clearSnapshot();scope.update(450);
    assert.ok(traces[n].visible);
    assert.equal(state.exportJSON(),patched);
    assert.ok(state.disconnect(cable.id).ok);
    scope.update(600);
    assert.equal(scope.group.visible,false,'unplugging must not resurrect the old model');
    assert.ok(scope.showSnapshot(result));scope.update(750);
    assert.ok(state.startCable(ch).ok);
    scope.update(900);
    assert.equal(scope.snapshot,null);
    assert.equal(scope.showSnapshot(result),false);
    scope.dispose();
  });
}

test('replacing and disposing snapshots releases each generated graticule and shared trace resource once',()=>{
  const {scope,parent,traces,grid}=fixture(),counts=[];
  function watch(resource){
    const i=counts.push(0)-1;
    resource.addEventListener('dispose',()=>counts[i]++);
  }
  for(const mesh of [grid,...traces]){watch(mesh.geometry);watch(mesh.material);}
  assert.ok(scope.showSnapshot(simulate({target:'A13'})));watch(grid.geometry);
  assert.ok(scope.showSnapshot(simulate({target:'A09'})));watch(grid.geometry);
  assert.equal(counts[6],1);
  scope.dispose();
  assert.equal(scope.snapshot,null);
  assert.ok(!parent.children.includes(scope.group));
  assert.deepEqual(counts,Array(8).fill(1));
});

test('a brief cable connection away from the scope invalidates a hidden snapshot',()=>{
  const {scope,state}=fixture();
  assert.ok(scope.showSnapshot(simulate({})));
  scope.update(0,new Vector3(10,0,0));
  const cable=state.connect(sources[0],channels[0]);
  assert.ok(cable.ok);
  scope.patchChanged();
  assert.ok(state.disconnect(cable.id).ok);
  scope.update(1);
  assert.equal(scope.snapshot,null);
  assert.equal(scope.group.visible,false);
  scope.dispose();
});
