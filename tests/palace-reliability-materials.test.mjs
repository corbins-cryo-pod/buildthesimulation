import test from 'node:test';
import assert from 'node:assert/strict';
import {DynamicDrawUsage} from 'three';
import {fixture} from './helpers/palace-workbench.mjs';
import {createBench,pilotKey,restore,lift,operate,place,tick} from '../src/lib/crystal-palace/foundry/model.js';
import {importFilm,initLab} from '../src/lib/crystal-palace/interface/state.js';
import {ids,tools,simulate,elastic,thermalField,section,harmonics,invert,radiance} from '../src/lib/crystal-palace/reliability/materials.js';

const close=(v,ref,eps=1e-8)=>assert.ok(Number.isFinite(v)&&Math.abs(v-ref)<eps,v+' vs '+ref);
const rig=(i,drive,mode=0)=>simulate({id:ids[i-1],drive,mode,part:tools[ids[i-1]].part});
const snapshot=s=>JSON.parse(JSON.stringify(s));
const fresh=()=>Object.assign(initLab(createBench()),{route:'materials'});
const check=r=>assert.ok(r.ok,r.message);
const cmd=(s,id,op,dir=1,held=[])=>operate(s,'materials:'+id+':'+op,dir,held);

test('14-01 and 02 recover the gauge stiffness separately from frame motion and withhold out-of-band fits',()=>{
  const E=1800,w=4,t=.5,A=w*t,I=w*t**3/12;
  for(const mode of [0,1]){
    const {metrics:m}=rig(1,.1,mode);
    close(m.travel+m.fixture,.1);
    close(m.slope,E*A/24);
    close(m.apparent,1/(24/(E*A)+1/m.frame));
    close(m.force,m.travel*m.slope);
  }
  assert.ok(rig(1,.4).issue);assert.equal(rig(1,.4).metrics.slope,null);
  for(const [i,L] of [30,36,24].entries()){
    const {metrics:m}=rig(2,.5,i);
    close(m.slope,48*E*I/L**3);
    close(m.travel+m.fixture,.5);
    assert.ok(m.slope>m.apparent);
  }
  assert.throws(()=>rig(2,.5,3),RangeError);
  assert.equal(rig(2,1.5,2).metrics.slope,null);
  close(section().centre,.25);
  const film={nm:200};
  const expected=E*A+65000*w*.0002;
  close(elastic(ids[0],.1,0,film).metrics.slope,expected/24);
  assert.ok(section(film).EI>E*I);
});

test('14-03 and 06 recover complex moduli from complete cycles, including Newtonian and shifted references',()=>{
  for(const hz of [.25,.5,1,2,4,8]){
    const omega=2*Math.PI*hz,wt=.2*omega;
    const fluid=rig(3,hz).metrics;
    close(fluid.storage,0);close(fluid.loss,12*omega);
    const maxwell=rig(3,hz,1).metrics;
    close(maxwell.storage,85*wt**2/(1+wt**2));close(maxwell.loss,85*wt/(1+wt**2));
    for(const mode of [0,1,2]){
      const dma=rig(6,hz,mode).metrics;
      const t=omega*[.14,.56,.035][mode];
      close(dma.storage,1800+420*t*t/(1+t*t));close(dma.loss,420*t/(1+t*t));
    }
  }
  const reduced=harmonics([[0,.6,1],[1,.8,0],[0,-.6,-1],[-1,-.8,0],[0,.6,1]]);
  close(reduced.storage,.8);close(reduced.loss,.6);
});

test('14-04 friction opposes each stroke and 14-05 separates cantilever travel from Hertz depth at two indexed sites',()=>{
  for(const mode of [0,1]){
    const {rows,metrics:m}=rig(4,2,mode),mu=mode ? .32 : .15;
    close(m.mu,mu);
    for(let i=1;i<rows.length-1;i++){
      const sign=Math.sign(rows[i+1][0]-rows[i-1][0]);
      close(rows[i][1],-sign*mu*2);close(rows[i][3],rows[i][1]*m.radius);
    }
    const hertz=rig(5,2,mode).metrics;
    close(hertz.x,mode?12:-12);close(hertz.reduced,mode?3.2:1.8);
    close(hertz.force,4/3*hertz.reduced*Math.sqrt(50)*2**1.5);
    close(hertz.stroke-2,hertz.force/200);
    assert.equal(rig(5,5,mode).metrics.reduced,null);
  }
});

test('14-07 tare and blank recovery and 14-08 heat integration match injected standards',()=>{
  for(const mode of [0,1,2]){
    const {retained,net,gross}=rig(7,20,mode).metrics;
    close(retained,80);close(net,8);close(gross,8.2+[2,4,0][mode]);
    for(const energy of [10,20,40,60]){
      const m=rig(8,energy,mode).metrics;
      close(m.energy,energy);close(m.perGram,energy/10);close(m.peak,[60,40,80][mode]);
    }
  }
});

test('14-09 inverts a uniform blackbody field, distinguishes emissivity mismatch and preserves invalid pixels',()=>{
  for(const k of [25,40,55,70]){
    const plate=thermalField('mat-pan',k,0);
    assert.equal(plate.metrics.valid,720);plate.pixels.forEach(v=>close(v,k));
  }
  for(const k of [20.66,53.3,89.85,130.9])close(invert(radiance(k)),k,.002);
  const film={nm:200};
  const mismatched=thermalField('mat-strip',55,0,film),matched=thermalField('mat-strip',55,3,film);
  assert.ok(matched.metrics.highest>mismatched.metrics.highest);
  assert.equal(matched.pixels[0],null);
  assert.equal(thermalField('mat-pan',70,3).metrics.highest,null);
});

