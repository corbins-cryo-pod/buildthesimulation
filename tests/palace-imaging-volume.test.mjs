import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './helpers/palace-workbench.mjs';
import {pilotKey,createBench,operate,tick,lift,place,restore} from '../src/lib/crystal-palace/foundry/model.js';
import {makePattern} from '../src/lib/crystal-palace/foundry/pattern.js';
import {makePart} from '../src/lib/crystal-palace/interface/print.js';
import {initLab} from '../src/lib/crystal-palace/interface/state.js';
import {specimen} from '../src/lib/crystal-palace/imaging/specimen.js';
import {frames} from '../src/lib/crystal-palace/imaging/session.js';
import {imagingPaths} from '../src/lib/crystal-palace/imaging/layout.js';
import {ids,consoleId,initial,recipe,position,orthogonal,isStack,sliceRaster} from '../src/lib/crystal-palace/imaging/volume.js';
const copy=x=>JSON.parse(JSON.stringify(x));
const good=r=>assert.ok(r.ok,r.message);
const fresh=()=>Object.assign(initLab(createBench()),{route:'volume'});
const cmd=(s,id,op,dir=1,held=[])=>operate(s,'volume:'+id+':'+op,dir,held);
const use=(...args)=>good(cmd(...args));
const grab=(s,id,part='img-ref')=>good(place(s,part,'img-'+id));
const run=(s,id)=>{use(s,id,'scan');tick(s,3);return frames(s).at(-1);};

test('All fifteen dry replicas hold their object through a scan, abort safely and retain the captured frame',()=>{
  const s=fresh();
  for(const id of ids.slice(0,-1)){
    assert.equal(cmd(s,id,'scan').ok,false);assert.equal(cmd(s,id,'lock').ok,false);
    grab(s,id);
    assert.equal(cmd(s,id,'lock',1,['img-ref']).ok,false);
    use(s,id,'lock');
    assert.equal(lift(s,'img-ref').ok,false);
    assert.equal(place(s,'img-ref','img-refhome').ok,false);
    use(s,id,'scan');tick(s,.7);
    for(const op of ['zoom','set','scan','target','lock'])assert.equal(cmd(s,id,op).ok,false);
    use(s,id,'stop');
    const f=run(s,id);
    assert.equal(f.volume.source,id);
    assert.equal(f.volume.planes,isStack(id)?17:1);
    assert.equal(f.sample.serial,'REF-100');
    assert.equal(f.id,id);
    assert.ok(f.metrics.mean>0&&f.metrics.mean<255);
    const frozen=copy(f);
    use(s,id,'set');use(s,id,'zoom');use(s,id,'target');
    const next=run(s,id);
    assert.equal(next.volume.pitch,f.volume.pitch/2);
    assert.notEqual(next.volume.setting,f.volume.setting);
    assert.deepEqual(copy(f),frozen);
    use(s,id,'lock');good(lift(s,'img-ref'));
  }
  assert.equal(frames(s).length,30);
  assert.deepEqual(copy(restore(copy(s))),copy(s));
});
test('A 12-01 stage coordinate survives transfer and interruption, with no interpolation at the missing plane',()=>{
  const s=fresh(),id='13-02';
  assert.equal(cmd(s,consoleId,'save').ok,false);
  grab(s,'12-01');
  for(const op of ['lock','x','y','lock'])good(operate(s,'micro:12-01:'+op));
  grab(s,id);
  for(const op of ['lock','target','zoom','gap','scan'])use(s,id,op);
  tick(s,.62);
  const next=restore(copy(s));assert.ok(next);tick(s,3);tick(next,3);
  assert.deepEqual(copy(next),copy(s));
  const v=s.lab.volume,f=v.stack;
  assert.equal(f.view.x,100);assert.equal(f.view.y,100);
  const r=orthogonal(f,v.cursor),at=(image,i,j)=>image.pixels[j*image.width+i];
  assert.ok(at(r.xy,r.i,r.j)>200);
  assert.equal(r.xz[8][r.i],r.yz[8][f.volume.height-1-r.j]);
  assert.equal(r.xz[7],null);
  assert.equal(r.yz[7],null);
  use(s,consoleId,'z');
  const missing=cmd(s,consoleId,'save').reading;
  assert.equal(missing.volume.index,9);
  assert.equal(missing.volume.mean,null);assert.equal(missing.metrics.mean,undefined);
  assert.equal(sliceRaster(missing).valid,false);
  assert.equal(orthogonal(f,v.cursor).xy.valid,false);
  use(s,consoleId,'x');use(s,consoleId,'y');use(s,consoleId,'z');
  const p=position(f.volume,v.cursor);
  assert.ok(p.x>100&&p.y>100&&p.z>0);
  const snap=cmd(s,consoleId,'save').reading;
  assert.equal(snap.volume.x,p.x);
  assert.equal(snap.volume.y,p.y);
  assert.equal(snap.view.z,p.z);
  assert.equal(snap.parent,f.n);assert.equal(snap.sample.serial,f.sample.serial);
  const edited=copy(s);edited.lab.volume.stack.sample.serial='Forged';
  assert.deepEqual(copy(restore(edited)),copy(s));
});

