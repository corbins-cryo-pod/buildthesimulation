import assert from 'node:assert/strict';
import test from 'node:test';
import {createPalaceStartup,probeWorkbenchURL,recoverProbeGraphics,offerFastBondRecovery,resumeNativeAfterPageShow,showInterruptedPalace} from '../src/lib/crystal-palace/palace-startup.js';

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
  assert.equal(resume.href,'/simulations/foundry/bench/?probe=12-open50');
  assert.equal(reload.href,current.href);
  assert.match(root.innerHTML,/data-resume-probe/);
  assert.match(root.innerHTML,/data-reload-palace/);
});

test('Graphics interruptions before the room exists use the default kit and never copy URL flags',()=>{
  const current = new URL('https://example.test/lab/?route=probes');
  const resume = {focus(){}}, root = {querySelector:key => key==='[data-resume-probe]' ? resume : {}};
  recoverProbeGraphics(root,current,null,()=>{});
  assert.equal(resume.href,'/simulations/foundry/bench/?probe=03');
  const params = new URLSearchParams({probe:'03&auto=1',stop:'7',auto:'1'});
  assert.equal(probeWorkbenchURL(params),'/simulations/foundry/bench/?probe=03%26auto%3D1');
});

test('Explicit Fast Bond & seal opens the actual Palace and equipment with only distant scenery deferred',async()=>{
  for(const query of ['route=bond&stop=4&graphics=fast','route=bond&stop=5&graphics=fast']){
    const {startup,loaded,requests,states,peak}=room(query);
    assert.equal(startup.direct,false,'It is not a direct probe route');
    assert.equal(startup.fastBond,true);assert.equal(startup.deferred,true);
    assert.equal(startup.scenery,'deferred');assert.equal(startup.ready(new Set(['machines'])),false);
    assert.deepEqual(await startup.initial(),[]);
    assert.equal(startup.ready(loaded),true);
    assert.deepEqual([...loaded],['palace','machines']);
    assert.deepEqual(requests,['machines']);
    assert.equal(startup.restoreOnRoute('bond'),false,'Same route stop travel keeps the explicit deferral');
    assert.equal(startup.restoreOnRoute('bench'),true);
    assert.equal(startup.restoreOnRoute('probes'),true);
    assert.equal(startup.restoreOnRoute(null),true);
    // Explicit user scenery command, route leave and graphics switch share
    // the actual single-flight restoration; no permanent missing garden.
    const explicit=startup.restore({retry:true});
    await Promise.all([explicit,startup.restore(),startup.restore({retry:true})]);
    assert.deepEqual(requests,['machines','lighting','forest']);
    assert.deepEqual(states,['loading','loaded']);assert.equal(startup.scenery,'loaded');
    assert.equal(startup.ready(loaded),true);assert.equal(peak(),1);
  }
});

test('Ordinary Bond, other Fast routes and explicit research/location keep full normal startup',async()=>{
  for(const query of ['route=bond&stop=4','route=bond&graphics=balanced','route=bond&graphics=cinematic',
    'route=package&graphics=fast','route=bond&graphics=fast&location=fern-bank',
    'route=bond&graphics=fast&experiment=fields','route=bond&graphics=fast&benchmark=fern-bank',
    'route=bond&graphics=fast&construction=resume','route=bond&graphics=fast&review=foundry','route=bond&graphics=fast&anatomy=brain']){
    const {startup,loaded,requests,states}=room(query);
    assert.equal(startup.direct,false,query);assert.equal(startup.fastBond,false,query);
    assert.equal(startup.deferred,false,query);
    assert.equal(startup.ready(new Set(['palace','machines'])),false,query);
    await startup.initial();await startup.restore();
    assert.equal(startup.ready(loaded),true);assert.deepEqual(requests,['lighting','machines','forest'],query);
    assert.deepEqual(states,[]);
  }
});

