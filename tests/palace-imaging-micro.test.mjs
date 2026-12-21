import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,CylinderGeometry,Group,Mesh,PerspectiveCamera,PlaneGeometry,Raycaster,Vector3} from 'three';
import {fixture} from './helpers/palace-workbench.mjs';
import {pilotKey,createBench,operate,tick,lift,place,restore} from '../src/lib/crystal-palace/foundry/model.js';
import {initLab,importFilm} from '../src/lib/crystal-palace/interface/state.js';
import {specimen,toField,fromField} from '../src/lib/crystal-palace/imaging/specimen.js';
import {raster} from '../src/lib/crystal-palace/imaging/specimen-image.js';
import {frames} from '../src/lib/crystal-palace/imaging/session.js';
import {ids,scopes,initial,measure,illumination,eyeSlope} from '../src/lib/crystal-palace/imaging/micro.js';
import {build} from '../src/lib/crystal-palace/imaging/micro-scene.js';

const copy=x=>JSON.parse(JSON.stringify(x));
const check=r=>assert.ok(r.ok,r.message);
const fresh=()=>Object.assign(initLab(createBench()),{route:'micro'});
const cmd=(s,id,key,dir=1,held=[])=>operate(s,'micro:'+id+':'+key,dir,held);
const use=(...args)=>check(cmd(...args));
const slide=specimen({},'img-ref');
const scope=(id,mode=0,other={})=>measure(slide,id,{...initial().scopes[id],mode,...other});

test('The two calibration marks stay 100 µm apart at each lens and every sheet orientation',()=>{
  assert.equal(ids.length,11);
  for(const id of ids){
    for(let mode=0;mode<scopes[id].steps.length;mode++){
      let field;
      for(let lens=0;lens<=4;lens++){
        const {view}=scope(id,mode,{lens,x:6,y:-13});
        if(field)assert.equal(field/2,view.fov);
        field=view.fov;
        const [a,b]=slide.marks.map(xy=>toField(xy,view,480,318));
        assert.ok(Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])*field/480-100)<1e-10);
        for(const [j,m] of [a,b].entries()){
          const xy=fromField(m,view,480,318);
          assert.ok(Math.hypot(xy[0]-slide.marks[j][0],xy[1]-slide.marks[j][1])<1e-10);
        }
      }
    }
  }
});

test('Independent optical transfer controls alter measured fields and preserve registry',()=>{
  const left=scope('12-01',1),right=scope('12-01',2);
  assert.ok(left.metrics.parallax>0);
  assert.equal(left.metrics.parallax,right.metrics.parallax);
  const c=scope('12-03',3);
  const blank=raster(slide,121,81,c.view);
  assert.ok(blank.every((v,i)=>i%4===3?v===255:v===0));
  const raw=scope('12-04'),narrow=scope('12-04',3);
  assert.ok(Math.abs(narrow.view.blur*3-raw.view.blur)<1e-10);
  const shutter=scope('12-05',3);
  assert.equal(shutter.view.x,shutter.metrics.travel/2);
  assert.ok(Math.abs(shutter.view.blurX**2-shutter.metrics.travel**2/12)<1e-10);
  const half=scope('12-06'),full=scope('12-06',2);
  assert.equal(full.metrics.response,4*half.metrics.response);
  assert.ok(scope('12-06',2,{z:-12}).metrics.response<full.metrics.response);
  const fade=scope('12-08',2);
  assert.ok(Math.abs(fade.view.gain-Math.exp(-.8))<1e-9);
  for(let i=0;i<36;i++)assert.ok(Math.abs([0,1,2].reduce((a,k)=>a+illumination(i,k),0)-3)<1e-10);
  assert.ok(scope('12-09',4).incomplete);
  assert.equal(scope('12-10',2).metrics.tileWidth,450);
  const mask=scope('12-11',3,{marks:[[77,4],[-37,-51]]});
  assert.deepEqual(mask.area,{x:-37,y:-51,width:114,height:55});
  assert.equal(mask.metrics.area,6270);
  assert.ok(scope('12-11',3,{marks:[[0,0],[0,10]]}).incomplete);
});

