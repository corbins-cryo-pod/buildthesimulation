// Repeat every selectable live experiment, including both positions of a pad.
// Optional 0-based shard index and shard count let independent processes share the work.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {simulate} from '../src/lib/innervation/array-run.js';
import {classify} from '../src/lib/innervation/census.js';
import {parseTrials,replayInputs,checkReplay} from '../src/lib/innervation/trial-pairs.js';

const [start=0,step=1]=process.argv.slice(2).map(Number);
assert.ok(Number.isInteger(start)&&Number.isInteger(step)&&start>=0&&start<step&&step<=490,
  'Usage: node scripts/innervation-replay.mjs [zero-based-shard number-of-shards]');
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const nerve=JSON.parse(read('public/innervation/nerve.json'));
const trials=[
  ...parseTrials(read('src/lib/innervation/compact-trials.csv'),190),
  ...parseTrials(read('public/innervation/paired-sensitivity.csv'),300)
];
let checked=0;
for(let i=start;i<trials.length;i+=step) {
  const row=trials[i];
  const {emitter,receiver,options}=replayInputs(row);
  const run=simulate(nerve,row.side==='A'?emitter:receiver,options);
  const context='Trial '+(i+1)+' · '+row.side+' · seed '+row.seed;
  assert.deepEqual(checkReplay(run,row).failed,[],context);
  assert.ok(classify(run).agrees,context+' · map counts disagree with exclusions');
  if(++checked%10===0) console.log(context,checked,'passed');
}
console.log(checked,'reproduced on shard',start,'of',step);
