import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { simulate, fieldPlane } from '../src/lib/crystal-palace/research-model.js';
import { createResearchProjection } from '../src/lib/crystal-palace/research-projection.js';

const vector=(x,y,z)=>new THREE.Vector3(x,y,z);
const find=(projection,name)=>projection.root.getObjectByName(name);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} vs ${b}`);
const at=(projection,origin,direction)=>{
  const frame=find(projection,'Atlas coordinates (µm)');
  frame.updateWorldMatrix(true,false);
  return new THREE.Ray(origin,direction).applyMatrix4(frame.matrixWorld);
};

test('all four interface assemblies stay bounded, batched and selectable after a spatial grip',()=>{
  const p=createResearchProjection(simulate({})), holder=new THREE.Group();
  holder.add(p.root);
  const poses=[['cuff',false],['intrafascicular',false],['microchannel',false],['microchannel',true],['sieve',false]];
  for(const [design,opposing] of poses){
    const result=simulate({design,opposing});
    p.update(result,{layer:'field'});
    holder.position.set(0,0,0);holder.rotation.set(0,0,0);holder.scale.setScalar(1);
    holder.updateMatrixWorld();
    const bounds=new THREE.Box3().setFromObject(p.root);
    assert.ok(bounds.getCenter(vector()).length()<.03);
    const width=bounds.getSize(vector()).x;
    assert.ok(width>.90 && width<1.12);
    let batches=0;
    p.root.traverse(node=>{
      if(!node.geometry) return;
      batches++;
      for(const attribute of Object.values(node.geometry.attributes))
        assert.ok(attribute.array.every(Number.isFinite));
    });
    assert.ok(batches<=8,'anatomy, contact, markers and field fit the drawing budget');
    holder.position.set(2,-.6,1);holder.rotation.set(.4,-.2,.5);holder.scale.set(2,2.2,1.5);
    const cables=find(p,'Pickable Atlas fibres');
    assert.equal(cables.count,21);
    result.fibers.forEach(({x,y,r,id},i)=>{
      const local=new THREE.Matrix4();
      cables.getMatrixAt(i,local);
      close(local.elements[12],x);close(local.elements[13],-y);
      close(local.elements[0],r);close(local.elements[5],r);
      const ray=at(p,vector(x,-y,50),vector(0,0,-1));
      assert.equal(p.pick(ray),id);
      assert.equal(p.pick({ray}),id);
      assert.equal(p.pick(at(p,vector(x,-y,-200),vector(0,0,1))),id);
      assert.equal(p.pick(at(p,vector(x,-y,50),vector(0,0,1))),null);
    });
    assert.equal(p.pick(at(p,vector(180,30,-80),vector(1,0,0))),null);
    assert.equal(p.pick(at(p,vector(0,0,50),vector(1,0,0))),null);
  }
  p.dispose();
});

test('ray picking selects the first cable along a lateral ray and ignores hidden projections',()=>{
  const run=simulate({design:'microchannel'});
  const p=createResearchProjection(run);
  const row=run.fibers.filter(f=>f.y===run.target.y).sort((a,b)=>a.x-b.x);
  const ray=at(p,vector(-150,-run.target.y,-12),vector(1,0,0));
  assert.equal(p.pick(ray),row[0].id);
  assert.equal(p.pick(at(p,vector(150,-run.target.y,-12),vector(-1,0,0))),row.at(-1).id);
  const group=new THREE.Group();
  group.add(p.root); group.visible=false;
  assert.equal(p.pick(ray),null);
  p.dispose();
  assert.equal(p.pick(ray),null);
});

test('field matches the 2D signed scale, preserves y orientation, and reuses GPU buffers on control changes',()=>{
  const r=simulate({design:'cuff'});
  const p=createResearchProjection(r,{layer:'field'});
  const field=find(p,'Cathodic extracellular potential at z = 0');
  const {map}=field.material;
  const point=(x,y)=>{
    const n=map.image.width;
    const index=4*(Math.floor((y+160)*n/320)*n+Math.floor((x+160)*n/320));
    return map.image.data.slice(index,index+3);
  };
  const {position,uv}=field.geometry.attributes;
  for(let i=0;i<position.count;i++){
    close(uv.getX(i),.5+position.getX(i)/320);
    close(uv.getY(i),.5-position.getY(i)/320);
  }
  const [source,,sourceB]=point(87,-57);
  const [ret,,retB]=point(-103,-30);
  assert.ok(sourceB>source && ret>retB);
  close(p.fieldPeak,fieldPlane(r.setup).peak);
  const version=map.version;
  const newTarget=simulate({target:'A11',width:300});
  p.update(newTarget);
  assert.equal(map.version,version,'changing target and pulse width leaves the field unchanged');
  assert.equal(find(p,'Target').userData.fiber,'A11');
  p.update(simulate({drive:0,offset:12}));
  assert.equal(find(p,'C1').position.x,12);
  assert.equal(find(p,field.name),field);
  assert.equal(field.material.map,map);
  assert.ok(map.version>version);
  assert.equal(p.fieldPeak,0);
  assert.deepEqual(point(87,-57),point(-103,-30));
  assert.equal(find(p,'Strongest alternate').visible,false);
  p.dispose();
});

test('response brightness follows physical time including the change of solver time step',()=>{
  const r=simulate({width:100});
  const p=createResearchProjection(r,{layer:'response',phase:0});
  const cables=find(p,'Pickable Atlas fibres');
  const i=r.fibers.findIndex(f=>f.id===r.rival.id);
  const brightness=()=>{
    const color=new THREE.Color(); cables.getColorAt(i,color);
    return color.r;
  };
  const start=brightness();
  p.update(r,{phase:r.rival.peakTime});
  const peak=brightness();
  assert.ok(peak>start);
  const j=44;
  p.update(r,{phase:(r.times[j]+r.times[j+1])/2});
  close((brightness()-start)/(peak-start),(r.rival.trace[j]+r.rival.trace[j+1])/(2*r.rival.score));
  const held=brightness();
  p.tick(9);
  close(brightness(),held);
  p.update(r,{phase:null});
  p.tick(4.4);
  close(p.phase,.1);close(brightness(),peak);
  p.update(r,{layer:'anatomy'});
  const version=cables.instanceColor.version;
  p.tick(2);
  assert.equal(cables.instanceColor.version,version,'anatomy consumes no per-frame GPU uploads');
  p.dispose();
});

test('changing design releases GPU resources once and preserves the held pose',()=>{
  const p=createResearchProjection(simulate({}),{layer:'field'});
  p.root.position.set(2,4,1);
  const scene=new THREE.Scene();scene.add(p.root);
  const releases=[];
  const monitor=()=>p.root.traverse(node=>{
    for(const resource of [node.isInstancedMesh?node:null,node.geometry,node.material,node.material?.map]){
      if(!resource) continue;
      const index=releases.push(0)-1;
      resource.addEventListener('dispose',()=>releases[index]++);
    }
  });
  monitor();
  p.update(simulate({design:'sieve'}));
  assert.ok(releases.length>0 && releases.every(count=>count===1));
  assert.equal(p.root.parent,scene);
  assert.deepEqual(p.root.position.toArray(),[2,4,1]);
  monitor();
  p.dispose();p.dispose();p.tick(1);
  assert.ok(releases.every(count=>count===1));
  assert.equal(scene.children.length,0);
});

test('C1 shift retains the local grip point as pose, scale, and solver settings change',()=>{
  const run=simulate({offset:3}), p=createResearchProjection(run);
  const holder=new THREE.Group();
  holder.add(p.root);
  holder.rotation.set(-.5,-.6,.22);
  holder.position.set(-1,1.2,2);
  holder.scale.set(.8,1.6,1.9);
  const [x,y]=run.contacts[0].path[6];
  const ray=(dx,dy=0)=>at(p,vector(x+dx+16,-y+dy+41,100),vector(-16,-41,-100).normalize());
  const shift=p.beginShift({ray:ray(0)});
  assert.equal(typeof shift,'function');
  assert.equal(shift(ray(0)),3);
  assert.equal(shift(ray(0,12)),3);
  assert.equal(shift(ray(-6)),-3);
  assert.equal(shift({ray:ray(11)}),14);
  p.update(simulate({offset:14,drive:2,target:'A17'}));
  holder.scale.setScalar(1.5);
  holder.rotation.y=1;
  assert.equal(shift(ray(11)),14);
  assert.equal(shift(ray(90)),20);
  assert.equal(shift(ray(-90)),-20);
  assert.equal(shift(ray(0)),3);
  assert.equal(shift(at(p,vector(1,0,10),vector(1,0,0))),null);
  assert.equal(shift(null),null);
  holder.visible=false;
  assert.equal(shift(ray(6)),null);
  holder.visible=true;
  p.update(simulate({design:'sieve'}));
  assert.equal(shift(ray(0)),null, 'a new contact invalidates the original drag');
  p.dispose();
});

test('C1 hit tolerance never steals a competing fibre, return or edge-on gesture',()=>{
  const p=createResearchProjection(simulate({}));
  for(const design of ['cuff','intrafascicular','microchannel','sieve']){
    const run=simulate({design,opposing:true,drive:0});
    p.update(run);
    const {x,y}=run.contacts[0];
    const ray=(a,b)=>at(p,vector(a,-b,100),vector(0,0,-1));
    const shift=p.beginShift(ray(x,y));
    assert.equal(typeof shift,'function');
    assert.equal(shift(ray(x+5,y)),5);
    assert.equal(p.beginShift(ray(180,180)),null);
    assert.equal(p.beginShift(at(p,vector(x,-y,1),vector(1,0,0))),null);
    const ret=run.contacts[1];
    if(!ret.remote) assert.equal(p.beginShift(ray(ret.x,ret.y)),null);
    if(design==='intrafascicular') {
      const rival=run.fibers.find(f=>f.id==='A13');
      assert.equal(p.beginShift(ray(rival.x,rival.y)),null);
      assert.equal(p.pick(ray(rival.x,rival.y)),'A13');
    }
    if(design==='microchannel') {
      assert.equal(typeof p.beginShift(ray(x-5,y)),'function','controller tolerance outside the contact');
      assert.equal(p.beginShift(ray(x-8,y)),null);
    }
  }
  p.dispose();
  assert.equal(p.beginShift(new THREE.Ray()),null);
});

test('every face and contact is reachable from the actual projector viewpoint',()=>{
  const p=createResearchProjection(simulate({}));
  p.root.scale.setScalar(2.8);
  p.root.position.y=1.88;
  const local=find(p,'Atlas coordinates (µm)');
  const aim=(x,y)=>{
    const eye=vector(0,1.6,3.5);
    const point=local.localToWorld(vector(x,-y,0));
    return new THREE.Ray(eye,point.sub(eye).normalize());
  };
  for(const design of ['cuff','microchannel','intrafascicular','sieve']){
    const run=simulate({design});
    p.update(run);
    for (const {id,x,y} of run.fibers) {
      assert.equal(p.pick(aim(x,y)),id);
      assert.equal(p.beginShift(aim(x,y)),null);
    }
    const {x,y}=run.contacts[0];
    const shift=p.beginShift(aim(x,y));
    assert.equal(shift(aim(x+4,y)),4);
  }
  p.dispose();
});

test('a saved cuff pose and later turns move the source, return and seam together without turning the nerve',()=>{
  const initial=simulate({angle:37,offset:8});
  const p=createResearchProjection(initial,{layer:'field'});
  const frame=find(p,'Atlas coordinates (µm)');
  const source=find(p,'C1'),mount=find(p,'Interface and return');
  const fibers=find(p,'Pickable Atlas fibres');
  const map=find(p,'Cathodic extracellular potential at z = 0').material.map;
  const ray=(x,y)=>at(p,vector(x,-y,50),vector(0,0,-1));
  const hit=(mesh,x,y)=>{
    const {origin,direction}=ray(x,y);
    mesh.updateWorldMatrix(true,false);
    const nearest=new THREE.Raycaster(origin,direction).intersectObject(mesh,false)[0];
    return nearest && frame.worldToLocal(nearest.point).z;
  };
  const first=initial.contacts[0];
  const grab=p.beginShift(ray(first.x,first.y));
  assert.equal(typeof grab,'function');
  for(const angle of [37,-90,130,180,-180,0]){
    const before=map.version;
    const r=angle===37 ? initial : simulate({...initial.setup,angle});
    p.update(r);
    if(angle!==37) {
      assert.ok(map.version>before,'angle alone must refresh the field');
      assert.equal(grab(ray(first.x,first.y)),null,'turning the cuff releases an old C1 drag');
    }
    assert.equal(find(p,'C1'),source);
    assert.equal(find(p,'Interface and return'),mount);
    assert.equal(find(p,'Pickable Atlas fibres'),fibers);
    assert.equal(find(p,'Cathodic extracellular potential at z = 0').material.map,map);
    close(p.fieldPeak,fieldPlane(r.setup).peak);
    const [c1,ret]=r.contacts;
    assert.ok(hit(source,c1.x,c1.y)>3,'actual C1 mesh covers the rotated, translated contact');
    assert.ok(hit(mount,ret.x,ret.y)>3,'actual return mesh covers the rotated remote flank');
    const a=angle*Math.PI/180;
    assert.equal(hit(mount,126*Math.cos(a),126*Math.sin(a)),undefined,'the rotating slot remains open');
    const move=p.beginShift(ray(c1.x,c1.y));
    assert.equal(move(ray(c1.x-6,c1.y)),2,'a grip still translates in Atlas x after rotating');
    assert.equal(p.beginShift(ray(ret.x,ret.y)),null);
    assert.equal(p.pick(ray(r.target.x,r.target.y)),r.target.id);
    for(const [contact,negative] of [[c1,true],[ret,false]]){
      const n=map.image.width;
      const row=Math.floor((contact.y+160)*n/320), col=Math.floor((contact.x+160)*n/320);
      const i=4*(row*n+col);
      assert.equal(map.image.data[i+2]>map.image.data[i],negative);
    }
  }
  p.dispose();
});
