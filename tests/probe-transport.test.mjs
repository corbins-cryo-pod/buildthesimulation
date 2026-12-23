import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {lines,resolve} from '../public/simulations/foundry/probe-catalog.js';
import {automatic} from '../public/simulations/foundry/probe-automatic.js';
import {artwork64D} from '../public/simulations/foundry/cleanroom-64d-artwork.js';
import {contact64} from '../public/simulations/foundry/physics-64d.js';
import {createProbeTransport} from '../public/simulations/foundry/probe-transport.js';

function setup(line){
  const api={slot(frame,id){const o=new T.Group();o.name=id;frame.add(o);return o;}};
  const kit=createProbeTransport(T,line,api);
  const {group,gripShape}=kit.item;
  const grip=new T.Mesh(gripShape);grip.position.y=.008;group.add(grip);
  const driver=automatic(line);
  const s=driver.model.createBench();
  const article=group.getObjectByName('Current article');
  return {...kit,group,grip,driver,s,article};
}
const point=group=>group.getWorldPosition(new T.Vector3());
const orientation=group=>group.getWorldQuaternion(new T.Quaternion());
function bounds(root){
  root.updateWorldMatrix(true,true);
  const b=new T.Box3();
  root.traverseVisible(o=>{if(o.geometry)b.union(new T.Box3().setFromObject(o));});
  return b;
}

test('Incoming and filed articles fit the cart at every stop, with a continuous grip and nominal wafer widths',()=>{
  for(const line of lines){
    const {s,group,article,grip,update,dispose}=setup(line);
    for(let n=0;n<=line.total;n++){
      if(n)s.history.push({fabrication:{values:{},targets:{}}});
      update(s,[],{});
      const b=bounds(article),size=b.getSize(new T.Vector3());
      const mark=line.key+' · '+n;
      assert.equal(article.parent,group);
      assert.equal(article.userData.index,n);
      assert.equal(grip.parent,group);
      assert.ok(size.x>0&&size.x<=.201&&size.z>0&&size.z<=.201&&size.y>0&&size.y<.075,mark);
      assert.ok(Math.abs(b.min.y)<1e-6,mark);
      const hit=bounds(grip).getSize(new T.Vector3());
      assert.ok(hit.x+1e-6>=size.x&&hit.z+1e-6>=size.z,mark);
      const step=line.steps[Math.max(n-1,0)];
      if(['wafer','panel'].includes(article.userData.shape)&&step.sizeMm){
        assert.ok(Math.abs(size.x-step.sizeMm/1000)<1e-6,mark);
      }
    }
    dispose();assert.equal(group.parent,null);
  }
});

test('A flipped chuck on a second rotated root accepts the same grip. Reversing the handoff retraces its approach',()=>{
  const {group,s,shelf,chuck,driver,update,dispose}=setup(resolve('03'));
  const cart=new T.Group(),station=new T.Group();
  cart.position.set(-1,.92,1.1);cart.rotation.y=.70;cart.add(shelf);
  station.position.set(.3,1.09,-.2);station.rotation.y=-.56;station.add(chuck);
  chuck.position.set(.09,.2,.15);chuck.rotation.x=Math.PI;
  const path=[];
  for(let i=0;i<=20;i++){
    update(s,[],{phase:'load',portion:i/20});
    path.push({position:point(group),q:orientation(group)});
  }
  assert.ok(path[0].position.distanceTo(point(shelf))<1e-8);
  assert.ok(path[20].position.distanceTo(point(chuck))<1e-8);
  assert.ok(path[20].q.angleTo(orientation(chuck))<1e-6);
  assert.ok(path[10].position.y>point(chuck).y+.1);
  // The shared interaction layer changes the parent at the atomic seat event.
  chuck.add(group);s.seat='chuck';
  update(s,[],driver.status(s));
  assert.ok(point(group).distanceTo(point(chuck))<1e-8);
  assert.ok(Math.abs(group.getObjectByName('Current article').position.y+.0003375)<1e-9);
  for(let i=0;i<=20;i++){
    update(s,[],{phase:'park',portion:i/20});
    assert.ok(point(group).distanceTo(path[20-i].position)<1e-8);
    assert.ok(orientation(group).angleTo(path[20-i].q)<1e-6);
  }
  const hand=new T.Group();hand.add(group);
  group.position.set(.04,.06,-.1);group.rotation.set(.4,-.5,.3);
  const p=point(group),q=orientation(group);
  update(s,['probe'],{phase:'load',portion:.5});
  assert.equal(group.parent,hand);
  assert.ok(point(group).distanceTo(p)<1e-8&&orientation(group).angleTo(q)<1e-6);
  dispose();
});

