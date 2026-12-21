import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,CylinderGeometry,Group,Mesh,PerspectiveCamera,PlaneGeometry,Raycaster,Vector3} from 'three';
import {pilotKey,createBench,operate,tick,lift,place,restore} from '../src/lib/crystal-palace/foundry/model.js';
import {electrical} from '../src/lib/crystal-palace/foundry/pattern.js';
import {initLab,importFilm} from '../src/lib/crystal-palace/interface/state.js';
import {interfaceView} from '../src/lib/crystal-palace/interface/layout.js';
import {frames,hasData} from '../src/lib/crystal-palace/imaging/session.js';
import {nas,gpu,cpu,ids,deck,compare,solver,source,profile} from '../src/lib/crystal-palace/imaging/archive.js';
import {build} from '../src/lib/crystal-palace/imaging/archive-scene.js';
import {fixture} from './helpers/palace-workbench.mjs';

const copy=x=>JSON.parse(JSON.stringify(x));
const fresh=()=>Object.assign(initLab(createBench()),{route:'archive'});
const good=r=>assert.ok(r.ok,r.message);
const use=(s,...controls)=>{for(const op of controls)good(operate(s,op));};
const put=(s,k,slot)=>good(place(s,k,slot));
const data='img-data';
const control=(id,op)=>'archive:'+id+':'+op;
const latch=(s,id)=>use(s,control(id,'latch'));
const archive=(s,seconds=1.5)=>{use(s,control(nas,'write'));tick(s,seconds);};
function move(s,from,to){
  latch(s,from);put(s,data,deck(to));latch(s,to);
}
function capture(s,item='img-ref',id='12-01',extra=[]){
  put(s,item,'img-'+id);
  const op=k=>'micro:'+id+':'+k;
  use(s,op('lock'),...extra.map(op),op('scan'));
  tick(s,4);use(s,op('lock'));
}

test('Drive locks and an interrupted write retain the exact selected observation after queue eviction',()=>{
  const s=fresh();
  const write=control(nas,'write');
  assert.equal(operate(s,control(nas,'latch'),1,[data]).ok,false);
  assert.equal(operate(s,write).ok,false);
  assert.equal(place(s,data,'img-01-02').ok,false);
  latch(s,nas);assert.equal(operate(s,write).ok,false);
  assert.equal(lift(s,data).ok,false);
  assert.equal(place(s,data,deck(gpu)).ok,false);
  capture(s);
  use(s,control(nas,'source')); // pin oldest, rather than auto-following the queue
  const first=copy(source(s));
  archive(s,.32);
  assert.equal(operate(s,control(nas,'latch')).ok,false);
  assert.equal(operate(s,control(nas,'source')).ok,false);
  const replay=restore(copy(s));assert.ok(replay);tick(replay,2);tick(s,2);
  assert.deepEqual(copy(replay),copy(s));
  assert.equal(operate(s,write).ok,false);
  use(s,'micro:12-01:lock');
  for(let i=0;i<34;i++){use(s,'micro:12-01:scan');tick(s,3);}
  assert.equal(frames(s).length,32);
  assert.equal(source(s),undefined);
  assert.equal(operate(s,write).ok,false);
  use(s,control(nas,'source'));assert.ok(source(s));
  const a=s.lab.archive;
  assert.equal(a.saved.length,1);
  assert.deepEqual(copy(a.saved[0]),{...first,solver,signal:null});
  const mutated=copy(s);mutated.lab.archive.saved[0].sample.serial='corrupted';
  assert.deepEqual(copy(restore(mutated)),copy(s));
});

test('Registered XY overlap comes from the rotated sensor footprints and refuses invalid registration',()=>{
  const base={version:1,solver,n:2,sample:{item:'b',revision:3,serial:'B–01'},view:{x:0,y:0,fov:200,aspect:2}};
  const b={...copy(base),n:3,view:{...base.view,x:75,y:-10,turn:1}};
  assert.deepEqual(compare(base,b),{dx:75,dy:-10,width:75,height:100,x:62.5,y:0});
  assert.ok(compare(base,{...b,view:{...b.view,x:200}}).error);
  assert.ok(compare(base,{...b,sample:{...b.sample,revision:4}}).error);
  assert.ok(compare(base,{...b,sample:{...b.sample,nm:250}}).error);
  assert.ok(compare(base,{...b,version:2}).error);
  assert.ok(compare(base,{...b,solver:'v2'}).error);
  assert.ok(compare(base,{...b,volume:{index:9,missing:9}}).error);
  assert.ok(compare(base,{...b,volume:{source:'13-06',setting:-15}}).error);
  const compressed={...base,volume:{source:'13-11',setting:4},view:{...base.view,fov:96}};
  assert.equal(compare(base,compressed).width,100);
});

