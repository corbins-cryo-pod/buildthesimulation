import test from 'node:test';
import assert from 'node:assert/strict';
import * as kit from '../public/simulations/foundry/probe-bench.js';
import {fixture} from './helpers/palace-workbench.mjs';
function session(t,xr,height,key){
  const l=kit.resolve(key), model=kit.workflow(l);
  const app=fixture(t,xr,height,'pilot',model.restore,model.pilotKey);
  app.room.openProbe(kit,l.key);app.step(2);
  const hand=xr&&app.hand();
  function hit(name){
    if(xr){assert.ok(hand.tap('Control · '+name),name);app.step(2);}
    else app.click('Control · '+name);
  }
  function move(slot){
    if(xr){assert.ok(hand.grip('Grip · probe'));app.step(1);hand.drop('Socket · '+slot);}
    else app.click('Grip · probe','Socket · '+slot);
  }
  return {...app,line:l,hit,move};
}
for(const [xr,h] of [[false,1.62],[true,1.16],[true,1.62]])test('Desktop / XR ray path '+xr+' at '+h,t=>{
  const {line,step,hit,move,state,note,room}=session(t,xr,h,'03');
  for(const x of line.steps){
    const check=(v,msg)=>assert.ok(v,x.title+' '+msg+' · '+note());
    check(state().history.length===x.ordinal-1,'previous stage');
    move('chuck');check(state().seat==='chuck','tray');
    hit('lock');check(state().locked,'lock');
    for(let i=0;i<7&&!state().ack&&(state().offset||['external','review'].includes(x.mode)||x.fit.status==='incompatible');i++)hit('align');
    check(!state().offset,'alignment');
    hit('run');step(13);check(state().history.length===x.ordinal,'file');
    hit('lock');check(!state().locked,'free');
    move('shelf');check(state().seat==='shelf','shelf');
    if(x.ordinal<line.total)hit('next');
  }
  assert.equal(room.probeReport().completed,line.total);
});
