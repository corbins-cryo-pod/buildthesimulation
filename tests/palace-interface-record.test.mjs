import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './helpers/palace-workbench.mjs';
import {createBench,operate,place,lift,restore,pilotKey} from '../src/lib/crystal-palace/foundry/model.js';
import {makePattern} from '../src/lib/crystal-palace/foundry/pattern.js';
import {initLab,resetLab} from '../src/lib/crystal-palace/interface/state.js';
import {sample,depthTrace,wellTrace,features,projectSite} from '../src/lib/crystal-palace/interface/record.js';

function rig(){
  const s=initLab(createBench());s.route='record';
  const check=q=>assert.ok(q.ok,q.message);
  const move=(k,slot)=>check(place(s,k,slot));
  const tap=(id,dir=1)=>check(operate(s,'record:'+id,dir));
  for(let i=1;i<=4;i++)move('rec-lead'+i,'rec-in'+i);
  return {s,tap,move,read:(held=[])=>sample(s,held)};
}
const copy=v=>JSON.parse(JSON.stringify(v));
const strongest=q=>q.channels.reduce((a,b)=>a.amplitude>b.amplitude?a:b).index;

test('Detector rejects chatter, saved data has its own sample buffer, resetting drops the old acquisition',()=>{
  const metrics=features([-30,0,-60,0,0,0,0,0,-40,0],30);
  assert.deepEqual(metrics.crossings,[0,8]);
  assert.equal(metrics.first,0);assert.equal(metrics.events,2);
  const {s,move,tap,read}=rig();
  move('rec-ref','rec-dock');tap('10-11:lock');tap('10-10:take');
  const q=read();
  assert.notEqual(s.lab.record.clip.channels[0].trace,q.channels[0].trace);
  assert.deepEqual(s.lab.record.clip.channels,q.channels);
  resetLab(s);
  for(let i=1;i<=4;i++)move('rec-lead'+i,'rec-in'+i);
  move('rec-ref','rec-dock');tap('10-11:lock');
  assert.notEqual(read(),q);
  assert.deepEqual(read(),q);
  assert.equal(s.lab.record.clip,null);
});

test('Indexed test field rotates about its own datum, and each unplugged channel disconnects alone',()=>{
  const {s,move,tap,read}=rig();
  assert.equal(operate(s,'record:10-11:lock').ok,false);
  assert.equal(place(s,'board','rec-dock').ok,false);
  move('rec-ref','rec-dock');
  assert.equal(read().channels[0].live,false);
  for(const ch of [0,2,3,1]){
    tap('10-11:lock');
    const q=read();assert.equal(strongest(q),ch);
    assert.equal(q.channels[ch].events,2);
    assert.equal(q.channels[ch].trace.length,256);
    assert.deepEqual(q.pads[ch].xy,[-90,90]);
    assert.equal(lift(s,'rec-ref').ok,false);
    assert.equal(operate(s,'record:10-11:turn').ok,false);
    const interrupted=read(['rec-lead'+(ch+1)]);
    q.channels.forEach((row,i)=>{
      if(i===ch)assert.deepEqual(interrupted.channels[i].trace,[]);
      else assert.deepEqual(interrupted.channels[i],row);
    });
    tap('10-11:lock');tap('10-11:turn');
  }
  assert.equal(s.lab.record.turn,0);
  assert.deepEqual(projectSite([57,-79],4),[57,-79]);
  tap('10-11:lock');tap('10-11:source');
  assert.equal(strongest(read()),1);
  move('rec-lead2','rec-park2');move('rec-lead3','rec-in2');move('rec-lead2','rec-in3');
  assert.equal(strongest(read()),2);
  s.lab.links.pattern=2;
  assert.equal(read().channels[2].status,'MASK');
  assert.ok(read().channels[1].live);
});

test('Holding the cartridge blocks a write, clip analysis survives later gain, unplug and reload',()=>{
  const {s,move,tap,read}=rig();
  move('rec-ref','rec-dock');tap('10-11:lock');
  assert.equal(operate(s,'record:10-10:take',1,['rec-reel']).ok,false);
  tap('10-10:take');move('rec-reel','rec-reader');tap('01-05:analyze');
  assert.equal(s.lab.record.review.events,2);
  const frame=copy(s.lab.record.clip);
  tap('10-10:gain');assert.ok(read().channels[0].clipped);
  tap('10-10:filter');move('rec-lead1','rec-park1');
  assert.equal(read().channels[0].live,false);
  assert.deepEqual(copy(s.lab.record.clip),frame);
  assert.equal(operate(s,'record:10-10:take').ok,false);
  const raw=copy(s);raw.lab.record.clip.channels[0].trace[0]=9999;
  assert.deepEqual(copy(restore(raw)),copy(s));
  move('rec-reel','rec-writer');tap('10-10:take');
  assert.equal(s.lab.record.review,null);
  assert.equal(s.lab.record.clip.n,2);
  move('rec-reel','rec-reader');
  assert.equal(operate(s,'record:01-05:analyze').ok,false);
});

