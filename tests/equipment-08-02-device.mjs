import assert from 'node:assert/strict';
import {state,run,exportAssembly} from '../public/equipment-prototypes/08-02/current/device.mjs';
let s=state(),clock=0;
function go(type,extra={},step=1000,expected=true){
 const r=run(s,{type,now:clock+=step,...extra});assert.equal(r.ok,expected,r.notice);s=r.state;return r.notice;
}
go('press',{},1,false);
go('power');go('mount');
go('press',{},1,false);
go('aim',{index:0});go('press');go('release',{},1,false);
assert.equal(s.assembly.pending,null);
go('press');go('release',{poseReady:false},1000,false);
assert.equal(s.assembly.revision,0);
go('height',{value:120});go('press');go('release');
assert.ok(s.assembly.pending);assert.equal(s.assembly.revision,0);
assert.equal(exportAssembly(s.assembly).bonds.length,0);
go('height',{value:160},1000,false);
go('aim',{index:1});go('press');go('release',{},1000,false);
assert.equal(s.assembly.revision,0);assert.equal(s.assembly.pending,null);
assert.ok(Math.abs(s.result.gapUm+12.3)<1e-9);
go('height',{value:160});go('aim',{index:0});go('press');
go('aim',{index:1},1000,false); // do not traverse LID at search height
go('release');go('aim',{index:1});go('press');go('release');
assert.ok(Math.abs(s.result.gapUm-26.1)<1e-9);
assert.equal(s.assembly.revision,1);assert.equal(exportAssembly(s.assembly).bonds.length,1);
go('release',{},1000,false);assert.equal(s.assembly.revision,1);
console.log('PASS: ordered cycle, stage collision, rendered-pose guard, pending-only first press, negative route cannot mutate, positive route commits once');
