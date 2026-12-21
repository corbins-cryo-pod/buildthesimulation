import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {createBench,restore,operate,tick,lift,place,pilotKey} from '../src/lib/crystal-palace/foundry/model.js';
import {initLab,resetImaging,resetReliability} from '../src/lib/crystal-palace/interface/state.js';
import {ids,initial,manual,tracks,series,phantom,rack,place as dock,settings,hint} from '../src/lib/crystal-palace/reliability/register.js';
import {pose,transform,inverse,register,markers,witness,solve,measure,imagePlane,drive,count,width,height,pitch} from '../src/lib/crystal-palace/reliability/register-model.js';
import {fixture} from './helpers/palace-workbench.mjs';

const copy=x=>JSON.parse(JSON.stringify(x));
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<=tol,a+' vs '+b);
const close=(a,b,tol)=>a.forEach((n,j)=>near(n,b[j],tol));
const work=()=>Object.assign(initLab(createBench()),{route:'register'});
const act=(s,id,op,dir=1,held=[])=>operate(s,'register:'+id+':'+op,dir,held);
const ok=r=>assert.ok(r.ok,r.message);
function command(s,id,...ops){
  for(const op of ops)ok(act(s,id,op));
}
function move(s,id){ok(place(s,phantom,dock(id)));command(s,id,'lock');}
function expose(s,id){
  if(manual(id))command(s,id,'mark','mark','mark','mark');
  command(s,id,'run');
  tick(s,3);
  return s.lab.register.stations[id].result;
}
function resume(s){
  const replay=restore(copy(s));
  assert.ok(replay);assert.deepEqual(copy(replay),copy(s));return replay;
}

test('Proper six-axis rigid fits recover a known translation, a half turn, arbitrary tilt and the inverse direction',()=>{
  const source=[[2,-7,4],[1,-1,0],[0,4,-1],[8,-5,1],[6,2,8]];
  const independent=source.map(([x,y,z])=>[z+4,x-1,y+7]);
  const known=register(source,independent);
  close(known.t,[4,-1,7]);close(transform(known,[1,2,3]),[7,0,9]);
  for(const motion of [{yaw:180},{pitch:-90},{roll:90},{yaw:-78,pitch:-37,roll:10},{yaw:76,pitch:55,roll:26}]){
    const actual=pose({...motion,x:3.4,y:-29.3,z:15});
    const target=source.map(p=>transform(actual,p));
    const fit=register(source,target);
    near(fit.rms,0);
    for(const p of [...source,witness]){
      const t=transform(actual,p);
      close(transform(fit,p),t);close(transform(inverse(fit),t),p);
    }
  }
  const reflected=register(markers,markers.map(([x,y,z])=>[-x,y,z]));
  assert.ok(reflected.rms>1);
  const [a,b,c]=reflected.r;
  near(new Vector3(...a).cross(new Vector3(...b)).dot(new Vector3(...c)),1);
  const flat=[[0,0,0],[1,0,0],[0,1,0]];
  assert.ok(register(flat,flat));
  for(const bad of [null,[[1,1,1]],[[0,0,0],[1,1,1],[2,2,2]],[[1,1,1],[2,4,NaN],[3,5,6]]]){
    assert.equal(register(flat,bad),null);assert.equal(register(bad,flat),null);
  }
});

test('Instrument grid residuals and the held-out E error are distinct, and the planted D offset fails',()=>{
  for(const yaw of [-20,-5,0,15,20])for(const pitch of [0,6])for(const roll of [-6,0]){
    const deck={x:8,y:-6,yaw,pitch,roll};
    const points=markers.map((_,i)=>measure(deck,i)),e=measure(deck,4);
    const result=solve(points,e);
    assert.ok(result.ok);
    near(result.yaw,yaw,.05);close(result.t,[8,-6,0],.04);
    close(result.target,witness,.06);
    const shifted=solve(points,[e[0]+1,e[1],e[2]]);
    near(shifted.rms,result.rms);assert.equal(shifted.ok,false);
    points[3]=measure({...deck,fault:true},3);
    assert.ok(!solve(points,e).ok);
  }
});

