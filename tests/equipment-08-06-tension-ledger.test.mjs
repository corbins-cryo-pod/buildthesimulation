import test from 'node:test';import assert from 'node:assert/strict';
import {initial,modes,offsets,steps,key,validate,encode,decode,decodeBytes,transition,measure,solve,report,targets} from '../src/lib/equipment/08-06/tension-ledger.mjs';
import {chartGeometry} from '../src/lib/equipment/08-06/tension-charts.mjs';
const near=(a,b,e=1e-12)=>assert.ok(Math.abs(a-b)<=e,`${a} vs ${b}`);
const all=()=>modes.flatMap(mode=>offsets.flatMap(offset=>steps.map(step=>({...initial(),mode,offset,step}))));
function independent(mode,offset,d){
 const node=[offset+(mode==='lateral'?d:0),3+(mode==='pull'?d:0)],ref=[offset,3];
 const legs=[-4,4].map(x=>{const L0=Math.sqrt((offset-x)**2+9),L=Math.sqrt((node[0]-x)**2+node[1]**2),ext=Math.max(0,L-L0);return {rest:L0,length:L,ext,energy:ext**2/2,rx:-ext*(node[0]-x)/L,ry:-ext*node[1]/L}});
 return {node,ref,legs,energy:legs.reduce((v,l)=>v+l.energy,0),rx:legs.reduce((v,l)=>v+l.rx,0),ry:legs.reduce((v,l)=>v+l.ry,0)}
}
test('Thirty declared finite fictional states independently derive both leg lengths, extension, energy and negative energy gradient',()=>{
 assert.equal(all().length,30);let pairs=0,points=0;
 for(const s of all()){
  const r=solve(s),d=s.step/2,q=independent(s.mode,s.offset,d);assert.deepEqual(r.reference,q.ref);assert.deepEqual(r.node,q.node);near(r.displacement,d);
  near(r.energy,q.energy);near(r.reaction[0],q.rx);near(r.reaction[1],q.ry);near(r.axisResistance,-(s.mode==='pull'?q.ry:q.rx));assert.ok(r.energy>=0&&r.axisResistance>=-1e-12&&r.energy<3&&r.axisResistance<3);
  for(const [i,l]of r.legs.entries()){const t=q.legs[i];near(l.rest,t.rest);near(l.length,t.length);near(l.extension,t.ext);near(l.energy,t.energy);near(l.reaction[0],t.rx);near(l.reaction[1],t.ry);assert.equal(l.slack,l.length<l.rest);pairs++}
  const h=1e-6,grad=(independent(s.mode,s.offset,d+h).energy-independent(s.mode,s.offset,d-h).energy)/(2*h);near(r.axisResistance,grad,1e-6);
  assert.equal(r.curve.length,5);for(const p of r.curve){const t=independent(s.mode,s.offset,p.step/2);near(p.energy,t.energy);near(p.axisResistance,-(s.mode==='pull'?t.ry:t.rx));points++}
  assert.equal(r.measured,false);assert.equal(r.calibrated,false);assert.match(r.scope,/not an installed shear cartridge/);
 }
 assert.equal(pairs,60);assert.equal(points,150);
});
test('Energy and axis reaction are monotone within each exact fictional displacement sweep; centered and mirrored pull invariants',()=>{
 for(const mode of modes)for(const offset of offsets){let previous=-1,reaction=-1;for(const step of steps){const r=measure(mode,offset,step);assert.ok(r.energy>=previous-1e-12);assert.ok(r.axisResistance>=reaction-1e-12);if(step===0){near(r.energy,0);near(r.axisResistance,0)}previous=r.energy;reaction=r.axisResistance}}
 for(const step of steps){const l=measure('pull',-2,step),r=measure('pull',2,step),c=measure('pull',0,step);near(l.energy,r.energy);near(l.axisResistance,r.axisResistance);near(l.reaction[0],-r.reaction[0]);near(c.reaction[0],0)}
 assert.ok(measure('lateral',2,4).legs[1].slack);assert.equal(measure('lateral',2,4).legs[1].extension,0);
});
test('Canonical versioned records roundtrip exactly; report is derived nonportable and not a measured result',()=>{
 assert.equal(key,'bts.equipment.08-06.tension-review.v1');
 for(const s of all()){const raw=encode(s);assert.equal(encode(decode(raw)),raw);assert.deepEqual(decodeBytes(new TextEncoder().encode(raw)),s);const r=report(s);assert.equal(r.revision,s.revision);assert.deepEqual(r.parameters,{mode:s.mode,offset:s.offset,step:s.step});assert.equal(r.measured,false);assert.equal(r.calibrated,false);assert.throws(()=>decode(JSON.stringify(r)))}
});
test('Invalid type, values, revision, order, surplus keys, prototype and text are rejected without source reconstruction',()=>{
 const s=initial();for(const q of [{...s,mode:'shear'},{...s,mode:null},{...s,offset:'0'},{...s,step:-0},{...s,offset:-0},{...s,offset:1},{...s,step:5},{...s,step:1.1},{...s,step:NaN},{...s,revision:-1},{...s,revision:-0},{...s,revision:Number.MAX_SAFE_INTEGER+1},{...s,revision:1.5},{...s,unknown:1},Object.assign(Object.create({}),s),{equipment:s.equipment,...s}])assert.throws(()=>validate(q));
 const raw=encode(s);for(const v of [' '+raw,raw+'\n',raw.replace('"step":0','"step":0.0'),raw.replace('"mode":"pull"','"mode":"p\\u0075ll"'),raw.replace('"step":0','"step":0,"step":0')])assert.throws(()=>decode(v));
 for(const b of [new Uint8Array([255]),new Uint8Array([0xef,0xbb,0xbf,...new TextEncoder().encode(raw)]),new Uint8Array(2049),new TextEncoder().encode(raw.replace('"mode":"pull"','"mode":"\\ud800"'))])assert.throws(()=>decodeBytes(b));
 for(const x of [null,{},0,'pull',new Uint8Array([0])])if(!(x instanceof Uint8Array))assert.throws(()=>decodeBytes(x));
 for(const [m,o,t]of [['shear',0,0],['pull',3,0],['pull',0,Infinity],['pull',-0,0],['pull',0,-0]])assert.throws(()=>measure(m,o,t));
});
test('Exact finite actions and boundary rejection keep source parent revision and immutable record shape',()=>{
 let s=initial();s=transition(s,'mode','lateral');s=transition(s,'offset',2);s=transition(s,'step',4);assert.equal(s.revision,3);assert.throws(()=>transition(s,'step-plus'));const t=transition(s,'step-minus');assert.equal(t.step,3);assert.equal(t.revision,4);assert.equal(s.step,4);
 assert.throws(()=>transition(t,'step-minus',0));assert.throws(()=>transition(t,'reset',true));assert.throws(()=>transition(t,'force',1));assert.throws(()=>transition({...t,revision:Number.MAX_SAFE_INTEGER},'reset'));const r=transition(t,'reset');assert.deepEqual(r,{...initial(),revision:5});assert.equal(Object.keys(targets).length,8);
});
test('Exact source chart geometry covers every modeled scalar pair without off-canvas paths or inferred measurement',()=>{
 for(const s of all()){
  const r=solve(s),g=chartGeometry(s,r);assert.deepEqual(g.node,[160+22*r.node[0],220-28*r.node[1]]);assert.deepEqual(g.reference,[160+22*r.reference[0],220-28*r.reference[1]]);
  for(const [i,l]of g.legs.entries()){assert.equal(l.loaded,r.legs[i].extension>0);assert.deepEqual(l.current,g.node);assert.deepEqual(l.reference,g.reference);assert.deepEqual(l.anchor,[i?248:72,220])}
  assert.equal((g.energy.match(/[ML]/g)||[]).length,5);assert.equal((g.resistance.match(/[ML]/g)||[]).length,5);near(g.current[0],48+s.step*60);near(g.current[1],232-r.energy*58);near(g.currentResistance[1],232-r.axisResistance*58);assert.equal(g.reactionArrow===null,s.step===0);
  for(const path of [g.energy,g.resistance,...(g.reactionArrow?[g.reactionArrow]:[])]){const coords=path.match(/-?\d+(?:\.\d+)?/g).map(Number);for(let i=0;i<coords.length;i+=2){assert.ok(coords[i]>=0&&coords[i]<=320);assert.ok(coords[i+1]>=0&&coords[i+1]<=300)}}
 }
});
