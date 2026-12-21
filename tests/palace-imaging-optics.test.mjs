import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh,BoxGeometry,PlaneGeometry,CylinderGeometry,PerspectiveCamera,Raycaster,Vector3} from 'three';
import {defaultDesign,makePattern} from '../src/lib/crystal-palace/foundry/pattern.js';
import {fixture} from './helpers/palace-workbench.mjs';
import {pilotKey,restore} from '../src/lib/crystal-palace/foundry/model.js';
import {initial,items,ids,path,operate,pupilPattern,access,camera,photometry,array,
  edges,periods,widths,litTicks,atBeam,controls,handles} from '../src/lib/crystal-palace/imaging/optics.js';
import {item,build} from '../src/lib/crystal-palace/imaging/optics-scene.js';
import {initial as session,frames} from '../src/lib/crystal-palace/imaging/session.js';
import {specimen} from '../src/lib/crystal-palace/imaging/specimen.js';

function bench(){
  const locations=Object.fromEntries(Object.entries(items).map(([k,v])=>[k,v[1]]));
  locations['img-ref']='img-11-06';locations['rec-ref']='img-11-10';
  return {lab:{optics:initial(),imaging:session()},locations,history:[]};
}
const control=(s,id,k,dir=1,held=[])=>operate(s,'optics:11-'+id+':'+k,dir,held);
const step=(...args)=>{const result=control(...args);assert.ok(result.ok,result.message);return result.reading;};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,a+' ≠ '+b);

test('Optical path conserves fractions, gates the two enclosed sources and calibrates a removable stop',()=>{
  const s=bench(),o=s.lab.optics;
  const mounted=path(s);near(mounted.power,.75);
  assert.ok(!access(s,'opt-lens','opt-filter').ok);
  assert.ok(!access(s,'opt-stop','img-11-06').ok);
  assert.ok(!access(s,'img-ref','opt-rail').ok);
  assert.ok(!access(s,'img-ref','img-11-08').ok);
  assert.ok(access(s,'opt-nd','opt-filter').ok);
  assert.ok(!control(s,'05','zero').ok);
  near(path(s,['opt-lens']).power,.75*.25);
  s.locations['opt-stop']='opt-filter';
  near(path(s).power,0);near(path(s,['opt-stop']).power,.75);
  step(s,'05','zero');
  near(path(s).corrected,0);
  s.locations['opt-stop']='opt-parka';
  s.locations['opt-nd']='opt-filter';
  near(path(s).power,.375);
  near(path(s).corrected,.0375);
  near(step(s,'05','store').corrected,.0375);
  step(s,'01','band');assert.notEqual(path(s).corrected,.0375);
  step(s,'05','cal');near(path(s).corrected,.0375);
  step(s,'05','tap');assert.ok(path(s).corrected<.0375);
  near(o.last.corrected,.0375);
  step(s,'01','led');near(path(s).power,0);
  step(s,'02','diode');near(path(s).power,.25);
  step(s,'07','loss');near(path(s).power,.25*.875);
  near(path(s).spectrum.reduce((a,b)=>a+b),.5*.875);
  step(s,'07','linked');near(path(s).power,0);
  const snapshot=structuredClone(s);
  for(const malformed of ['bad:11-06:lock','optics:11-05:take','optics:11-01:led:0','optics:11-01:constructor'])
    assert.ok(!operate(s,malformed).ok);
  assert.deepEqual(s,snapshot);
});

test('Ten clock pulses include the final falling edge and exposures integrate fractional periods exactly',()=>{
  const o=initial();o.pulse=true;
  for(const [i,period] of periods.entries())for(const [j,width] of widths.entries()){
    o.period=i;o.width=j;
    assert.equal(edges(o).flat().length,20);
    assert.deepEqual(edges(o)[9],[9*period,9*period+width]);
    for(let start=0;start<48;start+=3)for(const n of [1,2,4,8,16,32]){
      const sum=Array.from({length:n},(_,i)=>Number((start+i)%period<width)).reduce((a,b)=>a+b,0);
      assert.equal(litTicks(o,start,n),sum);
    }
    assert.equal(litTicks(o,0,period*10),10*width);
  }
});

