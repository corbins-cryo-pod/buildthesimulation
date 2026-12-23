import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {commandsFor,createProbeOperator} from '../src/lib/crystal-palace/instrument-probe.js';
import {lines} from '../public/simulations/foundry/probe-catalog.js';
import {bondPair} from '../public/simulations/foundry/probe-native-map.js';

function fixture(names=[]){
  const events=[],buttons=names.map(id=>({el:{id,tagName:'BUTTON'},caption:id,run(index){
    events.push([id,index]);return cancel=>events.push(['release',cancel]);
  }}));
  const node=new Group(),model=new Group();
  node.name='holder';node.position.set(1,2,3);model.add(node);
  const message={textContent:'Ready'};
  const doc={querySelector:key=>key.startsWith('#result')?null:message};
  const run={ready:true,host:{models:[model],scene:model,doc,settled:()=>Promise.resolve()},
    detail:{group:new Group()},pressed:new Map(),clock:{step:0}};
  const probe=createProbeOperator({
    acquire(){return run;},release(){events.push('detach');},
    open(hit){events.push(hit.stationId);},controls:()=>buttons
  });
  async function advance(steps=1){
    await new Promise(resolve=>setImmediate(resolve));
    run.clock.step+=steps;
    probe.advance(run);
  }
  async function untilDone(){
    for(let i=0;i<60&&!probe.status().last.done;i++)await advance(500);
    assert.equal(probe.status().last.done,true);
  }
  return {events,buttons,probe,doc,run,node,message,advance,untilDone};
}

test('Each assigned station has a known operator profile and unsupported stations fail closed',()=>{
  const {probe}=fixture();
  const ids=new Set(lines.flatMap(l=>l.steps.map(x=>x.station)));
  for(const id of ids)assert.equal(probe.attach(id).state,'ready',id);
  assert.equal(probe.attach('00-00').state,'error');
  assert.equal(probe.step('run','bad').ok,false);
  probe.detach();
  assert.equal(probe.status().state,'idle');
  assert.equal(probe.geometry(),null);
});

test('Press and release a real panel control once, await the native clock, and pause with an action pending',async()=>{
  const {probe,run,events,advance}=fixture(['drc','issue']);
  run.ready=false;
  assert.equal(probe.attach('01-01').state,'loading');
  assert.equal(probe.step('run',0).ok,false);
  run.ready=true;
  assert.equal(probe.panel(),true);
  const first=probe.step('run',1);
  assert.equal(probe.step('run',1),first);
  assert.equal(probe.step('park',2).ok,false);
  assert.deepEqual(events,['01-01',['drc',0],['release',false]]);
  await advance(12);assert.equal(events.length,3);
  probe.rate(4);assert.equal(probe.tempo(run),4);
  probe.pause(true);assert.equal(probe.tempo(run),0);
  await advance(1);assert.equal(events.length,3);
  probe.pause(false);await advance(1);assert.equal(events.length,5);
  assert.equal(first.done,false);
  await advance(13);
  assert.equal(first.done,true);assert.equal(first.ok,true);
  assert.deepEqual(probe.status().actions.map(a=>a.command),['drc','issue']);
  probe.detach();
  assert.equal(events.at(-1),'detach');
});

test('A manual unseat never triggers unfinished work and guarded controls cannot be bypassed',async()=>{
  const {probe,buttons,events}=fixture(['drc','issue']);
  probe.attach('01-01');
  assert.equal(probe.step('free','a').done,true);
  assert.equal(probe.step('park','b').done,true);
  assert.deepEqual(events,[]);
  buttons[0].el.disabled=true;
  assert.equal(probe.step('run','c').ok,false);
  assert.equal(probe.status().state,'error');
  assert.deepEqual(events,[]);
});

test('Wait for held input, native proof promises and interlock feedback',async()=>{
  const {probe,run,advance,events,message}=fixture(['drc','issue']);
  let finish;
  run.host.settled=()=>new Promise(resolve=>{finish=resolve;});
  run.pressed.set(1,true);probe.attach('01-01');
  probe.step('run','k');
  assert.deepEqual(events,[]);
  run.pressed.clear();await advance(1);
  await advance(100);
  assert.equal(events.length,2);
  message.textContent='Blocked: control needs review';finish();
  await advance(1);
  assert.equal(probe.status().state,'error');
  assert.equal(probe.status().last.ok,false);
  assert.equal(events.length,2);
});

test('A dry pose affects the visible mirror only, even on render failure',()=>{
  const {probe,run,node}=fixture();
  probe.attach('02-01');
  assert.equal(probe.geometry().group,run.detail.group);
  probe.pose([{name:'holder',position:[7,8,9]}],['holder']);
  assert.throws(()=>probe.withPose(run,()=>{
    assert.equal(node.visible,false);
    assert.deepEqual(node.position.toArray(),[7,8,9]);
    throw Error('teardown');
  }),/teardown/);
  assert.equal(node.visible,true);
  assert.deepEqual(node.position.toArray(),[1,2,3]);
  assert.equal(node.matrixWorld.elements[12],1);
  probe.pose();
  probe.withPose(run,()=>assert.equal(node.visible,true));
});

