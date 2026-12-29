// Independent fixtures and reference expectations. Run: node tests-engine.mjs [--json]
import assert from 'node:assert/strict';
import {createAssembly,createExample,exampleSettings,previewBond,beginBond,finishBond,cancelBond,exportAssembly} from '../public/equipment-prototypes/08-02/current/engine.mjs';
const rows=[];
function check(name,test) {
  try {const result=test()??{};rows.push({name,passed:true,...result});}
  catch(e){rows.push({name,passed:false,error:e.stack});}
}
const cfg=(x={})=>({...exampleSettings(),...x});
const fixture=(fn=()=>{})=>{const m=createExample();fn(m);return createAssembly(m);};
const near=(a,b,t=1e-9)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<=t,`expected ${a} ≈ ${b} (±${t})`);
const err=(action,expected)=>assert.throws(action,e=>e.code===expected);
const preview=(s,h)=>previewBond(s,cfg({loopHeightUm:h}));
const commit=(s,settings=cfg())=>finishBond(beginBond(s,settings),{toPadId:settings.toPadId});
const caseResult=(expected,actual,units,tolerance=0)=>({expected,actual,units,tolerance});
for(const [h,gap,code] of [[120,-12.3,'COLLISION'],[135,2.1,'INSUFFICIENT_CLEARANCE'],[160,26.1,null]]){
  check('legacy span: centerline apex '+h+' µm',()=>{
    const s=fixture(),r=preview(s,h);
    // At near/far keepout edge t=0.4 or 0.6: 4t(1-t)=0.96.
    near(r.gapUm,gap);assert.equal(r.ok,!code);assert.equal(r.issues[0]?.code??null,code);
    assert.deepEqual(s.bonds,[]);assert.equal(s.revision,0);
    return caseResult(gap,r.gapUm,'µm',1e-9);
  });
}
check('grazing contact is a collision at zero requested clearance',()=>{
  const s=fixture(m=>{m.marginUm=0;m.keepouts[0].topUm=141.1;});
  const r=preview(s,160);near(r.gapUm,0);assert.equal(r.issues[0].code,'COLLISION');return caseResult(0,r.gapUm,'µm',1e-9);
});
check('positive clearance equal to margin is accepted',()=>{
  const r=preview(fixture(m=>{m.marginUm=26.1;}),160);assert.equal(r.ok,true);return caseResult(26.1,r.gapUm,'µm',1e-9);
});
check('laterally disjoint box ⇒ no defined clearance',()=>{
  const r=preview(fixture(m=>{m.keepouts[0].minUm[1]=110;m.keepouts[0].maxUm[1]=210;}),120);
  assert.equal(r.gapUm,null);assert.equal(r.ok,true);return caseResult(null,r.gapUm,'µm');
});
check('stock width and overhang affect candidate geometry, not just color',()=>{
  const s=fixture(m=>{m.keepouts[0].minUm[1]=62;m.keepouts[0].maxUm[1]=100;});
  const strip=preview(s,120),wire=previewBond(s,cfg({loopHeightUm:120,stockId:'wire-25'}));
  near(strip.gapUm,-12.3);assert.equal(wire.gapUm,null);assert.equal(wire.ok,true);
  assert.equal(wire.stock.shape,'round');return caseResult(['COLLISION',null],[strip.issues[0].code,wire.gapUm],'code / µm');
});
check('discrete route endpoints and analytical midpoint do not drift',()=>{
  const r=preview(fixture(),160),middle=r.points.find(pt=>pt.xUm===250);
  assert.deepEqual(r.points[0],{xUm:0,yUm:0,centerZUm:12.5,lowerZUm:0,upperZUm:25});
  assert.deepEqual(r.points.at(-1),{xUm:500,yUm:0,centerZUm:12.5,lowerZUm:0,upperZUm:25});
  near(middle.centerZUm,160);return caseResult(160,middle.centerZUm,'µm',1e-9);
});
check('length vs independent fine polyline (including endpoint flats)',()=>{
  const r=preview(fixture(),160);
  const N=65536,dx=500/N;let prev=12.5,d=0;
  for(let i=1;i<=N;i++){
    const x=i*dx;const z=Math.max(12.5,(160*4/250000)*x*(500-x));
    d+=Math.sqrt(dx*dx+(z-prev)*(z-prev));prev=z;
  }
  near(r.lengthUm,d,.004);
  return caseResult(d,r.lengthUm,'µm',.004);
});
check('rigid translation in 3 axes and 90° rotation preserve clearance',()=>{
  const s=fixture(m=>{const [X,Y,Z]=[-320,710,23];
    for(const p of m.pads){const [x,y,z]=p.centerUm;p.centerUm=[X-y,Y+x,Z+z];p.sizeUm.reverse();}
    m.keepouts=[{id:'LID',minUm:[X-50,Y+200],maxUm:[X+50,Y+300],topUm:Z+115}];});
  const r=preview(s,160);near(r.gapUm,26.1);assert.equal(r.ok,true);return caseResult(26.1,r.gapUm,'µm',1e-9);
});
check('diagonal offset box catches a strip missed by its centerline',()=>{
  const s=fixture(m=>{
    m.pads[1].centerUm=[300,400,0];m.pads.forEach(p=>p.sizeUm=[240,240]);
    // At t=.5: (150,200); 50 µm normal offset gives (110,230); line-to-box >40.
    m.keepouts=[{id:'LID',minUm:[109,229],maxUm:[111,231],topUm:300}];});
  const strip=preview(s,160),wire=previewBond(s,cfg({stockId:'wire-25'}));
  assert.equal(strip.issues[0].code,'COLLISION');assert.equal(wire.ok,true);assert.equal(wire.gapUm,null);return caseResult([false,true],[strip.ok,wire.ok],'ribbon/wire');
});
check('oriented footprint can fail even when vertical clearance is sufficient',()=>{
  const s=fixture(m=>{m.pads[1].centerUm=[400,300,0];m.keepouts=[];});
  const r=preview(s,160);near(r.footprintXYBoundsUm[0],196.2);near(r.footprintXYBoundsUm[1],191.6);
  assert.equal(r.gapUm,null);assert.equal(r.issues[0].code,'FOOTPRINT_OUTSIDE_PAD');
  err(()=>beginBond(s,cfg()),'FOOTPRINT_OUTSIDE_PAD');return caseResult(191.6,r.footprintXYBoundsUm[1],'µm',1e-9);
});
check('net mismatch and unknown endpoints never produce a first placement',()=>{
  const s=fixture(m=>{m.pads[1].netId='RETURN';});
  err(()=>beginBond(s,cfg()),'NET_MISMATCH');err(()=>beginBond(s,cfg({toPadId:'absent'})),'PAD_NOT_FOUND');
  err(()=>beginBond(s,cfg({toPadId:'PAD-A'})),'SAME_PAD');
  assert.equal(s.pending,null);return caseResult(null,s.pending,'pending endpoint');
});
check('receiver rejects wrong schema, units, frame, revision, bounds and bad coordinates / duplicate IDs',()=>{
  for(const [fn,code] of [
    [m=>m.schema='other','INVALID_SCHEMA'],[m=>m.units='mm','INVALID_FRAME'],[m=>m.coordinateFrame='world','INVALID_FRAME'],
    [m=>m.revision=1.25,'INVALID_REVISION'],[m=>m.marginUm=-1,'INVALID_MARGIN'],
    [m=>m.pads[1].centerUm[0]=NaN,'INVALID_PAD'],[m=>m.pads[0].sizeUm[0]=0,'INVALID_PAD'],
    [m=>m.pads[1].id='PAD-A','DUPLICATE_OR_INVALID_ID'],[m=>m.keepouts[0].id='PAD-B','DUPLICATE_OR_INVALID_ID'],
    [m=>m.pads[0].netId='','INVALID_NET'],[m=>m.pads[0].id='<em>bad</em>','DUPLICATE_OR_INVALID_ID'],
    [m=>m.keepouts[0].minUm[0]=301,'INVALID_KEEPOUT'],[m=>m.pads[1].centerUm[0]=20,'OVERLAPPING_PADS']
  ])err(()=>fixture(fn),code);
  const s=fixture();for(const x of [NaN,'160',401,29])err(()=>preview(s,x),'INVALID_LOOP');
  err(()=>previewBond(s,cfg({stockId:'__proto__'})),'UNKNOWN_STOCK');return caseResult('reject','reject','input');
});
check('endpoints and explicit geometry approval gate every commit',()=>{
  const s=fixture(),lo=beginBond(s,cfg({loopHeightUm:120})),hi=beginBond(s,cfg());
  err(()=>finishBond(s,{toPadId:'PAD-B'}),'FIRST_REQUIRED');err(()=>finishBond(hi,{toPadId:'PAD-A'}),'WRONG_SECOND_PAD');
  err(()=>beginBond(hi,cfg()),'FIRST_ALREADY_SET');err(()=>finishBond(lo,{toPadId:'PAD-B'}),'COLLISION');
  for(const x of [s,lo,hi,cancelBond(lo)]){assert.equal(x.revision,0);assert.equal(exportAssembly(x).connectivity.edges.length,0);}
  assert.equal(cancelBond(hi).pending,null);return caseResult(0,lo.revision,'revision');
});
check('one accepted assembly revision; identity, coordinates, input history and provenance survive JSON handoff',()=>{
  const s=fixture(m=>{m.revision=7;m.history=[{deviceId:'UPSTREAM',operation:'prepare coupon',resultRevision:7,tag:'T-7'}];});
  const hit=commit(s),v=JSON.parse(JSON.stringify(exportAssembly(hit)));assert.equal(v.schema,'bts.wedge-assembly.v1');
  assert.equal(v.sampleId,'package-fanout-01');assert.equal(v.inputRevision,7);assert.equal(v.revision,8);assert.equal(s.revision,7);
  assert.deepEqual(v.history[0],s.input.history[0]);assert.deepEqual(v.history.map(x=>x.resultRevision),[7,8]);
  assert.equal(v.connectivity.measuredElectricalContinuity,false);assert.equal(v.bonds.length,1);assert.equal(v.connectivity.edges.length,1);
  assert.equal(v.bonds[0].points.at(-1).xUm,500);assert.deepEqual(v.connectivity.edges[0],{bondId:'08-02:r8',fromPadId:'PAD-A',toPadId:'PAD-B',netId:'SENSE-1'});
  assert.equal(v.sourcePadMap.pads[1].id,'PAD-B');assert.equal(v.units,'um');
  v.bonds[0].points[0].xUm=123;assert.equal(hit.bonds[0].points[0].xUm,0);
  err(()=>beginBond(hit,cfg()),'PAD_OCCUPIED');return caseResult([7,8],[s.revision,hit.revision],'revision');
});
check('distinct pairs supported; noncrossing wires accumulate exactly once',()=>{
  const s=fixture(m=>{
    m.pads.push({id:'C',netId:'GND',centerUm:[0,600,0],sizeUm:[200,180]},{id:'D',netId:'GND',centerUm:[500,600,0],sizeUm:[200,180]});
  });
  const a=commit(s),b=commit(a,cfg({fromPadId:'D',toPadId:'C',stockId:'wire-25'}));
  const out=exportAssembly(b);assert.equal(b.revision,2);assert.deepEqual(out.bonds.map(v=>v.netId),['SENSE-1','GND']);
  assert.deepEqual([out.bonds[1].points[0].xUm,out.bonds[1].points.at(-1).xUm],[500,0]);return caseResult(2,out.connectivity.edges.length,'predicted paths');
});
check('crossing existing wire is conservatively rejected, even with different apex',()=>{
  const s=fixture(m=>{m.keepouts=[];m.pads.push({id:'C',netId:'GND',centerUm:[250,-300,0],sizeUm:[200,180]},{id:'D',netId:'GND',centerUm:[250,300,0],sizeUm:[200,180]});});
  const one=commit(s);const pair=cfg({fromPadId:'C',toPadId:'D',stockId:'wire-25',loopHeightUm:300});
  err(()=>beginBond(one,pair),'ROUTE_CROSSING_UNSUPPORTED');return caseResult(1,one.bonds.length,'unchanged path count');
});
check('selected endpoint footprint, not merely free span, detects local obstruction',()=>{
  const s=fixture(m=>{m.keepouts=[{id:'BEHIND',minUm:[-70,-2],maxUm:[-60,2],topUm:2}];});
  const r=preview(s,160);assert.equal(r.issues[0].code,'COLLISION');assert.equal(r.checks[0].part,'footprint');near(r.gapUm,-2);
  return caseResult(-2,r.gapUm,'µm',1e-9);
});
const bad=rows.filter(r=>!r.passed);
if(process.argv.includes('--json')) console.log(JSON.stringify({deviceId:'08-02',suite:'Analytic geometry and virtual assembly state (not physical instrument validation)',passed:rows.length-bad.length,total:rows.length,rows},null,2));
else {for(const r of rows)console.log((r.passed?'PASS':'FAIL')+' '+r.name+(r.error?'\n'+r.error:''));console.log((rows.length-bad.length)+'/'+rows.length+' geometry / contract cases passed.');}
if(bad.length) process.exitCode=1;