test('A frozen Phase IV channel accompanies its source tile, independent of later edits and replays',()=>{
  const s=fresh();
  put(s,'rec-ref','rec-dock');put(s,'rec-lead1','rec-in1');
  use(s,'record:10-11:lock','record:10-10:take','record:10-11:lock');
  capture(s,'rec-ref');
  latch(s,nas);archive(s);
  const a=s.lab.archive;
  const clip=copy(s.lab.record.clip);
  assert.deepEqual(a.saved[0].signal.channels[0].trace,clip.channels[0].trace);
  put(s,'rec-ref','rec-dock');
  use(s,'record:10-11:lock','record:10-10:gain','record:10-10:take','record:10-11:lock');
  assert.notDeepEqual(s.lab.record.clip.channels[0].trace,clip.channels[0].trace);
  move(s,nas,cpu);
  put(s,'img-ref','img-'+cpu);
  assert.equal(operate(s,control(cpu,'solve')).ok,false);
  put(s,'img-ref','img-refhome');put(s,'rec-ref','img-'+cpu);
  assert.equal(operate(s,control(cpu,'solve'),1,['rec-ref']).ok,false);
  use(s,control(cpu,'trace'),control(cpu,'solve'));
  assert.equal(lift(s,'rec-ref').ok,false);
  tick(s,1.5);assert.equal(a.result.signal.rms,clip.channels[0].rms);
  use(s,control(cpu,'channel'),control(cpu,'solve'));tick(s,1.5);
  assert.equal(a.result.signal.rms,null);
  assert.deepEqual(copy(restore(copy(s))),copy(s));
});

test('A patterned wafer archives optical and SEM views, then recomputes the original die resistance',()=>{
  const s=fresh();
  use(s,'etch','width','review','issue');
  for(const id of ['03-03','02-08','02-03','02-10','04-01','04-05']){
    put(s,'b',id);use(s,'door:'+id,'run:'+id);tick(s,4);use(s,'door:'+id);
  }
  capture(s,'b','12-07',['mode','x']);
  latch(s,nas);archive(s);
  put(s,'b','img-13-01');use(s,'volume:13-01:lock','volume:13-01:scan');tick(s,5);
  use(s,'volume:13-01:lock');archive(s);move(s,nas,gpu);
  const a=s.lab.archive;
  use(s,control(gpu,'split'),control(gpu,'mark'));
  assert.equal(a.comparison.registration.dx,100);
  assert.deepEqual([a.comparison.a,a.comparison.b],[2,1]);
  move(s,gpu,cpu);
  put(s,'b','img-'+cpu);use(s,control(cpu,'line'),control(cpu,'solve'));tick(s,2);
  assert.equal(a.result.ohms,electrical(s.wafers.b.pattern).ohms);
  assert.equal(a.result.microwatts,1/a.result.ohms);
  assert.equal(profile(a.saved[0],3).h.length,257);
  assert.deepEqual(copy(restore(copy(s))),copy(s));
});

test('Both eyes reach the drive, match plate, screen and every dial with the tray open and shut',()=>{
  const stations=Object.fromEntries(ids.map(k=>[k,new Group()]));
  const targets=[],travel={},slots={};
  function add(p,key,x,y,z,geometry){
    const o=new Mesh(geometry);o.position.set(x,y,z);p.add(o);o.name=key;targets.push(o);return o;
  }
  const ctx=new Proxy({},{get:()=>()=>{}});
  const update=build({stations,travel:key=>travel[key],
    slot(p,key,label,x,y,z){
      const anchor=new Group();p.add(anchor);anchor.position.set(x,y,z);slots[key]=anchor;
      add(anchor,key,0,.014,0,new CylinderGeometry(.061,.061,.048,24));return anchor;
    },
    control(p,key,label,x,y,z,w,h,d){return add(p,key,x,y,z,new BoxGeometry(w,h,d));},
    screen(p,label,x,y,z,w,h){
      add(p,label,x,y,z,new PlaneGeometry(w,h));return {getContext:()=>ctx,refresh(){}};
    }});
  const camera=new PerspectiveCamera(66,1,.01,10),vec=new Vector3(),ray=new Raycaster();
  const s=fresh();
  assert.equal(targets.length,22);
  for(const id of ids){
    const [x,z,u,y,v]=interfaceView(id);
    const list=targets.filter(t=>stations[id].getObjectById(t.id));
    put(s,data,deck(id));
    function check(){
      update(s,[],1);stations[id].updateMatrixWorld(true);
      for(const h of [1.16,1.62])for(const eye of [-.033,.033]){
        camera.position.set(x+eye,h-.90,z);camera.lookAt(u,y,v);camera.updateMatrixWorld(true);
        for(const node of list){
          node.getWorldPosition(vec).project(camera);
          assert.ok(Math.max(Math.abs(vec.x),Math.abs(vec.y))<1,node.name+' in view');
          ray.setFromCamera(vec,camera);
          assert.equal(ray.intersectObjects(list,false)[0]?.object.name,node.name,id+' at '+h+' m');
        }
      }
    }
    check();
    const socket=slots[deck(id)],start=socket.parent.position.z;
    travel[control(id,'latch')]=.7;update(s,[],.1);
    assert.ok(socket.userData.busy&&socket.parent.position.z<start);
    travel[control(id,'latch')]=0;latch(s,id);check();latch(s,id);check();
    assert.equal(socket.userData.busy,false);
    assert.equal(socket.parent.position.z,start);
  }
});

