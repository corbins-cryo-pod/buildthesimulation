import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/lib/equipment/08-05/registration-ledger.mjs';
import {chartGeometry} from '../src/lib/equipment/08-05/registration-charts.mjs';
const close=(a,b,e=1e-10)=>assert.ok(Math.abs(a-b)<=e,a+' != '+b);
const labels=['A','B','C'],base=[-8,0,8],trig=angle=>angle===0?[1,0]:[Math.sqrt(3)/2,angle/60];
function independent(x,y,angle){
 const [c,s]=trig(angle),r=base.map(v=>[x+c*v,y+s*v]);
 const matrix=base.map(a=>r.map(b=>{const d=Math.hypot(b[0]-a,b[1]);return {distanceSquared:d*d,score:Math.exp(-((d/3)**2)/2)}}));
 return {r,matrix,mean:(matrix[0][0].score+matrix[1][1].score+matrix[2][2].score)/3,off:Math.max(...matrix.flatMap((row,i)=>row.filter((_,j)=>i!==j).map(v=>v.score)))}
}
test('Independent finite three-marker geometry and all 225 canonical state comparisons including complete 25-sample sweep',()=>{
 let count=0;const raw=new Set();
 for(const x of S.offsets)for(const y of S.offsets)for(const angle of S.angles)for(const selected of S.ports){
  const s={...S.initial(),x,y,angle,selected},a=S.solve(s),b=independent(x,y,angle),wire=S.encode(s);
  assert.deepEqual(S.decode(wire),s);raw.add(wire);assert.equal(a.rows.length,3);assert.equal(a.curve.length,25);
  for(let i=0;i<3;i++){
   assert.deepEqual(a.source[i],{id:labels[i],xy:[base[i],0]});assert.equal(a.target[i].id,labels[i]);a.target[i].xy.forEach((v,k)=>close(v,b.r[i][k]));
   for(let j=0;j<3;j++){
    const p=a.rows[i].pairs[j],ref=b.matrix[i][j];assert.equal(p.target,labels[j]);assert.equal(p.paired,i===j);close(p.distanceSquared,ref.distanceSquared);close(p.score,ref.score);
    assert.ok(p.score>0&&p.score<=1);
   }
  }
  close(a.pairedMean,b.mean);close(a.largestOffPair,b.off);assert.equal(a.selected.source,selected);
  const row=b.matrix[labels.indexOf(selected)],minimum=Math.min(...row.map(p=>p.distanceSquared));
  assert.deepEqual(a.selected.nearest,labels.filter((_,i)=>Math.abs(row[i].distanceSquared-minimum)<=1e-10));
  for(let i=0;i<25;i++){const q=independent(i-12,y,angle);assert.equal(a.curve[i].x,i-12);close(a.curve[i].pairedMean,q.mean);close(a.curve[i].largestOffPair,q.off)}
  const sym=S.solve({...s,x:x===0?0:-x,y:y===0?0:-y});close(a.pairedMean,sym.pairedMean);close(a.largestOffPair,sym.largestOffPair);
  assert.equal(a.measured,false);assert.equal(a.calibrated,false);count++;
 }
 assert.equal(count,225);assert.equal(raw.size,225)
});
test('Exact coincidence is maximum diagonal score; independent off-pair score is neither a distribution nor a measurement',()=>{
 const s={...S.initial(),x:0,y:0,angle:0,selected:'A'},r=S.solve(s);
 assert.equal(r.pairedMean,1);close(r.largestOffPair,Math.exp(-64/18));assert.deepEqual(r.selected.nearest,['A']);
 assert.ok(r.rows[0].pairs.reduce((v,p)=>v+p.score,0)>1);
 const shifted=S.solve({...s,x:6,selected:'C'});assert.deepEqual(shifted.selected.nearest,['B']);assert.ok(shifted.largestOffPair>shifted.pairedMean);
 const rotated=S.solve({...s,angle:30});close(rotated.rows[1].pairs[1].score,1);close(rotated.rows[0].pairs[0].distanceSquared,128*(1-Math.sqrt(3)/2));
});
test('Source chart points, labels, projected bands and current marker agree with independently computed dimensions for all states',()=>{
 for(const x of S.offsets)for(const y of S.offsets)for(const angle of S.angles)for(const selected of S.ports){
  const s={...S.initial(),x,y,angle,selected},r=S.solve(s),c=chartGeometry(s,r),b=independent(x,y,angle);
  assert.equal(c.links.length,3);assert.equal(c.source.length,3);assert.equal(c.target.length,3);
  for(let i=0;i<3;i++){
   assert.deepEqual(c.source[i].xy,[160+8.5*base[i],144]);
   close(c.target[i].xy[0],160+8.5*b.r[i][0]);close(c.target[i].xy[1],144-8.5*b.r[i][1]);
   assert.ok(c.target[i].xy[0]>=38&&c.target[i].xy[0]<=282);assert.ok(c.target[i].xy[1]>=54&&c.target[i].xy[1]<=234);
   if(i>0)assert.ok(c.target[i].xy[0]-c.target[i-1].xy[0]>=58);
   assert.deepEqual(c.links[i].from,c.source[labels.indexOf(selected)].xy);assert.deepEqual(c.links[i].to,c.target[i].xy)
  }
  close(c.current[0],38+(x+12)*10.25);close(c.current[1],211-162*b.mean);close(c.currentOff[1],211-162*b.off);
  for(const line of [c.paired,c.off]){assert.equal(line.match(/[ML]/g).length,25);assert.doesNotMatch(line,/NaN|Infinity/)}
 }
});
test('Canonical revision and exact typed finite action set plus limit refusal',()=>{
 let s=S.initial();s=S.transition(s,'x-plus');assert.equal(s.x,0);assert.equal(s.revision,1);
 s=S.transition(s,'angle-plus');assert.equal(s.angle,30);assert.equal(s.revision,2);assert.throws(()=>S.transition(s,'angle-plus'),/limit/);
 s=S.transition(s,'selected','C');s=S.transition(s,'y',-6);assert.equal(s.y,-6);assert.throws(()=>S.transition(s,'y-minus'),/limit/);
 for(const [k,v]of [['x',1],['y',Infinity],['angle',15],['selected','Z'],['x-plus',0],['reset',0],['unsupported',undefined]])assert.throws(()=>S.transition(s,k,v));
 const prev=s.revision,n=S.transition(s,'reset');assert.deepEqual(n,{...S.initial(),revision:prev+1});
 assert.throws(()=>S.transition({...s,revision:Number.MAX_SAFE_INTEGER},'reset'),/exhausted/);
 assert.equal(Object.keys(S.targets).length,10);assert.deepEqual(S.targets['Source port A'],['selected','A']);assert.deepEqual(S.targets['Key angle-plus'],['angle-plus']);
});
test('Strict own fields, no duplicate/noncanonical JSON, exact UTF8 only; derived report not portable',()=>{
 const s=S.initial(),raw=S.encode(s);
 for(const q of [null,[],Object.create(s),{...s,x:-0},{...s,y:'3'},{...s,angle:NaN},{...s,revision:-1},{...s,revision:1.1},{...s,revision:Number.MAX_SAFE_INTEGER+1},{...s,equipment:'08-99'},{...s,extra:true}])assert.throws(()=>S.validate(q));
 for(const t of [raw+' ',raw.replace('"revision":0','"revision":0,"revision":0'),raw.replace('"y":3','"y":3.0'),JSON.stringify(S.report(s))])assert.throws(()=>S.decode(t));
 const b=new TextEncoder().encode(raw);assert.deepEqual(S.decodeBytes(b),s);
 for(const x of [new Uint8Array([255]),new TextEncoder().encode('\ufeff'+raw),new Uint8Array(2049),b.buffer])assert.throws(()=>S.decodeBytes(x));
 assert.equal(S.report(s).revision,0);assert.equal(S.report(s).schema,'bts.ficontec.registration-report.v1');assert.match(S.report(s).scope,/No actual optical power/);
});