test('Switch settings across all nine stations give finite serializable channels, including range flags',()=>{
  for(const [id,t] of Object.entries(tools))for(const drive of t.levels)for(const mode of t.modes.keys()){
    if(id==='14-02'&&mode===3)continue;
    const r=simulate({id,part:t.part,drive,mode});
    assert.ok(r.summary.length);
    assert.ok(Object.values(r.metrics).every(x=>typeof x!=='number'||Number.isFinite(x)),id);
    if(r.rows)assert.ok(r.rows.flat().every(Number.isFinite));
  }
});

test('Strip A carries a frozen Phase I coating to other stations until re-racked, with deterministic resume and cancellation',()=>{
  const s=fresh(),id=ids[0],part='mat-strip';
  const film={serial:'C–01',nm:200,revision:3,height:201,sheet:.1};
  assert.ok(importFilm(s,film));
  assert.ok(!place(s,part,'img-14-04').ok&&!place(s,part,'mat-B').ok);
  check(place(s,part,'img-'+id));
  assert.equal(cmd(s,id,'lock',1,[part]).ok,false);
  assert.equal(cmd(s,id,'run').ok,false);
  check(cmd(s,id,'lock'));assert.equal(lift(s,part).ok,false);
  check(cmd(s,id,'run'));tick(s,1);
  check(cmd(s,id,'view'));
  for(const op of ['mode','drive','run','lock'])assert.equal(cmd(s,id,op).ok,false);
  assert.ok(importFilm(s,{...film,nm:420,revision:4}));
  const raw=snapshot(s);raw.lab.materials.running[id].recipe.drive=42;
  const next=restore(raw);assert.ok(next);
  for(const state of [s,next])tick(state,3);
  assert.deepEqual(snapshot(next),snapshot(s));
  const m=s.lab.materials.stations[id],old=snapshot(m.last);
  assert.equal(old.film.nm,200);
  check(cmd(s,id,'drive'));check(cmd(s,id,'run'));tick(s,.8);
  check(cmd(s,id,'stop'));tick(s,3);assert.deepEqual(snapshot(m.last),old);
  check(cmd(s,id,'lock'));
  check(place(s,part,'img-14-02'));
  check(cmd(s,'14-02','lock'));check(cmd(s,'14-02','mode',-1));
  assert.equal(cmd(s,'14-02','run').ok,false);
  check(cmd(s,'14-02','mode'));check(cmd(s,'14-02','run'));tick(s,4);
  assert.equal(s.lab.materials.stations['14-02'].last.film.nm,200);
  check(cmd(s,'14-02','lock'));check(place(s,part,'mat-A'));
  check(place(s,part,'img-14-06'));assert.equal(s.lab.materials.film.nm,420);
  assert.deepEqual(snapshot(m.last),old);
  assert.deepEqual(snapshot(restore(snapshot(s))),snapshot(s));
});

test('A strip, disk and pan each travel in VR, run under lock and show the recorded traces on all nine instruments',async t=>{
  const {room,scene,step,hand,state,note}=fixture(t,true,1.62,'materials',restore,pilotKey);
  const left=hand(),right=hand();
  let reports=0;
  for(const [part,order] of [['mat-strip',[0,1,5]],['mat-disc',[2,3,4]],['mat-pan',[6,7,8]]]){
    room.command(order[0]);step();
    for(const i of order){
      const id=ids[i],ctrl='Control · materials:'+id+':';
      assert.ok(left.grip('Grip · '+part));room.command(i);step();
      left.drop('Socket · img-'+id);
      assert.equal(state().locations[part],'img-'+id);
      for(const op of ['arm','drive','mode','run']){
        assert.ok(right.tap(ctrl+op));step(2);
      }
      assert.ok(state().lab.materials.running[id],id+' '+note());
      for(let j=0;j<4;j++){
        step(2);
        const stage=scene.getObjectByName('Seat · img-'+id);
        stage.traverseVisible(m=>{
          assert.ok(m.matrixWorld.elements.every(Number.isFinite),m.name);
          if(m.isMesh&&m.geometry.attributes.position.usage===DynamicDrawUsage)
            assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
        });
      }
      assert.ok(right.tap(ctrl+'view'));step(21);
      const lab=state().lab.materials;
      assert.equal(lab.count,++reports,id+' '+note());
      assert.equal(lab.stations[id].last.part,part);
      assert.ok(lab.stations[id].raw);
      assert.ok(right.tap(ctrl+'arm'));step();
    }
  }
});

test('The head and deck LOCK move the same cam through real controller strokes, including a cancelled stroke',t=>{
  const {room,step,hand,state,scene}=fixture(t,true,1.16,'materials',restore,pilotKey);
  const a=hand(),b=hand(),cam='Control · materials:14-01:lock',arm='Control · materials:14-01:arm';
  assert.ok(a.grip('Grip · mat-strip'));
  a.drop('Socket · img-14-01');
  const locked=()=>state().lab.materials.stations['14-01'].locked;
  function pull(name,distance){
    assert.ok(b.grip(name));step(1);
    b.k.position.y+=distance;
    b.k.updateMatrixWorld(true);step(2);
    assert.ok(scene.getObjectByName('Seat · img-14-01').userData.busy);
    room.drop(b.k,false);step();
  }
  pull(cam,.024);assert.equal(locked(),false);
  pull(cam,-.11);assert.equal(locked(),true);
  pull(arm,.09);assert.equal(locked(),false);
});
