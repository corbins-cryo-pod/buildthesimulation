import test from 'node:test';
import assert from 'node:assert/strict';
import {customTablePolygon,validTableSpec,makeCustomTable} from '../src/lib/crystal-palace/scene-editor-assets.js';
const spec={shape:'curved',width:2,depth:1,radius:3,arc:60,height:.9};
test('curved tabletop follows concentric inner and outer radii',()=>{
  assert.ok(validTableSpec(spec));
  const p=customTablePolygon(spec), n=p.length/2;
  for(const [x,z] of p.slice(0,n))assert.ok(Math.abs(Math.hypot(x,z-3)-3.5)<1e-9);
  for(const [x,z] of p.slice(n))assert.ok(Math.abs(Math.hypot(x,z-3)-2.5)<1e-9);
  const model=makeCustomTable(spec);assert.ok(model.group.children.length>4);model.dispose();
});
test('reject invalid dimensions and generate rectangular worktop',()=>{
  assert.equal(validTableSpec({...spec,radius:.2}),false);
  assert.equal(validTableSpec({...spec,arc:360}),false);
  assert.deepEqual(customTablePolygon({...spec,shape:'straight'}),[[-1,-.5],[1,-.5],[1,.5],[-1,.5]]);
});
