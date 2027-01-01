import {test} from 'node:test';import assert from 'node:assert/strict';
import * as S from '../src/lib/equipment/08-03/loop-ledger.mjs';
import {chartGeometry,planPoint,profilePoint} from '../src/lib/equipment/08-03/loop-charts.mjs';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
function independent(a,b,h){
 const corners=[[-612.5,662.5],[1587.5,2812.5]];
 const Q=t=>a.map((v,i)=>i===2?(1-t)*v+t*b[i]+4*h*t*(1-t):(1-t)*v+t*b[i]);
 const inside=t=>Q(t).slice(0,2).every((v,i)=>v>=corners[i][0]-1e-9&&v<=corners[i][1]+1e-9);
 const cuts=[0,1];for(let k=0;k<2;k++)if(a[k]!==b[k])for(const x of corners[k]){const t=(x-a[k])/(b[k]-a[k]);if(t>=0&&t<=1)cuts.push(t)}
 cuts.sort((a,b)=>a-b);const valid=cuts.filter(inside);
 for(let i=1;i<cuts.length;i++)if(inside((cuts[i]+cuts[i-1])/2))valid.push(cuts[i-1],cuts[i]);
 if(!valid.length)return {interval:null,margin:null,hits:false};
 const lo=Math.min(...valid),hi=Math.max(...valid),mid=(lo+hi)/2;
 // Independent quadratic recovered from 3 samples on the unit interval.
 const Z=t=>Q(t)[2],c=Z(0),u=Z(1)-c,w=Z(.5)-c,A=2*u-4*w,B=u-A;
 const t=-B/(2*A),z=[Z(lo),Z(hi),...(t>=lo&&t<=hi?[Z(t)]:[])];
 const min=Math.min(...z),max=Math.max(...z);
 const hits=!(min>232.5||max< -12.5),margin=min>232.5?min-232.5:max< -12.5?-12.5-max:-Math.min(232.5-min,max+12.5);
 assert.ok(inside(mid));return {interval:[lo,hi],range:[min,max],margin,hits};
}
test('all 72 canonical fictional record variants: independent transformed pad identities, continuous slab, path and edges',()=>{
 let n=0;
 for(const rise of S.rises)for(const alignment of S.alignments)for(const selected of S.pairs)for(const [seated,applied]of [[true,true],[true,false],[false,false]]){
  const s={...S.initial(),rise,alignment,selected,seated,applied},r=S.solve(s);
  assert.deepEqual(S.decode(S.encode(s)),s);assert.equal(r.wires.length,2);assert.equal(r.selected.id,selected);
  const P=S.pads.map(p=>{const [x,y,z]=p.design;return alignment==='registered'?[x,y,z]:alignment==='shift-right'?[x+400,y,z]:[-y,x,z]});
  assert.deepEqual(r.pads.map(p=>p.position),P);
  const expected=[];
  for(let i=0;i<2;i++){
   const w=r.wires[i],a=P[i*2],b=P[i*2+1],q=independent(a,b,rise);
   assert.equal(w.overlap,q.hits);assert.equal(w.eligible,seated&&applied&&!q.hits);
   if(q.interval===null){assert.equal(w.interval,null);assert.equal(w.zRange,null);assert.equal(w.verticalMargin,null)}
   else{q.interval.forEach((x,j)=>close(w.interval[j],x));q.range.forEach((x,j)=>close(w.zRange[j],x));close(w.verticalMargin,q.margin)}
   assert.equal(w.path.length,65);for(let j=0;j<=64;j++){const t=j/64;w.path[j].forEach((x,k)=>close(x,(1-t)*a[k]+t*b[k]+(k===2?4*rise*t*(1-t):0)))}
   if(w.eligible)expected.push({wire:w.id,from:w.from,to:w.to,net:w.net});
  }
  assert.deepEqual(r.edges,expected);assert.equal(r.measured,false);assert.equal(r.calibrated,false);
  n++;
 }
 assert.equal(n,72)
});
test('registered 240 overlap and 250 clears; shifted250 overlaps; quarter turn no horizontal overlap',()=>{
 const get=(rise,alignment='registered')=>S.solve({...S.initial(),rise,alignment}).selected;
 assert.equal(get(120).overlap,true);assert.equal(get(240).overlap,true);assert.ok(get(240).verticalMargin<0);
 assert.equal(get(250).overlap,false);assert.ok(get(250).verticalMargin>0);assert.equal(get(500).overlap,false);
 assert.equal(get(250,'shift-right').overlap,true);assert.equal(get(500,'shift-right').overlap,false);
 assert.equal(get(120,'quarter-turn').interval,null);
});
test('lease state actions cannot fabricate an edge without seat and alignment',()=>{
 let s=S.initial();assert.equal(S.solve(s).edges.length,1);
 s=S.transition(s,'seat');assert.equal(s.revision,1);assert.equal(S.solve(s).edges.length,0);
 assert.throws(()=>S.transition(s,'align'));
 s=S.transition(s,'seat');assert.equal(s.applied,false);assert.equal(S.solve(s).edges.length,0);
 s=S.transition(s,'align');assert.equal(S.solve(s).edges.length,1);
 s=S.transition(s,'rise',250);assert.equal(S.solve(s).edges.length,2);
 s=S.transition(s,'alignment','quarter-turn');assert.equal(S.solve(s).edges.length,0);
 s=S.transition(s,'align');assert.equal(S.solve(s).edges.length,2);
 s=S.transition(s,'reset');assert.deepEqual(s,{...S.initial(),revision:7});
});
test('canonical input rejects unknown, invalid, sparse, inherited, malformed UTF8/BOM, and noncanonical bytes',()=>{
 const s=S.initial(),raw=S.encode(s),u=new TextEncoder();
 for(const q of [{...s,rise:200},{...s,rise:'120'},{...s,rise:NaN},{...s,alignment:'open'},{...s,selected:'Q'},{...s,seated:0},{...s,seated:false},{...s,revision:-1},{...s,revision:Infinity},{...s,revision:2**53},{...s,extra:true},Object.create(s),null,[]])assert.throws(()=>S.validate(q));
 for(const rawBad of [' '+raw,raw+'\n',raw.replace('"revision":0','"revision":0.0'),raw.replace('"revision":0','"revision":0,"revision":0')])assert.throws(()=>S.decode(rawBad));
 assert.deepEqual(S.decodeBytes(u.encode(raw)),s);
 for(const bad of [new Uint8Array([0xef,0xbb,0xbf,...u.encode(raw)]),new Uint8Array([0xff]),new Uint8Array([0xc0,0x80]),new Uint8Array([0xed,0xa0,0x80]),new Uint8Array(2049),u.encode(raw+'\0')])assert.throws(()=>S.decodeBytes(bad));
 assert.throws(()=>S.transition({...s,revision:Number.MAX_SAFE_INTEGER},'reset'));assert.throws(()=>S.transition(s,'rise',NaN));assert.throws(()=>S.transition(s,'seat','unexpected'));assert.throws(()=>S.transition(s,'reset',null));assert.throws(()=>S.transition(s,'unknown'));
 assert.throws(()=>S.transform(Array(3),'registered'));assert.throws(()=>S.clearance([1e308,0,0],[-1e308,0,0],120));assert.throws(()=>S.xyInterval([1e308,0,0],[1,2,0]));assert.throws(()=>S.pointAt([0,0,0],[1,2,0],120,NaN));assert.throws(()=>S.clearance([NaN,0,0],[1,2,0],120));
});
test('source SVG plan and section geometry share exact original analytical path; profile band only if slab intersects',()=>{
 for(const rise of S.rises)for(const alignment of S.alignments)for(const selected of S.pairs){
  const s={...S.initial(),rise,alignment,selected},r=S.solve(s),q=chartGeometry(r);
  q.pads.forEach((x,i)=>{close(x.xy[0],160+r.pads[i].position[0]*.029);close(x.xy[1],132-r.pads[i].position[1]*.029)});
  close(q.fixture[0],142.6);close(q.fixture[1],50.8);close(q.fixture[2],36.25);close(q.fixture[3],34.8);
  assert.equal(q.plan.length,2);for(const v of q.plan)assert.equal(v.d.match(/[ML]/g).length,65);
  assert.equal(q.profile.match(/[ML]/g).length,65);assert.equal(q.band!==null,r.selected.interval!==null);
  if(q.band){const [a,b]=r.selected.interval;close(q.band[0],40+244*a);close(q.band[1],212-.3*232.5);close(q.band[2],244*(b-a));close(q.band[3],.3*245)}
 }
 assert.deepEqual(planPoint([0,0]),[160,132]);assert.deepEqual(profilePoint(0,0),[40,212]);
});
test('derived report is not portable canonical source state, no physical claims',()=>{
 const s=S.initial(),r=S.report(s);assert.equal(r.schema,'bts.bondtec.loop-review-report.v1');assert.equal(r.revision,0);assert.equal(r.measured,false);assert.throws(()=>S.decode(JSON.stringify(r)));assert.match(r.scope,/No actual instrument command/);
});