test('Phase ramp translates one order for one bin with constant integrated flux at every pupil',()=>{
  for(let ramp=-5;ramp<=5;ramp++)for(let p=1;p<=7;p++){
    const bins=pupilPattern(ramp,p);
    near(bins.reduce((a,b)=>a+b),1);
    assert.equal(bins.indexOf(Math.max(...bins)),ramp+8);
    for(let j=0;j<17;j++)near(bins[j],pupilPattern(0,p)[(j+17-ramp)%17]);
  }
  const s=bench();step(s,'09','grating');step(s,'09','ramp');
  const q=path(s);near(q.target+q.spread+q.meterPower,q.power);
  assert.equal(q.beam.x,100);
});

test('Device registration, exposure, dark frame and two-site return are frozen with the acquired sample',()=>{
  const s=bench(),o=s.lab.optics,spec=specimen(s,'img-ref');
  assert.ok(!control(s,'08','take').ok);
  assert.ok(!control(s,'06','lock',1,['img-ref']).ok);
  step(s,'06','lock');
  assert.ok(!access(s,'img-ref','img-11-06').ok);
  assert.ok(!control(s,'08','take',1,['img-ref']).ok);
  const a=step(s,'08','take');
  assert.equal(a.item,'img-ref');assert.equal(a.sample.serial,spec.serial);
  assert.equal(a.metrics.clip,0);assert.ok(a.metrics.mean>0);
  step(s,'08','exposure',-1);
  const b=step(s,'08','take');
  near(b.metrics.mean,a.metrics.mean*.5);
  assert.equal(b.metrics.start-a.metrics.start,48);
  const r=photometry(o,path(s),spec);
  near(r.value,(r.a+r.b)/2);
  step(s,'04','subtract');near(photometry(o,path(s),spec).value,r.value+.04);
  step(s,'04','ratio');assert.equal(step(s,'04','store').weight,.75);
  step(s,'06','dx');step(s,'06','dy',-1);step(s,'06','focus');
  const c=step(s,'08','take');
  assert.equal(c.view.beam.x,100);assert.equal(c.view.beam.y,-100);
  assert.equal(a.view.beam.x,0);assert.equal(a.view.beam.y,0);
  s.locations['opt-stop']='opt-filter';
  const d=step(s,'08','take');near(d.metrics.mean,0);
  assert.equal(d.view.gain,0);
  assert.equal(frames(s).length,4);assert.deepEqual(frames(s)[0],a);
  step(s,'03','pulse');
  s.locations['opt-stop']='opt-parka';
  for(let i=0;i<4;i++)step(s,'08','phase');
  near(camera(o,path(s),spec).metrics.mean,0);
  step(s,'06','lock');assert.ok(access(s,'img-ref','img-11-06').ok);
  // A reworked board must not rewrite its earlier images or clip either end.
  s.locations['img-ref']='img-refhome';s.locations.board='img-11-06';
  s.assembly={pattern:makePattern(defaultDesign(),{dx:18,dy:-12,nm:370}),
    serial:'PKG-02',rev:3,wafer:'B–02',source:'b',drawing:2,mounted:true,
    attached:true,sealed:true,bonds:[0,1,2,3].map(pad=>({pad,net:pad,height:2,type:'08-01',broken:false}))};
  step(s,'03','pulse');step(s,'06','lock');
  const snap=step(s,'08','take');
  assert.ok(snap.view.fov/snap.view.aspect>=snap.sample.height);
  assert.ok(snap.metrics.mean>0);assert.equal(snap.sample.nm,370);
  s.assembly.bonds[0].broken=true;s.assembly.rev++;
  const rework=step(s,'08','take');
  assert.equal(snap.sample.bonds[0].broken,false);
  assert.equal(rework.sample.bonds[0].broken,true);
  assert.equal(rework.sample.revision,snap.sample.revision+1);
});

test('Array maps index specimen coordinates and broaden only the thermal proxy',()=>{
  const s=bench(),o=s.lab.optics,spec=specimen(s,'rec-ref');
  assert.ok(!control(s,'10','take').ok);
  step(s,'10','site');step(s,'10','power');
  assert.ok(!control(s,'10','site').ok);
  assert.ok(!access(s,'rec-ref','img-11-10').ok);
  const a=step(s,'10','take'),m=a.metrics;
  assert.deepEqual([m.x,m.y],spec.marks[1]);
  assert.equal(a.item,'rec-ref');
  near(atBeam(a.view.beam,m.x-75,m.y),atBeam(a.view.beam,m.x+75,m.y));
  step(s,'10','thermal');
  const b=step(s,'10','take');assert.ok(b.view.beam.sigma>a.view.beam.sigma);
  near(m.flux,b.metrics.flux);
  step(s,'10','power');near(array(o,spec).metrics.flux,0);
  assert.ok(access(s,'rec-ref','img-11-10').ok);
});

