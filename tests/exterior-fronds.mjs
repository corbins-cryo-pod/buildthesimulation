import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { sampledShoot } from '../src/lib/crystal-palace/exterior-fronds.js';
import { makeFernBankSpecimen } from '../src/lib/crystal-palace/exterior-hillside-botany.js';

test('leaflets meet the rendered stalk even between widely spaced samples', () => {
  const curve = t => new Vector3(2*t, Math.sin(t*Math.PI), t*t);
  const knots = [0,.12,.56,.75,1];
  const { points, at } = sampledShoot(curve,knots);
  for (let i=1; i<knots.length; i++) {
    for (const u of [0,.3,.65,1]) {
      const t = knots[i-1]*(1-u) + knots[i]*u;
      const point = at(t);
      assert.ok(point.distanceTo(points[i-1].clone().lerp(points[i],u)) < 1e-10);
      point.set(0,0,0);
    }
  }
  assert.deepEqual(points,knots.map(curve));
});

test('three solid ginger spikes have sealed bract edges and no green cuticle', () => {
  for (const detailed of [false,true]) {
    const g = makeFernBankSpecimen(4,detailed);
    const {color,uv} = g.attributes;
    const faces = g.index.array, edges = new Map(), links = new Map();
    // The red bracts are the only faces surrounded on all three sides by red
    // pigments. Green stems can share the base colour where they meet a spike.
    const red = i => color.getX(i) > 1.8 * color.getY(i);
    for (let i=0; i<faces.length; i+=3) {
      const triangle = faces.slice(i,i+3);
      if (!triangle.every(red)) continue;
      for (let j = 0; j<3; j++) {
        const a = triangle[j], b = triangle[(j+1)%3];
        assert.equal(uv.getY(a),0);
        assert.ok(!edges.has(a+','+b),'outward orientation across the shared edge');
        edges.set(a+','+b, b+','+a);
        if (!links.has(a)) links.set(a,[]);
        links.get(a).push(b);
      }
    }
    for (const reverse of edges.values()) assert.ok(edges.has(reverse),'no exposed spike boundaries');
    const visit = i => {
      if (!links.has(i)) return;
      const next = links.get(i);
      links.delete(i);
      next.forEach(visit);
    };
    let spikes = 0;
    while (links.size) {visit(links.keys().next().value);spikes++;}
    assert.equal(spikes,3);
  }
});
