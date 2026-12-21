import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {instruments,probe} from '../src/lib/crystal-palace/assembly/instruments.js';
import {getChannel,readMeter} from '../src/lib/crystal-palace/assembly/network.js';
import {initAssembly,isJack,operate,place,lift} from '../src/lib/crystal-palace/assembly/state.js';

const ids=['09-02','09-03','09-04','09-07','09-08','09-09','09-10','09-11'];
const world=obj=>obj.getWorldPosition(new T.Vector3());
function rack(){
  const stations=Object.fromEntries(ids.map(id=>[id,new T.Group()]));
  const s=initAssembly({locations:{},wafers:{},history:[]});
  const controls={},slots={},screens={},targets=[],press={},items=new Map();
  const mount=(p,o,x,y,z)=>{p.add(o);o.position.set(x,y,z);return o;};
  const target=(p,name,geo,x,y,z)=>{
    const mesh=mount(p,new T.Mesh(geo),x,y,z);
    mesh.name=name;targets.push(mesh);return mesh;
  };
  const update=instruments({
    stations,travel:id=>press[id],
    slot(p,id,label,x,y,z){
      assert.ok(!slots[id]);
      const a=slots[id]=mount(p,new T.Group(),x,y,z);
      const r=isJack(id)?.015:.061;
      const mesh=target(a,id,new T.CylinderGeometry(r,r,isJack(id)?.03:.048,24),0,isJack(id)?0:.014,isJack(id)?.013:0);
      if(isJack(id))mesh.rotation.x=Math.PI/2;
      return a;
    },
    control(p,id,label,x,y,z,w,h,d,mode='button'){
      assert.ok(!controls[id]);
      const m=target(p,id,new T.BoxGeometry(w,h,d),x,y,z);
      controls[id]=m;m.userData.mode=mode;return m;
    },
    screen(p,label,x,y,z,w,h){
      const id=ids.find(k=>p.parent===stations[k]);
      target(p,'screen:'+id,new T.PlaneGeometry(w,h),x,y,z);
      const view=screens[id]={count:0,text:[],paths:[]};
      let text=[],path=[],paths=[];
      const pt=(...coords)=>{
        assert.ok(coords.every(Number.isFinite),'Invalid coordinates at '+id);path.push(coords);
      };
      const ctx={fillText:t=>text.push(t),fillRect(){},beginPath(){path=[];},moveTo:pt,lineTo:pt,
        arc:pt,fill(){},stroke(){paths.push(path);}};
      return {getContext:()=>ctx,refresh(){
        view.count++;view.text=text;view.paths=paths;text=[];paths=[];
      }};
    }
  });
  for(const id of ['hi','lo','scopeProbe']){
    const bit=probe(id);items.set(id,bit);slots[s.locations[id]].add(bit.group);
  }
  const seat=(id,slot)=>{
    const q=place(s,id,slot);assert.ok(q.ok,q.message);
    if(items.has(id))slots[slot].add(items.get(id).group);
  };
  update.ready(items);
  const draw=(held=[])=>{
    update(s,held,1/90);
    for(const p of Object.values(stations))p.updateMatrixWorld(true);
  };
  draw();
  return {s,stations,slots,targets,controls,screens,press,items,seat,draw};
}

test('Seated and standing views can address all 24 controls, 15 fixture seats and eight displays',()=>{
  const {stations,slots,targets,controls}=rack();
  assert.equal(Object.keys(controls).length,24);
  assert.equal(Object.keys(slots).length,15);
  assert.equal(targets.length,47);
  for(const id of ids){
    const station=stations[id],channel=getChannel(null,id);
    assert.equal(controls[channel.key.id].userData.mode,'button');
    for(const dial of channel.dials)assert.equal(controls[dial.id].userData.mode,'dial');
    const local=targets.filter(t=>station.getObjectById(t.id));
    for(const y of [.26,.72]){
      const eye=new T.Vector3(0,y,.97);
      const cam=new T.PerspectiveCamera(66,1.45,.035,30);
      cam.position.copy(eye);cam.lookAt(0,.253,.14);cam.updateMatrixWorld();
      for(const t of local){
        const center=world(t),uv=center.clone().project(cam);
        assert.ok(Math.abs(uv.x)<1&&Math.abs(uv.y)<1,t.name+' offscreen');
        const ray=new T.Raycaster(eye,center.sub(eye).normalize(),0,2.3);
        // The pilot only offers jacks to held leads and large nests to
        // carried workpieces. The board's own seat spans its four contacts.
        const eligible=local.filter(m=>!slots[m.name]||
          (slots[t.name]&&isJack(m.name)===isJack(t.name)));
        const [hit]=ray.intersectObjects(eligible,false);
        assert.equal(hit?.object.name,t.name,id+' · '+t.name+' occluded from '+y);
      }
    }
  }
  for(let i=0;i<4;i++){
    const pad=slots['09-03'].worldToLocal(world(slots['tp'+(i+1)]));
    assert.ok(pad.distanceTo(new T.Vector3((i-1.5)*.03,.00525,-.050))<1e-8);
  }
});