test('64D windows use the filed optical overlap and local residue with no leakage from later changes or previews',()=>{
  const {s,article,update,dispose}=setup(resolve('03'));
  const values={dxUm:1.5,dzUm:.5,siteFilmNm:80},targets={siteFilmNm:32};
  s.history=Array.from({length:6},()=>({fabrication:{values:{},targets:{}}}));
  update(s,[],{});
  const faces='64 site faces · 10 µm squares';
  assert.ok(article.getObjectByName('Site and bond aperture mask'));
  assert.equal(article.getObjectByName(faces),undefined);
  s.history.push({fabrication:{values,targets}});
  update(s,[],{});
  const mesh=article.getObjectByName(faces),part=mesh.parent;
  const reticle=article.getObjectByName('Selected field corners');
  assert.ok(Math.abs(bounds(reticle).getSize(new T.Vector3()).x-.020)<1e-7);
  const guide=article.getObjectByName('22 mm field boundaries');
  const coords=guide.geometry.attributes.position;
  for(let i=0;i<coords.count;i++){
    assert.ok(Math.hypot(coords.getX(i),coords.getZ(i))<=.075);
  }
  article.traverseVisible(o=>assert.notEqual(o.name,'Upper surface with actual opening voids'));
  assert.deepEqual(part.userData.contactAreaUm2,artwork64D.sitesUm.map((_,i)=>contact64({...values,targets},i+1).areaUm2));
  const hit=i=>{
    article.updateWorldMatrix(true,true);
    const [x,z]=artwork64D.sitesUm[i-1];
    const ray=new T.Raycaster(part.localToWorld(new T.Vector3(z,400,-x)),new T.Vector3(0,-1,0));
    return ray.intersectObject(mesh,false).length>0;
  };
  assert.equal(hit(31),true);
  assert.equal(hit(32),false);
  s.physics.values={etchNm:100};update(s,[],{});
  assert.equal(article.getObjectByName(faces),mesh);
  assert.equal(hit(31),true);
  s.preview=true;update(s,[],{});
  assert.ok(article.getObjectByName('64D · full PCB envelope'));
  assert.equal(article.getObjectByName('64 die-to-board wire loops').count,640);
  s.preview=false;update(s,[],{});
  assert.equal(article.getObjectByName('64D · full PCB envelope'),undefined);
  assert.equal(article.getObjectByName(faces).parent.userData.contactAreaUm2[31],0);
  dispose();
});

test('The 64D wafer clears its support through the face-down turn and leaves as a die after release only',()=>{
  const {s,article,chuck,group,update,dispose}=setup(resolve('03'));
  chuck.add(group);chuck.userData.staged=true;
  s.seat='chuck';s.history=Array.from({length:8},()=>({}));s.index=7;s.progress=1;
  const mount=article.getObjectByName('Specimen mount');
  update(s,[],{});
  assert.equal(mount.rotation.z,0);
  assert.ok(Math.abs(bounds(article).min.y+.00035)<1e-7);
  s.index=8;
  for(let i=0;i<=32;i++){
    s.progress=i/32;
    update(s,[],{});
    assert.ok(bounds(mount).min.y>=-.00036);
  }
  assert.equal(mount.rotation.z,Math.PI);
  const support=article.getObjectByName('Temporary wafer support');
  assert.ok(support.visible);
  assert.ok(bounds(support).max.y<=bounds(mount).min.y);
  s.history.push({},{},{});s.index=11;s.progress=0;
  update(s,[],{});
  assert.ok(support.visible);
  assert.equal(article.userData.shape,'wafer');
  s.history.push({});update(s,[],{});
  assert.equal(article.userData.shape,'die');
  assert.equal(support.visible,false);
  assert.equal(mount.rotation.z,0);
  assert.ok(article.getObjectByName('Recessed sample slide').visible);
  dispose();
});

