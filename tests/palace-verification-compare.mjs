import test from 'node:test';
import assert from 'node:assert/strict';
import {compare,limits} from '../src/lib/crystal-palace/fields/verification/compare.js';

function trial(meshUm=10){
  return {
    valid:true,deltaUm:[0,0,0],ampUa:25,sigmaSm:.3,meshUm,dtMs:.005,maxResidualNa:1e-12,
    neuralUv:Array(480).fill(0),
    cells:['ap','local','quiet'].map((status,i)=>({
      status,apCrossingMs:i?null:2,
      timeMs:Array.from({length:481},(_,k)=>Math.fround(k*.025)),
      somaMv:Array(481).fill(-75)
    }))
  };
}

test('a matched trial has zero errors and the absolute neural error floor',()=>{
  assert.deepEqual(compare(trial(20),trial()),{
    pass:true,issues:[],maxTimingMs:0,maxRmsMv:0,maxErrorMv:0,neuralRmsUv:0,neuralLimitUv:.01
  });
  assert.ok(Object.isFrozen(limits));
  const a=trial(),b=trial();
  b.dtMs=.0025;
  for(const x of [a,b])Object.assign(x.cells[0],{status:'quiet',apCrossingMs:null});
  assert.equal(compare(a,b).maxTimingMs,null);
  assert.ok(compare(a,b).pass);
});

test('all thresholds are inclusive and differences are computed without aligning events',()=>{
  const a=trial(20),b=trial();
  a.cells[0].apCrossingMs=2.1;
  a.cells[1].somaMv.fill(-74);
  a.cells[2].somaMv[141]=-70;
  a.neuralUv.fill(.01);
  a.maxResidualNa=1e-8;
  const edge=compare(a,b);
  assert.equal(edge.maxRmsMv,1);
  assert.equal(edge.maxErrorMv,5);
  assert.equal(edge.neuralRmsUv,.01);
  assert.deepEqual(edge.issues,[]);
  a.cells[0].apCrossingMs=2.101;
  a.cells[1].somaMv.fill(-73.99);
  a.cells[2].somaMv[141]=-69.99;
  a.neuralUv.fill(.0101);
  b.maxResidualNa=1.001e-8;
  const result=compare(a,b);
  assert.equal(result.pass,false);
  assert.equal(result.issues.length,5);
  assert.ok(Math.abs(result.maxTimingMs-.101)<1e-12);
  const x=trial(20),y=trial();
  x.cells[0].somaMv[90]=25;
  y.cells[0].somaMv[91]=25;
  const shifted=compare(x,y);
  assert.equal(shifted.maxErrorMv,100);
  assert.ok(Math.abs(shifted.maxRmsMv-Math.sqrt(20000/481))<1e-12);
});

test('error budget uses the finer absolute neural peak at a completed interval',()=>{
  const a=trial(20),b=trial();
  b.neuralUv[479]=-10;
  a.neuralUv[479]=-20;
  const result=compare(a,b);
  assert.equal(result.neuralLimitUv,.5);
  assert.ok(Math.abs(result.neuralRmsUv-Math.sqrt(100/480))<1e-12);
  assert.ok(result.pass);
  a.neuralUv[479]=-22;
  assert.equal(compare(a,b).pass,false);
});

test('classification changes fail even when waveforms and AP counts agree',()=>{
  const a=trial(20),b=trial();
  b.cells[1].status='quiet';
  assert.equal(compare(a,b).pass,false);
  b.cells[1].status='local';
  [b.cells[0],b.cells[2]]=[b.cells[2],b.cells[0]];
  assert.equal(compare(a,b).pass,false);
  assert.equal(compare(a,b).maxTimingMs,null);
  assert.equal(compare(a,b).maxErrorMv,0);
});

test('incompatible or incomplete trials cannot produce reassuring error metrics',()=>{
  const a=trial(20);
  for(const edit of [
    x=>x.valid=false,x=>x.deltaUm[1]=5,x=>x.deltaUm.pop(),x=>x.ampUa=24,
    x=>x.sigmaSm=.31,x=>x.meshUm=NaN,x=>x.dtMs=0,x=>x.maxResidualNa=Infinity,
    x=>x.cells.pop(),x=>x.cells[1].status='unresolved',x=>x.cells[1].apCrossingMs=1,
    x=>x.cells[0].apCrossingMs=null,x=>x.cells[0].apCrossingMs=13,x=>x.cells[1].timeMs.pop(),
    x=>x.cells[2].timeMs[421]+=.001,x=>x.cells[0].somaMv[7]=NaN,x=>x.cells[1].somaMv.pop(),
    x=>x.neuralUv.push(0),x=>delete x.neuralUv[100],x=>x.neuralUv[10]=Infinity
  ]){
    const b=trial();
    edit(b);
    const {pass,issues,...metrics}=compare(a,b);
    assert.ok(!pass&&issues.length>0&&Object.values(metrics).every(x=>x===null),String(edit));
  }
  assert.equal(compare(undefined,null).pass,false);
  for(const cell of a.cells)cell.timeMs[18]+=.001;
  assert.equal(compare(a,a).pass,false);
});