test('An interrupted acquisition resumes once, held carriers cannot latch, and marks follow the same slide',()=>{
  const s=fresh(),id='12-01';
  assert.equal(cmd(s,id,'scan').ok,false);
  check(place(s,'img-ref','img-'+id));
  assert.equal(cmd(s,id,'lock',1,['img-ref']).ok,false);
  use(s,id,'lock');
  assert.equal(lift(s,'img-ref').ok,false);
  use(s,id,'mark');use(s,id,'x');use(s,id,'mark');use(s,id,'lens');
  use(s,id,'scan');tick(s,.32);
  assert.equal(cmd(s,id,'lock').ok,false);
  assert.equal(cmd(s,id,'y').ok,false);
  const next=restore(copy(s));
  assert.ok(next);tick(s,3);tick(next,3);
  assert.deepEqual(copy(next),copy(s));
  assert.equal(frames(s).length,1);
  assert.equal(frames(s)[0].metrics.distance,100);
  const first=copy(frames(s)[0]);
  use(s,id,'lock');check(place(s,'img-ref','img-12-07'));use(s,'12-07','lock');use(s,'12-07','mode');
  use(s,'12-07','scan');tick(s,2);
  const q=frames(s)[1];
  assert.equal(q.view.turn,1);assert.equal(q.view.x,100);assert.equal(q.metrics.distance,100);
  use(s,'12-07','home');use(s,'12-07','scan');use(s,'12-07','scan');tick(s,3);
  assert.equal(frames(s).length,2);assert.deepEqual(copy(frames(s)[0]),first);
  assert.deepEqual(copy(restore(copy(s))),copy(s));
});

test('Every microscope accepts the physical carrier, records an independent optical observation and releases it',()=>{
  const s=fresh();
  for(const id of ids){
    check(place(s,'img-ref','img-'+id));
    use(s,id,'lock');
    for(const k of ['fine','x','y','z'])use(s,id,k);
    for(const k of ['x','y','z'])use(s,id,k,-1);
    for(const k of ['x','y','z'])assert.equal(s.lab.micro.scopes[id][k],0);
    if(id==='12-09'){
      use(s,id,'mode',-1);assert.equal(cmd(s,id,'scan').ok,false);use(s,id,'mode');
    }
    use(s,id,'scan');tick(s,3);
    const snap=frames(s).at(-1);
    assert.equal(snap.id,id);assert.equal(snap.sample.serial,slide.serial);
    assert.equal(snap.view.aspect,480/318);
    use(s,id,'lock');
  }
  assert.equal(frames(s).length,11);assert.deepEqual(copy(restore(copy(s))),copy(s));
});

