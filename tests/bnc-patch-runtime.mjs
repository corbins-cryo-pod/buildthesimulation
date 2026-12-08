import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Matrix4, Raycaster, Vector3 } from 'three';
import { createBncPatchRuntime } from '../src/lib/crystal-palace/bnc-patch-runtime.js';
import { getBncPorts } from '../src/lib/crystal-palace/bnc-port-catalog.js';

test('in-scene BNC clicks seat both connectors, follow moved instruments and restore local patch state', () => {
  const parent=new Group(), output=new Group(), input=new Group();
  for(const frame of [output,input])frame.userData.equipmentBasis=new Matrix4().toArray();
  output.position.set(-.38,1,0);input.position.set(.38,1,0);
  parent.add(output,input);
  const frames={'09-06':output,'09-05':input};
  const storage=new Map(), persist={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
  const create=()=>createBncPatchRuntime({parent,targets:{portFrame:id=>frames[id]},announce:()=>{},persist});
  const panel=create();
  panel.setEnabled(true);
  const source=getBncPorts('09-06').find(p=>p.portId==='out-1');
  const sink=getBncPorts('09-05').find(p=>p.portId==='ch1');
  const eye=new Vector3(0,1.5,1.8);
  const rayAt=p=>{
    const frame=frames[p.deviceId];frame.updateWorldMatrix(true,false);
    const point=new Vector3().fromArray(p.stationPosition).applyMatrix4(frame.matrixWorld);
    const normal=new Vector3().fromArray(p.normal).transformDirection(frame.matrixWorld);
    return new Raycaster(point.clone().addScaledVector(normal,.8),normal.clone().negate(),0,4);
  };
  assert.ok(panel.pick(rayAt(source),{eye,time:10}));
  assert.ok(panel.isHolding());
  assert.ok(panel.pick(rayAt(sink),{eye,time:100}));
  assert.ok(!panel.isHolding());
  const [c]=panel.state.snapshot().cables;
  assert.deepEqual(c.ends.map(e=>e.port),[{deviceId:'09-06',portId:'out-1'},{deviceId:'09-05',portId:'ch1'}]);
  assert.equal(panel.state.describeCable(c.id).physical.status,'connected');
  panel.update(200,eye);
  const tube=parent.getObjectByName('Virtual BNC lead · '+c.id);
  assert.ok(tube?.visible);
  const prior=tube.geometry.attributes.position.array.slice();
  input.position.x+=.36;
  panel.update(300,eye);
  assert.notDeepEqual(tube.geometry.attributes.position.array,prior);
  panel.dispose();
  const reopened=create();
  assert.equal(reopened.state.describeCable(c.id).physical.status,'connected');
  reopened.dispose();
});

test('every registered room jack has the same hover target and cable action, including dense panels', t=>{
  const parent=new Group(), frames=new Map();
  const panel=createBncPatchRuntime({parent,targets:{portFrame:id=>frames.get(id)},announce(){}});
  t.after(()=>panel.dispose());
  for(const p of panel.ports){
    if(frames.has(p.deviceId))continue;
    const frame=new Group(),index=frames.size;
    // All panels fit inside interaction range, including sockets beyond the first 32.
    frame.position.set((index%4-1.5)*.85,Math.floor(index/4)*.75,0);
    frame.userData.equipmentBasis=new Matrix4().toArray();
    frame.userData.bncReconstruction=panel.ports.find(x=>x.deviceId===p.deviceId&&x.requiredReconstruction)?.requiredReconstruction;
    frames.set(p.deviceId,frame);parent.add(frame);
  }
  panel.setEnabled(true);
  parent.updateMatrixWorld(true);
  const eye=new Vector3(0,1,1);
  for(const [i,p] of panel.ports.entries()){
    const matrix=frames.get(p.deviceId).matrixWorld,point=new Vector3(...p.stationPosition).applyMatrix4(matrix);
    const normal=new Vector3(...p.normal).transformDirection(matrix);
    const ray=new Raycaster(point.clone().addScaledVector(normal,.10),normal.clone().negate(),0,.13);
    const time=i*200;
    panel.update(time,eye);
    const hit=panel.hover(ray),id=p.deviceId+'/'+p.portId;
    assert.equal(hit?.id,id);
    assert.equal(hit.label,p.label);
    assert.ok(hit.caption.includes(p.label));
    assert.ok(!panel.isHolding());
    assert.ok(panel.pick(ray,{eye,time}));
    const [cable]=panel.state.snapshot().cables;
    assert.deepEqual(cable.ends[0].port,{deviceId:p.deviceId,portId:p.portId});
    panel.state.disconnect(cable.id);panel.commit();
  }
});
