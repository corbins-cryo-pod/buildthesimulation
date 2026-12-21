import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultDesign, review, makePattern, inspect, electrical}
  from '../src/lib/crystal-palace/foundry/pattern.js';

const device=(options={},design={})=>makePattern({...defaultDesign(),...design},options);
const near=(actual,expected,tolerance=1e-8)=>
  assert.ok(Math.abs(actual-expected)<=tolerance,`${actual} differs from ${expected}`);

test('design clearance, die boundary and revision immutability',()=>{
  const d=defaultDesign(),p=makePattern(d);
  assert.equal(review(d).clearance,116);
  d.spacing=100;d.offset=-60;
  assert.equal(review(d).ok,false);
  assert.equal(review({...d,offset:-24}).ok,true);
  assert.equal(review({...d,width:NaN}).ok,false);
  assert.equal(review({...d,offset:60,spacing:260,bend:80}).ok,false);
  assert.equal(inspect(p).clearance,116);
  assert.deepEqual(inspect(JSON.parse(JSON.stringify(p))),inspect(p));
});

test('optical line scans recover signed shifts and total line growth on both flows',()=>{
  for(const [dx,dy] of [[0,0],[18,-12],[-32,12],[120,-120],[138,-132],[-62,-48]]){
    for(const bias of [-2,0,2]){
      const p=device({dx,dy,bias},{shape:'square',width:24,offset:16,bend:40});
      assert.deepEqual(inspect(p),{dx,dy,width:24+bias,clearance:132-bias,fault:'none'});
    }
  }
  assert.equal(inspect(device({nm:0})).width,null);
  assert.equal(inspect(device({dx:180})).dx,null);
});

test('straight channel resistance bounded independently by a uniform strip and a perfect center contact',()=>{
  // Inside edges of the 110 µm constant-potential contacts are 690 µm
  // apart. A 64 µm square island broadens a 20 µm wide straight strip.
  for(const nm of [100,200,300]){
    const p=device({nm},{spacing:240,shape:'square'});
    const r=electrical(p);
    assert.equal(r.status,'ok');
    near(r.sheet,100/nm);
    assert.ok(r.ohms>r.sheet*(690-64)/20);
    assert.ok(r.ohms<r.sheet*690/20);
    near(electrical(p,1,0).ohms,r.ohms);
    near(electrical(p,2,3).ohms,r.ohms);
    assert.equal(electrical(p,2,1).ohms,null);
  }
});

test('finite-volume net follows width, route length, contact shape and material thickness',()=>{
  const base=electrical(device()).ohms;
  near(base,2*electrical(device({nm:400})).ohms);
  assert.ok(electrical(device({bias:2})).ohms<base);
  assert.ok(electrical(device({bias:-2})).ohms>base);
  assert.ok(electrical(device({},{bend:-80})).ohms>base);
  assert.ok(electrical(device({},{shape:'square'})).ohms<base);
  assert.equal(electrical(device({nm:0})).sheet,null);
  assert.equal(electrical(device({nm:NaN})).ohms,null);
});

test('a missing landing can open a circuit with both traces visibly intact',()=>{
  const shifted=device({dx:120});
  assert.equal(inspect(shifted).fault,'none');
  assert.equal(electrical(shifted).status,'open');
  assert.equal(electrical(device({dx:18,dy:-12})).status,'ok');
});

test('cut affects only the upper path, while a bridge connects previously isolated terminals',()=>{
  const good=device(),cut=device({fault:'open'}),bridge=device({fault:'short'});
  assert.equal(inspect(cut).fault,'open');
  assert.equal(electrical(cut).ohms,null);
  near(electrical(good,2,3).ohms,electrical(cut,2,3).ohms);
  assert.equal(electrical(good,0,3).status,'open');
  assert.equal(inspect(bridge).fault,'short');
  assert.equal(electrical(bridge,0,1).status,'ok');
  assert.equal(electrical(bridge,0,3).status,'short');
  assert.ok(electrical(bridge,0,3).ohms>0);
  near(electrical(bridge,0,3).ohms,electrical(bridge,3,0).ohms);
});