test('One phantom, nine interlocked seats, interrupted travel, explicit mark invalidation and a preserved reference',()=>{
  const s=work(),start=ids[0];
  assert.equal(s.locations[phantom],rack);
  for(const k of ['img-12-01','img-14-01','data-15-01','reg-15-07','nonsense'])
    assert.equal(place(s,phantom,k).ok,false);
  assert.equal(place(s,'rec-ref',dock(start)).ok,false);
  assert.equal(act(s,start,'lock').ok,false);
  ok(place(s,phantom,dock(start)));
  assert.equal(act(s,start,'lock',1,[phantom]).ok,false);
  assert.equal(act(s,start,'x').ok,false);
  command(s,start,'lock','mark','mark');
  assert.equal(act(s,start,'run').ok,false);
  assert.equal(lift(s,phantom).ok,false);
  assert.equal(place(s,phantom,dock(ids[1])).ok,false);
  command(s,start,'x','y','yaw','mode');
  const q=s.lab.register;
  assert.deepEqual(q.stations[start].marks,[]);
  assert.equal(act(s,start,'bogus').ok,false);
  assert.equal(act(s,start,'mark:extra').ok,false);
  assert.equal(act(s,start,'view').ok,false);
  const first=expose(s,start);
  assert.ok(first.fit.ok);
  const saved=copy(q.reference);
  command(s,start,'view');assert.ok(!q.stations[start].corrected);
  command(s,start,'view','mode','mode');
  const bad=expose(s,start);
  assert.equal(bad.fit.ok,false);
  assert.equal(act(s,start,'view').ok,false);
  assert.deepEqual(copy(q.reference),saved);
  command(s,start,'lock');
  for(const id of ids.slice(1)){
    move(s,id);
    if(manual(id))command(s,id,'mark','mark','mark','mark');
    command(s,id,'run');tick(s,.35);
    assert.equal(act(s,id,'x').ok,false);assert.equal(act(s,id,'lock').ok,false);
    assert.equal(lift(s,phantom).ok,false);
    command(s,id,'run');
    assert.equal(q.stations[id].result,null);
    command(s,id,'run');tick(s,.6);
    const replay=resume(s);
    tick(s,3);tick(replay,3);
    assert.deepEqual(copy(s),copy(replay));
    const r=q.stations[id].result;
    assert.equal(r.fit.ok,true);
    close(r.target,transform(first.fit,witness),.06);
    assert.equal(r.reference.n,saved.n);
    command(s,id,'view','view','lock');
  }
  ok(place(s,phantom,rack));
  resume(s);
  resetReliability(s);
  assert.deepEqual(s.lab.register,initial());
  assert.equal(s.locations[phantom],rack);
  resume(s);
});

test('Motion reader reprojects the recorded mechanical path and never draws a fictitious velocity across a missing frame',()=>{
  const s=work(),gait='15-03',reader='15-04';
  move(s,reader);assert.equal(act(s,reader,'run').ok,false);
  command(s,reader,'lock');
  move(s,gait);command(s,gait,'mode','mode');
  const original=expose(s,gait);
  command(s,gait,'lock');
  move(s,reader);command(s,reader,'x','yaw');
  const observed=expose(s,reader),path=observed.path;
  assert.equal(path.local.length,count);
  assert.equal(path.source,original.n);
  near(path.seconds,2.2);
  for(let i=0;i<count;i++){
    if(i===12){assert.equal(path.local[i],null);assert.equal(path.samples[i],null);continue;}
    close(path.local[i],drive(2,i),.05);
    close(path.samples[i],transform(observed.fit,drive(2,i)),.05);
  }
  assert.notDeepEqual(observed.path.samples[0],original.path.samples[0]);
  near(path.distance,original.path.distance);
  command(s,reader,...Array(12).fill('index'));
  assert.match(hint(s,reader),/Missing/);
  command(s,reader,'mode','mode','mode');
  assert.equal(s.lab.register.stations[reader].result,observed);
  command(s,reader,'lock');
  move(s,gait);command(s,gait,'mode');
  const straight=expose(s,gait);
  near(straight.path.distance,36,.001);near(straight.path.speed,15,.001);
  near(path.seconds,2.2);
  resume(s);
});

test('Synthetic imaging channels are distinct, sample one rigid frame and provide deterministic projections',()=>{
  const means=[];
  for(const id of ids.filter(series)){
    const d=initial().stations[id];
    const scan={id,deck:settings(id,d)};
    const a=imagePlane(scan,8),b=imagePlane({...scan},8);
    assert.equal(a.valid,true);assert.equal(a.z,0);assert.ok(a.mean>0);
    assert.deepEqual(a.pixels,b.pixels);assert.equal(a.pixels.length,width*height);
    assert.notEqual(imagePlane(scan,5).mean,a.mean);
    const alternate={id,deck:settings(id,{...d,mode:1})};
    assert.notDeepEqual(imagePlane(alternate,8).pixels,a.pixels);
    assert.equal(imagePlane(scan,17).valid,false);
    means.push(a.mean);
  }
  assert.equal(new Set(means).size,5);
  const u=new Vector3(),v=new Vector3();
  for(const yaw of [-20,0,15]){
    const deck={x:4,y:-2,yaw,mode:0};
    const {pixels}=imagePlane({id:'15-09',deck},8);
    const top=pixels.indexOf(Math.max(...pixels));
    u.set((top%width-(width-1)/2)*pitch,((height-1)/2-Math.floor(top/width))*pitch,0);
    v.set(...transform(pose(deck),witness));v.z=0;
    assert.ok(u.distanceTo(v)<2*pitch);
  }
});