for(const h of [1.16,1.62])test('Physical imaging cartridge carries two records between all three readers at '+h+' m',t=>{
  const {hand,step,state,note,room}=fixture(t,true,h,'micro',restore,pilotKey);
  const left=hand(),right=hand();
  function tap(id){assert.ok(right.tap('Control · '+id),id+' '+note());step(10);}
  function take(k){assert.ok(left.grip('Grip · '+k),note());step();assert.ok(room.blocks(left.k),note());}
  function release(k,slot){left.drop('Socket · '+slot);assert.equal(state().locations[k],slot,note());}
  take('img-ref');release('img-ref','img-12-01');
  tap('micro:12-01:lock');tap('micro:12-01:scan');
  tap('micro:12-01:x');tap('micro:12-01:scan');
  room.command('archive');step();
  tap(control(nas,'latch'));tap(control(nas,'write'));tap(control(nas,'source'));tap(control(nas,'write'));
  assert.equal(state().lab.archive.saved.length,2,note());
  tap(control(nas,'latch'));take(data);room.command('next');step();release(data,deck(gpu));
  tap(control(gpu,'latch'));tap(control(gpu,'split'));tap(control(gpu,'mark'));
  assert.equal(state().lab.archive.comparison.registration.dx,100,note());
  tap(control(gpu,'latch'));take(data);room.command('next');step();release(data,deck(cpu));
  tap(control(cpu,'latch'));tap(control(cpu,'line'));tap(control(cpu,'solve'));
  assert.equal(state().lab.archive.result.frame,1,note());assert.ok(hasData(state(),cpu));
});

test('A film step and a missing print site remain attributable to their own instruments and frames',()=>{
  const s=fresh();
  assert.ok(importFilm(s,{serial:'C–01',revision:4,nm:200,height:198,sheet:.5}));
  capture(s,'img-film');latch(s,nas);archive(s);
  put(s,'img-film','img-filmhome');
  assert.ok(importFilm(s,{serial:'C–01',revision:5,nm:400,height:403,sheet:.25}));
  use(s,'print:06-10:skip','print:06-10:issue');
  put(s,'pr-plate','pr-06-01');
  use(s,'print:06-01:cover','print:06-01:run');tick(s,5);
  use(s,'print:06-01:cover');
  capture(s,'pr-plate','12-03');archive(s);
  move(s,nas,gpu);
  use(s,control(gpu,'split'));
  assert.equal(operate(s,control(gpu,'mark')).ok,false);
  move(s,gpu,cpu);
  use(s,control(cpu,'solve'));tick(s,2);
  const a=s.lab.archive;
  assert.deepEqual(a.result.plate,{id:'06-01',gridUm:25,merged:[],missing:[1]});
  use(s,control(cpu,'frame'));
  put(s,'img-film','img-'+cpu);
  assert.equal(operate(s,control(cpu,'solve')).ok,false);
  put(s,'img-film','img-filmhome');
  use(s,control(cpu,'solve'));tick(s,2);
  assert.deepEqual(a.result.film,{nm:200,stylus:198,sheet:.5,deltaNm:2});
  assert.deepEqual(copy(restore(copy(s))),copy(s));
});

test('A missing slice keeps its position and provenance but cannot be replayed as a measured zero',()=>{
  const s=fresh(),id='13-02';
  put(s,'img-ref','img-'+id);
  use(s,'volume:13-02:lock','volume:13-02:gap','volume:13-02:scan');tick(s,5);
  latch(s,nas);archive(s);
  use(s,'volume:01-04:z','volume:01-04:save');archive(s);
  const v=s.lab.archive.saved.at(-1).volume;
  assert.equal(v.index,v.missing);assert.equal(v.mean,null);
  move(s,nas,gpu);
  assert.equal(operate(s,control(gpu,'mark')).ok,false);
  move(s,gpu,cpu);
  assert.equal(operate(s,control(cpu,'solve')).ok,false);
  use(s,control(cpu,'frame'),control(cpu,'solve'));tick(s,2);
  assert.equal(s.lab.archive.result.frame,1);
  assert.deepEqual(copy(restore(copy(s))),copy(s));
});