test('Fast Bond mandatory instrument failure retried, deferred scenery restore failure remains retryable without losing the bench',async()=>{
  const fail=['machines','forest'];
  const {startup,loaded,requests,states,errors}=room('route=bond&stop=4&graphics=fast',fail);
  assert.deepEqual(await startup.initial(),['machines']);assert.equal(startup.ready(loaded),false);
  fail.shift();await startup.initial();assert.equal(startup.ready(loaded),true);
  await startup.restore();assert.equal(startup.scenery,'failed');assert.equal(startup.ready(loaded),true);
  await startup.restore();assert.equal(startup.scenery,'failed');
  fail.shift();await startup.restore({retry:true});assert.equal(startup.scenery,'loaded');
  assert.deepEqual(states,['loading','failed','loading','loaded']);
  assert.deepEqual(errors,[['machines','machines'],['forest','forest']]);
  assert.deepEqual(requests,['machines','machines','lighting','forest','forest']);
});

test('Ordinary interrupted Bond route only offers an explicit voluntary Fast link to the same stop',()=>{
  const links=[],status={ownerDocument:{createElement(tag){assert.equal(tag,'a');return {dataset:{}};}},append(space,link){assert.equal(space,' ');links.push(link);}};
  const original=new URL('https://example.test/simulations/crystal-palace/?route=bond&stop=4&hour=9');
  const before=original.href;
  assert.equal(offerFastBondRecovery(status,original),true);
  assert.equal(original.href,before,'No automatic navigation or changed user URL');
  assert.equal(links.length,1);
  const link=links[0],target=new URL(link.href);
  assert.equal(target.searchParams.get('route'),'bond');
  assert.equal(target.searchParams.get('stop'),'4');
  assert.equal(target.searchParams.get('hour'),'9');
  assert.equal(target.searchParams.get('graphics'),'fast');
  assert.equal(link.dataset.astroReload,'');
  assert.match(link.textContent,/garden and reflections deferred/);
  for(const query of ['route=bond&graphics=fast','route=probes','route=package','route=bond&location=fern-bank','route=bond&experiment=fields'])
    assert.equal(offerFastBondRecovery(status,new URL('https://example.test/lab/?'+query)),false);
  assert.equal(links.length,1);
});

test('An interrupted document never becomes ready after a pending mandatory asset completes',async()=>{
  for(const query of ['route=bond&stop=4&graphics=fast','route=probes','route=bond&stop=4']){
    const {startup,loaded,close,requests,states}=room(query);
    const pending=startup.initial();
    close(); // actual Palace stopped predicate includes sticky graphics interruption
    await pending;
    assert.equal(startup.ready(loaded),false,query);
    assert.equal(startup.ready(new Set(['palace','machines','forest'])),false,query);
    await startup.restore({retry:true});
    assert.equal(requests.length,1,query);
    assert.deepEqual(states,[]);
  }
});

test('A persisted page resumes the native editor only if its graphics document remains healthy',()=>{
  const resumes=[];
  assert.equal(resumeNativeAfterPageShow({persisted:true},true,()=>resumes.push('bad')),false);
  assert.equal(resumeNativeAfterPageShow({persisted:false},false,()=>resumes.push('bad')),false);
  assert.equal(resumeNativeAfterPageShow({persisted:true},false,()=>resumes.push('healthy')),true);
  assert.deepEqual(resumes,['healthy']);
});

test('Ordinary interruption locks routed stage actions and leaves voluntary recovery outside the inert stage',()=>{
  let routeActions=0,link=null;
  const status={textContent:'Old status',ownerDocument:{createElement(){return {dataset:{}};}},append(_space,node){link=node;}};
  const routeButton={};
  const stage={inert:false,contains(node){return node===routeButton;},clickRoute(){if(!this.inert)routeActions++;}};
  const current=new URL('https://example.test/lab/?route=bond&stop=4');
  stage.clickRoute();assert.equal(routeActions,1);
  assert.equal(showInterruptedPalace(stage,status,current),true);
  assert.equal(stage.inert,true);stage.clickRoute();assert.equal(routeActions,1);
  assert.equal(stage.contains(status),false);assert.equal(stage.contains(link),false);
  assert.match(status.textContent,/graphics context was interrupted/);
  assert.equal(new URL(link.href).searchParams.get('stop'),'4');
  assert.equal(new URL(link.href).searchParams.get('graphics'),'fast');
});