test('Inspection enlarges the finished example and restores the physical profile and nominal dimensions afterward',()=>{
  const line=resolve('03');
  const {article,s,update,dispose}=setup(line);
  s.history=Array.from({length:line.total},()=>({fabrication:{values:{},targets:{}}}));
  update(s,[],{});
  const pcb=()=>bounds(article.getObjectByName('64D · full PCB envelope')).getSize(new T.Vector3());
  const actual=pcb();
  assert.ok(Math.abs(actual.x-artwork64D.boardSizeMm[1]*.001)<1e-8);
  assert.ok(Math.abs(actual.z-artwork64D.boardSizeMm[0]*.001)<1e-8);
  s.preview=true;update(s,[],{});
  assert.ok(pcb().x>actual.x*4);
  assert.equal(article.userData.magnified,true);
  s.preview=false;update(s,[],{});
  assert.ok(pcb().distanceTo(actual)<1e-8);
  assert.equal(article.userData.magnified,false);
  dispose();
});

test('Automatic tongs close before lifting, clear both rim stops and open above the receiving guides',()=>{
  const {s,group,shelf,chuck,article,update,dispose}=setup(resolve('02'));
  shelf.position.set(-.278,1.102,-.472);shelf.rotation.y=.38;
  chuck.position.set(.261,1.102,-.472);chuck.rotation.y=-.38;
  chuck.userData.staged=true;
  const tongs=group.getObjectByName('Automatic edge tongs');
  const shoes=tongs.children.filter(x=>x.name==='Edge shoe');
  assert.equal(shoes.length,2);
  const shoe=shoes[1];
  for(let i=0;i<=100;i++){
    update(s,[],{phase:'load',portion:i/100});
    if(!i||i===100){assert.equal(tongs.visible,false);continue;}
    assert.ok(tongs.visible);
    const width=article.userData.width;
    assert.ok(width===.2);
    const belowGuide=tongs.position.y+shoe.position.y-shoe.scale.y/2<.005;
    if(belowGuide)assert.ok(shoe.position.x+shoe.scale.x/2<.103);
    if(i>=14&&i<=86)assert.ok(Math.abs(shoe.position.x-shoe.scale.x/2-width/2)<1e-7);
    if(i===5||i===95)assert.ok(shoe.position.x>width/2+.01);
    if(i===10)assert.ok(point(group).distanceTo(point(shelf))<1e-8);
    if(i===90)assert.ok(point(group).distanceTo(point(chuck))<1e-8);
  }
  update(s,[],{phase:'park',portion:.55});
  const eye=point(shoe);
  update(s,[],{phase:'park',mode:'paused',portion:.55});
  assert.ok(point(shoe).distanceTo(eye)<1e-8);
  update(s,['probe'],{phase:'park',portion:.55});
  assert.equal(tongs.visible,false);
  dispose();
});

test('The source ECoG wafer thickness persists across film-only records',()=>{
  for(const key of ['04-poly','04-rigid']){
    const {s,article,update,dispose}=setup(resolve(key));
    for(let i=0;i<=5;i++){
      if(i)s.history.push({});
      update(s,[],{});
      assert.ok(Math.abs(article.userData.height-.00038)<1e-9);
    }
    dispose();
  }
});
