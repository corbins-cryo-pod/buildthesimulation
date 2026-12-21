import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,BoxGeometry,Group,Mesh,PerspectiveCamera,PlaneGeometry,Raycaster,Vector3} from 'three';
import {cell} from '../src/lib/crystal-palace/assembly/cell.js';
import {initAssembly,lift,operate,place} from '../src/lib/crystal-palace/assembly/state.js';
import {readCell} from '../src/lib/crystal-palace/assembly/network.js';

const pos=m=>m.getWorldPosition(new Vector3());
function create(){
  const s=initAssembly({locations:{},wafers:{},history:[]});
  Object.assign(s.assembly,{attached:true,mounted:true,routed:true,sealed:true,
    pattern:s.wafers.trainer.pattern,bonds:[{pad:0,net:0,height:2},null,null,null]});
  const stations={'09-12':new Group(),'09-01':new Group()};
  const screens={},targets=[],refreshes={};
  let seat,travel=0;
  function target(parent,id,geom,x,y,z){
    const m=new Mesh(geom);
    m.name=id;m.position.set(x,y,z);
    targets.push(m);parent.add(m);
    return m;
  }
  const update=cell({stations,travel:id=>id==='cell:down'?travel:0,
    control(parent,id,label,x,y,z,w,h,d){return target(parent,id,new BoxGeometry(w,h,d),x,y,z);},
    slot(parent,id,label,x,y,z){
      seat=new Group();parent.add(seat);seat.position.set(x,y,z);
      target(seat,id,new BoxGeometry(.14,.013,.118),0,.007,0);
      return seat;
    },
    screen(parent,label,x,y,z,w,h){
      target(parent,label,new PlaneGeometry(w,h),x,y,z);
      const lines=[];
      const ctx=new Proxy({fillText:t=>lines.push(t)},{get:(o,k)=>o[k]??(()=>{})});
      const id=label.includes('POTENTIOSTAT')?'09-01':'09-12';
      refreshes[id]=0;
      return {getContext:()=>ctx,refresh(){screens[id]=lines.splice(0).join(' ');refreshes[id]++;}};
    }
  });
  function run(n=45,held=[]){
    for(let i=0;i<n;i++)update(s,held,1/72);
    for(const group of Object.values(stations))group.updateMatrixWorld(true);
  }
  function act(...cmds){
    for(const name of cmds)assert.ok(operate(s,name,1,[]).ok,name);
  }
  const find=name=>stations['09-12'].getObjectByName(name);
  run();
  return {s,stations,seat,targets,screens,run,act,find,refreshes,drag:q=>{travel=q;run(1);}};
}

test('the electrode carriage dips below the liquid, raises the meniscus and interlocks the dry dock',()=>{
  const {s,seat,run,act,find,drag,screens}=create();
  const tip=find('WE tip'),level=find('Solution level'),y=pos(tip).y;
  const liquidY=()=>level.localToWorld(new Vector3(0,.068,0)).y;
  const emptyLevel=liquidY(),latch=find('WE latch'),z=pos(latch).z;
  assert.ok(y>.153&&emptyLevel<y);
  const handle=find('Immersion handle'),height=pos(handle).y;
  drag(-.35);
  assert.ok(pos(handle).y<height);
  drag(0);
  assert.equal(pos(handle).y,height);
  assert.equal(pos(tip).y,y);
  assert.equal(place(s,'board','09-12').ok,true);
  assert.equal(operate(s,'cell:down',1,['board']).ok,false);
  act('cell:we','cell:re','cell:ce','cell:down');
  run(4);
  assert.ok(seat.userData.busy);
  assert.match(screens['09-12'],/Carriage moving/);
  assert.ok(pos(tip).y<y&&pos(tip).y>emptyLevel);
  assert.ok(pos(latch).z<z);
  assert.equal(lift(s,'board').ok,false);
  run();
  assert.equal(seat.userData.busy,false);
  assert.ok(find('WE connected').visible);
  assert.ok(liquidY()>emptyLevel);
  for(const pole of ['WE','RE','CE']){
    const {x,y,z}=pos(find(pole+' tip'));
    assert.ok(y<liquidY()&&y>.054);
    assert.ok(Math.hypot(x+.106,z-.102)<.071);
  }
  assert.equal(lift(s,'board').ok,false);
  act('cell:down','cell:we');
  run();
  assert.equal(lift(s,'board').ok,true);
  assert.equal(pos(tip).y,y);
  assert.equal(liquidY(),emptyLevel);
  assert.equal(pos(latch).z,z);
  assert.equal(find('WE connected').visible,false);
});

test('the two panels follow the same model, invalidate a broken contact and retain separate memories',()=>{
  const {s,screens,refreshes,run,act}=create();
  assert.match(screens['09-12'],/reference lead/);
  assert.equal(place(s,'board','09-12').ok,true);
  act('cell:we','cell:re','cell:ce','cell:down');
  run();
  const reading=readCell(s);
  for(const id of ['09-12','09-01']){
    assert.ok(screens[id].includes(reading.value));
    assert.equal(refreshes[id],3);
  }
  run();
  assert.equal(refreshes['09-12'],3);
  act('bench:09-12:key','bench:09-01:0','bench:09-01:1');
  run();
  const phase=readCell(s);
  assert.match(phase.value,/°/);
  assert.ok(screens['09-12'].includes('M  '+reading.value));
  assert.ok(screens['09-01'].includes(phase.value));
  act('bench:09-01:key','cell:re');run();
  assert.match(screens['09-01'],/reference lead/);
  assert.ok(screens['09-01'].includes('M  '+phase.value));
  assert.equal(operate(s,'bench:09-01:key',1,[]).ok,false);
  act('cell:re','cell:down');run();
  assert.equal(place(s,'board','stock').ok,true);
  act('bench:09-12:1','cell:down');run();
  assert.match(screens['09-12'],/1 kΩ/);
  assert.equal(readCell(s).fixture,'RC');
});

test('both bench views keep the display, contacts, handle, board and all detents independently reachable',()=>{
  const {stations,targets,act,run}=create();
  assert.equal(targets.length,13);
  for(const down of [false,true]){
    if(down){act('cell:down','cell:we','cell:re','cell:ce');run();}
    for(const group of Object.values(stations)){
      const bounds=new Box3().setFromObject(group);
      assert.ok(bounds.min.x>=-.245&&bounds.max.x<=.245);
      assert.ok(bounds.min.z>=-.20&&bounds.max.z<=.22);
      const visible=targets.filter(t=>group.getObjectById(t.id));
      for(const eye of [.26,.74]){
        const camera=new PerspectiveCamera(66,4/3,.035,200);
        camera.position.set(0,eye,.97);camera.lookAt(0,.253,.14);
        camera.updateMatrixWorld();
        for(const target of visible){
          const point=pos(target),uv=point.clone().project(camera);
          assert.ok(Math.max(Math.abs(uv.x),Math.abs(uv.y))<.95,target.name+' in view');
          const ray=new Raycaster(camera.position,point.sub(camera.position).normalize());
          const hit=ray.intersectObjects(visible,false)[0];
          assert.equal(hit?.object.name,target.name,target.name+' at '+eye+' behind '+hit?.object.name);
        }
      }
    }
  }
});
