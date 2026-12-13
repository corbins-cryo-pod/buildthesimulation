import {readFile,writeFile} from 'node:fs/promises';
import {loadActiveModel} from '../src/lib/cortex/model-library.js';
import {DEFAULT_CONFIG} from '../src/lib/microfabrication/model.js';
import {simulatePair} from '../src/lib/crystal-palace/validation/device.js';
import {modelKey} from '../src/lib/crystal-palace/validation/experiment.js';
const models=await Promise.all([571654895,601927090,508378649].map(n=>loadActiveModel(modelKey(n),40,path=>readFile('public'+path))));
const run=simulatePair(models,{schema:'microfabrication-1',config:DEFAULT_CONFIG,stage:9},{drive:20,gap:10,dt:.005});
console.log(run.cases.map(row=>[row.command,row.pattern]));
await writeFile('public/models/cortex/validation/array.json',JSON.stringify(run)+'\n');
