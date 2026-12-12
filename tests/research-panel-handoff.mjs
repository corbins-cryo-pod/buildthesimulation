import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene, PerspectiveCamera, Ray, Vector3 } from 'three';
import { createResearchPanel } from '../src/lib/crystal-palace/research-panel.js';
import { createResearchSession } from '../src/lib/crystal-palace/research-session.js';
import { createNotebook } from '../src/lib/crystal-palace/research-notebook.js';
import { stationTicket, ticketStation } from '../src/lib/crystal-palace/research-traveler.js';

// Synthetic control rays hit the rendered labels. The notebook, placement
// comparison, station ticket and session are the same objects used in the room.
function fixture(t, setup = {}) {
  const labels = new Map(), calls = [];
  const ctx = {
    ellipse(){}, beginPath(){}, moveTo(){}, lineTo(){}, stroke(){}, fill(){}, strokeRect(){}, arc(){},
    measureText(s){return {width:s.length * 10};},
    fillRect(x, y){if (!x && !y) labels.clear();},
    fillText(s, x, y){labels.set(s, [x, y]);}
  };
  const doc = globalThis.document;
  globalThis.document = {createElement: () => ({getContext: () => ctx})};
  const notebook = createNotebook({storage:{getItem(){return this.raw;}, setItem(k,v){this.raw = v;}}});
  const specimen = notebook.create('Bench handoff', setup);
  const camera = new PerspectiveCamera(), scene = new Scene();
  camera.position.set(1, 1.6, 2);
  camera.rotation.y = .4;
  let ticket, station, panel;
  const session = createResearchSession({
    notebook, onChange: view => panel.paint(view),
    currentBench: s => ticketStation(ticket, s, id => id === station)
  });
  panel = createResearchPanel({scene, dispatch(key, value) {
    calls.push([key, value]);
    if (key !== 'visit-bench' && key !== 'close') session.change(key, value);
  }});
  t.after(() => {
    panel.dispose();
    if (doc === undefined) delete globalThis.document;
    else globalThis.document = doc;
  });
  const frame = scene.children[0];
  function click(label) {
    assert.ok(labels.has(label), 'Control is missing: ' + label + ' / ' + [...labels.keys()].join(', '));
    const [x,y] = labels.get(label);
    const p = frame.localToWorld(new Vector3((x - 640) * 1.02 / 1280, (464 - y) * 1.02 / 1280, 0));
    assert.ok(panel.select(new Ray(camera.position, p.sub(camera.position).normalize())));
  }
  function arrive(id) {
    station = id;
    ticket = stationTicket(station, notebook.get().specimens[0]);
    panel.close();
    panel.paint(session.view());
    panel.open(camera, true, true);
    assert.ok(frame.position.y > camera.position.y - .2, 'cabinet shortcut opens in view even with an atrium model');
  }
  panel.paint(session.view());
  panel.open(camera);
  return {click, session, calls, specimen, arrive, labels, notebook};
}

test('XR specimen travels to each station and the log retains its exact placement and provenance', t => {
  const {click, session, calls, arrive, labels, specimen} = fixture(t, {angle:-30});
  click('02   Specimens');
  click('Foundry');
  assert.ok(labels.has('Mask required'));
  click('Visit 05-02');
  assert.equal(calls.length,0,'the early inspection button absorbs the ray');
  click('Visit 01-01');
  assert.deepEqual(calls.at(-1),['visit-bench','01-01']);
  assert.equal(session.view().traveler.count,0,'navigation alone cannot record a check');
  arrive('01-01');
  click('Record mask check');
  assert.equal(session.view().traveler.maskCurrent,true);
  click('Visit 05-02');
  assert.deepEqual(calls.at(-1),['visit-bench','05-02']);
  arrive('05-02');
  click('Record clearance');
  assert.equal(session.view().traveler.inspected,true);
  const key = session.view().traveler.key;
  assert.equal(session.view().activeId, specimen.id);
  click('Check log   ·   2');
  assert.ok(labels.has('ID  …' + specimen.id.slice(-10) + '   /   ' + key));
  assert.ok([...labels.keys()].some(s=>s.includes('In-room panel')));
  const saved = session.serialize();
  click('1   ·   01-01   ·   Mask review');
  assert.ok(labels.has('Mask geometry reviewed'));
  click('Back to Foundry');
  click('Back to specimens');
  assert.equal(session.serialize(),saved);
  click('Save run');
  assert.equal(session.view().runs[0].checkCount,2);
  assert.ok([...labels.keys()].some(s=>s.includes('Clearance checked') && s.includes(key)));
});

test('a changed placement invalidates the panel ticket and a flagged inspection remains diagnostic', t => {
  const {click, session, arrive, calls, labels} = fixture(t, {design:'intrafascicular'});
  arrive('01-01');
  click('Record mask check');
  arrive('05-02');
  assert.ok(labels.has('Overlap'));
  click('Record overlap');
  assert.equal(session.view().specimens[0].stage,'fabricated');
  assert.equal(session.view().traveler.inspected,false);
  session.change('set',{offset:1});
  assert.equal(session.view().benchStation,null);
  assert.ok(labels.has('Review again'));
  assert.ok(!labels.has('Record overlap'));
  click('Visit 05-02');
  assert.equal(calls.length,2);
  click('Check log   ·   2');
  assert.ok([...labels.keys()].some(s=>s.includes('C1 shift 0 µm')));
  assert.ok([...labels.keys()].some(s=>s.includes('µm overlap')));
});

test('foundry log pagination shows saved sources without changing the working placement', t => {
  const {click, session, arrive, labels} = fixture(t);
  for (const [i,source] of ['desk','foundry','desk','foundry','desk'].entries()) {
    session.change('set',{angle:i*10});
    assert.ok(session.change('review-'+source,'01-01'));
  }
  arrive('01-01');
  click('Check log   ·   5');
  click('Older');
  assert.ok(labels.has('1   ·   01-01   ·   Mask review'));
  assert.ok([...labels.keys()].some(s=>s.includes('Research desk')));
  click('Newer');
  click('4   ·   01-01   ·   Mask review');
  assert.ok([...labels.keys()].some(s=>s.includes('Foundry page')));
  assert.ok([...labels.keys()].some(s=>s.includes('30°')));
  assert.equal(session.view().result.setup.angle,40);
});
