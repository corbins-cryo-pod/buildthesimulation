import assert from 'node:assert/strict';
import test from 'node:test';
import {createPalaceStartup,palaceProbeURL,recoverProbeGraphics} from '../src/lib/crystal-palace/palace-startup.js';

function room(query,fail = []) {
  const loaded = new Set(['palace']);
  const requests = [], states = [], errors = [];
  let closed = false, active = 0, peak = 0;
  async function fetchAsset(id) {
    if (loaded.has(id)) return;
    requests.push(id);
    peak = Math.max(++active,peak);
    await Promise.resolve();
    active--;
    if (fail.includes(id)) throw new Error(id);
    loaded.add(id);
  }
  const startup = createPalaceStartup(new URLSearchParams(query),{
    model: fetchAsset, lighting: () => fetchAsset('lighting'),
    stopped: () => closed, report: (id,error) => errors.push([id,error.message]),
    onScenery: state => states.push(state),
  });
  return {startup,loaded,requests,states,errors,peak:()=>peak,close:()=>{closed=true;}};
}

test('Probe deep links require the interior and equipment, then add scenery once on demand',async()=>{
  const {startup,loaded,requests,states,peak} = room('route=probes&probe=04-poly&stop=6&hour=9');
  assert.ok(startup.direct);
  assert.equal(startup.ready(loaded),false);
  assert.deepEqual(await startup.initial(),[]);
  assert.equal(startup.ready(new Set(['machines'])),false);
  assert.equal(startup.ready(loaded),true);
  assert.deepEqual(requests,['machines']);
  // A route exit and graphics change in the same frame must not rebuild the scene.
  await Promise.all([startup.restore(),startup.restore({retry:true})]);
  await startup.restore({retry:true});
  assert.deepEqual(states,['loading','loaded']);
  assert.deepEqual(requests,['machines','lighting','forest']);
  assert.equal(peak(),1);
});

test('Ordinary Palace visits, explicit locations and graphics keep their original loading order',async()=>{
  for (const query of ['','route=pilot','route=micro&probe=03','route=probes&graphics=cinematic',
    'route=probes&benchmark=fern-bank','route=probes&location=garden-rill','route=probes&construction=resume',
    'route=probes&experiment=fields','route=probes&review=bench','route=probes&anatomy=brain']) {
    const {startup,loaded,requests,states,peak} = room(query);
    assert.equal(startup.direct,false,query);
    assert.equal(startup.ready(new Set(['palace','machines'])),false,query);
    await startup.initial();
    await startup.restore();
    assert.ok(startup.ready(loaded));
    assert.deepEqual(requests,['lighting','machines','forest']);
    assert.equal(peak(),1);
    assert.deepEqual(states,[]);
  }
});

test('Required equipment can be retried and missing scenery never blocks the working instruments',async()=>{
  const fail = ['machines','forest'];
  const {startup,loaded,requests,states,errors} = room('route=probes',fail);
  assert.deepEqual(await startup.initial(),['machines']);
  assert.equal(startup.ready(loaded),false);
  fail.shift();
  await startup.initial();
  await startup.restore();
  assert.equal(startup.ready(loaded),true);
  await startup.restore();
  assert.deepEqual(states,['loading','failed']);
  fail.shift();
  await startup.restore({retry:true});
  assert.deepEqual(states,['loading','failed','loading','loaded']);
  assert.deepEqual(errors,[['machines','machines'],['forest','forest']]);
  assert.deepEqual(requests,['machines','machines','lighting','forest','forest']);
});

test('Disposal during lighting cancels the remaining queue without updating dead controls',async()=>{
  const {startup,close,requests,states,errors} = room('route=probes',['lighting']);
  await startup.initial();
  const task = startup.restore();
  close();
  await task;
  assert.deepEqual(requests,['machines','lighting']);
  assert.deepEqual(states,['loading']);
  assert.deepEqual(errors,[]);
});

test('Graphics recovery pauses and checkpoints the live kit before XR teardown, then offers both links',()=>{
  const current = new URL('https://example.test/lab/?route=probes&probe=03&stop=4');
  current.searchParams.set('probe','12-open50');
  const events = [], reload = {}, resume = {focus(){events.push('focus');}};
  const root = {querySelector:selector => selector==='[data-resume-probe]' ? resume : reload};
  const culture = {active:true, pauseProbe(){events.push('pause');},save(){events.push('save');}};
  recoverProbeGraphics(root,current,culture,()=>events.push('dispose'));
  assert.deepEqual(events,['pause','save','dispose','focus']);
  assert.equal(resume.href,'/simulations/crystal-palace/?route=probes&probe=12-open50');
  assert.equal(reload.href,current.href);
  assert.match(root.innerHTML,/data-resume-probe/);
  assert.match(root.innerHTML,/data-reload-palace/);
});

test('Graphics interruptions before the room exists use the default kit and never copy URL flags',()=>{
  const current = new URL('https://example.test/lab/?route=probes');
  const resume = {focus(){}}, root = {querySelector:key => key==='[data-resume-probe]' ? resume : {}};
  recoverProbeGraphics(root,current,null,()=>{});
  assert.equal(resume.href,'/simulations/crystal-palace/?route=probes&probe=03');
  const params = new URLSearchParams({probe:'03&auto=1',stop:'7',auto:'1'});
  assert.equal(palaceProbeURL(params),'/simulations/crystal-palace/?route=probes&probe=03%26auto%3D1');
});