test('Profiles preserve prior film, individual foundry faults, bond damage and an omitted 06-01 plate feature',()=>{
  const deck=initial().stations['13-02'];
  const at=(q,x,y,z=.05)=>{
    const v=recipe('13-02',q,{...deck,origin:{x,y,z}});
    const {pixels,width,height}=sliceRaster({volume:v,sample:q});
    return pixels[(width*height-1)/2];
  };
  const film=specimen({lab:{links:{film:{serial:'C–01',revision:2,nm:200}}}},'img-film');
  assert.equal(at(film,-12,0),0);assert.ok(at(film,12,0)>200);assert.equal(at(film,12,0,.25),0);
  const wafers={};
  for(const [item,fault] of [['a','none'],['b','open']]){
    wafers[item]={serial:item,stage:'finished',rev:4,pattern:makePattern(undefined,{fault})};
    const q=specimen({wafers},item);
    assert.equal(at(q,120,90)>200,item==='a');
    assert.ok(at(q,120,-90)>200);
  }
  const assembly={pattern:wafers.a.pattern,mounted:true,attach:{x:2,y:-4},serial:'PKG-09',rev:17,
    bonds:[0,1,2,3].map(pad=>({pad,net:pad,height:2,type:'08-01',broken:false}))};
  const prev=specimen({assembly},'board');
  assembly.bonds[1].broken=true;assembly.rev++;
  const broken=specimen({assembly},'board');
  assert.ok(at(prev,630,320,140)>220);
  assert.equal(at(broken,630,320,140),0);
  assert.equal(at(prev,630,320,75),0);
  const part=makePart({serial:1,pitch:4,omit:2},'06-01',0);
  const plate=specimen({lab:{print:{part}}},'pr-plate');
  assert.ok(at(plate,-310,160)>150);
  assert.equal(at(plate,210,160),0);
});

for(const height of [1.16,1.62])test('XR carrier through every acquisition, physical display and reslice at '+height+' m',t=>{
  const {step,room,state,hand,note}=fixture(t,true,height,'micro',raw=>raw,pilotKey);
  const left=hand(),right=hand();
  function tap(id,op){
    const name='Control · volume:'+id+':'+op;
    assert.ok(right.tap(name),name+' · '+note());step();
  }
  const take=()=>{assert.ok(left.grip('Grip · img-ref'),note());step();assert.ok(room.blocks(left.k));};
  const stops=imagingPaths.find(([name])=>name==='volume')[2];
  take();room.command('volume');step();
  for(const [i,[id]] of stops.entries()){
    room.command(i);step();
    if(id===consoleId){
      tap(id,'angle');tap(id,'x');tap(id,'y');tap(id,'z');tap(id,'save');
      const f=frames(state()).at(-1);
      assert.equal(f.id,consoleId,note());
      assert.equal(f.volume.angle,3);
      assert.equal(f.volume.index,9);
      assert.equal(f.volume.mean,null);
      tap(id,'home');continue;
    }
    left.drop('Socket · img-'+id);assert.equal(state().locations['img-ref'],'img-'+id,note());
    tap(id,'lock');
    assert.equal(state().lab.volume.stations[id].locked,true,note());
    if(id==='13-02')tap(id,'gap');
    tap(id,'target');tap(id,'set');tap(id,'zoom');tap(id,'scan');step(9);
    const f=frames(state()).at(-1);
    assert.equal(f.id,id,note());
    assert.equal(f.volume.zoom,1);
    tap(id,'lock');take();
  }
  room.command('micro');step();left.drop('Socket · img-refhome');
  assert.equal(state().locations['img-ref'],'img-refhome');
});