test('Microscope controls, screens, loading nests and physical nosepieces are individually reachable from both eye heights',()=>{
  const stations=Object.fromEntries(ids.map(id=>[id,new Group()]));
  const targets=[],seats={};
  const target=(p,id,x,y,z,shape)=>{
    const obj=new Mesh(shape);targets.push(obj);obj.name=id;obj.position.set(x,y,z);p.add(obj);return obj;
  };
  const refresh=build({stations,travel:()=>null,
    control(p,id,label,x,y,z,w,h,d){return target(p,id,x,y,z,new BoxGeometry(w,h,d));},
    screen(p,id,x,y,z,w,h){
      target(p,id,x,y,z,new PlaneGeometry(w,h));
      const c=new Proxy({},{get:()=>()=>{}});
      return {getContext:()=>c,refresh(){}};
    },
    slot(p,id,label,x,y,z){
      const anchor=seats[id]=new Group();anchor.position.set(x,y,z);p.add(anchor);
      target(anchor,id,0,.014,0,new CylinderGeometry(.061,.061,.048,24));
      return anchor;
    }
  });
  const s=fresh();refresh(s,[],1);
  assert.equal(Object.keys(seats).length,13);
  for(const id of ids){
    stations[id].updateMatrixWorld(true);
    const group=targets.filter(o=>stations[id].getObjectById(o.id));
    assert.ok(group.length>=12,id);
    for(const y of [.26,.72]){
      const camera=new PerspectiveCamera(66,1.5,.01,10);
      camera.position.set(0,y,1.02);camera.lookAt(0,.26,.11);camera.updateMatrixWorld();
      for(const obj of group){
        const v=obj.getWorldPosition(new Vector3()).project(camera);
        const ray=new Raycaster();ray.setFromCamera(v,camera);
        assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y))<.98,obj.name);
        const hit=ray.intersectObjects(group,false)[0];
        assert.equal(hit?.object?.name,obj.name,id+' / '+y+' · '+obj.name+' behind '+hit?.object.name);
      }
    }
  }
});
for(const height of [1.16,1.62])test('XR controllers carry a calibrated reticle through all optical microscopes at '+height+' m',t=>{
  const {room,hand,step,state,note}=fixture(t,true,height,'micro',restore,pilotKey);
  const left=hand(),right=hand();
  for(const [n,id] of ids.entries()){
    if(n){room.command(n);step();}
    else {assert.ok(left.grip('Grip · img-ref'));step();}
    left.drop('Socket · img-'+id);assert.equal(state().locations['img-ref'],'img-'+id,note());
    function tap(op){
      assert.ok(right.tap('Control · micro:'+id+':'+op),op);step(op==='scan'?18:4);
    }
    tap('lock');tap('lens');tap('scan');
    const frame=frames(state()).at(-1);
    assert.equal(frame?.id,id,note());assert.equal(frame?.metrics.objective,10);
    tap('lock');assert.ok(left.grip('Grip · img-ref'));step();
  }
  room.command(0);step();left.drop('Socket · img-refhome');
  assert.equal(state().locations['img-ref'],'img-refhome');
});

test('Each microscope images the actual etched wafer, die, package, board, film, printed plate and recording tile across handoffs',()=>{
  const s=initLab(createBench());
  const act=(...ops)=>ops.forEach(op=>check(operate(s,op)));
  const put=(item,slot)=>check(place(s,item,slot));
  const cycle=id=>{act('run:'+id);tick(s,4);};
  const enclosed=id=>{act('door:'+id);cycle(id);act('door:'+id);};
  const compare=item=>{
    const before=specimen(s,item);
    assert.ok(before,item);
    for(const id of ids){
      put(item,'img-'+id);
      use(s,id,'lock');use(s,id,'scan');tick(s,3);
      const f=frames(s).at(-1);
      assert.deepEqual(f.sample,before);
      assert.equal(f.id,id);
      assert.equal(f.item,item);
      assert.equal(place(s,item,'img-'+(id===ids[0]?ids[1]:ids[0])).ok,false);
      use(s,id,'lock');
    }
    assert.deepEqual(specimen(s,item),before);
    assert.deepEqual(copy(restore(copy(s))),copy(s));
  };
  act('etch','width','review','issue');
  for(const id of ['03-03','02-08','02-03','02-10','04-01','04-05']){
    put('b',id);enclosed(id);
  }
  compare('b');
  put('b','05-07');act('leftTip','rightTip','sweep','leftTip','rightTip');
  put('b','04-07');enclosed('04-07');
  compare('die');
  put('pkg','08-04');put('die','chip04');cycle('08-04');
  put('pkg','08-03');act('auto:08-03');cycle('08-03');
  compare('pkg');
  put('board','08-11');enclosed('08-11');put('board','08-12');
  put('pkg','08-08');put('lid','cap');enclosed('08-08');
  put('pkg','mount');cycle('08-12');
  compare('board');
  put('board','rec-dock');
  compare('rec-ref');put('rec-ref','rec-home');
  act('print:06-10:issue');put('pr-plate','pr-06-01');
  act('print:06-01:cover','print:06-01:run');tick(s,3);act('print:06-01:cover');
  compare('pr-plate');put('pr-plate','pr-06-10');
  assert.ok(importFilm(s,{serial:'C–01',nm:150,revision:1,height:148,sheet:null}));
  compare('img-film');
  assert.equal(frames(s).at(-1).sample.nm,150);
});