test('Micro-CT view pins a Phase V stack through reset and explicitly marks absent sections',()=>{
  const s=work(),id='15-06';
  move(s,id);ok(act(s,id,'mode',-1));
  assert.equal(act(s,id,'run').ok,false);
  ok(place(s,'img-ref','img-13-02'));
  for(const op of ['lock','gap','scan'])ok(operate(s,'volume:13-02:'+op));
  tick(s,4);
  command(s,id,'index','run');
  tick(s,.4);
  resetImaging(s);
  assert.equal(s.lab.volume.stack,null);
  const rr=resume(s);
  tick(s,3);tick(rr,3);
  assert.deepEqual(copy(rr),copy(s));
  const r=s.lab.register.stations[id].result;
  assert.equal(r.insert.sample.serial,'REF-100');
  assert.equal(r.insert.volume.missing,9);
  assert.deepEqual(imagePlane(r,9),{valid:false,z:null,pixels:null});
  const reading=s.history.at(-1).reading;
  assert.equal(reading.section.mean,null);assert.equal(reading.section.valid,false);
  assert.equal(reading.insert.missing,9);
  assert.ok(imagePlane(r,8).valid);assert.ok(imagePlane(r,10).valid);
  assert.match(hint(s,id),/Missing/);command(s,id,'index','view');
  assert.doesNotMatch(hint(s,id),/Missing/);
  resume(s);
});

for(const eye of [1.16,1.62])test('XR lever pull, sighting and nine linked cast measurements at '+eye+' m',t=>{
  const {step,room,hand,state,scene,note}=fixture(t,true,eye,'register',raw=>raw,pilotKey);
  const left=hand(),right=hand();
  const grip=()=>{
    assert.ok(left.grip('Grip · '+phantom));step();assert.ok(room.holding,note());
  };
  grip();
  for(const [i,id] of ids.entries()){
    room.command(i);step();
    const control=op=>'Control · register:'+id+':'+op;
    const tap=op=>{assert.ok(right.tap(control(op)),id+' · '+op+' · '+note());step();};
    const read=()=>state().lab.register.stations[id];
    left.drop('Socket · '+dock(id));
    assert.equal(state().locations[phantom],dock(id),note());
    const seat=scene.getObjectByName('Seat · '+dock(id));
    const open=seat.getWorldPosition(new Vector3());
    function lever(travel){
      assert.ok(right.grip(control('lock')));
      right.k.position.y+=travel;right.k.updateMatrixWorld(true);step(2);
      room.drop(right.k,false);step();
    }
    if(!i){
      lever(.033);assert.equal(read().locked,false,'short throw');
    }
    lever(.091);
    assert.ok(read().locked,id+' · '+note());
    assert.ok(seat.getWorldPosition(new Vector3()).distanceTo(open)>.04);
    tap('yaw');tap('x');
    if(manual(id))for(let j=0;j<4;j++)tap('mark');
    else tap('index');
    if(id==='15-02'){
      right.tap('15-02 · Stereo verifier');step();
      for(const [index,k] of ['left','right'].entries()){
        const eye=scene.getObjectByName('Stereo · '+k);
        assert.ok(eye?.visible);assert.equal(eye.layers.mask,2<<index);
      }
      room.command('close');step();
      assert.ok(!room.mapOpen);
    }
    tap('run');
    if(tracks(id)){
      const point=seat.getWorldPosition(new Vector3());
      step(4);
      assert.ok(point.distanceTo(seat.getWorldPosition(new Vector3()))>.002);
    }
    step(13);
    assert.ok(read().result?.fit.ok,id+' · '+note());
    tap('view');assert.equal(read().corrected,false);
    lever(-.08);assert.equal(read().locked,false);
    grip();
  }
  room.command(0);step();left.drop('Socket · '+rack);
  assert.equal(state().locations[phantom],rack);
  const final=restore(state());
  assert.equal(final.lab.register.counter,9);
  assert.equal(final.lab.register.track.source,'15-03');
});
