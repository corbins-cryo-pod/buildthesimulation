import test from 'node:test';import assert from 'node:assert/strict';import {createExample} from '../public/equipment-prototypes/08-02/current/engine.mjs';import {state,run} from '../public/equipment-prototypes/08-02/current/device.mjs';import {createRenderGate} from '../public/equipment-prototypes/08-02/current/render-gate.mjs';
test('desktop final paint follows actual state/view/settle, not just reducer; idle skips and dirty renders exactly',()=>{
 const g=createRenderGate(),a={stamp:0,phase:'reset'},b={stamp:1,phase:'search1'};
 g.observe(a,0,false);assert.equal(g.shouldDraw(0),true);g.drawn(a,0,false);assert.equal(g.audit(a,false).finalPainted,false);
 g.observe(a,500,true);assert.equal(g.shouldDraw(500),true);g.drawn(a,500,true);assert.equal(g.audit(a,true).finalPainted,true);
 assert.equal(g.shouldDraw(1001),false);assert.equal(g.audit(a,true).skipped,1);
 g.invalidate(1200);assert.equal(g.audit(a,true).finalPainted,false);assert.equal(g.shouldDraw(1200),true);g.drawn(a,1200,true);assert.equal(g.audit(a,true).finalPainted,true);
 g.observe(b,1300,false);assert.equal(g.audit(b,false).finalPainted,false);assert.equal(g.shouldDraw(1300),true);
 g.drawn(b,1300,false);assert.equal(g.audit(b,true).finalPainted,false);g.observe(b,1700,true);assert.equal(g.shouldDraw(1700),true);g.drawn(b,1700,true);
 // A reducer may accept contact after machine.advance. This earlier real
 // rendered search state is not a painted witness for the new contact.
 const contact={stamp:2,phase:'manualContact2'};
 assert.equal(g.audit(contact,true).finalPainted,false);g.observe(contact,1710,true);g.drawn(contact,1710,true);assert.equal(g.audit(contact,true).finalPainted,true);
 // Same scalar stamp on a historical different sample is still a new state.
 const other={...contact};assert.equal(g.audit(other,true).finalPainted,false);g.observe(other,2000,true);assert.equal(g.shouldDraw(2000),true);
});
test('static desktop camera/press invalidations and continuous XR; graphics loss sticky even if real context later restored',()=>{
 const g=createRenderGate(),s={stamp:2,phase:'reset'};g.observe(s,0,true);g.drawn(s,0,true);
 assert.equal(g.shouldDraw(1200),false);
 assert.equal(g.shouldDraw(1300,{cameraChanged:true}),true);g.drawn(s,1300,true);
 g.invalidate(1400,180);assert.equal(g.shouldDraw(1560),true);g.drawn(s,1560,true);
 assert.equal(g.shouldDraw(1581),false);
 assert.equal(g.shouldDraw(2000,{xr:true}),true);g.drawn(s,2000,true);
 assert.equal(g.shouldDraw(3000,{xr:true}),true);
 assert.equal(g.lose(),true);assert.equal(g.lose(),false);
 g.invalidate(4000,1000);g.observe({stamp:3},4000,true);assert.equal(g.shouldDraw(4000,{xr:true,cameraChanged:true}),false);assert.equal(g.drawn(s,4000,true),false);
 assert.equal(g.audit(s,true).graphicsLost,true);assert.equal(g.audit(s,true).finalPainted,false);
});

test('actual context-loss browser fixture has two independently valid noncrossing routes, not a preexisting geometric rejection',()=>{
 const map=createExample();map.sampleId='context-loss-two-pair';
 map.pads.push({id:'PAD-C',netId:'SENSE-2',centerUm:[0,450,0],sizeUm:[200,180]},{id:'PAD-D',netId:'SENSE-2',centerUm:[500,450,0],sizeUm:[200,180]});
 let s=state(map),now=0;
 for(const a of [{type:'power'},{type:'mount'},{type:'aim',index:0},{type:'press'},{type:'release'},{type:'aim',index:1},{type:'press'},{type:'release'},{type:'ids',from:'PAD-C',to:'PAD-D'},{type:'aim',index:0},{type:'press'},{type:'release'},{type:'aim',index:1},{type:'press'},{type:'release'}]){
  const r=run(s,{...a,now:now+=1000});assert.equal(r.ok,true,r.notice);s=r.state;
 }
 assert.equal(s.assembly.revision,2);assert.equal(s.assembly.bonds.length,2);
});
