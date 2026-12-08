import assert from 'node:assert/strict';
import test from 'node:test';
import {Group,Raycaster,Vector3} from 'three';
import {BNC_CABLE_RADIUS,BNC_END_TAIL,createBncPatchVisuals} from '../src/lib/crystal-palace/bnc-patch-visuals.js';

const point=(...xyz)=>new Vector3(...xyz);
const near=(a,b,e=1e-8)=>assert.ok(a.distanceTo(b)<e,JSON.stringify(a.toArray())+' ≈ '+JSON.stringify(b.toArray()));
const cast=(p,n,near=0,far=Infinity)=>new Raycaster(point(...p),point(...n).normalize(),near,far);

test('3D panel jack and bayonet plug share a stable keyed face and align to non-axis normals',()=>{
  const root=new Group(), v=createBncPatchVisuals({parent:root});
  const port=v.setPort('09-05:in',{position:[.25,1.14,.5],normal:[3,.2,-4],label:'Patch input'});
  const end=v.setEnd('link:b',{position:port.position,normal:port.normal,label:'Patch lead B'});
  assert.equal(root.children[0],v.group);
  assert.ok(port.group.children.length>=4);
  assert.ok(end.group.children.length>=4);
  assert.ok(port.group.children.every(x=>x.isMesh&&x.geometry&&x.material));
  assert.ok(end.group.children.every(x=>x.isMesh&&x.geometry&&x.material));
  assert.ok(port.group.children.every(x=>!x.castShadow));
  assert.ok(end.group.children.every(x=>!x.castShadow));
  near(port.position,end.position);
  for(const item of [port,end])near(new Vector3(0,0,1).applyQuaternion(item.group.quaternion),port.normal);
  const saved=end.group;
  assert.strictEqual(v.setEnd('link:b',{position:[0,1,0]}).group,saved,'drag updates existing resources');
  near(v.getEnd('link:b').position,point(0,1,0));
  assert.equal(v.setEnd('bad',{position:[NaN,0,0],normal:[0,0,1]}),null);
  assert.equal(v.setEnd('bad',{position:[1,0,0],normal:[0,0,0]}),null);
  v.dispose();
  assert.equal(root.children.length,0);
  assert.equal(v.setPort('p',{position:[0,0,0],normal:[0,0,1]}),null);
});

test('desktop or XR ray can target free end or front-facing jack without picking through its panel',()=>{
  const v=createBncPatchVisuals();
  v.setPort('09-05:in',{position:[0,1,0],normal:[0,0,1],label:'Patch input'});
  v.setEnd('lead:a',{position:[0,1,.20],normal:[0,0,1],label:'Cable A'});
  const front=cast([0,1,1],[0,0,-1]);
  assert.equal(v.hitTest(front).id,'lead:a');
  assert.equal(v.hitTest(front,{ends:false}).id,'09-05:in');
  assert.equal(v.hitTest(cast([0,1,-1],[0,0,1]),{ends:false}),null);
  assert.equal(v.hitTest(cast([0,1,1],[0,0,-1],0,.60)),null);
  assert.ok(v.hitTest(front).distance<.8);
  v.setEnd('lead:a',{visible:false});
  assert.equal(v.hitTest(front).id,'09-05:in');
  v.removePort('09-05:in');
  assert.equal(v.hitTest(front),null);
});

test('oblique controller ray centered on CH1 does not seat the neighboring sync jack',()=>{
  const v=createBncPatchVisuals();
  v.setPort('generator:sync',{position:[-.029,1,0],normal:[0,0,1]});
  v.setPort('generator:ch1',{position:[0,1,0],normal:[0,0,1]});
  const ray=cast([-.55,1,.19],[.55,0,-.19],0,1);
  assert.equal(v.hitTest(ray).id,'generator:ch1');
  // Ordinary depth ordering is still used for separate equipment faces.
  v.setPort('other-device:front',{position:[-.085,1,.02936],normal:[0,0,1]});
  assert.equal(v.hitTest(ray).id,'other-device:front');
  v.dispose();
});

test('cable tube starts at the two crimp backs, sags, rests above a support, and updates in place',()=>{
  const v=createBncPatchVisuals(), a=v.setEnd('a',{position:[-1,.94,0],normal:[0,0,1]}),
    b=v.setEnd('b',{position:[1,.94,0],normal:[0,0,1]});
  const loose=v.setLead('c',{a:'a',b:'b',slack:.09});
  near(loose.centers[0],a.position.clone().addScaledVector(a.normal,BNC_END_TAIL));
  near(loose.centers.at(-1),b.position.clone().addScaledVector(b.normal,BNC_END_TAIL));
  assert.ok(loose.centers[1].z>loose.centers[0].z,'cable tails initially exit the real strain relief');
  const minY=Math.min(...loose.centers.map(p=>p.y));
  assert.ok(minY<.84,'cable should sag, not stretch rigidly');
  const attr=loose.mesh.geometry.attributes.position;
  for(const d of attr.array)assert.ok(Number.isFinite(d));
  assert.ok(loose.mesh.geometry.index.count<1800,'single inexpensive indexed tube');
  assert.strictEqual(v.setLead('c',{a:'a',b:'b',tableY:.90}),loose);
  assert.strictEqual(loose.mesh.geometry.attributes.position,attr);
  assert.equal(loose.mesh.castShadow,false);
  assert.ok(Math.min(...loose.centers.map(p=>p.y))>=.90+BNC_CABLE_RADIUS);
  v.setEnd('b',{position:[1,1.2,.2],normal:[0,1,0]});
  v.setLead('c',{a:'a',b:'b'});
  near(loose.centers.at(-1),point(1,1.2+BNC_END_TAIL,.2));
  assert.ok(loose.mesh.geometry.boundingSphere.radius>.9);
  assert.equal(v.setLead('c',{a:'b',b:'b'}),null);
  assert.equal(loose.mesh.visible,false);
  let disposed=false;
  loose.mesh.geometry.addEventListener('dispose',()=>{disposed=true;});
  v.removeLead('c');
  assert.ok(disposed);
});

test('badges expose text alongside color and remain off until requested',()=>{
  const prints=[];
  const ctx={clearRect(){},fillRect(){},strokeRect(){},fillText(t){prints.push(t);}};
  const doc={createElement(){return {getContext:()=>ctx};}};
  const v=createBncPatchVisuals({doc});
  const end=v.setEnd('end',{position:[0,1,0],normal:[0,0,1],label:'End A'});
  assert.equal(end.tag,null);
  assert.equal(v.setEndStatus('end','selected'),true);
  assert.ok(end.tag.sprite.isSprite);
  assert.ok(end.tag.sprite.visible);
  assert.deepEqual(prints,['End A','Held']);
  assert.equal(end.group.userData.bncStatus,'selected');
  const m=end.indicator.material;
  v.setEndStatus('end','incompatible');
  assert.notStrictEqual(end.indicator.material,m);
  assert.equal(prints.at(-1),'Not compatible');
  v.setEndStatus('end','free');
  assert.equal(end.tag.sprite.visible,false);
  v.setEnd('end',{showLabel:true});
  assert.equal(end.tag.sprite.visible,true);
  const sprite=end.tag.sprite;
  v.removeEnd('end');
  assert.equal(sprite.parent,null);
});
