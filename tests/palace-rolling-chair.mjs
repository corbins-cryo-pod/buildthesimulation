import test from 'node:test';
import assert from 'node:assert/strict';
import {Group, Scene} from 'three';
import {createRollingChairs,chairRadius} from '../src/lib/crystal-palace/rolling-chair.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';
import {twoHandTransform,manipulationAxes} from '../src/lib/crystal-palace/two-hand-transform.js';
import {Matrix4} from 'three';

const room={groundRadius:12,balconyInner:10,balconyOuter:12,balconyY:4,doorHalfWidth:1,padOuter:14,
  walls:[[2,-3,2,3,3,.05]],landmarks:[{id:'hall',x:0,y:0,z:0}]};

test('a hand stroke requires contact, coasts after release, brakes and stops against room geometry',t=>{
  const nav=navigationFromData(room,{stations:{},benches:[[0,-.6,.6,.25,0,.8,0]]});
  const seats=createRollingChairs(new Scene());t.after(()=>seats.dispose());
  let feet={x:0,y:0,z:.1};const chair=seats.add(feet);
  seats.sit(chair);
  const hand=new Group();hand.position.set(0,1.25,-.42);
  assert.equal(seats.grip(hand,nav),false);
  hand.position.y=.82;assert.ok(seats.grip(hand,nav));
  for(let i=0;i<6;i++){hand.position.x-=.012;feet=seats.tick(1/72,0,0,0,nav,feet);}
  seats.release(hand);
  const start=feet.x;
  for(let i=0;i<72;i++)feet=seats.tick(1/72,0,0,0,nav,feet);
  assert.ok(feet.x>start+.35);
  seats.stop();const stopped=feet.x;
  for(let i=0;i<10;i++)feet=seats.tick(1/72,0,0,0,nav,feet);
  assert.equal(feet.x,stopped);
  for(let i=0;i<360;i++)feet=seats.tick(1/72,1,0,0,nav,feet);
  assert.ok(feet.x>1.5&&feet.x<2-chairRadius);
  seats.follow(feet,.3);assert.equal(chair.position.x,feet.x);
  seats.leave();assert.equal(seats.riding,false);
});

test('stick trim has a dead zone, continuous yaw and device lift independent of frame rate',()=>{
  const left=new Group(),right=new Group();left.position.x=-.2;right.position.x=.2;
  const pad=(x,y)=>({axes:[0,0,x,y]});
  assert.equal(manipulationAxes(pad(.1,.1),pad(.08,.12),0,.1).side,0);
  function run(hz){
    const update=twoHandTransform(left,right,new Matrix4(),true);
    let result;for(let i=0;i<hz;i++)result=update(manipulationAxes(pad(.48,0),pad(.42,-.6),0,1/hz));
    return result;
  }
  const a=run(72),b=run(90);
  assert.ok(a.elements[12]>.1&&a.elements[13]>.1);
  assert.ok(a.elements[8]<-.1);
  a.elements.forEach((n,i)=>assert.ok(Math.abs(n-b.elements[i])<1e-8));
});