test('Enlarged optical field clicks invert the active view, clamp to stage limits and replay in physical coordinates',()=>{
  const s=fresh(),id='12-07';
  check(place(s,'img-ref','img-'+id));
  const m=s.lab.micro.scopes[id];
  assert.equal(cmd(s,id,'target:250:213').ok,false);
  use(s,id,'lock');
  for(const op of ['target:0:0','target:490:213','target:10:372','target:123:NaN','target::79','target:66:97:2']){
    assert.equal(cmd(s,id,op).ok,false);
    assert.equal(m.x,0);assert.equal(m.y,0);
  }
  use(s,id,'target:10:54');
  assert.deepEqual([m.x,m.y],[-600,360]);
  use(s,id,'home');use(s,id,'lens');use(s,id,'mode');
  use(s,id,'target:290:213');
  assert.deepEqual([m.x,m.y],[0,75]);
  use(s,id,'mark');use(s,id,'target:250:245');use(s,id,'mark');
  use(s,id,'scan');
  assert.equal(cmd(s,id,'target:290:213').ok,false);
  tick(s,2);
  assert.equal(frames(s)[0].metrics.distance,60);
  assert.deepEqual(copy(restore(copy(s))),copy(s));
});

test('The stereo pair uses distinct relief projections while enlargement follows lock and exposure state',async t=>{
  const {monitor}=await import('../src/lib/crystal-palace/imaging/micro-display.js');
  const old=Object.getOwnPropertyDescriptor(globalThis,'document');
  const canvas=()=>{
    const ctx=new Proxy({},{get:(obj,k)=>obj[k]??(()=>{})});
    return {getContext:()=>ctx,width:768,height:432,refresh(){}};
  };
  Object.defineProperty(globalThis,'document',{value:{createElement:canvas},configurable:true});
  t.after(()=>old?Object.defineProperty(globalThis,'document',old):delete globalThis.document);
  const s=fresh(),id='12-01',panel=canvas(),refresh=monitor({screen:()=>panel},null,id);
  check(place(s,'img-ref','img-'+id));
  refresh(s,[]);assert.equal(panel.palaceScope,id);assert.equal(panel.paintEye,null);
  use(s,id,'lock');refresh(s,[]);
  assert.equal(typeof panel.paintEye,'function');
  const key=panel.eyeKey;
  panel.paintEye(canvas(),.12);panel.paintEye(canvas(),-.12);
  use(s,id,'mark');refresh(s,[]);assert.notEqual(panel.eyeKey,key);
  use(s,id,'scan');refresh(s,[]);assert.equal(panel.paintEye,null);
  tick(s,2);refresh(s,[]);assert.equal(typeof panel.paintEye,'function');
  use(s,id,'mode');refresh(s,[]);assert.equal(panel.paintEye,null);
  for(const z of [-40,0,180])for(const slope of [-.12,.12]){
    const view={z,fov:112.5},q=eyeSlope({kind:"board"},view,slope);
    assert.ok(Math.abs(q)*(182+Math.abs(z))<=.008*view.fov+1e-10);
    assert.equal(Math.sign(q),Math.sign(slope));
  }
  const left=scope(id,1,{lens:4,z:2}).view,right=scope(id,2,{lens:4,z:2}).view;
  assert.notDeepEqual(raster(slide,160,106,left),raster(slide,160,106,right));
});