test('Every optical stop exposes its controls, collision volumes and LCD for seated and standing operation',()=>{
  const stations=Object.fromEntries(ids.map(id=>[id,new Group()]));
  const seats={},targets=[],s=bench(),draws=[];
  const target=(p,id,x,y,z,shape)=>{
    const m=new Mesh(shape);targets.push(m);m.name=id;m.position.set(x,y,z);p.add(m);return m;
  };
  const update=build({stations,travel:()=>null,
    control(p,id,label,x,y,z,w,h,d){target(p,id,x,y,z,new BoxGeometry(w,h,d));},
    screen(p,id,x,y,z,w,h){
      target(p,id,x,y,z,new PlaneGeometry(w,h));
      const c=new Proxy({},{get:()=>()=>{}});
      return {getContext:()=>c,refresh(){draws.push(id);}};
    },
    slot(p,id,label,x,y,z){
      const anchor=seats[id]=new Group();
      anchor.position.set(x,y,z);p.add(anchor);
      target(anchor,id,0,.014,0,new CylinderGeometry(.061,.061,.048,24));
      return anchor;
    }
  });
  for(const id of Object.keys(items))seats[s.locations[id]].add(item(id).group);
  update(s,[],1);update(s,[],1);
  assert.equal(draws.length,ids.length);assert.equal(Object.keys(seats).length,7);
  for(const id of ids){
    stations[id].updateMatrixWorld(true);
    const proxies=targets.filter(o=>stations[id].getObjectById(o.id));
    assert.equal(proxies.filter(t=>t.name.startsWith('optics:')).length,controls[id].length+Number(!!handles[id]));
    for(const height of [.26,.72]){
      const cam=new PerspectiveCamera(66,1.5,.01,10);
      cam.position.set(0,height,1.02);cam.lookAt(0,.26,.11);cam.updateMatrixWorld();
      for(const obj of proxies){
        const v=obj.getWorldPosition(new Vector3()).project(cam);
        const ray=new Raycaster();ray.setFromCamera(v,cam);
        assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y))<.98,obj.name);
        const hit=ray.intersectObjects(proxies,false)[0];
        assert.ok(hit?.object===obj,id+' / '+height+' m · '+obj.name+' blocked by '+hit?.object.name);
      }
    }
  }
});

for(const height of [1.16,1.62])test('XR optical carrier, occluder and archived camera transfer at '+height+' m',t=>{
  const {room,hand,step:advance,state,note}=fixture(t,true,height,'micro',restore,pilotKey);
  const l=hand(),r=hand();
  const go=i=>{room.command(i);advance();};
  const take=(h,id)=>{assert.ok(h.grip('Grip · '+id));advance();assert.ok(room.blocks(h.k),note());};
  const put=(h,id,slot)=>{h.drop('Socket · '+slot);assert.equal(state().locations[id],slot,note());};
  const tap=(id,k)=>{assert.ok(r.tap('Control · optics:11-'+id+':'+k));advance();};
  take(l,'img-ref');room.command('optics');advance();
  put(l,'img-ref','img-11-06');tap('06','arm');
  assert.ok(state().lab.optics.lock);
  take(l,'opt-lens');put(l,'opt-lens','opt-parkc');near(path(state()).power,.1875);
  take(l,'opt-lens');put(l,'opt-lens','opt-rail');near(path(state()).power,.75);
  go(4);tap('07','coupler');near(path(state()).fiber,0);tap('07','coupler');
  go(0);take(l,'opt-stop');put(l,'opt-stop','opt-filter');
  go(5);tap('05','zero');tap('05','traverse');assert.equal(state().lab.optics.tap,1);
  go(8);tap('08','take');near(frames(state())[0].metrics.mean,0);
  go(0);take(l,'opt-stop');put(l,'opt-stop','opt-parka');
  take(l,'opt-nd');put(l,'opt-nd','opt-filter');
  go(8);tap('08','take');assert.ok(frames(state())[1].metrics.mean>0);
  go(0);tap('06','lock');take(l,'img-ref');go(9);put(l,'img-ref','img-11-10');
  tap('10','press');tap('10','take');
  assert.equal(frames(state())[2].mode,'MicroLED');
});