test('The same physical standards feed all readers, gated by the keyed scope head',()=>{
  const {s,stations,screens,controls,press,seat,draw}=rack();
  assert.match(screens['09-04'].text.join(' '),/CH 1/);
  assert.equal(place(s,'scopeProbe','load1').ok,false);
  assert.equal(place(s,'hi','scopeCH1').ok,false);
  assert.equal(place(s,'hi','tp1').ok,false);
  seat('scopeProbe','scopeCH1');
  for(const ref of ['open','short','load']){
    seat('hi',ref+'1');seat('lo',ref+'2');draw();
    for(const id of ids){
      const live=readMeter(s,id);
      assert.notEqual(live.status,'invalid');
      assert.ok(screens[id].text.includes(live.value));
      const count=screens[id].count;
      draw();
      assert.equal(screens[id].count,count,'An idle instrument must reuse the texture');
    }
  }
  const curve=screens['09-07'].paths.find(path=>path.length>30);
  assert.ok(curve.every(([,y])=>Math.abs(y-curve[0][1])<1e-6),'A 1 kΩ standard has a flat compensated response');
  for(const id of ids){
    const {key,dials}=getChannel(s,id);
    for(const d of dials){
      const knob=controls[d.id].parent,angle=knob.rotation.z;
      assert.ok(operate(s,d.id,1,[]).ok);draw();
      assert.notEqual(knob.rotation.z,angle);
    }
    const cap=controls[key.id].parent,start=cap.position.z;
    press[key.id]=1;draw();assert.ok(cap.position.z<start);
    assert.ok(operate(s,key.id,1,[]).ok);press[key.id]=0;draw();
    assert.ok(cap.position.z<start,'Capture should depress the key');
    assert.ok(screens[id].text.some(t=>t.includes('M  '+readMeter(s,id).value)));
    for(let i=0;i<14;i++)draw();
    assert.equal(cap.position.z,start);
  }
  draw(['scopeProbe']);
  assert.match(screens['09-04'].text.join(' '),/Connect/);
  assert.ok(screens['09-02'].text.includes('1 kΩ REF'));
  stations['09-02'].visible=false;
  const count=screens['09-02'].count;
  draw(['hi']);
  assert.equal(screens['09-02'].count,count);
  stations['09-02'].visible=true;draw(['hi']);
  assert.equal(screens['09-02'].count,count+1);
  assert.match(screens['09-02'].text.join(' '),/HI and LO/);
});

test('Spring tips track the board, preserve wire continuity in either hand and release independently',()=>{
  const {s,stations,items,screens,seat,draw}=rack();
  const p=stations['09-03'];p.position.set(9.6,.9,1.26);p.rotation.y=3.02;
  Object.assign(s.assembly,{attached:true,routed:true,sealed:true,mounted:true,pattern:s.wafers.trainer.pattern,
    bonds:[0,1,2,3].map(i=>({net:i,pad:i,height:2,broken:false}))});
  seat('board','09-03');seat('hi','tp1');seat('lo','tp2');draw();
  assert.equal(lift(s,'board').ok,false);
  assert.ok(screens['09-03'].text.includes('N1–N2'));
  assert.equal(readMeter(s,'09-03').status,'ok');
  const cables=p.children.filter(o=>o.name==='Flexible test lead');
  assert.equal(cables.length,2);
  for(const [i,id] of ['hi','lo'].entries()){
    const cable=cables[i],tool=items.get(id).group;
    const pos=cable.geometry.getAttribute('position');
    function verify(){
      assert.ok(pos.array.every(Number.isFinite));
      const end=new T.Vector3();
      for(let j=pos.count-7;j<pos.count;j++)end.add(new T.Vector3().fromBufferAttribute(pos,j));
      end.divideScalar(7);
      const tip=p.worldToLocal(tool.localToWorld(new T.Vector3(0,0,.08)));
      assert.ok(end.distanceTo(tip)<1e-6,'Detached '+id+' cable');
      assert.equal(cable.geometry.getAttribute('position'),pos);
    }
    verify();
    tool.position.set(.13,.10,.05);tool.rotation.y=.5;draw([id]);verify();
    assert.equal(readMeter(s,'09-02',[id]).status,'invalid');
    tool.visible=false;draw([id]);assert.equal(cable.visible,false);
    tool.position.set(0,0,0);tool.rotation.set(0,0,0);tool.visible=true;
    seat(id,id==='hi'?'restHI':'restLO');draw();verify();
  }
  assert.equal(lift(s,'board').ok,true);
});

test('Either grip remains selectable over an attached board on every adjacent pair',()=>{
  const {s,stations,slots,items,seat,draw}=rack();
  const p=stations['09-03'];
  Object.assign(s.assembly,{mounted:true,routed:true,attached:true,pattern:s.wafers.trainer.pattern});
  seat('board','09-03');
  const grips=[];
  for(const id of ['board','hi','lo']){
    const tip=id!=='board';
    const collider=new T.Mesh(new T.CylinderGeometry(tip?.014:.054,tip?.014:.054,tip?.058:.035,24));
    if(tip)collider.rotation.x=Math.PI/2;
    collider.name=id;collider.position.set(0,tip?0:.008,tip?.026:0);
    (tip?items.get(id).group:slots['09-03']).add(collider);
    grips.push(collider);
  }
  for(let i=1;i<4;i++){
    seat('lo','tp'+(i+1));seat('hi','tp'+i);draw();
    for(const y of [.26,.72]){
      const eye=new T.Vector3(0,y,.97);
      for(const grip of grips){
        const ray=new T.Raycaster(eye,world(grip).sub(eye).normalize(),0,2.3);
        const [hit]=ray.intersectObjects(grips,false);
        assert.equal(hit?.object.name,grip.name,'Overlapping grip volumes at terminal '+i);
      }
    }
  }
  assert.equal(p.children.filter(c=>c.name==='Flexible test lead').length,2);
});
