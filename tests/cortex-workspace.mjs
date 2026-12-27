import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { forPopulation, readWorkspace, readSetup, saveSetup, supportsPopulation } from '../src/lib/cortex/workspace.js';
import { freshPopulation } from '../src/lib/cortex/population.js';
import { padModes } from '../src/lib/cortex/interface-session.js';
import { readExperiment } from '../src/lib/crystal-palace/fields/experiment.js';
import { modelRegistry } from '../src/lib/cortex/model-registry.js';
import { simulationIndexGroups, homeSimulationLinks } from '../src/data/simulations.js';

const open = path => readWorkspace(new URL(path, 'https://buildthesimulation.com'));
const asset = path => readFile('public' + path);
test('Default and legacy entries resolve to the correct drive and target', () => {
  assert.equal(open('/cortex/').config.protocol.mode, 'intracellular-current');
  const many = open('/cortex/?mode=population');
  assert.deepEqual(open('/cortex/population/'), many);
  assert.equal(many.config.protocol.amplitudeUa, 40);
  assert.equal(many.population, true);
  assert.equal(open('/cortex/?field=finite-disk').disk, true);
  for (const url of ['/cortex/interface/?example=evoked','/cortex/?mode=interface&example=evoked']) {
    assert.deepEqual(open(url), {...open('/cortex/'),retired:true});
  }
  assert.equal(open('/cortex/?example=passive-subthreshold').id, 'active-intracellular-subthreshold');
  assert.equal(open('/cortex/?example=extra-bogus').config.protocol.mode, 'intracellular-current');
});
test('The same stimulus can run on a single cell or a group without changing geometry', () => {
  const {config} = open('/cortex/?example=extracellular-soma-spike');
  config.implant.translationUm[0] += 45;
  assert.equal(forPopulation(config), config);
  assert.equal(config.implant.translationUm[0],145);
});
test('Population retains the selected cell, prevents recording-only stimulation and preserves the input object', () => {
  const cell = modelRegistry[1].id;
  for (const implant of ['neuralink-n1','neuropixels-1']) {
    const {config} = open('/cortex/?implant=' + implant + '&cell=' + encodeURIComponent(cell));
    assert.equal(supportsPopulation(config),false);
    const before = structuredClone(config);
    const many = forPopulation(config);
    assert.deepEqual(config,before);
    assert.equal(many.neuron.modelId,cell);
    assert.equal(many.membrane.sourceModelId,cell);
    assert.equal(supportsPopulation(many),true);
    assert.equal(many.implant.deviceId,'BTSD-0001');
    assert.equal(open('/cortex/?mode=population&implant=' + implant).config.implant.deviceId, 'BTSD-0001');
  }
});
test('Configuration round trip preserves population settings, including the seed', async () => {
  const {config} = open('/cortex/?mode=population');
  const population = {...freshPopulation(),count:2,seed:123456,nearUm:100};
  const text = saveSetup(config,population);
  assert.deepEqual(await readSetup(text,true,asset),{config,population});
  assert.deepEqual((await readSetup(saveSetup(config),false,asset)).config,config);
  await assert.rejects(readSetup(text,false,asset), /Switch to Population/);
  await assert.rejects(readSetup(saveSetup(config,{...population,count:77}),true,asset), /cell count/);
  await assert.rejects(readSetup(saveSetup(config,{...population,seed:-1}),true,asset), /seed/);
  await assert.rejects(readSetup(saveSetup(open('/cortex/').config),true,asset), /One cell/);
});
test('direct pad links resolve to the corresponding experiment input', () => {
  assert.deepEqual([...padModes].sort(), ['record', 'selectivity', 'stim', 'verification']);
  for (const mode of padModes) {
    const url = new URL('/cortex/?mode=' + mode, 'https://buildthesimulation.com');
    assert.equal(readExperiment(url.searchParams).mode, mode);
  }
});
test('one lab card retains deep-link metadata for active, passive, population and verification workflows alongside the atlas', () => {
  const entries = simulationIndexGroups.flatMap(group => group.entries);
  const labs = entries.filter(entry => entry.href === '/cortex/');
  assert.equal(labs.length,1);
  assert.equal(labs[0].title, 'Neural Interface Laboratory');
  assert.ok(entries.some(entry => entry.href === '/cells/'));
  assert.deepEqual(labs[0].sections.map(t=>t.href),[
    '/cortex/?mode=population','/cortex/?field=finite-disk','/cortex/?mode=stim','/cortex/?mode=record',
    '/cortex/?mode=selectivity','/cortex/?mode=verification','/cortex/#electrophysiology','/cortex/#references'
  ]);
  assert.ok(!entries.some(entry => entry.href === '/cortex/interface/'));
  assert.equal(homeSimulationLinks.filter(t=>t.href==='/cortex/').length,1);
});
