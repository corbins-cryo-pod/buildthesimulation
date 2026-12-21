import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {design,item} from '../src/lib/crystal-palace/foundry/design.js';
import {createBench,operate} from '../src/lib/crystal-palace/foundry/model.js';

function fixture(){
  const desk=new T.Group(),state=createBench(),slots={},screens=[],targets=[];
  const mount=(parent,g,x,y,z)=>{g.position.set(x,y,z);parent.add(g);return g;};
  const proxy=(parent,id,geometry,x,y,z)=>{
    const m=mount(parent,new T.Mesh(geometry),x,y,z);
    m.name=id;targets.push(m);
    return m;
  };
  const update=design({
    stations:{'01-01':desk},
    slot(p,id,label,x,y,z){return slots[id]=mount(p,new T.Group(),x,y,z);},
    control(p,id,label,x,y,z,w,h,d,mode){
      const mesh=proxy(p,id,new T.BoxGeometry(w,h,d),x,y,z);
      mesh.userData.mode=mode??'button';
      return mesh;
    },
    screen(p,label,x,y,z,w,h){
      proxy(p,label,new T.PlaneGeometry(w,h),x,y,z);
      const text=[];
      screens.push(text);
      const ctx=new Proxy({fillText:value=>text.push(String(value))},{get:(t,k)=>t[k]??(()=>{})});
      return {getContext:()=>ctx,refresh:()=>{}};
    }
  });
  for(const [id,slot] of Object.entries(state.locations))
    proxy(slots[slot],id,new T.CylinderGeometry(.054,.054,.035,24),0,.008,0);
  const draw=(held=[],dt=1)=>{update(state,held,dt);desk.updateMatrixWorld(true);};
  draw();
  return {desk,draw,state,screens,targets};
}

test('desk targets are distinct from both seated and standing approaches',()=>{
  const {targets}=fixture();
  assert.equal(targets.filter(t=>t.userData.mode==='dial').length,8);
  assert.equal(targets.filter(t=>t.userData.mode==='button').length,5);
  for(const height of [1.16,1.62]){
    const origin=new T.Vector3(0,height,1.10);
    const ray=new T.Raycaster();
    for(const t of targets){
      const to=t.getWorldPosition(new T.Vector3()).sub(origin).normalize();
      ray.set(origin,to);
      const first=ray.intersectObjects(targets,false)[0]?.object.name;
      assert.equal(first,t.name,t.name+' obstructed by '+first+' at '+height+' m');
    }
  }
});

test('the layout screen tracks reviewed, printed and edited revisions separately',()=>{
  const {desk,draw,state,screens}=fixture();
  const [layout,left,right]=screens;
  const turn=desk.getObjectByName('Selector · width');
  const original=turn.rotation.z;
  assert.ok(layout.includes('DRAFT'));
  assert.ok(left.includes('Lift-off')&&right.includes('Etch'));
  const action=id=>assert.ok(operate(state,id).ok,id);
  action('review');action('issue');draw([],.2);
  const light=desk.getObjectByName('Registration light');
  assert.ok(light.visible&&layout.includes('Issued   R1'));
  draw(['mask']);assert.equal(light.visible,false);
  action('width');draw();
  assert.notEqual(original,turn.rotation.z);
  assert.equal(state.revision,null);
  assert.equal(state.issue,1);
  assert.ok(layout.slice(-3).includes('Issued   R1'));
  action('revision');draw();
  assert.ok(layout.includes('REVIEWED  R1'));
  assert.ok(Math.abs(original-turn.rotation.z)<1e-9);
  const length=layout.length;
  draw();assert.equal(layout.length,length);
});

test('carriers align with the mask and probe datums and only show tongs in hand',()=>{
  const s=createBench();
  for(const id of Object.keys(s.locations)){
    const {group,update}=item(id);
    const mask=id==='mask',face=group.children.find(x=>x.material?.name==='Wafer surface');
    const size=new T.Box3().setFromObject(face).getSize(new T.Vector3());
    assert.ok(Math.abs(size.x-(mask?.12:.1))<.0001);
    assert.equal(face.position.y,mask?.008:.007);
    const forward=new T.Vector3(0,1,0).applyQuaternion(face.quaternion);
    assert.ok(forward.z<-.999);
    const tongs=group.getObjectByName('Carrier tongs');
    update(s,true,.02);assert.ok(tongs.visible);
    const leaf=tongs.getObjectByName('Flexure');
    assert.notEqual(leaf.rotation.x,0);
    update(s,true,.2);assert.equal(Math.abs(leaf.rotation.x),0);
    update(s,false);assert.equal(tongs.visible,false);
  }
});

test('the two run displays distinguish recorded pad pairs from model sheet values',()=>{
  const {draw,state,screens}=fixture();
  const [,left,right]=screens;
  const w=state.wafers.b;
  Object.assign(w,{rev:1,stage:'finished',nm:200,
    optical:{dx:18,dy:-12,width:18},
    test:{a:2,b:3,status:'ok',ohms:17.25,sheet:.5}});
  draw();
  assert.ok(right.includes('Δ 18, -12 µm'));
  assert.ok(right.some(line=>line.includes('P3–P4')&&line.includes('17.25 Ω')));
  assert.ok(right.some(line=>line.includes('Model 0.500 Ω/□')));
  assert.ok(!left.some(line=>line.includes('P3–P4')));
});

test('lift-off openings uncover substrate, etch keeps resist over patterned metal until ash',async()=>{
  const {surfaceFinish}=await import('../src/lib/crystal-palace/foundry/design.js');
  const bare=surfaceFinish('blank','a')[0],resist=surfaceFinish('coated','a')[0],film=surfaceFinish('metal','b')[0];
  assert.deepEqual(surfaceFinish('developed','a').slice(0,2),[resist,bare]);
  assert.deepEqual(surfaceFinish('developed','b').slice(0,2),[film,resist]);
  assert.deepEqual(surfaceFinish('etched','b').slice(0,2),[bare,resist]);
  assert.deepEqual(surfaceFinish('finished','a'),surfaceFinish('finished','b'));
});
