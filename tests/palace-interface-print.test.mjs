import test from 'node:test';
import assert from 'node:assert/strict';
import {makePart,imprint,thermal,response,displaced,contact} from '../src/lib/crystal-palace/interface/print.js';
import {initLab} from '../src/lib/crystal-palace/interface/state.js';
import {createBench,place,operate,lift,restore,tick,pilotKey} from '../src/lib/crystal-palace/foundry/model.js';
import {fixture} from './helpers/palace-workbench.mjs';

const copy=s=>JSON.parse(JSON.stringify(s));
function kit(){
  const s=initLab(createBench());
  s.route='print';
  function cmd(id,op,dir=1,held=[]){
    const q=operate(s,'print:06-'+id+':'+op,dir,held);
    assert.ok(q.ok,id+'/'+op+': '+q.message);
    return q;
  }
  function put(k,v){
    const q=place(s,'pr-'+k,'pr-'+v);
    assert.ok(q.ok,k+' to '+v+' · '+q.message);
  }
  return {s,p:s.lab.print,cmd,put};
}

test('Distinct geometric controls preserve pitch, layer order, null slices, axial order and frame angle',()=>{
  const model=(id,k=0)=>makePart({pitch:1,omit:0,serial:1},'06-0'+id,k);
  const {regions}=model(1,1);
  assert.deepEqual(regions.map(v=>v.centres.length),[1,1,2,2]);
  assert.equal(regions[2].centres[1]-regions[2].centres[0],3);
  assert.equal(model(2,0).strands[1].material,'B');
  assert.equal(model(2,1).strands[1].material,'A');
  assert.equal(model(2).strands[0].volume,Math.PI*2);
  assert.deepEqual(model(3).layers,[1,2,3,0]);
  assert.ok(model(3,2).regions.every(v=>v.dropped));
  assert.equal(model(4).slices,10);
  assert.equal(model(4,3).clipped,true);
  assert.equal(model(5).order,1);
  assert.ok(model(5,2).order<1e-12);
  assert.equal(model(6).bands[1]/model(6).bands[0],2);
  assert.equal(model(6,1).angle,Math.PI/2);
  assert.deepEqual(imprint(4,2,0),{width:4,depth:-2,registered:true});
  assert.equal(imprint(4,2,-3).registered,false);
  assert.ok(Math.abs(thermal(3,3)-(1-1/Math.E))<1e-14);
});

test('Dry geometry cannot be linked before inspection, with unresolved features or at a blocked port',()=>{
  const {s,p,cmd,put}=kit();
  assert.equal(place(s,'pr-plate','pr-06-01').ok,false);
  cmd('10','pitch',-1);cmd('10','skip');cmd('10','issue');
  put('plate','06-06');
  assert.equal(operate(s,'print:06-06:run').ok,false);
  assert.equal(operate(s,'print:06-06:cover',1,['pr-plate']).ok,false);
  cmd('06','cover');cmd('06','run');tick(s,.7);
  assert.equal(lift(s,'pr-plate').ok,false);
  assert.equal(place(s,'pr-plate','pr-06-10').ok,false);
  assert.equal(operate(s,'print:06-06:tool').ok,false);
  cmd('06','abort');assert.equal(p.part,null);
  cmd('06','run');tick(s,3);cmd('06','cover');put('plate','06-10');
  assert.equal(operate(s,'print:06-10:link').ok,false);
  cmd('10','scan');
  assert.deepEqual(p.inspection.unresolved,[1]);
  assert.equal(operate(s,'print:06-10:link').ok,false);
  cmd('10','issue');put('plate','06-01');cmd('01','cover');cmd('01','run');tick(s,.6);
  const recovered=restore(copy(s));
  assert.ok(recovered);assert.equal(recovered.lab.print.running['06-01'].progress,.25);
  tick(s,2);tick(recovered,2);assert.deepEqual(copy(s),copy(recovered));
  cmd('01','cover');put('plate','06-10');cmd('10','offset');cmd('10','offset');cmd('10','scan');
  assert.equal(operate(s,'print:06-10:link').ok,false);
  cmd('10','offset',-1);cmd('10','scan');cmd('10','link');
  assert.equal(s.lab.links.pattern,1);
  cmd('10','skip');cmd('10','issue');
  assert.equal(p.drawing.omit,2);assert.equal(s.lab.links.pattern,1);
  assert.deepEqual(copy(restore(copy(s))),copy(s));
});

