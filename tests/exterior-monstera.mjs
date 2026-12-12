import test from 'node:test';
import assert from 'node:assert/strict';
import {monsteraOutlines,monsteraGeometry} from '../src/lib/crystal-palace/exterior-monstera.js';

function area(encoded) {
  const bytes=atob(encoded);
  let total=0;
  for(let i=0,j=bytes.length-2;i<bytes.length;j=i,i+=2){
    total+=bytes.charCodeAt(j)*bytes.charCodeAt(i+1)-bytes.charCodeAt(i)*bytes.charCodeAt(j+1);
  }
  return Math.abs(total)/(2*120**2);
}

test('adaptive leaves retain all twelve silhouettes, fenestrations and winding',()=>{
  assert.equal(monsteraOutlines.length,12);
  for(const [i,rings] of monsteraOutlines.entries()){
    const g=monsteraGeometry(rings);
    const {position:p,normal:n,uv}=g.attributes;
    let sum=0;
    const indices=g.index.array;
    for(let k=0;k<indices.length;k+=3){
      const a=indices[k],b=indices[k+1],c=indices[k+2];
      const cross=(p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-(p.getY(b)-p.getY(a))*(p.getX(c)-p.getX(a));
      assert.ok(cross>0,'upward winding on leaf '+(i+1));
      sum+=cross/2;
    }
    const expected=area(rings[0])-rings.slice(1).reduce((s,r)=>s+area(r),0);
    assert.ok(Math.abs(sum-expected)<.00001,'projected area of leaf '+(i+1));
    assert.equal(n.count,p.count);
    assert.equal(uv.count,p.count);
    for(let j=0;j<n.count;j++){
      assert.ok(Math.abs(Math.hypot(n.getX(j),n.getY(j),n.getZ(j))-1)<1e-6 && n.getZ(j)>0);
    }
    // The largest leaf previously consumed 4,784 triangles per instance.
    assert.ok(g.index.count/3<1100);
    g.dispose();
  }
});
