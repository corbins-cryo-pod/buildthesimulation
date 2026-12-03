import test from 'node:test';
import assert from 'node:assert/strict';
import { AXON_IDS, drawSection } from '../src/lib/crystal-palace/neural-atlas-geometry.js';

// Exercise the same drawing and hit-projection commands used by the THREE texture,
// without a graphics driver or additional test dependencies.
function surface() {
  const ops=[]; let saves=0;
  const ctx=new Proxy({},{
    get(obj,k) {
      if(Object.hasOwn(obj,k))return obj[k];
      return (...args)=>{
        if(k==='save')saves++;
        if(k==='restore')saves--;
        if(saves<0)throw Error('unbalanced context');
        assert.ok(args.every(v=>typeof v!=='number'||Number.isFinite(v)),k+' finite geometry');
        ops.push([k, ...args]);
      }
    },
  });
  return {ctx,ops,balanced:()=>assert.equal(saves,0)};
}
function draw(design,other={},bounds=[16,22,568,438]){
  const {ctx,ops,balanced}=surface();
  const hits=drawSection(ctx,...bounds,{design,...other});
  balanced();
  return {hits,ops,strings:ops.filter(op=>op[0]==='fillText').map(op=>op[1])};
}

test('design atlas: 21 axons are individually identifiable across all four nerve design families',()=>{
  assert.equal(AXON_IDS.length,21);
  assert.equal(new Set(AXON_IDS).size,21);
  for(const family of ['cuff','intrafascicular','sieve','microchannel']){
    const {hits}=draw(family);
    assert.deepEqual(hits.map(h=>h.id),AXON_IDS);
    assert.equal(new Set(hits.map(h=>h.x+','+h.y)).size,21);
    assert.ok(hits.every(h=>h.r>0 && h.x>16 && h.x<584 && h.y>22 && h.y<460));
    for(const a of hits)for(const b of hits){
      if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.y-b.y) > a.r+b.r, family+' overlapping modeled fibers');
    }
  }
});

test('design atlas: pick changes neither native coordinates nor scale; global selection stays identifiable',()=>{
  const {hits,strings}=draw('cuff',{target:'A17'});
  assert.ok(strings.includes('A17'));
  assert.deepEqual(hits,draw('intrafascicular',{target:'A17'}).hits);
  assert.deepEqual(hits,draw('cuff',{target:'A02'}).hits);
  assert.ok(draw('cuff',{}).strings.includes('A09'));
  for(const design of ['sieve','microchannel']){
    const regen=draw(design,{target:'A17'});
    assert.ok(regen.strings.includes('A17'));
    assert.notDeepEqual(regen.hits,hits);
    assert.deepEqual(regen.hits.map(h=>h.r),hits.map(h=>h.r));
    assert.ok(regen.strings.some(s=>s.includes('Assumed routing')));
  }
});

test('design atlas: the authored opposite-wall contact changes actual geometry, does not move axons, and is not labeled a return',()=>{
  const a=draw('microchannel'), b=draw('microchannel',{opposing:true});
  assert.deepEqual(a.hits,b.hits);
  assert.ok(!a.strings.includes('C2'));assert.ok(b.strings.includes('C2'));
  assert.ok(b.ops.some(o=>o[0]==='moveTo'&&o[1]===21&&o[2]===-16));
  assert.ok(b.ops.some(o=>o[0]==='lineTo'&&o[1]===21&&o[2]===14));
  assert.ok(!a.ops.some(o=>o[0]==='moveTo'&&o[1]===21&&o[2]===-16));
  assert.ok(b.strings.some(s=>s.includes('return off-section')));
  assert.ok(draw('cuff').strings.some(s=>s.includes('local return')));
});

test('design atlas: projection translates with its viewport and clips properly at zoom',()=>{
  const a=draw('cuff',{},[0,0,360,240]).hits;
  const b=draw('cuff',{},[50,27,360,240]).hits;
  assert.equal(a.length,b.length);
  for(const [i,h] of b.entries()){
    assert.ok(Math.abs(h.x-a[i].x-50)<1e-8);
    assert.ok(Math.abs(h.y-a[i].y-27)<1e-8);
  }
  assert.deepEqual(draw('cuff',{zoom:12}).hits,draw('cuff',{zoom:2}).hits);
  for(const h of draw('microchannel',{zoom:2},[0,0,180,180]).hits)assert.ok(h.x>=1&&h.x<=179&&h.y>=20&&h.y<=158);
});

test('design atlas: non-nerve family plates are labeled as schematics and cannot pretend to share physical targets',()=>{
  for(const family of ['cortical','retinal','epiretinal','cortical-surface','biohybrid']){
    const d=draw(family);
    assert.deepEqual(d.hits,[]);
    assert.ok(d.strings.some(s=>s.includes('not to scale')));
    assert.ok(!d.strings.includes('25 µm'));
  }
  assert.deepEqual(drawSection({},NaN,0,320,220),[]);
});

test('design atlas: geometric distances measure an axon CENTER to the drawn contact, not recruitment',async()=>{
  const {sectionReadout}=await import('../src/lib/crystal-palace/neural-atlas-geometry.js');
  const a=sectionReadout({design:'microchannel',target:'A09',opposing:false});
  const b=sectionReadout({design:'microchannel',target:'A09',opposing:true});
  // A09=(7,-28). Left C1 extends from (-21,-16), so the nearest point
  // lies on the top cap. The drawn 5 μm stroke radius is 2.5 μm.
  assert.equal(a.contacts[0].targetDistanceUm,Math.round((Math.hypot(28,12)-2.5)*10)/10);
  assert.deepEqual(a.contacts[0],b.contacts[0]);
  assert.equal(b.contacts[1].targetDistanceUm,Math.round((Math.hypot(14,12)-2.5)*10)/10);
  assert.notEqual(a.contacts[0].nearestOtherId,a.target);
  assert.notEqual(a.nearestNeighborId,a.target);
  assert.equal(sectionReadout({design:'retinal'}),null);
  for(const design of ['cuff','intrafascicular','microchannel','sieve'])for(const target of AXON_IDS) {
    const r=sectionReadout({design,target});
    assert.equal(r.target,target);
    assert.ok(r.contacts.every(v=>Number.isFinite(v.targetDistanceUm)&&v.targetDistanceUm>=0));
    assert.ok(r.contacts[0].nearestOtherId!==target);
  }
});