test('Printed geometry, bond faults, interchanged terminals and bridges propagate to the receiver',()=>{
  const {s,move,tap,read}=rig();
  const p=s.assembly;
  Object.assign(p,{mounted:true,attached:true,routed:true,pattern:makePattern(),
    bonds:[0,1,2,3].map(pad=>({pad,net:pad,height:2,broken:false}))});
  move('board','rec-dock');tap('10-11:lock');
  const q=read();
  assert.deepEqual(q.channels.map(c=>c.site),[0,0,1,1]);
  assert.deepEqual(q.pads[0].xy,[0,90]);
  assert.ok(q.pads[0].resistance>0);
  p.pattern.design.spacing=240;p.rev++;
  assert.deepEqual(read().pads[0].xy,[0,120]);
  p.bonds[1].broken=true;p.rev++;
  assert.deepEqual(read().channels.map(c=>c.live),[true,false,true,true]);
  p.bonds[1].broken=false;p.pattern.fault='open';p.rev++;
  assert.equal(read().channels[1].status,'OPEN');
  p.pattern.fault='short';p.rev++;
  assert.ok(read().channels.every(c=>c.status==='BRIDGE'));
  p.pattern.fault='none';p.bonds[0].net=3;p.bonds[3].net=0;p.rev++;
  assert.deepEqual(read().channels.map(c=>c.site),[1,0,1,0]);
  tap('10-11:lock');assert.ok(lift(s,'board').ok);move('board','09-03');
  assert.equal(read().serial,'EMPTY');
});

test('Passive references preserve silent wells, exact catalog positions, stage attenuation and noise changes',()=>{
  const {s,tap,move,read}=rig();
  move('rec-ref','rec-dock');tap('10-11:lock');
  const baseline=read();
  s.lab.links.shield=true;s.lab.links.isolated=true;
  assert.notDeepEqual(read().channels[0].trace,baseline.channels[0].trace);
  assert.equal(read().channels[0].amplitude,baseline.channels[0].amplitude);
  tap('10-11:probe');assert.equal(read().channels[0].status,'NO TIP');
  s.lab.links.probe=.5;assert.equal(read().channels[0].amplitude,baseline.channels[0].amplitude/2);
  assert.ok(features(wellTrace({well:0})).events);
  assert.equal(features(wellTrace({well:5})).rms,0);
  const all=new Set();
  for(let bank=0;bank<30;bank++)for(let site=0;site<32;site++){
    const m=depthTrace({bank,site});all.add(m.id);
    assert.equal(m.depth,200+20*Math.floor((bank*32+site)/2));
    assert.equal(Math.abs(m.x)%16,8);
  }
  assert.equal(all.size,960);
  move('rec-gauge','rec-cradle');tap('10-14:gap',-1);tap('10-14:gap',-1);
  assert.equal(operate(s,'record:10-14:gap',-1).ok,false);
  assert.equal(operate(s,'record:10-14:offset').ok,false);
  assert.equal(lift(s,'rec-gauge').ok,false);
});

for(const [xr,height] of [[true,1.16],[true,1.62],[false,1.62]])test('Dry array, four input leads, cartridge and eight readers at '+height+' m '+(xr?'XR':'desktop'),t=>{
  const {room,step,hand,state,click,note}=fixture(t,xr,height,'record',restore,pilotKey);
  const left=hand(),right=hand();
  function take(id,controller=left){
    const name='Grip · '+id;
    if(xr){assert.ok(controller.grip(name),name);step();}
    else click(name);
    assert.ok(room.holding,name+' · '+note());
  }
  function put(id,slot,controller=left){
    const name='Socket · '+slot;
    if(xr)controller.drop(name);else click(name);
    assert.equal(state().locations[id],slot,name+' · '+note());
  }
  function press(id){
    const name='Control · record:'+id;
    if(xr){assert.ok(right.tap(name),name);step();}
    else click(name);
    assert.equal(state().history.at(-1).control,'record:'+id,name+' · '+note());
  }
  const next=()=>{room.command('next');step();};
  take('rec-ref');put('rec-ref','rec-dock');press('10-11:turn');press('10-11:source');press('10-11:lock');
  next();
  if(xr){
    take('rec-lead1');take('rec-lead2',right);put('rec-lead1','rec-in1');put('rec-lead2','rec-in2',right);
  }else{
    take('rec-lead1');put('rec-lead1','rec-in1');take('rec-lead2');put('rec-lead2','rec-in2');
  }
  for(let i=3;i<=4;i++){take('rec-lead'+i);put('rec-lead'+i,'rec-in'+i);}
  next();press('10-10:take');assert.ok(state().lab.record.clip.channels.every(c=>c.live));
  take('rec-reel');next();put('rec-reel','rec-reader');press('01-05:analyze');
  assert.equal(state().lab.record.review.events,2);
  next();take('rec-array');put('rec-array','rec-arrayDock');press('10-12:well');
  next();press('10-13:bank');press('10-13:site');
  next();take('rec-gauge');put('rec-gauge','rec-cradle');press('10-14:offset');
  next();press('10-15:shape');press('10-15:check');assert.ok(state().lab.record.match);
});