test('09-02 accepts only an actual, closed series path in the cartridge range',async()=>{
  const names=['wireIV','power','hi','lo','lid','run'];
  for(const input of [{seriesOhm:1},{seriesOhm:Infinity},{seriesOhm:400,open:true}]){
    const {probe,events}=fixture(names);
    probe.attach('09-02','Analyzer',{}, {serial:'CP-1',channel:1,...input});
    assert.equal(probe.step('test',1).ok,false);
    assert.deepEqual(events,[]);
  }
  const {probe,doc,message,untilDone}=fixture(names);
  const input={type:'file',async onchange({target}){
    const packet=JSON.parse(await target.files[0].text());
    assert.equal(packet.schema,'bts.two-terminal-fixture.v1');
    assert.equal(packet.sampleId,'CP-1-CH2');
    assert.equal(packet.value,440.4);
    message.textContent=packet.sampleId+' / resistor cartridge installed.';
  }};
  doc.defaultView={File,DataTransfer:class {
    files=[];items={add:file=>this.files.push(file)};
  }};
  doc.getElementById=id=>id==='file'?input:null;
  probe.attach('09-02','Analyzer',{}, {serial:'CP-1',channel:1,seriesOhm:500});
  probe.input({serial:'CP-1',channel:2,seriesOhm:440.4});
  probe.step('test',1);await untilDone();
  assert.equal(probe.status().state,'ready');
  assert.deepEqual(probe.status().actions.map(a=>a.command),['wireIV','power','file','hi','lo','lid','run']);
  assert.match(probe.status().actions[2].caption,/440\.4/);
});

test('The selected NPX1 site resolves across all three native groups, including the short final group',async()=>{
  for(const channel of [1,384,385,768,769,960]){
    const {probe,doc,untilDone}=fixture(['shield','lever','plug','bank0','bank1','bank2','run']);
    const el={type:'number',min:'0',max:'383',dispatchEvent(){}};
    doc.defaultView={Event};doc.getElementById=()=>el;
    probe.attach('10-13','Reader',{}, {channel});
    probe.step('test','read');await untilDone();
    assert.equal(probe.status().state,'ready');
    assert.equal(probe.status().actions.at(-3).command,'bank'+Math.floor((channel-1)/384));
    assert.equal(el.valueAsNumber,(channel-1)%384);
  }
});

test('Hands-on panel waits for the matching release, then assistance finishes without repeating it',async()=>{
  const {probe,run,events,advance}=fixture(['drc','issue']);
  probe.attach('01-01');probe.hands(true);
  const step=probe.step('run','guided');
  await advance(900);
  assert.equal(step.done,false);
  assert.equal(probe.status().requested,'id/drc');
  assert.equal(probe.accept(run,'issue'),false);
  assert.equal(probe.accept(run,'drc'),true);
  probe.completePress(run,'id/drc',true);
  await advance(100);assert.equal(probe.status().actions.length,0);
  probe.completePress(run,'id/drc');probe.completePress(run,'drc');
  await advance(100);assert.equal(probe.status().requested,'id/issue');
  probe.hands(false);await advance();await advance(100);
  assert.equal(step.done,true);
  assert.deepEqual(probe.status().actions.map(a=>[a.command,a.input]),[['drc','hand'],['issue','assisted']]);
  assert.deepEqual(events,[['issue',0],['release',false]]);
});

test('An external workpiece drawer cannot start an independent cabinet exercise',()=>{
  const {probe,events}=fixture(['permit','lid','observe','check']);
  probe.attach('04-03','Etch drawer',{kind:'fixture'});
  assert.equal(probe.status().state,'ready');
  assert.equal(probe.step('run','dry').ok,false);
  assert.equal(probe.panel(),false);
  assert.deepEqual(events,[]);
});

test('08-02 transfers one 64D span through the native form and captures both targets with the lifter',async()=>{
  const pair=bondPair(64,'top');
  const buttons=commandsFor('08-02').map(a=>a.command).filter(k=>k.startsWith('a-'));
  for(const scenario of ['valid','stale','blocked']){
    const {probe,doc,untilDone}=fixture(buttons);
    const number=()=>({type:'number',min:'',max:'',dispatchEvent(){}});
    const aims=[];
    let submissions=0;
    const fields={
      status:{dataset:{error:'false'}},dimensions:{requestSubmit(){submissions++;}},
      'c-sampleId':{},'c-spanUm':number(),'c-blockHeightUm':number(),
      plan:{width:740,height:305,getBoundingClientRect:()=>({x:17,y:21,width:370,height:152.5}),
        onclick({clientX,clientY}){
          aims.push([(clientX-17)*2,(clientY-21)*2]);
          if(scenario==='blocked')fields.status.dataset.error='true';
        }}
    };
    doc.defaultView={Event};doc.getElementById=id=>fields[id];
    probe.attach('08-02','Bonder',{kind:'native'},{serial:'CP-03-X',channel:scenario==='stale'?1:64,pair});
    probe.step('run','register');await untilDone();
    const {actions,state}=probe.status();
    if(scenario==='stale'){
      assert.equal(state,'error');assert.equal(submissions,0);assert.deepEqual(aims,[]);continue;
    }
    assert.equal(submissions,1);
    assert.equal(fields['c-sampleId'].value,'CP-03-X-CH64');
    assert.equal(fields['c-spanUm'].valueAsNumber,pair.spanUm);
    assert.equal(fields['c-blockHeightUm'].valueAsNumber,0);
    if(scenario==='blocked'){
      assert.equal(state,'error');assert.equal(aims.length,1);assert.equal(actions.at(-1).command,'aim/A');continue;
    }
    assert.equal(state,'ready');
    const distance=pair.spanUm*275/(pair.spanUm+240);
    assert.equal(aims.length,2);
    for(const [i,[x,y]] of aims.entries()){
      assert.ok(Math.abs(x-370-(i?distance:-distance))<1e-6);assert.equal(y,165);
    }
    assert.deepEqual(actions.slice(3).map(a=>a.command),['pair/64d',
      'aim/A','a-lifter-0-4','a-record-1-5','a-lifter-0-4',
      'aim/B','a-lifter-0-4','a-record-1-5','a-lifter-0-4','a-evaluate-2-0']);
  }
});