test('The dry channel pair conserves flow and fails closed. Independent regulator limits, displacement and contact are reproducible',()=>{
  const {s,cmd,p,put}=kit();
  assert.equal(place(s,'pr-in','pr-outlet').ok,false);
  put('in','inlet');assert.equal(response(s).total,0);
  put('out','outlet');
  assert.equal(response(s).branch,1.5);assert.equal(response(s).total,3);
  assert.equal(response(s).residence,1/1.5);
  assert.equal(response(s,['pr-in']).total,0);
  cmd('07','valve');assert.equal(response(s).total,0);cmd('07','valve');
  cmd('07','source');assert.equal(response(s).total,0);
  cmd('08','run');tick(s,1);
  assert.ok(Math.abs(response(s).regulator-3*thermal(2.5,1))<1e-12);
  tick(s,1);cmd('08','store');
  assert.ok(Math.abs(p.stored['06-08'].pressure-3)<.06);
  cmd('08','limit',-1);cmd('08','limit',-1);cmd('08','limit',-1);cmd('08','run');tick(s,2);
  assert.ok(response(s).limited);assert.ok(Math.abs(response(s).total-2)<.06);
  assert.equal(response(s,['svc-link']).total,0);
  assert.equal(operate(s,'print:06-08:run',1,['svc-link']).ok,false);
  cmd('07','source');assert.equal(response(s,['svc-link']).total,3);
  cmd('09','step');cmd('09','advance');assert.equal(p.flow.volume,8*Math.PI);
  for(let j=0;j<4;j++)cmd('09','advance');
  assert.equal(operate(s,'print:06-09:advance').ok,false);
  assert.equal(p.flow.volume,displaced(10));assert.equal(p.flow.volume,40*Math.PI);
  put('pad','06-12');cmd('12','depth');cmd('12','store');
  assert.equal(p.stored['06-12'].load,0);
  assert.equal(lift(s,'pr-pad').ok,false);
  cmd('12','depth');cmd('12','depth');cmd('12','store');
  assert.deepEqual(p.stored['06-12'],contact(3));assert.equal(p.stored['06-12'].load,2.5);
  cmd('12','home');put('pad','store');
  assert.deepEqual(copy(s),copy(restore(copy(s))));
});

for(const height of [1.16,1.62])test('Two controller rays move the same plate, patch the channel and measure a test pad · '+height+' m',t=>{
  const {step,room,hand,state,note}=fixture(t,true,height,'print',restore,pilotKey);
  const h=hand(),k=hand();
  function tap(id,op){
    const name='print:06-'+id+':'+op;
    assert.ok(k.tap('Control · '+name),name);step();
    assert.equal(state().history.filter(q=>q.control).at(-1)?.control,name,name+' · '+note());
  }
  function take(id,controller=h){
    assert.ok(controller.grip('Grip · pr-'+id),id);step();assert.ok(room.holding,note());
  }
  function drop(id,slot,controller=h){
    controller.drop('Socket · pr-'+slot);assert.equal(state().locations['pr-'+id],'pr-'+slot,id+' · '+note());
  }
  function go(next){room.command(next);step();}
  tap('10','pitch');tap('10','skip');tap('10','issue');
  take('plate');go(1);drop('plate','06-01');tap('01','cover');tap('01','run');step(10);
  tap('01','cover');take('plate');go(7);drop('plate','06-11');tap('11','cover');tap('11','run');step(18);
  tap('11','cover');take('plate');go(8);drop('plate','06-10');tap('10','scan');tap('10','link');
  assert.equal(state().lab.links.pattern,1);assert.ok(state().lab.print.finish.level>.98);
  go('flow');take('in');take('out',k);drop('in','inlet');drop('out','outlet',k);
  tap('07','drive');tap('07','store');assert.equal(response(state()).total,4);
  tap('07','source');go(1);tap('08','target');tap('08','run');step(8);tap('08','store');
  assert.ok(response(state()).regulator>3.95);
  go(2);tap('09','step');tap('09','advance');tap('09','store');
  go(3);take('pad');drop('pad','06-12');for(let j=0;j<4;j++)tap('12','depth');tap('12','store');
  assert.equal(state().lab.print.stored['06-12'].load,5);
  tap('12','home');take('pad');drop('pad','store');
});
